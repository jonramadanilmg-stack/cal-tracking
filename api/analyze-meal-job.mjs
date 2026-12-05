// src/utils/coaches.ts
var COACHES = [
  {
    id: "santa_cruz",
    name: "Santa Cruz",
    roleLabel: "Whole-Food & Performance Coach",
    tagline: "Unfiltered ancestral nutrition, single-ingredient fuel, sunlight, and daily intensity.",
    description: "High-energy, straight-talking, and obsessed with real ingredients. Pushes steaks, eggs, raw dairy, honey, electrolytes, heavy lifts, and calling out processed seed oils or filler calories.",
    imagePath: "/assets/aistudio/santa-cruz_4023c97b.png",
    highlights: [
      "Prioritizes single-ingredient whole foods and protein density",
      "Vocal about avoiding seed oils and artificial fillers",
      "Upbeat, bold, zero-fluff practical accountability"
    ],
    strictnessPreview: {
      easy_going: "Keeps it relaxed on vitamins as long as you eat real protein, lift hard, and stay within calories.",
      low: "Suggests simple upgrades like eggs, beef, or mineral salt when it makes sense.",
      normal: "Pushes nutrient-rich whole foods and mineral balance while giving you room for real life.",
      high: "Expects clean ingredient sourcing and full daily vitamin and electrolyte sufficiency.",
      extreme: "Goes all-out on calling out empty processed calories, seed oils, or wasted fuel with intense candor."
    }
  },
  {
    id: "bryan_johnson",
    name: "Bryan Johnson",
    roleLabel: "Longevity & Biomarker Coach",
    tagline: "Precision measurement, cellular repair rates, glycemic stability, and protocol discipline.",
    description: "Calm, measured, and purely systems-driven. Evaluates meals, supplements, and training through quantified biology, micronutrient sufficiency, and biological age deceleration.",
    imagePath: "/assets/aistudio/Bryan-johnson_21f0fa1d.png",
    highlights: [
      "First-principles biomarker and micronutrient optimization",
      "Tracks stored fat-soluble reserves vs daily physiological clearance",
      "Clinical, data-led feedback calibrated to your metrics"
    ],
    strictnessPreview: {
      easy_going: "Tracks caloric balance and protein targets without micro-critiquing vitamin gaps.",
      low: "Notes occasional micronutrient opportunities gently in plain protocol terms.",
      normal: "Prioritizes steady vitamin coverage, fiber intake, and structured nutrient timing.",
      high: "Demands 100% completion across all 28 essential vitamins, minerals, and fiber targets.",
      extreme: "Flags any empty or refined calories immediately as measurable cellular sabotage."
    }
  },
  {
    id: "kate_tolo",
    name: "Kate Tolo",
    roleLabel: "Habit & Sustainable Protocol Coach",
    tagline: "Sharp, relatable execution that turns longevity science into habits you actually keep.",
    description: "Grounded, direct, and culturally attuned. Strips away robotic dogma to focus on sustainable eating habits, smart swaps, glowing recovery, and consistent follow-through.",
    imagePath: "/assets/aistudio/kate-tolo_1413bbdc.png",
    highlights: [
      "Practical meal swaps designed for busy real-world schedules",
      "Direct, honest, motivating tone without sterile jargon",
      "Balances nutritional precision with long-term consistency"
    ],
    strictnessPreview: {
      easy_going: "Focuses on realistic daily consistency, mood, and calories without stressing vitamins.",
      low: "Drops smart, easy food tweaks when meals feel light on greens or minerals.",
      normal: "Keeps you hitting most daily micronutrients through thoughtful, enjoyable everyday meals.",
      high: "Holds you accountable to complete daily micronutrient and fiber goals cleanly.",
      extreme: "Calls out wasted calories on nutrient-dead snacks sharply so every bite pulls its weight."
    }
  }
];
var COACH_MAP = COACHES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {}
);

// src/utils/nutrition.ts
var AI_STRICTNESS_LEVELS = [
  {
    value: "easy_going",
    label: "Easy going",
    shortLabel: "Easy",
    description: "Ignores vitamins completely and focuses only on calories, protein, and sustainability."
  },
  {
    value: "low",
    label: "Low",
    shortLabel: "Low",
    description: "Lightly mentions vitamin balance occasionally without micromanaging food choices."
  },
  {
    value: "normal",
    label: "Normal",
    shortLabel: "Normal",
    description: "Balanced guidance that prioritizes hitting the majority of daily vitamins and minerals."
  },
  {
    value: "high",
    label: "High",
    shortLabel: "High",
    description: "High accountability expecting 100% completion across all essential vitamins and minerals."
  },
  {
    value: "extreme",
    label: "Extreme",
    shortLabel: "Extreme",
    description: "Zero tolerance for empty calories \u2014 reacts intensely if calories go to low-vitamin foods."
  }
];
var AI_STRICTNESS_MAP = AI_STRICTNESS_LEVELS.reduce(
  (acc, item) => {
    acc[item.value] = item;
    return acc;
  },
  {}
);
var NUTRIENT_DEFINITIONS = [
  // Structural / Macro-Micros
  {
    key: "fiber",
    label: "Dietary Fiber",
    shortLabel: "Fiber",
    category: "structural",
    unit: "g",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily gut & glycemic baseline"
  },
  {
    key: "sugarG",
    label: "Added Sugar",
    shortLabel: "Sugar",
    category: "structural",
    unit: "g",
    retention: "daily",
    surplusClearanceRate: 1,
    isUpperLimit: true,
    retentionNote: "Daily upper ceiling"
  },
  // All 13 Essential Vitamins
  {
    key: "vitaminAMcg",
    label: "Vitamin A",
    shortLabel: "Vit A",
    category: "vitamin",
    unit: "mcg",
    supportsIU: true,
    retention: "stored",
    surplusClearanceRate: 0.025,
    retentionNote: "Fat-soluble (hepatic reserve carryover)"
  },
  {
    key: "vitaminCMg",
    label: "Vitamin C",
    shortLabel: "Vit C",
    category: "vitamin",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminDMcg",
    label: "Vitamin D",
    shortLabel: "Vit D",
    category: "vitamin",
    unit: "mcg",
    supportsIU: true,
    retention: "stored",
    surplusClearanceRate: 0.045,
    retentionNote: "Fat-soluble (carries over across days)"
  },
  {
    key: "vitaminEMg",
    label: "Vitamin E",
    shortLabel: "Vit E",
    category: "vitamin",
    unit: "mg",
    supportsIU: true,
    retention: "stored",
    surplusClearanceRate: 0.05,
    retentionNote: "Fat-soluble (adipose reserve carryover)"
  },
  {
    key: "vitaminKMcg",
    label: "Vitamin K",
    shortLabel: "Vit K",
    category: "vitamin",
    unit: "mcg",
    retention: "stored",
    surplusClearanceRate: 0.1,
    retentionNote: "Fat-soluble (multi-day tissue reserve)"
  },
  {
    key: "vitaminB1Mg",
    label: "Thiamin (B1)",
    shortLabel: "B1",
    category: "vitamin",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminB2Mg",
    label: "Riboflavin (B2)",
    shortLabel: "B2",
    category: "vitamin",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminB3Mg",
    label: "Niacin (B3)",
    shortLabel: "B3",
    category: "vitamin",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminB5Mg",
    label: "Pantothenic Acid (B5)",
    shortLabel: "B5",
    category: "vitamin",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminB6Mg",
    label: "Vitamin B6",
    shortLabel: "B6",
    category: "vitamin",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminB7Mcg",
    label: "Biotin (B7)",
    shortLabel: "B7",
    category: "vitamin",
    unit: "mcg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminB9Mcg",
    label: "Folate (B9)",
    shortLabel: "Folate",
    category: "vitamin",
    unit: "mcg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminB12Mcg",
    label: "Vitamin B12",
    shortLabel: "B12",
    category: "vitamin",
    unit: "mcg",
    retention: "stored",
    surplusClearanceRate: 0.01,
    retentionNote: "Stored in liver (slow multi-week turnover)"
  },
  // All 13 Essential Minerals
  {
    key: "calciumMg",
    label: "Calcium",
    shortLabel: "Ca",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily skeletal & signaling target"
  },
  {
    key: "ironMg",
    label: "Iron",
    shortLabel: "Fe",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily oxygen-transport target"
  },
  {
    key: "magnesiumMg",
    label: "Magnesium",
    shortLabel: "Mg",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily enzymatic & neuromuscular target"
  },
  {
    key: "phosphorusMg",
    label: "Phosphorus",
    shortLabel: "P",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily ATP & cellular target"
  },
  {
    key: "potassiumMg",
    label: "Potassium",
    shortLabel: "K",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily electrolyte balance"
  },
  {
    key: "sodiumMg",
    label: "Sodium",
    shortLabel: "Na",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    isUpperLimit: true,
    retentionNote: "Daily upper ceiling"
  },
  {
    key: "zincMg",
    label: "Zinc",
    shortLabel: "Zn",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily immune & recovery target"
  },
  {
    key: "copperMcg",
    label: "Copper",
    shortLabel: "Cu",
    category: "mineral",
    unit: "mcg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily mitochondrial cofactor target"
  },
  {
    key: "manganeseMg",
    label: "Manganese",
    shortLabel: "Mn",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily antioxidant enzyme target"
  },
  {
    key: "seleniumMcg",
    label: "Selenium",
    shortLabel: "Se",
    category: "mineral",
    unit: "mcg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily thyroid & glutathione target"
  },
  {
    key: "iodineMcg",
    label: "Iodine",
    shortLabel: "I",
    category: "mineral",
    unit: "mcg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily thyroid hormone target"
  },
  {
    key: "chromiumMcg",
    label: "Chromium",
    shortLabel: "Cr",
    category: "mineral",
    unit: "mcg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily insulin sensitivity cofactor"
  },
  {
    key: "molybdenumMcg",
    label: "Molybdenum",
    shortLabel: "Mo",
    category: "mineral",
    unit: "mcg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily sulfur-amino oxidase cofactor"
  }
];
var NUTRIENT_DEF_MAP = NUTRIENT_DEFINITIONS.reduce(
  (acc, def) => {
    acc[def.key] = def;
    return acc;
  },
  {}
);
function roundNum(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value));
}
function roundNutrient(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return 0;
  if (value >= 100) return Math.round(value);
  if (value >= 10) return Math.round(value * 10) / 10;
  return Math.round(value * 100) / 100;
}
function convertNutrientToCanonical(nutrient, amount, unit) {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const def = NUTRIENT_DEF_MAP[nutrient];
  if (!def) return 0;
  if (unit === "IU") {
    if (nutrient === "vitaminDMcg") return roundNutrient(amount * 0.025);
    if (nutrient === "vitaminAMcg") return roundNutrient(amount * 0.3);
    if (nutrient === "vitaminEMg") return roundNutrient(amount * 0.67);
    return roundNutrient(amount);
  }
  let mgValue = amount;
  if (unit === "mcg") mgValue = amount / 1e3;
  else if (unit === "g") mgValue = amount * 1e3;
  if (def.unit === "mcg") return roundNutrient(mgValue * 1e3);
  if (def.unit === "g") return roundNutrient(mgValue / 1e3);
  return roundNutrient(mgValue);
}
function extractItemMicronutrients(item) {
  const result = {};
  if (item.micronutrients) {
    for (const def of NUTRIENT_DEFINITIONS) {
      const val = item.micronutrients[def.key];
      if (typeof val === "number" && Number.isFinite(val) && val > 0) {
        result[def.key] = roundNutrient(val);
      }
    }
  }
  if (typeof item.fiber === "number" && item.fiber > 0 && result.fiber === void 0) {
    result.fiber = roundNutrient(item.fiber);
  }
  if (typeof item.potassiumMg === "number" && item.potassiumMg > 0 && result.potassiumMg === void 0) {
    result.potassiumMg = roundNutrient(item.potassiumMg);
  }
  if (typeof item.sodiumMg === "number" && item.sodiumMg > 0 && result.sodiumMg === void 0) {
    result.sodiumMg = roundNutrient(item.sodiumMg);
  }
  if (typeof item.sugarG === "number" && item.sugarG > 0 && result.sugarG === void 0) {
    result.sugarG = roundNutrient(item.sugarG);
  }
  return result;
}
function mergeMicronutrientMaps(maps) {
  const merged = {};
  for (const map of maps) {
    if (!map) continue;
    for (const def of NUTRIENT_DEFINITIONS) {
      const val = map[def.key];
      if (typeof val === "number" && Number.isFinite(val) && val > 0) {
        merged[def.key] = roundNutrient((merged[def.key] ?? 0) + val);
      }
    }
  }
  return merged;
}
function calculateSupplementsMicronutrients(supplements) {
  if (!supplements || supplements.length === 0) return {};
  const merged = {};
  for (const sup of supplements) {
    for (const item of sup.nutrients) {
      const canonical = typeof item.canonicalAmount === "number" && item.canonicalAmount > 0 ? item.canonicalAmount : convertNutrientToCanonical(item.nutrient, item.amount, item.unit);
      if (canonical > 0) {
        merged[item.nutrient] = roundNutrient((merged[item.nutrient] ?? 0) + canonical);
      }
    }
  }
  return merged;
}
function calculateDayMicronutrients(meals, supplements) {
  const mealMaps = meals.map((m) => {
    if (m.micronutrients && Object.keys(m.micronutrients).length > 0) {
      return mergeMicronutrientMaps([
        m.micronutrients,
        {
          fiber: m.totalFiber,
          potassiumMg: m.totalPotassiumMg,
          sodiumMg: m.totalSodiumMg,
          sugarG: m.totalSugarG
        }
      ]);
    }
    return mergeMicronutrientMaps(m.items.map(extractItemMicronutrients));
  });
  const supMap = calculateSupplementsMicronutrients(supplements);
  return mergeMicronutrientMaps([...mealMaps, supMap]);
}
function getKosovoDateInfo(now = /* @__PURE__ */ new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Belgrade",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).formatToParts(now);
  const get = (type) => parts.find((p) => p.type === type)?.value ?? "";
  const year = get("year");
  const month = get("month");
  const day = get("day");
  const weekday = get("weekday");
  const rawHour = Number(get("hour"));
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(get("minute"));
  const monthName = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Belgrade",
    month: "long"
  }).format(now);
  const dayNum = Number(day);
  return {
    dateKey: `${year}-${month}-${day}`,
    displayLabel: `${weekday}, ${dayNum} ${monthName}`,
    hour,
    minute,
    timeString: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
  };
}
function suggestMealSlotFromKosovoHour(hour) {
  if (hour >= 5 && hour < 11) return "Breakfast";
  if (hour >= 11 && hour < 15) return "Lunch";
  if (hour >= 15 && hour < 18) return "Snacks";
  if (hour >= 18 && hour < 23) return "Dinner";
  return "Snacks";
}
function recalculateMealFromItems(items) {
  const base = items.reduce(
    (acc, item) => ({
      calories: acc.calories + roundNum(item.calories),
      protein: acc.protein + roundNum(item.protein),
      carbs: acc.carbs + roundNum(item.carbs),
      fat: acc.fat + roundNum(item.fat),
      fiber: acc.fiber + roundNum(item.fiber ?? item.micronutrients?.fiber),
      potassiumMg: acc.potassiumMg + roundNum(item.potassiumMg ?? item.micronutrients?.potassiumMg),
      sodiumMg: acc.sodiumMg + roundNum(item.sodiumMg ?? item.micronutrients?.sodiumMg),
      sugarG: acc.sugarG + roundNum(item.sugarG ?? item.micronutrients?.sugarG)
    }),
    {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      potassiumMg: 0,
      sodiumMg: 0,
      sugarG: 0
    }
  );
  const micronutrients = mergeMicronutrientMaps(items.map(extractItemMicronutrients));
  micronutrients.fiber = base.fiber;
  micronutrients.potassiumMg = base.potassiumMg;
  micronutrients.sodiumMg = base.sodiumMg;
  micronutrients.sugarG = base.sugarG;
  return {
    ...base,
    micronutrients
  };
}
function normalizeFoodName(name) {
  return name.toLowerCase().replace(/\([^)]*\)/g, " ").replace(/\b\d+(?:\.\d+)?\s*(?:kcal|calories|cal)\s*(?:\/|per)\s*\d*(?:\.\d+)?\s*g\b/gi, " ").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}
