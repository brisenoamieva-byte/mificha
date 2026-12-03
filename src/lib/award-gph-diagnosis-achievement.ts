import { GPH_DIAGNOSIS_ACHIEVEMENT_KEY } from "@/lib/gph-diagnosis-insignia";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Otorga la insignia Diagnóstico GPH si aún no está. Idempotente. */
export async function awardGphDiagnosisAchievement(
  admin: SupabaseClient,
  options: { playerId: string; academyId: string },
) {
  const { error } = await admin.from("player_achievements").upsert(
    {
      player_id: options.playerId,
      academy_id: options.academyId,
      achievement_key: GPH_DIAGNOSIS_ACHIEVEMENT_KEY,
    },
    { onConflict: "player_id,achievement_key", ignoreDuplicates: true },
  );

  if (error && error.code !== "23505") {
    console.warn("[gph-diagnostico] award failed", error.message);
    return { ok: false as const, error: error.message };
  }

  return { ok: true as const };
}
