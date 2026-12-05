import React, { useRef, useState } from 'react';
import { Camera, Plus, Sparkles, Upload, X } from 'lucide-react';
import type {
  FoodItem,
  FoodLibraryCandidate,
  MealSlot,
  UserProfile,
} from '../types/nutrition';
import {
  MEAL_SLOTS,
  getKosovoDateInfo,
  roundNutrient,
  suggestMealSlotFromKosovoHour,
} from '../utils/nutrition';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

export interface BackgroundMealAnalysisRequest {
  imageBase64?: string;
  mimeType?: string;
  description?: string;
  mealSlot?: MealSlot;
  requestedSlot: MealSlot | 'Auto';
  previewLabel: string;
}

interface LogMealModalProps {
  isOpen: boolean;
  initialSlot: MealSlot | 'Auto';
  profile: UserProfile;
  onClose: () => void;
  onStartBackgroundAnalysis: (request: BackgroundMealAnalysisRequest) => void;
  onManualSave: (input: { slot: MealSlot; title: string; items: FoodItem[] }) => Promise<void>;
  onSaveFoodLibraryItem?: (candidate: FoodLibraryCandidate) => Promise<void>;
}

export function LogMealModal({
  isOpen,
  initialSlot,
  onClose,
  onStartBackgroundAnalysis,
  onManualSave,
  onSaveFoodLibraryItem,
}: LogMealModalProps) {
  const [mode, setMode] = useState<'ai' | 'manual'>('ai');
  const [slotSelection, setSlotSelection] = useState<MealSlot | 'Auto'>(initialSlot);
  const [description, setDescription] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Manual entry state
  const [manualTitle, setManualTitle] = useState('');
  const [manualGrams, setManualGrams] = useState('100');
  const [manualCalories, setManualCalories] = useState('');
  const [manualProtein, setManualProtein] = useState('');
  const [manualCarbs, setManualCarbs] = useState('');
  const [manualFat, setManualFat] = useState('');
  const [saveManualToLibrary, setSaveManualToLibrary] = useState(false);
  const [isSavingManual, setIsSavingManual] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useBodyScrollLock(isOpen);

  React.useEffect(() => {
    setSlotSelection(initialSlot);
    setError(null);
  }, [initialSlot, isOpen]);

  if (!isOpen) return null;

  const kosovo = getKosovoDateInfo();

  const compressMealPhotoFile = async (
    file: File
  ): Promise<{ dataUrl: string; base64: string; mimeType: 'image/jpeg' }> => {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not decode image file.'));
        el.src = objectUrl;
      });

      const renderAt = (maxDim: number, quality: number) => {
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const width = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
        const height = Math.max(1, Math.round((img.naturalHeight || 800) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Canvas image compression unavailable.');
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const commaIdx = dataUrl.indexOf(',');
        const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
        return { dataUrl, base64, mimeType: 'image/jpeg' as const };
      };

      let encoded = renderAt(1024, 0.78);
      if (encoded.base64.length > 340000) {
        encoded = renderAt(800, 0.62);
      }
      if (encoded.base64.length > 420000) {
        encoded = renderAt(640, 0.52);
      }
      return encoded;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  };

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (PNG, JPG, or WEBP).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Image must be smaller than 15 MB.');
      return;
    }

    setError(null);
    void compressMealPhotoFile(file)
      .then((compressed) => {
        setImagePreview(compressed.dataUrl);
        setImageBase64(compressed.base64);
        setImageMime(compressed.mimeType);
      })
      .catch(() => {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          if (!dataUrl) return;
          const commaIdx = dataUrl.indexOf(',');
          const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
          setImagePreview(dataUrl);
          setImageBase64(base64);
          setImageMime(file.type || 'image/jpeg');
        };
        reader.readAsDataURL(file);
      });
  };

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedDesc = description.trim();
    if (!imageBase64 && !trimmedDesc) {
      setError('Upload a meal photo or describe what you ate.');
      return;
    }

    const previewLabel = trimmedDesc
      ? trimmedDesc.slice(0, 48) + (trimmedDesc.length > 48 ? '...' : '')
      : 'Meal photo';

    const request: BackgroundMealAnalysisRequest = {
      imageBase64: imageBase64 ?? undefined,
      mimeType: imageMime ?? undefined,
      description: trimmedDesc || undefined,
      mealSlot: slotSelection === 'Auto' ? undefined : slotSelection,
      requestedSlot: slotSelection,
      previewLabel,
    };

    // Reset form and close immediately so logging completes seamlessly in the background
    setError(null);
    setDescription('');
    setImagePreview(null);
    setImageBase64(null);
    setImageMime(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onClose();
    onStartBackgroundAnalysis(request);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = manualTitle.trim();
    const calories = Number(manualCalories);
    const grams = Math.max(1, Number(manualGrams) || 100);
    const protein = Math.max(0, Number(manualProtein) || 0);
    const carbs = Math.max(0, Number(manualCarbs) || 0);
    const fat = Math.max(0, Number(manualFat) || 0);

    if (!title) {
      setError('Enter a meal or food name.');
      return;
    }
    if (!Number.isFinite(calories) || calories <= 0) {
      setError('Enter a valid calorie amount greater than 0.');
      return;
    }

    const resolvedSlot: MealSlot =
      slotSelection === 'Auto' ? suggestMealSlotFromKosovoHour(kosovo.hour) : slotSelection;

    setError(null);
    setIsSavingManual(true);
    try {
      const item: FoodItem = {
        id: `manual-${Date.now()}`,
        name: title,
        grams: Math.round(grams),
        calories: Math.round(calories),
        protein: Math.round(protein),
        carbs: Math.round(carbs),
        fat: Math.round(fat),
        fiber: 0,
        potassiumMg: 0,
        sodiumMg: 0,
        sugarG: 0,
        sourceType: 'manual',
        sourceName: saveManualToLibrary ? 'Food Library' : 'Manual entry',
      };
      await onManualSave({ slot: resolvedSlot, title, items: [item] });

      if (saveManualToLibrary && onSaveFoodLibraryItem) {
        const factor = 100 / grams;
        await onSaveFoodLibraryItem({
          name: title,
          caloriesPer100g: Math.round(calories * factor),
          proteinPer100g: roundNutrient(protein * factor),
          carbsPer100g: roundNutrient(carbs * factor),
          fatPer100g: roundNutrient(fat * factor),
          sourceNote: 'Saved from manual entry',
        });
      }

      setManualTitle('');
      setManualCalories('');
      setManualProtein('');
      setManualCarbs('');
      setManualFat('');
      setSaveManualToLibrary(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save meal.');
    } finally {
      setIsSavingManual(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F4F3EC] flex flex-col overflow-hidden animate-modal-enter"
      role="dialog"
      aria-modal="true"
      aria-label="Log meal"
    >
      {/* Full-Screen Top Bar */}
      <div className="px-6 pb-5 pt-safe-header bg-white border-b border-[#E7E5DC] shrink-0">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#17261C]">Log meal</h2>
            <p className="text-xs text-[#636961] mt-0.5 tabular-nums">
              Kosovo time {kosovo.timeString} · Analyses and logs in the background
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close log meal modal"
            className="w-10 h-10 rounded-full bg-[#F4F3EC] hover:bg-[#EAE8DE] text-[#17261C] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
        <div className="max-w-2xl mx-auto space-y-5">
          {/* Meal Slot Selector (including Auto Kosovo Time classification) */}
          <div>
            <p className="text-xs font-semibold text-[#636961] mb-2">Meal classification</p>
            <div className="grid grid-cols-5 gap-1.5 bg-[#EAE8DE] p-1 rounded-full">
              {(['Auto', ...MEAL_SLOTS] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSlotSelection(s)}
                  className={`py-2 px-2 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    slotSelection === s
                      ? 'bg-[#17261C] text-white shadow-xs'
                      : 'text-[#636961] hover:text-[#17261C]'
                  }`}
                >
                  {s === 'Auto' ? 'Auto' : s}
                </button>
              ))}
            </div>
            {slotSelection === 'Auto' && (
              <p className="text-[11px] text-[#636961] mt-1.5">
                AI classifies Breakfast, Lunch, Dinner, or Snacks using Kosovo local time ({kosovo.timeString}) and food type.
              </p>
            )}
          </div>

          {/* Mode Toggle */}
          <div className="flex items-center gap-2 border-b border-[#E7E5DC] pb-3">
            <button
              type="button"
              onClick={() => {
                setMode('ai');
                setError(null);
              }}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'ai'
                  ? 'bg-[#E2EBC8] text-[#17261C]'
                  : 'text-[#636961] hover:bg-[#EAE8DE]'
              }`}
            >
              Photo or AI description
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('manual');
                setError(null);
              }}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'manual'
                  ? 'bg-[#E2EBC8] text-[#17261C]'
                  : 'text-[#636961] hover:bg-[#EAE8DE]'
              }`}
            >
              Manual entry
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="bg-[#D95F3B]/12 border border-[#D95F3B]/30 text-[#8F3318] rounded-2xl px-4 py-3 text-sm font-medium"
            >
              {error}
            </div>
          )}

          {mode === 'ai' ? (
            <form onSubmit={handleAnalyze} className="space-y-4">
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                  className="hidden"
                  id="meal-photo-upload"
                />
                {imagePreview ? (
                  <div className="relative rounded-2xl overflow-hidden border border-[#E7E5DC] bg-[#17261C]">
                    <img
                      src={imagePreview}
                      alt="Uploaded meal preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-56 object-cover opacity-95"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setImagePreview(null);
                        setImageBase64(null);
                        setImageMime(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      aria-label="Remove uploaded photo"
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#17261C]/85 text-white flex items-center justify-center hover:bg-[#17261C] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleFileChange(e.dataTransfer.files?.[0]);
                    }}
                    className="bg-white border-2 border-dashed border-[#CBC8BC] hover:border-[#17261C]/50 rounded-2xl p-8 text-center transition-colors"
                  >
                    <div className="w-12 h-12 rounded-full bg-[#E2EBC8] text-[#17261C] mx-auto flex items-center justify-center">
                      <Camera className="w-5 h-5" />
                    </div>
                    <p className="font-display font-semibold text-sm text-[#17261C] mt-3">
                      Upload a meal photo
                    </p>
                    <p className="text-xs text-[#636961] mt-1">
                      Drag and drop an image or browse from your device
                    </p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F4F3EC] hover:bg-[#EAE8DE] text-xs font-semibold text-[#17261C] transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Choose photo</span>
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="meal-description-input"
                  className="block text-xs font-semibold text-[#636961] mb-1.5"
                >
                  Meal description or portion notes
                </label>
                <textarea
                  id="meal-description-input"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your meal (e.g. 80g bread with 50g white combi cheese 251kcal/100g, or 1 Snickers bar)..."
                  className="w-full rounded-2xl bg-white border border-[#E7E5DC] px-4 py-3 text-base sm:text-sm text-[#17261C] placeholder:text-[#969A92] focus:outline-none focus:border-[#17261C]"
                />
                <p className="text-[11px] text-[#636961] mt-1.5">
                  Tip: Mentioning kcal/100g saves that ingredient to your Food Library automatically. Branded items use web search.
                </p>
              </div>

              <button
                type="submit"
                className="w-full bg-[#17261C] hover:bg-[#223629] text-white font-semibold text-sm py-4 px-6 rounded-full transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-[#B5E655]" />
                <span>Analyse meal</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="manual-meal-title"
                  className="block text-xs font-semibold text-[#636961] mb-1.5"
                >
                  Meal or food name
                </label>
                <input
                  id="manual-meal-title"
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="Enter food name"
                  className="w-full rounded-2xl bg-white border border-[#E7E5DC] px-4 py-3 text-base sm:text-sm text-[#17261C] focus:outline-none focus:border-[#17261C]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="manual-calories"
                    className="block text-xs font-semibold text-[#636961] mb-1.5"
                  >
                    Calories (kcal)
                  </label>
                  <input
                    id="manual-calories"
                    type="number"
                    min={1}
                    max={5000}
                    value={manualCalories}
                    onChange={(e) => setManualCalories(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-2xl bg-white border border-[#E7E5DC] px-4 py-2.5 text-base sm:text-sm text-[#17261C] tabular-nums focus:outline-none focus:border-[#17261C]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="manual-grams"
                    className="block text-xs font-semibold text-[#636961] mb-1.5"
                  >
                    Portion (g)
                  </label>
                  <input
                    id="manual-grams"
                    type="number"
                    min={1}
                    max={3000}
                    value={manualGrams}
                    onChange={(e) => setManualGrams(e.target.value)}
                    placeholder="100"
                    className="w-full rounded-2xl bg-white border border-[#E7E5DC] px-4 py-2.5 text-base sm:text-sm text-[#17261C] tabular-nums focus:outline-none focus:border-[#17261C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="manual-protein"
                    className="block text-xs font-semibold text-[#636961] mb-1.5"
                  >
                    Protein (g)
                  </label>
                  <input
                    id="manual-protein"
                    type="number"
                    min={0}
                    max={400}
                    value={manualProtein}
                    onChange={(e) => setManualProtein(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-2xl bg-white border border-[#E7E5DC] px-4 py-2.5 text-base sm:text-sm text-[#17261C] tabular-nums focus:outline-none focus:border-[#17261C]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="manual-carbs"
                    className="block text-xs font-semibold text-[#636961] mb-1.5"
                  >
                    Carbs (g)
                  </label>
                  <input
                    id="manual-carbs"
                    type="number"
                    min={0}
                    max={500}
                    value={manualCarbs}
                    onChange={(e) => setManualCarbs(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-2xl bg-white border border-[#E7E5DC] px-4 py-2.5 text-base sm:text-sm text-[#17261C] tabular-nums focus:outline-none focus:border-[#17261C]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="manual-fat"
                    className="block text-xs font-semibold text-[#636961] mb-1.5"
                  >
                    Fat (g)
                  </label>
                  <input
                    id="manual-fat"
                    type="number"
                    min={0}
                    max={300}
                    value={manualFat}
                    onChange={(e) => setManualFat(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-2xl bg-white border border-[#E7E5DC] px-4 py-2.5 text-base sm:text-sm text-[#17261C] tabular-nums focus:outline-none focus:border-[#17261C]"
                  />
                </div>
              </div>

              {onSaveFoodLibraryItem && (
                <label className="flex items-center gap-2.5 text-xs text-[#636961] cursor-pointer select-none pt-1">
                  <input
                    type="checkbox"
                    checked={saveManualToLibrary}
                    onChange={(e) => setSaveManualToLibrary(e.target.checked)}
                    className="w-4 h-4 accent-[#17261C] rounded cursor-pointer"
                  />
                  <span>Save this ingredient (per 100g) to Food Library</span>
                </label>
              )}

              <button
                type="submit"
                disabled={isSavingManual}
                className="w-full bg-[#17261C] hover:bg-[#223629] disabled:opacity-70 text-white font-semibold text-sm py-4 px-6 rounded-full transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4 text-[#B5E655]" />
                <span>
                  {isSavingManual
                    ? 'Saving...'
                    : slotSelection === 'Auto'
                      ? 'Save meal'
                      : `Add to ${slotSelection}`}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
