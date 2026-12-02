import Link from "next/link";
import { BarChart3, ClipboardList, MessageCircle, Printer } from "lucide-react";
import { HomeFichaPreview } from "@/components/marketing/home-ficha-preview";
import { CURRENT_SEASON_LABEL } from "@/lib/marketing-season";
import { WithBrandName } from "@/components/ui/brand-wordmark";

export function PadresPageHero() {
  return (
    <section className="relative overflow-hidden border-b border-mf-border bg-mf-surface">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_90%_60%_at_0%_0%,rgba(27,79,140,0.07),transparent_55%),radial-gradient(ellipse_70%_50%_at_100%_100%,rgba(52,211,153,0.06),transparent_50%)]"
        aria-hidden
      />

      <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-start lg:gap-12">
          <div className="max-w-xl lg:pt-2">
            <p className="mf-marketing-eyebrow">Padres y jugadores · {CURRENT_SEASON_LABEL}</p>
            <h1 className="mt-4 text-[2rem] font-semibold leading-[1.08] tracking-[-0.035em] text-mf-text sm:text-[2.5rem]">
              Llena la ficha. Que te vean los agentes.
            </h1>
            <p className="mt-5 text-base leading-8 text-mf-text-secondary sm:text-[1.0625rem]">
              <WithBrandName>
                Arma la ficha de tu hijo (fotos, videos e historia), lleva el seguimiento y
                publícalo en Explorar para agentes y scouts. Si hay torneo ligado, suma stats.
              </WithBrandName>
            </p>

            <ul className="mt-6 flex flex-wrap gap-2">
              {[
                { icon: Printer, label: "Ficha del jugador" },
                { icon: MessageCircle, label: "Visible para agentes" },
                { icon: ClipboardList, label: "Diagnóstico GPH" },
                { icon: BarChart3, label: "Seguimiento / stats" },
              ].map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-mf-border-subtle bg-mf-canvas px-3 py-1.5 text-xs font-medium text-mf-text-secondary"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-mf-brand" aria-hidden />
                  {label}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/fut/entrar?next=/fut/tutor&utm_source=padres&utm_medium=cta&utm_campaign=crear_ficha"
                className="mf-btn-gph"
              >
                Ir al espacio tutor
              </Link>
              <Link href="/fut/evaluaciones" className="mf-btn-gph-ghost">
                Diagnóstico GPH
              </Link>
            </div>
          </div>

          <div className="min-w-0 lg:justify-self-end">
            <HomeFichaPreview />
          </div>
        </div>
      </div>
    </section>
  );
}
