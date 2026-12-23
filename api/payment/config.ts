import type { IncomingMessage, ServerResponse } from 'node:http';
import { getValidatedMixpayBaseUrl, sendJson } from '../_lib/mixpay.js';

export default function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const apiConfigured = Boolean(getValidatedMixpayBaseUrl());
  const keyConfigured = Boolean((process.env.MIXPAY_KEY || '').trim());
  const webhookSecretConfigured = Boolean((process.env.MIXPAY_WEBHOOK_SECRET || '').trim());

  sendJson(res, 200, {
    provider: 'ampay-mixpay',
    apiConfigured,
    keyConfigured,
    webhookSecretConfigured,
    ready: apiConfigured && keyConfigured && webhookSecretConfigured,
  });
}
