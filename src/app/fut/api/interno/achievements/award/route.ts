import { NextResponse } from "next/server";
import { awardPlayerInsignia } from "@/lib/award-player-insignia";
import { isNotifiableInsigniaKey } from "@/lib/insignia-notify";
import { canAccessPitchDeck } from "@/lib/pitch-access";
import { getAchievementDefinition } from "@/lib/player-achievements";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { getAuthedSupabaseClient } from "@/lib/supabase-server";

async function requireInterno(request: Request) {
  const supabase = await getAuthedSupabaseClient(request);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Inicia sesión." }, { status: 401 }) };
  }
  if (!canAccessPitchDeck(user.id, user.email)) {
    return { error: NextResponse.json({ error: "No autorizado." }, { status: 403 }) };
  }
  return { user };
}

type AwardInput = {
  playerId: string;
  achievementKey: string;
  academyId?: string;
  notify?: boolean;
};

function parseAwards(body: Record<string, unknown>): AwardInput[] {
  if (Array.isArray(body.awards)) {
    const parsed: AwardInput[] = [];
    for (const item of body.awards) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      const playerId = String(row.playerId ?? row.player_id ?? "").trim();
      const achievementKey = String(
        row.achievementKey ?? row.achievement_key ?? "",
      ).trim();
      if (!playerId || !achievementKey) continue;
      parsed.push({
        playerId,
        achievementKey,
        academyId:
          row.academyId == null && row.academy_id == null
            ? undefined
            : String(row.academyId ?? row.academy_id),
        notify: row.notify == null ? undefined : Boolean(row.notify),
      });
    }
    return parsed;
  }

  const playerId = String(body.playerId ?? body.player_id ?? "").trim();
  const achievementKey = String(
    body.achievementKey ?? body.achievement_key ?? "",
  ).trim();
  if (!playerId || !achievementKey) return [];
  return [
    {
      playerId,
      achievementKey,
      academyId:
        body.academyId == null && body.academy_id == null
          ? undefined
          : String(body.academyId ?? body.academy_id),
      notify: body.notify == null ? undefined : Boolean(body.notify),
    },
  ];
}

export async function POST(request: Request) {
  const gate = await requireInterno(request);
  if ("error" in gate && gate.error) return gate.error;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const awards = parseAwards(body);
  if (awards.length === 0) {
    return NextResponse.json(
      { error: "Manda playerId + achievementKey (o awards[])." },
      { status: 400 },
    );
  }

  for (const award of awards) {
    if (!getAchievementDefinition(award.achievementKey)) {
      return NextResponse.json(
        { error: `Insignia desconocida: ${award.achievementKey}` },
        { status: 400 },
      );
    }
  }

  const admin = createSupabaseAdminClient();
  const results = [];

  for (const award of awards) {
    let academyId = award.academyId;
    if (!academyId) {
      const { data: player, error } = await admin
        .from("players")
        .select("academy_id")
        .eq("id", award.playerId)
        .maybeSingle();
      if (error || !player) {
        results.push({
          playerId: award.playerId,
          achievementKey: award.achievementKey,
          ok: false,
          created: false,
          notified: false,
          error: error?.message ?? "Jugador no encontrado.",
        });
        continue;
      }
      academyId = player.academy_id as string;
    }

    const result = await awardPlayerInsignia(admin, {
      playerId: award.playerId,
      academyId,
      achievementKey: award.achievementKey,
      notify: award.notify ?? isNotifiableInsigniaKey(award.achievementKey),
    });

    results.push({
      playerId: award.playerId,
      achievementKey: award.achievementKey,
      ...result,
    });
  }

  return NextResponse.json({
    ok: results.every((row) => row.ok),
    results,
  });
}
