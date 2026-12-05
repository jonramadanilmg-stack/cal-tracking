import type {
  ActivityLevel,
  AiStrictness,
  CoachDailySummary,
  CoachMessage,
  DayLog,
  FoodItem,
  FoodLibraryItem,
  LoggedMeal,
  MealSlot,
  MicronutrientMap,
  NutrientKey,
  NutrientUnit,
  SupplementEntry,
  UserProfile,
} from '../types/nutrition';
export { NUTRIENT_EDUCATION_MAP, type NutrientEducationalInfo, type NutrientTopFood } from './nutrientEducation';
export {
  ADMIN_EMAILS,
  COACHES,
  COACH_MAP,
  getCoachDefinition,
  isAdminEmail,
  type CoachDefinition,
} from './coaches';
import { getCoachDefinition } from './coaches';

export interface MacroTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  potassiumMg: number;
  sodiumMg: number;
  sugarG: number;
  micronutrients: MicronutrientMap;
}

export interface MacroSplit {
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
}

export interface AdaptiveTargets {
  maintenanceCalories: number;
  paceDeltaDaily: number;
  baseCalories: number;
  effectiveCalories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiberTarget: number;
  potassiumTargetMg: number;
  sodiumLimitMg: number;
  sugarLimitG: number;
  bmr: number;
  tdee: number;
  bmi: number;
}

export type NutrientCategory = 'vitamin' | 'mineral' | 'structural';
export type NutrientRetention = 'daily' | 'stored';

export interface NutrientDefinition {
  key: NutrientKey;
  label: string;
  shortLabel: string;
  category: NutrientCategory;
  unit: 'mcg' | 'mg' | 'g';
  supportsIU?: boolean;
  retention: NutrientRetention;
  /** Daily fractional turnover of surplus above 1x daily target for stored nutrients */
  surplusClearanceRate: number;
  isUpperLimit?: boolean;
  retentionNote: string;
}

export interface NutrientStatus {
  key: NutrientKey;
  definition: NutrientDefinition;
  todayIntake: number;
  carriedInPool: number;
  effectiveAvailable: number;
  endOfDayPool: number;
  target: number;
  pct: number;
  daysReserveLeft: number;
}

export interface InsightsMetrics {
  averageCalories: number;
  onGoalDays: number;
  totalDays: number;
  adherencePct: number;
  averageProtein: number;
  averageFiber: number;
  averagePotassiumMg: number;
  averageSodiumMg: number;
  averageSugarG: number;
  averageMicronutrients: MicronutrientMap;
  gymDaysCount: number;
  macroSplit: MacroSplit;
}

export interface KosovoDateInfo {
  dateKey: string; // YYYY-MM-DD
  displayLabel: string; // e.g. Tuesday, 1 December
  hour: number;
  minute: number;
  timeString: string; // HH:MM
}

export const MEAL_SLOTS: MealSlot[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

export interface AiStrictnessConfig {
  value: AiStrictness;
  label: string;
  shortLabel: string;
  description: string;
}

export const AI_STRICTNESS_LEVELS: AiStrictnessConfig[] = [
  {
    value: 'easy_going',
    label: 'Easy going',
    shortLabel: 'Easy',
    description: 'Ignores vitamins completely and focuses only on calories, protein, and sustainability.',
  },
  {
    value: 'low',
    label: 'Low',
    shortLabel: 'Low',
    description: 'Lightly mentions vitamin balance occasionally without micromanaging food choices.',
  },
  {
    value: 'normal',
    label: 'Normal',
    shortLabel: 'Normal',
    description: 'Balanced guidance that prioritizes hitting the majority of daily vitamins and minerals.',
  },
  {
    value: 'high',
    label: 'High',
    shortLabel: 'High',
    description: 'High accountability expecting 100% completion across all essential vitamins and minerals.',
  },
  {
    value: 'extreme',
    label: 'Extreme',
    shortLabel: 'Extreme',
    description: 'Zero tolerance for empty calories — reacts intensely if calories go to low-vitamin foods.',
  },
];

export const AI_STRICTNESS_MAP: Record<AiStrictness, AiStrictnessConfig> = AI_STRICTNESS_LEVELS.reduce(
  (acc, item) => {
    acc[item.value] = item;
    return acc;
  },
  {} as Record<AiStrictness, AiStrictnessConfig>
);

export const NUTRIENT_DEFINITIONS: NutrientDefinition[] = [
  // Structural / Macro-Micros
  {
    key: 'fiber',
    label: 'Dietary Fiber',
    shortLabel: 'Fiber',
    category: 'structural',
    unit: 'g',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Daily gut & glycemic baseline',
  },
  {
    key: 'sugarG',
    label: 'Added Sugar',
    shortLabel: 'Sugar',
    category: 'structural',
    unit: 'g',
    retention: 'daily',
    surplusClearanceRate: 1,
    isUpperLimit: true,
    retentionNote: 'Daily upper ceiling',
  },

  // All 13 Essential Vitamins
  {
    key: 'vitaminAMcg',
    label: 'Vitamin A',
    shortLabel: 'Vit A',
    category: 'vitamin',
    unit: 'mcg',
    supportsIU: true,
    retention: 'stored',
    surplusClearanceRate: 0.025,
    retentionNote: 'Fat-soluble (hepatic reserve carryover)',
  },
  {
    key: 'vitaminCMg',
    label: 'Vitamin C',
    shortLabel: 'Vit C',
    category: 'vitamin',
    unit: 'mg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Water-soluble daily intake',
  },
  {
    key: 'vitaminDMcg',
    label: 'Vitamin D',
    shortLabel: 'Vit D',
    category: 'vitamin',
    unit: 'mcg',
    supportsIU: true,
    retention: 'stored',
    surplusClearanceRate: 0.045,
    retentionNote: 'Fat-soluble (carries over across days)',
  },
  {
    key: 'vitaminEMg',
    label: 'Vitamin E',
    shortLabel: 'Vit E',
    category: 'vitamin',
    unit: 'mg',
    supportsIU: true,
    retention: 'stored',
    surplusClearanceRate: 0.05,
    retentionNote: 'Fat-soluble (adipose reserve carryover)',
  },
  {
    key: 'vitaminKMcg',
    label: 'Vitamin K',
    shortLabel: 'Vit K',
    category: 'vitamin',
    unit: 'mcg',
    retention: 'stored',
    surplusClearanceRate: 0.1,
    retentionNote: 'Fat-soluble (multi-day tissue reserve)',
  },
  {
    key: 'vitaminB1Mg',
    label: 'Thiamin (B1)',
    shortLabel: 'B1',
    category: 'vitamin',
    unit: 'mg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Water-soluble daily intake',
  },
  {
    key: 'vitaminB2Mg',
    label: 'Riboflavin (B2)',
    shortLabel: 'B2',
    category: 'vitamin',
    unit: 'mg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Water-soluble daily intake',
  },
  {
    key: 'vitaminB3Mg',
    label: 'Niacin (B3)',
    shortLabel: 'B3',
    category: 'vitamin',
    unit: 'mg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Water-soluble daily intake',
  },
  {
    key: 'vitaminB5Mg',
    label: 'Pantothenic Acid (B5)',
    shortLabel: 'B5',
    category: 'vitamin',
    unit: 'mg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Water-soluble daily intake',
  },
  {
    key: 'vitaminB6Mg',
    label: 'Vitamin B6',
    shortLabel: 'B6',
    category: 'vitamin',
    unit: 'mg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Water-soluble daily intake',
  },
  {
    key: 'vitaminB7Mcg',
    label: 'Biotin (B7)',
    shortLabel: 'B7',
    category: 'vitamin',
    unit: 'mcg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Water-soluble daily intake',
  },
  {
    key: 'vitaminB9Mcg',
    label: 'Folate (B9)',
    shortLabel: 'Folate',
    category: 'vitamin',
    unit: 'mcg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Water-soluble daily intake',
  },
  {
    key: 'vitaminB12Mcg',
    label: 'Vitamin B12',
    shortLabel: 'B12',
    category: 'vitamin',
    unit: 'mcg',
    retention: 'stored',
    surplusClearanceRate: 0.01,
    retentionNote: 'Stored in liver (slow multi-week turnover)',
  },

  // All 13 Essential Minerals
  {
    key: 'calciumMg',
    label: 'Calcium',
    shortLabel: 'Ca',
    category: 'mineral',
    unit: 'mg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Daily skeletal & signaling target',
  },
  {
    key: 'ironMg',
    label: 'Iron',
    shortLabel: 'Fe',
    category: 'mineral',
    unit: 'mg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Daily oxygen-transport target',
  },
  {
    key: 'magnesiumMg',
    label: 'Magnesium',
    shortLabel: 'Mg',
    category: 'mineral',
    unit: 'mg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Daily enzymatic & neuromuscular target',
  },
  {
    key: 'phosphorusMg',
    label: 'Phosphorus',
    shortLabel: 'P',
    category: 'mineral',
    unit: 'mg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Daily ATP & cellular target',
  },
  {
    key: 'potassiumMg',
    label: 'Potassium',
    shortLabel: 'K',
    category: 'mineral',
    unit: 'mg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Daily electrolyte balance',
  },
  {
    key: 'sodiumMg',
    label: 'Sodium',
    shortLabel: 'Na',
    category: 'mineral',
    unit: 'mg',
    retention: 'daily',
    surplusClearanceRate: 1,
    isUpperLimit: true,
    retentionNote: 'Daily upper ceiling',
  },
  {
    key: 'zincMg',
    label: 'Zinc',
    shortLabel: 'Zn',
    category: 'mineral',
    unit: 'mg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Daily immune & recovery target',
  },
  {
    key: 'copperMcg',
    label: 'Copper',
    shortLabel: 'Cu',
    category: 'mineral',
    unit: 'mcg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Daily mitochondrial cofactor target',
  },
  {
    key: 'manganeseMg',
    label: 'Manganese',
    shortLabel: 'Mn',
    category: 'mineral',
    unit: 'mg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Daily antioxidant enzyme target',
  },
  {
    key: 'seleniumMcg',
    label: 'Selenium',
    shortLabel: 'Se',
    category: 'mineral',
    unit: 'mcg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Daily thyroid & glutathione target',
  },
  {
    key: 'iodineMcg',
    label: 'Iodine',
    shortLabel: 'I',
    category: 'mineral',
    unit: 'mcg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Daily thyroid hormone target',
  },
  {
    key: 'chromiumMcg',
    label: 'Chromium',
    shortLabel: 'Cr',
    category: 'mineral',
    unit: 'mcg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Daily insulin sensitivity cofactor',
  },
  {
    key: 'molybdenumMcg',
    label: 'Molybdenum',
    shortLabel: 'Mo',
    category: 'mineral',
    unit: 'mcg',
    retention: 'daily',
    surplusClearanceRate: 1,
    retentionNote: 'Daily sulfur-amino oxidase cofactor',
  },
];

export const NUTRIENT_DEF_MAP: Record<NutrientKey, NutrientDefinition> = NUTRIENT_DEFINITIONS.reduce(
  (acc, def) => {
    acc[def.key] = def;
    return acc;
  },
  {} as Record<NutrientKey, NutrientDefinition>
);

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  Sedentary: 1.2,
  Light: 1.375,
  Moderate: 1.55,
  Active: 1.725,
  'Very Active': 1.9,
};

export function roundNum(value: number | undefined | null): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value));
}

export function roundNutrient(value: number | undefined | null): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 0;
  if (value >= 100) return Math.round(value);
  if (value >= 10) return Math.round(value * 10) / 10;
  return Math.round(value * 100) / 100;
}

export function formatNutrientValue(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  if (value >= 100) return Math.round(value).toLocaleString('en-US');
  if (value >= 10) return (Math.round(value * 10) / 10).toString();
  return (Math.round(value * 100) / 100).toString();
}

export function getSupportedUnitsForNutrient(nutrient: NutrientKey): NutrientUnit[] {
  const def = NUTRIENT_DEF_MAP[nutrient];
  if (!def) return ['mg', 'mcg', 'g'];
  if (def.supportsIU) {
    return def.unit === 'mcg' ? ['IU', 'mcg', 'mg'] : ['IU', 'mg', 'mcg'];
  }
  if (def.unit === 'g') return ['g', 'mg', 'mcg'];
  if (def.unit === 'mcg') return ['mcg', 'mg', 'g'];
  return ['mg', 'mcg', 'g'];
}

/**
 * Converts a user-entered dose & unit into the nutrient's canonical unit (mcg, mg, or g).
 */
export function convertNutrientToCanonical(
  nutrient: NutrientKey,
  amount: number,
  unit: NutrientUnit
): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const def = NUTRIENT_DEF_MAP[nutrient];
  if (!def) return 0;

  // Handle IU conversions for Vitamins A, D, and E
  if (unit === 'IU') {
    if (nutrient === 'vitaminDMcg') return roundNutrient(amount * 0.025); // 1 IU = 0.025 mcg
    if (nutrient === 'vitaminAMcg') return roundNutrient(amount * 0.3); // 1 IU retinol = 0.3 mcg RAE
    if (nutrient === 'vitaminEMg') return roundNutrient(amount * 0.67); // 1 IU d-alpha-tocopherol = 0.67 mg
    // Safe fallback if IU passed unexpectedly
    return roundNutrient(amount);
  }

  // Convert input unit to milligrams first
  let mgValue = amount;
  if (unit === 'mcg') mgValue = amount / 1000;
  else if (unit === 'g') mgValue = amount * 1000;

  // Convert milligrams to canonical unit
  if (def.unit === 'mcg') return roundNutrient(mgValue * 1000);
  if (def.unit === 'g') return roundNutrient(mgValue / 1000);
  return roundNutrient(mgValue);
}

