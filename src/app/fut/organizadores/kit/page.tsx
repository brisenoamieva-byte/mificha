import type { Metadata } from "next";
import Link from "next/link";
import { OrganizadoresKitClient } from "@/components/marketing/organizadores-kit-client";
import { SiteFooter, SiteHeader } from "@/components/marketing/site-header";

export const metadata: Metadata = {
  title: "Kit para academias y torneos | MiFicha",
  description:
    "QR, mensaje de WhatsApp y pasos para que todos los padres armen ficha en 1 minuto.",
};

const SIGNUP_URL =
  "https://www.mificha.mx/fut/entrar?next=%2Ffut%2Ftutor&utm_source=organizador&utm_medium=kit&utm_campaign=ficha_1min";

const WA_BLAST = `Hola. En el torneo / academia vamos a registrar a todos en MiFicha (ficha digital gratis).

Toma 1 minuto: nombre, fecha, posición, una foto y firmas si quieres salir en Explorar.

Arma la ficha aquí:
${SIGNUP_URL}

Cualquier duda responde a este chat.`;

export default function OrganizadoresKitPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-mf-canvas">
      <SiteHeader actionHref="/fut/entrar?next=/fut/tutor" actionLabel="Armar ficha" />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-mf-gph">
          Organizadores · Kit
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-mf-gph-ink">
          Lleva a todos los papás a armar ficha
        </h1>
        <p className="mt-3 text-sm leading-7 text-mf-text-secondary">
          Imprime el QR en la mesa de registro o mándalo por WhatsApp al grupo de
          padres. El flujo es: crear ficha → foto → firmar Explorar.
        </p>

        <ol className="mt-8 space-y-3 text-sm leading-7 text-mf-text-secondary">
          <li>
            <strong className="text-mf-gph-ink">1.</strong> Muestra el QR o el
            link en la mesa / grupo.
          </li>
          <li>
            <strong className="text-mf-gph-ink">2.</strong> El tutor entra, crea
            la ficha en ~1 minuto.
          </li>
          <li>
            <strong className="text-mf-gph-ink">3.</strong> Pide que firmen
            Explorar si quieren salir en el buscador.
          </li>
        </ol>

        <OrganizadoresKitClient signupUrl={SIGNUP_URL} whatsappText={WA_BLAST} />

        <p className="mt-10 text-sm text-mf-text-secondary">
          ¿Torneo formal con actas?{" "}
          <Link href="/fut/organizadores" className="font-semibold text-mf-gph hover:underline">
            Ver producto para organizadores
          </Link>
          {" · "}
          <Link href="/fut/captacion" className="font-semibold text-mf-gph hover:underline">
            Captación multi-estado
          </Link>
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
