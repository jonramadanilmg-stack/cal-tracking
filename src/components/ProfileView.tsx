import React, { useEffect, useState } from 'react';
import { BookOpen, Check, Loader2, LogOut, Minus, Pencil, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import type {
  AccessRequest,
  AccessRequestStatus,
  ActivityLevel,
  AiStrictness,
  BiologicalSex,
  FoodLibraryCandidate,
  FoodLibraryItem,
  UserProfile,
} from '../types/nutrition';
import {
  AI_STRICTNESS_LEVELS,
  AI_STRICTNESS_MAP,
  calculateAdaptiveTargets,
  calculateMacrosForCalories,
  calculateWeeksToGoal,
  calculateWeightProgressPct,
  formatCalories,
  getCoachDefinition,
} from '../utils/nutrition';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { CoachCarousel } from './CoachCarousel';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileViewProps {
  profile: UserProfile;
  todayWentToGym: boolean;
  foodLibrary: FoodLibraryItem[];
  isAdmin?: boolean;
  accessRequests?: AccessRequest[];
  onUpdateAccessStatus?: (targetUserId: string, status: AccessRequestStatus) => Promise<void>;
  onUpdateProfile: (partial: Partial<UserProfile>) => Promise<void>;
  onLogWeight: (weightKg: number) => Promise<void>;
  onSaveFoodLibraryItem: (
    candidate: FoodLibraryCandidate,
    existingItem?: FoodLibraryItem | null
  ) => Promise<void>;
  onDeleteFoodLibraryItem: (itemId: string) => Promise<void>;
  onSignOut: () => Promise<void>;
}

const PACE_OPTIONS = [
  { label: '-0.75 kg', value: -0.75 },
  { label: '-0.5 kg', value: -0.5 },
  { label: '-0.25 kg', value: -0.25 },
  { label: 'Maintain', value: 0 },
  { label: '+0.25 kg', value: 0.25 },
  { label: '+0.5 kg', value: 0.5 },
];

const ACTIVITY_OPTIONS: ActivityLevel[] = [
  'Sedentary',
  'Light',
  'Moderate',
  'Active',
  'Very Active',
];

export function ProfileView({
  profile,
  todayWentToGym,
  foodLibrary,
  isAdmin = false,
  accessRequests = [],
  onUpdateAccessStatus,
  onUpdateProfile,
  onLogWeight,
  onSaveFoodLibraryItem,
  onDeleteFoodLibraryItem,
  onSignOut,
}: ProfileViewProps) {
  const [editingWeightModal, setEditingWeightModal] = useState<'current' | 'goal' | null>(null);
  const [weightField, setWeightField] = useState('');
  const [notesDraft, setNotesDraft] = useState(profile.aiNotes);
  const [notesSavedToast, setNotesSavedToast] = useState(false);
  const [maintenanceInput, setMaintenanceInput] = useState('');
  const [goalInput, setGoalInput] = useState('');
  const [ageInput, setAgeInput] = useState(String(profile.age));
  const [heightInput, setHeightInput] = useState(String(profile.heightCm));

  // Food Library UI state
  const [libSearch, setLibSearch] = useState('');
  const [libFormOpen, setLibFormOpen] = useState(false);
  const [editingLibItem, setEditingLibItem] = useState<FoodLibraryItem | null>(null);
  const [libName, setLibName] = useState('');
  const [libKcal, setLibKcal] = useState('');
  const [libProtein, setLibProtein] = useState('');
  const [libCarbs, setLibCarbs] = useState('');
  const [libFat, setLibFat] = useState('');
  const [libError, setLibError] = useState<string | null>(null);
  const [isSavingLib, setIsSavingLib] = useState(false);

  // Admin requests UI state
  const [requestFilter, setRequestFilter] = useState<'pending' | 'all' | 'approved' | 'restricted'>('pending');
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);

  useBodyScrollLock(editingWeightModal !== null);

  useEffect(() => {
    setNotesDraft(profile.aiNotes);
  }, [profile.aiNotes]);

  const adaptive = calculateAdaptiveTargets(profile, todayWentToGym);

  useEffect(() => {
    setMaintenanceInput(String(adaptive.maintenanceCalories));
  }, [adaptive.maintenanceCalories]);

  useEffect(() => {
    setGoalInput(String(adaptive.baseCalories));
  }, [adaptive.baseCalories]);

  useEffect(() => {
    setAgeInput(String(profile.age));
  }, [profile.age]);

  useEffect(() => {
    setHeightInput(String(profile.heightCm));
  }, [profile.heightCm]);

  const weeksToGo = calculateWeeksToGoal(
    profile.currentWeightKg,
    profile.goalWeightKg,
    profile.weeklyPaceKg
  );
  const progressPct = calculateWeightProgressPct(
    profile.startWeightKg,
    profile.currentWeightKg,
    profile.goalWeightKg
  );

  const updateBiometricsAndSync = (partial: Partial<UserProfile>) => {
    const nextProfile: UserProfile = {
      ...profile,
      ...partial,
    };
    const recalculated = calculateAdaptiveTargets(nextProfile, false);
    if (!nextProfile.customBaselineEnabled) {
      void onUpdateProfile({
        ...partial,
        calories: recalculated.baseCalories,
        protein: recalculated.protein,
        carbs: recalculated.carbs,
        fat: recalculated.fat,
      });
    } else {
      void onUpdateProfile(partial);
    }
  };

  const applyCustomDailyCalories = (targetCalories: number) => {
    const clamped = Math.min(6000, Math.max(800, Math.round(targetCalories)));
    const derived = calculateMacrosForCalories(profile, clamped, false);
    void onUpdateProfile({
      customBaselineEnabled: true,
      calories: clamped,
      protein: derived.protein,
      carbs: derived.carbs,
      fat: derived.fat,
    });
  };

  const stepTarget = (
    key: 'calories' | 'protein' | 'carbs' | 'fat',
    delta: number,
    min: number,
    max: number
  ) => {
    if (key === 'calories') {
      const nextGoal = Math.min(max, Math.max(min, adaptive.baseCalories + delta));
      applyCustomDailyCalories(nextGoal);
      return;
    }

    const currentDisplay =
      key === 'protein'
        ? adaptive.protein
        : key === 'carbs'
          ? adaptive.carbs
          : adaptive.fat;
    const nextVal = Math.min(max, Math.max(min, currentDisplay + delta));
    void onUpdateProfile({
      customBaselineEnabled: true,
      calories: adaptive.baseCalories,
      [key]: nextVal,
    });
  };

  const targetRows: Array<{
    key: 'calories' | 'protein' | 'carbs' | 'fat';
    label: string;
    value: number;
    unit: string;
    step: number;
    min: number;
    max: number;
  }> = [
    {
      key: 'calories',
      label: 'Calories',
      value: adaptive.baseCalories,
      unit: 'kcal',
      step: 50,
      min: 800,
      max: 6000,
    },
    {
      key: 'protein',
      label: 'Protein',
      value: adaptive.protein,
      unit: 'g',
      step: 5,
      min: 20,
      max: 500,
    },
    {
      key: 'carbs',
      label: 'Carbs',
      value: adaptive.carbs,
      unit: 'g',
      step: 5,
      min: 20,
      max: 800,
    },
    {
      key: 'fat',
      label: 'Fat',
      value: adaptive.fat,
      unit: 'g',
      step: 5,
      min: 15,
      max: 300,
    },
  ];

  const handleSaveWeightModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(weightField);
    if (!Number.isFinite(num) || num < 30 || num > 300) return;
    if (editingWeightModal === 'current') {
      await onLogWeight(num);
    } else if (editingWeightModal === 'goal') {
      updateBiometricsAndSync({ goalWeightKg: Math.round(num * 10) / 10 });
    }
    setEditingWeightModal(null);
  };

  const handleSaveNotes = async () => {
    await onUpdateProfile({ aiNotes: notesDraft.trim() });
    setNotesSavedToast(true);
    setTimeout(() => setNotesSavedToast(false), 2500);
  };

  const handleApplyMaintenanceInput = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(maintenanceInput);
    if (!Number.isFinite(parsed) || parsed < 800 || parsed > 6000) return;
    updateBiometricsAndSync({ customMaintenanceKcal: Math.round(parsed) });
  };

  const handleApplyGoalInput = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(goalInput);
    if (!Number.isFinite(parsed) || parsed < 800 || parsed > 6000) return;
    applyCustomDailyCalories(parsed);
  };

  const openNewLibForm = () => {
    setEditingLibItem(null);
    setLibName('');
    setLibKcal('');
    setLibProtein('');
    setLibCarbs('');
    setLibFat('');
    setLibError(null);
    setLibFormOpen(true);
  };

  const openEditLibForm = (item: FoodLibraryItem) => {
    setEditingLibItem(item);
    setLibName(item.name);
    setLibKcal(String(item.caloriesPer100g));
    setLibProtein(String(item.proteinPer100g));
    setLibCarbs(String(item.carbsPer100g));
    setLibFat(String(item.fatPer100g));
    setLibError(null);
    setLibFormOpen(true);
  };

  const handleSaveLibraryForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = libName.trim();
    const kcal = Number(libKcal);
    const protein = Math.max(0, Number(libProtein) || 0);
    const carbs = Math.max(0, Number(libCarbs) || 0);
    const fat = Math.max(0, Number(libFat) || 0);

    if (!name) {
      setLibError('Enter a food or ingredient name.');
      return;
    }
    if (!Number.isFinite(kcal) || kcal < 0 || kcal > 1200) {
      setLibError('Enter calories per 100g between 0 and 1200.');
      return;
    }

    setLibError(null);
    setIsSavingLib(true);
    try {
      await onSaveFoodLibraryItem(
        {
          name,
          caloriesPer100g: Math.round(kcal),
          proteinPer100g: Math.round(protein * 10) / 10,
          carbsPer100g: Math.round(carbs * 10) / 10,
          fatPer100g: Math.round(fat * 10) / 10,
          ...(editingLibItem?.fiberPer100g !== undefined
            ? { fiberPer100g: editingLibItem.fiberPer100g }
            : {}),
          ...(editingLibItem?.potassiumMgPer100g !== undefined
            ? { potassiumMgPer100g: editingLibItem.potassiumMgPer100g }
            : {}),
          ...(editingLibItem?.sodiumMgPer100g !== undefined
            ? { sodiumMgPer100g: editingLibItem.sodiumMgPer100g }
            : {}),
          ...(editingLibItem?.sugarGPer100g !== undefined
            ? { sugarGPer100g: editingLibItem.sugarGPer100g }
            : {}),
          ...(editingLibItem?.micronutrientsPer100g
            ? { micronutrientsPer100g: editingLibItem.micronutrientsPer100g }
            : {}),
          sourceNote: editingLibItem?.sourceNote || 'Saved manually',
        },
        editingLibItem
      );
      setLibFormOpen(false);
      setEditingLibItem(null);
    } catch (err) {
      setLibError(err instanceof Error ? err.message : 'Unable to save Food Library item.');
    } finally {
      setIsSavingLib(false);
    }
  };

  const filteredFoodLibrary = foodLibrary.filter((item) => {
    const q = libSearch.trim().toLowerCase();
    if (!q) return true;
    return item.name.toLowerCase().includes(q) || item.normalizedName.includes(q);
  });

  const currentStrictness: AiStrictness = profile.aiStrictness ?? 'normal';
  const activeStrictnessConfig = AI_STRICTNESS_MAP[currentStrictness] ?? AI_STRICTNESS_MAP.normal;
  const activeCoach = getCoachDefinition(profile.selectedCoach);

  const pendingRequestsCount = accessRequests.filter((r) => r.status === 'pending').length;
  const filteredAccessRequests = accessRequests.filter((req) => {
    if (requestFilter === 'pending') return req.status === 'pending';
    if (requestFilter === 'approved') return req.status === 'approved';
    if (requestFilter === 'restricted') return req.status === 'denied' || req.status === 'blocked';
    return true;
  });

  const handleRequestAction = async (targetUserId: string, status: AccessRequestStatus) => {
    if (!onUpdateAccessStatus) return;
    setBusyRequestId(targetUserId);
    try {
      await onUpdateAccessStatus(targetUserId, status);
    } finally {
      setBusyRequestId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#636961]">Profile &amp; Biometrics</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#17261C] mt-0.5">
            Goals
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void onSignOut()}
          className="lg:hidden px-4 py-2 rounded-full bg-white border border-[#E7E5DC] text-xs font-semibold text-[#17261C] flex items-center gap-1.5 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out</span>
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Weight Card + Biometrics + Preferences + Blockers */}
        <div className="lg:col-span-6 space-y-5">
          {/* Dark Green Weight Card */}
          <section
            aria-label="Weight progress"
            className="bg-[#17261C] text-white rounded-[28px] p-6 space-y-5"
          >
            <div className="flex items-end justify-between gap-4">
              <button
                type="button"
                onClick={() => {
                  setWeightField(String(profile.currentWeightKg));
                  setEditingWeightModal('current');
                }}
                className="text-left group cursor-pointer"
              >
                <span className="text-xs text-[#9BA89E] block">Current weight</span>
                <span className="font-display text-3xl sm:text-4xl font-bold text-white tabular-nums mt-1 block group-hover:text-[#B5E655] transition-colors">
                  {profile.currentWeightKg} kg
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setWeightField(String(profile.goalWeightKg));
                  setEditingWeightModal('goal');
                }}
                className="text-right group cursor-pointer"
              >
                <span className="text-xs text-[#9BA89E] block">Goal</span>
                <span className="font-display text-2xl font-bold text-white tabular-nums mt-1 block group-hover:text-[#B5E655] transition-colors">
                  {profile.goalWeightKg} kg
                </span>
              </button>
            </div>

            <div>
              <div className="w-full h-2.5 bg-[#2A3B30] rounded-full overflow-hidden">
                <div
                  style={{ width: `${progressPct}%` }}
                  className="h-full bg-[#B5E655] rounded-full transition-all duration-300"
                />
              </div>
              <div className="flex items-center justify-between text-xs text-[#C7D0C8] mt-3 tabular-nums">
                <span>Start {profile.startWeightKg} kg</span>
                <span>
                  {weeksToGo > 0
                    ? `About ${weeksToGo} week${weeksToGo === 1 ? '' : 's'} to go`
                    : 'Goal pace paused'}
                </span>
              </div>
            </div>
          </section>

          {/* Biometrics Card */}
          <section
            aria-label="Biometrics and metabolic profile"
            className="bg-white rounded-[28px] p-6 border border-[#E7E5DC]/80 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#17261C]">Biometrics</h2>
              <span className="text-xs text-[#636961] tabular-nums">
                BMR {formatCalories(adaptive.bmr)} · TDEE {formatCalories(adaptive.tdee)} kcal
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="profile-age-input"
                  className="block text-xs font-medium text-[#636961] mb-1"
                >
                  Age
                </label>
                <input
                  id="profile-age-input"
                  type="number"
                  min={13}
                  max={110}
                  value={ageInput}
                  onChange={(e) => setAgeInput(e.target.value)}
                  onBlur={() => {
                    const parsed = Number(ageInput);
                    if (Number.isFinite(parsed) && parsed >= 13 && parsed <= 110) {
                      const rounded = Math.round(parsed);
                      setAgeInput(String(rounded));
                      if (rounded !== profile.age) {
                        updateBiometricsAndSync({ age: rounded });
                      }
                    } else {
                      setAgeInput(String(profile.age));
                    }
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F4F3EC] border border-[#E7E5DC] font-display font-bold text-[#17261C] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-height-input"
                  className="block text-xs font-medium text-[#636961] mb-1"
                >
                  Height (cm)
                </label>
                <input
                  id="profile-height-input"
                  type="number"
                  min={100}
                  max={250}
                  value={heightInput}
                  onChange={(e) => setHeightInput(e.target.value)}
                  onBlur={() => {
                    const parsed = Number(heightInput);
                    if (Number.isFinite(parsed) && parsed >= 100 && parsed <= 250) {
                      const rounded = Math.round(parsed);
                      setHeightInput(String(rounded));
                      if (rounded !== profile.heightCm) {
                        updateBiometricsAndSync({ heightCm: rounded });
                      }
                    } else {
                      setHeightInput(String(profile.heightCm));
                    }
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F4F3EC] border border-[#E7E5DC] font-display font-bold text-[#17261C] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-sex-select"
                  className="block text-xs font-medium text-[#636961] mb-1"
                >
                  Sex
                </label>
                <select
                  id="profile-sex-select"
                  value={profile.sex}
                  onChange={(e) =>
                    updateBiometricsAndSync({ sex: e.target.value as BiologicalSex })
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F4F3EC] border border-[#E7E5DC] font-display font-bold text-[#17261C] cursor-pointer"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="divide-y divide-[#E7E5DC] pt-1">
              <div className="py-3 flex items-center justify-between gap-4">
                <label htmlFor="weekly-pace-select" className="text-sm text-[#636961]">
                  Weekly pace
                </label>
                <select
                  id="weekly-pace-select"
                  value={profile.weeklyPaceKg}
                  onChange={(e) =>
                    updateBiometricsAndSync({ weeklyPaceKg: Number(e.target.value) })
                  }
                  className="font-display font-bold text-[#17261C] text-sm bg-transparent text-right cursor-pointer focus:outline-none tabular-nums"
                >
                  {PACE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <label htmlFor="activity-level-select" className="text-sm text-[#636961]">
                  Activity level
                </label>
                <select
                  id="activity-level-select"
                  value={profile.activityLevel}
                  onChange={(e) =>
                    updateBiometricsAndSync({ activityLevel: e.target.value as ActivityLevel })
                  }
                  className="font-display font-bold text-[#17261C] text-sm bg-transparent text-right cursor-pointer focus:outline-none"
                >
                  {ACTIVITY_OPTIONS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="py-3 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <label
                      htmlFor="maintenance-baseline-input"
                      className="text-sm text-[#636961] block"
                    >
                      Maintenance baseline
                    </label>
                    <p className="text-[11px] text-[#636961]">
                      Calories needed to stay at your current weight
                    </p>
                  </div>
                  {typeof profile.customMaintenanceKcal === 'number' && (
                    <button
                      type="button"
                      onClick={() => updateBiometricsAndSync({ customMaintenanceKcal: null })}
                      className="px-2.5 py-1 rounded-full bg-[#E2EBC8] text-[#17261C] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Use TDEE ({formatCalories(adaptive.tdee)})
                    </button>
                  )}
                </div>
                <form onSubmit={handleApplyMaintenanceInput} className="flex items-center gap-2">
                  <input
                    id="maintenance-baseline-input"
                    type="number"
                    min={800}
                    max={6000}
                    value={maintenanceInput}
                    onChange={(e) => setMaintenanceInput(e.target.value)}
                    onBlur={() => {
                      const parsed = Number(maintenanceInput);
                      if (
                        Number.isFinite(parsed) &&
                        parsed >= 800 &&
                        parsed <= 6000 &&
                        Math.round(parsed) !== adaptive.maintenanceCalories
                      ) {
                        updateBiometricsAndSync({ customMaintenanceKcal: Math.round(parsed) });
                      }
                    }}
                    className="flex-1 min-w-0 bg-[#F4F3EC] rounded-xl px-3 py-2 text-sm font-display font-bold text-[#17261C] tabular-nums border border-[#E7E5DC]"
                  />
                  <span className="text-xs text-[#636961]">kcal</span>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-full bg-[#17261C] text-white text-xs font-semibold cursor-pointer"
                  >
                    Set
                  </button>
                </form>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-[#636961]">Gym training bonus</p>
                  <p className="text-[11px] text-[#636961]">
                    Added automatically on days you log a gym session
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateProfile({
                        trainingBonusKcal: Math.max(0, profile.trainingBonusKcal - 50),
                      })
                    }
                    aria-label="Decrease training bonus"
                    className="w-8 h-8 rounded-full border border-[#D4D1C5] flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-display font-bold text-sm text-[#17261C] tabular-nums w-16 text-center">
                    +{profile.trainingBonusKcal} kcal
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateProfile({
                        trainingBonusKcal: Math.min(1500, profile.trainingBonusKcal + 50),
                      })
                    }
                    aria-label="Increase training bonus"
                    className="w-8 h-8 rounded-full border border-[#D4D1C5] flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Coach Selection */}
          <section
            aria-label="Your AI Coach"
            className="bg-white rounded-[28px] p-6 border border-[#E7E5DC]/80 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#17261C]">Your Coach</h2>
                <p className="text-xs text-[#636961] mt-0.5">
                  Active coach: <span className="font-semibold text-[#17261C]">{activeCoach.name}</span> ({activeCoach.roleLabel})
                </p>
              </div>
            </div>

            <CoachCarousel
              compact
              selectedCoach={activeCoach.id}
              onSelectCoach={(id) => void onUpdateProfile({ selectedCoach: id })}
            />
          </section>

          {/* AI Strictness Bar */}
          <section
            aria-label="AI Coach strictness"
            className="bg-white rounded-[28px] p-6 border border-[#E7E5DC]/80 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#17261C]">AI Strictness</h2>
                <p className="text-xs text-[#636961] mt-0.5">
                  Controls how strictly {activeCoach.name} enforces daily vitamin &amp; mineral targets
                </p>
              </div>
              <span
                data-testid="active-strictness-label"
                className="font-display text-xs font-bold text-[#17261C] bg-[#E2EBC8] px-3 py-1 rounded-lg whitespace-nowrap"
              >
                {activeStrictnessConfig.label}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="AI Coach strictness level"
              className="grid grid-cols-5 gap-1 p-1.5 rounded-2xl bg-[#F4F3EC] border border-[#E7E5DC]"
            >
              {AI_STRICTNESS_LEVELS.map((level) => {
                const active = currentStrictness === level.value;
                return (
                  <button
                    key={level.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => void onUpdateProfile({ aiStrictness: level.value })}
                    className={`py-2.5 px-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer text-center truncate ${
                      active
                        ? level.value === 'extreme'
                          ? 'bg-[#D95F3B] text-white shadow-sm'
                          : 'bg-[#17261C] text-[#B5E655] shadow-sm'
                        : 'text-[#636961] hover:text-[#17261C]'
                    }`}
                  >
                    <span className="hidden sm:inline">{level.label}</span>
                    <span className="sm:hidden">{level.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            <div className="bg-[#FAF9F5] rounded-2xl px-4 py-3 border border-[#E7E5DC]/70 space-y-1">
              <p className="text-xs font-medium text-[#17261C]">
                {activeCoach.strictnessPreview[currentStrictness]}
              </p>
              <p className="text-xs text-[#636961] leading-relaxed">
                {activeStrictnessConfig.description}
              </p>
            </div>
          </section>
        </div>

        {/* Right Column: Daily Targets & Baseline + AI Notes + Meal Reminders */}
        <div className="lg:col-span-6 space-y-5">
          {/* Daily Targets & Baseline Card */}
          <section
            aria-label="Daily targets"
            className="bg-white rounded-[28px] p-6 border border-[#E7E5DC]/80 space-y-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#17261C]">Daily targets</h2>
                <p className="text-xs text-[#636961] mt-0.5">
                  {profile.customBaselineEnabled
                    ? 'Using your custom daily calorie goal'
                    : `${formatCalories(adaptive.maintenanceCalories)} maintenance ${adaptive.paceDeltaDaily >= 0 ? '+' : '-'} ${formatCalories(Math.abs(adaptive.paceDeltaDaily))} pace`}
                </p>
              </div>

              {profile.customBaselineEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    const auto = calculateAdaptiveTargets(
                      { ...profile, customBaselineEnabled: false },
                      false
                    );
                    void onUpdateProfile({
                      customBaselineEnabled: false,
                      calories: auto.baseCalories,
                      protein: auto.protein,
                      carbs: auto.carbs,
                      fat: auto.fat,
                    });
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#E2EBC8] text-[#17261C] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Auto from maintenance
                </button>
              )}
            </div>

            <div className="divide-y divide-[#E7E5DC]">
              {targetRows.map((row) => {
                if (row.key === 'calories') {
                  return (
                    <form
                      key={row.key}
                      onSubmit={handleApplyGoalInput}
                      className="py-3.5 flex items-center justify-between gap-3"
                    >
                      <label htmlFor="custom-kcal-goal" className="text-sm text-[#636961]">
                        Daily calorie goal
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => stepTarget('calories', -row.step, row.min, row.max)}
                          aria-label="Decrease Daily calorie goal target"
                          className="w-9 h-9 rounded-full border border-[#D4D1C5] hover:bg-[#F4F3EC] text-[#17261C] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <div className="flex items-center gap-1 bg-[#F4F3EC] border border-[#E7E5DC] rounded-xl px-2.5 py-1.5">
                          <input
                            id="custom-kcal-goal"
                            data-testid="target-calories"
                            type="number"
                            min={row.min}
                            max={row.max}
                            value={goalInput}
                            onChange={(e) => setGoalInput(e.target.value)}
                            onBlur={() => {
                              const parsed = Number(goalInput);
                              if (
                                Number.isFinite(parsed) &&
                                parsed >= row.min &&
                                parsed <= row.max &&
                                Math.round(parsed) !== adaptive.baseCalories
                              ) {
                                applyCustomDailyCalories(parsed);
                              }
                            }}
                            className="w-16 bg-transparent font-display font-bold text-base text-[#17261C] text-right tabular-nums focus:outline-none"
                          />
                          <span className="text-xs text-[#636961]">kcal</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => stepTarget('calories', row.step, row.min, row.max)}
                          aria-label="Increase Daily calorie goal target"
                          className="w-9 h-9 rounded-full border border-[#D4D1C5] hover:bg-[#F4F3EC] text-[#17261C] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </form>
                  );
                }

                return (
                  <div key={row.key} className="py-3.5 flex items-center justify-between gap-4">
                    <span className="text-sm text-[#636961]">{row.label}</span>
                    <div className="flex items-center gap-3">
                      <span
                        data-testid={`target-${row.key}`}
                        className="font-display font-bold text-base sm:text-lg text-[#17261C] tabular-nums min-w-[84px] text-right"
                      >
                        {row.value} {row.unit}
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => stepTarget(row.key, -row.step, row.min, row.max)}
                          aria-label={`Decrease ${row.label} target`}
                          className="w-9 h-9 rounded-full border border-[#D4D1C5] hover:bg-[#F4F3EC] text-[#17261C] flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => stepTarget(row.key, row.step, row.min, row.max)}
                          aria-label={`Increase ${row.label} target`}
                          className="w-9 h-9 rounded-full border border-[#D4D1C5] hover:bg-[#F4F3EC] text-[#17261C] flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* AI Profile Notes */}
          <section
            aria-label="Profile notes for AI Coach"
            className="bg-white rounded-[28px] p-6 border border-[#E7E5DC]/80 space-y-3"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#17261C]">
                  Notes for {activeCoach.name}
                </h2>
                <p className="text-xs text-[#636961] mt-0.5">
                  Share training schedule, routine, medical notes, or food preferences
                </p>
              </div>
              {notesSavedToast && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#235432] bg-[#E2EBC8] px-3 py-1 rounded-full">
                  <Check className="w-3.5 h-3.5" /> Saved
                </span>
              )}
            </div>

            <textarea
              rows={4}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              placeholder={`Write anything ${activeCoach.name} should remember about your training split, schedule, allergies, or meal style...`}
              className="w-full rounded-2xl bg-[#F4F3EC] border border-[#E7E5DC] px-4 py-3 text-base sm:text-sm text-[#17261C] placeholder:text-[#8E938B] focus:outline-none focus:border-[#17261C]"
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void handleSaveNotes()}
                className="px-5 py-2.5 rounded-full bg-[#17261C] hover:bg-[#223629] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Save notes
              </button>
            </div>
          </section>

          {/* Meal Reminders */}
          <section
            aria-label="Meal reminders"
            className="bg-white rounded-[28px] px-6 py-4 border border-[#E7E5DC]/80 space-y-3"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="text-base text-[#636961]">Meal reminders</span>
              <button
                type="button"
                role="switch"
                aria-checked={profile.mealReminders}
                aria-label="Toggle meal reminders"
                onClick={() => void onUpdateProfile({ mealReminders: !profile.mealReminders })}
                className={`relative w-14 h-8 rounded-full transition-colors cursor-pointer ${
                  profile.mealReminders ? 'bg-[#17261C]' : 'bg-[#D6D3C7]'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-6 h-6 rounded-full transition-transform ${
                    profile.mealReminders
                      ? 'translate-x-6 bg-[#B5E655]'
                      : 'translate-x-0 bg-white'
                  }`}
                />
              </button>
            </div>

            {profile.mealReminders && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                {(['Breakfast', 'Lunch', 'Dinner'] as const).map((meal) => (
                  <div key={meal} className="bg-[#F4F3EC] rounded-xl px-2.5 py-2">
                    <label
                      htmlFor={`reminder-${meal}`}
                      className="block text-[11px] text-[#636961]"
                    >
                      {meal}
                    </label>
                    <input
                      id={`reminder-${meal}`}
                      type="time"
                      value={profile.reminderTimes[meal]}
                      onChange={(e) =>
                        void onUpdateProfile({
                          reminderTimes: {
                            ...profile.reminderTimes,
                            [meal]: e.target.value,
                          },
                        })
                      }
                      className="w-full bg-transparent text-xs font-semibold text-[#17261C] tabular-nums mt-0.5 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          <PWAInstallButton variant="card" />
        </div>
      </div>

      {/* Food Library Section at the Bottom of Profile */}
      <section
        id="food-library"
        aria-label="Food Library"
        className="bg-white rounded-[28px] p-6 border border-[#E7E5DC]/80 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#E2EBC8] text-[#17261C] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#17261C]">Food Library</h2>
              <p className="text-xs text-[#636961] mt-0.5">
                Saved ingredient nutrition per 100g. Reused automatically whenever you mention that ingredient.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openNewLibForm}
            className="px-4 py-2 rounded-full bg-[#17261C] hover:bg-[#223629] text-white text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5 text-[#B5E655]" />
            <span>Add food</span>
          </button>
        </div>

        {libFormOpen && (
          <form
            onSubmit={handleSaveLibraryForm}
            className="bg-[#FAF9F5] border border-[#E7E5DC] rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#17261C]">
                {editingLibItem ? `Edit ${editingLibItem.name}` : 'Add Food Library item (per 100g)'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setLibFormOpen(false);
                  setEditingLibItem(null);
                  setLibError(null);
                }}
                aria-label="Cancel Food Library edit"
                className="text-xs font-semibold text-[#636961] hover:text-[#17261C] cursor-pointer"
              >
                Cancel
              </button>
            </div>

            {libError && (
              <p role="alert" className="text-xs font-medium text-[#8F3318]">
                {libError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="food-lib-name" className="block text-[11px] font-semibold text-[#636961] mb-1">
                  Ingredient name
                </label>
                <input
                  id="food-lib-name"
                  type="text"
                  value={libName}
                  onChange={(e) => setLibName(e.target.value)}
                  placeholder="e.g. White combi cheese"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E7E5DC] text-base sm:text-sm text-[#17261C] focus:outline-none focus:border-[#17261C]"
                />
              </div>
              <div>
                <label htmlFor="food-lib-kcal" className="block text-[11px] font-semibold text-[#636961] mb-1">
                  Calories (kcal / 100g)
                </label>
                <input
                  id="food-lib-kcal"
                  type="number"
                  min={0}
                  max={1200}
                  value={libKcal}
                  onChange={(e) => setLibKcal(e.target.value)}
                  placeholder="251"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E7E5DC] text-base sm:text-sm text-[#17261C] tabular-nums focus:outline-none focus:border-[#17261C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="food-lib-protein" className="block text-[11px] font-semibold text-[#636961] mb-1">
                  Protein (g / 100g)
                </label>
                <input
                  id="food-lib-protein"
                  type="number"
                  step="0.1"
                  min={0}
                  max={120}
                  value={libProtein}
                  onChange={(e) => setLibProtein(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E7E5DC] text-base sm:text-sm text-[#17261C] tabular-nums focus:outline-none focus:border-[#17261C]"
                />
              </div>
              <div>
                <label htmlFor="food-lib-carbs" className="block text-[11px] font-semibold text-[#636961] mb-1">
                  Carbs (g / 100g)
                </label>
                <input
                  id="food-lib-carbs"
                  type="number"
                  step="0.1"
                  min={0}
                  max={120}
                  value={libCarbs}
                  onChange={(e) => setLibCarbs(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E7E5DC] text-base sm:text-sm text-[#17261C] tabular-nums focus:outline-none focus:border-[#17261C]"
                />
              </div>
              <div>
                <label htmlFor="food-lib-fat" className="block text-[11px] font-semibold text-[#636961] mb-1">
                  Fat (g / 100g)
                </label>
                <input
                  id="food-lib-fat"
                  type="number"
                  step="0.1"
                  min={0}
                  max={120}
                  value={libFat}
                  onChange={(e) => setLibFat(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E7E5DC] text-base sm:text-sm text-[#17261C] tabular-nums focus:outline-none focus:border-[#17261C]"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSavingLib}
                className="px-5 py-2 rounded-full bg-[#17261C] hover:bg-[#223629] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                {isSavingLib ? 'Saving...' : editingLibItem ? 'Update food' : 'Save to library'}
              </button>
            </div>
          </form>
        )}

        {foodLibrary.length > 3 && (
          <input
            type="text"
            value={libSearch}
            onChange={(e) => setLibSearch(e.target.value)}
            placeholder="Search saved foods..."
            aria-label="Search Food Library"
            className="w-full px-4 py-2 rounded-full bg-[#F4F3EC] border border-[#E7E5DC] text-base sm:text-xs text-[#17261C] focus:outline-none focus:border-[#17261C]"
          />
        )}

        {filteredFoodLibrary.length > 0 ? (
          <div className="divide-y divide-[#E7E5DC]">
            {filteredFoodLibrary.map((item) => (
              <div
                key={item.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm text-[#17261C] truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-[#636961] tabular-nums mt-0.5">
                    {item.caloriesPer100g} kcal / 100g · P {item.proteinPer100g}g · C{' '}
                    {item.carbsPer100g}g · F {item.fatPer100g}g
                    {item.sourceNote ? ` · ${item.sourceNote}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditLibForm(item)}
                    aria-label={`Edit ${item.name}`}
                    className="w-8 h-8 rounded-full bg-[#F4F3EC] hover:bg-[#EAE8DE] text-[#17261C] flex items-center justify-center cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteFoodLibraryItem(item.id)}
                    aria-label={`Delete ${item.name}`}
                    className="w-8 h-8 rounded-full bg-[#F4F3EC] hover:bg-[#D95F3B]/15 text-[#636961] hover:text-[#D95F3B] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#636961]">
            {foodLibrary.length === 0
              ? 'No saved foods yet. Mention kcal/100g while logging a meal (for example "white combi cheese 251kcal/100g") or add an ingredient above.'
              : 'No saved foods match that search.'}
          </p>
        )}
      </section>

      {/* Admin Access Requests Section at the Bottom of Profile */}
      {isAdmin && (
        <section
          id="admin-requests"
          aria-label="Requests"
          className="bg-white rounded-[28px] p-6 border border-[#E7E5DC]/80 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#17261C] text-[#B5E655] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#17261C]">Requests</h2>
                <p className="text-xs text-[#636961] mt-0.5 tabular-nums">
                  {pendingRequestsCount} pending review · {accessRequests.length} total accounts
                </p>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Filter access requests"
              className="flex items-center gap-1 p-1 rounded-2xl bg-[#F4F3EC] border border-[#E7E5DC]"
            >
              {(
                [
                  { id: 'pending', label: `Pending (${pendingRequestsCount})` },
                  { id: 'all', label: 'All' },
                  { id: 'approved', label: 'Approved' },
                  { id: 'restricted', label: 'Blocked / Denied' },
                ] as const
              ).map((tab) => {
                const active = requestFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setRequestFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#17261C] text-white'
                        : 'text-[#636961] hover:text-[#17261C]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredAccessRequests.length > 0 ? (
            <div className="divide-y divide-[#E7E5DC]">
              {filteredAccessRequests.map((req) => {
                const coachInfo = getCoachDefinition(req.selectedCoach);
                const strictnessInfo =
                  AI_STRICTNESS_MAP[req.aiStrictness ?? 'normal'] ?? AI_STRICTNESS_MAP.normal;
                const isBusy = busyRequestId === req.userId;
                const statusLabel =
                  req.status === 'pending'
                    ? 'Pending review'
                    : req.status === 'approved'
                      ? 'Approved'
                      : req.status === 'denied'
                        ? 'Access denied'
                        : 'Blocked';
                const statusColor =
                  req.status === 'approved'
                    ? 'text-[#235432]'
                    : req.status === 'pending'
                      ? 'text-[#9C6500]'
                      : 'text-[#B43E1A]';

                return (
                  <div
                    key={req.userId}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display font-bold text-sm text-[#17261C] truncate">
                          {req.displayName || 'Tramonto User'}
                        </p>
                        <span className={`text-xs font-semibold ${statusColor}`}>
                          · {statusLabel}
                        </span>
                      </div>
                      <p className="text-xs text-[#636961] truncate">{req.email}</p>
                      <p className="text-[11px] text-[#848A81] tabular-nums">
                        Coach: {coachInfo.name} · Strictness: {strictnessInfo.label} · Requested{' '}
                        {new Date(req.requestedAt).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {req.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleRequestAction(req.userId, 'approved')}
                            className="px-4 py-2 rounded-full bg-[#17261C] hover:bg-[#223629] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                          >
                            {isBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                            <span>Accept</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleRequestAction(req.userId, 'denied')}
                            className="px-4 py-2 rounded-full bg-[#FAF9F5] border border-[#D95F3B]/40 hover:bg-[#D95F3B]/10 disabled:opacity-50 text-[#B43E1A] text-xs font-semibold cursor-pointer"
                          >
                            Deny
                          </button>
                        </>
                      )}

                      {req.status === 'approved' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRequestAction(req.userId, 'blocked')}
                          className="px-4 py-2 rounded-full bg-[#FAF9F5] border border-[#D95F3B]/40 hover:bg-[#D95F3B]/10 disabled:opacity-50 text-[#B43E1A] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                        >
                          {isBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                          <span>Block</span>
                        </button>
                      )}

                      {(req.status === 'denied' || req.status === 'blocked') && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRequestAction(req.userId, 'approved')}
                          className="px-4 py-2 rounded-full bg-[#17261C] hover:bg-[#223629] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                        >
                          {isBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                          <span>Accept</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#636961]">
              {requestFilter === 'pending'
                ? 'No pending authorization requests right now.'
                : 'No users found in this filter.'}
            </p>
          )}
        </section>
      )}

      {/* Full-Screen Weight Edit Overlay */}
      {editingWeightModal && (
        <div
          className="fixed inset-0 z-50 bg-[#F4F3EC] flex flex-col overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Edit weight target"
        >
          <div className="flex items-center justify-between px-6 py-5 bg-white border-b border-[#E7E5DC]">
            <div>
              <h3 className="font-display text-xl font-bold text-[#17261C]">
                {editingWeightModal === 'current' ? 'Update current weight' : 'Update goal weight'}
              </h3>
              <p className="text-xs text-[#636961] mt-0.5">
                Recalculates your daily biometric calorie targets automatically
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditingWeightModal(null)}
              aria-label="Close modal"
              className="w-10 h-10 rounded-full bg-[#F4F3EC] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSaveWeightModal} className="max-w-md w-full mx-auto p-6 space-y-5">
            <div>
              <label
                htmlFor="profile-weight-input"
                className="block text-xs font-semibold text-[#636961] mb-1.5"
              >
                Weight (kg)
              </label>
              <input
                id="profile-weight-input"
                type="number"
                step="0.1"
                min="30"
                max="300"
                value={weightField}
                onChange={(e) => setWeightField(e.target.value)}
                className="w-full px-4 py-3.5 rounded-2xl bg-white border border-[#E7E5DC] font-display font-bold text-2xl text-[#17261C] tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-[#17261C] text-white font-semibold text-sm hover:bg-[#223629] transition-colors cursor-pointer"
            >
              Save
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
