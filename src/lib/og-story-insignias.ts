import type { SupabaseClient } from "@supabase/supabase-js";
import {
  clubCallFromAchievementKey,
  mergeVerifiedClubAchievements,
} from "@/lib/club-call-insignia";
import { CRACKS_ACHIEVEMENT_KEY, CRACKS_MEDAL_SRC } from "@/lib/cracks-insignia";
import {
  GPH_DIAGNOSIS_ACHIEVEMENT_KEY,
  GPH_DIAGNOSIS_MEDAL_SRC,
} from "@/lib/gph-diagnosis-insignia";
import { loadOgPublicPngSrc } from "@/lib/og-brand-assets";
import { getAchievementDefinition } from "@/lib/player-achievements";

export type StoryInsigniaItem = {
  key: string;
  title: string;
  emoji: string;
  /** Medal PNG data URL, if available. */
  src: string | null;
};

export type StoryInsigniaLayout = {
  maxShow: number;
  size: number;
  photoH: number;
  gap: number;
  showLabels: boolean;
};

const PHOTO_H_BASE = 1150;

export function medalPublicPathForAchievement(key: string): string | null {
  if (key === CRACKS_ACHIEVEMENT_KEY) return CRACKS_MEDAL_SRC;
  if (key === GPH_DIAGNOSIS_ACHIEVEMENT_KEY) return GPH_DIAGNOSIS_MEDAL_SRC;
  return clubCallFromAchievementKey(key)?.medalSrc ?? null;
}

function achievementPriority(key: string): number {
  if (key === CRACKS_ACHIEVEMENT_KEY) return 100;
  if (key.startsWith("club_")) return 90;
  if (key === GPH_DIAGNOSIS_ACHIEVEMENT_KEY) return 80;
  const def = getAchievementDefinition(key);
  if (!def) return 0;
  if (def.rarity === "epic") return 50;
  if (def.rarity === "rare") return 30;
  return 10;
}

export function sortStoryAchievementKeys(keys: string[]): string[] {
  const unique = [...new Set(keys.filter(Boolean))];
  return unique.sort((a, b) => {
    const diff = achievementPriority(b) - achievementPriority(a);
    if (diff !== 0) return diff;
    return a.localeCompare(b);
  });
}

/**
 * Escala medallas al espacio 9:16.
 * Con muchas: más chicas + tope visible + chip “+N”.
 * La foto baja un poco para no aplastar el bloque.
 */
export function storyInsigniaLayout(total: number): StoryInsigniaLayout {
  if (total <= 0) {
    return {
      maxShow: 0,
      size: 0,
      photoH: PHOTO_H_BASE,
      gap: 0,
      showLabels: false,
    };
  }
  if (total <= 2) {
    return { maxShow: total, size: 108, photoH: 1020, gap: 22, showLabels: true };
  }
  if (total <= 4) {
    return { maxShow: total, size: 88, photoH: 980, gap: 16, showLabels: true };
  }
  if (total <= 6) {
    return { maxShow: total, size: 72, photoH: 940, gap: 12, showLabels: false };
  }
  if (total <= 9) {
    return { maxShow: total, size: 62, photoH: 900, gap: 10, showLabels: false };
  }
  // Futuro: muchas → fila compacta + overflow
  return { maxShow: 8, size: 56, photoH: 860, gap: 8, showLabels: false };
}

export async function loadStoryInsigniaItems(
  keys: string[],
): Promise<StoryInsigniaItem[]> {
  const sorted = sortStoryAchievementKeys(keys);
  const items: StoryInsigniaItem[] = [];

  for (const key of sorted) {
    const def = getAchievementDefinition(key);
    if (!def) continue;
    const medalPath = medalPublicPathForAchievement(key);
    let src: string | null = null;
    if (medalPath) {
      try {
        src = await loadOgPublicPngSrc(medalPath);
      } catch {
        src = null;
      }
    }
    items.push({
      key,
      title: def.title,
      emoji: def.emoji,
      src,
    });
  }

  return items;
}

export async function fetchAchievementKeysForPlayerIds(
  admin: SupabaseClient,
  playerIds: string[],
): Promise<string[]> {
  const ids = [...new Set(playerIds.filter(Boolean))];
  if (ids.length === 0) return [];

  const { data, error } = await admin
    .from("player_achievements")
    .select("player_id, achievement_key, unlocked_at")
    .in("player_id", ids)
    .order("unlocked_at", { ascending: false });

  const rows = error || !data ? [] : data;
  const keys: string[] = [];
  const seen = new Set<string>();

  for (const playerId of ids) {
    const forPlayer = rows.filter((row) => row.player_id === playerId);
    const merged = mergeVerifiedClubAchievements(
      playerId,
      forPlayer.map((row) => ({
        achievement_key: String(row.achievement_key || ""),
        unlocked_at: String(row.unlocked_at || ""),
      })),
    );
    for (const row of merged) {
      const key = row.achievement_key;
      if (!key || seen.has(key)) continue;
      seen.add(key);
      keys.push(key);
    }
  }

  return keys;
}

export async function fetchAchievementKeysForSlug(
  admin: SupabaseClient,
  slug: string,
): Promise<string[]> {
  const { data: player } = await admin
    .from("players")
    .select("id")
    .eq("slug", slug)
    .eq("is_public", true)
    .not("public_consent_at", "is", null)
    .maybeSingle();
  if (!player?.id) return [];
  return fetchAchievementKeysForPlayerIds(admin, [player.id]);
}
