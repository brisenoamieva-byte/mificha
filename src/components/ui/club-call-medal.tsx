import {
  clubCallFromAchievementKey,
  type ClubCallKey,
  CLUB_CALL_DEFINITIONS,
} from "@/lib/club-call-insignia";
import { cn } from "@/lib/utils";

function resolveDefinition(clubKey?: ClubCallKey, achievementKey?: string) {
  return (
    (clubKey ? CLUB_CALL_DEFINITIONS[clubKey] : null) ??
    (achievementKey ? clubCallFromAchievementKey(achievementKey) : null)
  );
}

/**
 * Medalla tipográfica (PNG) o monograma HTML para tamaños chicos.
 * `monogram` = Explorar / chips; `medal` = ficha, unlock, OG.
 */
export function ClubCallMedal({
  clubKey,
  achievementKey,
  size = 72,
  variant = "medal",
  className,
}: {
  clubKey?: ClubCallKey;
  achievementKey?: string;
  size?: number;
  variant?: "medal" | "monogram";
  className?: string;
}) {
  const definition = resolveDefinition(clubKey, achievementKey);
  if (!definition) return null;

  if (variant === "monogram") {
    const fontSize = Math.max(10, Math.round(size * 0.3));
    const ring = Math.max(2, Math.round(size * 0.08));
    const isTigres = definition.clubKey === "tigres";
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full bg-white font-black tracking-tight",
          className,
        )}
        style={{
          width: size,
          height: size,
          border: `${ring}px solid ${definition.accent}`,
          color: isTigres ? "#142850" : definition.accent,
          fontSize,
          lineHeight: 1,
          boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.12)",
        }}
        title={definition.title}
        aria-label={`Insignia ${definition.title}`}
      >
        {definition.initials}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={definition.medalSrc}
      alt={`Insignia ${definition.title}`}
      width={size}
      height={size}
      className={cn("shrink-0 object-contain", className)}
      style={{ width: size, height: size }}
    />
  );
}
