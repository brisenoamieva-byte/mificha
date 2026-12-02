"use client";

import { useState } from "react";
import QRCode from "react-qr-code";
import { Copy, MessageCircle } from "lucide-react";

export function OrganizadoresKitClient({
  signupUrl,
  whatsappText,
}: {
  signupUrl: string;
  whatsappText: string;
}) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const waHref = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  async function copy(text: string, kind: "link" | "msg") {
    try {
      await navigator.clipboard.writeText(text);
      if (kind === "link") {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 1800);
      } else {
        setCopiedMsg(true);
        window.setTimeout(() => setCopiedMsg(false), 1800);
      }
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="mt-8 grid gap-6 sm:grid-cols-2">
      <article className="rounded-2xl border border-mf-border bg-white px-5 py-6">
        <h2 className="text-base font-semibold text-mf-gph-ink">QR mesa de registro</h2>
        <p className="mt-2 text-sm leading-6 text-mf-text-secondary">
          Imprímelo o muéstralo en el celular. Lleva directo a armar ficha.
        </p>
        <div className="mt-5 flex justify-center rounded-xl border border-mf-border bg-white p-4">
          <QRCode value={signupUrl} size={168} />
        </div>
        <button
          type="button"
          onClick={() => void copy(signupUrl, "link")}
          className="mf-btn-gph-ghost mt-4 w-full justify-center"
        >
          <Copy className="h-4 w-4" />
          {copiedLink ? "Link copiado" : "Copiar link"}
        </button>
      </article>

      <article className="rounded-2xl border border-mf-border bg-white px-5 py-6">
        <h2 className="text-base font-semibold text-mf-gph-ink">Mensaje WhatsApp</h2>
        <p className="mt-2 text-sm leading-6 text-mf-text-secondary">
          Pégalo en el grupo de padres o mándalo 1:1.
        </p>
        <pre className="mt-4 max-h-56 overflow-auto whitespace-pre-wrap rounded-xl border border-mf-border bg-mf-canvas px-3 py-3 text-xs leading-5 text-mf-text-secondary">
          {whatsappText}
        </pre>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void copy(whatsappText, "msg")}
            className="mf-btn-gph-ghost"
          >
            <Copy className="h-4 w-4" />
            {copiedMsg ? "Copiado" : "Copiar mensaje"}
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="mf-btn-gph inline-flex items-center gap-2"
          >
            <MessageCircle className="h-4 w-4" />
            Abrir WhatsApp
          </a>
        </div>
      </article>
    </div>
  );
}
