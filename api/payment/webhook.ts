import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  REFERENCE_RE,
  verifyMixpaySignature,
  getHeaderValue,
  warmOrders,
  processedWebhookEvents,
  pruneWarmMaps,
  sendJson,
} from '../_lib/mixpay.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

async function readRawBody(req: IncomingMessage, maxBytes = 1024 * 1024): Promise<string> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      throw new Error('Payload too large');
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const secret = (process.env.MIXPAY_WEBHOOK_SECRET || '').trim();
  if (!secret) {
    sendJson(res, 503, { error: 'Webhook secret not configured on server' });
    return;
  }

  let rawBody = '';
  try {
    rawBody = await readRawBody(req);
  } catch {
    sendJson(res, 413, { error: 'Webhook payload too large' });
    return;
  }

  const signatureHeader =
    getHeaderValue(req.headers, 'x-mixpay-signature') ||
    getHeaderValue(req.headers, 'mixpay-signature') ||
    getHeaderValue(req.headers, 'x-ampay-signature') ||
    getHeaderValue(req.headers, 'x-webhook-signature') ||
    getHeaderValue(req.headers, 'x-signature');

  if (!rawBody || !verifyMixpaySignature(rawBody, signatureHeader, secret)) {
    sendJson(res, 401, { error: 'Invalid webhook signature' });
    return;
  }

  let payload: Record<string, any>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    sendJson(res, 400, { error: 'Invalid JSON payload' });
    return;
  }

  const eventId = typeof payload.id === 'string' ? payload.id : '';
  if (eventId && processedWebhookEvents.has(eventId)) {
    sendJson(res, 200, { received: true, duplicate: true });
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
    const existing = warmOrders.get(reference);
    if (eventType === 'payment.succeeded') {
      if (existing) {
        existing.status = 'paid';
        existing.verifiedBy = 'webhook';
        existing.upstreamId = existing.upstreamId || upstreamId;
        existing.updatedAt = Date.now();
      } else {
        warmOrders.set(reference, {
          reference,
          upstreamId,
          amount: String(payload.data?.amount || ''),
          description: 'Verified via webhook',
          status: 'paid',
          verifiedBy: 'webhook',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      }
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
  pruneWarmMaps();

  sendJson(res, 200, { received: true });
}
