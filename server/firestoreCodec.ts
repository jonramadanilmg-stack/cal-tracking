import type {
  DayLog,
  FoodItem,
  FoodLibraryCandidate,
  FoodLibraryItem,
  LoggedMeal,
  MicronutrientMap,
  SupplementEntry,
} from '../src/types/nutrition';
import {
  NUTRIENT_DEFINITIONS,
  buildFoodLibraryId,
  calculateDayMicronutrients,
  convertNutrientToCanonical,
  createEmptyDayLog,
  normalizeFoodName,
  recalculateMealFromItems,
} from '../src/utils/nutrition';

export interface FirestoreRestValue {
  nullValue?: null;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  stringValue?: string;
  arrayValue?: { values?: FirestoreRestValue[] };
  mapValue?: { fields?: Record<string, FirestoreRestValue> };
}

export function toFirestoreValue(val: unknown): FirestoreRestValue {
  if (val === null || val === undefined) {
    return { nullValue: null };
  }
  if (typeof val === 'boolean') {
    return { booleanValue: val };
  }
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) {
      return { integerValue: '0' };
    }
    if (Number.isInteger(val)) {
      return { integerValue: String(val) };
    }
    return { doubleValue: val };
  }
  if (typeof val === 'string') {
    return { stringValue: val };
  }
  if (Array.isArray(val)) {
    const cleanItems = val.filter((item) => item !== undefined).map((item) => toFirestoreValue(item));
    return cleanItems.length > 0 ? { arrayValue: { values: cleanItems } } : { arrayValue: {} };
  }
  if (typeof val === 'object') {
    return { mapValue: { fields: toFirestoreFields(val as Record<string, unknown>) } };
  }
  return { stringValue: String(val) };
}

export function toFirestoreFields(
  obj: Record<string, unknown>
): Record<string, FirestoreRestValue> {
  const fields: Record<string, FirestoreRestValue> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      fields[key] = toFirestoreValue(value);
    }
  }
  return fields;
}

export function fromFirestoreValue(val: FirestoreRestValue | undefined): unknown {
  if (!val || typeof val !== 'object') return undefined;
  if ('nullValue' in val) return null;
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('stringValue' in val) return String(val.stringValue ?? '');
  if ('arrayValue' in val) {
    return Array.isArray(val.arrayValue?.values)
      ? val.arrayValue.values.map((item) => fromFirestoreValue(item))
      : [];
  }
  if ('mapValue' in val) {
    return fromFirestoreFields(val.mapValue?.fields);
  }
  return undefined;
}

export function fromFirestoreFields(
  fields?: Record<string, FirestoreRestValue>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields) return out;
  for (const [key, value] of Object.entries(fields)) {
    const decoded = fromFirestoreValue(value);
    if (decoded !== undefined) {
      out[key] = decoded;
    }
  }
  return out;
}

function sanitizeMicros(map?: MicronutrientMap): MicronutrientMap {
  if (!map) return {};
  const clean: MicronutrientMap = {};
  for (const def of NUTRIENT_DEFINITIONS) {
    const val = map[def.key];
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      clean[def.key] = Math.round(val * 100) / 100;
    }
  }
  return clean;
}

