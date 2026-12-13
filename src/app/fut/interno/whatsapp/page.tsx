import type { Metadata } from "next";
import { InternoAccessGate } from "@/components/interno/interno-access-gate";
import { WhatsAppInboxPanel } from "@/components/interno/whatsapp-inbox-panel";

export const metadata: Metadata = {
  title: "WhatsApp inbox | MiFicha",
  robots: { index: false, follow: false },
};

export default function InternoWhatsAppPage() {
  return (
    <InternoAccessGate
      access="whatsapp"
      nextPath="/fut/interno/whatsapp"
      loadingLabel="Verificando acceso…"
    >
      <main className="min-h-dvh bg-mf-canvas">
        <WhatsAppInboxPanel />
      </main>
    </InternoAccessGate>
  );
}
