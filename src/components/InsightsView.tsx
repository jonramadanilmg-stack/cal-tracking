import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Dumbbell,
  Pencil,
  Pill,
  Scale,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import type { DayLog, NutrientKey, UserProfile } from '../types/nutrition';
import {
  AI_STRICTNESS_MAP,
  NUTRIENT_DEF_MAP,
  calculateAdaptiveTargets,
  calculateInsightsMetrics,
  computeNutrientPoolStatus,
  computeWeeklyCalorieBudget,
  computeWeeklyWeightProgress,
  formatCalories,
  formatNutrientValue,
  getCoachDefinition,
  getKosovoDateInfo,
} from '../utils/nutrition';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { NutrientDetailModal } from './NutrientDetailModal';

interface InsightsViewProps {
  profile: UserProfile;
  days: DayLog[];
  todayKey: string;
  onAskCoach: (prompt?: string) => void;
  onLogWeight: (weightKg: number, dateKey?: string) => Promise<void>;
  onDeleteMeal: (mealId: string, targetDateKey: string) => Promise<void>;
  onOpenDiaryForDate: (dateKey: string) => void;
}

type TimeRange = 'Week' | 'Month' | 'Year';
type WeightChartMode = 'weekly' | 'daily';
type BiomarkerFilter = 'all' | 'vitamin' | 'mineral' | 'structural';

interface ChartPoint {
  key: string;
  label: string;
  fullDateLabel: string;
  totalCalories: number;
  targetCalories: number;
  burnedCalories: number;
  wentToGym: boolean;
  isEstimated?: boolean;
}

interface SvgCoord {
  x: number;
  y: number;
}

/**
 * Generates a smooth SVG path using Catmull-Rom spline converted to cubic Bezier segments.
 */
