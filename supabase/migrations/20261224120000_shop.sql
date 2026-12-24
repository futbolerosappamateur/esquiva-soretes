-- =====================================================================
-- ESQUIVA SORETES · La tienda del barrio y los personajes por monedas.
--
--  - Objetos que ayudan en la partida: se compran con monedas del juego (la
--    compra la hace el servidor) y cada partida informa cuáles usó. Usarlos
--    NO saca del ranking; usar uno que no se tiene, sí.
--  - Un personaje se destraba con su desafío o al juntar cierto total de
--    monedas (gastarlas no lo vuelve a trabar), lo que pase primero.
--
-- Los precios y los totales salen del juego: los carga la migración de
-- reglas que sigue a ésta (`npm run online:rules`). Ver docs/ONLINE.md.
-- =====================================================================

-- =====================================================================
-- 1. Catálogo (lo carga la migración de reglas; lectura pública)
-- =====================================================================

alter table public.game_characters add column unlock_coins int check (unlock_coins > 0);

create table public.game_items (
  id text primary key,
  name text not null,
  price int not null check (price > 0),
  max_stock int not null check (max_stock > 0),
  -- Zapatillas de más que da: si se gastó, en esa partida se perdió alguna.
  extra_shoes int not null default 0 check (extra_shoes >= 0),
  active boolean not null default true
);

-- =====================================================================
-- 2. Inventario y compras (los escribe sólo el servidor)
-- =====================================================================

create table public.profile_items (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  item_id text not null references public.game_items (id),
  count int not null default 0 check (count >= 0),
  updated_at timestamptz not null default now(),
  primary key (profile_id, item_id)
);

create table public.purchases (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  -- Lo pone el juego: si se corta la conexión y reintenta, no se cobra dos veces.
  client_purchase_id text not null check (char_length(client_purchase_id) between 6 and 64),
  item_id text not null references public.game_items (id),
  price int not null,
  created_at timestamptz not null default now(),
  primary key (profile_id, client_purchase_id)
);

-- Objetos que hicieron efecto en cada partida.
alter table public.runs add column items_used text[] not null default '{}';

-- 'coins' = llegó al total de monedas antes de cumplir el desafío.
alter table public.profile_characters drop constraint profile_characters_source_check;
alter table public.profile_characters add constraint profile_characters_source_check
  check (source in ('starter', 'challenge', 'coins', 'import'));

-- =====================================================================
-- 3. Funciones internas
-- =====================================================================

-- Desbloquea los personajes que cumplieron su desafío o llegaron a su total
-- de monedas juntadas (lo que pase primero). Devuelve los nuevos.
create or replace function private.refresh_unlocks(p_profile uuid, p_source text) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  v_new text[] := '{}';
  v_earned int;
  v_c record;
begin
  select s.coins_earned into v_earned from public.profile_stats s where s.profile_id = p_profile;
  for v_c in
    select gc.id, coalesce(pa.count >= gc.unlock_target, false) as by_challenge
    from public.game_characters gc
    left join public.profile_achievements pa on pa.profile_id = p_profile and pa.achievement_id = gc.unlock_counter
    where gc.playable and not gc.starter
      and (coalesce(pa.count >= gc.unlock_target, false) or coalesce(v_earned >= gc.unlock_coins, false))
      and not exists (select 1 from public.profile_characters pc where pc.profile_id = p_profile and pc.character_id = gc.id)
    order by gc.id
  loop
    insert into public.profile_characters (profile_id, character_id, source)
    values (p_profile, v_c.id, case when p_source = 'challenge' and not v_c.by_challenge then 'coins' else p_source end);
    insert into public.profile_badges (profile_id, badge_id) values (p_profile, 'char:' || v_c.id) on conflict do nothing;
    v_new := v_new || v_c.id;
  end loop;
  return v_new;
end $$;

