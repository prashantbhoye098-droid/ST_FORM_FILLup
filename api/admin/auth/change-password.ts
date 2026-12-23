import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson } from '../../_lib/mixpay.js';
import {
  requireAdminRequest,
  readPortalStore,
  writePortalStore,
  hashPassword,
  issueAdminToken,
  readJsonBody,
} from '../../_lib/store.js';

export default async function handler(req: IncomingMessage & { body?: any }, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const auth = requireAdminRequest(req);
  if (!auth.ok) {
    sendJson(res, 401, { error: 'कृपया पुन्हा ॲडमीन लॉगिन करा.' });
    return;
  }

  if ((process.env.ADMIN_PASSWORD || '').trim()) {
    sendJson(res, 409, {
      error: 'पासवर्ड सर्व्हर Environment Variable (ADMIN_PASSWORD) मध्ये सेट आहे. बदलण्यासाठी Vercel / Secrets मध्ये ADMIN_PASSWORD अपडेट करा.',
    });
    return;
  }

  let body: Record<string, any> = {};
  try {
    body = await readJsonBody(req, 64 * 1024);
  } catch {
    sendJson(res, 400, { error: 'Invalid JSON body' });
    return;
  }

  const adminId = String(body.adminId || auth.adminId || 'admin').trim().slice(0, 64) || 'admin';
  const newPassword = String(body.newPassword || '');
  const store = readPortalStore();

  let salt = store.adminCredential?.salt || '';
  let hash = store.adminCredential?.hash || '';

  if (newPassword) {
    if (newPassword.length < 6 || newPassword.length > 128) {
      sendJson(res, 400, { error: 'नवीन पासवर्ड किमान ६ अक्षरांचा असावा.' });
      return;
    }
    const nextCred = hashPassword(newPassword);
    salt = nextCred.salt;
    hash = nextCred.hash;
  } else if (!salt || !hash) {
    sendJson(res, 400, { error: 'कृपया नवीन पासवर्ड प्रविष्ट करा.' });
    return;
  }

  writePortalStore({
    ...store,
    adminCredential: {
      adminId,
      salt,
      hash,
      updatedAt: new Date().toISOString(),
    },
  });

  const token = issueAdminToken(adminId);
  sendJson(res, 200, { ok: true, adminId, token });
}
