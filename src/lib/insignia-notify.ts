import { Resend } from "resend";
import {
  clubCallFromAchievementKey,
  isClubCallAchievementKey,
} from "@/lib/club-call-insignia";
import {
  CRACKS_ACHIEVEMENT_KEY,
  CRACKS_MEDAL_SRC,
} from "@/lib/cracks-insignia";
import {
  GPH_DIAGNOSIS_ACHIEVEMENT_KEY,
  GPH_DIAGNOSIS_MEDAL_SRC,
} from "@/lib/gph-diagnosis-insignia";
import { getAchievementDefinition } from "@/lib/player-achievements";
import { buildPublicPlayerUrl } from "@/lib/player-utils";
import {
  getWhatsAppProvider,
  sendWhatsAppMessage,
  sendWhatsAppTemplate,
} from "@/lib/whatsapp";
import type { SupabaseClient } from "@supabase/supabase-js";

const DEFAULT_TEMPLATE =
  process.env.WHATSAPP_INSIGNIA_TEMPLATE?.trim() || "mificha_insignia_nueva_v2";
const DEFAULT_LANGUAGE =
  process.env.WHATSAPP_INSIGNIA_TEMPLATE_LANG?.trim() || "es_MX";

export const NOTIFIABLE_INSIGNIA_KEYS = new Set<string>([
  CRACKS_ACHIEVEMENT_KEY,
  GPH_DIAGNOSIS_ACHIEVEMENT_KEY,
  "club_pachuca",
  "club_chivas",
  "club_santos",
  "club_tigres",
]);

export function isNotifiableInsigniaKey(key: string) {
  return NOTIFIABLE_INSIGNIA_KEYS.has(key) || isClubCallAchievementKey(key);
}

function appOrigin() {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
    "https://www.mificha.mx"
  );
}