export function extractItemMicronutrients(item: FoodItem): MicronutrientMap {
  const result: MicronutrientMap = {};
  if (item.micronutrients) {
    for (const def of NUTRIENT_DEFINITIONS) {
      const val = item.micronutrients[def.key];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        result[def.key] = roundNutrient(val);
      }
    }
  }
  if (typeof item.fiber === 'number' && item.fiber > 0 && result.fiber === undefined) {
    result.fiber = roundNutrient(item.fiber);
  }
  if (typeof item.potassiumMg === 'number' && item.potassiumMg > 0 && result.potassiumMg === undefined) {
    result.potassiumMg = roundNutrient(item.potassiumMg);
  }
  if (typeof item.sodiumMg === 'number' && item.sodiumMg > 0 && result.sodiumMg === undefined) {
    result.sodiumMg = roundNutrient(item.sodiumMg);
  }
  if (typeof item.sugarG === 'number' && item.sugarG > 0 && result.sugarG === undefined) {
    result.sugarG = roundNutrient(item.sugarG);
  }
  return result;
}

export function mergeMicronutrientMaps(maps: Array<MicronutrientMap | undefined>): MicronutrientMap {
  const merged: MicronutrientMap = {};
  for (const map of maps) {
    if (!map) continue;
    for (const def of NUTRIENT_DEFINITIONS) {
      const val = map[def.key];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        merged[def.key] = roundNutrient((merged[def.key] ?? 0) + val);
      }
    }
  }
  return merged;
}

export function calculateSupplementsMicronutrients(
  supplements: SupplementEntry[] | undefined
): MicronutrientMap {
  if (!supplements || supplements.length === 0) return {};
  const merged: MicronutrientMap = {};
  for (const sup of supplements) {
    for (const item of sup.nutrients) {
      const canonical =
        typeof item.canonicalAmount === 'number' && item.canonicalAmount > 0
          ? item.canonicalAmount
          : convertNutrientToCanonical(item.nutrient, item.amount, item.unit);
      if (canonical > 0) {
        merged[item.nutrient] = roundNutrient((merged[item.nutrient] ?? 0) + canonical);
      }
    }
  }
  return merged;
}

export function calculateDayMicronutrients(
  meals: LoggedMeal[],
  supplements?: SupplementEntry[]
): MicronutrientMap {
  const mealMaps = meals.map((m) => {
    if (m.micronutrients && Object.keys(m.micronutrients).length > 0) {
      return mergeMicronutrientMaps([
        m.micronutrients,
        {
          fiber: m.totalFiber,
          potassiumMg: m.totalPotassiumMg,
          sodiumMg: m.totalSodiumMg,
          sugarG: m.totalSugarG,
        },
      ]);
    }
    return mergeMicronutrientMaps(m.items.map(extractItemMicronutrients));
  });
  const supMap = calculateSupplementsMicronutrients(supplements);
  return mergeMicronutrientMaps([...mealMaps, supMap]);
}

/**
 * Returns the current date & time in Kosovo (Europe/Belgrade, CET/CEST).
 */
export function getKosovoDateInfo(now: Date = new Date()): KosovoDateInfo {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Belgrade',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';

  const year = get('year');
  const month = get('month');
  const day = get('day');
  const weekday = get('weekday');
  const rawHour = Number(get('hour'));
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(get('minute'));

  const monthName = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Belgrade',
    month: 'long',
  }).format(now);

  const dayNum = Number(day);

  return {
    dateKey: `${year}-${month}-${day}`,
    displayLabel: `${weekday}, ${dayNum} ${monthName}`,
    hour,
    minute,
    timeString: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  };
}

/**
 * Formats an ISO timestamp string to local Kosovo HH:MM (Europe/Belgrade).
 */
export function formatKosovoTimeHM(isoString?: string): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Belgrade',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const rawHour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/**
 * Suggests default meal slot from Kosovo local hour, noting overlap windows.
 */
export function suggestMealSlotFromKosovoHour(hour: number): MealSlot {
  if (hour >= 5 && hour < 11) return 'Breakfast';
  if (hour >= 11 && hour < 15) return 'Lunch';
  if (hour >= 15 && hour < 18) return 'Snacks';
  if (hour >= 18 && hour < 23) return 'Dinner';
  return 'Snacks';
}

