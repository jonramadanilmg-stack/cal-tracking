import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Calendar, Check, Clock, Loader2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import {
  clearTodayCoachMessages,
  deleteCoachMessages,
  deleteFoodLibraryItem,
  deletePendingMeal,
  deleteSavedSupplement,
  ensureUserProfile,
  markCoachMessagesCompacted,
  saveCoachDailySummary,
  saveCoachMessage,
  saveDayLog,
  saveFoodLibraryItem,
  savePendingMeal,
  saveSavedSupplement,
  submitAccessRequest,
  subscribeToAllAccessRequests,
  subscribeToCoachMemory,
  subscribeToCoachMessages,
  subscribeToDays,
  subscribeToFoodLibrary,
  subscribeToOwnAccessRequest,
  subscribeToPendingMeals,
  subscribeToSavedSupplements,
  subscribeToUserProfile,
  updateAccessRequestStatus,
  updateCoachMessageContent,
  updatePendingMealStatus,
  updateUserProfile,
} from './services/firestoreService';
import type {
  AccessRequest,
  AccessRequestStatus,
  CoachDailySummary,
  CoachMessage,
  DayLog,
  FoodItem,
  FoodLibraryCandidate,
  FoodLibraryItem,
  LoggedMeal,
  MealAnalysisJob,
  MealSlot,
  PendingMealLog,
  SavedSupplement,
  SupplementEntry,
  UserProfile,
} from './types/nutrition';
import {
  calculateAdaptiveTargets,
  calculateDayTotals,
  calculateRemaining,
  computeStreakDays,
  computeWeeklyCalorieBudget,
  createEmptyDayLog,
  findMatchingFoodLibraryItem,
  findUnloggedYesterdayPromptCandidate,
  formatCalories,
  getCoachBranchState,
  getCoachDefinition,
  getCoachMessageDeletionIds,
  getKosovoDateInfo,
  hasSubstantiveCoachContent,
  isAdminEmail,
  parseApiJsonResponse,
  recalculateMealFromItems,
  suggestMealSlotFromKosovoHour,
  type UnloggedYesterdayCandidate,
} from './utils/nutrition';
import {
  buildPendingMealRecord,
  getAnalyzeMealJobEndpoint,
  isPendingMealActionableFailure,
  isPendingMealConfirmationReady,
  isPendingMealStaleInFlight,
  mergePendingMealSources,
  type LocalPendingMealBackup,
} from './utils/pendingMealHelpers';
import {
  getLocalPendingMeals,
  removeLocalPendingMeal,
  saveLocalPendingMeal,
} from './utils/offlineMealStore';
import { AuthScreen } from './components/AuthScreen';
import { OnboardingFlow } from './components/OnboardingFlow';
import { AccessGateScreen } from './components/AccessGateScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navigation, type AppTab } from './components/Navigation';
import { TodayView } from './components/TodayView';
import { InsightsView } from './components/InsightsView';
import { CoachView } from './components/CoachView';
import { ProfileView } from './components/ProfileView';
import { DiaryModal } from './components/DiaryModal';
import { LogMealModal, type BackgroundMealAnalysisRequest } from './components/LogMealModal';
import {
  FailedMealRetryModal,
  type RemindLaterInterval,
} from './components/FailedMealRetryModal';
import { SplashScreen } from './components/SplashScreen';

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  let timer: number | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = window.setTimeout(() => reject(new Error(message)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) {
      window.clearTimeout(timer);
    }
  }
}

