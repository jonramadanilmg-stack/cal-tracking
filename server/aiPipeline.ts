import type {
  CoachDailySummary,
  CoachId,
  CoachMessage,
  DayLog,
  FoodItem,
  FoodLibraryCandidate,
  FoodLibraryItem,
  MealAnalysisResult,
  MealSlot,
  MicronutrientMap,
  NutrientKey,
  UserProfile,
} from '../src/types/nutrition';
import {
  NUTRIENT_DEFINITIONS,
  applyFoodLibraryProfileToItem,
  buildCoachLightweightOverview,
  buildCompactCoachMemoryBlock,
  buildSpecificDaysDetailedCoachContext,
  calculateAdaptiveTargets,
  calculateDayTotals,
  calculateRemaining,
  computeNutrientPoolStatus,
  computeWeeklyCalorieBudget,
  computeWeeklyWeightProgress,
  extractCoachLookupDates,
  findMatchingFoodLibraryItem,
  formatKosovoTimeHM,
  getCoachDefinition,
  getKosovoDateInfo,
  hasSubstantiveCoachContent,
  normalizeFoodName,
  parseExplicitFoodCaloriesFromText,
  parseFoodItemsFromText,
  recalculateMealFromItems,
  roundNum,
  roundNutrient,
  stripCoachLookupTags,
  suggestMealSlotFromKosovoHour,
  type ExplicitFoodCalorieSpec,
} from '../src/utils/nutrition';
import {
  detectLikelyBrandedFood,
  parseUsdaFoodPer100g,
  selectBestUsdaFood,
  type ParsedUsdaNutritionPer100g,
  type UsdaSearchFood,
} from '../src/utils/usda';

const Type = {
  OBJECT: 'OBJECT',
  ARRAY: 'ARRAY',
  STRING: 'STRING',
  NUMBER: 'NUMBER',
  BOOLEAN: 'BOOLEAN',
} as const;

const HarmCategory = {
  HARM_CATEGORY_HARASSMENT: 'HARM_CATEGORY_HARASSMENT',
  HARM_CATEGORY_HATE_SPEECH: 'HARM_CATEGORY_HATE_SPEECH',
  HARM_CATEGORY_SEXUALLY_EXPLICIT: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
  HARM_CATEGORY_DANGEROUS_CONTENT: 'HARM_CATEGORY_DANGEROUS_CONTENT',
} as const;

const HarmBlockThreshold = {
  BLOCK_NONE: 'BLOCK_NONE',
} as const;

const GEMINI_MODEL_CASCADE = [
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
  'gemini-3.6-flash',
  'gemini-flash-lite-latest',
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash',
] as const;

const GROQ_MODEL_CASCADE = [
  'openai/gpt-oss-120b',
  'qwen/qwen3.8-27b',
] as const;

