
// Cloudflare Workers entry: /api/* handled here, everything else static assets.
// Migrated from api/index.mjs (Vercel/Node) — same routes and response shapes.
// Storage: KV binding PORTAL_KV if bound, otherwise in-memory (settings/centers/orders).
let ENV = {};
let KV = null;
const enc = new TextEncoder();
const dec = new TextDecoder();
function randomHex(bytes) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function bytesToHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}
function b64urlEncode(str) {
  return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s) {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4);
  return decodeURIComponent(escape(atob(b64)));
}
async function hmacHex(secret, data) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return bytesToHex(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}
async function hmacB64url(secret, data) {
  const hex = await hmacHex(secret, data);
  const bytes = hexToBytes(hex);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function timingSafeEqualStr(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
// Gemini via REST Interactions API (no SDK needed on Workers)
class GoogleGenAI {
  constructor({ apiKey }) {
    this.apiKey = apiKey;
    this.interactions = {
      create: async (opts) => {
        const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.apiKey },
          body: JSON.stringify(opts),
        });
        const text = await res.text();
        let json = {};
        try { json = text ? JSON.parse(text) : {}; } catch { json = {}; }
        if (!res.ok) {
          const err = new Error(json?.error?.message || `Gemini API error ${res.status}`);
          err.status = res.status;
          throw err;
        }
        let output = json.output_text || json.outputText || '';
        if (!output) {
          const parts = [];
          const walk = (v) => {
            if (!v || typeof v !== 'object') return;
            if (typeof v.text === 'string' && (v.type === 'text' || v.type === 'output_text' || !v.type)) parts.push(v.text);
            for (const x of Object.values(v)) walk(x);
          };
          walk(json.outputs || json.output || json.candidates || []);
          output = parts.join('');
        }
        return { output_text: output };
      },
    };
  }
}

const GEMINI_MODEL = 'gemini-helium'; // override via GEMINI_MODEL env if needed
function geminiModel() { return (ENV.GEMINI_MODEL || '').trim() || GEMINI_MODEL; }
const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']);
let cachedGeminiClient = null;
let cachedGeminiKey = '';

// Bounded sliding-window rate limiter (protects AI quota & login endpoints under high traffic)
const RATE_LIMIT_BUCKETS = new Map();
const RATE_LIMIT_MAX_KEYS = 20000;

