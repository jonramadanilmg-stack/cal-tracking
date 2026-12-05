import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Loader2, LogOut } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  ActivityLevel,
  AiStrictness,
  BiologicalSex,
  CoachId,
  UserProfile,
} from '../types/nutrition';
import {
  AI_STRICTNESS_LEVELS,
  AI_STRICTNESS_MAP,
  calculateAdaptiveTargets,
  formatCalories,
  getCoachDefinition,
} from '../utils/nutrition';
import { CoachCarousel } from './CoachCarousel';

interface OnboardingFlowProps {
  profile: UserProfile;
  userEmail?: string;
  onComplete: (updates: Partial<UserProfile>) => Promise<void>;
  onSignOut: () => Promise<void>;
}

const TOTAL_STEPS = 5;

const GOAL_TRACKS = [
  {
    id: 'fat_loss',
    label: 'Fat Loss',
    paceKg: -0.5,
    subtitle: '-0.5 kg/wk steady deficit',
  },
  {
    id: 'recomp',
    label: 'Recomposition',
    paceKg: -0.25,
    subtitle: '-0.25 kg/wk gentle trim',
  },
  {
    id: 'maintain',
    label: 'Maintain',
    paceKg: 0,
    subtitle: 'Hold weight & optimize health',
  },
  {
    id: 'gain',
    label: 'Lean Gain',
    paceKg: 0.25,
    subtitle: '+0.25 kg/wk clean muscle',
  },
];

const ACTIVITY_OPTIONS: Array<{ value: ActivityLevel; label: string; desc: string }> = [
  { value: 'Sedentary', label: 'Sedentary', desc: 'Desk-based' },
  { value: 'Light', label: 'Light', desc: '1-2x / wk' },
  { value: 'Moderate', label: 'Moderate', desc: '3-4x / wk' },
  { value: 'Active', label: 'Active', desc: '5+ / wk' },
  { value: 'Very Active', label: 'Very Active', desc: 'High physical' },
];

const stepSlideVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 28 : -28,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -28 : 28,
    opacity: 0,
  }),
};

