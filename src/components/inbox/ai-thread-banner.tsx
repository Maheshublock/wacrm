"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Sparkles, Hand, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { useAuth } from "@/hooks/use-auth";
import { fetchAiAccountStatus } from "@/lib/ai/account-status-cache";

interface AiThreadBannerProps {
  conversationId: string;
  /** `conversations.ai_autoreply_disabled` — bot paused on this thread. */
  disabled: boolean;
  /** `conversations.ai_handoff_summary` — note the bot left on handoff. */
  handoffSummary?: string | null;
  /** Current assignee; when a human owns the thread the bot won't run,
   *  so the "AI active" banner is suppressed. */
  assignedAgentId?: string | null;
  /** The acting agent — "Take over" assigns the thread to them. */
  currentUserId?: string | null;
  /** Called after a successful toggle so the parent can patch its local
   *  conversation state (the realtime UPDATE also arrives, but this keeps
   *  the banner instant). */
  onChange?: (patch: {
    ai_autoreply_disabled: boolean;
    assigned_agent_id?: string | null;
  }) => void;
}

/**
 * Inbox bar with an AI ⇄ Human switch for each conversation:
 *   - AI    → the bot answers this chat (switching to it releases any
 *             assignment and resets the bot's reply count here)
 *   - Human → the bot is paused here and the chat is assigned to the
 *             agent who switched (or whoever a handoff routed it to);
 *             the handoff note, if any, is shown
 * When AI drafts are on but account-wide auto-reply is off, shows a hint
 * linking to the AI setup instead. Renders nothing when AI isn't set up.
 */
export function AiThreadBanner({
  conversationId,
  disabled,
  handoffSummary,
  assignedAgentId,
  currentUserId,
  onChange,
}: AiThreadBannerProps) {
  const t = useTranslations("Inbox.aiBanner");
  const { accountId } = useAuth();
  const [autoReplyOn, setAutoReplyOn] = useState<boolean | null>(null);
  const [aiActive, setAiActive] = useState(false);
  const [busy, setBusy] = useState(false);
  // Optimistic local mirror of the pause flag so the banner flips
  // instantly on click; re-seeds whenever the thread (or its server
  // state via realtime) changes.
  const [paused, setPaused] = useState(disabled);
  useEffect(() => setPaused(disabled), [conversationId, disabled]);

  useEffect(() => {
    if (!accountId) return;
    let alive = true;
    fetchAiAccountStatus(accountId).then((s) => {
      if (!alive) return;
      setAutoReplyOn(s.autoReplyOn);
      setAiActive(s.aiActive);
    });
    return () => {
      alive = false;
    };
  }, [accountId]);

  const toggle = useCallback(
    async (paused: boolean) => {
      setBusy(true);
      try {
        const res = await fetch(`/api/ai/autoreply/${conversationId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // "Take over" also assigns the thread to the acting agent.
          body: JSON.stringify({ paused, assign_to_me: paused }),
        });
        if (!res.ok) {
          const j = await res.json().catch(() => ({}));
          toast.error(j?.error ?? t("updateError"));
          return;
        }
        setPaused(paused);
        onChange?.({
          ai_autoreply_disabled: paused,
          // Take over assigns to the acting agent; resume releases only
          // the caller's own assignment. The realtime UPDATE reconciles
          // the exact value either way.
          ...(paused
            ? currentUserId
              ? { assigned_agent_id: currentUserId }
              : {}
            : { assigned_agent_id: null }),
        });
        toast.success(paused ? t("tookOver") : t("resumed"));
      } catch {
        toast.error(t("networkError"));
      } finally {
        setBusy(false);
      }
    },
    [conversationId, currentUserId, onChange, t],
  );

  // Still loading → nothing.
  if (autoReplyOn === null) return null;

  // AI drafts are on but the account-wide auto-reply switch is off: the
  // per-chat switch would have no effect, so point to where it lives.
  if (!autoReplyOn) {
    if (!aiActive) return null;
    return (
      <Banner tone="muted">
        <Sparkles className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate text-muted-foreground">
          {t("autoReplyOffText")}
        </span>
        <Link
          href="/agents"
          className="flex-shrink-0 font-medium text-primary hover:underline"
        >
          {t("openSetup")}
        </Link>
      </Banner>
    );
  }

  // Who answers this chat right now. A human owns it when the bot was
  // paused here (take over / handoff) or someone is assigned — the bot
  // never replies in an assigned thread.
  const mode: "ai" | "human" = paused || assignedAgentId ? "human" : "ai";

  return (
    <Banner tone={mode === "ai" ? "primary" : "muted"}>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 font-medium text-foreground">
          {mode === "ai" ? (
            <Sparkles className="h-3.5 w-3.5 flex-shrink-0 text-primary" />
          ) : (
            <Hand className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
          )}
          <span className="truncate">
            {mode === "ai" ? t("activeText") : t("humanText")}
          </span>
        </p>
        {mode === "human" && paused && handoffSummary && (
          <p className="truncate text-muted-foreground" title={handoffSummary}>
            {handoffSummary}
          </p>
        )}
      </div>
      <div
        role="radiogroup"
        aria-label={t("switchLabel")}
        className="inline-flex flex-shrink-0 items-center rounded-full border border-border bg-card p-0.5"
      >
        <SwitchOption
          active={mode === "ai"}
          busy={busy && mode !== "ai"}
          disabled={busy}
          icon={Sparkles}
          onClick={() => mode !== "ai" && toggle(false)}
        >
          {t("modeAi")}
        </SwitchOption>
        <SwitchOption
          active={mode === "human"}
          busy={busy && mode !== "human"}
          disabled={busy}
          icon={Hand}
          onClick={() => mode !== "human" && toggle(true)}
        >
          {t("modeHuman")}
        </SwitchOption>
      </div>
    </Banner>
  );
}

function Banner({
  tone,
  children,
}: {
  tone: "primary" | "muted";
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 border-b px-3 py-2 text-xs sm:px-4",
        tone === "primary"
          ? "border-primary/20 bg-primary/5"
          : "border-border bg-muted/40",
      )}
    >
      {children}
    </div>
  );
}

function SwitchOption({
  active,
  busy,
  disabled,
  icon: Icon,
  onClick,
  children,
}: {
  active: boolean;
  busy: boolean;
  disabled: boolean;
  icon: typeof Hand;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition-colors disabled:opacity-60",
        active
          ? "bg-primary text-primary-foreground shadow-sm"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {busy ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : (
        <Icon className="h-3 w-3" />
      )}
      {children}
    </button>
  );
}