function getClientIp(req) {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim().slice(0, 64);
  }
  const realIp = req.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim().slice(0, 64);
  }
  return String(req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

function checkRateLimit(bucketKey, maxRequests, windowMs) {
  const now = Date.now();
  if (RATE_LIMIT_BUCKETS.size > RATE_LIMIT_MAX_KEYS) {
    for (const [k, entry] of RATE_LIMIT_BUCKETS) {
      if (entry.resetAt <= now) RATE_LIMIT_BUCKETS.delete(k);
    }
    if (RATE_LIMIT_BUCKETS.size > RATE_LIMIT_MAX_KEYS) {
      const oldestKey = RATE_LIMIT_BUCKETS.keys().next().value;
      if (oldestKey) RATE_LIMIT_BUCKETS.delete(oldestKey);
    }
  }
  const existing = RATE_LIMIT_BUCKETS.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    RATE_LIMIT_BUCKETS.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function enforceAiRateLimit(req, res, endpoint, maxPerMin, maxPerHour) {
  const ip = getClientIp(req);
  const minCheck = checkRateLimit(`${endpoint}:m:${ip}`, maxPerMin, 60 * 1000);
  if (!minCheck.allowed) {
    res.setHeader('Retry-After', String(minCheck.retryAfterSec));
    sendJson(res, 429, {
      error: `खूप जास्त AI विनंत्या आल्या आहेत. कृपया ${minCheck.retryAfterSec} सेकंदांनंतर पुन्हा प्रयत्न करा.`,
    });
    return false;
  }
  const hrCheck = checkRateLimit(`${endpoint}:h:${ip}`, maxPerHour, 60 * 60 * 1000);
  if (!hrCheck.allowed) {
    res.setHeader('Retry-After', String(hrCheck.retryAfterSec));
    sendJson(res, 429, {
      error: 'तासाची AI वापर मर्यादा पूर्ण झाली आहे. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.',
    });
    return false;
  }
  return true;
}

function getGeminiClient() {
  const apiKey = (ENV.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (!cachedGeminiClient || cachedGeminiKey !== apiKey) {
    cachedGeminiKey = apiKey;
    cachedGeminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedGeminiClient;
}

function parseDataUrlOrBase64(rawInput, fallbackMime = 'image/jpeg') {
  if (typeof rawInput !== 'string') return null;
  const trimmed = rawInput.trim();
  if (!trimmed) return null;
  let mimeType = fallbackMime;
  let base64Data = trimmed;
  const match = /^data:([a-zA-Z0-9.+/-]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(trimmed);
  if (match) {
    mimeType = match[1].toLowerCase();
    base64Data = match[2].replace(/\s+/g, '');
  } else {
    base64Data = trimmed.replace(/\s+/g, '');
  }
  if (mimeType === 'image/jpg') mimeType = 'image/jpeg';
  if (!ALLOWED_IMAGE_MIME.has(mimeType)) return null;
  // ~6MB binary limit (~8MB base64)
  if (!base64Data || base64Data.length > 8 * 1024 * 1024) return null;
  return { mimeType, base64Data };
}

function mapGeminiError(err) {
  const msg = err instanceof Error ? err.message : String(err || 'Unknown AI error');
  const status = Number(err?.status || err?.statusCode || 0);
  const lower = msg.toLowerCase();
  if (status === 401 || status === 403 || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
    return {
      httpStatus: 502,
      error: 'AI API Key अवैध आहे किंवा परवानगी नाही. कृपया Settings > Secrets मध्ये तपासा.',
    };
  }
  if (status === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      httpStatus: 429,
      error: 'AI वापर मर्यादा (quota) तात्पुरती पूर्ण झाली आहे. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.',
    };
  }
  if (status === 404 || lower.includes('not_found')) {
    return {
      httpStatus: 502,
      error: 'AI मॉडेल उपलब्ध नाही. कृपया सर्व्हर कॉन्फिगरेशन तपासा.',
    };
  }
  return {
    httpStatus: 502,
    error: `AI सेवेकडून त्रुटी आली: ${msg.slice(0, 180)}`,
  };
}


const REFERENCE_RE = /^[a-zA-Z0-9_-]{4,80}$/;
const MAX_STORED_RECORDS = 2000;
const isServerlessEphemeral = true;

const warmOrders = new Map();
const processedWebhookEvents = new Set();
let memoryStore = null;

// Session signing key strictly from env or cryptographically random in-memory fallback.
// Lazily generated inside request handling: Cloudflare Workers disallows
// random generation in global scope (error 10021).
let EPHEMERAL_SESSION_SECRET = null;

function getSessionSecret() {
  const fromEnv = (ENV.ADMIN_SESSION_SECRET || '').trim();
  if (fromEnv) return fromEnv;
  if (!EPHEMERAL_SESSION_SECRET) EPHEMERAL_SESSION_SECRET = randomHex(32);
  return EPHEMERAL_SESSION_SECRET;
}

function getStorageMode() { return KV ? 'cloudflare-kv' : 'memory'; }


function pruneWarmMaps() {
  if (warmOrders.size > MAX_STORED_RECORDS) {
    const oldestKey = warmOrders.keys().next().value;
    if (oldestKey) warmOrders.delete(oldestKey);
  }
  if (processedWebhookEvents.size > MAX_STORED_RECORDS) {
    const oldestEvent = processedWebhookEvents.values().next().value;
    if (oldestEvent) processedWebhookEvents.delete(oldestEvent);
  }
}

function sendJson(res, statusCode, body) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function getHeaderValue(headers, name) {
  if (!headers) return undefined;
  const val = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0];
  return typeof val === 'string' ? val : undefined;
}

async function readRawBody(req, maxBytes = 1024 * 1024) {
  const raw = typeof req.body === 'string' ? req.body : '';
  if (enc.encode(raw).length > maxBytes) throw new Error('Payload too large');
  return raw;
}

async function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  const raw = await readRawBody(req, maxBytes);
  return raw.trim() ? JSON.parse(raw) : {};
}

// ---- Security & URL helpers ----
function isPrivateOrLoopbackHost(hostname) {
  const lower = String(hostname || '').toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower === '169.254.169.254' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(lower)) {
    const parts = lower.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
  }
  return false;
}

function getValidatedMixpayBaseUrl() {
  const raw = (ENV.MIXPAY_API || '').trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (isPrivateOrLoopbackHost(parsed.hostname)) return null;
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

function isSafeHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (isPrivateOrLoopbackHost(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

function buildSafeReturnUrl(rawReturnUrl, reference, reqHeaders) {
  const candidate =
    typeof rawReturnUrl === 'string' && rawReturnUrl.trim()
      ? rawReturnUrl.trim()
      : (ENV.APP_URL || '').trim();

  if (!candidate) return undefined;

  try {
    const parsed = new URL(candidate);
    const reqHost = String(
      getHeaderValue(reqHeaders, 'x-forwarded-host') ||
        getHeaderValue(reqHeaders, 'host') ||
        ''
    )
      .split(',')[0]
      .trim();
    const isSameHost = Boolean(reqHost && parsed.host === reqHost);

    if (parsed.protocol !== 'https:' && !(isSameHost && parsed.protocol === 'http:')) {
      return undefined;
    }
    if (!isSameHost && isPrivateOrLoopbackHost(parsed.hostname)) {
      return undefined;
    }

    // Canonicalize workers.dev / www return URLs to the main domain so AmPay's
    // allowlisted redirect (mauliservices.in) applies and the customer is
    // auto-redirected back to the website after paying.
    if (
      parsed.hostname.endsWith('.workers.dev') ||
      parsed.hostname === 'www.mauliservices.in' ||
      parsed.hostname === 'mauliservices.in'
    ) {
      let canonicalHost = 'mauliservices.in';
      try {
        const appUrl = (ENV.APP_URL || '').trim();
        if (appUrl) canonicalHost = new URL(appUrl).host || canonicalHost;
      } catch { /* keep default */ }
      parsed.protocol = 'https:';
      parsed.host = canonicalHost;
    }
    parsed.hash = '';
    parsed.searchParams.set('payment_ref', reference);
    return parsed.toString();
  } catch {
    return undefined;
  }
}

const TX_ID_RE = /^[a-fA-F0-9]{16,40}$/;

function buildSafeOrigin(rawOrigin, reqHeaders) {
  const candidate =
    typeof rawOrigin === 'string' && rawOrigin.trim()
      ? rawOrigin.trim()
      : (ENV.APP_URL || '').trim();
  if (!candidate) return undefined;
  try {
    const parsed = new URL(candidate);
    const reqHost = String(
      getHeaderValue(reqHeaders, 'x-forwarded-host') ||
        getHeaderValue(reqHeaders, 'host') ||
        ''
    )
      .split(',')[0]
      .trim();
    const isSameHost = Boolean(reqHost && parsed.host === reqHost);
    if (parsed.protocol !== 'https:' && !(isSameHost && parsed.protocol === 'http:')) {
      return undefined;
    }
    if (!isSameHost && isPrivateOrLoopbackHost(parsed.hostname)) {
      return undefined;
    }
    return parsed.origin;
  } catch {
    return undefined;
  }
}

function getSafeOriginFromUrl(rawUrl) {
  if (!rawUrl) return '';
  try {
    return new URL(rawUrl).origin;
  } catch {
    return '';
  }
}

// ---- MixPay / AmPay v1 Helpers ----
function normalizeRemoteStatus(rawStatus) {
  if (typeof rawStatus !== 'string') return null;
  const s = rawStatus.trim().toLowerCase();
  if (['paid', 'succeeded', 'success', 'completed', 'captured', 'verified', 'settled'].includes(s)) {
    return 'paid';
  }
  if (s === 'cancelled' || s === 'canceled') return 'cancelled';
  if (s === 'expired') return 'expired';
  if (['failed', 'declined', 'rejected'].includes(s)) {
    return 'failed';
  }
  if (['created', 'link_ready', 'initializing', 'qr_ready', 'pending', 'unknown', 'open', 'processing', 'awaiting_payment', 'initiated'].includes(s)) {
    return 'pending';
  }
  return null;
}

function isFinalStatus(normalizedStatus) {
  return ['paid', 'failed', 'cancelled', 'expired'].includes(normalizedStatus);
}

function extractTxObject(data, reference) {
  if (!data || typeof data !== 'object') return null;
  if (data.data?.transaction && typeof data.data.transaction === 'object') {
    return data.data.transaction;
  }
  if (data.transaction && typeof data.transaction === 'object') {
    return data.transaction;
  }
  const inner = data.data && !Array.isArray(data.data) && typeof data.data === 'object' ? data.data : data;
  if (inner.status || inner.id || inner.paymentUrl) {
    return inner;
  }
  const list = Array.isArray(data.data)
    ? data.data
    : Array.isArray(data.transactions)
      ? data.transactions
      : Array.isArray(data.payments)
        ? data.payments
        : Array.isArray(data.items)
          ? data.items
          : null;
  if (list && reference) {
    return (
      list.find((item) => item && typeof item === 'object' && item.reference === reference) ||
      null
    );
  }
  return null;
}

function mapAmpayErrorCode(code, fallbackMessage, redirectOrigin) {
  switch (String(code || '').toUpperCase()) {
    case 'REDIRECT_NOT_ALLOWED':
      return 'पेमेंट पेज उघडता आले नाही. कृपया पुन्हा प्रयत्न करा.';
    case 'ORIGIN_NOT_ALLOWED':
      return 'पेमेंट पेज उघडता आले नाही. कृपया पुन्हा प्रयत्न करा.';
    case 'API_KEY_INVALID':
    case 'API_KEY_EXPIRED':
      return 'AmPay API Key (MIXPAY_KEY) अवैध किंवा मुदतबाह्य आहे. कृपया Vercel Env मध्ये तपासा.';
    case 'INSUFFICIENT_SCOPE':
      return 'AmPay API Key ला आवश्यक परवानगी (payments:write / payments:read) नाही.';
    case 'LIVE_NOT_ACTIVE':
    case 'ACCOUNT_INACTIVE':
      return 'तुमचे AmPay Live खाते सध्या सक्रिय नाही. कृपया AmPay डॅशबोर्ड तपासा.';
    case 'INSUFFICIENT_BALANCE':
      return '₹९९ पेक्षा जास्त रकमेसाठी AmPay वॉलेटमध्ये किमान ₹२ शिल्लक असणे आवश्यक आहे.';
    case 'IDEMPOTENCY_CONFLICT':
    case 'OPERATION_IN_PROGRESS':
      return 'ही पेमेंट विनंती आधीच प्रक्रियेत आहे. कृपया काही सेकंदांनी पुन्हा प्रयत्न करा.';
    case 'RATE_LIMITED':
      return 'खूप जास्त विनंत्या आल्या आहेत. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.';
    case 'TRANSACTION_NOT_FOUND':
      return 'हा पेमेंट व्यवहार AmPay सर्व्हरवर सापडला नाही.';
    default:
      return fallbackMessage || 'पेमेंट गेटवेकडून त्रुटी आली. कृपया पुन्हा प्रयत्न करा.';
  }
}

async function fetchAmpayJson(url, options) {
  const res = await fetch(url, options);
  const text = await res.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = {};
  }
  return { res, json };
}

/**
 * Official AmPay / MixPay v1 status verification.
 * 1. Uses GET /payment/{id} if we know the 24-hex transaction id.
 * 2. Otherwise uses POST /payment/all with { search: reference, limit: 10 } (recovers cleanly from Vercel cold starts!).
 * 3. Calls POST /payment/{id}/check only when still non-final AND throttled (>= 10s, or >= 3s when forceCheck=true).
 */
async function checkMixpayRemoteStatus(reference, upstreamId, { forceCheck = false, lastLiveCheckAt = 0 } = {}) {
  const apiBase = getValidatedMixpayBaseUrl();
  const apiKey = (ENV.MIXPAY_KEY || '').trim();
  if (!apiBase || !apiKey) return null;

  const authHeaders = {
    Authorization: `Bearer ${apiKey}`,
    Accept: 'application/json',
  };

  let tx = null;
  let knownId = upstreamId && TX_ID_RE.test(upstreamId) ? upstreamId : '';

  // Step 1: Fast stored lookup by 24-hex transaction id
  if (knownId) {
    try {
      const { res, json } = await fetchAmpayJson(`${apiBase}/payment/${encodeURIComponent(knownId)}`, {
        method: 'GET',
        headers: authHeaders,
      });
      if (res.ok) {
        const candidate = extractTxObject(json, reference);
        if (candidate && (!candidate.reference || candidate.reference === reference)) {
          tx = candidate;
        }
      }
    } catch {
      // Fall through to search
    }
  }

  // Step 2: Serverless cold-start recovery via official POST /payment/all search
  if (!tx) {
    try {
      const { res, json } = await fetchAmpayJson(`${apiBase}/payment/all`, {
        method: 'POST',
        headers: {
          ...authHeaders,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ search: reference, limit: 10 }),
      });
      if (res.ok) {
        const found = extractTxObject(json, reference);
        if (found && found.reference === reference) {
          tx = found;
          if (typeof found.id === 'string' && TX_ID_RE.test(found.id)) {
            knownId = found.id;
          }
        }
      }
    } catch {
      // Ignore transient errors
    }
  }

  let normalized = normalizeRemoteStatus(tx?.status);
  let didLiveCheck = false;

  // Step 3: Ask gateway directly via official POST /payment/{id}/check only when non-final and throttled
  const now = Date.now();
  const minCooldown = forceCheck ? 1500 : 6000;
  const shouldRunLiveCheck =
    Boolean(knownId) &&
    (!normalized || !isFinalStatus(normalized)) &&
    now - (lastLiveCheckAt || 0) >= minCooldown;

  if (shouldRunLiveCheck) {
    try {
      didLiveCheck = true;
      const { res, json } = await fetchAmpayJson(`${apiBase}/payment/${encodeURIComponent(knownId)}/check`, {
        method: 'POST',
        headers: {
          ...authHeaders,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const checked = extractTxObject(json, reference);
        if (checked) {
          tx = checked;
          normalized = normalizeRemoteStatus(checked.status) || normalized;
        }
      }
    } catch {
      // Keep previous stored status
    }
  }

  if (!tx && !normalized) return null;

  return {
    status: normalized || 'pending',
    rawStatus: typeof tx?.status === 'string' ? tx.status : undefined,
    final: Boolean(tx?.final) || isFinalStatus(normalized),
    upstreamId: typeof tx?.id === 'string' ? tx.id : knownId || undefined,
    amount: tx?.amount !== undefined ? String(tx.amount) : undefined,
    amountPaise: typeof tx?.amountPaise === 'number' ? tx.amountPaise : undefined,
    paidAt: typeof tx?.paidAt === 'string' ? tx.paidAt : undefined,
    mode: typeof tx?.mode === 'string' ? tx.mode : undefined,
    didLiveCheck,
    verifiedBy: didLiveCheck ? 'api_check' : 'api',
  };
}

async function verifyMixpaySignature(rawBody, header, secret, toleranceSeconds = 300) {
  const match = /^t=(\d+),v1=([a-f0-9]{64})$/.exec(header || '');
  if (!match) return false;
  const [, t, v1] = match;
  if (Math.abs(Date.now() / 1000 - Number(t)) > toleranceSeconds) return false;
  const expected = await hmacHex(secret, `${t}.${rawBody}`);
  return timingSafeEqualStr(v1, expected);
}

// ---- Portal Store & Admin Auth ----
async function readPortalStore() {
  if (KV) {
    try {
      const parsed = await KV.get('portal-store', 'json');
      if (parsed && typeof parsed === 'object') {
        memoryStore = {
          adminCredential: parsed.adminCredential || null,
          settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : null,
          centers: Array.isArray(parsed.centers) ? parsed.centers : [],
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
        };
        return memoryStore;
      }
    } catch (err) { console.warn('KV read warning:', err?.message || 'unknown'); }
  }
  return memoryStore || { adminCredential: null, settings: null, centers: [], updatedAt: '' };
}
async function writePortalStore(next) {
  next.updatedAt = new Date().toISOString();
  memoryStore = next;
  if (KV) {
    try { await KV.put('portal-store', JSON.stringify(next)); }
    catch (err) { console.warn('KV write warning:', err?.message || 'unknown'); }
  }
}
// Orders + webhook dedupe: KV when bound, in-memory otherwise
async function getOrder(reference) {
  if (KV) { try { const o = await KV.get(`order:${reference}`, 'json'); if (o) return o; } catch {} }
  return warmOrders.get(reference) || null;
}
async function saveOrder(order) {
  warmOrders.set(order.reference, order);
  pruneWarmMaps();
  if (KV) { try { await KV.put(`order:${order.reference}`, JSON.stringify(order), { expirationTtl: 60 * 60 * 24 * 90 }); } catch {} }
}
async function webhookSeen(key) {
  if (processedWebhookEvents.has(key)) return true;
  if (KV) { try { return Boolean(await KV.get(`webhook:${key}`)); } catch {} }
  return false;
}
async function markWebhook(key) {
  processedWebhookEvents.add(key);
  if (KV) { try { await KV.put(`webhook:${key}`, '1', { expirationTtl: 60 * 60 * 24 * 30 }); } catch {} }
}

async function pbkdf2Hex(password, saltHex) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: hexToBytes(saltHex), iterations: 100000, hash: 'SHA-256' }, key, 512);
  return bytesToHex(bits);
}
async function hashPassword(password, existingSalt) {
  const salt = existingSalt || randomHex(16);
  return { salt, hash: await pbkdf2Hex(password, salt) };
}
async function verifyPasswordAgainstHash(password, salt, expectedHex) {
  try { return timingSafeEqualStr(await pbkdf2Hex(password, salt), expectedHex); } catch { return false; }
}

async function constantTimeStringEqual(a, b) {
  const ha = bytesToHex(await crypto.subtle.digest('SHA-256', enc.encode(String(a))));
  const hb = bytesToHex(await crypto.subtle.digest('SHA-256', enc.encode(String(b))));
  return timingSafeEqualStr(ha, hb);
}

async function getAdminAuthStatus() {
  const envPassword = (ENV.ADMIN_PASSWORD || '').trim();
  const envAdminId = (ENV.ADMIN_ID || 'admin').trim() || 'admin';
  if (envPassword) {
    return {
      configuredViaEnv: true,
      needsSetup: false,
      adminIdHint: envAdminId,
      storageMode: getStorageMode(),
    };
  }
  const store = await readPortalStore();
  if (store.adminCredential?.hash && store.adminCredential?.salt) {
    return {
      configuredViaEnv: false,
      needsSetup: false,
      adminIdHint: store.adminCredential.adminId || 'admin',
      storageMode: getStorageMode(),
    };
  }
  return {
    configuredViaEnv: false,
    needsSetup: true,
    adminIdHint: 'admin',
    storageMode: getStorageMode(),
  };
}

async function verifyAdminCredentials(enteredId, enteredPassword) {
  const normalizedId = String(enteredId || '').trim().toLowerCase();
  const envPassword = (ENV.ADMIN_PASSWORD || '').trim();
  const envAdminId = (ENV.ADMIN_ID || 'admin').trim() || 'admin';

  if (envPassword) {
    const idOk = !normalizedId || (await constantTimeStringEqual(normalizedId, envAdminId.toLowerCase()));
    const passOk = await constantTimeStringEqual(enteredPassword, envPassword);
    return { ok: idOk && passOk, adminId: envAdminId };
  }

  const store = await readPortalStore();
  if (!store.adminCredential) {
    return { ok: false, adminId: '' };
  }
  const storedId = (store.adminCredential.adminId || 'admin').trim();
  const idOk = !normalizedId || (await constantTimeStringEqual(normalizedId, storedId.toLowerCase()));
  const passOk = await verifyPasswordAgainstHash(enteredPassword, store.adminCredential.salt, store.adminCredential.hash);
  return { ok: idOk && passOk, adminId: storedId };
}

async function issueAdminToken(adminId, ttlMs = 24 * 60 * 60 * 1000) {
  const now = Date.now();
  const payload = b64urlEncode(JSON.stringify({ sub: adminId, iat: now, exp: now + ttlMs }));
  const sig = await hmacB64url(getSessionSecret(), payload);
  return `${payload}.${sig}`;
}

async function verifyAdminToken(token) {
  if (!token || typeof token !== 'string') return { valid: false };
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payload, sig] = parts;
  if (!payload || !sig) return { valid: false };
  const expectedSig = await hmacB64url(getSessionSecret(), payload);
  if (!timingSafeEqualStr(sig, expectedSig)) return { valid: false };
  try {
    const decoded = JSON.parse(b64urlDecode(payload));
    if (!decoded || typeof decoded.exp !== 'number' || Date.now() > decoded.exp) return { valid: false };
    if (typeof decoded.sub !== 'string' || !decoded.sub.trim()) return { valid: false };
    return { valid: true, adminId: decoded.sub };
  } catch { return { valid: false }; }
}

