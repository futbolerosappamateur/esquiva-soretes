-- =====================================================================
-- ESQUIVA SORETES · Avisos de las carteleras del barrio.
--
--  - El catálogo lo carga sólo quien administra el proyecto (panel de
--    Supabase): el juego pide los que están activos y nada más.
--  - Las imágenes viven en el almacenamiento propio (carpeta `avisos`): acá
--    se guarda la ruta, nunca una dirección de afuera. Ningún anunciante
--    puede poner algo que siga a quienes juegan.
--  - Se cuentan totales por aviso, día y barrio. No se guarda quién los vio
--    ni desde dónde: sólo si la partida era con cuenta o sin cuenta.
--
-- El conteo lo manda el juego, que corre en la computadora de cada persona:
-- sirve para tener una medida, no para cobrar por vista. Cómo cargar un aviso
-- y qué se puede anunciar: docs/PUBLICIDAD.md.
-- =====================================================================

-- =====================================================================
-- 1. Tablas
-- =====================================================================

create table public.ads (
  id text primary key check (id ~ '^[a-z0-9-]{3,40}$'),
  -- De la casa: el dibujo está en el juego; acá sólo se prende o se apaga.
  house boolean not null default false,
  -- Quién lo paga (no sale del servidor) y qué dice el aviso.
  advertiser text check (char_length(advertiser) <= 120),
  label text not null check (char_length(label) between 1 and 120),
  -- Ruta dentro de la carpeta `avisos`. Apaisado (2:1) y vertical (2:3): alcanza con uno.
  image_2x1 text check (char_length(image_2x1) <= 120 and image_2x1 ~ '^[a-z0-9][a-z0-9_-]*(/[a-z0-9][a-z0-9_-]*)*\.(webp|png|jpg)$'),
  image_2x3 text check (char_length(image_2x3) <= 120 and image_2x3 ~ '^[a-z0-9][a-z0-9_-]*(/[a-z0-9][a-z0-9_-]*)*\.(webp|png|jpg)$'),
  -- En cuántas carteleras de cada nivel sale (hay unas 10; AD_TUNING.maxPerLevel en src/data/ads.ts).
  per_level int not null default 1 check (per_level between 1 and 4),
  -- Sólo en estos barrios (vacío = en todos) y entre estos días, los dos incluidos.
  barrios text[] not null default '{}',
  starts_on date,
  ends_on date,
  -- Nace apagado: alguien lo tiene que mirar antes de que salga.
  active boolean not null default false,
  created_at timestamptz not null default now(),
  constraint ads_paid_complete check (house or (advertiser is not null and (image_2x1 is not null or image_2x3 is not null))),
  constraint ads_dates check (ends_on >= starts_on)
);

create table public.ad_daily_views (
  ad_id text not null references public.ads (id),
  day date not null,
  barrio_id text not null,
  account_views int not null default 0 check (account_views >= 0),
  guest_views int not null default 0 check (guest_views >= 0),
  primary key (ad_id, day, barrio_id)
);

-- Los de la casa (los dibuja scripts/carteleras; los mismos que en src/data/ads.ts).
insert into public.ads (id, house, label, active) values
  ('casa-perro', true, 'LEVANTÁ LO DE TU PERRO', true),
  ('casa-tienda', true, 'LA TIENDA DEL BARRIO', true),
  ('casa-lavadero', true, 'LAVADERO DE ZAPATILLAS', true),
  ('casa-toby', true, 'SE BUSCA: TOBY', true),
  ('casa-ranking', true, '¿QUIÉN CORRE MÁS RÁPIDO? MIRÁ EL RANKING', true),
  ('casa-tu-aviso', true, 'TU AVISO ACÁ', true);

-- La carpeta de las imágenes: la ve cualquiera, sube sólo quien administra.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avisos', 'avisos', true, 300000, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do nothing;

-- =====================================================================
-- 2. Lo que usa el juego (también sin cuenta)
-- =====================================================================

create function private.today_ar() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Argentina/Buenos_Aires')::date
$$;

