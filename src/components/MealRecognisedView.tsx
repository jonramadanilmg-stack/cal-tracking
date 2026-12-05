import React, { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { FoodItem, MealAnalysisResult, MealSlot } from '../types/nutrition';
import {
  MEAL_SLOTS,
  formatCalories,
  recalculateMealFromItems,
  scaleFoodItemByGrams,
} from '../utils/nutrition';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

interface MealRecognisedViewProps {
  analysis: MealAnalysisResult;
  onClose: () => void;
  onConfirmAdd: (payload: {
    slot: MealSlot;
    title: string;
    items: FoodItem[];
  }) => Promise<void>;
}

export function MealRecognisedView({
  analysis,
  onClose,
  onConfirmAdd,
}: MealRecognisedViewProps) {
  const [mealTitle, setMealTitle] = useState(analysis.mealTitle);
  const [mealSlot, setMealSlot] = useState<MealSlot>(analysis.mealSlot);
  const [items, setItems] = useState<FoodItem[]>(analysis.items);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [newItemName, setNewItemName] = useState('');
  const [newItemGrams, setNewItemGrams] = useState('100');
  const [newItemCal, setNewItemCal] = useState('');

  useBodyScrollLock(true);

  const totals = recalculateMealFromItems(items);

  const handleGramsUpdate = (id: string, grams: number) => {
    if (!Number.isFinite(grams) || grams < 1) return;
    setItems((prev) =>
      prev.map((it) => (it.id === id ? scaleFoodItemByGrams(it, grams) : it))
    );
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleAddExtraItem = () => {
    const name = newItemName.trim();
    const calories = Number(newItemCal);
    const grams = Math.max(1, Number(newItemGrams) || 100);
    if (!name || !Number.isFinite(calories) || calories < 0) return;

    const added: FoodItem = {
      id: `extra-${Date.now()}`,
      name,
      grams: Math.round(grams),
      calories: Math.round(calories),
      protein: Math.round((calories * 0.2) / 4),
      carbs: Math.round((calories * 0.5) / 4),
      fat: Math.round((calories * 0.3) / 9),
      fiber: 0,
      potassiumMg: 0,
      sodiumMg: 0,
      sugarG: 0,
      sourceType: 'manual',
      sourceName: 'Manual adjustment',
    };

    setItems((prev) => [...prev, added]);
    setNewItemName('');
    setNewItemCal('');
  };

  const handleConfirm = async () => {
    if (items.length === 0) return;
    setIsSaving(true);
    try {
      await onConfirmAdd({
        slot: mealSlot,
        title: mealTitle.trim() || 'Recognised meal',
        items,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const tagColors = ['#B8773A', '#92B854', '#E3CC78', '#2F7D4A', '#3B6E8C'];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#17261C] flex flex-col overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Meal recognised"
    >
      {/* Top Dark Viewfinder Stage */}
      <div className="bg-[#17261C] text-white px-5 pt-5 pb-8 shrink-0">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close meal recognition"
              className="w-10 h-10 rounded-full bg-[#2C3E32] hover:bg-[#3A4F41] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="font-display text-base font-semibold text-white">
              Meal recognised
            </h2>
            <div className="w-10" aria-hidden="true" />
          </div>

          <div className="relative mx-auto mt-6 w-full max-w-[300px] h-[250px] flex items-center justify-center">
            <span className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-[#B5E655] rounded-tl-xl" />
            <span className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-[#B5E655] rounded-tr-xl" />
            <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-[#B5E655] rounded-bl-xl" />
            <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-[#B5E655] rounded-br-xl" />

            {analysis.imagePreview ? (
              <div className="relative w-[224px] h-[224px] rounded-full overflow-hidden border-4 border-[#EAE8DE]/20 shadow-xl">
                <img
                  src={analysis.imagePreview}
                  alt={mealTitle}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {items.slice(0, 4).map((it, idx) => (
                  <span
                    key={it.id}
                    style={{
                      left: `${it.position?.x ?? 35 + idx * 12}%`,
                      top: `${it.position?.y ?? 30 + idx * 15}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-full bg-[#17261C]/90 text-white text-[11px] font-semibold whitespace-nowrap shadow-md border border-white/15"
                  >
                    {it.name.split(' ')[0]}
                  </span>
                ))}
              </div>
            ) : (
              <div className="relative w-[216px] h-[216px] rounded-full bg-[#ECEAD9] shadow-xl flex items-center justify-center overflow-hidden">
                {items.slice(0, 4).map((it, idx) => {
                  const pos = it.position ?? {
                    x: idx % 2 === 0 ? 36 : 64,
                    y: idx < 2 ? 34 : 64,
                  };
                  return (
                    <React.Fragment key={it.id}>
                      <div
                        style={{
                          left: `${pos.x}%`,
                          top: `${pos.y}%`,
                          backgroundColor: tagColors[idx % tagColors.length],
                        }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 w-20 h-14 rounded-full opacity-90"
                      />
                      <span
                        style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded-full bg-[#17261C] text-white text-[11px] font-semibold whitespace-nowrap shadow-sm"
                      >
                        {it.name.split(',')[0].split(' ').slice(0, 2).join(' ')}
                      </span>
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Sheet */}
      <div className="flex-1 bg-[#F4F3EC] rounded-t-[32px] px-5 sm:px-8 pt-4 pb-8 shadow-2xl">
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="w-11 h-1.5 bg-[#D4D1C5] rounded-full mx-auto" />

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#636961]">
              <div className="flex items-center gap-2">
                <select
                  aria-label="Meal slot"
                  value={mealSlot}
                  onChange={(e) => setMealSlot(e.target.value as MealSlot)}
                  className="bg-transparent font-medium text-[#17261C] focus:outline-none cursor-pointer"
                >
                  {MEAL_SLOTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{items.length} items found</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Kosovo {analysis.pipelineInfo.kosovoTime}</span>
              </div>
              <span className="text-[11px] text-[#636961]">
                {analysis.pipelineInfo.verifiedCount} verified · {analysis.pipelineInfo.estimatedCount} estimated
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-4 mt-1.5">
              {isEditing ? (
                <input
                  type="text"
                  value={mealTitle}
                  onChange={(e) => setMealTitle(e.target.value)}
                  aria-label="Meal title"
                  className="font-display text-2xl font-bold text-[#17261C] bg-white border border-[#E7E5DC] rounded-xl px-3 py-1 flex-1"
                />
              ) : (
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#17261C] tracking-tight">
                  {mealTitle}
                </h3>
              )}
              <div className="shrink-0 text-right">
                <span className="font-display text-3xl font-bold text-[#17261C] tabular-nums">
                  {formatCalories(totals.calories)}
                </span>{' '}
                <span className="text-sm text-[#636961]">kcal</span>
              </div>
            </div>
          </div>

          {/* 3 Macro Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-[#E7E5DC]/80">
              <p className="text-xs text-[#636961]">Protein</p>
              <p className="font-display text-xl font-bold text-[#17261C] tabular-nums mt-0.5">
                {totals.protein}g
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-[#E7E5DC]/80">
              <p className="text-xs text-[#636961]">Carbs</p>
              <p className="font-display text-xl font-bold text-[#17261C] tabular-nums mt-0.5">
                {totals.carbs}g
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-[#E7E5DC]/80">
              <p className="text-xs text-[#636961]">Fat</p>
              <p className="font-display text-xl font-bold text-[#17261C] tabular-nums mt-0.5">
                {totals.fat}g
              </p>
            </div>
          </div>

          {/* Micronutrients Row */}
          <div className="bg-white rounded-2xl px-4 py-3 border border-[#E7E5DC]/80 flex flex-wrap items-center justify-between gap-2 text-xs text-[#636961] tabular-nums">
            <span>Fiber {totals.fiber}g</span>
            <span>Potassium {totals.potassiumMg}mg</span>
            <span>Sodium {totals.sodiumMg}mg</span>
            <span>Sugar {totals.sugarG}g</span>
          </div>

          {/* Detected Food Breakdown */}
          <div className="divide-y divide-[#E4E1D6]">
            {items.map((item) => (
              <div key={item.id} className="py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-medium text-[#17261C] text-base">
                      {item.name}
                    </span>
                    <span className="text-sm text-[#636961] tabular-nums">
                      · {item.grams} g
                    </span>
                  </div>
                  <p className="text-xs text-[#636961] mt-0.5 tabular-nums">
                    {item.sourceType === 'verified'
                      ? 'Verified'
                      : item.sourceType === 'manual'
                        ? 'Manual'
                        : 'Estimated'}
                    {item.sourceName ? ` (${item.sourceName})` : ''} · P {item.protein}g · C{' '}
                    {item.carbs}g · F {item.fat}g
                  </p>
                </div>

                {isEditing ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      key={`${item.id}-${item.grams}`}
                      type="number"
                      min={1}
                      max={2000}
                      defaultValue={item.grams}
                      aria-label={`Grams for ${item.name}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.currentTarget.blur();
                        }
                      }}
                      onBlur={(e) => {
                        const next = Number(e.target.value);
                        if (Number.isFinite(next) && next >= 1 && Math.round(next) !== item.grams) {
                          handleGramsUpdate(item.id, next);
                        } else {
                          e.currentTarget.value = String(item.grams);
                        }
                      }}
                      className="w-16 px-2 py-1.5 text-right text-sm font-medium bg-white border border-[#E7E5DC] rounded-xl tabular-nums"
                    />
                    <span className="text-xs text-[#636961]">g</span>
                    <span className="w-12 text-right font-semibold text-[#17261C] tabular-nums">
                      {item.calories}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="p-1.5 text-[#636961] hover:text-[#D95F3B] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <span className="font-display font-semibold text-[#17261C] text-base tabular-nums shrink-0">
                    {item.calories}
                  </span>
                )}
              </div>
            ))}
          </div>

          {isEditing && (
            <div className="bg-white rounded-2xl p-4 border border-[#E7E5DC] flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Add missing item..."
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                className="flex-1 min-w-[140px] px-3 py-2 text-sm bg-[#F4F3EC] rounded-xl border border-[#E7E5DC] text-[#17261C]"
              />
              <input
                type="number"
                placeholder="g"
                value={newItemGrams}
                onChange={(e) => setNewItemGrams(e.target.value)}
                className="w-16 px-2 py-2 text-sm text-right bg-[#F4F3EC] rounded-xl border border-[#E7E5DC] tabular-nums"
              />
              <input
                type="number"
                placeholder="kcal"
                value={newItemCal}
                onChange={(e) => setNewItemCal(e.target.value)}
                className="w-20 px-2 py-2 text-sm text-right bg-[#F4F3EC] rounded-xl border border-[#E7E5DC] tabular-nums"
              />
              <button
                type="button"
                onClick={handleAddExtraItem}
                className="px-3.5 py-2 rounded-xl bg-[#E2EBC8] text-[#17261C] text-xs font-semibold hover:bg-[#d7e4b6] cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsEditing((v) => !v)}
              aria-label={isEditing ? 'Done editing items' : 'Edit detected items'}
              className={`w-14 h-14 rounded-full border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                isEditing
                  ? 'bg-[#E2EBC8] border-[#17261C] text-[#17261C]'
                  : 'bg-white border-[#CBC8BC] text-[#17261C] hover:bg-[#EAE8DE]'
              }`}
            >
              {isEditing ? <Check className="w-5 h-5" /> : <Pencil className="w-5 h-5" />}
            </button>

            <button
              type="button"
              disabled={isSaving || items.length === 0}
              onClick={handleConfirm}
              className="flex-1 h-14 rounded-full bg-[#17261C] hover:bg-[#223629] disabled:opacity-60 text-white font-display font-semibold text-base transition-colors cursor-pointer"
            >
              {isSaving ? 'Adding...' : `Add to ${mealSlot}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
