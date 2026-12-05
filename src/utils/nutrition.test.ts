import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_EMAILS,
  AI_STRICTNESS_LEVELS,
  COACHES,
  NUTRIENT_DEFINITIONS,
  NUTRIENT_EDUCATION_MAP,
  SequentialTaskRunner,
  applyFoodLibraryProfileToItem,
  build30DayDetailedCoachContext,
  buildCoachLightweightOverview,
  buildCompactFoodLedger,
  buildFoodLibraryId,
  buildSpecificDaysDetailedCoachContext,
  calculateAdaptiveTargets,
  calculateBiometricNutrientTargets,
  calculateDayTotals,
  calculateInsightsMetrics,
  calculateMacroSplit,
  calculateRemaining,
  calculateWeeksToGoal,
  calculateWeightProgressPct,
  computeNutrientContributions,
  computeNutrientPoolStatus,
  computeStreakDays,
  computeWeeklyCalorieBudget,
  computeWeeklyWeightProgress,
  convertNutrientToCanonical,
  estimateMissingDailyCalories,
  expandCoachLookupDateTokens,
  extractCoachLookupDates,
  findMatchingFoodLibraryItem,
  findUnloggedYesterdayPromptCandidate,
  formatKosovoTimeHM,
  getCoachBranchState,
  getCoachDefinition,
  getCoachMessageDeletionIds,
  getKosovoDateInfo,
  hasSubstantiveCoachContent,
  interpolateMissingDailyWeights,
  isAdminEmail,
  normalizeFoodName,
  parseApiJsonResponse,
  parseExplicitFoodCaloriesFromText,
  parseFoodItemsFromText,
  recalculateMealFromItems,
  scaleFoodItemByGrams,
  stripCoachLookupTags,
  suggestMealSlotFromKosovoHour,
} from './nutrition';
import {
  detectLikelyBrandedFood,
  parseUsdaFoodPer100g,
  selectBestUsdaFood,
  type UsdaSearchFood,
} from './usda';
import {
  buildPendingMealRecord,
  getAnalyzeMealJobEndpoint,
  isPendingMealActionableFailure,
  isPendingMealConfirmationReady,
  isPendingMealStaleInFlight,
  mergePendingMealSources,
  type LocalPendingMealBackup,
} from './pendingMealHelpers';
import {
  buildMergedDayLogPayload,
  fromFirestoreFields,
  toFirestoreFields,
} from '../../server/firestoreCodec';
import type {
  DayLog,
  FoodItem,
  FoodLibraryItem,
  LoggedMeal,
  PendingMealLog,
  UserProfile,
} from '../types/nutrition';

const sampleProfile: UserProfile = {
  uid: 'user-1',
  email: 'alex@example.com',
  displayName: 'Alex',
  age: 26,
  sex: 'male',
  heightCm: 180,
  startWeightKg: 75,
  currentWeightKg: 71.4,
  goalWeightKg: 68,
  weeklyPaceKg: -0.5,
  activityLevel: 'Moderate',
  customBaselineEnabled: false,
  calories: 2100,
  protein: 140,
  carbs: 220,
  fat: 65,
  trainingBonusKcal: 250,
  aiStrictness: 'high',
  calorieBlockers: ['High Protein', 'Low Added Sugar'],
  aiNotes: 'Trains 4x/week hypertrophy in the evening.',
  mealReminders: true,
  reminderTimes: { Breakfast: '08:30', Lunch: '13:00', Dinner: '19:30' },
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
};

test('recalculateMealFromItems sums calories, macros, and micronutrients accurately', () => {
  const items: FoodItem[] = [
    {
      id: '1',
      name: 'Chicken breast',
      grams: 120,
      calories: 198,
      protein: 37,
      carbs: 0,
      fat: 4,
      fiber: 0,
      potassiumMg: 310,
      sodiumMg: 85,
      sugarG: 0,
      sourceType: 'verified',
    },
    {
      id: '2',
      name: 'Quinoa',
      grams: 90,
      calories: 110,
      protein: 4,
      carbs: 19,
      fat: 2,
      fiber: 3,
      potassiumMg: 160,
      sodiumMg: 10,
      sugarG: 1,
      sourceType: 'verified',
    },
  ];

  const totals = recalculateMealFromItems(items);
  assert.equal(totals.calories, 308);
  assert.equal(totals.protein, 41);
  assert.equal(totals.carbs, 19);
  assert.equal(totals.fat, 6);
  assert.equal(totals.fiber, 3);
  assert.equal(totals.potassiumMg, 470);
  assert.equal(totals.sodiumMg, 95);
  assert.equal(totals.sugarG, 1);
});

test('scaleFoodItemByGrams proportionally updates calories, macros, and micros', () => {
  const item: FoodItem = {
    id: '1',
    name: 'Grilled chicken breast',
    grams: 120,
    calories: 198,
    protein: 36,
    carbs: 0,
    fat: 4,
    potassiumMg: 300,
    micronutrients: { magnesiumMg: 30, vitaminB6Mg: 0.6 },
    sourceType: 'verified',
  };

  const doubled = scaleFoodItemByGrams(item, 240);
  assert.equal(doubled.grams, 240);
  assert.equal(doubled.calories, 396);
  assert.equal(doubled.protein, 72);
  assert.equal(doubled.potassiumMg, 600);
  assert.equal(doubled.micronutrients?.magnesiumMg, 60);
  assert.equal(doubled.micronutrients?.vitaminB6Mg, 1.2);
});

test('calculateAdaptiveTargets supports independent maintenance baseline and custom daily calorie goal', () => {
  const restTargets = calculateAdaptiveTargets(sampleProfile, false);
  const gymTargets = calculateAdaptiveTargets(sampleProfile, true);
  assert.equal(restTargets.maintenanceCalories, restTargets.tdee);
  assert.equal(restTargets.paceDeltaDaily, -550);
  assert.equal(restTargets.baseCalories, restTargets.tdee - 550);
  assert.equal(gymTargets.effectiveCalories - restTargets.effectiveCalories, 250);
  assert.equal(restTargets.sugarLimitG, 20);

  const customMaintenanceProfile: UserProfile = {
    ...sampleProfile,
    customMaintenanceKcal: 2600,
    customBaselineEnabled: false,
    weeklyPaceKg: -0.5,
  };
  const maintTargets = calculateAdaptiveTargets(customMaintenanceProfile, false);
  assert.equal(maintTargets.maintenanceCalories, 2600);
  assert.equal(maintTargets.baseCalories, 2050);
  assert.equal(calculateAdaptiveTargets(customMaintenanceProfile, true).effectiveCalories, 2300);

  const customGoalProfile: UserProfile = {
    ...customMaintenanceProfile,
    customBaselineEnabled: true,
    calories: 1900,
  };
  const goalTargets = calculateAdaptiveTargets(customGoalProfile, false);
  assert.equal(goalTargets.maintenanceCalories, 2600);
  assert.equal(goalTargets.baseCalories, 1900);
  assert.equal(calculateAdaptiveTargets(customGoalProfile, true).effectiveCalories, 2150);
});

test('convertNutrientToCanonical accurately converts IU, mcg, mg, and g', () => {
  assert.equal(convertNutrientToCanonical('vitaminDMcg', 4000, 'IU'), 100);
  assert.equal(convertNutrientToCanonical('vitaminAMcg', 1000, 'IU'), 300);
  assert.equal(convertNutrientToCanonical('vitaminEMg', 400, 'IU'), 268);
  assert.equal(convertNutrientToCanonical('vitaminB12Mcg', 1, 'mg'), 1000);
  assert.equal(convertNutrientToCanonical('magnesiumMg', 0.4, 'g'), 400);
  assert.equal(convertNutrientToCanonical('vitaminCMg', 500, 'mcg'), 0.5);
});