function sanitizeMealForFirestore(meal: LoggedMeal): LoggedMeal {
  const cleanItems: FoodItem[] = meal.items.slice(0, 20).map((it) => {
    const cleanMicros = sanitizeMicros(it.micronutrients);
    return {
      id: it.id,
      name: it.name.slice(0, 120),
      grams: Math.max(1, Math.round(it.grams)),
      calories: Math.max(0, Math.round(it.calories)),
      protein: Math.max(0, Math.round(it.protein)),
      carbs: Math.max(0, Math.round(it.carbs)),
      fat: Math.max(0, Math.round(it.fat)),
      fiber: Math.max(0, Math.round(it.fiber ?? 0)),
      potassiumMg: Math.max(0, Math.round(it.potassiumMg ?? 0)),
      sodiumMg: Math.max(0, Math.round(it.sodiumMg ?? 0)),
      sugarG: Math.max(0, Math.round(it.sugarG ?? 0)),
      ...(Object.keys(cleanMicros).length > 0 ? { micronutrients: cleanMicros } : {}),
      sourceType: it.sourceType,
      ...(it.sourceName ? { sourceName: it.sourceName.slice(0, 80) } : {}),
    };
  });
  const totals = recalculateMealFromItems(cleanItems);
  return {
    id: meal.id,
    slot: meal.slot,
    title: meal.title.slice(0, 120),
    items: cleanItems,
    totalCalories: totals.calories,
    totalProtein: totals.protein,
    totalCarbs: totals.carbs,
    totalFat: totals.fat,
    totalFiber: totals.fiber,
    totalPotassiumMg: totals.potassiumMg,
    totalSodiumMg: totals.sodiumMg,
    totalSugarG: totals.sugarG,
    micronutrients: totals.micronutrients,
    loggedAt: meal.loggedAt,
  };
}

function sanitizeSupplementForFirestore(sup: SupplementEntry): SupplementEntry {
  return {
    id: sup.id.slice(0, 80),
    name: sup.name.trim().slice(0, 100) || 'Supplement',
    nutrients: (sup.nutrients ?? [])
      .slice(0, 20)
      .map((n) => {
        const amount = Number.isFinite(n.amount) ? Math.max(0, n.amount) : 0;
        const canonicalAmount = convertNutrientToCanonical(n.nutrient, amount, n.unit);
        return {
          id: n.id.slice(0, 80),
          nutrient: n.nutrient,
          amount,
          unit: n.unit,
          canonicalAmount,
        };
      })
      .filter((n) => n.amount > 0 && n.canonicalAmount > 0),
    loggedAt: sup.loggedAt,
  };
}

export function buildMergedDayLogPayload(
  uid: string,
  dateKey: string,
  existingRaw: Partial<DayLog> | null,
  newMeal: LoggedMeal
): DayLog {
  const base = existingRaw
    ? {
        ...createEmptyDayLog(uid, dateKey),
        ...existingRaw,
        userId: uid,
        date: dateKey,
        meals: Array.isArray(existingRaw.meals) ? existingRaw.meals : [],
        supplements: Array.isArray(existingRaw.supplements) ? existingRaw.supplements : [],
      }
    : createEmptyDayLog(uid, dateKey);

  const dedupedMeals = base.meals.some((m) => m.id === newMeal.id)
    ? base.meals
    : [...base.meals, newMeal];

  const cleanMeals = dedupedMeals.slice(0, 30).map(sanitizeMealForFirestore);
  const cleanSupplements = (base.supplements ?? [])
    .slice(0, 30)
    .map(sanitizeSupplementForFirestore)
    .filter((s) => s.nutrients.length > 0);
  const dayMicronutrients = calculateDayMicronutrients(cleanMeals, cleanSupplements);

  const totals = cleanMeals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.totalCalories,
      protein: acc.protein + m.totalProtein,
      carbs: acc.carbs + m.totalCarbs,
      fat: acc.fat + m.totalFat,
      fiber: acc.fiber + m.totalFiber,
      potassiumMg: acc.potassiumMg + m.totalPotassiumMg,
      sodiumMg: acc.sodiumMg + m.totalSodiumMg,
      sugarG: acc.sugarG + m.totalSugarG,
    }),
    {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      potassiumMg: 0,
      sodiumMg: 0,
      sugarG: 0,
    }
  );

  return {
    userId: uid,
    date: dateKey,
    wentToGym: Boolean(base.wentToGym),
    workoutType: (base.workoutType ?? '').slice(0, 100),
    workoutCaloriesBurned: Math.min(4000, Math.max(0, Math.round(base.workoutCaloriesBurned || 0))),
    weightKg:
      typeof base.weightKg === 'number' && Number.isFinite(base.weightKg)
        ? Math.min(300, Math.max(30, Math.round(base.weightKg * 10) / 10))
        : null,
    waterLiters: Math.min(20, Math.max(0, Math.round((base.waterLiters || 0) * 100) / 100)),
    meals: cleanMeals,
    supplements: cleanSupplements,
    micronutrients: dayMicronutrients,
    totalCalories: Math.min(20000, Math.max(0, totals.calories)),
    totalProtein: Math.min(1000, Math.max(0, totals.protein)),
    totalCarbs: Math.min(2000, Math.max(0, totals.carbs)),
    totalFat: Math.min(1000, Math.max(0, totals.fat)),
    totalFiber: Math.min(500, Math.max(0, Math.round(dayMicronutrients.fiber ?? totals.fiber))),
    totalPotassiumMg: Math.min(
      20000,
      Math.max(0, Math.round(dayMicronutrients.potassiumMg ?? totals.potassiumMg))
    ),
    totalSodiumMg: Math.min(
      20000,
      Math.max(0, Math.round(dayMicronutrients.sodiumMg ?? totals.sodiumMg))
    ),
    totalSugarG: Math.min(1000, Math.max(0, Math.round(dayMicronutrients.sugarG ?? totals.sugarG))),
    confirmedFasting: false,
    estimatedFromAverage: Boolean(base.estimatedFromAverage),
    updatedAt: new Date().toISOString(),
  };
}

