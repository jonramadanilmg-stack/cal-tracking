import type { MicronutrientMap, NutrientKey } from '../types/nutrition';
import { convertNutrientToCanonical, normalizeFoodName, roundNum, roundNutrient } from './nutrition';

export interface UsdaFoodNutrient {
  nutrientId?: number;
  nutrientName?: string;
  nutrientNumber?: string;
  unitName?: string;
  value?: number;
}

export interface UsdaSearchFood {
  fdcId: number;
  description: string;
  dataType?: string;
  brandOwner?: string;
  brandName?: string;
  servingSize?: number;
  servingSizeUnit?: string;
  foodNutrients?: UsdaFoodNutrient[];
}

export interface ParsedUsdaNutritionPer100g {
  fdcId: number;
  description: string;
  dataType: string;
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

const KNOWN_COMMERCIAL_BRANDS = [
  'kitkat',
  'kit kat',
  'snickers',
  'twix',
  'mars bar',
  'milky way',
  'bounty',
  'ferrero',
  'nutella',
  'kinder',
  'oreo',
  'pringles',
  'doritos',
  'lays',
  'cheetos',
  'coca cola',
  'coca-cola',
  'pepsi',
  'fanta',
  'sprite',
  'red bull',
  'monster energy',
  'gatorade',
  'powerade',
  'starbucks',
  'mcdonald',
  'big mac',
  'mcflurry',
  'burger king',
  'whopper',
  'kfc',
  'subway',
  'chipotle',
  'domino',
  'pizza hut',
  'taco bell',
  'wendy',
  'chick fil a',
  'chick-fil-a',
  'quest bar',
  'clif bar',
  'kind bar',
  'rxbar',
  'grenade carb killa',
  'built bar',
  'barebells',
  'huel',
  'soylent',
  'fairlife',
  'chobani',
  'fage',
  'alpro',
  'oatly',
  'halo top',
  'ben and jerry',
  'haagen dazs',
  'lindt',
  'milka',
  'toblerone',
  'hershey',
  'reese',
  'm&m',
  'skittles',
  'haribo',
  'protein world',
  'myprotein',
  'optimum nutrition',
  'gold standard whey',
  'athletic greens',
  'ag1',
];

export function detectLikelyBrandedFood(name: string, contextText = ''): boolean {
  const combined = `${name} ${contextText}`.toLowerCase();
  if (/[®™]/.test(`${name} ${contextText}`)) {
    return true;
  }
  const normalizedName = normalizeFoodName(name);
  for (const brand of KNOWN_COMMERCIAL_BRANDS) {
    if (normalizedName.includes(brand) || combined.includes(brand)) {
      return true;
    }
  }
  return false;
}

function normalizeUsdaUnit(rawUnit: string | undefined): 'mcg' | 'mg' | 'g' | 'IU' | null {
  const u = (rawUnit ?? '').trim().toUpperCase();
  if (u === 'UG' || u === 'MCG' || u === 'ΜG' || u === 'μG') return 'mcg';
  if (u === 'MG') return 'mg';
  if (u === 'G') return 'g';
  if (u === 'IU') return 'IU';
  return null;
}

const USDA_NUTRIENT_ID_MAP: ReadonlyArray<{ id: number; key: NutrientKey }> = [
  { id: 1106, key: 'vitaminAMcg' }, // Vitamin A, RAE (UG)
  { id: 1104, key: 'vitaminAMcg' }, // Vitamin A, IU (fallback)
  { id: 1162, key: 'vitaminCMg' },
  { id: 1114, key: 'vitaminDMcg' }, // Vitamin D (D2 + D3), UG
  { id: 1110, key: 'vitaminDMcg' }, // Vitamin D (IU fallback)
  { id: 1109, key: 'vitaminEMg' },
  { id: 1185, key: 'vitaminKMcg' },
  { id: 1165, key: 'vitaminB1Mg' },
  { id: 1166, key: 'vitaminB2Mg' },
  { id: 1167, key: 'vitaminB3Mg' },
  { id: 1170, key: 'vitaminB5Mg' },
  { id: 1175, key: 'vitaminB6Mg' },
  { id: 1176, key: 'vitaminB7Mcg' },
  { id: 1177, key: 'vitaminB9Mcg' },
  { id: 1190, key: 'vitaminB9Mcg' }, // Folate, DFE fallback
  { id: 1178, key: 'vitaminB12Mcg' },
  { id: 1087, key: 'calciumMg' },
  { id: 1089, key: 'ironMg' },
  { id: 1090, key: 'magnesiumMg' },
  { id: 1091, key: 'phosphorusMg' },
  { id: 1092, key: 'potassiumMg' },
  { id: 1093, key: 'sodiumMg' },
  { id: 1095, key: 'zincMg' },
  { id: 1098, key: 'copperMcg' }, // USDA stores Copper in MG -> converted to mcg
  { id: 1101, key: 'manganeseMg' },
  { id: 1103, key: 'seleniumMcg' },
  { id: 1079, key: 'fiber' },
  { id: 1235, key: 'sugarG' }, // Sugars, added
];

export function scoreUsdaCandidate(queryName: string, candidate: UsdaSearchFood): number {
  const qNorm = normalizeFoodName(queryName);
  const dNorm = normalizeFoodName(candidate.description || '');
  if (!qNorm || !dNorm) return 0;

  const qTokens = qNorm.split(' ').filter((t) => t.length >= 2);
  const dTokens = new Set(dNorm.split(' ').filter((t) => t.length >= 2));
  if (qTokens.length === 0 || dTokens.size === 0) return 0;

  let matchedTokens = 0;
  for (const qt of qTokens) {
    if (dTokens.has(qt)) {
      matchedTokens++;
      continue;
    }
    // Stem/prefix check for plurals (e.g. "eggs" vs "egg", "blueberries" vs "blueberry")
    for (const dt of dTokens) {
      if (
        (qt.length >= 4 && dt.startsWith(qt.slice(0, qt.length - 1))) ||
        (dt.length >= 4 && qt.startsWith(dt.slice(0, dt.length - 1)))
      ) {
        matchedTokens += 0.85;
        break;
      }
    }
  }

  const coverage = matchedTokens / qTokens.length;
  if (coverage < 0.5) {
    return 0;
  }

  let score = coverage * 100;
  if (dNorm.startsWith(qNorm) || dNorm === qNorm) score += 25;

  // Prefer high-integrity generic food datasets
  if (candidate.dataType === 'Foundation') score += 18;
  else if (candidate.dataType === 'SR Legacy') score += 15;
  else if (candidate.dataType === 'Survey (FNDDS)') score += 10;

  // Penalize overly long composite restaurant/baby-food entries when searching for a short whole ingredient
  if (qTokens.length <= 2 && dTokens.size >= 8) {
    score -= 18;
  }
  if (/\b(babyfood|infant|formula)\b/.test(dNorm) && !/\b(baby|infant|formula)\b/.test(qNorm)) {
    score -= 60;
  }

  // Must actually have nutrient data with energy or protein/carbs/fat
  const hasMacros = (candidate.foodNutrients ?? []).some(
    (n) => (n.nutrientId === 1008 || n.nutrientId === 2047 || n.nutrientId === 2048) && (n.value ?? 0) >= 0
  );
  if (!hasMacros) score -= 25;

  return score;
}

export function selectBestUsdaFood(
  queryName: string,
  candidates: UsdaSearchFood[]
): UsdaSearchFood | null {
  let best: UsdaSearchFood | null = null;
  let bestScore = 52; // Minimum quality bar so unrelated foods trigger Gemini estimation instead
  for (const c of candidates) {
    const score = scoreUsdaCandidate(queryName, c);
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}

export function parseUsdaFoodPer100g(food: UsdaSearchFood): ParsedUsdaNutritionPer100g {
  const nutrients = food.foodNutrients ?? [];

  const getMacro = (id: number): number => {
    const hit = nutrients.find((n) => n.nutrientId === id && typeof n.value === 'number');
    return hit && typeof hit.value === 'number' ? Math.max(0, hit.value) : 0;
  };

  // Energy: strictly prefer KCAL rows (1008 -> 2047 -> 2048); fallback to kJ / 4.184
  let calories = 0;
  for (const energyId of [1008, 2047, 2048]) {
    const kcalRow = nutrients.find(
      (n) =>
        n.nutrientId === energyId &&
        typeof n.value === 'number' &&
        (n.unitName ?? '').toUpperCase() === 'KCAL'
    );
    if (kcalRow && typeof kcalRow.value === 'number') {
      calories = Math.max(0, kcalRow.value);
      break;
    }
  }
  if (calories === 0) {
    const kjRow = nutrients.find(
      (n) =>
        (n.nutrientId === 1062 || n.nutrientId === 1008) &&
        typeof n.value === 'number' &&
        (n.unitName ?? '').toUpperCase() === 'KJ'
    );
    if (kjRow && typeof kjRow.value === 'number') {
      calories = Math.max(0, kjRow.value / 4.184);
    }
  }

  const protein = getMacro(1003);
  const carbs = getMacro(1005);
  const fat = getMacro(1004);
  const fiber = getMacro(1079);
  const potassiumMg = getMacro(1092);
  const sodiumMg = getMacro(1093);
  const sugarG = getMacro(1235);

  const micronutrients: MicronutrientMap = {};
  for (const mapping of USDA_NUTRIENT_ID_MAP) {
    if (micronutrients[mapping.key] !== undefined) continue;
    const hit = nutrients.find((n) => n.nutrientId === mapping.id && typeof n.value === 'number');
    if (!hit || typeof hit.value !== 'number' || hit.value <= 0) continue;
    const unit = normalizeUsdaUnit(hit.unitName);
    if (!unit) continue;
    const canonical = convertNutrientToCanonical(mapping.key, hit.value, unit);
    if (canonical > 0) {
      micronutrients[mapping.key] = roundNutrient(canonical);
    }
  }

  return {
    fdcId: food.fdcId,
    description: food.description,
    dataType: food.dataType || 'USDA',
    calories: roundNum(calories),
    protein: roundNutrient(protein),
    carbs: roundNutrient(carbs),
    fat: roundNutrient(fat),
    fiber: roundNutrient(fiber),
    potassiumMg: roundNum(potassiumMg),
    sodiumMg: roundNum(sodiumMg),
    sugarG: roundNutrient(sugarG),
    micronutrients,
  };
}