function getGeminiKeys(): string[] {
  const explicit = [
    process.env.GEMINI_API_KEY_67?.trim(),
    process.env.GEMINI_API_KEY67?.trim(),
    process.env.GEMINI_API_KEY?.trim(),
    process.env.GEMINI_API_KEY_FALLBACK_67?.trim(),
    process.env.GEMINI_API_KEY_FALLBACK67?.trim(),
    process.env.GEMINI_API_KEY_FALLBACK?.trim(),
    process.env.GOOGLE_API_KEY?.trim(),
    process.env.GOOGLE_GENAI_API_KEY?.trim(),
  ];

  for (const [key, val] of Object.entries(process.env)) {
    if (typeof val === 'string' && val.trim().length > 10) {
      if (/gemini/i.test(key) && /key/i.test(key)) {
        explicit.push(val.trim());
      }
    }
  }

  const clean = explicit
    .filter((k): k is string => Boolean(k))
    .map((k) => k.replace(/^["']|["']$/g, '').trim())
    .filter((k) => k.length > 5);

  return Array.from(new Set(clean));
}

function getGroqKeys(): string[] {
  const explicit = [
    process.env.GROQ_API_KEY_67?.trim(),
    process.env.GROQ_API_KEY67?.trim(),
    process.env.GROQ_API_KEY?.trim(),
    process.env.GROQ_API_KEY_FALLBACK_67?.trim(),
    process.env.GROQ_API_KEY_FALLBACK67?.trim(),
    process.env.GROQ_API_KEY_FALLBACK?.trim(),
  ];

  for (const [key, val] of Object.entries(process.env)) {
    if (typeof val === 'string' && val.trim().length > 10) {
      if (/groq/i.test(key) && /key/i.test(key)) {
        explicit.push(val.trim());
      }
    }
  }

  const clean = explicit
    .filter((k): k is string => Boolean(k))
    .map((k) => k.replace(/^["']|["']$/g, '').trim())
    .filter((k) => k.length > 5);

  return Array.from(new Set(clean));
}

function getUsdaApiKey(): string | undefined {
  const explicit = [
    process.env.USDA_API_KEY_67?.trim(),
    process.env.USDA_API_KEY67?.trim(),
    process.env.USDA_API_KEY?.trim(),
  ];

  for (const [key, val] of Object.entries(process.env)) {
    if (typeof val === 'string' && val.trim().length > 10) {
      if (/usda/i.test(key) && /key/i.test(key)) {
        explicit.push(val.trim());
      }
    }
  }

  const found = explicit.find((k) => Boolean(k && k.length > 5));
  return found ? found.replace(/^["']|["']$/g, '').trim() : undefined;
}

interface GeminiGenerateParams {
  model: string;
  contents:
    | string
    | { parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> };
  config?: {
    systemInstruction?: string;
    safetySettings?: Array<{ category: string; threshold: string }>;
    responseMimeType?: string;
    responseSchema?: unknown;
  };
}

const geminiModelCooldownUntil = new Map<string, number>();

async function callGeminiWithCascade(
  buildParams: (model: string) => GeminiGenerateParams,
  timeoutMs = 7500,
  maxTotalMs = 24000
): Promise<{ text: string; modelUsed: string; apiKeyIndex: number }> {
  const keys = getGeminiKeys();
  if (keys.length === 0) {
    throw new Error('No GEMINI_API_KEY configured on the server.');
  }

  let lastError: unknown = null;
  const startedAt = Date.now();

  const orderedModels = [
    ...GEMINI_MODEL_CASCADE.filter((m) => (geminiModelCooldownUntil.get(m) ?? 0) <= startedAt),
    ...GEMINI_MODEL_CASCADE.filter((m) => (geminiModelCooldownUntil.get(m) ?? 0) > startedAt),
  ];

  for (const model of orderedModels) {
    for (let keyIndex = 0; keyIndex < keys.length; keyIndex++) {
      if (Date.now() - startedAt > maxTotalMs) {
        throw lastError instanceof Error
          ? lastError
          : new Error('Gemini cascade time budget exceeded.');
      }

      const apiKey = keys[keyIndex];
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const params = buildParams(model);
        const targetModel = params.model || model;
        const parts =
          typeof params.contents === 'string'
            ? [{ text: params.contents }]
            : Array.isArray(params.contents?.parts)
              ? params.contents.parts
              : [];

        const body: Record<string, unknown> = {
          contents: [{ role: 'user', parts }],
        };

        if (params.config?.systemInstruction) {
          body.systemInstruction = {
            parts: [{ text: params.config.systemInstruction }],
          };
        }
        if (params.config?.safetySettings) {
          body.safetySettings = params.config.safetySettings;
        }
        const generationConfig: Record<string, unknown> = {};
        if (params.config?.responseMimeType) {
          generationConfig.responseMimeType = params.config.responseMimeType;
        }
        if (params.config?.responseSchema) {
          generationConfig.responseSchema = params.config.responseSchema;
        }
        if (Object.keys(generationConfig).length > 0) {
          body.generationConfig = generationConfig;
        }

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey,
              'User-Agent': 'aistudio-build',
            },
            body: JSON.stringify(body),
            signal: controller.signal,
          }
        );
        clearTimeout(timer);

        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Gemini(${targetModel}) HTTP ${res.status}: ${errText.slice(0, 180)}`);
        }

        const json = (await res.json()) as {
          candidates?: Array<{
            content?: {
              parts?: Array<{ text?: string }>;
            };
          }>;
        };
        const text = (json.candidates?.[0]?.content?.parts ?? [])
          .map((p) => p.text ?? '')
          .join('')
          .trim();

        if (!text) {
          throw new Error(`Empty response from ${targetModel}`);
        }
        geminiModelCooldownUntil.delete(model);
        return { text, modelUsed: targetModel, apiKeyIndex: keyIndex + 1 };
      } catch (err) {
        clearTimeout(timer);
        lastError =
          err instanceof Error && err.name === 'AbortError'
            ? new Error(`Gemini(${model}) timed out after ${timeoutMs}ms`)
            : err;
        const msg = lastError instanceof Error ? lastError.message : String(lastError);
        if (msg.includes('HTTP 404') || msg.includes('"code":404')) {
          geminiModelCooldownUntil.set(model, Date.now() + 60 * 60 * 1000);
          break;
        }
        if (msg.includes('503') || msg.includes('UNAVAILABLE')) {
          geminiModelCooldownUntil.set(model, Date.now() + 60 * 1000);
          break;
        }
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('All Gemini models and API keys failed.');
}

async function callGroqPlainText(
  systemPrompt: string,
  userPrompt: string,
  useSearchTool = false,
  timeoutMs = 14000,
  jsonMode = false
): Promise<{ text: string; modelUsed: string; usedSearch: boolean }> {
  const groqKeys = getGroqKeys();
  if (groqKeys.length === 0) {
    throw new Error('No GROQ_API_KEY configured on the server.');
  }

  let lastError: unknown = null;

  for (const model of GROQ_MODEL_CASCADE) {
    const attachSearch = useSearchTool && model === 'openai/gpt-oss-120b';
    for (let keyIdx = 0; keyIdx < groqKeys.length; keyIdx++) {
      const apiKey = groqKeys[keyIdx];
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const payload: Record<string, unknown> = {
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.25,
          max_tokens: jsonMode ? 3500 : 1800,
        };
        if (attachSearch) {
          payload.tools = [{ type: 'browser_search' }];
        } else if (jsonMode) {
          payload.response_format = { type: 'json_object' };
        }

        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`HTTP ${res.status}: ${errText.slice(0, 140)}`);
        }

        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const rawContent = (json.choices?.[0]?.message?.content ?? '').trim();
        if (!rawContent) {
          throw new Error(`Empty response from ${model}`);
        }
        return { text: rawContent, modelUsed: model, usedSearch: attachSearch };
      } catch (err) {
        clearTimeout(timeout);
        lastError = err;
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('All Groq models failed.');
}

async function callGroqTextJson<T>(
  systemPrompt: string,
  userPrompt: string,
  useSearchTool = false,
  timeoutMs = 12000
): Promise<{ data: T; modelUsed: string }> {
  const res = await callGroqPlainText(systemPrompt, userPrompt, useSearchTool, timeoutMs, !useSearchTool);
  const jsonMatch = res.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error(`No JSON object in ${res.modelUsed} response`);
  }
  const parsed = JSON.parse(jsonMatch[0]) as T;
  return { data: parsed, modelUsed: res.modelUsed };
}

type UsdaLookupOutcome =
  | { status: 'found'; per100g: ParsedUsdaNutritionPer100g }
  | { status: 'not_found' }
  | { status: 'error'; error: string };

async function lookupUsdaFood(
  queryName: string,
  dataTypes: string[] = ['Foundation', 'SR Legacy', 'Survey (FNDDS)']
): Promise<UsdaLookupOutcome> {
  const apiKey = getUsdaApiKey();
  if (!apiKey) {
    return { status: 'error', error: 'USDA_API_KEY not configured.' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(
      `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: queryName,
          dataType: dataTypes,
          pageSize: 6,
        }),
        signal: controller.signal,
      }
    );
    clearTimeout(timer);

    if (!res.ok) {
      const errText = await res.text();
      return { status: 'error', error: `USDA HTTP ${res.status}: ${errText.slice(0, 120)}` };
    }

    const json = (await res.json()) as { foods?: UsdaSearchFood[] };
    const candidates = Array.isArray(json.foods) ? json.foods : [];
    const best = selectBestUsdaFood(queryName, candidates);
    if (!best) {
      return { status: 'not_found' };
    }

    return {
      status: 'found',
      per100g: parseUsdaFoodPer100g(best),
    };
  } catch (err) {
    clearTimeout(timer);
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[USDA lookup] "${queryName}" failed: ${msg}`);
    return { status: 'error', error: msg };
  }
}

const VALID_NUTRIENT_KEYS = new Set<NutrientKey>(NUTRIENT_DEFINITIONS.map((d) => d.key));

function sanitizeMicrosObject(raw: unknown): MicronutrientMap {
  const clean: MicronutrientMap = {};
  if (!raw || typeof raw !== 'object') return clean;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (VALID_NUTRIENT_KEYS.has(k as NutrientKey) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
      clean[k as NutrientKey] = roundNutrient(v);
    }
  }
  return clean;
}

interface ExtractedVisionItem {
  name: string;
  grams: number;
  estimatedCalories: number;
  estimatedProtein: number;
  estimatedCarbs: number;
  estimatedFat: number;
  estimatedFiber: number;
  estimatedPotassiumMg: number;
  estimatedSodiumMg: number;
  estimatedSugarG: number;
  explicitCaloriesPer100g?: number;
  isBranded?: boolean;
  micronutrients?: MicronutrientMap;
  xPct: number;
  yPct: number;
}

interface ExtractedMealDraft {
  mealTitle: string;
  suggestedSlot: MealSlot;
  items: ExtractedVisionItem[];
}

interface GroqNutritionVerification {
  items: Array<{
    name: string;
    verified: boolean;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber?: number;
    potassiumMg?: number;
    sodiumMg?: number;
    sugarG?: number;
    micronutrients?: MicronutrientMap;
    sourceName: string;
  }>;
  providerModel: string;
  usedSearch: boolean;
}

const MICRO_SCHEMA_PROPERTIES = {
  vitaminAMcg: { type: Type.NUMBER },
  vitaminCMg: { type: Type.NUMBER },
  vitaminDMcg: { type: Type.NUMBER },
  vitaminEMg: { type: Type.NUMBER },
  vitaminKMcg: { type: Type.NUMBER },
  vitaminB1Mg: { type: Type.NUMBER },
  vitaminB2Mg: { type: Type.NUMBER },
  vitaminB3Mg: { type: Type.NUMBER },
  vitaminB5Mg: { type: Type.NUMBER },
  vitaminB6Mg: { type: Type.NUMBER },
  vitaminB7Mcg: { type: Type.NUMBER },
  vitaminB9Mcg: { type: Type.NUMBER },
  vitaminB12Mcg: { type: Type.NUMBER },
  calciumMg: { type: Type.NUMBER },
  ironMg: { type: Type.NUMBER },
  magnesiumMg: { type: Type.NUMBER },
  phosphorusMg: { type: Type.NUMBER },
  zincMg: { type: Type.NUMBER },
  copperMcg: { type: Type.NUMBER },
  manganeseMg: { type: Type.NUMBER },
  seleniumMcg: { type: Type.NUMBER },
  iodineMcg: { type: Type.NUMBER },
  chromiumMcg: { type: Type.NUMBER },
  molybdenumMcg: { type: Type.NUMBER },
};

async function verifyNutritionWithGroq(
  items: ExtractedVisionItem[],
  brandedSearchFocus = false
): Promise<GroqNutritionVerification | null> {
  if (items.length === 0) return null;

  const itemList = items.map((it, idx) => `${idx + 1}. ${it.name} (${it.grams}g)`).join('\n');

  // Step 1: Run Groq browser_search in plain text (avoid mixing JSON constraints with browser_search tool calls on gpt-oss-120b)
  let searchNotes = '';
  let searchModel = '';
  let usedSearch = false;
  try {
    const searchRes = await callGroqPlainText(
      brandedSearchFocus
        ? 'You are a clinical nutrition researcher. Use browser_search to look up official manufacturer nutrition labels and verified commercial brand nutrition facts (calories, protein, carbs, fat, fiber, potassium, sodium, sugar, vitamins/minerals) for branded packaged or restaurant foods scaled to the requested gram weights. Reply in concise plain bullet notes.'
        : 'You are a clinical nutrition database researcher. Use browser_search to look up verified USDA FoodData Central nutrition values (calories, protein, carbs, fat, fiber, potassium, sodium, sugar, and key vitamins/minerals) for exact gram portions. Reply in concise plain bullet notes.',
      brandedSearchFocus
        ? `Search official brand nutrition labels for these exact gram portions:\n${itemList}`
        : `Look up USDA FoodData Central calories, macros, fiber, potassium, sodium, sugar, and vitamins/minerals for these exact portions:\n${itemList}`,
      true,
      12000
    );
    searchNotes = searchRes.text;
    searchModel = searchRes.modelUsed;
    usedSearch = searchRes.usedSearch;
  } catch {
    // Fall back to direct model knowledge without search tool
  }

  const prompt = `${searchNotes ? `Reference web search notes:\n${searchNotes}\n\n` : ''}Provide verified nutritional values (${brandedSearchFocus ? 'official brand nutrition facts or manufacturer labels' : 'USDA FoodData Central or trusted clinical nutrition databases'}) for the exact gram portions listed below, including vitamins and minerals.
Return ONLY valid JSON matching this schema:
{
  "items": [
    {
      "name": "exact item name from input",
      "verified": true,
      "calories": 198,
      "protein": 38,
      "carbs": 0,
      "fat": 4,
      "fiber": 0,
      "potassiumMg": 310,
      "sodiumMg": 85,
      "sugarG": 0,
      "micronutrients": {
        "vitaminAMcg": 8, "vitaminCMg": 0, "vitaminDMcg": 0.1, "vitaminEMg": 0.4, "vitaminKMcg": 0.3,
        "vitaminB1Mg": 0.08, "vitaminB2Mg": 0.18, "vitaminB3Mg": 11.4, "vitaminB5Mg": 1.1, "vitaminB6Mg": 0.6,
        "vitaminB7Mcg": 2, "vitaminB9Mcg": 5, "vitaminB12Mcg": 0.35,
        "calciumMg": 14, "ironMg": 0.9, "magnesiumMg": 34, "phosphorusMg": 240, "zincMg": 1.1,
        "copperMcg": 55, "manganeseMg": 0.02, "seleniumMcg": 28, "iodineMcg": 4, "chromiumMcg": 1, "molybdenumMcg": 5
      },
      "sourceName": "${brandedSearchFocus ? 'Branded Web Search' : 'Groq Nutrition Search'}"
    }
  ]
}
If you found nutrition values in the reference web search notes or know official nutrition label data for this branded item, set "verified": true and "sourceName": "${brandedSearchFocus ? 'Branded Web Search' : 'Groq Nutrition Search'}". Only set "verified": false if reliable data could not be found at all.
Items:
${itemList}`;

  try {
    const res = await callGroqTextJson<{ items?: GroqNutritionVerification['items'] }>(
      'You are a clinical nutrition database parser. Convert nutrition facts into strict JSON matching the requested schema. Output JSON only.',
      prompt,
      false,
      10000
    );
    if (Array.isArray(res.data.items) && res.data.items.length > 0) {
      return {
        items: res.data.items,
        providerModel: searchModel ? `${searchModel} + ${res.modelUsed}` : res.modelUsed,
        usedSearch,
      };
    }
  } catch {
    // Allow Gemini fallback
  }
  return null;
}

async function estimateUnverifiedWithGemini(
  unverifiedItems: ExtractedVisionItem[],
  preferredModel?: string
): Promise<{
  items: Array<{
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    potassiumMg: number;
    sodiumMg: number;
    sugarG: number;
    micronutrients: MicronutrientMap;
  }>;
  modelUsed: string;
}> {
  const validPreferredGemini =
    preferredModel && preferredModel.startsWith('gemini-') ? preferredModel : undefined;

  if (unverifiedItems.length === 0) {
    return { items: [], modelUsed: validPreferredGemini || GEMINI_MODEL_CASCADE[0] };
  }

  const result = await callGeminiWithCascade((model) => ({
    model:
      validPreferredGemini && model === 'gemini-3.5-flash-lite'
        ? validPreferredGemini
        : model,
    contents: `Pull from your clinical nutritional knowledge to accurately estimate calories, macros (protein, carbs, fat in grams), fiber (g), potassium (mg), sodium (mg), added sugar (g), and essential vitamins & minerals in micronutrients for these exact food portions:
${unverifiedItems.map((i) => `- ${i.name}: ${i.grams}g`).join('\n')}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                calories: { type: Type.NUMBER },
                protein: { type: Type.NUMBER },
                carbs: { type: Type.NUMBER },
                fat: { type: Type.NUMBER },
                fiber: { type: Type.NUMBER },
                potassiumMg: { type: Type.NUMBER },
                sodiumMg: { type: Type.NUMBER },
                sugarG: { type: Type.NUMBER },
                micronutrients: {
                  type: Type.OBJECT,
                  properties: MICRO_SCHEMA_PROPERTIES,
                },
              },
              required: ['name', 'calories', 'protein', 'carbs', 'fat'],
            },
          },
        },
        required: ['items'],
      },
    },
  }));

  const parsed = JSON.parse(result.text) as {
    items?: Array<{
      name: string;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      fiber?: number;
      potassiumMg?: number;
      sodiumMg?: number;
      sugarG?: number;
      micronutrients?: MicronutrientMap;
    }>;
  };
  return {
    items: (parsed.items ?? []).map((it) => ({
      name: it.name,
      calories: roundNum(it.calories),
      protein: roundNum(it.protein),
      carbs: roundNum(it.carbs),
      fat: roundNum(it.fat),
      fiber: roundNum(it.fiber),
      potassiumMg: roundNum(it.potassiumMg),
      sodiumMg: roundNum(it.sodiumMg),
      sugarG: roundNum(it.sugarG),
      micronutrients: sanitizeMicrosObject(it.micronutrients),
    })),
    modelUsed: result.modelUsed,
  };
}

