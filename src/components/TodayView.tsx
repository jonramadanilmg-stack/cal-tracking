import React, { useEffect, useState } from 'react';
import { Check, Clock, Droplets, Dumbbell, Loader2, Pill, Plus, Scale, Trash2, X } from 'lucide-react';
import { motion } from 'motion/react';
import type {
  DayLog,
  MealAnalysisJob,
  MealSlot,
  SavedSupplement,
  SupplementEntry,
  UserProfile,
} from '../types/nutrition';
import {
  MEAL_SLOTS,
  NUTRIENT_DEF_MAP,
  calculateAdaptiveTargets,
  calculateDayTotals,
  calculateRemaining,
  formatCalories,
  type WeeklyCalorieBudget,
} from '../utils/nutrition';
import { MealSlotIcon } from './SprigLogo';
import { SupplementsModal } from './SupplementsModal';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

interface TodayViewProps {
  todayLabel: string;
  streakDays: number;
  profile: UserProfile;
  todayLog: DayLog;
  weeklyBudget?: WeeklyCalorieBudget;
  pendingMealJobs?: MealAnalysisJob[];
  onOpenDiary: (slot?: MealSlot) => void;
  onAddMealForSlot: (slot: MealSlot) => void;
  onOpenInsights: () => void;
  onUpdateDayActivity: (updates: {
    wentToGym: boolean;
    workoutType: string;
    workoutCaloriesBurned: number;
  }) => Promise<void>;
  onUpdateHydration: (waterLiters: number) => Promise<void>;
  onLogWeight: (weightKg: number) => Promise<void>;
  onAddSupplement: (entry: SupplementEntry) => Promise<void>;
  onDeleteSupplement: (supplementId: string) => Promise<void>;
  savedSupplements: SavedSupplement[];
  onQuickLogSavedSupplement: (template: SavedSupplement) => Promise<void>;
  onDeleteSavedSupplement: (supplementId: string) => Promise<void>;
}

const WORKOUT_TYPES = ['Strength', 'Hypertrophy', 'Cardio', 'HIIT', 'Mobility'];

