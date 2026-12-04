"use client";

import { useEffect, useState } from "react";
import { ClubCallMedal } from "@/components/ui/club-call-medal";
import { CracksMedal } from "@/components/ui/cracks-medal";
import { GphDiagnosisMedal } from "@/components/ui/gph-diagnosis-medal";
import { AchievementBadge } from "@/components/ui/achievement-badge";
import { UnlockConfettiBurst } from "@/components/public/unlock-confetti-burst";
import { isClubCallAchievementKey } from "@/lib/club-call-insignia";
import { CRACKS_ACHIEVEMENT_KEY } from "@/lib/cracks-insignia";
import { GPH_DIAGNOSIS_ACHIEVEMENT_KEY } from "@/lib/gph-diagnosis-insignia";
import type { PublicGphSummary } from "@/lib/gph-player-link";
import {
  achievementSeenStorageKey,
  buildAchievementUnlockPayload,
  pickAchievementToCelebrate,
  resolveForcedAchievementKey,
  type AchievementUnlockPayload,
} from "@/lib/achievement-unlock";
import { cn } from "@/lib/utils";

type AchievementUnlockMomentProps = {
  playerId: string;
  slug: string;
  firstName: string;
  lastName: string;
  achievementKeys: string[];
  gph?: PublicGphSummary | null;
  /** Forzar la vista (prueba local con ?insignia=1|cracks|gph). No marca como vista. */
  force?: boolean;
  forceKey?: string | null;
};

export function AchievementUnlockMoment({
  playerId,
  slug,
  firstName,
  lastName,
  achievementKeys,
  gph = null,
  force = false,
  forceKey = null,
}: AchievementUnlockMomentProps) {
  const [payload, setPayload] = useState<AchievementUnlockPayload | null>(null);
  const [open, setOpen] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const preferred = resolveForcedAchievementKey(forceKey);

    const keys =
      force && preferred
        ? [preferred, ...achievementKeys.filter((key) => key !== preferred)]
        : force && achievementKeys.length === 0
          ? [CRACKS_ACHIEVEMENT_KEY]
          : achievementKeys;

    const key = preferred ?? pickAchievementToCelebrate(keys);
    if (!key) return;

    const next = buildAchievementUnlockPayload({
      playerId,
      slug,
      firstName,
      lastName,
      achievementKey: key,
      gph,
    });
    if (!next) return;

    if (force) {
      setPayload(next);
      setOpen(true);
      return;
    }

    try {
      const storageKey = achievementSeenStorageKey(playerId, key);
      if (window.localStorage.getItem(storageKey)) return;
      setPayload(next);
      setOpen(true);
    } catch {
      setPayload(next);
      setOpen(true);
    }
  }, [
    achievementKeys,
    firstName,
    force,
    forceKey,
    gph,
    lastName,
    playerId,
    slug,
  ]);

  useEffect(() => {
    if (!open) {
      setEntered(false);
      return;
    }
    const frame = window.requestAnimationFrame(() => setEntered(true));
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previous;
    };
  }, [open]);

  function markSeen() {
    if (!payload || force) return;
    try {
      window.localStorage.setItem(
        achievementSeenStorageKey(playerId, payload.key),
        new Date().toISOString(),
      );
    } catch {
      /* private mode */
    }
  }

  function close() {
    markSeen();
    setOpen(false);
  }

  if (!open || !payload) return null;

  const isCracks = payload.key === CRACKS_ACHIEVEMENT_KEY;
  const isGph = payload.key === GPH_DIAGNOSIS_ACHIEVEMENT_KEY;
  const isClub = isClubCallAchievementKey(payload.key);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/70 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievement-unlock-title"
      onClick={close}
    >
      <div
        className={cn(
          "mf-unlock-card relative w-full max-w-md overflow-hidden rounded-3xl bg-white px-5 pb-5 pt-8 text-center shadow-2xl sm:px-7 sm:pb-7",
          entered && "mf-unlock-card-in",
        )}
        onClick={(event) => event.stopPropagation()}
      >
        <UnlockConfettiBurst active={entered} />
        <p className="relative text-[11px] font-semibold uppercase tracking-[0.18em] text-mf-text-muted">
          Insignia nueva
        </p>

        <div
          className={cn(
            "mf-unlock-medal relative mx-auto mt-5 flex justify-center",
            entered && "mf-unlock-medal-in",
          )}
        >
          {isCracks ? (
            <CracksMedal size={148} />
          ) : isGph ? (
            <GphDiagnosisMedal size={148} />
          ) : isClub ? (
            <ClubCallMedal achievementKey={payload.key} size={148} />
          ) : (
            <AchievementBadge
              achievementKey={payload.key}
              title={payload.title}
              description={payload.fact}
              highlight
              className="mx-auto max-w-xs text-left"
            />
          )}
        </div>

        <h2
          id="achievement-unlock-title"
          className="relative mt-5 text-2xl font-bold tracking-tight text-mf-text"
        >
          {payload.title}
        </h2>
        <p className="relative mt-2 text-sm font-semibold text-mf-text">{payload.fact}</p>
        {payload.detail ? (
          <p className="relative mt-1 text-sm text-mf-text-secondary">{payload.detail}</p>
        ) : null}

        <div className="relative mt-6 flex flex-col gap-2">
          <a
            href={payload.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={markSeen}
            className="inline-flex items-center justify-center rounded-xl bg-[#128C7E] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0f7668]"
          >
            Compartir por WhatsApp
          </a>
          <button
            type="button"
            onClick={close}
            className="inline-flex items-center justify-center rounded-xl border border-mf-border bg-white px-4 py-3 text-sm font-semibold text-mf-text hover:bg-mf-canvas"
          >
            Seguir en la ficha
          </button>
        </div>
      </div>
    </div>
  );
}
