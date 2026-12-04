/**
 * Insignias de convocatoria por club.
 * Sin escudos oficiales. Solo hechos verificados (lista Gus / organizador).
 * Las filas de award viven aquí hasta que autorices escribirlas en DB.
 */

export type ClubCallKey = "pachuca" | "chivas" | "santos" | "tigres";

export type ClubCallPhase = "fase_2" | "fase_3" | null;

export type ClubCallDefinition = {
  clubKey: ClubCallKey;
  achievementKey: string;
  title: string;
  /** Iniciales tipográficas para listados chicos (Explorar). */
  initials: string;
  medalSrc: string;
  accent: string;
  /** Hecho corto en ficha / unlock / OG. */
  fact: string;
};

export type VerifiedClubCall = {
  clubKey: ClubCallKey;
  phase: ClubCallPhase;
};

export const CLUB_CALL_DEFINITIONS: Record<ClubCallKey, ClubCallDefinition> = {
  pachuca: {
    clubKey: "pachuca",
    achievementKey: "club_pachuca",
    title: "Pachuca",
    initials: "PAC",
    medalSrc: "/brand/insignia-club-pachuca.png",
    accent: "#0b3d91",
    fact: "Visoreado por Pachuca",
  },
  chivas: {
    clubKey: "chivas",
    achievementKey: "club_chivas",
    title: "Chivas",
    initials: "CHI",
    medalSrc: "/brand/insignia-club-chivas.png",
    accent: "#c8102e",
    fact: "Visoreado por Chivas",
  },
  santos: {
    clubKey: "santos",
    achievementKey: "club_santos",
    title: "Santos",
    initials: "SAN",
    medalSrc: "/brand/insignia-club-santos.png",
    accent: "#006341",
    fact: "Visoreado por Santos",
  },
  tigres: {
    clubKey: "tigres",
    achievementKey: "club_tigres",
    title: "Tigres",
    initials: "TIG",
    medalSrc: "/brand/insignia-club-tigres.png",
    accent: "#f7b32b",
    fact: "Visoreado por Tigres",
  },
};

export const CLUB_CALL_ACHIEVEMENT_KEYS = Object.values(CLUB_CALL_DEFINITIONS).map(
  (item) => item.achievementKey,
);

const ACHIEVEMENT_KEY_TO_CLUB = Object.fromEntries(
  Object.values(CLUB_CALL_DEFINITIONS).map((item) => [
    item.achievementKey,
    item.clubKey,
  ]),
) as Record<string, ClubCallKey>;

/** Solo coincidencias seguras (misma base que Cracks). Jesús sin club. */
export const VERIFIED_CLUB_CALLS: Record<string, VerifiedClubCall[]> = {
  // Gustavo Reyes Castillo
  "430fe337-3d89-49dc-bc77-d8216a897d7b": [
    { clubKey: "pachuca", phase: "fase_2" },
  ],
  // Juan Pablo Reyes Castillo
  "e47c4c46-3c3b-46be-a452-be5e32d03524": [
    { clubKey: "pachuca", phase: "fase_2" },
  ],
  // Máximo Esquivel Precoma
  "55f00219-00ad-4416-be9d-3aeb29fd68f0": [
    { clubKey: "pachuca", phase: "fase_2" },
    { clubKey: "chivas", phase: "fase_3" },
    { clubKey: "santos", phase: null },
    { clubKey: "tigres", phase: null },
  ],
  // Carlos Roberto Alvarado Serna
  "a79c4e58-4cd9-4994-9931-25ebdc22059b": [
    { clubKey: "pachuca", phase: "fase_2" },
  ],
};

export function isClubCallAchievementKey(key: string) {
  return key in ACHIEVEMENT_KEY_TO_CLUB;
}

export function clubCallFromAchievementKey(key: string) {
  const clubKey = ACHIEVEMENT_KEY_TO_CLUB[key];
  return clubKey ? CLUB_CALL_DEFINITIONS[clubKey] : null;
}

export function formatClubCallPhase(phase: ClubCallPhase) {
  if (phase === "fase_2") return "Fase 2";
  if (phase === "fase_3") return "Fase 3";
  return null;
}

export function clubCallDetailForPlayer(
  playerId: string | null | undefined,
  achievementKey: string,
) {
  if (!playerId) return null;
  const clubKey = ACHIEVEMENT_KEY_TO_CLUB[achievementKey];
  if (!clubKey) return null;
  const call = (VERIFIED_CLUB_CALLS[playerId] ?? []).find(
    (item) => item.clubKey === clubKey,
  );
  return call ? formatClubCallPhase(call.phase) : null;
}

export function verifiedClubCallsForPlayer(playerId: string | null | undefined) {
  if (!playerId) return [] as VerifiedClubCall[];
  return VERIFIED_CLUB_CALLS[playerId] ?? [];
}

/** Mezcla convocatorias verificadas en el listado de logros (sin DB todavía). */
export function mergeVerifiedClubAchievements<
  T extends { achievement_key: string; unlocked_at: string },
>(playerId: string | null | undefined, achievements: T[]): T[] {
  const calls = verifiedClubCallsForPlayer(playerId);
  if (calls.length === 0) return achievements;

  const existing = new Set(achievements.map((item) => item.achievement_key));
  const extras: T[] = [];
  for (const call of calls) {
    const definition = CLUB_CALL_DEFINITIONS[call.clubKey];
    if (existing.has(definition.achievementKey)) continue;
    extras.push({
      achievement_key: definition.achievementKey,
      unlocked_at: "2026-11-27T00:00:00.000Z",
    } as T);
  }
  return extras.length ? [...extras, ...achievements] : achievements;
}
