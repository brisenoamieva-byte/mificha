"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type ThreadListItem = {
  wa_id: string;
  contact_name: string | null;
  updated_at: string;
  unread: number;
  preview: string | null;
  message_count: number;
};

type ThreadMessage = {
  id: string;
  direction: "in" | "out";
  text: string | null;
  type: string;
  timestamp: string;
};

type ThreadDetail = {
  wa_id: string;
  contact_name: string | null;
  unread: number;
  messages: ThreadMessage[];
};

async function authHeaders() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error("Sin sesión");
  return {
    Authorization: `Bearer ${session.access_token}`,
    "Content-Type": "application/json",
  };
}

function formatWhen(iso: string) {
  try {
    return new Date(iso).toLocaleString("es-MX", {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export function WhatsAppInboxPanel() {
  const [threads, setThreads] = useState<ThreadListItem[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [thread, setThread] = useState<ThreadDetail | null>(null);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadThreads = useCallback(async () => {
    setError(null);
    const headers = await authHeaders();
    const res = await fetch("/fut/api/interno/whatsapp-inbox", {
      headers,
      cache: "no-store",
    });
    const data = (await res.json()) as {
      threads?: ThreadListItem[];
      error?: string;
    };
    if (!res.ok) throw new Error(data.error || "No se pudo cargar");
    setThreads((prev) => {
      const next = data.threads || [];
      // No re-pintar badge del hilo abierto mientras el store termina de guardar.
      if (!selected) return next;
      return next.map((t) =>
        t.wa_id === selected ? { ...t, unread: 0 } : t,
      );
    });
  }, [selected]);

  const openThread = useCallback(async (waId: string) => {
    setSelected(waId);
    setError(null);
    setOpening(true);
    setReply("");
    setThreads((prev) =>
      prev.map((t) => (t.wa_id === waId ? { ...t, unread: 0 } : t)),
    );
    try {
      const headers = await authHeaders();
      const res = await fetch(
        `/fut/api/interno/whatsapp-inbox?wa_id=${encodeURIComponent(waId)}`,
        { headers, cache: "no-store" },
      );
      const data = (await res.json()) as {
        thread?: ThreadDetail;
        error?: string;
        unread?: number;
      };
      if (!res.ok) throw new Error(data.error || "No se pudo abrir");
      if (!data.thread) {
        throw new Error("No se encontró el hilo en el store.");
      }
      setThread(data.thread);
      setThreads((prev) =>
        prev.map((t) => (t.wa_id === waId ? { ...t, unread: 0 } : t)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo abrir");
      setThread({
        wa_id: waId,
        contact_name: null,
        unread: 0,
        messages: [],
      });
    } finally {
      setOpening(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        await loadThreads();
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Error");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    const timer = setInterval(() => {
      void loadThreads().catch(() => undefined);
    }, 20000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [loadThreads]);

  async function sendReply() {
    if (!selected || !reply.trim() || sending) return;
    const text = reply.trim();
    setSending(true);
    setError(null);
    try {
      const headers = await authHeaders();
      const res = await fetch("/fut/api/interno/whatsapp-inbox", {
        method: "POST",
        headers,
        body: JSON.stringify({
          action: "reply",
          wa_id: selected,
          text,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        thread?: ThreadDetail;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || `No se envió (HTTP ${res.status})`);
      }
      setThread(data.thread || null);
      setReply("");
      await loadThreads();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error al enviar";
      setError(message);
      window.alert(`No se pudo enviar: ${message}`);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-4 px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-mf-gph">
            Interno
          </p>
          <h1 className="text-2xl font-semibold text-mf-text">
            WhatsApp inbox · 442 336 1602
          </h1>
          <p className="mt-1 max-w-xl text-sm text-mf-text-secondary">
            Contesta aquí (número Cloud 442 336 1602), no desde tu WhatsApp
            personal. Si la familia no escribió en 24 h, el envío intenta
            plantilla.
          </p>
        </div>
        <button
          type="button"
          className="mf-btn-gph-ghost"
          onClick={() => void loadThreads()}
        >
          Actualizar
        </button>
      </header>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      <div className="grid min-h-[70vh] flex-1 gap-3 lg:grid-cols-[320px_1fr]">
        <aside
          className={`overflow-hidden rounded-xl border border-mf-border bg-white ${
            selected ? "hidden lg:block" : ""
          }`}
        >
          <div className="border-b border-mf-border px-3 py-2 text-xs font-semibold uppercase tracking-wide text-mf-text-secondary">
            Conversaciones
          </div>
          {loading ? (
            <p className="p-3 text-sm text-mf-text-secondary">Cargando…</p>
          ) : threads.length === 0 ? (
            <p className="p-3 text-sm text-mf-text-secondary">
              Aún no hay mensajes entrantes. Cuando alguien responda al API,
              aparecen aquí.
            </p>
          ) : (
            <ul className="max-h-[70vh] overflow-y-auto">
              {threads.map((item) => {
                const active = item.wa_id === selected;
                return (
                  <li key={item.wa_id}>
                    <button
                      type="button"
                      onClick={() => void openThread(item.wa_id)}
                      className={`flex w-full flex-col gap-0.5 border-b border-mf-border px-3 py-3 text-left transition ${
                        active ? "bg-mf-brand/5" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-mf-text">
                          {item.contact_name || item.wa_id}
                        </span>
                        {item.unread > 0 ? (
                          <span className="rounded-full bg-mf-gph px-2 py-0.5 text-[11px] font-bold text-white">
                            {item.unread}
                          </span>
                        ) : null}
                      </div>
                      <span className="truncate text-xs text-mf-text-secondary">
                        {item.preview || "(sin texto)"}
                      </span>
                      <span className="text-[11px] text-mf-text-secondary">
                        {formatWhen(item.updated_at)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <section
          className={`min-h-[70vh] flex-col overflow-hidden rounded-xl border border-mf-border bg-white ${
            selected ? "flex" : "hidden lg:flex"
          }`}
        >
          {!selected ? (
            <div className="flex flex-1 items-center justify-center p-6 text-sm text-mf-text-secondary">
              Elige una conversación
            </div>
          ) : (
            <>
              <div className="border-b border-mf-border px-4 py-3">
                <button
                  type="button"
                  className="mb-2 text-sm font-medium text-mf-gph lg:hidden"
                  onClick={() => {
                    setSelected(null);
                    setThread(null);
                    setReply("");
                  }}
                >
                  ← Conversaciones
                </button>
                <p className="font-semibold text-mf-text">
                  {thread?.contact_name ||
                    threads.find((t) => t.wa_id === selected)?.contact_name ||
                    selected}
                </p>
                <p className="text-xs text-mf-text-secondary">+{selected}</p>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
                {opening && !thread?.messages.length ? (
                  <p className="text-sm text-mf-text-secondary">Abriendo…</p>
                ) : null}
                {(thread?.messages || []).map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.direction === "out" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                        m.direction === "out"
                          ? "bg-mf-brand text-white"
                          : "bg-slate-100 text-mf-text"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">
                        {m.text || `[${m.type}]`}
                      </p>
                      <p
                        className={`mt-1 text-[10px] ${
                          m.direction === "out" ? "text-white/70" : "text-mf-text-secondary"
                        }`}
                      >
                        {formatWhen(m.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="sticky bottom-0 border-t border-mf-border bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <div className="flex gap-2">
                  <textarea
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    rows={3}
                    placeholder="Escribe la respuesta…"
                    className="min-h-[72px] flex-1 rounded-lg border border-mf-border px-3 py-2 text-base sm:text-sm"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                        e.preventDefault();
                        void sendReply();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="mf-btn-gph min-h-12 self-end px-4 disabled:opacity-50"
                    disabled={sending || !reply.trim()}
                    onClick={() => void sendReply()}
                  >
                    {sending ? "Enviando…" : "Enviar"}
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
