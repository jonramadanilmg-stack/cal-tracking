import { sendJson, type VercelLikeRequest, type VercelLikeResponse } from './httpUtils';

export default function handler(req: VercelLikeRequest, res: VercelLikeResponse): void {
  try {
    if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
      sendJson(res, 405, { error: 'Method not allowed.' });
      return;
    }
    sendJson(res, 200, { ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Health check failed.';
    sendJson(res, 500, { error: message });
  }
}
