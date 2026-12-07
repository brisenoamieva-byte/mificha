import type {
  TutorChildProfile,
  TutorMaterialKind,
  TutorSeasonStat,
} from "@/lib/tutor-family";

export type TutorBuilderStepId =
  | "identidad"
  | "cancha"
  | "historia"
  | "material"
  | "rendimiento"
  | "compartir";

export interface TutorProgressInput {
  player_name: string;
  profile: TutorChildProfile;
  materials: Array<{ kind: TutorMaterialKind }>;
  seasons?: Array<Pick<TutorSeasonStat, "matches" | "minutes" | "tournament_name">>;
  hasLinkedAcademy?: boolean;
  /** Sin esto la ficha no aparece en /fut/explorar. */
  exploreOptIn?: boolean;
}

export interface TutorProgressStep {
  id: TutorBuilderStepId;
  label: string;
  hint: string;
  done: boolean;
  weight: number;
  /** Pasos del lanzamiento rápido (1 min). */
  core?: boolean;
}

export type TutorNextAction = {
  step: TutorBuilderStepId;
  title: string;
  detail: string;
  cta: string;
  tone: "urgent" | "default" | "ready";
};

/** Nombre + nacimiento + posición: lo mínimo para existir. */
export function isCoreBasicsReady(input: {
  player_name: string;
  profile: Pick<TutorChildProfile, "birth_date" | "position">;
}) {
  return Boolean(
    input.player_name.trim() &&
      input.profile.birth_date &&
      input.profile.position,
  );
}

export function isExploreListingReady(input: {
  player_name: string;
  profile: TutorChildProfile;
  exploreOptIn?: boolean;
  /** Sin foto la card en Explorar sale sin cara; no listar. */
  photoCount?: number;
}) {
  return Boolean(
    input.exploreOptIn &&
      input.player_name.trim() &&
      input.profile.birth_date &&
      input.profile.position &&
      (input.photoCount ?? 0) > 0,
  );
}

/** Listo para mandar con cara: básicos + foto + consentimiento. */
export function isCoreLaunchReady(input: TutorProgressInput) {
  const photos = input.materials.filter((item) => item.kind === "photo").length;
  return isCoreBasicsReady(input) && photos > 0 && Boolean(input.exploreOptIn);
}

/** Un solo siguiente paso para el banner del tutor. */
export function getTutorNextAction(input: TutorProgressInput): TutorNextAction {
  const photos = input.materials.filter((item) => item.kind === "photo").length;
  if (!isCoreBasicsReady(input)) {
    return {
      step: "identidad",
      title: "Listo en 1 minuto",
      detail: "Nombre, fecha de nacimiento y posición. Luego foto y firma.",
      cta: "Completar datos",
      tone: "urgent",
    };
  }
  if (photos === 0) {
    return {
      step: "material",
      title: "Termina tu ficha: sube una foto",
      detail: "Sin foto no se entiende. Toma 20 segundos y ya puedes armar la historia.",
      cta: "Subir foto",
      tone: "urgent",
    };
  }
  if (!input.exploreOptIn) {
    return {
      step: "compartir",
      title: "Termina tu ficha: firma Explorar",
      detail: "Sin firma no aparece en Explorar. Luego mándala por WhatsApp o historia.",
      cta: "Firmar ahora",
      tone: "urgent",
    };
  }
  const seasons = input.seasons ?? [];
  const hasManualStats = seasons.some(
    (row) =>
      Boolean(row.tournament_name?.trim()) &&
      (Number(row.matches) > 0 || Number(row.minutes) > 0),
  );
  if (!input.hasLinkedAcademy && !hasManualStats) {
    return {
      step: "rendimiento",
      title: "Anota el último partido",
      detail: "Goles, asistencias o minutos. Mantén la ficha viva.",
      cta: "Sumar partido",
      tone: "default",
    };
  }
  return {
    step: "compartir",
    title: "Lista para mandar",
    detail: "Comparte el link por WhatsApp con academias o scouts.",
    cta: "Compartir ficha",
    tone: "ready",
  };
}

export function buildTutorProgress(input: TutorProgressInput) {
  const profile = input.profile;
  const photos = input.materials.filter((item) => item.kind === "photo").length;
  const seasons = input.seasons ?? [];
  const hasManualStats = seasons.some(
    (row) =>
      Boolean(row.tournament_name?.trim()) &&
      (Number(row.matches) > 0 || Number(row.minutes) > 0),
  );
  const exploreReady = isExploreListingReady({
    ...input,
    photoCount: photos,
  });
  const basicsReady = isCoreBasicsReady(input);

  const steps: TutorProgressStep[] = [
    {
      id: "identidad",
      label: "Datos básicos",
      hint: "Nombre, fecha de nacimiento y posición",
      done: basicsReady,
      weight: 25,
      core: true,
    },
    {
      id: "material",
      label: "Subir foto",
      hint: "Foto de portada (video opcional)",
      done: photos > 0,
      weight: 25,
      core: true,
    },
    {
      id: "compartir",
      label: "Publicar",
      hint: exploreReady
        ? "Lista para mandar y visible en Explorar"
        : "Firma el consentimiento para salir en Explorar",
      done: exploreReady,
      weight: 25,
      core: true,
    },
    {
      id: "cancha",
      label: "Más perfil",
      hint: "Pie, estatura, club y ciudad (opcional)",
      done: Boolean(
        profile.dominant_foot &&
          profile.height_cm &&
          (profile.club || profile.school) &&
          profile.city,
      ),
      weight: 10,
      core: false,
    },
    {
      id: "historia",
      label: "Historia",
      hint: "Presentación y objetivo (opcional)",
      done: Boolean(profile.bio?.trim() && profile.goals?.trim()),
      weight: 5,
      core: false,
    },
    {
      id: "rendimiento",
      label: "Rendimiento",
      hint: input.hasLinkedAcademy
        ? "Academia ligada · puedes sumar torneos previos"
        : "Anota partidos o minutos (opcional al inicio)",
      done: Boolean(input.hasLinkedAcademy) || hasManualStats,
      weight: 10,
      core: false,
    },
  ];

  const earned = steps.reduce((sum, step) => sum + (step.done ? step.weight : 0), 0);
  const percent = Math.min(100, Math.round(earned));
  const nextAction = getTutorNextAction(input);
  const next =
    steps.find((step) => step.id === nextAction.step) ??
    steps.find((step) => !step.done) ??
    steps[steps.length - 1];

  const statusLabel = isCoreLaunchReady(input)
    ? percent >= 90
      ? "Lista para presentar"
      : "Lista para mandar"
    : basicsReady
      ? "Casi lista"
      : "Empieza en 1 minuto";

  return {
    steps,
    percent,
    next,
    nextAction,
    statusLabel,
    photos,
    videos: 0,
    stories: 0,
    coreLaunchReady: isCoreLaunchReady(input),
  };
}
