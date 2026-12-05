import React, { useEffect, useState } from 'react';
import { Check, Pill, Plus, Trash2, X } from 'lucide-react';
import type {
  NutrientKey,
  NutrientUnit,
  SavedSupplement,
  SupplementEntry,
  SupplementNutrientItem,
} from '../types/nutrition';
import {
  NUTRIENT_DEFINITIONS,
  NUTRIENT_DEF_MAP,
  convertNutrientToCanonical,
  formatNutrientValue,
  getSupportedUnitsForNutrient,
} from '../utils/nutrition';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

interface SupplementsModalProps {
  isOpen: boolean;
  supplements: SupplementEntry[];
  savedSupplements: SavedSupplement[];
  onClose: () => void;
  onAddSupplement: (entry: SupplementEntry) => Promise<void>;
  onDeleteSupplement: (id: string) => Promise<void>;
  onQuickLogSavedSupplement: (template: SavedSupplement) => Promise<void>;
  onDeleteSavedSupplement: (id: string) => Promise<void>;
}

interface DraftNutrientRow {
  id: string;
  nutrient: NutrientKey;
  amount: string;
  unit: NutrientUnit;
}

const SUPPLEMENT_NUTRIENTS = NUTRIENT_DEFINITIONS.filter((d) => d.key !== 'sugarG');

function createBlankRow(defaultNutrient: NutrientKey = 'vitaminDMcg'): DraftNutrientRow {
  const units = getSupportedUnitsForNutrient(defaultNutrient);
  return {
    id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nutrient: defaultNutrient,
    amount: '',
    unit: units[0],
  };
}

