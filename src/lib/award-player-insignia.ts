import {
  isNotifiableInsigniaKey,
  notifyInsigniaNueva,
  type InsigniaNotifyResult,
} from "@/lib/insignia-notify";
import { getAchievementDefinition } from "@/lib/player-achievements";
import type { SupabaseClient } from "@supabase/supabase-js";

export type AwardPlayerInsigniaResult = {
  ok: boolean;
  created: boolean;
  notified: boolean;
  notify?: InsigniaNotifyResult;
  error?: string;
};

/**
 * Otorga una insignia (Cracks / club / GPH / etc.) y, si es nueva y
 * notificable, avisa al tutor por WhatsApp plantilla (o email).
 */
export async function awardPlayerInsignia(
  admin: SupabaseClient,
  options: {
    playerId: string;
    academyId: string;
    achievementKey: string;
    matchId?: string | null;
    /** default true para insignias tipo medalla */
    notify?: boolean;
  },
): Promise<AwardPlayerInsigniaResult> {
  const {
    playerId,
    academyId,
    achievementKey,
    matchId = null,
    notify = true,
  } = options;

  if (!getAchievementDefinition(achievementKey)) {
    return {
      ok: false,
      created: false,
      notified: false,
      error: `Insignia desconocida: ${achievementKey}`,
    };
  }

  const { data: existing, error: existingError } = await admin
    .from("player_achievements")
    .select("id")
    .eq("player_id", playerId)
    .eq("achievement_key", achievementKey)
    .maybeSingle();

  if (existingError) {
    return {
      ok: false,
      created: false,
      notified: false,
      error: existingError.message,
    };
  }

  if (existing) {
    return { ok: true, created: false, notified: false };
  }

  const { error: insertError } = await admin.from("player_achievements").insert({
    player_id: playerId,
    academy_id: academyId,
    achievement_key: achievementKey,
    match_id: matchId,
  });

  if (insertError) {
    if (insertError.code === "23505") {
      return { ok: true, created: false, notified: false };
    }
    return {
      ok: false,
      created: false,
      notified: false,
      error: insertError.message,
    };
  }

  if (!notify || !isNotifiableInsigniaKey(achievementKey)) {
    return { ok: true, created: true, notified: false };
  }

  try {
    const notifyResult = await notifyInsigniaNueva(admin, {
      playerId,
      achievementKey,
    });
    return {
      ok: true,
      created: true,
      notified: notifyResult.status === "sent",
      notify: notifyResult,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al notificar insignia";
    console.warn("[insignia] notify failed", message);
    return {
      ok: true,
      created: true,
      notified: false,
      notify: {
        playerId,
        channel: "none",
        status: "failed",
        reason: message,
      },
    };
  }
}
