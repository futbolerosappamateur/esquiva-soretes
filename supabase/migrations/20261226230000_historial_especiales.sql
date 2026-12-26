-- =====================================================================
-- ESQUIVA SORETES · Los niveles especiales, en el historial.
--
-- El historial de un perfil mezcla las partidas comunes y las vueltas de los
-- especiales, por fecha. Las de un especial traen 'especialId', 'stars' y
-- 'coins', y no tienen nivel, modalidad ni personaje.
-- =====================================================================

create index especial_runs_profile_recent_idx on public.especial_runs (profile_id, created_at desc);

create or replace function public.get_my_runs(p_profile uuid, p_limit int default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_limit int := greatest(1, least(coalesce(p_limit, 30), 100));
begin
  perform private.require_profile(p_profile);
  return coalesce((
    select jsonb_agg(x.entry order by x.created_at desc, x.id)
    from (
      (select r.created_at, r.id, jsonb_build_object(
        'runId', r.id, 'clientRunId', r.client_run_id, 'levelId', r.level_id, 'mode', r.mode,
        'characterId', r.character_id, 'completed', r.completed, 'timeMs', r.time_ms, 'score', r.score,
        'assisted', r.assisted, 'status', r.status, 'reasons', to_jsonb(r.status_reasons),
        'official', r.official, 'source', r.source, 'playedAt', r.played_at, 'rewards', r.rewards) as entry
      from public.runs r
      where r.profile_id = p_profile
      order by r.created_at desc, r.id
      limit v_limit)
      union all
      (select e.created_at, e.id, jsonb_build_object(
        'runId', e.id, 'clientRunId', e.client_run_id, 'especialId', e.especial_id,
        'completed', e.won, 'stars', e.stars, 'coins', e.coins, 'timeMs', e.time_ms, 'score', e.score,
        'assisted', false, 'status', e.status, 'reasons', to_jsonb(e.status_reasons),
        'official', e.official, 'source', 'game', 'playedAt', e.played_at, 'rewards', e.rewards) as entry
      from public.especial_runs e
      where e.profile_id = p_profile
      order by e.created_at desc, e.id
      limit v_limit)
      order by 1 desc, 2
      limit v_limit
    ) x
  ), '[]'::jsonb);
end $$;
