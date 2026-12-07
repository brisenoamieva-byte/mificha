import type { SupabaseClient } from "@supabase/supabase-js";
import { fireAndForgetOpsNotify } from "@/lib/email/ops-notify";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { sendWhatsAppMessage } from "@/lib/whatsapp";

const OPS_BUCKET = "mificha-ops";
const STORE = "ops/whatsapp-inbox.json";
const MAX_THREADS = 120;
const MAX_MESSAGES_PER_THREAD = 200;

export type WhatsAppInboxMessage = {
  id: string;
  wa_id: string;
  contact_name: string | null;
  direction: "in" | "out";
  type: string;
  text: string | null;
  timestamp: string;
  created_at: string;
};

export type WhatsAppInboxThread = {
  wa_id: string;
  contact_name: string | null;
  updated_at: string;
  unread: number;
  messages: WhatsAppInboxMessage[];
};

export type WhatsAppInboxStore = {
  updated_at: string;
  threads: WhatsAppInboxThread[];
};

function emptyStore(): WhatsAppInboxStore {
  return { updated_at: new Date().toISOString(), threads: [] };
}

async function ensureOpsBucket(admin: SupabaseClient) {
  const { data } = await admin.storage.listBuckets();
  if (data?.some((bucket) => bucket.name === OPS_BUCKET)) return;
  await admin.storage.createBucket(OPS_BUCKET, { public: false });
}

export async function readWhatsAppInbox(
  admin?: SupabaseClient,
): Promise<WhatsAppInboxStore> {
  const client = admin ?? createSupabaseAdminClient();
  const { data, error } = await client.storage.from(OPS_BUCKET).download(STORE);
  if (error || !data) return emptyStore();
  try {
    const parsed = JSON.parse(await data.text()) as WhatsAppInboxStore;
    if (!parsed || !Array.isArray(parsed.threads)) return emptyStore();
    return {
      updated_at: parsed.updated_at || new Date().toISOString(),
      threads: parsed.threads,
    };
  } catch {
    return emptyStore();
  }
}

async function writeWhatsAppInbox(
  admin: SupabaseClient,
  store: WhatsAppInboxStore,
) {
  await ensureOpsBucket(admin);
  const body = new Blob([JSON.stringify(store, null, 2)], {
    type: "application/json",
  });
  const { error } = await admin.storage.from(OPS_BUCKET).upload(STORE, body, {
    upsert: true,
    contentType: "application/json",
    cacheControl: "0",
  });
  if (error) throw new Error(error.message);
}

function upsertMessage(
  store: WhatsAppInboxStore,
  message: WhatsAppInboxMessage,
  opts?: { markUnread?: boolean },
): { store: WhatsAppInboxStore; created: boolean } {
  const threads = [...store.threads];
  let thread = threads.find((t) => t.wa_id === message.wa_id);
  if (!thread) {
    thread = {
      wa_id: message.wa_id,
      contact_name: message.contact_name,
      updated_at: message.timestamp,
      unread: 0,
      messages: [],
    };
    threads.unshift(thread);
  }

  if (message.contact_name) thread.contact_name = message.contact_name;
  if (thread.messages.some((m) => m.id === message.id)) {
    return {
      store: { updated_at: store.updated_at, threads },
      created: false,
    };
  }

  thread.messages.push(message);
  thread.messages.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  if (thread.messages.length > MAX_MESSAGES_PER_THREAD) {
    thread.messages = thread.messages.slice(-MAX_MESSAGES_PER_THREAD);
  }
  thread.updated_at = message.timestamp;
  if (opts?.markUnread && message.direction === "in") {
    thread.unread += 1;
  }

  threads.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return {
    store: {
      updated_at: new Date().toISOString(),
      threads: threads.slice(0, MAX_THREADS),
    },
    created: true,
  };
}

export async function appendInboundWhatsAppMessage(input: {
  id: string;
  wa_id: string;
  contact_name?: string | null;
  type: string;
  text?: string | null;
  timestampUnix?: string | number | null;
}) {
  const admin = createSupabaseAdminClient();
  const store = await readWhatsAppInbox(admin);
  const ts =
    input.timestampUnix != null && String(input.timestampUnix).trim()
      ? new Date(Number(input.timestampUnix) * 1000).toISOString()
      : new Date().toISOString();

  const waId = String(input.wa_id).replace(/\D/g, "");
  const contactName = input.contact_name?.trim() || null;
  const text = input.text?.trim() || null;
  const { store: next, created } = upsertMessage(
    store,
    {
      id: input.id,
      wa_id: waId,
      contact_name: contactName,
      direction: "in",
      type: input.type || "text",
      text,
      timestamp: ts,
      created_at: new Date().toISOString(),
    },
    { markUnread: true },
  );
  await writeWhatsAppInbox(admin, next);

  if (created) {
    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL || "https://www.mificha.mx"
    ).replace(/\/$/, "");
    fireAndForgetOpsNotify({
      kind: "whatsapp_inbound",
      subject: `WhatsApp nuevo · ${contactName || waId}`,
      lines: [
        ["De", contactName || "—"],
        ["Teléfono", `+${waId}`],
        ["Mensaje", text || `[${input.type || "media"}]`],
        ["Bandeja", `${appUrl}/fut/interno/whatsapp`],
      ],
    });
  }

  return next;
}

export async function markWhatsAppThreadRead(waId: string) {
  const admin = createSupabaseAdminClient();
  const store = await readWhatsAppInbox(admin);
  const threads = store.threads.map((t) =>
    t.wa_id === waId.replace(/\D/g, "") ? { ...t, unread: 0 } : t,
  );
  const next = { updated_at: new Date().toISOString(), threads };
  await writeWhatsAppInbox(admin, next);
  return next;
}

export async function replyWhatsAppInbox(waId: string, text: string) {
  const cleanTo = waId.replace(/\D/g, "");
  const body = text.trim();
  if (!cleanTo || !body) {
    return { ok: false as const, error: "Falta teléfono o mensaje." };
  }

  const sent = await sendWhatsAppMessage({ to: cleanTo, message: body });
  if (!sent.ok) {
    return { ok: false as const, error: sent.error || "No se pudo enviar." };
  }

  const admin = createSupabaseAdminClient();
  const store = await readWhatsAppInbox(admin);
  const { store: next } = upsertMessage(store, {
    id: sent.messageId || `out-${Date.now()}`,
    wa_id: cleanTo,
    contact_name: null,
    direction: "out",
    type: "text",
    text: body,
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString(),
  });
  await writeWhatsAppInbox(admin, next);
  return { ok: true as const, messageId: sent.messageId, store: next };
}
