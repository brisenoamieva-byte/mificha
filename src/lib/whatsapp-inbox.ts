import type { SupabaseClient } from "@supabase/supabase-js";
import { fireAndForgetOpsNotify } from "@/lib/email/ops-notify";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { sendWhatsAppMessage, sendWhatsAppTemplate } from "@/lib/whatsapp";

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
  last_read_at?: string | null;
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

function messageTs(message: Partial<WhatsAppInboxMessage> & { at?: string }) {
  return String(message.timestamp || message.at || "");
}

function normalizeMessage(
  message: Partial<WhatsAppInboxMessage> & {
    body?: string | null;
    at?: string;
  },
  threadWaId: string,
  contactName: string | null,
): WhatsAppInboxMessage {
  const ts =
    messageTs(message) || new Date().toISOString();
  return {
    id: String(message.id || `msg-${ts}`),
    wa_id: String(message.wa_id || threadWaId),
    contact_name: message.contact_name ?? contactName,
    direction: message.direction === "out" ? "out" : "in",
    type: String(message.type || "text"),
    text:
      message.text != null
        ? message.text
        : message.body != null
          ? String(message.body)
          : null,
    timestamp: ts,
    created_at: String(message.created_at || ts),
  };
}

function latestMessageTs(thread: Pick<WhatsAppInboxThread, "messages" | "updated_at">) {
  let latest = thread.updated_at || "";
  for (const message of thread.messages || []) {
    const ts = messageTs(message);
    if (ts && ts > latest) latest = ts;
  }
  return latest || new Date().toISOString();
}

/** Solo mensajes entrantes posteriores al cursor de lectura. */
function countUnread(thread: WhatsAppInboxThread): number {
  const lastRead = thread.last_read_at || "";
  if (!lastRead) {
    // Sin cursor no recontar todo el historial (eso hinchaba los badges).
    return Math.max(0, Number(thread.unread) || 0);
  }
  return thread.messages.filter(
    (m) => m.direction === "in" && m.timestamp > lastRead,
  ).length;
}

function finalizeThread(thread: WhatsAppInboxThread): WhatsAppInboxThread {
  const messages = (thread.messages || [])
    .map((m) => normalizeMessage(m, thread.wa_id, thread.contact_name))
    .sort((a, b) => messageTs(a).localeCompare(messageTs(b)));
  const trimmed =
    messages.length > MAX_MESSAGES_PER_THREAD
      ? messages.slice(-MAX_MESSAGES_PER_THREAD)
      : messages;
  const next: WhatsAppInboxThread = {
    ...thread,
    messages: trimmed,
    updated_at:
      trimmed[trimmed.length - 1]?.timestamp ||
      thread.updated_at ||
      new Date().toISOString(),
  };
  return { ...next, unread: countUnread(next) };
}

function mergeStores(
  base: WhatsAppInboxStore,
  incoming: WhatsAppInboxStore,
): WhatsAppInboxStore {
  const byId = new Map<string, WhatsAppInboxThread>();
  for (const thread of [...base.threads, ...incoming.threads]) {
    const prev = byId.get(thread.wa_id);
    if (!prev) {
      byId.set(thread.wa_id, finalizeThread({
        ...thread,
        messages: [...thread.messages],
      }));
      continue;
    }
    const messages = [...prev.messages];
    for (const msg of thread.messages) {
      if (!messages.some((m) => m.id === msg.id)) messages.push(msg);
    }
    const lastReadCandidates = [prev.last_read_at, thread.last_read_at].filter(
      Boolean,
    ) as string[];
    const last_read_at = lastReadCandidates.sort().at(-1) || null;
    // Si no hay cursor, conservar el mayor unread explícito (legado / scripts).
    const unreadFallback = Math.max(prev.unread || 0, thread.unread || 0);
    byId.set(
      thread.wa_id,
      finalizeThread({
        wa_id: thread.wa_id,
        contact_name: thread.contact_name || prev.contact_name,
        updated_at:
          thread.updated_at > prev.updated_at
            ? thread.updated_at
            : prev.updated_at,
        unread: last_read_at ? 0 : unreadFallback,
        last_read_at,
        messages,
      }),
    );
  }
  const threads = [...byId.values()].sort((a, b) =>
    b.updated_at.localeCompare(a.updated_at),
  );
  return {
    updated_at: new Date().toISOString(),
    threads: threads.slice(0, MAX_THREADS),
  };
}

