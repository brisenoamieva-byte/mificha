import { NextResponse } from "next/server";
import { getAuthedSupabaseClient } from "@/lib/supabase-server";
import { canAccessWhatsAppInbox } from "@/lib/whatsapp-inbox-access";
import {
  markWhatsAppThreadRead,
  readWhatsAppInbox,
  replyWhatsAppInbox,
} from "@/lib/whatsapp-inbox";

export const dynamic = "force-dynamic";

async function requireInboxStaff(request: Request) {
  const supabase = await getAuthedSupabaseClient(request);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Inicia sesión." }, { status: 401 }) };
  }
  if (!canAccessWhatsAppInbox({ id: user.id, email: user.email })) {
    return { error: NextResponse.json({ error: "No autorizado." }, { status: 403 }) };
  }
  return { user };
}

export async function GET(request: Request) {
  const gate = await requireInboxStaff(request);
  if ("error" in gate) return gate.error;

  const store = await readWhatsAppInbox();
  const url = new URL(request.url);
  const waId = url.searchParams.get("wa_id")?.replace(/\D/g, "") || "";
  if (waId) {
    const refreshed = await markWhatsAppThreadRead(waId);
    const thread =
      refreshed.threads.find((t) => t.wa_id === waId) ||
      refreshed.threads.find((t) => t.wa_id.endsWith(waId.slice(-10))) ||
      null;
    return NextResponse.json({
      thread,
      unread: 0,
      updated_at: refreshed.updated_at,
    });
  }

  return NextResponse.json({
    updated_at: store.updated_at,
    threads: store.threads.map((t) => ({
      wa_id: t.wa_id,
      contact_name: t.contact_name,
      updated_at: t.updated_at,
      unread: Math.max(0, Number(t.unread) || 0),
      preview: (() => {
        const last = t.messages[t.messages.length - 1] as
          | { text?: string | null; body?: string | null }
          | undefined;
        return last?.text || last?.body || null;
      })(),
      message_count: t.messages.length,
    })),
  });
}

export async function POST(request: Request) {
  const gate = await requireInboxStaff(request);
  if ("error" in gate) return gate.error;

  const body = (await request.json()) as {
    action?: "reply" | "read";
    wa_id?: string;
    text?: string;
  };

  const waId = String(body.wa_id || "").replace(/\D/g, "");
  if (!waId) {
    return NextResponse.json({ error: "Falta wa_id." }, { status: 400 });
  }

  if (body.action === "read") {
    const store = await markWhatsAppThreadRead(waId);
    return NextResponse.json({ ok: true, store });
  }

  if (body.action === "reply") {
    const result = await replyWhatsAppInbox(waId, String(body.text || ""));
    if (!result.ok) {
      console.error("[wa-inbox] reply_failed", waId, result.error);
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    const thread =
      result.store.threads.find((t) => t.wa_id === waId) ||
      result.store.threads.find((t) => t.wa_id.endsWith(waId.slice(-10))) ||
      null;
    return NextResponse.json({
      ok: true,
      messageId: result.messageId,
      thread,
    });
  }

  return NextResponse.json({ error: "action inválida" }, { status: 400 });
}
