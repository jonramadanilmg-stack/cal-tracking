import { processBackgroundMealJob } from '../backgroundMealWorker';
import { verifyFirebaseIdToken } from '../firestoreRest';
import type { FoodLibraryItem, MealSlot } from '../../src/types/nutrition';
import { getKosovoDateInfo } from '../../src/utils/nutrition';
import {
  readJsonBody,
  sendJson,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from './httpUtils';

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function setCorsHeaders(res: VercelLikeResponse): void {
  if (typeof res.setHeader === 'function') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse): Promise<void> {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    if (typeof res.end === 'function') res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  try {
    const authHeader = req.headers?.authorization ?? '';
    const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!bearerMatch?.[1]) {
      sendJson(res, 401, { error: 'Authorization Bearer token is required.' });
      return;
    }

    const idToken = bearerMatch[1].trim();
    const { uid } = await verifyFirebaseIdToken(idToken);

    const body = (await readJsonBody(req)) as {
      jobId?: string;
      targetDateKey?: string;
      imageBase64?: string;
      mimeType?: string;
      description?: string;
      mealSlot?: MealSlot;
      foodLibrary?: FoodLibraryItem[];
      profileContext?: {
        calorieBlockers?: string[];
        aiNotes?: string;
        foodLibrary?: FoodLibraryItem[];
      };
    };

    const jobId = typeof body.jobId === 'string' ? body.jobId.trim() : '';
    if (!VALID_ID_REGEX.test(jobId)) {
      sendJson(res, 400, { error: 'Valid jobId is required.' });
      return;
    }

    const targetDateKey =
      typeof body.targetDateKey === 'string' && VALID_DATE_REGEX.test(body.targetDateKey)
        ? body.targetDateKey
        : getKosovoDateInfo().dateKey;

    const foodLibrary = Array.isArray(body.foodLibrary)
      ? body.foodLibrary
      : Array.isArray(body.profileContext?.foodLibrary)
        ? body.profileContext.foodLibrary
        : [];

    // On Vercel serverless, wait for the background job to finish before terminating the invocation
    const outcome = await processBackgroundMealJob({
      uid,
      idToken,
      jobId,
      targetDateKey,
      imageBase64: typeof body.imageBase64 === 'string' ? body.imageBase64 : undefined,
      mimeType: typeof body.mimeType === 'string' ? body.mimeType : undefined,
      description: typeof body.description === 'string' ? body.description : undefined,
      mealSlot: body.mealSlot,
      foodLibrary,
      profileContext: body.profileContext,
    });

    if (!outcome.ok) {
      sendJson(res, 502, {
        accepted: false,
        mode: 'sync',
        jobId,
        error: outcome.error || 'Background meal logging failed.',
      });
      return;
    }

    sendJson(res, 200, {
      accepted: true,
      mode: 'sync',
      jobId,
      loggedMealId: outcome.loggedMealId,
      result: outcome.result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to process background meal job.';
    console.error('[Vercel Analyze meal job error]', message);
    sendJson(res, 502, { error: message });
  }
}
