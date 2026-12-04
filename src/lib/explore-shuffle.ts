/**
 * Orden aleatorio estable del directorio Explorar.
 * Misma semilla = mismo orden (útil con “Mostrar más” / cache del día).
 */

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Semilla por día (UTC) — rota el feed cada medianoche UTC. */
export function exploreDailySeed(now = new Date()) {
  return `explorar-${now.toISOString().slice(0, 10)}`;
}

export function shuffleWithSeed<T>(items: readonly T[], seed: string): T[] {
  const out = items.slice();
  if (out.length < 2) return out;
  const rand = mulberry32(hashSeed(seed));
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  return out;
}

export function shuffleExplorePlayers<T>(
  players: readonly T[],
  now = new Date(),
): T[] {
  return shuffleWithSeed(players, exploreDailySeed(now));
}
