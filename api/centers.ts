import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson } from './_lib/mixpay.js';
import {
  readPortalStore,
  writePortalStore,
  requireAdminRequest,
  sanitizeCenters,
  getStorageMode,
  readJsonBody,
} from './_lib/store.js';

export default async function handler(req: IncomingMessage & { body?: any }, res: ServerResponse) {
  const auth = requireAdminRequest(req);
  if (!auth.ok) {
    sendJson(res, 401, { error: 'ॲडमीन लॉगिन आवश्यक आहे.' });
    return;
  }

  if (req.method === 'GET') {
    const store = readPortalStore();
    sendJson(res, 200, {
      centers: store.centers,
      storageMode: getStorageMode(),
    });
    return;
  }

  if (req.method === 'POST') {
    let body: Record<string, any> = {};
    try {
      body = await readJsonBody(req, 1024 * 1024);
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON body' });
      return;
    }

    const centers = sanitizeCenters(body.centers ?? body);
    if (!centers) {
      sendJson(res, 400, { error: 'वैध केंद्र यादी पाठवा.' });
      return;
    }

    const store = readPortalStore();
    writePortalStore({
      ...store,
      centers,
    });

    sendJson(res, 200, {
      ok: true,
      centers,
      storageMode: getStorageMode(),
    });
    return;
  }

  sendJson(res, 405, { error: 'Method not allowed' });
}
