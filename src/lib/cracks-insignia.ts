/** Insignia Cracks: el visor los pasó a una etapa siguiente. No se calcula con goles. */
export const CRACKS_ACHIEVEMENT_KEY = "cracks_elegido";

export const CRACKS_MEDAL_SRC = "/brand/insignia-cracks.png";

/**
 * Solo fichas cuya coincidencia de nombre es única.
 * Valentino García Cerón no tiene ficha. Marcelo Alvarado es otro jugador.
 * Jesús Adrián Rodríguez Medellín (2015) es Cracks; Gus no anotó club ni fase,
 * así que la ficha dice solo “Elegido para otra etapa”.
 */
const CRACKS_CALLOUTS: Record<string, string> = {
  "430fe337-3d89-49dc-bc77-d8216a897d7b": "Pachuca · fase 2",
  "e47c4c46-3c3b-46be-a452-be5e32d03524": "Pachuca · fase 2",
  "55f00219-00ad-4416-be9d-3aeb29fd68f0":
    "Pachuca fase 2 · Chivas fase 3 · Santos · Tigres",
  "a79c4e58-4cd9-4994-9931-25ebdc22059b": "Pachuca · fase 2",
};

export function cracksCallout(playerId: string | null | undefined) {
  if (!playerId) return null;
  return CRACKS_CALLOUTS[playerId] ?? null;
}
