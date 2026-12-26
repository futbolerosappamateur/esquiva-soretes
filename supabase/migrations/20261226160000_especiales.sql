-- =====================================================================
-- ESQUIVA SORETES · Los niveles especiales, online.
--
-- Cada especial (la jauría, el limpiavidrios, el bote, la moto, la carrera)
-- tiene su progreso guardado, sus monedas y su ranking. Igual que con las
-- partidas comunes: el juego manda cómo le fue y el servidor lo valida, paga y
-- anota. Los topes de cada uno los carga la migración de reglas.
-- =====================================================================

-- =====================================================================
-- 1. Tablas
-- =====================================================================

-- El puntaje más alto posible es
--   base + (par − tiempo) × puntos por segundo + monedas × puntos por moneda
create table public.game_especiales (
  id text primary key,
  barrio_id text not null references public.game_barrios (id),
  name text not null,
  active boolean not null default true,
  base_points int not null,
  par_ms int not null,
  points_per_second int not null,
  coin_points int not null,
  max_coins int not null,
  min_time_ms int not null
);

alter table public.game_rules add column especial_star_coins int not null default 0;
alter table public.game_rules add column especial_coin_share double precision not null default 0;

create table public.profile_especiales (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  especial_id text not null references public.game_especiales (id),
  won boolean not null default false,
  stars int not null default 0 check (stars between 0 and 3),
  best_score int not null default 0,
  plays int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (profile_id, especial_id)
);

-- Cada vuelta, como en `runs` (que es de los niveles comunes).
create table public.especial_runs (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete cascade,
  client_run_id text not null check (char_length(client_run_id) between 6 and 64),
  nickname text not null,
  especial_id text not null references public.game_especiales (id),
  won boolean not null,
  stars int not null,
  score int not null,
  coins int not null,
  time_ms int,
  rewards jsonb not null default '{}'::jsonb,
  status text not null check (status in ('valid', 'suspicious', 'rejected')),
  status_reasons text[] not null default '{}',
  -- Entra al ranking: válida y ganada.
  official boolean not null default false,
  client_version text,
  played_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (profile_id, client_run_id)
);
create index especial_runs_score_idx on public.especial_runs (especial_id, score desc) where official;
create index especial_runs_account_recent_idx on public.especial_runs (account_id, created_at desc);

-- =====================================================================
-- 2. Funciones internas
-- =====================================================================

-- El uno de más perdona el redondeo del tiempo. Misma cuenta que
-- src/social/rules/especialRules.ts (las pruebas comparan las dos).
create function private.especial_max_score(p_esp public.game_especiales, p_time_ms int, p_coins int) returns int
language sql immutable set search_path = '' as $$
  select p_esp.base_points
    + ceil(greatest(0, p_esp.par_ms - p_time_ms)::numeric * p_esp.points_per_second / 1000)::int
    + least(p_coins, p_esp.max_coins) * p_esp.coin_points + 1
$$;

-- El puesto que da ese puntaje entre las mejores marcas de los demás.
create function private.rank_especial(p_run public.especial_runs) returns int
language sql stable security definer set search_path = '' as $$
  select case when p.show_in_rankings then 1 + (
    select count(distinct r.profile_id)::int
    from public.especial_runs r
    join public.profiles op on op.id = r.profile_id
    join public.accounts oa on oa.id = op.account_id
    where r.official and r.especial_id = p_run.especial_id
      and r.profile_id <> p_run.profile_id and op.show_in_rankings and oa.banned_at is null
      and r.score > p_run.score
  ) end
  from public.profiles p where p.id = p_run.profile_id;
$$;

create function private.especial_result(p_run public.especial_runs, p_duplicate boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'runId', p_run.id,
    'clientRunId', p_run.client_run_id,
    'status', p_run.status,
    'reasons', to_jsonb(p_run.status_reasons),
    'official', p_run.official,
    'duplicate', p_duplicate,
    'rewards', p_run.rewards,
    'rank', case when p_run.official then private.rank_especial(p_run) end,
    'state', private.profile_state(p_run.profile_id)
  );
