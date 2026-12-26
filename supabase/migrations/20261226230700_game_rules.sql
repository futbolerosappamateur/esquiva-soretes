-- =====================================================================
-- ESQUIVA SORETES · Reglas del juego para validar partidas online.
-- GENERADO con `npm run online:rules` a partir del código: no editar a mano.
-- Versión de las reglas: r-ac723419
-- =====================================================================

insert into public.game_rules (id, version, speed_bonus_excellent, speed_bonus_good, speed_bonus_ok, coins_per_new_star, especial_star_coins, especial_coin_share, max_profiles_per_account) values
  (1, 'r-ac723419', 2000, 1000, 500, 10, 20, 0.3333333333333333, 6)
on conflict (id) do update set
  version = excluded.version,
  speed_bonus_excellent = excluded.speed_bonus_excellent,
  speed_bonus_good = excluded.speed_bonus_good,
  speed_bonus_ok = excluded.speed_bonus_ok,
  coins_per_new_star = excluded.coins_per_new_star,
  especial_star_coins = excluded.especial_star_coins,
  especial_coin_share = excluded.especial_coin_share,
  max_profiles_per_account = excluded.max_profiles_per_account;

insert into public.game_barrios (id, sort_order, name) values
  ('san-telmo', 0, 'SAN TELMO'),
  ('monserrat', 1, 'MONSERRAT'),
  ('versalles', 2, 'VERSALLES'),
  ('la-boca', 3, 'LA BOCA'),
  ('palermo', 4, 'PALERMO'),
  ('villa-lugano', 5, 'VILLA LUGANO'),
  ('belgrano', 6, 'BELGRANO'),
  ('san-nicolas', 7, 'SAN NICOLÁS'),
  ('puerto-madero', 8, 'PUERTO MADERO'),
  ('retiro', 9, 'RETIRO'),
  ('recoleta', 10, 'RECOLETA'),
  ('balvanera', 11, 'BALVANERA'),
  ('san-cristobal', 12, 'SAN CRISTÓBAL'),
  ('constitucion', 13, 'CONSTITUCIÓN'),
  ('barracas', 14, 'BARRACAS'),
  ('parque-patricios', 15, 'PARQUE PATRICIOS'),
  ('nueva-pompeya', 16, 'NUEVA POMPEYA'),
  ('boedo', 17, 'BOEDO'),
  ('parque-chacabuco', 18, 'PARQUE CHACABUCO'),
  ('caballito', 19, 'CABALLITO'),
  ('almagro', 20, 'ALMAGRO'),
  ('villa-crespo', 21, 'VILLA CRESPO'),
  ('colegiales', 22, 'COLEGIALES'),
  ('nunez', 23, 'NÚÑEZ'),
  ('saavedra', 24, 'SAAVEDRA'),
  ('coghlan', 25, 'COGHLAN'),
  ('villa-urquiza', 26, 'VILLA URQUIZA'),
  ('villa-pueyrredon', 27, 'VILLA PUEYRREDÓN'),
  ('agronomia', 28, 'AGRONOMÍA'),
  ('parque-chas', 29, 'PARQUE CHAS'),
  ('villa-ortuzar', 30, 'VILLA ORTÚZAR'),
  ('chacarita', 31, 'CHACARITA'),
  ('la-paternal', 32, 'LA PATERNAL'),
  ('villa-gral-mitre', 33, 'VILLA GRAL. MITRE'),
  ('villa-santa-rita', 34, 'VILLA SANTA RITA'),
  ('villa-del-parque', 35, 'VILLA DEL PARQUE'),
  ('villa-devoto', 36, 'VILLA DEVOTO'),
  ('monte-castro', 37, 'MONTE CASTRO'),
  ('villa-real', 38, 'VILLA REAL'),
  ('liniers', 39, 'LINIERS'),
  ('mataderos', 40, 'MATADEROS'),
  ('parque-avellaneda', 41, 'PARQUE AVELLANEDA'),
  ('villa-riachuelo', 42, 'VILLA RIACHUELO'),
  ('villa-soldati', 43, 'VILLA SOLDATI'),
  ('flores', 44, 'FLORES'),
  ('floresta', 45, 'FLORESTA'),
  ('velez-sarsfield', 46, 'VÉLEZ SARSFIELD'),
  ('villa-luro', 47, 'VILLA LURO')