export function TodayView({
  todayLabel,
  streakDays,
  profile,
  todayLog,
  weeklyBudget,
  pendingMealJobs = [],
  onOpenDiary,
  onAddMealForSlot,
  onOpenInsights,
  onUpdateDayActivity,
  onUpdateHydration,
  onLogWeight,
  onAddSupplement,
  onDeleteSupplement,
  savedSupplements,
  onQuickLogSavedSupplement,
  onDeleteSavedSupplement,
}: TodayViewProps) {
  const [showGymModal, setShowGymModal] = useState(false);
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [showSupplementsModal, setShowSupplementsModal] = useState(false);
  const [busyTemplateId, setBusyTemplateId] = useState<string | null>(null);
  const [gymState, setGymState] = useState(todayLog.wentToGym);
  const [workoutType, setWorkoutType] = useState(todayLog.workoutType || 'Strength');
  const [burnInput, setBurnInput] = useState(String(todayLog.workoutCaloriesBurned || 250));
  const [weightInput, setWeightInput] = useState(
    String(todayLog.weightKg ?? profile.currentWeightKg)
  );

  useEffect(() => {
    setGymState(todayLog.wentToGym);
    setWorkoutType(todayLog.workoutType || 'Strength');
    setBurnInput(String(todayLog.workoutCaloriesBurned || 250));
    setWeightInput(String(todayLog.weightKg ?? profile.currentWeightKg));
  }, [
    todayLog.wentToGym,
    todayLog.workoutType,
    todayLog.workoutCaloriesBurned,
    todayLog.weightKg,
    profile.currentWeightKg,
  ]);

  useBodyScrollLock(showGymModal || showWeightModal);

  const targets = calculateAdaptiveTargets(profile, todayLog.wentToGym);
  const activeDailyCalories =
    weeklyBudget?.todayRebalancedTargetCalories ?? targets.effectiveCalories;
  const totals = calculateDayTotals(todayLog.meals, todayLog.supplements);
  const remaining = calculateRemaining(
    {
      calories: activeDailyCalories,
      protein: targets.protein,
      carbs: targets.carbs,
      fat: targets.fat,
    },
    totals
  );

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - remaining.progressRatio);

  const macroCards = [
    {
      label: 'Protein',
      current: totals.protein,
      target: targets.protein,
      barColor: 'bg-[#D95F3B]',
    },
    {
      label: 'Carbs',
      current: totals.carbs,
      target: targets.carbs,
      barColor: 'bg-[#2D6E96]',
    },
    {
      label: 'Fat',
      current: totals.fat,
      target: targets.fat,
      barColor: 'bg-[#D19D26]',
    },
  ];

  const handleSaveGym = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateDayActivity({
      wentToGym: gymState,
      workoutType: gymState ? workoutType : '',
      workoutCaloriesBurned: gymState ? Math.max(0, Number(burnInput) || 0) : 0,
    });
    setShowGymModal(false);
  };

  const handleSaveWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(weightInput);
    if (!Number.isFinite(val) || val < 30 || val > 300) return;
    await onLogWeight(val);
    setShowWeightModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header matching Page 1 */}
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#636961] font-normal">{todayLabel}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#17261C] mt-0.5">
            Today
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenInsights}
          className="px-4 py-2 rounded-full bg-[#E2EBC8] hover:bg-[#d7e4b6] text-[#17261C] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
        >
          {streakDays}-day streak
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Hero Calorie Card + Macro Cards + Daily Gym/Hydration/Weight */}
        <div className="lg:col-span-6 space-y-4">
          {/* Dark Forest Calorie Summary Card */}
          <section
            aria-label="Daily calorie summary"
            className="bg-[#17261C] text-white rounded-[28px] p-6 sm:p-7 shadow-sm"
          >
            <div className="flex items-center justify-between gap-6">
              {/* Calorie Ring */}
              <div className="relative w-[144px] h-[144px] shrink-0 flex items-center justify-center">
                <svg
                  className="w-full h-full -rotate-90"
                  viewBox="0 0 140 140"
                  aria-hidden="true"
                >
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="#283A2E"
                    strokeWidth="12"
                  />
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke={remaining.kcalOver > 0 ? '#D95F3B' : '#B5E655'}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-[stroke-dashoffset] duration-500 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                  <span
                    data-testid="kcal-left"
                    className="font-display text-3xl font-bold tracking-tight text-white tabular-nums leading-none"
                  >
                    {remaining.kcalOver > 0
                      ? formatCalories(remaining.kcalOver)
                      : formatCalories(remaining.kcalLeft)}
                  </span>
                  <span className="text-xs text-[#C7D0C8] mt-1.5">
                    {remaining.kcalOver > 0 ? 'kcal over' : 'kcal left'}
                  </span>
                </div>
              </div>

              {/* Right Side Stats */}
              <div className="flex-1 space-y-4 pl-2">
                <div>
                  <p className="text-xs text-[#9BA89E] font-medium">Eaten</p>
                  <p
                    data-testid="kcal-eaten"
                    className="font-display text-2xl font-bold text-white tabular-nums mt-0.5"
                  >
                    {formatCalories(totals.calories)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#9BA89E] font-medium">
                    Daily goal
                    {weeklyBudget && weeklyBudget.todayDailyDeltaFromGoal !== 0
                      ? ' (weekly pace)'
                      : todayLog.wentToGym && profile.trainingBonusKcal > 0
                        ? ' (gym)'
                        : ''}
                  </p>
                  <p
                    data-testid="kcal-goal"
                    className="font-display text-2xl font-bold text-white tabular-nums mt-0.5"
                  >
                    {formatCalories(activeDailyCalories)}
                  </p>
                  {weeklyBudget && weeklyBudget.todayDailyDeltaFromGoal !== 0 && (
                    <p className="text-[11px] text-[#C7D0C8] tabular-nums mt-0.5">
                      Base {formatCalories(targets.effectiveCalories)} ·{' '}
                      {weeklyBudget.todayDailyDeltaFromGoal > 0 ? '+' : ''}
                      {formatCalories(weeklyBudget.todayDailyDeltaFromGoal)} wk balance
                    </p>
                  )}
                  {weeklyBudget &&
                    weeklyBudget.futureRebalancedDailyTargetCalories !== null &&
                    weeklyBudget.futureRebalancedDailyTargetCalories !== activeDailyCalories && (
                      <p className="text-[11px] text-[#B5E655] tabular-nums mt-0.5">
                        Tomorrow onward: {formatCalories(weeklyBudget.futureRebalancedDailyTargetCalories)} kcal/d
                      </p>
                    )}
                </div>
              </div>
            </div>
          </section>

          {/* 3 Macro Progress Cards */}
          <section aria-label="Macronutrient breakdown" className="grid grid-cols-3 gap-3">
            {macroCards.map((macro) => {
              const pct =
                macro.target > 0
                  ? Math.min(100, Math.round((macro.current / macro.target) * 100))
                  : 0;
              return (
                <div
                  key={macro.label}
                  className="bg-white rounded-2xl p-4 border border-[#E7E5DC]/80"
                >
                  <p className="text-xs text-[#636961] font-medium">{macro.label}</p>
                  <p className="mt-1.5 text-sm sm:text-base font-display font-bold text-[#17261C] tabular-nums">
                    {macro.current}{' '}
                    <span className="text-xs font-normal text-[#636961]">/ {macro.target}g</span>
                  </p>
                  <div className="w-full h-1.5 bg-[#EAE8DE] rounded-full mt-3 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${macro.barColor} transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </section>

          {/* Daily Gym, Hydration & Weight Check-in Strip */}
          <section aria-label="Daily activity and check-in" className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => {
                setGymState(todayLog.wentToGym);
                setWorkoutType(todayLog.workoutType || 'Strength');
                setBurnInput(String(todayLog.workoutCaloriesBurned || 250));
                setShowGymModal(true);
              }}
              className={`rounded-2xl p-3.5 border text-left transition-colors cursor-pointer ${
                todayLog.wentToGym
                  ? 'bg-[#E2EBC8] border-[#c8d89c] text-[#17261C]'
                  : 'bg-white border-[#E7E5DC]/80 hover:bg-[#FAF9F5] text-[#17261C]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#636961] font-medium">Training</span>
                <Dumbbell className="w-3.5 h-3.5 text-[#17261C]" />
              </div>
              <p className="font-display text-sm font-bold mt-1.5 truncate">
                {todayLog.wentToGym ? todayLog.workoutType || 'Gym logged' : 'Rest day'}
              </p>
              <p className="text-[11px] text-[#636961] tabular-nums mt-0.5">
                {todayLog.wentToGym
                  ? `+${todayLog.workoutCaloriesBurned} kcal`
                  : 'Tap to log gym'}
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                void onUpdateHydration(
                  Math.min(20, Math.round((todayLog.waterLiters + 0.25) * 100) / 100)
                )
              }
              className="bg-white hover:bg-[#FAF9F5] rounded-2xl p-3.5 border border-[#E7E5DC]/80 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#636961] font-medium">Hydration</span>
                <Droplets className="w-3.5 h-3.5 text-[#2D6E96]" />
              </div>
              <p className="font-display text-sm font-bold text-[#17261C] tabular-nums mt-1.5">
                {todayLog.waterLiters.toFixed(2).replace(/\.00$/, '')} / 2.5L
              </p>
              <p className="text-[11px] text-[#235432] font-semibold mt-0.5 inline-flex items-center gap-0.5">
                <Plus className="w-3 h-3" />
                <span>250 ml</span>
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setWeightInput(String(todayLog.weightKg ?? profile.currentWeightKg));
                setShowWeightModal(true);
              }}
              className="bg-white hover:bg-[#FAF9F5] rounded-2xl p-3.5 border border-[#E7E5DC]/80 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#636961] font-medium">Weight</span>
                <Scale className="w-3.5 h-3.5 text-[#636961]" />
              </div>
              <p className="font-display text-sm font-bold text-[#17261C] tabular-nums mt-1.5">
                {todayLog.weightKg !== null ? `${todayLog.weightKg} kg` : 'Not logged'}
              </p>
              <p className="text-[11px] text-[#636961] mt-0.5">
                {todayLog.weightKg !== null ? 'Tap to update' : 'Log today'}
              </p>
            </button>
          </section>

          {/* Daily Supplements Card */}
          <section
            aria-label="Daily supplements"
            className="bg-white rounded-[24px] p-4 border border-[#E7E5DC]/80 space-y-3"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#E2EBC8] text-[#17261C] flex items-center justify-center shrink-0">
                  <Pill className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold text-[#17261C] leading-tight">
                    Supplements
                  </h2>
                  <p className="text-[11px] text-[#636961]">
                    Vitamins &amp; minerals stack
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSupplementsModal(true)}
                className="px-3.5 py-1.5 rounded-full bg-[#17261C] hover:bg-[#223629] text-white text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5 text-[#B5E655]" />
                <span>Add supplement</span>
              </button>
            </div>

            {savedSupplements.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-[#636961]">
                  Saved — click to log for today
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {savedSupplements.map((tpl) => {
                    const loggedCount = (todayLog.supplements ?? []).filter(
                      (s) => s.name.trim().toLowerCase() === tpl.name.trim().toLowerCase()
                    ).length;
                    const isBusy = busyTemplateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setBusyTemplateId(tpl.id);
                          try {
                            await onQuickLogSavedSupplement(tpl);
                          } finally {
                            setBusyTemplateId(null);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 border ${
                          loggedCount > 0
                            ? 'bg-[#E2EBC8] border-[#c8d89c] text-[#17261C]'
                            : 'bg-[#FAF9F5] hover:bg-[#F4F3EC] border-[#E7E5DC] text-[#17261C]'
                        }`}
                      >
                        {loggedCount > 0 ? (
                          <Check className="w-3 h-3 text-[#235432]" />
                        ) : (
                          <Plus className="w-3 h-3 text-[#636961]" />
                        )}
                        <span>{tpl.name}</span>
                        {loggedCount > 1 && (
                          <span className="text-[10px] font-bold text-[#235432]">
                            x{loggedCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {todayLog.supplements && todayLog.supplements.length > 0 ? (
              <div className="divide-y divide-[#E7E5DC] pt-1">
                {todayLog.supplements.map((sup) => (
                  <div
                    key={sup.id}
                    className="py-2 flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#17261C] truncate">{sup.name}</p>
                      <p className="text-[11px] text-[#636961] tabular-nums truncate">
                        {sup.nutrients
                          .map(
                            (n) =>
                              `${NUTRIENT_DEF_MAP[n.nutrient]?.shortLabel ?? n.nutrient} ${n.amount}${n.unit}`
                          )
                          .join(' · ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteSupplement(sup.id)}
                      aria-label={`Remove ${sup.name}`}
                      className="p-1 text-[#636961] hover:text-[#D95F3B] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#636961]">
                No supplements logged today. Stored fat-soluble reserves carry over automatically.
              </p>
            )}
          </section>
        </div>

        {/* Right Column: Meals List */}
        <section aria-label="Today's meals" className="lg:col-span-6 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <h2 className="font-display text-xl font-bold text-[#17261C]">Meals</h2>
              {pendingMealJobs.length > 0 && (
                <span
                  aria-live="polite"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#235432] bg-[#E2EBC8] px-2.5 py-1 rounded-full shrink-0"
                >
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>
                    {pendingMealJobs.some((j) => j.status === 'analyzing')
                      ? 'Analysing'
                      : 'Queued'}
                    {pendingMealJobs.length > 1 ? ` (${pendingMealJobs.length})` : '...'}
                  </span>
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onOpenDiary()}
              className="text-sm font-semibold text-[#235432] hover:text-[#17261C] transition-colors cursor-pointer px-2 py-1 shrink-0"
            >
              View diary
            </button>
          </div>

          <div className="space-y-3">
            {MEAL_SLOTS.map((slot) => {
              const slotMeals = todayLog.meals.filter((m) => m.slot === slot);
              const slotCalories = slotMeals.reduce((sum, m) => sum + m.totalCalories, 0);
              const hasMeals = slotMeals.length > 0;
              const summaryText =
                slotMeals.length === 1
                  ? slotMeals[0].title
                  : `${slotMeals[0]?.title} + ${slotMeals.length - 1} more`;

              const slotJobs = pendingMealJobs.filter(
                (j) =>
                  j.requestedSlot === slot ||
                  (j.requestedSlot === 'Auto' && j.predictedSlot === slot)
              );
              const analyzingJob = slotJobs.find((j) => j.status === 'analyzing');
              const queuedJobs = slotJobs.filter((j) => j.status === 'queued');
              const hasPending = Boolean(analyzingJob) || queuedJobs.length > 0;

              if (hasMeals) {
                return (
                  <motion.button
                    key={slot}
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => onOpenDiary(slot)}
                    className={`w-full bg-white hover:bg-[#FAF9F5] rounded-[22px] p-4 border flex flex-col gap-2.5 text-left transition-colors cursor-pointer ${
                      hasPending ? 'border-[#235432]/35' : 'border-[#E7E5DC]/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 w-full">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-full bg-[#E2EBC8] text-[#17261C] flex items-center justify-center shrink-0">
                          {analyzingJob ? (
                            <Loader2 className="w-5 h-5 animate-spin text-[#17261C]" />
                          ) : (
                            <MealSlotIcon slot={slot} className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-display font-bold text-[#17261C] text-base leading-tight">
                            {slot}
                          </p>
                          <p className="text-sm text-[#636961] truncate mt-0.5">{summaryText}</p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="font-display font-bold text-[#17261C] text-lg tabular-nums">
                          {formatCalories(slotCalories)}
                        </span>{' '}
                        <span className="text-xs text-[#636961]">kcal</span>
                      </div>
                    </div>

                    {hasPending && (
                      <div className="w-full pt-2 border-t border-[#F0EEE6] space-y-1">
                        {analyzingJob && (
                          <div className="flex items-center gap-2 text-xs font-medium text-[#235432]">
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                            <span className="truncate">
                              Analysing &ldquo;{analyzingJob.label}&rdquo;...
                            </span>
                          </div>
                        )}
                        {queuedJobs.map((q) => (
                          <div
                            key={q.id}
                            className="flex items-center gap-2 text-xs text-[#636961]"
                          >
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              Waiting in queue: &ldquo;{q.label}&rdquo;
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.button>
                );
              }

              if (hasPending) {
                const leadJob = analyzingJob ?? queuedJobs[0];
                const isActive = Boolean(analyzingJob);
                return (
                  <motion.button
                    key={slot}
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => onAddMealForSlot(slot)}
                    data-testid={`meal-slot-loading-${slot}`}
                    className="w-full bg-white hover:bg-[#FAF9F5] rounded-[22px] p-4 border border-[#235432]/30 flex flex-col gap-2 text-left transition-colors cursor-pointer shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-4 w-full">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-full bg-[#E2EBC8] text-[#17261C] flex items-center justify-center shrink-0">
                          {isActive ? (
                            <Loader2 className="w-5 h-5 animate-spin text-[#17261C]" />
                          ) : (
                            <Clock className="w-5 h-5 text-[#235432]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-display font-bold text-[#17261C] text-base leading-tight">
                            {slot}
                          </p>
                          <p className="text-sm text-[#235432] font-medium truncate mt-0.5">
                            {isActive
                              ? `Analysing "${leadJob.label}"...`
                              : `Queued: "${leadJob.label}"`}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#235432] shrink-0 px-2.5 py-1 rounded-full bg-[#E2EBC8]">
                        {isActive ? 'Loading' : 'Queued'}
                      </span>
                    </div>

                    {queuedJobs.length > (isActive ? 0 : 1) && (
                      <div className="w-full pt-1.5 border-t border-[#F0EEE6] space-y-1">
                        {(isActive ? queuedJobs : queuedJobs.slice(1)).map((q) => (
                          <div
                            key={q.id}
                            className="flex items-center gap-2 text-xs text-[#636961]"
                          >
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              Next in queue: &ldquo;{q.label}&rdquo;
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.button>
                );
              }

              return (
                <motion.button
                  key={slot}
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() => onAddMealForSlot(slot)}
                  className="w-full bg-transparent hover:bg-white/60 rounded-[22px] p-4 border border-dashed border-[#CBC8BC] flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-[#EAE8DE] text-[#636961] flex items-center justify-center shrink-0">
                      <MealSlotIcon slot={slot} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-[#17261C] text-base leading-tight">
                        {slot}
                      </p>
                      <p className="text-sm text-[#636961] truncate mt-0.5">
                        Snap a photo or describe it
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-[#235432] shrink-0 px-2">Add</span>
                </motion.button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Full-Screen Gym Log Overlay */}
      {showGymModal && (
        <div
          className="fixed inset-0 z-50 bg-[#F4F3EC] flex flex-col overflow-y-auto pb-safe-footer"
          role="dialog"
          aria-modal="true"
          aria-label="Log daily gym training"
        >
          <div className="flex items-center justify-between px-6 pb-5 pt-safe-header bg-white border-b border-[#E7E5DC]">
            <div>
              <h2 className="font-display text-xl font-bold text-[#17261C]">Daily Training</h2>
              <p className="text-xs text-[#636961] mt-0.5">
                Log whether you trained today to adjust your calorie target
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGymModal(false)}
              aria-label="Close training screen"
              className="w-10 h-10 rounded-full bg-[#F4F3EC] hover:bg-[#EAE8DE] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSaveGym} className="max-w-lg w-full mx-auto p-6 space-y-6 flex-1">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setGymState(true)}
                className={`p-4 rounded-2xl border text-left cursor-pointer transition-colors ${
                  gymState
                    ? 'bg-[#17261C] text-white border-[#17261C]'
                    : 'bg-white text-[#17261C] border-[#E7E5DC]'
                }`}
              >
                <p className="font-display font-bold text-base">Went to gym</p>
                <p className={`text-xs mt-1 ${gymState ? 'text-[#C7D0C8]' : 'text-[#636961]'}`}>
                  Adds +{profile.trainingBonusKcal} kcal fuel bonus
                </p>
              </button>
              <button
                type="button"
                onClick={() => setGymState(false)}
                className={`p-4 rounded-2xl border text-left cursor-pointer transition-colors ${
                  !gymState
                    ? 'bg-[#17261C] text-white border-[#17261C]'
                    : 'bg-white text-[#17261C] border-[#E7E5DC]'
                }`}
              >
                <p className="font-display font-bold text-base">Rest day</p>
                <p className={`text-xs mt-1 ${!gymState ? 'text-[#C7D0C8]' : 'text-[#636961]'}`}>
                  Standard baseline intake
                </p>
              </button>
            </div>

            {gymState && (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-[#636961] mb-2">Session focus</p>
                  <div className="flex flex-wrap gap-2">
                    {WORKOUT_TYPES.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setWorkoutType(type)}
                        className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                          workoutType === type
                            ? 'bg-[#E2EBC8] text-[#17261C]'
                            : 'bg-white border border-[#E7E5DC] text-[#636961]'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="gym-burn-input"
                    className="block text-xs font-semibold text-[#636961] mb-1.5"
                  >
                    Active burn (kcal)
                  </label>
                  <input
                    id="gym-burn-input"
                    type="number"
                    min={0}
                    max={3000}
                    value={burnInput}
                    onChange={(e) => setBurnInput(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-white border border-[#E7E5DC] font-display font-bold text-lg text-[#17261C] tabular-nums"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-[#17261C] hover:bg-[#223629] text-white font-semibold text-sm cursor-pointer"
            >
              Save training status
            </button>
          </form>
        </div>
      )}

      {/* Full-Screen Daily Weight Overlay */}
      {showWeightModal && (
        <div
          className="fixed inset-0 z-50 bg-[#F4F3EC] flex flex-col overflow-y-auto pb-safe-footer"
          role="dialog"
          aria-modal="true"
          aria-label="Log today's weight"
        >
          <div className="flex items-center justify-between px-6 pb-5 pt-safe-header bg-white border-b border-[#E7E5DC]">
            <div>
              <h2 className="font-display text-xl font-bold text-[#17261C]">Daily Weight</h2>
              <p className="text-xs text-[#636961] mt-0.5">{todayLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowWeightModal(false)}
              aria-label="Close weight screen"
              className="w-10 h-10 rounded-full bg-[#F4F3EC] hover:bg-[#EAE8DE] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSaveWeight} className="max-w-md w-full mx-auto p-6 space-y-5">
            <div>
              <label
                htmlFor="today-weight-input"
                className="block text-xs font-semibold text-[#636961] mb-1.5"
              >
                Weight (kg)
              </label>
              <input
                id="today-weight-input"
                type="number"
                step="0.1"
                min="30"
                max="300"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-full px-4 py-3.5 rounded-2xl bg-white border border-[#E7E5DC] font-display font-bold text-2xl text-[#17261C] tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-[#17261C] hover:bg-[#223629] text-white font-semibold text-sm cursor-pointer"
            >
              Save daily weight
            </button>
          </form>
        </div>
      )}

      <SupplementsModal
        isOpen={showSupplementsModal}
        supplements={todayLog.supplements ?? []}
        savedSupplements={savedSupplements}
        onClose={() => setShowSupplementsModal(false)}
        onAddSupplement={onAddSupplement}
        onDeleteSupplement={onDeleteSupplement}
        onQuickLogSavedSupplement={onQuickLogSavedSupplement}
        onDeleteSavedSupplement={onDeleteSavedSupplement}
      />
    </div>
  );
}
