import React from 'react';
import { Ban, Clock, Loader2, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { AccessRequest, UserProfile } from '../types/nutrition';
import { AI_STRICTNESS_MAP, calculateAdaptiveTargets, formatCalories, getCoachDefinition } from '../utils/nutrition';

interface AccessGateScreenProps {
  userEmail: string;
  profile: UserProfile;
  accessRequest: AccessRequest | null;
  accessRequestLoaded: boolean;
  isSubmitting: boolean;
  error?: string | null;
  onRequestAuthorization: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function AccessGateScreen({
  userEmail,
  profile,
  accessRequest,
  accessRequestLoaded,
  isSubmitting,
  error,
  onRequestAuthorization,
  onSignOut,
}: AccessGateScreenProps) {
  const coach = getCoachDefinition(profile.selectedCoach);
  const strictness = AI_STRICTNESS_MAP[profile.aiStrictness ?? 'normal'] ?? AI_STRICTNESS_MAP.normal;
  const targets = calculateAdaptiveTargets(profile, false);

  const status = accessRequest?.status ?? null;
  const isDenied = status === 'denied';
  const isBlocked = status === 'blocked';
  const isPending = status === 'pending';

  return (
    <div className="min-h-[100dvh] bg-[#F4F3EC] text-[#17261C] flex items-center justify-center px-5 sm:px-8 pt-safe-screen pb-safe-screen">
      <div className="w-full max-w-lg bg-white rounded-[32px] p-7 sm:p-9 border border-[#E7E5DC] shadow-sm space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/app-icon.png"
              alt="Tramonto AI icon"
              className="w-10 h-10 rounded-2xl bg-black object-cover shrink-0"
            />
            <div>
              <span className="font-display text-lg font-extrabold tracking-tight text-[#17261C] block leading-none">
                Tramonto{' '}
                <span className="bg-gradient-to-b from-[#ffc800] to-[#ff8a00] bg-clip-text text-transparent">
                  AI
                </span>
              </span>
              <span className="text-xs text-[#636961] block mt-0.5 truncate max-w-[210px]">
                {userEmail}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void onSignOut()}
            className="px-3.5 py-2 rounded-full bg-[#FAF9F5] border border-[#E7E5DC] hover:bg-[#F0EEE6] text-xs font-semibold text-[#17261C] flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>

        {!accessRequestLoaded ? (
          <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#17261C]" />
            <p className="text-sm text-[#636961]">Checking account authorization status...</p>
          </div>
        ) : (
          <>
            <div className="rounded-2xl bg-[#FAF9F5] border border-[#E7E5DC] p-4 flex items-center gap-4">
              <div className="relative w-14 h-14 rounded-2xl bg-white border border-[#E7E5DC] overflow-hidden shrink-0">
                <img
                  src={coach.imagePath}
                  alt={coach.name}
                  className="w-full h-full object-contain object-bottom"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-white to-transparent"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#4D6D29]">Profile tailored</p>
                <p className="font-display font-bold text-sm text-[#17261C] truncate mt-0.5">
                  Coach: {coach.name} · Strictness: {strictness.label}
                </p>
                <p className="text-xs text-[#636961] tabular-nums mt-0.5">
                  Daily baseline: {formatCalories(targets.baseCalories)} kcal · {targets.protein}g
                  protein
                </p>
              </div>
            </div>

            {isDenied ? (
              <div className="space-y-3" role="alert">
                <div className="w-11 h-11 rounded-2xl bg-[#D95F3B]/15 text-[#B43E1A] flex items-center justify-center">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#17261C]">
                  Access denied
                </h1>
                <p className="text-sm text-[#636961] leading-relaxed">
                  Your authorization request for <span className="font-semibold text-[#17261C]">{userEmail}</span> was denied by an administrator. You cannot proceed inside Tramonto AI.
                </p>
              </div>
            ) : isBlocked ? (
              <div className="space-y-3" role="alert">
                <div className="w-11 h-11 rounded-2xl bg-[#D95F3B]/15 text-[#B43E1A] flex items-center justify-center">
                  <Ban className="w-5 h-5" />
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#17261C]">
                  Access blocked
                </h1>
                <p className="text-sm text-[#636961] leading-relaxed">
                  An administrator has blocked <span className="font-semibold text-[#17261C]">{userEmail}</span> from accessing Tramonto AI. Sign out or contact an administrator if access should be restored.
                </p>
              </div>
            ) : isPending ? (
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-[#E2EBC8] text-[#235432] flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#17261C]">
                  Authorization requested
                </h1>
                <p className="text-sm text-[#636961] leading-relaxed">
                  Your request has been sent for <span className="font-semibold text-[#17261C]">{userEmail}</span>. As soon as an administrator approves your account, Tramonto AI will open automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="w-11 h-11 rounded-2xl bg-[#17261C] text-[#B5E655] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#17261C]">
                  Authorization required
                </h1>
                <p className="text-sm text-[#636961] leading-relaxed">
                  Your Tramonto AI setup is complete. Request access below so an administrator can approve your account before entering the workspace.
                </p>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="bg-[#D95F3B]/12 border border-[#D95F3B]/30 text-[#8F3318] rounded-2xl px-4 py-3 text-sm"
              >
                {error}
              </div>
            )}

            {!status && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void onRequestAuthorization()}
                className="w-full h-14 rounded-full bg-[#17261C] hover:bg-[#223629] disabled:opacity-60 text-white font-display font-semibold text-base transition-colors cursor-pointer flex items-center justify-center gap-2.5"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin text-[#B5E655]" />}
                <span>{isSubmitting ? 'Submitting request...' : 'Require authorisation'}</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