$$;

-- Igual que antes, más los especiales ('especiales').
create or replace function private.profile_state(p_profile uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'profile', jsonb_build_object(
      'id', p.id,
      'nickname', p.nickname,
      'avatarId', p.avatar_id,
      'favoriteCharacter', p.favorite_character,
      'supervised', p.supervised,
      'visibility', p.visibility,
      'showInRankings', p.show_in_rankings,
      'socialEnabled', p.social_enabled,
      'importedAt', p.imported_at,
      'nicknameChangedAt', p.nickname_changed_at,
      'createdAt', p.created_at
    ),
    'stats', (
      select jsonb_build_object(
        'coins', s.coins, 'coinsEarned', s.coins_earned, 'runsPlayed', s.runs_played,
        'runsCompleted', s.runs_completed, 'levelsCompleted', s.levels_completed,
        'crossings', s.crossings, 'carHits', s.car_hits, 'poopsDodged', s.poops_dodged,
        'playTimeMs', s.play_time_ms, 'bestStreak', s.best_streak)
      from public.profile_stats s where s.profile_id = p.id
    ),
    'levels', coalesce((
      select jsonb_object_agg(l.level_id, jsonb_build_object(
        'completed', l.completed, 'stars', l.stars, 'bestScore', l.best_score, 'plays', l.plays, 'source', l.source))
      from public.profile_levels l where l.profile_id = p.id
    ), '{}'::jsonb),
    'achievements', coalesce((
      select jsonb_object_agg(a.achievement_id, a.count) from public.profile_achievements a where a.profile_id = p.id
    ), '{}'::jsonb),
    'characters', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.character_id, 'source', c.source) order by c.unlocked_at, c.character_id)
      from public.profile_characters c where c.profile_id = p.id
    ), '[]'::jsonb),
    'badges', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.badge_id, 'earnedAt', b.earned_at) order by b.earned_at, b.badge_id)
      from public.profile_badges b where b.profile_id = p.id
    ), '[]'::jsonb),
    'items', coalesce((
      select jsonb_object_agg(i.item_id, i.count) from public.profile_items i where i.profile_id = p.id and i.count > 0
    ), '{}'::jsonb),
    'especiales', coalesce((
      select jsonb_object_agg(e.especial_id, jsonb_build_object(
        'won', e.won, 'stars', e.stars, 'bestScore', e.best_score, 'plays', e.plays))
      from public.profile_especiales e where e.profile_id = p.id
    ), '{}'::jsonb),
    'missionRewards', coalesce((
      select jsonb_agg(m.mission_key order by m.mission_key) from public.profile_mission_rewards m where m.profile_id = p.id
    ), '[]'::jsonb)
  )
  from public.profiles p
  where p.id = p_profile;
$$;

-- =====================================================================
-- 3. Una vuelta de un especial (RPC)
-- =====================================================================