function buildSmoothSplinePath(coords: SvgCoord[]): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) {
    return `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  }
  if (coords.length === 2) {
    return `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)} L ${coords[1].x.toFixed(2)} ${coords[1].y.toFixed(2)}`;
  }

  let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

function buildSmoothAreaPath(coords: SvgCoord[], bottomY: number): string {
  if (coords.length === 0) return '';
  const line = buildSmoothSplinePath(coords);
  const last = coords[coords.length - 1];
  const first = coords[0];
  return `${line} L ${last.x.toFixed(2)} ${bottomY.toFixed(2)} L ${first.x.toFixed(2)} ${bottomY.toFixed(2)} Z`;
}

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

function formatMonthTitle(year: number, monthIndex: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, monthIndex, 1)));
}

function formatReadableDate(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function InsightsView({
  profile,
  days,
  todayKey,
  onAskCoach,
  onLogWeight,
  onDeleteMeal,
  onOpenDiaryForDate,
}: InsightsViewProps) {
  const [range, setRange] = useState<TimeRange>('Week');
  const [selectedBarIdx, setSelectedBarIdx] = useState<number | null>(null);
  const [weightMode, setWeightMode] = useState<WeightChartMode>('weekly');
  const [selectedWeightIdx, setSelectedWeightIdx] = useState<number | null>(null);
  const [selectedNutrientKey, setSelectedNutrientKey] = useState<NutrientKey | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [biomarkerFilter, setBiomarkerFilter] = useState<BiomarkerFilter>('all');

  const [calendarYear, setCalendarYear] = useState<number>(() => Number(todayKey.slice(0, 4)));
  const [calendarMonth, setCalendarMonth] = useState<number>(
    () => Number(todayKey.slice(5, 7)) - 1
  );

  const [weightModalDate, setWeightModalDate] = useState<string | null>(null);
  const [weightInput, setWeightInput] = useState(String(profile.currentWeightKg));
  const [isSavingWeight, setIsSavingWeight] = useState(false);
  const [busyMealId, setBusyMealId] = useState<string | null>(null);

  useBodyScrollLock(weightModalDate !== null);

  const dayMap = useMemo(() => {
    const map = new Map<string, DayLog>();
    for (const d of days) {
      map.set(d.date, d);
    }
    return map;
  }, [days]);

  const todayLog = dayMap.get(todayKey);
  const baseTargets = calculateAdaptiveTargets(profile, todayLog?.wentToGym ?? false);

  const nutrientStatuses = useMemo(
    () => computeNutrientPoolStatus(days, todayKey, profile),
    [days, todayKey, profile]
  );

  const selectedNutrientStatus = useMemo(
    () =>
      selectedNutrientKey
        ? nutrientStatuses.find((s) => s.key === selectedNutrientKey) ?? null
        : null,
    [nutrientStatuses, selectedNutrientKey]
  );

  const filteredBiomarkers = useMemo(() => {
    if (biomarkerFilter === 'all') return nutrientStatuses;
    return nutrientStatuses.filter((s) => s.definition.category === biomarkerFilter);
  }, [biomarkerFilter, nutrientStatuses]);

  const weeklyBudget = useMemo(
    () => computeWeeklyCalorieBudget(days, profile, todayKey),
    [days, profile, todayKey]
  );

  const coachDef = useMemo(
    () => getCoachDefinition(profile.selectedCoach),
    [profile.selectedCoach]
  );

  const weightProgress = useMemo(
    () => computeWeeklyWeightProgress(days, profile, todayKey),
    [days, profile, todayKey]
  );

  // Real timeframe chart series built exclusively from actual logged days
  const { chartData, rangeDays } = useMemo(() => {
    if (range === 'Week') {
      const series: ChartPoint[] = [];
      const sliceDays: DayLog[] = [];
      for (let offset = -6; offset <= 0; offset++) {
        const key = shiftDateKey(todayKey, offset);
        const log = dayMap.get(key);
        const wbDay = weeklyBudget.days.find((w) => w.date === key);
        const target = calculateAdaptiveTargets(profile, log?.wentToGym ?? false).effectiveCalories;
        const dObj = new Date(`${key}T12:00:00Z`);
        const shortDay = new Intl.DateTimeFormat('en-GB', {
          weekday: 'narrow',
          timeZone: 'UTC',
        }).format(dObj);
        const fullLabel =
          key === todayKey
            ? 'Today'
            : new Intl.DateTimeFormat('en-GB', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                timeZone: 'UTC',
              }).format(dObj);

        if (log) sliceDays.push(log);
        const rawCalories = log?.totalCalories ?? 0;
        const isEstimated =
          Boolean(log?.estimatedFromAverage) || (rawCalories === 0 && Boolean(wbDay?.isEstimated));
        const displayCalories =
          rawCalories > 0 ? rawCalories : wbDay?.isEstimated ? wbDay.consumedCalories : 0;

        series.push({
          key,
          label: key === todayKey ? 'T' : shortDay,
          fullDateLabel: fullLabel,
          totalCalories: displayCalories,
          targetCalories: target,
          burnedCalories: log?.workoutCaloriesBurned ?? 0,
          wentToGym: log?.wentToGym ?? false,
          isEstimated,
        });
      }
      return { chartData: series, rangeDays: sliceDays };
    }

    if (range === 'Month') {
      const series: ChartPoint[] = [];
      const sliceDays: DayLog[] = [];
      for (let w = 3; w >= 0; w--) {
        const windowLogs: DayLog[] = [];
        for (let d = 6; d >= 0; d--) {
          const key = shiftDateKey(todayKey, -(w * 7 + d));
          const log = dayMap.get(key);
          if (log) {
            windowLogs.push(log);
            sliceDays.push(log);
          }
        }
        const loggedWithMeals = windowLogs.filter((l) => l.totalCalories > 0);
        const avgKcal =
          loggedWithMeals.length > 0
            ? Math.round(
                loggedWithMeals.reduce((s, l) => s + l.totalCalories, 0) / loggedWithMeals.length
              )
            : 0;
        const avgBurn =
          windowLogs.length > 0
            ? Math.round(
                windowLogs.reduce((s, l) => s + (l.workoutCaloriesBurned || 0), 0) /
                  windowLogs.length
              )
            : 0;
        series.push({
          key: `W-${4 - w}`,
          label: `W${4 - w}`,
          fullDateLabel: w === 0 ? 'This week' : `${w * 7}d ago window`,
          totalCalories: avgKcal,
          targetCalories: baseTargets.baseCalories,
          burnedCalories: avgBurn,
          wentToGym: windowLogs.some((l) => l.wentToGym),
        });
      }
      return { chartData: series, rangeDays: sliceDays };
    }

    const series: ChartPoint[] = [];
    const curYear = Number(todayKey.slice(0, 4));
    const curMonth = Number(todayKey.slice(5, 7)) - 1;
    const validMonths: string[] = [];

    for (let mOffset = 5; mOffset >= 0; mOffset--) {
      const dt = new Date(Date.UTC(curYear, curMonth - mOffset, 1));
      const ym = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
      validMonths.push(ym);
      const monthLogs = days.filter((d) => d.date.startsWith(ym) && d.totalCalories > 0);
      const avgKcal =
        monthLogs.length > 0
          ? Math.round(monthLogs.reduce((s, d) => s + d.totalCalories, 0) / monthLogs.length)
          : 0;
      const monthShort = new Intl.DateTimeFormat('en-GB', {
        month: 'narrow',
        timeZone: 'UTC',
      }).format(dt);
      const monthLong = new Intl.DateTimeFormat('en-GB', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(dt);

      series.push({
        key: ym,
        label: monthShort,
        fullDateLabel: monthLong,
        totalCalories: avgKcal,
        targetCalories: baseTargets.baseCalories,
        burnedCalories: 0,
        wentToGym: days.some((d) => d.date.startsWith(ym) && d.wentToGym),
      });
    }
    const yearLogs = days.filter((d) => validMonths.some((ym) => d.date.startsWith(ym)));
    return { chartData: series, rangeDays: yearLogs };
  }, [baseTargets.baseCalories, dayMap, days, profile, range, todayKey, weeklyBudget.days]);

  const metrics = calculateInsightsMetrics(rangeDays, baseTargets.baseCalories);

  const maxCalorie = Math.max(
    baseTargets.effectiveCalories * 1.2,
    ...chartData.map((d) => d.totalCalories),
    2200
  );
  const goalLineBottomPct = Math.round((baseTargets.baseCalories / maxCalorie) * 100);

  const activeCalIdx =
    selectedBarIdx !== null && selectedBarIdx < chartData.length
      ? selectedBarIdx
      : Math.max(0, chartData.length - 1);
  const activeDetail = chartData[activeCalIdx] ?? null;

  // Normalized SVG coords (0..100 x, 8..88 y) for smooth trend line & gliding indicator dot
  const caloriePlotCoords = useMemo(() => {
    const count = Math.max(1, chartData.length);
    return chartData.map((d, idx) => {
      const x = ((idx + 0.5) / count) * 100;
      const heightPct =
        d.totalCalories > 0
          ? Math.max(8, Math.min(92, (d.totalCalories / maxCalorie) * 100))
          : 4;
      const y = 100 - heightPct;
      return { x, y };
    });
  }, [chartData, maxCalorie]);

  const activeCalCoord = caloriePlotCoords[activeCalIdx] ?? { x: 50, y: 96 };

  // Smooth Weight Chart geometry
  const activeWeightSeries = useMemo(() => {
    if (weightMode === 'daily' && weightProgress.dailyPoints.length > 0) {
      return weightProgress.dailyPoints;
    }
    return weightProgress.weeklyPoints;
  }, [weightMode, weightProgress.dailyPoints, weightProgress.weeklyPoints]);

  const activeWeightIdx =
    selectedWeightIdx !== null && selectedWeightIdx < activeWeightSeries.length
      ? selectedWeightIdx
      : Math.max(0, activeWeightSeries.length - 1);
  const activeWeightPoint = activeWeightSeries[activeWeightIdx] ?? null;

  const weightPlot = useMemo(() => {
    const allWeights = [
      ...activeWeightSeries.map((p) => p.weightKg),
      profile.goalWeightKg,
    ];
    const rawMin = Math.min(...allWeights);
    const rawMax = Math.max(...allWeights);
    const pad = Math.max(1.2, (rawMax - rawMin) * 0.28);
    const minW = rawMin - pad;
    const maxW = rawMax + pad;
    const span = Math.max(0.5, maxW - minW);

    const count = activeWeightSeries.length;
    const coords: SvgCoord[] = activeWeightSeries.map((pt, idx) => {
      const x = count === 1 ? 50 : 8 + (idx / (count - 1)) * 84;
      const ratioY = (pt.weightKg - minW) / span;
      const y = 84 - ratioY * 68; // keeps within 16..84 vertically
      return { x, y };
    });

    const goalRatio = (profile.goalWeightKg - minW) / span;
    const goalY = Math.min(90, Math.max(10, 84 - goalRatio * 68));

    return { coords, goalY, minW, maxW };
  }, [activeWeightSeries, profile.goalWeightKg]);

  const activeWeightCoord = weightPlot.coords[activeWeightIdx] ?? { x: 50, y: 50 };

  const calendarCells = useMemo(() => {
    const firstDay = new Date(Date.UTC(calendarYear, calendarMonth, 1));
    const daysInMonth = new Date(Date.UTC(calendarYear, calendarMonth + 1, 0)).getUTCDate();
    const startOffset = (firstDay.getUTCDay() + 6) % 7;

    const cells: Array<{ dateKey: string; dayNum: number } | null> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const mStr = String(calendarMonth + 1).padStart(2, '0');
      const dStr = String(day).padStart(2, '0');
      cells.push({
        dateKey: `${calendarYear}-${mStr}-${dStr}`,
        dayNum: day,
      });
    }
    return cells;
  }, [calendarMonth, calendarYear]);

  const selectedDayLog = dayMap.get(selectedDateKey) ?? null;
  const selectedDayWeeklySummary =
    weeklyBudget.days.find((w) => w.date === selectedDateKey) ?? null;
  const selectedDayTargets = calculateAdaptiveTargets(
    profile,
    selectedDayLog?.wentToGym ?? false
  );

  const patterns = useMemo(() => {
    const loggedDays = days.filter((d) => d.totalCalories > 0);
    if (loggedDays.length === 0) return [];

    const items: Array<{ label: string; title: string; detail: string; metric: string }> = [];

    const breakfastProteinDays = loggedDays.filter((d) =>
      d.meals.some((m) => m.slot === 'Breakfast' && m.totalProtein >= 25)
    ).length;
    items.push({
      label: 'PROTEIN DISTRIBUTION',
      title:
        breakfastProteinDays > 0
          ? `25g+ breakfast protein on ${breakfastProteinDays} of ${loggedDays.length} days`
          : 'Morning protein opportunity',
      detail:
        breakfastProteinDays > 0
          ? 'Strong morning protein supports satiety and helps preserve lean tissue across the day.'
          : 'Logging a higher-protein breakfast (25g+) makes hitting your daily protein target easier.',
      metric: `${metrics.averageProtein}g avg`,
    });

    const fiberScore = Math.min(
      10,
      Math.round((metrics.averageFiber / Math.max(1, baseTargets.fiberTarget)) * 10 * 10) / 10
    );
    items.push({
      label: 'FIBER & MICRONUTRIENTS',
      title: `Averaging ${metrics.averageFiber}g dietary fiber daily`,
      detail: `Target is ${baseTargets.fiberTarget}g/day based on your ${formatCalories(baseTargets.effectiveCalories)} kcal horizon.`,
      metric: `${fiberScore.toFixed(1)} / 10`,
    });

    const netDelta = metrics.averageCalories - baseTargets.maintenanceCalories;
    items.push({
      label: 'CALORIC PACE & TRAINING',
      title:
        netDelta <= 0
          ? `${formatCalories(Math.abs(netDelta))} kcal average daily deficit`
          : `${formatCalories(netDelta)} kcal average daily surplus`,
      detail: `${metrics.gymDaysCount} gym session${metrics.gymDaysCount === 1 ? '' : 's'} logged in this range (${metrics.adherencePct}% adherence to daily goal).`,
      metric: `${metrics.adherencePct}% on goal`,
    });

    return items;
  }, [
    baseTargets.maintenanceCalories,
    baseTargets.effectiveCalories,
    baseTargets.fiberTarget,
    days,
    metrics,
  ]);

  const handlePrevMonth = () => {
    if (calendarMonth === 0) {
      setCalendarYear((y) => y - 1);
      setCalendarMonth(11);
    } else {
      setCalendarMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calendarMonth === 11) {
      setCalendarYear((y) => y + 1);
      setCalendarMonth(0);
    } else {
      setCalendarMonth((m) => m + 1);
    }
  };

  const handleSaveWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(weightInput);
    if (!Number.isFinite(val) || val < 30 || val > 300 || !weightModalDate) return;
    setIsSavingWeight(true);
    try {
      await onLogWeight(val, weightModalDate);
      setWeightModalDate(null);
    } finally {
      setIsSavingWeight(false);
    }
  };

  const handleDownloadSummary = () => {
    const kosovo = getKosovoDateInfo();
    const sorted = [...days].sort((a, b) => b.date.localeCompare(a.date));
    const strictnessLabel =
      AI_STRICTNESS_MAP[profile.aiStrictness ?? 'normal']?.label ?? 'Normal';
    const lines: string[] = [
      'TRAMONTO AI NUTRITION, BIOMARKERS & TRAINING SUMMARY',
      `Generated: ${kosovo.displayLabel} (${kosovo.timeString} Kosovo local time)`,
      `User: ${profile.displayName || profile.email || 'Account'}`,
      `Biometrics: Age ${profile.age}, ${profile.sex}, ${profile.heightCm} cm, Current ${profile.currentWeightKg} kg (BMI ${baseTargets.bmi}), Goal ${profile.goalWeightKg} kg`,
      `Maintenance Baseline: ${baseTargets.maintenanceCalories} kcal, Daily Goal: ${baseTargets.baseCalories} kcal (${profile.weeklyPaceKg} kg/wk), Gym Bonus +${profile.trainingBonusKcal} kcal`,
      `AI Coach Strictness: ${strictnessLabel}`,
      '',
      `RANGE SUMMARY (${range})`,
      `Days with meals: ${metrics.totalDays}`,
      `Adherence: ${metrics.adherencePct}% (${metrics.onGoalDays} of ${metrics.totalDays} days on goal)`,
      `Average Intake: ${metrics.averageCalories} kcal/day`,
      `Average Macros: Protein ${metrics.averageProtein}g (${metrics.macroSplit.proteinPct}%), Carbs ${metrics.macroSplit.carbsPct}%, Fat ${metrics.macroSplit.fatPct}%`,
      `Gym Sessions Logged: ${metrics.gymDaysCount}`,
      '',
      `TODAY BIOMARKER STATUS (${todayKey} — BIOMETRICALLY ADJUSTED FOR AGE/SEX/BMI/TRAINING)`,
      ...nutrientStatuses.map((s) => {
        const reserveTag =
          s.definition.retention === 'stored'
            ? ` (today ${formatNutrientValue(s.todayIntake)}, carried ${formatNutrientValue(s.carriedInPool)}, ${s.daysReserveLeft}d reserve left)`
            : '';
        return `- ${s.definition.label}: ${formatNutrientValue(s.effectiveAvailable)} / ${formatNutrientValue(s.target)} ${s.definition.unit} (${s.pct}%)${reserveTag}`;
      }),
      '',
      'DAILY LOGS',
    ];

    if (sorted.length === 0) {
      lines.push('No days logged yet.');
    } else {
      for (const d of sorted) {
        const mealNames =
          d.meals.length > 0
            ? d.meals.map((m) => `${m.slot}: ${m.title} (${m.totalCalories} kcal)`).join(' | ')
            : 'No meals logged';
        const supNames =
          d.supplements && d.supplements.length > 0
            ? ` | Supps: ${d.supplements.map((s) => s.name).join(', ')}`
            : '';
        lines.push(
          `${d.date} | Gym: ${d.wentToGym ? `Yes (${d.workoutType || 'Workout'}, ${d.workoutCaloriesBurned} kcal)` : 'No'} | Weight: ${d.weightKg !== null ? `${d.weightKg} kg` : '-'} | Hydration: ${d.waterLiters}L | Intake: ${d.totalCalories} kcal (P ${d.totalProtein}g / C ${d.totalCarbs}g / F ${d.totalFat}g) | ${mealNames}${supNames}`
        );
      }
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tramonto-ai-summary-${todayKey}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#17261C]">
            Insights
          </h1>
          <p className="text-sm text-[#636961] mt-0.5">
            Adherence, biometrics, calendar logs, and complete micronutrient reserves
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Insights timeframe"
          className="grid grid-cols-3 bg-[#EAE8DE] p-1 rounded-full w-full sm:w-80"
        >
          {(['Week', 'Month', 'Year'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={range === tab}
              onClick={() => {
                setRange(tab);
                setSelectedBarIdx(null);
              }}
              className={`py-2 px-4 rounded-full text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                range === tab
                  ? 'bg-[#17261C] text-white shadow-xs'
                  : 'text-[#636961] hover:text-[#17261C]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </header>

      {/* Weekly Calorie Target, Rebalancing & Floating Cheat Day */}
      <section
        aria-label="Weekly calorie target and cheat day"
        data-testid="weekly-budget-card"
        className="bg-white rounded-[28px] p-5 sm:p-6 border border-[#E7E5DC]/80 space-y-5"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Weekly Calorie Pool & Progress */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-[#636961] uppercase tracking-wider">
                  Weekly Calorie Target ({weeklyBudget.weekStartDate.slice(5)} to{' '}
                  {weeklyBudget.weekEndDate.slice(5)})
                </p>
                <div className="flex items-baseline gap-2 mt-1 tabular-nums">
                  <span className="font-display text-2xl font-bold text-[#17261C]">
                    {formatCalories(weeklyBudget.weeklyConsumedCalories)}
                  </span>
                  <span className="text-sm text-[#636961]">
                    / {formatCalories(weeklyBudget.activeWeekTargetCalories)} kcal
                  </span>
                </div>
                <p className="text-xs text-[#636961] mt-0.5 tabular-nums">
                  Full Mon–Sun plan goal: {formatCalories(weeklyBudget.weeklyTargetCalories)} kcal
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold tabular-nums shrink-0 ${
                  weeklyBudget.weeklyRemainingCalories >= 0
                    ? 'bg-[#E2EBC8] text-[#235432]'
                    : 'bg-[#D95F3B]/15 text-[#8F3318]'
                }`}
              >
                {weeklyBudget.weeklyRemainingCalories >= 0
                  ? `${formatCalories(weeklyBudget.weeklyRemainingCalories)} left`
                  : `${formatCalories(Math.abs(weeklyBudget.weeklyRemainingCalories))} over`}
              </span>
            </div>

            <div className="w-full h-2.5 bg-[#EAE8DE] rounded-full overflow-hidden">
              <div
                style={{
                  width: `${Math.min(
                    100,
                    weeklyBudget.activeWeekTargetCalories > 0
                      ? Math.round(
                          (weeklyBudget.weeklyConsumedCalories /
                            weeklyBudget.activeWeekTargetCalories) *
                            100
                        )
                      : 0
                  )}%`,
                }}
                className={`h-full rounded-full transition-all duration-300 ${
                  weeklyBudget.weeklyRemainingCalories < 0 ? 'bg-[#D95F3B]' : 'bg-[#17261C]'
                }`}
              />
            </div>

            <div className="grid grid-cols-7 gap-1.5 pt-1">
              {weeklyBudget.days.map((d) => {
                const isOverDay = (d.isLogged || d.isEstimated) && d.consumedCalories > d.goalCalories;
                return (
                  <div
                    key={d.date}
                    className={`rounded-xl px-1 py-2 text-center border tabular-nums ${
                      d.triggeredCheatDay
                        ? 'bg-[#D19D26]/15 border-[#D19D26]/50 text-[#17261C]'
                        : d.isToday
                          ? 'bg-[#17261C] border-[#17261C] text-white'
                          : d.isEstimated
                            ? 'bg-[#FAF9F5] border-dashed border-[#C7C4B8] text-[#17261C]'
                            : d.isLogged
                              ? 'bg-[#FAF9F5] border-[#E7E5DC] text-[#17261C]'
                              : 'bg-[#FAF9F5]/60 border-[#E7E5DC]/60 text-[#8E938B]'
                    }`}
                  >
                    <p className="text-[10px] font-semibold leading-none">{d.weekdayShort}</p>
                    <p className="text-[11px] font-bold mt-1 leading-none">
                      {d.confirmedFasting
                        ? '0'
                        : d.consumedCalories > 0
                          ? `${d.isEstimated ? '~' : ''}${formatCalories(d.consumedCalories)}`
                          : '—'}
                    </p>
                    {d.isEstimated ? (
                      <p className="text-[9px] font-semibold text-[#636961] leading-none mt-1">est</p>
                    ) : d.confirmedFasting ? (
                      <p className="text-[9px] font-semibold text-[#636961] leading-none mt-1">fast</p>
                    ) : (
                      <span
                        className={`inline-block w-1.5 h-1.5 rounded-full mt-1 ${
                          d.triggeredCheatDay
                            ? 'bg-[#D19D26]'
                            : !d.isLogged
                              ? 'bg-transparent'
                              : isOverDay
                                ? 'bg-[#D95F3B]'
                                : d.isToday
                                  ? 'bg-[#B5E655]'
                                  : 'bg-[#2F7D4A]'
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dynamic Daily Rebalancing */}
          <div className="lg:col-span-4 rounded-2xl bg-[#FAF9F5] border border-[#E7E5DC] p-4 flex flex-col justify-between space-y-2.5">
            <div>
              <p className="text-[11px] font-semibold text-[#636961] uppercase tracking-wider">
                Rebalanced Daily Pace
              </p>
              <p className="font-display text-2xl font-bold text-[#17261C] tabular-nums mt-1">
                {formatCalories(weeklyBudget.todayRebalancedTargetCalories)} kcal
                <span className="text-xs font-normal text-[#636961] ml-1.5">today</span>
              </p>
              <p className="text-xs text-[#636961] mt-1 leading-relaxed tabular-nums">
                {weeklyBudget.todayDailyDeltaFromGoal < 0
                  ? `${formatCalories(Math.abs(weeklyBudget.todayDailyDeltaFromGoal))} kcal/day lower than your ${formatCalories(weeklyBudget.todayGoalCalories)} kcal base goal to balance out earlier surplus this week.`
                  : weeklyBudget.todayDailyDeltaFromGoal > 0
                    ? `+${formatCalories(weeklyBudget.todayDailyDeltaFromGoal)} kcal/day extra flexibility from earlier deficit this week.`
                    : `Right on your ${formatCalories(weeklyBudget.todayGoalCalories)} kcal daily target with no carryover debt.`}
              </p>
            </div>

            {weeklyBudget.futureRebalancedDailyTargetCalories !== null && (
              <div className="pt-2.5 border-t border-[#E7E5DC] flex items-center justify-between gap-2 text-xs tabular-nums">
                <span className="text-[#636961]">
                  Remaining {weeklyBudget.daysRemainingAfterToday} day
                  {weeklyBudget.daysRemainingAfterToday === 1 ? '' : 's'} (from tomorrow):
                </span>
                <span className="font-display font-bold text-[#17261C]">
                  {formatCalories(weeklyBudget.futureRebalancedDailyTargetCalories)} kcal/day
                </span>
              </div>
            )}
          </div>

          {/* Floating Weekly Cheat Day (+100 kcal over maintenance) */}
          <div
            data-testid="cheat-day-card"
            className={`lg:col-span-3 rounded-2xl p-4 flex flex-col justify-between space-y-2.5 border ${
              weeklyBudget.cheatDayUsed
                ? 'bg-[#FAF9F5] border-[#E7E5DC]'
                : 'bg-[#E2EBC8]/55 border-[#c8d89c]'
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-[#636961] uppercase tracking-wider">
                  Weekly Cheat Day
                </p>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
                    weeklyBudget.cheatDayUsed
                      ? 'bg-[#EAE8DE] text-[#636961]'
                      : 'bg-[#17261C] text-[#B5E655]'
                  }`}
                >
                  {weeklyBudget.cheatDayUsed ? 'Used (0/1)' : 'Available (1/1)'}
                </span>
              </div>
              <p className="font-display font-bold text-base text-[#17261C] tabular-nums">
                {weeklyBudget.cheatDayUsed
                  ? `Used on ${weeklyBudget.cheatDayWeekday} (${weeklyBudget.cheatDayDate?.slice(5)})`
                  : `+${weeklyBudget.cheatAllowanceOverMaintenanceKcal} kcal over maintenance`}
              </p>
            </div>

            <p className="text-xs text-[#636961] leading-relaxed tabular-nums">
              {weeklyBudget.cheatDayUsed
                ? `Logged ${formatCalories(weeklyBudget.cheatDayCalories ?? 0)} kcal (+${formatCalories(weeklyBudget.cheatDayOverMaintenanceKcal ?? 0)} kcal above maintenance). Resets next Monday.`
                : `No fixed weekday. Automatically uses up the moment a day hits ${formatCalories(weeklyBudget.todayCheatThresholdCalories)} kcal (maintenance +100 kcal).`}
            </p>
          </div>
        </div>
      </section>

      {/* Top Grid: Calories Bar Chart + Stats / Macro Split / Coach Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          aria-label="Calories trend chart"
          className="lg:col-span-7 bg-white rounded-[28px] p-6 border border-[#E7E5DC]/80 space-y-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#17261C]">
                Daily intake average
              </h2>
              <p className="text-sm text-[#636961] mt-0.5 tabular-nums">
                {metrics.totalDays > 0
                  ? `${formatCalories(metrics.averageCalories)} kcal/day · ${metrics.adherencePct}% adherence`
                  : 'No meals logged in this timeframe yet'}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#636961] tabular-nums shrink-0">
              <span className="w-4 border-t-2 border-dashed border-[#9BA89E]" />
              <span>Goal {formatCalories(baseTargets.baseCalories)}</span>
            </div>
          </div>

          {activeDetail && (
            <div
              data-testid="calorie-chart-readout"
              className="rounded-2xl bg-[#FAF9F5] border border-[#E7E5DC] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums"
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#B5E655] ring-2 ring-[#17261C]" />
                <span className="font-display font-bold text-[#17261C]">
                  {activeDetail.fullDateLabel}
                </span>
                {activeDetail.isEstimated && (
                  <span className="px-2 py-0.5 rounded-full bg-[#EAE8DE] text-[#636961] text-[11px] font-semibold">
                    Estimated avg
                  </span>
                )}
                {activeDetail.wentToGym && (
                  <span className="px-2 py-0.5 rounded-full bg-[#E2EBC8] text-[#235432] text-[11px] font-semibold">
                    Gym +{activeDetail.burnedCalories} kcal
                  </span>
                )}
              </div>
              <div className="text-[#636961] font-medium">
                <span className="font-display font-bold text-[#17261C]">
                  {activeDetail.isEstimated ? '~' : ''}
                  {formatCalories(activeDetail.totalCalories)} kcal
                </span>{' '}
                / {formatCalories(activeDetail.targetCalories)} goal
              </div>
            </div>
          )}

          <div className="relative pt-3">
            <div className="relative h-44 flex items-end justify-between gap-2.5 sm:gap-4 px-1">
              {/* Dashed Goal Reference Line */}
              <div
                style={{ bottom: `${goalLineBottomPct}%` }}
                className="absolute left-0 right-0 border-t border-dashed border-[#C7C4B8] pointer-events-none z-0"
              />

              {/* Smooth Trend Spline Overlay */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible"
                aria-hidden="true"
              >
                <path
                  d={buildSmoothSplinePath(caloriePlotCoords)}
                  fill="none"
                  stroke="#92B854"
                  strokeWidth="1.6"
                  vectorEffect="non-scaling-stroke"
                  strokeLinecap="round"
                  opacity="0.75"
                />
              </svg>

              {/* Smoothly Gliding Active Tracking Dot */}
              <div
                aria-hidden="true"
                style={{
                  left: `${activeCalCoord.x}%`,
                  top: `${activeCalCoord.y}%`,
                  transition:
                    'left 400ms cubic-bezier(0.22, 1, 0.36, 1), top 400ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none"
              >
                <span className="block w-3.5 h-3.5 rounded-full bg-[#B5E655] border-2 border-[#17261C] shadow-sm" />
              </div>

              {chartData.map((day, idx) => {
                const isLast = idx === chartData.length - 1;
                const isOverGoal = day.totalCalories > Math.round(day.targetCalories * 1.05);
                const heightPct =
                  day.totalCalories > 0
                    ? Math.max(8, Math.min(92, Math.round((day.totalCalories / maxCalorie) * 100)))
                    : 4;

                let barColor = day.totalCalories === 0 ? 'bg-[#EAE8DE]' : 'bg-[#17261C]';
                if (isLast && day.totalCalories > 0) {
                  barColor = 'bg-[#B5E655]';
                } else if (isOverGoal) {
                  barColor = 'bg-[#D95F3B]';
                }

                const isSelected = activeCalIdx === idx;

                return (
                  <button
                    key={day.key}
                    type="button"
                    onClick={() => setSelectedBarIdx(idx)}
                    aria-label={`${day.fullDateLabel}: ${day.totalCalories} kcal`}
                    className="relative z-20 flex-1 h-full flex items-end justify-center group cursor-pointer focus:outline-none"
                  >
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-[44px] rounded-xl transition-all duration-300 ${barColor} ${
                        isSelected ? 'ring-2 ring-offset-2 ring-[#17261C]' : 'group-hover:opacity-85'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2.5 sm:gap-4 px-1 pt-2">
              {chartData.map((day, idx) => {
                const isSelected = activeCalIdx === idx;
                return (
                  <button
                    key={`${day.key}-lbl`}
                    type="button"
                    onClick={() => setSelectedBarIdx(idx)}
                    className={`flex-1 text-center text-xs font-medium tabular-nums cursor-pointer ${
                      isSelected ? 'text-[#17261C] font-bold' : 'text-[#636961]'
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <div className="lg:col-span-5 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-[#E7E5DC]/80">
              <p className="text-xs text-[#636961]">Adherence</p>
              <p className="font-display text-lg font-bold text-[#17261C] tabular-nums mt-1.5 leading-snug">
                {metrics.totalDays > 0 ? `${metrics.adherencePct}%` : '—'}
              </p>
              <p className="text-[11px] text-[#636961] tabular-nums">
                {metrics.onGoalDays}/{metrics.totalDays} days
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-[#E7E5DC]/80">
              <p className="text-xs text-[#636961]">Protein</p>
              <p className="font-display text-lg font-bold text-[#17261C] tabular-nums mt-1.5 leading-snug">
                {metrics.averageProtein}g avg
              </p>
              <p className="text-[11px] text-[#636961] tabular-nums">
                Goal {baseTargets.protein}g
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setWeightInput(String(todayLog?.weightKg ?? profile.currentWeightKg));
                setWeightModalDate(todayKey);
              }}
              className="bg-white hover:bg-[#FAF9F5] rounded-2xl p-4 border border-[#E7E5DC]/80 text-left transition-colors cursor-pointer"
            >
              <p className="text-xs text-[#636961]">Weight</p>
              <p className="font-display text-lg font-bold text-[#17261C] tabular-nums mt-1.5 leading-snug">
                {profile.currentWeightKg} kg
              </p>
              <p className="text-[11px] text-[#235432] font-medium">BMI {baseTargets.bmi}</p>
            </button>
          </div>

          <section
            aria-label="Macro split"
            className="bg-white rounded-[24px] p-5 border border-[#E7E5DC]/80 space-y-3.5"
          >
            <h2 className="font-display text-base font-bold text-[#17261C]">Macro split</h2>
            <div className="flex items-center gap-1.5 h-3.5 w-full bg-[#EAE8DE] rounded-full overflow-hidden">
              {metrics.totalDays > 0 && (
                <>
                  <div
                    style={{ width: `${metrics.macroSplit.proteinPct}%` }}
                    className="h-full bg-[#D95F3B]"
                  />
                  <div
                    style={{ width: `${metrics.macroSplit.carbsPct}%` }}
                    className="h-full bg-[#2D6E96]"
                  />
                  <div
                    style={{ width: `${metrics.macroSplit.fatPct}%` }}
                    className="h-full bg-[#D19D26]"
                  />
                </>
              )}
            </div>
            <div className="flex items-center justify-between text-xs text-[#636961] tabular-nums">
              <span>Protein {metrics.macroSplit.proteinPct}%</span>
              <span>Carbs {metrics.macroSplit.carbsPct}%</span>
              <span>Fat {metrics.macroSplit.fatPct}%</span>
            </div>
          </section>

          <section
            aria-label={`${coachDef.name} insight`}
            className="bg-[#17261C] text-white rounded-[26px] p-6 space-y-3"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[#B5E655]">
                <Sparkles className="w-4 h-4" />
                <h2 className="font-display text-sm font-semibold">{coachDef.name}</h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  onAskCoach(
                    'Review my weekly calorie budget, cheat day status, weekly weight average, gym sessions, and biomarker reserves. What should I adjust next?'
                  )
                }
                className="text-sm font-semibold text-[#B5E655] hover:underline cursor-pointer"
              >
                Ask {coachDef.name.split(' ')[0]}
              </button>
            </div>
            <p className="text-sm text-[#EAE8DE] leading-relaxed">
              {metrics.totalDays > 0
                ? `You stayed on target for ${metrics.onGoalDays} of ${metrics.totalDays} logged days with ${metrics.averageProtein}g daily protein, ${metrics.gymDaysCount} gym session${metrics.gymDaysCount === 1 ? '' : 's'}, and your weekly cheat day is ${weeklyBudget.cheatDayUsed ? `used (${weeklyBudget.cheatDayWeekday})` : 'still available'}.`
                : 'Log your first meal, supplement, or gym session today to unlock personalized longevity and biomarker insights.'}
            </p>
          </section>
        </div>
      </div>

      {/* Smooth Weekly Weight Progress Chart */}
      <section
        aria-label="Weekly weight progress chart"
        className="bg-white rounded-[28px] p-6 border border-[#E7E5DC]/80 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold text-[#636961] uppercase tracking-wider">
              Body Mass Trajectory
            </p>
            <h2 className="font-display text-xl font-bold text-[#17261C] mt-0.5">
              Weekly Weight Progress
            </h2>
            <p className="text-xs text-[#636961] mt-0.5 tabular-nums">
              {(() => {
                const loggedCount = weightProgress.dailyPoints.filter((p) => !p.isInterpolated).length;
                const avgFilledCount = weightProgress.dailyPoints.filter((p) => p.isInterpolated).length;
                return loggedCount > 0
                  ? `${loggedCount} logged weigh-in${loggedCount === 1 ? '' : 's'}${avgFilledCount > 0 ? ` + ${avgFilledCount} averaged` : ''} · ${weightProgress.avgWeeklyChangeKg !== null ? `Avg pace ${weightProgress.avgWeeklyChangeKg > 0 ? '+' : ''}${weightProgress.avgWeeklyChangeKg} kg/wk · ` : ''}Total shift ${weightProgress.totalDeltaKg > 0 ? '+' : ''}${weightProgress.totalDeltaKg} kg · Target ${profile.goalWeightKg} kg`
                  : `Current ${profile.currentWeightKg} kg · Goal ${profile.goalWeightKg} kg — tap Log weight to build your weekly curve`;
              })()}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="grid grid-cols-2 bg-[#EAE8DE] p-1 rounded-full">
              <button
                type="button"
                onClick={() => {
                  setWeightMode('weekly');
                  setSelectedWeightIdx(null);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                  weightMode === 'weekly' ? 'bg-[#17261C] text-white' : 'text-[#636961]'
                }`}
              >
                Weekly
              </button>
              <button
                type="button"
                onClick={() => {
                  setWeightMode('daily');
                  setSelectedWeightIdx(null);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                  weightMode === 'daily' ? 'bg-[#17261C] text-white' : 'text-[#636961]'
                }`}
              >
                Daily
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setWeightInput(String(todayLog?.weightKg ?? profile.currentWeightKg));
                setWeightModalDate(todayKey);
              }}
              className="px-3.5 py-2 rounded-full bg-[#17261C] hover:bg-[#223629] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Scale className="w-3.5 h-3.5 text-[#B5E655]" />
              <span>Log weight</span>
            </button>
          </div>
        </div>

        {activeWeightPoint && (
          <div
            data-testid="weight-chart-readout"
            className="rounded-2xl bg-[#FAF9F5] border border-[#E7E5DC] px-4 py-3 flex flex-wrap items-center justify-between gap-3 tabular-nums"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold text-[#636961]">{activeWeightPoint.fullLabel}</p>
                {activeWeightPoint.isInterpolated && (
                  <span className="px-2 py-0.5 rounded-full bg-[#EAE8DE] text-[#636961] text-[10px] font-semibold">
                    Averaged gap day
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-2xl font-bold text-[#17261C]">
                  {weightMode === 'weekly' ? 'Avg ' : ''}
                  {activeWeightPoint.weightKg} kg
                </span>
                {activeWeightPoint.deltaFromPrevKg !== null && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      activeWeightPoint.deltaFromPrevKg <= 0
                        ? 'text-[#235432]'
                        : 'text-[#D95F3B]'
                    }`}
                  >
                    {activeWeightPoint.deltaFromPrevKg <= 0 ? (
                      <TrendingDown className="w-3.5 h-3.5" />
                    ) : (
                      <TrendingUp className="w-3.5 h-3.5" />
                    )}
                    {activeWeightPoint.deltaFromPrevKg > 0 ? '+' : ''}
                    {activeWeightPoint.deltaFromPrevKg} kg vs prior{' '}
                    {weightMode === 'weekly' ? 'week avg' : 'day'}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs text-[#636961]">
              {weightMode === 'weekly' &&
                (activeWeightPoint.entriesCount > 0 || (activeWeightPoint.interpolatedCount ?? 0) > 0) && (
                  <span>
                    Range {activeWeightPoint.minWeightKg}-{activeWeightPoint.maxWeightKg} kg (
                    {activeWeightPoint.entriesCount} log{activeWeightPoint.entriesCount === 1 ? '' : 's'}
                    {(activeWeightPoint.interpolatedCount ?? 0) > 0
                      ? ` + ${activeWeightPoint.interpolatedCount} avg`
                      : ''}
                    )
                  </span>
                )}
              <span className="px-3 py-1 rounded-full bg-[#E2EBC8] text-[#17261C] font-semibold">
                {Math.abs(activeWeightPoint.deltaFromGoalKg) < 0.05
                  ? 'At goal weight'
                  : `${activeWeightPoint.deltaFromGoalKg > 0 ? '+' : ''}${activeWeightPoint.deltaFromGoalKg} kg from goal`}
              </span>
            </div>
          </div>
        )}

        <div className="relative h-56 w-full select-none pt-2">
          {/* Y-Axis Labels */}
          <div className="absolute left-0 top-3 bottom-9 flex flex-col justify-between text-[10px] font-medium text-[#636961] tabular-nums pointer-events-none z-10">
            <span>{weightPlot.maxW.toFixed(1)} kg</span>
            <span>Goal {profile.goalWeightKg} kg</span>
            <span>{weightPlot.minW.toFixed(1)} kg</span>
          </div>

          <div className="relative h-44 ml-12 sm:ml-14">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="w-full h-full overflow-visible"
              aria-label="Smooth weight progress line"
            >
              <defs>
                <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#B5E655" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#B5E655" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Horizontal Goal Line */}
              <line
                x1="2"
                x2="98"
                y1={weightPlot.goalY}
                y2={weightPlot.goalY}
                stroke="#C7C4B8"
                strokeWidth="1.2"
                strokeDasharray="4 4"
                vectorEffect="non-scaling-stroke"
              />

              {weightPlot.coords.length >= 2 && (
                <path
                  d={buildSmoothAreaPath(weightPlot.coords, 94)}
                  fill="url(#weightAreaGrad)"
                />
              )}

              {weightPlot.coords.length >= 2 && (
                <path
                  d={buildSmoothSplinePath(weightPlot.coords)}
                  fill="none"
                  stroke="#17261C"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              )}
            </svg>

            {/* Static clickable point nodes + hit targets */}
            {activeWeightSeries.map((pt, idx) => {
              const coord = weightPlot.coords[idx];
              if (!coord) return null;
              const isSelected = activeWeightIdx === idx;
              return (
                <button
                  key={pt.key}
                  type="button"
                  onClick={() => setSelectedWeightIdx(idx)}
                  aria-label={`${pt.fullLabel}: ${pt.weightKg} kg`}
                  style={{ left: `${coord.x}%`, top: `${coord.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center cursor-pointer z-20 focus:outline-none group"
                >
                  <span
                    className={`rounded-full transition-transform duration-200 ${
                      isSelected
                        ? 'w-2 h-2 bg-transparent'
                        : pt.isInterpolated
                          ? 'w-2.5 h-2.5 bg-[#F4F3EC] border border-dashed border-[#636961] group-hover:scale-125'
                          : 'w-2.5 h-2.5 bg-white border-2 border-[#17261C] group-hover:scale-125'
                    }`}
                  />
                </button>
              );
            })}

            {/* Smoothly Gliding Indicator Dot */}
            <div
              aria-hidden="true"
              style={{
                left: `${activeWeightCoord.x}%`,
                top: `${activeWeightCoord.y}%`,
                transition:
                  'left 420ms cubic-bezier(0.22, 1, 0.36, 1), top 420ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none"
            >
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#B5E655]/35">
                <span className="w-3.5 h-3.5 rounded-full bg-[#B5E655] border-2 border-[#17261C] shadow-sm" />
              </span>
            </div>

            {/* X-Axis Labels aligned to coords */}
            <div className="relative h-7 mt-1">
              {activeWeightSeries.map((pt, idx) => {
                const coord = weightPlot.coords[idx];
                if (!coord) return null;
                if (activeWeightSeries.length > 8 && idx % 2 === 1 && idx !== activeWeightSeries.length - 1) {
                  return null;
                }
                const isSelected = activeWeightIdx === idx;
                return (
                  <button
                    key={`${pt.key}-axis`}
                    type="button"
                    onClick={() => setSelectedWeightIdx(idx)}
                    style={{ left: `${coord.x}%` }}
                    className={`absolute -translate-x-1/2 top-1 text-[11px] tabular-nums whitespace-nowrap cursor-pointer ${
                      isSelected ? 'font-bold text-[#17261C]' : 'text-[#636961]'
                    }`}
                  >
                    {pt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {weightProgress.dailyPoints.length > 0 && (
          <div className="pt-3 border-t border-[#E7E5DC] space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#636961] uppercase tracking-wider text-[11px]">
                Weekly Average Breakdown
              </span>
              {weightProgress.avgWeeklyChangeKg !== null && (
                <span
                  className={`font-semibold tabular-nums ${
                    weightProgress.avgWeeklyChangeKg <= 0 ? 'text-[#235432]' : 'text-[#D95F3B]'
                  }`}
                >
                  Mean weekly change: {weightProgress.avgWeeklyChangeKg > 0 ? '+' : ''}
                  {weightProgress.avgWeeklyChangeKg} kg/wk
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {weightProgress.weeklyPoints
                .slice(-4)
                .reverse()
                .map((wk) => (
                  <div
                    key={wk.key}
                    className={`rounded-2xl p-3 border tabular-nums ${
                      wk.isCurrentPoint
                        ? 'bg-[#FAF9F5] border-[#17261C]/30'
                        : 'bg-[#FAF9F5] border-[#E7E5DC]'
                    }`}
                  >
                    <p className="text-[11px] font-semibold text-[#636961] truncate">
                      {wk.fullLabel}
                    </p>
                    <div className="flex items-baseline justify-between gap-2 mt-1">
                      <span className="font-display text-lg font-bold text-[#17261C]">
                        {wk.weightKg} kg
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          wk.deltaFromPrevKg === null
                            ? 'text-[#636961]'
                            : wk.deltaFromPrevKg <= 0
                              ? 'text-[#235432]'
                              : 'text-[#D95F3B]'
                        }`}
                      >
                        {wk.deltaFromPrevKg === null
                          ? 'Baseline wk'
                          : `${wk.deltaFromPrevKg > 0 ? '+' : ''}${wk.deltaFromPrevKg} kg`}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#636961] mt-0.5">
                      {wk.entriesCount} log{wk.entriesCount === 1 ? '' : 's'}
                      {(wk.interpolatedCount ?? 0) > 0 ? ` + ${wk.interpolatedCount} avg` : ''} ·{' '}
                      {wk.entriesCount + (wk.interpolatedCount ?? 0) > 1
                        ? `${wk.minWeightKg}–${wk.maxWeightKg} kg`
                        : 'Single check-in'}
                    </p>
                  </div>
                ))}
            </div>
          </div>
        )}
      </section>

      {/* Interactive Calendar & Day Inspector */}
      <section
        aria-label="Daily history calendar"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        <div className="lg:col-span-6 bg-white rounded-[28px] p-6 border border-[#E7E5DC]/80 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#17261C]">
                {formatMonthTitle(calendarYear, calendarMonth)}
              </h2>
              <p className="text-xs text-[#636961] mt-0.5">
                Select any date to view gym status, weight, supplements, and meals
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="w-9 h-9 rounded-full bg-[#F4F3EC] hover:bg-[#EAE8DE] text-[#17261C] flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="w-9 h-9 rounded-full bg-[#F4F3EC] hover:bg-[#EAE8DE] text-[#17261C] flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAY_HEADERS.map((wd) => (
              <span key={wd} className="text-[11px] font-semibold text-[#636961] py-1">
                {wd}
              </span>
            ))}

            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="h-12" />;
              }
              const log = dayMap.get(cell.dateKey);
              const isSelected = selectedDateKey === cell.dateKey;
              const isToday = todayKey === cell.dateKey;
              const hasMeals = (log?.meals.length ?? 0) > 0;
              const wentGym = log?.wentToGym ?? false;
              const hasWeight = log?.weightKg !== null && log?.weightKg !== undefined;
              const hasSupps = (log?.supplements?.length ?? 0) > 0;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  aria-label={`Inspect ${cell.dateKey}`}
                  className={`h-12 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer relative ${
                    isSelected
                      ? 'bg-[#17261C] text-white'
                      : isToday
                        ? 'bg-[#E2EBC8] text-[#17261C] font-semibold'
                        : 'bg-[#FAF9F5] hover:bg-[#EAE8DE] text-[#17261C]'
                  }`}
                >
                  <span className="text-xs font-semibold tabular-nums leading-none">
                    {cell.dayNum}
                  </span>
                  <div className="flex items-center gap-1 h-1.5">
                    {hasMeals && (
                      <span
                        title="Meals logged"
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-[#B5E655]' : 'bg-[#17261C]'
                        }`}
                      />
                    )}
                    {wentGym && (
                      <span
                        title="Gym session"
                        className="w-1.5 h-1.5 rounded-full bg-[#2F7D4A]"
                      />
                    )}
                    {hasWeight && (
                      <span
                        title="Weight logged"
                        className="w-1.5 h-1.5 rounded-full bg-[#D19D26]"
                      />
                    )}
                    {hasSupps && (
                      <span
                        title="Supplements logged"
                        className="w-1.5 h-1.5 rounded-full bg-[#2D6E96]"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#E7E5DC] text-[11px] text-[#636961]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#17261C]" /> Meals
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#2F7D4A]" /> Gym
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#D19D26]" /> Weight
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#2D6E96]" /> Supplements
            </span>
          </div>
        </div>

        {/* Selected Day Inspection Panel */}
        <div
          aria-label="Selected day details"
          className="lg:col-span-6 bg-white rounded-[28px] p-6 border border-[#E7E5DC]/80 space-y-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#636961] uppercase tracking-wider">
                Day Breakdown
              </p>
              <h3 className="font-display text-lg font-bold text-[#17261C] mt-0.5">
                {formatReadableDate(selectedDateKey)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setWeightInput(String(selectedDayLog?.weightKg ?? profile.currentWeightKg));
                setWeightModalDate(selectedDateKey);
              }}
              className="px-3.5 py-1.5 rounded-full bg-[#F4F3EC] hover:bg-[#EAE8DE] text-xs font-semibold text-[#17261C] cursor-pointer inline-flex items-center gap-1.5"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>{selectedDayLog?.weightKg ? `${selectedDayLog.weightKg} kg` : 'Log weight'}</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div
              className={`rounded-2xl p-3 border ${
                selectedDayLog?.wentToGym
                  ? 'bg-[#E2EBC8] border-[#c8d89c]'
                  : 'bg-[#FAF9F5] border-[#E7E5DC]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] text-[#636961]">
                <span>Gym</span>
                <Dumbbell className="w-3.5 h-3.5 text-[#17261C]" />
              </div>
              <p className="font-display font-bold text-sm text-[#17261C] mt-1">
                {selectedDayLog?.wentToGym
                  ? selectedDayLog.workoutType || 'Trained'
                  : 'Rest day'}
              </p>
              {selectedDayLog?.wentToGym && (
                <p className="text-[11px] text-[#235432] tabular-nums">
                  +{selectedDayLog.workoutCaloriesBurned} kcal
                </p>
              )}
            </div>

            <div className="rounded-2xl p-3 bg-[#FAF9F5] border border-[#E7E5DC]">
              <p className="text-[11px] text-[#636961]">Weight</p>
              <p className="font-display font-bold text-sm text-[#17261C] mt-1 tabular-nums">
                {selectedDayLog?.weightKg !== null && selectedDayLog?.weightKg !== undefined
                  ? `${selectedDayLog.weightKg} kg`
                  : 'Not logged'}
              </p>
            </div>

            <div className="rounded-2xl p-3 bg-[#FAF9F5] border border-[#E7E5DC]">
              <p className="text-[11px] text-[#636961]">Hydration</p>
              <p className="font-display font-bold text-sm text-[#17261C] mt-1 tabular-nums">
                {selectedDayLog ? `${selectedDayLog.waterLiters} L` : '0 L'}
              </p>
            </div>
          </div>

          <div className="bg-[#F4F3EC] rounded-2xl p-4 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#636961]">Total Intake</span>
                {selectedDayLog?.confirmedFasting && (
                  <span className="px-2 py-0.5 rounded-full bg-[#E2EBC8] text-[#235432] text-[10px] font-semibold">
                    Confirmed 0 kcal fast
                  </span>
                )}
                {!selectedDayLog?.confirmedFasting && selectedDayWeeklySummary?.isEstimated && (
                  <span className="px-2 py-0.5 rounded-full bg-[#EAE8DE] text-[#636961] text-[10px] font-semibold">
                    Est. avg ~{formatCalories(selectedDayWeeklySummary.consumedCalories)} kcal
                  </span>
                )}
              </div>
              <span className="font-display text-lg font-bold text-[#17261C] tabular-nums">
                {formatCalories(selectedDayLog?.totalCalories ?? 0)} /{' '}
                {formatCalories(selectedDayTargets.effectiveCalories)} kcal
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#636961] tabular-nums">
              <span>Protein {selectedDayLog?.totalProtein ?? 0}g</span>
              <span>Carbs {selectedDayLog?.totalCarbs ?? 0}g</span>
              <span>Fat {selectedDayLog?.totalFat ?? 0}g</span>
              <span>Fiber {selectedDayLog?.totalFiber ?? 0}g</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-semibold text-[#636961] uppercase tracking-wider">
                Foods Logged
              </h4>
              <button
                type="button"
                onClick={() => onOpenDiaryForDate(selectedDateKey)}
                aria-label={`Edit logged foods for ${selectedDateKey}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#235432] hover:underline cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                <span>{selectedDayLog && selectedDayLog.meals.length > 0 ? 'Edit items' : 'Manage meals'}</span>
              </button>
            </div>
            {!selectedDayLog || selectedDayLog.meals.length === 0 ? (
              <p className="text-sm text-[#636961] py-2">
                {selectedDayLog?.confirmedFasting
                  ? `Confirmed fasting day (0 kcal) for ${selectedDateKey}.`
                  : selectedDayWeeklySummary?.isEstimated
                    ? `No meals logged for ${selectedDateKey} — counted as ~${formatCalories(selectedDayWeeklySummary.consumedCalories)} kcal using your weekly average.`
                    : `No foods logged for ${selectedDateKey}.`}
              </p>
            ) : (
              <div className="divide-y divide-[#E7E5DC] max-h-60 overflow-y-auto pr-1">
                {selectedDayLog.meals.map((meal) => (
                  <div key={meal.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#235432] uppercase">
                        {meal.slot}
                      </p>
                      <p className="font-medium text-sm text-[#17261C] truncate">{meal.title}</p>
                      <p className="text-xs text-[#636961] tabular-nums">
                        P {meal.totalProtein}g · C {meal.totalCarbs}g · F {meal.totalFat}g
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-display font-bold text-sm text-[#17261C] tabular-nums">
                        {formatCalories(meal.totalCalories)} kcal
                      </span>
                      <button
                        type="button"
                        disabled={busyMealId === meal.id}
                        onClick={async () => {
                          setBusyMealId(meal.id);
                          try {
                            await onDeleteMeal(meal.id, selectedDateKey);
                          } finally {
                            setBusyMealId(null);
                          }
                        }}
                        aria-label={`Delete ${meal.title} from ${selectedDateKey}`}
                        className="p-1.5 rounded-full text-[#8E938B] hover:text-[#8F3318] hover:bg-[#D95F3B]/10 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedDayLog?.supplements && selectedDayLog.supplements.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#E7E5DC]">
              <h4 className="text-xs font-semibold text-[#636961] uppercase tracking-wider flex items-center gap-1.5">
                <Pill className="w-3.5 h-3.5 text-[#235432]" />
                <span>Supplements Logged</span>
              </h4>
              <div className="space-y-1.5">
                {selectedDayLog.supplements.map((sup) => (
                  <div key={sup.id} className="text-xs text-[#17261C] flex items-center justify-between gap-2">
                    <span className="font-semibold">{sup.name}</span>
                    <span className="text-[#636961] tabular-nums truncate">
                      {sup.nutrients
                        .map(
                          (n) =>
                            `${NUTRIENT_DEF_MAP[n.nutrient]?.shortLabel ?? n.nutrient} ${n.amount}${n.unit}`
                        )
                        .join(' · ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Complete Biomarkers Section (All 13 Vitamins + 13 Minerals + Fiber + Added Sugar) */}
      <section
        aria-label="Complete essential biomarkers"
        className="bg-white rounded-[28px] p-6 border border-[#E7E5DC]/80 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold text-[#636961] uppercase tracking-wider">
              Biomarkers · Age {profile.age} · BMI {baseTargets.bmi} ·{' '}
              {todayLog?.wentToGym ? 'Training day' : 'Baseline'}
            </p>
            <h2 className="font-display text-xl font-bold text-[#17261C] mt-0.5">
              Essential Vitamins, Minerals, Fiber &amp; Sugar
            </h2>
            <p className="text-xs text-[#636961] mt-0.5">
              Fat-soluble &amp; hepatic reserves (Vitamins A, D, E, K, B12) carry forward across days and decay only by daily physiological usage.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#EAE8DE] p-1 rounded-full shrink-0">
            {(
              [
                { id: 'all', label: 'All (28)' },
                { id: 'vitamin', label: 'Vitamins (13)' },
                { id: 'mineral', label: 'Minerals (13)' },
                { id: 'structural', label: 'Fiber & Sugar' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBiomarkerFilter(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  biomarkerFilter === tab.id
                    ? 'bg-[#17261C] text-white'
                    : 'text-[#636961] hover:text-[#17261C]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredBiomarkers.map((status) => {
            const { definition } = status;
            const barPct = Math.min(100, status.pct);
            const isOverCeiling = Boolean(definition.isUpperLimit && status.pct > 100);
            const isStored = definition.retention === 'stored';

            let barColor = 'bg-[#17261C]';
            if (isOverCeiling) {
              barColor = 'bg-[#D95F3B]';
            } else if (definition.isUpperLimit) {
              barColor = 'bg-[#92B854]';
            } else if (status.pct >= 100) {
              barColor = 'bg-[#2F7D4A]';
            } else if (definition.category === 'mineral') {
              barColor = 'bg-[#2D6E96]';
            }

            return (
              <button
                key={status.key}
                type="button"
                onClick={() => setSelectedNutrientKey(status.key)}
                aria-label={`Inspect ${definition.label} details`}
                className="w-full text-left rounded-2xl bg-[#FAF9F5] hover:bg-[#F1EFE6] border border-[#E7E5DC] p-4 space-y-2 transition-colors cursor-pointer group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display font-bold text-sm text-[#17261C] group-hover:underline">
                        {definition.label}
                      </span>
                      {isStored && (
                        <span className="px-2 py-0.5 rounded-full bg-[#E2EBC8] text-[#17261C] text-[10px] font-semibold">
                          Retained
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#636961] mt-0.5">
                      {isStored && (status.carriedInPool > 0 || status.daysReserveLeft > 0)
                        ? `Today +${formatNutrientValue(status.todayIntake)} · Reserve +${formatNutrientValue(status.carriedInPool)} (${status.daysReserveLeft}d left)`
                        : definition.retentionNote}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-xs font-semibold text-[#17261C] tabular-nums text-right">
                      {formatNutrientValue(status.effectiveAvailable)} /{' '}
                      <span className="text-[#636961] font-normal">
                        {definition.isUpperLimit ? '<' : ''}
                        {formatNutrientValue(status.target)} {definition.unit}
                      </span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#8E938B] group-hover:text-[#17261C] transition-colors" />
                  </div>
                </div>

                <div className="w-full h-2 bg-[#EAE8DE] rounded-full overflow-hidden">
                  <div
                    style={{ width: `${barPct}%` }}
                    className={`h-full rounded-full ${barColor} transition-all duration-300`}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom Grid: Intelligence & Patterns + Export */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          aria-label="Intelligence and patterns"
          className="lg:col-span-8 space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#17261C]">
              Intelligence &amp; Patterns
            </h2>
            <span className="text-xs font-semibold text-[#636961] tabular-nums">
              {patterns.length} Detected
            </span>
          </div>

          {patterns.length === 0 ? (
            <div className="bg-white rounded-[24px] p-6 border border-[#E7E5DC]/80">
              <p className="text-sm text-[#636961]">
                Patterns appear automatically once you log meals and daily training sessions.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {patterns.map((p) => (
                <div
                  key={p.label}
                  className="bg-white rounded-[24px] p-5 border border-[#E7E5DC]/80 space-y-2"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-semibold text-[#D95F3B] tracking-wider uppercase">
                      {p.label}
                    </span>
                    <span className="text-xs font-semibold text-[#235432] bg-[#E2EBC8] px-3 py-1 rounded-full tabular-nums">
                      {p.metric}
                    </span>
                  </div>
                  <p className="font-display font-bold text-base text-[#17261C]">{p.title}</p>
                  <p className="text-sm text-[#636961] leading-relaxed">{p.detail}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="lg:col-span-4 space-y-4">
          <button
            type="button"
            onClick={handleDownloadSummary}
            className="w-full bg-white hover:bg-[#FAF9F5] border border-[#E7E5DC] rounded-[24px] p-5 flex items-center justify-center gap-3 text-sm font-semibold text-[#17261C] transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#235432]" />
            <span>Download Full Report</span>
          </button>
        </div>
      </div>

      {/* Full-Screen Weight Check-in Overlay */}
      {weightModalDate && (
        <div
          className="fixed inset-0 z-50 bg-[#F4F3EC] flex flex-col overflow-y-auto pb-safe-footer"
          role="dialog"
          aria-modal="true"
          aria-label="Log weight"
        >
          <div className="flex items-center justify-between px-6 pb-5 pt-safe-header bg-white border-b border-[#E7E5DC]">
            <div>
              <h3 className="font-display text-xl font-bold text-[#17261C]">Log Weight</h3>
              <p className="text-xs text-[#636961] mt-0.5">{formatReadableDate(weightModalDate)}</p>
            </div>
            <button
              type="button"
              onClick={() => setWeightModalDate(null)}
              aria-label="Close weight modal"
              className="w-10 h-10 rounded-full bg-[#F4F3EC] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSaveWeight} className="max-w-md w-full mx-auto p-6 space-y-5">
            <div>
              <label
                htmlFor="insights-weight-input"
                className="block text-xs font-semibold text-[#636961] mb-1.5"
              >
                Weight (kg)
              </label>
              <input
                id="insights-weight-input"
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
              disabled={isSavingWeight}
              className="w-full py-3.5 rounded-full bg-[#17261C] text-white font-semibold text-sm hover:bg-[#223629] transition-colors cursor-pointer"
            >
              {isSavingWeight ? 'Saving...' : 'Save check-in'}
            </button>
          </form>
        </div>
      )}

      {/* Full-Screen Biomarker / Vitamin Detail Page */}
      <NutrientDetailModal
        status={selectedNutrientStatus}
        todayLog={todayLog}
        coachName={coachDef.name}
        onClose={() => setSelectedNutrientKey(null)}
        onAskCoach={(prompt) => onAskCoach(prompt)}
      />
    </div>
  );
}