export function buildFoodLibraryRestPayload(
  uid: string,
  candidate: FoodLibraryCandidate,
  existingItem?: Partial<FoodLibraryItem> | null
): FoodLibraryItem {
  const now = new Date().toISOString();
  const cleanName = candidate.name.trim().slice(0, 120) || 'Custom food';
  const normalizedName = (normalizeFoodName(cleanName) || 'custom food').slice(0, 120);
  const id = (existingItem?.id || buildFoodLibraryId(cleanName)).slice(0, 128);
  const cleanMicros = sanitizeMicros(candidate.micronutrientsPer100g);

  return {
    id,
    userId: uid,
    name: cleanName,
    normalizedName,
    caloriesPer100g: Math.min(1200, Math.max(0, Math.round(candidate.caloriesPer100g))),
    proteinPer100g: Math.min(120, Math.max(0, Math.round((candidate.proteinPer100g || 0) * 10) / 10)),
    carbsPer100g: Math.min(120, Math.max(0, Math.round((candidate.carbsPer100g || 0) * 10) / 10)),
    fatPer100g: Math.min(120, Math.max(0, Math.round((candidate.fatPer100g || 0) * 10) / 10)),
    ...(typeof candidate.fiberPer100g === 'number'
      ? { fiberPer100g: Math.min(120, Math.max(0, Math.round(candidate.fiberPer100g * 10) / 10)) }
      : {}),
    ...(typeof candidate.potassiumMgPer100g === 'number'
      ? {
          potassiumMgPer100g: Math.min(
            10000,
            Math.max(0, Math.round(candidate.potassiumMgPer100g))
          ),
        }
      : {}),
    ...(typeof candidate.sodiumMgPer100g === 'number'
      ? {
          sodiumMgPer100g: Math.min(40000, Math.max(0, Math.round(candidate.sodiumMgPer100g))),
        }
      : {}),
    ...(typeof candidate.sugarGPer100g === 'number'
      ? { sugarGPer100g: Math.min(120, Math.max(0, Math.round(candidate.sugarGPer100g * 10) / 10)) }
      : {}),
    ...(Object.keys(cleanMicros).length > 0 ? { micronutrientsPer100g: cleanMicros } : {}),
    ...(candidate.sourceNote ? { sourceNote: candidate.sourceNote.slice(0, 120) } : {}),
    createdAt: typeof existingItem?.createdAt === 'string' && existingItem.createdAt ? existingItem.createdAt : now,
    updatedAt: now,
  };
}
