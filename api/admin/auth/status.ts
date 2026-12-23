import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson } from '../../_lib/mixpay';
import { getAdminAuthStatus } from '../../_lib/store';

export default function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  sendJson(res, 200, getAdminAuthStatus());
}
