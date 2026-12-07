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
  gap: number;
  showLabels: boolean;
  /** Caja de foto siempre 4:5 — nunca estirar. */
  photoW: number;
  photoH: number;
};

/** 4:5 exacto a partir del ancho. */
function photoBox(width: number) {
  return { photoW: width, photoH: Math.round((width * 5) / 4) };
}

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
 * Foto ancla ~880 en 0–6 insignias (la cara no se achica por medallas).
 */
export function storyInsigniaLayout(total: number): StoryInsigniaLayout {
  if (total <= 0) {
    return { maxShow: 0, size: 0, gap: 0, showLabels: false, ...photoBox(880) };
  }
  if (total <= 3) {
    // Showcase: medallas hero + labels (Cracks + club + GPH)
    return { maxShow: total, size: 148, gap: 24, showLabels: true, ...photoBox(880) };
  }
  if (total <= 4) {
    return { maxShow: total, size: 128, gap: 18, showLabels: true, ...photoBox(880) };
  }
  if (total <= 6) {
    // Una fila legible sin labels; foto sigue ancla.
    return { maxShow: total, size: 116, gap: 14, showLabels: false, ...photoBox(880) };
  }
  if (total <= 9) {
    return { maxShow: 8, size: 96, gap: 12, showLabels: false, ...photoBox(820) };
  }
  return { maxShow: 8, size: 88, gap: 10, showLabels: false, ...photoBox(800) };
}

/** Título corto para story (evita “Diagnóstico GPH” clínico). */
export function storyInsigniaTitle(key: string, fallback: string) {
  if (key === GPH_DIAGNOSIS_ACHIEVEMENT_KEY) return "GPH";
  return fallback;
}

/** Nombre limpio para story (sin “· Ficha verificada” del título OG). */
export function storyDisplayTitle(title: string) {
  return title
    .replace(/\s·\sFicha verificada$/i, "")
    .replace(/\s·\sFicha técnica$/i, "")
    .trim();
}

const CLUB_SMALL = new Set([
  "de",
  "del",
  "la",
  "las",
  "los",
  "y",
  "e",
  "a",
  "en",
  "fc",
  "cf",
]);

/** Club / academia legible en historia (evita “boca juniors corregidora”). */
export function storyDisplayClub(club: string | null | undefined) {
  const raw = String(club || "").trim();
  if (!raw) return null;
  return raw
    .split(/\s+/)
    .map((word, index) => {
      const lower = word.toLocaleLowerCase("es-MX");
      if (index > 0 && CLUB_SMALL.has(lower)) return lower;
      if (/^[A-Z0-9]{2,5}$/.test(word)) return word.toLocaleUpperCase("es-MX");
      return lower.charAt(0).toLocaleUpperCase("es-MX") + lower.slice(1);
    })
    .join(" ");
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
      title: storyInsigniaTitle(key, def.title),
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
