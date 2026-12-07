import { LEGAL_ENTITY, LEGAL_ROUTES } from "@/lib/legal";

export const VISORIA_2027_PATH = "/fut/visorias-2027";
export const VISORIA_2027_POSTER = "/partners/visorias-gph-cracks-2027.jpg";
/** event_id en store / tabla (separado de nov 2026). */
export const VISORIA_2027_EVENT_ID = "gph-cracks-abril-2027";

/** Contacto GPH para visorías (no el número personal MiFicha ni el Cloud API). */
export const VISORIA_2027_WHATSAPP_DISPLAY = "446 132 2207";
export const VISORIA_2027_WHATSAPP_E164 = "524461322207";

export const VISORIA_2027 = {
  id: VISORIA_2027_EVENT_ID,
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
  /** Bandas base (nov); GPH puede afinar. Fuera de rango → Otro hasta 2025. */
  categories: {
    femenil: { label: "Femenil", years: "2012 a 2008", minYear: 2008, maxYear: 2012 },
    varonil: { label: "Varonil", years: "2018 a 2010", minYear: 2010, maxYear: 2018 },
    otro: { label: "Otro", years: "fuera de rango · año real", minYear: 2000, maxYear: 2025 },
  },
  days: [
    {
      id: "29" as const,
      label: "Jueves 29 de abril 2027",
      detail: "Querétaro · sede por confirmar",
    },
    {
      id: "30" as const,
      label: "Viernes 30 de abril 2027",
      detail: "Querétaro · sede por confirmar",
    },
    {
      id: "01" as const,
      label: "Sábado 1 de mayo 2027",
      detail: "Querétaro · sede por confirmar",
    },
  ],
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

export const VISORIA_2027_PRIVACY_SHORT = `${LEGAL_ENTITY.operator}, con domicilio en ${LEGAL_ENTITY.address}, es responsable del tratamiento de los datos del jugador y del padre, madre o tutor que captures en este registro (nombre, fecha de nacimiento, categoría, club, teléfono y, en su caso, correo). Los usamos para inscribir, organizar, contactar y confirmar sede/horario de las visorías GPH/CRACKS 2027 en Querétaro, y para compartirlos con los clubes visores participantes (evaluación deportiva). No vendemos datos. Puedes ejercer derechos ARCO en ${LEGAL_ENTITY.privacyEmail} o al ${VISORIA_2027_WHATSAPP_DISPLAY}. El aviso integral está en ${LEGAL_ENTITY.url}${LEGAL_ROUTES.privacy}.`;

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
