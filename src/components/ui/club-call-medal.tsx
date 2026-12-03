import {
  clubCallFromAchievementKey,
  type ClubCallKey,
  CLUB_CALL_DEFINITIONS,
} from "@/lib/club-call-insignia";
import { cn } from "@/lib/utils";

export function ClubCallMedal({
  clubKey,
  achievementKey,
  size = 72,
  className,
}: {
  clubKey?: ClubCallKey;
  achievementKey?: string;
  size?: number;
  className?: string;
}) {
  const definition =
    (clubKey ? CLUB_CALL_DEFINITIONS[clubKey] : null) ??
    (achievementKey ? clubCallFromAchievementKey(achievementKey) : null);
  if (!definition) return null;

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
