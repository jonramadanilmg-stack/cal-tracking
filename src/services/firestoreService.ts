import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import type {
  AccessRequest,
  AccessRequestStatus,
  AiStrictness,
  CoachDailySummary,
  CoachId,
  CoachMessage,
  DayLog,
  FoodItem,
  FoodLibraryCandidate,
  FoodLibraryItem,
  LoggedMeal,
  MicronutrientMap,
  PendingMealLog,
  PendingMealStatus,
  SavedSupplement,
  SupplementEntry,
  UserProfile,
} from '../types/nutrition';
import {
  NUTRIENT_DEFINITIONS,
  buildFoodLibraryId,
  calculateAdaptiveTargets,
  calculateDayMicronutrients,
  convertNutrientToCanonical,
  normalizeFoodName,
  recalculateMealFromItems,
} from '../utils/nutrition';

const VALID_STRICTNESS = new Set<AiStrictness>([
  'easy_going',
  'low',
  'normal',
  'high',
  'extreme',
]);

const VALID_COACHES = new Set<CoachId>(['santa_cruz', 'bryan_johnson', 'kate_tolo']);

function normalizeStrictness(val: unknown): AiStrictness {
  return typeof val === 'string' && VALID_STRICTNESS.has(val as AiStrictness)
    ? (val as AiStrictness)
    : 'normal';
}

function normalizeCoachId(val: unknown): CoachId {
  return typeof val === 'string' && VALID_COACHES.has(val as CoachId)
    ? (val as CoachId)
    : 'bryan_johnson';
}

function sanitizeProfilePayload(uid: string, profile: UserProfile): UserProfile {
  return {
    ...profile,
    uid,
    email: (profile.email ?? '').slice(0, 320),
    displayName: (profile.displayName ?? '').slice(0, 120),
    age: Math.min(110, Math.max(13, Math.round(profile.age))),
    heightCm: Math.min(250, Math.max(100, Math.round(profile.heightCm))),
    startWeightKg: Math.min(300, Math.max(30, Math.round(profile.startWeightKg * 10) / 10)),
    currentWeightKg: Math.min(300, Math.max(30, Math.round(profile.currentWeightKg * 10) / 10)),
    goalWeightKg: Math.min(300, Math.max(30, Math.round(profile.goalWeightKg * 10) / 10)),
    weeklyPaceKg: Math.min(1.5, Math.max(-1.5, Math.round(profile.weeklyPaceKg * 100) / 100)),
    customMaintenanceKcal:
      typeof profile.customMaintenanceKcal === 'number' && Number.isFinite(profile.customMaintenanceKcal)
        ? Math.min(6000, Math.max(800, Math.round(profile.customMaintenanceKcal)))
        : null,
    calories: Math.min(6000, Math.max(800, Math.round(profile.calories))),
    protein: Math.min(500, Math.max(20, Math.round(profile.protein))),
    carbs: Math.min(800, Math.max(20, Math.round(profile.carbs))),
    fat: Math.min(300, Math.max(15, Math.round(profile.fat))),
    trainingBonusKcal: Math.min(1500, Math.max(0, Math.round(profile.trainingBonusKcal))),
    selectedCoach: normalizeCoachId(profile.selectedCoach),
    aiStrictness: normalizeStrictness(profile.aiStrictness),
    calorieBlockers: (profile.calorieBlockers ?? [])
      .slice(0, 12)
      .map((b) => b.trim().slice(0, 60))
      .filter(Boolean),
    onboardingCompleted: Boolean(profile.onboardingCompleted),
    aiNotes: profile.aiNotes.slice(0, 2000),
  };
}

export function createDefaultProfile(user: User): UserProfile {
  const now = new Date().toISOString();
  const base: UserProfile = {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName ?? '',
    age: 26,
    sex: 'male',
    heightCm: 178,
    startWeightKg: 75,
    currentWeightKg: 75,
    goalWeightKg: 70,
    weeklyPaceKg: -0.5,
    activityLevel: 'Moderate',
    customMaintenanceKcal: null,
    customBaselineEnabled: false,
    calories: 2100,
    protein: 130,
    carbs: 240,
    fat: 70,
    trainingBonusKcal: 250,
    selectedCoach: 'bryan_johnson',
    aiStrictness: 'normal',
    calorieBlockers: [],
    onboardingCompleted: false,
    aiNotes: '',
    mealReminders: true,
    reminderTimes: {
      Breakfast: '08:30',
      Lunch: '13:00',
      Dinner: '19:30',
    },
    createdAt: now,
    updatedAt: now,
  };
  const targets = calculateAdaptiveTargets(base, false);
  return {
    ...base,
    calories: targets.baseCalories,
    protein: targets.protein,
    carbs: targets.carbs,
    fat: targets.fat,
  };
}

