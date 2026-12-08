import { randomBytes, randomUUID } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { canViewVisoriaRoster } from "@/lib/visoria-access";
import {
  VISORIA_EVENT_ID,
  birthYearFromDate,
  categoryFitsBirthYear,
  isValidMxWhatsApp,
  normalizeMxWhatsApp,
  type VisoriaCategory,
  type VisoriaPosition,
  type VisoriaRegistrationRow,
} from "@/lib/visoria-event";
import { GPH_SPORTS_RISK_REQUIRED_ERROR } from "@/lib/legal";
import { VISORIA_2027, VISORIA_2027_EVENT_ID } from "@/lib/visoria-2027";

export type { VisoriaRegistrationRow };

export const VISORIA_EVENT_IDS = [VISORIA_EVENT_ID, VISORIA_2027_EVENT_ID] as const;

export interface VisoriaRegistrationInput {
  event_id?: string;
  player_full_name: string;
  birth_date: string;
  category: VisoriaCategory;
  position?: VisoriaPosition | "";
  current_club?: string;
  city?: string;
  guardian_name: string;
  guardian_phone: string;
  guardian_email?: string;
  attend_thursday?: boolean;
  attend_friday?: boolean;
  gph_selected?: boolean;
  privacy_accepted?: boolean;
  image_rights_accepted?: boolean;
  clubs_share_accepted?: boolean;
  sports_risk_accepted?: boolean;
  marketing_accepted?: boolean;
  notes?: string;
  source?: "platform" | "google_forms" | "whatsapp" | "import";
  honeypot?: string;
}

