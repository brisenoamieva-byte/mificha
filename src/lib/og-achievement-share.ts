import {
  clubCallDetailForPlayer,
  clubCallFromAchievementKey,
} from "@/lib/club-call-insignia";
import {
  cracksCallout,
  CRACKS_ACHIEVEMENT_KEY,
  CRACKS_FACT,
  CRACKS_MEDAL_SRC,
} from "@/lib/cracks-insignia";
import {
  GPH_DIAGNOSIS_ACHIEVEMENT_KEY,
  GPH_DIAGNOSIS_FACT,
  GPH_DIAGNOSIS_MEDAL_SRC,
  gphDiagnosisDetail,
} from "@/lib/gph-diagnosis-insignia";
import {
  getAchievementDefinition,
  type AchievementRarity,
} from "@/lib/player-achievements";
import { getProtectedProfileTitle } from "@/lib/privacy";
import type { PublicPlayerData } from "@/lib/public-player";

export interface OgAchievementSharePayload {
  playerTitle: string;
  academyName: string;
  achievementKey: string;
  achievementTitle: string;
  achievementDescription: string;
  fact: string;
  detail: string | null;
  emoji: string;
  rarity: AchievementRarity;
  initials: string;
  accent: string;
  badgeLabel: string;
  chipLabel: string;
  /** Ruta bajo /public, p. ej. /brand/insignia-cracks.png */
  medalPublicPath: string | null;
}

const RARITY_OG: Record<
  AchievementRarity,
  { accent: string; badge: string }
> = {
  common: {
    accent: "#94a3b8",
    badge: "Insignia verificada",
  },
  rare: {
    accent: "#f54200",
    badge: "Insignia verificada",
  },
  epic: {
    accent: "#e11d2e",
    badge: "Insignia verificada",
  },
};

export function playerHasAchievement(
  data: PublicPlayerData,
  achievementKey: string,
) {
  return data.achievements.some((item) => item.achievement_key === achievementKey);
}

export function buildOgAchievementSharePayload(
  data: PublicPlayerData,
  achievementKey: string,
): OgAchievementSharePayload | null {
  const achievement = getAchievementDefinition(achievementKey);
  if (!achievement) return null;
  if (!playerHasAchievement(data, achievementKey)) return null;

  const { player } = data;
  const style = RARITY_OG[achievement.rarity];

  let fact = achievement.description;
  let detail: string | null = null;
  let medalPublicPath: string | null = null;
  let accent = style.accent;

  const club = clubCallFromAchievementKey(achievementKey);

  if (achievementKey === CRACKS_ACHIEVEMENT_KEY) {
    fact = CRACKS_FACT;
    detail = cracksCallout(player.id);
    medalPublicPath = CRACKS_MEDAL_SRC;
    accent = "#e11d2e";
  } else if (achievementKey === GPH_DIAGNOSIS_ACHIEVEMENT_KEY) {
    fact = GPH_DIAGNOSIS_FACT;
    detail = gphDiagnosisDetail(data.gph);
    medalPublicPath = GPH_DIAGNOSIS_MEDAL_SRC;
    accent = "#f54200";
  } else if (club) {
    fact = club.fact;
    detail = clubCallDetailForPlayer(player.id, achievementKey);
    medalPublicPath = club.medalSrc;
    accent = club.accent;
  }

  return {
    playerTitle: getProtectedProfileTitle(
      player.first_name,
      player.last_name,
      player.birth_date,
    ),
    academyName: player.academies?.name ?? "Academia verificada",
    achievementKey,
    achievementTitle: achievement.title,
    achievementDescription: achievement.description,
    fact,
    detail,
    emoji: achievement.emoji,
    rarity: achievement.rarity,
    initials: `${player.first_name.charAt(0)}${player.last_name.charAt(0)}`.toUpperCase(),
    accent,
    badgeLabel: style.badge,
    chipLabel: "Insignia verificada",
    medalPublicPath,
  };
}

export function buildOgAchievementImageAlt(payload: OgAchievementSharePayload) {
  return `${payload.playerTitle} · ${payload.achievementTitle} · MiFicha`;
}