on conflict (id) do update set
  sort_order = excluded.sort_order,
  name = excluded.name;

insert into public.game_levels (id, barrio_id, level_index, level_number, environment, active, blocks, crossings, coins, dodgeables, water_ladies, mission_id, mission_kind, mission_items, mission_points, mission_coins, mission_first_bonus, stars_two, stars_three, time_excellent_s, time_good_s, time_ok_s, min_time_ms, max_distance_points, max_dodge_points, max_bonus_points, max_score) values
  ('san-telmo-1', 'san-telmo', 0, 1, 'day', true, 5, 4, 44, 190, 1, 'trash-to-bin', 'trash', 3, 300, 6, 15, 15000, 24000, 182, 212, 246, 78808, 4760, 71250, 9880, 85890),
  ('san-telmo-2', 'san-telmo', 1, 2, 'night', true, 5, 4, 45, 281, 0, 'lost-dog', 'animal', 1, 400, 8, 15, 20000, 32000, 182, 212, 246, 78808, 4760, 105375, 9900, 120035),
  ('san-telmo-3', 'san-telmo', 2, 3, 'autumn', true, 5, 4, 45, 343, 2, 'trash-to-bin', 'trash', 3, 300, 6, 15, 23500, 37500, 182, 212, 246, 78808, 4760, 128625, 10000, 143385),
  ('monserrat-1', 'monserrat', 0, 1, 'day', true, 5, 4, 44, 236, 2, 'lost-dog', 'animal', 1, 400, 8, 15, 17500, 28000, 182, 212, 246, 78808, 4760, 88500, 10080, 103340),
  ('monserrat-2', 'monserrat', 1, 2, 'night', true, 5, 4, 44, 276, 0, 'trash-to-bin', 'trash', 3, 300, 6, 15, 19500, 31500, 182, 212, 246, 78808, 4760, 103500, 9780, 118040),
  ('monserrat-3', 'monserrat', 2, 3, 'autumn', true, 5, 4, 44, 257, 2, 'lost-dog', 'animal', 1, 400, 8, 15, 18500, 30000, 182, 212, 246, 78808, 4760, 96375, 10080, 111215),
  ('versalles-1', 'versalles', 0, 1, 'day', true, 5, 4, 45, 320, 2, 'lost-dog', 'animal', 1, 400, 8, 15, 22000, 35500, 182, 212, 246, 78808, 4760, 120000, 10100, 134860),
  ('versalles-2', 'versalles', 1, 2, 'night', true, 5, 4, 44, 405, 0, 'trash-to-bin', 'trash', 3, 300, 6, 15, 26500, 42500, 182, 212, 246, 78808, 4760, 151875, 9780, 166415),
  ('versalles-3', 'versalles', 2, 3, 'autumn', true, 5, 4, 44, 419, 3, 'lost-dog', 'animal', 1, 400, 8, 15, 27500, 44000, 182, 212, 246, 78808, 4760, 157125, 10180, 172065),
  ('la-boca-1', 'la-boca', 0, 1, 'day', true, 5, 4, 45, 282, 2, 'trash-to-bin', 'trash', 3, 300, 6, 15, 20000, 32000, 182, 212, 246, 78808, 4760, 105750, 10000, 120510),
  ('la-boca-2', 'la-boca', 1, 2, 'night', true, 5, 4, 45, 326, 0, 'lost-dog', 'animal', 1, 400, 8, 15, 22500, 35500, 182, 212, 246, 78808, 4760, 122250, 9900, 136910),
  ('la-boca-3', 'la-boca', 2, 3, 'autumn', true, 5, 4, 45, 341, 3, 'trash-to-bin', 'trash', 3, 300, 6, 15, 23500, 37500, 182, 212, 246, 78808, 4760, 127875, 10100, 142735),
  ('palermo-1', 'palermo', 0, 1, 'day', true, 5, 4, 44, 336, 2, 'lost-dog', 'animal', 1, 400, 8, 15, 23000, 37000, 182, 212, 246, 78808, 4760, 126000, 10080, 140840),
  ('palermo-2', 'palermo', 1, 2, 'night', true, 5, 4, 45, 332, 0, 'trash-to-bin', 'trash', 3, 300, 6, 15, 22500, 36500, 182, 212, 246, 78808, 4760, 124500, 9800, 139060),
  ('palermo-3', 'palermo', 2, 3, 'autumn', true, 5, 4, 44, 356, 2, 'trash-to-bin', 'trash', 3, 300, 6, 15, 24000, 38500, 182, 212, 246, 78808, 4760, 133500, 9980, 148240),
  ('villa-lugano-1', 'villa-lugano', 0, 1, 'day', true, 5, 4, 45, 366, 2, 'lost-dog', 'animal', 1, 400, 8, 15, 24500, 39500, 182, 212, 246, 78808, 4760, 137250, 10100, 152110),
  ('villa-lugano-2', 'villa-lugano', 1, 2, 'night', true, 5, 4, 45, 344, 0, 'trash-to-bin', 'trash', 3, 300, 6, 15, 23500, 37500, 182, 212, 246, 78808, 4760, 129000, 9800, 143560),
  ('villa-lugano-3', 'villa-lugano', 2, 3, 'autumn', true, 5, 4, 45, 364, 1, 'trash-to-bin', 'trash', 3, 300, 6, 15, 24500, 39000, 182, 212, 246, 78808, 4760, 136500, 9900, 151160),
  ('belgrano-1', 'belgrano', 0, 1, 'day', true, 5, 4, 44, 334, 2, 'lost-dog', 'animal', 1, 400, 8, 15, 23000, 36500, 182, 212, 246, 78808, 4760, 125250, 10080, 140090),
  ('belgrano-2', 'belgrano', 1, 2, 'night', true, 5, 4, 45, 307, 0, 'trash-to-bin', 'trash', 3, 300, 6, 15, 21500, 34000, 182, 212, 246, 78808, 4760, 115125, 9800, 129685),
  ('belgrano-3', 'belgrano', 2, 3, 'autumn', true, 5, 4, 45, 378, 1, 'trash-to-bin', 'trash', 3, 300, 6, 15, 25500, 40500, 182, 212, 246, 78808, 4760, 141750, 9900, 156410)