function clean(value: unknown) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function makeFolio(eventId: string) {
  const prefix = eventId === VISORIA_2027_EVENT_ID ? "V27" : "VQ";
  return `${prefix}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

function resolveEventId(raw?: string) {
  const id = clean(raw) || VISORIA_EVENT_ID;
  if (id === VISORIA_2027_EVENT_ID || id === VISORIA_EVENT_ID) return id;
  return VISORIA_EVENT_ID;
}

function categoryFitsForEvent(
  eventId: string,
  category: VisoriaCategory,
  year: number,
) {
  if (eventId === VISORIA_2027_EVENT_ID) {
    const band = VISORIA_2027.categories[category];
    return year >= band.minYear && year <= band.maxYear;
  }
  return categoryFitsBirthYear(category, year);
}

export function parseVisoriaRegistration(
  raw: VisoriaRegistrationInput,
): { error: string } | { data: Record<string, unknown> } {
  if (clean(raw.honeypot)) {
    return { error: "No se pudo enviar el registro." };
  }

  const eventId = resolveEventId(raw.event_id);
  const is2027 = eventId === VISORIA_2027_EVENT_ID;
  const player = clean(raw.player_full_name);
  const guardian = clean(raw.guardian_name);
  const birth = clean(raw.birth_date);
  const category = clean(raw.category) as VisoriaCategory;
  const phone = normalizeMxWhatsApp(clean(raw.guardian_phone));
  const email = clean(raw.guardian_email).toLowerCase();
  const year = birthYearFromDate(birth);
  const cats = is2027 ? VISORIA_2027.categories : null;

  if (player.length < 5) return { error: "Escribe el nombre completo del jugador." };
  if (guardian.length < 5) return { error: "Escribe el nombre del padre, madre o tutor." };
  if (!year) return { error: "Revisa la fecha de nacimiento." };
  if (category !== "femenil" && category !== "varonil" && category !== "otro") {
    return { error: "Elige categoría femenil, varonil u otro." };
  }
  if (!categoryFitsForEvent(eventId, category, year)) {
    return {
      error:
        category === "femenil"
          ? `Femenil es para nacidas de ${cats?.femenil.years ?? "2008 a 2012"}. Si está fuera de ese rango, elige Otro.`
          : category === "varonil"
            ? `Varonil es para nacidos de ${cats?.varonil.years ?? "2010 a 2018"}. Si está fuera de ese rango, elige Otro.`
            : "Revisa la fecha de nacimiento (años 2000 a 2025).",
    };
  }
  if (!isValidMxWhatsApp(phone)) {
    return { error: "El WhatsApp debe ser un número mexicano a 10 dígitos." };
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "El correo no se ve válido. Déjalo vacío si no tienes." };
  }
  if (!raw.privacy_accepted) {
    return { error: "Para registrarte hay que aceptar el aviso de privacidad." };
  }
  if (!raw.image_rights_accepted) {
    return { error: "Hace falta la autorización de fotos y video del evento." };
  }
  if (!raw.clubs_share_accepted) {
    return { error: "Hace falta autorizar que los clubes visores vean los datos para evaluar." };
  }
  if (is2027 && !raw.sports_risk_accepted) {
    return { error: GPH_SPORTS_RISK_REQUIRED_ERROR };
  }

  // Mapeo de columnas legado:
  // nov: thursday / friday(+gph) · 2027: 29 abr / 30 abr / 1 may
  const day29orThu = Boolean(raw.attend_thursday);
  const day30orFri = Boolean(raw.attend_friday);
  const day01orGph = Boolean(raw.gph_selected);
  const position = clean(raw.position);

  if (is2027) {
    if (!day29orThu && !day30orFri && !day01orGph) {
      return { error: "Elige al menos un día del evento (29, 30 de abril o 1 de mayo)." };
    }
    if (!position) {
      return { error: "Elige la posición del jugador." };
    }
  } else {
    const thursday = raw.attend_thursday !== false;
    const friday = day30orFri || day01orGph;
    if (!thursday && !friday) {
      return { error: "Elige al menos un día. El jueves es la jornada abierta." };
    }
    if (friday && !day01orGph && !thursday) {
      return {
        error:
          "El viernes es solo para seleccionados GPH o para quien los visores elijan el jueves. Regístrate al jueves si aún no estás convocado.",
      };
    }
  }

  const now = new Date().toISOString();
  const thursday = is2027 ? day29orThu : raw.attend_thursday !== false;
  const friday = is2027
    ? day30orFri
    : (day30orFri || day01orGph) && day01orGph;
  const gphSelected = is2027 ? day01orGph : day01orGph;

  const dayNote = is2027
    ? [
        "Días interés 2027:",
        day29orThu ? "29 abr" : null,
        day30orFri ? "30 abr" : null,
        day01orGph ? "1 may" : null,
      ]
        .filter(Boolean)
        .join(" ")
    : "";
  const notes = [dayNote, clean(raw.notes)].filter(Boolean).join(" · ") || null;

  return {
    data: {
      event_id: eventId,
      folio: makeFolio(eventId),
      source: raw.source ?? "platform",
      player_full_name: player,
      birth_date: birth,
      category,
      position: position || null,
      current_club: clean(raw.current_club) || null,
      city: clean(raw.city) || "Querétaro",
      guardian_name: guardian,
      guardian_phone: phone,
      guardian_email: email || null,
      attend_thursday: thursday,
      attend_friday: is2027 ? friday : friday && gphSelected,
      gph_selected: gphSelected,
      privacy_accepted_at: now,
      image_rights_accepted_at: now,
      clubs_share_accepted_at: now,
      sports_risk_accepted_at:
        is2027 && raw.sports_risk_accepted ? now : null,
      marketing_accepted_at: raw.marketing_accepted ? now : null,
      notes,
    },
  };
}

const OPS_BUCKET = "mificha-ops";

function storePath(eventId: string) {
  return `visorias/${resolveEventId(eventId)}.json`;
}

function isMissingTable(error: { message?: string; code?: string } | null) {
  const message = error?.message ?? "";
  return (
    message.includes("visoria_registrations") ||
    message.includes("schema cache") ||
    error?.code === "PGRST205"
  );
}

async function ensureOpsBucket(admin: SupabaseClient) {
  const { data } = await admin.storage.listBuckets();
  if (data?.some((bucket) => bucket.name === OPS_BUCKET)) return;
  await admin.storage.createBucket(OPS_BUCKET, { public: false });
}

async function readStorageRows(
  admin: SupabaseClient,
  eventId: string,
): Promise<VisoriaRegistrationRow[]> {
  const { data, error } = await admin.storage
    .from(OPS_BUCKET)
    .download(storePath(eventId));
  if (error || !data) return [];
  const text = await data.text();
  try {
    const parsed = JSON.parse(text) as VisoriaRegistrationRow[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeStorageRows(
  admin: SupabaseClient,
  eventId: string,
  rows: VisoriaRegistrationRow[],
) {
  await ensureOpsBucket(admin);
  const body = new Blob([JSON.stringify(rows)], { type: "application/json" });
  const { error } = await admin.storage
    .from(OPS_BUCKET)
    .upload(storePath(eventId), body, {
      upsert: true,
      contentType: "application/json",
    });
  if (error) throw new Error(error.message);
}

export async function insertVisoriaRegistration(
  admin: SupabaseClient,
  raw: VisoriaRegistrationInput,
) {
  const parsed = parseVisoriaRegistration(raw);
  if ("error" in parsed) {
    const error = new Error(parsed.error);
    (error as Error & { status: number }).status = 400;
    throw error;
  }

  const { data, error } = await admin
    .from("visoria_registrations")
    .insert(parsed.data)
    .select("*")
    .single();

  if (!error && data) {
    return attachPublicCode(admin, data as VisoriaRegistrationRow);
  }

  if (error && (error.message.includes("duplicate") || error.code === "23505")) {
    const dup = new Error(
      "Este jugador ya está registrado con ese WhatsApp. Si necesitas corregir datos, escríbenos.",
    );
    (dup as Error & { status: number }).status = 409;
    throw dup;
  }

  if (error && !isMissingTable(error)) {
    throw new Error(error.message);
  }

  const eventId = String(parsed.data.event_id || VISORIA_EVENT_ID);
  const rows = await readStorageRows(admin, eventId);
  const name = String(parsed.data.player_full_name).toLowerCase();
  const phone = String(parsed.data.guardian_phone);
  if (
    rows.some(
      (row) =>
        row.player_full_name.trim().toLowerCase() === name &&
        row.guardian_phone === phone,
    )
  ) {
    const dup = new Error(
      "Este jugador ya está registrado con ese WhatsApp. Si necesitas corregir datos, escríbenos.",
    );
    (dup as Error & { status: number }).status = 409;
    throw dup;
  }

  const row: VisoriaRegistrationRow = {
    id: randomUUID(),
    ...(parsed.data as Omit<VisoriaRegistrationRow, "id" | "created_at">),
    created_at: new Date().toISOString(),
  };
  rows.unshift(row);
  await writeStorageRows(admin, eventId, rows);
  return attachPublicCode(admin, row);
}

async function attachPublicCode(
  admin: SupabaseClient,
  row: VisoriaRegistrationRow,
): Promise<VisoriaRegistrationRow> {
  const { ensureVisoriaPublicCodes } = await import("@/lib/public-player-code");
  const codes = await ensureVisoriaPublicCodes(admin, [row.id]);
  const publicCode = codes[row.id] ?? row.public_code ?? null;
  const withCode = {
    ...row,
    public_code: publicCode,
  };
  if (row.nui && publicCode) {
    try {
      const { claimNui } = await import("@/lib/player-nui");
      await claimNui(admin, {
        nui: row.nui,
        publicCode,
        kind: "visoria",
        id: row.id,
      });
    } catch {
      /* no bloquear inscripción si el NUI ya está en otro perfil */
    }
  }
  try {
    const { seedTutorFromVisoriaRegistration } = await import("@/lib/tutor-family");
    await seedTutorFromVisoriaRegistration(admin, withCode);
  } catch {
    /* la inscripción no debe fallar si el seed de ficha falla */
  }
  return withCode;
}

async function withPublicCodes(
  admin: SupabaseClient,
  rows: VisoriaRegistrationRow[],
): Promise<VisoriaRegistrationRow[]> {
  if (rows.length === 0) return rows;
  const { ensureVisoriaPublicCodes } = await import("@/lib/public-player-code");
  const codes = await ensureVisoriaPublicCodes(
    admin,
    rows.map((row) => row.id),
  );
  const withCodes = rows.map((row) => ({
    ...row,
    public_code: codes[row.id] ?? row.public_code ?? null,
  }));

  try {
    const { claimNui } = await import("@/lib/player-nui");
    await Promise.all(
      withCodes
        .filter((row) => row.nui && row.public_code)
        .map((row) =>
          claimNui(admin, {
            nui: row.nui,
            publicCode: row.public_code,
            kind: "visoria",
            id: row.id,
          }).catch(() => null),
        ),
    );
  } catch {
    /* listado no debe fallar por registry NUI */
  }

  return withCodes;
}

export async function listVisoriaRegistrations(
  admin: SupabaseClient,
  eventId = VISORIA_EVENT_ID,
) {
  const resolved = resolveEventId(eventId);
  const { data, error } = await admin
    .from("visoria_registrations")
    .select("*")
    .eq("event_id", resolved)
    .order("created_at", { ascending: false });

  const stored = async () => {
    const rows = await readStorageRows(admin, resolved);
    return rows
      .filter((row) => !row.event_id || row.event_id === resolved)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  };

  if (!error) {
    const tableRows = (data ?? []) as VisoriaRegistrationRow[];
    if (tableRows.length > 0) return withPublicCodes(admin, tableRows);
    const fromFile = await stored();
    const rows = fromFile.length > 0 ? fromFile : tableRows;
    return withPublicCodes(admin, rows);
  }
  if (!isMissingTable(error)) throw new Error(error.message);
  return withPublicCodes(admin, await stored());
}

/** Busca en todas las ediciones (claim / resolve de MF-). */
export async function listAllVisoriaRegistrations(admin: SupabaseClient) {
  const batches = await Promise.all(
    VISORIA_EVENT_IDS.map((id) => listVisoriaRegistrations(admin, id)),
  );
  return batches
    .flat()
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function canManageVisorias(
  _admin: SupabaseClient,
  user: { id: string; email?: string | null },
) {
  return canViewVisoriaRoster(user);
}