export function OnboardingFlow({
  profile,
  userEmail,
  onComplete,
  onSignOut,
}: OnboardingFlowProps) {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [weeklyPaceKg, setWeeklyPaceKg] = useState<number>(profile.weeklyPaceKg);
  const [currentWeightKg, setCurrentWeightKg] = useState<string>(String(profile.currentWeightKg));
  const [goalWeightKg, setGoalWeightKg] = useState<string>(String(profile.goalWeightKg));
  const [sex, setSex] = useState<BiologicalSex>(profile.sex);
  const [age, setAge] = useState<string>(String(profile.age));
  const [heightCm, setHeightCm] = useState<string>(String(profile.heightCm));
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);
  const [trainingBonusKcal, setTrainingBonusKcal] = useState<string>(
    String(profile.trainingBonusKcal)
  );
  const [customBaselineEnabled, setCustomBaselineEnabled] = useState<boolean>(
    profile.customBaselineEnabled
  );
  const [customCaloriesInput, setCustomCaloriesInput] = useState<string>(String(profile.calories));
  const [selectedCoach, setSelectedCoach] = useState<CoachId>(
    profile.selectedCoach ?? 'bryan_johnson'
  );
  const [aiStrictness, setAiStrictness] = useState<AiStrictness>(profile.aiStrictness ?? 'normal');
  const [aiNotes, setAiNotes] = useState<string>(profile.aiNotes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const previewProfile: UserProfile = useMemo(() => {
    const parsedAge = Math.min(110, Math.max(13, Math.round(Number(age) || profile.age)));
    const parsedHeight = Math.min(250, Math.max(100, Math.round(Number(heightCm) || profile.heightCm)));
    const parsedWeight = Math.min(
      300,
      Math.max(30, Math.round((Number(currentWeightKg) || profile.currentWeightKg) * 10) / 10)
    );
    const parsedGoal = Math.min(
      300,
      Math.max(30, Math.round((Number(goalWeightKg) || profile.goalWeightKg) * 10) / 10)
    );
    const parsedBonus = Math.min(
      1500,
      Math.max(0, Math.round(Number(trainingBonusKcal) || 0))
    );
    const parsedCustomCalories = Math.min(
      6000,
      Math.max(800, Math.round(Number(customCaloriesInput) || profile.calories))
    );

    return {
      ...profile,
      age: parsedAge,
      sex,
      heightCm: parsedHeight,
      startWeightKg: parsedWeight,
      currentWeightKg: parsedWeight,
      goalWeightKg: parsedGoal,
      weeklyPaceKg,
      activityLevel,
      trainingBonusKcal: parsedBonus,
      customBaselineEnabled,
      calories: parsedCustomCalories,
      selectedCoach,
      aiStrictness,
      aiNotes: aiNotes.trim(),
    };
  }, [
    activityLevel,
    age,
    aiNotes,
    aiStrictness,
    currentWeightKg,
    customBaselineEnabled,
    customCaloriesInput,
    goalWeightKg,
    heightCm,
    profile,
    selectedCoach,
    sex,
    trainingBonusKcal,
    weeklyPaceKg,
  ]);

  const computedTargets = useMemo(
    () => calculateAdaptiveTargets(previewProfile, false),
    [previewProfile]
  );

  const coachDef = getCoachDefinition(selectedCoach);
  const strictnessDef = AI_STRICTNESS_MAP[aiStrictness] ?? AI_STRICTNESS_MAP.normal;

  const validateCurrentStep = (): boolean => {
    setError(null);
    if (step === 1) {
      const cw = Number(currentWeightKg);
      const gw = Number(goalWeightKg);
      if (!Number.isFinite(cw) || cw < 30 || cw > 300) {
        setError('Enter a valid current weight between 30 and 300 kg.');
        return false;
      }
      if (!Number.isFinite(gw) || gw < 30 || gw > 300) {
        setError('Enter a valid goal weight between 30 and 300 kg.');
        return false;
      }
    }
    if (step === 2) {
      const a = Number(age);
      const h = Number(heightCm);
      if (!Number.isFinite(a) || a < 13 || a > 110) {
        setError('Enter a valid age between 13 and 110.');
        return false;
      }
      if (!Number.isFinite(h) || h < 100 || h > 250) {
        setError('Enter a valid height between 100 and 250 cm.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setDirection(1);
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  };

  const handleBack = () => {
    setError(null);
    setDirection(-1);
    setStep((s) => Math.max(1, s - 1));
  };

  const handleFinish = async () => {
    if (!validateCurrentStep() || isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      await onComplete({
        age: previewProfile.age,
        sex: previewProfile.sex,
        heightCm: previewProfile.heightCm,
        startWeightKg: previewProfile.currentWeightKg,
        currentWeightKg: previewProfile.currentWeightKg,
        goalWeightKg: previewProfile.goalWeightKg,
        weeklyPaceKg: previewProfile.weeklyPaceKg,
        activityLevel: previewProfile.activityLevel,
        trainingBonusKcal: previewProfile.trainingBonusKcal,
        customBaselineEnabled: previewProfile.customBaselineEnabled,
        calories: computedTargets.baseCalories,
        protein: computedTargets.protein,
        carbs: computedTargets.carbs,
        fat: computedTargets.fat,
        selectedCoach,
        aiStrictness,
        aiNotes: previewProfile.aiNotes,
        onboardingCompleted: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save setup right now.');
    } finally {
      setIsSaving(false);
    }
  };

  const progressPct = Math.round((step / TOTAL_STEPS) * 100);

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[#F4F3EC] text-[#17261C] flex flex-col justify-between">
      {/* Compact Header & Progress Bar */}
      <header className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-safe-header pb-2 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/app-icon.png"
              alt="Tramonto AI icon"
              className="w-8 h-8 rounded-xl bg-black object-cover shrink-0"
            />
            <div>
              <span className="font-display text-sm sm:text-base font-extrabold tracking-tight text-[#17261C] block leading-none">
                Tramonto{' '}
                <span className="bg-gradient-to-b from-[#ffc800] to-[#ff8a00] bg-clip-text text-transparent">
                  AI
                </span>
              </span>
              <span className="text-[11px] text-[#636961] block mt-0.5 tabular-nums">
                Step {step} of {TOTAL_STEPS}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void onSignOut()}
            className="px-3 py-1.5 rounded-full bg-white border border-[#E7E5DC] text-xs font-semibold text-[#636961] hover:text-[#17261C] flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>

        <div className="w-full h-1.5 rounded-full bg-[#E5E2D7] overflow-hidden">
          <motion.div
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="h-full bg-[#17261C] rounded-full"
          />
        </div>
      </header>

      {/* Non-Scrolling Centered Step Card */}
      <main className="flex-1 min-h-0 w-full max-w-2xl mx-auto px-4 sm:px-6 py-2 flex flex-col justify-center overflow-hidden">
        <div className="bg-white rounded-[28px] p-4 sm:p-6 border border-[#E7E5DC] shadow-xs overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              variants={stepSlideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <p className="text-[11px] font-semibold text-[#4D6D29] uppercase tracking-wide">
                      Tailor your workspace
                    </p>
                    <h1 className="font-display text-xl sm:text-2xl font-bold text-[#17261C] mt-0.5 leading-tight">
                      What are you optimizing for first?
                    </h1>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {GOAL_TRACKS.map((track) => {
                      const selected = Math.abs(weeklyPaceKg - track.paceKg) < 0.05;
                      return (
                        <motion.button
                          key={track.id}
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setWeeklyPaceKg(track.paceKg)}
                          className={`p-3 sm:p-3.5 rounded-2xl border-2 text-left transition-colors cursor-pointer ${
                            selected
                              ? 'border-[#17261C] bg-[#FAF9F5]'
                              : 'border-[#E7E5DC] bg-white hover:border-[#BDB8A8]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-display font-bold text-sm sm:text-base text-[#17261C] truncate">
                              {track.label}
                            </span>
                            {selected && (
                              <motion.span
                                initial={{ scale: 0.4, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className="shrink-0"
                              >
                                <Check className="w-4 h-4 text-[#17261C]" />
                              </motion.span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#636961] mt-1 leading-snug">
                            {track.subtitle}
                          </p>
                        </motion.button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label
                        htmlFor="onboard-current-weight"
                        className="block text-[11px] font-semibold text-[#636961] mb-1"
                      >
                        Current weight (kg)
                      </label>
                      <input
                        id="onboard-current-weight"
                        type="number"
                        step="0.1"
                        min={30}
                        max={300}
                        value={currentWeightKg}
                        onChange={(e) => setCurrentWeightKg(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F3EC] border border-[#E7E5DC] font-display font-bold text-base text-[#17261C] tabular-nums focus:outline-none focus:border-[#17261C]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="onboard-goal-weight"
                        className="block text-[11px] font-semibold text-[#636961] mb-1"
                      >
                        Target weight (kg)
                      </label>
                      <input
                        id="onboard-goal-weight"
                        type="number"
                        step="0.1"
                        min={30}
                        max={300}
                        value={goalWeightKg}
                        onChange={(e) => setGoalWeightKg(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F3EC] border border-[#E7E5DC] font-display font-bold text-base text-[#17261C] tabular-nums focus:outline-none focus:border-[#17261C]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3.5">
                  <div>
                    <p className="text-[11px] font-semibold text-[#4D6D29] uppercase tracking-wide">
                      Biometric calibration
                    </p>
                    <h1 className="font-display text-xl sm:text-2xl font-bold text-[#17261C] mt-0.5 leading-tight">
                      Tell us your physiology
                    </h1>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label
                        htmlFor="onboard-sex"
                        className="block text-[11px] font-semibold text-[#636961] mb-1"
                      >
                        Sex
                      </label>
                      <select
                        id="onboard-sex"
                        value={sex}
                        onChange={(e) => setSex(e.target.value as BiologicalSex)}
                        className="w-full px-2.5 py-2 rounded-xl bg-[#F4F3EC] border border-[#E7E5DC] font-display font-bold text-sm text-[#17261C] cursor-pointer"
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="onboard-age"
                        className="block text-[11px] font-semibold text-[#636961] mb-1"
                      >
                        Age
                      </label>
                      <input
                        id="onboard-age"
                        type="number"
                        min={13}
                        max={110}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#F4F3EC] border border-[#E7E5DC] font-display font-bold text-sm text-[#17261C] tabular-nums"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="onboard-height"
                        className="block text-[11px] font-semibold text-[#636961] mb-1"
                      >
                        Height (cm)
                      </label>
                      <input
                        id="onboard-height"
                        type="number"
                        min={100}
                        max={250}
                        value={heightCm}
                        onChange={(e) => setHeightCm(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#F4F3EC] border border-[#E7E5DC] font-display font-bold text-sm text-[#17261C] tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-semibold text-[#636961]">
                      Activity level
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {ACTIVITY_OPTIONS.map((opt, idx) => {
                        const active = activityLevel === opt.value;
                        return (
                          <motion.button
                            key={opt.value}
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            onClick={() => setActivityLevel(opt.value)}
                            className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                              idx === 4 ? 'col-span-2 sm:col-span-1' : ''
                            } ${
                              active
                                ? 'bg-[#17261C] text-white border-[#17261C]'
                                : 'bg-[#FAF9F5] text-[#17261C] border-[#E7E5DC] hover:border-[#BDB8A8]'
                            }`}
                          >
                            <p className="font-display font-bold text-xs leading-tight">
                              {opt.label}
                            </p>
                            <p
                              className={`text-[11px] leading-tight mt-0.5 ${
                                active ? 'text-[#C7D0C8]' : 'text-[#636961]'
                              }`}
                            >
                              {opt.desc}
                            </p>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                    <div>
                      <label
                        htmlFor="onboard-gym-bonus"
                        className="block text-[11px] font-semibold text-[#636961] mb-1 truncate"
                      >
                        Gym bonus (+kcal)
                      </label>
                      <input
                        id="onboard-gym-bonus"
                        type="number"
                        min={0}
                        max={1500}
                        step={50}
                        value={trainingBonusKcal}
                        onChange={(e) => setTrainingBonusKcal(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#F4F3EC] border border-[#E7E5DC] font-display font-bold text-sm text-[#17261C] tabular-nums"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1 gap-1">
                        <label
                          htmlFor="onboard-custom-kcal"
                          className="text-[11px] font-semibold text-[#636961] truncate"
                        >
                          Calorie goal
                        </label>
                        <button
                          type="button"
                          onClick={() => setCustomBaselineEnabled((v) => !v)}
                          className="text-[11px] font-semibold text-[#235432] underline cursor-pointer shrink-0"
                        >
                          {customBaselineEnabled ? 'Auto' : 'Manual'}
                        </button>
                      </div>
                      {customBaselineEnabled ? (
                        <input
                          id="onboard-custom-kcal"
                          type="number"
                          min={800}
                          max={6000}
                          value={customCaloriesInput}
                          onChange={(e) => setCustomCaloriesInput(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#F4F3EC] border border-[#E7E5DC] font-display font-bold text-sm text-[#17261C] tabular-nums"
                        />
                      ) : (
                        <div className="w-full px-3 py-2 rounded-xl bg-[#FAF9F5] border border-[#E7E5DC] font-display font-bold text-sm text-[#17261C] tabular-nums truncate">
                          {formatCalories(computedTargets.baseCalories)} kcal
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-3">
                  <div>
                    <p className="text-[11px] font-semibold text-[#4D6D29] uppercase tracking-wide">
                      Personal coaching persona
                    </p>
                    <h1 className="font-display text-xl sm:text-2xl font-bold text-[#17261C] mt-0.5 leading-tight">
                      Choose your coach
                    </h1>
                  </div>

                  <CoachCarousel
                    selectedCoach={selectedCoach}
                    onSelectCoach={setSelectedCoach}
                    compact
                  />

                  <div className="rounded-xl bg-[#FAF9F5] border border-[#E7E5DC] px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display font-bold text-xs sm:text-sm text-[#17261C] truncate">
                        Selected: {coachDef.name}
                      </p>
                      <p className="text-[11px] text-[#636961] truncate">{coachDef.description}</p>
                    </div>
                    <span className="text-[11px] font-semibold text-[#4D6D29] shrink-0">
                      {coachDef.roleLabel}
                    </span>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#FAF9F5] border border-[#E7E5DC] overflow-hidden shrink-0">
                      <img
                        src={coachDef.imagePath}
                        alt={coachDef.name}
                        className="w-full h-full object-contain object-bottom"
                      />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-[#4D6D29] uppercase tracking-wide">
                        Coaching intensity
                      </p>
                      <h1 className="font-display text-xl sm:text-2xl font-bold text-[#17261C] mt-0.5 leading-tight">
                        How strict should {coachDef.name} be?
                      </h1>
                    </div>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="Onboarding AI Coach strictness level"
                    className="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-[#F4F3EC] border border-[#E7E5DC]"
                  >
                    {AI_STRICTNESS_LEVELS.map((level) => {
                      const active = aiStrictness === level.value;
                      return (
                        <motion.button
                          key={level.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setAiStrictness(level.value)}
                          className={`py-2.5 px-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer text-center truncate ${
                            active
                              ? level.value === 'extreme'
                                ? 'bg-[#D95F3B] text-white shadow-sm'
                                : 'bg-[#17261C] text-[#B5E655] shadow-sm'
                              : 'text-[#636961] hover:text-[#17261C]'
                          }`}
                        >
                          <span className="hidden sm:inline">{level.label}</span>
                          <span className="sm:hidden">{level.shortLabel}</span>
                        </motion.button>
                      );
                    })}
                  </div>

                  <motion.div
                    key={aiStrictness}
                    initial={{ opacity: 0.5, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18 }}
                    className="rounded-2xl bg-[#FAF9F5] border border-[#E7E5DC] p-4 space-y-1.5"
                  >
                    <p className="font-display font-bold text-sm sm:text-base text-[#17261C]">
                      {strictnessDef.label} mode with {coachDef.name}
                    </p>
                    <p className="text-xs sm:text-sm text-[#636961] leading-relaxed">
                      {coachDef.strictnessPreview[aiStrictness]}
                    </p>
                    <p className="text-[11px] text-[#848A81] pt-0.5">{strictnessDef.description}</p>
                  </motion.div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-3.5">
                  <div>
                    <p className="text-[11px] font-semibold text-[#4D6D29] uppercase tracking-wide">
                      Final touches
                    </p>
                    <h1 className="font-display text-xl sm:text-2xl font-bold text-[#17261C] mt-0.5 leading-tight">
                      Personal notes &amp; blueprint
                    </h1>
                  </div>

                  <div>
                    <label
                      htmlFor="onboard-notes"
                      className="block text-[11px] font-semibold text-[#636961] mb-1"
                    >
                      Notes for {coachDef.name} (optional)
                    </label>
                    <textarea
                      id="onboard-notes"
                      rows={2}
                      value={aiNotes}
                      onChange={(e) => setAiNotes(e.target.value)}
                      placeholder="Allergies, training schedule, favorite staple meals..."
                      className="w-full rounded-xl bg-[#F4F3EC] border border-[#E7E5DC] px-3.5 py-2.5 text-base sm:text-sm text-[#17261C] placeholder:text-[#8E938B] focus:outline-none focus:border-[#17261C] resize-none"
                    />
                  </div>

                  <div className="rounded-[20px] bg-[#17261C] text-white p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] text-[#9BA89E]">Daily calorie target</p>
                        <p className="font-display text-2xl font-bold text-[#B5E655] tabular-nums mt-0.5">
                          {formatCalories(computedTargets.baseCalories)} kcal
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] text-[#9BA89E]">Coach &amp; intensity</p>
                        <p className="font-display text-xs sm:text-sm font-bold text-white mt-0.5">
                          {coachDef.name} · {strictnessDef.label}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-white/10 text-xs tabular-nums">
                      <div>
                        <span className="text-[#9BA89E] block text-[11px]">Protein</span>
                        <span className="font-display font-bold text-sm text-white">
                          {computedTargets.protein}g
                        </span>
                      </div>
                      <div>
                        <span className="text-[#9BA89E] block text-[11px]">Carbs</span>
                        <span className="font-display font-bold text-sm text-white">
                          {computedTargets.carbs}g
                        </span>
                      </div>
                      <div>
                        <span className="text-[#9BA89E] block text-[11px]">Fat</span>
                        <span className="font-display font-bold text-sm text-white">
                          {computedTargets.fat}g
                        </span>
                      </div>
                    </div>
                  </div>

                  {userEmail && (
                    <p className="text-[11px] text-[#636961] truncate">
                      Account: <span className="font-semibold text-[#17261C]">{userEmail}</span>
                    </p>
                  )}
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-3 bg-[#D95F3B]/12 border border-[#D95F3B]/30 text-[#8F3318] rounded-xl px-3.5 py-2 text-xs"
                >
                  {error}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Navigation Footer */}
      <footer className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-2 pb-safe-footer sm:pb-6 flex items-center justify-between gap-3 shrink-0">
        {step > 1 ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleBack}
            className="px-5 py-3 rounded-full bg-white border border-[#E7E5DC] hover:bg-[#FAF9F5] text-sm font-semibold text-[#17261C] inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </motion.button>
        ) : (
          <div />
        )}

        {step < TOTAL_STEPS ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleNext}
            className="px-6 py-3 rounded-full bg-[#17261C] hover:bg-[#223629] text-white font-display font-semibold text-sm inline-flex items-center gap-2 cursor-pointer shadow-sm"
          >
            <span>Continue</span>
            <ArrowRight className="w-4 h-4 text-[#B5E655]" />
          </motion.button>
        ) : (
          <motion.button
            type="button"
            disabled={isSaving}
            whileTap={{ scale: 0.96 }}
            onClick={() => void handleFinish()}
            className="px-6 py-3 rounded-full bg-[#17261C] hover:bg-[#223629] disabled:opacity-60 text-white font-display font-semibold text-sm inline-flex items-center gap-2 cursor-pointer shadow-sm"
          >
            {isSaving && <Loader2 className="w-4 h-4 animate-spin text-[#B5E655]" />}
            <span>{isSaving ? 'Saving setup...' : 'Complete setup'}</span>
          </motion.button>
        )}
      </footer>
    </div>
  );
}