function normalizeMealSlot(slot: string | undefined, fallback: MealSlot): MealSlot {
  if (slot === 'Breakfast' || slot === 'Lunch' || slot === 'Dinner' || slot === 'Snacks') {
    return slot;
  }
  return fallback;
}

function extractItemsFromCandidateDraft(raw: unknown): ExtractedVisionItem[] {
  if (!raw || typeof raw !== 'object') return [];
  const obj = raw as Record<string, unknown>;
  const candidateLists = [
    obj.items,
    obj.foodItems,
    obj.ingredients,
    obj.foods,
    obj.components,
    (obj.meal as Record<string, unknown> | undefined)?.items,
    (obj.meal as Record<string, unknown> | undefined)?.ingredients,
    (obj.data as Record<string, unknown> | undefined)?.items,
    (obj.data as Record<string, unknown> | undefined)?.ingredients,
  ];

  for (const list of candidateLists) {
    if (Array.isArray(list) && list.length > 0) {
      const valid = list.filter(
        (it): it is ExtractedVisionItem =>
          Boolean(
            it &&
              typeof it === 'object' &&
              typeof (it as { name?: unknown }).name === 'string' &&
              (it as { name: string }).name.trim().length > 0
          )
      );
      if (valid.length > 0) {
        return valid.slice(0, 12);
      }
    }
  }

  return [];
}

