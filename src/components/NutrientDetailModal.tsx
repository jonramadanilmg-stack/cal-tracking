import React, { useMemo } from 'react';
import { ArrowLeft, CheckCircle2, Flame, Leaf, Pill, Sparkles, Utensils } from 'lucide-react';
import type { DayLog } from '../types/nutrition';
import {
  NUTRIENT_EDUCATION_MAP,
  computeNutrientContributions,
  formatNutrientValue,
  type NutrientStatus,
} from '../utils/nutrition';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

interface NutrientDetailModalProps {
  status: NutrientStatus | null;
  todayLog: DayLog | null | undefined;
  coachName?: string;
  onClose: () => void;
  onAskCoach: (prompt: string) => void;
}

export function NutrientDetailModal({
  status,
  todayLog,
  coachName = 'your coach',
  onClose,
  onAskCoach,
}: NutrientDetailModalProps) {
  useBodyScrollLock(status !== null);

  const contributions = useMemo(() => {
    if (!status) return [];
    return computeNutrientContributions(status.key, todayLog, status.target);
  }, [status, todayLog]);

  if (!status) return null;

  const { definition } = status;
  const education = NUTRIENT_EDUCATION_MAP[status.key];
  const isStored = definition.retention === 'stored';
  const isOverLimit = Boolean(definition.isUpperLimit && status.pct > 100);
  const cappedPct = Math.min(100, Math.max(0, status.pct));

  const categoryLabel =
    definition.category === 'vitamin'
      ? 'Essential Vitamin'
      : definition.category === 'mineral'
        ? 'Essential Mineral'
        : 'Structural Nutrient';

  const remainingNeeded = Math.max(0, status.target - status.effectiveAvailable);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F4F3EC] flex flex-col overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${definition.label} biomarker details`}
    >
      {/* Top Sticky App Bar */}
      <header className="sticky top-0 z-10 bg-white/95 backdrop-blur-md border-b border-[#E7E5DC] px-4 sm:px-6 pb-4 pt-safe-header">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Insights"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#F4F3EC] hover:bg-[#EAE8DE] text-xs font-semibold text-[#17261C] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Insights</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-[#F4F3EC] border border-[#E7E5DC] text-[11px] font-semibold text-[#636961]">
              {categoryLabel}
            </span>
            {isStored && (
              <span className="px-2.5 py-1 rounded-full bg-[#E2EBC8] text-[11px] font-semibold text-[#235432]">
                Stored reserve
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-6 space-y-5 pb-[calc(3rem+env(safe-area-inset-bottom,0px))]">
        {/* Hero Status Card */}
        <section className="bg-[#17261C] text-white rounded-[28px] p-6 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#B5E655] uppercase tracking-wider">
                {definition.retentionNote}
              </p>
              <h1 className="font-display text-3xl font-bold text-white mt-1">
                {definition.label}
              </h1>
            </div>

            <div className="sm:text-right tabular-nums">
              <p className="text-xs text-[#9BA89E]">
                {definition.isUpperLimit ? 'Consumed vs ceiling' : 'Active today vs daily need'}
              </p>
              <p className="font-display text-3xl font-bold text-white mt-0.5">
                {formatNutrientValue(status.effectiveAvailable)}{' '}
                <span className="text-base font-normal text-[#C7D0C8]">
                  / {definition.isUpperLimit ? '<' : ''}
                  {formatNutrientValue(status.target)} {definition.unit}
                </span>
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="w-full h-3 bg-[#2A3B30] rounded-full overflow-hidden">
              <div
                style={{ width: `${cappedPct}%` }}
                className={`h-full rounded-full transition-all duration-500 ${
                  isOverLimit ? 'bg-[#D95F3B]' : 'bg-[#B5E655]'
                }`}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#C7D0C8] tabular-nums">
              <span>{status.pct}% of your personalized daily target</span>
              <span>
                {definition.isUpperLimit
                  ? status.pct <= 100
                    ? `${formatNutrientValue(remainingNeeded)} ${definition.unit} below daily ceiling`
                    : `${formatNutrientValue(status.effectiveAvailable - status.target)} ${definition.unit} above ceiling`
                  : remainingNeeded > 0
                    ? `${formatNutrientValue(remainingNeeded)} ${definition.unit} remaining to hit 100%`
                    : 'Daily target 100% met'}
              </span>
            </div>
          </div>

          {isStored && (
            <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-white/10 text-xs tabular-nums">
              <div className="bg-white/5 rounded-2xl p-3">
                <p className="text-[#9BA89E]">Intake today</p>
                <p className="font-display font-bold text-sm text-white mt-1">
                  +{formatNutrientValue(status.todayIntake)} {definition.unit}
                </p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3">
                <p className="text-[#9BA89E]">Carried reserve</p>
                <p className="font-display font-bold text-sm text-white mt-1">
                  +{formatNutrientValue(status.carriedInPool)} {definition.unit}
                </p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3">
                <p className="text-[#9BA89E]">Reserve runway</p>
                <p className="font-display font-bold text-sm text-[#B5E655] mt-1">
                  {status.daysReserveLeft} days
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Why This Nutrient Matters */}
        <section className="bg-white rounded-[26px] p-6 border border-[#E7E5DC]/80 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#E2EBC8] text-[#17261C] flex items-center justify-center shrink-0">
              <Leaf className="w-4 h-4" />
            </div>
            <h2 className="font-display text-lg font-bold text-[#17261C]">
              Why {definition.label} matters
            </h2>
          </div>

          <p className="text-sm text-[#17261C] leading-relaxed">{education.summary}</p>

          <ul className="space-y-2">
            {education.benefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2.5 text-sm text-[#636961]">
                <CheckCircle2 className="w-4 h-4 text-[#2F7D4A] shrink-0 mt-0.5" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>

          <div className="rounded-2xl bg-[#FAF9F5] border border-[#E7E5DC] p-3.5 text-xs text-[#636961] leading-relaxed">
            {education.deficiencyNote}
          </div>
        </section>

        {/* Every Food & Supplement Contribution Today */}
        <section className="bg-white rounded-[26px] p-6 border border-[#E7E5DC]/80 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#F4F3EC] text-[#17261C] flex items-center justify-center shrink-0">
                <Utensils className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#17261C]">
                  Today&apos;s food &amp; supplement contributions
                </h2>
                <p className="text-xs text-[#636961]">
                  Every logged item contributing {definition.label} today
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-[#636961] tabular-nums">
              {contributions.length} source{contributions.length === 1 ? '' : 's'}
            </span>
          </div>

          {contributions.length === 0 ? (
            <div className="rounded-2xl bg-[#FAF9F5] border border-[#E7E5DC] p-4 text-sm text-[#636961]">
              No foods or supplements logged today contributed measurable {definition.label} yet.
              {isStored && status.carriedInPool > 0
                ? ` Your active status today is supported by ${formatNutrientValue(status.carriedInPool)} ${definition.unit} carried forward from recent days.`
                : ''}
            </div>
          ) : (
            <div className="divide-y divide-[#E7E5DC]">
              {contributions.map((row) => (
                <div key={row.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        row.sourceKind === 'supplement'
                          ? 'bg-[#E2EBC8] text-[#235432]'
                          : 'bg-[#F4F3EC] text-[#17261C]'
                      }`}
                    >
                      {row.sourceKind === 'supplement' ? (
                        <Pill className="w-3.5 h-3.5" />
                      ) : (
                        <Flame className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-[#17261C] truncate">
                        {row.name}
                      </p>
                      <p className="text-xs text-[#636961] truncate">{row.contextLabel}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="font-display font-bold text-sm text-[#17261C]">
                      +{formatNutrientValue(row.amount)} {definition.unit}
                    </p>
                    <p className="text-[11px] text-[#235432] font-semibold">
                      {row.pctOfTarget}% of daily need
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Whole Foods Rich In This Vitamin/Mineral */}
        <section className="bg-white rounded-[26px] p-6 border border-[#E7E5DC]/80 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#17261C]">
              {definition.isUpperLimit
                ? `Low-${definition.shortLabel} whole-food swaps`
                : `Foods rich in ${definition.label}`}
            </h2>
            <p className="text-xs text-[#636961] mt-0.5">
              {definition.isUpperLimit
                ? 'Simple whole-food options to stay well under your daily upper ceiling'
                : `Nutrient-dense real foods you can add to reach ${formatNutrientValue(status.target)} ${definition.unit}/day`}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {education.topFoods.map((item) => (
              <div
                key={item.food}
                className="rounded-2xl bg-[#FAF9F5] border border-[#E7E5DC] p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm text-[#17261C] truncate">
                    {item.food}
                  </p>
                  <p className="text-xs text-[#636961] mt-0.5">{item.serving}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#E2EBC8] text-[#17261C] text-xs font-bold tabular-nums shrink-0">
                  {item.amount}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Ask Coach Button */}
        <button
          type="button"
          onClick={() => {
            const label = definition.label;
            onClose();
            onAskCoach(
              `Look at my ${label} status (${formatNutrientValue(status.effectiveAvailable)} / ${formatNutrientValue(status.target)} ${definition.unit} today). How should I optimize it with my next meal or supplement?`
            );
          }}
          className="w-full py-4 rounded-full bg-[#17261C] hover:bg-[#223629] text-white font-display font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#B5E655]" />
          <span>Ask {coachName} about {definition.label}</span>
        </button>
      </div>
    </div>
  );
}