function buildFoodLibraryId(name) {
  const normalized = normalizeFoodName(name) || "food";
  const slug = normalized.replace(/\s+/g, "-").replace(/[^a-z0-9_-]/g, "").slice(0, 48);
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(36).slice(0, 6);
  return `fl-${slug || "item"}-${suffix}`;
}
function parseExplicitFoodCaloriesFromText(description) {
  if (!description || !description.trim()) return [];
  const clauses = description.split(/(?:[,;\n+]+|\s+\b(?:with|and)\b\s+|\s*&\s*)/i).map((c) => c.trim()).filter(Boolean);
  const results = [];
  const seen = /* @__PURE__ */ new Set();
  const pattern = /^(.*?)\s*\(?\s*(\d+(?:\.\d+)?)\s*(?:kcal|calories|cal)\s*(?:\/|per)\s*(\d+(?:\.\d+)?)?\s*g\b\s*\)?(.*)$/i;
  for (const clause of clauses) {
    const match = clause.match(pattern);
    if (!match) continue;
    const rawBefore = match[1] ?? "";
    const kcalRaw = Number(match[2]);
    const refGrams = match[3] ? Number(match[3]) : 1;
    if (!Number.isFinite(kcalRaw) || kcalRaw < 0 || !Number.isFinite(refGrams) || refGrams <= 0) {
      continue;
    }
    const caloriesPer100g = Math.min(1200, Math.max(0, Math.round(kcalRaw / refGrams * 100)));
    const cleanedName = rawBefore.replace(/^\s*(?:\d+(?:\.\d+)?\s*(?:g|grams|gram|kg|ml|oz|slices?|pieces?|cups?|tbsp|tsp|x)\b\s*)+/i, "").replace(/^\s*(?:a|an|some|the)\b\s+/i, "").replace(/[-:(\[]+\s*$/g, "").trim();
    const normalizedHint = normalizeFoodName(cleanedName);
    if (!normalizedHint || normalizedHint.length < 2 || seen.has(normalizedHint)) {
      continue;
    }
    seen.add(normalizedHint);
    results.push({
      nameHint: cleanedName,
      normalizedHint,
      caloriesPer100g
    });
  }
  return results;
}
function parseFoodItemsFromText(description) {
  if (!description || !description.trim()) return [];
  const explicitSpecs = parseExplicitFoodCaloriesFromText(description);
  const clauses = description.split(/(?:[,;\n+]+|\s+\b(?:with|and)\b\s+|\s*&\s*)/i).map((c) => c.trim()).filter(Boolean);
  const items = [];
  const seen = /* @__PURE__ */ new Set();
  for (const clause of clauses) {
    const gramMatch = clause.match(/\b(\d+(?:\.\d+)?)\s*(?:g|grams|gram)\b/i);
    let parsedGrams = gramMatch ? Math.round(Number(gramMatch[1])) : 100;
    if (!Number.isFinite(parsedGrams) || parsedGrams <= 0 || parsedGrams > 5e3) {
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
    const cleanedName = clause.replace(/\s*\(?\s*\d+(?:\.\d+)?\s*(?:kcal|calories|cal)\s*(?:\/|per)\s*\d*(?:\.\d+)?\s*g\s*\)?/gi, "").replace(/^\s*(?:\d+(?:\.\d+)?\s*(?:g|grams|gram|kg|ml|oz|slices?|pieces?|cups?|tbsp|tsp|x)\b\s*)+/i, "").replace(/^\s*(?:a|an|some|the|about|approx|approximately)\b\s+/i, "").replace(/[-:(\[]+\s*$/g, "").trim();
    if (!cleanedName || cleanedName.length < 2) continue;
    const norm = normalizeFoodName(cleanedName);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    const explicit = explicitSpecs.find(
      (s) => norm.includes(s.normalizedHint) || s.normalizedHint.includes(norm)
    );
    items.push({
      name: cleanedName.charAt(0).toUpperCase() + cleanedName.slice(1),
      grams: parsedGrams,
      explicitCaloriesPer100g: explicit?.caloriesPer100g
    });
  }
  if (items.length === 0) {
    const fallbackClean = description.replace(/\s*\(?\s*\d+(?:\.\d+)?\s*(?:kcal|calories|cal)\s*(?:\/|per)\s*\d*(?:\.\d+)?\s*g\s*\)?/gi, "").trim();
    if (fallbackClean.length >= 2) {
      items.push({
        name: fallbackClean.charAt(0).toUpperCase() + fallbackClean.slice(1),
        grams: 100
      });
    }
  }
  return items;
}
function findMatchingFoodLibraryItem(itemName, library) {
  if (!library || library.length === 0) return null;
  const target = normalizeFoodName(itemName);
  if (!target) return null;
  for (const lib of library) {
    const libNorm = lib.normalizedName || normalizeFoodName(lib.name);
    if (libNorm === target) {
      return lib;
    }
  }
  let bestPhraseMatch = null;
  let bestPhraseLen = 0;
  for (const lib of library) {
    const libNorm = lib.normalizedName || normalizeFoodName(lib.name);
    if (libNorm.length < 3) continue;
    const escapedLib = libNorm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const libInTarget = new RegExp(`(?:^|\\s)${escapedLib}(?:\\s|$)`).test(target);
    if (libInTarget && libNorm.length > bestPhraseLen) {
      bestPhraseMatch = lib;
      bestPhraseLen = libNorm.length;
    }
  }
  if (bestPhraseMatch) return bestPhraseMatch;
  const targetTokens = new Set(target.split(" ").filter((t) => t.length >= 2));
  if (targetTokens.size >= 2) {
    for (const lib of library) {
      const libNorm = lib.normalizedName || normalizeFoodName(lib.name);
      const libTokens = new Set(libNorm.split(" ").filter((t) => t.length >= 2));
      if (libTokens.size === 0) continue;
      let shared = 0;
      for (const tok of libTokens) {
        if (targetTokens.has(tok)) shared++;
      }
      const unionSize = (/* @__PURE__ */ new Set([...targetTokens, ...libTokens])).size;
      if (shared >= 2 && shared / unionSize >= 0.75) {
        return lib;
      }
    }
  }
  return null;
}
function applyFoodLibraryProfileToItem(item, libItem, sourceName = "Food Library") {
  const ratio = Math.max(1, item.grams) / 100;
  const calories = roundNum(libItem.caloriesPer100g * ratio);
  const hasMacroProfile = libItem.proteinPer100g + libItem.carbsPer100g + libItem.fatPer100g > 0;
  const protein = hasMacroProfile ? roundNum(libItem.proteinPer100g * ratio) : item.protein;
  const carbs = hasMacroProfile ? roundNum(libItem.carbsPer100g * ratio) : item.carbs;
  const fat = hasMacroProfile ? roundNum(libItem.fatPer100g * ratio) : item.fat;
  const fiber = typeof libItem.fiberPer100g === "number" ? roundNum(libItem.fiberPer100g * ratio) : item.fiber;
  const potassiumMg = typeof libItem.potassiumMgPer100g === "number" ? roundNum(libItem.potassiumMgPer100g * ratio) : item.potassiumMg;
  const sodiumMg = typeof libItem.sodiumMgPer100g === "number" ? roundNum(libItem.sodiumMgPer100g * ratio) : item.sodiumMg;
  const sugarG = typeof libItem.sugarGPer100g === "number" ? roundNum(libItem.sugarGPer100g * ratio) : item.sugarG;
  let scaledMicros = item.micronutrients ? { ...item.micronutrients } : {};
  if (libItem.micronutrientsPer100g && Object.keys(libItem.micronutrientsPer100g).length > 0) {
    scaledMicros = {};
    for (const def of NUTRIENT_DEFINITIONS) {
      const val = libItem.micronutrientsPer100g[def.key];
      if (typeof val === "number" && val > 0) {
        scaledMicros[def.key] = roundNutrient(val * ratio);
      }
    }
  }
  if (typeof fiber === "number" && fiber >= 0) scaledMicros.fiber = fiber;
  if (typeof potassiumMg === "number" && potassiumMg >= 0) scaledMicros.potassiumMg = potassiumMg;
  if (typeof sodiumMg === "number" && sodiumMg >= 0) scaledMicros.sodiumMg = sodiumMg;
  if (typeof sugarG === "number" && sugarG >= 0) scaledMicros.sugarG = sugarG;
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
    sourceType: "manual",
    sourceName
  };
}
function createEmptyDayLog(userId, date) {
  return {
    userId,
    date,
    wentToGym: false,
    workoutType: "",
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
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}

// src/utils/usda.ts
var KNOWN_COMMERCIAL_BRANDS = [
  "kitkat",
  "kit kat",
  "snickers",
  "twix",
  "mars bar",
  "milky way",
  "bounty",
  "ferrero",
  "nutella",
  "kinder",
  "oreo",
  "pringles",
  "doritos",
  "lays",
  "cheetos",
  "coca cola",
  "coca-cola",
  "pepsi",
  "fanta",
  "sprite",
  "red bull",
  "monster energy",
  "gatorade",
  "powerade",
  "starbucks",
  "mcdonald",
  "big mac",
  "mcflurry",
  "burger king",
  "whopper",
  "kfc",
  "subway",
  "chipotle",
  "domino",
  "pizza hut",
  "taco bell",
  "wendy",
  "chick fil a",
  "chick-fil-a",
  "quest bar",
  "clif bar",
  "kind bar",
  "rxbar",
  "grenade carb killa",
  "built bar",
  "barebells",
  "huel",
  "soylent",
  "fairlife",
  "chobani",
  "fage",
  "alpro",
  "oatly",
  "halo top",
  "ben and jerry",
  "haagen dazs",
  "lindt",
  "milka",
  "toblerone",
  "hershey",
  "reese",
  "m&m",
  "skittles",
  "haribo",
  "protein world",
  "myprotein",
  "optimum nutrition",
  "gold standard whey",
  "athletic greens",
  "ag1"
];
function detectLikelyBrandedFood(name, contextText = "") {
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
function normalizeUsdaUnit(rawUnit) {
  const u = (rawUnit ?? "").trim().toUpperCase();
  if (u === "UG" || u === "MCG" || u === "\u039CG" || u === "\u03BCG") return "mcg";
  if (u === "MG") return "mg";
  if (u === "G") return "g";
  if (u === "IU") return "IU";
  return null;
}
var USDA_NUTRIENT_ID_MAP = [
  { id: 1106, key: "vitaminAMcg" },
  // Vitamin A, RAE (UG)
  { id: 1104, key: "vitaminAMcg" },
  // Vitamin A, IU (fallback)
  { id: 1162, key: "vitaminCMg" },
  { id: 1114, key: "vitaminDMcg" },
  // Vitamin D (D2 + D3), UG
  { id: 1110, key: "vitaminDMcg" },
  // Vitamin D (IU fallback)
  { id: 1109, key: "vitaminEMg" },
  { id: 1185, key: "vitaminKMcg" },
  { id: 1165, key: "vitaminB1Mg" },
  { id: 1166, key: "vitaminB2Mg" },
  { id: 1167, key: "vitaminB3Mg" },
  { id: 1170, key: "vitaminB5Mg" },
  { id: 1175, key: "vitaminB6Mg" },
  { id: 1176, key: "vitaminB7Mcg" },
  { id: 1177, key: "vitaminB9Mcg" },
  { id: 1190, key: "vitaminB9Mcg" },
  // Folate, DFE fallback
  { id: 1178, key: "vitaminB12Mcg" },
  { id: 1087, key: "calciumMg" },
  { id: 1089, key: "ironMg" },
  { id: 1090, key: "magnesiumMg" },
  { id: 1091, key: "phosphorusMg" },
  { id: 1092, key: "potassiumMg" },
  { id: 1093, key: "sodiumMg" },
  { id: 1095, key: "zincMg" },
  { id: 1098, key: "copperMcg" },
  // USDA stores Copper in MG -> converted to mcg
  { id: 1101, key: "manganeseMg" },
  { id: 1103, key: "seleniumMcg" },
  { id: 1079, key: "fiber" },
  { id: 1235, key: "sugarG" }
  // Sugars, added
];
function scoreUsdaCandidate(queryName, candidate) {
  const qNorm = normalizeFoodName(queryName);
  const dNorm = normalizeFoodName(candidate.description || "");
  if (!qNorm || !dNorm) return 0;
  const qTokens = qNorm.split(" ").filter((t) => t.length >= 2);
  const dTokens = new Set(dNorm.split(" ").filter((t) => t.length >= 2));
  if (qTokens.length === 0 || dTokens.size === 0) return 0;
  let matchedTokens = 0;
  for (const qt of qTokens) {
    if (dTokens.has(qt)) {
      matchedTokens++;
      continue;
    }
    for (const dt of dTokens) {
      if (qt.length >= 4 && dt.startsWith(qt.slice(0, qt.length - 1)) || dt.length >= 4 && qt.startsWith(dt.slice(0, dt.length - 1))) {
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
  if (candidate.dataType === "Foundation") score += 18;
  else if (candidate.dataType === "SR Legacy") score += 15;
  else if (candidate.dataType === "Survey (FNDDS)") score += 10;
  if (qTokens.length <= 2 && dTokens.size >= 8) {
    score -= 18;
  }
  if (/\b(babyfood|infant|formula)\b/.test(dNorm) && !/\b(baby|infant|formula)\b/.test(qNorm)) {
    score -= 60;
  }
  const hasMacros = (candidate.foodNutrients ?? []).some(
    (n) => (n.nutrientId === 1008 || n.nutrientId === 2047 || n.nutrientId === 2048) && (n.value ?? 0) >= 0
  );
  if (!hasMacros) score -= 25;
  return score;
}
function selectBestUsdaFood(queryName, candidates) {
  let best = null;
  let bestScore = 52;
  for (const c of candidates) {
    const score = scoreUsdaCandidate(queryName, c);
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}
function parseUsdaFoodPer100g(food) {
  const nutrients = food.foodNutrients ?? [];
  const getMacro = (id) => {
    const hit = nutrients.find((n) => n.nutrientId === id && typeof n.value === "number");
    return hit && typeof hit.value === "number" ? Math.max(0, hit.value) : 0;
  };
  let calories = 0;
  for (const energyId of [1008, 2047, 2048]) {
    const kcalRow = nutrients.find(
      (n) => n.nutrientId === energyId && typeof n.value === "number" && (n.unitName ?? "").toUpperCase() === "KCAL"
    );
    if (kcalRow && typeof kcalRow.value === "number") {
      calories = Math.max(0, kcalRow.value);
      break;
    }
  }
  if (calories === 0) {
    const kjRow = nutrients.find(
      (n) => (n.nutrientId === 1062 || n.nutrientId === 1008) && typeof n.value === "number" && (n.unitName ?? "").toUpperCase() === "KJ"
    );
    if (kjRow && typeof kjRow.value === "number") {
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
  const micronutrients = {};
  for (const mapping of USDA_NUTRIENT_ID_MAP) {
    if (micronutrients[mapping.key] !== void 0) continue;
    const hit = nutrients.find((n) => n.nutrientId === mapping.id && typeof n.value === "number");
    if (!hit || typeof hit.value !== "number" || hit.value <= 0) continue;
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
    dataType: food.dataType || "USDA",
    calories: roundNum(calories),
    protein: roundNutrient(protein),
    carbs: roundNutrient(carbs),
    fat: roundNutrient(fat),
    fiber: roundNutrient(fiber),
    potassiumMg: roundNum(potassiumMg),
    sodiumMg: roundNum(sodiumMg),
    sugarG: roundNutrient(sugarG),
    micronutrients
  };
}

// server/aiPipeline.ts
var Type = {
  OBJECT: "OBJECT",
  ARRAY: "ARRAY",
  STRING: "STRING",
  NUMBER: "NUMBER",
  BOOLEAN: "BOOLEAN"
};
var GEMINI_MODEL_CASCADE = [
  "gemini-4-hydrogen",
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
  "gemini-flash-lite-latest",
  "gemini-3-flash-preview",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash"
];
var GROQ_MODEL_CASCADE = [
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b"
];
function getGeminiKeys() {
  const explicit = [
    process.env.GEMINI_API_KEY_67?.trim(),
    process.env.GEMINI_API_KEY67?.trim(),
    process.env.GEMINI_API_KEY?.trim(),
    process.env.GEMINI_API_KEY_FALLBACK_67?.trim(),
    process.env.GEMINI_API_KEY_FALLBACK67?.trim(),
    process.env.GEMINI_API_KEY_FALLBACK?.trim(),
    process.env.GOOGLE_API_KEY?.trim(),
    process.env.GOOGLE_GENAI_API_KEY?.trim()
  ];
  for (const [key, val] of Object.entries(process.env)) {
    if (typeof val === "string" && val.trim().length > 10) {
      if (/gemini/i.test(key) && /key/i.test(key)) {
        explicit.push(val.trim());
      }
    }
  }
  const clean = explicit.filter((k) => Boolean(k)).map((k) => k.replace(/^["']|["']$/g, "").trim()).filter((k) => k.length > 5);
  return Array.from(new Set(clean));
}
function getGroqKeys() {
  const explicit = [
    process.env.GROQ_API_KEY_67?.trim(),
    process.env.GROQ_API_KEY67?.trim(),
    process.env.GROQ_API_KEY?.trim(),
    process.env.GROQ_API_KEY_FALLBACK_67?.trim(),
    process.env.GROQ_API_KEY_FALLBACK67?.trim(),
    process.env.GROQ_API_KEY_FALLBACK?.trim()
  ];
  for (const [key, val] of Object.entries(process.env)) {
    if (typeof val === "string" && val.trim().length > 10) {
      if (/groq/i.test(key) && /key/i.test(key)) {
        explicit.push(val.trim());
      }
    }
  }
  const clean = explicit.filter((k) => Boolean(k)).map((k) => k.replace(/^["']|["']$/g, "").trim()).filter((k) => k.length > 5);
  return Array.from(new Set(clean));
}
function getUsdaApiKey() {
  const explicit = [
    process.env.USDA_API_KEY_67?.trim(),
    process.env.USDA_API_KEY67?.trim(),
    process.env.USDA_API_KEY?.trim()
  ];
  for (const [key, val] of Object.entries(process.env)) {
    if (typeof val === "string" && val.trim().length > 10) {
      if (/usda/i.test(key) && /key/i.test(key)) {
        explicit.push(val.trim());
      }
    }
  }
  const found = explicit.find((k) => Boolean(k && k.length > 5));
  return found ? found.replace(/^["']|["']$/g, "").trim() : void 0;
}
var geminiModelCooldownUntil = /* @__PURE__ */ new Map();
async function callGeminiWithCascade(buildParams, timeoutMs = 7500, maxTotalMs = 24e3) {
  const keys = getGeminiKeys();
  if (keys.length === 0) {
    throw new Error("No GEMINI_API_KEY configured on the server.");
  }
  let lastError = null;
  const startedAt = Date.now();
  const orderedModels = [
    ...GEMINI_MODEL_CASCADE.filter((m) => (geminiModelCooldownUntil.get(m) ?? 0) <= startedAt),
    ...GEMINI_MODEL_CASCADE.filter((m) => (geminiModelCooldownUntil.get(m) ?? 0) > startedAt)
  ];
  for (const model of orderedModels) {
    for (let keyIndex = 0; keyIndex < keys.length; keyIndex++) {
      if (Date.now() - startedAt > maxTotalMs) {
        throw lastError instanceof Error ? lastError : new Error("Gemini cascade time budget exceeded.");
      }
      const apiKey = keys[keyIndex];
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const params = buildParams(model);
        const targetModel = params.model || model;
        const parts = typeof params.contents === "string" ? [{ text: params.contents }] : Array.isArray(params.contents?.parts) ? params.contents.parts : [];
        const body = {
          contents: [{ role: "user", parts }]
        };
        if (params.config?.systemInstruction) {
          body.systemInstruction = {
            parts: [{ text: params.config.systemInstruction }]
          };
        }
        if (params.config?.safetySettings) {
          body.safetySettings = params.config.safetySettings;
        }
        const generationConfig = {};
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
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
              "User-Agent": "aistudio-build"
            },
            body: JSON.stringify(body),
            signal: controller.signal
          }
        );
        clearTimeout(timer);
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Gemini(${targetModel}) HTTP ${res.status}: ${errText.slice(0, 180)}`);
        }
        const json = await res.json();
        const text = (json.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
        if (!text) {
          throw new Error(`Empty response from ${targetModel}`);
        }
        geminiModelCooldownUntil.delete(model);
        return { text, modelUsed: targetModel, apiKeyIndex: keyIndex + 1 };
      } catch (err) {
        clearTimeout(timer);
        lastError = err instanceof Error && err.name === "AbortError" ? new Error(`Gemini(${model}) timed out after ${timeoutMs}ms`) : err;
        const msg = lastError instanceof Error ? lastError.message : String(lastError);
        if (msg.includes("HTTP 404") || msg.includes('"code":404')) {
          geminiModelCooldownUntil.set(model, Date.now() + 60 * 60 * 1e3);
          break;
        }
        if (msg.includes("503") || msg.includes("UNAVAILABLE")) {
          geminiModelCooldownUntil.set(model, Date.now() + 60 * 1e3);
          break;
        }
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error("All Gemini models and API keys failed.");
}
async function callGroqPlainText(systemPrompt, userPrompt, useSearchTool = false, timeoutMs = 14e3, jsonMode = false) {
  const groqKeys = getGroqKeys();
  if (groqKeys.length === 0) {
    throw new Error("No GROQ_API_KEY configured on the server.");
  }
  let lastError = null;
  for (const model of GROQ_MODEL_CASCADE) {
    const attachSearch = useSearchTool && model === "openai/gpt-oss-120b";
    for (let keyIdx = 0; keyIdx < groqKeys.length; keyIdx++) {
      const apiKey = groqKeys[keyIdx];
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const payload = {
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          temperature: 0.25,
          max_tokens: jsonMode ? 3500 : 1800
        };
        if (attachSearch) {
          payload.tools = [{ type: "browser_search" }];
        } else if (jsonMode) {
          payload.response_format = { type: "json_object" };
        }
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`
          },
          body: JSON.stringify(payload),
          signal: controller.signal
        });
        clearTimeout(timeout);
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`HTTP ${res.status}: ${errText.slice(0, 140)}`);
        }
        const json = await res.json();
        const rawContent = (json.choices?.[0]?.message?.content ?? "").trim();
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
  throw lastError instanceof Error ? lastError : new Error("All Groq models failed.");
}
async function callGroqTextJson(systemPrompt, userPrompt, useSearchTool = false, timeoutMs = 12e3) {
  const res = await callGroqPlainText(systemPrompt, userPrompt, useSearchTool, timeoutMs, !useSearchTool);
  const jsonMatch = res.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error(`No JSON object in ${res.modelUsed} response`);
  }
  const parsed = JSON.parse(jsonMatch[0]);
  return { data: parsed, modelUsed: res.modelUsed };
}
async function lookupUsdaFood(queryName, dataTypes = ["Foundation", "SR Legacy", "Survey (FNDDS)"]) {
  const apiKey = getUsdaApiKey();
  if (!apiKey) {
    return { status: "error", error: "USDA_API_KEY not configured." };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7e3);
  try {
    const res = await fetch(
      `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: queryName,
          dataType: dataTypes,
          pageSize: 6
        }),
        signal: controller.signal
      }
    );
    clearTimeout(timer);
    if (!res.ok) {
      const errText = await res.text();
      return { status: "error", error: `USDA HTTP ${res.status}: ${errText.slice(0, 120)}` };
    }
    const json = await res.json();
    const candidates = Array.isArray(json.foods) ? json.foods : [];
    const best = selectBestUsdaFood(queryName, candidates);
    if (!best) {
      return { status: "not_found" };
    }
    return {
      status: "found",
      per100g: parseUsdaFoodPer100g(best)
    };
  } catch (err) {
    clearTimeout(timer);
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[USDA lookup] "${queryName}" failed: ${msg}`);
    return { status: "error", error: msg };
  }
}
var VALID_NUTRIENT_KEYS = new Set(NUTRIENT_DEFINITIONS.map((d) => d.key));
function sanitizeMicrosObject(raw) {
  const clean = {};
  if (!raw || typeof raw !== "object") return clean;
  for (const [k, v] of Object.entries(raw)) {
    if (VALID_NUTRIENT_KEYS.has(k) && typeof v === "number" && Number.isFinite(v) && v > 0) {
      clean[k] = roundNutrient(v);
    }
  }
  return clean;
}
var MICRO_SCHEMA_PROPERTIES = {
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
  molybdenumMcg: { type: Type.NUMBER }
};
async function verifyNutritionWithGroq(items, brandedSearchFocus = false) {
  if (items.length === 0) return null;
  const itemList = items.map((it, idx) => `${idx + 1}. ${it.name} (${it.grams}g)`).join("\n");
  let searchNotes = "";
  let searchModel = "";
  let usedSearch = false;
  try {
    const searchRes = await callGroqPlainText(
      brandedSearchFocus ? "You are a clinical nutrition researcher. Use browser_search to look up official manufacturer nutrition labels and verified commercial brand nutrition facts (calories, protein, carbs, fat, fiber, potassium, sodium, sugar, vitamins/minerals) for branded packaged or restaurant foods scaled to the requested gram weights. Reply in concise plain bullet notes." : "You are a clinical nutrition database researcher. Use browser_search to look up verified USDA FoodData Central nutrition values (calories, protein, carbs, fat, fiber, potassium, sodium, sugar, and key vitamins/minerals) for exact gram portions. Reply in concise plain bullet notes.",
      brandedSearchFocus ? `Search official brand nutrition labels for these exact gram portions:
${itemList}` : `Look up USDA FoodData Central calories, macros, fiber, potassium, sodium, sugar, and vitamins/minerals for these exact portions:
${itemList}`,
      true,
      12e3
    );
    searchNotes = searchRes.text;
    searchModel = searchRes.modelUsed;
    usedSearch = searchRes.usedSearch;
  } catch {
  }
  const prompt = `${searchNotes ? `Reference web search notes:
${searchNotes}

` : ""}Provide verified nutritional values (${brandedSearchFocus ? "official brand nutrition facts or manufacturer labels" : "USDA FoodData Central or trusted clinical nutrition databases"}) for the exact gram portions listed below, including vitamins and minerals.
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
      "sourceName": "${brandedSearchFocus ? "Branded Web Search" : "Groq Nutrition Search"}"
    }
  ]
}
If you found nutrition values in the reference web search notes or know official nutrition label data for this branded item, set "verified": true and "sourceName": "${brandedSearchFocus ? "Branded Web Search" : "Groq Nutrition Search"}". Only set "verified": false if reliable data could not be found at all.
Items:
${itemList}`;
  try {
    const res = await callGroqTextJson(
      "You are a clinical nutrition database parser. Convert nutrition facts into strict JSON matching the requested schema. Output JSON only.",
      prompt,
      false,
      1e4
    );
    if (Array.isArray(res.data.items) && res.data.items.length > 0) {
      return {
        items: res.data.items,
        providerModel: searchModel ? `${searchModel} + ${res.modelUsed}` : res.modelUsed,
        usedSearch
      };
    }
  } catch {
  }
  return null;
}
async function estimateUnverifiedWithGemini(unverifiedItems, preferredModel) {
  const validPreferredGemini = preferredModel && preferredModel.startsWith("gemini-") ? preferredModel : void 0;
  if (unverifiedItems.length === 0) {
    return { items: [], modelUsed: validPreferredGemini || GEMINI_MODEL_CASCADE[0] };
  }
  const result = await callGeminiWithCascade((model) => ({
    model: validPreferredGemini && model === "gemini-3.5-flash-lite" ? validPreferredGemini : model,
    contents: `Pull from your clinical nutritional knowledge to accurately estimate calories, macros (protein, carbs, fat in grams), fiber (g), potassium (mg), sodium (mg), added sugar (g), and essential vitamins & minerals in micronutrients for these exact food portions:
${unverifiedItems.map((i) => `- ${i.name}: ${i.grams}g`).join("\n")}`,
    config: {
      responseMimeType: "application/json",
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
                  properties: MICRO_SCHEMA_PROPERTIES
                }
              },
              required: ["name", "calories", "protein", "carbs", "fat"]
            }
          }
        },
        required: ["items"]
      }
    }
  }));
  const parsed = JSON.parse(result.text);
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
      micronutrients: sanitizeMicrosObject(it.micronutrients)
    })),
    modelUsed: result.modelUsed
  };
}
function normalizeMealSlot(slot, fallback) {
  if (slot === "Breakfast" || slot === "Lunch" || slot === "Dinner" || slot === "Snacks") {
    return slot;
  }
  return fallback;
}
function extractItemsFromCandidateDraft(raw) {
  if (!raw || typeof raw !== "object") return [];
  const obj = raw;
  const candidateLists = [
    obj.items,
    obj.foodItems,
    obj.ingredients,
    obj.foods,
    obj.components,
    obj.meal?.items,
    obj.meal?.ingredients,
    obj.data?.items,
    obj.data?.ingredients
  ];
  for (const list of candidateLists) {
    if (Array.isArray(list) && list.length > 0) {
      const valid = list.filter(
        (it) => Boolean(
          it && typeof it === "object" && typeof it.name === "string" && it.name.trim().length > 0
        )
      );
      if (valid.length > 0) {
        return valid.slice(0, 12);
      }
    }
  }
  return [];
}
function cleanIngredientDisplayName(rawName) {
  const cleaned = rawName.replace(/\s*\(?\s*\d+(?:\.\d+)?\s*(?:kcal|calories|cal)\s*(?:\/|per)\s*\d*(?:\.\d+)?\s*g\s*\)?/gi, "").replace(/\s{2,}/g, " ").trim();
  return cleaned || rawName.trim();
}
function findMatchingExplicitSpec(itemName, specs) {
  if (specs.length === 0) return null;
  const itemNorm = normalizeFoodName(itemName);
  if (!itemNorm) return null;
  for (const spec of specs) {
    if (itemNorm === spec.normalizedHint) return spec;
  }
  for (const spec of specs) {
    if (itemNorm.includes(spec.normalizedHint) || spec.normalizedHint.includes(itemNorm) && itemNorm.length >= 3) {
      return spec;
    }
  }
  const itemTokens = new Set(itemNorm.split(" ").filter((t) => t.length >= 2));
  for (const spec of specs) {
    const specTokens = spec.normalizedHint.split(" ").filter((t) => t.length >= 2);
    if (specTokens.length === 0) continue;
    const overlap = specTokens.filter((t) => itemTokens.has(t)).length;
    if (overlap === specTokens.length || specTokens.length >= 2 && overlap / specTokens.length >= 0.75) {
      return spec;
    }
  }
  return null;
}
function scaleUsdaToFoodItem(item, cleanName, per100g, x, y, idx) {
  const safeGrams = Math.max(1, roundNum(item.grams));
  const ratio = safeGrams / 100;
  const fiber = roundNum(per100g.fiber * ratio);
  const potassiumMg = roundNum(per100g.potassiumMg * ratio);
  const sodiumMg = roundNum(per100g.sodiumMg * ratio);
  const sugarG = roundNum(
    (per100g.sugarG > 0 ? per100g.sugarG : item.estimatedSugarG / safeGrams * 100) * ratio
  );
  const micros = { ...sanitizeMicrosObject(item.micronutrients) };
  for (const def of NUTRIENT_DEFINITIONS) {
    const v = per100g.micronutrients[def.key];
    if (typeof v === "number" && v > 0) {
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
    sourceType: "verified",
    sourceName: "USDA FoodData Central",
    position: { x, y }
  };
}
async function analyzeMealPipeline(input) {
  const hasImage = Boolean(input.imageBase64 && input.mimeType);
  const descText = (input.description ?? "").trim();
  if (!hasImage && !descText) {
    throw new Error("Provide either a meal photo or a text description.");
  }
  const foodLibrary = Array.isArray(input.foodLibrary) ? input.foodLibrary : [];
  const kosovo = getKosovoDateInfo();
  const timeFallbackSlot = suggestMealSlotFromKosovoHour(kosovo.hour);
  const blockersNote = input.profileContext?.calorieBlockers && input.profileContext.calorieBlockers.length > 0 ? `User dietary blockers/preferences: ${input.profileContext.calorieBlockers.join(", ")}.` : "";
  const userNotes = input.profileContext?.aiNotes?.trim() ? `User profile notes: ${input.profileContext.aiNotes.trim()}.` : "";
  const libraryContext = foodLibrary.length > 0 ? `User's saved Food Library (use these exact ingredient names when the user eats matching items): ${foodLibrary.slice(0, 40).map((f) => `${f.name} (${f.caloriesPer100g} kcal/100g)`).join("; ")}.` : "";
  const classificationGuide = input.mealSlot ? `User explicitly selected slot: "${input.mealSlot}". Use "${input.mealSlot}" unless clearly mismatched.` : `Current local time in Kosovo (Europe/Belgrade): ${kosovo.timeString} (${kosovo.displayLabel}).
Classify "suggestedSlot" ("Breakfast", "Lunch", "Dinner", or "Snacks") using Kosovo local time AND food content:
- 05:00-10:29: Breakfast (unless clearly a tiny coffee/snack).
- 10:30-12:30 (Overlap window between Breakfast & Lunch): Inspect the food items carefully. Eggs, oats, yogurt, toast, pancakes, cereal, pastry -> "Breakfast". Chicken bowl, pasta, soup, burger, steak, salad entree -> "Lunch".
- 12:31-15:29: Lunch (or "Snacks" if it is just fruit, nuts, bar, or beverage).
- 15:30-18:00 (Overlap window between Snacks & Dinner): Light item (fruit, protein bar, yogurt, nuts) -> "Snacks"; full cooked meal -> "Dinner".
- 18:01-22:30: Dinner (or "Snacks" if small dessert/light snack).
- 22:31-04:59: Snacks.`;
  const extractionPrompt = `Analyze this meal ${hasImage ? "photo" : "description"} and extract every distinct visible or described food component.
${descText ? `User description: "${descText}"` : ""}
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
    { x: 48, y: 24 }
  ];
  let draft = {
    mealTitle: descText ? descText.slice(0, 40) : "Meal",
    suggestedSlot: timeFallbackSlot,
    items: []
  };
  let visionModelUsed = "";
  try {
    const extraction = await callGeminiWithCascade((model) => {
      const parts = [];
      if (hasImage && input.imageBase64 && input.mimeType) {
        parts.push({
          inlineData: {
            mimeType: input.mimeType || "image/jpeg",
            data: input.imageBase64
          }
        });
      }
      parts.push({ text: extractionPrompt });
      return {
        model,
        contents: { parts },
        config: {
          systemInstruction: "You are a clinical food recognition and portion estimation engine. Extract accurate food items, gram weights, calories, macros, micronutrients, explicit user-supplied calorie densities, branded-product flags, and Kosovo-time-aware meal slot classification without emojis.",
          responseMimeType: "application/json",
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
                      properties: MICRO_SCHEMA_PROPERTIES
                    },
                    xPct: { type: Type.NUMBER },
                    yPct: { type: Type.NUMBER }
                  },
                  required: [
                    "name",
                    "grams",
                    "estimatedCalories",
                    "estimatedProtein",
                    "estimatedCarbs",
                    "estimatedFat"
                  ]
                }
              }
            },
            required: ["mealTitle", "suggestedSlot", "items"]
          }
        }
      };
    }, 8500, 26e3);
    const parsed = JSON.parse(extraction.text);
    const rawItems = extractItemsFromCandidateDraft(parsed);
    draft = {
      mealTitle: typeof parsed.mealTitle === "string" && parsed.mealTitle.trim() ? parsed.mealTitle.trim() : descText ? descText.slice(0, 40) : "Meal",
      suggestedSlot: normalizeMealSlot(parsed.suggestedSlot, timeFallbackSlot),
      items: rawItems
    };
    visionModelUsed = extraction.modelUsed;
  } catch (geminiErr) {
    console.warn(
      "[Gemini meal extraction failed]",
      geminiErr instanceof Error ? geminiErr.message : String(geminiErr)
    );
    if (descText) {
      try {
        const groqExtraction = await callGroqTextJson(
          "You are a clinical nutrition analyzer. Output strict JSON matching the requested schema with zero emojis.",
          extractionPrompt,
          false
        );
        const groqItems = extractItemsFromCandidateDraft(groqExtraction.data);
        draft = {
          mealTitle: typeof groqExtraction.data.mealTitle === "string" && groqExtraction.data.mealTitle.trim() ? groqExtraction.data.mealTitle.trim() : descText.slice(0, 40),
          suggestedSlot: normalizeMealSlot(
            groqExtraction.data.suggestedSlot,
            timeFallbackSlot
          ),
          items: groqItems
        };
        visionModelUsed = groqExtraction.modelUsed;
      } catch (groqErr) {
        console.warn(
          "[Groq meal extraction fallback failed]",
          groqErr instanceof Error ? groqErr.message : String(groqErr)
        );
      }
    }
  }
  let extractedItems = draft.items;
  if (extractedItems.length === 0 && descText && !visionModelUsed.startsWith("groq")) {
    try {
      const groqExtraction = await callGroqTextJson(
        "You are a clinical nutrition analyzer. Extract all foods, portions, and calories. Output strict JSON with zero emojis.",
        extractionPrompt,
        false
      );
      const groqItems = extractItemsFromCandidateDraft(groqExtraction.data);
      if (groqItems.length > 0) {
        extractedItems = groqItems;
        if (typeof groqExtraction.data.mealTitle === "string" && groqExtraction.data.mealTitle.trim()) {
          draft.mealTitle = groqExtraction.data.mealTitle.trim();
        }
        visionModelUsed = groqExtraction.modelUsed;
      }
    } catch {
    }
  }
  if (extractedItems.length === 0 && descText) {
    const textParsed = parseFoodItemsFromText(descText);
    if (textParsed.length > 0) {
      extractedItems = textParsed.map((item, idx) => ({
        name: item.name,
        grams: item.grams,
        estimatedCalories: item.explicitCaloriesPer100g ? Math.round(item.explicitCaloriesPer100g * item.grams / 100) : Math.round(item.grams * 1.5),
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
        yPct: defaultPositions[idx % defaultPositions.length].y
      }));
      if (!draft.mealTitle || draft.mealTitle === "Meal") {
        draft.mealTitle = textParsed.map((t) => t.name).slice(0, 3).join(" & ");
      }
    }
  }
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
          yPct: 45
        }
      ];
    }
  }
  if (extractedItems.length === 0) {
    throw new Error(
      hasImage ? 'Could not identify any food items. Please provide a clear food photo or type a description (e.g., "1 cup oatmeal with berries").' : 'Could not identify any food items in the text. Please specify the food name (e.g., "grilled chicken with rice").'
    );
  }
  const explicitSpecs = parseExplicitFoodCaloriesFromText(descText);
  const foodLibraryUpserts = [];
  const resolvedByIndex = /* @__PURE__ */ new Map();
  const pendingBranded = [];
  const pendingGeneric = [];
  const providersUsed = /* @__PURE__ */ new Set();
  for (let idx = 0; idx < extractedItems.length; idx++) {
    const item = extractedItems[idx];
    const cleanName = cleanIngredientDisplayName(item.name);
    const safeGrams = Math.max(1, roundNum(item.grams));
    const pos = defaultPositions[idx % defaultPositions.length];
    const x = typeof item.xPct === "number" && item.xPct >= 15 && item.xPct <= 85 ? Math.round(item.xPct) : pos.x;
    const y = typeof item.yPct === "number" && item.yPct >= 18 && item.yPct <= 80 ? Math.round(item.yPct) : pos.y;
    const baseDraftFoodItem = {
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
      sourceType: "estimated",
      position: { x, y }
    };
    const explicitSpec = findMatchingExplicitSpec(cleanName, explicitSpecs);
    const geminiExplicitCals = typeof item.explicitCaloriesPer100g === "number" && Number.isFinite(item.explicitCaloriesPer100g) && item.explicitCaloriesPer100g > 0 && item.explicitCaloriesPer100g <= 1200 ? Math.round(item.explicitCaloriesPer100g) : null;
    const explicitCaloriesPer100g = explicitSpec?.caloriesPer100g ?? geminiExplicitCals;
    if (explicitCaloriesPer100g !== null) {
      const per100Factor = 100 / safeGrams;
      const microsPer100 = {};
      for (const [k, v] of Object.entries(baseDraftFoodItem.micronutrients ?? {})) {
        if (typeof v === "number" && v > 0) {
          microsPer100[k] = roundNutrient(v * per100Factor);
        }
      }
      const candidate = {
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
        sourceNote: "Logged with explicit calories"
      };
      foodLibraryUpserts.push(candidate);
      resolvedByIndex.set(
        idx,
        applyFoodLibraryProfileToItem(baseDraftFoodItem, candidate, "Food Library (saved)")
      );
      providersUsed.add("Food Library");
      continue;
    }
    const libraryMatch = findMatchingFoodLibraryItem(cleanName, foodLibrary);
    if (libraryMatch) {
      resolvedByIndex.set(
        idx,
        applyFoodLibraryProfileToItem(baseDraftFoodItem, libraryMatch, "Food Library")
      );
      providersUsed.add("Food Library");
      continue;
    }
    const isBranded = Boolean(item.isBranded) || detectLikelyBrandedFood(cleanName, descText);
    if (isBranded) {
      pendingBranded.push({ idx, item: { ...item, name: cleanName }, cleanName });
    } else {
      pendingGeneric.push({ idx, item: { ...item, name: cleanName }, cleanName });
    }
  }
  const groqFallbackItems = [];
  const geminiEstimateItems = [];
  if (pendingGeneric.length > 0) {
    const usdaOutcomes = await Promise.all(
      pendingGeneric.map(async (entry) => ({
        entry,
        outcome: await lookupUsdaFood(entry.cleanName)
      }))
    );
    for (const { entry, outcome } of usdaOutcomes) {
      const pos = defaultPositions[entry.idx % defaultPositions.length];
      const x = typeof entry.item.xPct === "number" && entry.item.xPct >= 15 && entry.item.xPct <= 85 ? Math.round(entry.item.xPct) : pos.x;
      const y = typeof entry.item.yPct === "number" && entry.item.yPct >= 18 && entry.item.yPct <= 80 ? Math.round(entry.item.yPct) : pos.y;
      if (outcome.status === "found") {
        resolvedByIndex.set(
          entry.idx,
          scaleUsdaToFoodItem(entry.item, entry.cleanName, outcome.per100g, x, y, entry.idx)
        );
        providersUsed.add("USDA FoodData Central");
      } else if (outcome.status === "not_found") {
        geminiEstimateItems.push(entry);
      } else {
        groqFallbackItems.push(entry);
      }
    }
  }
  if (pendingBranded.length > 0) {
    const brandedRes = await verifyNutritionWithGroq(
      pendingBranded.map((b) => b.item),
      true
    );
    if (brandedRes) {
      providersUsed.add(
        brandedRes.usedSearch ? `Branded Web Search (${brandedRes.providerModel})` : `Groq (${brandedRes.providerModel})`
      );
      for (let i = 0; i < pendingBranded.length; i++) {
        const entry = pendingBranded[i];
        const matched = brandedRes.items.find(
          (g) => normalizeFoodName(g.name) === normalizeFoodName(entry.cleanName)
        ) ?? brandedRes.items[i];
        if (matched && matched.verified && matched.calories >= 0) {
          const pos = defaultPositions[entry.idx % defaultPositions.length];
          const fiber = roundNum(matched.fiber ?? entry.item.estimatedFiber);
          const potassiumMg = roundNum(matched.potassiumMg ?? entry.item.estimatedPotassiumMg);
          const sodiumMg = roundNum(matched.sodiumMg ?? entry.item.estimatedSodiumMg);
          const sugarG = roundNum(matched.sugarG ?? entry.item.estimatedSugarG);
          const micros = {
            ...sanitizeMicrosObject(entry.item.micronutrients),
            ...sanitizeMicrosObject(matched.micronutrients),
            fiber,
            potassiumMg,
            sodiumMg,
            sugarG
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
            sourceType: "verified",
            sourceName: matched.sourceName || "Branded Web Search",
            position: { x: pos.x, y: pos.y }
          });
        } else {
          const usdaBranded = await lookupUsdaFood(entry.cleanName, ["Branded"]);
          if (usdaBranded.status === "found") {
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
            providersUsed.add("USDA Branded");
          } else {
            geminiEstimateItems.push(entry);
          }
        }
      }
    } else {
      geminiEstimateItems.push(...pendingBranded);
    }
  }
  if (groqFallbackItems.length > 0) {
    const groqRes = await verifyNutritionWithGroq(
      groqFallbackItems.map((g) => g.item),
      false
    );
    if (groqRes) {
      providersUsed.add(`Groq Fallback (${groqRes.providerModel})`);
      for (let i = 0; i < groqFallbackItems.length; i++) {
        const entry = groqFallbackItems[i];
        const matched = groqRes.items.find(
          (g) => normalizeFoodName(g.name) === normalizeFoodName(entry.cleanName)
        ) ?? groqRes.items[i];
        if (matched && matched.verified && matched.calories >= 0) {
          const pos = defaultPositions[entry.idx % defaultPositions.length];
          const fiber = roundNum(matched.fiber ?? entry.item.estimatedFiber);
          const potassiumMg = roundNum(matched.potassiumMg ?? entry.item.estimatedPotassiumMg);
          const sodiumMg = roundNum(matched.sodiumMg ?? entry.item.estimatedSodiumMg);
          const sugarG = roundNum(matched.sugarG ?? entry.item.estimatedSugarG);
          const micros = {
            ...sanitizeMicrosObject(entry.item.micronutrients),
            ...sanitizeMicrosObject(matched.micronutrients),
            fiber,
            potassiumMg,
            sodiumMg,
            sugarG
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
            sourceType: "verified",
            sourceName: matched.sourceName || "Groq Nutrition Search",
            position: { x: pos.x, y: pos.y }
          });
        } else {
          geminiEstimateItems.push(entry);
        }
      }
    } else {
      geminiEstimateItems.push(...groqFallbackItems);
    }
  }
  if (geminiEstimateItems.length > 0) {
    try {
      const estRes = await estimateUnverifiedWithGemini(
        geminiEstimateItems.map((e) => e.item),
        visionModelUsed
      );
      providersUsed.add(estRes.modelUsed);
      for (let i = 0; i < geminiEstimateItems.length; i++) {
        const entry = geminiEstimateItems[i];
        const est = estRes.items.find(
          (x) => normalizeFoodName(x.name) === normalizeFoodName(entry.cleanName)
        ) ?? estRes.items[i];
        const pos = defaultPositions[entry.idx % defaultPositions.length];
        const estFiber = est ? est.fiber : roundNum(entry.item.estimatedFiber);
        const estPot = est ? est.potassiumMg : roundNum(entry.item.estimatedPotassiumMg);
        const estSod = est ? est.sodiumMg : roundNum(entry.item.estimatedSodiumMg);
        const estSug = est ? est.sugarG : roundNum(entry.item.estimatedSugarG);
        const micros = {
          ...est ? est.micronutrients : sanitizeMicrosObject(entry.item.micronutrients),
          fiber: estFiber,
          potassiumMg: estPot,
          sodiumMg: estSod,
          sugarG: estSug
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
          sourceType: "estimated",
          sourceName: `${estRes.modelUsed} estimate`,
          position: { x: pos.x, y: pos.y }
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
            sugarG: estSug
          },
          sourceType: "estimated",
          sourceName: `${visionModelUsed} estimate`,
          position: { x: pos.x, y: pos.y }
        });
      }
    }
  }
  const finalItems = extractedItems.map((raw, idx) => {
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
      sourceType: "estimated",
      sourceName: `${visionModelUsed} estimate`
    };
  });
  const verifiedCount = finalItems.filter((f) => f.sourceType !== "estimated").length;
  const estimatedCount = finalItems.length - verifiedCount;
  const totals = recalculateMealFromItems(finalItems);
  return {
    mealTitle: draft.mealTitle || "Recognised meal",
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
    ...foodLibraryUpserts.length > 0 ? { foodLibraryUpserts } : {},
    pipelineInfo: {
      visionModel: visionModelUsed,
      verificationProvider: Array.from(providersUsed).join(" + ") || visionModelUsed,
      verifiedCount,
      estimatedCount,
      kosovoTime: kosovo.timeString
    }
  };
}

// server/firestoreCodec.ts
function toFirestoreValue(val) {
  if (val === null || val === void 0) {
    return { nullValue: null };
  }
  if (typeof val === "boolean") {
    return { booleanValue: val };
  }
  if (typeof val === "number") {
    if (!Number.isFinite(val)) {
      return { integerValue: "0" };
    }
    if (Number.isInteger(val)) {
      return { integerValue: String(val) };
    }
    return { doubleValue: val };
  }
  if (typeof val === "string") {
    return { stringValue: val };
  }
  if (Array.isArray(val)) {
    const cleanItems = val.filter((item) => item !== void 0).map((item) => toFirestoreValue(item));
    return cleanItems.length > 0 ? { arrayValue: { values: cleanItems } } : { arrayValue: {} };
  }
  if (typeof val === "object") {
    return { mapValue: { fields: toFirestoreFields(val) } };
  }
  return { stringValue: String(val) };
}
function toFirestoreFields(obj) {
  const fields = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== void 0) {
      fields[key] = toFirestoreValue(value);
    }
  }
  return fields;
}
function fromFirestoreValue(val) {
  if (!val || typeof val !== "object") return void 0;
  if ("nullValue" in val) return null;
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("stringValue" in val) return String(val.stringValue ?? "");
  if ("arrayValue" in val) {
    return Array.isArray(val.arrayValue?.values) ? val.arrayValue.values.map((item) => fromFirestoreValue(item)) : [];
  }
  if ("mapValue" in val) {
    return fromFirestoreFields(val.mapValue?.fields);
  }
  return void 0;
}
function fromFirestoreFields(fields) {
  const out = {};
  if (!fields) return out;
  for (const [key, value] of Object.entries(fields)) {
    const decoded = fromFirestoreValue(value);
    if (decoded !== void 0) {
      out[key] = decoded;
    }
  }
  return out;
}
function sanitizeMicros(map) {
  if (!map) return {};
  const clean = {};
  for (const def of NUTRIENT_DEFINITIONS) {
    const val = map[def.key];
    if (typeof val === "number" && Number.isFinite(val) && val > 0) {
      clean[def.key] = Math.round(val * 100) / 100;
    }
  }
  return clean;
}
function sanitizeMealForFirestore(meal) {
  const cleanItems = meal.items.slice(0, 20).map((it) => {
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
      ...Object.keys(cleanMicros).length > 0 ? { micronutrients: cleanMicros } : {},
      sourceType: it.sourceType,
      ...it.sourceName ? { sourceName: it.sourceName.slice(0, 80) } : {}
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
    loggedAt: meal.loggedAt
  };
}
function sanitizeSupplementForFirestore(sup) {
  return {
    id: sup.id.slice(0, 80),
    name: sup.name.trim().slice(0, 100) || "Supplement",
    nutrients: (sup.nutrients ?? []).slice(0, 20).map((n) => {
      const amount = Number.isFinite(n.amount) ? Math.max(0, n.amount) : 0;
      const canonicalAmount = convertNutrientToCanonical(n.nutrient, amount, n.unit);
      return {
        id: n.id.slice(0, 80),
        nutrient: n.nutrient,
        amount,
        unit: n.unit,
        canonicalAmount
      };
    }).filter((n) => n.amount > 0 && n.canonicalAmount > 0),
    loggedAt: sup.loggedAt
  };
}
function buildMergedDayLogPayload(uid, dateKey, existingRaw, newMeal) {
  const base = existingRaw ? {
    ...createEmptyDayLog(uid, dateKey),
    ...existingRaw,
    userId: uid,
    date: dateKey,
    meals: Array.isArray(existingRaw.meals) ? existingRaw.meals : [],
    supplements: Array.isArray(existingRaw.supplements) ? existingRaw.supplements : []
  } : createEmptyDayLog(uid, dateKey);
  const dedupedMeals = base.meals.some((m) => m.id === newMeal.id) ? base.meals : [...base.meals, newMeal];
  const cleanMeals = dedupedMeals.slice(0, 30).map(sanitizeMealForFirestore);
  const cleanSupplements = (base.supplements ?? []).slice(0, 30).map(sanitizeSupplementForFirestore).filter((s) => s.nutrients.length > 0);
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
      sugarG: acc.sugarG + m.totalSugarG
    }),
    {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      potassiumMg: 0,
      sodiumMg: 0,
      sugarG: 0
    }
  );
  return {
    userId: uid,
    date: dateKey,
    wentToGym: Boolean(base.wentToGym),
    workoutType: (base.workoutType ?? "").slice(0, 100),
    workoutCaloriesBurned: Math.min(4e3, Math.max(0, Math.round(base.workoutCaloriesBurned || 0))),
    weightKg: typeof base.weightKg === "number" && Number.isFinite(base.weightKg) ? Math.min(300, Math.max(30, Math.round(base.weightKg * 10) / 10)) : null,
    waterLiters: Math.min(20, Math.max(0, Math.round((base.waterLiters || 0) * 100) / 100)),
    meals: cleanMeals,
    supplements: cleanSupplements,
    micronutrients: dayMicronutrients,
    totalCalories: Math.min(2e4, Math.max(0, totals.calories)),
    totalProtein: Math.min(1e3, Math.max(0, totals.protein)),
    totalCarbs: Math.min(2e3, Math.max(0, totals.carbs)),
    totalFat: Math.min(1e3, Math.max(0, totals.fat)),
    totalFiber: Math.min(500, Math.max(0, Math.round(dayMicronutrients.fiber ?? totals.fiber))),
    totalPotassiumMg: Math.min(
      2e4,
      Math.max(0, Math.round(dayMicronutrients.potassiumMg ?? totals.potassiumMg))
    ),
    totalSodiumMg: Math.min(
      2e4,
      Math.max(0, Math.round(dayMicronutrients.sodiumMg ?? totals.sodiumMg))
    ),
    totalSugarG: Math.min(1e3, Math.max(0, Math.round(dayMicronutrients.sugarG ?? totals.sugarG))),
    confirmedFasting: false,
    estimatedFromAverage: Boolean(base.estimatedFromAverage),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function buildFoodLibraryRestPayload(uid, candidate, existingItem) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const cleanName = candidate.name.trim().slice(0, 120) || "Custom food";
  const normalizedName = (normalizeFoodName(cleanName) || "custom food").slice(0, 120);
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
    ...typeof candidate.fiberPer100g === "number" ? { fiberPer100g: Math.min(120, Math.max(0, Math.round(candidate.fiberPer100g * 10) / 10)) } : {},
    ...typeof candidate.potassiumMgPer100g === "number" ? {
      potassiumMgPer100g: Math.min(
        1e4,
        Math.max(0, Math.round(candidate.potassiumMgPer100g))
      )
    } : {},
    ...typeof candidate.sodiumMgPer100g === "number" ? {
      sodiumMgPer100g: Math.min(4e4, Math.max(0, Math.round(candidate.sodiumMgPer100g)))
    } : {},
    ...typeof candidate.sugarGPer100g === "number" ? { sugarGPer100g: Math.min(120, Math.max(0, Math.round(candidate.sugarGPer100g * 10) / 10)) } : {},
    ...Object.keys(cleanMicros).length > 0 ? { micronutrientsPer100g: cleanMicros } : {},
    ...candidate.sourceNote ? { sourceNote: candidate.sourceNote.slice(0, 120) } : {},
    createdAt: typeof existingItem?.createdAt === "string" && existingItem.createdAt ? existingItem.createdAt : now,
    updatedAt: now
  };
}

// firebase-applet-config.json
var firebase_applet_config_default = {
  projectId: "gen-lang-client-0779010200",
  appId: "1:644287127229:web:01779a39aeb309b981a1d4",
  apiKey: "AIzaSyAlS6gP9zgRczO98bOdVm8sj1czFL6uA6Y",
  authDomain: "gen-lang-client-0779010200.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-sprig-2910ceda-7777-41c4-9770-d5c5cf2b437e",
  storageBucket: "gen-lang-client-0779010200.firebasestorage.app",
  messagingSenderId: "644287127229",
  measurementId: "",
  oAuthClientId: "644287127229-v608tusicq0424s67jj3s8vp59ogr1sj.apps.googleusercontent.com",
  recaptchaSiteKey: ""
};

// server/firestoreRest.ts
var FIRESTORE_PROJECT_ID = firebase_applet_config_default.projectId;
var FIRESTORE_DATABASE_ID = firebase_applet_config_default.firestoreDatabaseId || "(default)";
var FIREBASE_WEB_API_KEY = firebase_applet_config_default.apiKey;
function firestoreDocumentUrl(docPath) {
  const cleanPath = docPath.replace(/^\/+/, "");
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIRESTORE_PROJECT_ID
  )}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents/${cleanPath}`;
}
async function verifyFirebaseIdToken(idToken) {
  const trimmed = idToken.trim();
  if (!trimmed || trimmed.length > 16384 || trimmed.split(".").length !== 3) {
    throw new Error("Invalid authentication token.");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5e3);
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        FIREBASE_WEB_API_KEY
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: trimmed }),
        signal: controller.signal
      }
    );
    clearTimeout(timer);
    if (!res.ok) {
      throw new Error(`Authentication check failed (${res.status}).`);
    }
    const data = await res.json();
    const user = data.users?.[0];
    if (!user?.localId) {
      throw new Error("Unauthenticated user token.");
    }
    if (!user.emailVerified) {
      throw new Error("Verified Google account email is required.");
    }
    return { uid: user.localId, email: user.email };
  } catch (err) {
    clearTimeout(timer);
    throw err instanceof Error ? err : new Error("Failed to verify Firebase ID token.");
  }
}
async function getFirestoreDocRest(docPath, idToken) {
  const res = await fetch(firestoreDocumentUrl(docPath), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${idToken}`
    }
  });
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Firestore GET ${docPath} failed (${res.status}): ${errText.slice(0, 180)}`);
  }
  const docJson = await res.json();
  return fromFirestoreFields(docJson.fields);
}
async function setFirestoreDocRest(docPath, data, idToken) {
  const res = await fetch(firestoreDocumentUrl(docPath), {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`
    },
    body: JSON.stringify({
      fields: toFirestoreFields(data)
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Firestore SET ${docPath} failed (${res.status}): ${errText.slice(0, 200)}`);
  }
}
async function patchFirestoreDocRest(docPath, updates, idToken) {
  const keys = Object.keys(updates).filter((k) => updates[k] !== void 0);
  if (keys.length === 0) return;
  const params = new URLSearchParams();
  for (const key of keys) {
    params.append("updateMask.fieldPaths", key);
  }
  const res = await fetch(`${firestoreDocumentUrl(docPath)}?${params.toString()}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`
    },
    body: JSON.stringify({
      fields: toFirestoreFields(updates)
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Firestore PATCH ${docPath} failed (${res.status}): ${errText.slice(0, 200)}`);
  }
}

// server/backgroundMealWorker.ts
var dayWriteLocks = /* @__PURE__ */ new Map();
async function withUserDayLock(lockKey, task) {
  const prev = dayWriteLocks.get(lockKey) ?? Promise.resolve();
  let releaseCurrent;
  const currentGate = new Promise((res) => {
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
async function processBackgroundMealJob(input) {
  const pendingPath = `users/${input.uid}/pendingMeals/${input.jobId}`;
  const dayPath = `users/${input.uid}/days/${input.targetDateKey}`;
  try {
    await patchFirestoreDocRest(
      pendingPath,
      {
        status: "processing",
        errorMessage: null,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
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
      foodLibrary: input.foodLibrary
    });
    const mealId = `meal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const totals = recalculateMealFromItems(analysis.items);
    const newMeal = {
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
      loggedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await withUserDayLock(`${input.uid}:${input.targetDateKey}`, async () => {
      const existingDay = await getFirestoreDocRest(dayPath, input.idToken);
      const mergedDay = buildMergedDayLogPayload(
        input.uid,
        input.targetDateKey,
        existingDay,
        newMeal
      );
      await setFirestoreDocRest(
        dayPath,
        mergedDay,
        input.idToken
      );
    });
    if (Array.isArray(analysis.foodLibraryUpserts) && analysis.foodLibraryUpserts.length > 0) {
      for (const candidate of analysis.foodLibraryUpserts) {
        try {
          const tentative = buildFoodLibraryRestPayload(input.uid, candidate);
          const libPath = `users/${input.uid}/foodLibrary/${tentative.id}`;
          const existingItem = await getFirestoreDocRest(
            libPath,
            input.idToken
          );
          const payload = buildFoodLibraryRestPayload(input.uid, candidate, existingItem);
          await setFirestoreDocRest(
            libPath,
            payload,
            input.idToken
          );
        } catch (libErr) {
          console.warn(
            "[BackgroundWorker] Non-fatal Food Library write error:",
            libErr instanceof Error ? libErr.message : String(libErr)
          );
        }
      }
    }
    await patchFirestoreDocRest(
      pendingPath,
      {
        status: "completed",
        loggedMealId: mealId,
        loggedMealTitle: analysis.mealTitle.slice(0, 120),
        loggedMealSlot: analysis.mealSlot,
        loggedCalories: totals.calories,
        errorMessage: null,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      },
      input.idToken
    );
    return {
      ok: true,
      jobId: input.jobId,
      loggedMealId: mealId,
      result: analysis
    };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : "Background meal logging failed.";
    const message = rawMsg.slice(0, 480);
    console.error(`[BackgroundWorker] Job ${input.jobId} failed:`, message);
    try {
      await patchFirestoreDocRest(
        pendingPath,
        {
          status: "failed",
          errorMessage: message,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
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
      error: message
    };
  }
}

// server/vercel/httpUtils.ts
var MAX_BODY_BYTES = 16 * 1024 * 1024;
function sendJson(res, statusCode, payload) {
  try {
    if (typeof res.status === "function" && typeof res.json === "function") {
      const statusRes = res.status(statusCode);
      if (statusRes && typeof statusRes.json === "function") {
        statusRes.json(payload);
        return;
      }
      res.json(payload);
      return;
    }
    const body = JSON.stringify(payload);
    res.statusCode = statusCode;
    if (typeof res.setHeader === "function") {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
    }
    if (typeof res.end === "function") {
      res.end(body);
    }
  } catch (err) {
    console.error("[sendJson error]", err);
    try {
      res.statusCode = statusCode;
      res.end(JSON.stringify(payload));
    } catch {
    }
  }
}
async function readJsonBody(req) {
  let preParsed;
  try {
    preParsed = req.body;
  } catch {
    preParsed = void 0;
  }
  if (preParsed !== void 0 && preParsed !== null) {
    if (typeof preParsed === "string") {
      try {
        const parsed = JSON.parse(preParsed);
        return parsed && typeof parsed === "object" ? parsed : {};
      } catch {
        return {};
      }
    }
    if (Buffer.isBuffer(preParsed)) {
      try {
        const parsed = JSON.parse(preParsed.toString("utf8"));
        return parsed && typeof parsed === "object" ? parsed : {};
      } catch {
        return {};
      }
    }
    if (typeof preParsed === "object") {
      return preParsed;
    }
    return {};
  }
  if (typeof req[Symbol.asyncIterator] !== "function" || req.readableEnded || req.destroyed) {
    return {};
  }
  try {
    const chunks = [];
    let totalBytes = 0;
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        throw new Error("Request payload exceeds maximum allowed size.");
      }
      chunks.push(buf);
    }
    const raw = Buffer.concat(chunks).toString("utf8").trim();
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

// server/vercel/analyze-meal-job.ts
var VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
var VALID_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
function setCorsHeaders(res) {
  if (typeof res.setHeader === "function") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }
}
async function handler(req, res) {
  setCorsHeaders(res);
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    if (typeof res.end === "function") res.end();
    return;
  }
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }
  try {
    const authHeader = req.headers?.authorization ?? "";
    const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!bearerMatch?.[1]) {
      sendJson(res, 401, { error: "Authorization Bearer token is required." });
      return;
    }
    const idToken = bearerMatch[1].trim();
    const { uid } = await verifyFirebaseIdToken(idToken);
    const body = await readJsonBody(req);
    const jobId = typeof body.jobId === "string" ? body.jobId.trim() : "";
    if (!VALID_ID_REGEX.test(jobId)) {
      sendJson(res, 400, { error: "Valid jobId is required." });
      return;
    }
    const targetDateKey = typeof body.targetDateKey === "string" && VALID_DATE_REGEX.test(body.targetDateKey) ? body.targetDateKey : getKosovoDateInfo().dateKey;
    const foodLibrary = Array.isArray(body.foodLibrary) ? body.foodLibrary : Array.isArray(body.profileContext?.foodLibrary) ? body.profileContext.foodLibrary : [];
    const outcome = await processBackgroundMealJob({
      uid,
      idToken,
      jobId,
      targetDateKey,
      imageBase64: typeof body.imageBase64 === "string" ? body.imageBase64 : void 0,
      mimeType: typeof body.mimeType === "string" ? body.mimeType : void 0,
      description: typeof body.description === "string" ? body.description : void 0,
      mealSlot: body.mealSlot,
      foodLibrary,
      profileContext: body.profileContext
    });
    if (!outcome.ok) {
      sendJson(res, 502, {
        accepted: false,
        mode: "sync",
        jobId,
        error: outcome.error || "Background meal logging failed."
      });
      return;
    }
    sendJson(res, 200, {
      accepted: true,
      mode: "sync",
      jobId,
      loggedMealId: outcome.loggedMealId,
      result: outcome.result
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to process background meal job.";
    console.error("[Vercel Analyze meal job error]", message);
    sendJson(res, 502, { error: message });
  }
}
export {
  handler as default
};
