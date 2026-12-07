import {
  BRAND_WHATSAPP_DISPLAY,
  BRAND_WHATSAPP_E164,
} from "@/lib/brand";

export const VISORIA_2027_PATH = "/fut/visorias-2027";
export const VISORIA_2027_POSTER = "/partners/visorias-gph-cracks-2027.jpg";

export const VISORIA_2027_WHATSAPP_DISPLAY = BRAND_WHATSAPP_DISPLAY;
export const VISORIA_2027_WHATSAPP_E164 = BRAND_WHATSAPP_E164;

export const VISORIA_2027 = {
  organizers: "GPH / CRACKS",
  title: "Visorías GPH–CRACKS 2027",
  headline: "Talento, preparación y estudio",
  city: "Querétaro, Qro.",
  monthLabel: "Abril 2027",
  datesLabel: "29 y 30 de abril y 1 de mayo",
  keywords: ["Talento", "Formación", "Educación", "Proyección"],
  pitch:
    "Más que unas visorías: queremos abrir oportunidades de proyección deportiva y también de estudio a través del fútbol.",
  note:
    "Los nombres de las instituciones educativas y los clubes profesionales participantes se dan a conocer próximamente.",
  benefits: [
    {
      title: "6 visores oficiales",
      detail: "De equipos de Primera División.",
    },
    {
      title: "Becas educativas",
      detail:
        "Convenios con escuelas (primaria a universidad) para abrir posibilidades de becas a través del fútbol.",
    },
    {
      title: "Selectivos",
      detail: "Oportunidades para integrarse a selectivos de alta proyección.",
    },
  ],
  participants: [
    "Academias aliadas",
    "Patrocinadores oficiales",
    "Servicios y productos deportivos",
    "Instituciones educativas",
  ],
  slogan: "El fútbol también construye tu futuro",
} as const;

export function visoria2027PublicUrl(baseUrl?: string) {
  const root = (baseUrl ?? "https://www.mificha.mx").replace(/\/$/, "");
  return `${root}${VISORIA_2027_PATH}`;
}

/** Alta / claim de ficha (mismo patrón que visorías nov). */
export function visoria2027FichaHref(baseUrl?: string) {
  const root = (baseUrl ?? "https://www.mificha.mx").replace(/\/$/, "");
  return `${root}/fut/entrar?next=${encodeURIComponent("/fut/tutor")}&utm_source=visorias_2027&utm_medium=web&utm_campaign=registro_anticipado`;
}

export function visoria2027WhatsAppHref() {
  const fichaUrl = visoria2027FichaHref();
  const text = [
    "Hola, quiero info del registro anticipado GPH–CRACKS 2027.",
    "",
    "Nombre del jugador:",
    "Año de nacimiento:",
    "",
    "También quiero armar / reclamar la ficha MiFicha (gratis):",
    fichaUrl,
  ].join("\n");
  return `https://wa.me/${VISORIA_2027_WHATSAPP_E164}?text=${encodeURIComponent(text)}`;
}

export function visoria2027ShareHref(baseUrl?: string) {
  const url = visoria2027PublicUrl(baseUrl);
  const text = `🏆 ${VISORIA_2027.title}

📅 ${VISORIA_2027.datesLabel}
📍 ${VISORIA_2027.city}

${VISORIA_2027.headline}.
Registro anticipado:
${url}

WhatsApp: ${VISORIA_2027_WHATSAPP_DISPLAY}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
