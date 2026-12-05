import type { DayLog, MealSlot, PendingMealLog } from '../types/nutrition';

export interface LocalPendingMealBackup extends PendingMealLog {
  syncedToFirebase: boolean;
}

export function buildPendingMealRecord(input: {
  id?: string;
  userId: string;
  targetDateKey: string;
  requestedSlot: MealSlot | 'Auto';
  previewLabel: string;
  description?: string;
  imageBase64?: string;
  mimeType?: string;
  status?: PendingMealLog['status'];
  errorMessage?: string;
  retryCount?: number;
  nowIso?: string;
}): PendingMealLog {
  const now = input.nowIso ?? new Date().toISOString();
  const id = (
    input.id ?? `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  )
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 128);
  const cleanDescription = input.description?.trim().slice(0, 2000) || undefined;
  const cleanImageBase64 =
    input.imageBase64 && input.imageBase64.length <= 450000 ? input.imageBase64 : undefined;
  const cleanMime: PendingMealLog['mimeType'] = cleanImageBase64
    ? input.mimeType === 'image/jpeg' ||
      input.mimeType === 'image/png' ||
      input.mimeType === 'image/webp'
      ? input.mimeType
      : 'image/jpeg'
    : undefined;

  return {
    id,
    userId: input.userId,
    targetDateKey: input.targetDateKey,
    requestedSlot: input.requestedSlot,
    previewLabel: (input.previewLabel.trim() || cleanDescription || 'Meal photo').slice(0, 120),
    ...(cleanDescription ? { description: cleanDescription } : {}),
    ...(cleanImageBase64 ? { imageBase64: cleanImageBase64, mimeType: cleanMime } : {}),
    status: input.status ?? 'queued',
    ...(input.errorMessage ? { errorMessage: input.errorMessage.slice(0, 500) } : {}),
    retryCount: Math.max(0, Math.round(input.retryCount ?? 0)),
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Only returns true once the app has verified that the background-analyzed meal
 * actually exists inside the user's logged days array. Pending records in Firebase
 * are never deleted until this confirmation succeeds.
 */
export function isPendingMealConfirmationReady(job: PendingMealLog, days: DayLog[]): boolean {
  if (job.status !== 'completed' || !job.loggedMealId) {
    return false;
  }
  const day = days.find((d) => d.date === job.targetDateKey);
  if (!day) return false;
  return day.meals.some((m) => m.id === job.loggedMealId);
}

/**
 * Returns true if a failed pending meal should trigger the Retry / Remind / Decline popup now.
 */
export function isPendingMealActionableFailure(
  job: PendingMealLog,
  nowMs: number,
  sessionSnoozedIds: Set<string>
): boolean {
  if (job.status !== 'failed') return false;
  if (sessionSnoozedIds.has(job.id)) return false;
  if (job.remindAfter) {
    const remindMs = Date.parse(job.remindAfter);
    if (Number.isFinite(remindMs) && remindMs > nowMs) {
      return false;
    }
  }
  return true;
}

/**
 * Detects queued/processing pending meals left unfinished because a server restarted,
 * connection dropped mid-upload, or app closed during a serverless call.
 */
export function isPendingMealStaleInFlight(
  job: PendingMealLog,
  nowMs: number,
  activeLocalJobIds: Set<string>,
  staleThresholdMs = 95_000
): boolean {
  if (job.status !== 'queued' && job.status !== 'processing') return false;
  if (activeLocalJobIds.has(job.id)) return false;
  const updatedMs = Date.parse(job.updatedAt);
  if (!Number.isFinite(updatedMs)) return true;
  return nowMs - updatedMs >= staleThresholdMs;
}

/**
 * Merges cloud Firebase pendingMeals with local IndexedDB offline backups.
 */
export function mergePendingMealSources(
  firebaseJobs: PendingMealLog[],
  localBackups: LocalPendingMealBackup[]
): PendingMealLog[] {
  const byId = new Map<string, PendingMealLog>();
  for (const fb of firebaseJobs) {
    byId.set(fb.id, fb);
  }
  for (const local of localBackups) {
    const existing = byId.get(local.id);
    if (!existing) {
      byId.set(local.id, local);
    } else if (existing.status !== 'completed' && local.updatedAt > existing.updatedAt) {
      byId.set(local.id, local);
    }
  }
  return Array.from(byId.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function getAnalyzeMealJobEndpoint(configuredBaseUrl?: string): string {
  const clean = (configuredBaseUrl ?? '').trim().replace(/\/+$/, '');
  if (!clean) return '/api/analyze-meal-job';
  return `${clean}/api/analyze-meal-job`;
}