on conflict (id) do update set
  barrio_id = excluded.barrio_id,
  level_index = excluded.level_index,
  level_number = excluded.level_number,
  environment = excluded.environment,
  active = excluded.active,
  blocks = excluded.blocks,
  crossings = excluded.crossings,
  coins = excluded.coins,
  dodgeables = excluded.dodgeables,
  water_ladies = excluded.water_ladies,
  mission_id = excluded.mission_id,
  mission_kind = excluded.mission_kind,
  mission_items = excluded.mission_items,
  mission_points = excluded.mission_points,
  mission_coins = excluded.mission_coins,
  mission_first_bonus = excluded.mission_first_bonus,
  stars_two = excluded.stars_two,
  stars_three = excluded.stars_three,
  time_excellent_s = excluded.time_excellent_s,
  time_good_s = excluded.time_good_s,
  time_ok_s = excluded.time_ok_s,
  min_time_ms = excluded.min_time_ms,
  max_distance_points = excluded.max_distance_points,
  max_dodge_points = excluded.max_dodge_points,
  max_bonus_points = excluded.max_bonus_points,
  max_score = excluded.max_score;

update public.game_levels set active = false where id not in ('san-telmo-1', 'san-telmo-2', 'san-telmo-3', 'monserrat-1', 'monserrat-2', 'monserrat-3', 'versalles-1', 'versalles-2', 'versalles-3', 'la-boca-1', 'la-boca-2', 'la-boca-3', 'palermo-1', 'palermo-2', 'palermo-3', 'villa-lugano-1', 'villa-lugano-2', 'villa-lugano-3', 'belgrano-1', 'belgrano-2', 'belgrano-3');

