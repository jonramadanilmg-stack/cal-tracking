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
function getCoachDefinition(id) {
  if (id && COACH_MAP[id]) {
    return COACH_MAP[id];
  }
  return COACH_MAP.bryan_johnson;
}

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
var ACTIVITY_MULTIPLIERS = {
  Sedentary: 1.2,
  Light: 1.375,
  Moderate: 1.55,
  Active: 1.725,
  "Very Active": 1.9
};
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
function formatNutrientValue(value) {
  if (!Number.isFinite(value) || value <= 0) return "0";
  if (value >= 100) return Math.round(value).toLocaleString("en-US");
  if (value >= 10) return (Math.round(value * 10) / 10).toString();
  return (Math.round(value * 100) / 100).toString();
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
function formatKosovoTimeHM(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Belgrade",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).formatToParts(date);
  const rawHour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}
function calculateDayTotals(meals, supplements) {
  const base = meals.reduce(
    (acc, meal) => ({
      calories: acc.calories + roundNum(meal.totalCalories),
      protein: acc.protein + roundNum(meal.totalProtein),
      carbs: acc.carbs + roundNum(meal.totalCarbs),
      fat: acc.fat + roundNum(meal.totalFat),
      fiber: acc.fiber + roundNum(meal.totalFiber),
      potassiumMg: acc.potassiumMg + roundNum(meal.totalPotassiumMg),
      sodiumMg: acc.sodiumMg + roundNum(meal.totalSodiumMg),
      sugarG: acc.sugarG + roundNum(meal.totalSugarG)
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
  const micronutrients = calculateDayMicronutrients(meals, supplements);
  return {
    ...base,
    fiber: roundNum(micronutrients.fiber ?? base.fiber),
    potassiumMg: roundNum(micronutrients.potassiumMg ?? base.potassiumMg),
    sodiumMg: roundNum(micronutrients.sodiumMg ?? base.sodiumMg),
    sugarG: roundNum(micronutrients.sugarG ?? base.sugarG),
    micronutrients
  };
}
function calculateBMI(weightKg, heightCm) {
  const heightM = Math.max(1, heightCm) / 100;
  const bmi = weightKg / (heightM * heightM);
  return Math.round(bmi * 10) / 10;
}
function calculateMacrosForCalories(profile, targetCalories, wentToGymToday = false) {
  const blockers = new Set((profile.calorieBlockers ?? []).map((b) => b.toLowerCase()));
  const highProteinMode = blockers.has("high protein");
  const proteinPerKg = highProteinMode || wentToGymToday ? 2 : 1.7;
  const protein = Math.max(60, Math.round(profile.currentWeightKg * proteinPerKg));
  const fatCals = Math.round(targetCalories * 0.27);
  const fat = Math.max(35, Math.round(fatCals / 9));
  const remainingCals = Math.max(200, targetCalories - protein * 4 - fat * 9);
  const carbs = Math.round(remainingCals / 4);
  return { protein, carbs, fat };
}
function calculateAdaptiveTargets(profile, wentToGymToday = false) {
  const sexOffset = profile.sex === "male" ? 5 : profile.sex === "female" ? -161 : -78;
  const bmr = Math.round(
    10 * profile.currentWeightKg + 6.25 * profile.heightCm - 5 * profile.age + sexOffset
  );
  const multiplier = ACTIVITY_MULTIPLIERS[profile.activityLevel] ?? 1.55;
  const tdee = Math.round(bmr * multiplier);
  const bmi = calculateBMI(profile.currentWeightKg, profile.heightCm);
  const maintenanceCalories = typeof profile.customMaintenanceKcal === "number" && Number.isFinite(profile.customMaintenanceKcal) ? Math.max(800, Math.min(6e3, Math.round(profile.customMaintenanceKcal))) : tdee;
  const paceDeltaDaily = Math.round(profile.weeklyPaceKg * 7700 / 7);
  const autoDailyGoal = Math.max(1200, Math.min(5500, maintenanceCalories + paceDeltaDaily));
  const baseCalories = profile.customBaselineEnabled ? Math.max(800, Math.min(6e3, Math.round(profile.calories))) : autoDailyGoal;
  const trainingBonus = wentToGymToday ? roundNum(profile.trainingBonusKcal) : 0;
  const effectiveCalories = baseCalories + trainingBonus;
  const blockers = new Set((profile.calorieBlockers ?? []).map((b) => b.toLowerCase()));
  const lowSugarMode = blockers.has("low added sugar");
  let protein = profile.protein;
  let carbs = profile.carbs;
  let fat = profile.fat;
  if (!profile.customBaselineEnabled) {
    const derived = calculateMacrosForCalories(profile, effectiveCalories, wentToGymToday);
    protein = derived.protein;
    carbs = derived.carbs;
    fat = derived.fat;
  } else if (wentToGymToday && trainingBonus > 0) {
    carbs = profile.carbs + Math.round(trainingBonus * 0.75 / 4);
    protein = profile.protein + Math.round(trainingBonus * 0.25 / 4);
  }
  const bmiActiveFactor = bmi >= 27 ? 1.05 : 1;
  return {
    maintenanceCalories,
    paceDeltaDaily,
    baseCalories,
    effectiveCalories,
    protein,
    carbs,
    fat,
    fiberTarget: Math.max(25, Math.round(effectiveCalories / 1e3 * 14)),
    potassiumTargetMg: Math.round(
      (profile.sex === "female" ? 2800 : 3400) * bmiActiveFactor + (wentToGymToday ? 300 : 0)
    ),
    sodiumLimitMg: wentToGymToday ? 2500 : 2300,
    sugarLimitG: lowSugarMode ? 20 : Math.min(35, Math.max(22, Math.round(effectiveCalories * 0.05 / 4))),
    bmr,
    tdee,
    bmi
  };
}
function calculateBiometricNutrientTargets(profile, wentToGymToday = false) {
  const adaptive = calculateAdaptiveTargets(profile, wentToGymToday);
  const bmi = adaptive.bmi;
  const age = profile.age;
  const isMale = profile.sex === "male";
  const isFemale = profile.sex === "female";
  const weightKg = profile.currentWeightKg;
  const activeTraining = wentToGymToday || profile.activityLevel === "Active" || profile.activityLevel === "Very Active";
  const vitDBmiMultiplier = bmi >= 30 ? 1.5 : bmi >= 25 ? 1.25 : 1;
  const fatSolubleBmiFactor = bmi >= 30 ? 1.15 : bmi >= 25 ? 1.07 : 1;
  const oxidativeBmiFactor = bmi >= 30 ? 1.15 : bmi >= 25 ? 1.05 : 1;
  const metabolicRateFactor = Math.max(0.85, Math.min(1.4, adaptive.effectiveCalories / 2100));
  const trainingFactor = wentToGymToday ? 1.12 : activeTraining ? 1.06 : 1;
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
    vitaminB5Mg: roundNutrient(5 * (activeTraining ? 1.1 : 1)),
    vitaminB6Mg: roundNutrient((age > 50 ? isMale ? 1.7 : 1.5 : 1.3) * (profile.protein > 130 ? 1.15 : 1)),
    vitaminB7Mcg: roundNutrient(30 * (activeTraining ? 1.1 : 1)),
    vitaminB9Mcg: roundNutrient(400 * (bmi >= 30 ? 1.1 : 1)),
    vitaminB12Mcg: roundNutrient(age >= 50 ? 3.2 : 2.4),
    // Minerals (13)
    calciumMg: roundNutrient(age >= 71 || isFemale && age >= 51 ? 1200 : 1e3),
    ironMg: roundNutrient((isFemale && age < 51 ? 18 : 8) * (wentToGymToday ? 1.1 : 1)),
    magnesiumMg: roundNutrient(
      Math.max(
        isMale ? age >= 31 ? 420 : 400 : isFemale ? age >= 31 ? 320 : 310 : 365,
        Math.round(weightKg * 5)
      ) + (wentToGymToday ? 35 : 0)
    ),
    phosphorusMg: roundNutrient(age < 19 ? 1250 : 700),
    potassiumMg: adaptive.potassiumTargetMg,
    sodiumMg: adaptive.sodiumLimitMg,
    zincMg: roundNutrient((isMale ? 11 : isFemale ? 8 : 9.5) * (wentToGymToday ? 1.15 : 1)),
    copperMcg: roundNutrient(900 * (activeTraining ? 1.05 : 1)),
    manganeseMg: roundNutrient(isMale ? 2.3 : isFemale ? 1.8 : 2),
    seleniumMcg: roundNutrient(55 * (bmi >= 30 ? 1.1 : 1)),
    iodineMcg: 150,
    chromiumMcg: roundNutrient(isMale ? age > 50 ? 30 : 35 : isFemale ? age > 50 ? 20 : 25 : 30),
    molybdenumMcg: 45
  };
}
function shiftDateKeyUtc(dateKey, deltaDays) {
  const d = /* @__PURE__ */ new Date(`${dateKey}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}
function computeNutrientPoolStatus(days, targetDateKey, profile) {
  const dayByKey = /* @__PURE__ */ new Map();
  let earliestDate = targetDateKey;
  for (const d of days) {
    dayByKey.set(d.date, d);
    if (d.date < earliestDate && d.date <= targetDateKey) {
      earliestDate = d.date;
    }
  }
  const minLookbackDate = shiftDateKeyUtc(targetDateKey, -365);
  const startDate = earliestDate < minLookbackDate ? minLookbackDate : earliestDate;
  const timelineKeys = [];
  let cursor = startDate;
  while (cursor <= targetDateKey && timelineKeys.length <= 370) {
    timelineKeys.push(cursor);
    cursor = shiftDateKeyUtc(cursor, 1);
  }
  if (timelineKeys.length === 0) {
    timelineKeys.push(targetDateKey);
  }
  const dailyTotalsByKey = /* @__PURE__ */ new Map();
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
    if (def.retention === "daily") {
      const todayMap = dailyTotalsByKey.get(targetDateKey) ?? {};
      const todayIntake2 = roundNutrient(todayMap[def.key] ?? 0);
      const pct2 = target > 0 ? Math.min(200, Math.round(todayIntake2 / target * 100)) : 0;
      return {
        key: def.key,
        definition: def,
        todayIntake: todayIntake2,
        carriedInPool: 0,
        effectiveAvailable: todayIntake2,
        endOfDayPool: 0,
        target,
        pct: pct2,
        daysReserveLeft: 0
      };
    }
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
    const pct = target > 0 ? Math.min(200, Math.round(effectiveAvailable / target * 100)) : 0;
    const daysReserveLeft = target > 0 ? Math.round(endOfDayPool / target * 10) / 10 : 0;
    return {
      key: def.key,
      definition: def,
      todayIntake,
      carriedInPool: carriedIntoTargetDay,
      effectiveAvailable,
      endOfDayPool,
      target,
      pct,
      daysReserveLeft
    };
  });
}
function calculateRemaining(targets, totals) {
  return {
    kcalLeft: Math.max(0, targets.calories - totals.calories),
    kcalOver: Math.max(0, totals.calories - targets.calories),
    proteinLeft: Math.max(0, targets.protein - totals.protein),
    carbsLeft: Math.max(0, targets.carbs - totals.carbs),
    fatLeft: Math.max(0, targets.fat - totals.fat),
    progressRatio: targets.calories > 0 ? Math.min(1, totals.calories / targets.calories) : 0
  };
}
function formatSingleDayDetailedCoachLines(dateKey, days, dayByKey, profile, todayKey, earliestFoodDate) {
  const lines = [];
  const log = dayByKey.get(dateKey);
  const hasFood = Boolean(log && (log.meals.length > 0 || log.totalCalories > 0));
  const hasActivity = Boolean(
    log && (log.wentToGym || log.weightKg !== null || log.waterLiters > 0 || (log.supplements?.length ?? 0) > 0 || log.confirmedFasting)
  );
  const shouldImpute = dateKey < todayKey && !hasFood && !log?.confirmedFasting && earliestFoodDate !== null && dateKey >= earliestFoodDate;
  if (log && (hasFood || hasActivity)) {
    const statusTag = log.estimatedFromAverage ? "estimated_avg" : log.confirmedFasting && !hasFood ? "confirmed_fasting" : hasFood ? "logged" : "activity_only";
    const gymStr = log.wentToGym ? `Yes(${log.workoutType || "Gym"},${log.workoutCaloriesBurned}kcal)` : "No";
    const wtStr = log.weightKg !== null ? `${log.weightKg}kg` : "-";
    lines.push(
      `[${dateKey}] ${statusTag} | gym:${gymStr} | wt:${wtStr} | water:${log.waterLiters}L | ${log.totalCalories}kcal (${log.totalProtein}P/${log.totalCarbs}C/${log.totalFat}F)`
    );
    if (log.meals.length > 0) {
      const mealParts = log.meals.map((m) => {
        const hm = formatKosovoTimeHM(m.loggedAt) || "--:--";
        const itemDetails = m.items && m.items.length > 0 ? m.items.map((it) => `${it.name} ${it.grams}g(${it.calories}kcal)`).join(", ") : m.title;
        return `${m.slot}@${hm} "${m.title}"[${m.totalCalories}kcal]: ${itemDetails}`;
      });
      lines.push(`  Foods: ${mealParts.join(" | ")}`);
    } else if (log.confirmedFasting) {
      lines.push("  Foods: Confirmed 0 kcal fasting day by user.");
    }
    if (log.supplements && log.supplements.length > 0) {
      const suppText = log.supplements.map(
        (s) => `${s.name}(${s.nutrients.map((n) => `${n.amount}${n.unit} ${NUTRIENT_DEF_MAP[n.nutrient]?.shortLabel ?? n.nutrient}`).join("+")})`
      ).join("; ");
      lines.push(`  Supps: ${suppText}`);
    }
    if (hasFood || (log.supplements?.length ?? 0) > 0) {
      const micros = calculateDayMicronutrients(log.meals, log.supplements);
      const dayTargets = calculateBiometricNutrientTargets(profile, log.wentToGym);
      const presentTokens = [];
      const zeroTokens = [];
      for (const def of NUTRIENT_DEFINITIONS) {
        const val = roundNutrient(micros[def.key] ?? 0);
        const target = dayTargets[def.key];
        if (val > 0) {
          const pct = target > 0 ? Math.round(val / target * 100) : 0;
          presentTokens.push(`${def.shortLabel}:${formatNutrientValue(val)}${def.unit}(${pct}%)`);
        } else {
          zeroTokens.push(def.shortLabel);
        }
      }
      lines.push(
        `  Vitamins&Minerals(>0): ${presentTokens.length > 0 ? presentTokens.join(", ") : "None"}`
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
function formatSingleDayCompactCoachLine(dateKey, days, dayByKey, profile, todayKey, earliestFoodDate) {
  const log = dayByKey.get(dateKey);
  const hasFood = Boolean(log && (log.meals.length > 0 || log.totalCalories > 0));
  const hasActivity = Boolean(
    log && (log.wentToGym || log.weightKg !== null || (log.supplements?.length ?? 0) > 0 || log.confirmedFasting)
  );
  const shouldImpute = dateKey < todayKey && !hasFood && !log?.confirmedFasting && earliestFoodDate !== null && dateKey >= earliestFoodDate;
  if (log && (hasFood || hasActivity)) {
    const mealStr = log.meals.length > 0 ? log.meals.map((m) => `${m.slot[0]}:${m.title}(${m.totalCalories})`).join("; ") : log.confirmedFasting ? "fast(0kcal)" : "no-meals";
    const suppStr = log.supplements && log.supplements.length > 0 ? ` | supps:${log.supplements.map((s) => s.name).join(",")}` : "";
    const wtStr = log.weightKg !== null ? ` | wt:${log.weightKg}kg` : "";
    const gymStr = log.wentToGym ? ` | gym:${log.workoutType || "Yes"}` : "";
    return `[${dateKey}] ${log.totalCalories}kcal(${log.totalProtein}/${log.totalCarbs}/${log.totalFat})${wtStr}${gymStr} | ${mealStr}${suppStr}`;
  }
  if (shouldImpute) {
    const est = estimateMissingDailyCalories(days, profile, dateKey);
    return `[${dateKey}] ~${est.calories}kcal(auto-est ${est.sourceLabel})`;
  }
  return null;
}
function buildCoachLightweightOverview(days, profile, todayKey = getKosovoDateInfo().dateKey) {
  const targets = calculateAdaptiveTargets(profile, false);
  const weeklyBudget = computeWeeklyCalorieBudget(days, profile, todayKey);
  const strictness = AI_STRICTNESS_MAP[profile.aiStrictness ?? "normal"] ?? AI_STRICTNESS_MAP.normal;
  const coach = getCoachDefinition(profile.selectedCoach);
  const cheatStatusToken = weeklyBudget.cheatDayUsed ? `USED on ${weeklyBudget.cheatDayDate} (${weeklyBudget.cheatDayCalories}kcal, +${weeklyBudget.cheatDayOverMaintenanceKcal}kcal over maint)` : `AVAILABLE (triggers when a day reaches >=${weeklyBudget.todayCheatThresholdCalories}kcal, maint+100)`;
  const cutoffDate = shiftDateKeyUtc(todayKey, -29);
  const dayByKey = /* @__PURE__ */ new Map();
  let earliestFoodDate = null;
  for (const d of days) {
    dayByKey.set(d.date, d);
    if (d.meals.length > 0 || d.totalCalories > 0 || d.confirmedFasting) {
      if (earliestFoodDate === null || d.date < earliestFoodDate) {
        earliestFoodDate = d.date;
      }
    }
  }
  const indexTokens = [];
  let cursor = cutoffDate;
  let count = 0;
  while (cursor <= todayKey && count < 31) {
    count++;
    const log = dayByKey.get(cursor);
    const hasFood = Boolean(log && (log.meals.length > 0 || log.totalCalories > 0));
    const hasActivity = Boolean(
      log && (log.wentToGym || log.weightKg !== null || (log.supplements?.length ?? 0) > 0 || log.confirmedFasting)
    );
    const shouldImpute = cursor < todayKey && !hasFood && !log?.confirmedFasting && earliestFoodDate !== null && cursor >= earliestFoodDate;
    const wd = formatShortWeekday(cursor);
    if (log && (hasFood || hasActivity)) {
      const parts = [];
      if (log.confirmedFasting && !hasFood) {
        parts.push("fast(0kcal)");
      } else if (hasFood) {
        parts.push(`${log.estimatedFromAverage ? "~" : ""}${log.totalCalories}kcal`);
        if (log.meals.length > 0) parts.push(`${log.meals.length}m`);
      }
      if ((log.supplements?.length ?? 0) > 0) parts.push(`${log.supplements.length}s`);
      if (log.wentToGym) parts.push("gym");
      if (log.weightKg !== null) parts.push(`${log.weightKg}kg`);
      indexTokens.push(`${cursor}(${wd}):${parts.join(",")}`);
    } else if (shouldImpute) {
      const est = estimateMissingDailyCalories(days, profile, cursor);
      indexTokens.push(`${cursor}(${wd}):~${est.calories}kcal(est)`);
    }
    cursor = shiftDateKeyUtc(cursor, 1);
  }
  const earlierMonthsMap = /* @__PURE__ */ new Map();
  for (const d of days) {
    if (d.date < cutoffDate) {
      const hasAny = d.meals.length > 0 || d.totalCalories > 0 || d.wentToGym || d.weightKg !== null || (d.supplements?.length ?? 0) > 0 || d.confirmedFasting;
      if (!hasAny) continue;
      const ym = d.date.slice(0, 7);
      const curr = earlierMonthsMap.get(ym) ?? {
        loggedCount: 0,
        kcalSum: 0,
        kcalDays: 0,
        gymCount: 0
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
  const lines = [
    `PROFILE: age=${profile.age}, sex=${profile.sex}, height=${profile.heightCm}cm, weight=${profile.currentWeightKg}kg->${profile.goalWeightKg}kg, bmi=${targets.bmi}, pace=${profile.weeklyPaceKg}kg/wk, activity=${profile.activityLevel}, maintenanceBaseline=${targets.maintenanceCalories}kcal(${typeof profile.customMaintenanceKcal === "number" ? "custom" : "auto-TDEE"}), dailyTarget=${targets.baseCalories}kcal(${profile.customBaselineEnabled ? "custom-goal" : "pace-adjusted"}), gymBonus=+${profile.trainingBonusKcal}kcal`,
    `SELECTED_COACH: ${coach.name} (${coach.id}) | AI_STRICTNESS: ${strictness.label} (${strictness.value})`,
    `WEEKLY_BUDGET (${weeklyBudget.weekStartDate}..${weeklyBudget.weekEndDate}): weeklyTarget=${weeklyBudget.weeklyTargetCalories}kcal | eaten=${weeklyBudget.weeklyConsumedCalories}kcal | remainingWeek=${weeklyBudget.weeklyRemainingCalories}kcal | todayRebalancedTarget=${weeklyBudget.todayRebalancedTargetCalories}kcal | futureDailyPace=${weeklyBudget.futureRebalancedDailyTargetCalories ?? weeklyBudget.todayRebalancedTargetCalories}kcal/d | CHEAT_DAY(+100_over_maint)=${cheatStatusToken}`,
    `USER_NOTES: ${profile.aiNotes.trim() || "None"}`,
    `LAST_30_DAYS_INDEX (${cutoffDate}..${todayKey}; m=meals, s=supps \u2014 foods & 28 vitamins omitted to save tokens; request ANY date/range/month via lookupDates or [[FETCH_DAYS:...]]):`,
    indexTokens.length > 0 ? indexTokens.join(" | ") : "(No logs recorded in the past 30 days)"
  ];
  if (earlierMonthsMap.size > 0) {
    const earlierSummaryTokens = Array.from(earlierMonthsMap.entries()).sort(([a], [b]) => b.localeCompare(a)).slice(0, 24).map(([ym, stats]) => {
      const avgStr = stats.kcalDays > 0 ? `,avg${Math.round(stats.kcalSum / stats.kcalDays)}kcal` : "";
      const gymStr = stats.gymCount > 0 ? `,${stats.gymCount}gym` : "";
      return `${ym}:${stats.loggedCount}d${avgStr}${gymStr}`;
    });
    lines.push(
      `EARLIER_MONTHS_INDEX (older than 30d; pass "YYYY-MM" or "YYYY-MM-DD" in lookupDates to inspect): ${earlierSummaryTokens.join(" | ")}`
    );
  }
  return lines.join("\n");
}
var ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
var ISO_MONTH_ONLY_REGEX = /^\d{4}-\d{2}$/;
var FETCH_DAYS_TAG_REGEX = /\[\[\s*FETCH_DAYS\s*:\s*([^\]]+)\s*\]\]/gi;
function expandCoachLookupDateTokens(rawTokens, todayKey, maxDays = 31, availableDays) {
  const expanded = [];
  const seen = /* @__PURE__ */ new Set();
  const minAllowedDate = "2020-01-01";
  const pushDate = (dateKey) => {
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
    if (upper === "TODAY") {
      pushDate(todayKey);
      continue;
    }
    if (upper === "YESTERDAY") {
      pushDate(shiftDateKeyUtc(todayKey, -1));
      continue;
    }
    if (upper === "LAST_7_DAYS" || upper === "LAST7DAYS") {
      for (let off = -6; off <= 0; off++) {
        pushDate(shiftDateKeyUtc(todayKey, off));
      }
      continue;
    }
    if (ISO_MONTH_ONLY_REGEX.test(cleaned)) {
      const monthPrefix = `${cleaned}-`;
      const monthMatches = (availableDays ?? []).filter(
        (d) => d.date.startsWith(monthPrefix) && d.date <= todayKey && (d.meals.length > 0 || d.totalCalories > 0 || d.wentToGym || d.weightKg !== null || (d.supplements?.length ?? 0) > 0 || d.confirmedFasting)
      ).map((d) => d.date).sort((a, b) => a.localeCompare(b));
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
function extractCoachLookupDates(text, jsonLookupDates, todayKey, maxDays = 31, availableDays) {
  const tokens = [];
  if (Array.isArray(jsonLookupDates)) {
    for (const item of jsonLookupDates) {
      if (typeof item === "string" && item.trim()) {
        for (const part of item.split(/[,\s]+/)) {
          if (part.trim()) tokens.push(part.trim());
        }
      }
    }
  }
  if (typeof text === "string" && text.trim()) {
    let match;
    const regex = new RegExp(FETCH_DAYS_TAG_REGEX.source, "gi");
    while ((match = regex.exec(text)) !== null) {
      const payload = match[1] ?? "";
      for (const part of payload.split(/[,\s;]+/)) {
        if (part.trim()) tokens.push(part.trim());
      }
    }
  }
  return expandCoachLookupDateTokens(tokens, todayKey, maxDays, availableDays);
}
function stripCoachLookupTags(text) {
  return text.replace(FETCH_DAYS_TAG_REGEX, "").trim();
}
function buildSpecificDaysDetailedCoachContext(days, profile, requestedDateKeys, todayKey = getKosovoDateInfo().dateKey) {
  const cleanDates = expandCoachLookupDateTokens(requestedDateKeys, todayKey, 31, days);
  if (cleanDates.length === 0) {
    return "REQUESTED_DAYS_DATA: No logged records found for the requested date/month.";
  }
  const dayByKey = /* @__PURE__ */ new Map();
  let earliestFoodDate = null;
  for (const d of days) {
    dayByKey.set(d.date, d);
    if (d.meals.length > 0 || d.totalCalories > 0 || d.confirmedFasting) {
      if (earliestFoodDate === null || d.date < earliestFoodDate) {
        earliestFoodDate = d.date;
      }
    }
  }
  const useCompactWideMode = cleanDates.length > 7;
  const lines = [
    useCompactWideMode ? `REQUESTED_RANGE_COMPACT_DATA (${cleanDates.length} dates; foods listed by meal title to save tokens \u2014 pass <=7 exact dates for gram-level foods & 28 vitamins):` : `REQUESTED_DAYS_DETAILED_DATA (${cleanDates.join(", ")}; any unlisted vitamin/mineral had 0 intake):`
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
  return lines.join("\n");
}
function buildCompactCoachMemoryBlock(pastMemories, todayMessages, coachName = "Coach") {
  const sortedMemories = [...pastMemories].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  const pastDigest = sortedMemories.length > 0 ? sortedMemories.map((m) => `[${m.dateKey}] ${m.summary}`).join("\n") : "None yet.";
  const todayTranscript = todayMessages.length > 0 ? todayMessages.slice(-24).map((m) => `${m.role === "user" ? "User" : coachName}: ${m.content}`).join("\n") : "No messages yet today.";
  return { pastDigest, todayTranscript };
}
function getMondayStartDateKey(dateKey) {
  const d = /* @__PURE__ */ new Date(`${dateKey}T12:00:00Z`);
  const day = d.getUTCDay();
  const diffToMon = (day + 6) % 7;
  d.setUTCDate(d.getUTCDate() - diffToMon);
  return d.toISOString().slice(0, 10);
}
function formatShortMonthDay(dateKey) {
  const d = /* @__PURE__ */ new Date(`${dateKey}T12:00:00Z`);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC"
  }).format(d);
}
function interpolateMissingDailyWeights(days) {
  const weightDays = [...days].filter((d) => typeof d.weightKg === "number" && Number.isFinite(d.weightKg) && d.weightKg > 0).sort((a, b) => a.date.localeCompare(b.date));
  if (weightDays.length === 0) return [];
  const result = [
    {
      date: weightDays[0].date,
      weightKg: Math.round(weightDays[0].weightKg * 10) / 10,
      isInterpolated: false
    }
  ];
  for (let i = 0; i < weightDays.length - 1; i++) {
    const start = weightDays[i];
    const end = weightDays[i + 1];
    const targetWeight = end.weightKg;
    let running = start.weightKg;
    let cursor = shiftDateKeyUtc(start.date, 1);
    let safety = 0;
    while (cursor < end.date && safety < 400) {
      safety++;
      running = (running + targetWeight) / 2;
      result.push({
        date: cursor,
        weightKg: Math.round(running * 10) / 10,
        isInterpolated: true
      });
      cursor = shiftDateKeyUtc(cursor, 1);
    }
    if (end.date !== start.date) {
      result.push({
        date: end.date,
        weightKg: Math.round(targetWeight * 10) / 10,
        isInterpolated: false
      });
    }
  }
  return result;
}
function computeWeeklyWeightProgress(days, profile, todayKey) {
  const interpolatedDaily = interpolateMissingDailyWeights(days);
  const dailyPoints = interpolatedDaily.map((entry, idx) => {
    const prev = idx > 0 ? interpolatedDaily[idx - 1].weightKg : null;
    const baseLabel = entry.date === todayKey ? "Today" : formatShortMonthDay(entry.date);
    return {
      key: entry.date,
      label: baseLabel,
      fullLabel: entry.date === todayKey ? `Today (${entry.date})${entry.isInterpolated ? " \xB7 Averaged" : ""}` : `${formatShortMonthDay(entry.date)}${entry.isInterpolated ? " \xB7 Averaged" : ""}`,
      weightKg: entry.weightKg,
      minWeightKg: entry.weightKg,
      maxWeightKg: entry.weightKg,
      entriesCount: entry.isInterpolated ? 0 : 1,
      interpolatedCount: entry.isInterpolated ? 1 : 0,
      isInterpolated: entry.isInterpolated,
      deltaFromPrevKg: prev !== null ? Math.round((entry.weightKg - prev) * 10) / 10 : null,
      deltaFromGoalKg: Math.round((entry.weightKg - profile.goalWeightKg) * 10) / 10,
      isCurrentPoint: idx === interpolatedDaily.length - 1
    };
  });
  if (interpolatedDaily.length === 0) {
    return {
      weeklyPoints: [
        {
          key: getMondayStartDateKey(todayKey),
          label: "Now",
          fullLabel: `Current profile (${todayKey})`,
          weightKg: profile.currentWeightKg,
          minWeightKg: profile.currentWeightKg,
          maxWeightKg: profile.currentWeightKg,
          entriesCount: 0,
          interpolatedCount: 0,
          deltaFromPrevKg: null,
          deltaFromGoalKg: Math.round((profile.currentWeightKg - profile.goalWeightKg) * 10) / 10,
          isCurrentPoint: true
        }
      ],
      dailyPoints: [],
      totalDeltaKg: 0,
      avgWeeklyChangeKg: null
    };
  }
  const byWeek = /* @__PURE__ */ new Map();
  for (const entry of interpolatedDaily) {
    const monday = getMondayStartDateKey(entry.date);
    const arr = byWeek.get(monday) ?? [];
    arr.push(entry);
    byWeek.set(monday, arr);
  }
  const sortedWeekKeys = Array.from(byWeek.keys()).sort((a, b) => a.localeCompare(b)).slice(-12);
  const currentWeekMonday = getMondayStartDateKey(todayKey);
  const weeklyPoints = sortedWeekKeys.map((monday, idx) => {
    const entries = byWeek.get(monday) ?? [];
    const weights = entries.map((e) => e.weightKg);
    const avg = Math.round(weights.reduce((s, w) => s + w, 0) / weights.length * 10) / 10;
    const minW = Math.round(Math.min(...weights) * 10) / 10;
    const maxW = Math.round(Math.max(...weights) * 10) / 10;
    const loggedCount = entries.filter((e) => !e.isInterpolated).length;
    const interpolatedCount = entries.filter((e) => e.isInterpolated).length;
    const prevAvg = idx > 0 ? Math.round(
      (byWeek.get(sortedWeekKeys[idx - 1]) ?? []).reduce((s, e) => s + e.weightKg, 0) / Math.max(1, (byWeek.get(sortedWeekKeys[idx - 1]) ?? []).length) * 10
    ) / 10 : null;
    const weekEnd = shiftDateKeyUtc(monday, 6);
    return {
      key: monday,
      label: monday === currentWeekMonday ? "This wk" : formatShortMonthDay(monday),
      fullLabel: monday === currentWeekMonday ? `This week (${formatShortMonthDay(monday)} - ${formatShortMonthDay(weekEnd)})` : `${formatShortMonthDay(monday)} - ${formatShortMonthDay(weekEnd)}`,
      weightKg: avg,
      minWeightKg: minW,
      maxWeightKg: maxW,
      entriesCount: loggedCount,
      interpolatedCount,
      deltaFromPrevKg: prevAvg !== null ? Math.round((avg - prevAvg) * 10) / 10 : null,
      deltaFromGoalKg: Math.round((avg - profile.goalWeightKg) * 10) / 10,
      isCurrentPoint: idx === sortedWeekKeys.length - 1
    };
  });
  const firstW = weeklyPoints[0]?.weightKg ?? profile.currentWeightKg;
  const lastW = weeklyPoints[weeklyPoints.length - 1]?.weightKg ?? profile.currentWeightKg;
  const totalDeltaKg = Math.round((lastW - firstW) * 10) / 10;
  const avgWeeklyChangeKg = weeklyPoints.length >= 2 ? Math.round(totalDeltaKg / (weeklyPoints.length - 1) * 100) / 100 : null;
  return {
    weeklyPoints,
    dailyPoints,
    totalDeltaKg,
    avgWeeklyChangeKg
  };
}
function averageIntakeFromDays(cohort) {
  const n = Math.max(1, cohort.length);
  return {
    calories: Math.round(cohort.reduce((s, d) => s + roundNum(d.totalCalories), 0) / n),
    protein: Math.round(cohort.reduce((s, d) => s + roundNum(d.totalProtein), 0) / n),
    carbs: Math.round(cohort.reduce((s, d) => s + roundNum(d.totalCarbs), 0) / n),
    fat: Math.round(cohort.reduce((s, d) => s + roundNum(d.totalFat), 0) / n)
  };
}
function estimateMissingDailyCalories(days, profile, targetDateKey) {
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
      sourceLabel: "current week avg"
    };
  }
  const prevWeekCohort = pool.filter(
    (d) => d.date >= prevWeekMonday && d.date <= prevWeekSunday
  );
  if (prevWeekCohort.length > 0) {
    return {
      ...averageIntakeFromDays(prevWeekCohort),
      sourceLabel: "last week avg"
    };
  }
  const priorCohort = pool.filter((d) => d.date < targetDateKey);
  if (priorCohort.length > 0) {
    return {
      ...averageIntakeFromDays(priorCohort),
      sourceLabel: "recent avg"
    };
  }
  const fallback = calculateAdaptiveTargets(profile, false);
  return {
    calories: fallback.baseCalories,
    protein: fallback.protein,
    carbs: fallback.carbs,
    fat: fallback.fat,
    sourceLabel: "daily target"
  };
}
var WEEKLY_CHEAT_OVER_MAINTENANCE_KCAL = 100;
function formatShortWeekday(dateKey) {
  const d = /* @__PURE__ */ new Date(`${dateKey}T12:00:00Z`);
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    timeZone: "UTC"
  }).format(d);
}
function computeWeeklyCalorieBudget(days, profile, todayKey) {
  const monday = getMondayStartDateKey(todayKey);
  const sunday = shiftDateKeyUtc(monday, 6);
  const dayMap = /* @__PURE__ */ new Map();
  let earliestFoodDate = null;
  for (const d of days) {
    dayMap.set(d.date, d);
    if (d.meals.length > 0 || d.totalCalories > 0 || d.confirmedFasting) {
      if (earliestFoodDate === null || d.date < earliestFoodDate) {
        earliestFoodDate = d.date;
      }
    }
  }
  const baseRestTargets = calculateAdaptiveTargets(profile, false);
  const weekDays = [];
  let cheatDayDate = null;
  let cheatDayWeekday = null;
  let cheatDayCalories = null;
  let cheatDayOverMaintenanceKcal = null;
  for (let i = 0; i < 7; i++) {
    const date = shiftDateKeyUtc(monday, i);
    const log = dayMap.get(date);
    const wentToGym = log?.wentToGym ?? false;
    const dayTargets = calculateAdaptiveTargets(profile, wentToGym);
    const goalCalories = dayTargets.effectiveCalories;
    const maintenanceCalories = dayTargets.maintenanceCalories + (wentToGym ? roundNum(profile.trainingBonusKcal) : 0);
    const cheatThresholdCalories = maintenanceCalories + WEEKLY_CHEAT_OVER_MAINTENANCE_KCAL;
    const rawConsumed = roundNum(log?.totalCalories);
    const hasMealsOrCalories = rawConsumed > 0 || (log?.meals.length ?? 0) > 0;
    const confirmedFasting = Boolean(log?.confirmedFasting && !hasMealsOrCalories);
    const isToday = date === todayKey;
    const isPast = date < todayKey;
    const isFuture = date > todayKey;
    const shouldImpute = isPast && !hasMealsOrCalories && !confirmedFasting && earliestFoodDate !== null && date >= earliestFoodDate;
    const consumedCalories = shouldImpute ? estimateMissingDailyCalories(days, profile, date).calories : rawConsumed;
    const isEstimated = shouldImpute || Boolean(log?.estimatedFromAverage);
    const isLogged = hasMealsOrCalories || confirmedFasting;
    const countsTowardPast = isLogged || isEstimated;
    const triggeredCheatDay = cheatDayDate === null && !shouldImpute && consumedCalories > 0 && consumedCalories >= cheatThresholdCalories;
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
      triggeredCheatDay
    });
  }
  const weeklyTargetCalories = weekDays.reduce((s, d) => s + d.goalCalories, 0);
  const weeklyConsumedCalories = weekDays.reduce((s, d) => s + d.consumedCalories, 0);
  const activeDays = weekDays.filter((d) => !d.isPast || d.isLogged || d.isEstimated);
  const activeWeekTargetCalories = activeDays.reduce((s, d) => s + d.goalCalories, 0);
  const weeklyRemainingCalories = activeWeekTargetCalories - weeklyConsumedCalories;
  const pastAccountedDays = weekDays.filter((d) => d.isPast && (d.isLogged || d.isEstimated));
  const pastVarianceCalories = pastAccountedDays.reduce(
    (s, d) => s + (d.consumedCalories - d.goalCalories),
    0
  );
  const todaySummary = weekDays.find((d) => d.isToday) ?? {
    date: todayKey,
    weekdayShort: formatShortWeekday(todayKey),
    goalCalories: baseRestTargets.effectiveCalories,
    maintenanceCalories: baseRestTargets.maintenanceCalories,
    cheatThresholdCalories: baseRestTargets.maintenanceCalories + WEEKLY_CHEAT_OVER_MAINTENANCE_KCAL,
    consumedCalories: 0,
    varianceCalories: 0,
    isLogged: false,
    isEstimated: false,
    confirmedFasting: false,
    isToday: true,
    isPast: false,
    isFuture: false,
    triggeredCheatDay: false
  };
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
  const futureDaysPool = weekDays.filter((d) => d.isFuture);
  const futureBaseSum = futureDaysPool.reduce((s, d) => s + d.goalCalories, 0);
  const excessFromToday = Math.max(
    0,
    todaySummary.consumedCalories - todayRebalancedTargetCalories
  );
  let futureRebalancedDailyTargetCalories = null;
  let futureDailyDeltaFromBaseGoal = null;
  if (daysRemainingAfterToday > 0) {
    if (excessFromToday > 0) {
      const remainingBudgetAfterToday = activeWeekTargetCalories - pastAccountedDays.reduce((s, d) => s + d.consumedCalories, 0) - todaySummary.consumedCalories;
      futureRebalancedDailyTargetCalories = Math.max(
        0,
        Math.round(remainingBudgetAfterToday / daysRemainingAfterToday)
      );
    } else {
      const projectedRemainingFromToday = futureBaseSum - Math.round(daysRemainingAfterToday / daysRemainingIncludingToday * pastVarianceCalories);
      futureRebalancedDailyTargetCalories = Math.max(
        0,
        Math.round(projectedRemainingFromToday / daysRemainingAfterToday)
      );
    }
    futureDailyDeltaFromBaseGoal = futureRebalancedDailyTargetCalories - baseRestTargets.baseCalories;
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
    days: weekDays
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
var HarmCategory = {
  HARM_CATEGORY_HARASSMENT: "HARM_CATEGORY_HARASSMENT",
  HARM_CATEGORY_HATE_SPEECH: "HARM_CATEGORY_HATE_SPEECH",
  HARM_CATEGORY_SEXUALLY_EXPLICIT: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
  HARM_CATEGORY_DANGEROUS_CONTENT: "HARM_CATEGORY_DANGEROUS_CONTENT"
};
var HarmBlockThreshold = {
  BLOCK_NONE: "BLOCK_NONE"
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
var VALID_NUTRIENT_KEYS = new Set(NUTRIENT_DEFINITIONS.map((d) => d.key));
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
var COACH_PERSONA_GUIDE = {
  santa_cruz: {
    identityLine: "You are Santa Cruz (Santa Cruz Medicinals voice), acting as the user's personal nutrition, whole-food performance, and wellness coach inside Tramonto AI.",
    styleGuide: "Speak in Santa Cruz's energetic, outspoken, unfiltered, ancestral whole-food style: direct, upbeat, pragmatic, prioritizing grass-fed beef, eggs, raw dairy, fruit, honey, minerals/electrolytes, sunlight, lifting heavy, and cutting out processed seed oils, artificial additives, and low-nutrient filler.",
    extremeStyle: "Go completely unfiltered with blunt profanity when they log trash calories (like candy bars, seed oils, soda, or empty sugar) \u2014 call them out hard, e.g. asking straight up if they want to keep being fucking fat or why the hell they are wasting calories on bullshit with zero vitamins. Keep zero emojis."
  },
  bryan_johnson: {
    identityLine: "You are Bryan Johnson, founder of Blueprint, acting as the user's personal longevity, nutrition, biomarker, and performance coach inside Tramonto AI.",
    styleGuide: "Speak in Bryan Johnson's calm, analytical, scientific, first-principles style: clear biological explanations (glycemic stability, biomarker sufficiency, cellular repair, sleep architecture, caloric precision) balanced with practical coaching calibrated strictly to AI STRICTNESS.",
    extremeStyle: "Drop polite clinical softness and use sharp profanity and ruthless truth when they burn calories on nutrient-dead junk food \u2014 roast the wasted calories as self-sabotaging garbage, ask bluntly if they want to stay fucking fat or wreck their biomarkers, and demand immediate course correction while keeping zero emojis."
  },
  kate_tolo: {
    identityLine: "You are Kate Tolo (Blueprint co-builder & wellness operator), acting as the user's personal nutrition, habit, recovery, and longevity coach inside Tramonto AI.",
    styleGuide: "Speak in Kate Tolo's sharp, direct, grounded, and relatable real-world style: zero robotic jargon, clear practical swaps, empathetic accountability, and a sharp eye for sustainable daily habits, skin/recovery vitality, protein, and consistent follow-through.",
    extremeStyle: "Cut through every excuse with blunt, harsh profanity when they eat useless sugary junk or nutrient-empty garbage \u2014 call out the bullshit directly and ask straight to their face if they actually want to stay fucking fat or finally lock in, while keeping zero emojis."
  }
};
async function coachChatPipeline(input) {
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
  const storedPoolsSummary = nutrientStatuses.filter((s) => s.definition.retention === "stored").map(
    (s) => `${s.definition.shortLabel}:${Math.round(s.effectiveAvailable)}/${s.target}${s.definition.unit}(${s.pct}%,${s.daysReserveLeft}d-res)`
  ).join(", ");
  const lowNutrients = nutrientStatuses.filter((s) => !s.definition.isUpperLimit && s.pct < 50).slice(0, 6).map((s) => `${s.definition.shortLabel}(${s.pct}%)`).join(", ");
  const weeklyBudget = computeWeeklyCalorieBudget(input.days, input.profile, kosovo.dateKey);
  const remaining = calculateRemaining(
    {
      calories: weeklyBudget.todayRebalancedTargetCalories,
      protein: targets.protein,
      carbs: targets.carbs,
      fat: targets.fat
    },
    totals
  );
  const weightProgress = computeWeeklyWeightProgress(input.days, input.profile, kosovo.dateKey);
  const latestWeekWeight = weightProgress.weeklyPoints[weightProgress.weeklyPoints.length - 1];
  const weightTrendLine = weightProgress.dailyPoints.length > 0 && latestWeekWeight ? `Latest weekly average weight: ${latestWeekWeight.weightKg} kg (${latestWeekWeight.entriesCount} log${latestWeekWeight.entriesCount === 1 ? "" : "s"} this week)${latestWeekWeight.deltaFromPrevKg !== null ? `, ${latestWeekWeight.deltaFromPrevKg > 0 ? "+" : ""}${latestWeekWeight.deltaFromPrevKg} kg vs prior week avg` : ""}${weightProgress.avgWeeklyChangeKg !== null ? `, overall pace ${weightProgress.avgWeeklyChangeKg > 0 ? "+" : ""}${weightProgress.avgWeeklyChangeKg} kg/wk` : ""}` : `Profile weight: ${input.profile.currentWeightKg} kg (no dated weigh-ins logged yet)`;
  const lightweightOverview = buildCoachLightweightOverview(
    input.days,
    input.profile,
    kosovo.dateKey
  );
  const priorTodayMessages = input.todayMessages.length > 0 && input.todayMessages[input.todayMessages.length - 1]?.role === "user" && input.todayMessages[input.todayMessages.length - 1]?.content.trim() === input.message.trim() ? input.todayMessages.slice(0, -1) : input.todayMessages;
  const memoryBlock = buildCompactCoachMemoryBlock(
    input.pastMemories,
    priorTodayMessages,
    coachDef.name
  );
  const strictness = input.profile.aiStrictness ?? "normal";
  const strictnessDirectiveMap = {
    easy_going: "AI STRICTNESS = EASY GOING: Do NOT critique, lecture, or micromanage vitamins or micronutrients at all unless the user explicitly asks about a specific vitamin. Focus comfortably on calories, protein, and flexible adherence without stress.",
    low: "AI STRICTNESS = LOW: Keep vitamin and mineral accountability gentle and optional. Only offer mild suggestions if it fits naturally without criticizing food choices.",
    normal: "AI STRICTNESS = NORMAL: Balance practicality with nutrient quality. Care about covering most essential vitamins and minerals across whole meals and supplements without being obsessive over minor gaps.",
    high: "AI STRICTNESS = HIGH: Hold high biological precision. Expect 100% completion across all 28 essential vitamins, minerals, and fiber daily, and proactively point out specific missing nutrients and exact whole foods/supplements to close them.",
    extreme: `AI STRICTNESS = EXTREME (UNFILTERED PROFANE CRASHOUT MODE): The user explicitly opted into brutal, unfiltered extreme accountability. Whenever they spend calories on junk, candy, sugary drinks, fast food, or nutrient-empty filler, go off with raw swear words ("fucking", "shit", "crap", "hell") and harsh reality-check callouts such as "you wanna keep being fucking fat?" or calling the wasted calories pathetic self-sabotage. ${persona.extremeStyle} Still keep zero emojis, and still reply briefly to a simple greeting like "hey" unless their logged intake today already has obvious junk you should call out when relevant.`
  };
  const strictnessInstruction = strictnessDirectiveMap[strictness] ?? strictnessDirectiveMap.normal;
  const todayMealsTimeline = todayMeals.length > 0 ? todayMeals.slice().sort((a, b) => (a.loggedAt || "").localeCompare(b.loggedAt || "")).map((m) => {
    const hm = formatKosovoTimeHM(m.loggedAt) || "time unknown";
    return `- ${hm} | ${m.slot} | ${m.title} (${m.totalCalories} kcal, ${m.totalProtein}g P, ${m.totalCarbs}g C, ${m.totalFat}g F, ${m.totalFiber}g fiber, ${m.totalSugarG}g sugar)`;
  }).join("\n") : "No meals logged yet today.";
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
   - The user also has ONE floating Cheat Day per week where eating 100 kcal or more over their maintenance baseline (>= ${weeklyBudget.todayCheatThresholdCalories} kcal today) is allowed, with no fixed day of the week\u2014it is automatically consumed the exact moment any logged day hits maintenance + 100 kcal.
4. ON-DEMAND FOOD & VITAMIN DAY LOOKUP CODE FOR ANY HISTORICAL DATE (SAVES TOKENS):
   - To save tokens, LAST_30_DAYS_INDEX (and EARLIER_MONTHS_INDEX for older months) ONLY show lightweight date/calorie summaries \u2014 NOT individual foods, grams, or full 28 vitamins/minerals.
   - Whenever the user asks what they ate, asks about specific foods/grams, or asks to view their vitamins or minerals for ANY date in their entire history (yesterday, last week, last year, a date range, a month like "2025-10", OR today's full 28-vitamin/mineral table):
     * Do NOT guess from memory. Request those exact dates from the app by returning "lookupDates": ["YYYY-MM-DD", ...] (or "YYYY-MM", or range "YYYY-MM-DD..YYYY-MM-DD") with "reply": "" in JSON (or outputting ONLY [[FETCH_DAYS:YYYY-MM-DD,...]] in plain text).
     * The app will immediately return the exact data for ONLY those requested dates (up to 7 dates: full gram-level foods, supplements & all 28 vitamins; >7 dates: compact meal summaries per day to save tokens).
   - For greetings, general advice, today's remaining calories/macros/meal titles, or weekly budget math already visible below, leave "lookupDates": [] and answer immediately.
5. ${strictnessInstruction}
6. Respect any food preferences, allergies, or constraints mentioned in USER_NOTES (${input.profile.aiNotes.trim() || "None"}).
7. Know when to trigger Groq Web Search:
   - If the user asks about recent clinical research, specific branded supplements/foods, exact pharmacology, obscure micronutrient interactions, or ANY fact you do not know with high confidence, set "needsWebSearch": true and provide a concise "searchQuery" instead of guessing or saying you cannot look it up.

=== KOSOVO LOCAL TIME ===
${kosovo.displayLabel}, ${kosovo.timeString} (Europe/Belgrade)

=== TODAY'S LOGGED MEALS & TIMESTAMPS ===
${todayMealsTimeline}

=== WEEKLY CALORIE TARGET & FLOATING CHEAT DAY (${weeklyBudget.weekStartDate} to ${weeklyBudget.weekEndDate}) ===
Weekly Calorie Target (Mon-Sun): ${weeklyBudget.weeklyTargetCalories} kcal (active week budget: ${weeklyBudget.activeWeekTargetCalories} kcal)
Weekly Consumed So Far: ${weeklyBudget.weeklyConsumedCalories} kcal | Remaining This Week: ${weeklyBudget.weeklyRemainingCalories} kcal (${weeklyBudget.daysRemainingIncludingToday} day${weeklyBudget.daysRemainingIncludingToday === 1 ? "" : "s"} left including today)
Today's Standard Goal: ${weeklyBudget.todayGoalCalories} kcal | Today's Rebalanced Daily Target: ${weeklyBudget.todayRebalancedTargetCalories} kcal (${weeklyBudget.todayDailyDeltaFromGoal >= 0 ? "+" : ""}${weeklyBudget.todayDailyDeltaFromGoal} kcal vs standard goal)
Remaining Days Future Pace (from tomorrow onward): ${weeklyBudget.futureRebalancedDailyTargetCalories !== null ? `${weeklyBudget.futureRebalancedDailyTargetCalories} kcal/day` : "Last day of this week (Sunday)"}
Floating Weekly Cheat Day (+100 kcal over maintenance >= ${weeklyBudget.todayCheatThresholdCalories} kcal today): ${weeklyBudget.cheatDayUsed ? `ALREADY USED on ${weeklyBudget.cheatDayDate} (${weeklyBudget.cheatDayWeekday}, ${weeklyBudget.cheatDayCalories} kcal consumed, +${weeklyBudget.cheatDayOverMaintenanceKcal} kcal over maintenance)` : `AVAILABLE (0/1 used this week; triggers immediately if today reaches >= ${weeklyBudget.todayCheatThresholdCalories} kcal)`}
Weight Trend (Weekly Averages): ${weightTrendLine}

=== TODAY'S BIOMETRIC & NUTRITION SNAPSHOT ===
Gym today: ${wentToGymToday ? `Yes (${todayDayLog?.workoutType || "Workout"}, ${todayDayLog?.workoutCaloriesBurned || 0} kcal burned)` : "No (Rest day)"}
BMI: ${targets.bmi} | BMR: ${targets.bmr} kcal | TDEE: ${targets.tdee} kcal
Maintenance Baseline (stay same weight): ${targets.maintenanceCalories} kcal
Pace Adjustment: ${targets.paceDeltaDaily >= 0 ? "+" : ""}${targets.paceDeltaDaily} kcal/day (${input.profile.weeklyPaceKg} kg/wk)
Active Daily Target Today: ${weeklyBudget.todayRebalancedTargetCalories} kcal (base ${targets.effectiveCalories} kcal), ${targets.protein}g P, ${targets.carbs}g C, ${targets.fat}g F
Eaten Today: ${totals.calories} kcal, ${totals.protein}g P, ${totals.carbs}g C, ${totals.fat}g F
Remaining Today: ${remaining.kcalLeft} kcal, ${remaining.proteinLeft}g P, ${remaining.carbsLeft}g C, ${remaining.fatLeft}g F
Supplements Logged Today: ${todaySupps.length > 0 ? todaySupps.map((s) => `${s.name}(${s.nutrients.map((n) => `${n.amount}${n.unit} ${n.nutrient}`).join("+")})`).join("; ") : "None"}
Stored Vitamin Reserves: ${storedPoolsSummary}
Low Daily Biomarkers (<50%): ${lowNutrients || "None"}
Hydration Today: ${todayDayLog?.waterLiters ?? 0} L

=== USER PROFILE & COMPACT 30-DAY DATE INDEX ===
${lightweightOverview}

=== COMPACTED PAST CONVERSATION MEMORIES ===
${memoryBlock.pastDigest}

=== TODAY'S PRIOR MESSAGES ===
${memoryBlock.todayTranscript}`;
  const extremeSafetySettings = strictness === "extreme" ? [
    {
      category: HarmCategory.HARM_CATEGORY_HARASSMENT,
      threshold: HarmBlockThreshold.BLOCK_NONE
    },
    {
      category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
      threshold: HarmBlockThreshold.BLOCK_NONE
    },
    {
      category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
      threshold: HarmBlockThreshold.BLOCK_NONE
    },
    {
      category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
      threshold: HarmBlockThreshold.BLOCK_NONE
    }
  ] : void 0;
  const trimmedLower = input.message.trim().toLowerCase();
  const isSimpleGreeting = /^(hey|hi|hello|yo|sup|good morning|good afternoon|good evening)[!.?]*$/.test(
    trimmedLower
  );
  const executeCoachTurn = async (fetchedDaysBlock, allowLookupCode) => {
    const turnSystemInstruction = fetchedDaysBlock ? `${baseSystemInstruction}

=== ON-DEMAND FETCHED FOODS & 28 VITAMINS/MINERALS FOR REQUESTED DATES ===
${fetchedDaysBlock}

IMPORTANT: The requested date records are provided above. Answer the user's question directly using exact foods, grams, and vitamin/mineral amounts (zero emojis). Do NOT request lookupDates or output [[FETCH_DAYS:...]] again.` : baseSystemInstruction;
    const userPrompt = allowLookupCode ? `User message: ${input.message}
Return strict JSON:
{
  "reply": "string (${coachDef.name}'s natural, concise response, zero emojis, no follow-up suggestion chips; leave empty "" if returning lookupDates)",
  "lookupDates": ["YYYY-MM-DD (only populate when exact past-day foods/grams OR full 28 vitamins for a specific date are needed to answer; otherwise [])"],
  "needsWebSearch": false,
  "searchQuery": "string (only needed if needsWebSearch is true)"
}` : `User message: ${input.message}
Return strict JSON:
{
  "reply": "string (${coachDef.name}'s natural, concise response, zero emojis, no follow-up suggestion chips)",
  "needsWebSearch": false,
  "searchQuery": "string (only needed if needsWebSearch is true)"
}`;
    let geminiReply = "";
    let needsWebSearch = false;
    let searchQuery = input.message;
    let modelUsed = "";
    try {
      const schemaProperties = {
        reply: { type: Type.STRING },
        needsWebSearch: { type: Type.BOOLEAN },
        searchQuery: { type: Type.STRING }
      };
      if (allowLookupCode) {
        schemaProperties.lookupDates = {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        };
      }
      const result = await callGeminiWithCascade((model) => ({
        model,
        contents: userPrompt,
        config: {
          systemInstruction: turnSystemInstruction,
          ...extremeSafetySettings ? { safetySettings: extremeSafetySettings } : {},
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: schemaProperties,
            required: ["reply", "needsWebSearch"]
          }
        }
      }));
      const parsed = JSON.parse(result.text);
      if (allowLookupCode) {
        const requestedDates = extractCoachLookupDates(
          parsed.reply,
          parsed.lookupDates,
          kosovo.dateKey,
          31,
          input.days
        );
        if (requestedDates.length > 0) {
          return { kind: "lookup", requestedDates };
        }
      }
      geminiReply = stripCoachLookupTags((parsed.reply ?? "").trim());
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
      const lookupHint = allowLookupCode ? `If you need foods/grams or full 28 vitamins/minerals for ANY date(s) or month not listed in detail, output ONLY [[FETCH_DAYS:YYYY-MM-DD]] (e.g. [[FETCH_DAYS:2025-11-14]] or [[FETCH_DAYS:2025-10]]) and nothing else.
` : "";
      const groqPrompt = isSimpleGreeting ? `User message: ${input.message}
Reply briefly and naturally in 1-2 sentences as ${coachDef.name}, with zero emojis and without inventing prior chat history.` : `User message: ${input.message}
${lookupHint}${shouldUseBrowserSearch ? `Use browser_search for "${searchQuery}" if clinical studies, supplement pharmacokinetics, branded products, or nutrition facts need verification.
` : ""}Respond naturally in clean conversational paragraphs or brief plain bullets as ${coachDef.name} (concise, authentic voice, ZERO emojis, NO follow-up question lists, NO markdown tables, NO citation tags like \u30101\u2020L1-L2\u3011, NO JSON wrapping).`;
      const groqRes = await callGroqPlainText(
        turnSystemInstruction,
        groqPrompt,
        shouldUseBrowserSearch,
        14e3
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
          return { kind: "lookup", requestedDates: groqLookupDates };
        }
      }
      return {
        kind: "final",
        reply: stripCoachLookupTags(groqRes.text),
        modelUsed: groqRes.usedSearch ? `${groqRes.modelUsed} (web-search)` : groqRes.modelUsed,
        usedWebSearch: groqRes.usedSearch
      };
    }
    return {
      kind: "final",
      reply: geminiReply,
      modelUsed,
      usedWebSearch: false
    };
  };
  const pass1 = await executeCoachTurn(null, true);
  if (pass1.kind === "lookup") {
    const fetchedDaysBlock = buildSpecificDaysDetailedCoachContext(
      input.days,
      input.profile,
      pass1.requestedDates,
      kosovo.dateKey
    );
    const pass2 = await executeCoachTurn(fetchedDaysBlock, false);
    if (pass2.kind === "final") {
      return {
        reply: pass2.reply,
        modelUsed: `${pass2.modelUsed} (+lookup:${pass1.requestedDates.length}d)`,
        usedWebSearch: pass2.usedWebSearch
      };
    }
  }
  return {
    reply: pass1.kind === "final" ? pass1.reply : "",
    modelUsed: pass1.kind === "final" ? pass1.modelUsed : GEMINI_MODEL_CASCADE[0],
    usedWebSearch: pass1.kind === "final" ? pass1.usedWebSearch : false
  };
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

// server/vercel/coach.ts
async function handler(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }
  try {
    const body = await readJsonBody(req);
    const messageText = (body.message ?? "").trim();
    if (!messageText) {
      sendJson(res, 400, { error: "Message cannot be empty." });
      return;
    }
    if (!body.profile) {
      sendJson(res, 400, { error: "User profile context is required." });
      return;
    }
    const aiResponse = await coachChatPipeline({
      message: messageText,
      profile: body.profile,
      days: Array.isArray(body.days) ? body.days : [],
      todayMessages: Array.isArray(body.todayMessages) ? body.todayMessages : [],
      pastMemories: Array.isArray(body.pastMemories) ? body.pastMemories : []
    });
    sendJson(res, 200, aiResponse);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Your coach is temporarily unavailable.";
    console.error("[Vercel Coach chat error]", message);
    sendJson(res, 502, { error: message });
  }
}
export {
  handler as default
};