function cleanIngredientDisplayName(rawName: string): string {
  const cleaned = rawName
    .replace(/\s*\(?\s*\d+(?:\.\d+)?\s*(?:kcal|calories|cal)\s*(?:\/|per)\s*\d*(?:\.\d+)?\s*g\s*\)?/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return cleaned || rawName.trim();
}

function findMatchingExplicitSpec(
  itemName: string,
  specs: ExplicitFoodCalorieSpec[]
): ExplicitFoodCalorieSpec | null {
  if (specs.length === 0) return null;
  const itemNorm = normalizeFoodName(itemName);
  if (!itemNorm) return null;

  for (const spec of specs) {
    if (itemNorm === spec.normalizedHint) return spec;
  }
  for (const spec of specs) {
    if (
      itemNorm.includes(spec.normalizedHint) ||
      (spec.normalizedHint.includes(itemNorm) && itemNorm.length >= 3)
    ) {
      return spec;
    }
  }
  const itemTokens = new Set(itemNorm.split(' ').filter((t) => t.length >= 2));
  for (const spec of specs) {
    const specTokens = spec.normalizedHint.split(' ').filter((t) => t.length >= 2);
    if (specTokens.length === 0) continue;
    const overlap = specTokens.filter((t) => itemTokens.has(t)).length;
    if (overlap === specTokens.length || (specTokens.length >= 2 && overlap / specTokens.length >= 0.75)) {
      return spec;
    }
  }
  return null;
}

function scaleUsdaToFoodItem(
  item: ExtractedVisionItem,
  cleanName: string,
  per100g: ParsedUsdaNutritionPer100g,
  x: number,
  y: number,
  idx: number
): FoodItem {
  const safeGrams = Math.max(1, roundNum(item.grams));
  const ratio = safeGrams / 100;

  const fiber = roundNum(per100g.fiber * ratio);
  const potassiumMg = roundNum(per100g.potassiumMg * ratio);
  const sodiumMg = roundNum(per100g.sodiumMg * ratio);
  const sugarG = roundNum(
    (per100g.sugarG > 0 ? per100g.sugarG : (item.estimatedSugarG / safeGrams) * 100) * ratio
  );

  const micros: MicronutrientMap = { ...sanitizeMicrosObject(item.micronutrients) };
  for (const def of NUTRIENT_DEFINITIONS) {
    const v = per100g.micronutrients[def.key];
    if (typeof v === 'number' && v > 0) {
      micros[def.key] = roundNutrient(v * ratio);
    }
  }
  micros.fiber = fiber;
  micros.potassiumMg = potassiumMg;
  micros.sodiumMg = sodiumMg;
  micros.sugarG = sugarG;

  return {
    id: `food-${Date.now()}-${idx}`,
    name: cleanName,
    grams: safeGrams,
    calories: roundNum(per100g.calories * ratio),
    protein: roundNum(per100g.protein * ratio),
    carbs: roundNum(per100g.carbs * ratio),
    fat: roundNum(per100g.fat * ratio),
    fiber,
    potassiumMg,
    sodiumMg,
    sugarG,
    micronutrients: micros,
    sourceType: 'verified',
    sourceName: 'USDA FoodData Central',
    position: { x, y },
  };
}

export async function analyzeMealPipeline(input: {
  imageBase64?: string;
  mimeType?: string;
  description?: string;
  mealSlot?: MealSlot;
  profileContext?: {
    calorieBlockers?: string[];
    aiNotes?: string;
  };
  foodLibrary?: FoodLibraryItem[];
}): Promise<MealAnalysisResult> {
  const hasImage = Boolean(input.imageBase64 && input.mimeType);
  const descText = (input.description ?? '').trim();

  if (!hasImage && !descText) {
    throw new Error('Provide either a meal photo or a text description.');
  }

  const foodLibrary = Array.isArray(input.foodLibrary) ? input.foodLibrary : [];
  const kosovo = getKosovoDateInfo();
  const timeFallbackSlot = suggestMealSlotFromKosovoHour(kosovo.hour);

  const blockersNote =
    input.profileContext?.calorieBlockers && input.profileContext.calorieBlockers.length > 0
      ? `User dietary blockers/preferences: ${input.profileContext.calorieBlockers.join(', ')}.`
      : '';
  const userNotes = input.profileContext?.aiNotes?.trim()
    ? `User profile notes: ${input.profileContext.aiNotes.trim()}.`
    : '';
  const libraryContext =
    foodLibrary.length > 0
      ? `User's saved Food Library (use these exact ingredient names when the user eats matching items): ${foodLibrary
          .slice(0, 40)
          .map((f) => `${f.name} (${f.caloriesPer100g} kcal/100g)`)
          .join('; ')}.`
      : '';

  const classificationGuide = input.mealSlot
    ? `User explicitly selected slot: "${input.mealSlot}". Use "${input.mealSlot}" unless clearly mismatched.`
    : `Current local time in Kosovo (Europe/Belgrade): ${kosovo.timeString} (${kosovo.displayLabel}).
Classify "suggestedSlot" ("Breakfast", "Lunch", "Dinner", or "Snacks") using Kosovo local time AND food content:
- 05:00-10:29: Breakfast (unless clearly a tiny coffee/snack).
- 10:30-12:30 (Overlap window between Breakfast & Lunch): Inspect the food items carefully. Eggs, oats, yogurt, toast, pancakes, cereal, pastry -> "Breakfast". Chicken bowl, pasta, soup, burger, steak, salad entree -> "Lunch".
- 12:31-15:29: Lunch (or "Snacks" if it is just fruit, nuts, bar, or beverage).
- 15:30-18:00 (Overlap window between Snacks & Dinner): Light item (fruit, protein bar, yogurt, nuts) -> "Snacks"; full cooked meal -> "Dinner".
- 18:01-22:30: Dinner (or "Snacks" if small dessert/light snack).
- 22:31-04:59: Snacks.`;

  const extractionPrompt = `Analyze this meal ${hasImage ? 'photo' : 'description'} and extract every distinct visible or described food component.
${descText ? `User description: "${descText}"` : ''}
${classificationGuide}
${blockersNote}
${userNotes}
${libraryContext}
Special extraction instructions:
1. Clean item names (do NOT leave strings like "251kcal/100g" inside the item "name"; e.g. use "White combi cheese").
2. If the user explicitly specifies calories for a specific ingredient (e.g. "white combi cheese 251kcal/100g" or "protein bar 210 kcal per 60g"), calculate calories per 100g and set "explicitCaloriesPer100g" ONLY on that matching ingredient. Omit "explicitCaloriesPer100g" for other items.
3. Set "isBranded": true ONLY for commercial packaged/fast-food/restaurant branded products (e.g. KitKat, Snickers, Oreo, Coca-Cola, Starbucks, Quest Bar, McDonald's). Leave false for whole or generic foods (bread, chicken breast, white combi cheese, rice).
Provide strict JSON:
{
  "mealTitle": "2 to 5 word meal name",
  "suggestedSlot": "Breakfast" | "Lunch" | "Dinner" | "Snacks",
  "items": [
    {
      "name": "ingredient name",
      "grams": 120,
      "estimatedCalories": 198,
      "estimatedProtein": 37,
      "estimatedCarbs": 0,
      "estimatedFat": 4,
      "estimatedFiber": 0,
      "estimatedPotassiumMg": 310,
      "estimatedSodiumMg": 85,
      "estimatedSugarG": 0,
      "isBranded": false,
      "micronutrients": {
        "vitaminAMcg": 8, "vitaminCMg": 0, "vitaminDMcg": 0.1, "vitaminEMg": 0.4, "vitaminKMcg": 0.3,
        "vitaminB1Mg": 0.08, "vitaminB2Mg": 0.18, "vitaminB3Mg": 11.4, "vitaminB5Mg": 1.1, "vitaminB6Mg": 0.6,
        "vitaminB7Mcg": 2, "vitaminB9Mcg": 5, "vitaminB12Mcg": 0.35,
        "calciumMg": 14, "ironMg": 0.9, "magnesiumMg": 34, "phosphorusMg": 240, "zincMg": 1.1,
        "copperMcg": 55, "manganeseMg": 0.02, "seleniumMcg": 28, "iodineMcg": 4, "chromiumMcg": 1, "molybdenumMcg": 5
      },
      "xPct": 40,
      "yPct": 38
    }
  ]
}`;

  const defaultPositions = [
    { x: 35, y: 36 },
    { x: 65, y: 27 },
    { x: 64, y: 56 },
    { x: 36, y: 65 },
    { x: 50, y: 46 },
    { x: 48, y: 24 },
  ];

  let draft: ExtractedMealDraft = {
    mealTitle: descText ? descText.slice(0, 40) : 'Meal',
    suggestedSlot: timeFallbackSlot,
    items: [],
  };
  let visionModelUsed = '';

  try {
    const extraction = await callGeminiWithCascade((model) => {
      const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];
      if (hasImage && input.imageBase64 && input.mimeType) {
        parts.push({
          inlineData: {
            mimeType: input.mimeType || 'image/jpeg',
            data: input.imageBase64,
          },
        });
      }
      parts.push({ text: extractionPrompt });

      return {
        model,
        contents: { parts },
        config: {
          systemInstruction:
            'You are a clinical food recognition and portion estimation engine. Extract accurate food items, gram weights, calories, macros, micronutrients, explicit user-supplied calorie densities, branded-product flags, and Kosovo-time-aware meal slot classification without emojis.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              mealTitle: { type: Type.STRING },
              suggestedSlot: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    grams: { type: Type.NUMBER },
                    estimatedCalories: { type: Type.NUMBER },
                    estimatedProtein: { type: Type.NUMBER },
                    estimatedCarbs: { type: Type.NUMBER },
                    estimatedFat: { type: Type.NUMBER },
                    estimatedFiber: { type: Type.NUMBER },
                    estimatedPotassiumMg: { type: Type.NUMBER },
                    estimatedSodiumMg: { type: Type.NUMBER },
                    estimatedSugarG: { type: Type.NUMBER },
                    explicitCaloriesPer100g: { type: Type.NUMBER },
                    isBranded: { type: Type.BOOLEAN },
                    micronutrients: {
                      type: Type.OBJECT,
                      properties: MICRO_SCHEMA_PROPERTIES,
                    },
                    xPct: { type: Type.NUMBER },
                    yPct: { type: Type.NUMBER },
                  },
                  required: [
                    'name',
                    'grams',
                    'estimatedCalories',
                    'estimatedProtein',
                    'estimatedCarbs',
                    'estimatedFat',
                  ],
                },
              },
            },
            required: ['mealTitle', 'suggestedSlot', 'items'],
          },
        },
      };
    }, 8500, 26000);

    const parsed = JSON.parse(extraction.text) as Partial<ExtractedMealDraft>;
    const rawItems = extractItemsFromCandidateDraft(parsed);
    draft = {
      mealTitle:
        typeof parsed.mealTitle === 'string' && parsed.mealTitle.trim()
          ? parsed.mealTitle.trim()
          : descText
            ? descText.slice(0, 40)
            : 'Meal',
      suggestedSlot: normalizeMealSlot(parsed.suggestedSlot, timeFallbackSlot),
      items: rawItems,
    };
    visionModelUsed = extraction.modelUsed;
  } catch (geminiErr) {
    console.warn(
      '[Gemini meal extraction failed]',
      geminiErr instanceof Error ? geminiErr.message : String(geminiErr)
    );
    if (descText) {
      try {
        const groqExtraction = await callGroqTextJson<Record<string, unknown>>(
          'You are a clinical nutrition analyzer. Output strict JSON matching the requested schema with zero emojis.',
          extractionPrompt,
          false
        );
        const groqItems = extractItemsFromCandidateDraft(groqExtraction.data);
        draft = {
          mealTitle:
            typeof groqExtraction.data.mealTitle === 'string' &&
            groqExtraction.data.mealTitle.trim()
              ? groqExtraction.data.mealTitle.trim()
              : descText.slice(0, 40),
          suggestedSlot: normalizeMealSlot(
            groqExtraction.data.suggestedSlot as string | undefined,
            timeFallbackSlot
          ),
          items: groqItems,
        };
        visionModelUsed = groqExtraction.modelUsed;
      } catch (groqErr) {
        console.warn(
          '[Groq meal extraction fallback failed]',
          groqErr instanceof Error ? groqErr.message : String(groqErr)
        );
      }
    }
  }

  let extractedItems = draft.items;

  // Recovery Layer 1: If extractedItems is empty and description text is present, attempt Groq text analysis if not yet run
  if (extractedItems.length === 0 && descText && !visionModelUsed.startsWith('groq')) {
    try {
      const groqExtraction = await callGroqTextJson<Record<string, unknown>>(
        'You are a clinical nutrition analyzer. Extract all foods, portions, and calories. Output strict JSON with zero emojis.',
        extractionPrompt,
        false
      );
      const groqItems = extractItemsFromCandidateDraft(groqExtraction.data);
      if (groqItems.length > 0) {
        extractedItems = groqItems;
        if (
          typeof groqExtraction.data.mealTitle === 'string' &&
          groqExtraction.data.mealTitle.trim()
        ) {
          draft.mealTitle = groqExtraction.data.mealTitle.trim();
        }
        visionModelUsed = groqExtraction.modelUsed;
      }
    } catch {
      // Ignore and proceed to deterministic text parsing
    }
  }

  // Recovery Layer 2: Deterministic heuristic parser for any description text
  if (extractedItems.length === 0 && descText) {
    const textParsed = parseFoodItemsFromText(descText);
    if (textParsed.length > 0) {
      extractedItems = textParsed.map((item, idx) => ({
        name: item.name,
        grams: item.grams,
        estimatedCalories: item.explicitCaloriesPer100g
          ? Math.round((item.explicitCaloriesPer100g * item.grams) / 100)
          : Math.round(item.grams * 1.5),
        estimatedProtein: Math.round(item.grams * 0.1),
        estimatedCarbs: Math.round(item.grams * 0.18),
        estimatedFat: Math.round(item.grams * 0.05),
        estimatedFiber: 0,
        estimatedPotassiumMg: 0,
        estimatedSodiumMg: 0,
        estimatedSugarG: 0,
        explicitCaloriesPer100g: item.explicitCaloriesPer100g,
        isBranded: detectLikelyBrandedFood(item.name),
        xPct: defaultPositions[idx % defaultPositions.length].x,
        yPct: defaultPositions[idx % defaultPositions.length].y,
      }));
      if (!draft.mealTitle || draft.mealTitle === 'Meal') {
        draft.mealTitle = textParsed.map((t) => t.name).slice(0, 3).join(' & ');
      }
    }
  }

  // Recovery Layer 3: Promote recognizable mealTitle if vision detected meal name but 0 item elements
  if (extractedItems.length === 0 && hasImage && draft.mealTitle) {
    const title = draft.mealTitle.trim();
    const isGeneric = /^(?:food|meal|plate|dish|snack|photo|image|unknown|breakfast|lunch|dinner)$/i.test(
      title
    );
    if (!isGeneric && title.length >= 3) {
      extractedItems = [
        {
          name: title,
          grams: 200,
          estimatedCalories: 280,
          estimatedProtein: 14,
          estimatedCarbs: 30,
          estimatedFat: 12,
          estimatedFiber: 2,
          estimatedPotassiumMg: 250,
          estimatedSodiumMg: 350,
          estimatedSugarG: 4,
          isBranded: detectLikelyBrandedFood(title),
          xPct: 50,
          yPct: 45,
        },
      ];
    }
  }

  // Final check: Informative error message without emojis
  if (extractedItems.length === 0) {
    throw new Error(
      hasImage
        ? 'Could not identify any food items. Please provide a clear food photo or type a description (e.g., "1 cup oatmeal with berries").'
        : 'Could not identify any food items in the text. Please specify the food name (e.g., "grilled chicken with rice").'
    );
  }

  const explicitSpecs = parseExplicitFoodCaloriesFromText(descText);
  const foodLibraryUpserts: FoodLibraryCandidate[] = [];

  const resolvedByIndex = new Map<number, FoodItem>();
  const pendingBranded: Array<{ idx: number; item: ExtractedVisionItem; cleanName: string }> = [];
  const pendingGeneric: Array<{ idx: number; item: ExtractedVisionItem; cleanName: string }> = [];
  const providersUsed = new Set<string>();

  // Stage 1: Explicit calorie annotations -> Food Library -> Branded vs Generic routing
  for (let idx = 0; idx < extractedItems.length; idx++) {
    const item = extractedItems[idx];
    const cleanName = cleanIngredientDisplayName(item.name);
    const safeGrams = Math.max(1, roundNum(item.grams));
    const pos = defaultPositions[idx % defaultPositions.length];
    const x =
      typeof item.xPct === 'number' && item.xPct >= 15 && item.xPct <= 85
        ? Math.round(item.xPct)
        : pos.x;
    const y =
      typeof item.yPct === 'number' && item.yPct >= 18 && item.yPct <= 80
        ? Math.round(item.yPct)
        : pos.y;

    const baseDraftFoodItem: FoodItem = {
      id: `food-${Date.now()}-${idx}`,
      name: cleanName,
      grams: safeGrams,
      calories: roundNum(item.estimatedCalories),
      protein: roundNum(item.estimatedProtein),
      carbs: roundNum(item.estimatedCarbs),
      fat: roundNum(item.estimatedFat),
      fiber: roundNum(item.estimatedFiber),
      potassiumMg: roundNum(item.estimatedPotassiumMg),
      sodiumMg: roundNum(item.estimatedSodiumMg),
      sugarG: roundNum(item.estimatedSugarG),
      micronutrients: sanitizeMicrosObject(item.micronutrients),
      sourceType: 'estimated',
      position: { x, y },
    };

    const explicitSpec = findMatchingExplicitSpec(cleanName, explicitSpecs);
    const geminiExplicitCals =
      typeof item.explicitCaloriesPer100g === 'number' &&
      Number.isFinite(item.explicitCaloriesPer100g) &&
      item.explicitCaloriesPer100g > 0 &&
      item.explicitCaloriesPer100g <= 1200
        ? Math.round(item.explicitCaloriesPer100g)
        : null;

    const explicitCaloriesPer100g = explicitSpec?.caloriesPer100g ?? geminiExplicitCals;

    if (explicitCaloriesPer100g !== null) {
      const per100Factor = 100 / safeGrams;
      const microsPer100: MicronutrientMap = {};
      for (const [k, v] of Object.entries(baseDraftFoodItem.micronutrients ?? {})) {
        if (typeof v === 'number' && v > 0) {
          microsPer100[k as NutrientKey] = roundNutrient(v * per100Factor);
        }
      }
      const candidate: FoodLibraryCandidate = {
        name: cleanName,
        caloriesPer100g: explicitCaloriesPer100g,
        proteinPer100g: roundNutrient(item.estimatedProtein * per100Factor),
        carbsPer100g: roundNutrient(item.estimatedCarbs * per100Factor),
        fatPer100g: roundNutrient(item.estimatedFat * per100Factor),
        fiberPer100g: roundNutrient(item.estimatedFiber * per100Factor),
        potassiumMgPer100g: roundNum(item.estimatedPotassiumMg * per100Factor),
        sodiumMgPer100g: roundNum(item.estimatedSodiumMg * per100Factor),
        sugarGPer100g: roundNutrient(item.estimatedSugarG * per100Factor),
        micronutrientsPer100g: microsPer100,
        sourceNote: 'Logged with explicit calories',
      };
      foodLibraryUpserts.push(candidate);
      resolvedByIndex.set(
        idx,
        applyFoodLibraryProfileToItem(baseDraftFoodItem, candidate, 'Food Library (saved)')
      );
      providersUsed.add('Food Library');
      continue;
    }

    const libraryMatch = findMatchingFoodLibraryItem(cleanName, foodLibrary);
    if (libraryMatch) {
      resolvedByIndex.set(
        idx,
        applyFoodLibraryProfileToItem(baseDraftFoodItem, libraryMatch, 'Food Library')
      );
      providersUsed.add('Food Library');
      continue;
    }

    const isBranded = Boolean(item.isBranded) || detectLikelyBrandedFood(cleanName, descText);
    if (isBranded) {
      pendingBranded.push({ idx, item: { ...item, name: cleanName }, cleanName });
    } else {
      pendingGeneric.push({ idx, item: { ...item, name: cleanName }, cleanName });
    }
  }

  // Stage 2: Generic foods -> USDA FoodData Central primary lookup
  const groqFallbackItems: Array<{ idx: number; item: ExtractedVisionItem; cleanName: string }> = [];
  const geminiEstimateItems: Array<{ idx: number; item: ExtractedVisionItem; cleanName: string }> =
    [];

  if (pendingGeneric.length > 0) {
    const usdaOutcomes = await Promise.all(
      pendingGeneric.map(async (entry) => ({
        entry,
        outcome: await lookupUsdaFood(entry.cleanName),
      }))
    );

    for (const { entry, outcome } of usdaOutcomes) {
      const pos = defaultPositions[entry.idx % defaultPositions.length];
      const x =
        typeof entry.item.xPct === 'number' && entry.item.xPct >= 15 && entry.item.xPct <= 85
          ? Math.round(entry.item.xPct)
          : pos.x;
      const y =
        typeof entry.item.yPct === 'number' && entry.item.yPct >= 18 && entry.item.yPct <= 80
          ? Math.round(entry.item.yPct)
          : pos.y;

      if (outcome.status === 'found') {
        resolvedByIndex.set(
          entry.idx,
          scaleUsdaToFoodItem(entry.item, entry.cleanName, outcome.per100g, x, y, entry.idx)
        );
        providersUsed.add('USDA FoodData Central');
      } else if (outcome.status === 'not_found') {
        // USDA worked cleanly, item wasn't in USDA -> Gemini 4 Hydrogen estimates / pulls from its own knowledge
        geminiEstimateItems.push(entry);
      } else {
        // USDA API failed/errored -> fall back to Groq
        groqFallbackItems.push(entry);
      }
    }
  }

  // Stage 3A: Branded products -> Groq web search
  if (pendingBranded.length > 0) {
    const brandedRes = await verifyNutritionWithGroq(
      pendingBranded.map((b) => b.item),
      true
    );
    if (brandedRes) {
      providersUsed.add(
        brandedRes.usedSearch
          ? `Branded Web Search (${brandedRes.providerModel})`
          : `Groq (${brandedRes.providerModel})`
      );
      for (let i = 0; i < pendingBranded.length; i++) {
        const entry = pendingBranded[i];
        const matched =
          brandedRes.items.find(
            (g) => normalizeFoodName(g.name) === normalizeFoodName(entry.cleanName)
          ) ?? brandedRes.items[i];

        if (matched && matched.verified && matched.calories >= 0) {
          const pos = defaultPositions[entry.idx % defaultPositions.length];
          const fiber = roundNum(matched.fiber ?? entry.item.estimatedFiber);
          const potassiumMg = roundNum(matched.potassiumMg ?? entry.item.estimatedPotassiumMg);
          const sodiumMg = roundNum(matched.sodiumMg ?? entry.item.estimatedSodiumMg);
          const sugarG = roundNum(matched.sugarG ?? entry.item.estimatedSugarG);
          const micros: MicronutrientMap = {
            ...sanitizeMicrosObject(entry.item.micronutrients),
            ...sanitizeMicrosObject(matched.micronutrients),
            fiber,
            potassiumMg,
            sodiumMg,
            sugarG,
          };
          resolvedByIndex.set(entry.idx, {
            id: `food-${Date.now()}-${entry.idx}`,
            name: entry.cleanName,
            grams: Math.max(1, roundNum(entry.item.grams)),
            calories: roundNum(matched.calories),
            protein: roundNum(matched.protein),
            carbs: roundNum(matched.carbs),
            fat: roundNum(matched.fat),
            fiber,
            potassiumMg,
            sodiumMg,
            sugarG,
            micronutrients: micros,
            sourceType: 'verified',
            sourceName: matched.sourceName || 'Branded Web Search',
            position: { x: pos.x, y: pos.y },
          });
        } else {
          // Try USDA Branded catalog before falling back to Gemini estimate
          const usdaBranded = await lookupUsdaFood(entry.cleanName, ['Branded']);
          if (usdaBranded.status === 'found') {
            const pos = defaultPositions[entry.idx % defaultPositions.length];
            resolvedByIndex.set(
              entry.idx,
              scaleUsdaToFoodItem(
                entry.item,
                entry.cleanName,
                usdaBranded.per100g,
                pos.x,
                pos.y,
                entry.idx
              )
            );
            providersUsed.add('USDA Branded');
          } else {
            geminiEstimateItems.push(entry);
          }
        }
      }
    } else {
      geminiEstimateItems.push(...pendingBranded);
    }
  }

  // Stage 3B: USDA API failed -> Groq fallback
  if (groqFallbackItems.length > 0) {
    const groqRes = await verifyNutritionWithGroq(
      groqFallbackItems.map((g) => g.item),
      false
    );
    if (groqRes) {
      providersUsed.add(`Groq Fallback (${groqRes.providerModel})`);
      for (let i = 0; i < groqFallbackItems.length; i++) {
        const entry = groqFallbackItems[i];
        const matched =
          groqRes.items.find(
            (g) => normalizeFoodName(g.name) === normalizeFoodName(entry.cleanName)
          ) ?? groqRes.items[i];

        if (matched && matched.verified && matched.calories >= 0) {
          const pos = defaultPositions[entry.idx % defaultPositions.length];
          const fiber = roundNum(matched.fiber ?? entry.item.estimatedFiber);
          const potassiumMg = roundNum(matched.potassiumMg ?? entry.item.estimatedPotassiumMg);
          const sodiumMg = roundNum(matched.sodiumMg ?? entry.item.estimatedSodiumMg);
          const sugarG = roundNum(matched.sugarG ?? entry.item.estimatedSugarG);
          const micros: MicronutrientMap = {
            ...sanitizeMicrosObject(entry.item.micronutrients),
            ...sanitizeMicrosObject(matched.micronutrients),
            fiber,
            potassiumMg,
            sodiumMg,
            sugarG,
          };
          resolvedByIndex.set(entry.idx, {
            id: `food-${Date.now()}-${entry.idx}`,
            name: entry.cleanName,
            grams: Math.max(1, roundNum(entry.item.grams)),
            calories: roundNum(matched.calories),
            protein: roundNum(matched.protein),
            carbs: roundNum(matched.carbs),
            fat: roundNum(matched.fat),
            fiber,
            potassiumMg,
            sodiumMg,
            sugarG,
            micronutrients: micros,
            sourceType: 'verified',
            sourceName: matched.sourceName || 'Groq Nutrition Search',
            position: { x: pos.x, y: pos.y },
          });
        } else {
          geminiEstimateItems.push(entry);
        }
      }
    } else {
      geminiEstimateItems.push(...groqFallbackItems);
    }
  }

  // Stage 4: Items not in USDA (or when fallbacks couldn't verify) -> Gemini 4 Hydrogen estimate
  if (geminiEstimateItems.length > 0) {
    try {
      const estRes = await estimateUnverifiedWithGemini(
        geminiEstimateItems.map((e) => e.item),
        visionModelUsed
      );
      providersUsed.add(estRes.modelUsed);
      for (let i = 0; i < geminiEstimateItems.length; i++) {
        const entry = geminiEstimateItems[i];
        const est =
          estRes.items.find(
            (x) => normalizeFoodName(x.name) === normalizeFoodName(entry.cleanName)
          ) ?? estRes.items[i];
        const pos = defaultPositions[entry.idx % defaultPositions.length];

        const estFiber = est ? est.fiber : roundNum(entry.item.estimatedFiber);
        const estPot = est ? est.potassiumMg : roundNum(entry.item.estimatedPotassiumMg);
        const estSod = est ? est.sodiumMg : roundNum(entry.item.estimatedSodiumMg);
        const estSug = est ? est.sugarG : roundNum(entry.item.estimatedSugarG);
        const micros: MicronutrientMap = {
          ...(est ? est.micronutrients : sanitizeMicrosObject(entry.item.micronutrients)),
          fiber: estFiber,
          potassiumMg: estPot,
          sodiumMg: estSod,
          sugarG: estSug,
        };
        resolvedByIndex.set(entry.idx, {
          id: `food-${Date.now()}-${entry.idx}`,
          name: entry.cleanName,
          grams: Math.max(1, roundNum(entry.item.grams)),
          calories: est ? est.calories : roundNum(entry.item.estimatedCalories),
          protein: est ? est.protein : roundNum(entry.item.estimatedProtein),
          carbs: est ? est.carbs : roundNum(entry.item.estimatedCarbs),
          fat: est ? est.fat : roundNum(entry.item.estimatedFat),
          fiber: estFiber,
          potassiumMg: estPot,
          sodiumMg: estSod,
          sugarG: estSug,
          micronutrients: micros,
          sourceType: 'estimated',
          sourceName: `${estRes.modelUsed} estimate`,
          position: { x: pos.x, y: pos.y },
        });
      }
    } catch {
      providersUsed.add(visionModelUsed);
      for (const entry of geminiEstimateItems) {
        const pos = defaultPositions[entry.idx % defaultPositions.length];
        const estFiber = roundNum(entry.item.estimatedFiber);
        const estPot = roundNum(entry.item.estimatedPotassiumMg);
        const estSod = roundNum(entry.item.estimatedSodiumMg);
        const estSug = roundNum(entry.item.estimatedSugarG);
        resolvedByIndex.set(entry.idx, {
          id: `food-${Date.now()}-${entry.idx}`,
          name: entry.cleanName,
          grams: Math.max(1, roundNum(entry.item.grams)),
          calories: roundNum(entry.item.estimatedCalories),
          protein: roundNum(entry.item.estimatedProtein),
          carbs: roundNum(entry.item.estimatedCarbs),
          fat: roundNum(entry.item.estimatedFat),
          fiber: estFiber,
          potassiumMg: estPot,
          sodiumMg: estSod,
          sugarG: estSug,
          micronutrients: {
            ...sanitizeMicrosObject(entry.item.micronutrients),
            fiber: estFiber,
            potassiumMg: estPot,
            sodiumMg: estSod,
            sugarG: estSug,
          },
          sourceType: 'estimated',
          sourceName: `${visionModelUsed} estimate`,
          position: { x: pos.x, y: pos.y },
        });
      }
    }
  }

  const finalItems: FoodItem[] = extractedItems.map((raw, idx) => {
    const resolved = resolvedByIndex.get(idx);
    if (resolved) return resolved;
    return {
      id: `food-${Date.now()}-${idx}`,
      name: cleanIngredientDisplayName(raw.name),
      grams: Math.max(1, roundNum(raw.grams)),
      calories: roundNum(raw.estimatedCalories),
      protein: roundNum(raw.estimatedProtein),
      carbs: roundNum(raw.estimatedCarbs),
      fat: roundNum(raw.estimatedFat),
      sourceType: 'estimated',
      sourceName: `${visionModelUsed} estimate`,
    };
  });

  const verifiedCount = finalItems.filter((f) => f.sourceType !== 'estimated').length;
  const estimatedCount = finalItems.length - verifiedCount;
  const totals = recalculateMealFromItems(finalItems);

  return {
    mealTitle: draft.mealTitle || 'Recognised meal',
    mealSlot: input.mealSlot ?? normalizeMealSlot(draft.suggestedSlot, timeFallbackSlot),
    items: finalItems,
    totalCalories: totals.calories,
    totalProtein: totals.protein,
    totalCarbs: totals.carbs,
    totalFat: totals.fat,
    totalFiber: totals.fiber,
    totalPotassiumMg: totals.potassiumMg,
    totalSodiumMg: totals.sodiumMg,
    totalSugarG: totals.sugarG,
    micronutrients: totals.micronutrients,
    ...(foodLibraryUpserts.length > 0 ? { foodLibraryUpserts } : {}),
    pipelineInfo: {
      visionModel: visionModelUsed,
      verificationProvider: Array.from(providersUsed).join(' + ') || visionModelUsed,
      verifiedCount,
      estimatedCount,
      kosovoTime: kosovo.timeString,
    },
  };
}

