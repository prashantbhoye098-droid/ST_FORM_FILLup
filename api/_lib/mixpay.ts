import crypto from 'node:crypto';
import net from 'node:net';

export type OrderStatus = 'pending' | 'paid' | 'failed';

export interface OrderRecord {
  reference: string;
  upstreamId?: string;
  amount: string;
  description: string;
  status: OrderStatus;
  paymentUrl?: string;
  lastRemoteCheckAt?: number;
  verifiedBy?: 'webhook' | 'api';
  createdAt: number;
  updatedAt: number;
}

export const REFERENCE_RE = /^[a-zA-Z0-9_-]{4,80}$/;
const MAX_STORED_RECORDS = 1000;

// Warm-instance cache only; status endpoint also verifies directly with AmPay API.
export const warmOrders = new Map<string, OrderRecord>();
export const processedWebhookEvents = new Set<string>();

export function pruneWarmMaps() {
  if (warmOrders.size > MAX_STORED_RECORDS) {
    const oldestKey = warmOrders.keys().next().value;
    if (oldestKey) warmOrders.delete(oldestKey);
  }
  if (processedWebhookEvents.size > MAX_STORED_RECORDS) {
    const oldestEvent = processedWebhookEvents.values().next().value;
    if (oldestEvent) processedWebhookEvents.delete(oldestEvent);
  }
}

export function isPrivateOrLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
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

  const ipVersion = net.isIP(lower);
  if (ipVersion === 4) {
    const parts = lower.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
  }
  return false;
}

export function getValidatedMixpayBaseUrl(): string | null {
  const raw = (process.env.MIXPAY_API || '').trim();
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

export function isSafeHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (isPrivateOrLoopbackHost(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

export function buildSafeReturnUrl(
  rawReturnUrl: unknown,
  reference: string,
  reqHeaders: Record<string, string | string[] | undefined>
): string | undefined {
  const candidate =
    typeof rawReturnUrl === 'string' && rawReturnUrl.trim()
      ? rawReturnUrl.trim()
      : (process.env.APP_URL || '').trim();

  if (!candidate) return undefined;

  try {
    const parsed = new URL(candidate);
    const forwardedHost = Array.isArray(reqHeaders['x-forwarded-host'])
      ? reqHeaders['x-forwarded-host'][0]
      : reqHeaders['x-forwarded-host'];
    const hostHeader = Array.isArray(reqHeaders.host) ? reqHeaders.host[0] : reqHeaders.host;
    const reqHost = String(forwardedHost || hostHeader || '').split(',')[0].trim();
    const isSameHost = Boolean(reqHost && parsed.host === reqHost);

    if (parsed.protocol !== 'https:' && !(isSameHost && parsed.protocol === 'http:')) {
      return undefined;
    }
    if (!isSameHost && isPrivateOrLoopbackHost(parsed.hostname)) {
      return undefined;
    }

    parsed.hash = '';
    parsed.searchParams.set('payment_ref', reference);
    return parsed.toString();
  } catch {
    return undefined;
  }
}

function normalizeRemoteStatus(rawStatus: unknown): OrderStatus | null {
  if (typeof rawStatus !== 'string') return null;
  const s = rawStatus.trim().toLowerCase();
  if (['paid', 'succeeded', 'success', 'completed', 'captured', 'verified', 'settled'].includes(s)) {
    return 'paid';
  }
  if (['failed', 'expired', 'cancelled', 'canceled', 'declined', 'rejected'].includes(s)) {
    return 'failed';
  }
  if (['pending', 'open', 'created', 'processing', 'awaiting_payment', 'initiated'].includes(s)) {
    return 'pending';
  }
  return null;
}

function extractStatusFromPayload(data: Record<string, any>, reference: string): OrderStatus | null {
  if (!data || typeof data !== 'object') return null;

  const direct =
    data.status ??
    data.paymentStatus ??
    data.state ??
    data.data?.status ??
    data.data?.paymentStatus ??
    data.data?.state ??
    data.payment?.status;
  const normalizedDirect = normalizeRemoteStatus(direct);
  if (normalizedDirect) return normalizedDirect;

  if (data.paid === true || data.data?.paid === true) return 'paid';

  const list = Array.isArray(data.data)
    ? data.data
    : Array.isArray(data.payments)
      ? data.payments
      : Array.isArray(data.items)
        ? data.items
        : null;

  if (list) {
    const match = list.find(
      (item: any) => item && typeof item === 'object' && item.reference === reference
    );
    if (match) {
      return normalizeRemoteStatus(match.status ?? match.paymentStatus ?? match.state);
    }
  }

  return null;
}

export async function checkMixpayRemoteStatus(
  reference: string,
  upstreamId?: string
): Promise<OrderStatus | null> {
  const apiBase = getValidatedMixpayBaseUrl();
  const apiKey = (process.env.MIXPAY_KEY || '').trim();
  if (!apiBase || !apiKey) return null;

  const candidatePaths: string[] = [];
  if (upstreamId && REFERENCE_RE.test(upstreamId)) {
    candidatePaths.push(`/payment/${encodeURIComponent(upstreamId)}`);
    candidatePaths.push(`/payments/${encodeURIComponent(upstreamId)}`);
  }
  candidatePaths.push(`/payment/status/${encodeURIComponent(reference)}`);
  candidatePaths.push(`/payment/${encodeURIComponent(reference)}`);
  candidatePaths.push(`/payments/${encodeURIComponent(reference)}`);
  candidatePaths.push(`/payment?reference=${encodeURIComponent(reference)}`);
  candidatePaths.push(`/payments?reference=${encodeURIComponent(reference)}`);

  for (const relPath of candidatePaths) {
    try {
      const r = await fetch(`${apiBase}${relPath}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: 'application/json',
        },
      });
      if (!r.ok) continue;

      const text = await r.text();
      if (!text) continue;
      let json: Record<string, any>;
      try {
        json = JSON.parse(text);
      } catch {
        continue;
      }

      const detected = extractStatusFromPayload(json, reference);
      if (detected) return detected;
    } catch {
      // Try next endpoint quietly
    }
  }

  return null;
}

export function verifyMixpaySignature(
  rawBody: string,
  header: string | undefined,
  secret: string,
  toleranceSeconds = 300
): boolean {
  const match = /^t=(\d+),v1=([a-f0-9]{64})$/.exec(header || '');
  if (!match) return false;
  const [, t, v1] = match;
  if (Math.abs(Date.now() / 1000 - Number(t)) > toleranceSeconds) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${t}.${rawBody}`).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(v1, 'hex'), Buffer.from(expected, 'hex'));
}

export interface JsonResponse {
  statusCode: number;
  setHeader: (name: string, value: string) => unknown;
  end: (chunk?: string) => unknown;
}

export function sendJson(res: JsonResponse, statusCode: number, body: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export function getHeaderValue(
  headers: Record<string, string | string[] | undefined>,
  name: string
): string | undefined {
  const val = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0];
  return typeof val === 'string' ? val : undefined;
}
