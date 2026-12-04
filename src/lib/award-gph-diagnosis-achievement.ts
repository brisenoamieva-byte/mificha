import { awardPlayerInsignia } from "@/lib/award-player-insignia";
import { GPH_DIAGNOSIS_ACHIEVEMENT_KEY } from "@/lib/gph-diagnosis-insignia";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Otorga la insignia Diagnóstico GPH si aún no está. Idempotente + aviso tutor. */
export async function awardGphDiagnosisAchievement(
  admin: SupabaseClient,
  options: { playerId: string; academyId: string; notify?: boolean },
) {
  const result = await awardPlayerInsignia(admin, {
    playerId: options.playerId,
    academyId: options.academyId,
    achievementKey: GPH_DIAGNOSIS_ACHIEVEMENT_KEY,
    notify: options.notify ?? true,
  });

  if (!result.ok) {
    console.warn("[gph-diagnostico] award failed", result.error);
    return { ok: false as const, error: result.error ?? "award failed" };
  }

  return {
    ok: true as const,
    created: result.created,
    notified: result.notified,
  };
}