-- Igual que antes, más los objetos que tiene ('items').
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
    'missionRewards', coalesce((
      select jsonb_agg(m.mission_key order by m.mission_key) from public.profile_mission_rewards m where m.profile_id = p.id
    ), '[]'::jsonb)
  )
  from public.profiles p
  where p.id = p_profile;
$$;

-- =====================================================================
-- 4. La tienda (RPC)
-- =====================================================================

-- Compra un objeto. Baja el saldo, nunca el total juntado.
create function public.buy_item(p_profile uuid, p_item text, p_purchase text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_item public.game_items;
  v_have int;
begin
  perform private.require_profile(p_profile);
  -- Una operación por vez por perfil: dos compras juntas no gastan las mismas monedas.
  perform 1 from public.profiles where id = p_profile for update;

  if p_purchase is null or p_purchase !~ '^[A-Za-z0-9._-]{6,64}$' then
    raise exception 'invalid_payload' using detail = 'purchase';
  end if;
  -- La misma compra otra vez (se cortó la conexión y el juego reintentó): ya está hecha.
  if exists (select 1 from public.purchases where profile_id = p_profile and client_purchase_id = p_purchase) then
    return private.profile_state(p_profile);
  end if;

  select * into v_item from public.game_items where id = p_item and active;
  if not found then raise exception 'unknown_item'; end if;
  select i.count into v_have from public.profile_items i where i.profile_id = p_profile and i.item_id = v_item.id;
  if coalesce(v_have, 0) >= v_item.max_stock then raise exception 'item_limit'; end if;

  update public.profile_stats set coins = coins - v_item.price, updated_at = now()
  where profile_id = p_profile and coins >= v_item.price;
  if not found then raise exception 'not_enough_coins'; end if;

  insert into public.profile_items as i (profile_id, item_id, count) values (p_profile, v_item.id, 1)
  on conflict (profile_id, item_id) do update set count = i.count + 1, updated_at = now();
  insert into public.purchases (profile_id, client_purchase_id, item_id, price)
  values (p_profile, p_purchase, v_item.id, v_item.price);
  return private.profile_state(p_profile);
end $$;

-- =====================================================================
-- 5. Partidas: se suman los objetos usados (el resto, igual que antes)
-- =====================================================================

create or replace function public.submit_run(p_profile uuid, p_run jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_prof public.profiles;
  v_rules public.game_rules;
  v_lvl public.game_levels;
  v_existing public.runs;
  v_run public.runs;
  v_client_id text;
  v_parent_id text;
  v_mode text;
  v_char text;
  v_completed boolean;
  v_time int;
  v_start_time int;
  v_score int;
  v_client_assisted boolean;
  v_assisted boolean;
  v_assist_reasons text[] := '{}';
  v_continues int;
  v_start int;
  v_blocks int;
  v_shoes int;
  v_flawless boolean;
  v_bd jsonb;
  v_counts jsonb;
  v_attempt jsonb;
  v_events jsonb;
  v_dist int;
  v_dodge int;
  v_bonus int;
  v_pen int;
  v_speed int;
  v_expected_speed int;
  v_dodged int;
  v_streak int;
  v_cross int;
  v_missions int;
  v_att_dodged int;
  v_att_cross int;
  v_att_car int;
  v_att_missions int;
  v_att_coins int;
  v_att_time int;
  v_splits int[] := '{}';
  v_prev int := 0;
  v_value int;
  v_x jsonb;
  v_key text;
  v_cap int;
  v_played timestamptz;
  v_hard text[] := '{}';
  v_soft text[] := '{}';
  v_notes text[] := '{}';
  v_status text;
  v_official boolean;
  v_mission_key text;
  v_first_unclaimed boolean := false;
  v_coins_cap int;
  v_coins_credit int := 0;
  v_ach_credit jsonb := '{}'::jsonb;
  v_stars int := 0;
  v_prev_level public.profile_levels;
  v_new_stars int := 0;
  v_star_coins int := 0;
  v_first_completion boolean := false;
  v_unlocked text[] := '{}';
  v_badges text[] := '{}';
  v_items text[] := '{}';
begin
  v_prof := private.require_profile(p_profile);
  -- Una partida por vez por perfil (evita carreras entre envíos simultáneos).
  perform 1 from public.profiles where id = p_profile for update;

  if p_run is null or jsonb_typeof(p_run) <> 'object' then raise exception 'invalid_payload'; end if;
  v_client_id := private.jtext(p_run, 'clientRunId', 64);
  if v_client_id is null or v_client_id !~ '^[A-Za-z0-9._-]{6,64}$' then
    raise exception 'invalid_payload' using detail = 'clientRunId';
  end if;

  -- Reenvío de la misma partida (por ejemplo, tras un corte de conexión).
  select * into v_existing from public.runs where profile_id = p_profile and client_run_id = v_client_id;
  if found then return private.run_result(v_existing, true); end if;

  if (select count(*) from public.runs where account_id = v_prof.account_id and created_at > now() - interval '5 minutes') >= 40 then
    raise exception 'rate_limited';
  end if;

  select * into v_rules from public.game_rules where id = 1;
  select * into v_lvl from public.game_levels where id = private.jtext(p_run, 'levelId', 64) and active;
  if not found then raise exception 'invalid_payload' using detail = 'levelId'; end if;
  v_mode := private.jtext(p_run, 'mode', 16);
  if v_mode is null or v_mode not in ('normal', 'timeTrial') then raise exception 'invalid_payload' using detail = 'mode'; end if;
  v_char := private.jtext(p_run, 'characterId', 64);
  if v_char is null or not exists (select 1 from public.game_characters where id = v_char and playable) then
    raise exception 'invalid_payload' using detail = 'characterId';
  end if;
  v_completed := private.jbool(p_run, 'completed');
  v_score := private.jint(p_run, 'score');
  if v_completed is null or v_score is null then raise exception 'invalid_payload' using detail = 'completed/score'; end if;

  v_time := private.jint(p_run, 'timeMs');
  v_start_time := greatest(0, coalesce(private.jint(p_run, 'startTimeMs'), 0));
  v_client_assisted := coalesce(private.jbool(p_run, 'assisted'), false);
  v_continues := greatest(0, least(coalesce(private.jint(p_run, 'continues'), 0), 99));
  v_start := greatest(0, least(coalesce(private.jint(p_run, 'startBlock'), 0), v_lvl.blocks - 1));
  v_blocks := greatest(0, least(coalesce(private.jint(p_run, 'blocksCompleted'), 0), v_lvl.blocks));
  v_shoes := greatest(0, least(coalesce(private.jint(p_run, 'shoesLeft'), 0), 3));
  v_parent_id := private.jtext(p_run, 'parentRunId', 64);

  if jsonb_typeof(p_run -> 'assistReasons') = 'array' then
    select coalesce(array_agg(distinct x order by x), '{}') into v_assist_reasons
    from jsonb_array_elements_text(p_run -> 'assistReasons') as x
    where x in ('checkpoint', 'debug');
  end if;
  -- Retomar desde una esquina siempre es una partida asistida.
  v_assisted := v_client_assisted or v_continues > 0 or v_start > 0;
  if (v_continues > 0 or v_start > 0) and not ('checkpoint' = any (v_assist_reasons)) then
    v_assist_reasons := v_assist_reasons || 'checkpoint'::text;
  end if;
  if not v_client_assisted and (v_continues > 0 or v_start > 0) then
    v_soft := v_soft || 'assist_inconsistent'::text;
  end if;

  -- Objetos de la tienda que hicieron efecto: a lo sumo uno de cada uno, y de
  -- los que existen (las versiones anteriores del juego no mandan esta lista).
  if jsonb_typeof(p_run -> 'itemsUsed') = 'array' then
    select coalesce(array_agg(distinct gi.id order by gi.id), '{}') into v_items
    from jsonb_array_elements_text(p_run -> 'itemsUsed') as x
    join public.game_items gi on gi.id = x;
    if cardinality(v_items) <> jsonb_array_length(p_run -> 'itemsUsed') then
      v_soft := v_soft || 'items_invalid'::text;
    end if;
    -- Un objeto que el perfil no tiene es una ayuda sin pagar: la partida se
    -- guarda, pero no entra a los rankings.
    if exists (
      select 1 from unnest(v_items) as used
      where not exists (
        select 1 from public.profile_items i where i.profile_id = p_profile and i.item_id = used and i.count > 0)
    ) then
      v_soft := v_soft || 'item_not_owned'::text;
    end if;
  end if;

  -- Si se gastó la zapatilla de más (el alfajor), alguna se perdió.
  v_flawless := v_completed and v_shoes = 3 and v_continues = 0
    and not exists (select 1 from public.game_items where id = any (v_items) and extra_shoes > 0);

  -- Personaje y progresión según el progreso guardado en el servidor.
  if not exists (select 1 from public.profile_characters where profile_id = p_profile and character_id = v_char) then
    v_hard := v_hard || 'character_locked'::text;
  end if;
  if v_mode = 'normal' then
    if not private.level_unlocked(p_profile, v_lvl.id) then v_hard := v_hard || 'level_locked'::text; end if;
  elsif not exists (select 1 from public.profile_levels where profile_id = p_profile and level_id = v_lvl.id and completed) then
    v_hard := v_hard || 'level_locked'::text;
  end if;

  -- Tiempo.
  if v_completed then
    if v_time is null then
      v_hard := v_hard || 'time_missing'::text;
    elsif v_time < v_lvl.min_time_ms then
      v_hard := v_hard || 'time_impossible'::text;
    elsif v_time > 10800000 then
      v_hard := v_hard || 'time_invalid'::text;
    end if;
    if v_blocks <> v_lvl.blocks then
      v_soft := v_soft || 'blocks_incoherent'::text;
      v_blocks := v_lvl.blocks;
    end if;
  elsif v_time is not null and (v_time < 0 or v_time > 10800000) then
    v_time := null;
    v_notes := v_notes || 'time_dropped'::text;
  end if;
  v_start_time := least(v_start_time, coalesce(v_time, 0));
  v_att_time := greatest(0, coalesce(v_time, 0) - v_start_time);

  -- Puntaje: nunca más que el máximo teórico del nivel.
  if v_score < 0 or v_score > v_lvl.max_score then
    v_hard := v_hard || 'score_impossible'::text;
  end if;

  -- Desglose del puntaje.
  v_bd := case when jsonb_typeof(p_run -> 'breakdown') = 'object' then p_run -> 'breakdown' end;
  if v_bd is null then
    v_soft := v_soft || 'breakdown_missing'::text;
  else
    v_dist := coalesce(private.jint(v_bd, 'distance'), -1);
    v_dodge := coalesce(private.jint(v_bd, 'dodge'), -1);
    v_bonus := coalesce(private.jint(v_bd, 'bonus'), -1);
    v_pen := coalesce(private.jint(v_bd, 'penalty'), -1);
    v_speed := coalesce(private.jint(v_bd, 'speed'), 0);
    if least(v_dist, v_dodge, v_bonus, v_pen) < 0 then
      v_soft := v_soft || 'breakdown_invalid'::text;
    else
      if v_dist + v_dodge + v_bonus - v_pen <> v_score then v_soft := v_soft || 'breakdown_mismatch'::text; end if;
      if v_dist > v_lvl.max_distance_points then v_soft := v_soft || 'distance_high'::text; end if;
      if v_dodge > v_lvl.max_dodge_points then v_soft := v_soft || 'dodge_high'::text; end if;
      if v_bonus > v_lvl.max_bonus_points then v_soft := v_soft || 'bonus_high'::text; end if;
    end if;
    v_expected_speed := case
      when v_completed and v_mode = 'normal' and not v_assisted and v_time is not null then private.speed_bonus(v_time, v_lvl.id)
      else 0 end;
    if v_speed <> v_expected_speed then v_soft := v_soft || 'speed_bonus_mismatch'::text; end if;
  end if;

  -- Contadores de la partida (totales) y de este intento (lo que se acredita).
  v_counts := case when jsonb_typeof(p_run -> 'counts') = 'object' then p_run -> 'counts' else '{}'::jsonb end;
  v_attempt := case when jsonb_typeof(p_run -> 'attempt') = 'object' then p_run -> 'attempt' else '{}'::jsonb end;
  v_dodged := greatest(0, coalesce(private.jint(v_counts, 'dodged'), 0));
  v_streak := greatest(0, coalesce(private.jint(v_counts, 'bestStreak'), 0));
  v_cross := greatest(0, coalesce(private.jint(v_counts, 'crossings'), 0));
  v_missions := greatest(0, coalesce(private.jint(v_counts, 'missions'), 0));
  v_att_dodged := greatest(0, coalesce(private.jint(v_attempt, 'dodged'), 0));
  v_att_cross := greatest(0, coalesce(private.jint(v_attempt, 'crossings'), 0));
  v_att_car := greatest(0, least(coalesce(private.jint(v_attempt, 'carHits'), 0), 50));
  v_att_missions := greatest(0, coalesce(private.jint(v_attempt, 'missions'), 0));
  v_att_coins := greatest(0, coalesce(private.jint(v_attempt, 'coinsBanked'), 0));
  if v_dodged > v_lvl.dodgeables or v_att_dodged > v_lvl.dodgeables then
    v_soft := v_soft || 'dodges_high'::text;
  end if;
  if v_streak > v_lvl.dodgeables then
    v_soft := v_soft || 'streak_high'::text;
  end if;
  -- Cada sorete esquivado vale como máximo lo del mejor combo con "por un pelo".
  if v_bd is not null and v_dodge > v_dodged * (v_lvl.max_dodge_points / greatest(v_lvl.dodgeables, 1)) then
    v_soft := v_soft || 'dodge_points_incoherent'::text;
  end if;
  if v_cross > v_lvl.crossings or v_att_cross > v_lvl.crossings then
    v_soft := v_soft || 'crossings_high'::text;
  end if;
  if v_missions > 1 or v_att_missions > 1 or (v_lvl.mission_id is null and greatest(v_missions, v_att_missions) > 0) then
    v_soft := v_soft || 'missions_high'::text;
  end if;
  v_att_dodged := least(v_att_dodged, v_lvl.dodgeables);
  v_att_cross := least(v_att_cross, v_lvl.crossings);
  v_att_missions := least(v_att_missions, case when v_lvl.mission_id is null then 0 else 1 end);
  v_streak := least(v_streak, v_lvl.dodgeables);

  -- Monedas: las del nivel y, si entregó la misión, su premio (y el bonus
  -- de primera vez si todavía no lo cobró en el servidor).
  if v_lvl.mission_id is not null and v_att_missions > 0 then
    v_mission_key := v_lvl.mission_id || '@' || v_lvl.id;
    v_first_unclaimed := not exists (
      select 1 from public.profile_mission_rewards where profile_id = p_profile and mission_key = v_mission_key);
  end if;
  v_coins_cap := v_lvl.coins + case
    when v_att_missions > 0 then v_lvl.mission_coins + case when v_first_unclaimed then v_lvl.mission_first_bonus else 0 end
    else 0 end;
  if v_att_coins > v_coins_cap then v_soft := v_soft || 'coins_high'::text; end if;

  -- Logros del intento, cada uno con su tope para este nivel.
  if jsonb_typeof(v_attempt -> 'achievements') = 'object' then
    for v_key, v_x in select key, value from jsonb_each(v_attempt -> 'achievements') loop
      if not exists (select 1 from public.game_achievements where id = v_key) or jsonb_typeof(v_x) <> 'number' then
        continue;
      end if;
      v_value := greatest(0, round((v_x #>> '{}')::numeric)::int);
      v_cap := private.achievement_cap(v_key, v_lvl, v_completed, v_flawless);
      if v_value > v_cap then
        if not ('achievements_high' = any (v_soft)) then v_soft := v_soft || 'achievements_high'::text; end if;
        v_value := v_cap;
      end if;
      if v_value > 0 then v_ach_credit := v_ach_credit || jsonb_build_object(v_key, v_value); end if;
    end loop;
  end if;

  -- Parciales en cada esquina: crecientes y dentro del tiempo total.
  if jsonb_typeof(p_run -> 'splits') = 'array' then
    for v_x in select value from jsonb_array_elements(p_run -> 'splits') loop
      if jsonb_typeof(v_x) <> 'number' or coalesce(array_length(v_splits, 1), 0) >= v_lvl.blocks then
        v_soft := v_soft || 'splits_incoherent'::text;
        exit;
      end if;
      v_value := round((v_x #>> '{}')::numeric)::int;
      if v_value <= v_prev or (v_time is not null and v_value > v_time) then
        v_soft := v_soft || 'splits_incoherent'::text;
        exit;
      end if;
      v_splits := v_splits || v_value;
      v_prev := v_value;
    end loop;
  end if;

  -- Fecha de la partida según el dispositivo (sólo para mostrar).
  begin
    v_played := (p_run ->> 'playedAt')::timestamptz;
  exception when others then
    v_played := null;
  end;
  if v_played is null or v_played > now() + interval '10 minutes' or v_played < now() - interval '30 days' then
    v_played := now();
    v_notes := v_notes || 'clock_adjusted'::text;
  end if;

  v_events := case when p_run ? 'events' and char_length((p_run -> 'events')::text) <= 16384 then p_run -> 'events' end;

  v_status := case
    when cardinality(v_hard) > 0 then 'rejected'
    when cardinality(v_soft) > 0 then 'suspicious'
    else 'valid' end;
  v_official := v_status = 'valid' and v_completed and not v_assisted;

  -- Recompensas (nada si la partida es imposible).
  if v_status <> 'rejected' then
    v_coins_credit := least(v_att_coins, v_coins_cap);
    -- Lo que se usó, se gastó.
    update public.profile_items set count = count - 1, updated_at = now()
    where profile_id = p_profile and item_id = any (v_items) and count > 0;
    if v_first_unclaimed then
      insert into public.profile_mission_rewards (profile_id, mission_key) values (p_profile, v_mission_key);
    end if;

    if v_completed and v_mode = 'normal' then
      v_stars := private.stars_for(v_score, v_lvl.stars_two, v_lvl.stars_three);
      select * into v_prev_level from public.profile_levels where profile_id = p_profile and level_id = v_lvl.id;
      v_first_completion := not coalesce(v_prev_level.completed, false);
      v_new_stars := greatest(0, v_stars - coalesce(v_prev_level.stars, 0));
      v_star_coins := v_new_stars * v_rules.coins_per_new_star;
      insert into public.profile_levels as pl (profile_id, level_id, completed, stars, best_score, plays, source, first_completed_at)
      values (p_profile, v_lvl.id, true, v_stars, v_score, 1, 'game', now())
      on conflict (profile_id, level_id) do update set
        completed = true,
        stars = greatest(pl.stars, excluded.stars),
        best_score = greatest(pl.best_score, excluded.best_score),
        plays = pl.plays + 1,
        source = 'game',
        first_completed_at = coalesce(pl.first_completed_at, now());
      if v_first_completion and private.barrio_completed(p_profile, v_lvl.barrio_id) then
        insert into public.profile_badges (profile_id, badge_id) values (p_profile, 'barrio:' || v_lvl.barrio_id) on conflict do nothing;
        if found then v_badges := v_badges || ('barrio:' || v_lvl.barrio_id); end if;
      end if;
    end if;

    for v_key, v_x in select key, value from jsonb_each(v_ach_credit) loop
      insert into public.profile_achievements as a (profile_id, achievement_id, count)
      values (p_profile, v_key, (v_x #>> '{}')::int)
      on conflict (profile_id, achievement_id) do update set count = a.count + excluded.count;
    end loop;

    update public.profile_stats set
      coins = coins + v_coins_credit + v_star_coins,
      coins_earned = coins_earned + v_coins_credit + v_star_coins,
      runs_played = runs_played + 1,
      runs_completed = runs_completed + case when v_completed then 1 else 0 end,
      levels_completed = levels_completed + case when v_first_completion then 1 else 0 end,
      crossings = crossings + v_att_cross,
      car_hits = car_hits + v_att_car,
      poops_dodged = poops_dodged + v_att_dodged,
      play_time_ms = play_time_ms + v_att_time,
      best_streak = greatest(best_streak, v_streak),
      updated_at = now()
    where profile_id = p_profile;

    v_unlocked := private.refresh_unlocks(p_profile, 'challenge');
    v_badges := v_badges || array(select 'char:' || u from unnest(v_unlocked) as u);
  end if;

  insert into public.runs (
    profile_id, account_id, client_run_id, parent_client_run_id, nickname, level_id, barrio_id, mode, character_id,
    completed, time_ms, score, assisted, assist_reasons, continues, start_block, blocks_completed, shoes_left, items_used,
    details, splits, event_log, rewards, source, status, status_reasons, official, client_version, played_at)
  values (
    p_profile, v_prof.account_id, v_client_id, v_parent_id, v_prof.nickname, v_lvl.id, v_lvl.barrio_id, v_mode, v_char,
    v_completed, v_time, v_score, v_assisted, v_assist_reasons, v_continues, v_start, v_blocks, v_shoes, v_items,
    jsonb_build_object('breakdown', v_bd, 'counts', v_counts, 'attempt', v_attempt),
    v_splits, v_events,
    jsonb_build_object('coins', v_coins_credit, 'starCoins', v_star_coins, 'newStars', v_new_stars, 'stars', v_stars,
                       'firstCompletion', v_first_completion, 'achievements', v_ach_credit,
                       'unlockedCharacters', to_jsonb(v_unlocked), 'badges', to_jsonb(v_badges)),
    'game', v_status, v_hard || v_soft || v_notes, v_official,
    private.jtext(p_run, 'clientVersion', 20), v_played)
  returning * into v_run;

  -- Desafíos aceptados que esta partida supera (etapa 2).
  if v_official then
    update public.challenges set status = 'completed', result_run_id = v_run.id
    where to_profile = p_profile and status = 'accepted' and expires_at > now()
      and level_id = v_lvl.id and mode = v_mode
      and ((kind = 'time' and v_time < target_value) or (kind = 'score' and v_score > target_value));
  end if;

  return private.run_result(v_run, false);
end $$;

-- =====================================================================
-- 6. Importación: se suman el total juntado y los objetos
-- =====================================================================

create or replace function public.import_local_progress(p_profile uuid, p_payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v public.profiles;
  v_rules public.game_rules;
  v_lvl public.game_levels;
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
-- 7. Row Level Security y permisos mínimos
-- =====================================================================

alter table public.game_items enable row level security;
alter table public.profile_items enable row level security;
alter table public.purchases enable row level security;

revoke all on table public.game_items, public.profile_items, public.purchases from anon, authenticated;

grant select on public.game_items to anon, authenticated;
create policy "objetos visibles" on public.game_items for select to anon, authenticated using (true);

grant select on public.profile_items, public.purchases to authenticated;
create policy "mis objetos" on public.profile_items for select to authenticated using (private.owns_profile(profile_id));
create policy "mis compras" on public.purchases for select to authenticated using (private.owns_profile(profile_id));

revoke all on function public.buy_item(uuid, text, text) from public, anon, authenticated;
grant execute on function public.buy_item(uuid, text, text) to authenticated;
