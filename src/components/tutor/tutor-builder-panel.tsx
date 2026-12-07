"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Circle,
  Copy,
  ExternalLink,
  FileText,
  ImagePlus,
  MessageCircle,
  Video,
} from "lucide-react";
import { TutorCareerSummaryCard } from "@/components/tutor/tutor-career-summary";
import { TutorConsentPanel } from "@/components/tutor/tutor-consent-panel";
import { TutorPublicFicha } from "@/components/tutor/tutor-public-ficha";
import { TutorShareActions } from "@/components/tutor/tutor-share-actions";
import { agentMaterialsPath } from "@/lib/agent-materials";
import { buildTutorShareAbsoluteUrl } from "@/lib/og-tutor-share";
import { MexicoLocationSelect } from "@/components/ui/mexico-location-select";
import {
  defaultTutorSeasonLabel,
  TUTOR_POSITION_OPTIONS,
  TUTOR_TOURNAMENT_PRESETS,
  tutorSharePath,
  type GuardianKind,
  type TutorChild,
  type TutorMaterialKind,
  type TutorSeasonInput,
  type TutorSeasonStat,
} from "@/lib/tutor-family";
import {
  buildTutorProgress,
  isCoreBasicsReady,
  isExploreListingReady,
  type TutorBuilderStepId,
} from "@/lib/tutor-ficha-progress";
import { buildPlayerShareWhatsAppText } from "@/lib/viral-share";
import { MEMBERSHIP_CHECKOUT_DISABLED } from "@/lib/gph-commerce";
import type { TutorLinkedPerformance } from "@/lib/tutor-linked-performance";
import {
  claimStatusLabel,
  type TutorSeasonClaim,
} from "@/lib/tutor-season-claims";
import type { TutorMembership } from "@/lib/tutor-memberships";
import { childHasAnyMembership, childMemberships } from "@/lib/tutor-memberships";
import type { TutorLinkRequest } from "@/lib/tutor-link-requests";
import { parseLinesToList, parseTitleDetailLines } from "@/lib/tutor-family";
import { cn } from "@/lib/utils";
import {
  formatQuotaMb,
  TUTOR_VIDEO_QUOTA_BYTES,
  tutorMediaMaxLabel,
  type TutorUploadState,
} from "@/lib/tutor-media-limits";
import {
  MOBILE_FILE_OVERLAY_CLASS,
  MOBILE_PHOTO_ACCEPT,
  MOBILE_VIDEO_ACCEPT,
} from "@/lib/mobile-file-input";

function buildEmptySeasonForm(club?: string | null) {
  return {
    tournament_name: "",
    season_label: defaultTutorSeasonLabel(),
    team_name: (club ?? "").trim(),
    matches: "",
    goals: "",
    assists: "",
    minutes: "",
    notes: "",
  };
}

const emptySeasonForm = buildEmptySeasonForm();

const inputClass =
  "mf-input mt-1 focus:!border-mf-gph focus:!shadow-[0_0_0_3px_color-mix(in_srgb,var(--mf-gph)_16%,transparent)]";

export interface TutorBuilderChild {
  id: string;
  player_name: string;
  membership_until: string | null;
  share_token: string;
  public_code: string;
  active: boolean;
  linked_player_id?: string | null;
  linked_academy_id?: string | null;
  linked_academy_name?: string | null;
  linked_player_slug?: string | null;
  linked_at?: string | null;
  memberships?: TutorMembership[];
  linked_performance?: TutorLinkedPerformance | null;
  linked_performances?: TutorLinkedPerformance[] | null;
  seasons?: TutorSeasonStat[];
  season_claims?: Record<string, TutorSeasonClaim>;
  view_stats?: {
    total_views: number;
    unique_visitors: number;
    views_last_7_days: number;
  } | null;
  explore_opt_in?: boolean;
  explore_opt_in_at?: string | null;
  explore_consent_evidence?: TutorChild["explore_consent_evidence"];
  profile: TutorChild["profile"];
  materials: Array<{
    id: string;
    kind: TutorMaterialKind;
    title: string;
    body: string | null;
    url: string | null;
    created_at: string;
    is_cover?: boolean;
    is_featured?: boolean;
  }>;
}

export interface TutorLinkSuggestion {
  player_id: string;
  academy_id: string;
  academy_name: string;
  player_name: string;
  slug: string;
  reason: string;
  match?: "code" | "birth" | "contact";
}

interface TutorBuilderPanelProps {
  child: TutorBuilderChild;
  form: {
    player_name: string;
    public_code: string;
    birth_date: string;
    position: string;
    club: string;
    school: string;
    city: string;
    state: string;
    height_cm: string;
    weight_kg: string;
    nationality: string;
    nui: string;
    dominant_foot: "" | "left" | "right" | "both";
    bio: string;
    goals: string;
    youtube_url: string;
    transfermarkt_url: string;
    role_title: string;
    tagline: string;
    contact_email: string;
    contact_whatsapp: string;
    show_contact_email: boolean;
    show_contact_whatsapp: boolean;
    show_contact_academy: boolean;
    instagram: string;
    facebook: string;
    tiktok: string;
    highlight_chips_text: string;
    achievements_text: string;
    callups_text: string;
  };
  setForm: React.Dispatch<
    React.SetStateAction<TutorBuilderPanelProps["form"]>
  >;
  busy: boolean;
  linkBusy: boolean;
  copied: boolean;
  linkSuggestions: TutorLinkSuggestion[];
  pendingLinks?: TutorLinkRequest[];
  storyTitle: string;
  storyBody: string;
  setStoryTitle: (value: string) => void;
  setStoryBody: (value: string) => void;
  onSaveProfile: (event: React.FormEvent) => void;
  onSaveStory: (event: React.FormEvent) => void;
  onFile: (kind: "photo" | "video", files: FileList | File[] | File | undefined) => void;
  onDeleteMaterial: (materialId: string) => void;
  onSetCover: (materialId: string) => void;
  onSetFeaturedVideo: (materialId: string) => void;
  onSaveSeason: (input: TutorSeasonInput, seasonId?: string | null) => void;
  onDeleteSeason: (seasonId: string) => void;
  onReorderSeasons: (orderedIds: string[]) => void;
  uploadState?: TutorUploadState | null;
  uploadError?: string | null;
  videoUsedBytes?: number;
  videoQuotaBytes?: number;
  onCopyShare: () => void;
  onCopyPublicCode: () => void;
  onLinkPlayer: (playerId: string, match?: TutorLinkSuggestion["match"]) => void;
  onUnlinkPlayer: (playerId?: string) => void;
  onCancelLinkRequest?: (requestId: string) => void;
  onToggleExploreOptIn: (enabled: boolean, acceptorName?: string) => void;
  onSignLinkedAcademyConsent?: (acceptorName?: string) => void;
  workspace?: GuardianKind;
}