test('calculateBiometricNutrientTargets includes all 28 biomarkers adjusted for age, sex, BMI, and training', () => {
  assert.equal(NUTRIENT_DEFINITIONS.length, 28);
  const baseTargets = calculateBiometricNutrientTargets(sampleProfile, false);
  const gymTargets = calculateBiometricNutrientTargets(sampleProfile, true);
  assert.ok(gymTargets.magnesiumMg > baseTargets.magnesiumMg);
  assert.ok(gymTargets.potassiumMg > baseTargets.potassiumMg);

  const highBmiOlderProfile: UserProfile = {
    ...sampleProfile,
    age: 58,
    sex: 'female',
    currentWeightKg: 102,
    heightCm: 168,
  };
  const adjusted = calculateBiometricNutrientTargets(highBmiOlderProfile, false);
  assert.ok(adjusted.vitaminDMcg > baseTargets.vitaminDMcg);
  assert.equal(adjusted.calciumMg, 1200);
  assert.equal(adjusted.ironMg, 8);
});

test('computeNutrientPoolStatus retains stored fat-soluble Vitamin D across days while decaying daily usage', () => {
  const day1: DayLog = {
    userId: 'user-1',
    date: '2026-11-29',
    wentToGym: false,
    workoutType: '',
    workoutCaloriesBurned: 0,
    weightKg: null,
    waterLiters: 0,
    meals: [],
    supplements: [
      {
        id: 's1',
        name: 'Vitamin D3 4000 IU',
        nutrients: [
          {
            id: 'n1',
            nutrient: 'vitaminDMcg',
            amount: 4000,
            unit: 'IU',
            canonicalAmount: 100,
          },
          {
            id: 'n2',
            nutrient: 'vitaminCMg',
            amount: 500,
            unit: 'mg',
            canonicalAmount: 500,
          },
        ],
        loggedAt: '2026-11-29T09:00:00Z',
      },
    ],
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0,
    totalFiber: 0,
    totalPotassiumMg: 0,
    totalSodiumMg: 0,
    totalSugarG: 0,
    updatedAt: '2026-11-29T09:00:00Z',
  };

  // On Day 2 (2026-11-30) with 0 intake: Vitamin D reserve must carry forward (> 60 mcg),
  // whereas water-soluble Vitamin C resets to 0.
  const day2Status = computeNutrientPoolStatus([day1], '2026-11-30', sampleProfile);
  const vitD = day2Status.find((s) => s.key === 'vitaminDMcg')!;
  const vitC = day2Status.find((s) => s.key === 'vitaminCMg')!;
  assert.equal(vitD.todayIntake, 0);
  assert.ok(vitD.carriedInPool > 70 && vitD.carriedInPool < 90);
  assert.ok(vitD.pct >= 100);
  assert.equal(vitC.effectiveAvailable, 0);
});

test('getKosovoDateInfo and suggestMealSlotFromKosovoHour work consistently', () => {
  const info = getKosovoDateInfo(new Date('2026-12-01T12:00:00Z'));
  assert.equal(info.dateKey, '2026-12-01');
  assert.equal(info.hour, 13);
  assert.equal(suggestMealSlotFromKosovoHour(8), 'Breakfast');
  assert.equal(suggestMealSlotFromKosovoHour(13), 'Lunch');
  assert.equal(suggestMealSlotFromKosovoHour(16), 'Snacks');
  assert.equal(suggestMealSlotFromKosovoHour(20), 'Dinner');
});

test('buildCompactFoodLedger emits compact single-line summaries with supplements', () => {
  const meal: LoggedMeal = {
    id: 'm1',
    slot: 'Lunch',
    title: 'Salmon quinoa bowl',
    items: [],
    totalCalories: 580,
    totalProtein: 42,
    totalCarbs: 52,
    totalFat: 20,
    totalFiber: 7,
    totalPotassiumMg: 720,
    totalSodiumMg: 340,
    totalSugarG: 4,
    loggedAt: '2026-12-01T12:30:00Z',
  };
  const day: DayLog = {
    userId: 'user-1',
    date: '2026-12-01',
    wentToGym: true,
    workoutType: 'Strength',
    workoutCaloriesBurned: 310,
    weightKg: 71.4,
    waterLiters: 2.0,
    meals: [meal],
    supplements: [
      {
        id: 'sup1',
        name: 'D3+K2',
        nutrients: [],
        loggedAt: '2026-12-01T08:00:00Z',
      },
    ],
    totalCalories: 580,
    totalProtein: 42,
    totalCarbs: 52,
    totalFat: 20,
    totalFiber: 7,
    totalPotassiumMg: 720,
    totalSodiumMg: 340,
    totalSugarG: 4,
    updatedAt: '2026-12-01T12:30:00Z',
  };

  const doc = buildCompactFoodLedger([day], sampleProfile, '2026-12-01');
  assert.ok(
    doc.includes(
      '2026-12-01 | gym:Yes(Strength) | wt:71.4kg | 580kcal(42/52/20) | L:Salmon quinoa bowl@13:30(580) | supps:D3+K2'
    )
  );
  assert.equal(formatKosovoTimeHM('2026-12-01T12:30:00Z'), '13:30');
  assert.ok(doc.includes('SELECTED_COACH: Bryan Johnson (bryan_johnson)'));
  assert.ok(doc.includes('AI_STRICTNESS: High (high)'));
  assert.ok(doc.includes('WEEKLY_BUDGET (2026-11-30..2026-12-06):'));
});

test('computeStreakDays and metrics helpers work cleanly', () => {
  const mkDay = (date: string, mealsCount: number): DayLog => ({
    userId: 'u1',
    date,
    wentToGym: false,
    workoutType: '',
    workoutCaloriesBurned: 0,
    weightKg: null,
    waterLiters: 0,
    meals: mealsCount > 0 ? ([{}] as LoggedMeal[]) : [],
    totalCalories: mealsCount * 500,
    totalProtein: 30,
    totalCarbs: 40,
    totalFat: 15,
    totalFiber: 5,
    totalPotassiumMg: 300,
    totalSodiumMg: 200,
    totalSugarG: 3,
    updatedAt: date,
  });

  const streak = computeStreakDays(
    [mkDay('2026-11-29', 1), mkDay('2026-11-30', 1), mkDay('2026-12-01', 1)],
    '2026-12-01'
  );
  assert.equal(streak, 3);
  assert.equal(computeStreakDays([], '2026-12-01'), 0);

  const split = calculateMacroSplit({ protein: 140, carbs: 225, fat: 60 });
  assert.equal(split.proteinPct + split.carbsPct + split.fatPct, 100);
  assert.equal(calculateWeeksToGoal(71.4, 68, -0.5), 7);
  assert.equal(calculateWeightProgressPct(75, 71.4, 68), 51);

  const dayTotals = calculateDayTotals([]);
  const rem = calculateRemaining({ calories: 2100, protein: 130, carbs: 240, fat: 70 }, dayTotals);
  assert.equal(rem.kcalLeft, 2100);

  const metrics = calculateInsightsMetrics([], 2100);
  assert.equal(metrics.totalDays, 0);
  assert.equal(metrics.adherencePct, 0);
});