insert into public.game_especiales (id, barrio_id, name, active, base_points, par_ms, points_per_second, coin_points, max_coins, min_time_ms) values
  ('picado', 'versalles', 'EL PICADO', true, 2100, 90000, 25, 25, 14, 7376),
  ('bote', 'la-boca', 'EL BOTE', true, 2400, 80000, 30, 25, 16, 9660),
  ('paseaperros', 'san-telmo', 'LA JAURÍA', true, 2800, 80000, 60, 25, 18, 15000),
  ('limpiavidrios', 'monserrat', 'EL LIMPIAVIDRIOS', true, 8650, 0, 0, 25, 24, 21625),
  ('moto', 'palermo', 'LA ENTREGA EN MOTO', true, 1600, 80000, 100, 25, 90, 40699),
  ('carrera', 'villa-lugano', 'LA CARRERA', true, 3500, 95000, 60, 25, 117, 50542),
  ('gato', 'san-telmo', 'EL GATO DE LA AZOTEA', true, 2000, 90000, 25, 25, 30, 2967),
  ('barrilete', 'palermo', 'EL BARRILETE', true, 2500, 60000, 0, 25, 54, 44720),
  ('comparsa', 'monserrat', 'LA COMPARSA', true, 3000, 0, 0, 25, 24, 69817),
  ('caminito', 'la-boca', 'PINTAR CAMINITO', true, 2100, 180000, 20, 25, 37, 10999),
  ('bochas', 'versalles', 'LAS BOCHAS', true, 2000, 0, 0, 25, 18, 7799),
  ('reina', 'belgrano', 'LA PALOMA REINA', true, 2300, 120000, 25, 25, 15, 8400)
on conflict (id) do update set
  barrio_id = excluded.barrio_id,
  name = excluded.name,
  active = excluded.active,
  base_points = excluded.base_points,
  par_ms = excluded.par_ms,
  points_per_second = excluded.points_per_second,
  coin_points = excluded.coin_points,
  max_coins = excluded.max_coins,
  min_time_ms = excluded.min_time_ms;

update public.game_especiales set active = false where id not in ('picado', 'bote', 'paseaperros', 'limpiavidrios', 'moto', 'carrera', 'gato', 'barrilete', 'comparsa', 'caminito', 'bochas', 'reina');

insert into public.game_characters (id, name, playable, starter, unlock_counter, unlock_target, unlock_coins) values
  ('player_default', 'EL PIBE DE LA GORRA', true, true, null, null, null),
  ('player_girl', 'LA NENA DEL BARRIO', true, true, null, null, null),
  ('player_skater', 'LA NENA DEL MONOPATÍN', true, true, null, null, null),
  ('player_runner', 'LA CORREDORA', true, true, null, null, null),
  ('player_portero', 'EL PORTERO', true, false, 'trashDeposited', 20, 300),
  ('player_hose', 'LA VIEJA DE LA MANGUERA', true, false, 'waterJetsDodged', 15, 500),
  ('player_dogwalker', 'EL PASEADOR DE PERROS', true, false, 'animalMissions', 10, 700),
  ('player_police', 'EL POLICÍA', true, false, 'safeCrossings', 25, 900),
  ('player_neighbor', 'EL VECINO DESCONFIADO', false, false, 'flawlessNightLevels', 1, null)
on conflict (id) do update set
  name = excluded.name,
  playable = excluded.playable,
  starter = excluded.starter,
  unlock_counter = excluded.unlock_counter,
  unlock_target = excluded.unlock_target,
  unlock_coins = excluded.unlock_coins;

insert into public.game_items (id, name, price, max_stock, extra_shoes, active) values
  ('broche', 'BROCHE DE ROPA', 30, 99, 0, true),
  ('espinaca', 'LATA DE ESPINACA', 40, 99, 0, true),
  ('botas', 'BOTAS DE LLUVIA', 50, 99, 0, true),
  ('alfajor', 'ALFAJOR', 60, 99, 1, true)
on conflict (id) do update set
  name = excluded.name,
  price = excluded.price,
  max_stock = excluded.max_stock,
  extra_shoes = excluded.extra_shoes,
  active = excluded.active;

update public.game_items set active = false where id not in ('broche', 'espinaca', 'botas', 'alfajor');

insert into public.game_achievements (id, label) values
  ('trashDeposited', 'RESIDUOS EN EL TACHO'),
  ('safeCrossings', 'CRUCES SEGUROS'),
  ('animalMissions', 'MISIONES CON ANIMALES'),
  ('waterJetsDodged', 'CHORROS ESQUIVADOS'),
  ('flawlessLevels', 'NIVELES SIN PERDER ZAPATILLAS'),
  ('flawlessNightLevels', 'NIVELES NOCTURNOS SIN PERDER ZAPATILLAS'),
  ('poopsDodged', 'SORETES ESQUIVADOS'),
  ('levelsCompleted', 'NIVELES COMPLETADOS')
on conflict (id) do update set
  label = excluded.label;