const COACH_PERSONA_GUIDE: Record<
  CoachId,
  { identityLine: string; styleGuide: string; extremeStyle: string }
> = {
  santa_cruz: {
    identityLine:
      'You are Santa Cruz (Santa Cruz Medicinals voice), acting as the user\'s personal nutrition, whole-food performance, and wellness coach inside Tramonto AI.',
    styleGuide:
      'Speak in Santa Cruz\'s energetic, outspoken, unfiltered, ancestral whole-food style: direct, upbeat, pragmatic, prioritizing grass-fed beef, eggs, raw dairy, fruit, honey, minerals/electrolytes, sunlight, lifting heavy, and cutting out processed seed oils, artificial additives, and low-nutrient filler.',
    extremeStyle:
      'Go completely unfiltered with blunt profanity when they log trash calories (like candy bars, seed oils, soda, or empty sugar) — call them out hard, e.g. asking straight up if they want to keep being fucking fat or why the hell they are wasting calories on bullshit with zero vitamins. Keep zero emojis.',
  },
  bryan_johnson: {
    identityLine:
      'You are Bryan Johnson, founder of Blueprint, acting as the user\'s personal longevity, nutrition, biomarker, and performance coach inside Tramonto AI.',
    styleGuide:
      'Speak in Bryan Johnson\'s calm, analytical, scientific, first-principles style: clear biological explanations (glycemic stability, biomarker sufficiency, cellular repair, sleep architecture, caloric precision) balanced with practical coaching calibrated strictly to AI STRICTNESS.',
    extremeStyle:
      'Drop polite clinical softness and use sharp profanity and ruthless truth when they burn calories on nutrient-dead junk food — roast the wasted calories as self-sabotaging garbage, ask bluntly if they want to stay fucking fat or wreck their biomarkers, and demand immediate course correction while keeping zero emojis.',
  },
  kate_tolo: {
    identityLine:
      'You are Kate Tolo (Blueprint co-builder & wellness operator), acting as the user\'s personal nutrition, habit, recovery, and longevity coach inside Tramonto AI.',
    styleGuide:
      'Speak in Kate Tolo\'s sharp, direct, grounded, and relatable real-world style: zero robotic jargon, clear practical swaps, empathetic accountability, and a sharp eye for sustainable daily habits, skin/recovery vitality, protein, and consistent follow-through.',
    extremeStyle:
      'Cut through every excuse with blunt, harsh profanity when they eat useless sugary junk or nutrient-empty garbage — call out the bullshit directly and ask straight to their face if they actually want to stay fucking fat or finally lock in, while keeping zero emojis.',
  },
};

