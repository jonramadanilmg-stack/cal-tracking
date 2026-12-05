import { analyzeMealPipeline } from './aiPipeline';
import { buildFoodLibraryRestPayload, buildMergedDayLogPayload } from './firestoreCodec';
import {
  getFirestoreDocRest,
  patchFirestoreDocRest,
  setFirestoreDocRest,
} from './firestoreRest';
import type {
  DayLog,
  FoodLibraryItem,
  LoggedMeal,
  MealAnalysisResult,
  MealSlot,
} from '../src/types/nutrition';
import { recalculateMealFromItems } from '../src/utils/nutrition';

export interface BackgroundMealJobInput {
  uid: string;
  idToken: string;
  jobId: string;
  targetDateKey: string;
  imageBase64?: string;
  mimeType?: string;
  description?: string;
  mealSlot?: MealSlot;
  foodLibrary?: FoodLibraryItem[];
  profileContext?: {
    calorieBlockers?: string[];
    aiNotes?: string;
  };
}

export interface BackgroundMealJobOutcome {
  ok: boolean;
  jobId: string;
  loggedMealId?: string;
  result?: MealAnalysisResult;
  error?: string;
}

const dayWriteLocks = new Map<string, Promise<void>>();

async function withUserDayLock<T>(lockKey: string, task: () => Promise<T>): Promise<T> {
  const prev = dayWriteLocks.get(lockKey) ?? Promise.resolve();
  let releaseCurrent!: () => void;
  const currentGate = new Promise<void>((res) => {
    releaseCurrent = res;
  });
  const chained = prev.then(() => currentGate);
  dayWriteLocks.set(lockKey, chained);

  await prev;
  try {
    return await task();
  } finally {
    releaseCurrent();
    if (dayWriteLocks.get(lockKey) === chained) {
      dayWriteLocks.delete(lockKey);
    }
  }
}

export async function processBackgroundMealJob(
  input: BackgroundMealJobInput
): Promise<BackgroundMealJobOutcome> {
  const pendingPath = `users/${input.uid}/pendingMeals/${input.jobId}`;
  const dayPath = `users/${input.uid}/days/${input.targetDateKey}`;

  try {
    await patchFirestoreDocRest(
      pendingPath,
      {
        status: 'processing',
        errorMessage: null,
        updatedAt: new Date().toISOString(),
      },
      input.idToken
    );
  } catch (err) {
    console.warn(
      `[BackgroundWorker] Unable to mark ${input.jobId} processing:`,
      err instanceof Error ? err.message : String(err)
    );
  }

  try {
    const analysis = await analyzeMealPipeline({
      imageBase64: input.imageBase64,
      mimeType: input.mimeType,
      description: input.description,
      mealSlot: input.mealSlot,
      profileContext: input.profileContext,
      foodLibrary: input.foodLibrary,
    });

    const mealId = `meal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const totals = recalculateMealFromItems(analysis.items);
    const newMeal: LoggedMeal = {
      id: mealId,
      slot: analysis.mealSlot,
      title: analysis.mealTitle,
      items: analysis.items,
      totalCalories: totals.calories,
      totalProtein: totals.protein,
      totalCarbs: totals.carbs,
      totalFat: totals.fat,
      totalFiber: totals.fiber,
      totalPotassiumMg: totals.potassiumMg,
      totalSodiumMg: totals.sodiumMg,
      totalSugarG: totals.sugarG,
      micronutrients: totals.micronutrients,
      loggedAt: new Date().toISOString(),
    };

    await withUserDayLock(`${input.uid}:${input.targetDateKey}`, async () => {
      const existingDay = await getFirestoreDocRest<Partial<DayLog>>(dayPath, input.idToken);
      const mergedDay = buildMergedDayLogPayload(
        input.uid,
        input.targetDateKey,
        existingDay,
        newMeal
      );
      await setFirestoreDocRest(
        dayPath,
        mergedDay as unknown as Record<string, unknown>,
        input.idToken
      );
    });

    if (Array.isArray(analysis.foodLibraryUpserts) && analysis.foodLibraryUpserts.length > 0) {
      for (const candidate of analysis.foodLibraryUpserts) {
        try {
          const tentative = buildFoodLibraryRestPayload(input.uid, candidate);
          const libPath = `users/${input.uid}/foodLibrary/${tentative.id}`;
          const existingItem = await getFirestoreDocRest<Partial<FoodLibraryItem>>(
            libPath,
            input.idToken
          );
          const payload = buildFoodLibraryRestPayload(input.uid, candidate, existingItem);
          await setFirestoreDocRest(
            libPath,
            payload as unknown as Record<string, unknown>,
            input.idToken
          );
        } catch (libErr) {
          console.warn(
            '[BackgroundWorker] Non-fatal Food Library write error:',
            libErr instanceof Error ? libErr.message : String(libErr)
          );
        }
      }
    }

    await patchFirestoreDocRest(
      pendingPath,
      {
        status: 'completed',
        loggedMealId: mealId,
        loggedMealTitle: analysis.mealTitle.slice(0, 120),
        loggedMealSlot: analysis.mealSlot,
        loggedCalories: totals.calories,
        errorMessage: null,
        updatedAt: new Date().toISOString(),
      },
      input.idToken
    );

    return {
      ok: true,
      jobId: input.jobId,
      loggedMealId: mealId,
      result: analysis,
    };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Background meal logging failed.';
    const message = rawMsg.slice(0, 480);
    console.error(`[BackgroundWorker] Job ${input.jobId} failed:`, message);

    try {
      await patchFirestoreDocRest(
        pendingPath,
        {
          status: 'failed',
          errorMessage: message,
          updatedAt: new Date().toISOString(),
        },
        input.idToken
      );
    } catch (patchErr) {
      console.warn(
        `[BackgroundWorker] Unable to persist failed state for ${input.jobId}:`,
        patchErr instanceof Error ? patchErr.message : String(patchErr)
      );
    }

    return {
      ok: false,
      jobId: input.jobId,
      error: message,
    };
  }
}
