"use client";

import Link from "next/link";
import { FormEvent, useDeferredValue, useEffect, useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { ExplorePlayerCard } from "@/components/marketing/explore-player-card";
import {
  DEFAULT_PERFORMANCE_FILTER,
  ExplorePerformanceFilters,
} from "@/components/marketing/explore-performance-filters";
import { ExplorePaywallBanner } from "@/components/marketing/explore-paywall";
import {
  GphScoreFilterSelect,
  gphScoreFilterValueFromPerformance,
  performancePatchFromGphScoreFilter,
} from "@/components/marketing/gph-score-filter-select";
import { HomeMissionStrip } from "@/components/marketing/home-mission-strip";
import { BrandWordmark } from "@/components/ui/brand-wordmark";
import { CategoryFilterSelect } from "@/components/ui/category-filter-select";
import { MexicoLocationSelect } from "@/components/ui/mexico-location-select";
import { MISION_PATH } from "@/lib/mision";
import {
  isMarketingPlaceholderAcademy,
  normalizeExplorePlayerName,
} from "@/lib/explore-demo-data";
import {
  EXPLORE_PAGE_SIZE,
  explorePreviewPlayers,
} from "@/lib/explore-preview";
import { CURRENT_SEASON_LABEL } from "@/lib/marketing-season";
import { collectBirthDatesFromDirectory } from "@/lib/player-category";
import {
  filterDirectory,
  hasActivePerformanceFilter,
  isPlaceholderExplorePlayer,
  type DirectoryPerformanceFilter,
  type DirectoryPlayer,
  type PublicDirectoryData,
} from "@/lib/public-directory";
import type { ExploreAccess } from "@/lib/scout-product";
import type { PlayerPosition } from "@/types/database";

const POSITION_OPTIONS: { value: PlayerPosition | "all"; label: string }[] = [
  { value: "all", label: "Todas las posiciones" },
  { value: "goalkeeper", label: "Portero" },
  { value: "defender", label: "Defensa" },
  { value: "midfielder", label: "Mediocampista" },
  { value: "forward", label: "Delantero" },
];

export function HomeTalentSearch({
  data,
  access,
  playerCount,
  registeredCount = 0,
  initialCategoryFilter = "all",
}: {
  data: PublicDirectoryData;
  access: ExploreAccess;
  playerCount: number;
  /** Fichas en la base (incluye ocultas). */
  registeredCount?: number;
  initialCategoryFilter?: string;
}) {
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState<PlayerPosition | "all">("all");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(initialCategoryFilter);
  const [performance, setPerformance] = useState<DirectoryPerformanceFilter>(
    DEFAULT_PERFORMANCE_FILTER,
  );
  const [showPerformance, setShowPerformance] = useState(false);
  const [visibleCount, setVisibleCount] = useState(EXPLORE_PAGE_SIZE);
  const deferredQuery = useDeferredValue(query.trim());

  const birthDates = useMemo(
    () => collectBirthDatesFromDirectory(data.players, []),
    [data.players],
  );

  const filtered = useMemo(
    () =>
      filterDirectory(
        data,
        deferredQuery,
        position,
        0,
        state,
        city,
        categoryFilter,
        performance,
      ),
    [data, deferredQuery, position, state, city, categoryFilter, performance],
  );

  const allPlayers = useMemo(() => {
    const real = filtered.players.filter(
      (player) => !isPlaceholderExplorePlayer(player),
    );
    const seen = new Set<string>();
    const unique: DirectoryPlayer[] = [];
    for (const player of real) {
      const key = normalizeExplorePlayerName(player.first_name, player.last_name);
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(player);
    }
    return unique;
  }, [filtered.players]);

  useEffect(() => {
    setVisibleCount(EXPLORE_PAGE_SIZE);
  }, [deferredQuery, position, state, city, categoryFilter, performance]);

  const cappedPlayers = useMemo(
    () => explorePreviewPlayers(allPlayers, access.unlocked),
    [allPlayers, access.unlocked],
  );
  const players = useMemo(
    () =>
      access.unlocked ? cappedPlayers.slice(0, visibleCount) : cappedPlayers,
    [cappedPlayers, access.unlocked, visibleCount],
  );
  const previewCapped = !access.unlocked && allPlayers.length > cappedPlayers.length;
  const hasMoreUnlocked =
    access.unlocked && players.length < allPlayers.length;
  const remainingUnlocked = Math.max(0, allPlayers.length - players.length);

  const academies = useMemo(
    () =>
      filtered.academies.filter((academy) => !isMarketingPlaceholderAcademy(academy)),
    [filtered.academies],
  );

  function onSearch(event: FormEvent) {
    event.preventDefault();
    document.getElementById("directorio")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const hasActiveFilters =
    Boolean(deferredQuery) ||
    position !== "all" ||
    Boolean(state) ||
    categoryFilter !== "all" ||
    hasActivePerformanceFilter(performance);

  return (
    <>
      <section className="relative overflow-hidden border-b border-mf-border bg-[#0a1f3d]">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_70%_at_15%_0%,rgba(52,211,153,0.18),transparent_55%),radial-gradient(ellipse_70%_60%_at_90%_20%,rgba(27,79,140,0.55),transparent_50%),linear-gradient(180deg,rgba(10,31,61,0.2),rgba(10,31,61,0.95))]"
          aria-hidden
        />
        <div className="relative mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16 lg:py-20">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
            Buscador · {CURRENT_SEASON_LABEL}
          </p>
          <h1 className="mt-3 text-[2rem] font-semibold leading-[1.05] tracking-[-0.04em] text-white sm:text-[2.75rem]">
            <BrandWordmark className="text-white" />
          </h1>
          <p className="mt-4 max-w-2xl text-lg font-medium leading-8 text-white/90 sm:text-xl">
            El puente entre el talento joven y el futbol profesional.
          </p>
          <p className="mt-2 max-w-xl text-sm leading-7 text-white/70 sm:text-base">
            Familias publican con consentimiento del tutor; scouts y academias
            buscan con filtros.
            {registeredCount > 0 || playerCount > 0 ? (
              <>
                {" "}
                {registeredCount > 0 ? (
                  <>
                    <span className="tabular-nums text-white/90">{registeredCount}</span>{" "}
                    registrados
                    {playerCount > 0 ? (
                      <>
                        {" · "}
                        <span className="tabular-nums text-white/90">{playerCount}</span>{" "}
                        visibles
                      </>
                    ) : null}
                    .
                  </>
                ) : (
                  <>
                    <span className="tabular-nums text-white/90">{playerCount}</span>{" "}
                    visibles.
                  </>
                )}
              </>
            ) : null}
          </p>

          <form
            onSubmit={onSearch}
            className="mt-8 w-full overflow-hidden rounded-2xl border border-white/15 bg-white/95 p-3 shadow-[0_24px_60px_-28px_rgba(8,24,48,0.55)] backdrop-blur sm:p-4"
          >
            <label className="block">
              <span className="sr-only">Buscar jugador</span>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-mf-text-muted"
                  aria-hidden
                />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Nombre, código MF- o academia"
                  className="mf-input h-12 border-mf-border bg-white pl-11 text-base"
                  autoComplete="off"
                />
              </div>
            </label>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="block">
                <span className="sr-only">Posición</span>
                <select
                  value={position}
                  onChange={(event) =>
                    setPosition(event.target.value as PlayerPosition | "all")
                  }
                  className="mf-input"
                >
                  {POSITION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <CategoryFilterSelect
                value={categoryFilter}
                onChange={setCategoryFilter}
                birthDates={birthDates}
                hideLabel
                className="block"
              />

              <GphScoreFilterSelect
                hideLabel
                value={gphScoreFilterValueFromPerformance(performance)}
                onChange={(next) =>
                  setPerformance((current) => ({
                    ...current,
                    ...performancePatchFromGphScoreFilter(next),
                  }))
                }
              />

              <MexicoLocationSelect
                allowAll
                hideLabels
                state={state}
                city={city}
                onStateChange={(next) => {
                  setState(next);
                  if (!next) setCity("");
                }}
                onCityChange={setCity}
                className="gap-2 sm:col-span-2"
              />
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => setShowPerformance((open) => !open)}
                className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-mf-gph-ink hover:text-mf-gph"
                aria-expanded={showPerformance}
              >
                Filtros de rendimiento
                <ChevronDown
                  className={`h-4 w-4 transition ${showPerformance ? "rotate-180" : ""}`}
                  aria-hidden
                />
                {hasActivePerformanceFilter(performance) ? (
                  <span className="rounded-full bg-mf-gph-soft px-2 py-0.5 text-[11px] font-semibold text-mf-gph">
                    activos
                  </span>
                ) : null}
              </button>
              <button
                type="submit"
                className="mf-btn-gph h-11 w-full justify-center px-6 sm:h-[42px] sm:w-auto"
              >
                {access.unlocked
                  ? `Ver resultados · ${allPlayers.length}`
                  : "Ver muestra"}
              </button>
            </div>

            {showPerformance ? (
              <div className="mt-3 rounded-xl border border-mf-border bg-mf-canvas/80 p-3 sm:p-4">
                <ExplorePerformanceFilters
                  value={performance}
                  onChange={setPerformance}
                  tone="light"
                />
              </div>
            ) : null}
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              href="/fut/entrar?next=/fut/tutor&utm_source=home&utm_medium=hero&utm_campaign=crear_ficha"
              className="inline-flex items-center rounded-full bg-white px-4 py-2 text-sm font-semibold text-mf-brand transition hover:bg-white/95"
            >
              Registrar a mi jugador
            </Link>
            <Link
              href="#diagnostico-gph"
              className="inline-flex items-center rounded-full border border-mf-gph-hot/50 bg-mf-gph px-4 py-2 text-sm font-semibold text-white transition hover:bg-mf-gph-hot"
            >
              Pase Anual · $2,030
            </Link>
            <a
              href="#directorio"
              className="inline-flex items-center rounded-full border border-white/35 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/15"
            >
              Buscar talento
            </a>
            <Link
              href={MISION_PATH}
              className="text-sm font-medium text-white/70 hover:text-white"
            >
              Qué es MiFicha
            </Link>
          </div>
        </div>
      </section>

      <HomeMissionStrip />

      <section id="directorio" className="scroll-mt-20 border-b border-mf-border bg-mf-canvas">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mf-gph">
                Resultados
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-mf-gph-ink">
                Jugadores
              </h2>
              <p className="mt-1 text-sm text-mf-text-secondary">
                {access.unlocked
                  ? `${allPlayers.length} resultado${allPlayers.length === 1 ? "" : "s"}${hasActiveFilters ? " con tu filtro" : ""}`
                  : "Muestra con consentimiento · activa Explorar Pro para el detalle"}
              </p>
            </div>
          </div>

          <ExplorePaywallBanner access={access} />

          {players.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-mf-border bg-white px-6 py-10 text-center text-sm text-mf-text-secondary">
              No hay jugadores con ese filtro. Prueba otra posición o ciudad.
            </div>
          ) : (
            <>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {players.map((player) => (
                  <ExplorePlayerCard
                    key={player.slug}
                    player={player}
                    unlocked={access.unlocked}
                  />
                ))}
              </div>
              {hasMoreUnlocked ? (
                <div className="mt-6 flex flex-col items-center gap-2">
                  <button
                    type="button"
                    className="mf-btn-gph-ghost w-full justify-center sm:w-auto"
                    onClick={() =>
                      setVisibleCount((n) => n + EXPLORE_PAGE_SIZE)
                    }
                  >
                    Mostrar más · {remainingUnlocked} restante
                    {remainingUnlocked === 1 ? "" : "s"}
                  </button>
                  <p className="text-xs text-mf-text-muted">
                    Mostrando {players.length} de {allPlayers.length}
                  </p>
                </div>
              ) : null}
              {previewCapped ? (
                <div className="mt-6 rounded-2xl border border-mf-gph/25 bg-mf-gph-soft px-4 py-5 text-center sm:px-6">
                  <p className="text-sm font-semibold text-mf-gph-ink">
                    Hay más fichas con Explorar Pro
                  </p>
                  <p className="mt-1 text-sm text-mf-text-secondary">
                    Crea la ficha en ~5 min. Si publicas, ayudas a que tu ciudad se vea
                    en el mapa.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <Link
                      href="/fut/entrar?next=/fut/tutor&utm_source=home&utm_medium=preview&utm_campaign=crear_ficha"
                      className="mf-btn-gph inline-flex"
                    >
                      Entrar / armar ficha
                    </Link>
                    <Link href="/fut/mision" className="mf-btn-gph-ghost inline-flex">
                      Ver la misión
                    </Link>
                  </div>
                </div>
              ) : null}
            </>
          )}

          {academies.length > 0 && access.unlocked ? (
            <div className="mt-10 border-t border-mf-border-subtle pt-8">
              <h3 className="text-base font-semibold text-mf-gph-ink">
                Academias · {academies.length}
              </h3>
              <ul className="mt-3 divide-y divide-mf-border-subtle rounded-xl border border-mf-border bg-white">
                {academies.map((academy) => (
                  <li key={academy.id}>
                    <Link
                      href={`/fut/a/${academy.slug}`}
                      className="flex items-center gap-3 px-4 py-3 transition hover:bg-mf-canvas"
                    >
                      {academy.logo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={academy.logo_url}
                          alt=""
                          className="h-9 w-9 rounded-md bg-white object-contain p-0.5 ring-1 ring-mf-border"
                        />
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-mf-brand-soft text-xs font-semibold text-mf-brand">
                          {academy.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-mf-text">
                          {academy.name}
                        </p>
                        <p className="text-xs text-mf-text-muted">
                          {[academy.city, academy.state].filter(Boolean).join(", ")}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
