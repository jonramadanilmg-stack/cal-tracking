import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  Pencil,
  RotateCcw,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  CoachDailySummary,
  CoachMessage,
  DayLog,
  UserProfile,
} from '../types/nutrition';
import {
  calculateAdaptiveTargets,
  calculateDayTotals,
  calculateRemaining,
  computeWeeklyCalorieBudget,
  formatCalories,
  getCoachDefinition,
} from '../utils/nutrition';

interface CoachViewProps {
  profile: UserProfile;
  days: DayLog[];
  messages: CoachMessage[];
  memories: CoachDailySummary[];
  todayKey: string;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
  onSendMessage: (message: string) => Promise<void>;
  onEditMessage: (messageId: string, newContent: string) => Promise<void>;
  onRetryMessage: (messageId: string) => Promise<void>;
  onDeleteMessage: (messageId: string) => Promise<void>;
  onClearTodayHistory: () => Promise<void>;
  onCompactPastDays: () => Promise<void>;
}

const HOLD_DELAY_MS = 350;

export function CoachView({
  profile,
  days,
  messages,
  memories,
  todayKey,
  pendingPrompt,
  onConsumePendingPrompt,
  onSendMessage,
  onEditMessage,
  onRetryMessage,
  onDeleteMessage,
  onClearTodayHistory,
  onCompactPastDays,
}: CoachViewProps) {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showPastDigests, setShowPastDigests] = useState(false);

  // Hold-to-open action bar & inline edit state
  const [holdingMessageId, setHoldingMessageId] = useState<string | null>(null);
  const [activeActionMessageId, setActiveActionMessageId] = useState<string | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const [typingState, setTypingState] = useState<{
    messageId: string;
    tokens: string[];
    visibleCount: number;
  } | null>(null);

  const msgRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const actionMenuRef = useRef<HTMLDivElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const prevCountRef = useRef<number>(0);
  const pendingAnchorRef = useRef<boolean>(false);
  const didInitialAnchorRef = useRef<boolean>(false);
  const seenMsgIdsRef = useRef<Set<string> | null>(null);
  const seenDayKeyRef = useRef<string>(todayKey);
  const recentlySentRef = useRef<boolean>(false);

  const coach = getCoachDefinition(profile.selectedCoach);

  useEffect(() => {
    if (!isSending) {
      setElapsedMs(0);
      return;
    }
    const startedAt = performance.now();
    setElapsedMs(0);
    const id = window.setInterval(() => {
      setElapsedMs(Math.round(performance.now() - startedAt));
    }, 100);
    return () => window.clearInterval(id);
  }, [isSending]);

  // Dismiss action menu on outside click or Escape key
  useEffect(() => {
    if (!activeActionMessageId) return;

    const handlePointerOutside = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (actionMenuRef.current && target && actionMenuRef.current.contains(target)) {
        return;
      }
      setActiveActionMessageId(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveActionMessageId(null);
      }
    };

    const id = window.setTimeout(() => {
      document.addEventListener('pointerdown', handlePointerOutside);
      window.addEventListener('keydown', handleKeyDown);
      actionMenuRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);

    return () => {
      window.clearTimeout(id);
      document.removeEventListener('pointerdown', handlePointerOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeActionMessageId]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    pointerStartRef.current = null;
    setHoldingMessageId(null);
  };

  const startHoldForMessage = (msgId: string, clientX: number, clientY: number) => {
    if (isSending || editingMessageId) return;
    clearHoldTimer();
    pointerStartRef.current = { x: clientX, y: clientY };
    setHoldingMessageId(msgId);
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      pointerStartRef.current = null;
      setHoldingMessageId(null);
      setActiveActionMessageId(msgId);
    }, HOLD_DELAY_MS);
  };

  const todayMessages = useMemo(
    () => messages.filter((m) => m.dateKey === todayKey),
    [messages, todayKey]
  );

  const todayLog = useMemo(() => days.find((d) => d.date === todayKey), [days, todayKey]);
  const targets = calculateAdaptiveTargets(profile, todayLog?.wentToGym ?? false);
  const weeklyBudget = useMemo(
    () => computeWeeklyCalorieBudget(days, profile, todayKey),
    [days, profile, todayKey]
  );
  const todayTotals = calculateDayTotals(todayLog?.meals ?? [], todayLog?.supplements);
  const remaining = calculateRemaining(
    {
      calories: weeklyBudget.todayRebalancedTargetCalories,
      protein: targets.protein,
      carbs: targets.carbs,
      fat: targets.fat,
    },
    todayTotals
  );

  useEffect(() => {
    void onCompactPastDays();
  }, [onCompactPastDays]);

  useEffect(() => {
    if (seenDayKeyRef.current !== todayKey || seenMsgIdsRef.current === null) {
      seenDayKeyRef.current = todayKey;
      seenMsgIdsRef.current = new Set(todayMessages.map((m) => m.id));
      setTypingState(null);
      return;
    }

    const seen = seenMsgIdsRef.current;
    const newlyArrivedAssistant = todayMessages.filter(
      (m) => m.role === 'assistant' && !seen.has(m.id)
    );
    for (const m of todayMessages) {
      seen.add(m.id);
    }

    if (newlyArrivedAssistant.length > 0) {
      const targetMsg = newlyArrivedAssistant[newlyArrivedAssistant.length - 1];
      const msgTime = Date.parse(targetMsg.timestamp || '');
      const isFreshReply =
        recentlySentRef.current || (Number.isFinite(msgTime) && Date.now() - msgTime < 15000);
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (isFreshReply && !prefersReducedMotion && targetMsg.content.trim().length > 0) {
        recentlySentRef.current = false;
        const tokens = targetMsg.content.split(/(\s+)/);
        const initialCount = Math.min(tokens.length, 2);
        setTypingState({
          messageId: targetMsg.id,
          tokens,
          visibleCount: initialCount,
        });
      }
    }
  }, [todayMessages, todayKey]);

  useEffect(() => {
    if (!typingState || typingState.visibleCount >= typingState.tokens.length) {
      return;
    }
    const step = Math.max(2, Math.ceil(typingState.tokens.length / 75));
    const timer = window.setInterval(() => {
      setTypingState((prev) => {
        if (!prev) return null;
        const nextCount = Math.min(prev.tokens.length, prev.visibleCount + step);
        if (nextCount >= prev.tokens.length) {
          return null;
        }
        return {
          ...prev,
          visibleCount: nextCount,
        };
      });
    }, 34);
    return () => window.clearInterval(timer);
  }, [typingState]);

  useEffect(() => {
    const prevCount = prevCountRef.current;
    prevCountRef.current = todayMessages.length;

    const lastUserMessage = [...todayMessages].reverse().find((m) => m.role === 'user');
    if (!lastUserMessage) return;

    const lastMessage = todayMessages[todayMessages.length - 1];

    if (!didInitialAnchorRef.current) {
      didInitialAnchorRef.current = true;
      msgRefs.current[lastUserMessage.id]?.scrollIntoView({
        behavior: 'auto',
        block: 'start',
      });
      return;
    }

    if (todayMessages.length > prevCount) {
      if (lastMessage?.role === 'user') {
        pendingAnchorRef.current = true;
        msgRefs.current[lastMessage.id]?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      } else if (lastMessage?.role === 'assistant' && pendingAnchorRef.current) {
        pendingAnchorRef.current = false;
        msgRefs.current[lastUserMessage.id]?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }
    }
  }, [todayMessages]);

  useEffect(() => {
    if (pendingPrompt && !isSending) {
      const prompt = pendingPrompt;
      onConsumePendingPrompt();
      void submitText(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);

  const submitText = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;
    setError(null);
    setActiveActionMessageId(null);
    setInput('');
    pendingAnchorRef.current = true;
    recentlySentRef.current = true;
    setIsSending(true);
    try {
      await onSendMessage(trimmed);
    } catch (err) {
      pendingAnchorRef.current = false;
      recentlySentRef.current = false;
      setError(err instanceof Error ? err.message : `Unable to reach ${coach.name}.`);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitText(input);
  };

  const handleStartEdit = (msg: CoachMessage) => {
    setActiveActionMessageId(null);
    setEditingMessageId(msg.id);
    setEditDraft(msg.content);
  };

  const handleSaveEdit = async (messageId: string) => {
    const clean = editDraft.trim();
    if (!clean || isSending) return;
    setError(null);
    setEditingMessageId(null);
    pendingAnchorRef.current = true;
    recentlySentRef.current = true;
    setIsSending(true);
    try {
      await onEditMessage(messageId, clean);
    } catch (err) {
      pendingAnchorRef.current = false;
      recentlySentRef.current = false;
      setError(err instanceof Error ? err.message : `Unable to reach ${coach.name}.`);
    } finally {
      setIsSending(false);
    }
  };

  const handleRetry = async (messageId: string) => {
    if (isSending) return;
    setActiveActionMessageId(null);
    setError(null);
    pendingAnchorRef.current = true;
    recentlySentRef.current = true;
    setIsSending(true);
    try {
      await onRetryMessage(messageId);
    } catch (err) {
      pendingAnchorRef.current = false;
      recentlySentRef.current = false;
      setError(err instanceof Error ? err.message : `Unable to reach ${coach.name}.`);
    } finally {
      setIsSending(false);
    }
  };

  const handleDelete = async (messageId: string) => {
    if (isSending) return;
    setActiveActionMessageId(null);
    setError(null);
    try {
      await onDeleteMessage(messageId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete message.');
    }
  };

  const sortedMemories = useMemo(
    () => [...memories].sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
    [memories]
  );

  return (
    <div className="flex flex-col h-[calc(100dvh-108px-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))] lg:h-[calc(100dvh-64px)] max-w-3xl mx-auto">
      <header className="flex items-center justify-between gap-4 pb-4 border-b border-[#E7E5DC] shrink-0">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative w-12 h-12 rounded-full bg-white border border-[#E7E5DC] overflow-hidden shrink-0">
            <img
              src={coach.imagePath}
              alt={coach.name}
              className="w-full h-full object-contain object-bottom"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-white to-transparent"
            />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold text-[#17261C] leading-tight">
              {coach.name}
            </h1>
            <p className="text-xs text-[#636961] mt-0.5 truncate">
              {coach.roleLabel} · {formatCalories(remaining.kcalLeft)} kcal &amp;{' '}
              {remaining.proteinLeft}g protein remaining today
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void onClearTodayHistory()}
          aria-label="Reset today's coach conversation"
          className="px-3 py-1.5 rounded-full text-xs font-medium text-[#636961] hover:text-[#17261C] hover:bg-[#EAE8DE] transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New chat</span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto py-5 space-y-4 pr-1">
        {sortedMemories.length > 0 && (
          <div className="bg-white border border-[#E7E5DC] rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowPastDigests((v) => !v)}
              className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-[#17261C] hover:bg-[#FAF9F5] cursor-pointer"
            >
              <span>
                Compacted memory from {sortedMemories.length} past day
                {sortedMemories.length === 1 ? '' : 's'}
              </span>
              {showPastDigests ? (
                <ChevronUp className="w-4 h-4 text-[#636961]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#636961]" />
              )}
            </button>
            {showPastDigests && (
              <div className="px-4 pb-3 pt-1 border-t border-[#E7E5DC] space-y-2 max-h-48 overflow-y-auto">
                {sortedMemories.map((mem) => (
                  <div key={mem.dateKey} className="text-xs text-[#636961]">
                    <span className="font-semibold text-[#17261C] tabular-nums">
                      {mem.dateKey}:
                    </span>{' '}
                    {mem.summary}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <p className="text-center text-xs text-[#636961]">Today ({todayKey})</p>

        {todayMessages.length === 0 && !isSending && (
          <div className="bg-white rounded-[24px] p-5 border border-[#E7E5DC]/80 text-sm text-[#636961] leading-relaxed">
            Message {coach.name} directly about nutrition, biomarkers, supplements, training, or
            daily food choices. Press and hold any message you sent to edit, retry, or delete it.
          </div>
        )}

        {todayMessages.map((msg) => {
          const isUser = msg.role === 'user';
          const isHolding = holdingMessageId === msg.id;
          const isMenuOpen = activeActionMessageId === msg.id;
          const isEditing = editingMessageId === msg.id;
          const durationSec =
            !isUser && typeof msg.responseTimeMs === 'number' && msg.responseTimeMs > 0
              ? (msg.responseTimeMs / 1000).toFixed(1)
              : null;

          return (
            <motion.div
              key={msg.id}
              ref={(el) => {
                msgRefs.current[msg.id] = el;
              }}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className={`scroll-mt-3 flex flex-col ${
                isUser ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`flex w-full ${
                  isUser ? 'justify-end' : 'justify-start items-end gap-2'
                }`}
              >
                {isUser && isEditing ? (
                  <div className="w-full max-w-[88%] sm:max-w-[78%] rounded-[22px] bg-white border border-[#17261C] p-3 space-y-2.5 shadow-sm">
                    <label htmlFor={`edit-msg-${msg.id}`} className="sr-only">
                      Edit your sent message
                    </label>
                    <textarea
                      id={`edit-msg-${msg.id}`}
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      rows={3}
                      autoFocus
                      className="w-full rounded-xl bg-[#F4F3EC] border border-[#E7E5DC] px-3 py-2 text-base sm:text-sm text-[#17261C] focus:outline-none focus:border-[#17261C] resize-none"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMessageId(null);
                          setEditDraft('');
                        }}
                        className="min-h-[38px] px-3.5 rounded-full text-xs font-semibold text-[#636961] hover:text-[#17261C] hover:bg-[#F4F3EC] flex items-center gap-1.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="button"
                        disabled={!editDraft.trim() || isSending}
                        onClick={() => void handleSaveEdit(msg.id)}
                        className="min-h-[38px] px-4 rounded-full text-xs font-semibold bg-[#17261C] text-[#B5E655] hover:bg-[#223629] disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save &amp; Resend</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    data-testid={isUser ? `user-message-${msg.id}` : `assistant-message-${msg.id}`}
                    tabIndex={isUser ? 0 : undefined}
                    aria-label={isUser ? `${msg.content}. Hold to edit, retry, or delete` : undefined}
                    onPointerDown={
                      isUser
                        ? (e) => {
                            if (e.pointerType === 'mouse' && e.button !== 0) return;
                            startHoldForMessage(msg.id, e.clientX, e.clientY);
                          }
                        : undefined
                    }
                    onPointerMove={
                      isUser
                        ? (e) => {
                            if (!pointerStartRef.current) return;
                            const dx = Math.abs(e.clientX - pointerStartRef.current.x);
                            const dy = Math.abs(e.clientY - pointerStartRef.current.y);
                            if (dx > 14 || dy > 14) {
                              clearHoldTimer();
                            }
                          }
                        : undefined
                    }
                    onPointerUp={isUser ? clearHoldTimer : undefined}
                    onPointerCancel={isUser ? clearHoldTimer : undefined}
                    onPointerLeave={isUser ? clearHoldTimer : undefined}
                    onContextMenu={
                      isUser
                        ? (e) => {
                            e.preventDefault();
                            clearHoldTimer();
                            if (!isSending && !editingMessageId) {
                              setActiveActionMessageId(msg.id);
                            }
                          }
                        : undefined
                    }
                    onKeyDown={
                      isUser
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              if (!isSending && !editingMessageId) {
                                setActiveActionMessageId((prev) =>
                                  prev === msg.id ? null : msg.id
                                );
                              }
                            }
                          }
                        : undefined
                    }
                    className={`max-w-[82%] sm:max-w-[75%] rounded-[22px] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap transition-transform duration-150 ${
                      isUser
                        ? `bg-[#17261C] text-white rounded-br-md touch-callout-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4D6D29] ${
                            isHolding ? 'scale-[0.97] opacity-90' : ''
                          } ${isMenuOpen ? 'ring-2 ring-[#B5E655]/80' : ''}`
                        : 'bg-white text-[#17261C] border border-[#E7E5DC]/80 rounded-bl-md'
                    }`}
                  >
                    {!isUser && typingState && typingState.messageId === msg.id ? (
                      <>
                        {typingState.tokens.slice(0, typingState.visibleCount).join('')}
                        <span
                          aria-hidden="true"
                          className="inline-block w-1.5 h-3.5 align-middle ml-1 bg-[#4D6D29] rounded-[1px] animate-pulse"
                        />
                      </>
                    ) : (
                      msg.content
                    )}
                  </div>
                )}
                {durationSec && (
                  <span
                    data-testid={`coach-timer-${msg.id}`}
                    aria-label={`Answered in ${durationSec} seconds`}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#636961] tabular-nums pb-1 shrink-0"
                  >
                    <Clock className="w-3 h-3" />
                    <span>{durationSec}s</span>
                  </span>
                )}
              </div>

              <AnimatePresence>
                {isUser && isMenuOpen && !isEditing && (
                  <motion.div
                    ref={actionMenuRef}
                    role="toolbar"
                    aria-label="Sent message actions"
                    initial={{ opacity: 0, y: -4, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.96 }}
                    transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                    className="mt-2 inline-flex items-center gap-1 rounded-2xl bg-white border border-[#E7E5DC] p-1.5 shadow-md z-20"
                  >
                    <button
                      type="button"
                      onClick={() => handleStartEdit(msg)}
                      disabled={isSending}
                      aria-label="Edit message"
                      className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold text-[#17261C] hover:bg-[#F4F3EC] disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#4D6D29]" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRetry(msg.id)}
                      disabled={isSending}
                      aria-label="Retry message"
                      className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold text-[#17261C] hover:bg-[#F4F3EC] disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5 text-[#4D6D29]" />
                      <span>Retry</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(msg.id)}
                      disabled={isSending}
                      aria-label="Delete message"
                      className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold text-[#8F3318] hover:bg-[#D95F3B]/10 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}

        {isSending && (
          <div className="flex justify-start pb-24">
            <div className="bg-white border border-[#E7E5DC]/80 rounded-[22px] rounded-bl-md px-4 py-3 flex items-center gap-3 text-sm text-[#636961]">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#17261C]" />
                <span>{coach.name} is thinking...</span>
              </div>
              <span
                data-testid="coach-live-timer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#17261C] bg-[#F4F3EC] px-2 py-0.5 rounded-full tabular-nums"
              >
                <Clock className="w-3 h-3 text-[#4D6D29]" />
                <span>{(elapsedMs / 1000).toFixed(1)}s</span>
              </span>
            </div>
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

        <div className="h-[35vh] shrink-0" aria-hidden="true" />
      </div>

      <div className="pt-3 shrink-0">
        <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
          <label htmlFor="coach-input" className="sr-only">
            Message {coach.name}
          </label>
          <input
            id="coach-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Message ${coach.name}...`}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="sentences"
            spellCheck={false}
            enterKeyHint="send"
            className="flex-1 h-12 rounded-full bg-white border border-[#E7E5DC] px-5 text-base text-[#17261C] placeholder:text-[#8E938B] focus:outline-none focus:border-[#17261C]"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            aria-label={`Send message to ${coach.name}`}
            className="w-12 h-12 rounded-full bg-[#17261C] hover:bg-[#223629] disabled:opacity-50 text-[#B5E655] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
