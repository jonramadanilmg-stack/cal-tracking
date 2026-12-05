import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { FoodItem, LoggedMeal, MealSlot } from '../types/nutrition';
import {
  MEAL_SLOTS,
  formatCalories,
  scaleFoodItemByGrams,
} from '../utils/nutrition';
import { MealSlotIcon } from './SprigLogo';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

interface DiaryModalProps {
  isOpen: boolean;
  dateKey?: string;
  isToday?: boolean;
  initialSlot?: MealSlot;
  meals: LoggedMeal[];
  onClose: () => void;
  onAddMealForSlot: (slot: MealSlot) => void;
  onUpdateMeal: (mealId: string, items: FoodItem[]) => Promise<void>;
  onDeleteMeal: (mealId: string) => Promise<void>;
}

function formatDiaryDateSubtitle(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function DiaryModal({
  isOpen,
  dateKey,
  isToday = true,
  initialSlot,
  meals,
  onClose,
  onAddMealForSlot,
  onUpdateMeal,
  onDeleteMeal,
}: DiaryModalProps) {
  const [selectedSlot, setSelectedSlot] = useState<'All' | MealSlot>(initialSlot ?? 'All');
  const [busyId, setBusyId] = useState<string | null>(null);

  useBodyScrollLock(isOpen);

  React.useEffect(() => {
    setSelectedSlot(initialSlot ?? 'All');
  }, [initialSlot, isOpen]);

  if (!isOpen) return null;

  const filteredMeals =
    selectedSlot === 'All' ? meals : meals.filter((m) => m.slot === selectedSlot);

  const handleGramsChange = async (meal: LoggedMeal, itemId: string, grams: number) => {
    if (!Number.isFinite(grams) || grams < 1) return;
    setBusyId(meal.id);
    try {
      const updatedItems = meal.items.map((it) =>
        it.id === itemId ? scaleFoodItemByGrams(it, grams) : it
      );
      await onUpdateMeal(meal.id, updatedItems);
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveItem = async (meal: LoggedMeal, itemId: string) => {
    setBusyId(meal.id);
    try {
      const remainingItems = meal.items.filter((it) => it.id !== itemId);
      if (remainingItems.length === 0) {
        await onDeleteMeal(meal.id);
      } else {
        await onUpdateMeal(meal.id, remainingItems);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F4F3EC] flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Food diary"
    >
      {/* Full-Screen Header */}
      <div className="flex items-center justify-between px-6 pb-5 pt-safe-header bg-white border-b border-[#E7E5DC] shrink-0">
        <div className="max-w-3xl mx-auto w-full flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#17261C]">
              Food Diary{!isToday && dateKey ? ` · ${dateKey}` : ''}
            </h2>
            <p className="text-xs text-[#636961] mt-0.5">
              {dateKey
                ? `${isToday ? 'Today' : formatDiaryDateSubtitle(dateKey)} — adjust grams or delete logged items`
                : 'Inspect portions, adjust grams, or remove logged items'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close diary"
            className="w-10 h-10 rounded-full bg-[#F4F3EC] hover:bg-[#EAE8DE] text-[#17261C] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Slot Filter */}
      <div className="px-6 py-3 bg-white border-b border-[#E7E5DC] shrink-0">
        <div className="max-w-3xl mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(['All', ...MEAL_SLOTS] as const).map((slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => setSelectedSlot(slot)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedSlot === slot
                  ? 'bg-[#17261C] text-white'
                  : 'bg-[#F4F3EC] text-[#636961] hover:text-[#17261C]'
              }`}
            >
              {slot}
            </button>
          ))}
        </div>
      </div>

      {/* Meals List */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-4">
          {filteredMeals.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-[#E7E5DC]">
              <p className="font-display font-bold text-[#17261C]">
                No meals logged{selectedSlot !== 'All' ? ` for ${selectedSlot}` : ''}
              </p>
              <p className="text-sm text-[#636961] mt-1">
                Snap a meal photo or describe what you ate to log it automatically.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAddMealForSlot(selectedSlot === 'All' ? 'Dinner' : selectedSlot);
                }}
                className="mt-4 inline-flex items-center gap-2 bg-[#17261C] text-white text-sm font-semibold px-5 py-2.5 rounded-full hover:bg-[#223629] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#B5E655]" />
                <span>Log {selectedSlot === 'All' ? 'a meal' : selectedSlot}</span>
              </button>
            </div>
          ) : (
            filteredMeals.map((meal) => (
              <div
                key={meal.id}
                className="bg-white rounded-2xl p-5 border border-[#E7E5DC] space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#E2EBC8] text-[#17261C] flex items-center justify-center shrink-0">
                      <MealSlotIcon slot={meal.slot} className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs text-[#636961] font-medium">
                        {meal.slot} · P {meal.totalProtein}g · C {meal.totalCarbs}g · F {meal.totalFat}g
                      </p>
                      <h3 className="font-display font-bold text-[#17261C] text-base">
                        {meal.title}
                      </h3>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display font-bold text-[#17261C] tabular-nums">
                      {formatCalories(meal.totalCalories)} kcal
                    </span>
                    <button
                      type="button"
                      disabled={busyId === meal.id}
                      onClick={async () => {
                        setBusyId(meal.id);
                        try {
                          await onDeleteMeal(meal.id);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      aria-label={`Delete ${meal.title}`}
                      className="p-2 rounded-full text-[#636961] hover:text-[#D95F3B] hover:bg-[#F4F3EC] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {meal.items.length > 0 && (
                  <div className="divide-y divide-[#E7E5DC]">
                    {meal.items.map((item) => (
                      <div
                        key={item.id}
                        className="py-2.5 flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-[#17261C] truncate">{item.name}</p>
                          <p className="text-xs text-[#636961] tabular-nums">
                            {item.sourceType === 'verified'
                              ? 'Verified'
                              : item.sourceType === 'manual'
                                ? 'Manual'
                                : 'Estimated'}{' '}
                            · P {item.protein}g · C {item.carbs}g · F {item.fat}g
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <label className="sr-only" htmlFor={`grams-${item.id}`}>
                            Grams for {item.name}
                          </label>
                          <input
                            key={`${item.id}-${item.grams}`}
                            id={`grams-${item.id}`}
                            type="number"
                            min={1}
                            max={2000}
                            defaultValue={item.grams}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.currentTarget.blur();
                              }
                            }}
                            onBlur={(e) => {
                              const next = Number(e.target.value);
                              if (Number.isFinite(next) && next >= 1 && Math.round(next) !== item.grams) {
                                void handleGramsChange(meal, item.id, next);
                              } else {
                                e.currentTarget.value = String(item.grams);
                              }
                            }}
                            className="w-16 px-2 py-1 text-right text-xs font-medium bg-[#F4F3EC] border border-[#E7E5DC] rounded-lg tabular-nums text-[#17261C]"
                          />
                          <span className="text-xs text-[#636961]">g</span>
                          <span className="w-14 text-right font-semibold text-[#17261C] tabular-nums">
                            {item.calories}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleRemoveItem(meal, item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="p-1 text-[#636961] hover:text-[#D95F3B] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="px-6 pt-4 pb-safe-footer bg-white border-t border-[#E7E5DC] shrink-0">
        <div className="max-w-3xl mx-auto">
          <button
            type="button"
            onClick={() => {
              onClose();
              onAddMealForSlot(selectedSlot === 'All' ? 'Dinner' : selectedSlot);
            }}
            className="w-full bg-[#17261C] hover:bg-[#223629] text-white font-semibold text-sm py-3.5 px-5 rounded-full transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4 text-[#B5E655]" />
            <span>Add meal to {selectedSlot === 'All' ? 'diary' : selectedSlot}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