function normalizeLoadedProfile(uid: string, raw: Partial<UserProfile>): UserProfile {
  const now = new Date().toISOString();
  const base: UserProfile = {
    uid,
    email: typeof raw.email === 'string' ? raw.email : '',
    displayName: typeof raw.displayName === 'string' ? raw.displayName : '',
    age: typeof raw.age === 'number' && Number.isFinite(raw.age) ? raw.age : 26,
    sex: raw.sex === 'female' || raw.sex === 'other' || raw.sex === 'male' ? raw.sex : 'male',
    heightCm: typeof raw.heightCm === 'number' && Number.isFinite(raw.heightCm) ? raw.heightCm : 178,
    startWeightKg:
      typeof raw.startWeightKg === 'number' && Number.isFinite(raw.startWeightKg)
        ? raw.startWeightKg
        : 75,
    currentWeightKg:
      typeof raw.currentWeightKg === 'number' && Number.isFinite(raw.currentWeightKg)
        ? raw.currentWeightKg
        : 75,
    goalWeightKg:
      typeof raw.goalWeightKg === 'number' && Number.isFinite(raw.goalWeightKg)
        ? raw.goalWeightKg
        : 70,
    weeklyPaceKg:
      typeof raw.weeklyPaceKg === 'number' && Number.isFinite(raw.weeklyPaceKg)
        ? raw.weeklyPaceKg
        : -0.5,
    activityLevel: raw.activityLevel ?? 'Moderate',
    customMaintenanceKcal:
      typeof raw.customMaintenanceKcal === 'number' && Number.isFinite(raw.customMaintenanceKcal)
        ? raw.customMaintenanceKcal
        : null,
    customBaselineEnabled: Boolean(raw.customBaselineEnabled),
    calories: typeof raw.calories === 'number' && Number.isFinite(raw.calories) ? raw.calories : 2100,
    protein: typeof raw.protein === 'number' && Number.isFinite(raw.protein) ? raw.protein : 130,
    carbs: typeof raw.carbs === 'number' && Number.isFinite(raw.carbs) ? raw.carbs : 240,
    fat: typeof raw.fat === 'number' && Number.isFinite(raw.fat) ? raw.fat : 70,
    trainingBonusKcal:
      typeof raw.trainingBonusKcal === 'number' && Number.isFinite(raw.trainingBonusKcal)
        ? raw.trainingBonusKcal
        : 250,
    selectedCoach: normalizeCoachId(raw.selectedCoach),
    aiStrictness: normalizeStrictness(raw.aiStrictness),
    calorieBlockers: Array.isArray(raw.calorieBlockers) ? raw.calorieBlockers : [],
    onboardingCompleted: Boolean(raw.onboardingCompleted),
    aiNotes: typeof raw.aiNotes === 'string' ? raw.aiNotes : '',
    mealReminders: typeof raw.mealReminders === 'boolean' ? raw.mealReminders : true,
    reminderTimes: {
      Breakfast: raw.reminderTimes?.Breakfast ?? '08:30',
      Lunch: raw.reminderTimes?.Lunch ?? '13:00',
      Dinner: raw.reminderTimes?.Dinner ?? '19:30',
    },
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now,
  };
  return sanitizeProfilePayload(uid, base);
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const profilePath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return normalizeLoadedProfile(user.uid, snap.data() as Partial<UserProfile>);
    }
    const fresh = sanitizeProfilePayload(user.uid, createDefaultProfile(user));
    await setDoc(ref, fresh);
    return fresh;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