export function recalculateMealFromItems(items: FoodItem[]): MacroTotals {
  const base = items.reduce(
    (acc, item) => ({
      calories: acc.calories + roundNum(item.calories),
      protein: acc.protein + roundNum(item.protein),
      carbs: acc.carbs + roundNum(item.carbs),
      fat: acc.fat + roundNum(item.fat),
      fiber: acc.fiber + roundNum(item.fiber ?? item.micronutrients?.fiber),
      potassiumMg:
        acc.potassiumMg + roundNum(item.potassiumMg ?? item.micronutrients?.potassiumMg),
      sodiumMg: acc.sodiumMg + roundNum(item.sodiumMg ?? item.micronutrients?.sodiumMg),
      sugarG: acc.sugarG + roundNum(item.sugarG ?? item.micronutrients?.sugarG),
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
  const micronutrients = mergeMicronutrientMaps(items.map(extractItemMicronutrients));
  micronutrients.fiber = base.fiber;
  micronutrients.potassiumMg = base.potassiumMg;
  micronutrients.sodiumMg = base.sodiumMg;
  micronutrients.sugarG = base.sugarG;

  return {
    ...base,
    micronutrients,
  };
}

export function scaleFoodItemByGrams(item: FoodItem, newGrams: number): FoodItem {
  const safeGrams = Math.max(1, roundNum(newGrams));
  const baseGrams = Math.max(1, item.grams);
  const ratio = safeGrams / baseGrams;

  let scaledMicros: MicronutrientMap | undefined;
  if (item.micronutrients) {
    scaledMicros = {};
    for (const def of NUTRIENT_DEFINITIONS) {
      const val = item.micronutrients[def.key];
      if (typeof val === 'number' && val > 0) {
        scaledMicros[def.key] = roundNutrient(val * ratio);
      }
    }
  }

  return {
    ...item,
    grams: safeGrams,
    calories: roundNum(item.calories * ratio),
    protein: roundNum(item.protein * ratio),
    carbs: roundNum(item.carbs * ratio),
    fat: roundNum(item.fat * ratio),
    fiber: item.fiber !== undefined ? roundNum(item.fiber * ratio) : undefined,
    potassiumMg: item.potassiumMg !== undefined ? roundNum(item.potassiumMg * ratio) : undefined,
    sodiumMg: item.sodiumMg !== undefined ? roundNum(item.sodiumMg * ratio) : undefined,
    sugarG: item.sugarG !== undefined ? roundNum(item.sugarG * ratio) : undefined,
    ...(scaledMicros ? { micronutrients: scaledMicros } : {}),
  };
}

export function calculateDayTotals(meals: LoggedMeal[], supplements?: SupplementEntry[]): MacroTotals {
  const base = meals.reduce(
    (acc, meal) => ({
      calories: acc.calories + roundNum(meal.totalCalories),
      protein: acc.protein + roundNum(meal.totalProtein),
      carbs: acc.carbs + roundNum(meal.totalCarbs),
      fat: acc.fat + roundNum(meal.totalFat),
      fiber: acc.fiber + roundNum(meal.totalFiber),
      potassiumMg: acc.potassiumMg + roundNum(meal.totalPotassiumMg),
      sodiumMg: acc.sodiumMg + roundNum(meal.totalSodiumMg),
      sugarG: acc.sugarG + roundNum(meal.totalSugarG),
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
  const micronutrients = calculateDayMicronutrients(meals, supplements);
  return {
    ...base,
    fiber: roundNum(micronutrients.fiber ?? base.fiber),
    potassiumMg: roundNum(micronutrients.potassiumMg ?? base.potassiumMg),
    sodiumMg: roundNum(micronutrients.sodiumMg ?? base.sodiumMg),
    sugarG: roundNum(micronutrients.sugarG ?? base.sugarG),
    micronutrients,
  };
}

export function calculateBMI(weightKg: number, heightCm: number): number {
  const heightM = Math.max(1, heightCm) / 100;
  const bmi = weightKg / (heightM * heightM);
  return Math.round(bmi * 10) / 10;
}

export function calculateMacrosForCalories(
  profile: Pick<UserProfile, 'currentWeightKg' | 'calorieBlockers'>,
  targetCalories: number,
  wentToGymToday = false
): { protein: number; carbs: number; fat: number } {
  const blockers = new Set((profile.calorieBlockers ?? []).map((b) => b.toLowerCase()));
  const highProteinMode = blockers.has('high protein');
  const proteinPerKg = highProteinMode || wentToGymToday ? 2.0 : 1.7;
  const protein = Math.max(60, Math.round(profile.currentWeightKg * proteinPerKg));
  const fatCals = Math.round(targetCalories * 0.27);
  const fat = Math.max(35, Math.round(fatCals / 9));
  const remainingCals = Math.max(200, targetCalories - protein * 4 - fat * 9);
  const carbs = Math.round(remainingCals / 4);
  return { protein, carbs, fat };
}

/**
 * Computes BMR, TDEE, BMI, maintenance baseline (calories needed to stay at current weight),
 * pace-adjusted daily calorie goal, and macro targets adjusted for training.
 */
export function calculateAdaptiveTargets(
  profile: UserProfile,
  wentToGymToday = false
): AdaptiveTargets {
  const sexOffset = profile.sex === 'male' ? 5 : profile.sex === 'female' ? -161 : -78;
  const bmr = Math.round(
    10 * profile.currentWeightKg + 6.25 * profile.heightCm - 5 * profile.age + sexOffset
  );
  const multiplier = ACTIVITY_MULTIPLIERS[profile.activityLevel] ?? 1.55;
  const tdee = Math.round(bmr * multiplier);
  const bmi = calculateBMI(profile.currentWeightKg, profile.heightCm);

  const maintenanceCalories =
    typeof profile.customMaintenanceKcal === 'number' &&
    Number.isFinite(profile.customMaintenanceKcal)
      ? Math.max(800, Math.min(6000, Math.round(profile.customMaintenanceKcal)))
      : tdee;

  const paceDeltaDaily = Math.round((profile.weeklyPaceKg * 7700) / 7);
  const autoDailyGoal = Math.max(1200, Math.min(5500, maintenanceCalories + paceDeltaDaily));

  const baseCalories = profile.customBaselineEnabled
    ? Math.max(800, Math.min(6000, Math.round(profile.calories)))
    : autoDailyGoal;

  const trainingBonus = wentToGymToday ? roundNum(profile.trainingBonusKcal) : 0;
  const effectiveCalories = baseCalories + trainingBonus;

  const blockers = new Set((profile.calorieBlockers ?? []).map((b) => b.toLowerCase()));
  const lowSugarMode = blockers.has('low added sugar');

  let protein = profile.protein;
  let carbs = profile.carbs;
  let fat = profile.fat;

  if (!profile.customBaselineEnabled) {
    const derived = calculateMacrosForCalories(profile, effectiveCalories, wentToGymToday);
    protein = derived.protein;
    carbs = derived.carbs;
    fat = derived.fat;
  } else if (wentToGymToday && trainingBonus > 0) {
    carbs = profile.carbs + Math.round((trainingBonus * 0.75) / 4);
    protein = profile.protein + Math.round((trainingBonus * 0.25) / 4);
  }

  const bmiActiveFactor = bmi >= 27 ? 1.05 : 1.0;

  return {
    maintenanceCalories,
    paceDeltaDaily,
    baseCalories,
    effectiveCalories,
    protein,
    carbs,
    fat,
    fiberTarget: Math.max(25, Math.round((effectiveCalories / 1000) * 14)),
    potassiumTargetMg: Math.round(
      (profile.sex === 'female' ? 2800 : 3400) * bmiActiveFactor + (wentToGymToday ? 300 : 0)
    ),
    sodiumLimitMg: wentToGymToday ? 2500 : 2300,
    sugarLimitG: lowSugarMode ? 20 : Math.min(35, Math.max(22, Math.round((effectiveCalories * 0.05) / 4))),
    bmr,
    tdee,
    bmi,
  };
}

/**
 * Computes personalized daily targets for ALL 28 biomarkers (13 vitamins, 13 minerals, fiber, added sugar),
 * biometrically calibrated by age, sex, BMI, body mass, training status, calorie horizon, and blockers.
 */
export function calculateBiometricNutrientTargets(
  profile: UserProfile,
  wentToGymToday = false
): Record<NutrientKey, number> {
  const adaptive = calculateAdaptiveTargets(profile, wentToGymToday);
  const bmi = adaptive.bmi;
  const age = profile.age;
  const isMale = profile.sex === 'male';
  const isFemale = profile.sex === 'female';
  const weightKg = profile.currentWeightKg;
  const activeTraining =
    wentToGymToday ||
    profile.activityLevel === 'Active' ||
    profile.activityLevel === 'Very Active';

  // BMI & body-mass physiological scaling factors
  const vitDBmiMultiplier = bmi >= 30 ? 1.5 : bmi >= 25 ? 1.25 : 1.0;
  const fatSolubleBmiFactor = bmi >= 30 ? 1.15 : bmi >= 25 ? 1.07 : 1.0;
  const oxidativeBmiFactor = bmi >= 30 ? 1.15 : bmi >= 25 ? 1.05 : 1.0;
  const metabolicRateFactor = Math.max(0.85, Math.min(1.4, adaptive.effectiveCalories / 2100));
  const trainingFactor = wentToGymToday ? 1.12 : activeTraining ? 1.06 : 1.0;

  return {
    fiber: adaptive.fiberTarget,
    sugarG: adaptive.sugarLimitG,

    // Vitamins (13)
    vitaminAMcg: roundNutrient((isMale ? 900 : isFemale ? 700 : 800) * fatSolubleBmiFactor),
    vitaminCMg: roundNutrient((isMale ? 90 : isFemale ? 75 : 85) * oxidativeBmiFactor * trainingFactor),
    vitaminDMcg: roundNutrient((age >= 70 ? 20 : age >= 50 ? 17.5 : 15) * vitDBmiMultiplier),
    vitaminEMg: roundNutrient(15 * fatSolubleBmiFactor * oxidativeBmiFactor),
    vitaminKMcg: roundNutrient((isMale ? 120 : isFemale ? 90 : 105) * fatSolubleBmiFactor),
    vitaminB1Mg: roundNutrient((isMale ? 1.2 : isFemale ? 1.1 : 1.15) * Math.max(1, metabolicRateFactor * 0.95) * trainingFactor),
    vitaminB2Mg: roundNutrient((isMale ? 1.3 : isFemale ? 1.1 : 1.2) * Math.max(1, metabolicRateFactor * 0.95) * trainingFactor),
    vitaminB3Mg: roundNutrient((isMale ? 16 : isFemale ? 14 : 15) * Math.max(1, metabolicRateFactor * 0.95)),
    vitaminB5Mg: roundNutrient(5 * (activeTraining ? 1.1 : 1.0)),
    vitaminB6Mg: roundNutrient((age > 50 ? (isMale ? 1.7 : 1.5) : 1.3) * (profile.protein > 130 ? 1.15 : 1.0)),
    vitaminB7Mcg: roundNutrient(30 * (activeTraining ? 1.1 : 1.0)),
    vitaminB9Mcg: roundNutrient(400 * (bmi >= 30 ? 1.1 : 1.0)),
    vitaminB12Mcg: roundNutrient(age >= 50 ? 3.2 : 2.4),

    // Minerals (13)
    calciumMg: roundNutrient(age >= 71 || (isFemale && age >= 51) ? 1200 : 1000),
    ironMg: roundNutrient((isFemale && age < 51 ? 18 : 8) * (wentToGymToday ? 1.1 : 1.0)),
    magnesiumMg: roundNutrient(
      Math.max(
        isMale ? (age >= 31 ? 420 : 400) : isFemale ? (age >= 31 ? 320 : 310) : 365,
        Math.round(weightKg * 5.0)
      ) + (wentToGymToday ? 35 : 0)
    ),
    phosphorusMg: roundNutrient(age < 19 ? 1250 : 700),
    potassiumMg: adaptive.potassiumTargetMg,
    sodiumMg: adaptive.sodiumLimitMg,
    zincMg: roundNutrient((isMale ? 11 : isFemale ? 8 : 9.5) * (wentToGymToday ? 1.15 : 1.0)),
    copperMcg: roundNutrient(900 * (activeTraining ? 1.05 : 1.0)),
    manganeseMg: roundNutrient(isMale ? 2.3 : isFemale ? 1.8 : 2.0),
    seleniumMcg: roundNutrient(55 * (bmi >= 30 ? 1.1 : 1.0)),
    iodineMcg: 150,
    chromiumMcg: roundNutrient(isMale ? (age > 50 ? 30 : 35) : isFemale ? (age > 50 ? 20 : 25) : 30),
    molybdenumMcg: 45,
  };
}

function shiftDateKeyUtc(dateKey: string, deltaDays: number): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

/**
 * Simulates daily nutrient intake + multi-day physiological carryover for stored vitamins (A, D, E, K, B12).
 * Stored vitamins do NOT reset to 0 overnight: each day adds food+supplement intake to the active pool
 * and removes what the body consumes (daily biometric need + modest surplus clearance).
 */
export function computeNutrientPoolStatus(
  days: DayLog[],
  targetDateKey: string,
  profile: UserProfile
): NutrientStatus[] {
  const dayByKey = new Map<string, DayLog>();
  let earliestDate = targetDateKey;
  for (const d of days) {
    dayByKey.set(d.date, d);
    if (d.date < earliestDate && d.date <= targetDateKey) {
      earliestDate = d.date;
    }
  }

  // Cap lookback window to 365 days before targetDateKey
  const minLookbackDate = shiftDateKeyUtc(targetDateKey, -365);
  const startDate = earliestDate < minLookbackDate ? minLookbackDate : earliestDate;

  // Build chronological list of date keys from startDate to targetDateKey inclusive
  const timelineKeys: string[] = [];
  let cursor = startDate;
  while (cursor <= targetDateKey && timelineKeys.length <= 370) {
    timelineKeys.push(cursor);
    cursor = shiftDateKeyUtc(cursor, 1);
  }
  if (timelineKeys.length === 0) {
    timelineKeys.push(targetDateKey);
  }

  // Precompute daily micronutrient map per timeline day
  const dailyTotalsByKey = new Map<string, MicronutrientMap>();
  for (const key of timelineKeys) {
    const log = dayByKey.get(key);
    if (log) {
      dailyTotalsByKey.set(key, calculateDayMicronutrients(log.meals, log.supplements));
    } else {
      dailyTotalsByKey.set(key, {});
    }
  }

  const targetDayLog = dayByKey.get(targetDateKey);
  const targetDayTargets = calculateBiometricNutrientTargets(
    profile,
    targetDayLog?.wentToGym ?? false
  );

  return NUTRIENT_DEFINITIONS.map((def) => {
    const target = targetDayTargets[def.key];

    if (def.retention === 'daily') {
      const todayMap = dailyTotalsByKey.get(targetDateKey) ?? {};
      const todayIntake = roundNutrient(todayMap[def.key] ?? 0);
      const pct = target > 0 ? Math.min(200, Math.round((todayIntake / target) * 100)) : 0;
      return {
        key: def.key,
        definition: def,
        todayIntake,
        carriedInPool: 0,
        effectiveAvailable: todayIntake,
        endOfDayPool: 0,
        target,
        pct,
        daysReserveLeft: 0,
      };
    }

    // Stored nutrient simulation across chronological days up to targetDateKey
    let pool = 0;
    let carriedIntoTargetDay = 0;
    let todayIntake = 0;
    let availableOnTargetDay = 0;

    for (let i = 0; i < timelineKeys.length; i++) {
      const key = timelineKeys[i];
      const log = dayByKey.get(key);
      const dayTargets = calculateBiometricNutrientTargets(profile, log?.wentToGym ?? false);
      const dayNeed = dayTargets[def.key];
      const intake = (dailyTotalsByKey.get(key) ?? {})[def.key] ?? 0;

      if (key === targetDateKey) {
        carriedIntoTargetDay = roundNutrient(pool);
        todayIntake = roundNutrient(intake);
        availableOnTargetDay = roundNutrient(pool + intake);
      }

      const poolWithIntake = Math.min(dayNeed * 30, pool + intake);
      const excessAboveDaily = Math.max(0, poolWithIntake - dayNeed);
      const dailyBodyUsage = dayNeed + excessAboveDaily * def.surplusClearanceRate;
      pool = Math.max(0, poolWithIntake - dailyBodyUsage);
    }

    const effectiveAvailable = availableOnTargetDay;
    const endOfDayPool = roundNutrient(pool);
    const pct = target > 0 ? Math.min(200, Math.round((effectiveAvailable / target) * 100)) : 0;
    const daysReserveLeft =
      target > 0 ? Math.round((endOfDayPool / target) * 10) / 10 : 0;

    return {
      key: def.key,
      definition: def,
      todayIntake,
      carriedInPool: carriedIntoTargetDay,
      effectiveAvailable,
      endOfDayPool,
      target,
      pct,
      daysReserveLeft,
    };
  });
}

export function calculateRemaining(
  targets: { calories: number; protein: number; carbs: number; fat: number },
  totals: { calories: number; protein: number; carbs: number; fat: number }
) {
  return {
    kcalLeft: Math.max(0, targets.calories - totals.calories),
    kcalOver: Math.max(0, totals.calories - targets.calories),
    proteinLeft: Math.max(0, targets.protein - totals.protein),
    carbsLeft: Math.max(0, targets.carbs - totals.carbs),
    fatLeft: Math.max(0, targets.fat - totals.fat),
    progressRatio: targets.calories > 0 ? Math.min(1, totals.calories / targets.calories) : 0,
  };
}

export function calculateMacroSplit(totals: {
  protein: number;
  carbs: number;
  fat: number;
}): MacroSplit {
  const proteinCals = Math.max(0, totals.protein) * 4;
  const carbsCals = Math.max(0, totals.carbs) * 4;
  const fatCals = Math.max(0, totals.fat) * 9;
  const totalMacroCals = proteinCals + carbsCals + fatCals;

  if (totalMacroCals <= 0) {
    return { proteinPct: 0, carbsPct: 0, fatPct: 0 };
  }

  const proteinPct = Math.round((proteinCals / totalMacroCals) * 100);
  const carbsPct = Math.round((carbsCals / totalMacroCals) * 100);
  const fatPct = Math.max(0, 100 - proteinPct - carbsPct);

  return { proteinPct, carbsPct, fatPct };
}

export function calculateWeeksToGoal(
  currentWeightKg: number,
  goalWeightKg: number,
  weeklyPaceKg: number
): number {
  const diff = Math.abs(goalWeightKg - currentWeightKg);
  if (diff < 0.05) return 0;
  const absPace = Math.abs(weeklyPaceKg);
  if (absPace < 0.05) return 0;
  if (goalWeightKg < currentWeightKg && weeklyPaceKg >= 0) return 0;
  if (goalWeightKg > currentWeightKg && weeklyPaceKg <= 0) return 0;
  return Math.ceil(diff / absPace);
}

export function calculateWeightProgressPct(
  startWeightKg: number,
  currentWeightKg: number,
  goalWeightKg: number
): number {
  const totalSpan = Math.abs(goalWeightKg - startWeightKg);
  if (totalSpan < 0.05) return 100;
  const progress = Math.abs(currentWeightKg - startWeightKg);
  const towardGoal =
    (goalWeightKg < startWeightKg && currentWeightKg <= startWeightKg) ||
    (goalWeightKg > startWeightKg && currentWeightKg >= startWeightKg);
  if (!towardGoal) return 0;
  return Math.min(100, Math.max(0, Math.round((progress / totalSpan) * 100)));
}

export function computeStreakDays(days: DayLog[], todayKey: string): number {
  const activeDates = new Set(
    days
      .filter(
        (d) =>
          d.meals.length > 0 ||
          (d.supplements?.length ?? 0) > 0 ||
          d.wentToGym ||
          d.weightKg !== null
      )
      .map((d) => d.date)
  );
  if (activeDates.size === 0) return 0;

  const parseDate = (key: string) => new Date(`${key}T12:00:00Z`);
  const formatDate = (d: Date) => d.toISOString().slice(0, 10);

  const cursor = parseDate(todayKey);
  if (!activeDates.has(todayKey)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!activeDates.has(formatDate(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (activeDates.has(formatDate(cursor))) {
    streak++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function calculateInsightsMetrics(
  days: DayLog[],
  dailyCalorieGoal: number
): InsightsMetrics {
  const activeDays = days.filter((d) => d.totalCalories > 0);
  const gymDaysCount = days.filter((d) => d.wentToGym).length;

  if (activeDays.length === 0) {
    return {
      averageCalories: 0,
      onGoalDays: 0,
      totalDays: 0,
      adherencePct: 0,
      averageProtein: 0,
      averageFiber: 0,
      averagePotassiumMg: 0,
      averageSodiumMg: 0,
      averageSugarG: 0,
      averageMicronutrients: {},
      gymDaysCount,
      macroSplit: { proteinPct: 0, carbsPct: 0, fatPct: 0 },
    };
  }

  const microSum: MicronutrientMap = {};
  const totals = activeDays.reduce(
    (acc, d) => {
      const dayMicros = calculateDayMicronutrients(d.meals, d.supplements);
      for (const def of NUTRIENT_DEFINITIONS) {
        const val = dayMicros[def.key] ?? 0;
        if (val > 0) {
          microSum[def.key] = (microSum[def.key] ?? 0) + val;
        }
      }
      return {
        calories: acc.calories + roundNum(d.totalCalories),
        protein: acc.protein + roundNum(d.totalProtein),
        carbs: acc.carbs + roundNum(d.totalCarbs),
        fat: acc.fat + roundNum(d.totalFat),
        fiber: acc.fiber + roundNum(dayMicros.fiber ?? d.totalFiber),
        potassiumMg: acc.potassiumMg + roundNum(dayMicros.potassiumMg ?? d.totalPotassiumMg),
        sodiumMg: acc.sodiumMg + roundNum(dayMicros.sodiumMg ?? d.totalSodiumMg),
        sugarG: acc.sugarG + roundNum(dayMicros.sugarG ?? d.totalSugarG),
      };
    },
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

  const averageMicronutrients: MicronutrientMap = {};
  for (const def of NUTRIENT_DEFINITIONS) {
    const sum = microSum[def.key] ?? 0;
    if (sum > 0) {
      averageMicronutrients[def.key] = roundNutrient(sum / activeDays.length);
    }
  }

  const upperThreshold = Math.round(dailyCalorieGoal * 1.05);
  const lowerThreshold = Math.round(dailyCalorieGoal * 0.7);
  const onGoalDays = activeDays.filter(
    (d) => d.totalCalories <= upperThreshold && d.totalCalories >= lowerThreshold
  ).length;

  return {
    averageCalories: Math.round(totals.calories / activeDays.length),
    onGoalDays,
    totalDays: activeDays.length,
    adherencePct: Math.round((onGoalDays / activeDays.length) * 100),
    averageProtein: Math.round(totals.protein / activeDays.length),
    averageFiber: Math.round(totals.fiber / activeDays.length),
    averagePotassiumMg: Math.round(totals.potassiumMg / activeDays.length),
    averageSodiumMg: Math.round(totals.sodiumMg / activeDays.length),
    averageSugarG: Math.round(totals.sugarG / activeDays.length),
    averageMicronutrients,
    gymDaysCount,
    macroSplit: calculateMacroSplit(totals),
  };
}

/**
 * Builds a compact plain-text document of all user foods, supplements, gym logs, and weights
 * so Bryan Johnson has complete historical context without blowing prompt token limits.
 */
export function buildCompactFoodLedger(
  days: DayLog[],
  profile: UserProfile,
  todayKey: string = getKosovoDateInfo().dateKey
): string {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const targets = calculateAdaptiveTargets(profile, false);
  const weeklyBudget = computeWeeklyCalorieBudget(days, profile, todayKey);
  const strictness = AI_STRICTNESS_MAP[profile.aiStrictness ?? 'normal'] ?? AI_STRICTNESS_MAP.normal;
  const coach = getCoachDefinition(profile.selectedCoach);
  const cheatStatusToken = weeklyBudget.cheatDayUsed
    ? `USED on ${weeklyBudget.cheatDayDate} (${weeklyBudget.cheatDayCalories}kcal, +${weeklyBudget.cheatDayOverMaintenanceKcal}kcal over maint)`
    : `AVAILABLE (triggers when a day reaches >=${weeklyBudget.todayCheatThresholdCalories}kcal, maint+100)`;
  const lines: string[] = [
    `PROFILE: age=${profile.age}, sex=${profile.sex}, height=${profile.heightCm}cm, weight=${profile.currentWeightKg}kg->${profile.goalWeightKg}kg, bmi=${targets.bmi}, pace=${profile.weeklyPaceKg}kg/wk, activity=${profile.activityLevel}, maintenanceBaseline=${targets.maintenanceCalories}kcal(${typeof profile.customMaintenanceKcal === 'number' ? 'custom' : 'auto-TDEE'}), dailyTarget=${targets.baseCalories}kcal(${profile.customBaselineEnabled ? 'custom-goal' : 'pace-adjusted'}), gymBonus=+${profile.trainingBonusKcal}kcal`,
    `SELECTED_COACH: ${coach.name} (${coach.id}) | AI_STRICTNESS: ${strictness.label} (${strictness.value})`,
    `WEEKLY_BUDGET (${weeklyBudget.weekStartDate}..${weeklyBudget.weekEndDate}): weeklyTarget=${weeklyBudget.weeklyTargetCalories}kcal | eaten=${weeklyBudget.weeklyConsumedCalories}kcal | remainingWeek=${weeklyBudget.weeklyRemainingCalories}kcal | todayRebalancedTarget=${weeklyBudget.todayRebalancedTargetCalories}kcal | futureDailyPace=${weeklyBudget.futureRebalancedDailyTargetCalories ?? weeklyBudget.todayRebalancedTargetCalories}kcal/d | CHEAT_DAY(+100_over_maint)=${cheatStatusToken}`,
    `USER_NOTES: ${profile.aiNotes.trim() || 'None'}`,
    'FOOD_HISTORY (DATE | GYM | WEIGHT | TOTAL_KCAL(P/C/F) | MEALS[Slot:Title@HH:MM(kcal)] | SUPPS):',
  ];

  if (sorted.length === 0) {
    lines.push('(No logged days yet)');
    return lines.join('\n');
  }

  const recentStartIdx = Math.max(0, sorted.length - 120);
  const olderDays = sorted.slice(0, recentStartIdx);
  const recentDays = sorted.slice(recentStartIdx);

  if (olderDays.length > 0) {
    const byMonth = new Map<string, { days: number; kcal: number; gym: number }>();
    for (const d of olderDays) {
      const month = d.date.slice(0, 7);
      const curr = byMonth.get(month) ?? { days: 0, kcal: 0, gym: 0 };
      curr.days++;
      curr.kcal += d.totalCalories;
      if (d.wentToGym) curr.gym++;
      byMonth.set(month, curr);
    }
    for (const [month, stats] of byMonth.entries()) {
      lines.push(
        `${month} (monthly rollup): ${stats.days} days logged, avg ${Math.round(stats.kcal / Math.max(1, stats.days))} kcal/d, gym=${stats.gym}x`
      );
    }
  }

  for (const day of recentDays) {
    const mealTokens =
      day.meals.length > 0
        ? day.meals
            .map((m) => {
              const hm = formatKosovoTimeHM(m.loggedAt);
              return `${m.slot[0]}:${m.title}${hm ? `@${hm}` : ''}(${m.totalCalories})`;
            })
            .join('; ')
        : day.confirmedFasting
          ? 'confirmed-fasting(0kcal)'
          : day.estimatedFromAverage
            ? `estimated-avg(${day.totalCalories}kcal)`
            : 'no-meals';
    const supTokens =
      day.supplements && day.supplements.length > 0
        ? ` | supps:${day.supplements.map((s) => s.name).join(',')}`
        : '';
    const wt = day.weightKg !== null ? `${day.weightKg}kg` : '-';
    const gym = day.wentToGym ? `Yes(${day.workoutType || 'Gym'})` : 'No';
    lines.push(
      `${day.date} | gym:${gym} | wt:${wt} | ${day.totalCalories}kcal(${day.totalProtein}/${day.totalCarbs}/${day.totalFat}) | ${mealTokens}${supTokens}`
    );
  }

  return lines.join('\n');
}

function formatSingleDayDetailedCoachLines(
  dateKey: string,
  days: DayLog[],
  dayByKey: Map<string, DayLog>,
  profile: UserProfile,
  todayKey: string,
  earliestFoodDate: string | null
): string[] {
  const lines: string[] = [];
  const log = dayByKey.get(dateKey);
  const hasFood = Boolean(log && (log.meals.length > 0 || log.totalCalories > 0));
  const hasActivity = Boolean(
    log &&
      (log.wentToGym ||
        log.weightKg !== null ||
        log.waterLiters > 0 ||
        (log.supplements?.length ?? 0) > 0 ||
        log.confirmedFasting)
  );
  const shouldImpute =
    dateKey < todayKey &&
    !hasFood &&
    !log?.confirmedFasting &&
    earliestFoodDate !== null &&
    dateKey >= earliestFoodDate;

  if (log && (hasFood || hasActivity)) {
    const statusTag = log.estimatedFromAverage
      ? 'estimated_avg'
      : log.confirmedFasting && !hasFood
        ? 'confirmed_fasting'
        : hasFood
          ? 'logged'
          : 'activity_only';
    const gymStr = log.wentToGym
      ? `Yes(${log.workoutType || 'Gym'},${log.workoutCaloriesBurned}kcal)`
      : 'No';
    const wtStr = log.weightKg !== null ? `${log.weightKg}kg` : '-';

    lines.push(
      `[${dateKey}] ${statusTag} | gym:${gymStr} | wt:${wtStr} | water:${log.waterLiters}L | ${log.totalCalories}kcal (${log.totalProtein}P/${log.totalCarbs}C/${log.totalFat}F)`
    );

    if (log.meals.length > 0) {
      const mealParts = log.meals.map((m) => {
        const hm = formatKosovoTimeHM(m.loggedAt) || '--:--';
        const itemDetails =
          m.items && m.items.length > 0
            ? m.items.map((it) => `${it.name} ${it.grams}g(${it.calories}kcal)`).join(', ')
            : m.title;
        return `${m.slot}@${hm} "${m.title}"[${m.totalCalories}kcal]: ${itemDetails}`;
      });
      lines.push(`  Foods: ${mealParts.join(' | ')}`);
    } else if (log.confirmedFasting) {
      lines.push('  Foods: Confirmed 0 kcal fasting day by user.');
    }

    if (log.supplements && log.supplements.length > 0) {
      const suppText = log.supplements
        .map(
          (s) =>
            `${s.name}(${s.nutrients
              .map((n) => `${n.amount}${n.unit} ${NUTRIENT_DEF_MAP[n.nutrient]?.shortLabel ?? n.nutrient}`)
              .join('+')})`
        )
        .join('; ');
      lines.push(`  Supps: ${suppText}`);
    }

    if (hasFood || (log.supplements?.length ?? 0) > 0) {
      const micros = calculateDayMicronutrients(log.meals, log.supplements);
      const dayTargets = calculateBiometricNutrientTargets(profile, log.wentToGym);
      const presentTokens: string[] = [];
      const zeroTokens: string[] = [];
      for (const def of NUTRIENT_DEFINITIONS) {
        const val = roundNutrient(micros[def.key] ?? 0);
        const target = dayTargets[def.key];
        if (val > 0) {
          const pct = target > 0 ? Math.round((val / target) * 100) : 0;
          presentTokens.push(`${def.shortLabel}:${formatNutrientValue(val)}${def.unit}(${pct}%)`);
        } else {
          zeroTokens.push(def.shortLabel);
        }
      }
      lines.push(
        `  Vitamins&Minerals(>0): ${presentTokens.length > 0 ? presentTokens.join(', ') : 'None'}`
      );
    }
  } else if (shouldImpute) {
    const est = estimateMissingDailyCalories(days, profile, dateKey);
    lines.push(
      `[${dateKey}] auto_estimated_missing_day (${est.sourceLabel}) | ${est.calories}kcal (${est.protein}P/${est.carbs}C/${est.fat}F) | Foods: unlogged, auto-filled with daily average`
    );
  }

  return lines;
}

function formatSingleDayCompactCoachLine(
  dateKey: string,
  days: DayLog[],
  dayByKey: Map<string, DayLog>,
  profile: UserProfile,
  todayKey: string,
  earliestFoodDate: string | null
): string | null {
  const log = dayByKey.get(dateKey);
  const hasFood = Boolean(log && (log.meals.length > 0 || log.totalCalories > 0));
  const hasActivity = Boolean(
    log &&
      (log.wentToGym ||
        log.weightKg !== null ||
        (log.supplements?.length ?? 0) > 0 ||
        log.confirmedFasting)
  );
  const shouldImpute =
    dateKey < todayKey &&
    !hasFood &&
    !log?.confirmedFasting &&
    earliestFoodDate !== null &&
    dateKey >= earliestFoodDate;

  if (log && (hasFood || hasActivity)) {
    const mealStr =
      log.meals.length > 0
        ? log.meals.map((m) => `${m.slot[0]}:${m.title}(${m.totalCalories})`).join('; ')
        : log.confirmedFasting
          ? 'fast(0kcal)'
          : 'no-meals';
    const suppStr =
      log.supplements && log.supplements.length > 0
        ? ` | supps:${log.supplements.map((s) => s.name).join(',')}`
        : '';
    const wtStr = log.weightKg !== null ? ` | wt:${log.weightKg}kg` : '';
    const gymStr = log.wentToGym ? ` | gym:${log.workoutType || 'Yes'}` : '';
    return `[${dateKey}] ${log.totalCalories}kcal(${log.totalProtein}/${log.totalCarbs}/${log.totalFat})${wtStr}${gymStr} | ${mealStr}${suppStr}`;
  }

  if (shouldImpute) {
    const est = estimateMissingDailyCalories(days, profile, dateKey);
    return `[${dateKey}] ~${est.calories}kcal(auto-est ${est.sourceLabel})`;
  }

  return null;
}

/**
 * Builds an exhaustive trailing 30-day food item, supplement, and 28-biomarker daily breakdown.
 */
export function build30DayDetailedCoachContext(
  days: DayLog[],
  profile: UserProfile,
  todayKey: string = getKosovoDateInfo().dateKey
): string {
  const cutoffDate = shiftDateKeyUtc(todayKey, -29);
  const dayByKey = new Map<string, DayLog>();
  let earliestFoodDate: string | null = null;

  for (const d of days) {
    dayByKey.set(d.date, d);
    if (d.meals.length > 0 || d.totalCalories > 0 || d.confirmedFasting) {
      if (earliestFoodDate === null || d.date < earliestFoodDate) {
        earliestFoodDate = d.date;
      }
    }
  }

  const lines: string[] = [
    `30_DAY_DETAILED_FOOD_AND_VITAMIN_LOGS (${cutoffDate} to ${todayKey}; any unlisted vitamin/mineral had 0 intake):`,
  ];

  let count = 0;
  let cursor = cutoffDate;
  while (cursor <= todayKey && count < 31) {
    count++;
    lines.push(
      ...formatSingleDayDetailedCoachLines(
        cursor,
        days,
        dayByKey,
        profile,
        todayKey,
        earliestFoodDate
      )
    );
    cursor = shiftDateKeyUtc(cursor, 1);
  }

  if (lines.length === 1) {
    lines.push('(No logs recorded in the past 30 days)');
  }

  return lines.join('\n');
}

/**
 * Builds a minimal profile + weekly budget + compact 30-day date index + earlier-months rollup
 * WITHOUT food item names or vitamin breakdowns so routine coach prompts stay tiny.
 * ANY historical date, range, or month can be pulled on-demand via lookupDates / [[FETCH_DAYS:...]].
 */
export function buildCoachLightweightOverview(
  days: DayLog[],
  profile: UserProfile,
  todayKey: string = getKosovoDateInfo().dateKey
): string {
  const targets = calculateAdaptiveTargets(profile, false);
  const weeklyBudget = computeWeeklyCalorieBudget(days, profile, todayKey);
  const strictness = AI_STRICTNESS_MAP[profile.aiStrictness ?? 'normal'] ?? AI_STRICTNESS_MAP.normal;
  const coach = getCoachDefinition(profile.selectedCoach);
  const cheatStatusToken = weeklyBudget.cheatDayUsed
    ? `USED on ${weeklyBudget.cheatDayDate} (${weeklyBudget.cheatDayCalories}kcal, +${weeklyBudget.cheatDayOverMaintenanceKcal}kcal over maint)`
    : `AVAILABLE (triggers when a day reaches >=${weeklyBudget.todayCheatThresholdCalories}kcal, maint+100)`;

  const cutoffDate = shiftDateKeyUtc(todayKey, -29);
  const dayByKey = new Map<string, DayLog>();
  let earliestFoodDate: string | null = null;
  for (const d of days) {
    dayByKey.set(d.date, d);
    if (d.meals.length > 0 || d.totalCalories > 0 || d.confirmedFasting) {
      if (earliestFoodDate === null || d.date < earliestFoodDate) {
        earliestFoodDate = d.date;
      }
    }
  }

  const indexTokens: string[] = [];
  let cursor = cutoffDate;
  let count = 0;
  while (cursor <= todayKey && count < 31) {
    count++;
    const log = dayByKey.get(cursor);
    const hasFood = Boolean(log && (log.meals.length > 0 || log.totalCalories > 0));
    const hasActivity = Boolean(
      log &&
        (log.wentToGym ||
          log.weightKg !== null ||
          (log.supplements?.length ?? 0) > 0 ||
          log.confirmedFasting)
    );
    const shouldImpute =
      cursor < todayKey &&
      !hasFood &&
      !log?.confirmedFasting &&
      earliestFoodDate !== null &&
      cursor >= earliestFoodDate;

    const wd = formatShortWeekday(cursor);
    if (log && (hasFood || hasActivity)) {
      const parts: string[] = [];
      if (log.confirmedFasting && !hasFood) {
        parts.push('fast(0kcal)');
      } else if (hasFood) {
        parts.push(`${log.estimatedFromAverage ? '~' : ''}${log.totalCalories}kcal`);
        if (log.meals.length > 0) parts.push(`${log.meals.length}m`);
      }
      if ((log.supplements?.length ?? 0) > 0) parts.push(`${log.supplements!.length}s`);
      if (log.wentToGym) parts.push('gym');
      if (log.weightKg !== null) parts.push(`${log.weightKg}kg`);
      indexTokens.push(`${cursor}(${wd}):${parts.join(',')}`);
    } else if (shouldImpute) {
      const est = estimateMissingDailyCalories(days, profile, cursor);
      indexTokens.push(`${cursor}(${wd}):~${est.calories}kcal(est)`);
    }
    cursor = shiftDateKeyUtc(cursor, 1);
  }

  // Tiny per-month index for any history older than 30 days (~8 tokens per month)
  const earlierMonthsMap = new Map<
    string,
    { loggedCount: number; kcalSum: number; kcalDays: number; gymCount: number }
  >();
  for (const d of days) {
    if (d.date < cutoffDate) {
      const hasAny =
        d.meals.length > 0 ||
        d.totalCalories > 0 ||
        d.wentToGym ||
        d.weightKg !== null ||
        (d.supplements?.length ?? 0) > 0 ||
        d.confirmedFasting;
      if (!hasAny) continue;
      const ym = d.date.slice(0, 7);
      const curr = earlierMonthsMap.get(ym) ?? {
        loggedCount: 0,
        kcalSum: 0,
        kcalDays: 0,
        gymCount: 0,
      };
      curr.loggedCount++;
      if (d.totalCalories > 0) {
        curr.kcalSum += d.totalCalories;
        curr.kcalDays++;
      }
      if (d.wentToGym) curr.gymCount++;
      earlierMonthsMap.set(ym, curr);
    }
  }

  const lines: string[] = [
    `PROFILE: age=${profile.age}, sex=${profile.sex}, height=${profile.heightCm}cm, weight=${profile.currentWeightKg}kg->${profile.goalWeightKg}kg, bmi=${targets.bmi}, pace=${profile.weeklyPaceKg}kg/wk, activity=${profile.activityLevel}, maintenanceBaseline=${targets.maintenanceCalories}kcal(${typeof profile.customMaintenanceKcal === 'number' ? 'custom' : 'auto-TDEE'}), dailyTarget=${targets.baseCalories}kcal(${profile.customBaselineEnabled ? 'custom-goal' : 'pace-adjusted'}), gymBonus=+${profile.trainingBonusKcal}kcal`,
    `SELECTED_COACH: ${coach.name} (${coach.id}) | AI_STRICTNESS: ${strictness.label} (${strictness.value})`,
    `WEEKLY_BUDGET (${weeklyBudget.weekStartDate}..${weeklyBudget.weekEndDate}): weeklyTarget=${weeklyBudget.weeklyTargetCalories}kcal | eaten=${weeklyBudget.weeklyConsumedCalories}kcal | remainingWeek=${weeklyBudget.weeklyRemainingCalories}kcal | todayRebalancedTarget=${weeklyBudget.todayRebalancedTargetCalories}kcal | futureDailyPace=${weeklyBudget.futureRebalancedDailyTargetCalories ?? weeklyBudget.todayRebalancedTargetCalories}kcal/d | CHEAT_DAY(+100_over_maint)=${cheatStatusToken}`,
    `USER_NOTES: ${profile.aiNotes.trim() || 'None'}`,
    `LAST_30_DAYS_INDEX (${cutoffDate}..${todayKey}; m=meals, s=supps — foods & 28 vitamins omitted to save tokens; request ANY date/range/month via lookupDates or [[FETCH_DAYS:...]]):`,
    indexTokens.length > 0 ? indexTokens.join(' | ') : '(No logs recorded in the past 30 days)',
  ];

  if (earlierMonthsMap.size > 0) {
    const earlierSummaryTokens = Array.from(earlierMonthsMap.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 24)
      .map(([ym, stats]) => {
        const avgStr =
          stats.kcalDays > 0 ? `,avg${Math.round(stats.kcalSum / stats.kcalDays)}kcal` : '';
        const gymStr = stats.gymCount > 0 ? `,${stats.gymCount}gym` : '';
        return `${ym}:${stats.loggedCount}d${avgStr}${gymStr}`;
      });
    lines.push(
      `EARLIER_MONTHS_INDEX (older than 30d; pass "YYYY-MM" or "YYYY-MM-DD" in lookupDates to inspect): ${earlierSummaryTokens.join(' | ')}`
    );
  }

  return lines.join('\n');
}

const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ISO_MONTH_ONLY_REGEX = /^\d{4}-\d{2}$/;
const FETCH_DAYS_TAG_REGEX = /\[\[\s*FETCH_DAYS\s*:\s*([^\]]+)\s*\]\]/gi;

/**
 * Expands date tokens from ANY historical date (YYYY-MM-DD, YYYY-MM, YYYY-MM-DD..YYYY-MM-DD,
 * TODAY, YESTERDAY, LAST_7_DAYS) into a deduplicated, chronologically sorted list of YYYY-MM-DD keys.
 */
export function expandCoachLookupDateTokens(
  rawTokens: string[],
  todayKey: string,
  maxDays = 31,
  availableDays?: DayLog[]
): string[] {
  const expanded: string[] = [];
  const seen = new Set<string>();
  const minAllowedDate = '2020-01-01';

  const pushDate = (dateKey: string) => {
    if (!ISO_DATE_ONLY_REGEX.test(dateKey)) return;
    if (dateKey < minAllowedDate || dateKey > todayKey) return;
    if (seen.has(dateKey)) return;
    seen.add(dateKey);
    expanded.push(dateKey);
  };

  for (const rawToken of rawTokens) {
    if (expanded.length >= maxDays) break;
    const cleaned = rawToken.trim();
    if (!cleaned) continue;
    const upper = cleaned.toUpperCase();

    if (upper === 'TODAY') {
      pushDate(todayKey);
      continue;
    }
    if (upper === 'YESTERDAY') {
      pushDate(shiftDateKeyUtc(todayKey, -1));
      continue;
    }
    if (upper === 'LAST_7_DAYS' || upper === 'LAST7DAYS') {
      for (let off = -6; off <= 0; off++) {
        pushDate(shiftDateKeyUtc(todayKey, off));
      }
      continue;
    }

    if (ISO_MONTH_ONLY_REGEX.test(cleaned)) {
      const monthPrefix = `${cleaned}-`;
      const monthMatches = (availableDays ?? [])
        .filter(
          (d) =>
            d.date.startsWith(monthPrefix) &&
            d.date <= todayKey &&
            (d.meals.length > 0 ||
              d.totalCalories > 0 ||
              d.wentToGym ||
              d.weightKg !== null ||
              (d.supplements?.length ?? 0) > 0 ||
              d.confirmedFasting)
        )
        .map((d) => d.date)
        .sort((a, b) => a.localeCompare(b));
      for (const dk of monthMatches) {
        if (expanded.length >= maxDays) break;
        pushDate(dk);
      }
      continue;
    }

    const rangeMatch = cleaned.match(/^(\d{4}-\d{2}-\d{2})\s*(?:\.\.|to|:)\s*(\d{4}-\d{2}-\d{2})$/i);
    if (rangeMatch) {
      const a = rangeMatch[1];
      const b = rangeMatch[2];
      const start = a <= b ? a : b;
      const end = a <= b ? b : a;
      let cursor = start;
      let guard = 0;
      while (cursor <= end && guard < maxDays && expanded.length < maxDays) {
        guard++;
        pushDate(cursor);
        cursor = shiftDateKeyUtc(cursor, 1);
      }
      continue;
    }

    if (ISO_DATE_ONLY_REGEX.test(cleaned)) {
      pushDate(cleaned);
    }
  }

  return expanded.slice(0, maxDays).sort((a, b) => a.localeCompare(b));
}

/**
 * Extracts requested lookup dates (any date, range, or YYYY-MM month) from either
 * structured JSON `lookupDates` or an inline app code `[[FETCH_DAYS:...]]`.
 */
export function extractCoachLookupDates(
  text: string | null | undefined,
  jsonLookupDates: unknown,
  todayKey: string,
  maxDays = 31,
  availableDays?: DayLog[]
): string[] {
  const tokens: string[] = [];

  if (Array.isArray(jsonLookupDates)) {
    for (const item of jsonLookupDates) {
      if (typeof item === 'string' && item.trim()) {
        for (const part of item.split(/[,\s]+/)) {
          if (part.trim()) tokens.push(part.trim());
        }
      }
    }
  }

  if (typeof text === 'string' && text.trim()) {
    let match: RegExpExecArray | null;
    const regex = new RegExp(FETCH_DAYS_TAG_REGEX.source, 'gi');
    while ((match = regex.exec(text)) !== null) {
      const payload = match[1] ?? '';
      for (const part of payload.split(/[,\s;]+/)) {
        if (part.trim()) tokens.push(part.trim());
      }
    }
  }

  return expandCoachLookupDateTokens(tokens, todayKey, maxDays, availableDays);
}

/**
 * Removes any internal [[FETCH_DAYS:...]] lookup code markers from user-visible text.
 */
export function stripCoachLookupTags(text: string): string {
  return text.replace(FETCH_DAYS_TAG_REGEX, '').trim();
}

/**
 * Builds detailed foods, gram portions, supplements, and all non-zero essential vitamins & minerals
 * for <=7 requested dates from ANY point in history, or compact meal-title lines for >7 dates
 * so broad multi-week/month lookups stay lightweight without blowing token budgets.
 */
export function buildSpecificDaysDetailedCoachContext(
  days: DayLog[],
  profile: UserProfile,
  requestedDateKeys: string[],
  todayKey: string = getKosovoDateInfo().dateKey
): string {
  const cleanDates = expandCoachLookupDateTokens(requestedDateKeys, todayKey, 31, days);
  if (cleanDates.length === 0) {
    return 'REQUESTED_DAYS_DATA: No logged records found for the requested date/month.';
  }

  const dayByKey = new Map<string, DayLog>();
  let earliestFoodDate: string | null = null;
  for (const d of days) {
    dayByKey.set(d.date, d);
    if (d.meals.length > 0 || d.totalCalories > 0 || d.confirmedFasting) {
      if (earliestFoodDate === null || d.date < earliestFoodDate) {
        earliestFoodDate = d.date;
      }
    }
  }

  const useCompactWideMode = cleanDates.length > 7;
  const lines: string[] = [
    useCompactWideMode
      ? `REQUESTED_RANGE_COMPACT_DATA (${cleanDates.length} dates; foods listed by meal title to save tokens — pass <=7 exact dates for gram-level foods & 28 vitamins):`
      : `REQUESTED_DAYS_DETAILED_DATA (${cleanDates.join(', ')}; any unlisted vitamin/mineral had 0 intake):`,
  ];

  for (const dateKey of cleanDates) {
    if (useCompactWideMode) {
      const compactLine = formatSingleDayCompactCoachLine(
        dateKey,
        days,
        dayByKey,
        profile,
        todayKey,
        earliestFoodDate
      );
      if (compactLine) {
        lines.push(compactLine);
      }
    } else {
      const dayLines = formatSingleDayDetailedCoachLines(
        dateKey,
        days,
        dayByKey,
        profile,
        todayKey,
        earliestFoodDate
      );
      if (dayLines.length > 0) {
        lines.push(...dayLines);
      } else {
        lines.push(`[${dateKey}] No food, supplements, gym, or weight logged on this date (0 kcal).`);
      }
    }
  }

  return lines.join('\n');
}

/**
 * Strictly sequential FIFO task runner so multiple background meal analyses
 * run strictly one after another in order of submission.
 */
export class SequentialTaskRunner {
  private queue: Array<() => Promise<void>> = [];
  private running = false;

  enqueue(task: () => Promise<void>): boolean {
    const startsImmediately = !this.running && this.queue.length === 0;
    this.queue.push(task);
    if (!this.running) {
      void this.drain();
    }
    return startsImmediately;
  }

  clear(): void {
    this.queue = [];
  }

  private async drain(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      while (this.queue.length > 0) {
        const next = this.queue.shift()!;
        try {
          await next();
        } catch {
          // Each task reports its own failure state; continue with remaining queued tasks
        }
      }
    } finally {
      this.running = false;
    }
  }
}

export function buildCompactCoachMemoryBlock(
  pastMemories: CoachDailySummary[],
  todayMessages: CoachMessage[],
  coachName = 'Coach'
): { pastDigest: string; todayTranscript: string } {
  const sortedMemories = [...pastMemories].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  const pastDigest =
    sortedMemories.length > 0
      ? sortedMemories.map((m) => `[${m.dateKey}] ${m.summary}`).join('\n')
      : 'None yet.';

  const todayTranscript =
    todayMessages.length > 0
      ? todayMessages
          .slice(-24)
          .map((m) => `${m.role === 'user' ? 'User' : coachName}: ${m.content}`)
          .join('\n')
      : 'No messages yet today.';

  return { pastDigest, todayTranscript };
}

export function formatCalories(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

export function normalizeFoodName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b\d+(?:\.\d+)?\s*(?:kcal|calories|cal)\s*(?:\/|per)\s*\d*(?:\.\d+)?\s*g\b/gi, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildFoodLibraryId(name: string): string {
  const normalized = normalizeFoodName(name) || 'food';
  const slug = normalized
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 48);
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(36).slice(0, 6);
  return `fl-${slug || 'item'}-${suffix}`;
}

export interface ExplicitFoodCalorieSpec {
  nameHint: string;
  normalizedHint: string;
  caloriesPer100g: number;
}

/**
 * Extracts explicit ingredient calorie densities from meal descriptions such as
 * "bread with white combi cheese 251kcal/100g" or "protein bar 210 kcal / 60g".
 */
export function parseExplicitFoodCaloriesFromText(description: string): ExplicitFoodCalorieSpec[] {
  if (!description || !description.trim()) return [];

  const clauses = description
    .split(/(?:[,;\n+]+|\s+\b(?:with|and)\b\s+|\s*&\s*)/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const results: ExplicitFoodCalorieSpec[] = [];
  const seen = new Set<string>();

  const pattern =
    /^(.*?)\s*\(?\s*(\d+(?:\.\d+)?)\s*(?:kcal|calories|cal)\s*(?:\/|per)\s*(\d+(?:\.\d+)?)?\s*g\b\s*\)?(.*)$/i;

  for (const clause of clauses) {
    const match = clause.match(pattern);
    if (!match) continue;

    const rawBefore = match[1] ?? '';
    const kcalRaw = Number(match[2]);
    const refGrams = match[3] ? Number(match[3]) : 1;
    if (!Number.isFinite(kcalRaw) || kcalRaw < 0 || !Number.isFinite(refGrams) || refGrams <= 0) {
      continue;
    }

    const caloriesPer100g = Math.min(1200, Math.max(0, Math.round((kcalRaw / refGrams) * 100)));
    const cleanedName = rawBefore
      .replace(/^\s*(?:\d+(?:\.\d+)?\s*(?:g|grams|gram|kg|ml|oz|slices?|pieces?|cups?|tbsp|tsp|x)\b\s*)+/i, '')
      .replace(/^\s*(?:a|an|some|the)\b\s+/i, '')
      .replace(/[-:(\[]+\s*$/g, '')
      .trim();

    const normalizedHint = normalizeFoodName(cleanedName);
    if (!normalizedHint || normalizedHint.length < 2 || seen.has(normalizedHint)) {
      continue;
    }

    seen.add(normalizedHint);
    results.push({
      nameHint: cleanedName,
      normalizedHint,
      caloriesPer100g,
    });
  }

  return results;
}

export interface FallbackParsedFoodItem {
  name: string;
  grams: number;
  explicitCaloriesPer100g?: number;
}

/**
 * Robustly parses food items and estimated gram portions from any meal description
 * so meal analysis never fails when the user provides text (e.g. "snickers", "bread with cheese", "2 eggs").
 */
export function parseFoodItemsFromText(description: string): FallbackParsedFoodItem[] {
  if (!description || !description.trim()) return [];

  const explicitSpecs = parseExplicitFoodCaloriesFromText(description);
  const clauses = description
    .split(/(?:[,;\n+]+|\s+\b(?:with|and)\b\s+|\s*&\s*)/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const items: FallbackParsedFoodItem[] = [];
  const seen = new Set<string>();

  for (const clause of clauses) {
    const gramMatch = clause.match(/\b(\d+(?:\.\d+)?)\s*(?:g|grams|gram)\b/i);
    let parsedGrams = gramMatch ? Math.round(Number(gramMatch[1])) : 100;
    if (!Number.isFinite(parsedGrams) || parsedGrams <= 0 || parsedGrams > 5000) {
      parsedGrams = 100;
    }

    const countMatch = clause.match(/^\s*(\d+)\s*(?:slices?|pieces?|eggs?|cups?|bars?|cans?|bottles?|scoops?)\b/i);
    if (!gramMatch && countMatch) {
      const count = Number(countMatch[1]);
      if (/egg/i.test(clause)) parsedGrams = count * 50;
      else if (/slice/i.test(clause)) parsedGrams = count * 35;
      else if (/bar/i.test(clause)) parsedGrams = count * 50;
      else if (/scoop/i.test(clause)) parsedGrams = count * 30;
      else if (/can|bottle/i.test(clause)) parsedGrams = count * 330;
      else if (/cup/i.test(clause)) parsedGrams = count * 200;
    }

    const cleanedName = clause
      .replace(/\s*\(?\s*\d+(?:\.\d+)?\s*(?:kcal|calories|cal)\s*(?:\/|per)\s*\d*(?:\.\d+)?\s*g\s*\)?/gi, '')
      .replace(/^\s*(?:\d+(?:\.\d+)?\s*(?:g|grams|gram|kg|ml|oz|slices?|pieces?|cups?|tbsp|tsp|x)\b\s*)+/i, '')
      .replace(/^\s*(?:a|an|some|the|about|approx|approximately)\b\s+/i, '')
      .replace(/[-:(\[]+\s*$/g, '')
      .trim();

    if (!cleanedName || cleanedName.length < 2) continue;

    const norm = normalizeFoodName(cleanedName);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);

    const explicit = explicitSpecs.find((s) =>
      norm.includes(s.normalizedHint) || s.normalizedHint.includes(norm)
    );

    items.push({
      name: cleanedName.charAt(0).toUpperCase() + cleanedName.slice(1),
      grams: parsedGrams,
      explicitCaloriesPer100g: explicit?.caloriesPer100g,
    });
  }

  if (items.length === 0) {
    const fallbackClean = description
      .replace(/\s*\(?\s*\d+(?:\.\d+)?\s*(?:kcal|calories|cal)\s*(?:\/|per)\s*\d*(?:\.\d+)?\s*g\s*\)?/gi, '')
      .trim();
    if (fallbackClean.length >= 2) {
      items.push({
        name: fallbackClean.charAt(0).toUpperCase() + fallbackClean.slice(1),
        grams: 100,
      });
    }
  }

  return items;
}

export function findMatchingFoodLibraryItem(
  itemName: string,
  library: FoodLibraryItem[]
): FoodLibraryItem | null {
  if (!library || library.length === 0) return null;
  const target = normalizeFoodName(itemName);
  if (!target) return null;

  // 1. Exact normalized name match
  for (const lib of library) {
    const libNorm = lib.normalizedName || normalizeFoodName(lib.name);
    if (libNorm === target) {
      return lib;
    }
  }

  // 2. Word-boundary phrase containment (e.g. "grilled white combi cheese" contains "white combi cheese")
  let bestPhraseMatch: FoodLibraryItem | null = null;
  let bestPhraseLen = 0;
  for (const lib of library) {
    const libNorm = lib.normalizedName || normalizeFoodName(lib.name);
    if (libNorm.length < 3) continue;
    const escapedLib = libNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const libInTarget = new RegExp(`(?:^|\\s)${escapedLib}(?:\\s|$)`).test(target);
    if (libInTarget && libNorm.length > bestPhraseLen) {
      bestPhraseMatch = lib;
      bestPhraseLen = libNorm.length;
    }
  }
  if (bestPhraseMatch) return bestPhraseMatch;

  // 3. High token overlap (>= 80% for multi-word items so "Combi White Cheese" matches "White Combi Cheese")
  const targetTokens = new Set(target.split(' ').filter((t) => t.length >= 2));
  if (targetTokens.size >= 2) {
    for (const lib of library) {
      const libNorm = lib.normalizedName || normalizeFoodName(lib.name);
      const libTokens = new Set(libNorm.split(' ').filter((t) => t.length >= 2));
      if (libTokens.size === 0) continue;
      let shared = 0;
      for (const tok of libTokens) {
        if (targetTokens.has(tok)) shared++;
      }
      const unionSize = new Set([...targetTokens, ...libTokens]).size;
      if (shared >= 2 && shared / unionSize >= 0.75) {
        return lib;
      }
    }
  }

  return null;
}

export function applyFoodLibraryProfileToItem(
  item: FoodItem,
  libItem: Pick<
    FoodLibraryItem,
    | 'caloriesPer100g'
    | 'proteinPer100g'
    | 'carbsPer100g'
    | 'fatPer100g'
    | 'fiberPer100g'
    | 'potassiumMgPer100g'
    | 'sodiumMgPer100g'
    | 'sugarGPer100g'
    | 'micronutrientsPer100g'
  >,
  sourceName = 'Food Library'
): FoodItem {
  const ratio = Math.max(1, item.grams) / 100;
  const calories = roundNum(libItem.caloriesPer100g * ratio);
  const hasMacroProfile =
    libItem.proteinPer100g + libItem.carbsPer100g + libItem.fatPer100g > 0;

  const protein = hasMacroProfile ? roundNum(libItem.proteinPer100g * ratio) : item.protein;
  const carbs = hasMacroProfile ? roundNum(libItem.carbsPer100g * ratio) : item.carbs;
  const fat = hasMacroProfile ? roundNum(libItem.fatPer100g * ratio) : item.fat;

  const fiber =
    typeof libItem.fiberPer100g === 'number'
      ? roundNum(libItem.fiberPer100g * ratio)
      : item.fiber;
  const potassiumMg =
    typeof libItem.potassiumMgPer100g === 'number'
      ? roundNum(libItem.potassiumMgPer100g * ratio)
      : item.potassiumMg;
  const sodiumMg =
    typeof libItem.sodiumMgPer100g === 'number'
      ? roundNum(libItem.sodiumMgPer100g * ratio)
      : item.sodiumMg;
  const sugarG =
    typeof libItem.sugarGPer100g === 'number'
      ? roundNum(libItem.sugarGPer100g * ratio)
      : item.sugarG;

  let scaledMicros = item.micronutrients ? { ...item.micronutrients } : {};
  if (libItem.micronutrientsPer100g && Object.keys(libItem.micronutrientsPer100g).length > 0) {
    scaledMicros = {};
    for (const def of NUTRIENT_DEFINITIONS) {
      const val = libItem.micronutrientsPer100g[def.key];
      if (typeof val === 'number' && val > 0) {
        scaledMicros[def.key] = roundNutrient(val * ratio);
      }
    }
  }
  if (typeof fiber === 'number' && fiber >= 0) scaledMicros.fiber = fiber;
  if (typeof potassiumMg === 'number' && potassiumMg >= 0) scaledMicros.potassiumMg = potassiumMg;
  if (typeof sodiumMg === 'number' && sodiumMg >= 0) scaledMicros.sodiumMg = sodiumMg;
  if (typeof sugarG === 'number' && sugarG >= 0) scaledMicros.sugarG = sugarG;

  return {
    ...item,
    calories,
    protein,
    carbs,
    fat,
    fiber,
    potassiumMg,
    sodiumMg,
    sugarG,
    micronutrients: scaledMicros,
    sourceType: 'manual',
    sourceName,
  };
}

export function createEmptyDayLog(userId: string, date: string): DayLog {
  return {
    userId,
    date,
    wentToGym: false,
    workoutType: '',
    workoutCaloriesBurned: 0,
    weightKg: null,
    waterLiters: 0,
    meals: [],
    supplements: [],
    micronutrients: {},
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0,
    totalFiber: 0,
    totalPotassiumMg: 0,
    totalSodiumMg: 0,
    totalSugarG: 0,
    updatedAt: new Date().toISOString(),
  };
}

export interface WeightProgressPoint {
  key: string;
  label: string;
  fullLabel: string;
  weightKg: number;
  minWeightKg: number;
  maxWeightKg: number;
  entriesCount: number;
  interpolatedCount?: number;
  isInterpolated?: boolean;
  deltaFromPrevKg: number | null;
  deltaFromGoalKg: number;
  isCurrentPoint: boolean;
}

export interface InterpolatedDailyWeight {
  date: string;
  weightKg: number;
  isInterpolated: boolean;
}

export interface WeeklyWeightProgress {
  weeklyPoints: WeightProgressPoint[];
  dailyPoints: WeightProgressPoint[];
  totalDeltaKg: number;
  avgWeeklyChangeKg: number | null;
}

function getMondayStartDateKey(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  const day = d.getUTCDay(); // 0=Sun..6=Sat
  const diffToMon = (day + 6) % 7;
  d.setUTCDate(d.getUTCDate() - diffToMon);
  return d.toISOString().slice(0, 10);
}

function formatShortMonthDay(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(d);
}

/**
 * Sequentially fills missing days between consecutive logged weigh-ins:
 * if Monday and Thursday are logged, Tuesday = (Monday + Thursday) / 2,
 * Wednesday = (Tuesday + Thursday) / 2, and so on forward across any multi-day gap.
 */
export function interpolateMissingDailyWeights(days: DayLog[]): InterpolatedDailyWeight[] {
  const weightDays = [...days]
    .filter((d) => typeof d.weightKg === 'number' && Number.isFinite(d.weightKg) && d.weightKg > 0)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (weightDays.length === 0) return [];

  const result: InterpolatedDailyWeight[] = [
    {
      date: weightDays[0].date,
      weightKg: Math.round((weightDays[0].weightKg as number) * 10) / 10,
      isInterpolated: false,
    },
  ];

  for (let i = 0; i < weightDays.length - 1; i++) {
    const start = weightDays[i];
    const end = weightDays[i + 1];
    const targetWeight = end.weightKg as number;
    let running = start.weightKg as number;

    let cursor = shiftDateKeyUtc(start.date, 1);
    let safety = 0;
    while (cursor < end.date && safety < 400) {
      safety++;
      running = (running + targetWeight) / 2;
      result.push({
        date: cursor,
        weightKg: Math.round(running * 10) / 10,
        isInterpolated: true,
      });
      cursor = shiftDateKeyUtc(cursor, 1);
    }

    if (end.date !== start.date) {
      result.push({
        date: end.date,
        weightKg: Math.round(targetWeight * 10) / 10,
        isInterpolated: false,
      });
    }
  }

  return result;
}

/**
 * Aggregates logged + sequentially interpolated daily weights into chronological Mon-Sun weekly
 * average buckets so real weight change across weeks accounts evenly for skipped weigh-in days.
 */
export function computeWeeklyWeightProgress(
  days: DayLog[],
  profile: Pick<UserProfile, 'currentWeightKg' | 'goalWeightKg'>,
  todayKey: string
): WeeklyWeightProgress {
  const interpolatedDaily = interpolateMissingDailyWeights(days);

  const dailyPoints: WeightProgressPoint[] = interpolatedDaily.map((entry, idx) => {
    const prev = idx > 0 ? interpolatedDaily[idx - 1].weightKg : null;
    const baseLabel = entry.date === todayKey ? 'Today' : formatShortMonthDay(entry.date);
    return {
      key: entry.date,
      label: baseLabel,
      fullLabel:
        entry.date === todayKey
          ? `Today (${entry.date})${entry.isInterpolated ? ' · Averaged' : ''}`
          : `${formatShortMonthDay(entry.date)}${entry.isInterpolated ? ' · Averaged' : ''}`,
      weightKg: entry.weightKg,
      minWeightKg: entry.weightKg,
      maxWeightKg: entry.weightKg,
      entriesCount: entry.isInterpolated ? 0 : 1,
      interpolatedCount: entry.isInterpolated ? 1 : 0,
      isInterpolated: entry.isInterpolated,
      deltaFromPrevKg: prev !== null ? Math.round((entry.weightKg - prev) * 10) / 10 : null,
      deltaFromGoalKg: Math.round((entry.weightKg - profile.goalWeightKg) * 10) / 10,
      isCurrentPoint: idx === interpolatedDaily.length - 1,
    };
  });

  if (interpolatedDaily.length === 0) {
    return {
      weeklyPoints: [
        {
          key: getMondayStartDateKey(todayKey),
          label: 'Now',
          fullLabel: `Current profile (${todayKey})`,
          weightKg: profile.currentWeightKg,
          minWeightKg: profile.currentWeightKg,
          maxWeightKg: profile.currentWeightKg,
          entriesCount: 0,
          interpolatedCount: 0,
          deltaFromPrevKg: null,
          deltaFromGoalKg: Math.round((profile.currentWeightKg - profile.goalWeightKg) * 10) / 10,
          isCurrentPoint: true,
        },
      ],
      dailyPoints: [],
      totalDeltaKg: 0,
      avgWeeklyChangeKg: null,
    };
  }

  const byWeek = new Map<string, InterpolatedDailyWeight[]>();
  for (const entry of interpolatedDaily) {
    const monday = getMondayStartDateKey(entry.date);
    const arr = byWeek.get(monday) ?? [];
    arr.push(entry);
    byWeek.set(monday, arr);
  }

  const sortedWeekKeys = Array.from(byWeek.keys()).sort((a, b) => a.localeCompare(b)).slice(-12);
  const currentWeekMonday = getMondayStartDateKey(todayKey);

  const weeklyPoints: WeightProgressPoint[] = sortedWeekKeys.map((monday, idx) => {
    const entries = byWeek.get(monday) ?? [];
    const weights = entries.map((e) => e.weightKg);
    const avg = Math.round((weights.reduce((s, w) => s + w, 0) / weights.length) * 10) / 10;
    const minW = Math.round(Math.min(...weights) * 10) / 10;
    const maxW = Math.round(Math.max(...weights) * 10) / 10;
    const loggedCount = entries.filter((e) => !e.isInterpolated).length;
    const interpolatedCount = entries.filter((e) => e.isInterpolated).length;
    const prevAvg =
      idx > 0
        ? Math.round(
            ((byWeek.get(sortedWeekKeys[idx - 1]) ?? []).reduce((s, e) => s + e.weightKg, 0) /
              Math.max(1, (byWeek.get(sortedWeekKeys[idx - 1]) ?? []).length)) *
              10
          ) / 10
        : null;
    const weekEnd = shiftDateKeyUtc(monday, 6);
    return {
      key: monday,
      label: monday === currentWeekMonday ? 'This wk' : formatShortMonthDay(monday),
      fullLabel:
        monday === currentWeekMonday
          ? `This week (${formatShortMonthDay(monday)} - ${formatShortMonthDay(weekEnd)})`
          : `${formatShortMonthDay(monday)} - ${formatShortMonthDay(weekEnd)}`,
      weightKg: avg,
      minWeightKg: minW,
      maxWeightKg: maxW,
      entriesCount: loggedCount,
      interpolatedCount,
      deltaFromPrevKg: prevAvg !== null ? Math.round((avg - prevAvg) * 10) / 10 : null,
      deltaFromGoalKg: Math.round((avg - profile.goalWeightKg) * 10) / 10,
      isCurrentPoint: idx === sortedWeekKeys.length - 1,
    };
  });

  const firstW = weeklyPoints[0]?.weightKg ?? profile.currentWeightKg;
  const lastW = weeklyPoints[weeklyPoints.length - 1]?.weightKg ?? profile.currentWeightKg;
  const totalDeltaKg = Math.round((lastW - firstW) * 10) / 10;
  const avgWeeklyChangeKg =
    weeklyPoints.length >= 2
      ? Math.round((totalDeltaKg / (weeklyPoints.length - 1)) * 100) / 100
      : null;

  return {
    weeklyPoints,
    dailyPoints,
    totalDeltaKg,
    avgWeeklyChangeKg,
  };
}

export interface EstimatedDailyIntake {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  sourceLabel: 'current week avg' | 'last week avg' | 'recent avg' | 'daily target';
}

function averageIntakeFromDays(cohort: DayLog[]): {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
} {
  const n = Math.max(1, cohort.length);
  return {
    calories: Math.round(cohort.reduce((s, d) => s + roundNum(d.totalCalories), 0) / n),
    protein: Math.round(cohort.reduce((s, d) => s + roundNum(d.totalProtein), 0) / n),
    carbs: Math.round(cohort.reduce((s, d) => s + roundNum(d.totalCarbs), 0) / n),
    fat: Math.round(cohort.reduce((s, d) => s + roundNum(d.totalFat), 0) / n),
  };
}

/**
 * Estimates intake for an unlogged past day using:
 * 1) Current Mon-Sun week's logged average so far, else
 * 2) Previous Mon-Sun week's daily average, else
 * 3) Prior logged average or daily calorie target.
 */
export function estimateMissingDailyCalories(
  days: DayLog[],
  profile: UserProfile,
  targetDateKey: string
): EstimatedDailyIntake {
  const targetWeekMonday = getMondayStartDateKey(targetDateKey);
  const targetWeekSunday = shiftDateKeyUtc(targetWeekMonday, 6);
  const prevWeekMonday = shiftDateKeyUtc(targetWeekMonday, -7);
  const prevWeekSunday = shiftDateKeyUtc(targetWeekMonday, -1);

  const nonZeroLogged = days.filter(
    (d) => !d.confirmedFasting && !d.estimatedFromAverage && d.totalCalories > 0
  );
  const allPositive = days.filter((d) => !d.confirmedFasting && d.totalCalories > 0);
  const pool = nonZeroLogged.length > 0 ? nonZeroLogged : allPositive;

  const currentWeekCohort = pool.filter(
    (d) => d.date >= targetWeekMonday && d.date <= targetWeekSunday && d.date !== targetDateKey
  );
  if (currentWeekCohort.length > 0) {
    return {
      ...averageIntakeFromDays(currentWeekCohort),
      sourceLabel: 'current week avg',
    };
  }

  const prevWeekCohort = pool.filter(
    (d) => d.date >= prevWeekMonday && d.date <= prevWeekSunday
  );
  if (prevWeekCohort.length > 0) {
    return {
      ...averageIntakeFromDays(prevWeekCohort),
      sourceLabel: 'last week avg',
    };
  }

  const priorCohort = pool.filter((d) => d.date < targetDateKey);
  if (priorCohort.length > 0) {
    return {
      ...averageIntakeFromDays(priorCohort),
      sourceLabel: 'recent avg',
    };
  }

  const fallback = calculateAdaptiveTargets(profile, false);
  return {
    calories: fallback.baseCalories,
    protein: fallback.protein,
    carbs: fallback.carbs,
    fat: fallback.fat,
    sourceLabel: 'daily target',
  };
}

export interface UnloggedYesterdayCandidate {
  dateKey: string;
  dateLabel: string;
  suggestedCalories: number;
  suggestedProtein: number;
  suggestedCarbs: number;
  suggestedFat: number;
  sourceLabel: EstimatedDailyIntake['sourceLabel'];
}

/**
 * Checks if yesterday had 0 logged food while prior tracking history exists,
 * so the app can prompt whether to estimate yesterday's calories or confirm 0 kcal.
 */
export function findUnloggedYesterdayPromptCandidate(
  days: DayLog[],
  profile: UserProfile,
  todayKey: string
): UnloggedYesterdayCandidate | null {
  const yesterdayKey = shiftDateKeyUtc(todayKey, -1);
  const hasPriorHistory = days.some(
    (d) => d.date < yesterdayKey && (d.meals.length > 0 || d.totalCalories > 0)
  );
  if (!hasPriorHistory) return null;

  const yesterdayLog = days.find((d) => d.date === yesterdayKey);
  if (
    yesterdayLog &&
    (yesterdayLog.meals.length > 0 ||
      yesterdayLog.totalCalories > 0 ||
      yesterdayLog.confirmedFasting ||
      yesterdayLog.estimatedFromAverage)
  ) {
    return null;
  }

  const est = estimateMissingDailyCalories(days, profile, yesterdayKey);
  const dateObj = new Date(`${yesterdayKey}T12:00:00Z`);
  const dateLabel = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(dateObj);

  return {
    dateKey: yesterdayKey,
    dateLabel,
    suggestedCalories: est.calories,
    suggestedProtein: est.protein,
    suggestedCarbs: est.carbs,
    suggestedFat: est.fat,
    sourceLabel: est.sourceLabel,
  };
}

export const WEEKLY_CHEAT_OVER_MAINTENANCE_KCAL = 100;

export interface WeeklyCalorieDaySummary {
  date: string;
  weekdayShort: string;
  goalCalories: number;
  maintenanceCalories: number;
  cheatThresholdCalories: number;
  consumedCalories: number;
  varianceCalories: number;
  isLogged: boolean;
  isEstimated: boolean;
  confirmedFasting: boolean;
  isToday: boolean;
  isPast: boolean;
  isFuture: boolean;
  triggeredCheatDay: boolean;
}

export interface WeeklyCalorieBudget {
  weekStartDate: string;
  weekEndDate: string;
  weeklyTargetCalories: number;
  activeWeekTargetCalories: number;
  weeklyConsumedCalories: number;
  weeklyRemainingCalories: number;
  pastVarianceCalories: number;
  daysRemainingIncludingToday: number;
  daysRemainingAfterToday: number;
  todayGoalCalories: number;
  todayConsumedCalories: number;
  todayRebalancedTargetCalories: number;
  todayDailyDeltaFromGoal: number;
  futureRebalancedDailyTargetCalories: number | null;
  futureDailyDeltaFromBaseGoal: number | null;
  todayMaintenanceCalories: number;
  todayCheatThresholdCalories: number;
  cheatAllowanceOverMaintenanceKcal: number;
  cheatDayUsed: boolean;
  cheatDayDate: string | null;
  cheatDayWeekday: string | null;
  cheatDayCalories: number | null;
  cheatDayOverMaintenanceKcal: number | null;
  days: WeeklyCalorieDaySummary[];
}

function formatShortWeekday(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    timeZone: 'UTC',
  }).format(d);
}

/**
 * Computes the Mon-Sun weekly calorie budget, daily rebalancing across remaining days
 * so earlier surpluses or deficits balance out, automatic weekly-avg/prior-week-avg imputation
 * for unlogged past days (unless confirmed fasting), and the 1 floating weekly Cheat Day
 * (+100 kcal over maintenance, consumed immediately the moment any logged day hits it).
 */
export function computeWeeklyCalorieBudget(
  days: DayLog[],
  profile: UserProfile,
  todayKey: string
): WeeklyCalorieBudget {
  const monday = getMondayStartDateKey(todayKey);
  const sunday = shiftDateKeyUtc(monday, 6);

  const dayMap = new Map<string, DayLog>();
  let earliestFoodDate: string | null = null;
  for (const d of days) {
    dayMap.set(d.date, d);
    if (d.meals.length > 0 || d.totalCalories > 0 || d.confirmedFasting) {
      if (earliestFoodDate === null || d.date < earliestFoodDate) {
        earliestFoodDate = d.date;
      }
    }
  }

  const baseRestTargets = calculateAdaptiveTargets(profile, false);
  const weekDays: WeeklyCalorieDaySummary[] = [];

  let cheatDayDate: string | null = null;
  let cheatDayWeekday: string | null = null;
  let cheatDayCalories: number | null = null;
  let cheatDayOverMaintenanceKcal: number | null = null;

  for (let i = 0; i < 7; i++) {
    const date = shiftDateKeyUtc(monday, i);
    const log = dayMap.get(date);
    const wentToGym = log?.wentToGym ?? false;
    const dayTargets = calculateAdaptiveTargets(profile, wentToGym);
    const goalCalories = dayTargets.effectiveCalories;
    const maintenanceCalories =
      dayTargets.maintenanceCalories + (wentToGym ? roundNum(profile.trainingBonusKcal) : 0);
    const cheatThresholdCalories = maintenanceCalories + WEEKLY_CHEAT_OVER_MAINTENANCE_KCAL;
    const rawConsumed = roundNum(log?.totalCalories);
    const hasMealsOrCalories = rawConsumed > 0 || (log?.meals.length ?? 0) > 0;
    const confirmedFasting = Boolean(log?.confirmedFasting && !hasMealsOrCalories);
    const isToday = date === todayKey;
    const isPast = date < todayKey;
    const isFuture = date > todayKey;

    const shouldImpute =
      isPast &&
      !hasMealsOrCalories &&
      !confirmedFasting &&
      earliestFoodDate !== null &&
      date >= earliestFoodDate;

    const consumedCalories = shouldImpute
      ? estimateMissingDailyCalories(days, profile, date).calories
      : rawConsumed;

    const isEstimated = shouldImpute || Boolean(log?.estimatedFromAverage);
    const isLogged = hasMealsOrCalories || confirmedFasting;
    const countsTowardPast = isLogged || isEstimated;

    const triggeredCheatDay =
      cheatDayDate === null &&
      !shouldImpute &&
      consumedCalories > 0 &&
      consumedCalories >= cheatThresholdCalories;

    if (triggeredCheatDay) {
      cheatDayDate = date;
      cheatDayWeekday = formatShortWeekday(date);
      cheatDayCalories = consumedCalories;
      cheatDayOverMaintenanceKcal = consumedCalories - maintenanceCalories;
    }

    weekDays.push({
      date,
      weekdayShort: formatShortWeekday(date),
      goalCalories,
      maintenanceCalories,
      cheatThresholdCalories,
      consumedCalories,
      varianceCalories: countsTowardPast ? consumedCalories - goalCalories : 0,
      isLogged,
      isEstimated,
      confirmedFasting,
      isToday,
      isPast,
      isFuture,
      triggeredCheatDay,
    });
  }

  const weeklyTargetCalories = weekDays.reduce((s, d) => s + d.goalCalories, 0);
  const weeklyConsumedCalories = weekDays.reduce((s, d) => s + d.consumedCalories, 0);

  // Active target counts today..Sunday plus every elapsed day that is logged, fasting, or auto-estimated.
  const activeDays = weekDays.filter((d) => !d.isPast || d.isLogged || d.isEstimated);
  const activeWeekTargetCalories = activeDays.reduce((s, d) => s + d.goalCalories, 0);
  const weeklyRemainingCalories = activeWeekTargetCalories - weeklyConsumedCalories;

  const pastAccountedDays = weekDays.filter((d) => d.isPast && (d.isLogged || d.isEstimated));
  const pastVarianceCalories = pastAccountedDays.reduce(
    (s, d) => s + (d.consumedCalories - d.goalCalories),
    0
  );

  const todaySummary =
    weekDays.find((d) => d.isToday) ??
    ({
      date: todayKey,
      weekdayShort: formatShortWeekday(todayKey),
      goalCalories: baseRestTargets.effectiveCalories,
      maintenanceCalories: baseRestTargets.maintenanceCalories,
      cheatThresholdCalories:
        baseRestTargets.maintenanceCalories + WEEKLY_CHEAT_OVER_MAINTENANCE_KCAL,
      consumedCalories: 0,
      varianceCalories: 0,
      isLogged: false,
      isEstimated: false,
      confirmedFasting: false,
      isToday: true,
      isPast: false,
      isFuture: false,
      triggeredCheatDay: false,
    } satisfies WeeklyCalorieDaySummary);

  const daysRemainingIncludingToday = Math.max(
    1,
    weekDays.filter((d) => d.date >= todayKey).length
  );
  const daysRemainingAfterToday = weekDays.filter((d) => d.date > todayKey).length;

  const todayRebalanceShift = -Math.round(pastVarianceCalories / daysRemainingIncludingToday);
  const todayRebalancedTargetCalories = Math.max(
    0,
    todaySummary.goalCalories + todayRebalanceShift
  );
  const todayDailyDeltaFromGoal = todayRebalancedTargetCalories - todaySummary.goalCalories;

  // For tomorrow onward: if today has already exceeded its rebalanced target, factor that excess
  // into the remaining days immediately; otherwise keep steady balanced daily pace across remaining days.
  const futureDaysPool = weekDays.filter((d) => d.isFuture);
  const futureBaseSum = futureDaysPool.reduce((s, d) => s + d.goalCalories, 0);
  const excessFromToday = Math.max(
    0,
    todaySummary.consumedCalories - todayRebalancedTargetCalories
  );

  let futureRebalancedDailyTargetCalories: number | null = null;
  let futureDailyDeltaFromBaseGoal: number | null = null;
  if (daysRemainingAfterToday > 0) {
    if (excessFromToday > 0) {
      const remainingBudgetAfterToday =
        activeWeekTargetCalories -
        pastAccountedDays.reduce((s, d) => s + d.consumedCalories, 0) -
        todaySummary.consumedCalories;
      futureRebalancedDailyTargetCalories = Math.max(
        0,
        Math.round(remainingBudgetAfterToday / daysRemainingAfterToday)
      );
    } else {
      const projectedRemainingFromToday =
        futureBaseSum -
        Math.round((daysRemainingAfterToday / daysRemainingIncludingToday) * pastVarianceCalories);
      futureRebalancedDailyTargetCalories = Math.max(
        0,
        Math.round(projectedRemainingFromToday / daysRemainingAfterToday)
      );
    }
    futureDailyDeltaFromBaseGoal =
      futureRebalancedDailyTargetCalories - baseRestTargets.baseCalories;
  }

  return {
    weekStartDate: monday,
    weekEndDate: sunday,
    weeklyTargetCalories,
    activeWeekTargetCalories,
    weeklyConsumedCalories,
    weeklyRemainingCalories,
    pastVarianceCalories,
    daysRemainingIncludingToday,
    daysRemainingAfterToday,
    todayGoalCalories: todaySummary.goalCalories,
    todayConsumedCalories: todaySummary.consumedCalories,
    todayRebalancedTargetCalories,
    todayDailyDeltaFromGoal,
    futureRebalancedDailyTargetCalories,
    futureDailyDeltaFromBaseGoal,
    todayMaintenanceCalories: todaySummary.maintenanceCalories,
    todayCheatThresholdCalories: todaySummary.cheatThresholdCalories,
    cheatAllowanceOverMaintenanceKcal: WEEKLY_CHEAT_OVER_MAINTENANCE_KCAL,
    cheatDayUsed: cheatDayDate !== null,
    cheatDayDate,
    cheatDayWeekday,
    cheatDayCalories,
    cheatDayOverMaintenanceKcal,
    days: weekDays,
  };
}

export interface NutrientContributionItem {
  id: string;
  name: string;
  sourceKind: 'food' | 'supplement';
  contextLabel: string;
  amount: number;
  pctOfTarget: number;
}

/**
 * Returns every individual food item and supplement entry from dayLog that contributed
 * toward nutrientKey today, sorted descending by contributed amount.
 */
export function computeNutrientContributions(
  nutrientKey: NutrientKey,
  dayLog: DayLog | null | undefined,
  dailyTarget: number
): NutrientContributionItem[] {
  if (!dayLog) return [];
  const rows: NutrientContributionItem[] = [];

  for (const meal of dayLog.meals ?? []) {
    for (const item of meal.items ?? []) {
      const micros = extractItemMicronutrients(item);
      const amount = roundNutrient(micros[nutrientKey] ?? 0);
      if (amount > 0) {
        rows.push({
          id: `${meal.id}-${item.id}`,
          name: item.name,
          sourceKind: 'food',
          contextLabel: `${meal.slot} · ${item.grams}g (${meal.title})`,
          amount,
          pctOfTarget: dailyTarget > 0 ? Math.round((amount / dailyTarget) * 100) : 0,
        });
      }
    }
  }

  for (const sup of dayLog.supplements ?? []) {
    let supAmount = 0;
    for (const entry of sup.nutrients ?? []) {
      if (entry.nutrient === nutrientKey) {
        const canonical =
          typeof entry.canonicalAmount === 'number' && entry.canonicalAmount > 0
            ? entry.canonicalAmount
            : convertNutrientToCanonical(entry.nutrient, entry.amount, entry.unit);
        supAmount += canonical;
      }
    }
    const rounded = roundNutrient(supAmount);
    if (rounded > 0) {
      rows.push({
        id: `sup-${sup.id}`,
        name: sup.name,
        sourceKind: 'supplement',
        contextLabel: 'Logged supplement',
        amount: rounded,
        pctOfTarget: dailyTarget > 0 ? Math.round((rounded / dailyTarget) * 100) : 0,
      });
    }
  }

  return rows.sort((a, b) => b.amount - a.amount);
}

/**
 * Safely parses JSON from fetch responses so non-JSON 404/502 HTML or plain-text responses
 * (such as Vercel "The page could not be found") produce a clear error instead of a JSON.parse crash.
 */
export async function parseApiJsonResponse<T>(
  res: Pick<Response, 'ok' | 'status' | 'text'>
): Promise<T> {
  const rawText = await res.text();
  const trimmed = rawText.trim();

  let parsed: unknown = null;
  if (trimmed.length > 0) {
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      const preview = trimmed.replace(/\s+/g, ' ').slice(0, 120);
      if (res.status === 404 || /page could not be found/i.test(preview)) {
        throw new Error(
          'API route not found (404). Make sure the backend API endpoints are deployed and running.'
        );
      }
      throw new Error(
        `Server returned a non-JSON response (HTTP ${res.status}): ${preview || 'empty response'}`
      );
    }
  }

  if (!res.ok) {
    const errMsg =
      parsed &&
      typeof parsed === 'object' &&
      typeof (parsed as { error?: unknown }).error === 'string' &&
      (parsed as { error: string }).error.trim()
        ? (parsed as { error: string }).error.trim()
        : `Request failed with status ${res.status}.`;
    throw new Error(errMsg);
  }

  if (parsed === null) {
    throw new Error('Server returned an empty JSON response.');
  }

  return parsed as T;
}

const TRIVIAL_CHAT_REGEX =
  /^(?:hi|hey|hello|yo|sup|hola|greetings|good\s+(?:morning|afternoon|evening|night)|ok|okay|k|kk|yes|no|yeah|nah|yep|nope|thanks|thank\s+you|thx|ty|cool|nice|great|got\s+it|sounds\s+good|lol|haha|gm|gn)[!.?,\s]*$/i;

/**
 * Returns true if the transcript contains at least one non-trivial user message
 * worth evaluating for long-term AI memory compaction.
 */
export function hasSubstantiveCoachContent(
  messages: Array<{ role: string; content: string }>
): boolean {
  for (const m of messages) {
    if (m.role !== 'user') continue;
    const cleaned = m.content.trim();
    if (!cleaned) continue;
    if (!TRIVIAL_CHAT_REGEX.test(cleaned)) {
      return true;
    }
  }
  return false;
}

export interface CoachBranchState {
  targetIndex: number;
  targetMessage: CoachMessage | null;
  precedingMessages: CoachMessage[];
  trailingMessageIds: string[];
}

/**
 * Computes the conversation prefix before targetMessageId and the IDs of all messages
 * strictly after targetMessageId (used when editing or retrying a sent user message).
 */
export function getCoachBranchState(
  todayMessages: CoachMessage[],
  targetMessageId: string
): CoachBranchState {
  const idx = todayMessages.findIndex((m) => m.id === targetMessageId);
  if (idx === -1) {
    return {
      targetIndex: -1,
      targetMessage: null,
      precedingMessages: todayMessages,
      trailingMessageIds: [],
    };
  }
  return {
    targetIndex: idx,
    targetMessage: todayMessages[idx],
    precedingMessages: todayMessages.slice(0, idx),
    trailingMessageIds: todayMessages.slice(idx + 1).map((m) => m.id),
  };
}

/**
 * Returns the IDs to delete when deleting a message: deleting a user message also
 * deletes the AI assistant reply (or consecutive assistant replies) immediately following it,
 * while preserving subsequent conversation turns.
 */
export function getCoachMessageDeletionIds(
  todayMessages: CoachMessage[],
  targetMessageId: string
): string[] {
  const idx = todayMessages.findIndex((m) => m.id === targetMessageId);
  if (idx === -1) return [];

  const ids = [targetMessageId];
  if (todayMessages[idx].role === 'user') {
    for (let i = idx + 1; i < todayMessages.length; i++) {
      if (todayMessages[i].role === 'assistant') {
        ids.push(todayMessages[i].id);
      } else {
        break;
      }
    }
  }
  return ids;
}
