import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/marketing/site-header";
import { GphLogo } from "@/components/ui/gph-logo";
import { Visoria2027RegisterForm } from "@/components/visoria/visoria-2027-register-form";
import {
  VISORIA_2027,
  VISORIA_2027_POSTER,
  VISORIA_2027_WHATSAPP_DISPLAY,
  visoria2027FichaHref,
  visoria2027ShareHref,
  visoria2027WhatsAppHref,
} from "@/lib/visoria-2027";

export function Visoria2027Landing() {
  const whatsappHref = visoria2027WhatsAppHref();
  const fichaHref = visoria2027FichaHref();

  return (
    <div className="flex min-h-dvh flex-col bg-mf-canvas">
      <SiteHeader actionHref="#registro" actionLabel="Registrarme" />
      <main className="flex-1">
        <section className="relative overflow-hidden bg-[#0b0b0b] text-white">
          <div className="absolute inset-x-0 top-0 h-1 bg-[#f54200]" aria-hidden />
          <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12 lg:py-16">
            <div>
              <div className="inline-flex items-center gap-3 rounded-lg bg-white px-3 py-2">
                <GphLogo size="sm" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mf-gph-ink">
                  {VISORIA_2027.organizers}
                </span>
              </div>
              <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#fb923c]">
                {VISORIA_2027.monthLabel} · {VISORIA_2027.city}
              </p>
              <h1 className="mt-3 max-w-[16ch] text-[2.35rem] font-semibold leading-[0.98] tracking-[-0.04em] sm:text-5xl lg:text-[3.2rem]">
                {VISORIA_2027.title}
              </h1>
              <p className="mt-4 max-w-xl text-lg font-medium text-white/85">
                {VISORIA_2027.headline}
              </p>
              <p className="mt-5 max-w-xl text-sm leading-7 text-white/65">
                {VISORIA_2027.pitch}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#registro" className="mf-btn-gph">
                  Registro anticipado
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href={whatsappHref}
                  className="inline-flex items-center rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Info por WhatsApp
                </a>
                <a
                  href={visoria2027ShareHref()}
                  className="inline-flex items-center rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Compartir
                </a>
              </div>
              <div className="mt-6 flex flex-wrap gap-4 text-sm text-white/70">
                <p className="inline-flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-[#fb923c]" />
                  {VISORIA_2027.datesLabel}
                </p>
                <p className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#fb923c]" />
                  {VISORIA_2027.city}
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl ring-1 ring-white/12 shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
              <Image
                src={VISORIA_2027_POSTER}
                alt="Cartel Visorías GPH–CRACKS 2027 Querétaro"
                width={1080}
                height={1080}
                priority
                className="h-auto w-full"
              />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f54200]">
            Beneficios principales
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-mf-gph-ink sm:text-3xl">
            Qué busca esta edición
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {VISORIA_2027.benefits.map((item) => (
              <article
                key={item.title}
                className="rounded-2xl border border-mf-border bg-white p-5 sm:p-6"
              >
                <h3 className="text-lg font-semibold text-mf-gph-ink">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-mf-text-secondary">
                  {item.detail}
                </p>
              </article>
            ))}
          </div>
          <p className="mt-5 text-sm leading-6 text-mf-text-secondary">
            {VISORIA_2027.note}
          </p>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 sm:pb-16">
          <div className="rounded-2xl border border-mf-border bg-white p-6 sm:p-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f54200]">
              Participan
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {VISORIA_2027.participants.map((item) => (
                <div
                  key={item}
                  className="rounded-xl bg-mf-canvas px-3 py-3 text-sm font-semibold text-mf-gph-ink"
                >
                  {item}
                </div>
              ))}
            </div>
            <p className="mt-6 text-base font-semibold text-mf-gph-ink">
              {VISORIA_2027.slogan}
            </p>
          </div>
        </section>

        <section
          id="registro"
          className="scroll-mt-24 mx-auto max-w-3xl px-4 pb-12 sm:px-6 sm:pb-16"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mf-gph">
            Inscripción
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-mf-gph-ink sm:text-3xl">
            Registro anticipado {VISORIA_2027.monthLabel}
          </h2>
          <p className="mt-3 text-sm leading-7 text-mf-text-secondary">
            Lo llena el padre, madre o tutor. Un minuto. El folio queda en MiFicha;
            GPH confirma por WhatsApp sede y horario. Sin promesa de selección, beca
            o contrato.
          </p>
          <div className="mt-8 overflow-hidden rounded-xl border border-mf-border bg-white shadow-[var(--mf-shadow)]">
            <div className="h-1 bg-mf-gph" aria-hidden />
            <div className="p-5 sm:p-7">
              <Visoria2027RegisterForm />
            </div>
          </div>
          <div className="mt-6 rounded-2xl border border-[#fdba74] bg-[#fff7ed] px-5 py-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#c2410c]">
              Después del registro
            </p>
            <p className="mt-2 text-sm leading-7 text-mf-text-secondary">
              Completa la ficha MiFicha (gratis) con foto e historia. Dudas: WhatsApp{" "}
              {VISORIA_2027_WHATSAPP_DISPLAY}.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={fichaHref} className="mf-btn-gph">
                Armar / reclamar ficha
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-full border border-mf-border bg-white px-5 py-2.5 text-sm font-semibold text-mf-gph-ink hover:bg-mf-canvas"
              >
                WhatsApp {VISORIA_2027_WHATSAPP_DISPLAY}
              </a>
            </div>
          </div>
          <p className="mt-4 text-xs leading-6 text-mf-text-muted">
            Menores de edad: el consentimiento es del tutor. Edición anterior:{" "}
            <Link href="/fut/visorias" className="font-semibold text-mf-gph hover:underline">
              /fut/visorias
            </Link>
            .{" "}
            <Link
              href="/fut/aviso-privacidad"
              className="font-semibold text-mf-brand hover:underline"
            >
              Aviso de privacidad
            </Link>
            .
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