function absoluteBrandUrl(path: string) {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${appOrigin()}${path.startsWith("/") ? path : `/${path}`}`;
}

function titleCaseWord(word: string) {
  const w = word.toLocaleLowerCase("es-MX");
  if (!w) return "";
  return w.charAt(0).toLocaleUpperCase("es-MX") + w.slice(1);
}

function firstName(full: string | null | undefined) {
  const part = String(full || "")
    .trim()
    .split(/\s+/)[0];
  return titleCaseWord(part) || "Hola";
}

function displayName(first: string, last: string) {
  return [first, last]
    .map((part) =>
      String(part || "")
        .trim()
        .split(/\s+/)
        .map(titleCaseWord)
        .join(" "),
    )
    .filter(Boolean)
    .join(" ");
}

/** Alias corto para ?insignia= en la ficha (unlock). */
export function insigniaQueryAlias(achievementKey: string) {
  if (achievementKey === CRACKS_ACHIEVEMENT_KEY) return "cracks";
  if (achievementKey === GPH_DIAGNOSIS_ACHIEVEMENT_KEY) return "gph";
  if (achievementKey.startsWith("club_")) {
    return achievementKey.slice("club_".length);
  }
  return achievementKey;
}

export function buildInsigniaNotifyUrl(slug: string, achievementKey: string) {
  const alias = insigniaQueryAlias(achievementKey);
  return `${buildPublicPlayerUrl(slug)}?insignia=${encodeURIComponent(alias)}`;
}

export function insigniaHeaderImageUrl(achievementKey: string) {
  if (achievementKey === CRACKS_ACHIEVEMENT_KEY) {
    return absoluteBrandUrl("/brand/wa-header-insignia-cracks.jpg");
  }
  if (achievementKey === GPH_DIAGNOSIS_ACHIEVEMENT_KEY) {
    return absoluteBrandUrl(GPH_DIAGNOSIS_MEDAL_SRC);
  }
  const club = clubCallFromAchievementKey(achievementKey);
  if (club) return absoluteBrandUrl(club.medalSrc);
  return absoluteBrandUrl(CRACKS_MEDAL_SRC);
}

export type InsigniaNotifyResult = {
  playerId: string;
  channel: "whatsapp" | "email" | "none";
  status: "sent" | "failed" | "skipped";
  reason?: string;
  messageId?: string;
};

type PlayerNotifyRow = {
  id: string;
  first_name: string;
  last_name: string;
  slug: string;
  academy_id: string;
  guardian_name: string | null;
  guardian_email: string | null;
  guardian_phone: string | null;
};

async function logNotification(
  supabase: SupabaseClient,
  row: {
    academy_id: string;
    player_id: string;
    channel: "whatsapp" | "email";
    recipient: string;
    status: "sent" | "failed" | "skipped";
    error_message?: string;
  },
) {
  try {
    await supabase.from("guardian_notifications").insert({
      academy_id: row.academy_id,
      player_id: row.player_id,
      match_id: null,
      channel: row.channel,
      recipient: row.recipient,
      status: row.status,
      error_message: row.error_message ?? null,
    });
  } catch {
    /* tabla opcional */
  }
}

/**
 * Avisa al tutor de una insignia nueva (Cracks / club / GPH)
 * con plantilla Meta `mificha_insignia_nueva_v2` (o env).
 */
export async function notifyInsigniaNueva(
  supabase: SupabaseClient,
  options: {
    playerId: string;
    achievementKey: string;
    /** Por si el caller ya tiene el row (evita round-trip). */
    player?: PlayerNotifyRow | null;
  },
): Promise<InsigniaNotifyResult> {
  const { playerId, achievementKey } = options;

  if (!isNotifiableInsigniaKey(achievementKey)) {
    return {
      playerId,
      channel: "none",
      status: "skipped",
      reason: "Insignia no notificable por plantilla.",
    };
  }

  const definition = getAchievementDefinition(achievementKey);
  if (!definition) {
    return {
      playerId,
      channel: "none",
      status: "skipped",
      reason: "Insignia desconocida.",
    };
  }

  let player = options.player ?? null;
  if (!player) {
    const { data } = await supabase
      .from("players")
      .select(
        "id, first_name, last_name, slug, academy_id, guardian_name, guardian_email, guardian_phone",
      )
      .eq("id", playerId)
      .maybeSingle();
    player = (data as PlayerNotifyRow | null) ?? null;
  }

  if (!player) {
    return {
      playerId,
      channel: "none",
      status: "skipped",
      reason: "Jugador no encontrado.",
    };
  }

  const phone = player.guardian_phone?.trim() || null;
  const email = player.guardian_email?.trim().toLowerCase() || null;
  const tutor = firstName(player.guardian_name);
  const playerLabel = displayName(player.first_name, player.last_name);
  const link = buildInsigniaNotifyUrl(player.slug, achievementKey);
  const headerImage = insigniaHeaderImageUrl(achievementKey);
  const whatsAppProvider = getWhatsAppProvider();

  if (phone && whatsAppProvider === "meta") {
    const sendResult = await sendWhatsAppTemplate({
      to: phone,
      name: DEFAULT_TEMPLATE,
      language: DEFAULT_LANGUAGE,
      components: [
        {
          type: "header",
          parameters: [
            {
              type: "image",
              image: { link: headerImage },
            },
          ],
        },
        {
          type: "body",
          parameters: [
            { type: "text", text: tutor },
            { type: "text", text: playerLabel },
            { type: "text", text: definition.title },
            { type: "text", text: link },
          ],
        },
      ],
    });

    await logNotification(supabase, {
      academy_id: player.academy_id,
      player_id: player.id,
      channel: "whatsapp",
      recipient: phone,
      status: sendResult.ok ? "sent" : "failed",
      error_message: sendResult.error,
    });

    if (sendResult.ok) {
      return {
        playerId,
        channel: "whatsapp",
        status: "sent",
        messageId: sendResult.messageId,
      };
    }

    // Si falla plantilla, no reintentamos texto libre fuera de ventana 24h.
    if (!email) {
      return {
        playerId,
        channel: "whatsapp",
        status: "failed",
        reason: sendResult.error,
      };
    }
  } else if (phone && whatsAppProvider === "twilio") {
    const message = [
      `Hola ${tutor}.`,
      "",
      `En la ficha de ${playerLabel} ya quedó la insignia ${definition.title}.`,
      "",
      `Ábrela aquí: ${link}`,
      "",
      "Es gratis y queda en un solo lugar.",
      "MiFicha",
    ].join("\n");
    const sendResult = await sendWhatsAppMessage({ to: phone, message });
    await logNotification(supabase, {
      academy_id: player.academy_id,
      player_id: player.id,
      channel: "whatsapp",
      recipient: phone,
      status: sendResult.ok ? "sent" : "failed",
      error_message: sendResult.error,
    });
    if (sendResult.ok) {
      return {
        playerId,
        channel: "whatsapp",
        status: "sent",
        messageId: sendResult.messageId,
      };
    }
  }

  const resendKey = process.env.RESEND_API_KEY;
  const resend =
    resendKey && resendKey !== "re_..." ? new Resend(resendKey) : null;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL ?? "MiFicha <hola@mificha.mx>";

  if (email && resend) {
    const text = [
      `Hola ${tutor}.`,
      "",
      `En la ficha de ${playerLabel} ya quedó la insignia ${definition.title}.`,
      "",
      `Ábrela aquí: ${link}`,
      "",
      "Es gratis y queda en un solo lugar.",
      "MiFicha",
    ].join("\n");

    const { error: sendError } = await resend.emails.send({
      from: fromEmail,
      to: email,
      subject: `Insignia ${definition.title} · ${playerLabel}`,
      text,
    });

    await logNotification(supabase, {
      academy_id: player.academy_id,
      player_id: player.id,
      channel: "email",
      recipient: email,
      status: sendError ? "failed" : "sent",
      error_message: sendError?.message,
    });

    return {
      playerId,
      channel: "email",
      status: sendError ? "failed" : "sent",
      reason: sendError?.message,
    };
  }

  return {
    playerId,
    channel: "none",
    status: "skipped",
    reason: phone
      ? "WhatsApp no configurado y sin email."
      : "Sin teléfono ni email del tutor.",
  };
}
