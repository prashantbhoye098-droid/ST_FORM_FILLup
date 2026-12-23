import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  REFERENCE_RE,
  warmOrders,
  checkMixpayRemoteStatus,
  pruneWarmMaps,
  sendJson,
} from '../../_lib/mixpay.js';

type VercelReq = IncomingMessage & {
  query?: Record<string, string | string[] | undefined>;
};

export default async function handler(req: VercelReq, res: ServerResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const rawParam = req.query?.reference;
  const fromQuery = Array.isArray(rawParam) ? rawParam[0] : rawParam;
  const fromPath = (req.url || '').split('?')[0].split('/').filter(Boolean).pop() || '';
  const reference = String(fromQuery || fromPath || '').trim();

  if (!REFERENCE_RE.test(reference)) {
    sendJson(res, 400, { error: 'Invalid reference format' });
    return;
  }

  let order = warmOrders.get(reference);

  if (order && order.status === 'paid') {
    sendJson(res, 200, {
      reference: order.reference,
      amount: order.amount,
      status: 'paid',
      verifiedBy: order.verifiedBy || 'webhook',
      updatedAt: order.updatedAt,
    });
    return;
  }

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
          updatedAt: now,
        };
        warmOrders.set(reference, order);
        pruneWarmMaps();
      }
    }
  }

  if (!order) {
    sendJson(res, 200, {
      reference,
      status: 'pending',
      verifiedBy: null,
    });
    return;
  }

  sendJson(res, 200, {
    reference: order.reference,
    amount: order.amount,
    status: order.status,
    verifiedBy: order.verifiedBy || null,
    updatedAt: order.updatedAt,
  });
}
