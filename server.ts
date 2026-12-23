import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import adminAuthStatusHandler from './api/admin/auth/status';
import adminAuthSetupHandler from './api/admin/auth/setup';
import adminAuthLoginHandler from './api/admin/auth/login';
import adminAuthChangePasswordHandler from './api/admin/auth/change-password';
import settingsHandler from './api/settings';
import centersHandler from './api/centers';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type OrderStatus = 'pending' | 'paid' | 'failed';

interface OrderRecord {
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

const orders = new Map<string, OrderRecord>();
const processedWebhookEvents = new Set<string>();
const MAX_STORED_RECORDS = 5000;
const REFERENCE_RE = /^[a-zA-Z0-9_-]{4,80}$/;

function pruneMaps() {
  if (orders.size > MAX_STORED_RECORDS) {
    const oldestKey = orders.keys().next().value;
    if (oldestKey) orders.delete(oldestKey);
  }
  if (processedWebhookEvents.size > MAX_STORED_RECORDS) {
    const oldestEvent = processedWebhookEvents.values().next().value;
    if (oldestEvent) processedWebhookEvents.delete(oldestEvent);
  }
}

function isPrivateOrLoopbackHost(hostname: string): boolean {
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

function getValidatedMixpayBaseUrl(): string | null {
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

function isSafeHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (isPrivateOrLoopbackHost(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

function buildSafeReturnUrl(
  rawReturnUrl: unknown,
  reference: string,
  req: Request
): string | undefined {
  const candidate =
    typeof rawReturnUrl === 'string' && rawReturnUrl.trim()
      ? rawReturnUrl.trim()
      : (process.env.APP_URL || '').trim();

  if (!candidate) return undefined;

  try {
    const parsed = new URL(candidate);
    const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const isSameHost = Boolean(reqHost && parsed.host === reqHost);

    // Allow https URLs matching our host or APP_URL (never private IPs unless same host dev)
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

  // Direct object response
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

  // List response fallback (e.g. GET /payments returning { data: [...] })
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

async function checkMixpayRemoteStatus(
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
          Accept: 'application/json'
        }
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

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // IMPORTANT: Register webhook with raw body parser BEFORE express.json()
  app.post(
    '/api/payment/webhook',
    express.raw({ type: 'application/json', limit: '1mb' }),
    (req: Request, res: Response) => {
      const secret = (process.env.MIXPAY_WEBHOOK_SECRET || '').trim();
      if (!secret) {
        res.status(503).json({ error: 'Webhook secret not configured on server' });
        return;
      }

      const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
      const signatureHeader =
        (req.headers['x-mixpay-signature'] as string | undefined) ||
        (req.headers['mixpay-signature'] as string | undefined) ||
        (req.headers['x-ampay-signature'] as string | undefined) ||
        (req.headers['x-webhook-signature'] as string | undefined) ||
        (req.headers['x-signature'] as string | undefined);

      if (!rawBody || !verifyMixpaySignature(rawBody, signatureHeader, secret)) {
        res.status(401).json({ error: 'Invalid webhook signature' });
        return;
      }

      let payload: Record<string, any>;
      try {
        payload = JSON.parse(rawBody);
      } catch {
        res.status(400).json({ error: 'Invalid JSON payload' });
        return;
      }

      const eventId = typeof payload.id === 'string' ? payload.id : '';
      if (eventId && processedWebhookEvents.has(eventId)) {
        res.status(200).json({ received: true, duplicate: true });
        return;
      }

      const eventType = String(payload.event || payload.type || '');
      const referenceRaw =
        payload.data?.reference ||
        payload.data?.object?.reference ||
        payload.data?.payment?.reference ||
        payload.reference ||
        '';
      const reference = typeof referenceRaw === 'string' ? referenceRaw.trim() : '';

      const upstreamIdRaw =
        payload.data?.id ||
        payload.data?.paymentId ||
        payload.data?.object?.id ||
        payload.paymentId ||
        '';
      const upstreamId = typeof upstreamIdRaw === 'string' ? upstreamIdRaw.trim() : undefined;

      if (reference && REFERENCE_RE.test(reference)) {
        const existing = orders.get(reference);
        if (eventType === 'payment.succeeded') {
          if (existing) {
            existing.status = 'paid';
            existing.verifiedBy = 'webhook';
            existing.upstreamId = existing.upstreamId || upstreamId;
            existing.updatedAt = Date.now();
          } else {
            orders.set(reference, {
              reference,
              upstreamId,
              amount: String(payload.data?.amount || ''),
              description: 'Verified via webhook',
              status: 'paid',
              verifiedBy: 'webhook',
              createdAt: Date.now(),
              updatedAt: Date.now()
            });
          }
          console.log(`[MixPay] Webhook confirmed paid for ${reference}`);
        } else if (
          eventType === 'payment.failed' ||
          eventType === 'payment.expired' ||
          eventType === 'payment.cancelled'
        ) {
          if (existing && existing.status !== 'paid') {
            existing.status = 'failed';
            existing.verifiedBy = 'webhook';
            existing.updatedAt = Date.now();
          }
        }
      }

      if (eventId) {
        processedWebhookEvents.add(eventId);
      }
      pruneMaps();

      res.status(200).json({ received: true });
    }
  );

  app.use(express.json({ limit: '3mb' }));

  // Server-side Admin Auth, Settings & Subscribed Centers (Zero Firebase Console required)
  app.get('/api/admin/auth/status', (req: Request, res: Response) => {
    adminAuthStatusHandler(req, res);
  });
  app.post('/api/admin/auth/setup', (req: Request, res: Response) => {
    void adminAuthSetupHandler(req, res);
  });
  app.post('/api/admin/auth/login', (req: Request, res: Response) => {
    void adminAuthLoginHandler(req, res);
  });
  app.post('/api/admin/auth/change-password', (req: Request, res: Response) => {
    void adminAuthChangePasswordHandler(req, res);
  });
  app.all('/api/settings', (req: Request, res: Response) => {
    void settingsHandler(req, res);
  });
  app.all('/api/centers', (req: Request, res: Response) => {
    void centersHandler(req, res);
  });

  // Public non-secret configuration status check
  app.get('/api/payment/config', (_req: Request, res: Response) => {
    const apiConfigured = Boolean(getValidatedMixpayBaseUrl());
    const keyConfigured = Boolean((process.env.MIXPAY_KEY || '').trim());
    const webhookSecretConfigured = Boolean((process.env.MIXPAY_WEBHOOK_SECRET || '').trim());

    res.json({
      provider: 'ampay-mixpay',
      apiConfigured,
      keyConfigured,
      webhookSecretConfigured,
      ready: apiConfigured && keyConfigured && webhookSecretConfigured
    });
  });

  // Create payment on AmPay / MixPay server-to-server
  app.post('/api/payment/create', async (req: Request, res: Response) => {
    const apiBase = getValidatedMixpayBaseUrl();
    const apiKey = (process.env.MIXPAY_KEY || '').trim();

    if (!apiBase || !apiKey) {
      res.status(503).json({
        error: 'AmPay / MixPay सर्व्हर Environment Variables (MIXPAY_API, MIXPAY_KEY) अजून सेट केलेल्या नाहीत.'
      });
      return;
    }

    const rawAmount = Number(req.body?.amount);
    if (!Number.isFinite(rawAmount) || rawAmount < 1 || rawAmount > 50000) {
      res.status(400).json({ error: 'वैध रक्कम प्रविष्ट करा (₹1 ते ₹50,000).' });
      return;
    }

    const amount = rawAmount.toFixed(2);
    const rawDesc = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const description = (rawDesc || 'mauliservices.in Form Payment').slice(0, 120);

    const reference = `ms-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const returnUrl = buildSafeReturnUrl(req.body?.returnUrl, reference, req);
    const endpoint = `${apiBase}/payment/create`;

    const postCreate = async (includeReturnUrl: boolean) => {
      const payload: Record<string, string> = {
        amount,
        reference,
        description
      };
      if (includeReturnUrl && returnUrl) {
        payload.returnUrl = returnUrl;
      }
      const upstreamRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Idempotency-Key': reference,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      const responseText = await upstreamRes.text();
      let data: Record<string, any> = {};
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = {};
      }
      return { upstreamRes, data };
    };

    try {
      let { upstreamRes, data } = await postCreate(Boolean(returnUrl));

      // Fallback cleanly if upstream API strictly rejects optional returnUrl field
      if (!upstreamRes.ok && returnUrl && (upstreamRes.status === 400 || upstreamRes.status === 422)) {
        const errText = JSON.stringify(data).toLowerCase();
        if (errText.includes('return') || errText.includes('unknown') || errText.includes('unexpected') || errText.includes('additional')) {
          ({ upstreamRes, data } = await postCreate(false));
        }
      }

      if (!upstreamRes.ok) {
        const message =
          typeof data?.message === 'string'
            ? data.message
            : typeof data?.error === 'string'
              ? data.error
              : 'पेमेंट लिंक तयार करताना त्रुटी आली.';
        res.status(502).json({ error: message });
        return;
      }

      const paymentUrl =
        typeof data.paymentUrl === 'string'
          ? data.paymentUrl
          : typeof data.data?.paymentUrl === 'string'
            ? data.data.paymentUrl
            : '';

      if (!paymentUrl || !isSafeHttpsUrl(paymentUrl)) {
        res.status(502).json({ error: 'पेमेंट गेटवेकडून वैध paymentUrl मिळाली नाही.' });
        return;
      }

      const upstreamIdRaw =
        data.id ?? data.paymentId ?? data.payment_id ?? data.data?.id ?? data.data?.paymentId ?? '';
      const upstreamId =
        typeof upstreamIdRaw === 'string' && upstreamIdRaw.trim()
          ? upstreamIdRaw.trim()
          : undefined;

      orders.set(reference, {
        reference,
        upstreamId,
        amount,
        description,
        status: 'pending',
        paymentUrl,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      pruneMaps();

      console.log(`[MixPay] Order created: ${reference}`);

      res.status(200).json({
        reference,
        amount,
        paymentUrl,
        returnUrl,
        status: 'pending'
      });
    } catch (err) {
      console.error('MixPay payment create error:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({ error: 'AmPay / MixPay सर्व्हरशी संपर्क होऊ शकला नाही.' });
    }
  });

  // Poll verified order status: checks signed-webhook state AND falls back to server-to-server AmPay GET check
  app.get('/api/payment/status/:reference', async (req: Request, res: Response) => {
    const reference = String(req.params.reference || '').trim();
    if (!REFERENCE_RE.test(reference)) {
      res.status(400).json({ error: 'Invalid reference format' });
      return;
    }

    let order = orders.get(reference);

    // Already confirmed paid via webhook or API
    if (order && order.status === 'paid') {
      res.json({
        reference: order.reference,
        amount: order.amount,
        status: 'paid',
        verifiedBy: order.verifiedBy || 'webhook',
        updatedAt: order.updatedAt
      });
      return;
    }

    // Throttle upstream status polling to at most once every 2.5 seconds per order
    const now = Date.now();
    const shouldQueryRemote = !order?.lastRemoteCheckAt || now - order.lastRemoteCheckAt >= 2500;

    if (shouldQueryRemote) {
      if (order) {
        order.lastRemoteCheckAt = now;
      }
      const remoteStatus = await checkMixpayRemoteStatus(reference, order?.upstreamId);
      if (remoteStatus) {
        if (order) {
          order.status = remoteStatus;
          order.verifiedBy = 'api';
          order.updatedAt = now;
        } else {
          order = {
            reference,
            amount: '',
            description: 'Verified via API status check',
            status: remoteStatus,
            verifiedBy: 'api',
            lastRemoteCheckAt: now,
            createdAt: now,
            updatedAt: now
          };
          orders.set(reference, order);
          pruneMaps();
        }
        if (remoteStatus === 'paid') {
          console.log(`[MixPay] Remote API confirmed paid for ${reference}`);
        }
      }
    }

    if (!order) {
      res.status(200).json({
        reference,
        status: 'pending',
        verifiedBy: null
      });
      return;
    }

    res.json({
      reference: order.reference,
      amount: order.amount,
      status: order.status,
      verifiedBy: order.verifiedBy || null,
      updatedAt: order.updatedAt
    });
  });

  const isProduction = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
