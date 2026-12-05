"use client";

import Link from "next/link";
import { Copy, Download, Printer } from "lucide-react";
import { useState } from "react";
import { FichaDocument } from "@/components/ficha/ficha-document";
import { BrandLogoLink } from "@/components/ui/brand-logo";
import { DiagnosisHireCard } from "@/components/public/diagnosis-hire-card";
import { GphPublicStrip } from "@/components/public/gph-public-strip";
import { AchievementUnlockMoment } from "@/components/public/achievement-unlock-moment";
import { PlayerVideoGallery } from "@/components/public/player-video-gallery";
import { ProfileViewTracker } from "@/components/public/profile-view-tracker";
import { buildPublicFichaDocument } from "@/lib/ficha-document-model";
import { buildPublicGphEvaluationPath } from "@/lib/gph-player-link";
import type { PublicPlayerData } from "@/lib/public-player";
import { buildPublicPlayerUrl } from "@/lib/player-utils";
import { trackProductEvent } from "@/lib/product-analytics";

interface PublicPlayerCardProps {
  data: PublicPlayerData;
  /** Forzar el momento de insignia (prueba local). */
  forceUnlockMoment?: boolean;
  forceUnlockKey?: string | null;
}

export function PublicPlayerCard({
  data,
  forceUnlockMoment = false,
  forceUnlockKey = null,
}: PublicPlayerCardProps) {
  const { player, history, achievements, promoVideos, gph } = data;
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const model = buildPublicFichaDocument(data);
  const fullName = model.fullName;
  const publicUrl = buildPublicPlayerUrl(player.slug);
  const storyPath = `/fut/j/${player.slug}/story-image`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Mira la ficha de ${fullName}: ${publicUrl}`,
  )}`;

  async function handleCopyLink() {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handlePrint() {
    window.print();
  }

  async function handleDownloadStory() {
    setDownloading(true);
    try {
      const res = await fetch(storyPath, { cache: "no-store" });
      if (!res.ok) throw new Error("download_failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${player.slug}-mificha.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      trackProductEvent("share_click", {
        channel: "download_story",
        kind: "academy",
      });
    } catch {
      /* ignore */
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="min-h-dvh bg-mf-canvas px-4 py-8 pb-28 mf-page-bottom sm:px-6 sm:pb-8">
      <ProfileViewTracker slug={player.slug} />
      <AchievementUnlockMoment
        playerId={player.id}
        slug={player.slug}
        firstName={player.first_name}
        lastName={player.last_name}
        achievementKeys={achievements.map((item) => item.achievement_key)}
        gph={gph}
        force={forceUnlockMoment}
        forceKey={forceUnlockKey}
      />
      <div className="mx-auto w-full max-w-[780px]">
        <div className="mb-5 flex justify-center">
          <BrandLogoLink size="sm" />
        </div>

        <FichaDocument model={model} priorityPhoto />

        {gph ? (
          <GphPublicStrip
            summary={gph}
            href={buildPublicGphEvaluationPath(player.slug)}
          />
        ) : (
          <DiagnosisHireCard playerName={fullName} className="mt-4" />
        )}

        <div className="mt-4 hidden flex-col gap-3 print:hidden sm:flex sm:flex-row sm:flex-wrap sm:justify-end">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-mf-accent-dark px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#047857] sm:flex-none sm:px-5"
          >
            Compartir por WhatsApp
          </a>
          <button
            type="button"
            onClick={() => void handleDownloadStory()}
            disabled={downloading}
            title="Baja la tarjeta vertical para tu historia de Instagram o WhatsApp."
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-mf-gph px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#163f70] disabled:opacity-60 sm:flex-none sm:px-5"
          >
            <Download className="h-4 w-4" />
            {downloading ? "Guardando…" : "Guardar para historia"}
          </button>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-mf-border bg-white px-4 py-2.5 text-sm font-semibold text-mf-text hover:bg-mf-canvas sm:flex-none sm:px-5"
          >
            <Copy className="h-4 w-4" />
            {copied ? "Link copiado" : "Copiar link"}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="demo-ficha-print-btn inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-mf-border bg-white px-4 py-2.5 text-sm font-semibold text-mf-brand hover:bg-mf-canvas sm:flex-none sm:px-5"
          >
            <Printer className="h-4 w-4" />
            Descargar PDF
          </button>
        </div>

        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-mf-border bg-white/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur print:hidden sm:hidden">
          <div className="mx-auto flex max-w-[780px] gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 flex-1 items-center justify-center rounded-lg bg-mf-accent-dark px-2.5 text-sm font-semibold text-white"
            >
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() => void handleDownloadStory()}
              disabled={downloading}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-1 rounded-lg bg-mf-gph px-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {downloading ? "…" : "Historia"}
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-lg border border-mf-border bg-white px-2.5 text-sm font-semibold text-mf-text"
            >
              <Copy className="h-4 w-4" />
              {copied ? "Ok" : "Copiar"}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="demo-ficha-print-btn inline-flex min-h-12 items-center justify-center gap-1.5 rounded-lg border border-mf-border bg-white px-2.5 text-sm font-semibold text-mf-brand"
            >
              <Printer className="h-4 w-4" />
              PDF
            </button>
          </div>
        </div>

        <div className="print:hidden">
          {history.length > 0 ? (
            <section className="mt-6 rounded-xl border border-mf-border bg-white px-5 py-6 sm:px-6">
              <h2 className="text-lg font-semibold text-mf-text">Historial</h2>
              <div className="mt-5 space-y-5 border-l-2 border-mf-border pl-5">
                {history.map((item) => (
                  <div key={item.stats.id} className="relative">
                    <span className="absolute -left-[27px] top-1 h-2.5 w-2.5 rounded-full bg-mf-brand" />
                    <p className="font-semibold text-mf-text">{item.season_name}</p>
                    <p className="text-sm text-mf-text-secondary">{item.academy_name}</p>
                    <p className="mt-1.5 text-sm text-mf-text-secondary">
                      {item.stats.total_matches} partidos · {item.stats.total_goals} goles ·{" "}
                      {item.stats.total_assists} asistencias · {item.stats.total_minutes} min
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <PlayerVideoGallery
            primaryVideoUrl={player.video_url}
            clips={promoVideos}
            playerName={player.first_name}
          />
        </div>

        <footer className="mt-8 border-t border-mf-border pt-6 text-center print:hidden">
          <BrandLogoLink className="justify-center" size="sm" />
          <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm font-medium">
            <Link href="/fut/tutor" className="text-mf-brand hover:underline">
              Crear cuenta de tutor
            </Link>
            <Link href="/fut/explorar" className="text-mf-brand hover:underline">
              Explorar directorio
            </Link>
          </div>
          <p className="mt-2 text-xs text-mf-text-muted">mificha.mx</p>
          <p className="mx-auto mt-3 max-w-lg text-xs leading-5 text-mf-text-muted">
            Ficha compartida con autorización parental. Si deseas rectificar o eliminar estos
            datos, contacta a la academia.{" "}
            <Link href="/fut/aviso-privacidad" className="text-mf-brand hover:underline">
              Privacidad
            </Link>
            {" · "}
            <Link href="/fut/terminos" className="text-mf-brand hover:underline">
              Términos
            </Link>
          </p>
        </footer>
      </div>
    </div>
  );
}