test('Food Library parses explicit kcal/100g specs, matches saved foods, and scales calories', () => {
  const specs = parseExplicitFoodCaloriesFromText(
    '80g bread with 50g white combi cheese 251kcal/100g and protein bar 210 kcal / 60g'
  );
  assert.equal(specs.length, 2);
  assert.equal(specs[0].normalizedHint, 'white combi cheese');
  assert.equal(specs[0].caloriesPer100g, 251);
  assert.equal(specs[1].normalizedHint, 'protein bar');
  assert.equal(specs[1].caloriesPer100g, 350);

  const idA = buildFoodLibraryId('White Combi Cheese');
  const idB = buildFoodLibraryId('  white combi cheese (251kcal/100g) ');
  assert.equal(idA, idB);
  assert.match(idA, /^[a-zA-Z0-9_-]+$/);
  assert.equal(normalizeFoodName('White Combi Cheese (251kcal/100g)'), 'white combi cheese');

  const library: FoodLibraryItem[] = [
    {
      id: idA,
      userId: 'user-1',
      name: 'White Combi Cheese',
      normalizedName: 'white combi cheese',
      caloriesPer100g: 251,
      proteinPer100g: 16,
      carbsPer100g: 2,
      fatPer100g: 20,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
  ];

  assert.equal(findMatchingFoodLibraryItem('white combi cheese', library)?.caloriesPer100g, 251);
  assert.equal(findMatchingFoodLibraryItem('grilled white combi cheese', library)?.id, idA);
  assert.equal(findMatchingFoodLibraryItem('cheddar cheese', library), null);

  const applied = applyFoodLibraryProfileToItem(
    {
      id: 'item-1',
      name: 'White combi cheese',
      grams: 50,
      calories: 180,
      protein: 10,
      carbs: 1,
      fat: 14,
      sourceType: 'estimated',
    },
    library[0]
  );
  assert.equal(applied.calories, 126);
  assert.equal(applied.protein, 8);
  assert.equal(applied.fat, 10);
  assert.equal(applied.sourceName, 'Food Library');
});

test('USDA parser converts nutrient units accurately and detects branded foods', () => {
  const sampleFoods: UsdaSearchFood[] = [
    {
      fdcId: 101,
      description: 'Chicken, broilers or fryers, breast, meat only, roasted',
      dataType: 'SR Legacy',
      foodNutrients: [
        { nutrientId: 1008, unitName: 'KCAL', value: 165 },
        { nutrientId: 1062, unitName: 'KJ', value: 690 },
        { nutrientId: 1003, unitName: 'G', value: 31 },
        { nutrientId: 1005, unitName: 'G', value: 0 },
        { nutrientId: 1004, unitName: 'G', value: 3.6 },
        { nutrientId: 1092, unitName: 'MG', value: 256 },
        { nutrientId: 1093, unitName: 'MG', value: 74 },
        { nutrientId: 1098, unitName: 'MG', value: 0.048 }, // Copper in mg -> 48 mcg
        { nutrientId: 1114, unitName: 'UG', value: 0.1 },
        { nutrientId: 1175, unitName: 'MG', value: 0.6 },
      ],
    },
    {
      fdcId: 202,
      description: 'Babyfood, chicken and broth, strained',
      dataType: 'SR Legacy',
      foodNutrients: [{ nutrientId: 1008, unitName: 'KCAL', value: 110 }],
    },
  ];

  const picked = selectBestUsdaFood('grilled chicken breast', sampleFoods);
  assert.ok(picked);
  assert.equal(picked?.fdcId, 101);

  const parsed = parseUsdaFoodPer100g(picked!);
  assert.equal(parsed.calories, 165);
  assert.equal(parsed.protein, 31);
  assert.equal(parsed.micronutrients.copperMcg, 48);
  assert.equal(parsed.micronutrients.vitaminDMcg, 0.1);
  assert.equal(parsed.micronutrients.vitaminB6Mg, 0.6);

  assert.equal(detectLikelyBrandedFood('KitKat'), true);
  assert.equal(detectLikelyBrandedFood('Snickers bar'), true);
  assert.equal(detectLikelyBrandedFood('Grilled chicken breast'), false);
});

test('interpolateMissingDailyWeights sequentially averages missing days and feeds weekly averages', () => {
  const mkWeightDay = (date: string, weightKg: number): DayLog => ({
    userId: 'u1',
    date,
    wentToGym: false,
    workoutType: '',
    workoutCaloriesBurned: 0,
    weightKg,
    waterLiters: 0,
    meals: [],
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0,
    totalFiber: 0,
    totalPotassiumMg: 0,
    totalSodiumMg: 0,
    totalSugarG: 0,
    updatedAt: date,
  });

  // Exact Mon -> Thu test:
  // Mon = 80.0, Thu = 76.0 => Tue = (80+76)/2 = 78.0, Wed = (78+76)/2 = 77.0
  const seqA = interpolateMissingDailyWeights([
    mkWeightDay('2026-11-30', 80.0),
    mkWeightDay('2026-12-03', 76.0),
  ]);
  assert.deepEqual(
    seqA.map((e) => ({ date: e.date, weightKg: e.weightKg, isInterpolated: e.isInterpolated })),
    [
      { date: '2026-11-30', weightKg: 80.0, isInterpolated: false },
      { date: '2026-12-01', weightKg: 78.0, isInterpolated: true },
      { date: '2026-12-02', weightKg: 77.0, isInterpolated: true },
      { date: '2026-12-03', weightKg: 76.0, isInterpolated: false },
    ]
  );

  // Fractional step: Mon = 80.0, Thu = 78.0 => Tue = 79.0, Wed = (79+78)/2 = 78.5
  const seqB = interpolateMissingDailyWeights([
    mkWeightDay('2026-11-30', 80.0),
    mkWeightDay('2026-12-03', 78.0),
  ]);
  assert.equal(seqB[1].weightKg, 79.0);
  assert.equal(seqB[2].weightKg, 78.5);

  const progress = computeWeeklyWeightProgress(
    [
      mkWeightDay('2026-11-16', 74.0),
      mkWeightDay('2026-11-18', 73.6),
      mkWeightDay('2026-11-24', 73.1),
      mkWeightDay('2026-12-01', 72.4),
    ],
    sampleProfile,
    '2026-12-02'
  );

  assert.equal(progress.weeklyPoints.length, 3);
  assert.equal(progress.weeklyPoints[0].entriesCount, 2);
  assert.ok((progress.weeklyPoints[0].interpolatedCount ?? 0) >= 1);
  assert.equal(progress.weeklyPoints[2].weightKg, 72.4);
  assert.ok(progress.totalDeltaKg < 0);
  assert.ok(progress.avgWeeklyChangeKg !== null && progress.avgWeeklyChangeKg < 0);
});

test('computeNutrientContributions and NUTRIENT_EDUCATION_MAP cover foods, supplements, and all 28 biomarkers', () => {
  assert.equal(AI_STRICTNESS_LEVELS.length, 5);
  for (const def of NUTRIENT_DEFINITIONS) {
    const info = NUTRIENT_EDUCATION_MAP[def.key];
    assert.ok(info, `Missing education entry for ${def.key}`);
    assert.ok(info.summary.length > 20);
    assert.ok(info.benefits.length >= 3);
    assert.ok(info.topFoods.length >= 4);
  }

  const day: DayLog = {
    userId: 'u1',
    date: '2026-12-02',
    wentToGym: false,
    workoutType: '',
    workoutCaloriesBurned: 0,
    weightKg: null,
    waterLiters: 0,
    meals: [
      {
        id: 'm1',
        slot: 'Breakfast',
        title: 'Eggs and salmon',
        items: [
          {
            id: 'i1',
            name: 'Wild salmon',
            grams: 100,
            calories: 200,
            protein: 22,
            carbs: 0,
            fat: 12,
            micronutrients: { vitaminDMcg: 14 },
            sourceType: 'verified',
          },
        ],
        totalCalories: 200,
        totalProtein: 22,
        totalCarbs: 0,
        totalFat: 12,
        totalFiber: 0,
        totalPotassiumMg: 0,
        totalSodiumMg: 0,
        totalSugarG: 0,
        loggedAt: '2026-12-02T08:00:00Z',
      },
    ],
    supplements: [
      {
        id: 's1',
        name: 'D3 Capsule',
        nutrients: [
          { id: 'n1', nutrient: 'vitaminDMcg', amount: 1000, unit: 'IU', canonicalAmount: 25 },
        ],
        loggedAt: '2026-12-02T08:30:00Z',
      },
    ],
    totalCalories: 200,
    totalProtein: 22,
    totalCarbs: 0,
    totalFat: 12,
    totalFiber: 0,
    totalPotassiumMg: 0,
    totalSodiumMg: 0,
    totalSugarG: 0,
    updatedAt: '2026-12-02T08:30:00Z',
  };

  const contribs = computeNutrientContributions('vitaminDMcg', day, 15);
  assert.equal(contribs.length, 2);
  assert.equal(contribs[0].name, 'D3 Capsule');
  assert.equal(contribs[0].amount, 25);
  assert.equal(contribs[1].name, 'Wild salmon');
  assert.equal(contribs[1].amount, 14);
});

test('isAdminEmail and COACHES catalog enforce allowlist and 3 coach definitions cleanly', () => {
  assert.equal(ADMIN_EMAILS.length, 2);
  assert.equal(isAdminEmail('jonramadani.ada@gmail.com'), true);
  assert.equal(isAdminEmail('  JonRamadani.Ada@GMAIL.com '), true);
  assert.equal(isAdminEmail('cpmkingdom@gmail.com'), true);
  assert.equal(isAdminEmail('CPMkingdom@gmail.com'), true);
  assert.equal(isAdminEmail('random.user@gmail.com'), false);
  assert.equal(isAdminEmail(null), false);

  assert.deepEqual(
    COACHES.map((c) => c.id),
    ['santa_cruz', 'bryan_johnson', 'kate_tolo']
  );
  for (const coach of COACHES) {
    assert.ok(coach.imagePath.startsWith('/assets/aistudio/'));
    for (const lvl of AI_STRICTNESS_LEVELS) {
      assert.ok(coach.strictnessPreview[lvl.value]?.length > 15);
    }
  }
  assert.equal(getCoachDefinition('santa_cruz').name, 'Santa Cruz');
  assert.equal(getCoachDefinition('kate_tolo').name, 'Kate Tolo');
  assert.equal(getCoachDefinition(undefined).name, 'Bryan Johnson');
});

test('SequentialTaskRunner executes overlapping async meal requests strictly one-by-one in FIFO order', async () => {
  const runner = new SequentialTaskRunner();
  const events: string[] = [];

  let resolveFirst!: () => void;
  const firstStarted = runner.enqueue(
    () =>
      new Promise<void>((res) => {
        events.push('start-1');
        resolveFirst = () => {
          events.push('end-1');
          res();
        };
      })
  );

  const secondStartedImmediately = runner.enqueue(async () => {
    events.push('start-2-fail');
    throw new Error('simulated error');
  });

  let resolveThird!: () => void;
  const thirdDone = new Promise<void>((res) => {
    resolveThird = res;
  });

  const thirdStartedImmediately = runner.enqueue(async () => {
    events.push('start-3');
    events.push('end-3');
    resolveThird();
  });

  assert.equal(firstStarted, true);
  assert.equal(secondStartedImmediately, false);
  assert.equal(thirdStartedImmediately, false);
  assert.deepEqual(events, ['start-1']);

  resolveFirst();
  await thirdDone;

  assert.deepEqual(events, ['start-1', 'end-1', 'start-2-fail', 'start-3', 'end-3']);
});

test('parseFoodItemsFromText robustly decomposes clauses, counts, grams, and explicit calories', () => {
  // Single food
  const single = parseFoodItemsFromText('Snickers');
  assert.equal(single.length, 1);
  assert.equal(single[0].name, 'Snickers');
  assert.equal(single[0].grams, 100);

  // Clauses with "with" and explicit calorie density
  const compound = parseFoodItemsFromText('80g bread with white combi cheese 251kcal/100g');
  assert.equal(compound.length, 2);
  assert.equal(compound[0].name, 'Bread');
  assert.equal(compound[0].grams, 80);
  assert.equal(compound[1].name, 'White combi cheese');
  assert.equal(compound[1].explicitCaloriesPer100g, 251);

  // Multiple items with counts
  const breakfast = parseFoodItemsFromText('2 eggs, 2 slices bread, and 1 scoop whey protein');
  assert.equal(breakfast.length, 3);
  const eggs = breakfast.find((i) => i.name.toLowerCase().includes('egg'))!;
  assert.ok(eggs);
  assert.equal(eggs.grams, 100); // 2 * 50g

  const bread = breakfast.find((i) => i.name.toLowerCase().includes('bread'))!;
  assert.ok(bread);
  assert.equal(bread.grams, 70); // 2 * 35g

  const protein = breakfast.find((i) => i.name.toLowerCase().includes('whey protein'))!;
  assert.ok(protein);
  assert.equal(protein.grams, 30); // 1 scoop

  // Empty or invalid input
  assert.deepEqual(parseFoodItemsFromText(''), []);
  assert.deepEqual(parseFoodItemsFromText('   '), []);
});

test('parseApiJsonResponse handles valid JSON and non-JSON 404/HTML errors cleanly', async () => {
  const okRes = {
    ok: true,
    status: 200,
    text: async () => JSON.stringify({ reply: 'All biomarkers look strong.' }),
  };
  const okData = await parseApiJsonResponse<{ reply: string }>(okRes);
  assert.equal(okData.reply, 'All biomarkers look strong.');

  const vercel404Res = {
    ok: false,
    status: 404,
    text: async () => 'The page could not be found',
  };
  await assert.rejects(
    () => parseApiJsonResponse(vercel404Res),
    /API route not found \(404\)/
  );

  const apiErrRes = {
    ok: false,
    status: 502,
    text: async () => JSON.stringify({ error: 'Upstream model busy' }),
  };
  await assert.rejects(() => parseApiJsonResponse(apiErrRes), /Upstream model busy/);

  const vercel500Res = {
    ok: false,
    status: 500,
    text: async () => 'A server error has occurred\nFUNCTION_INVOCATION_FAILED',
  };
  await assert.rejects(
    () => parseApiJsonResponse(vercel500Res),
    /Server returned a non-JSON response \(HTTP 500\): A server error has occurred/
  );
});

test('hasSubstantiveCoachContent and getCoachBranchState handle selective compaction and branching', () => {
  assert.equal(
    hasSubstantiveCoachContent([
      { role: 'user', content: 'hello' },
      { role: 'assistant', content: 'Hey! How can I help today?' },
      { role: 'user', content: 'Thanks!' },
    ]),
    false
  );

  assert.equal(
    hasSubstantiveCoachContent([
      { role: 'user', content: 'hello' },
      { role: 'user', content: 'I am allergic to shellfish and train at 7pm every Tuesday.' },
    ]),
    true
  );

  const msgs = [
    {
      id: 'u-1',
      userId: 'user-1',
      dateKey: '2026-12-03',
      role: 'user' as const,
      content: 'First question',
      timestamp: '2026-12-03T09:00:00Z',
      compacted: false,
    },
    {
      id: 'a-1',
      userId: 'user-1',
      dateKey: '2026-12-03',
      role: 'assistant' as const,
      content: 'First answer',
      timestamp: '2026-12-03T09:00:05Z',
      compacted: false,
    },
    {
      id: 'u-2',
      userId: 'user-1',
      dateKey: '2026-12-03',
      role: 'user' as const,
      content: 'Second question',
      timestamp: '2026-12-03T09:05:00Z',
      compacted: false,
    },
    {
      id: 'a-2',
      userId: 'user-1',
      dateKey: '2026-12-03',
      role: 'assistant' as const,
      content: 'Second answer',
      timestamp: '2026-12-03T09:05:05Z',
      compacted: false,
    },
  ];

  const branchFirst = getCoachBranchState(msgs, 'u-1');
  assert.equal(branchFirst.precedingMessages.length, 0);
  assert.deepEqual(branchFirst.trailingMessageIds, ['a-1', 'u-2', 'a-2']);

  const branchSecond = getCoachBranchState(msgs, 'u-2');
  assert.equal(branchSecond.precedingMessages.length, 2);
  assert.deepEqual(branchSecond.trailingMessageIds, ['a-2']);
});

test('getCoachMessageDeletionIds deletes user message alongside its AI answer while preserving subsequent turns', () => {
  const msgs = [
    {
      id: 'u-1',
      userId: 'user-1',
      dateKey: '2026-12-03',
      role: 'user' as const,
      content: 'First question',
      timestamp: '2026-12-03T09:00:00Z',
      compacted: false,
    },
    {
      id: 'a-1',
      userId: 'user-1',
      dateKey: '2026-12-03',
      role: 'assistant' as const,
      content: 'First answer',
      timestamp: '2026-12-03T09:00:05Z',
      compacted: false,
    },
    {
      id: 'u-2',
      userId: 'user-1',
      dateKey: '2026-12-03',
      role: 'user' as const,
      content: 'Second question',
      timestamp: '2026-12-03T09:05:00Z',
      compacted: false,
    },
    {
      id: 'a-2',
      userId: 'user-1',
      dateKey: '2026-12-03',
      role: 'assistant' as const,
      content: 'Second answer',
      timestamp: '2026-12-03T09:05:05Z',
      compacted: false,
    },
  ];

  assert.deepEqual(getCoachMessageDeletionIds(msgs, 'u-1'), ['u-1', 'a-1']);
  assert.deepEqual(getCoachMessageDeletionIds(msgs, 'u-2'), ['u-2', 'a-2']);
  assert.deepEqual(getCoachMessageDeletionIds(msgs, 'a-1'), ['a-1']);
  assert.deepEqual(getCoachMessageDeletionIds(msgs, 'missing'), []);
});

test('computeWeeklyCalorieBudget rebalances remaining days and triggers floating +100 kcal cheat day immediately', () => {
  const budgetProfile: UserProfile = {
    ...sampleProfile,
    customMaintenanceKcal: 2600,
    customBaselineEnabled: true,
    calories: 2000,
    trainingBonusKcal: 250,
  };

  const mkFoodDay = (date: string, totalCalories: number, wentToGym = false): DayLog => ({
    userId: 'user-1',
    date,
    wentToGym,
    workoutType: '',
    workoutCaloriesBurned: 0,
    weightKg: null,
    waterLiters: 0,
    meals: [],
    totalCalories,
    totalProtein: 100,
    totalCarbs: 150,
    totalFat: 60,
    totalFiber: 20,
    totalPotassiumMg: 2500,
    totalSodiumMg: 1500,
    totalSugarG: 20,
    updatedAt: date,
  });

  // Week: Mon 2026-11-30 .. Sun 2026-12-06; Today is Tue 2026-12-01.
  // Monday ate 2,600 kcal (+600 over 2,000 goal, right AT maintenance -> Cheat Day NOT yet triggered since < 2,700).
  const beforeCheat = computeWeeklyCalorieBudget(
    [mkFoodDay('2026-11-30', 2600)],
    budgetProfile,
    '2026-12-01'
  );
  assert.equal(beforeCheat.weekStartDate, '2026-11-30');
  assert.equal(beforeCheat.weekEndDate, '2026-12-06');
  assert.equal(beforeCheat.weeklyTargetCalories, 14000);
  assert.equal(beforeCheat.todayCheatThresholdCalories, 2700);
  assert.equal(beforeCheat.cheatDayUsed, false);
  // +600 excess on Monday spread over Tue..Sun (6 days) = -100 kcal/day -> today rebalanced target = 1,900 kcal
  assert.equal(beforeCheat.todayRebalancedTargetCalories, 1900);
  assert.equal(beforeCheat.todayDailyDeltaFromGoal, -100);
  assert.equal(beforeCheat.weeklyRemainingCalories, 11400);

  // Tuesday logs 2,700 kcal (exactly maintenance 2600 + 100) -> Cheat Day immediately consumed!
  // Wed..Sun (5 days left): 14000 - 2600 - 2700 = 8700 / 5 = 1,740 kcal/day
  const afterCheat = computeWeeklyCalorieBudget(
    [mkFoodDay('2026-11-30', 2600), mkFoodDay('2026-12-01', 2700)],
    budgetProfile,
    '2026-12-01'
  );
  assert.equal(afterCheat.cheatDayUsed, true);
  assert.equal(afterCheat.cheatDayDate, '2026-12-01');
  assert.equal(afterCheat.cheatDayWeekday, 'Tue');
  assert.equal(afterCheat.cheatDayOverMaintenanceKcal, 100);
  assert.equal(afterCheat.futureRebalancedDailyTargetCalories, 1740);
  assert.equal(afterCheat.futureDailyDeltaFromBaseGoal, -260);
});

test('missing past day imputation, Saturday-Sunday rebalancing, and yesterday popup work as requested', () => {
  const planProfile: UserProfile = {
    ...sampleProfile,
    customMaintenanceKcal: 2600,
    customBaselineEnabled: true,
    calories: 2000,
    trainingBonusKcal: 0,
  };

  const mkFoodDay = (
    date: string,
    totalCalories: number,
    opts?: { confirmedFasting?: boolean; estimatedFromAverage?: boolean }
  ): DayLog => ({
    userId: 'user-1',
    date,
    wentToGym: false,
    workoutType: '',
    workoutCaloriesBurned: 0,
    weightKg: null,
    waterLiters: 0,
    meals:
      totalCalories > 0
        ? [
            {
              id: `m-${date}`,
              slot: 'Lunch',
              title: 'Sample meal',
              items: [],
              totalCalories,
              totalProtein: 100,
              totalCarbs: 150,
              totalFat: 50,
              totalFiber: 15,
              totalPotassiumMg: 1000,
              totalSodiumMg: 800,
              totalSugarG: 10,
              loggedAt: `${date}T12:00:00Z`,
            },
          ]
        : [],
    totalCalories,
    totalProtein: totalCalories > 0 ? 100 : 0,
    totalCarbs: totalCalories > 0 ? 150 : 0,
    totalFat: totalCalories > 0 ? 50 : 0,
    totalFiber: totalCalories > 0 ? 15 : 0,
    totalPotassiumMg: totalCalories > 0 ? 1000 : 0,
    totalSodiumMg: totalCalories > 0 ? 800 : 0,
    totalSugarG: totalCalories > 0 ? 10 : 0,
    confirmedFasting: opts?.confirmedFasting,
    estimatedFromAverage: opts?.estimatedFromAverage,
    updatedAt: date,
  });

  // Scenario A: Saturday 2026-12-05 (Week Mon 2026-11-30 .. Sun 2026-12-06, weeklyTarget = 14000)
  // Mon..Fri ate 2200/day = 11000 kcal total -> 3000 kcal remaining for Sat + Sun!
  const satMorningDays = [
    mkFoodDay('2026-11-30', 2200),
    mkFoodDay('2026-12-01', 2200),
    mkFoodDay('2026-12-02', 2200),
    mkFoodDay('2026-12-03', 2200),
    mkFoodDay('2026-12-04', 2200),
  ];
  const satBudget = computeWeeklyCalorieBudget(satMorningDays, planProfile, '2026-12-05');
  assert.equal(satBudget.weeklyRemainingCalories, 3000);
  assert.equal(satBudget.todayRebalancedTargetCalories, 1500);
  assert.equal(satBudget.futureRebalancedDailyTargetCalories, 1500);

  // User eats 2000 kcal on Saturday -> Sunday automatically drops to 1000 kcal!
  const satAfterEating = computeWeeklyCalorieBudget(
    [...satMorningDays, mkFoodDay('2026-12-05', 2000)],
    planProfile,
    '2026-12-05'
  );
  assert.equal(satAfterEating.todayRebalancedTargetCalories, 1500);
  assert.equal(satAfterEating.futureRebalancedDailyTargetCalories, 1000);

  // Scenario B: Unlogged past day inside active tracking (Tue missing after Mon 2400 & Wed 2000)
  // Uses current week avg so far = 2200 kcal instead of 0 kcal!
  const missingTue = computeWeeklyCalorieBudget(
    [mkFoodDay('2026-11-30', 2400), mkFoodDay('2026-12-02', 2000)],
    planProfile,
    '2026-12-03'
  );
  const tueSummary = missingTue.days.find((d) => d.date === '2026-12-01')!;
  assert.equal(tueSummary.isEstimated, true);
  assert.equal(tueSummary.consumedCalories, 2200);

  // Confirmed fasting day must remain 0 kcal
  const fastedTue = computeWeeklyCalorieBudget(
    [
      mkFoodDay('2026-11-30', 2400),
      mkFoodDay('2026-12-01', 0, { confirmedFasting: true }),
      mkFoodDay('2026-12-02', 2000),
    ],
    planProfile,
    '2026-12-03'
  );
  const fastedSummary = fastedTue.days.find((d) => d.date === '2026-12-01')!;
  assert.equal(fastedSummary.confirmedFasting, true);
  assert.equal(fastedSummary.isEstimated, false);
  assert.equal(fastedSummary.consumedCalories, 0);

  // Scenario C: Past week fallback when current week has no logged days yet
  const prevWeekEst = estimateMissingDailyCalories(
    [mkFoodDay('2026-11-23', 1900), mkFoodDay('2026-11-25', 2100)],
    planProfile,
    '2026-11-30'
  );
  assert.equal(prevWeekEst.calories, 2000);
  assert.equal(prevWeekEst.sourceLabel, 'last week avg');

  // Yesterday popup detection
  assert.equal(findUnloggedYesterdayPromptCandidate([], planProfile, '2026-12-03'), null);
  const yesterdayCandidate = findUnloggedYesterdayPromptCandidate(
    [mkFoodDay('2026-11-30', 2400), mkFoodDay('2026-12-01', 2000)],
    planProfile,
    '2026-12-03'
  );
  assert.ok(yesterdayCandidate);
  assert.equal(yesterdayCandidate.dateKey, '2026-12-02');
  assert.equal(yesterdayCandidate.suggestedCalories, 2200);

  // Suppressed when yesterday was confirmed fasting
  assert.equal(
    findUnloggedYesterdayPromptCandidate(
      [
        mkFoodDay('2026-11-30', 2400),
        mkFoodDay('2026-12-02', 0, { confirmedFasting: true }),
      ],
      planProfile,
      '2026-12-03'
    ),
    null
  );
});

test('build30DayDetailedCoachContext exposes exact foods, grams, and 28 vitamins per day within 30-day window', () => {
  const recentDay: DayLog = {
    userId: 'u1',
    date: '2026-11-20',
    wentToGym: true,
    workoutType: 'Strength',
    workoutCaloriesBurned: 300,
    weightKg: 72.1,
    waterLiters: 2.2,
    meals: [
      {
        id: 'm1',
        slot: 'Dinner',
        title: 'Salmon & Broccoli',
        items: [
          {
            id: 'i1',
            name: 'Wild salmon',
            grams: 180,
            calories: 374,
            protein: 36,
            carbs: 0,
            fat: 24,
            micronutrients: { vitaminDMcg: 18, vitaminB12Mcg: 5.2 },
            sourceType: 'verified',
          },
          {
            id: 'i2',
            name: 'Steamed broccoli',
            grams: 150,
            calories: 52,
            protein: 4,
            carbs: 10,
            fat: 1,
            micronutrients: { vitaminCMg: 98, vitaminKMcg: 150, fiber: 4 },
            sourceType: 'verified',
          },
        ],
        totalCalories: 426,
        totalProtein: 40,
        totalCarbs: 10,
        totalFat: 25,
        totalFiber: 4,
        totalPotassiumMg: 600,
        totalSodiumMg: 120,
        totalSugarG: 2,
        loggedAt: '2026-11-20T18:15:00Z',
      },
    ],
    totalCalories: 426,
    totalProtein: 40,
    totalCarbs: 10,
    totalFat: 25,
    totalFiber: 4,
    totalPotassiumMg: 600,
    totalSodiumMg: 120,
    totalSugarG: 2,
    updatedAt: '2026-11-20T18:15:00Z',
  };

  const oldOutside30Days: DayLog = {
    ...recentDay,
    date: '2026-10-01',
  };

  const ctx = build30DayDetailedCoachContext([oldOutside30Days, recentDay], sampleProfile, '2026-12-03');
  assert.ok(ctx.includes('[2026-11-20] logged'));
  assert.ok(ctx.includes('Wild salmon 180g(374kcal)'));
  assert.ok(ctx.includes('Steamed broccoli 150g(52kcal)'));
  assert.ok(ctx.includes('Vit D:18mcg'));
  assert.ok(ctx.includes('Vit C:98mg'));
  assert.ok(ctx.includes('Vit K:150mcg'));
  assert.ok(!ctx.includes('[2026-10-01]'));
});

test('buildCoachLightweightOverview omits past-day foods/vitamins to save tokens while indexing dates cleanly', () => {
  const dayNov28: DayLog = {
    userId: 'u1',
    date: '2026-11-28',
    wentToGym: true,
    workoutType: 'Strength',
    workoutCaloriesBurned: 280,
    weightKg: 74.5,
    waterLiters: 2.0,
    meals: [
      {
        id: 'm1',
        slot: 'Dinner',
        title: 'Ribeye & Sweet Potato',
        items: [
          {
            id: 'i1',
            name: 'Grilled ribeye steak',
            grams: 240,
            calories: 620,
            protein: 52,
            carbs: 0,
            fat: 44,
            micronutrients: { vitaminB12Mcg: 4.5, zincMg: 11 },
            sourceType: 'verified',
          },
        ],
        totalCalories: 620,
        totalProtein: 52,
        totalCarbs: 0,
        totalFat: 44,
        totalFiber: 0,
        totalPotassiumMg: 540,
        totalSodiumMg: 140,
        totalSugarG: 0,
        loggedAt: '2026-11-28T19:00:00Z',
      },
    ],
    totalCalories: 620,
    totalProtein: 52,
    totalCarbs: 0,
    totalFat: 44,
    totalFiber: 0,
    totalPotassiumMg: 540,
    totalSodiumMg: 140,
    totalSugarG: 0,
    updatedAt: '2026-11-28T19:00:00Z',
  };

  const overview = buildCoachLightweightOverview([dayNov28], sampleProfile, '2026-12-04');
  assert.ok(overview.includes('LAST_30_DAYS_INDEX'));
  assert.ok(overview.includes('2026-11-28(Sat):620kcal,1m,gym,74.5kg'));
  // Ensure detailed foods and vitamin breakdowns are NOT included in the baseline prompt overview
  assert.ok(!overview.includes('Grilled ribeye steak'));
  assert.ok(!overview.includes('Vit B12:'));
  assert.ok(!overview.includes('Vitamins&Minerals'));
});

test('coach lookup code parser and buildSpecificDaysDetailedCoachContext return data strictly for requested dates', () => {
  assert.deepEqual(
    expandCoachLookupDateTokens(['2026-12-01..2026-12-03', 'TODAY', 'YESTERDAY'], '2026-12-04'),
    ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']
  );

  assert.deepEqual(
    extractCoachLookupDates(
      '[[FETCH_DAYS:2026-11-28,2026-11-30]]',
      ['2026-12-02'],
      '2026-12-04'
    ),
    ['2026-11-28', '2026-11-30', '2026-12-02']
  );

  assert.equal(
    stripCoachLookupTags('Checking... [[FETCH_DAYS:2026-11-28]] Done.'),
    'Checking...  Done.'
  );

  const dayA: DayLog = {
    userId: 'u1',
    date: '2026-11-28',
    wentToGym: false,
    workoutType: '',
    workoutCaloriesBurned: 0,
    weightKg: null,
    waterLiters: 1.5,
    meals: [
      {
        id: 'm1',
        slot: 'Lunch',
        title: 'Greek Yogurt Bowl',
        items: [
          {
            id: 'i1',
            name: 'Greek yogurt 2%',
            grams: 200,
            calories: 146,
            protein: 20,
            carbs: 8,
            fat: 4,
            micronutrients: { calciumMg: 230, vitaminB12Mcg: 1.4 },
            sourceType: 'verified',
          },
        ],
        totalCalories: 146,
        totalProtein: 20,
        totalCarbs: 8,
        totalFat: 4,
        totalFiber: 0,
        totalPotassiumMg: 280,
        totalSodiumMg: 70,
        totalSugarG: 7,
        loggedAt: '2026-11-28T12:15:00Z',
      },
    ],
    totalCalories: 146,
    totalProtein: 20,
    totalCarbs: 8,
    totalFat: 4,
    totalFiber: 0,
    totalPotassiumMg: 280,
    totalSodiumMg: 70,
    totalSugarG: 7,
    updatedAt: '2026-11-28T12:15:00Z',
  };

  const dayB: DayLog = {
    ...dayA,
    date: '2026-11-29',
    meals: [
      {
        ...dayA.meals[0],
        id: 'm2',
        title: 'Pepperoni Pizza',
        items: [
          {
            id: 'i2',
            name: 'Pepperoni pizza slice',
            grams: 140,
            calories: 410,
            protein: 17,
            carbs: 42,
            fat: 19,
            sourceType: 'estimated',
          },
        ],
        totalCalories: 410,
      },
    ],
    totalCalories: 410,
  };

  // Request ONLY 2026-11-28 — must NOT include 2026-11-29 food details!
  const fetched = buildSpecificDaysDetailedCoachContext(
    [dayA, dayB],
    sampleProfile,
    ['2026-11-28'],
    '2026-12-04'
  );
  assert.ok(fetched.includes('[2026-11-28] logged'));
  assert.ok(fetched.includes('Greek yogurt 2% 200g(146kcal)'));
  assert.ok(fetched.includes('Ca:230mg'));
  assert.ok(fetched.includes('B12:1.4mcg'));
  assert.ok(!fetched.includes('Pepperoni pizza slice'));
  assert.ok(!fetched.includes('ZeroIntake:'));
});

test('coach lookup supports any historical date (>1 year ago), YYYY-MM month rollup/expansion, and compact >7d ranges', () => {
  const mkHistDay = (date: string, title: string, kcal: number, vitD = 0): DayLog => ({
    userId: 'u1',
    date,
    wentToGym: date.endsWith('15'),
    workoutType: date.endsWith('15') ? 'Strength' : '',
    workoutCaloriesBurned: date.endsWith('15') ? 250 : 0,
    weightKg: 74.0,
    waterLiters: 2.0,
    meals: [
      {
        id: `m-${date}`,
        slot: 'Lunch',
        title,
        items: [
          {
            id: `i-${date}`,
            name: `${title} item`,
            grams: 200,
            calories: kcal,
            protein: 35,
            carbs: 40,
            fat: 14,
            ...(vitD > 0 ? { micronutrients: { vitaminDMcg: vitD } } : {}),
            sourceType: 'verified',
          },
        ],
        totalCalories: kcal,
        totalProtein: 35,
        totalCarbs: 40,
        totalFat: 14,
        totalFiber: 4,
        totalPotassiumMg: 500,
        totalSodiumMg: 300,
        totalSugarG: 3,
        loggedAt: `${date}T12:00:00Z`,
      },
    ],
    totalCalories: kcal,
    totalProtein: 35,
    totalCarbs: 40,
    totalFat: 14,
    totalFiber: 4,
    totalPotassiumMg: 500,
    totalSodiumMg: 300,
    totalSugarG: 3,
    updatedAt: `${date}T12:00:00Z`,
  });

  const hist2024a = mkHistDay('2024-06-15', 'Ribeye & Eggs', 700, 12);
  const hist2024b = mkHistDay('2024-06-18', 'Salmon Bowl', 500, 18);
  const rangeDays = Array.from({ length: 10 }, (_, idx) =>
    mkHistDay(`2026-11-${String(20 + idx).padStart(2, '0')}`, `November Meal ${idx + 1}`, 550, 10)
  );
  const allDays = [hist2024a, hist2024b, ...rangeDays];

  // Overview stays lightweight: exposes EARLIER_MONTHS_INDEX without leaking 2024 foods or vitamins
  const overview = buildCoachLightweightOverview(allDays, sampleProfile, '2026-12-04');
  assert.ok(overview.includes('EARLIER_MONTHS_INDEX'));
  assert.ok(overview.includes('2024-06:2d,avg600kcal,1gym'));
  assert.ok(!overview.includes('Ribeye & Eggs'));
  assert.ok(!overview.includes('Vit D:'));

  // Month lookup expands YYYY-MM cleanly from >2 years ago without -365 day restriction
  const monthExpanded = extractCoachLookupDates(
    '[[FETCH_DAYS:2024-06]]',
    ['2024-06-15'],
    '2026-12-04',
    31,
    allDays
  );
  assert.deepEqual(monthExpanded, ['2024-06-15', '2024-06-18']);

  // Pulling <= 7 historical dates from 2024 gives full gram-level foods + vitamins
  const detailedOld = buildSpecificDaysDetailedCoachContext(
    allDays,
    sampleProfile,
    ['2024-06'],
    '2026-12-04'
  );
  assert.ok(detailedOld.includes('REQUESTED_DAYS_DETAILED_DATA (2024-06-15, 2024-06-18'));
  assert.ok(detailedOld.includes('Ribeye & Eggs item 200g(700kcal)'));
  assert.ok(detailedOld.includes('Vit D:18mcg'));

  // Pulling > 7 dates switches to compact meal-title lines to prevent burning tokens
  const wideCompact = buildSpecificDaysDetailedCoachContext(
    allDays,
    sampleProfile,
    ['2026-11-20..2026-11-29'],
    '2026-12-04'
  );
  assert.ok(wideCompact.includes('REQUESTED_RANGE_COMPACT_DATA (10 dates'));
  assert.ok(wideCompact.includes('[2026-11-20] 550kcal(35/40/14)'));
  assert.ok(wideCompact.includes('L:November Meal 1(550)'));
  assert.ok(!wideCompact.includes('Vitamins&Minerals'));
  assert.ok(!wideCompact.includes('November Meal 1 item 200g'));
});

test('Firestore REST codec round-trips nested meals/arrays/numbers and merges background meal safely', () => {
  const original = {
    userId: 'u1',
    date: '2026-12-05',
    wentToGym: true,
    weightKg: 71.4,
    waterLiters: 2.25,
    totalCalories: 640,
    nullField: null,
    meals: [
      {
        id: 'meal-1',
        title: 'Salmon & Rice',
        items: [{ name: 'Salmon', grams: 150, calories: 312 }],
      },
    ],
  };

  const encoded = toFirestoreFields(original);
  const decoded = fromFirestoreFields(encoded);
  assert.deepEqual(decoded, original);

  const existingDay: Partial<DayLog> = {
    userId: 'u1',
    date: '2026-12-05',
    wentToGym: true,
    workoutType: 'Upper Pull',
    workoutCaloriesBurned: 280,
    weightKg: 71.2,
    waterLiters: 1.5,
    confirmedFasting: true,
    meals: [
      {
        id: 'existing-meal',
        slot: 'Breakfast',
        title: 'Oats & Whey',
        items: [
          {
            id: 'i-1',
            name: 'Rolled oats',
            grams: 60,
            calories: 225,
            protein: 8,
            carbs: 40,
            fat: 4,
            sourceType: 'verified',
          },
        ],
        totalCalories: 225,
        totalProtein: 8,
        totalCarbs: 40,
        totalFat: 4,
        totalFiber: 6,
        totalPotassiumMg: 210,
        totalSodiumMg: 10,
        totalSugarG: 1,
        micronutrients: { magnesiumMg: 80 },
        loggedAt: '2026-12-05T08:00:00Z',
      },
    ],
    supplements: [
      {
        id: 'sup-1',
        name: 'Vitamin D3',
        nutrients: [
          {
            id: 'n-1',
            nutrient: 'vitaminDMcg',
            amount: 2000,
            unit: 'IU',
            canonicalAmount: 50,
          },
        ],
        loggedAt: '2026-12-05T08:05:00Z',
      },
    ],
  };

  const bgMeal: LoggedMeal = {
    id: 'bg-meal-2',
    slot: 'Lunch',
    title: 'Grilled Chicken Bowl',
    items: [
      {
        id: 'i-2',
        name: 'Chicken breast',
        grams: 180,
        calories: 297,
        protein: 55,
        carbs: 0,
        fat: 6,
        fiber: 0,
        potassiumMg: 460,
        sodiumMg: 120,
        sugarG: 0,
        micronutrients: { vitaminB6Mg: 0.9 },
        sourceType: 'verified',
      },
    ],
    totalCalories: 297,
    totalProtein: 55,
    totalCarbs: 0,
    totalFat: 6,
    totalFiber: 0,
    totalPotassiumMg: 460,
    totalSodiumMg: 120,
    totalSugarG: 0,
    micronutrients: { vitaminB6Mg: 0.9 },
    loggedAt: '2026-12-05T12:30:00Z',
  };

  const merged = buildMergedDayLogPayload('u1', '2026-12-05', existingDay, bgMeal);
  assert.equal(merged.meals.length, 2);
  assert.equal(merged.wentToGym, true);
  assert.equal(merged.weightKg, 71.2);
  assert.equal(merged.confirmedFasting, false);
  assert.equal(merged.totalCalories, 522);
  assert.equal(merged.totalProtein, 63);
  assert.equal(merged.micronutrients?.vitaminDMcg, 50);
  assert.equal(merged.micronutrients?.vitaminB6Mg, 0.9);
  // Deduplicates idempotently on retry with same meal ID
  const deduped = buildMergedDayLogPayload('u1', '2026-12-05', merged, bgMeal);
  assert.equal(deduped.meals.length, 2);
});

test('pending meal lifecycle only allows deletion after logged meal is confirmed in days and supports retry/snooze/stale recovery', () => {
  const record = buildPendingMealRecord({
    id: 'job-101',
    userId: 'u1',
    targetDateKey: '2026-12-05',
    requestedSlot: 'Lunch',
    previewLabel: 'Chicken rice bowl',
    description: '200g chicken and 150g white rice',
    imageBase64: 'YWJj',
    mimeType: 'image/jpeg',
    nowIso: '2026-12-05T10:00:00.000Z',
  });
  assert.equal(record.status, 'queued');
  assert.equal(record.retryCount, 0);

  const completedPending: PendingMealLog = {
    ...record,
    status: 'completed',
    loggedMealId: 'meal-999',
  };
  // Not present in days yet -> MUST NOT confirm deletion
  assert.equal(isPendingMealConfirmationReady(completedPending, []), false);

  const dayWithoutMeal: DayLog = {
    userId: 'u1',
    date: '2026-12-05',
    wentToGym: false,
    workoutType: '',
    workoutCaloriesBurned: 0,
    weightKg: null,
    waterLiters: 0,
    meals: [],
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0,
    totalFiber: 0,
    totalPotassiumMg: 0,
    totalSodiumMg: 0,
    totalSugarG: 0,
    updatedAt: '2026-12-05T10:01:00.000Z',
  };
  assert.equal(isPendingMealConfirmationReady(completedPending, [dayWithoutMeal]), false);

  const dayWithConfirmedMeal: DayLog = {
    ...dayWithoutMeal,
    meals: [
      {
        id: 'meal-999',
        slot: 'Lunch',
        title: 'Chicken rice bowl',
        items: [],
        totalCalories: 540,
        totalProtein: 45,
        totalCarbs: 60,
        totalFat: 10,
        totalFiber: 2,
        totalPotassiumMg: 400,
        totalSodiumMg: 250,
        totalSugarG: 1,
        loggedAt: '2026-12-05T10:01:00.000Z',
      },
    ],
    totalCalories: 540,
  };
  assert.equal(isPendingMealConfirmationReady(completedPending, [dayWithConfirmedMeal]), true);

  // Actionable failure respects snooze intervals and session snooze
  const nowMs = Date.parse('2026-12-05T10:05:00.000Z');
  const failedJob: PendingMealLog = {
    ...record,
    status: 'failed',
    errorMessage: 'Network offline',
    remindAfter: '2026-12-05T10:35:00.000Z',
  };
  assert.equal(isPendingMealActionableFailure(failedJob, nowMs, new Set()), false);
  assert.equal(
    isPendingMealActionableFailure(failedJob, Date.parse('2026-12-05T10:36:00.000Z'), new Set()),
    true
  );
  assert.equal(
    isPendingMealActionableFailure(
      { ...failedJob, remindAfter: null },
      nowMs,
      new Set(['job-101'])
    ),
    false
  );

  // Stale detection recovers orphaned processing jobs only when not active locally
  const oldProcessing: PendingMealLog = {
    ...record,
    status: 'processing',
    updatedAt: '2026-12-05T10:00:00.000Z',
  };
  assert.equal(isPendingMealStaleInFlight(oldProcessing, nowMs, new Set(['job-101'])), false);
  assert.equal(isPendingMealStaleInFlight(oldProcessing, nowMs, new Set()), true);

  // Merging Firebase + offline local backups preserves local failure while respecting Firebase completed
  const localFailed: LocalPendingMealBackup = {
    ...record,
    status: 'failed',
    errorMessage: 'Offline',
    updatedAt: '2026-12-05T10:02:00.000Z',
    syncedToFirebase: false,
  };
  const mergedQueuedVsFailed = mergePendingMealSources([record], [localFailed]);
  assert.equal(mergedQueuedVsFailed[0].status, 'failed');

  const mergedCompletedVsLocal = mergePendingMealSources(
    [{ ...completedPending, updatedAt: '2026-12-05T10:03:00.000Z' }],
    [localFailed]
  );
  assert.equal(mergedCompletedVsLocal[0].status, 'completed');

  // Endpoint resolution handles optional Railway URL cleanly
  assert.equal(getAnalyzeMealJobEndpoint(undefined), '/api/analyze-meal-job');
  assert.equal(
    getAnalyzeMealJobEndpoint('https://tramonto-worker.up.railway.app/'),
    'https://tramonto-worker.up.railway.app/api/analyze-meal-job'
  );
});

