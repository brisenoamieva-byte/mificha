/**
 * WhatsApp outbound — Twilio o Meta Cloud API.
 * Sin credenciales, el envío automático usa email (Resend) o queda en modo omitido.
 */

export type WhatsAppProvider = "twilio" | "meta" | "link_only";

export interface WhatsAppSendRequest {
  to: string;
  message: string;
}

export interface WhatsAppSendResult {
  ok: boolean;
  provider: WhatsAppProvider;
  messageId?: string;
  error?: string;
  errorCode?: number;
}

function normalizePhone(raw: string) {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 10) digits = `52${digits}`;
  // MX móvil a veces viene como 521XXXXXXXXXX; Meta acepta ambos, preferimos 52…
  if (digits.length === 13 && digits.startsWith("521")) {
    digits = `52${digits.slice(3)}`;
  }
  return digits;
}

export function getWhatsAppProvider(): WhatsAppProvider {
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_WHATSAPP_FROM) {
    return "twilio";
  }
  if (process.env.WHATSAPP_CLOUD_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) {
    return "meta";
  }
  return "link_only";
}

export async function sendWhatsAppMessage(
  request: WhatsAppSendRequest,
): Promise<WhatsAppSendResult> {
  const provider = getWhatsAppProvider();
  const to = normalizePhone(request.to);

  if (provider === "link_only") {
    return {
      ok: false,
      provider,
      error:
        "WhatsApp API no configurada. Agrega email del tutor o configura Twilio/Meta en Vercel.",
    };
  }

  if (provider === "twilio") {
    return sendViaTwilio(to, request.message);
  }

  return sendViaMetaCloud(to, request.message);
}

export type WhatsAppTemplateComponent =
  | {
      type: "header";
      parameters: Array<
        | { type: "image"; image: { link: string } | { id: string } }
        | { type: "text"; text: string }
      >;
    }
  | {
      type: "body";
      parameters: Array<{ type: "text"; text: string }>;
    }
  | {
      type: "button";
      sub_type: "url" | "quick_reply";
      index: string | number;
      parameters: Array<{ type: "text"; text: string }>;
    };

export interface WhatsAppTemplateSendRequest {
  to: string;
  name: string;
  language?: string;
  components?: WhatsAppTemplateComponent[];
}

/** Plantillas Meta Cloud (Twilio Content API no está cableado aquí). */
export async function sendWhatsAppTemplate(
  request: WhatsAppTemplateSendRequest,
): Promise<WhatsAppSendResult> {
  const provider = getWhatsAppProvider();
  const to = normalizePhone(request.to);

  if (provider === "link_only") {
    return {
      ok: false,
      provider,
      error:
        "WhatsApp API no configurada. Agrega WHATSAPP_CLOUD_TOKEN y WHATSAPP_PHONE_NUMBER_ID.",
    };
  }

  if (provider === "twilio") {
    return {
      ok: false,
      provider,
      error: "Plantillas WhatsApp solo con Meta Cloud API por ahora.",
    };
  }

  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    return { ok: false, provider: "meta", error: "Meta Cloud incompleto." };
  }

  const response = await fetch(
    `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: request.name,
          language: { code: request.language ?? "es_MX" },
          components: request.components ?? [],
        },
      }),
    },
  );

  const result = (await response.json()) as {
    messages?: { id: string }[];
    error?: { message?: string; code?: number };
  };

  if (!response.ok) {
    return {
      ok: false,
      provider: "meta",
      error: result.error?.message ?? "Error Meta Cloud API (template)",
      errorCode: result.error?.code,
    };
  }

  return {
    ok: true,
    provider: "meta",
    messageId: result.messages?.[0]?.id,
  };
}

async function sendViaTwilio(
  to: string,
  message: string,
): Promise<WhatsAppSendResult> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM;

  if (!accountSid || !authToken || !from) {
    return { ok: false, provider: "twilio", error: "Twilio incompleto." };
  }

  const body = new URLSearchParams({
    To: `whatsapp:+${to}`,
    From: from.startsWith("whatsapp:") ? from : `whatsapp:${from}`,
    Body: message,
  });

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    },
  );

  const result = (await response.json()) as { sid?: string; message?: string };

  if (!response.ok) {
    return {
      ok: false,
      provider: "twilio",
      error: result.message ?? "Error Twilio",
    };
  }

  return { ok: true, provider: "twilio", messageId: result.sid };
}

function mexicoCloudRecipients(to: string): string[] {
  const digits = to.replace(/\D/g, "");
  const variants = [digits];
  if (digits.length === 12 && digits.startsWith("52") && !digits.startsWith("521")) {
    variants.push(`521${digits.slice(2)}`);
  }
  if (digits.length === 13 && digits.startsWith("521")) {
    variants.push(`52${digits.slice(3)}`);
  }
  return [...new Set(variants.filter(Boolean))];
}

async function sendViaMetaCloud(
  to: string,
  message: string,
): Promise<WhatsAppSendResult> {
  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    return { ok: false, provider: "meta", error: "Meta Cloud incompleto." };
  }

  let last: WhatsAppSendResult = {
    ok: false,
    provider: "meta",
    error: "Error Meta Cloud API",
  };

  for (const recipient of mexicoCloudRecipients(to)) {
    const response = await fetch(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: recipient,
          type: "text",
          text: { body: message },
        }),
      },
    );

    const result = (await response.json()) as {
      messages?: { id: string }[];
      error?: { message?: string; code?: number };
    };

    if (response.ok) {
      return {
        ok: true,
        provider: "meta",
        messageId: result.messages?.[0]?.id,
      };
    }

    last = {
      ok: false,
      provider: "meta",
      error: result.error?.message ?? "Error Meta Cloud API",
      errorCode: result.error?.code,
    };

    // Fuera de ventana 24h: no tiene sentido reintentar el otro formato MX.
    if (result.error?.code === 131047) return last;
  }

  return last;
}

export function buildWhatsAppLink(message: string) {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
