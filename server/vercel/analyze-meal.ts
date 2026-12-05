import { analyzeMealPipeline } from '../aiPipeline';
import type { FoodLibraryItem, MealSlot } from '../../src/types/nutrition';
import { readJsonBody, sendJson, type VercelLikeRequest, type VercelLikeResponse } from './httpUtils';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  try {
    const body = (await readJsonBody(req)) as {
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

    const foodLibrary = Array.isArray(body.foodLibrary)
      ? body.foodLibrary
      : Array.isArray(body.profileContext?.foodLibrary)
        ? body.profileContext.foodLibrary
        : [];

    const result = await analyzeMealPipeline({
      imageBase64: typeof body.imageBase64 === 'string' ? body.imageBase64 : undefined,
      mimeType: typeof body.mimeType === 'string' ? body.mimeType : undefined,
      description: typeof body.description === 'string' ? body.description : undefined,
      mealSlot: body.mealSlot,
      profileContext: body.profileContext,
      foodLibrary,
    });

    sendJson(res, 200, result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to analyze meal.';
    console.error('[Vercel Analyze meal error]', message);
    sendJson(res, 502, { error: message });
  }
}