export async function updateUserProfile(
  uid: string,
  currentProfile: UserProfile,
  partial: Partial<UserProfile>
): Promise<UserProfile> {
  const profilePath = `users/${uid}`;
  const merged = sanitizeProfilePayload(uid, {
    ...currentProfile,
    ...partial,
    reminderTimes: {
      ...currentProfile.reminderTimes,
      ...(partial.reminderTimes ?? {}),
    },
    updatedAt: new Date().toISOString(),
  });

  // Never allow mutating uid or createdAt on update
  const { uid: _u, createdAt: _c, ...updatableFields } = merged;
  try {
    await updateDoc(doc(db, 'users', uid), updatableFields);
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
}

export function subscribeToUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const profilePath = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      onData(snap.exists() ? normalizeLoadedProfile(uid, snap.data() as Partial<UserProfile>) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, profilePath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

function sanitizeMicronutrientMap(map?: MicronutrientMap): MicronutrientMap {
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

function stripMealForFirestore(meal: LoggedMeal): LoggedMeal {
  const cleanItems: FoodItem[] = meal.items.slice(0, 20).map((it) => {
    const cleanMicros = sanitizeMicronutrientMap(it.micronutrients);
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

function stripSupplementForFirestore(sup: SupplementEntry): SupplementEntry {
  return {
    id: sup.id.slice(0, 80),
    name: sup.name.trim().slice(0, 100) || 'Supplement',
    nutrients: sup.nutrients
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

export async function saveDayLog(uid: string, dayLog: DayLog): Promise<void> {
  const path = `users/${uid}/days/${dayLog.date}`;
  const cleanMeals = dayLog.meals.slice(0, 30).map(stripMealForFirestore);
  const cleanSupplements = (dayLog.supplements ?? [])
    .slice(0, 30)
    .map(stripSupplementForFirestore)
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

  const payload: DayLog = {
    userId: uid,
    date: dayLog.date,
    wentToGym: Boolean(dayLog.wentToGym),
    workoutType: (dayLog.workoutType ?? '').slice(0, 100),
    workoutCaloriesBurned: Math.min(4000, Math.max(0, Math.round(dayLog.workoutCaloriesBurned || 0))),
    weightKg:
      typeof dayLog.weightKg === 'number' && Number.isFinite(dayLog.weightKg)
        ? Math.min(300, Math.max(30, Math.round(dayLog.weightKg * 10) / 10))
        : null,
    waterLiters: Math.min(20, Math.max(0, Math.round((dayLog.waterLiters || 0) * 100) / 100)),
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
    confirmedFasting: Boolean(
      dayLog.confirmedFasting && cleanMeals.length === 0 && totals.calories === 0
    ),
    estimatedFromAverage: Boolean(dayLog.estimatedFromAverage),
    updatedAt: new Date().toISOString(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'days', dayLog.date), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function normalizeLoadedDayLog(uid: string, raw: Partial<DayLog>): DayLog {
  return {
    userId: typeof raw.userId === 'string' ? raw.userId : uid,
    date: typeof raw.date === 'string' ? raw.date : '',
    wentToGym: Boolean(raw.wentToGym),
    workoutType: typeof raw.workoutType === 'string' ? raw.workoutType : '',
    workoutCaloriesBurned:
      typeof raw.workoutCaloriesBurned === 'number' && Number.isFinite(raw.workoutCaloriesBurned)
        ? raw.workoutCaloriesBurned
        : 0,
    weightKg:
      typeof raw.weightKg === 'number' && Number.isFinite(raw.weightKg) ? raw.weightKg : null,
    waterLiters:
      typeof raw.waterLiters === 'number' && Number.isFinite(raw.waterLiters) ? raw.waterLiters : 0,
    meals: Array.isArray(raw.meals) ? raw.meals : [],
    supplements: Array.isArray(raw.supplements) ? raw.supplements : [],
    micronutrients:
      raw.micronutrients && typeof raw.micronutrients === 'object' ? raw.micronutrients : {},
    totalCalories:
      typeof raw.totalCalories === 'number' && Number.isFinite(raw.totalCalories)
        ? raw.totalCalories
        : 0,
    totalProtein:
      typeof raw.totalProtein === 'number' && Number.isFinite(raw.totalProtein)
        ? raw.totalProtein
        : 0,
    totalCarbs:
      typeof raw.totalCarbs === 'number' && Number.isFinite(raw.totalCarbs) ? raw.totalCarbs : 0,
    totalFat: typeof raw.totalFat === 'number' && Number.isFinite(raw.totalFat) ? raw.totalFat : 0,
    totalFiber:
      typeof raw.totalFiber === 'number' && Number.isFinite(raw.totalFiber) ? raw.totalFiber : 0,
    totalPotassiumMg:
      typeof raw.totalPotassiumMg === 'number' && Number.isFinite(raw.totalPotassiumMg)
        ? raw.totalPotassiumMg
        : 0,
    totalSodiumMg:
      typeof raw.totalSodiumMg === 'number' && Number.isFinite(raw.totalSodiumMg)
        ? raw.totalSodiumMg
        : 0,
    totalSugarG:
      typeof raw.totalSugarG === 'number' && Number.isFinite(raw.totalSugarG) ? raw.totalSugarG : 0,
    confirmedFasting: Boolean(raw.confirmedFasting),
    estimatedFromAverage: Boolean(raw.estimatedFromAverage),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

export function subscribeToDays(
  uid: string,
  onData: (days: DayLog[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/days`;
  const q = query(
    collection(db, 'users', uid, 'days'),
    where('userId', '==', uid),
    orderBy('date', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const days: DayLog[] = snap.docs.map((d) =>
        normalizeLoadedDayLog(uid, d.data() as Partial<DayLog>)
      );
      onData(days);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToCoachMessages(
  uid: string,
  onData: (messages: CoachMessage[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/coachMessages`;
  const q = query(
    collection(db, 'users', uid, 'coachMessages'),
    where('userId', '==', uid),
    orderBy('timestamp', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const msgs: CoachMessage[] = snap.docs.map((d) => d.data() as CoachMessage);
      onData(msgs);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveCoachMessage(uid: string, message: CoachMessage): Promise<void> {
  const path = `users/${uid}/coachMessages/${message.id}`;
  const cleanResponseTimeMs =
    typeof message.responseTimeMs === 'number' && Number.isFinite(message.responseTimeMs)
      ? Math.min(600000, Math.max(0, Math.round(message.responseTimeMs)))
      : undefined;

  const clean: CoachMessage = {
    id: message.id,
    userId: uid,
    dateKey: message.dateKey,
    role: message.role,
    content: message.content.slice(0, 6000),
    timestamp: message.timestamp,
    compacted: Boolean(message.compacted),
    ...(cleanResponseTimeMs !== undefined ? { responseTimeMs: cleanResponseTimeMs } : {}),
    ...(message.suggestedMeal ? { suggestedMeal: message.suggestedMeal } : {}),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'coachMessages', message.id), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCoachMessageLogged(uid: string, message: CoachMessage): Promise<void> {
  if (!message.suggestedMeal) return;
  const path = `users/${uid}/coachMessages/${message.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'coachMessages', message.id), {
      suggestedMeal: { ...message.suggestedMeal, logged: true },
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCoachMessageContent(
  uid: string,
  messageId: string,
  content: string
): Promise<void> {
  const clean = content.trim().slice(0, 6000);
  if (!clean) return;
  const path = `users/${uid}/coachMessages/${messageId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'coachMessages', messageId), {
      content: clean,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCoachMessages(uid: string, messageIds: string[]): Promise<void> {
  if (messageIds.length === 0) return;
  const path = `users/${uid}/coachMessages`;
  try {
    const batch = writeBatch(db);
    for (const id of messageIds) {
      batch.delete(doc(db, 'users', uid, 'coachMessages', id));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function markCoachMessagesCompacted(
  uid: string,
  messageIds: string[]
): Promise<void> {
  if (messageIds.length === 0) return;
  const path = `users/${uid}/coachMessages`;
  try {
    const batch = writeBatch(db);
    for (const id of messageIds) {
      batch.update(doc(db, 'users', uid, 'coachMessages', id), { compacted: true });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function clearTodayCoachMessages(
  uid: string,
  todayMessages: CoachMessage[]
): Promise<void> {
  await deleteCoachMessages(
    uid,
    todayMessages.map((m) => m.id)
  );
}

export function subscribeToCoachMemory(
  uid: string,
  onData: (memories: CoachDailySummary[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/coachMemory`;
  const q = query(
    collection(db, 'users', uid, 'coachMemory'),
    where('userId', '==', uid),
    orderBy('dateKey', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const mems: CoachDailySummary[] = snap.docs.map((d) => d.data() as CoachDailySummary);
      onData(mems);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveCoachDailySummary(
  uid: string,
  summary: CoachDailySummary
): Promise<void> {
  const path = `users/${uid}/coachMemory/${summary.dateKey}`;
  const clean: CoachDailySummary = {
    userId: uid,
    dateKey: summary.dateKey,
    summary: summary.summary.slice(0, 2000),
    messageCount: Math.max(0, Math.round(summary.messageCount)),
    compactedAt: summary.compactedAt,
  };
  try {
    await setDoc(doc(db, 'users', uid, 'coachMemory', summary.dateKey), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToSavedSupplements(
  uid: string,
  onData: (supplements: SavedSupplement[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/savedSupplements`;
  const q = query(
    collection(db, 'users', uid, 'savedSupplements'),
    where('userId', '==', uid),
    orderBy('name', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: SavedSupplement[] = snap.docs.map((d) => d.data() as SavedSupplement);
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveSavedSupplement(
  uid: string,
  supplement: Omit<SavedSupplement, 'userId'>
): Promise<void> {
  const path = `users/${uid}/savedSupplements/${supplement.id}`;
  const cleanNutrients = supplement.nutrients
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
    .filter((n) => n.amount > 0 && n.canonicalAmount > 0);

  if (cleanNutrients.length === 0) return;

  const payload: SavedSupplement = {
    id: supplement.id.slice(0, 128),
    userId: uid,
    name: supplement.name.trim().slice(0, 100) || 'Supplement',
    nutrients: cleanNutrients,
    createdAt: supplement.createdAt || new Date().toISOString(),
    updatedAt: supplement.updatedAt || new Date().toISOString(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'savedSupplements', payload.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSavedSupplement(uid: string, supplementId: string): Promise<void> {
  const path = `users/${uid}/savedSupplements/${supplementId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedSupplements', supplementId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToFoodLibrary(
  uid: string,
  onData: (items: FoodLibraryItem[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/foodLibrary`;
  const q = query(
    collection(db, 'users', uid, 'foodLibrary'),
    where('userId', '==', uid),
    orderBy('name', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: FoodLibraryItem[] = snap.docs.map((d) => d.data() as FoodLibraryItem);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveFoodLibraryItem(
  uid: string,
  candidate: FoodLibraryCandidate,
  existingItem?: FoodLibraryItem | null
): Promise<FoodLibraryItem> {
  const now = new Date().toISOString();
  const cleanName = candidate.name.trim().slice(0, 120) || 'Custom food';
  const normalizedName = (normalizeFoodName(cleanName) || 'custom food').slice(0, 120);
  const id = existingItem?.id ?? buildFoodLibraryId(cleanName);
  const path = `users/${uid}/foodLibrary/${id}`;

  const cleanMicros = sanitizeMicronutrientMap(candidate.micronutrientsPer100g);

  const payload: FoodLibraryItem = {
    id: id.slice(0, 128),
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
    createdAt: existingItem?.createdAt || now,
    updatedAt: now,
  };

  try {
    await setDoc(doc(db, 'users', uid, 'foodLibrary', payload.id), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteFoodLibraryItem(uid: string, itemId: string): Promise<void> {
  const path = `users/${uid}/foodLibrary/${itemId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'foodLibrary', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToOwnAccessRequest(
  uid: string,
  onData: (request: AccessRequest | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `accessRequests/${uid}`;
  return onSnapshot(
    doc(db, 'accessRequests', uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as AccessRequest) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function submitAccessRequest(
  user: User,
  profile: Pick<UserProfile, 'displayName' | 'selectedCoach' | 'aiStrictness'>
): Promise<AccessRequest> {
  const path = `accessRequests/${user.uid}`;
  const now = new Date().toISOString();
  const payload: AccessRequest = {
    userId: user.uid,
    email: (user.email ?? '').slice(0, 320),
    displayName: (profile.displayName || user.displayName || 'Tramonto User').slice(0, 120),
    selectedCoach: normalizeCoachId(profile.selectedCoach),
    aiStrictness: normalizeStrictness(profile.aiStrictness),
    status: 'pending',
    requestedAt: now,
    updatedAt: now,
  };

  try {
    await setDoc(doc(db, 'accessRequests', user.uid), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeToAllAccessRequests(
  onData: (requests: AccessRequest[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'accessRequests';
  const q = query(collection(db, 'accessRequests'), orderBy('requestedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as AccessRequest);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function updateAccessRequestStatus(
  targetUserId: string,
  status: AccessRequestStatus,
  adminEmail: string
): Promise<void> {
  const path = `accessRequests/${targetUserId}`;
  try {
    await updateDoc(doc(db, 'accessRequests', targetUserId), {
      status,
      reviewedBy: adminEmail.slice(0, 320),
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToPendingMeals(
  uid: string,
  onData: (items: PendingMealLog[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/pendingMeals`;
  const q = query(
    collection(db, 'users', uid, 'pendingMeals'),
    where('userId', '==', uid),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as PendingMealLog);
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function savePendingMeal(uid: string, meal: PendingMealLog): Promise<void> {
  const path = `users/${uid}/pendingMeals/${meal.id}`;
  const cleanDescription = meal.description?.trim().slice(0, 2000) || undefined;
  const cleanImageBase64 =
    meal.imageBase64 && meal.imageBase64.length <= 450000 ? meal.imageBase64 : undefined;
  const cleanMime =
    cleanImageBase64 &&
    (meal.mimeType === 'image/jpeg' ||
      meal.mimeType === 'image/png' ||
      meal.mimeType === 'image/webp')
      ? meal.mimeType
      : cleanImageBase64
        ? 'image/jpeg'
        : undefined;

  if (!cleanDescription && !cleanImageBase64) {
    throw new Error('Pending meal must include a description or a compressed photo.');
  }

  const payload: PendingMealLog = {
    id: meal.id.slice(0, 128),
    userId: uid,
    targetDateKey: meal.targetDateKey,
    requestedSlot: meal.requestedSlot,
    previewLabel: (meal.previewLabel.trim() || 'Pending meal').slice(0, 120),
    ...(cleanDescription ? { description: cleanDescription } : {}),
    ...(cleanImageBase64 ? { imageBase64: cleanImageBase64, mimeType: cleanMime } : {}),
    status: meal.status,
    ...(meal.errorMessage ? { errorMessage: meal.errorMessage.slice(0, 500) } : {}),
    ...(meal.loggedMealId ? { loggedMealId: meal.loggedMealId.slice(0, 128) } : {}),
    ...(meal.loggedMealTitle ? { loggedMealTitle: meal.loggedMealTitle.slice(0, 120) } : {}),
    ...(meal.loggedMealSlot ? { loggedMealSlot: meal.loggedMealSlot } : {}),
    ...(typeof meal.loggedCalories === 'number' && Number.isFinite(meal.loggedCalories)
      ? { loggedCalories: Math.min(20000, Math.max(0, Math.round(meal.loggedCalories))) }
      : {}),
    ...(meal.remindAfter !== undefined ? { remindAfter: meal.remindAfter } : {}),
    retryCount: Math.min(50, Math.max(0, Math.round(meal.retryCount || 0))),
    createdAt: meal.createdAt,
    updatedAt: meal.updatedAt,
  };

  try {
    await setDoc(doc(db, 'users', uid, 'pendingMeals', payload.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updatePendingMealStatus(
  uid: string,
  jobId: string,
  updates: {
    status?: PendingMealStatus;
    errorMessage?: string | null;
    loggedMealId?: string | null;
    loggedMealTitle?: string | null;
    loggedMealSlot?: PendingMealLog['loggedMealSlot'] | null;
    loggedCalories?: number | null;
    remindAfter?: string | null;
    retryCount?: number;
  }
): Promise<void> {
  const path = `users/${uid}/pendingMeals/${jobId}`;
  const cleanUpdates: Record<string, unknown> = {
    updatedAt: new Date().toISOString(),
  };

  if (updates.status !== undefined) cleanUpdates.status = updates.status;
  if (updates.errorMessage !== undefined) {
    cleanUpdates.errorMessage =
      updates.errorMessage === null ? null : updates.errorMessage.slice(0, 500);
  }
  if (updates.loggedMealId !== undefined) {
    cleanUpdates.loggedMealId =
      updates.loggedMealId === null ? null : updates.loggedMealId.slice(0, 128);
  }
  if (updates.loggedMealTitle !== undefined) {
    cleanUpdates.loggedMealTitle =
      updates.loggedMealTitle === null ? null : updates.loggedMealTitle.slice(0, 120);
  }
  if (updates.loggedMealSlot !== undefined) {
    cleanUpdates.loggedMealSlot = updates.loggedMealSlot;
  }
  if (updates.loggedCalories !== undefined) {
    cleanUpdates.loggedCalories =
      updates.loggedCalories === null
        ? null
        : Math.min(20000, Math.max(0, Math.round(updates.loggedCalories)));
  }
  if (updates.remindAfter !== undefined) {
    cleanUpdates.remindAfter = updates.remindAfter;
  }
  if (updates.retryCount !== undefined) {
    cleanUpdates.retryCount = Math.min(50, Math.max(0, Math.round(updates.retryCount)));
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'pendingMeals', jobId), cleanUpdates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePendingMeal(uid: string, jobId: string): Promise<void> {
  const path = `users/${uid}/pendingMeals/${jobId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'pendingMeals', jobId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