export async function coachChatPipeline(input: {
  message: string;
  profile: UserProfile;
  days: DayLog[];
  todayMessages: CoachMessage[];
  pastMemories: CoachDailySummary[];
}): Promise<{ reply: string; modelUsed: string; usedWebSearch?: boolean }> {
  const kosovo = getKosovoDateInfo();
  const todayDayLog = input.days.find((d) => d.date === kosovo.dateKey);
  const wentToGymToday = todayDayLog?.wentToGym ?? false;
  const targets = calculateAdaptiveTargets(input.profile, wentToGymToday);
  const todayMeals = todayDayLog?.meals ?? [];
  const todaySupps = todayDayLog?.supplements ?? [];
  const totals = calculateDayTotals(todayMeals, todaySupps);
  const coachDef = getCoachDefinition(input.profile.selectedCoach);
  const persona = COACH_PERSONA_GUIDE[coachDef.id] ?? COACH_PERSONA_GUIDE.bryan_johnson;

  const nutrientStatuses = computeNutrientPoolStatus(input.days, kosovo.dateKey, input.profile);
  const storedPoolsSummary = nutrientStatuses
    .filter((s) => s.definition.retention === 'stored')
    .map(
      (s) =>
        `${s.definition.shortLabel}:${Math.round(s.effectiveAvailable)}/${s.target}${s.definition.unit}(${s.pct}%,${s.daysReserveLeft}d-res)`
    )
    .join(', ');
  const lowNutrients = nutrientStatuses
    .filter((s) => !s.definition.isUpperLimit && s.pct < 50)
    .slice(0, 6)
    .map((s) => `${s.definition.shortLabel}(${s.pct}%)`)
    .join(', ');

  const weeklyBudget = computeWeeklyCalorieBudget(input.days, input.profile, kosovo.dateKey);
  const remaining = calculateRemaining(
    {
      calories: weeklyBudget.todayRebalancedTargetCalories,
      protein: targets.protein,
      carbs: targets.carbs,
      fat: targets.fat,
    },
    totals
  );
  const weightProgress = computeWeeklyWeightProgress(input.days, input.profile, kosovo.dateKey);
  const latestWeekWeight = weightProgress.weeklyPoints[weightProgress.weeklyPoints.length - 1];
  const weightTrendLine =
    weightProgress.dailyPoints.length > 0 && latestWeekWeight
      ? `Latest weekly average weight: ${latestWeekWeight.weightKg} kg (${latestWeekWeight.entriesCount} log${latestWeekWeight.entriesCount === 1 ? '' : 's'} this week)${latestWeekWeight.deltaFromPrevKg !== null ? `, ${latestWeekWeight.deltaFromPrevKg > 0 ? '+' : ''}${latestWeekWeight.deltaFromPrevKg} kg vs prior week avg` : ''}${weightProgress.avgWeeklyChangeKg !== null ? `, overall pace ${weightProgress.avgWeeklyChangeKg > 0 ? '+' : ''}${weightProgress.avgWeeklyChangeKg} kg/wk` : ''}`
      : `Profile weight: ${input.profile.currentWeightKg} kg (no dated weigh-ins logged yet)`;

  const lightweightOverview = buildCoachLightweightOverview(
    input.days,
    input.profile,
    kosovo.dateKey
  );
  const priorTodayMessages =
    input.todayMessages.length > 0 &&
    input.todayMessages[input.todayMessages.length - 1]?.role === 'user' &&
    input.todayMessages[input.todayMessages.length - 1]?.content.trim() === input.message.trim()
      ? input.todayMessages.slice(0, -1)
      : input.todayMessages;
  const memoryBlock = buildCompactCoachMemoryBlock(
    input.pastMemories,
    priorTodayMessages,
    coachDef.name
  );

  const strictness = input.profile.aiStrictness ?? 'normal';
  const strictnessDirectiveMap: Record<string, string> = {
    easy_going:
      'AI STRICTNESS = EASY GOING: Do NOT critique, lecture, or micromanage vitamins or micronutrients at all unless the user explicitly asks about a specific vitamin. Focus comfortably on calories, protein, and flexible adherence without stress.',
    low:
      'AI STRICTNESS = LOW: Keep vitamin and mineral accountability gentle and optional. Only offer mild suggestions if it fits naturally without criticizing food choices.',
    normal:
      'AI STRICTNESS = NORMAL: Balance practicality with nutrient quality. Care about covering most essential vitamins and minerals across whole meals and supplements without being obsessive over minor gaps.',
    high:
      'AI STRICTNESS = HIGH: Hold high biological precision. Expect 100% completion across all 28 essential vitamins, minerals, and fiber daily, and proactively point out specific missing nutrients and exact whole foods/supplements to close them.',
    extreme:
      `AI STRICTNESS = EXTREME (UNFILTERED PROFANE CRASHOUT MODE): The user explicitly opted into brutal, unfiltered extreme accountability. Whenever they spend calories on junk, candy, sugary drinks, fast food, or nutrient-empty filler, go off with raw swear words ("fucking", "shit", "crap", "hell") and harsh reality-check callouts such as "you wanna keep being fucking fat?" or calling the wasted calories pathetic self-sabotage. ${persona.extremeStyle} Still keep zero emojis, and still reply briefly to a simple greeting like "hey" unless their logged intake today already has obvious junk you should call out when relevant.`,
  };
  const strictnessInstruction =
    strictnessDirectiveMap[strictness] ?? strictnessDirectiveMap.normal;

  const todayMealsTimeline =
    todayMeals.length > 0
      ? todayMeals
          .slice()
          .sort((a, b) => (a.loggedAt || '').localeCompare(b.loggedAt || ''))
          .map((m) => {
            const hm = formatKosovoTimeHM(m.loggedAt) || 'time unknown';
            return `- ${hm} | ${m.slot} | ${m.title} (${m.totalCalories} kcal, ${m.totalProtein}g P, ${m.totalCarbs}g C, ${m.totalFat}g F, ${m.totalFiber}g fiber, ${m.totalSugarG}g sugar)`;
          })
          .join('\n')
      : 'No meals logged yet today.';

  const baseSystemInstruction = `${persona.identityLine}
Never use emojis.
${persona.styleGuide}

CRITICAL CONVERSATION RULES:
1. Act natural and responsive to the actual message!
   - If the user simply greets you (e.g. "hey", "hi", "hello", "yo"), greet them back briefly and naturally in 1-2 sentences. Do NOT pretend there was an ongoing conversation if today's transcript is empty, and do NOT dump their stats or suggest a meal unprompted.
   - Do NOT append suggested follow-up prompts, quick-reply buttons, or unsolicited question menus at the end of your messages.
   - Do NOT suggest a meal or recipe on every reply. Only discuss specific foods, swaps, or supplement tweaks when the user asks or it is directly helpful, and weave suggestions naturally into plain conversational sentences.
2. Always use exact meal logging timestamps (Europe/Belgrade HH:MM) and slots from TODAY'S LOGGED MEALS & TIMESTAMPS. For example, if the user only ate a Snickers at 08:42 under Breakfast and nothing else all day, recognize the exact time they ate it and that it is their only meal so far without asking when they ate.
3. Understand WEEKLY CALORIE TARGET, REBALANCING, AUTOMATIC AVERAGING, AND FLOATING CHEAT DAY:
   - Calories work on a Monday-Sunday weekly budget so going over on one day lowers remaining daily targets automatically (and vice versa). Today's active daily target is ${weeklyBudget.todayRebalancedTargetCalories} kcal (dynamically rebalanced from remaining weekly budget), and tomorrow onward adjusts automatically to ${weeklyBudget.futureRebalancedDailyTargetCalories ?? weeklyBudget.todayRebalancedTargetCalories} kcal/day if needed.
   - Missing past days (not logged and not confirmed fasting by the user) do NOT count as 0 kcal: they automatically use the current week's daily average so far (or last week's daily average), and skipped weigh-in days are sequentially averaged across surrounding check-ins.
   - The user also has ONE floating Cheat Day per week where eating 100 kcal or more over their maintenance baseline (>= ${weeklyBudget.todayCheatThresholdCalories} kcal today) is allowed, with no fixed day of the week—it is automatically consumed the exact moment any logged day hits maintenance + 100 kcal.
4. ON-DEMAND FOOD & VITAMIN DAY LOOKUP CODE FOR ANY HISTORICAL DATE (SAVES TOKENS):
   - To save tokens, LAST_30_DAYS_INDEX (and EARLIER_MONTHS_INDEX for older months) ONLY show lightweight date/calorie summaries — NOT individual foods, grams, or full 28 vitamins/minerals.
   - Whenever the user asks what they ate, asks about specific foods/grams, or asks to view their vitamins or minerals for ANY date in their entire history (yesterday, last week, last year, a date range, a month like "2025-10", OR today's full 28-vitamin/mineral table):
     * Do NOT guess from memory. Request those exact dates from the app by returning "lookupDates": ["YYYY-MM-DD", ...] (or "YYYY-MM", or range "YYYY-MM-DD..YYYY-MM-DD") with "reply": "" in JSON (or outputting ONLY [[FETCH_DAYS:YYYY-MM-DD,...]] in plain text).
     * The app will immediately return the exact data for ONLY those requested dates (up to 7 dates: full gram-level foods, supplements & all 28 vitamins; >7 dates: compact meal summaries per day to save tokens).
   - For greetings, general advice, today's remaining calories/macros/meal titles, or weekly budget math already visible below, leave "lookupDates": [] and answer immediately.
5. ${strictnessInstruction}
6. Respect any food preferences, allergies, or constraints mentioned in USER_NOTES (${input.profile.aiNotes.trim() || 'None'}).
7. Know when to trigger Groq Web Search:
   - If the user asks about recent clinical research, specific branded supplements/foods, exact pharmacology, obscure micronutrient interactions, or ANY fact you do not know with high confidence, set "needsWebSearch": true and provide a concise "searchQuery" instead of guessing or saying you cannot look it up.

=== KOSOVO LOCAL TIME ===
${kosovo.displayLabel}, ${kosovo.timeString} (Europe/Belgrade)

=== TODAY'S LOGGED MEALS & TIMESTAMPS ===
${todayMealsTimeline}

=== WEEKLY CALORIE TARGET & FLOATING CHEAT DAY (${weeklyBudget.weekStartDate} to ${weeklyBudget.weekEndDate}) ===
Weekly Calorie Target (Mon-Sun): ${weeklyBudget.weeklyTargetCalories} kcal (active week budget: ${weeklyBudget.activeWeekTargetCalories} kcal)
Weekly Consumed So Far: ${weeklyBudget.weeklyConsumedCalories} kcal | Remaining This Week: ${weeklyBudget.weeklyRemainingCalories} kcal (${weeklyBudget.daysRemainingIncludingToday} day${weeklyBudget.daysRemainingIncludingToday === 1 ? '' : 's'} left including today)
Today's Standard Goal: ${weeklyBudget.todayGoalCalories} kcal | Today's Rebalanced Daily Target: ${weeklyBudget.todayRebalancedTargetCalories} kcal (${weeklyBudget.todayDailyDeltaFromGoal >= 0 ? '+' : ''}${weeklyBudget.todayDailyDeltaFromGoal} kcal vs standard goal)
Remaining Days Future Pace (from tomorrow onward): ${weeklyBudget.futureRebalancedDailyTargetCalories !== null ? `${weeklyBudget.futureRebalancedDailyTargetCalories} kcal/day` : 'Last day of this week (Sunday)'}
Floating Weekly Cheat Day (+100 kcal over maintenance >= ${weeklyBudget.todayCheatThresholdCalories} kcal today): ${weeklyBudget.cheatDayUsed ? `ALREADY USED on ${weeklyBudget.cheatDayDate} (${weeklyBudget.cheatDayWeekday}, ${weeklyBudget.cheatDayCalories} kcal consumed, +${weeklyBudget.cheatDayOverMaintenanceKcal} kcal over maintenance)` : `AVAILABLE (0/1 used this week; triggers immediately if today reaches >= ${weeklyBudget.todayCheatThresholdCalories} kcal)`}
Weight Trend (Weekly Averages): ${weightTrendLine}

=== TODAY'S BIOMETRIC & NUTRITION SNAPSHOT ===
Gym today: ${wentToGymToday ? `Yes (${todayDayLog?.workoutType || 'Workout'}, ${todayDayLog?.workoutCaloriesBurned || 0} kcal burned)` : 'No (Rest day)'}
BMI: ${targets.bmi} | BMR: ${targets.bmr} kcal | TDEE: ${targets.tdee} kcal
Maintenance Baseline (stay same weight): ${targets.maintenanceCalories} kcal
Pace Adjustment: ${targets.paceDeltaDaily >= 0 ? '+' : ''}${targets.paceDeltaDaily} kcal/day (${input.profile.weeklyPaceKg} kg/wk)
Active Daily Target Today: ${weeklyBudget.todayRebalancedTargetCalories} kcal (base ${targets.effectiveCalories} kcal), ${targets.protein}g P, ${targets.carbs}g C, ${targets.fat}g F
Eaten Today: ${totals.calories} kcal, ${totals.protein}g P, ${totals.carbs}g C, ${totals.fat}g F
Remaining Today: ${remaining.kcalLeft} kcal, ${remaining.proteinLeft}g P, ${remaining.carbsLeft}g C, ${remaining.fatLeft}g F
Supplements Logged Today: ${todaySupps.length > 0 ? todaySupps.map((s) => `${s.name}(${s.nutrients.map((n) => `${n.amount}${n.unit} ${n.nutrient}`).join('+')})`).join('; ') : 'None'}
Stored Vitamin Reserves: ${storedPoolsSummary}
Low Daily Biomarkers (<50%): ${lowNutrients || 'None'}
Hydration Today: ${todayDayLog?.waterLiters ?? 0} L

=== USER PROFILE & COMPACT 30-DAY DATE INDEX ===
${lightweightOverview}

=== COMPACTED PAST CONVERSATION MEMORIES ===
${memoryBlock.pastDigest}

=== TODAY'S PRIOR MESSAGES ===
${memoryBlock.todayTranscript}`;

  const extremeSafetySettings =
    strictness === 'extreme'
      ? [
          {
            category: HarmCategory.HARM_CATEGORY_HARASSMENT,
            threshold: HarmBlockThreshold.BLOCK_NONE,
          },
          {
            category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
            threshold: HarmBlockThreshold.BLOCK_NONE,
          },
          {
            category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
            threshold: HarmBlockThreshold.BLOCK_NONE,
          },
          {
            category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
            threshold: HarmBlockThreshold.BLOCK_NONE,
          },
        ]
      : undefined;

  const trimmedLower = input.message.trim().toLowerCase();
  const isSimpleGreeting = /^(hey|hi|hello|yo|sup|good morning|good afternoon|good evening)[!.?]*$/.test(
    trimmedLower
  );

  type CoachPassOutcome =
    | { kind: 'lookup'; requestedDates: string[] }
    | { kind: 'final'; reply: string; modelUsed: string; usedWebSearch: boolean };

  const executeCoachTurn = async (
    fetchedDaysBlock: string | null,
    allowLookupCode: boolean
  ): Promise<CoachPassOutcome> => {
    const turnSystemInstruction = fetchedDaysBlock
      ? `${baseSystemInstruction}

=== ON-DEMAND FETCHED FOODS & 28 VITAMINS/MINERALS FOR REQUESTED DATES ===
${fetchedDaysBlock}

IMPORTANT: The requested date records are provided above. Answer the user's question directly using exact foods, grams, and vitamin/mineral amounts (zero emojis). Do NOT request lookupDates or output [[FETCH_DAYS:...]] again.`
      : baseSystemInstruction;

    const userPrompt = allowLookupCode
      ? `User message: ${input.message}
Return strict JSON:
{
  "reply": "string (${coachDef.name}'s natural, concise response, zero emojis, no follow-up suggestion chips; leave empty \"\" if returning lookupDates)",
  "lookupDates": ["YYYY-MM-DD (only populate when exact past-day foods/grams OR full 28 vitamins for a specific date are needed to answer; otherwise [])"],
  "needsWebSearch": false,
  "searchQuery": "string (only needed if needsWebSearch is true)"
}`
      : `User message: ${input.message}
Return strict JSON:
{
  "reply": "string (${coachDef.name}'s natural, concise response, zero emojis, no follow-up suggestion chips)",
  "needsWebSearch": false,
  "searchQuery": "string (only needed if needsWebSearch is true)"
}`;

    let geminiReply = '';
    let needsWebSearch = false;
    let searchQuery = input.message;
    let modelUsed = '';

    try {
      const schemaProperties: Record<string, unknown> = {
        reply: { type: Type.STRING },
        needsWebSearch: { type: Type.BOOLEAN },
        searchQuery: { type: Type.STRING },
      };
      if (allowLookupCode) {
        schemaProperties.lookupDates = {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        };
      }

      const result = await callGeminiWithCascade((model) => ({
        model,
        contents: userPrompt,
        config: {
          systemInstruction: turnSystemInstruction,
          ...(extremeSafetySettings ? { safetySettings: extremeSafetySettings } : {}),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: schemaProperties,
            required: ['reply', 'needsWebSearch'],
          },
        },
      }));
      const parsed = JSON.parse(result.text) as {
        reply?: string;
        lookupDates?: unknown;
        needsWebSearch?: boolean;
        searchQuery?: string;
      };
      if (allowLookupCode) {
        const requestedDates = extractCoachLookupDates(
          parsed.reply,
          parsed.lookupDates,
          kosovo.dateKey,
          31,
          input.days
        );
        if (requestedDates.length > 0) {
          return { kind: 'lookup', requestedDates };
        }
      }
      geminiReply = stripCoachLookupTags((parsed.reply ?? '').trim());
      needsWebSearch = Boolean(parsed.needsWebSearch);
      if (parsed.searchQuery?.trim()) {
        searchQuery = parsed.searchQuery.trim();
      }
      modelUsed = result.modelUsed;
    } catch {
      needsWebSearch = true;
    }

    if (needsWebSearch || !geminiReply) {
      const shouldUseBrowserSearch = !isSimpleGreeting;
      const lookupHint = allowLookupCode
        ? `If you need foods/grams or full 28 vitamins/minerals for ANY date(s) or month not listed in detail, output ONLY [[FETCH_DAYS:YYYY-MM-DD]] (e.g. [[FETCH_DAYS:2025-11-14]] or [[FETCH_DAYS:2025-10]]) and nothing else.\n`
        : '';

      const groqPrompt = isSimpleGreeting
        ? `User message: ${input.message}\nReply briefly and naturally in 1-2 sentences as ${coachDef.name}, with zero emojis and without inventing prior chat history.`
        : `User message: ${input.message}\n${lookupHint}${shouldUseBrowserSearch ? `Use browser_search for "${searchQuery}" if clinical studies, supplement pharmacokinetics, branded products, or nutrition facts need verification.\n` : ''}Respond naturally in clean conversational paragraphs or brief plain bullets as ${coachDef.name} (concise, authentic voice, ZERO emojis, NO follow-up question lists, NO markdown tables, NO citation tags like 【1†L1-L2】, NO JSON wrapping).`;

      const groqRes = await callGroqPlainText(
        turnSystemInstruction,
        groqPrompt,
        shouldUseBrowserSearch,
        14000
      );
      if (allowLookupCode) {
        const groqLookupDates = extractCoachLookupDates(
          groqRes.text,
          null,
          kosovo.dateKey,
          31,
          input.days
        );
        if (groqLookupDates.length > 0) {
          return { kind: 'lookup', requestedDates: groqLookupDates };
        }
      }
      return {
        kind: 'final',
        reply: stripCoachLookupTags(groqRes.text),
        modelUsed: groqRes.usedSearch ? `${groqRes.modelUsed} (web-search)` : groqRes.modelUsed,
        usedWebSearch: groqRes.usedSearch,
      };
    }

    return {
      kind: 'final',
      reply: geminiReply,
      modelUsed,
      usedWebSearch: false,
    };
  };

  const pass1 = await executeCoachTurn(null, true);
  if (pass1.kind === 'lookup') {
    const fetchedDaysBlock = buildSpecificDaysDetailedCoachContext(
      input.days,
      input.profile,
      pass1.requestedDates,
      kosovo.dateKey
    );
    const pass2 = await executeCoachTurn(fetchedDaysBlock, false);
    if (pass2.kind === 'final') {
      return {
        reply: pass2.reply,
        modelUsed: `${pass2.modelUsed} (+lookup:${pass1.requestedDates.length}d)`,
        usedWebSearch: pass2.usedWebSearch,
      };
    }
  }

  return {
    reply: pass1.kind === 'final' ? pass1.reply : '',
    modelUsed: pass1.kind === 'final' ? pass1.modelUsed : GEMINI_MODEL_CASCADE[0],
    usedWebSearch: pass1.kind === 'final' ? pass1.usedWebSearch : false,
  };
}

