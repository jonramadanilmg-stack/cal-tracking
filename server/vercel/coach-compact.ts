import { compactCoachDayPipeline } from '../aiPipeline';
import { readJsonBody, sendJson, type VercelLikeRequest, type VercelLikeResponse } from './httpUtils';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  try {
    const body = (await readJsonBody(req)) as {
      dateKey?: string;
      messages?: Array<{ role: string; content: string }>;
      coachName?: string;
    };

    if (!body.dateKey || !Array.isArray(body.messages) || body.messages.length === 0) {
      sendJson(res, 400, { error: 'dateKey and non-empty messages are required.' });
      return;
    }

    const compacted = await compactCoachDayPipeline({
      dateKey: body.dateKey,
      messages: body.messages,
      coachName: typeof body.coachName === 'string' ? body.coachName : undefined,
    });

    sendJson(res, 200, compacted);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to compact chat history.';
    console.error('[Vercel Compact error]', message);
    sendJson(res, 502, { error: message });
  }
}