async function requireAdminRequest(req) {
  const authHeader = getHeaderValue(req.headers, 'authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  if (!match) return { ok: false };
  const verified = await verifyAdminToken(match[1].trim());
  return verified.valid ? { ok: true, adminId: verified.adminId } : { ok: false };
}

const clampStr = (val, maxLen, fallback = '') =>
  typeof val === 'string' ? val.slice(0, maxLen) : fallback.slice(0, maxLen);

const clampNum = (val, min, max, fallback) => {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};

const isBool = (val, fallback = false) => (typeof val === 'boolean' ? val : fallback);

function sanitizePublicSettings(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const w = raw.watermark && typeof raw.watermark === 'object' ? raw.watermark : {};
  const p = raw.payment && typeof raw.payment === 'object' ? raw.payment : {};
  const f = p.docFees && typeof p.docFees === 'object' ? p.docFees : {};
  const tf = p.toolFees && typeof p.toolFees === 'object' ? p.toolFees : {};
  const m = p.mixpay && typeof p.mixpay === 'object' ? p.mixpay : {};
  const a = raw.antiCopy && typeof raw.antiCopy === 'object' ? raw.antiCopy : {};
  const b = raw.branding && typeof raw.branding === 'object' ? raw.branding : {};
  const h = raw.headerButtons && typeof raw.headerButtons === 'object' ? raw.headerButtons : {};
  const an = raw.announcement && typeof raw.announcement === 'object' ? raw.announcement : {};
  const t = raw.tabs && typeof raw.tabs === 'object' ? raw.tabs : {};
  const ad = raw.adsense && typeof raw.adsense === 'object' ? raw.adsense : {};
  const to = raw.textOverrides && typeof raw.textOverrides === 'object' ? raw.textOverrides : {};

  return {
    watermark: {
      enabled: isBool(w.enabled, true),
      text: 'MAULISERVICES.IN',
      subText: 'डिजिटल फॉर्म्स, PDF, फोटो व सेवा टूल्स पोर्टल',
      opacity: clampNum(w.opacity, 0, 1, 0.25),
      color: clampStr(w.color, 32, '#b91c1c'),
      fontSize: clampNum(w.fontSize, 8, 120, 30),
      rotation: clampNum(w.rotation, -180, 180, -30),
      antiScreenshotEnabled: isBool(w.antiScreenshotEnabled, true),
    },
    payment: {
      isPaymentSystemActive: isBool(p.isPaymentSystemActive, true),
      enforcePaidLogin: isBool(p.enforcePaidLogin, false),
      autoApproveNewRegistrations: isBool(p.autoApproveNewRegistrations, true),
      isPayPerPageActive: isBool(p.isPayPerPageActive, true),
      perPageFee: clampNum(p.perPageFee, 0, 50000, 10),
      isWalletActive: isBool(p.isWalletActive, false),
      isSubscriptionActive: isBool(p.isSubscriptionActive, false),
      monthlyPlanPrice: clampNum(p.monthlyPlanPrice, 0, 100000, 199),
      quarterlyPlanPrice: clampNum(p.quarterlyPlanPrice, 0, 100000, 499),
      yearlyPlanPrice: clampNum(p.yearlyPlanPrice, 0, 200000, 1199),
      lifetimePlanPrice: clampNum(p.lifetimePlanPrice, 0, 500000, 2999),
      upiId: clampStr(p.upiId, 120),
      payeeName: clampStr(p.payeeName, 200),
      customQrCodeUrl: clampStr(p.customQrCodeUrl, 500000),
      allowFreeWatermarkedPrint: isBool(p.allowFreeWatermarkedPrint, true),
      docFees: {
        stCasteFee: clampNum(f.stCasteFee, 0, 50000, 20),
        obcScFee: clampNum(f.obcScFee, 0, 50000, 20),
        incomeFee: clampNum(f.incomeFee, 0, 50000, 10),
        selfDeclFee: clampNum(f.selfDeclFee, 0, 50000, 10),
        panCardFee: clampNum(f.panCardFee, 0, 50000, 15),
        krushiFee: clampNum(f.krushiFee, 0, 50000, 10),
        gharkulFee: clampNum(f.gharkulFee, 0, 50000, 20),
        shoksandeshFee: clampNum(f.shoksandeshFee, 0, 50000, 10),
      },
      enableShopQrPayment: isBool(p.enableShopQrPayment, false),
      requireStrictUtrVerification: isBool(p.requireStrictUtrVerification, false),
      mixpay: {
        enabled: isBool(m.enabled, true),
      },
      toolFeesEnabled: isBool(p.toolFeesEnabled, true),
      toolFees: {
        pvcCropFee: clampNum(tf.pvcCropFee, 0, 50000, 0),
        farmerIdCardFee: clampNum(tf.farmerIdCardFee, 0, 50000, 0),
        passportFee: clampNum(tf.passportFee, 0, 50000, 0),
        bgRemoverFee: clampNum(tf.bgRemoverFee, 0, 50000, 0),
        photoResizerFee: clampNum(tf.photoResizerFee, 0, 50000, 0),
        pdfCompressFee: clampNum(tf.pdfCompressFee, 0, 50000, 0),
        pdfIncreaseFee: clampNum(tf.pdfIncreaseFee, 0, 50000, 0),
        pdfToJpgFee: clampNum(tf.pdfToJpgFee, 0, 50000, 0),
        jpgToPdfFee: clampNum(tf.jpgToPdfFee, 0, 50000, 0),
        pdfMergeSplitFee: clampNum(tf.pdfMergeSplitFee, 0, 50000, 0),
        docScannerFee: clampNum(tf.docScannerFee, 0, 50000, 0),
        photoSigJoinerFee: clampNum(tf.photoSigJoinerFee, 0, 50000, 0),
        pdfProFee: clampNum(tf.pdfProFee, 0, 50000, 0),
        imageProFee: clampNum(tf.imageProFee, 0, 50000, 0),
        utilitiesFee: clampNum(tf.utilitiesFee, 0, 50000, 0),
        photoPrintFee: clampNum(tf.photoPrintFee, 0, 50000, 0),
        creativeStudioFee: clampNum(tf.creativeStudioFee, 0, 50000, 0),
      },
    },
    antiCopy: {
      disableRightClick: isBool(a.disableRightClick, true),
      disableInspectShortcuts: isBool(a.disableInspectShortcuts, true),
      disableTextSelection: isBool(a.disableTextSelection, false),
    },
    branding: {
      portalTitle: (() => {
        const raw = clampStr(b.portalTitle, 200).trim();
        if (!raw || raw === 'आपले सरकार सेवा केंद्र' || raw === 'mauliservices.in - आपले सरकार सेवा केंद्र') {
          return 'MAULISERVICES.IN';
        }
        return raw;
      })(),
      portalTagline: clampStr(b.portalTagline, 300),
      headerBadgeText: clampStr(b.headerBadgeText, 100),
      headerLogoText: clampStr(b.headerLogoText, 40) || 'M',
      centerName: clampStr(b.centerName, 250),
      centerAddress: clampStr(b.centerAddress, 400),
      centerContact: clampStr(b.centerContact, 60),
      supportWhatsapp: clampStr(b.supportWhatsapp, 60),
      centerLogoUrl: clampStr(b.centerLogoUrl, 500000),
      asskLogoOption: ['official_assk', 'custom_uploaded', 'csc_logo', 'none'].includes(b.asskLogoOption)
        ? b.asskLogoOption
        : 'official_assk',
      customAsskLogoUrl: clampStr(b.customAsskLogoUrl, 500000),
    },
    headerButtons: {
      showDemoButton: isBool(h.showDemoButton, true),
      showResetButton: isBool(h.showResetButton, true),
      showProfilesButton: isBool(h.showProfilesButton, true),
      showWalletButton: isBool(h.showWalletButton, false),
      showAuthButton: isBool(h.showAuthButton, false),
      showPageNavigation: isBool(h.showPageNavigation, true),
      showFormSelector: isBool(h.showFormSelector, true),
    },
    announcement: {
      enabled: isBool(an.enabled, true),
      message: clampStr(an.message, 600),
      type: ['info', 'warning', 'success'].includes(an.type) ? an.type : 'info',
    },
    tabs: {
      stFormEnabled: isBool(t.stFormEnabled, true),
      stFormLabel: clampStr(t.stFormLabel, 180),
      obcFormEnabled: isBool(t.obcFormEnabled, true),
      obcFormLabel: clampStr(t.obcFormLabel, 180),
      incomeFormEnabled: isBool(t.incomeFormEnabled, true),
      incomeFormLabel: clampStr(t.incomeFormLabel, 180),
      selfDeclFormEnabled: isBool(t.selfDeclFormEnabled, true),
      selfDeclFormLabel: clampStr(t.selfDeclFormLabel, 180),
      panFormEnabled: isBool(t.panFormEnabled, true),
      panFormLabel: clampStr(t.panFormLabel, 180),
      krushiFormEnabled: isBool(t.krushiFormEnabled, true),
      krushiFormLabel: clampStr(t.krushiFormLabel, 180),
      gharkulFormEnabled: isBool(t.gharkulFormEnabled, true),
      gharkulFormLabel: clampStr(t.gharkulFormLabel, 180),
      shoksandeshEnabled: isBool(t.shoksandeshEnabled, true),
      shoksandeshLabel: clampStr(t.shoksandeshLabel, 180),
      digitalToolsEnabled: isBool(t.digitalToolsEnabled, true),
      digitalToolsLabel: clampStr(t.digitalToolsLabel, 180),
      tabCenter: clampStr(t.tabCenter, 80),
      tabApplicant: clampStr(t.tabApplicant, 80),
      tabFamily: clampStr(t.tabFamily, 80),
      tabEducation: clampStr(t.tabEducation, 80),
      tabOther: clampStr(t.tabOther, 80),
      tabVanshaval: clampStr(t.tabVanshaval, 80),
      tabSignatures: clampStr(t.tabSignatures, 80),
      tabIncome: clampStr(t.tabIncome, 80),
      tabSelfDecl: clampStr(t.tabSelfDecl, 80),
      tabPanCard: clampStr(t.tabPanCard, 80),
    },
    adsense: {
      enabled: isBool(ad.enabled, true),
      publisherId: clampStr(ad.publisherId, 80),
      showTopBanner: isBool(ad.showTopBanner, true),
      showSidebarBanner: isBool(ad.showSidebarBanner, true),
      showBottomBanner: isBool(ad.showBottomBanner, true),
    },
    textOverrides: {
      governmentTitle: clampStr(to.governmentTitle, 160),
      affidavitTitle: clampStr(to.affidavitTitle, 160),
      vanshavalTitle: clampStr(to.vanshavalTitle, 160),
      submitButtonText: clampStr(to.submitButtonText, 80),
      printButtonText: clampStr(to.printButtonText, 120),
    },
  };
}

function sanitizeCenters(raw) {
  if (!Array.isArray(raw) || raw.length > 500) return null;
  const result = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const id = clampStr(item.id, 64).trim();
    if (!id || !/^[a-zA-Z0-9_-]{2,64}$/.test(id)) continue;
    result.push({
      id,
      password: clampStr(item.password, 128),
      centerName: clampStr(item.centerName, 200),
      ownerName: clampStr(item.ownerName, 150),
      mobile: clampStr(item.mobile, 25),
      village: clampStr(item.village, 120),
      taluka: clampStr(item.taluka, 120),
      district: clampStr(item.district, 120),
      plan: ['monthly', 'quarterly', 'yearly', 'lifetime'].includes(item.plan) ? item.plan : 'yearly',
      amountPaid: clampNum(item.amountPaid, 0, 500000, 0),
      utrNumber: clampStr(item.utrNumber, 80),
      registeredAt: clampStr(item.registeredAt, 64),
      expiresAt: clampStr(item.expiresAt, 64),
      status: ['active', 'pending', 'suspended'].includes(item.status) ? item.status : 'active',
      ...(item.lastLoginAt ? { lastLoginAt: clampStr(item.lastLoginAt, 64) } : {}),
    });
  }
  return result;
}

