export type MealSlot = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks';

export type DataSourceType = 'verified' | 'estimated' | 'manual';

export type BiologicalSex = 'male' | 'female' | 'other';

export type ActivityLevel = 'Sedentary' | 'Light' | 'Moderate' | 'Active' | 'Very Active';

export type AiStrictness = 'easy_going' | 'low' | 'normal' | 'high' | 'extreme';

export type CoachId = 'santa_cruz' | 'bryan_johnson' | 'kate_tolo';

export type AccessRequestStatus = 'pending' | 'approved' | 'denied' | 'blocked';

export interface AccessRequest {
  userId: string;
  email: string;
  displayName: string;
  selectedCoach: CoachId;
  aiStrictness: AiStrictness;
  status: AccessRequestStatus;
  requestedAt: string;
  updatedAt: string;
  reviewedBy?: string;
}

export type NutrientKey =
  | 'fiber'
  | 'sugarG'
  | 'vitaminAMcg'
  | 'vitaminCMg'
  | 'vitaminDMcg'
  | 'vitaminEMg'
  | 'vitaminKMcg'
  | 'vitaminB1Mg'
  | 'vitaminB2Mg'
  | 'vitaminB3Mg'
  | 'vitaminB5Mg'
  | 'vitaminB6Mg'
  | 'vitaminB7Mcg'
  | 'vitaminB9Mcg'
  | 'vitaminB12Mcg'
  | 'calciumMg'
  | 'ironMg'
  | 'magnesiumMg'
  | 'phosphorusMg'
  | 'potassiumMg'
  | 'sodiumMg'
  | 'zincMg'
  | 'copperMcg'
  | 'manganeseMg'
  | 'seleniumMcg'
  | 'iodineMcg'
  | 'chromiumMcg'
  | 'molybdenumMcg';

export type NutrientUnit = 'mcg' | 'mg' | 'g' | 'IU';

export type MicronutrientMap = Partial<Record<NutrientKey, number>>;

export interface SupplementNutrientItem {
  id: string;
  nutrient: NutrientKey;
  amount: number;
  unit: NutrientUnit;
  canonicalAmount: number;
}

export interface SupplementEntry {
  id: string;
  name: string;
  nutrients: SupplementNutrientItem[];
  loggedAt: string;
}

export interface SavedSupplement {
  id: string;
  userId: string;
  name: string;
  nutrients: SupplementNutrientItem[];
  createdAt: string;
  updatedAt: string;
}

export interface FoodLibraryItem {
  id: string;
  userId: string;
  name: string;
  normalizedName: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g?: number;
  potassiumMgPer100g?: number;
  sodiumMgPer100g?: number;
  sugarGPer100g?: number;
  micronutrientsPer100g?: MicronutrientMap;
  sourceNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FoodLibraryCandidate {
  name: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g?: number;
  potassiumMgPer100g?: number;
  sodiumMgPer100g?: number;
  sugarGPer100g?: number;
  micronutrientsPer100g?: MicronutrientMap;
  sourceNote?: string;
}

export interface ItemPosition {
  x: number;
  y: number;
}

export interface FoodItem {
  id: string;
  name: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  potassiumMg?: number;
  sodiumMg?: number;
  sugarG?: number;
  micronutrients?: MicronutrientMap;
  sourceType: DataSourceType;
  sourceName?: string;
  position?: ItemPosition;
}

export interface LoggedMeal {
  id: string;
  slot: MealSlot;
  title: string;
  items: FoodItem[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFiber: number;
  totalPotassiumMg: number;
  totalSodiumMg: number;
  totalSugarG: number;
  micronutrients?: MicronutrientMap;
  loggedAt: string;
}

export interface DayLog {
  userId: string;
  date: string; // YYYY-MM-DD (Kosovo local date)
  wentToGym: boolean;
  workoutType: string;
  workoutCaloriesBurned: number;
  weightKg: number | null;
  waterLiters: number;
  meals: LoggedMeal[];
  supplements?: SupplementEntry[];
  micronutrients?: MicronutrientMap;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFiber: number;
  totalPotassiumMg: number;
  totalSodiumMg: number;
  totalSugarG: number;
  confirmedFasting?: boolean;
  estimatedFromAverage?: boolean;
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  email?: string;
  displayName?: string;
  age: number;
  sex: BiologicalSex;
  heightCm: number;
  startWeightKg: number;
  currentWeightKg: number;
  goalWeightKg: number;
  weeklyPaceKg: number;
  activityLevel: ActivityLevel;
  customMaintenanceKcal?: number | null;
  customBaselineEnabled: boolean;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  trainingBonusKcal: number;
  selectedCoach?: CoachId;
  aiStrictness: AiStrictness;
  calorieBlockers?: string[];
  onboardingCompleted?: boolean;
  aiNotes: string;
  mealReminders: boolean;
  reminderTimes: {
    Breakfast: string;
    Lunch: string;
    Dinner: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface SuggestedMealCard {
  title: string;
  slot: MealSlot;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  items: FoodItem[];
  logged?: boolean;
}

export interface CoachMessage {
  id: string;
  userId: string;
  dateKey: string; // YYYY-MM-DD
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  compacted: boolean;
  responseTimeMs?: number;
  suggestedMeal?: SuggestedMealCard;
}

export type PendingMealStatus = 'queued' | 'processing' | 'failed' | 'completed';

export interface PendingMealLog {
  id: string;
  userId: string;
  targetDateKey: string;
  requestedSlot: MealSlot | 'Auto';
  previewLabel: string;
  description?: string;
  imageBase64?: string;
  mimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
  status: PendingMealStatus;
  errorMessage?: string;
  loggedMealId?: string;
  loggedMealTitle?: string;
  loggedMealSlot?: MealSlot;
  loggedCalories?: number;
  remindAfter?: string | null;
  retryCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MealAnalysisJob {
  id: string;
  label: string;
  requestedSlot: MealSlot | 'Auto';
  predictedSlot: MealSlot;
  status: 'queued' | 'analyzing' | 'logged' | 'error';
  mealTitle?: string;
  mealSlot?: MealSlot;
  calories?: number;
  error?: string;
  targetDateKey: string;
  pendingMealId?: string;
}

export interface CoachDailySummary {
  userId: string;
  dateKey: string; // YYYY-MM-DD
  summary: string;
  messageCount: number;
  compactedAt: string;
}

export interface MealAnalysisResult {
  mealTitle: string;
  mealSlot: MealSlot;
  items: FoodItem[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFiber: number;
  totalPotassiumMg: number;
  totalSodiumMg: number;
  totalSugarG: number;
  micronutrients?: MicronutrientMap;
  pipelineInfo: {
    visionModel: string;
    verificationProvider: string;
    verifiedCount: number;
    estimatedCount: number;
    kosovoTime: string;
  };
  foodLibraryUpserts?: FoodLibraryCandidate[];
  imagePreview?: string;
}