function TramontoAppShell() {
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('nosplash') !== '1';
  });
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [days, setDays] = useState<DayLog[]>([]);
  const [daysLoaded, setDaysLoaded] = useState(false);
  const [savedSupplements, setSavedSupplements] = useState<SavedSupplement[]>([]);
  const [foodLibrary, setFoodLibrary] = useState<FoodLibraryItem[]>([]);
  const [coachMessages, setCoachMessages] = useState<CoachMessage[]>([]);
  const [coachMemories, setCoachMemories] = useState<CoachDailySummary[]>([]);

  const [accessRequest, setAccessRequest] = useState<AccessRequest | null>(null);
  const [accessRequestLoaded, setAccessRequestLoaded] = useState(false);
  const [isSubmittingAccessRequest, setIsSubmittingAccessRequest] = useState(false);
  const [accessRequestError, setAccessRequestError] = useState<string | null>(null);
  const [adminRequests, setAdminRequests] = useState<AccessRequest[]>([]);

  const [kosovoInfo, setKosovoInfo] = useState(() => getKosovoDateInfo());
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [backgroundJobs, setBackgroundJobs] = useState<MealAnalysisJob[]>([]);
  const [firebasePendingMeals, setFirebasePendingMeals] = useState<PendingMealLog[]>([]);
  const [localPendingBackups, setLocalPendingBackups] = useState<LocalPendingMealBackup[]>([]);
  const [sessionSnoozedPendingIds, setSessionSnoozedPendingIds] = useState<Set<string>>(
    () => new Set()
  );
  const [forceReviewPendingId, setForceReviewPendingId] = useState<string | null>(null);
  const [retryingPendingId, setRetryingPendingId] = useState<string | null>(null);
  const [nowTickMs, setNowTickMs] = useState<number>(() => Date.now());

  // Full-screen overlay & modal states
  const [diaryOpen, setDiaryOpen] = useState(false);
  const [diarySlot, setDiarySlot] = useState<MealSlot | undefined>(undefined);
  const [diaryDateKey, setDiaryDateKey] = useState<string | null>(null);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logModalSlot, setLogModalSlot] = useState<MealSlot | 'Auto'>('Auto');
  const [logModalDateKey, setLogModalDateKey] = useState<string | null>(null);
  const [pendingCoachPrompt, setPendingCoachPrompt] = useState<string | null>(null);
  const [dismissedYesterdayDates, setDismissedYesterdayDates] = useState<Set<string>>(
    () => new Set()
  );
  const [isSavingYesterdayChoice, setIsSavingYesterdayChoice] = useState(false);

  const compactingDatesRef = useRef<Set<string>>(new Set());
  const confirmingDeleteIdsRef = useRef<Set<string>>(new Set());
  const shownLoggedToastIdsRef = useRef<Set<string>>(new Set());
  const inFlightClientJobIdsRef = useRef<Set<string>>(new Set());
  const staleMarkedIdsRef = useRef<Set<string>>(new Set());
  const isAdmin = isAdminEmail(authUser?.email);

  useEffect(() => {
    if (!showSplash && typeof document !== 'undefined') {
      document.getElementById('pre-splash')?.remove();
    }
  }, [showSplash]);

  // Refresh clock every 30s so timed meal retry reminders and stale checks update automatically
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowTickMs(Date.now());
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Live refs so concurrent background meal analyses never write over stale closure state
  const authUserRef = useRef<User | null>(null);
  const profileRef = useRef<UserProfile | null>(null);
  const daysRef = useRef<DayLog[]>([]);
  const foodLibraryRef = useRef<FoodLibraryItem[]>([]);
  const todayKeyRef = useRef<string>(kosovoInfo.dateKey);

  useEffect(() => {
    authUserRef.current = authUser;
  }, [authUser]);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    daysRef.current = days;
  }, [days]);

  useEffect(() => {
    foodLibraryRef.current = foodLibrary;
  }, [foodLibrary]);

  useEffect(() => {
    todayKeyRef.current = kosovoInfo.dateKey;
  }, [kosovoInfo.dateKey]);

  // Refresh Kosovo local time every 60s so date transitions are accurate
  useEffect(() => {
    const id = window.setInterval(() => {
      setKosovoInfo(getKosovoDateInfo());
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Auth state listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setProfile(null);
        setDays([]);
        setDaysLoaded(false);
        setDiaryDateKey(null);
        setLogModalDateKey(null);
        setDismissedYesterdayDates(new Set());
        setSavedSupplements([]);
        setFoodLibrary([]);
        setCoachMessages([]);
        setCoachMemories([]);
        setBackgroundJobs([]);
        setFirebasePendingMeals([]);
        setLocalPendingBackups([]);
        setSessionSnoozedPendingIds(new Set());
        setForceReviewPendingId(null);
        setRetryingPendingId(null);
        confirmingDeleteIdsRef.current.clear();
        shownLoggedToastIdsRef.current.clear();
        inFlightClientJobIdsRef.current.clear();
        staleMarkedIdsRef.current.clear();
        setAccessRequest(null);
        setAccessRequestLoaded(false);
        setAccessRequestError(null);
        setAdminRequests([]);
        return;
      }
      try {
        const ensured = await ensureUserProfile(user);
        setProfile(ensured);
      } catch (err) {
        setErrorBanner(
          err instanceof Error ? err.message : 'Unable to initialize your profile.'
        );
      }
    });
    return () => unsub();
  }, []);

  // Firestore real-time subscriptions once authenticated
  useEffect(() => {
    if (!authUser) return;
    const uid = authUser.uid;
    const userIsAdmin = isAdminEmail(authUser.email);
    const handleSubErr = (err: Error) => {
      setErrorBanner(err.message);
    };

    void getLocalPendingMeals(uid).then((backups) => {
      if (authUserRef.current?.uid === uid) {
        setLocalPendingBackups(backups);
      }
    });

    setDaysLoaded(false);
    const unsubProfile = subscribeToUserProfile(
      uid,
      (p) => {
        if (p) setProfile(p);
      },
      handleSubErr
    );
    const unsubDays = subscribeToDays(
      uid,
      (loadedDays) => {
        setDays(loadedDays);
        setDaysLoaded(true);
      },
      handleSubErr
    );
    const unsubSavedSupplements = subscribeToSavedSupplements(
      uid,
      setSavedSupplements,
      handleSubErr
    );
    const unsubFoodLibrary = subscribeToFoodLibrary(uid, setFoodLibrary, handleSubErr);
    const unsubPendingMeals = subscribeToPendingMeals(
      uid,
      setFirebasePendingMeals,
      handleSubErr
    );
    const unsubMessages = subscribeToCoachMessages(uid, setCoachMessages, handleSubErr);
    const unsubMemory = subscribeToCoachMemory(uid, setCoachMemories, handleSubErr);

    let unsubOwnAccess: (() => void) | null = null;
    if (!userIsAdmin) {
      setAccessRequestLoaded(false);
      unsubOwnAccess = subscribeToOwnAccessRequest(
        uid,
        (req) => {
          setAccessRequest(req);
          setAccessRequestLoaded(true);
        },
        (err) => {
          setAccessRequestLoaded(true);
          setAccessRequestError(err.message);
        }
      );
    } else {
      setAccessRequestLoaded(true);
    }

    let unsubAdminRequests: (() => void) | null = null;
    if (userIsAdmin) {
      unsubAdminRequests = subscribeToAllAccessRequests(setAdminRequests, handleSubErr);
    }

    return () => {
      unsubProfile();
      unsubDays();
      unsubSavedSupplements();
      unsubFoodLibrary();
      unsubPendingMeals();
      unsubMessages();
      unsubMemory();
      unsubOwnAccess?.();
      unsubAdminRequests?.();
    };
  }, [authUser]);

  const handleSignInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('today');
  };

  const todayKey = kosovoInfo.dateKey;
  const todayLog = useMemo(() => {
    if (!authUser) return null;
    return days.find((d) => d.date === todayKey) ?? createEmptyDayLog(authUser.uid, todayKey);
  }, [authUser, days, todayKey]);

  // Compact uncompacted past-day coach transcripts into CoachDailySummary records
  const handleCompactPastDays = useCallback(async () => {
    if (!authUser) return;
    const existingSummaryDates = new Set(coachMemories.map((m) => m.dateKey));
    const byPastDate = new Map<string, CoachMessage[]>();

    for (const msg of coachMessages) {
      if (msg.dateKey < todayKey && !msg.compacted && !existingSummaryDates.has(msg.dateKey)) {
        const list = byPastDate.get(msg.dateKey) ?? [];
        list.push(msg);
        byPastDate.set(msg.dateKey, list);
      }
    }

    for (const [dateKey, msgs] of byPastDate.entries()) {
      if (compactingDatesRef.current.has(dateKey)) continue;
      compactingDatesRef.current.add(dateKey);
      try {
        if (!hasSubstantiveCoachContent(msgs)) {
          await markCoachMessagesCompacted(
            authUser.uid,
            msgs.map((m) => m.id)
          );
          continue;
        }

        const res = await fetch('/api/coach/compact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            dateKey,
            messages: msgs.map((m) => ({ role: m.role, content: m.content })),
            coachName: getCoachDefinition(profileRef.current?.selectedCoach).name,
          }),
        });
        if (!res.ok) continue;
        const data = await parseApiJsonResponse<{ worthSaving?: boolean; summary?: string }>(res);
        const cleanSummary = (data.summary ?? '').trim();
        if (data.worthSaving !== false && cleanSummary.length > 0) {
          await saveCoachDailySummary(authUser.uid, {
            userId: authUser.uid,
            dateKey,
            summary: cleanSummary,
            messageCount: msgs.length,
            compactedAt: new Date().toISOString(),
          });
        }
        await markCoachMessagesCompacted(
          authUser.uid,
          msgs.map((m) => m.id)
        );
      } catch (err) {
        console.error('Compaction failed for', dateKey, err);
      } finally {
        compactingDatesRef.current.delete(dateKey);
      }
    }
  }, [authUser, coachMemories, coachMessages, todayKey]);

  useEffect(() => {
    if (authUser && coachMessages.some((m) => m.dateKey < todayKey && !m.compacted)) {
      void handleCompactPastDays();
    }
  }, [authUser, coachMessages, handleCompactPastDays, todayKey]);

  const handleUpdateProfile = async (partial: Partial<UserProfile>) => {
    if (!authUser || !profile) return;
    try {
      const updated = await updateUserProfile(authUser.uid, profile, partial);
      setProfile(updated);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to save profile update.');
    }
  };

  const handleCompleteOnboarding = async (updates: Partial<UserProfile>) => {
    if (!authUser || !profile) return;
    const updated = await updateUserProfile(authUser.uid, profile, {
      ...updates,
      onboardingCompleted: true,
    });
    setProfile(updated);
  };

  const handleRequestAuthorization = async () => {
    if (!authUser || !profile || isSubmittingAccessRequest) return;
    setAccessRequestError(null);
    setIsSubmittingAccessRequest(true);
    try {
      const submitted = await submitAccessRequest(authUser, profile);
      setAccessRequest(submitted);
    } catch (err) {
      setAccessRequestError(
        err instanceof Error ? err.message : 'Failed to submit authorization request.'
      );
    } finally {
      setIsSubmittingAccessRequest(false);
    }
  };

  const handleUpdateAccessStatus = async (
    targetUserId: string,
    status: AccessRequestStatus
  ) => {
    if (!authUser || !isAdmin || !authUser.email) return;
    try {
      await updateAccessRequestStatus(targetUserId, status, authUser.email);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to update access request status.'
      );
    }
  };

  const handleSaveFoodLibraryItem = useCallback(
    async (candidate: FoodLibraryCandidate, existingItem?: FoodLibraryItem | null) => {
      const user = authUserRef.current;
      if (!user) return;
      try {
        const match =
          existingItem ?? findMatchingFoodLibraryItem(candidate.name, foodLibraryRef.current);
        const saved = await saveFoodLibraryItem(user.uid, candidate, match);
        foodLibraryRef.current = [
          ...foodLibraryRef.current.filter((f) => f.id !== saved.id),
          saved,
        ];
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to save Food Library item.';
        setErrorBanner(msg);
        throw err instanceof Error ? err : new Error(msg);
      }
    },
    []
  );

  const handleDeleteFoodLibraryItem = async (itemId: string) => {
    if (!authUser) return;
    try {
      await deleteFoodLibraryItem(authUser.uid, itemId);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to delete Food Library item.');
    }
  };

  const handleAddMeal = useCallback(
    async (
      payload: {
        slot: MealSlot;
        title: string;
        items: FoodItem[];
      },
      targetDateKey?: string
    ) => {
      const user = authUserRef.current;
      if (!user) return;
      const dateKey = targetDateKey ?? todayKeyRef.current;
      const existingDay =
        daysRef.current.find((d) => d.date === dateKey) ?? createEmptyDayLog(user.uid, dateKey);

      const totals = recalculateMealFromItems(payload.items);
      const newMeal: LoggedMeal = {
        id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        slot: payload.slot,
        title: payload.title,
        items: payload.items,
        totalCalories: totals.calories,
        totalProtein: totals.protein,
        totalCarbs: totals.carbs,
        totalFat: totals.fat,
        totalFiber: totals.fiber,
        totalPotassiumMg: totals.potassiumMg,
        totalSodiumMg: totals.sodiumMg,
        totalSugarG: totals.sugarG,
        micronutrients: totals.micronutrients,
        loggedAt: new Date().toISOString(),
      };

      const updatedLog: DayLog = {
        ...existingDay,
        meals: [...existingDay.meals, newMeal],
        confirmedFasting: false,
      };

      // Update live ref immediately so back-to-back background logs append safely
      daysRef.current = [
        ...daysRef.current.filter((d) => d.date !== dateKey),
        updatedLog,
      ];

      await saveDayLog(user.uid, updatedLog);
    },
    []
  );

  const upsertLocalBackupState = useCallback(
    async (uid: string, backup: LocalPendingMealBackup) => {
      await saveLocalPendingMeal(uid, backup);
      setLocalPendingBackups((prev) => [...prev.filter((b) => b.id !== backup.id), backup]);
    },
    []
  );

  const removeLocalBackupState = useCallback(async (uid: string, jobId: string) => {
    await removeLocalPendingMeal(uid, jobId);
    setLocalPendingBackups((prev) => prev.filter((b) => b.id !== jobId));
  }, []);

  const mergedPendingMeals = useMemo(
    () => mergePendingMealSources(firebasePendingMeals, localPendingBackups),
    [firebasePendingMeals, localPendingBackups]
  );

  // Sync any offline IndexedDB meal backups to Firebase once back online
  const syncUnsyncedLocalBackups = useCallback(async () => {
    const user = authUserRef.current;
    if (!user) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    const unsynced = localPendingBackups.filter((b) => !b.syncedToFirebase);
    if (unsynced.length === 0) return;

    for (const backup of unsynced) {
      try {
        const { syncedToFirebase: _ignored, ...cleanRecord } = backup;
        await withTimeout(
          savePendingMeal(user.uid, cleanRecord),
          5000,
          'Timed out syncing pending meal to Firebase.'
        );
        await upsertLocalBackupState(user.uid, { ...backup, syncedToFirebase: true });
      } catch {
        // Retry on next online transition or app open
      }
    }
  }, [localPendingBackups, upsertLocalBackupState]);

  useEffect(() => {
    void syncUnsyncedLocalBackups();
    const handleOnline = () => {
      setNowTickMs(Date.now());
      void syncUnsyncedLocalBackups();
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [syncUnsyncedLocalBackups]);

  // Confirmation-before-delete: never delete a pending meal from Firebase until the app
  // confirms the analyzed meal record is saved in the target DayLog.
  useEffect(() => {
    if (!authUser || !daysLoaded) return;
    const uid = authUser.uid;

    for (const job of mergedPendingMeals) {
      if (!isPendingMealConfirmationReady(job, days)) continue;

      if (!shownLoggedToastIdsRef.current.has(job.id)) {
        shownLoggedToastIdsRef.current.add(job.id);
        const toastId = `logged-${job.id}`;
        const toast: MealAnalysisJob = {
          id: toastId,
          label: job.previewLabel,
          requestedSlot: job.requestedSlot,
          predictedSlot: job.loggedMealSlot ?? 'Snacks',
          status: 'logged',
          mealTitle: job.loggedMealTitle ?? job.previewLabel,
          mealSlot: job.loggedMealSlot ?? 'Snacks',
          calories: job.loggedCalories ?? 0,
          targetDateKey: job.targetDateKey,
          pendingMealId: job.id,
        };
        setBackgroundJobs((prev) => [...prev.filter((p) => p.id !== toastId), toast].slice(-3));
        window.setTimeout(() => {
          setBackgroundJobs((prev) =>
            prev.filter((p) => !(p.id === toastId && p.status === 'logged'))
          );
        }, 9000);
      }

      if (confirmingDeleteIdsRef.current.has(job.id)) continue;
      confirmingDeleteIdsRef.current.add(job.id);

      void (async () => {
        try {
          await removeLocalBackupState(uid, job.id);
          await deletePendingMeal(uid, job.id);
          setFirebasePendingMeals((prev) => prev.filter((p) => p.id !== job.id));
        } catch {
          confirmingDeleteIdsRef.current.delete(job.id);
        }
      })();
    }
  }, [authUser, days, daysLoaded, mergedPendingMeals, removeLocalBackupState]);

  // Recover orphaned queued/processing jobs after crashes, reloads, or aborted uploads
  useEffect(() => {
    if (!authUser) return;
    const uid = authUser.uid;

    for (const job of mergedPendingMeals) {
      if (staleMarkedIdsRef.current.has(job.id)) continue;
      if (!isPendingMealStaleInFlight(job, nowTickMs, inFlightClientJobIdsRef.current)) continue;

      staleMarkedIdsRef.current.add(job.id);
      const staleMsg =
        'Connection or server task was interrupted before completion. Your prompt and photo are ready to retry.';

      void (async () => {
        await upsertLocalBackupState(uid, {
          ...job,
          status: 'failed',
          errorMessage: staleMsg,
          updatedAt: new Date().toISOString(),
          syncedToFirebase: false,
        });
        try {
          await updatePendingMealStatus(uid, job.id, {
            status: 'failed',
            errorMessage: staleMsg,
          });
          await upsertLocalBackupState(uid, {
            ...job,
            status: 'failed',
            errorMessage: staleMsg,
            updatedAt: new Date().toISOString(),
            syncedToFirebase: true,
          });
        } catch {
          // Will sync when online; IndexedDB already preserves failed state for immediate retry popup
        }
      })();
    }
  }, [authUser, mergedPendingMeals, nowTickMs, upsertLocalBackupState]);

  const dispatchMealJob = useCallback(
    async (record: PendingMealLog) => {
      const user = authUserRef.current;
      if (!user) return;
      const uid = user.uid;

      staleMarkedIdsRef.current.delete(record.id);
      inFlightClientJobIdsRef.current.add(record.id);

      const markJobFailed = async (errorMessage: string, syncedToFirebase: boolean) => {
        const failedAt = new Date().toISOString();
        await upsertLocalBackupState(uid, {
          ...record,
          status: 'failed',
          errorMessage,
          updatedAt: failedAt,
          syncedToFirebase,
        });
        if (syncedToFirebase) {
          try {
            await updatePendingMealStatus(uid, record.id, {
              status: 'failed',
              errorMessage,
            });
          } catch {
            // Keep local failed copy so Retry modal still opens cleanly
            await upsertLocalBackupState(uid, {
              ...record,
              status: 'failed',
              errorMessage,
              updatedAt: failedAt,
              syncedToFirebase: false,
            });
          }
        }
      };

      // Step 1: Write immediately to local IndexedDB so Wi-Fi drops never lose prompt or photo
      await upsertLocalBackupState(uid, {
        ...record,
        status: 'queued',
        syncedToFirebase: false,
      });

      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      if (isOffline) {
        inFlightClientJobIdsRef.current.delete(record.id);
        await markJobFailed(
          'No internet connection while logging. Your prompt and photo were saved and can be retried anytime.',
          false
        );
        return;
      }

      // Step 2: Persist prompt and compressed photo to Firebase before starting AI call
      let persistedInFirebase = false;
      try {
        await withTimeout(
          savePendingMeal(uid, record),
          5500,
          'Could not reach Firebase to back up your meal log.'
        );
        persistedInFirebase = true;
        await upsertLocalBackupState(uid, {
          ...record,
          status: 'queued',
          syncedToFirebase: true,
        });
      } catch (err) {
        inFlightClientJobIdsRef.current.delete(record.id);
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to save pending meal to Firebase due to a network error.';
        await markJobFailed(msg, false);
        return;
      }

      // Step 3: Dispatch to Railway background worker (returns 202 immediately) or Vercel sync fallback
      try {
        const idToken = await user.getIdToken();
        const activeProfile = profileRef.current;
        const endpoint = getAnalyzeMealJobEndpoint(import.meta.env.VITE_BACKGROUND_SERVER_URL);

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            jobId: record.id,
            targetDateKey: record.targetDateKey,
            imageBase64: record.imageBase64,
            mimeType: record.mimeType,
            description: record.description,
            mealSlot: record.requestedSlot === 'Auto' ? undefined : record.requestedSlot,
            foodLibrary: foodLibraryRef.current,
            profileContext: activeProfile
              ? {
                  calorieBlockers: activeProfile.calorieBlockers,
                  aiNotes: activeProfile.aiNotes,
                }
              : undefined,
          }),
        });

        const data = await parseApiJsonResponse<{
          accepted?: boolean;
          mode?: 'background' | 'sync';
          jobId?: string;
          loggedMealId?: string;
          mealTitle?: string;
          mealSlot?: MealSlot;
          totalCalories?: number;
          error?: string;
        }>(res);

        if (data.mode === 'sync' && data.loggedMealId) {
          await upsertLocalBackupState(uid, {
            ...record,
            status: 'completed',
            loggedMealId: data.loggedMealId,
            loggedMealTitle: data.mealTitle ?? record.previewLabel,
            loggedMealSlot: data.mealSlot,
            loggedCalories: data.totalCalories,
            updatedAt: new Date().toISOString(),
            syncedToFirebase: true,
          });
        } else {
          // Railway accepted the job with HTTP 202 and will process + save to Firestore even if the app closes.
          await upsertLocalBackupState(uid, {
            ...record,
            status: 'processing',
            updatedAt: new Date().toISOString(),
            syncedToFirebase: true,
          });
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Background meal logging failed due to an API or network error.';
        await markJobFailed(msg, persistedInFirebase);
      } finally {
        inFlightClientJobIdsRef.current.delete(record.id);
      }
    },
    [upsertLocalBackupState]
  );

  const handleStartBackgroundAnalysis = useCallback(
    (request: BackgroundMealAnalysisRequest, targetDateKeyOverride?: string) => {
      const user = authUserRef.current;
      if (!user) return;
      const targetDateKey = targetDateKeyOverride ?? todayKeyRef.current;
      const record = buildPendingMealRecord({
        userId: user.uid,
        targetDateKey,
        requestedSlot: request.requestedSlot,
        previewLabel: request.previewLabel,
        description: request.description,
        imageBase64: request.imageBase64,
        mimeType: request.mimeType,
      });

      void dispatchMealJob(record);
    },
    [dispatchMealJob]
  );

  const handleAcceptRetryPendingMeal = useCallback(
    async (job: PendingMealLog) => {
      if (!authUser) return;
      setRetryingPendingId(job.id);
      setForceReviewPendingId((prev) => (prev === job.id ? null : prev));
      setSessionSnoozedPendingIds((prev) => {
        const next = new Set(prev);
        next.delete(job.id);
        return next;
      });
      try {
        const retriedRecord: PendingMealLog = {
          ...job,
          status: 'queued',
          errorMessage: undefined,
          remindAfter: null,
          retryCount: (job.retryCount || 0) + 1,
          updatedAt: new Date().toISOString(),
        };
        await dispatchMealJob(retriedRecord);
      } finally {
        setRetryingPendingId(null);
      }
    },
    [authUser, dispatchMealJob]
  );

  const handleRemindLaterPendingMeal = useCallback(
    async (job: PendingMealLog, interval: RemindLaterInterval) => {
      if (!authUser) return;
      setForceReviewPendingId((prev) => (prev === job.id ? null : prev));

      if (interval === 'next_open') {
        setSessionSnoozedPendingIds((prev) => new Set(prev).add(job.id));
        const updated: LocalPendingMealBackup = {
          ...job,
          remindAfter: null,
          updatedAt: new Date().toISOString(),
          syncedToFirebase: false,
        };
        await upsertLocalBackupState(authUser.uid, updated);
        try {
          await updatePendingMealStatus(authUser.uid, job.id, { remindAfter: null });
          await upsertLocalBackupState(authUser.uid, { ...updated, syncedToFirebase: true });
        } catch {
          // Offline safe: session snooze keeps modal hidden until next open
        }
        return;
      }

      const delayMs = interval === '30m' ? 30 * 60_000 : 2 * 60 * 60_000;
      const remindAfterIso = new Date(Date.now() + delayMs).toISOString();
      setSessionSnoozedPendingIds((prev) => {
        const next = new Set(prev);
        next.delete(job.id);
        return next;
      });

      const updated: LocalPendingMealBackup = {
        ...job,
        remindAfter: remindAfterIso,
        updatedAt: new Date().toISOString(),
        syncedToFirebase: false,
      };
      await upsertLocalBackupState(authUser.uid, updated);
      try {
        await updatePendingMealStatus(authUser.uid, job.id, { remindAfter: remindAfterIso });
        await upsertLocalBackupState(authUser.uid, { ...updated, syncedToFirebase: true });
      } catch {
        // Offline safe: remindAfter persisted locally
      }
    },
    [authUser, upsertLocalBackupState]
  );

  const handleDeclinePendingMeal = useCallback(
    async (job: PendingMealLog) => {
      if (!authUser) return;
      setForceReviewPendingId((prev) => (prev === job.id ? null : prev));
      setSessionSnoozedPendingIds((prev) => {
        const next = new Set(prev);
        next.delete(job.id);
        return next;
      });
      await removeLocalBackupState(authUser.uid, job.id);
      try {
        await deletePendingMeal(authUser.uid, job.id);
        setFirebasePendingMeals((prev) => prev.filter((p) => p.id !== job.id));
      } catch (err) {
        setErrorBanner(
          err instanceof Error ? err.message : 'Unable to delete declined meal from Firebase.'
        );
      }
    },
    [authUser, removeLocalBackupState]
  );

  const handleAddSupplement = async (entry: SupplementEntry) => {
    if (!authUser || !todayLog) return;
    try {
      const now = new Date().toISOString();
      const existingTemplate = savedSupplements.find(
        (s) => s.name.trim().toLowerCase() === entry.name.trim().toLowerCase()
      );

      await saveDayLog(authUser.uid, {
        ...todayLog,
        supplements: [...(todayLog.supplements ?? []), entry],
      });

      await saveSavedSupplement(authUser.uid, {
        id: existingTemplate?.id ?? `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: entry.name.trim(),
        nutrients: entry.nutrients,
        createdAt: existingTemplate?.createdAt ?? now,
        updatedAt: now,
      });
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to save supplement.');
    }
  };

  const handleQuickLogSavedSupplement = async (template: SavedSupplement) => {
    if (!authUser || !todayLog) return;
    try {
      const entry: SupplementEntry = {
        id: `supp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: template.name,
        nutrients: template.nutrients.map((n, idx) => ({
          ...n,
          id: `row-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        })),
        loggedAt: new Date().toISOString(),
      };
      await saveDayLog(authUser.uid, {
        ...todayLog,
        supplements: [...(todayLog.supplements ?? []), entry],
      });
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to log saved supplement.');
    }
  };

  const handleDeleteSavedSupplement = async (supplementId: string) => {
    if (!authUser) return;
    try {
      await deleteSavedSupplement(authUser.uid, supplementId);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to delete saved supplement.');
    }
  };

  const handleDeleteSupplement = async (supplementId: string) => {
    if (!authUser || !todayLog) return;
    try {
      await saveDayLog(authUser.uid, {
        ...todayLog,
        supplements: (todayLog.supplements ?? []).filter((s) => s.id !== supplementId),
      });
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to remove supplement.');
    }
  };

  const handleUpdateMeal = async (
    mealId: string,
    items: FoodItem[],
    targetDateKey: string = todayKey
  ) => {
    if (!authUser) return;
    const targetLog = days.find((d) => d.date === targetDateKey);
    if (!targetLog) return;
    try {
      const updatedMeals = targetLog.meals.map((m) => {
        if (m.id !== mealId) return m;
        const totals = recalculateMealFromItems(items);
        return {
          ...m,
          items,
          totalCalories: totals.calories,
          totalProtein: totals.protein,
          totalCarbs: totals.carbs,
          totalFat: totals.fat,
          totalFiber: totals.fiber,
          totalPotassiumMg: totals.potassiumMg,
          totalSodiumMg: totals.sodiumMg,
          totalSugarG: totals.sugarG,
          micronutrients: totals.micronutrients,
        };
      });
      await saveDayLog(authUser.uid, { ...targetLog, meals: updatedMeals });
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to update meal.');
    }
  };

  const handleDeleteMeal = async (mealId: string, targetDateKey: string = todayKey) => {
    if (!authUser) return;
    const targetLog = days.find((d) => d.date === targetDateKey);
    if (!targetLog) return;
    try {
      const updatedMeals = targetLog.meals.filter((m) => m.id !== mealId);
      await saveDayLog(authUser.uid, {
        ...targetLog,
        meals: updatedMeals,
        estimatedFromAverage: updatedMeals.length > 0 ? targetLog.estimatedFromAverage : false,
      });
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to delete meal.');
    }
  };

  const handleResolveYesterdayEstimate = async (candidate: UnloggedYesterdayCandidate) => {
    if (!authUser) return;
    setIsSavingYesterdayChoice(true);
    try {
      const existing =
        days.find((d) => d.date === candidate.dateKey) ??
        createEmptyDayLog(authUser.uid, candidate.dateKey);
      const itemId = `est-item-${Date.now()}`;
      const mealId = `est-meal-${Date.now()}`;
      const estItem: FoodItem = {
        id: itemId,
        name: `Estimated daily intake (${candidate.sourceLabel})`,
        grams: 100,
        calories: candidate.suggestedCalories,
        protein: candidate.suggestedProtein,
        carbs: candidate.suggestedCarbs,
        fat: candidate.suggestedFat,
        fiber: 0,
        potassiumMg: 0,
        sodiumMg: 0,
        sugarG: 0,
        sourceType: 'manual',
        sourceName: 'Weekly average estimate',
      };
      const estMeal: LoggedMeal = {
        id: mealId,
        slot: 'Dinner',
        title: `Estimated day (${candidate.sourceLabel})`,
        items: [estItem],
        totalCalories: candidate.suggestedCalories,
        totalProtein: candidate.suggestedProtein,
        totalCarbs: candidate.suggestedCarbs,
        totalFat: candidate.suggestedFat,
        totalFiber: 0,
        totalPotassiumMg: 0,
        totalSodiumMg: 0,
        totalSugarG: 0,
        micronutrients: {},
        loggedAt: `${candidate.dateKey}T20:00:00.000Z`,
      };
      await saveDayLog(authUser.uid, {
        ...existing,
        meals: [...existing.meals, estMeal],
        estimatedFromAverage: true,
        confirmedFasting: false,
      });
      setDismissedYesterdayDates((prev) => new Set(prev).add(candidate.dateKey));
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to save estimated yesterday intake.'
      );
    } finally {
      setIsSavingYesterdayChoice(false);
    }
  };

  const handleResolveYesterdayFasting = async (candidate: UnloggedYesterdayCandidate) => {
    if (!authUser) return;
    setIsSavingYesterdayChoice(true);
    try {
      const existing =
        days.find((d) => d.date === candidate.dateKey) ??
        createEmptyDayLog(authUser.uid, candidate.dateKey);
      await saveDayLog(authUser.uid, {
        ...existing,
        meals: [],
        confirmedFasting: true,
        estimatedFromAverage: false,
      });
      setDismissedYesterdayDates((prev) => new Set(prev).add(candidate.dateKey));
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to save fasting confirmation.');
    } finally {
      setIsSavingYesterdayChoice(false);
    }
  };

  const handleUpdateDayActivity = async (updates: {
    wentToGym: boolean;
    workoutType: string;
    workoutCaloriesBurned: number;
  }) => {
    if (!authUser || !todayLog) return;
    try {
      await saveDayLog(authUser.uid, {
        ...todayLog,
        wentToGym: updates.wentToGym,
        workoutType: updates.workoutType,
        workoutCaloriesBurned: updates.workoutCaloriesBurned,
      });
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to save activity.');
    }
  };

  const handleUpdateHydration = async (waterLiters: number) => {
    if (!authUser || !todayLog) return;
    try {
      await saveDayLog(authUser.uid, {
        ...todayLog,
        waterLiters,
      });
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to update hydration.');
    }
  };

  const handleLogWeight = async (weightKg: number, dateKey: string = todayKey) => {
    if (!authUser || !profile) return;
    try {
      const rounded = Math.round(weightKg * 10) / 10;
      const targetDay =
        days.find((d) => d.date === dateKey) ?? createEmptyDayLog(authUser.uid, dateKey);

      await saveDayLog(authUser.uid, {
        ...targetDay,
        weightKg: rounded,
      });

      if (dateKey >= todayKey) {
        const nextProfile: UserProfile = {
          ...profile,
          currentWeightKg: rounded,
        };
        if (!nextProfile.customBaselineEnabled) {
          const auto = calculateAdaptiveTargets(nextProfile, false);
          await updateUserProfile(authUser.uid, profile, {
            currentWeightKg: rounded,
            calories: auto.baseCalories,
            protein: auto.protein,
            carbs: auto.carbs,
            fat: auto.fat,
          });
        } else {
          await updateUserProfile(authUser.uid, profile, { currentWeightKg: rounded });
        }
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to save weight.');
    }
  };

  const handleSendCoachMessage = async (text: string) => {
    if (!authUser || !profile) return;
    const todayMsgs = coachMessages.filter((m) => m.dateKey === todayKey);
    const pastMems = coachMemories.filter((m) => m.dateKey < todayKey);

    const userMsg: CoachMessage = {
      id: `u-${Date.now()}`,
      userId: authUser.uid,
      dateKey: todayKey,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
      compacted: false,
    };
    await saveCoachMessage(authUser.uid, userMsg);

    const startedAt = performance.now();
    const res = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,
        profile,
        days,
        todayMessages: [...todayMsgs, userMsg],
        pastMemories: pastMems,
      }),
    });
    const data = await parseApiJsonResponse<{
      reply?: string;
      error?: string;
    }>(res);
    const coachName = getCoachDefinition(profile.selectedCoach).name;
    if (!data.reply) {
      throw new Error(data.error || `${coachName} could not respond right now.`);
    }

    const responseTimeMs = Math.max(100, Math.round(performance.now() - startedAt));
    const assistantMsg: CoachMessage = {
      id: `a-${Date.now() + 1}`,
      userId: authUser.uid,
      dateKey: todayKey,
      role: 'assistant',
      content: data.reply,
      timestamp: new Date().toISOString(),
      compacted: false,
      responseTimeMs,
    };
    await saveCoachMessage(authUser.uid, assistantMsg);
  };

  const handleEditCoachMessage = async (messageId: string, newContent: string) => {
    if (!authUser || !profile) return;
    const cleanText = newContent.trim();
    if (!cleanText) return;
    const todayMsgs = coachMessages.filter((m) => m.dateKey === todayKey);
    const pastMems = coachMemories.filter((m) => m.dateKey < todayKey);
    const branch = getCoachBranchState(todayMsgs, messageId);
    if (!branch.targetMessage || branch.targetMessage.role !== 'user') return;

    await updateCoachMessageContent(authUser.uid, messageId, cleanText);
    if (branch.trailingMessageIds.length > 0) {
      await deleteCoachMessages(authUser.uid, branch.trailingMessageIds);
    }

    const updatedUserMsg: CoachMessage = {
      ...branch.targetMessage,
      content: cleanText,
    };

    const startedAt = performance.now();
    const res = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: cleanText,
        profile,
        days,
        todayMessages: [...branch.precedingMessages, updatedUserMsg],
        pastMemories: pastMems,
      }),
    });
    const data = await parseApiJsonResponse<{
      reply?: string;
      error?: string;
    }>(res);
    const coachName = getCoachDefinition(profile.selectedCoach).name;
    if (!data.reply) {
      throw new Error(data.error || `${coachName} could not respond right now.`);
    }

    const responseTimeMs = Math.max(100, Math.round(performance.now() - startedAt));
    const assistantMsg: CoachMessage = {
      id: `a-${Date.now() + 1}`,
      userId: authUser.uid,
      dateKey: todayKey,
      role: 'assistant',
      content: data.reply,
      timestamp: new Date().toISOString(),
      compacted: false,
      responseTimeMs,
    };
    await saveCoachMessage(authUser.uid, assistantMsg);
  };

  const handleRetryCoachMessage = async (messageId: string) => {
    if (!authUser || !profile) return;
    const todayMsgs = coachMessages.filter((m) => m.dateKey === todayKey);
    const pastMems = coachMemories.filter((m) => m.dateKey < todayKey);
    const branch = getCoachBranchState(todayMsgs, messageId);
    if (!branch.targetMessage || branch.targetMessage.role !== 'user') return;

    if (branch.trailingMessageIds.length > 0) {
      await deleteCoachMessages(authUser.uid, branch.trailingMessageIds);
    }

    const startedAt = performance.now();
    const res = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: branch.targetMessage.content,
        profile,
        days,
        todayMessages: [...branch.precedingMessages, branch.targetMessage],
        pastMemories: pastMems,
      }),
    });
    const data = await parseApiJsonResponse<{
      reply?: string;
      error?: string;
    }>(res);
    const coachName = getCoachDefinition(profile.selectedCoach).name;
    if (!data.reply) {
      throw new Error(data.error || `${coachName} could not respond right now.`);
    }

    const responseTimeMs = Math.max(100, Math.round(performance.now() - startedAt));
    const assistantMsg: CoachMessage = {
      id: `a-${Date.now() + 1}`,
      userId: authUser.uid,
      dateKey: todayKey,
      role: 'assistant',
      content: data.reply,
      timestamp: new Date().toISOString(),
      compacted: false,
      responseTimeMs,
    };
    await saveCoachMessage(authUser.uid, assistantMsg);
  };

  const handleDeleteCoachMessage = async (messageId: string) => {
    if (!authUser) return;
    const todayMsgs = coachMessages.filter((m) => m.dateKey === todayKey);
    const idsToDelete = getCoachMessageDeletionIds(todayMsgs, messageId);
    await deleteCoachMessages(
      authUser.uid,
      idsToDelete.length > 0 ? idsToDelete : [messageId]
    );
  };

  const handleClearTodayCoachHistory = async () => {
    if (!authUser) return;
    try {
      const todayMsgs = coachMessages.filter((m) => m.dateKey === todayKey);
      await clearTodayCoachMessages(authUser.uid, todayMsgs);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to clear today chat.');
    }
  };

  const splashOverlay = showSplash ? (
    <SplashScreen onFinish={() => setShowSplash(false)} />
  ) : null;

  let mainContent: React.ReactNode;

  if (!authReady) {
    mainContent = (
      <div className="min-h-[100dvh] bg-[#F4F3EC] flex items-center justify-center px-6 pt-safe-screen pb-safe-screen">
        <div className="w-full max-w-md space-y-4">
          <div className="h-8 w-36 bg-[#EAE8DE] rounded-xl animate-pulse" />
          <div className="h-44 bg-[#17261C]/15 rounded-[28px] animate-pulse" />
        </div>
      </div>
    );
  } else if (!authUser) {
    mainContent = (
      <AuthScreen onSignInWithGoogle={handleSignInWithGoogle} errorMessage={authError} />
    );
  } else if (!profile || !todayLog) {
    mainContent = (
      <div className="min-h-[100dvh] bg-[#F4F3EC] flex items-center justify-center px-6 pt-safe-screen pb-safe-screen">
        <div className="w-full max-w-md space-y-4">
          <div className="h-8 w-36 bg-[#EAE8DE] rounded-xl animate-pulse" />
          <div className="h-44 bg-[#17261C]/15 rounded-[28px] animate-pulse" />
          <div className="grid grid-cols-3 gap-3">
            <div className="h-20 bg-white rounded-2xl animate-pulse" />
            <div className="h-20 bg-white rounded-2xl animate-pulse" />
            <div className="h-20 bg-white rounded-2xl animate-pulse" />
          </div>
          {errorBanner && (
            <p role="alert" className="text-sm text-[#8F3318] font-medium">
              {errorBanner}
            </p>
          )}
        </div>
      </div>
    );
  } else if (!profile.onboardingCompleted) {
    mainContent = (
      <OnboardingFlow
        profile={profile}
        userEmail={profile.email || authUser.email || undefined}
        onComplete={handleCompleteOnboarding}
        onSignOut={handleSignOut}
      />
    );
  } else if (!isAdmin && accessRequest?.status !== 'approved') {
    mainContent = (
      <AccessGateScreen
        userEmail={profile.email || authUser.email || ''}
        profile={profile}
        accessRequest={accessRequest}
        accessRequestLoaded={accessRequestLoaded}
        isSubmitting={isSubmittingAccessRequest}
        error={accessRequestError}
        onRequestAuthorization={handleRequestAuthorization}
        onSignOut={handleSignOut}
      />
    );
  } else {
    const targets = calculateAdaptiveTargets(profile, todayLog.wentToGym);
    const weeklyBudget = computeWeeklyCalorieBudget(days, profile, todayKey);
    const todayTotals = calculateDayTotals(todayLog.meals, todayLog.supplements);
    const remaining = calculateRemaining(
      {
        calories: weeklyBudget.todayRebalancedTargetCalories,
        protein: targets.protein,
        carbs: targets.carbs,
        fat: targets.fat,
      },
      todayTotals
    );
    const streakDays = computeStreakDays(days, todayKey);
    const activeDiaryDateKey = diaryDateKey ?? todayKey;
    const activeDiaryLog =
      days.find((d) => d.date === activeDiaryDateKey) ??
      createEmptyDayLog(authUser.uid, activeDiaryDateKey);
    const activeLogModalDateKey = logModalDateKey ?? todayKey;
    const yesterdayCandidate = daysLoaded
      ? findUnloggedYesterdayPromptCandidate(days, profile, todayKey)
      : null;
    const yesterdayPrompt =
      yesterdayCandidate && !dismissedYesterdayDates.has(yesterdayCandidate.dateKey)
        ? yesterdayCandidate
        : null;

    const activePendingUiJobs: MealAnalysisJob[] = mergedPendingMeals
      .filter((p) => p.status === 'queued' || p.status === 'processing')
      .map((p) => ({
        id: p.id,
        label: p.previewLabel,
        requestedSlot: p.requestedSlot,
        predictedSlot:
          p.requestedSlot === 'Auto'
            ? suggestMealSlotFromKosovoHour(kosovoInfo.hour)
            : p.requestedSlot,
        status: p.status === 'processing' ? 'analyzing' : 'queued',
        targetDateKey: p.targetDateKey,
        pendingMealId: p.id,
      }));
    const visibleBackgroundJobs = [...backgroundJobs, ...activePendingUiJobs];
    const actionableFailedJobs = mergedPendingMeals.filter((j) =>
      isPendingMealActionableFailure(j, nowTickMs, sessionSnoozedPendingIds)
    );
    const snoozedFailedJobs = mergedPendingMeals.filter(
      (j) =>
        j.status === 'failed' &&
        !isPendingMealActionableFailure(j, nowTickMs, sessionSnoozedPendingIds)
    );
    const forcedRetryJob = forceReviewPendingId
      ? mergedPendingMeals.find((j) => j.id === forceReviewPendingId && j.status === 'failed') ??
        null
      : null;
    const activeRetryJob = forcedRetryJob ?? actionableFailedJobs[0] ?? null;

    mainContent = (
      <div className="min-h-screen bg-[#F4F3EC] text-[#17261C] flex flex-col lg:flex-row">
        <Navigation
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenLogMeal={() => {
            setLogModalDateKey(null);
            setLogModalSlot('Auto');
            setLogModalOpen(true);
          }}
          kcalLeft={remaining.kcalLeft}
          dailyGoal={weeklyBudget.todayRebalancedTargetCalories}
          userDisplayName={profile.displayName || authUser.displayName || undefined}
          userEmail={profile.email || authUser.email || undefined}
          onSignOut={() => void handleSignOut()}
        />

      <main className="flex-1 min-w-0 px-4 sm:px-8 lg:px-10 pt-safe-page pb-safe-main">
        <div className="max-w-5xl mx-auto">
          {errorBanner && (
            <div
              role="alert"
              className="mb-5 bg-[#D95F3B]/12 border border-[#D95F3B]/30 text-[#8F3318] rounded-2xl px-4 py-3 text-sm flex items-center justify-between gap-3"
            >
              <span>{errorBanner}</span>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                className="text-xs font-semibold underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {snoozedFailedJobs.length > 0 && (
            <div className="mb-5 bg-[#D95F3B]/10 border border-[#D95F3B]/30 text-[#8F3318] rounded-2xl px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span className="truncate font-medium">
                  {snoozedFailedJobs.length === 1
                    ? '1 saved failed meal log waiting for retry'
                    : `${snoozedFailedJobs.length} saved failed meal logs waiting for retry`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setForceReviewPendingId(snoozedFailedJobs[0].id)}
                className="text-xs font-semibold text-[#17261C] underline shrink-0 cursor-pointer"
              >
                Review now
              </button>
            </div>
          )}

          {visibleBackgroundJobs.length > 0 && (
            <div className="mb-5 space-y-2" aria-live="polite">
              {visibleBackgroundJobs.map((job) => (
                <div
                  key={job.id}
                  className={`rounded-2xl px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3 border ${
                    job.status === 'error'
                      ? 'bg-[#D95F3B]/12 border-[#D95F3B]/30 text-[#8F3318]'
                      : job.status === 'logged'
                        ? 'bg-[#E2EBC8] border-[#c8d89c] text-[#17261C]'
                        : 'bg-white border-[#E7E5DC] text-[#17261C]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {job.status === 'analyzing' && (
                      <Loader2 className="w-4 h-4 animate-spin text-[#17261C] shrink-0" />
                    )}
                    {job.status === 'queued' && (
                      <Clock className="w-4 h-4 text-[#636961] shrink-0" />
                    )}
                    {job.status === 'logged' && (
                      <Check className="w-4 h-4 text-[#235432] shrink-0" />
                    )}
                    <span className="truncate font-medium">
                      {job.status === 'analyzing' &&
                        `Analysing "${job.label}" in background...`}
                      {job.status === 'queued' &&
                        `Saved "${job.label}" — sending to background worker...`}
                      {job.status === 'logged' &&
                        `Logged "${job.mealTitle}" (${job.calories} kcal) to ${job.mealSlot}`}
                      {job.status === 'error' && (job.error || 'Failed to analyse meal.')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {job.status === 'logged' && job.mealSlot && (
                      <button
                        type="button"
                        onClick={() => {
                          setDiaryDateKey(job.targetDateKey ?? null);
                          setDiarySlot(job.mealSlot);
                          setDiaryOpen(true);
                        }}
                        className="text-xs font-semibold text-[#235432] underline cursor-pointer"
                      >
                        View diary
                      </button>
                    )}
                    {(job.status === 'logged' || job.status === 'error') && (
                      <button
                        type="button"
                        onClick={() =>
                          setBackgroundJobs((prev) => prev.filter((j) => j.id !== job.id))
                        }
                        aria-label="Dismiss notification"
                        className="p-1 rounded-full hover:bg-black/5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeTab === 'today' && (
                <TodayView
                  todayLabel={kosovoInfo.displayLabel}
                  streakDays={streakDays}
                  profile={profile}
                  todayLog={todayLog}
                  weeklyBudget={weeklyBudget}
                  pendingMealJobs={visibleBackgroundJobs.filter(
                    (j) =>
                      (j.status === 'analyzing' || j.status === 'queued') &&
                      j.targetDateKey === todayKey
                  )}
                  onOpenDiary={(slot) => {
                    setDiaryDateKey(null);
                    setDiarySlot(slot);
                    setDiaryOpen(true);
                  }}
                  onAddMealForSlot={(slot) => {
                    setLogModalDateKey(null);
                    setLogModalSlot(slot);
                    setLogModalOpen(true);
                  }}
                  onOpenInsights={() => setActiveTab('insights')}
                  onUpdateDayActivity={handleUpdateDayActivity}
                  onUpdateHydration={handleUpdateHydration}
                  onLogWeight={(w) => handleLogWeight(w, todayKey)}
                  onAddSupplement={handleAddSupplement}
                  onDeleteSupplement={handleDeleteSupplement}
                  savedSupplements={savedSupplements}
                  onQuickLogSavedSupplement={handleQuickLogSavedSupplement}
                  onDeleteSavedSupplement={handleDeleteSavedSupplement}
                />
              )}

              {activeTab === 'insights' && (
                <InsightsView
                  profile={profile}
                  days={days}
                  todayKey={todayKey}
                  onAskCoach={(prompt) => {
                    if (prompt) setPendingCoachPrompt(prompt);
                    setActiveTab('coach');
                  }}
                  onLogWeight={handleLogWeight}
                  onDeleteMeal={(mealId, dateKey) => handleDeleteMeal(mealId, dateKey)}
                  onOpenDiaryForDate={(dateKey) => {
                    setDiaryDateKey(dateKey);
                    setDiarySlot(undefined);
                    setDiaryOpen(true);
                  }}
                />
              )}

              {activeTab === 'coach' && (
                <CoachView
                  profile={profile}
                  days={days}
                  messages={coachMessages}
                  memories={coachMemories}
                  todayKey={todayKey}
                  pendingPrompt={pendingCoachPrompt}
                  onConsumePendingPrompt={() => setPendingCoachPrompt(null)}
                  onSendMessage={handleSendCoachMessage}
                  onEditMessage={handleEditCoachMessage}
                  onRetryMessage={handleRetryCoachMessage}
                  onDeleteMessage={handleDeleteCoachMessage}
                  onClearTodayHistory={handleClearTodayCoachHistory}
                  onCompactPastDays={handleCompactPastDays}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileView
                  profile={profile}
                  todayWentToGym={todayLog.wentToGym}
                  foodLibrary={foodLibrary}
                  isAdmin={isAdmin}
                  accessRequests={adminRequests}
                  onUpdateAccessStatus={handleUpdateAccessStatus}
                  onUpdateProfile={handleUpdateProfile}
                  onLogWeight={(w) => handleLogWeight(w, todayKey)}
                  onSaveFoodLibraryItem={handleSaveFoodLibraryItem}
                  onDeleteFoodLibraryItem={handleDeleteFoodLibraryItem}
                  onSignOut={handleSignOut}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <DiaryModal
        isOpen={diaryOpen}
        dateKey={activeDiaryDateKey}
        isToday={activeDiaryDateKey === todayKey}
        initialSlot={diarySlot}
        meals={activeDiaryLog.meals}
        onClose={() => {
          setDiaryOpen(false);
          setDiaryDateKey(null);
        }}
        onAddMealForSlot={(slot) => {
          setLogModalDateKey(activeDiaryDateKey);
          setLogModalSlot(slot);
          setLogModalOpen(true);
        }}
        onUpdateMeal={(mealId, items) => handleUpdateMeal(mealId, items, activeDiaryDateKey)}
        onDeleteMeal={(mealId) => handleDeleteMeal(mealId, activeDiaryDateKey)}
      />

      <LogMealModal
        isOpen={logModalOpen}
        initialSlot={logModalSlot}
        profile={profile}
        onClose={() => {
          setLogModalOpen(false);
          setLogModalDateKey(null);
        }}
        onStartBackgroundAnalysis={(req) =>
          handleStartBackgroundAnalysis(req, activeLogModalDateKey)
        }
        onManualSave={(payload) => handleAddMeal(payload, activeLogModalDateKey)}
        onSaveFoodLibraryItem={(candidate) => handleSaveFoodLibraryItem(candidate)}
      />

      {yesterdayPrompt && !activeRetryJob && (
        <div
          className="fixed inset-0 z-50 bg-[#17261C]/45 backdrop-blur-xs flex items-center justify-center p-4 pb-safe-screen pt-safe-screen"
          role="dialog"
          aria-modal="true"
          aria-label="Yesterday food log check-in"
          data-testid="yesterday-checkin-modal"
        >
          <div className="w-full max-w-md bg-white rounded-[28px] border border-[#E7E5DC] shadow-xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#E2EBC8] text-[#17261C] flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[#636961] uppercase tracking-wider">
                    Missing Log Check-In
                  </p>
                  <h2 className="font-display text-lg font-bold text-[#17261C]">
                    No food logged yesterday
                  </h2>
                </div>
              </div>
              <button
                type="button"
                disabled={isSavingYesterdayChoice}
                onClick={() =>
                  setDismissedYesterdayDates((prev) => new Set(prev).add(yesterdayPrompt.dateKey))
                }
                aria-label="Dismiss yesterday check-in"
                className="w-8 h-8 rounded-full bg-[#F4F3EC] hover:bg-[#EAE8DE] flex items-center justify-center cursor-pointer text-[#636961]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-[#636961] leading-relaxed">
              You didn&apos;t log any food on{' '}
              <span className="font-semibold text-[#17261C]">{yesterdayPrompt.dateLabel}</span> (
              {yesterdayPrompt.dateKey}). Would you like to estimate yesterday&apos;s intake from
              your {yesterdayPrompt.sourceLabel}, or confirm that you didn&apos;t eat anything?
            </p>

            <div className="rounded-2xl bg-[#FAF9F5] border border-[#E7E5DC] p-4 flex items-center justify-between gap-3 tabular-nums">
              <div>
                <p className="text-xs text-[#636961] font-medium">Suggested estimate</p>
                <p className="font-display text-xl font-bold text-[#17261C]">
                  ~{formatCalories(yesterdayPrompt.suggestedCalories)} kcal
                </p>
              </div>
              <p className="text-xs text-[#636961] text-right">
                P {yesterdayPrompt.suggestedProtein}g · C {yesterdayPrompt.suggestedCarbs}g · F{' '}
                {yesterdayPrompt.suggestedFat}g
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={isSavingYesterdayChoice}
                onClick={() => void handleResolveYesterdayEstimate(yesterdayPrompt)}
                className="w-full py-3.5 px-5 rounded-full bg-[#17261C] hover:bg-[#223629] text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {isSavingYesterdayChoice
                  ? 'Saving...'
                  : `Estimate ~${formatCalories(yesterdayPrompt.suggestedCalories)} kcal`}
              </button>
              <button
                type="button"
                disabled={isSavingYesterdayChoice}
                onClick={() => void handleResolveYesterdayFasting(yesterdayPrompt)}
                className="w-full py-3.5 px-5 rounded-full bg-[#F4F3EC] hover:bg-[#EAE8DE] text-[#17261C] font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                I didn&apos;t eat anything (0 kcal)
              </button>
            </div>
          </div>
        </div>
      )}

      <FailedMealRetryModal
        job={activeRetryJob}
        totalFailedCount={
          activeRetryJob && !actionableFailedJobs.some((j) => j.id === activeRetryJob.id)
            ? actionableFailedJobs.length + 1
            : actionableFailedJobs.length
        }
        isRetrying={Boolean(activeRetryJob && retryingPendingId === activeRetryJob.id)}
        onAcceptRetry={(job) => void handleAcceptRetryPendingMeal(job)}
        onRemindLater={(job, interval) => void handleRemindLaterPendingMeal(job, interval)}
        onDecline={(job) => void handleDeclinePendingMeal(job)}
      />
    </div>
    );
  }

  return (
    <>
      {mainContent}
      {splashOverlay}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TramontoAppShell />
    </ErrorBoundary>
  );
}
