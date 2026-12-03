import {
  clubCallDetailForPlayer,
  clubCallFromAchievementKey,
  isClubCallAchievementKey,
} from "@/lib/club-call-insignia";
import {
  cracksCallout,
  CRACKS_ACHIEVEMENT_KEY,
  CRACKS_FACT,
} from "@/lib/cracks-insignia";
import {
  GPH_DIAGNOSIS_ACHIEVEMENT_KEY,
  GPH_DIAGNOSIS_FACT,
  gphDiagnosisDetail,
} from "@/lib/gph-diagnosis-insignia";
import type { PublicGphSummary } from "@/lib/gph-player-link";
import { getAchievementDefinition } from "@/lib/player-achievements";
import { buildAchievementShareUrl } from "@/lib/share-ficha";

const STORAGE_PREFIX = "mificha:achievement-seen:";

export type AchievementUnlockPayload = {
  key: string;
  title: string;
  fact: string;
  detail: string | null;
  shareUrl: string;
  whatsappHref: string;
};

export function achievementSeenStorageKey(playerId: string, achievementKey: string) {
  return `${STORAGE_PREFIX}${playerId}:${achievementKey}`;
}

export function resolveForcedAchievementKey(forceKey: string | null | undefined) {
  if (!forceKey) return null;
  const raw = forceKey.trim().toLowerCase();
  if (!raw || raw === "1" || raw === "true") return null;
  if (raw === "cracks" || raw === CRACKS_ACHIEVEMENT_KEY) {
    return CRACKS_ACHIEVEMENT_KEY;
  }
  if (raw === "gph" || raw === "diagnostico" || raw === GPH_DIAGNOSIS_ACHIEVEMENT_KEY) {
    return GPH_DIAGNOSIS_ACHIEVEMENT_KEY;
  }
  if (raw.startsWith("club_")) return raw;
  if (["pachuca", "chivas", "santos", "tigres"].includes(raw)) {
    return `club_${raw}`;
  }
  return raw;
}

export function buildAchievementUnlockPayload(options: {
  playerId: string;
  slug: string;
  firstName: string;
  lastName: string;
  achievementKey: string;
  gph?: PublicGphSummary | null;
}): AchievementUnlockPayload | null {
  const definition = getAchievementDefinition(options.achievementKey);
  if (!definition) return null;

  const club = clubCallFromAchievementKey(options.achievementKey);
  const detail =
    options.achievementKey === CRACKS_ACHIEVEMENT_KEY
      ? cracksCallout(options.playerId)
      : options.achievementKey === GPH_DIAGNOSIS_ACHIEVEMENT_KEY
        ? gphDiagnosisDetail(options.gph)
        : club
          ? clubCallDetailForPlayer(options.playerId, options.achievementKey)
          : null;
  const fact =
    options.achievementKey === CRACKS_ACHIEVEMENT_KEY
      ? CRACKS_FACT
      : options.achievementKey === GPH_DIAGNOSIS_ACHIEVEMENT_KEY
        ? GPH_DIAGNOSIS_FACT
        : club
          ? club.fact
          : definition.description;
  const shareUrl = buildAchievementShareUrl(options.slug, options.achievementKey);
  const protectedName = `${options.firstName} ${options.lastName.charAt(0)}.`.trim();
  const lines = [
    `${protectedName} tiene una insignia nueva en MiFicha: ${definition.title}.`,
    fact,
    detail,
    shareUrl,
  ].filter(Boolean);

  return {
    key: options.achievementKey,
    title: definition.title,
    fact,
    detail,
    shareUrl,
    whatsappHref: `https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`,
  };
}

/** Primera insignia a celebrar. */
export function pickAchievementToCelebrate(keys: string[]): string | null {
  if (keys.includes(CRACKS_ACHIEVEMENT_KEY)) return CRACKS_ACHIEVEMENT_KEY;
  const clubKey = keys.find((key) => isClubCallAchievementKey(key));
  if (clubKey) return clubKey;
  if (keys.includes(GPH_DIAGNOSIS_ACHIEVEMENT_KEY)) {
    return GPH_DIAGNOSIS_ACHIEVEMENT_KEY;
  }
  return keys[0] ?? null;
}
