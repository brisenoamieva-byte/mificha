-- Corrige totales de temporada:
-- 1) Solo partidos completed
-- 2) total_matches = partidos con minutos_played > 0 (aparición real)
-- Ejecutar en SQL Editor de Supabase (prod/staging), luego refrescar totales.

create or replace function public.refresh_player_season_stats(
  p_player_id uuid,
  p_season_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  totals record;
begin
  select
    count(distinct ms.match_id) filter (
      where ms.minutes_played > 0
    )::integer as total_matches,
    coalesce(sum(ms.goals), 0)::integer as total_goals,
    coalesce(sum(ms.assists), 0)::integer as total_assists,
    coalesce(sum(ms.minutes_played), 0)::integer as total_minutes,
    coalesce(sum(ms.yellow_cards), 0)::integer as total_yellow_cards,
    coalesce(sum(ms.red_cards), 0)::integer as total_red_cards
  into totals
  from public.match_stats ms
  join public.matches m on m.id = ms.match_id
  where ms.player_id = p_player_id
    and m.season_id = p_season_id
    and m.status = 'completed';

  insert into public.player_season_stats (
    player_id,
    season_id,
    total_matches,
    total_goals,
    total_assists,
    total_minutes,
    total_yellow_cards,
    total_red_cards,
    updated_at
  )
  values (
    p_player_id,
    p_season_id,
    coalesce(totals.total_matches, 0),
    coalesce(totals.total_goals, 0),
    coalesce(totals.total_assists, 0),
    coalesce(totals.total_minutes, 0),
    coalesce(totals.total_yellow_cards, 0),
    coalesce(totals.total_red_cards, 0),
    now()
  )
  on conflict (player_id, season_id) do update
  set
    total_matches = excluded.total_matches,
    total_goals = excluded.total_goals,
    total_assists = excluded.total_assists,
    total_minutes = excluded.total_minutes,
    total_yellow_cards = excluded.total_yellow_cards,
    total_red_cards = excluded.total_red_cards,
    updated_at = now();
end;
$$;

-- Recalcula todos los totales existentes con la nueva regla.
do $$
declare
  r record;
begin
  for r in
    select distinct ms.player_id, m.season_id
    from public.match_stats ms
    join public.matches m on m.id = ms.match_id
  loop
    perform public.refresh_player_season_stats(r.player_id, r.season_id);
  end loop;
end;
$$;
