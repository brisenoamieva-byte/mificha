/** Datos legales del operador de la plataforma (actualizar si cambia la razón social). */
export const LEGAL_ENTITY = {
  brand: "MiFicha",
  domain: "mificha.mx",
  url: "https://mificha.mx",
  /** Nombre legal tal como en la Constancia de Situación Fiscal (persona física). */
  legalName: "José Ricardo Briseño Amieva",
  operator: "José Ricardo Briseño Amieva, titular de la marca MiFicha",
  address: "Blvd. del Parque 39, Real del Bosque, C.P. 76922, Corregidora, Querétaro, México",
  contactEmail: "hola@mificha.mx",
  privacyEmail: "privacidad@mificha.mx",
  jurisdiction: "Estados Unidos Mexicanos",
  lastUpdated: "8 de diciembre de 2026",
} as const;

export const LEGAL_ROUTES = {
  privacy: "/fut/aviso-privacidad",
  terms: "/fut/terminos",
  cookies: "/fut/cookies",
} as const;

/** Aviso simplificado (LFPDPPP) para formularios de recolección. */
export const PRIVACY_NOTICE_SHORT = `${LEGAL_ENTITY.operator}, con domicilio en ${LEGAL_ENTITY.address}, es responsable del tratamiento de los datos personales que nos proporcionas al registrarte como academia (nombre, correo y datos de operación de la cuenta). Utilizamos estos datos para crear y administrar tu cuenta, prestar el servicio de fichas digitales y comunicarnos contigo sobre la plataforma. No vendemos tus datos. Puedes ejercer tus derechos ARCO escribiendo a ${LEGAL_ENTITY.privacyEmail}. Para conocer el tratamiento completo, finalidades secundarias, transferencias y uso de cookies, consulta nuestro aviso de privacidad integral.`;

export const TERMS_ACCEPTANCE_LABEL =
  "He leído y acepto los Términos y Condiciones y el Aviso de Privacidad de MiFicha.";

/**
 * Riesgo deportivo presencial (visorías / clase muestra / entrenamientos GPH).
 * No va en aviso de privacidad: es aceptación de actividad, no de datos.
 */
export const GPH_ORGANIZER_LABEL = "Academia Real GPH (GPH Performance Hub)";

export const GPH_SPORTS_RISK_CHECKBOX_LABEL =
  `Entiendo que la actividad deportiva presencial (visoría, clase muestra o entrenamiento) la organiza ${GPH_ORGANIZER_LABEL}, no MiFicha como entrenador. Como padre, madre o tutor asumo el riesgo deportivo ordinario de la práctica y la responsabilidad del menor en cancha. MiFicha solo opera la plataforma de registro y ficha. Esto no limita derechos frente a dolo o negligencia grave conforme a la ley mexicana.`;

export const GPH_SPORTS_RISK_REQUIRED_ERROR =
  "Para continuar hay que aceptar la responsabilidad del riesgo deportivo presencial.";
