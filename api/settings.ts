import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson } from './_lib/mixpay.js';
import {
  readPortalStore,
  writePortalStore,
  requireAdminRequest,
  sanitizePublicSettings,
  getStorageMode,
  readJsonBody,
} from './_lib/store.js';

export default async function handler(req: IncomingMessage & { body?: any }, res: ServerResponse) {
  if (req.method === 'GET') {
    const store = readPortalStore();
    sendJson(res, 200, {
      settings: store.settings,
      updatedAt: store.updatedAt || null,
      storageMode: getStorageMode(),
    });
    return;
  }

  if (req.method === 'POST') {
    const auth = requireAdminRequest(req);
    if (!auth.ok) {
      sendJson(res, 401, { error: 'सेटिंग्ज सेव्ह करण्यासाठी ॲडमीन लॉगिन आवश्यक आहे.' });
      return;
    }

    let body: Record<string, any> = {};
    try {
      body = await readJsonBody(req, 3 * 1024 * 1024);
    } catch (err) {
      const tooLarge = err instanceof Error && err.message === 'Payload too large';
      sendJson(res, tooLarge ? 413 : 400, { error: tooLarge ? 'डेटा खूप मोठा आहे (कमाल 3MB).' : 'Invalid JSON body' });
      return;
    }

    const sanitized = sanitizePublicSettings(body.settings ?? body);
    if (!sanitized) {
      sendJson(res, 400, { error: 'वैध सेटिंग्ज डेटा पाठवा.' });
      return;
    }

    const store = readPortalStore();
    writePortalStore({
      ...store,
      settings: sanitized,
    });

    sendJson(res, 200, {
      ok: true,
      settings: sanitized,
      storageMode: getStorageMode(),
      updatedAt: new Date().toISOString(),
    });
    return;
  }

  sendJson(res, 405, { error: 'Method not allowed' });
}