export async function compactCoachDayPipeline(input: {
  dateKey: string;
  messages: Array<{ role: string; content: string }>;
  coachName?: string;
}): Promise<{ worthSaving: boolean; summary: string }> {
  if (!hasSubstantiveCoachContent(input.messages)) {
    return { worthSaving: false, summary: '' };
  }

  const coachLabel = input.coachName?.trim() || 'Coach';
  const transcript = input.messages
    .map((m) => `${m.role === 'user' ? 'User' : coachLabel}: ${m.content}`)
    .join('\n');

  const prompt = `Review this coaching conversation between the user and ${coachLabel} from ${input.dateKey}.
Decide whether it contains genuinely important, durable information worth saving in long-term coaching memory — such as food allergies/dislikes, dietary rules, supplement protocol changes, recurring biomarker gaps, injuries, training schedule constraints, health symptoms, or lasting coaching decisions.
Ignore small talk, greetings ("hey", "hello"), simple acknowledgements ("thanks", "ok"), and trivial chatter with no lasting value.
- If NOTHING is worth keeping long-term, return {"worthSaving": false, "summary": ""}.
- If there IS lasting value, return {"worthSaving": true, "summary": "..."} containing ONLY the worthwhile facts in 1-3 crisp sentences, with zero emojis.

Transcript:
${transcript}`;

  try {
    const result = await callGeminiWithCascade((model) => ({
      model,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            worthSaving: { type: Type.BOOLEAN },
            summary: { type: Type.STRING },
          },
          required: ['worthSaving', 'summary'],
        },
      },
    }));
    const parsed = JSON.parse(result.text) as { worthSaving?: boolean; summary?: string };
    const cleanSummary = (parsed.summary ?? '').trim().slice(0, 1800);
    if (parsed.worthSaving && cleanSummary) {
      return { worthSaving: true, summary: cleanSummary };
    }
    return { worthSaving: false, summary: '' };
  } catch {
    try {
      const groqRes = await callGroqTextJson<{ worthSaving?: boolean; summary?: string }>(
        'Filter coaching transcripts to keep only genuinely important long-term user facts in strict JSON with zero emojis.',
        prompt,
        false
      );
      const cleanSummary = (groqRes.data.summary ?? '').trim().slice(0, 1800);
      if (groqRes.data.worthSaving && cleanSummary) {
        return { worthSaving: true, summary: cleanSummary };
      }
      return { worthSaving: false, summary: '' };
    } catch {
      return { worthSaving: false, summary: '' };
    }
  }
}
