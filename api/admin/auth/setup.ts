import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson } from '../../_lib/mixpay.js';
import {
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

  if ((process.env.ADMIN_PASSWORD || '').trim()) {
    sendJson(res, 409, { error: 'Admin password is already configured via server environment variables.' });
    return;
  }

  const store = readPortalStore();
  if (store.adminCredential?.hash && store.adminCredential?.salt) {
    sendJson(res, 409, { error: 'Admin account is already set up. Please log in.' });
    return;
  }

  let body: Record<string, any> = {};
  try {
    body = await readJsonBody(req, 64 * 1024);
  } catch {
    sendJson(res, 400, { error: 'Invalid JSON body' });
    return;
  }

  const adminId = String(body.adminId || 'admin').trim().slice(0, 64) || 'admin';
  const password = String(body.password || '');
  if (password.length < 6 || password.length > 128) {
    sendJson(res, 400, { error: 'पासवर्ड किमान ६ अक्षरांचा असावा.' });
    return;
  }

  const { salt, hash } = hashPassword(password);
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