function resolveApiPath(req) {
  const url = new URL(req.url || '/', 'http://localhost');
  const queryPath = url.searchParams.get('__path');
  const raw = queryPath
    ? `/api/${String(queryPath).replace(/^\/+/, '')}`
    : url.pathname;
  return raw.replace(/\/+$/, '') || '/api';
}

async function handleApi(req, res) {
  try {
    const method = String(req.method || 'GET').toUpperCase();
    const pathname = resolveApiPath(req);

    // 1. GET /api/payment/config
    if (pathname === '/api/payment/config') {
      if (method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' });
      const apiConfigured = Boolean(getValidatedMixpayBaseUrl());
      const keyConfigured = Boolean((ENV.MIXPAY_KEY || '').trim());
      const webhookSecretConfigured = Boolean((ENV.MIXPAY_WEBHOOK_SECRET || '').trim());
      const appUrlConfigured = Boolean((ENV.APP_URL || '').trim());
      return sendJson(res, 200, {
        provider: 'ampay-mixpay',
        apiVersion: 'v1',
        apiConfigured,
        keyConfigured,
        webhookSecretConfigured,
        appUrlConfigured,
        ready: apiConfigured && keyConfigured && webhookSecretConfigured,
      });
    }

    // 2. POST /api/payment/webhook (official AmPay / MixPay v1 raw-body HMAC-SHA256 verification)
    if (pathname === '/api/payment/webhook') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
      const secret = (ENV.MIXPAY_WEBHOOK_SECRET || '').trim();
      if (!secret) {
        return sendJson(res, 503, { error: 'Webhook secret not configured on server' });
      }
      let rawBody = '';
      try {
        rawBody = await readRawBody(req, 1024 * 1024);
      } catch {
        return sendJson(res, 413, { error: 'Webhook payload too large' });
      }
      const signatureHeader =
        getHeaderValue(req.headers, 'x-mixpay-signature') ||
        getHeaderValue(req.headers, 'mixpay-signature') ||
        getHeaderValue(req.headers, 'x-ampay-signature');

      if (!rawBody || !await verifyMixpaySignature(rawBody, signatureHeader, secret)) {
        return sendJson(res, 401, { error: 'Invalid webhook signature' });
      }

      let payload;
      try {
        payload = JSON.parse(rawBody);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON payload' });
      }

      const deliveryId = String(getHeaderValue(req.headers, 'x-mixpay-delivery') || '').trim();
      const eventId = typeof payload.id === 'string' ? payload.id.trim() : '';
      const dedupeKeys = [deliveryId && `del:${deliveryId}`, eventId && `evt:${eventId}`].filter(Boolean);
      let dup = false; for (const k of dedupeKeys) { if (await webhookSeen(k)) dup = true; }
      if (dup) {
        return sendJson(res, 200, { received: true, duplicate: true });
      }

      const eventType = String(
        getHeaderValue(req.headers, 'x-mixpay-event') || payload.event || payload.type || ''
      ).trim();

      if (eventType === 'webhook.ping') {
        for (const k of dedupeKeys) await markWebhook(k);
        pruneWarmMaps();
        return sendJson(res, 200, { received: true, ping: true });
      }

      // Official AmPay v1 schema: payload.data.transaction.{ id, status, amountPaise, reference }
      const tx =
        payload.data?.transaction ||
        payload.data?.object ||
        payload.data?.payment ||
        payload.data ||
        {};
      const referenceRaw = tx.reference || payload.reference || '';
      const reference = typeof referenceRaw === 'string' ? referenceRaw.trim() : '';
      const upstreamIdRaw = tx.id || tx.paymentId || payload.data?.id || '';
      const upstreamId = typeof upstreamIdRaw === 'string' ? upstreamIdRaw.trim() : undefined;
      const amountPaise = typeof tx.amountPaise === 'number' ? tx.amountPaise : undefined;
      const txStatus = normalizeRemoteStatus(tx.status);

      if (reference && REFERENCE_RE.test(reference)) {
        const existing = await getOrder(reference);
        const now = Date.now();
        const isPaid =
          ['payment.succeeded', 'payment.paid', 'payment.completed'].includes(eventType) ||
          txStatus === 'paid';
        const isTerminalFailure =
          ['payment.failed', 'payment.expired', 'payment.cancelled'].includes(eventType) ||
          ['failed', 'expired', 'cancelled'].includes(txStatus || '');

        if (isPaid) {
          const amountStr =
            typeof tx.amount === 'string'
              ? tx.amount
              : amountPaise !== undefined
                ? (amountPaise / 100).toFixed(2)
                : existing?.amount || '';
          if (existing) {
            existing.status = 'paid';
            existing.final = true;
            existing.verifiedBy = 'webhook';
            existing.upstreamId = existing.upstreamId || upstreamId;
            existing.amountPaise = existing.amountPaise ?? amountPaise;
            if (!existing.amount && amountStr) existing.amount = amountStr;
            existing.mode = payload.mode || existing.mode;
            existing.updatedAt = now;
          } else {
            await saveOrder({
              reference,
              upstreamId,
              amount: amountStr,
              amountPaise,
              description: 'Verified via webhook',
              status: 'paid',
              final: true,
              mode: payload.mode,
              verifiedBy: 'webhook',
              createdAt: now,
              updatedAt: now,
            });
          }
        } else if (isTerminalFailure) {
          const failStatus =
            eventType === 'payment.cancelled' || txStatus === 'cancelled'
              ? 'cancelled'
              : eventType === 'payment.expired' || txStatus === 'expired'
                ? 'expired'
                : 'failed';
          if (existing && existing.status !== 'paid') {
            existing.status = failStatus;
            existing.final = true;
            existing.verifiedBy = 'webhook';
            existing.upstreamId = existing.upstreamId || upstreamId;
            existing.updatedAt = now;
          } else if (!existing) {
            await saveOrder({
              reference,
              upstreamId,
              amount: amountPaise !== undefined ? (amountPaise / 100).toFixed(2) : '',
              amountPaise,
              description: 'Verified via webhook',
              status: failStatus,
              final: true,
              mode: payload.mode,
              verifiedBy: 'webhook',
              createdAt: now,
              updatedAt: now,
            });
          }
        }
      }

      if (reference && REFERENCE_RE.test(reference)) { const cur = warmOrders.get(reference); if (cur) await saveOrder(cur); }
      for (const k of dedupeKeys) await markWebhook(k);
      pruneWarmMaps();
      return sendJson(res, 200, { received: true });
    }

    // 3. POST /api/payment/create (official AmPay / MixPay v1 contract + optional Checkout.js session)
    if (pathname === '/api/payment/create') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
      const apiBase = getValidatedMixpayBaseUrl();
      const apiKey = (ENV.MIXPAY_KEY || '').trim();
      if (!apiBase || !apiKey) {
        return sendJson(res, 503, {
          error: 'AmPay / MixPay सर्व्हर Environment Variables (MIXPAY_API, MIXPAY_KEY) अजून सेट केलेल्या नाहीत.',
        });
      }

      let body = {};
      try {
        body = await readJsonBody(req, 1024 * 1024);
      } catch (err) {
        const tooLarge = err instanceof Error && err.message === 'Payload too large';
        return sendJson(res, tooLarge ? 413 : 400, { error: tooLarge ? 'Request body too large' : 'Invalid JSON body' });
      }

      const rawAmount = Number(body?.amount);
      if (!Number.isFinite(rawAmount) || rawAmount < 1 || rawAmount > 50000) {
        return sendJson(res, 400, { error: 'वैध रक्कम प्रविष्ट करा (₹1 ते ₹50,000).' });
      }

      const amount = rawAmount.toFixed(2);
      const rawDesc = typeof body?.description === 'string' ? body.description.trim() : '';
      const description = (rawDesc || 'MAULISERVICES.IN Form Payment').slice(0, 200);
      const reference = `ms-${Date.now()}-${randomHex(4)}`;
      const redirectUrl = buildSafeReturnUrl(body?.returnUrl, reference, req.headers);
      const redirectOrigin = getSafeOriginFromUrl(redirectUrl);
      const embedOrigin = buildSafeOrigin(body?.origin || redirectUrl, req.headers);
      const endpoint = `${apiBase}/payment/create`;

      // Optional sanitized customer info
      let customer;
      if (body?.customer && typeof body.customer === 'object') {
        const cName = clampStr(body.customer.name, 80).trim();
        const cEmail = clampStr(body.customer.email, 120).trim();
        const cPhone = String(body.customer.phone || '').replace(/\D/g, '').slice(-10);
        const built = {};
        if (cName) built.name = cName;
        if (cEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cEmail)) built.email = cEmail;
        if (cPhone.length === 10) built.phone = cPhone;
        if (Object.keys(built).length > 0) customer = built;
      }

      const postCreate = async (includeRedirect) => {
        const payload = { amount, reference, description };
        if (customer) payload.customer = customer;
        if (includeRedirect && redirectUrl) {
          payload.redirectUrl = redirectUrl;
        }
        return fetchAmpayJson(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Idempotency-Key': reference,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });
      };

      try {
        let { res: upstreamRes, json: data } = await postCreate(Boolean(redirectUrl));
        let redirectUrlAccepted = Boolean(redirectUrl);
        let redirectWarning = null;

        // If AmPay rejects redirectUrl because origin isn't allowlisted yet, retry ONCE without it
        // AND surface an explicit warning so the admin knows to add it in Setup → Redirect URLs.
        const errCode = String(data?.meta?.code || '').toUpperCase();
        if (
          !upstreamRes.ok &&
          redirectUrl &&
          upstreamRes.status === 400 &&
          errCode === 'REDIRECT_NOT_ALLOWED'
        ) {
          redirectWarning = 'REDIRECT_NOT_ALLOWED';
          redirectUrlAccepted = false;
          const retry = await postCreate(false);
          upstreamRes = retry.res;
          data = retry.json;
        }

        if (!upstreamRes.ok) {
          const finalErrCode = String(data?.meta?.code || '').toUpperCase();
          const upstreamMsg =
            typeof data?.message === 'string'
              ? data.message
              : typeof data?.error === 'string'
                ? data.error
                : '';
          const friendly = mapAmpayErrorCode(finalErrCode, upstreamMsg, redirectOrigin);
          return sendJson(res, upstreamRes.status === 409 ? 409 : 502, {
            error: friendly,
            code: finalErrCode || undefined,
          });
        }

        const tx = data?.data && typeof data.data === 'object' ? data.data : data;
        const paymentUrl = typeof tx?.paymentUrl === 'string' ? tx.paymentUrl : '';
        if (!paymentUrl || !isSafeHttpsUrl(paymentUrl)) {
          return sendJson(res, 502, { error: 'पेमेंट गेटवेकडून वैध paymentUrl मिळाली नाही.' });
        }

        const upstreamId =
          typeof tx?.id === 'string' && tx.id.trim() ? tx.id.trim() : undefined;
        const amountPaise =
          typeof tx?.amountPaise === 'number' ? tx.amountPaise : Math.round(rawAmount * 100);
        const now = Date.now();

        const subPlan = ['monthly', 'quarterly', 'yearly', 'lifetime'].includes(String(body?.subscriptionPlan || ''))
          ? String(body.subscriptionPlan)
          : undefined;

        await saveOrder({
          reference,
          upstreamId,
          amount: typeof tx?.amount === 'string' ? tx.amount : amount,
          amountPaise,
          description,
          subscriptionPlan: subPlan,
          status: normalizeRemoteStatus(tx?.status) || 'pending',
          final: Boolean(tx?.final),
          mode: typeof tx?.mode === 'string' ? tx.mode : undefined,
          paymentUrl,
          createdAt: now,
          updatedAt: now,
        });
        pruneWarmMaps();

        // Optional: create official embedded Checkout.js session when requested
        let checkoutSession = null;
        let sessionWarning = null;
        if (body?.embedCheckout === true && upstreamId && TX_ID_RE.test(upstreamId) && embedOrigin) {
          try {
            const { res: sessRes, json: sessData } = await fetchAmpayJson(
              `${apiBase}/payment/${encodeURIComponent(upstreamId)}/session`,
              {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${apiKey}`,
                  'Idempotency-Key': `session-${reference}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ origin: embedOrigin }),
              }
            );
            const sessObj = sessData?.data && typeof sessData.data === 'object' ? sessData.data : sessData;
            if (sessRes.ok && sessObj?.id && sessObj?.token && sessObj?.frameUrl && isSafeHttpsUrl(sessObj.frameUrl)) {
              checkoutSession = {
                id: String(sessObj.id),
                token: String(sessObj.token),
                frameUrl: String(sessObj.frameUrl),
              };
            } else if (!sessRes.ok) {
              sessionWarning = String(sessData?.meta?.code || 'SESSION_UNAVAILABLE');
            }
          } catch {
            sessionWarning = 'SESSION_UNAVAILABLE';
          }
        }

        return sendJson(res, 200, {
          reference,
          transactionId: upstreamId,
          amount: typeof tx?.amount === 'string' ? tx.amount : amount,
          amountPaise,
          mode: typeof tx?.mode === 'string' ? tx.mode : undefined,
          paymentUrl,
          redirectUrl: redirectUrlAccepted ? redirectUrl : null,
          redirectOrigin: redirectOrigin || null,
          redirectUrlAccepted,
          redirectWarning,
          checkoutSession,
          sessionWarning,
          status: normalizeRemoteStatus(tx?.status) || 'pending',
        });
      } catch (err) {
        console.error('MixPay create error:', err instanceof Error ? err.message : 'unknown');
        return sendJson(res, 502, { error: 'AmPay / MixPay सर्व्हरशी संपर्क होऊ शकला नाही.' });
      }
    }

    // 4. GET /api/payment/status/:reference (supports ?id=<24hex>&force=1 for cold-start-proof confirmation)
    if (pathname.startsWith('/api/payment/status/')) {
      if (method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' });
      const reference = decodeURIComponent(pathname.slice('/api/payment/status/'.length)).trim();
      if (!REFERENCE_RE.test(reference)) {
        return sendJson(res, 400, { error: 'Invalid reference format' });
      }

      const reqUrl = new URL(req.url || '/', 'http://localhost');
      const queryTxId = String(reqUrl.searchParams.get('id') || '').trim();
      const safeQueryTxId = TX_ID_RE.test(queryTxId) ? queryTxId : undefined;
      const forceCheck = reqUrl.searchParams.get('force') === '1';

      let order = await getOrder(reference);
      if (order && isFinalStatus(order.status)) {
        return sendJson(res, 200, {
          reference: order.reference,
          transactionId: order.upstreamId || safeQueryTxId,
          amount: order.amount,
          amountPaise: order.amountPaise,
          status: order.status,
          final: true,
          mode: order.mode,
          verifiedBy: order.verifiedBy || 'webhook',
          updatedAt: order.updatedAt,
        });
      }

      const now = Date.now();
      const minPollGap = forceCheck ? 0 : 1500;
      const shouldQueryRemote = !order?.lastRemoteCheckAt || now - order.lastRemoteCheckAt >= minPollGap;
      if (shouldQueryRemote) {
        if (order) order.lastRemoteCheckAt = now;
        const remote = await checkMixpayRemoteStatus(
          reference,
          order?.upstreamId || safeQueryTxId,
          {
            forceCheck,
            lastLiveCheckAt: order?.lastLiveCheckAt || 0,
          }
        );
        if (remote) {
          if (order) {
            order.status = remote.status;
            order.final = remote.final;
            order.upstreamId = order.upstreamId || remote.upstreamId;
            if (!order.amount && remote.amount) order.amount = remote.amount;
            order.amountPaise = order.amountPaise ?? remote.amountPaise;
            order.mode = order.mode || remote.mode;
            order.verifiedBy = remote.verifiedBy;
            order.lastRemoteCheckAt = now;
            if (remote.didLiveCheck) order.lastLiveCheckAt = now;
            order.updatedAt = now;
          } else {
            order = {
              reference,
              upstreamId: remote.upstreamId || safeQueryTxId,
              amount: remote.amount || '',
              amountPaise: remote.amountPaise,
              description: 'Verified via AmPay v1 API',
              status: remote.status,
              final: remote.final,
              mode: remote.mode,
              verifiedBy: remote.verifiedBy,
              lastRemoteCheckAt: now,
              lastLiveCheckAt: remote.didLiveCheck ? now : 0,
              createdAt: now,
              updatedAt: now,
            };
            warmOrders.set(reference, order);
            pruneWarmMaps();
          }
        }
      }

      if (order) await saveOrder(order);
      if (!order) {
        return sendJson(res, 200, {
          reference,
          transactionId: safeQueryTxId,
          status: 'pending',
          final: false,
          verifiedBy: null,
        });
      }
      return sendJson(res, 200, {
        reference: order.reference,
        transactionId: order.upstreamId || safeQueryTxId,
        amount: order.amount,
        amountPaise: order.amountPaise,
        subscriptionPlan: order.subscriptionPlan || null,
        status: order.status,
        final: isFinalStatus(order.status),
        mode: order.mode,
        verifiedBy: order.verifiedBy || null,
        updatedAt: order.updatedAt,
      });
    }

    // 4b. POST /api/subscription/verify (re-verifies paid MixPay reference against gateway on login/reload)
    if (pathname === '/api/subscription/verify') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
      const ip = getClientIp(req);
      const rl = checkRateLimit(`sub_verify:${ip}`, 30, 60 * 1000);
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSec));
        return sendJson(res, 429, { error: 'Too many verification requests. Please wait a moment.' });
      }

      let body = {};
      try {
        body = await readJsonBody(req, 32 * 1024);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON body' });
      }

      const reference = String(body?.paymentReference || '').trim();
      if (!REFERENCE_RE.test(reference) || !reference.startsWith('ms-')) {
        return sendJson(res, 200, { verified: false, reason: 'invalid_reference' });
      }
      const rawTxId = String(body?.transactionId || '').trim();
      const safeTxId = TX_ID_RE.test(rawTxId) ? rawTxId : undefined;
      const expectedMinAmount = Number(body?.expectedMinAmount);
      const minPaise =
        Number.isFinite(expectedMinAmount) && expectedMinAmount > 0
          ? Math.round(expectedMinAmount * 100)
          : 0;

      let order = await getOrder(reference);
      if (!order || !isFinalStatus(order.status)) {
        const remote = await checkMixpayRemoteStatus(
          reference,
          order?.upstreamId || safeTxId,
          { forceCheck: true, lastLiveCheckAt: order?.lastLiveCheckAt || 0 }
        );
        if (remote) {
          const now = Date.now();
          order = {
            reference,
            upstreamId: order?.upstreamId || remote.upstreamId || safeTxId,
            amount: order?.amount || remote.amount || '',
            amountPaise: order?.amountPaise ?? remote.amountPaise,
            subscriptionPlan: order?.subscriptionPlan,
            status: remote.status,
            final: remote.final,
            mode: order?.mode || remote.mode,
            verifiedBy: remote.verifiedBy,
            lastRemoteCheckAt: now,
            lastLiveCheckAt: remote.didLiveCheck ? now : 0,
            createdAt: order?.createdAt || now,
            updatedAt: now,
          };
          warmOrders.set(reference, order);
          pruneWarmMaps();
        }
      }

      if (order) await saveOrder(order);
      if (!order || order.status !== 'paid') {
        return sendJson(res, 200, {
          verified: false,
          status: order?.status || 'unknown',
          reason: 'not_paid',
        });
      }

      const paidPaise = Number(order.amountPaise || 0);
      if (minPaise > 0 && paidPaise > 0 && paidPaise < minPaise) {
        return sendJson(res, 200, {
          verified: false,
          status: 'paid',
          reason: 'amount_mismatch',
        });
      }

      return sendJson(res, 200, {
        verified: true,
        status: 'paid',
        reference: order.reference,
        transactionId: order.upstreamId || safeTxId || '',
        amountPaise: paidPaise,
        amountPaid: paidPaise > 0 ? paidPaise / 100 : 0,
        verifiedBy: order.verifiedBy || 'api',
      });
    }

    // 5. GET /api/admin/auth/status
    if (pathname === '/api/admin/auth/status') {
      if (method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' });
      return sendJson(res, 200, await getAdminAuthStatus());
    }

    // 6. POST /api/admin/auth/setup
    if (pathname === '/api/admin/auth/setup') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
      if ((ENV.ADMIN_PASSWORD || '').trim()) {
        return sendJson(res, 409, { error: 'Admin password is already configured via server environment variables.' });
      }
      const store = await readPortalStore();
      if (store.adminCredential?.hash && store.adminCredential?.salt) {
        return sendJson(res, 409, { error: 'Admin account is already set up. Please log in.' });
      }
      let body = {};
      try {
        body = await readJsonBody(req, 64 * 1024);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON body' });
      }
      const adminId = String(body.adminId || 'admin').trim().slice(0, 64) || 'admin';
      const password = String(body.password || '').trim();
      if (password.length < 6 || password.length > 128) {
        return sendJson(res, 400, { error: 'पासवर्ड किमान ६ अक्षरांचा असावा.' });
      }
      const { salt, hash } = await hashPassword(password);
      await writePortalStore({
        ...store,
        adminCredential: { adminId, salt, hash, updatedAt: new Date().toISOString() },
      });
      return sendJson(res, 200, { ok: true, adminId, token: await issueAdminToken(adminId) });
    }

    // 7. POST /api/admin/auth/login
    if (pathname === '/api/admin/auth/login') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
      const loginLimit = checkRateLimit(`admin-login:${getClientIp(req)}`, 12, 15 * 60 * 1000);
      if (!loginLimit.allowed) {
        res.setHeader('Retry-After', String(loginLimit.retryAfterSec));
        return sendJson(res, 429, {
          error: 'खूप जास्त चुकीचे प्रयत्न झाले आहेत. कृपया १५ मिनिटांनी पुन्हा प्रयत्न करा.',
        });
      }
      const status = await getAdminAuthStatus();
      if (status.needsSetup) {
        return sendJson(res, 409, { error: 'प्रथम ॲडमीन पासवर्ड सेट करा.', needsSetup: true });
      }
      let body = {};
      try {
        body = await readJsonBody(req, 64 * 1024);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON body' });
      }
      const adminId = String(body.adminId || '').slice(0, 64);
      const password = String(body.password || '').trim();
      if (!password) {
        return sendJson(res, 400, { error: 'कृपया पासवर्ड प्रविष्ट करा.' });
      }
      const result = await verifyAdminCredentials(adminId, password);
      if (!result.ok) {
        return sendJson(res, 401, { error: 'चुकीचा ॲडमीन आयडी किंवा पासवर्ड!' });
      }
      return sendJson(res, 200, {
        ok: true,
        adminId: result.adminId,
        configuredViaEnv: status.configuredViaEnv,
        storageMode: status.storageMode,
        token: await issueAdminToken(result.adminId),
      });
    }

    // 8. POST /api/admin/auth/change-password
    if (pathname === '/api/admin/auth/change-password') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
      const auth = await requireAdminRequest(req);
      if (!auth.ok) return sendJson(res, 401, { error: 'कृपया पुन्हा ॲडमीन लॉगिन करा.' });
      if ((ENV.ADMIN_PASSWORD || '').trim()) {
        return sendJson(res, 409, {
          error: 'पासवर्ड सर्व्हर Environment Variable (ADMIN_PASSWORD) मध्ये सेट आहे. बदलण्यासाठी Vercel / Secrets मध्ये ADMIN_PASSWORD अपडेट करा.',
        });
      }
      let body = {};
      try {
        body = await readJsonBody(req, 64 * 1024);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON body' });
      }
      const adminId = String(body.adminId || auth.adminId || 'admin').trim().slice(0, 64) || 'admin';
      const newPassword = String(body.newPassword || '');
      const store = await readPortalStore();
      let salt = store.adminCredential?.salt || '';
      let hash = store.adminCredential?.hash || '';

      if (newPassword) {
        if (newPassword.length < 6 || newPassword.length > 128) {
          return sendJson(res, 400, { error: 'नवीन पासवर्ड किमान ६ अक्षरांचा असावा.' });
        }
        const nextCred = await hashPassword(newPassword);
        salt = nextCred.salt;
        hash = nextCred.hash;
      } else if (!salt || !hash) {
        return sendJson(res, 400, { error: 'कृपया नवीन पासवर्ड प्रविष्ट करा.' });
      }

      await writePortalStore({
        ...store,
        adminCredential: { adminId, salt, hash, updatedAt: new Date().toISOString() },
      });
      return sendJson(res, 200, { ok: true, adminId, token: await issueAdminToken(adminId) });
    }

    // 9. GET/POST /api/settings
    if (pathname === '/api/settings') {
      if (method === 'GET') {
        const store = await readPortalStore();
        return sendJson(res, 200, {
          settings: store.settings,
          updatedAt: store.updatedAt || null,
          storageMode: getStorageMode(),
        });
      }
      if (method === 'POST') {
        const auth = await requireAdminRequest(req);
        if (!auth.ok) {
          return sendJson(res, 401, { error: 'सेटिंग्ज सेव्ह करण्यासाठी ॲडमीन लॉगिन आवश्यक आहे.' });
        }
        let body = {};
        try {
          body = await readJsonBody(req, 3 * 1024 * 1024);
        } catch (err) {
          const tooLarge = err instanceof Error && err.message === 'Payload too large';
          return sendJson(res, tooLarge ? 413 : 400, {
            error: tooLarge ? 'डेटा खूप मोठा आहे (कमाल 3MB).' : 'Invalid JSON body',
          });
        }
        const sanitized = sanitizePublicSettings(body.settings ?? body);
        if (!sanitized) return sendJson(res, 400, { error: 'वैध सेटिंग्ज डेटा पाठवा.' });
        const store = await readPortalStore();
        await writePortalStore({ ...store, settings: sanitized });
        return sendJson(res, 200, {
          ok: true,
          settings: sanitized,
          storageMode: getStorageMode(),
          updatedAt: new Date().toISOString(),
        });
      }
      return sendJson(res, 405, { error: 'Method not allowed' });
    }

    // 10. GET/POST /api/centers
    if (pathname === '/api/centers') {
      const auth = await requireAdminRequest(req);
      if (!auth.ok) return sendJson(res, 401, { error: 'ॲडमीन लॉगिन आवश्यक आहे.' });
      if (method === 'GET') {
        const store = await readPortalStore();
        return sendJson(res, 200, { centers: store.centers, storageMode: getStorageMode() });
      }
      if (method === 'POST') {
        let body = {};
        try {
          body = await readJsonBody(req, 1024 * 1024);
        } catch {
          return sendJson(res, 400, { error: 'Invalid JSON body' });
        }
        const centers = sanitizeCenters(body.centers ?? body);
        if (!centers) return sendJson(res, 400, { error: 'वैध केंद्र यादी पाठवा.' });
        const store = await readPortalStore();
        await writePortalStore({ ...store, centers });
        return sendJson(res, 200, { ok: true, centers, storageMode: getStorageMode() });
      }
      return sendJson(res, 405, { error: 'Method not allowed' });
    }

    // 11. GET /api/ai/status
    if (pathname === '/api/ai/status') {
      if (method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' });
      const configured = Boolean((ENV.GEMINI_API_KEY || '').trim());
      return sendJson(res, 200, { configured, model: geminiModel() });
    }

    // 12. POST /api/ai/ocr (Marathi + English printed & handwritten OCR)
    if (pathname === '/api/ai/ocr') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
      if (!enforceAiRateLimit(req, res, 'ocr', 15, 60)) return;
      const ai = getGeminiClient();
      if (!ai) {
        return sendJson(res, 503, {
          error: 'AI OCR सेवा सर्व्हरवर सक्रिय नाही. कृपया सर्व्हर Environment मध्ये GEMINI_API_KEY सेट करा.',
        });
      }
      let body = {};
      try {
        body = await readJsonBody(req, 9 * 1024 * 1024);
      } catch (err) {
        const tooLarge = err instanceof Error && err.message === 'Payload too large';
        return sendJson(res, tooLarge ? 413 : 400, {
          error: tooLarge ? 'फोटो खूप मोठा आहे (कमाल 6MB).' : 'Invalid JSON body',
        });
      }
      const parsedMedia = parseDataUrlOrBase64(body.imageBase64, body.mimeType || 'image/jpeg');
      if (!parsedMedia) {
        return sendJson(res, 400, { error: 'कृपया वैध JPG, PNG, WebP किंवा PDF फाईल पाठवा (कमाल 6MB).' });
      }
      const mode = body.mode === 'structured_doc' ? 'structured_doc' : 'text';
      const prompt =
        mode === 'structured_doc'
          ? 'या कागदपत्रातील सर्व मराठी, हिंदी आणि इंग्रजी मजकूर अचूकपणे (हस्तलिखित असल्यास तेही) वाचा आणि जसाच्या तसा खाली लिहा. सारणी/तक्त्याचे स्वरूप शक्य तितके नीट ठेवा. कोणतीही स्वतःची टिप्पणी किंवा markdown code fences जोडू नका.'
          : 'Extract ALL visible text (Marathi/Devanagari, Hindi, English, numbers, dates, handwritten or printed) accurately from this document image. Preserve line breaks and paragraph structure. Output ONLY the extracted text without extra commentary or markdown fences.';
      try {
        const interaction = await ai.interactions.create({
          model: geminiModel(),
          input: [
            {
              type: parsedMedia.mimeType === 'application/pdf' ? 'document' : 'image',
              mime_type: parsedMedia.mimeType,
              data: parsedMedia.base64Data,
            },
            { type: 'text', text: prompt },
          ],
          system_instruction:
            'You are a high-accuracy OCR engine specialized in Indian government documents, Marathi (Devanagari), Hindi, and English printed and handwritten text. Never fabricate unreadable text; mark unclear words as [?].',
          generation_config: { thinking_level: 'low' },
          store: false,
        });
        const text = (interaction.output_text || '').trim();
        return sendJson(res, 200, { ok: true, text, model: geminiModel() });
      } catch (err) {
        const mapped = mapGeminiError(err);
        return sendJson(res, mapped.httpStatus, { error: mapped.error });
      }
    }

    // 13. POST /api/ai/write (Marathi/English formal application, resume, poster, text polish)
    if (pathname === '/api/ai/write') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
      if (!enforceAiRateLimit(req, res, 'write', 20, 100)) return;
      const ai = getGeminiClient();
      if (!ai) {
        return sendJson(res, 503, {
          error: 'AI लेखन सेवा सर्व्हरवर सक्रिय नाही. कृपया सर्व्हर Environment मध्ये GEMINI_API_KEY सेट करा.',
        });
      }
      let body = {};
      try {
        body = await readJsonBody(req, 128 * 1024);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON body' });
      }
      const task = clampStr(body.task, 40).trim();
      const details = clampStr(body.details, 3000).trim();
      const language = body.language === 'english' ? 'English' : 'Marathi (Devanagari)';
      if (!details) {
        return sendJson(res, 400, { error: 'कृपया विषय किंवा थोडक्यात माहिती प्रविष्ट करा.' });
      }

      try {
        if (task === 'application') {
          const interaction = await ai.interactions.create({
            model: geminiModel(),
            input: `Write a formal, official Indian/Maharashtra government application letter in ${language} based on this brief request:\n${details}`,
            system_instruction:
              'You draft crisp, respectful, properly formatted official government applications in pure Marathi (Devanagari) or English as requested. Keep placeholders like [नाव], [पत्ता], [मोबाईल नं.] where user details are missing. Output strictly JSON matching the schema.',
            generation_config: { thinking_level: 'low' },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  toTitle: { type: 'string', description: 'Recipient authority title, e.g. मा. तहसीलदार साहेब' },
                  toAddress: { type: 'string', description: 'Recipient office address lines' },
                  subject: { type: 'string', description: 'Concise official subject line' },
                  body: { type: 'string', description: 'Full formal multi-paragraph application body with respectful tone' },
                },
                required: ['toTitle', 'toAddress', 'subject', 'body'],
              },
            },
            store: false,
          });
          const data = JSON.parse((interaction.output_text || '{}').trim());
          return sendJson(res, 200, { ok: true, result: data, model: geminiModel() });
        }

        if (task === 'resume') {
          const interaction = await ai.interactions.create({
            model: geminiModel(),
            input: `Create polished, ATS-friendly resume content in ${language} from these candidate details:\n${details}`,
            system_instruction:
              'You are a professional HR resume writer for Indian job seekers. Generate concise, impactful, truthful content without exaggerating missing facts. Output strictly JSON matching the schema.',
            generation_config: { thinking_level: 'low' },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  summary: { type: 'string', description: '2-3 line strong career objective / professional summary' },
                  experience: { type: 'string', description: 'Concise bullet points separated by newlines' },
                  skills: { type: 'string', description: 'Comma-separated relevant skills' },
                  declaration: { type: 'string', description: 'Short professional resume declaration line' },
                },
                required: ['summary', 'experience', 'skills', 'declaration'],
              },
            },
            store: false,
          });
          const data = JSON.parse((interaction.output_text || '{}').trim());
          return sendJson(res, 200, { ok: true, result: data, model: geminiModel() });
        }

        if (task === 'poster') {
          const interaction = await ai.interactions.create({
            model: geminiModel(),
            input: `Create catchy, high-converting shop/service poster copy in ${language} for:\n${details}`,
            system_instruction:
              'You write punchy, trustworthy poster/banner marketing copy for Indian digital service centers (CSC/Maha E-Seva/Cyber Cafe) and local businesses. Keep headlines short so they fit on a poster canvas. Output strictly JSON matching the schema.',
            generation_config: { thinking_level: 'low' },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  headline: { type: 'string', description: 'Short catchy poster headline (3-6 words)' },
                  subheadline: { type: 'string', description: 'Attractive tagline (6-12 words)' },
                  bullets: {
                    type: 'array',
                    items: { type: 'string' },
                    description: '4 to 6 short service highlights/bullet lines',
                  },
                  offerText: { type: 'string', description: 'Short call-to-action or offer badge text' },
                },
                required: ['headline', 'subheadline', 'bullets', 'offerText'],
              },
            },
            store: false,
          });
          const data = JSON.parse((interaction.output_text || '{}').trim());
          return sendJson(res, 200, { ok: true, result: data, model: geminiModel() });
        }

        // Default: enhance_text
        const interaction = await ai.interactions.create({
          model: geminiModel(),
          input: `Improve grammar, clarity, and official tone in ${language}. Keep meaning intact and return only the improved text:\n${details}`,
          generation_config: { thinking_level: 'low' },
          store: false,
        });
        return sendJson(res, 200, {
          ok: true,
          result: { text: (interaction.output_text || '').trim() },
          model: geminiModel(),
        });
      } catch (err) {
        const mapped = mapGeminiError(err);
        return sendJson(res, mapped.httpStatus, { error: mapped.error });
      }
    }

    // 14. POST /api/ai/photo-check (Passport / PAN / Exam photo compliance audit)
    if (pathname === '/api/ai/photo-check') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
      if (!enforceAiRateLimit(req, res, 'photo-check', 15, 60)) return;
      const ai = getGeminiClient();
      if (!ai) {
        return sendJson(res, 503, {
          error: 'AI फोटो तपासणी सेवा सर्व्हरवर सक्रिय नाही. कृपया सर्व्हर Environment मध्ये GEMINI_API_KEY सेट करा.',
        });
      }
      let body = {};
      try {
        body = await readJsonBody(req, 9 * 1024 * 1024);
      } catch (err) {
        const tooLarge = err instanceof Error && err.message === 'Payload too large';
        return sendJson(res, tooLarge ? 413 : 400, {
          error: tooLarge ? 'फोटो खूप मोठा आहे (कमाल 6MB).' : 'Invalid JSON body',
        });
      }
      const parsedMedia = parseDataUrlOrBase64(body.imageBase64, body.mimeType || 'image/jpeg');
      if (!parsedMedia || parsedMedia.mimeType === 'application/pdf') {
        return sendJson(res, 400, { error: 'कृपया वैध JPG/PNG/WebP फोटो पाठवा.' });
      }
      const purposeMap = {
        passport: 'Indian Passport / Visa (3.5×4.5 cm, plain white/light background, straight face, both ears visible, no glare)',
        pan: 'PAN Card / Aadhaar (plain white/light background, sharp face, good lighting, centered shoulders)',
        exam: 'SSC / MPSC / UPSC / Police / NEET Exam Photo (plain light background, clear front-facing portrait, neutral expression, no shadows)',
      };
      const purposeDesc = purposeMap[body.purpose] || purposeMap.passport;

      try {
        const interaction = await ai.interactions.create({
          model: geminiModel(),
          input: [
            {
              type: 'image',
              mime_type: parsedMedia.mimeType,
              data: parsedMedia.base64Data,
            },
            {
              type: 'text',
              text: `Evaluate this portrait photo strictly for: ${purposeDesc}. Reply in concise, practical Marathi (Devanagari).`,
            },
          ],
          system_instruction:
            'You are an official Indian passport & government form photo quality inspector. Check face framing, head tilt, background uniformity/color, lighting/shadows, sharpness/blur, eyes open, glasses glare, and clothing contrast. Output strictly JSON matching the schema.',
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                score: { type: 'integer', description: 'Overall compliance score from 0 to 100' },
                status: { type: 'string', description: 'One of: pass, warning, fail' },
                summary: { type: 'string', description: 'One short Marathi sentence summarizing readiness' },
                checks: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      label: { type: 'string', description: 'Short Marathi check name' },
                      ok: { type: 'boolean' },
                      note: { type: 'string', description: 'Short Marathi note or fix tip' },
                    },
                    required: ['label', 'ok', 'note'],
                  },
                },
                tips: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Up to 3 actionable Marathi improvement tips',
                },
              },
              required: ['score', 'status', 'summary', 'checks', 'tips'],
            },
          },
          store: false,
        });
        const data = JSON.parse((interaction.output_text || '{}').trim());
        return sendJson(res, 200, { ok: true, result: data, model: geminiModel() });
      } catch (err) {
        const mapped = mapGeminiError(err);
        return sendJson(res, mapped.httpStatus, { error: mapped.error });
      }
    }

    // 15. POST /api/ai/translate (Marathi ↔ English translation & official govt tone polish)
    if (pathname === '/api/ai/translate') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
      if (!enforceAiRateLimit(req, res, 'translate', 25, 120)) return;
      const ai = getGeminiClient();
      if (!ai) {
        return sendJson(res, 503, {
          error: 'AI भाषांतर सेवा सर्व्हरवर सक्रिय नाही. कृपया सर्व्हर Environment मध्ये GEMINI_API_KEY सेट करा.',
        });
      }
      let body = {};
      try {
        body = await readJsonBody(req, 128 * 1024);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON body' });
      }
      const text = clampStr(body.text, 5000).trim();
      if (!text) {
        return sendJson(res, 400, { error: 'कृपया भाषांतर किंवा सुधारणेसाठी मजकूर प्रविष्ट करा.' });
      }
      const direction = ['mr-to-en', 'en-to-mr', 'polish-mr', 'polish-en'].includes(body.direction)
        ? body.direction
        : 'mr-to-en';
      const tone = ['official', 'simple', 'legal'].includes(body.tone) ? body.tone : 'official';

      const toneGuide =
        tone === 'legal'
          ? 'Use formal legal/affidavit terminology appropriate for Indian courts, तहसीलदार/SDO offices, and notary drafts.'
          : tone === 'simple'
            ? 'Use clear, natural, easy-to-understand everyday language.'
            : 'Use respectful, crisp official Maharashtra/Indian government correspondence tone.';

      const instructionMap = {
        'mr-to-en': `Translate the following Marathi text accurately into clear English. Preserve names, dates, numbers, and document formatting. ${toneGuide} Output ONLY the final translated text.`,
        'en-to-mr': `Translate the following English text accurately into natural, grammatically correct Marathi (Devanagari). Preserve names, dates, numbers, and formatting. ${toneGuide} Output ONLY the final translated text.`,
        'polish-mr': `Proofread and rewrite the following Marathi (Devanagari) text to fix spelling, grammar, and clarity while preserving the exact meaning and facts. ${toneGuide} Output ONLY the improved Marathi text.`,
        'polish-en': `Proofread and rewrite the following English text to fix grammar, spelling, and sentence clarity while preserving the exact meaning and facts. ${toneGuide} Output ONLY the improved English text.`,
      };

      try {
        const interaction = await ai.interactions.create({
          model: geminiModel(),
          input: `${instructionMap[direction]}\n\n---\n${text}`,
          system_instruction:
            'You are a bilingual Marathi (Devanagari) and English official translator and editor specializing in Indian government forms, certificates, affidavits, applications, and citizen services. Never fabricate facts or add commentary/code fences.',
          generation_config: { thinking_level: 'low' },
          store: false,
        });
        const translatedText = (interaction.output_text || '').trim();
        return sendJson(res, 200, { ok: true, translatedText, model: geminiModel() });
      } catch (err) {
        const mapped = mapGeminiError(err);
        return sendJson(res, mapped.httpStatus, { error: mapped.error });
      }
    }

    // 16. POST /api/ai/detect-doc (Semantic 4-corner detection & rotation for Aadhaar/PAN/ID/Documents)
    if (pathname === '/api/ai/detect-doc') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
      if (!enforceAiRateLimit(req, res, 'detect-doc', 30, 180)) return;
      const ai = getGeminiClient();
      if (!ai) {
        return sendJson(res, 503, {
          error: 'AI डॉक्युमेंट डिटेक्शन सर्व्हरवर सक्रिय नाही.',
        });
      }
      let body = {};
      try {
        body = await readJsonBody(req, 7 * 1024 * 1024);
      } catch (err) {
        const tooLarge = err instanceof Error && err.message === 'Payload too large';
        return sendJson(res, tooLarge ? 413 : 400, {
          error: tooLarge ? 'फोटो खूप मोठा आहे (कमाल 5MB).' : 'Invalid JSON body',
        });
      }
      const parsedMedia = parseDataUrlOrBase64(body.imageBase64, body.mimeType || 'image/jpeg');
      if (!parsedMedia || parsedMedia.mimeType === 'application/pdf') {
        return sendJson(res, 400, { error: 'कृपया वैध JPG/PNG/WebP फोटो पाठवा.' });
      }
      const hint = body.hint === 'id_card' ? 'id_card' : 'document';
      const prompt =
        hint === 'id_card'
          ? 'Locate the EXACT 4 outer corners of the main Indian ID card (Aadhaar card, PAN card, Voter ID, Driving License, Ayushman card, etc.) in this photo. Completely ignore hands, fingers, table, bedsheet, floor, shadows, keyboards, and background clutter. Return coordinates on a 0 to 1000 integer scale (x: 0=left edge to 1000=right edge, y: 0=top edge to 1000=bottom edge) for the card in the image CURRENT orientation, ordered clockwise starting from top-left (tl, tr, br, bl). Also return rotationDeg (0, 90, 180, or 270 clockwise) needed to make the card text upright and readable.'
          : 'Locate the EXACT 4 outer corners of the main document, certificate, marksheet, 7/12 extract, affidavit, bill, letter, or ID card in this photo. Completely ignore fingers, hands, desk, bedsheet, floor, shadows, and background clutter. Return coordinates on a 0 to 1000 integer scale (x: 0=left edge to 1000=right edge, y: 0=top edge to 1000=bottom edge) for the document in the image CURRENT orientation, ordered clockwise starting from top-left (tl, tr, br, bl). If a document fills almost the entire photo cleanly, return its actual tight corners near the edges. Also return rotationDeg (0, 90, 180, or 270 clockwise) needed to make text upright and readable.';

      try {
        const fastModel = 'gemini-3.5-flash-lite';
        const requestPayload = {
          input: [
            {
              type: 'image',
              mime_type: parsedMedia.mimeType,
              data: parsedMedia.base64Data,
            },
            { type: 'text', text: prompt },
          ],
          system_instruction:
            'You are a fast, precision document boundary detector like Adobe Scan specialized in Indian ID cards (Aadhaar, PAN, Voter ID, DL) and documents. Return exact 4 outer physical corners (tl, tr, br, bl on 0-1000 scale) ignoring hands/table/shadows, plus rotationDeg (0/90/180/270). Output strictly JSON.',
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                found: { type: 'boolean' },
                docType: {
                  type: 'string',
                  description: 'One of: aadhaar_front, aadhaar_back, pan, voter, dl, id_card, document, other',
                },
                tl: {
                  type: 'object',
                  properties: { x: { type: 'number' }, y: { type: 'number' } },
                  required: ['x', 'y'],
                },
                tr: {
                  type: 'object',
                  properties: { x: { type: 'number' }, y: { type: 'number' } },
                  required: ['x', 'y'],
                },
                br: {
                  type: 'object',
                  properties: { x: { type: 'number' }, y: { type: 'number' } },
                  required: ['x', 'y'],
                },
                bl: {
                  type: 'object',
                  properties: { x: { type: 'number' }, y: { type: 'number' } },
                  required: ['x', 'y'],
                },
                rotationDeg: { type: 'integer' },
                confidence: { type: 'integer' },
                note: { type: 'string' },
              },
              required: ['found', 'docType', 'tl', 'tr', 'br', 'bl', 'rotationDeg', 'confidence', 'note'],
            },
          },
          store: false,
        };

        let usedModel = fastModel;
        let interaction;
        try {
          interaction = await ai.interactions.create({
            model: fastModel,
            generation_config: { thinking_level: 'minimal' },
            ...requestPayload,
          });
        } catch {
          usedModel = geminiModel();
          interaction = await ai.interactions.create({
            model: geminiModel(),
            generation_config: { thinking_level: 'low' },
            ...requestPayload,
          });
        }

        const raw = JSON.parse((interaction.output_text || '{}').trim());
        const clampPt = (pt) => ({
          x: Math.max(0, Math.min(1, Number(pt?.x ?? 0) / 1000)),
          y: Math.max(0, Math.min(1, Number(pt?.y ?? 0) / 1000)),
        });
        const allowedRot = [0, 90, 180, 270];
        const rotNum = Number(raw?.rotationDeg ?? 0);
        const rotationDeg = allowedRot.includes(rotNum) ? rotNum : 0;
        const allowedTypes = ['aadhaar_front', 'aadhaar_back', 'pan', 'voter', 'dl', 'id_card', 'document', 'other'];
        const docType = allowedTypes.includes(String(raw?.docType)) ? String(raw.docType) : 'document';

        return sendJson(res, 200, {
          ok: true,
          result: {
            found: Boolean(raw?.found),
            docType,
            corners: [clampPt(raw?.tl), clampPt(raw?.tr), clampPt(raw?.br), clampPt(raw?.bl)],
            rotationDeg,
            confidence: Math.max(0, Math.min(100, Math.round(Number(raw?.confidence ?? 0)))),
            note: clampStr(raw?.note, 80).trim(),
          },
          model: usedModel,
        });
      } catch (err) {
        const mapped = mapGeminiError(err);
        return sendJson(res, mapped.httpStatus, { error: mapped.error });
      }
    }

    // 17. POST /api/ai/parse-farmer-pdf (Extract Maharashtra AgriStack Farmer Registration Form + photo box)
    if (pathname === '/api/ai/parse-farmer-pdf') {
      if (method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
      if (!enforceAiRateLimit(req, res, 'parse-farmer-pdf', 20, 120)) return;
      const ai = getGeminiClient();
      if (!ai) {
        return sendJson(res, 503, {
          error: 'AI Farmer PDF वाचक सेवा सर्व्हरवर सक्रिय नाही. कृपया सर्व्हर Environment मध्ये GEMINI_API_KEY सेट करा.',
        });
      }
      let body = {};
      try {
        body = await readJsonBody(req, 9 * 1024 * 1024);
      } catch (err) {
        const tooLarge = err instanceof Error && err.message === 'Payload too large';
        return sendJson(res, tooLarge ? 413 : 400, {
          error: tooLarge ? 'फाईल खूप मोठी आहे (कमाल 6MB).' : 'Invalid JSON body',
        });
      }
      const parsedMedia = parseDataUrlOrBase64(body.imageBase64, body.mimeType || 'image/jpeg');
      if (!parsedMedia) {
        return sendJson(res, 400, { error: 'कृपया वैध Farmer Registration PDF किंवा JPG/PNG फोटो पाठवा.' });
      }
      const datePageMedia = body.datePageBase64
        ? parseDataUrlOrBase64(body.datePageBase64, body.datePageMimeType || 'image/jpeg')
        : null;

      const inputParts = [
        {
          type: parsedMedia.mimeType === 'application/pdf' ? 'document' : 'image',
          mime_type: parsedMedia.mimeType,
          data: parsedMedia.base64Data,
        },
      ];
      if (datePageMedia && datePageMedia.mimeType !== 'application/pdf') {
        inputParts.push({
          type: 'image',
          mime_type: datePageMedia.mimeType,
          data: datePageMedia.base64Data,
        });
      }
      inputParts.push({
        type: 'text',
        text:
          'Extract ALL farmer registration details from this Maharashtra AgriStack / Indian Farmer Registration Form accurately (both English and Marathi Devanagari script exactly as printed). ' +
          'CRITICAL RULES:\n' +
          '1. For `farmerId`, read the exact Farmer ID number digits (NOT the Farmer enrollment number).\n' +
          '2. For `aadhaar`, ONLY return digits if an Aadhaar number is visibly printed in the form; otherwise return empty string "". NEVER guess or invent Aadhaar digits.\n' +
          '3. For `lands`, extract EVERY row of the Land Ownership Details table carefully: `gatNo` = S No. / Survey / Gat number, `khataNo` = S/S no. / Sub-division / Khata number, `totalArea` = Extent Total Area (trim trailing commas/spaces), `assignedArea` = Extent Assigned Area (trim trailing commas/spaces).\n' +
          '4. Fix line-wrapped words cleanly (e.g. "MAHARAS HTRA" -> "MAHARASHTRA").\n' +
          '5. Locate the rectangular `Farmer Photograph` portrait on Page 1 and return `photoBox` on a 0 to 1000 integer scale: `x` (left edge), `y` (top edge), `w` (width), `h` (height). Set `found: false` if no photograph is visible.\n' +
          '6. If a second page image is attached, read the `Date:` printed on it into `registrationDate` (DD/MM/YYYY).\n' +
          'Output strictly JSON matching the schema.',
      });

      try {
        const interaction = await ai.interactions.create({
          model: geminiModel(),
          input: inputParts,
          system_instruction:
            'You are a precision data extractor for Maharashtra AgriStack Farmer Registration Forms (Marathi Devanagari + English). Extract exact printed values without hallucinating missing fields (keep missing fields empty string ""). Return tight bounding box coordinates (0-1000) for the Farmer Photograph.',
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                isFarmerForm: { type: 'boolean' },
                farmerId: { type: 'string' },
                enrollmentNo: { type: 'string' },
                nameEn: { type: 'string' },
                nameMr: { type: 'string' },
                gender: { type: 'string' },
                caste: { type: 'string' },
                dob: { type: 'string' },
                age: { type: 'string' },
                identifierNameEn: { type: 'string' },
                identifierNameMr: { type: 'string' },
                mobile: { type: 'string' },
                email: { type: 'string' },
                aadhaar: { type: 'string' },
                addressEn: { type: 'string' },
                addressMr: { type: 'string' },
                farmerType: { type: 'string' },
                occupation: { type: 'string' },
                registrationDate: { type: 'string' },
                totalAreaHectare: { type: 'string' },
                totalLands: { type: 'string' },
                lands: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      state: { type: 'string' },
                      district: { type: 'string' },
                      subDistrict: { type: 'string' },
                      village: { type: 'string' },
                      gatNo: { type: 'string' },
                      khataNo: { type: 'string' },
                      ownerName: { type: 'string' },
                      ownerType: { type: 'string' },
                      shareType: { type: 'string' },
                      totalArea: { type: 'string' },
                      assignedArea: { type: 'string' },
                    },
                    required: ['district', 'subDistrict', 'village', 'gatNo', 'khataNo', 'ownerName', 'ownerType', 'totalArea', 'assignedArea'],
                  },
                },
                photoBox: {
                  type: 'object',
                  properties: {
                    found: { type: 'boolean' },
                    x: { type: 'number' },
                    y: { type: 'number' },
                    w: { type: 'number' },
                    h: { type: 'number' },
                  },
                  required: ['found', 'x', 'y', 'w', 'h'],
                },
              },
              required: [
                'isFarmerForm',
                'farmerId',
                'enrollmentNo',
                'nameEn',
                'nameMr',
                'gender',
                'caste',
                'dob',
                'age',
                'identifierNameEn',
                'identifierNameMr',
                'mobile',
                'email',
                'aadhaar',
                'addressEn',
                'addressMr',
                'farmerType',
                'occupation',
                'registrationDate',
                'totalAreaHectare',
                'totalLands',
                'lands',
                'photoBox',
              ],
            },
          },
          store: false,
        });

        const raw = JSON.parse((interaction.output_text || '{}').trim());
        const cleanArea = (val) => String(val ?? '').replace(/[,\s]+$/g, '').trim();
        const lands = Array.isArray(raw?.lands)
          ? raw.lands.slice(0, 25).map((row) => ({
              state: clampStr(String(row?.state || 'MAHARASHTRA').replace(/\s+/g, ''), 40),
              district: clampStr(row?.district, 60).trim(),
              subDistrict: clampStr(row?.subDistrict, 60).trim(),
              village: clampStr(row?.village, 80).trim(),
              gatNo: clampStr(row?.gatNo, 40).trim(),
              khataNo: clampStr(row?.khataNo, 40).trim(),
              ownerName: clampStr(row?.ownerName, 120).trim(),
              ownerType: clampStr(row?.ownerType, 30).trim(),
              shareType: clampStr(row?.shareType, 30).trim(),
              totalArea: clampStr(cleanArea(row?.totalArea), 30),
              assignedArea: clampStr(cleanArea(row?.assignedArea), 30),
            }))
          : [];

        const rawBox = raw?.photoBox;
        const bx = Number(rawBox?.x ?? 0);
        const by = Number(rawBox?.y ?? 0);
        const bw = Number(rawBox?.w ?? 0);
        const bh = Number(rawBox?.h ?? 0);
        const photoBox =
          rawBox?.found && bw > 15 && bh > 20 && bx >= 0 && by >= 0 && bx < 980 && by < 980
            ? {
                found: true,
                x: Math.max(0, Math.min(1, bx / 1000)),
                y: Math.max(0, Math.min(1, by / 1000)),
                w: Math.max(0.02, Math.min(1 - bx / 1000, bw / 1000)),
                h: Math.max(0.02, Math.min(1 - by / 1000, bh / 1000)),
              }
            : { found: false, x: 0, y: 0, w: 0, h: 0 };

        return sendJson(res, 200, {
          ok: true,
          result: {
            isFarmerForm: Boolean(raw?.isFarmerForm),
            farmerId: clampStr(raw?.farmerId, 40).replace(/\s+/g, '').trim(),
            enrollmentNo: clampStr(raw?.enrollmentNo, 60).trim(),
            nameEn: clampStr(raw?.nameEn, 120).trim(),
            nameMr: clampStr(raw?.nameMr, 120).trim(),
            gender: clampStr(raw?.gender, 20).trim(),
            caste: clampStr(raw?.caste, 30).trim(),
            dob: clampStr(raw?.dob, 30).trim(),
            age: clampStr(raw?.age, 10).trim(),
            identifierNameEn: clampStr(raw?.identifierNameEn, 120).trim(),
            identifierNameMr: clampStr(raw?.identifierNameMr, 120).trim(),
            mobile: clampStr(String(raw?.mobile || '').replace(/\D+/g, ''), 15),
            email: clampStr(raw?.email, 120).trim(),
            aadhaar: clampStr(String(raw?.aadhaar || '').replace(/\D+/g, ''), 12),
            addressEn: clampStr(raw?.addressEn, 240).trim(),
            addressMr: clampStr(raw?.addressMr, 240).trim(),
            farmerType: clampStr(raw?.farmerType, 40).trim(),
            occupation: clampStr(raw?.occupation, 100).trim(),
            registrationDate: clampStr(raw?.registrationDate, 30).trim(),
            totalAreaHectare: clampStr(cleanArea(raw?.totalAreaHectare), 30),
            totalLands: clampStr(raw?.totalLands || String(lands.length || ''), 10),
            lands,
            photoBox,
          },
          model: geminiModel(),
        });
      } catch (err) {
        const mapped = mapGeminiError(err);
        return sendJson(res, mapped.httpStatus, { error: mapped.error });
      }
    }

    return sendJson(res, 404, { error: `API route not found: ${pathname}` });
  } catch (err) {
    console.error('API handler error:', err instanceof Error ? err.message : 'unknown');
    return sendJson(res, 500, { error: 'Internal server error' });
  }
}

export default {
  async fetch(request, env) {
    ENV = env || {};
    KV = ENV.PORTAL_KV || null;
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      const headers = {};
      request.headers.forEach((v, k) => { headers[k.toLowerCase()] = v; });
      if (!headers['x-forwarded-for'] && headers['cf-connecting-ip']) headers['x-forwarded-for'] = headers['cf-connecting-ip'];
      if (!headers.host) headers.host = url.host;
      const body = request.method === 'GET' || request.method === 'HEAD' ? '' : await request.text();
      const req = { method: request.method, url: url.pathname + url.search, headers, body, socket: {} };
      let statusCode = 200;
      const resHeaders = {};
      let payload = '';
      const res = {
        set statusCode(v) { statusCode = v; },
        get statusCode() { return statusCode; },
        setHeader(k, v) { resHeaders[k] = v; },
        end(chunk) { payload = chunk || ''; },
      };
      await handleApi(req, res);
      return new Response(payload, { status: statusCode, headers: resHeaders });
    }
    if (ENV.ASSETS) return ENV.ASSETS.fetch(request);
    return new Response('Not found', { status: 404 });
  },
};