create function public.get_active_ads() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'ads', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', a.id, 'label', a.label, 'perLevel', a.per_level, 'barrios', to_jsonb(a.barrios),
          'images', jsonb_strip_nulls(jsonb_build_object('2x1', a.image_2x1, '2x3', a.image_2x3))
        ) order by a.id)
      from public.ads a
      where a.active and not a.house
        and coalesce(a.starts_on <= private.today_ar(), true)
        and coalesce(a.ends_on >= private.today_ar(), true)
    ), '[]'::jsonb),
    'houseOff', coalesce((select jsonb_agg(a.id order by a.id) from public.ads a where a.house and not a.active), '[]'::jsonb)
  )
$$;

-- Suma vistas: [{ "ad", "barrio", "day": "AAAA-MM-DD", "n" }]. Descarta en
-- silencio lo que no existe o es de hace más de dos semanas, y pone un tope
-- por envío. Devuelve cuántas contó.
create function public.add_ad_views(p_views jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  c_rows constant int := 60;      -- renglones por envío (AD_BATCH en src/core/adLog.ts)
  c_per_row constant int := 200;  -- vistas por renglón
  c_days constant int := 14;      -- AD_LOG_DAYS
  v_today date := private.today_ar();
  v_account boolean := auth.uid() is not null;
  v_total int;
begin
  if p_views is null or jsonb_typeof(p_views) <> 'array' or jsonb_array_length(p_views) > c_rows then
    raise exception 'invalid_payload';
  end if;
  with sent as (
    select private.jtext(e, 'ad', 40) as ad_id, private.jtext(e, 'barrio', 40) as barrio_id, private.jtext(e, 'day', 10) as day,
      private.jint(e, 'n') as n
    from jsonb_array_elements(p_views) e
  ), valid as (
    select s.ad_id, s.barrio_id, d.day, least(sum(s.n::bigint), c_per_row)::int as n
    from sent s
    join public.ads a on a.id = s.ad_id
    join public.game_barrios b on b.id = s.barrio_id
    join (select v_today - k as day from generate_series(0, c_days) k) d on to_char(d.day, 'YYYY-MM-DD') = s.day
    where s.n > 0
    group by s.ad_id, s.barrio_id, d.day
  ), counted as (
    insert into public.ad_daily_views as v (ad_id, barrio_id, day, account_views, guest_views)
    select ad_id, barrio_id, day, case when v_account then n else 0 end, case when v_account then 0 else n end from valid
    order by ad_id, day, barrio_id
    on conflict (ad_id, day, barrio_id) do update
      set account_views = v.account_views + excluded.account_views, guest_views = v.guest_views + excluded.guest_views
    returning 1
  )
  select coalesce(sum(n), 0)::int into v_total from valid;
  return v_total;
end $$;

-- =====================================================================
-- 3. Informe (sólo desde el panel de Supabase)
-- =====================================================================

-- Cuántas veces se vio cada aviso entre dos días, por barrio y en total:
--   select * from public.ad_report('2027-01-01', '2027-01-31');
create function public.ad_report(p_from date, p_to date)
returns table (aviso text, anunciante text, texto text, barrio text, vistas bigint, con_cuenta bigint, sin_cuenta bigint)
language sql stable security definer set search_path = '' as $$
  select a.id, case when a.house then 'DE LA CASA' else a.advertiser end, a.label, coalesce(v.barrio_id, 'TOTAL'),
    sum(v.account_views + v.guest_views), sum(v.account_views), sum(v.guest_views)
  from public.ads a
  join public.ad_daily_views v on v.ad_id = a.id and v.day between p_from and p_to
  group by grouping sets ((a.id, v.barrio_id), (a.id))
  order by a.house, a.id, grouping(v.barrio_id) desc, v.barrio_id
$$;

-- =====================================================================
-- 4. Row Level Security y permisos mínimos
-- =====================================================================

alter table public.ads enable row level security;
alter table public.ad_daily_views enable row level security;

-- Sin políticas ni permisos para el juego: sólo se entra por las dos funciones.
revoke all on table public.ads, public.ad_daily_views from anon, authenticated;

revoke all on function private.today_ar(), public.get_active_ads(), public.add_ad_views(jsonb), public.ad_report(date, date)
from public, anon, authenticated;
grant execute on function public.get_active_ads(), public.add_ad_views(jsonb) to anon, authenticated;
grant execute on function public.ad_report(date, date) to service_role;
