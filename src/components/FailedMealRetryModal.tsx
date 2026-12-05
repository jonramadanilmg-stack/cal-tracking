import React, { useState } from 'react';
import { AlertTriangle, Clock, RefreshCw, Trash2 } from 'lucide-react';
import type { PendingMealLog } from '../types/nutrition';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

export type RemindLaterInterval = '30m' | '2h' | 'next_open';

interface FailedMealRetryModalProps {
  job: PendingMealLog | null;
  totalFailedCount: number;
  isRetrying: boolean;
  onAcceptRetry: (job: PendingMealLog) => void;
  onRemindLater: (job: PendingMealLog, interval: RemindLaterInterval) => void;
  onDecline: (job: PendingMealLog) => void;
}

export function FailedMealRetryModal({
  job,
  totalFailedCount,
  isRetrying,
  onAcceptRetry,
  onRemindLater,
  onDecline,
}: FailedMealRetryModalProps) {
  const [selectedInterval, setSelectedInterval] = useState<RemindLaterInterval>('30m');
  useBodyScrollLock(Boolean(job));

  if (!job) return null;

  const photoSrc =
    job.imageBase64 && job.mimeType
      ? `data:${job.mimeType};base64,${job.imageBase64}`
      : job.imageBase64
        ? `data:image/jpeg;base64,${job.imageBase64}`
        : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#17261C]/50 backdrop-blur-xs flex items-center justify-center p-4 pb-safe-screen pt-safe-screen"
      role="dialog"
      aria-modal="true"
      aria-label="Failed meal log retry"
      data-testid="failed-meal-retry-modal"
    >
      <div className="w-full max-w-md bg-white rounded-[28px] border border-[#E7E5DC] shadow-xl p-6 space-y-4 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#D95F3B]/15 text-[#8F3318] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#8F3318] uppercase tracking-wider">
                Log Recovery
              </p>
              <h2 className="font-display text-lg font-bold text-[#17261C]">
                Meal log failed
              </h2>
            </div>
          </div>
          {totalFailedCount > 1 && (
            <span className="px-2.5 py-1 rounded-full bg-[#F4F3EC] border border-[#E7E5DC] text-[11px] font-semibold text-[#636961] tabular-nums shrink-0">
              1 of {totalFailedCount}
            </span>
          )}
        </div>

        <p className="text-sm text-[#636961] leading-relaxed">
          Your meal prompt and photo were saved to Firebase so nothing was lost. Choose whether to retry logging now, remind you later, or decline and remove it.
        </p>

        {photoSrc && (
          <div className="rounded-2xl overflow-hidden border border-[#E7E5DC] bg-[#17261C]">
            <img
              src={photoSrc}
              alt="Saved meal log photo"
              referrerPolicy="no-referrer"
              className="w-full h-44 object-cover"
            />
          </div>
        )}

        <div className="rounded-2xl bg-[#FAF9F5] border border-[#E7E5DC] p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-[#636961]">
            <span className="font-semibold text-[#17261C]">
              {job.requestedSlot === 'Auto' ? 'Auto slot' : job.requestedSlot} · {job.targetDateKey}
            </span>
            {job.retryCount > 0 && (
              <span className="tabular-nums">Retries: {job.retryCount}</span>
            )}
          </div>
          {job.description ? (
            <p className="text-sm text-[#17261C] whitespace-pre-wrap break-words">
              {job.description}
            </p>
          ) : (
            <p className="text-sm text-[#17261C] font-medium">{job.previewLabel}</p>
          )}
          <div className="pt-1 border-t border-[#E7E5DC] text-xs text-[#8F3318]">
            {job.errorMessage || 'API request or internet connection failed.'}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-[#636961] uppercase tracking-wider">
            Remind me later delay
          </p>
          <div className="grid grid-cols-3 gap-1.5 bg-[#F4F3EC] p-1 rounded-full">
            {(
              [
                { value: '30m', label: '30 min' },
                { value: '2h', label: '2 hours' },
                { value: 'next_open', label: 'Next open' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={isRetrying}
                onClick={() => setSelectedInterval(opt.value)}
                className={`py-1.5 px-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  selectedInterval === opt.value
                    ? 'bg-white text-[#17261C] shadow-xs'
                    : 'text-[#636961] hover:text-[#17261C]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <button
            type="button"
            disabled={isRetrying}
            onClick={() => onAcceptRetry(job)}
            className="w-full py-3.5 px-5 rounded-full bg-[#17261C] hover:bg-[#223629] text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 text-[#B5E655] ${isRetrying ? 'animate-spin' : ''}`} />
            <span>{isRetrying ? 'Retrying...' : 'Accept & Retry'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isRetrying}
              onClick={() => onRemindLater(job, selectedInterval)}
              className="py-3 px-4 rounded-full bg-[#F4F3EC] hover:bg-[#EAE8DE] text-[#17261C] font-semibold text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Remind me later</span>
            </button>
            <button
              type="button"
              disabled={isRetrying}
              onClick={() => onDecline(job)}
              className="py-3 px-4 rounded-full bg-[#D95F3B]/10 hover:bg-[#D95F3B]/18 text-[#8F3318] font-semibold text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Decline</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
