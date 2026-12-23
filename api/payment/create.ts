import type { IncomingMessage, ServerResponse } from 'node:http';
import crypto from 'node:crypto';
import {
  getValidatedMixpayBaseUrl,
  isSafeHttpsUrl,
  buildSafeReturnUrl,
  warmOrders,
  pruneWarmMaps,
  sendJson,
} from '../_lib/mixpay.js';

type VercelReq = IncomingMessage & {
  body?: any;
};

async function readJsonBody(req: VercelReq): Promise<Record<string, any>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body);
  }
  if (Buffer.isBuffer(req.body) && req.body.length > 0) {
    return JSON.parse(req.body.toString('utf8'));
  }

  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > 1024 * 1024) {
      throw new Error('Payload too large');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw.trim() ? JSON.parse(raw) : {};
}

export default async function handler(req: VercelReq, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const apiBase = getValidatedMixpayBaseUrl();
  const apiKey = (process.env.MIXPAY_KEY || '').trim();

  if (!apiBase || !apiKey) {
    sendJson(res, 503, {
      error: 'AmPay / MixPay सर्व्हर Environment Variables (MIXPAY_API, MIXPAY_KEY) अजून सेट केलेल्या नाहीत.',
    });
    return;
  }

  let body: Record<string, any> = {};
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const msg = err instanceof Error && err.message === 'Payload too large'
      ? 'Request body too large'
      : 'Invalid JSON body';
    sendJson(res, msg.includes('large') ? 413 : 400, { error: msg });
    return;
  }

  const rawAmount = Number(body?.amount);
  if (!Number.isFinite(rawAmount) || rawAmount < 1 || rawAmount > 50000) {
    sendJson(res, 400, { error: 'वैध रक्कम प्रविष्ट करा (₹1 ते ₹50,000).' });
    return;
  }

  const amount = rawAmount.toFixed(2);
  const rawDesc = typeof body?.description === 'string' ? body.description.trim() : '';
  const description = (rawDesc || 'mauliservices.in Form Payment').slice(0, 120);

  const reference = `ms-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const returnUrl = buildSafeReturnUrl(body?.returnUrl, reference, req.headers);
  const endpoint = `${apiBase}/payment/create`;

  const postCreate = async (includeReturnUrl: boolean) => {
    const payload: Record<string, string> = {
      amount,
      reference,
      description,
    };
    if (includeReturnUrl && returnUrl) {
      payload.returnUrl = returnUrl;
    }
    const upstreamRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Idempotency-Key': reference,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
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

    if (!upstreamRes.ok && returnUrl && (upstreamRes.status === 400 || upstreamRes.status === 422)) {
      const errText = JSON.stringify(data).toLowerCase();
      if (
        errText.includes('return') ||
        errText.includes('unknown') ||
        errText.includes('unexpected') ||
        errText.includes('additional')
      ) {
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
      sendJson(res, 502, { error: message });
      return;
    }

    const paymentUrl =
      typeof data.paymentUrl === 'string'
        ? data.paymentUrl
        : typeof data.data?.paymentUrl === 'string'
          ? data.data.paymentUrl
          : '';

    if (!paymentUrl || !isSafeHttpsUrl(paymentUrl)) {
      sendJson(res, 502, { error: 'पेमेंट गेटवेकडून वैध paymentUrl मिळाली नाही.' });
      return;
    }

    const upstreamIdRaw =
      data.id ?? data.paymentId ?? data.payment_id ?? data.data?.id ?? data.data?.paymentId ?? '';
    const upstreamId =
      typeof upstreamIdRaw === 'string' && upstreamIdRaw.trim()
        ? upstreamIdRaw.trim()
        : undefined;

    warmOrders.set(reference, {
      reference,
      upstreamId,
      amount,
      description,
      status: 'pending',
      paymentUrl,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    pruneWarmMaps();

    sendJson(res, 200, {
      reference,
      amount,
      paymentUrl,
      returnUrl,
      status: 'pending',
    });
  } catch (err) {
    console.error('MixPay create error:', err instanceof Error ? err.message : 'unknown');
    sendJson(res, 502, { error: 'AmPay / MixPay सर्व्हरशी संपर्क होऊ शकला नाही.' });
  }
}