export function SupplementsModal({
  isOpen,
  supplements,
  savedSupplements,
  onClose,
  onAddSupplement,
  onDeleteSupplement,
  onQuickLogSavedSupplement,
  onDeleteSavedSupplement,
}: SupplementsModalProps) {
  const [name, setName] = useState('');
  const [rows, setRows] = useState<DraftNutrientRow[]>(() => [createBlankRow('vitaminDMcg')]);
  const [isSaving, setIsSaving] = useState(false);
  const [busySavedId, setBusySavedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (isOpen) {
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleNutrientChange = (rowId: string, nextNutrient: NutrientKey) => {
    const supported = getSupportedUnitsForNutrient(nextNutrient);
    setRows((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? {
              ...r,
              nutrient: nextNutrient,
              unit: supported.includes(r.unit) ? r.unit : supported[0],
            }
          : r
      )
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = name.trim();
    if (!cleanedName) {
      setError('Enter a supplement name (e.g., Vitamin D3 + K2 or Multivitamin).');
      return;
    }

    const parsedNutrients: SupplementNutrientItem[] = [];
    for (const row of rows) {
      const amt = Number(row.amount);
      if (!Number.isFinite(amt) || amt <= 0) continue;
      const canonical = convertNutrientToCanonical(row.nutrient, amt, row.unit);
      if (canonical <= 0) continue;
      parsedNutrients.push({
        id: row.id,
        nutrient: row.nutrient,
        amount: amt,
        unit: row.unit,
        canonicalAmount: canonical,
      });
    }

    if (parsedNutrients.length === 0) {
      setError('Add at least one vitamin or mineral with a dose greater than 0.');
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      await onAddSupplement({
        id: `supp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanedName,
        nutrients: parsedNutrients,
        loggedAt: new Date().toISOString(),
      });
      setName('');
      setRows([createBlankRow('vitaminDMcg')]);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save supplement.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F4F3EC] flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Log supplements"
    >
      <div className="px-6 pb-5 pt-safe-header bg-white border-b border-[#E7E5DC] shrink-0">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#17261C]">Supplements</h2>
            <p className="text-xs text-[#636961] mt-0.5">
              Add one or multiple vitamins and minerals per supplement with custom units
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close supplements modal"
            className="w-10 h-10 rounded-full bg-[#F4F3EC] hover:bg-[#EAE8DE] text-[#17261C] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
        <div className="max-w-2xl mx-auto space-y-6">
          {error && (
            <div
              role="alert"
              className="bg-[#D95F3B]/12 border border-[#D95F3B]/30 text-[#8F3318] rounded-2xl px-4 py-3 text-sm font-medium"
            >
              {error}
            </div>
          )}

          {savedSupplements.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#636961] uppercase tracking-wider">
                  Saved supplements — click to log today ({savedSupplements.length})
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {savedSupplements.map((tpl) => {
                  const loggedCount = supplements.filter(
                    (s) => s.name.trim().toLowerCase() === tpl.name.trim().toLowerCase()
                  ).length;
                  const isBusy = busySavedId === tpl.id;
                  return (
                    <div
                      key={tpl.id}
                      className={`rounded-2xl border p-3.5 flex items-center justify-between gap-2 transition-colors ${
                        loggedCount > 0
                          ? 'bg-[#E2EBC8]/45 border-[#c8d89c]'
                          : 'bg-white border-[#E7E5DC]'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setError(null);
                          setBusySavedId(tpl.id);
                          try {
                            await onQuickLogSavedSupplement(tpl);
                          } catch (err) {
                            setError(
                              err instanceof Error ? err.message : 'Unable to log supplement.'
                            );
                          } finally {
                            setBusySavedId(null);
                          }
                        }}
                        className="flex-1 min-w-0 text-left cursor-pointer disabled:opacity-60"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold text-sm text-[#17261C] truncate">
                            {tpl.name}
                          </span>
                          {loggedCount > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#17261C] text-[#B5E655] text-[10px] font-semibold shrink-0">
                              <Check className="w-3 h-3" />
                              {loggedCount > 1 ? `x${loggedCount}` : 'Logged'}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#636961] mt-1 truncate tabular-nums">
                          {tpl.nutrients
                            .map(
                              (n) =>
                                `${NUTRIENT_DEF_MAP[n.nutrient]?.shortLabel ?? n.nutrient} ${n.amount}${n.unit}`
                            )
                            .join(' · ')}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          setError(null);
                          try {
                            await onDeleteSavedSupplement(tpl.id);
                          } catch (err) {
                            setError(
                              err instanceof Error
                                ? err.message
                                : 'Unable to delete saved supplement.'
                            );
                          }
                        }}
                        aria-label={`Delete saved supplement ${tpl.name}`}
                        className="p-2 rounded-full text-[#636961] hover:text-[#D95F3B] hover:bg-white cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <form onSubmit={handleSave} className="bg-white rounded-[28px] p-6 border border-[#E7E5DC] space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#17261C]">
                Add new supplement
              </h3>
              <span className="text-[11px] text-[#636961]">
                Saved automatically for one-click logging
              </span>
            </div>

            <div>
              <label
                htmlFor="supplement-name-input"
                className="block text-xs font-semibold text-[#636961] mb-1.5"
              >
                Supplement name
              </label>
              <input
                id="supplement-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Vitamin D3 + K2, Daily Multi, Magnesium"
                className="w-full rounded-2xl bg-[#F4F3EC] border border-[#E7E5DC] px-4 py-3 text-sm text-[#17261C] placeholder:text-[#8E938B] focus:outline-none focus:border-[#17261C]"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#636961]">
                  Vitamins &amp; minerals in this supplement
                </span>
                <button
                  type="button"
                  onClick={() => setRows((prev) => [...prev, createBlankRow('magnesiumMg')])}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#E2EBC8] hover:bg-[#d7e4b6] text-xs font-semibold text-[#17261C] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add nutrient</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {rows.map((row, index) => {
                  const supportedUnits = getSupportedUnitsForNutrient(row.nutrient);
                  const canonicalDef = NUTRIENT_DEF_MAP[row.nutrient];
                  const numericAmt = Number(row.amount);
                  const previewCanonical =
                    Number.isFinite(numericAmt) && numericAmt > 0
                      ? convertNutrientToCanonical(row.nutrient, numericAmt, row.unit)
                      : 0;

                  return (
                    <div
                      key={row.id}
                      className="rounded-2xl bg-[#FAF9F5] border border-[#E7E5DC] p-3.5 space-y-2"
                    >
                      <div className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-12 sm:col-span-5">
                          <label htmlFor={`nutrient-select-${row.id}`} className="sr-only">
                            Nutrient {index + 1}
                          </label>
                          <select
                            id={`nutrient-select-${row.id}`}
                            value={row.nutrient}
                            onChange={(e) =>
                              handleNutrientChange(row.id, e.target.value as NutrientKey)
                            }
                            className="w-full rounded-xl bg-white border border-[#E7E5DC] px-3 py-2 text-xs font-semibold text-[#17261C] cursor-pointer focus:outline-none focus:border-[#17261C]"
                          >
                            {SUPPLEMENT_NUTRIENTS.map((def) => (
                              <option key={def.key} value={def.key}>
                                {def.label} ({def.unit})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="col-span-6 sm:col-span-3">
                          <label htmlFor={`nutrient-amt-${row.id}`} className="sr-only">
                            Dose amount
                          </label>
                          <input
                            id={`nutrient-amt-${row.id}`}
                            type="number"
                            step="any"
                            min={0}
                            value={row.amount}
                            onChange={(e) =>
                              setRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id ? { ...r, amount: e.target.value } : r
                                )
                              )
                            }
                            placeholder="Amount"
                            className="w-full rounded-xl bg-white border border-[#E7E5DC] px-3 py-2 text-xs font-bold text-[#17261C] tabular-nums focus:outline-none focus:border-[#17261C]"
                          />
                        </div>

                        <div className="col-span-4 sm:col-span-3">
                          <label htmlFor={`nutrient-unit-${row.id}`} className="sr-only">
                            Dose unit
                          </label>
                          <select
                            id={`nutrient-unit-${row.id}`}
                            value={row.unit}
                            onChange={(e) =>
                              setRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id
                                    ? { ...r, unit: e.target.value as NutrientUnit }
                                    : r
                                )
                              )
                            }
                            className="w-full rounded-xl bg-white border border-[#E7E5DC] px-2.5 py-2 text-xs font-semibold text-[#17261C] cursor-pointer focus:outline-none focus:border-[#17261C]"
                          >
                            {supportedUnits.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="col-span-2 sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            disabled={rows.length === 1}
                            onClick={() =>
                              setRows((prev) => prev.filter((r) => r.id !== row.id))
                            }
                            aria-label="Remove nutrient row"
                            className="p-2 rounded-full text-[#636961] hover:text-[#D95F3B] disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-[#636961] px-1">
                        <span>{canonicalDef.retentionNote}</span>
                        {previewCanonical > 0 && (
                          <span className="font-semibold text-[#235432] tabular-nums">
                            = {formatNutrientValue(previewCanonical)} {canonicalDef.unit}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full py-3.5 rounded-full bg-[#17261C] hover:bg-[#223629] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              {isSaving ? 'Saving supplement...' : 'Save & log supplement'}
            </button>
          </form>

          {/* Previously logged today */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-[#636961] uppercase tracking-wider">
              Logged today ({supplements.length})
            </h3>
            {supplements.length === 0 ? (
              <div className="bg-white rounded-2xl p-5 border border-[#E7E5DC] text-sm text-[#636961]">
                No supplements logged today yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {supplements.map((sup) => (
                  <div
                    key={sup.id}
                    className="bg-white rounded-2xl p-4 border border-[#E7E5DC] flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#E2EBC8] text-[#17261C] flex items-center justify-center shrink-0 mt-0.5">
                        <Pill className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display font-bold text-sm text-[#17261C]">
                          {sup.name}
                        </p>
                        <p className="text-xs text-[#636961] mt-1 tabular-nums">
                          {sup.nutrients
                            .map(
                              (n) =>
                                `${NUTRIENT_DEF_MAP[n.nutrient]?.label ?? n.nutrient}: ${n.amount} ${n.unit}`
                            )
                            .join(' · ')}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteSupplement(sup.id)}
                      aria-label={`Delete ${sup.name}`}
                      className="p-2 rounded-full text-[#636961] hover:text-[#D95F3B] hover:bg-[#F4F3EC] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
