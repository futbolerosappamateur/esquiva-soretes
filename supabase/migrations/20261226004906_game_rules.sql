-- =====================================================================
-- ESQUIVA SORETES · Reglas del juego para validar partidas online.
-- GENERADO con `npm run online:rules` a partir del código: no editar a mano.
-- Versión de las reglas: r-a79d5e94
-- =====================================================================

insert into public.game_rules (id, version, speed_bonus_excellent, speed_bonus_good, speed_bonus_ok, coins_per_new_star, max_profiles_per_account) values
  (1, 'r-a79d5e94', 2000, 1000, 500, 10, 6)
on conflict (id) do update set
  version = excluded.version,
  speed_bonus_excellent = excluded.speed_bonus_excellent,
  speed_bonus_good = excluded.speed_bonus_good,
  speed_bonus_ok = excluded.speed_bonus_ok,
  coins_per_new_star = excluded.coins_per_new_star,
  max_profiles_per_account = excluded.max_profiles_per_account;

insert into public.game_barrios (id, sort_order, name) values
  ('san-telmo', 0, 'SAN TELMO'),
  ('monserrat', 1, 'MONSERRAT'),
  ('versalles', 2, 'VERSALLES'),
  ('la-boca', 3, 'LA BOCA'),
  ('san-nicolas', 4, 'SAN NICOLÁS'),
  ('puerto-madero', 5, 'PUERTO MADERO'),
  ('retiro', 6, 'RETIRO'),
  ('recoleta', 7, 'RECOLETA'),
  ('balvanera', 8, 'BALVANERA'),
  ('san-cristobal', 9, 'SAN CRISTÓBAL'),
  ('constitucion', 10, 'CONSTITUCIÓN'),
  ('barracas', 11, 'BARRACAS'),
  ('parque-patricios', 12, 'PARQUE PATRICIOS'),
  ('nueva-pompeya', 13, 'NUEVA POMPEYA'),
  ('boedo', 14, 'BOEDO'),
  ('parque-chacabuco', 15, 'PARQUE CHACABUCO'),
  ('caballito', 16, 'CABALLITO'),
  ('almagro', 17, 'ALMAGRO'),
  ('villa-crespo', 18, 'VILLA CRESPO'),
  ('palermo', 19, 'PALERMO'),
  ('colegiales', 20, 'COLEGIALES'),
  ('belgrano', 21, 'BELGRANO'),
  ('nunez', 22, 'NÚÑEZ'),
  ('saavedra', 23, 'SAAVEDRA'),
  ('coghlan', 24, 'COGHLAN'),
  ('villa-urquiza', 25, 'VILLA URQUIZA'),
  ('villa-pueyrredon', 26, 'VILLA PUEYRREDÓN'),
  ('agronomia', 27, 'AGRONOMÍA'),
  ('parque-chas', 28, 'PARQUE CHAS'),
  ('villa-ortuzar', 29, 'VILLA ORTÚZAR'),
  ('chacarita', 30, 'CHACARITA'),
  ('la-paternal', 31, 'LA PATERNAL'),
  ('villa-gral-mitre', 32, 'VILLA GRAL. MITRE'),
  ('villa-santa-rita', 33, 'VILLA SANTA RITA'),
  ('villa-del-parque', 34, 'VILLA DEL PARQUE'),
  ('villa-devoto', 35, 'VILLA DEVOTO'),
  ('monte-castro', 36, 'MONTE CASTRO'),
  ('villa-real', 37, 'VILLA REAL'),
  ('liniers', 38, 'LINIERS'),
  ('mataderos', 39, 'MATADEROS'),
  ('parque-avellaneda', 40, 'PARQUE AVELLANEDA'),
  ('villa-lugano', 41, 'VILLA LUGANO'),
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
  ('la-boca-3', 'la-boca', 2, 3, 'autumn', true, 5, 4, 45, 341, 3, 'trash-to-bin', 'trash', 3, 300, 6, 15, 23500, 37500, 182, 212, 246, 78808, 4760, 127875, 10100, 142735)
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

update public.game_levels set active = false where id not in ('san-telmo-1', 'san-telmo-2', 'san-telmo-3', 'monserrat-1', 'monserrat-2', 'monserrat-3', 'versalles-1', 'versalles-2', 'versalles-3', 'la-boca-1', 'la-boca-2', 'la-boca-3');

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