create function public.submit_especial_run(p_profile uuid, p_run jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_prof public.profiles;
  v_rules public.game_rules;
  v_esp public.game_especiales;
  v_run public.especial_runs;
  v_prev public.profile_especiales;
  v_client_id text;
  v_won boolean;
  v_stars int;
  v_score int;
  v_coins int;
  v_time int;
  v_played timestamptz;
  v_hard text[] := '{}';
  v_soft text[] := '{}';
  v_notes text[] := '{}';
  v_status text;
  v_new_stars int := 0;
  v_star_coins int := 0;
  v_coin_credit int := 0;
  v_unlocked text[] := '{}';
begin
  v_prof := private.require_profile(p_profile);
  -- Una por vez por perfil: dos envíos juntos no cobran las mismas estrellas.
  perform 1 from public.profiles where id = p_profile for update;

  if p_run is null or jsonb_typeof(p_run) <> 'object' then raise exception 'invalid_payload'; end if;
  v_client_id := private.jtext(p_run, 'clientRunId', 64);
  if v_client_id is null or v_client_id !~ '^[A-Za-z0-9._-]{6,64}$' then
    raise exception 'invalid_payload' using detail = 'clientRunId';
  end if;

  -- La misma vuelta otra vez (se cortó la conexión y el juego reintentó).
  select * into v_run from public.especial_runs where profile_id = p_profile and client_run_id = v_client_id;
  if found then return private.especial_result(v_run, true); end if;

  if (select count(*) from public.especial_runs where account_id = v_prof.account_id and created_at > now() - interval '5 minutes') >= 40 then
    raise exception 'rate_limited';
  end if;

  select * into v_rules from public.game_rules where id = 1;
  select * into v_esp from public.game_especiales where id = private.jtext(p_run, 'especialId', 64) and active;
  if not found then raise exception 'invalid_payload' using detail = 'especialId'; end if;
  v_won := private.jbool(p_run, 'won');
  v_stars := private.jint(p_run, 'stars');
  v_score := private.jint(p_run, 'score');
  v_coins := private.jint(p_run, 'coins');
  v_time := private.jint(p_run, 'timeMs');
  if v_won is null or v_stars is null or v_score is null or v_coins is null then
    raise exception 'invalid_payload' using detail = 'won/stars/score/coins';
  end if;

  select * into v_prev from public.profile_especiales where profile_id = p_profile and especial_id = v_esp.id;
  if coalesce(v_prev.plays, 0) = 0 and not private.barrio_completed(p_profile, v_esp.barrio_id) then
    v_hard := v_hard || 'especial_locked'::text;
  end if;

  if v_time is null then
    v_hard := v_hard || 'time_missing'::text;
  elsif v_time < 0 or v_time > 10800000 then
    v_hard := v_hard || 'time_invalid'::text;
  elsif v_won and v_time < v_esp.min_time_ms then
    v_hard := v_hard || 'time_impossible'::text;
  end if;

  if v_coins < 0 or v_coins > v_esp.max_coins then
    v_soft := v_soft || 'coins_high'::text;
    v_coins := greatest(0, least(v_coins, v_esp.max_coins));
  end if;

  if v_won then
    if v_score < 0 or v_score > private.especial_max_score(v_esp, coalesce(v_time, 0), v_coins) then
      v_hard := v_hard || 'score_impossible'::text;
    end if;
    if v_stars not between 1 and 3 then v_soft := v_soft || 'stars_incoherent'::text; end if;
    v_stars := greatest(1, least(v_stars, 3));
  else
    -- Perder no da estrellas ni puntaje.
    v_stars := 0;
    v_score := 0;
  end if;

  -- Fecha según el dispositivo (sólo para mostrar).
  begin
    v_played := (p_run ->> 'playedAt')::timestamptz;
  exception when others then
    v_played := null;
  end;
  if v_played is null or v_played > now() + interval '10 minutes' or v_played < now() - interval '30 days' then
    v_played := now();
    v_notes := v_notes || 'clock_adjusted'::text;
  end if;

  v_status := case
    when cardinality(v_hard) > 0 then 'rejected'
    when cardinality(v_soft) > 0 then 'suspicious'
    else 'valid' end;

  if v_status <> 'rejected' then
    v_new_stars := greatest(0, v_stars - coalesce(v_prev.stars, 0));
    v_star_coins := v_new_stars * v_rules.especial_star_coins;
    v_coin_credit := floor(v_coins * v_rules.especial_coin_share)::int;
    insert into public.profile_especiales as pe (profile_id, especial_id, won, stars, best_score, plays)
    values (p_profile, v_esp.id, v_won, v_stars, v_score, 1)
    on conflict (profile_id, especial_id) do update set
      won = pe.won or excluded.won,
      stars = greatest(pe.stars, excluded.stars),
      best_score = greatest(pe.best_score, excluded.best_score),
      plays = pe.plays + 1,
      updated_at = now();
    update public.profile_stats set
      coins = coins + v_coin_credit + v_star_coins,
      coins_earned = coins_earned + v_coin_credit + v_star_coins,
      play_time_ms = play_time_ms + v_time,
      updated_at = now()
    where profile_id = p_profile;
    v_unlocked := private.refresh_unlocks(p_profile, 'challenge');
  end if;

  insert into public.especial_runs (
    profile_id, account_id, client_run_id, nickname, especial_id, won, stars, score, coins, time_ms,
    rewards, status, status_reasons, official, client_version, played_at)
  values (
    p_profile, v_prof.account_id, v_client_id, v_prof.nickname, v_esp.id, v_won, v_stars, v_score, v_coins, v_time,
    jsonb_build_object('coins', v_coin_credit, 'starCoins', v_star_coins, 'newStars', v_new_stars, 'unlockedCharacters', to_jsonb(v_unlocked)),
    v_status, v_hard || v_soft || v_notes, v_status = 'valid' and v_won,
    private.jtext(p_run, 'clientVersion', 20), v_played)
  returning * into v_run;

  return private.especial_result(v_run, false);
end $$;

-- =====================================================================
-- 4. El ranking de un especial (RPC, también sin cuenta)
-- =====================================================================

-- Una marca por perfil, de mayor a menor (a igual puntaje, quien lo hizo
-- antes). Mismas reglas de privacidad y bloqueos que get_leaderboard.
create function public.get_especial_leaderboard(
  p_especial text,
  p_scope text default 'global',
  p_viewer uuid default null,
  p_limit int default 10
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_viewer uuid;
  v_limit int := greatest(1, least(coalesce(p_limit, 10), 50));
  v_rows jsonb;
  v_me jsonb;
begin
  if p_scope is null or p_scope not in ('global', 'friends') then raise exception 'invalid_payload'; end if;
  if p_viewer is not null and private.owns_profile(p_viewer) then v_viewer := p_viewer; end if;
  if p_scope = 'friends' and v_viewer is null then
    return jsonb_build_object('rows', '[]'::jsonb, 'me', null);
  end if;

  with best as (
    select distinct on (r.profile_id) r.id, r.profile_id, r.stars, r.score, r.played_at, p.nickname, p.avatar_id
    from public.especial_runs r
    join public.profiles p on p.id = r.profile_id
    join public.accounts a on a.id = p.account_id
    where r.official and r.especial_id = p_especial
      and p.show_in_rankings and a.banned_at is null
      and (v_viewer is null or not private.blocked_between(v_viewer, p.id))
      and (p_scope = 'global' or p.id = v_viewer or private.are_friends(v_viewer, p.id))
    order by r.profile_id, r.score desc, r.played_at, r.id
  ),
  ranked as (
    select row_number() over (order by b.score desc, b.played_at, b.id) as rank, b.* from best b
  ),
  cards as (
    select x.rank, x.profile_id, jsonb_build_object(
      'rank', x.rank, 'profileId', x.profile_id, 'nickname', x.nickname, 'avatarId', x.avatar_id,
      'stars', x.stars, 'score', x.score, 'playedAt', x.played_at,
      'isMe', v_viewer is not null and x.profile_id = v_viewer) as card
    from ranked x
    where x.rank <= v_limit or x.profile_id = v_viewer
  )
  select
    coalesce((select jsonb_agg(c.card order by c.rank) from cards c where c.rank <= v_limit), '[]'::jsonb),
    (select c.card from cards c where c.profile_id = v_viewer)
  into v_rows, v_me;

  return jsonb_build_object('rows', v_rows, 'me', v_me);
end $$;

-- =====================================================================
-- 5. Importación: se suman los especiales
-- =====================================================================

create or replace function public.import_local_progress(p_profile uuid, p_payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v public.profiles;
  v_rules public.game_rules;
  v_lvl public.game_levels;
  v_esp public.game_especiales;
  v_won boolean;
  v_in jsonb;
  v_plays int;
  v_stars int;
  v_best int;
  v_key text;
  v_x jsonb;
  v_cap int;
  v_value int;
  v_coins int;
  v_coins_cap int := 0;
  v_earned int;
  v_left int;
  v_item public.game_items;
  v_rec jsonb;
  v_rec_level public.game_levels;
  v_rec_time int;
  v_rec_score int;
  v_rec_mode text;
  v_rec_char text;
  v_rec_id text;
  v_rec_date timestamptz;
  v_records int := 0;
begin
  v := private.require_profile(p_profile);
  if v.imported_at is not null then raise exception 'already_imported'; end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then raise exception 'invalid_payload'; end if;
  select * into v_rules from public.game_rules where id = 1;

  -- Niveles, en el orden de la campaña: sólo se acepta un nivel completo si
  -- ya estaba desbloqueado (así el progreso importado es coherente).
  if jsonb_typeof(p_payload -> 'levels') = 'object' then
    for v_lvl in
      select gl.* from public.game_levels gl join public.game_barrios gb on gb.id = gl.barrio_id
      where gl.active order by gb.sort_order, gl.level_index
    loop
      v_in := p_payload -> 'levels' -> v_lvl.id;
      if v_in is null or jsonb_typeof(v_in) <> 'object' or private.jbool(v_in, 'completed') is distinct from true then continue; end if;
      if not private.level_unlocked(p_profile, v_lvl.id) then continue; end if;
      v_plays := greatest(1, least(coalesce(private.jint(v_in, 'plays'), 1), 999));
      v_stars := greatest(1, least(coalesce(private.jint(v_in, 'stars'), 1), 3));
      v_best := greatest(0, least(coalesce(private.jint(v_in, 'bestScore'), 0), v_lvl.max_score));
      insert into public.profile_levels as pl (profile_id, level_id, completed, stars, best_score, plays, source, first_completed_at)
      values (p_profile, v_lvl.id, true, v_stars, v_best, v_plays, 'import', now())
      on conflict (profile_id, level_id) do update set
        completed = true,
        stars = greatest(pl.stars, excluded.stars),
        best_score = greatest(pl.best_score, excluded.best_score),
        plays = greatest(pl.plays, excluded.plays),
        first_completed_at = coalesce(pl.first_completed_at, now());
      v_coins_cap := v_coins_cap + (v_lvl.coins + v_lvl.mission_coins + v_lvl.mission_first_bonus + 3 * v_rules.coins_per_new_star) * least(v_plays, 10);
    end loop;
  end if;

  -- Niveles especiales de los barrios completos.
  if jsonb_typeof(p_payload -> 'especiales') = 'object' then
    for v_esp in select * from public.game_especiales where active order by id loop
      v_in := p_payload -> 'especiales' -> v_esp.id;
      if v_in is null or jsonb_typeof(v_in) <> 'object' or not private.barrio_completed(p_profile, v_esp.barrio_id) then continue; end if;
      v_plays := greatest(0, least(coalesce(private.jint(v_in, 'plays'), 0), 999));
      if v_plays = 0 then continue; end if;
      v_won := coalesce(private.jbool(v_in, 'won'), false);
      v_stars := case when v_won then greatest(1, least(coalesce(private.jint(v_in, 'stars'), 1), 3)) else 0 end;
      v_best := case when v_won
        then greatest(0, least(coalesce(private.jint(v_in, 'bestScore'), 0), private.especial_max_score(v_esp, v_esp.min_time_ms, v_esp.max_coins)))
        else 0 end;
      insert into public.profile_especiales as pe (profile_id, especial_id, won, stars, best_score, plays)
      values (p_profile, v_esp.id, v_won, v_stars, v_best, v_plays)
      on conflict (profile_id, especial_id) do update set
        won = pe.won or excluded.won,
        stars = greatest(pe.stars, excluded.stars),
        best_score = greatest(pe.best_score, excluded.best_score),
        plays = greatest(pe.plays, excluded.plays),
        updated_at = now();
      v_coins_cap := v_coins_cap + v_stars * v_rules.especial_star_coins
        + floor(v_esp.max_coins * v_rules.especial_coin_share)::int * least(v_plays, 10);
    end loop;
  end if;

  -- Logros: cada contador, hasta lo que se puede juntar en los niveles importados.
  if jsonb_typeof(p_payload -> 'achievements') = 'object' then
    for v_key, v_x in select key, value from jsonb_each(p_payload -> 'achievements') loop
      if not exists (select 1 from public.game_achievements where id = v_key) or jsonb_typeof(v_x) <> 'number' then continue; end if;
      select coalesce(sum(private.achievement_cap(v_key, gl, true, true) * pl.plays), 0)::int into v_cap
      from public.profile_levels pl join public.game_levels gl on gl.id = pl.level_id
      where pl.profile_id = p_profile and pl.completed;
      v_value := greatest(0, least(round((v_x #>> '{}')::numeric)::int, v_cap));
      if v_value > 0 then
        insert into public.profile_achievements as a (profile_id, achievement_id, count)
        values (p_profile, v_key, v_value)
        on conflict (profile_id, achievement_id) do update set count = greatest(a.count, excluded.count);
      end if;
    end loop;
  end if;

  -- Premios de primera vez de misiones de niveles completos.
  if jsonb_typeof(p_payload -> 'missionRewards') = 'array' then
    insert into public.profile_mission_rewards (profile_id, mission_key)
    select distinct p_profile, k
    from jsonb_array_elements_text(p_payload -> 'missionRewards') as k
    join public.game_levels gl on gl.mission_id is not null and k = gl.mission_id || '@' || gl.id
    join public.profile_levels pl on pl.profile_id = p_profile and pl.level_id = gl.id and pl.completed
    on conflict do nothing;
  end if;

  -- Monedas juntadas en total, con tope según lo que se pudo ganar en esos
  -- niveles. De ahí salen el saldo y los objetos comprados: todo junto no
  -- puede valer más que lo juntado.
  v_coins := greatest(0, coalesce(private.jint(p_payload, 'coins'), 0));
  v_earned := least(greatest(v_coins, coalesce(private.jint(p_payload, 'coinsEarned'), 0)), v_coins_cap);
  v_coins := least(v_coins, v_earned);
  v_left := v_earned - v_coins;
  if jsonb_typeof(p_payload -> 'items') = 'object' then
    for v_item in select * from public.game_items where active order by price, id loop
      v_value := least(greatest(0, coalesce(private.jint(p_payload -> 'items', v_item.id), 0)), v_item.max_stock, v_left / v_item.price);
      if v_value > 0 then
        insert into public.profile_items as i (profile_id, item_id, count) values (p_profile, v_item.id, v_value)
        on conflict (profile_id, item_id) do update set count = least(i.count + excluded.count, v_item.max_stock), updated_at = now();
        v_left := v_left - v_value * v_item.price;
      end if;
    end loop;
  end if;

  -- Récords del dispositivo: quedan como partidas no verificadas.
  if jsonb_typeof(p_payload -> 'records') = 'array' then
    for v_rec in select value from jsonb_array_elements(p_payload -> 'records') limit 60 loop
      if jsonb_typeof(v_rec) <> 'object' then continue; end if;
      select * into v_rec_level from public.game_levels where id = private.jtext(v_rec, 'levelId', 64) and active;
      if not found then continue; end if;
      v_rec_mode := private.jtext(v_rec, 'mode', 16);
      if v_rec_mode is null or v_rec_mode not in ('normal', 'timeTrial') then continue; end if;
      v_rec_char := private.jtext(v_rec, 'characterId', 64);
      if v_rec_char is null or not exists (select 1 from public.game_characters where id = v_rec_char) then
        v_rec_char := (select id from public.game_characters where starter order by id limit 1);
      end if;
      v_rec_score := private.jint(v_rec, 'score');
      if v_rec_score is null or v_rec_score < 0 or v_rec_score > v_rec_level.max_score then continue; end if;
      v_rec_time := private.jint(v_rec, 'timeMs');
      if v_rec_time is not null and (v_rec_time < v_rec_level.min_time_ms or v_rec_time > 10800000) then v_rec_time := null; end if;
      v_rec_id := private.jtext(v_rec, 'id', 56);
      if v_rec_id is null or v_rec_id !~ '^[A-Za-z0-9._-]{1,56}$' then continue; end if;
      begin
        v_rec_date := (v_rec ->> 'date')::timestamptz;
      exception when others then
        v_rec_date := null;
      end;
      if v_rec_date is null or v_rec_date > now() then v_rec_date := now(); end if;
      insert into public.runs (
        profile_id, account_id, client_run_id, nickname, level_id, barrio_id, mode, character_id, completed,
        time_ms, score, assisted, assist_reasons, source, status, status_reasons, official, played_at)
      values (
        p_profile, v.account_id, 'import-' || v_rec_id, v.nickname, v_rec_level.id, v_rec_level.barrio_id, v_rec_mode, v_rec_char, true,
        v_rec_time, v_rec_score, coalesce(private.jbool(v_rec, 'assisted'), false), '{}', 'import', 'unverified', array['imported'], false, v_rec_date)
      on conflict (profile_id, client_run_id) do nothing;
      if found then v_records := v_records + 1; end if;
    end loop;
  end if;

  update public.profile_stats set
    coins = coins + v_coins,
    coins_earned = coins_earned + v_earned,
    levels_completed = (select count(*) from public.profile_levels where profile_id = p_profile and completed),
    updated_at = now()
  where profile_id = p_profile;
  perform private.refresh_unlocks(p_profile, 'import');
  update public.profiles set imported_at = now(), updated_at = now() where id = p_profile;

  return private.profile_state(p_profile) || jsonb_build_object('imported', jsonb_build_object('coins', v_coins, 'records', v_records));
end $$;

-- =====================================================================
-- 6. Moderación (sólo con la clave secreta)
-- =====================================================================

create function public.set_especial_run_status(p_run uuid, p_status text, p_reasons text[] default '{}') returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_status is null or p_status not in ('valid', 'suspicious', 'rejected') then raise exception 'invalid_payload'; end if;
  update public.especial_runs set
    status = p_status,
    status_reasons = coalesce(p_reasons, '{}'),
    official = p_status = 'valid' and won
  where id = p_run;
  return found;
end $$;

-- =====================================================================
-- 7. Row Level Security y permisos mínimos
-- =====================================================================

alter table public.game_especiales enable row level security;
alter table public.profile_especiales enable row level security;
alter table public.especial_runs enable row level security;

revoke all on table public.game_especiales, public.profile_especiales, public.especial_runs from anon, authenticated;

grant select on public.game_especiales to anon, authenticated;
create policy "especiales visibles" on public.game_especiales for select to anon, authenticated using (true);

grant select on public.profile_especiales, public.especial_runs to authenticated;
create policy "mis especiales" on public.profile_especiales for select to authenticated using (private.owns_profile(profile_id));
create policy "mis vueltas" on public.especial_runs for select to authenticated using (account_id = auth.uid());

revoke all on function
  private.especial_max_score(public.game_especiales, int, int), private.rank_especial(public.especial_runs),
  private.especial_result(public.especial_runs, boolean),
  public.submit_especial_run(uuid, jsonb), public.get_especial_leaderboard(text, text, uuid, int),
  public.set_especial_run_status(uuid, text, text[])
from public, anon, authenticated;

grant execute on function public.get_especial_leaderboard(text, text, uuid, int) to anon, authenticated;
grant execute on function public.submit_especial_run(uuid, jsonb) to authenticated;
grant execute on function public.set_especial_run_status(uuid, text, text[]) to service_role;
