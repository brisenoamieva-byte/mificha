/** Muestra mínima para publicar tasas (G/90, A/90). */
export const RATE_SAMPLE_MIN_MINUTES = 90;

export type SeasonRateInput = {
  goals: number;
  assists: number;
  minutes: number;
  matches?: number;
};

export type SeasonRateSummary = {
  goalsPer90: number;
  assistsPer90: number;
  /** goles / minuto (solo si hay muestra); útil para comparar ritmo fino. */
  goalsPerMinute: number;
  avgMinutesPerMatch: number;
  hasRateSample: boolean;
  nineties: number;
};

function roundRate(value: number) {
  return Math.round(value * 100) / 100;
}

function roundPerMinute(value: number) {
  return Math.round(value * 10000) / 10000;
}

/**
 * Tasas de temporada a partir de totales.
 * - G/90 y A/90 requieren ≥ {@link RATE_SAMPLE_MIN_MINUTES}.
 * - Promedio min/partido usa solo partidos con minutos (matches).
 */
export function computeSeasonRates(input: SeasonRateInput): SeasonRateSummary {
  const goals = Math.max(0, Number(input.goals) || 0);
  const assists = Math.max(0, Number(input.assists) || 0);
  const minutes = Math.max(0, Number(input.minutes) || 0);
  const matches = Math.max(0, Number(input.matches) || 0);
  const nineties = minutes / 90;
  const hasRateSample = minutes >= RATE_SAMPLE_MIN_MINUTES;

  return {
    nineties: roundRate(nineties),
    hasRateSample,
    avgMinutesPerMatch: matches > 0 ? Math.round(minutes / matches) : 0,
    goalsPer90:
      hasRateSample && nineties > 0 ? roundRate(goals / nineties) : 0,
    assistsPer90:
      hasRateSample && nineties > 0 ? roundRate(assists / nineties) : 0,
    goalsPerMinute:
      hasRateSample && minutes > 0 ? roundPerMinute(goals / minutes) : 0,
  };
}
