import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson } from '../../_lib/mixpay.js';
import {
  verifyAdminCredentials,
  issueAdminToken,
  getAdminAuthStatus,
  readJsonBody,
} from '../../_lib/store.js';

export default async function handler(req: IncomingMessage & { body?: any }, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const status = getAdminAuthStatus();
  if (status.needsSetup) {
    sendJson(res, 409, { error: 'प्रथम ॲडमीन पासवर्ड सेट करा.', needsSetup: true });
    return;
  }

  let body: Record<string, any> = {};
  try {
    body = await readJsonBody(req, 64 * 1024);
  } catch {
    sendJson(res, 400, { error: 'Invalid JSON body' });
    return;
  }

  const adminId = String(body.adminId || '').slice(0, 64);
  const password = String(body.password || '');
  if (!password) {
    sendJson(res, 400, { error: 'कृपया पासवर्ड प्रविष्ट करा.' });
    return;
  }

  const result = verifyAdminCredentials(adminId, password);
  if (!result.ok) {
    sendJson(res, 401, { error: 'चुकीचा ॲडमीन आयडी किंवा पासवर्ड!' });
    return;
  }

  const token = issueAdminToken(result.adminId);
  sendJson(res, 200, {
    ok: true,
    adminId: result.adminId,
    configuredViaEnv: status.configuredViaEnv,
    storageMode: status.storageMode,
    token,
  });
}
