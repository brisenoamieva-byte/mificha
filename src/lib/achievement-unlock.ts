import { cracksCallout, CRACKS_ACHIEVEMENT_KEY } from "@/lib/cracks-insignia";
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

  const detail =
    options.achievementKey === CRACKS_ACHIEVEMENT_KEY
      ? cracksCallout(options.playerId)
      : options.achievementKey === GPH_DIAGNOSIS_ACHIEVEMENT_KEY
        ? gphDiagnosisDetail(options.gph)
        : null;
  const fact =
    options.achievementKey === CRACKS_ACHIEVEMENT_KEY
      ? "Elegido para otra etapa"
      : options.achievementKey === GPH_DIAGNOSIS_ACHIEVEMENT_KEY
        ? GPH_DIAGNOSIS_FACT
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

/** Primera insignia a celebrar; prioriza Cracks y luego Diagnóstico GPH. */
export function pickAchievementToCelebrate(
  keys: string[],
): string | null {
  if (keys.includes(CRACKS_ACHIEVEMENT_KEY)) return CRACKS_ACHIEVEMENT_KEY;
  if (keys.includes(GPH_DIAGNOSIS_ACHIEVEMENT_KEY)) {
    return GPH_DIAGNOSIS_ACHIEVEMENT_KEY;
  }
  return keys[0] ?? null;
}
