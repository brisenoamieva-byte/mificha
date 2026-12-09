"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { diagnosisAuthedFetch } from "@/lib/player-diagnosis-client";
import {
  VISORIA_EVENT,
  VISORIA_EVENT_ID,
  VISORIA_POSITIONS,
  type VisoriaRegistrationRow,
} from "@/lib/visoria-event";
import { VISORIA_2027, VISORIA_2027_EVENT_ID } from "@/lib/visoria-2027";

type SortKey =
  | "player_full_name"
  | "category"
  | "birth_date"
  | "age_at_registration"
  | "current_club"
  | "guardian_name"
  | "guardian_phone"
  | "created_at";

const SOURCE_LABELS: Record<string, string> = {
  platform: "Página",
  google_forms: "Excel",
  whatsapp: "WhatsApp",
  import: "Importación",
};

function sourceLabel(value: string | null | undefined) {
  if (!value) return "";
  return SOURCE_LABELS[value] ?? value;
}

function positionLabel(value: string | null) {
  if (!value) return "";
  return VISORIA_POSITIONS.find((item) => item.value === value)?.label ?? value;
}

function cellText(row: VisoriaRegistrationRow) {
  return [
    row.folio,
    row.public_code,
    row.player_full_name,
    row.category,
    row.birth_date,
    row.position,
    row.current_club,
    row.city,
    row.nui,
    row.guardian_name,
    row.guardian_phone,
    row.guardian_email,
    row.source,
    row.notes,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function compare(a: VisoriaRegistrationRow, b: VisoriaRegistrationRow, key: SortKey) {
  const left = a[key];
  const right = b[key];
  if (typeof left === "number" || typeof right === "number") {
    return Number(left ?? -1) - Number(right ?? -1);
  }
  return String(left ?? "").localeCompare(String(right ?? ""), "es", { sensitivity: "base" });
}

export function VisoriaAdminList() {
  const [rows, setRows] = useState<VisoriaRegistrationRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [eventId, setEventId] = useState<"all" | typeof VISORIA_2027_EVENT_ID | typeof VISORIA_EVENT_ID>("all");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | "femenil" | "varonil" | "otro">("all");
  const [day, setDay] = useState<"all" | "jueves" | "viernes" | "sabado">("all");
  const [source, setSource] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const is2027 = eventId === VISORIA_2027_EVENT_ID;
  const isAll = eventId === "all";

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    void diagnosisAuthedFetch(
      `/fut/api/visorias?event_id=${encodeURIComponent(eventId)}`,
    )
      .then((payload) => {
        if (cancelled) return;
        setRows((payload.registrations as VisoriaRegistrationRow[]) ?? []);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "No se cargó la lista.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (category !== "all" && row.category !== category) return false;
      if (day === "jueves" && !row.attend_thursday) return false;
      if (day === "viernes" && !row.attend_friday) return false;
      if (day === "sabado" && !row.gph_selected) return false;
      if (source !== "all" && row.source !== source) return false;
      if (needle && !cellText(row).includes(needle)) return false;
      return true;
    });
    const sorted = [...filtered].sort((a, b) => compare(a, b, sortKey));
    return sortDir === "asc" ? sorted : sorted.reverse();
  }, [rows, query, category, day, source, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDir("asc");
  }

  async function downloadExcel() {
    const XLSX = await import("xlsx");
    const sheetRows = visible.map((row) => ({
      Código: row.public_code ?? "",
      Folio: row.folio,
      Jugador: row.player_full_name,
      Categoría: row.category,
      Nacimiento: row.birth_date,
      Edad: row.age_at_registration ?? "",
      Posición: positionLabel(row.position),
      Club: row.current_club ?? "",
      Ciudad: row.city ?? "",
      NUI: row.nui ?? "",
      "Años entrenando": row.years_training ?? "",
      Tutor: row.guardian_name,
      WhatsApp: row.guardian_phone,
      Correo: row.guardian_email ?? "",
      Edición:
        row.event_id === VISORIA_2027_EVENT_ID
          ? "2027"
          : row.event_id === VISORIA_EVENT_ID
            ? "2026"
            : row.event_id,
      ...(row.event_id === VISORIA_2027_EVENT_ID
        ? {
            "29 abr": row.attend_thursday ? "Sí" : "",
            "30 abr": row.attend_friday ? "Sí" : "",
            "1 may": row.gph_selected ? "Sí" : "",
          }
        : {
            "Jueves 26": row.attend_thursday ? "Sí" : "",
            "Viernes 27": row.attend_friday ? "Sí" : "",
            "Seleccionado GPH": row.gph_selected ? "Sí" : "",
          }),
      Origen: sourceLabel(row.source),
      Notas: row.notes ?? "",
      Registro: row.created_at,
    }));
    const sheet = XLSX.utils.json_to_sheet(sheetRows);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "Visorías");
    XLSX.writeFile(
      book,
      isAll
        ? "visorias-todas.xlsx"
        : is2027
          ? "visorias-gph-cracks-2027.xlsx"
          : "visorias-queretaro-nov-2026.xlsx",
    );
  }

  const header = (key: SortKey, label: string) => (
    <th className="sticky top-0 bg-white px-3 py-2 font-medium">
      <button
        type="button"
        onClick={() => toggleSort(key)}
        className="inline-flex items-center gap-1 text-left hover:text-mf-text"
      >
        {label}
        {sortKey === key ? (sortDir === "asc" ? " ↑" : " ↓") : ""}
      </button>
    </th>
  );

  if (loading) {
    return <p className="text-sm text-mf-text-muted">Cargando registros…</p>;
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-mf-border bg-white p-6">
        <p className="font-semibold text-mf-text">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mf-gph">
            {isAll
              ? "GPH / CRACKS · todas las ediciones"
              : is2027
                ? VISORIA_2027.organizers
                : VISORIA_EVENT.organizers}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-mf-text">
            Registros ·{" "}
            {isAll
              ? "todas las visorías"
              : is2027
                ? VISORIA_2027.title
                : "visorías Querétaro nov 2026"}
          </h1>
          <p className="mt-1 text-sm text-mf-text-secondary">
            {visible.length} de {rows.length} inscritos
            {is2027 && rows.length <= 5
              ? " · en 2027 aún hay pocos; cambia a «Todas» o 2026 para ver el resto"
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void downloadExcel()} className="mf-btn-gph">
            Descargar Excel
          </button>
          <Link
            href={
              isAll || is2027
                ? "/fut/visorias-2027#registro"
                : "/fut/visorias"
            }
            className="mf-btn-gph-ghost"
            target="_blank"
          >
            Formulario público
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <select
          value={eventId}
          onChange={(event) => {
            setEventId(
              event.target.value as
                | "all"
                | typeof VISORIA_2027_EVENT_ID
                | typeof VISORIA_EVENT_ID,
            );
            setDay("all");
          }}
          className="mf-input w-auto"
        >
          <option value="all">Todas las ediciones</option>
          <option value={VISORIA_2027_EVENT_ID}>2027 · GPH–CRACKS</option>
          <option value={VISORIA_EVENT_ID}>2026 · nov Querétaro</option>
        </select>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar código MF-, jugador, tutor, WhatsApp, club…"
          className="mf-input min-w-[16rem] flex-1"
        />
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value as typeof category)}
          className="mf-input w-auto"
        >
          <option value="all">Todas las categorías</option>
          <option value="varonil">Varonil</option>
          <option value="femenil">Femenil</option>
          <option value="otro">Otro</option>
        </select>
        <select
          value={day}
          onChange={(event) => setDay(event.target.value as typeof day)}
          className="mf-input w-auto"
        >
          <option value="all">Todos los días</option>
          {isAll ? (
            <>
              <option value="jueves">Jueves (26 / 29)</option>
              <option value="viernes">Viernes (27 / 30)</option>
              <option value="sabado">Sábado 1 may</option>
            </>
          ) : is2027 ? (
            <>
              <option value="jueves">29 abr</option>
              <option value="viernes">30 abr</option>
              <option value="sabado">1 may</option>
            </>
          ) : (
            <>
              <option value="jueves">Jueves 26</option>
              <option value="viernes">Viernes 27</option>
            </>
          )}
        </select>
        <select
          value={source}
          onChange={(event) => setSource(event.target.value)}
          className="mf-input w-auto"
        >
          <option value="all">Todos los orígenes</option>
          <option value="platform">Página</option>
          <option value="google_forms">Excel</option>
          <option value="whatsapp">WhatsApp</option>
        </select>
      </div>

      <div className="max-h-[70vh] overflow-auto rounded-xl border border-mf-border bg-white">
        <table className="min-w-[1100px] text-left text-sm">
          <thead>
            <tr className="border-b border-mf-border text-[11px] text-mf-text-muted">
              <th className="sticky top-0 bg-white px-3 py-2 font-medium">Código</th>
              {isAll ? (
                <th className="sticky top-0 bg-white px-3 py-2 font-medium">Edición</th>
              ) : null}
              {header("player_full_name", "Jugador")}
              {header("category", "Cat.")}
              {header("birth_date", "Nacimiento")}
              {header("age_at_registration", "Edad")}
              {header("current_club", "Club")}
              {header("guardian_name", "Tutor")}
              {header("guardian_phone", "WhatsApp")}
              <th className="sticky top-0 bg-white px-3 py-2 font-medium">Días</th>
              <th className="sticky top-0 bg-white px-3 py-2 font-medium">NUI</th>
              <th className="sticky top-0 bg-white px-3 py-2 font-medium">Origen</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td
                  colSpan={isAll ? 12 : 11}
                  className="px-3 py-8 text-center text-mf-text-muted"
                >
                  Ninguna fila coincide con el filtro.
                </td>
              </tr>
            ) : (
              visible.map((row) => {
                const rowIs2027 = row.event_id === VISORIA_2027_EVENT_ID;
                return (
                <tr key={row.id} className="border-t border-mf-border-subtle align-top">
                  <td className="px-3 py-2 font-mono text-xs font-semibold tracking-wide text-mf-gph">
                    {row.public_code ?? "—"}
                  </td>
                  {isAll ? (
                    <td className="px-3 py-2 text-xs text-mf-text-secondary">
                      {rowIs2027 ? "2027" : "2026"}
                    </td>
                  ) : null}
                  <td className="px-3 py-2">
                    <p className="font-medium">{row.player_full_name}</p>
                    <p className="text-[11px] text-mf-text-muted">{positionLabel(row.position)}</p>
                  </td>
                  <td className="px-3 py-2 capitalize">{row.category}</td>
                  <td className="px-3 py-2 tabular-nums">{row.birth_date}</td>
                  <td className="px-3 py-2 tabular-nums">{row.age_at_registration ?? ""}</td>
                  <td className="px-3 py-2">{row.current_club}</td>
                  <td className="px-3 py-2">{row.guardian_name}</td>
                  <td className="px-3 py-2">
                    <a
                      className="text-xs font-medium text-mf-gph hover:underline"
                      href={`https://wa.me/${row.guardian_phone}`}
                    >
                      {row.guardian_phone}
                    </a>
                  </td>
                  <td className="px-3 py-2 text-xs">
                    {rowIs2027
                      ? [
                          row.attend_thursday ? "29 abr" : null,
                          row.attend_friday ? "30 abr" : null,
                          row.gph_selected ? "1 may" : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")
                      : [
                          row.attend_thursday ? "Jue 26" : null,
                          row.attend_friday ? "Vie 27" : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                  </td>
                  <td className="px-3 py-2 text-xs">{row.nui}</td>
                  <td className="px-3 py-2 text-xs">{sourceLabel(row.source)}</td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
