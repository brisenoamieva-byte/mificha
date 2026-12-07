import type { Metadata } from "next";
import { PartnershipAccessGate } from "@/components/interno/partnership-access-gate";
import { WhatsAppInboxPanel } from "@/components/interno/whatsapp-inbox-panel";

export const metadata: Metadata = {
  title: "WhatsApp inbox | MiFicha",
  robots: { index: false, follow: false },
};

export default function InternoWhatsAppPage() {
  return (
    <PartnershipAccessGate
      nextPath="/fut/interno/whatsapp"
      loadingLabel="Verificando acceso…"
    >
      <main className="min-h-dvh bg-mf-canvas">
        <WhatsAppInboxPanel />
      </main>
    </PartnershipAccessGate>
  );
}