async function writeWhatsAppInbox(
  admin: SupabaseClient,
  store: WhatsAppInboxStore,
) {
  await ensureOpsBucket(admin);
  // Re-lee y fusiona para no pisar hilos si hubo otra escritura concurrente.
  const latest = await readWhatsAppInbox(admin);
  const merged = mergeStores(latest, store);
  const body = new Blob([JSON.stringify(merged, null, 2)], {
    type: "application/json",
  });
  const { error } = await admin.storage.from(OPS_BUCKET).upload(STORE, body, {
    upsert: true,
    contentType: "application/json",
    cacheControl: "0",
  });
  if (error) throw new Error(error.message);
  return merged;
}

function upsertMessage(
  store: WhatsAppInboxStore,
  message: WhatsAppInboxMessage,
  opts?: { markUnread?: boolean },
): { store: WhatsAppInboxStore; created: boolean } {
  const threads = store.threads.map((t) => ({
    ...t,
    messages: [...t.messages],
  }));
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
  if (
    opts?.markUnread &&
    message.direction === "in" &&
    !thread.last_read_at
  ) {
    thread.unread = (thread.unread || 0) + 1;
  }
  const finalized = threads.map((t) =>
    t.wa_id === thread.wa_id ? finalizeThread(t) : t,
  );
  finalized.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return {
    store: {
      updated_at: new Date().toISOString(),
      threads: finalized.slice(0, MAX_THREADS),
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
  const saved = await writeWhatsAppInbox(admin, next);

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

  return saved;
}

export async function markWhatsAppThreadRead(waId: string) {
  const admin = createSupabaseAdminClient();
  const store = await readWhatsAppInbox(admin);
  const clean = waId.replace(/\D/g, "");
  const now = new Date().toISOString();
  const threads = store.threads.map((t) => {
    if (t.wa_id !== clean && !t.wa_id.endsWith(clean.slice(-10))) return t;
    // Cursor = último mensaje visto (no reloj), para no resuscribir historial.
    const last_read_at = latestMessageTs(t);
    return finalizeThread({ ...t, last_read_at, unread: 0 });
  });
  const next = { updated_at: now, threads };
  return writeWhatsAppInbox(admin, next);
}

export async function replyWhatsAppInbox(waId: string, text: string) {
  const cleanTo = waId.replace(/\D/g, "");
  const body = text.trim();
  if (!cleanTo || !body) {
    return { ok: false as const, error: "Falta teléfono o mensaje." };
  }

  let sent = await sendWhatsAppMessage({ to: cleanTo, message: body });
  if (!sent.ok && sent.errorCode === 131047) {
    const templateName =
      process.env.WHATSAPP_STAFF_REPLY_TEMPLATE?.trim() || "mificha_staff_reply";
    sent = await sendWhatsAppTemplate({
      to: cleanTo,
      name: templateName,
      language: "es_MX",
      components: [
        {
          type: "body",
          parameters: [{ type: "text", text: body.slice(0, 1024) }],
        },
      ],
    });
    if (!sent.ok) {
      return {
        ok: false as const,
        error:
          "Meta no deja texto libre si la familia no escribió en las últimas 24 h. " +
          "Cuando te contesten aquí, sí puedes responder. " +
          (sent.error || ""),
      };
    }
  } else if (!sent.ok) {
    return { ok: false as const, error: sent.error || "No se pudo enviar." };
  }

  const admin = createSupabaseAdminClient();
  const store = await readWhatsAppInbox(admin);
  const existing = store.threads.find(
    (t) => t.wa_id === cleanTo || t.wa_id.endsWith(cleanTo.slice(-10)),
  );
  const storeWaId = existing?.wa_id || cleanTo;
  const { store: next } = upsertMessage(store, {
    id: sent.messageId || `out-${Date.now()}`,
    wa_id: storeWaId,
    contact_name: existing?.contact_name || null,
    direction: "out",
    type: "text",
    text: body,
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString(),
  });
  const saved = await writeWhatsAppInbox(admin, next);
  return { ok: true as const, messageId: sent.messageId, store: saved };
}
