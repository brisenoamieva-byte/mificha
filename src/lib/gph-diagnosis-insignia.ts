import {
  DIAGNOSIS_KIND_LABELS,
  type DiagnosisKind,
} from "@/lib/player-diagnosis";
import type { PublicGphSummary } from "@/lib/gph-player-link";

/** Insignia por diagnóstico GPH registrado en la ficha. */
export const GPH_DIAGNOSIS_ACHIEVEMENT_KEY = "gph_diagnostico";

export const GPH_DIAGNOSIS_MEDAL_SRC = "/brand/insignia-gph-diagnostico.png";

export const GPH_DIAGNOSIS_FACT = "Diagnóstico GPH completado";

export function gphDiagnosisDetail(
  gph: PublicGphSummary | null | undefined,
): string | null {
  if (!gph) return null;
  const kindLabel =
    DIAGNOSIS_KIND_LABELS[gph.kind as DiagnosisKind] ?? "Evaluación GPH";
  const date = gph.evaluatedAt ? gph.evaluatedAt.slice(0, 10) : null;
  return date ? `${kindLabel} · ${date}` : kindLabel;
}