export function TutorBuilderPanel({
  child,
  form,
  setForm,
  busy,
  linkBusy,
  copied,
  linkSuggestions,
  pendingLinks = [],
  storyTitle,
  storyBody,
  setStoryTitle,
  setStoryBody,
  onSaveProfile,
  onSaveStory,
  onFile,
  onDeleteMaterial,
  onSetCover,
  onSetFeaturedVideo,
  onSaveSeason,
  onDeleteSeason,
  onReorderSeasons,
  uploadState = null,
  uploadError = null,
  videoUsedBytes = 0,
  videoQuotaBytes = TUTOR_VIDEO_QUOTA_BYTES,
  onCopyShare,
  onCopyPublicCode,
  onToggleExploreOptIn,
  onSignLinkedAcademyConsent,
  onLinkPlayer,
  onUnlinkPlayer,
  onCancelLinkRequest,
  workspace = "tutor",
}: TutorBuilderPanelProps) {
  const videoQuota = formatQuotaMb(videoUsedBytes, videoQuotaBytes);
  const videoFull = videoQuota.remainingBytes <= 0;
  const [seasonForm, setSeasonForm] = useState(() =>
    buildEmptySeasonForm(child.profile.club || form.club),
  );
  const [editingSeasonId, setEditingSeasonId] = useState<string | null>(null);
  const [weekendForm, setWeekendForm] = useState({
    goals: "",
    assists: "",
    minutes: "",
  });
  const [weekendSaved, setWeekendSaved] = useState(false);
  const [weekendError, setWeekendError] = useState<string | null>(null);
  const [showOptionalSteps, setShowOptionalSteps] = useState(false);
  const editorPanelRef = useRef<HTMLDivElement | null>(null);
  const isGoalkeeper = /portero/i.test(form.position || child.profile.position || "");

  const draftProfile = useMemo(
    () => ({
      birth_date: form.birth_date || null,
      position: form.position || null,
      club: form.club || null,
      school: form.school || null,
      city: form.city || null,
      state: form.state || null,
      height_cm: form.height_cm ? Number(form.height_cm) : null,
      weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
      nationality: form.nationality || null,
      nui: form.nui || null,
      dominant_foot: form.dominant_foot || null,
      bio: form.bio || null,
      goals: form.goals || null,
      youtube_url: form.youtube_url || null,
      transfermarkt_url: form.transfermarkt_url || null,
      role_title: form.role_title || null,
      tagline: form.tagline || null,
      contact_email: form.contact_email || null,
      contact_whatsapp: form.contact_whatsapp || null,
      show_contact_email: Boolean(form.show_contact_email),
      show_contact_whatsapp: Boolean(form.show_contact_whatsapp),
      show_contact_academy: Boolean(form.show_contact_academy),
      instagram: form.instagram || null,
      facebook: form.facebook || null,
      tiktok: form.tiktok || null,
      highlight_chips: parseLinesToList(form.highlight_chips_text, 4),
      achievements: parseTitleDetailLines(form.achievements_text, 12),
      callups: parseTitleDetailLines(form.callups_text, 12).map((row) => ({
        level: row.title,
        detail: row.detail,
      })),
    }),
    [form],
  );

  const seasons = child.seasons ?? [];
  const seasonClaims = child.season_claims ?? {};
  const memberships = childMemberships(child);
  const hasLinkedAcademy = childHasAnyMembership(child);
  const linkedPerformances =
    child.linked_performances && child.linked_performances.length > 0
      ? child.linked_performances
      : child.linked_performance
        ? [child.linked_performance]
        : [];

  const progress = useMemo(
    () =>
      buildTutorProgress({
        player_name: form.player_name || child.player_name,
        profile: draftProfile,
        materials: child.materials,
        seasons,
        hasLinkedAcademy,
        exploreOptIn: Boolean(child.explore_opt_in),
      }),
    [
      hasLinkedAcademy,
      child.explore_opt_in,
      child.materials,
      child.player_name,
      draftProfile,
      form.player_name,
      seasons,
    ],
  );
  const [step, setStep] = useState<TutorBuilderStepId>(progress.next.id);
  /** Si está activo, guardar/subir no salta al siguiente paso del resumen. */
  const [keepCapturing, setKeepCapturing] = useState(false);
  const lastChildId = useRef(child.id);
  const shareAccess = child.public_code || child.share_token;
  const shareHref = shareAccess ? tutorSharePath(shareAccess) : null;
  const materialsHref = shareAccess ? agentMaterialsPath(shareAccess) : null;
  const showAcademy = hasLinkedAcademy || linkSuggestions.length > 0;
  const absoluteShareUrl = shareAccess
    ? buildTutorShareAbsoluteUrl(shareAccess)
    : null;
  const whatsappShareHref = absoluteShareUrl
    ? `https://wa.me/?text=${encodeURIComponent(
        buildPlayerShareWhatsAppText({
          playerName: form.player_name || child.player_name,
          publicCode: child.public_code,
          shareUrl: absoluteShareUrl,
        }),
      )}`
    : null;
  const nextAction = progress.nextAction;
  const basicsReady = isCoreBasicsReady({
    player_name: form.player_name || child.player_name,
    profile: {
      birth_date: form.birth_date || child.profile.birth_date,
      position: form.position || child.profile.position,
    },
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const stepParam = (params.get("step") || "").trim().toLowerCase();
    const hash = window.location.hash;

    // Deep link desde WhatsApp/email: abrir directo la firma de Explorar.
    if (stepParam === "compartir" || hash === "#compartir") {
      setStep("compartir");
      setKeepCapturing(true);
      window.setTimeout(() => {
        document.getElementById("tutor-consent")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 160);
      return;
    }

    if (
      stepParam === "rendimiento" ||
      hash === "#fin-de-semana" ||
      hash === "#rendimiento"
    ) {
      setStep("rendimiento");
      setKeepCapturing(true);
      window.setTimeout(() => {
        document.getElementById("fin-de-semana")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 160);
      return;
    }

    // Onboarding corto: datos → foto → firmar (un solo siguiente paso).
    setStep(progress.nextAction.step);
    setKeepCapturing(true);
    // Solo al cambiar de ficha.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- boot por child
  }, [child.id]);

  function goToStep(next: TutorBuilderStepId) {
    setStep(next);
    window.setTimeout(() => {
      editorPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  useEffect(() => {
    if (lastChildId.current === child.id) return;
    lastChildId.current = child.id;
    setStep(progress.next.id);
    setKeepCapturing(true);
  }, [child.id, progress.next.id]);

  useEffect(() => {
    if (keepCapturing) return;
    setStep(progress.next.id);
  }, [child.materials.length, child.player_name, child.profile.bio, child.profile.position, keepCapturing, progress.next.id]);

  const previewChild: TutorChild = {
    id: child.id,
    guardian_user_id: "",
    guardian_email: "",
    guardian_phone: null,
    player_name: form.player_name || child.player_name,
    membership_until: child.membership_until,
    source_folios: [],
    share_token: child.share_token,
    public_code: child.public_code || "",
    profile: draftProfile,
    created_at: "",
    memberships,
    linked_player_id: child.linked_player_id ?? null,
    linked_academy_id: child.linked_academy_id ?? null,
    linked_academy_name: child.linked_academy_name ?? null,
    linked_player_slug: child.linked_player_slug ?? null,
    linked_at: child.linked_at ?? null,
    explore_opt_in: Boolean(child.explore_opt_in),
    explore_opt_in_at: child.explore_opt_in_at ?? null,
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start">
      <div className="order-2 space-y-4 lg:sticky lg:top-20 lg:order-1">
        <div className="rounded-2xl border border-mf-border bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mf-gph">
                Vista previa
              </p>
              <h2 className="mt-1 text-lg font-semibold text-mf-gph-ink">
                Así se ve la ficha
              </h2>
              <p className="mt-1 text-sm text-mf-text-secondary">
                {progress.statusLabel} · {progress.percent}% completa
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {child.public_code ? (
                <button
                  type="button"
                  className="rounded-lg border border-mf-gph/30 bg-mf-gph-soft px-3 py-2 font-mono text-sm font-bold tracking-wide text-mf-gph"
                  onClick={onCopyPublicCode}
                  title="Código de jugador: tu número en toda MiFicha. Clic para copiar."
                >
                  {child.public_code}
                </button>
              ) : null}
              {shareHref ? (
                <>
                  <Link href={shareHref} target="_blank" className="mf-btn-gph">
                    <ExternalLink className="h-4 w-4" />
                    Abrir ficha
                  </Link>
                  <button type="button" className="mf-btn-gph-ghost" onClick={onCopyShare}>
                    <Copy className="h-4 w-4" />
                    {copied ? "Copiado" : "Copiar link"}
                  </button>
                </>
              ) : null}
              {materialsHref ? (
                <Link href={materialsHref} target="_blank" className="mf-btn-gph-ghost">
                  <FileText className="h-4 w-4" />
                  Kit PDF
                </Link>
              ) : null}
            </div>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-mf-canvas">
            <div
              className="h-full rounded-full bg-mf-gph transition-[width] duration-500"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          {whatsappShareHref && progress.coreLaunchReady ? (
            <a
              href={whatsappShareHref}
              target="_blank"
              rel="noreferrer"
              className="mf-btn-gph mt-4 inline-flex w-full items-center justify-center gap-2 sm:w-auto"
            >
              <MessageCircle className="h-4 w-4" />
              Mandar por WhatsApp
            </a>
          ) : null}
          {!progress.coreLaunchReady ? (
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3">
              <p className="text-sm font-semibold text-amber-950">
                Termina tu ficha ({progress.percent}%)
              </p>
              <ul className="mt-2 space-y-1 text-sm text-amber-950/90">
                <li>
                  {isCoreBasicsReady({
                    player_name: child.player_name,
                    profile: child.profile,
                  })
                    ? "✓ Datos básicos"
                    : "○ Datos básicos (nombre, nacimiento, posición)"}
                </li>
                <li>
                  {progress.photos > 0 ? "✓ Foto" : "○ Foto de portada"}
                </li>
                <li>
                  {child.explore_opt_in
                    ? "✓ Firma Explorar"
                    : "○ Firma para salir en Explorar"}
                </li>
              </ul>
              <button
                type="button"
                onClick={() => goToStep(nextAction.step)}
                className="mt-3 inline-flex w-full items-center justify-center rounded-lg bg-mf-gph px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-[#163f70] sm:w-auto"
              >
                {nextAction.cta}
              </button>
            </div>
          ) : (
            <p className="mt-3 text-sm leading-6 text-mf-text-secondary">
              Visible en{" "}
              <a href="/fut/explorar" className="font-semibold text-mf-gph hover:underline">
                Explorar
              </a>
              . Usa “Guardar para historia” y mándala al equipo.
            </p>
          )}
        </div>

        <TutorPublicFicha
          child={previewChild}
          materials={child.materials.map((item) => ({
            id: item.id,
            child_id: child.id,
            guardian_user_id: "",
            kind: item.kind,
            title: item.title ?? null,
            body: item.body,
            storage_path: item.url ? `preview:${item.id}` : null,
            is_cover: Boolean(item.is_cover),
            is_featured: Boolean(item.is_featured),
            created_at: item.created_at,
            url: item.url,
          }))}
          performance={child.linked_performance ?? null}
          seasons={seasons}
          shareHref={shareHref}
          compact
        />
      </div>

      <div className="order-1 space-y-4 lg:order-2">
        <div
          className={cn(
            "rounded-2xl border px-4 py-3.5",
            nextAction.tone === "urgent"
              ? "border-amber-300 bg-amber-50"
              : nextAction.tone === "ready"
                ? "border-emerald-200 bg-emerald-50"
                : "border-mf-gph/30 bg-mf-gph-soft",
          )}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-mf-gph">
            Siguiente paso
          </p>
          <p
            className={cn(
              "mt-1 text-sm font-semibold",
              nextAction.tone === "urgent" ? "text-amber-950" : "text-mf-gph-ink",
            )}
          >
            {nextAction.title}
          </p>
          <p
            className={cn(
              "mt-0.5 text-xs leading-5",
              nextAction.tone === "urgent"
                ? "text-amber-950/80"
                : "text-mf-text-secondary",
            )}
          >
            {nextAction.detail}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => goToStep(nextAction.step)}
              className="inline-flex items-center justify-center rounded-lg bg-mf-gph px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#163f70]"
            >
              {nextAction.cta}
            </button>
            {whatsappShareHref && progress.coreLaunchReady ? (
              <a
                href={whatsappShareHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-sm font-semibold text-emerald-950 hover:bg-emerald-100/60"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            ) : null}
          </div>
        </div>

        <TutorCareerSummaryCard
          seasons={seasons}
          performance={child.linked_performance ?? null}
          performances={linkedPerformances}
          title="Tu rendimiento"
          exploreOptIn={Boolean(child.explore_opt_in)}
          onAddTournament={() => goToStep("rendimiento")}
        />

        <section className="rounded-2xl border border-mf-border bg-white p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mf-gph">
            Armar ficha
          </p>
          <h2 className="mt-1 text-xl font-semibold text-mf-gph-ink">
            {progress.coreLaunchReady ? "Mejora tu ficha" : "Listo en 1 minuto"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-mf-text-secondary">
            {progress.coreLaunchReady
              ? "Ya puedes mandarla. Suma club, historia o partidos cuando quieras."
              : "Solo datos básicos, una foto y firmar. El resto es opcional."}
          </p>

          <ol className="mt-5 space-y-2">
            {progress.steps
              .filter(
                (item) =>
                  item.core ||
                  progress.coreLaunchReady ||
                  showOptionalSteps ||
                  item.id === step,
              )
              .map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => goToStep(item.id)}
                  className={cn(
                    "flex w-full cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 text-left transition duration-150",
                    step === item.id
                      ? "border-mf-gph bg-mf-gph-soft shadow-sm ring-1 ring-mf-gph/25"
                      : item.core && !item.done
                        ? "border-mf-gph/40 bg-white shadow-sm hover:border-mf-gph hover:bg-mf-gph-soft hover:shadow-md"
                        : "border-mf-border bg-mf-canvas hover:border-mf-gph hover:bg-mf-gph-soft hover:shadow-sm",
                  )}
                >
                  <span className="mt-0.5 text-mf-gph">
                    {item.done ? (
                      <Check className="h-4 w-4" />
                    ) : item.id === "material" ? (
                      <ImagePlus className="h-4 w-4" />
                    ) : (
                      <Circle className="h-4 w-4 text-mf-text-muted" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-mf-gph-ink">
                      {item.label}
                      {!item.core ? (
                        <span className="ml-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-mf-text-muted">
                          Opcional
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-xs text-mf-text-secondary">
                      {item.hint}
                    </span>
                  </span>
                  {step === item.id ? (
                    <span className="mt-0.5 shrink-0 text-[10px] font-semibold uppercase tracking-[0.12em] text-mf-gph">
                      Editando
                    </span>
                  ) : item.id === nextAction.step && !item.done ? (
                    <span className="mt-0.5 shrink-0 text-[10px] font-semibold uppercase tracking-[0.12em] text-mf-gph">
                      Aquí
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
          </ol>
          {!progress.coreLaunchReady && !showOptionalSteps ? (
            <button
              type="button"
              className="mt-3 text-xs font-semibold text-mf-gph hover:underline"
              onClick={() => setShowOptionalSteps(true)}
            >
              Ver pasos opcionales
            </button>
          ) : null}
        </section>

        <div ref={editorPanelRef} className="scroll-mt-24 space-y-4">
        {(step === "identidad" || step === "cancha" || step === "historia") && (
          <form
            onSubmit={onSaveProfile}
            className="space-y-4 rounded-2xl border border-mf-border bg-white p-5"
          >
            {step === "identidad" ? (
              <>
                <StepHeading
                  title="Datos básicos"
                  detail="Tres campos. Luego foto y firma para salir en Explorar."
                />
                <label className="block text-sm font-medium text-mf-text">
                  Nombre completo
                  <input
                    required
                    value={form.player_name}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        player_name: event.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </label>
                <label className="block text-sm font-medium text-mf-text">
                  Fecha de nacimiento
                  <input
                    type="date"
                    required
                    value={form.birth_date}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        birth_date: event.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </label>
                <label className="block text-sm font-medium text-mf-text">
                  Posición
                  <select
                    required
                    value={form.position}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        position: event.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">Selecciona…</option>
                    {TUTOR_POSITION_OPTIONS.map((position) => (
                      <option key={position} value={position}>
                        {position}
                      </option>
                    ))}
                  </select>
                </label>
                <details className="rounded-xl border border-mf-border bg-mf-canvas px-3 py-2">
                  <summary className="cursor-pointer text-sm font-medium text-mf-text-secondary">
                    Ciudad (opcional)
                  </summary>
                  <div className="mt-3">
                    <MexicoLocationSelect
                      state={form.state}
                      city={form.city}
                      onStateChange={(state) =>
                        setForm((current) => ({ ...current, state }))
                      }
                      onCityChange={(city) =>
                        setForm((current) => ({ ...current, city }))
                      }
                      selectClassName="focus:!border-mf-gph focus:!shadow-[0_0_0_3px_color-mix(in_srgb,var(--mf-gph)_16%,transparent)]"
                    />
                  </div>
                </details>
                {basicsReady && !child.explore_opt_in ? (
                  <div id="tutor-consent" className="scroll-mt-24 pt-2">
                    <TutorConsentPanel
                      exploreOptIn={Boolean(child.explore_opt_in)}
                      exploreOptInAt={child.explore_opt_in_at}
                      exploreConsentEvidence={child.explore_consent_evidence}
                      linkedAcademyName={child.linked_academy_name}
                      linkedNeedsAcademyConsent={Boolean(
                        child.linked_player_id &&
                          child.linked_performance &&
                          !child.linked_performance.isPublicFicha,
                      )}
                      busy={busy}
                      onSignExplore={(name) => onToggleExploreOptIn(true, name)}
                      onRevokeExplore={() => onToggleExploreOptIn(false)}
                      onSignAcademy={
                        onSignLinkedAcademyConsent
                          ? (name) => onSignLinkedAcademyConsent(name)
                          : undefined
                      }
                    />
                  </div>
                ) : null}
              </>
            ) : null}

            {step === "cancha" ? (
              <>
                <StepHeading
                  title="Más perfil"
                  detail="Opcional. Lo que un visor quiere ver de un vistazo."
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-mf-text">
                    Posición
                    <select
                      value={form.position}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          position: event.target.value,
                        }))
                      }
                      className={inputClass}
                    >
                      <option value="">Selecciona…</option>
                      {TUTOR_POSITION_OPTIONS.map((position) => (
                        <option key={position} value={position}>
                          {position}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-mf-text">
                    Pie dominante
                    <select
                      value={form.dominant_foot}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          dominant_foot: event.target.value as typeof form.dominant_foot,
                        }))
                      }
                      className={inputClass}
                    >
                      <option value="">Selecciona…</option>
                      <option value="right">Diestro</option>
                      <option value="left">Zurdo</option>
                      <option value="both">Ambidiestro</option>
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-mf-text">
                    Estatura (cm)
                    <input
                      inputMode="numeric"
                      value={form.height_cm}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          height_cm: event.target.value,
                        }))
                      }
                      className={inputClass}
                      placeholder="165"
                    />
                  </label>
                  <label className="block text-sm font-medium text-mf-text">
                    Peso (kg)
                    <input
                      inputMode="numeric"
                      value={form.weight_kg}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          weight_kg: event.target.value,
                        }))
                      }
                      className={inputClass}
                      placeholder="65"
                    />
                  </label>
                  <label className="block text-sm font-medium text-mf-text">
                    Nacionalidad
                    <input
                      value={form.nationality}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          nationality: event.target.value,
                        }))
                      }
                      className={inputClass}
                      placeholder="Mexicano · doble nacionalidad…"
                    />
                  </label>
                  <label className="block text-sm font-medium text-mf-text">
                    Club o academia
                    <input
                      value={form.club}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, club: event.target.value }))
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="block text-sm font-medium text-mf-text sm:col-span-2">
                    Escuela
                    <input
                      value={form.school}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, school: event.target.value }))
                      }
                      className={inputClass}
                    />
                  </label>
                </div>
                <MexicoLocationSelect
                  state={form.state}
                  city={form.city}
                  onStateChange={(state) =>
                    setForm((current) => ({ ...current, state }))
                  }
                  onCityChange={(city) =>
                    setForm((current) => ({ ...current, city }))
                  }
                  selectClassName="focus:!border-mf-gph focus:!shadow-[0_0_0_3px_color-mix(in_srgb,var(--mf-gph)_16%,transparent)]"
                />
              </>
            ) : null}

            {step === "historia" ? (
              <>
                <StepHeading
                  title="Historia"
                  detail="Cómo juegas y a dónde quieres llegar."
                />
                <label className="block text-sm font-medium text-mf-text">
                  Presentación
                  <textarea
                    value={form.bio}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, bio: event.target.value }))
                    }
                    className={`${inputClass} min-h-28`}
                    placeholder="Cómo juegas: rápido, encarador, buen primer toque…"
                  />
                </label>
                <label className="block text-sm font-medium text-mf-text">
                  Objetivo
                  <textarea
                    value={form.goals}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, goals: event.target.value }))
                    }
                    className={`${inputClass} min-h-24`}
                    placeholder="Prepa, visoría, club, siguiente paso…"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-mf-text">
                    Instagram
                    <input
                      value={form.instagram}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          instagram: event.target.value,
                        }))
                      }
                      className={inputClass}
                      placeholder="@jugador"
                    />
                  </label>
                  <label className="block text-sm font-medium text-mf-text">
                    TikTok
                    <input
                      value={form.tiktok}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          tiktok: event.target.value,
                        }))
                      }
                      className={inputClass}
                      placeholder="@jugador"
                    />
                  </label>
                </div>

                <details className="rounded-xl border border-mf-border bg-mf-canvas/60 px-4 py-3">
                  <summary className="cursor-pointer text-sm font-semibold text-mf-gph-ink">
                    Más datos (opcional)
                  </summary>
                  <div className="mt-3 space-y-3">
                    <label className="block text-sm font-medium text-mf-text">
                      NUI (federado)
                      <input
                        value={form.nui}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            nui: event.target.value.replace(/\D+/g, "").slice(0, 12),
                          }))
                        }
                        className={inputClass}
                        inputMode="numeric"
                        placeholder="Si lo tienes"
                        autoComplete="off"
                      />
                    </label>
                    <label className="block text-sm font-medium text-mf-text">
                      Título / frase
                      <input
                        value={form.role_title}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            role_title: event.target.value,
                          }))
                        }
                        className={inputClass}
                        placeholder="Opcional"
                      />
                    </label>
                    <label className="block text-sm font-medium text-mf-text">
                      En una frase
                      <input
                        value={form.tagline}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            tagline: event.target.value,
                          }))
                        }
                        className={inputClass}
                        placeholder="Opcional"
                      />
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-sm font-medium text-mf-text">
                        Correo de contacto
                        <input
                          type="email"
                          value={form.contact_email}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              contact_email: event.target.value,
                            }))
                          }
                          className={inputClass}
                          placeholder="tutor@correo.com"
                        />
                      </label>
                      <label className="block text-sm font-medium text-mf-text">
                        WhatsApp de contacto
                        <input
                          type="tel"
                          value={form.contact_whatsapp}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              contact_whatsapp: event.target.value,
                            }))
                          }
                          className={inputClass}
                          placeholder="442…"
                        />
                      </label>
                    </div>
                    <label className="block text-sm font-medium text-mf-text">
                      Facebook
                      <input
                        value={form.facebook}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            facebook: event.target.value,
                          }))
                        }
                        className={inputClass}
                        placeholder="Opcional"
                      />
                    </label>
                    <label className="block text-sm font-medium text-mf-text">
                      Hitos (uno por línea)
                      <textarea
                        value={form.highlight_chips_text}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            highlight_chips_text: event.target.value,
                          }))
                        }
                        className={`${inputClass} min-h-20`}
                      />
                    </label>
                    <label className="block text-sm font-medium text-mf-text">
                      Logros (`Club | detalle`)
                      <textarea
                        value={form.achievements_text}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            achievements_text: event.target.value,
                          }))
                        }
                        className={`${inputClass} min-h-20`}
                      />
                    </label>
                    <label className="block text-sm font-medium text-mf-text">
                      Convocatorias (`Nivel | detalle`)
                      <textarea
                        value={form.callups_text}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            callups_text: event.target.value,
                          }))
                        }
                        className={`${inputClass} min-h-20`}
                      />
                    </label>
                    <label className="block text-sm font-medium text-mf-text">
                      YouTube
                      <input
                        value={form.youtube_url}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            youtube_url: event.target.value,
                          }))
                        }
                        className={inputClass}
                        placeholder="https://youtu.be/…"
                      />
                    </label>
                    <label className="block text-sm font-medium text-mf-text">
                      Transfermarkt
                      <input
                        value={form.transfermarkt_url}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            transfermarkt_url: event.target.value,
                          }))
                        }
                        className={inputClass}
                        placeholder="Opcional"
                      />
                    </label>
                  </div>
                </details>
              </>
            ) : null}

            <label className="flex items-start gap-2 text-sm text-mf-text-secondary">
              <input
                type="checkbox"
                className="mt-1"
                checked={keepCapturing}
                onChange={(event) => setKeepCapturing(event.target.checked)}
              />
              <span>Seguir aquí al guardar</span>
            </label>
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={busy} className="mf-btn-gph">
                {busy
                  ? "Guardando…"
                  : keepCapturing
                    ? "Guardar y seguir aquí"
                    : "Guardar y actualizar ficha"}
              </button>
              <button
                type="button"
                className="mf-btn-gph-ghost"
                onClick={() => goToStep("material")}
              >
                <ImagePlus className="h-4 w-4" />
                Ir a subir foto y video
              </button>
            </div>
          </form>
        )}

        {step === "material" ? (
          <section
            id="tutor-material-upload"
            className="scroll-mt-24 space-y-4 rounded-2xl border border-mf-border bg-white p-5"
          >
            <StepHeading
              title="Aquí subes el contenido"
              detail="En celular (Android o iPhone): toca Subir fotos → Galería/Fotos. La carga empieza sola y verás la barra abajo. Puedes elegir varias; lo más nuevo queda arriba."
            />
            {child.active ? (
              <>
                <div className="rounded-xl border border-mf-border bg-mf-canvas px-4 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm font-semibold text-mf-gph-ink">
                      Video usado: {videoQuota.usedLabel} / {videoQuota.quotaLabel}
                    </p>
                    <p className="text-xs text-mf-text-muted">{videoQuota.percent}%</p>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
                    <div
                      className={cn(
                        "h-full rounded-full transition-[width] duration-200",
                        videoFull ? "bg-mf-danger" : "bg-mf-gph",
                      )}
                      style={{ width: `${videoQuota.percent}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-mf-text-secondary">
                    {videoFull
                      ? "Llegaste al límite de video de tu cuenta. Borra uno para subir otro."
                      : "Tope por cuenta (todas tus fichas). Videos grandes se comprimen antes de subir."}
                  </p>
                </div>
                <label className="flex items-start gap-2 text-sm text-mf-text-secondary">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={keepCapturing}
                    onChange={(event) => setKeepCapturing(event.target.checked)}
                  />
                  <span>
                    Seguir aquí después de cada carga
                  </span>
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  {/*
                    En Android el tap debe caer sobre el <input> (opacity-0 overlay).
                    label+sr-only a veces abre el picker pero el FileList se pierde o
                    el gesto no llega; el overlay evita ambos.
                  */}
                  <div
                    className={cn(
                      "relative flex min-h-[9.5rem] flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed px-4 py-8 text-center transition",
                      busy
                        ? "border-mf-border bg-mf-canvas opacity-60"
                        : "border-mf-gph/40 bg-mf-gph-soft hover:border-mf-gph hover:bg-mf-gph-soft/80",
                    )}
                  >
                    <ImagePlus className="pointer-events-none h-8 w-8 text-mf-gph" />
                    <span className="pointer-events-none text-sm font-semibold text-mf-gph-ink">
                      Subir fotos
                    </span>
                    <span className="pointer-events-none text-xs text-mf-text-secondary">
                      Galería o cámara · JPG/PNG · máx. {tutorMediaMaxLabel("photo")} c/u
                    </span>
                    <input
                      type="file"
                      accept={MOBILE_PHOTO_ACCEPT}
                      multiple
                      disabled={busy}
                      aria-label="Elegir fotos de la galería o cámara"
                      className={MOBILE_FILE_OVERLAY_CLASS}
                      onChange={(event) => {
                        const input = event.currentTarget;
                        // Copiar antes de limpiar: FileList es live y se vacía al reset.
                        const files = Array.from(input.files ?? []);
                        input.value = "";
                        void onFile("photo", files);
                      }}
                    />
                  </div>
                  <div
                    className={cn(
                      "relative flex min-h-[9.5rem] flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed px-4 py-8 text-center transition",
                      busy || videoFull
                        ? "border-mf-border bg-mf-canvas opacity-60"
                        : "border-mf-border bg-mf-canvas hover:border-mf-gph/50",
                    )}
                  >
                    <Video className="pointer-events-none h-8 w-8 text-mf-gph" />
                    <span className="pointer-events-none text-sm font-semibold text-mf-gph-ink">
                      Subir videos
                    </span>
                    <span className="pointer-events-none text-xs text-mf-text-secondary">
                      {videoFull
                        ? "Límite de 500 MB alcanzado"
                        : `Galería · MP4/MOV · máx. ${tutorMediaMaxLabel("video")} c/u`}
                    </span>
                    <input
                      type="file"
                      accept={MOBILE_VIDEO_ACCEPT}
                      multiple
                      disabled={busy || videoFull}
                      aria-label="Elegir videos de la galería"
                      className={MOBILE_FILE_OVERLAY_CLASS}
                      onChange={(event) => {
                        const input = event.currentTarget;
                        const files = Array.from(input.files ?? []);
                        input.value = "";
                        void onFile("video", files);
                      }}
                    />
                  </div>
                </div>
                {uploadState ? (
                  <div className="rounded-xl border border-mf-gph/30 bg-mf-gph-soft px-4 py-3">
                    <p className="text-sm font-semibold text-mf-gph-ink">
                      {uploadState.total && uploadState.total > 1
                        ? `Archivo ${uploadState.index ?? 1} de ${uploadState.total} · `
                        : ""}
                      {uploadState.phase === "compress"
                        ? "Comprimiendo video…"
                        : uploadState.phase === "prepare"
                          ? "Preparando carga…"
                          : uploadState.phase === "upload"
                            ? `Subiendo ${uploadState.kind === "video" ? "video" : "foto"}…`
                            : "Guardando en la ficha…"}
                    </p>
                    <p className="mt-1 truncate text-xs text-mf-text-secondary">
                      {uploadState.fileName}
                    </p>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/80">
                      <div
                        className={cn(
                          "h-full rounded-full bg-mf-gph transition-[width] duration-200",
                          uploadState.percent == null ? "w-1/3 animate-pulse" : "",
                        )}
                        style={
                          uploadState.percent == null
                            ? undefined
                            : { width: `${uploadState.percent}%` }
                        }
                      />
                    </div>
                    <p className="mt-2 text-xs text-mf-text-muted">
                      {uploadState.percent != null
                        ? `${uploadState.percent}% · no cierres esta pantalla`
                        : "No cierres esta pantalla"}
                    </p>
                  </div>
                ) : null}
                {uploadError ? (
                  <p className="rounded-lg bg-mf-danger-soft px-4 py-3 text-sm text-mf-danger">
                    {uploadError}
                  </p>
                ) : null}
                <form onSubmit={onSaveStory} className="space-y-3 rounded-xl bg-mf-canvas p-4">
                  <p className="text-sm font-semibold text-mf-gph-ink">Nota para la ficha</p>
                  <input
                    value={storyTitle}
                    onChange={(event) => setStoryTitle(event.target.value)}
                    placeholder="Ej. Gol en la final / Cómo viene jugando"
                    className={inputClass}
                  />
                  <textarea
                    required
                    value={storyBody}
                    onChange={(event) => setStoryBody(event.target.value)}
                    placeholder="Cuenta un momento o el momento actual del jugador…"
                    className={`${inputClass} min-h-28`}
                  />
                  <button type="submit" disabled={busy} className="mf-btn-gph">
                    Guardar nota
                  </button>
                </form>
              </>
            ) : MEMBERSHIP_CHECKOUT_DISABLED ? (
              <p className="text-sm text-mf-text-secondary">
                Piloto activo.{" "}
                <Link
                  href="/fut/pagar?sku=diagnosis"
                  className="font-semibold text-mf-gph hover:underline"
                >
                  Diagnóstico GPH
                </Link>{" "}
                si lo necesitas.
              </p>
            ) : (
              <Link href="/fut/explorar#pro" className="mf-btn-gph">
                Explorar Pro
              </Link>
            )}

            <ul className="space-y-3">
              {child.materials.length === 0 ? (
                <li className="text-sm text-mf-text-muted">
                  Aún no hay material. Sube fotos (la primera queda de portada; luego puedes
                  cambiarla) y videos.
                </li>
              ) : (
                child.materials.map((item) => (
                  <li key={item.id} className="rounded-xl border border-mf-border px-4 py-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-mf-gph">
                          {item.kind === "story"
                            ? "Nota"
                            : item.kind === "photo"
                              ? item.is_cover
                                ? "Foto · portada"
                                : "Foto"
                              : item.is_featured
                                ? "Video · destacado"
                                : "Video"}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-mf-gph-ink">
                          {item.title}
                        </p>
                        {item.created_at ? (
                          <p className="mt-0.5 text-xs text-mf-text-muted">
                            {new Date(item.created_at).toLocaleString("es-MX", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {item.kind === "photo" && !item.is_cover ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onSetCover(item.id)}
                            className="rounded-lg border border-mf-border px-2.5 py-1.5 text-xs font-semibold text-mf-gph hover:bg-mf-gph-soft"
                          >
                            Usar de portada
                          </button>
                        ) : null}
                        {item.kind === "video" && !item.is_featured ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onSetFeaturedVideo(item.id)}
                            className="rounded-lg border border-mf-border px-2.5 py-1.5 text-xs font-semibold text-mf-gph hover:bg-mf-gph-soft"
                          >
                            Destacar video
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onDeleteMaterial(item.id)}
                          className="rounded-lg border border-mf-border px-2.5 py-1.5 text-xs font-semibold text-mf-danger hover:bg-mf-danger-soft"
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                    {item.body ? (
                      <p className="mt-1 text-sm leading-6 text-mf-text-secondary">{item.body}</p>
                    ) : null}
                    {item.kind === "photo" && item.url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.url} alt="" className="mt-3 max-h-56 rounded-lg" />
                    ) : null}
                    {item.kind === "video" && item.url ? (
                      <video
                        src={item.url}
                        controls
                        playsInline
                        className="mt-3 max-h-56 w-full rounded-lg bg-black"
                      />
                    ) : null}
                  </li>
                ))
              )}
            </ul>
            {progress.photos > 0 && !child.explore_opt_in ? (
              <button
                type="button"
                onClick={() => goToStep("compartir")}
                className="mf-btn-gph w-full justify-center sm:w-auto"
              >
                Siguiente: firmar para Explorar
              </button>
            ) : null}
          </section>
        ) : null}

        {step === "rendimiento" ? (
          <section
            id="fin-de-semana"
            className="space-y-4 rounded-2xl border border-mf-border bg-white p-5 scroll-mt-24"
          >
            <StepHeading
              title="Rendimiento"
              detail={
                child.linked_player_id
                  ? "Ya hay academia ligada: las stats oficiales salen en el link. Aquí puedes sumar torneos previos u otros equipos."
                  : "Sin academia aún: captura torneos, minutos, goles y asistencias para que un visor vea números en tu link."
              }
            />

            <form
              className="space-y-3 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-white p-4"
              onSubmit={(event) => {
                event.preventDefault();
                const goals = Number(weekendForm.goals || 0);
                const assists = Number(weekendForm.assists || 0);
                const minutes = Number(weekendForm.minutes || 0);
                if (!goals && !assists && !minutes) {
                  setWeekendError("Escribe goles, asistencias o minutos.");
                  setWeekendSaved(false);
                  return;
                }
                setWeekendError(null);
                const top = seasons[0];
                if (top) {
                  onSaveSeason(
                    {
                      tournament_name: top.tournament_name,
                      season_label: top.season_label,
                      team_name: top.team_name,
                      matches: top.matches + 1,
                      goals: top.goals + goals,
                      assists: top.assists + assists,
                      minutes: top.minutes + minutes,
                      notes: top.notes,
                    },
                    top.id,
                  );
                } else {
                  onSaveSeason({
                    tournament_name: "Temporada actual",
                    season_label: defaultTutorSeasonLabel(),
                    team_name: form.club || child.profile.club || null,
                    matches: 1,
                    goals,
                    assists,
                    minutes,
                  });
                }
                setWeekendForm({ goals: "", assists: "", minutes: "" });
                setWeekendSaved(true);
              }}
            >
              <div>
                <p className="text-sm font-semibold text-mf-gph-ink">
                  ¿Jugaste?
                </p>
                <p className="mt-0.5 text-xs leading-5 text-mf-text-secondary">
                  Anota goles, asistencias y minutos. Se suma 1 partido.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="text-xs font-semibold text-mf-text-secondary">
                  Goles
                  <input
                    inputMode="numeric"
                    value={weekendForm.goals}
                    onChange={(event) => {
                      setWeekendError(null);
                      setWeekendForm((prev) => ({
                        ...prev,
                        goals: event.target.value,
                      }));
                    }}
                    placeholder="0"
                    className={inputClass}
                  />
                </label>
                <label className="text-xs font-semibold text-mf-text-secondary">
                  Asist.
                  <input
                    inputMode="numeric"
                    value={weekendForm.assists}
                    onChange={(event) => {
                      setWeekendError(null);
                      setWeekendForm((prev) => ({
                        ...prev,
                        assists: event.target.value,
                      }));
                    }}
                    placeholder="0"
                    className={inputClass}
                  />
                </label>
                <label className="text-xs font-semibold text-mf-text-secondary">
                  Min
                  <input
                    inputMode="numeric"
                    value={weekendForm.minutes}
                    onChange={(event) => {
                      setWeekendError(null);
                      setWeekendForm((prev) => ({
                        ...prev,
                        minutes: event.target.value,
                      }));
                    }}
                    placeholder="0"
                    className={inputClass}
                  />
                </label>
              </div>
              {weekendError ? (
                <p className="text-xs font-medium text-mf-danger">{weekendError}</p>
              ) : null}
              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center rounded-lg bg-mf-accent-dark px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-[#047857] disabled:opacity-60"
              >
                {weekendSaved ? "Listo" : "Sumar el partido"}
              </button>
              {weekendSaved ? (
                <button
                  type="button"
                  onClick={() => goToStep("compartir")}
                  className="inline-flex w-full items-center justify-center rounded-lg bg-mf-gph px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-[#163f70]"
                >
                  Compartir ahora
                </button>
              ) : null}
              {seasons[0] ? (
                <p className="text-[11px] leading-4 text-mf-text-muted">
                  Se suma a {seasons[0].tournament_name}
                  {seasons[0].season_label ? ` · ${seasons[0].season_label}` : ""}.
                </p>
              ) : (
                <p className="text-[11px] leading-4 text-mf-text-muted">
                  Si no hay torneo, crea “Temporada actual”.
                </p>
              )}
            </form>

            <label className="flex items-start gap-2 text-sm text-mf-text-secondary">
              <input
                type="checkbox"
                className="mt-1"
                checked={keepCapturing}
                onChange={(event) => setKeepCapturing(event.target.checked)}
              />
              <span>
                Seguir aquí al agregar un torneo
              </span>
            </label>

            {child.linked_performance ? (
              <p className="rounded-xl bg-mf-gph-soft px-4 py-3 text-sm leading-6 text-mf-gph-ink">
                Academia ligada
                {child.linked_academy_name ? ` · ${child.linked_academy_name}` : ""}.
                El link público ya puede mostrar el bloque oficial de torneo.
              </p>
            ) : null}

            <form
              className="space-y-3 rounded-xl bg-mf-canvas p-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (
                  !Number(seasonForm.matches || 0) &&
                  !Number(seasonForm.minutes || 0)
                ) {
                  return;
                }
                onSaveSeason(
                  {
                    tournament_name: seasonForm.tournament_name,
                    season_label: seasonForm.season_label,
                    team_name: seasonForm.team_name || null,
                    matches: Number(seasonForm.matches || 0),
                    goals: Number(seasonForm.goals || 0),
                    assists: Number(seasonForm.assists || 0),
                    minutes: Number(seasonForm.minutes || 0),
                    notes: seasonForm.notes || null,
                  },
                  editingSeasonId,
                );
                setSeasonForm(buildEmptySeasonForm(form.club || child.profile.club));
                setEditingSeasonId(null);
              }}
            >
              <p className="text-sm font-semibold text-mf-gph-ink">
                {editingSeasonId ? "Editar torneo" : "Agregar torneo o temporada"}
              </p>
              {!editingSeasonId ? (
                <div className="flex flex-wrap gap-2">
                  {TUTOR_TOURNAMENT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={cn(
                        "rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition",
                        seasonForm.tournament_name === preset
                          ? "border-mf-gph bg-mf-gph-soft text-mf-gph-ink"
                          : "border-mf-border bg-white text-mf-text-secondary hover:border-mf-gph/40 hover:text-mf-gph-ink",
                      )}
                      onClick={() =>
                        setSeasonForm((prev) => ({
                          ...prev,
                          tournament_name: preset,
                          season_label: prev.season_label || defaultTutorSeasonLabel(),
                          team_name:
                            prev.team_name || form.club || child.profile.club || "",
                        }))
                      }
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              ) : null}
              <input
                required
                value={seasonForm.tournament_name}
                onChange={(event) =>
                  setSeasonForm((prev) => ({
                    ...prev,
                    tournament_name: event.target.value,
                  }))
                }
                placeholder="Torneo / liga"
                className={inputClass}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  value={seasonForm.season_label}
                  onChange={(event) =>
                    setSeasonForm((prev) => ({
                      ...prev,
                      season_label: event.target.value,
                    }))
                  }
                  placeholder="Temporada (ej. Apertura 2026)"
                  className={inputClass}
                />
                <input
                  value={seasonForm.team_name}
                  onChange={(event) =>
                    setSeasonForm((prev) => ({
                      ...prev,
                      team_name: event.target.value,
                    }))
                  }
                  placeholder="Equipo / club"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(
                  [
                    ["matches", "Partidos"],
                    ["goals", isGoalkeeper ? "Goles (opc.)" : "Goles"],
                    ["assists", isGoalkeeper ? "Asist. (opc.)" : "Asistencias"],
                    ["minutes", "Minutos"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="text-xs font-medium text-mf-text-secondary">
                    {label}
                    <input
                      type="number"
                      min={0}
                      inputMode="numeric"
                      required={key === "matches" || key === "minutes" ? false : undefined}
                      value={seasonForm[key]}
                      onChange={(event) =>
                        setSeasonForm((prev) => ({
                          ...prev,
                          [key]: event.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </label>
                ))}
              </div>
              <p className="text-xs leading-5 text-mf-text-muted">
                {isGoalkeeper
                  ? "Para portero basta con partidos y minutos; en notas puedes poner atajadas o penales."
                  : "Indica al menos partidos o minutos para que cuente en la ficha."}
              </p>
              <textarea
                value={seasonForm.notes}
                onChange={(event) =>
                  setSeasonForm((prev) => ({ ...prev, notes: event.target.value }))
                }
                placeholder={
                  isGoalkeeper
                    ? "Nota (ej. atajó 2 penales en semifinal Copa IDA)"
                    : "Nota opcional (ej. campeón de goleo, titular)"
                }
                className={`${inputClass} min-h-20`}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={
                    busy ||
                    (!Number(seasonForm.matches || 0) && !Number(seasonForm.minutes || 0))
                  }
                  className="mf-btn-gph"
                >
                  {editingSeasonId ? "Guardar cambios" : "Agregar a la ficha"}
                </button>
                {editingSeasonId ? (
                  <button
                    type="button"
                    className="mf-btn-gph-ghost"
                    onClick={() => {
                      setEditingSeasonId(null);
                      setSeasonForm(
                        buildEmptySeasonForm(form.club || child.profile.club),
                      );
                    }}
                  >
                    Cancelar
                  </button>
                ) : null}
              </div>
            </form>

            {seasons.length > 1 ? (
              <p className="text-xs leading-5 text-mf-text-muted">
                Los torneos nuevos quedan arriba. Usa ↑ ↓ para cambiar el orden en la ficha.
              </p>
            ) : null}
            <ul className="space-y-3">
              {seasons.length === 0 ? (
                <li className="text-sm text-mf-text-muted">
                  Aún no hay torneos capturados. Agrega al menos uno con partidos o minutos.
                </li>
              ) : (
                seasons.map((row, index) => {
                  const claim = seasonClaims[row.id];
                  return (
                  <li
                    key={row.id}
                    className="rounded-xl border border-mf-border px-4 py-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-mf-gph-ink">
                          {row.tournament_name}
                          {claim ? (
                            <span
                              className={cn(
                                "ml-2 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]",
                                claim.status === "accepted"
                                  ? "bg-emerald-50 text-emerald-800"
                                  : claim.status === "rejected"
                                    ? "bg-mf-danger-soft text-mf-danger"
                                    : "bg-amber-50 text-amber-800",
                              )}
                            >
                              {claimStatusLabel(claim.status)}
                            </span>
                          ) : hasLinkedAcademy ? (
                            <span className="ml-2 rounded-full bg-mf-canvas px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-mf-text-muted">
                              Solo en tu ficha
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-xs text-mf-text-muted">
                          {[row.season_label, row.team_name].filter(Boolean).join(" · ")}
                        </p>
                        <p className="mt-2 text-sm tabular-nums text-mf-text-secondary">
                          {row.matches} PJ · {row.goals} G · {row.assists} A · {row.minutes}{" "}
                          min
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy || index === 0}
                          className="rounded-lg border border-mf-border px-2 py-1.5 text-mf-gph hover:bg-mf-gph-soft disabled:opacity-40"
                          title="Subir"
                          aria-label="Subir torneo"
                          onClick={() => {
                            if (index <= 0) return;
                            const next = seasons.map((item) => item.id);
                            [next[index - 1], next[index]] = [next[index], next[index - 1]];
                            onReorderSeasons(next);
                          }}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busy || index === seasons.length - 1}
                          className="rounded-lg border border-mf-border px-2 py-1.5 text-mf-gph hover:bg-mf-gph-soft disabled:opacity-40"
                          title="Bajar"
                          aria-label="Bajar torneo"
                          onClick={() => {
                            if (index >= seasons.length - 1) return;
                            const next = seasons.map((item) => item.id);
                            [next[index], next[index + 1]] = [next[index + 1], next[index]];
                            onReorderSeasons(next);
                          }}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          className="rounded-lg border border-mf-border px-2.5 py-1.5 text-xs font-semibold text-mf-gph hover:bg-mf-gph-soft"
                          onClick={() => {
                            setEditingSeasonId(row.id);
                            setSeasonForm({
                              tournament_name: row.tournament_name,
                              season_label: row.season_label,
                              team_name: row.team_name ?? "",
                              matches: String(row.matches || ""),
                              goals: String(row.goals || ""),
                              assists: String(row.assists || ""),
                              minutes: String(row.minutes || ""),
                              notes: row.notes ?? "",
                            });
                          }}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          className="rounded-lg border border-mf-border px-2.5 py-1.5 text-xs font-semibold text-mf-danger hover:bg-mf-danger-soft"
                          onClick={() => onDeleteSeason(row.id)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </li>
                  );
                })
              )}
            </ul>
          </section>
        ) : null}

        {step === "compartir" ? (
          <section className="space-y-4 rounded-2xl border border-mf-border bg-white p-5">
            <StepHeading
              title="Compartir"
              detail="Mándala por WhatsApp o guárdala para tu historia."
            />

            {shareHref ? (
              <TutorShareActions
                playerName={child.player_name}
                sharePath={shareHref}
                absoluteUrl={buildTutorShareAbsoluteUrl(
                  child.public_code || child.share_token,
                )}
                publicCode={child.public_code}
              />
            ) : null}

            <div
              id="tutor-consent"
              className="scroll-mt-24 rounded-xl border border-mf-border bg-mf-canvas/80 px-4 py-4"
            >
              <p className="text-sm font-semibold text-mf-gph-ink">
                Para salir en el buscador
              </p>
              <p className="mt-1 text-sm leading-6 text-mf-text-secondary">
                Lo firma el tutor o representante. Tú ya puedes mandar el link.
              </p>
              <div className="mt-3">
                <TutorConsentPanel
                  exploreOptIn={Boolean(child.explore_opt_in)}
                  exploreOptInAt={child.explore_opt_in_at}
                  exploreConsentEvidence={child.explore_consent_evidence}
                  linkedAcademyName={child.linked_academy_name}
                  linkedNeedsAcademyConsent={Boolean(
                    child.linked_player_id &&
                      child.linked_performance &&
                      !child.linked_performance.isPublicFicha,
                  )}
                  busy={busy}
                  onSignExplore={(name) => onToggleExploreOptIn(true, name)}
                  onRevokeExplore={() => onToggleExploreOptIn(false)}
                  onSignAcademy={
                    onSignLinkedAcademyConsent
                      ? (name) => onSignLinkedAcademyConsent(name)
                      : undefined
                  }
                />
              </div>
            </div>

            {child.explore_opt_in &&
            !isExploreListingReady({
              player_name: child.player_name,
              profile: child.profile,
              exploreOptIn: child.explore_opt_in,
              photoCount: child.materials.filter((item) => item.kind === "photo")
                .length,
            }) ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                <p className="text-sm font-semibold text-amber-950">
                  Firmaste — falta un dato para Explorar
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-950/90">
                  {!child.profile.position ? (
                    <li>
                      Falta posición —{" "}
                      <button
                        type="button"
                        className="font-semibold underline"
                        onClick={() => goToStep("cancha")}
                      >
                        completar
                      </button>
                    </li>
                  ) : null}
                  {!child.profile.birth_date ? (
                    <li>
                      Falta fecha de nacimiento —{" "}
                      <button
                        type="button"
                        className="font-semibold underline"
                        onClick={() => goToStep("identidad")}
                      >
                        completar
                      </button>
                    </li>
                  ) : null}
                  {child.materials.filter((item) => item.kind === "photo").length ===
                  0 ? (
                    <li>
                      Falta foto de portada —{" "}
                      <button
                        type="button"
                        className="font-semibold underline"
                        onClick={() => goToStep("material")}
                      >
                        subir foto
                      </button>
                    </li>
                  ) : null}
                </ul>
              </div>
            ) : null}

            {!hasLinkedAcademy && seasons.length === 0 ? (
              <div className="rounded-xl border border-mf-gph/25 bg-mf-gph-soft px-4 py-3">
                <p className="text-sm font-semibold text-mf-gph-ink">
                  Falta rendimiento en el link público
                </p>
                <p className="mt-1 text-sm leading-6 text-mf-text-secondary">
                  Sin torneos, el visor solo ve historia y material. Agrega al menos un
                  torneo con partidos o minutos.
                </p>
                <button
                  type="button"
                  className="mf-btn-gph mt-3"
                  onClick={() => goToStep("rendimiento")}
                >
                  Capturar torneo
                </button>
              </div>
            ) : null}

            <details className="rounded-xl border border-mf-border bg-mf-canvas px-4 py-3">
              <summary className="cursor-pointer text-sm font-semibold text-mf-gph-ink">
                Contacto en la ficha pública (opcional)
              </summary>
              <div className="mt-3 space-y-3">
              <p className="text-sm leading-6 text-mf-text-secondary">
                Apagado por defecto. Activa solo lo que quieras que vea un representante o
                academia.
              </p>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-mf-text">
                <input
                  type="checkbox"
                  checked={form.show_contact_email}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      show_contact_email: event.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-mf-border"
                />
                <span>
                  Mostrar correo
                  {form.contact_email ? (
                    <span className="block text-xs text-mf-text-muted">{form.contact_email}</span>
                  ) : (
                    <span className="block text-xs text-mf-danger">
                      Primero escribe el correo en Datos del jugador.
                    </span>
                  )}
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-mf-text">
                <input
                  type="checkbox"
                  checked={form.show_contact_whatsapp}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      show_contact_whatsapp: event.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-mf-border"
                />
                <span>
                  Mostrar WhatsApp del tutor
                  {form.contact_whatsapp ? (
                    <span className="block text-xs text-mf-text-muted">
                      {form.contact_whatsapp}
                    </span>
                  ) : (
                    <span className="block text-xs text-mf-danger">
                      Primero escribe el WhatsApp en Datos del jugador.
                    </span>
                  )}
                </span>
              </label>
              <label
                className={`flex items-start gap-2.5 text-sm ${
                  child.linked_academy_id
                    ? "cursor-pointer text-mf-text"
                    : "cursor-not-allowed text-mf-text-muted"
                }`}
              >
                <input
                  type="checkbox"
                  disabled={!child.linked_academy_id}
                  checked={Boolean(form.show_contact_academy && child.linked_academy_id)}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      show_contact_academy: event.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-mf-border"
                />
                <span>
                  Mostrar contacto de academia
                  {child.linked_academy_name ? (
                    <span className="block text-xs text-mf-text-muted">
                      {child.linked_academy_name}
                    </span>
                  ) : (
                    <span className="block text-xs text-mf-text-muted">
                      Disponible cuando haya academia ligada.
                    </span>
                  )}
                </span>
              </label>
              <button
                type="button"
                disabled={busy}
                className="mf-btn-gph"
                onClick={() => {
                  const event = {
                    preventDefault() {},
                  } as React.FormEvent;
                  onSaveProfile(event);
                }}
              >
                Guardar contacto público
              </button>
              </div>
            </details>

            <details className="rounded-xl border border-mf-border bg-mf-canvas px-4 py-3">
              <summary className="cursor-pointer text-sm font-semibold text-mf-gph-ink">
                Diagnóstico GPH (opcional)
              </summary>
              <div className="mt-3">
                <p className="text-sm leading-6 text-mf-text-secondary">
                  Se agenda por WhatsApp y el informe queda ligado a esta ficha.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href={`/fut/pagar?sku=diagnosis&player=${encodeURIComponent(child.player_name)}`}
                    className="mf-btn-gph"
                  >
                    Pagar diagnóstico
                  </Link>
                  <Link href="/fut/evaluaciones" className="mf-btn-gph-ghost">
                    Ver detalle
                  </Link>
                </div>
              </div>
            </details>

            {child.view_stats && child.view_stats.total_views > 0 ? (
              <p className="text-sm leading-6 text-mf-text-secondary">
                Vistas del link:{" "}
                <span className="font-semibold text-mf-gph-ink">
                  {child.view_stats.total_views}
                </span>
                {child.view_stats.views_last_7_days > 0
                  ? ` · ${child.view_stats.views_last_7_days} esta semana`
                  : ""}
                {child.view_stats.unique_visitors > 0
                  ? ` · ${child.view_stats.unique_visitors} visitantes`
                  : ""}
                .
              </p>
            ) : (
              <p className="text-sm leading-6 text-mf-text-secondary">
                Cuando alguien abra el link, aquí verás las visitas.
              </p>
            )}
          </section>
        ) : null}
        </div>

        {showAcademy ? (
          <section className="rounded-2xl border border-mf-border bg-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mf-gph">
              Academia
            </p>
            <p className="mt-2 text-sm text-mf-text-secondary">
              Un jugador puede pertenecer a varias academias. Cada vínculo suma stats
              oficiales de ese plantel.
            </p>
            {memberships.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {memberships.map((membership) => (
                  <li
                    key={membership.player_id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-mf-border px-3 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-mf-gph-ink">
                        {membership.academy_name}
                      </p>
                      <p className="text-xs text-mf-text-muted">
                        {membership.player_slug ? (
                          <Link
                            href={`/fut/j/${membership.player_slug}`}
                            className="font-semibold text-mf-gph hover:underline"
                            target="_blank"
                          >
                            Ver ficha de plantel
                          </Link>
                        ) : (
                          "Plantel ligado"
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={linkBusy}
                      onClick={() => onUnlinkPlayer(membership.player_id)}
                      className="text-xs font-semibold text-mf-text-muted hover:text-mf-danger"
                    >
                      Quitar
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {pendingLinks.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {pendingLinks.map((row) => {
                  const waitingTutor = row.status === "pending_tutor";
                  return (
                    <li
                      key={row.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-mf-gph-ink">
                          {row.academy_name}
                        </p>
                        <p className="text-xs text-mf-text-muted">
                          {waitingTutor
                            ? "La academia pidió vincular · confírmalo arriba"
                            : "Solicitud enviada · esperando a la academia"}
                          {row.player_name ? ` · ${row.player_name}` : ""}
                        </p>
                      </div>
                      {!waitingTutor && onCancelLinkRequest ? (
                        <button
                          type="button"
                          disabled={linkBusy}
                          onClick={() => onCancelLinkRequest(row.id)}
                          className="text-xs font-semibold text-mf-text-muted hover:text-mf-danger"
                        >
                          Cancelar
                        </button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : null}
            {linkSuggestions.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {linkSuggestions.map((item) => (
                  <li
                    key={item.player_id}
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-3",
                      item.match === "code" || item.match === "birth"
                        ? "border border-mf-gph/30 bg-mf-gph-soft"
                        : "bg-mf-canvas",
                    )}
                  >
                    <div>
                      <p className="text-sm font-semibold text-mf-gph-ink">{item.player_name}</p>
                      <p className="text-xs text-mf-text-muted">
                        {item.academy_name} · {item.reason}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={linkBusy}
                      onClick={() => onLinkPlayer(item.player_id, item.match)}
                      className="mf-btn-gph"
                    >
                      {linkBusy
                        ? "Enviando…"
                        : item.match === "code"
                          ? "Usar mismo código"
                          : memberships.length > 0
                            ? "Agregar academia"
                            : item.match === "birth"
                              ? "Solicitar vínculo (nombre y nacimiento)"
                              : "Solicitar vínculo"}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}
      </div>
    </div>
  );
}

function StepHeading({ title, detail }: { title: string; detail: string }) {
  return (
    <div>
      <h3 className="text-lg font-semibold text-mf-gph-ink">{title}</h3>
      <p className="mt-1 text-sm text-mf-text-secondary">{detail}</p>
    </div>
  );
}
