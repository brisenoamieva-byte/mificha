import type { ReactNode } from "react";
import { ClubCallMedal } from "@/components/ui/club-call-medal";
import { CracksMedal } from "@/components/ui/cracks-medal";
import { GphDiagnosisMedal } from "@/components/ui/gph-diagnosis-medal";
import { isClubCallAchievementKey } from "@/lib/club-call-insignia";
import { CRACKS_ACHIEVEMENT_KEY } from "@/lib/cracks-insignia";
import { GPH_DIAGNOSIS_ACHIEVEMENT_KEY } from "@/lib/gph-diagnosis-insignia";
import { cn } from "@/lib/utils";
import {
  getAchievementDefinition,
  RARITY_STYLES,
  type AchievementRarity,
} from "@/lib/player-achievements";

interface AchievementBadgeProps {
  achievementKey: string;
  title?: string;
  description?: string;
  rarity?: AchievementRarity;
  emoji?: string;
  compact?: boolean;
  highlight?: boolean;
  className?: string;
}

function SpecialMedalFrame({
  borderClass,
  compact,
  className,
  medal,
  title,
  description,
  hideTitle,
}: {
  borderClass: string;
  compact: boolean;
  className?: string;
  medal: ReactNode;
  title: string;
  description?: string;
  hideTitle?: boolean;
}) {
  if (compact) {
    return (
      <div
        className={cn(
          "flex h-full min-h-[132px] flex-col items-center justify-center rounded-2xl border bg-white px-2.5 py-3 text-center",
          borderClass,
          className,
        )}
      >
        {medal}
        {!hideTitle ? (
          <p className="mt-2 text-[13px] font-semibold leading-tight text-mf-text">
            {title}
          </p>
        ) : null}
        {description ? (
          <p
            className={cn(
              "text-[11px] leading-snug text-slate-600",
              hideTitle ? "mt-2 font-medium text-mf-text" : "mt-1",
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-2xl border bg-white px-3 py-3 text-left",
        borderClass,
        className,
      )}
    >
      {medal}
      <div className="min-w-0">
        <p className="text-base font-semibold text-mf-text">{title}</p>
        {description ? (
          <p className="mt-1 text-xs leading-5 text-slate-600">{description}</p>
        ) : null}
      </div>
    </div>
  );
}

export function AchievementBadge({
  achievementKey,
  title,
  description,
  rarity,
  emoji,
  compact = false,
  highlight = false,
  className,
}: AchievementBadgeProps) {
  const definition = getAchievementDefinition(achievementKey);
  const resolvedTitle = title ?? definition?.title ?? achievementKey;
  const resolvedDescription = description ?? definition?.description;
  const resolvedRarity = rarity ?? definition?.rarity ?? "common";
  const resolvedEmoji = emoji ?? definition?.emoji ?? "🏅";
  const styles = RARITY_STYLES[resolvedRarity];
  const medalSize = compact ? 64 : 84;

  if (achievementKey === CRACKS_ACHIEVEMENT_KEY) {
    return (
      <SpecialMedalFrame
        borderClass="border-red-200"
        compact={compact}
        className={className}
        medal={<CracksMedal size={medalSize} />}
        title={resolvedTitle}
        description={resolvedDescription}
      />
    );
  }

  if (achievementKey === GPH_DIAGNOSIS_ACHIEVEMENT_KEY) {
    return (
      <SpecialMedalFrame
        borderClass="border-orange-200"
        compact={compact}
        className={className}
        medal={<GphDiagnosisMedal size={medalSize} />}
        title={resolvedTitle}
        description={resolvedDescription}
      />
    );
  }

  if (isClubCallAchievementKey(achievementKey)) {
    return (
      <SpecialMedalFrame
        borderClass="border-slate-200"
        compact={compact}
        className={className}
        medal={
          <ClubCallMedal achievementKey={achievementKey} size={medalSize} />
        }
        title={resolvedTitle}
        description={resolvedDescription}
        hideTitle={compact}
      />
    );
  }

  return (
    <div
      className={cn(
        "rounded-2xl border px-3 py-3 text-left transition",
        styles.border,
        styles.bg,
        highlight && `shadow-lg ${styles.glow}`,
        compact ? "flex h-full min-h-[132px] flex-col justify-center py-2" : "py-3",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className={cn("text-2xl leading-none", compact && "text-xl")}>{resolvedEmoji}</span>
        <div className="min-w-0">
          <p className={cn("font-semibold", styles.text, compact ? "text-sm" : "text-base")}>
            {resolvedTitle}
          </p>
          {!compact && resolvedDescription ? (
            <p className="mt-1 text-xs leading-5 text-slate-600">{resolvedDescription}</p>
          ) : null}
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {resolvedRarity === "epic"
              ? "Épico"
              : resolvedRarity === "rare"
                ? "Raro"
                : "Común"}
          </p>
        </div>
      </div>
    </div>
  );
}
