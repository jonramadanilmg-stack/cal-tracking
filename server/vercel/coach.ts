import { coachChatPipeline } from '../aiPipeline';
import type { CoachDailySummary, CoachMessage, DayLog, UserProfile } from '../../src/types/nutrition';
import { readJsonBody, sendJson, type VercelLikeRequest, type VercelLikeResponse } from './httpUtils';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  try {
    const body = (await readJsonBody(req)) as {
      message?: string;
      profile?: UserProfile;
      days?: DayLog[];
      todayMessages?: CoachMessage[];
      pastMemories?: CoachDailySummary[];
    };

    const messageText = (body.message ?? '').trim();
    if (!messageText) {
      sendJson(res, 400, { error: 'Message cannot be empty.' });
      return;
    }
    if (!body.profile) {
      sendJson(res, 400, { error: 'User profile context is required.' });
      return;
    }

    const aiResponse = await coachChatPipeline({
      message: messageText,
      profile: body.profile,
      days: Array.isArray(body.days) ? body.days : [],
      todayMessages: Array.isArray(body.todayMessages) ? body.todayMessages : [],
      pastMemories: Array.isArray(body.pastMemories) ? body.pastMemories : [],
    });

    sendJson(res, 200, aiResponse);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Your coach is temporarily unavailable.';
    console.error('[Vercel Coach chat error]', message);
    sendJson(res, 502, { error: message });
  }
}