insert into public.game_avatars (id, label) values
  ('pibe', 'EL PIBE'),
  ('piba', 'LA NENA'),
  ('skater', 'MONOPATÍN'),
  ('runner', 'CORREDORA'),
  ('portero', 'PORTERO'),
  ('vieja', 'LA VIEJA'),
  ('paseador', 'PASEADOR'),
  ('policia', 'POLICÍA'),
  ('vecino', 'VECINO'),
  ('senora', 'SEÑORA'),
  ('duena', 'DUEÑA'),
  ('soretito', 'SORETITO')
on conflict (id) do update set
  label = excluded.label;

-- Si bajó un desafío o un total de monedas, quien ya llegaba recibe su personaje ahora: el
-- juego se lo muestra destrabado enseguida, y una partida con uno trabado se rechaza.
do $$ begin perform private.refresh_unlocks(id, 'challenge') from public.profiles; end $$;

delete from public.game_banned_words;
insert into public.game_banned_words (word, match) values
  ('PUTO', 'exact'),
  ('PUTA', 'exact'),
  ('PIJA', 'exact'),
  ('ORTO', 'exact'),
  ('CULO', 'exact'),
  ('CULON', 'exact'),
  ('TETA', 'exact'),
  ('PENE', 'exact'),
  ('SEXO', 'exact'),
  ('SEXY', 'exact'),
  ('MARICA', 'exact'),
  ('NAZI', 'exact'),
  ('PUTITO', 'contains'),
  ('PUTITA', 'contains'),
  ('PUTAZO', 'contains'),
  ('PUTAMADRE', 'contains'),
  ('TROLO', 'contains'),
  ('TROLA', 'contains'),
  ('MARICON', 'contains'),
  ('CONCHA', 'contains'),
  ('CHOTA', 'contains'),
  ('VERGA', 'contains'),
  ('CULIAO', 'contains'),
  ('CULEAR', 'contains'),
  ('FORRO', 'contains'),
  ('FORRA', 'contains'),
  ('PELOTUDO', 'contains'),
  ('PELOTUDA', 'contains'),
  ('BOLUDO', 'contains'),
  ('BOLUDA', 'contains'),
  ('TARADO', 'contains'),
  ('TARADA', 'contains'),
  ('MOGOLICO', 'contains'),
  ('MOGOLICA', 'contains'),
  ('RETRASADO', 'contains'),
  ('RETRASADA', 'contains'),
  ('IDIOTA', 'contains'),
  ('ESTUPIDO', 'contains'),
  ('ESTUPIDA', 'contains'),
  ('IMBECIL', 'contains'),
  ('PENDEJO', 'contains'),
  ('PENDEJA', 'contains'),
  ('CABRON', 'contains'),
  ('MIERDA', 'contains'),
  ('PAJERO', 'contains'),
  ('PAJERA', 'contains'),
  ('GARCHA', 'contains'),
  ('COGER', 'contains'),
  ('COGIENDO', 'contains'),
  ('PORNO', 'contains'),
  ('VIOLAR', 'contains'),
  ('VIOLADOR', 'contains'),
  ('VIOLACION', 'contains'),
  ('HITLER', 'contains'),
  ('SIDOSO', 'contains'),
  ('VILLERO', 'contains'),
  ('VAGINA', 'contains'),
  ('SEX', 'exact'),
  ('DICK', 'exact'),
  ('COCK', 'exact'),
  ('CUNT', 'exact'),
  ('SLUT', 'exact'),
  ('RAPE', 'exact'),
  ('PORN', 'exact'),
  ('FAG', 'exact'),
  ('FUCK', 'contains'),
  ('SHIT', 'contains'),
  ('BITCH', 'contains'),
  ('PUSSY', 'contains'),
  ('NIGGER', 'contains'),
  ('NIGGA', 'contains'),
  ('FAGGOT', 'contains'),
  ('WHORE', 'contains'),
  ('ADMIN', 'exact'),
  ('MODERADOR', 'exact'),
  ('MODERADORA', 'exact'),
  ('SOPORTE', 'exact'),
  ('OFICIAL', 'exact'),
  ('STAFF', 'exact'),
  ('INVITADO', 'exact'),
  ('INVITADA', 'exact'),
  ('JUGADOR', 'exact'),
  ('JUGADORA', 'exact'),
  ('ANONIMO', 'exact');
