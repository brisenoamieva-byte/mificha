import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { appendInboundWhatsAppMessage } from "@/lib/whatsapp-inbox";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function verifyToken() {
  return (
    process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim() ||
    process.env.META_WEBHOOK_VERIFY_TOKEN?.trim() ||
    ""
  );
}

function appSecret() {
  return (
    process.env.WHATSAPP_APP_SECRET?.trim() ||
    process.env.META_APP_SECRET?.trim() ||
    ""
  );
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/** Meta webhook verification (GET). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  const expected = verifyToken();

  if (mode === "subscribe" && challenge && expected && token === expected) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json({ error: "forbidden" }, { status: 403 });
}

type WaChangeValue = {
  contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>;
  messages?: Array<{
    id?: string;
    from?: string;
    timestamp?: string;
    type?: string;
    text?: { body?: string };
    button?: { text?: string };
    interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } };
  }>;
  statuses?: unknown[];
};

/** Inbound messages + statuses (POST). */
export async function POST(request: Request) {
  const raw = await request.text();
  const secret = appSecret();
  if (secret) {
    const signature = request.headers.get("x-hub-signature-256") || "";
    const expected = `sha256=${createHmac("sha256", secret).update(raw).digest("hex")}`;
    if (!signature || !safeEqual(signature, expected)) {
      return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
    }
  }

  let payload: {
    object?: string;
    entry?: Array<{
      changes?: Array<{ field?: string; value?: WaChangeValue }>;
    }>;
  };
  try {
    payload = JSON.parse(raw) as typeof payload;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (payload.object !== "whatsapp_business_account") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  let saved = 0;
  for (const entry of payload.entry || []) {
    for (const change of entry.changes || []) {
      if (change.field !== "messages") continue;
      const value = change.value || {};
      const contacts = value.contacts || [];
      for (const message of value.messages || []) {
        const waId = String(message.from || "").replace(/\D/g, "");
        if (!waId || !message.id) continue;
        const contact = contacts.find((c) => String(c.wa_id || "").replace(/\D/g, "") === waId);
        const text =
          message.text?.body ||
          message.button?.text ||
          message.interactive?.button_reply?.title ||
          message.interactive?.list_reply?.title ||
          null;
        try {
          await appendInboundWhatsAppMessage({
            id: message.id,
            wa_id: waId,
            contact_name: contact?.profile?.name || null,
            type: message.type || "text",
            text,
            timestampUnix: message.timestamp,
          });
          saved += 1;
        } catch (err) {
          console.error("[wa-webhook] save_failed", err);
        }
      }
    }
  }

  return NextResponse.json({ ok: true, saved });
}
