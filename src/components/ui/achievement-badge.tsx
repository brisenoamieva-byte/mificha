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

  if (achievementKey === CRACKS_ACHIEVEMENT_KEY) {
    return (
      <div
        className={cn(
          "flex items-center gap-3 rounded-2xl border border-red-200 bg-white px-3 py-3 text-left",
          className,
        )}
      >
        <CracksMedal size={compact ? 64 : 84} />
        <div className="min-w-0">
          <p className="text-base font-semibold text-mf-text">{resolvedTitle}</p>
          {resolvedDescription ? (
            <p className="mt-1 text-xs leading-5 text-slate-600">{resolvedDescription}</p>
          ) : null}
        </div>
      </div>
    );
  }

  if (achievementKey === GPH_DIAGNOSIS_ACHIEVEMENT_KEY) {
    return (
      <div
        className={cn(
          "flex items-center gap-3 rounded-2xl border border-orange-200 bg-white px-3 py-3 text-left",
          className,
        )}
      >
        <GphDiagnosisMedal size={compact ? 64 : 84} />
        <div className="min-w-0">
          <p className="text-base font-semibold text-mf-text">{resolvedTitle}</p>
          {resolvedDescription ? (
            <p className="mt-1 text-xs leading-5 text-slate-600">{resolvedDescription}</p>
          ) : null}
        </div>
      </div>
    );
  }

  if (isClubCallAchievementKey(achievementKey)) {
    return (
      <div
        className={cn(
          "rounded-2xl border border-slate-200 bg-white px-3 py-3",
          compact ? "flex flex-col items-center text-center" : "flex items-center gap-3 text-left",
          className,
        )}
      >
        <ClubCallMedal achievementKey={achievementKey} size={compact ? 72 : 84} />
        <div className={cn("min-w-0", compact && "mt-2")}>
          {!compact ? (
            <p className="text-base font-semibold text-mf-text">{resolvedTitle}</p>
          ) : null}
          {resolvedDescription ? (
            <p
              className={cn(
                "text-xs leading-5 text-slate-600",
                !compact && "mt-1",
                compact && "font-medium text-mf-text",
              )}
            >
              {resolvedDescription}
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-2xl border px-3 py-3 text-left transition",
        styles.border,
        styles.bg,
        highlight && `shadow-lg ${styles.glow}`,
        compact ? "py-2" : "py-3",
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
