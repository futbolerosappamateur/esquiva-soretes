import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import GUIDE from '../../docs/PUBLICIDAD.md?raw';
import { AD_BATCH, AD_LOG_DAYS } from '../../src/core/adLog';
import { AD_TUNING, HOUSE_ADS } from '../../src/data/ads';
import { readServerAds } from '../../src/social/adsService';
import { errorOf, SupabaseTestDb } from './pgliteSupabase';

/** Avisos de las carteleras contra la base real (PGlite): qué ve el juego, qué se cuenta y quién puede tocar qué. */
let db: SupabaseTestDb;
let uid: string;
const today = async (minus = 0) => (await db.sql<{ d: string }>(`select to_char(private.today_ar() - $1::int, 'YYYY-MM-DD') as d`, [minus]))[0].d;
const views = () => db.sql<{ ad_id: string; day: string; barrio_id: string; account_views: number; guest_views: number }>(`select ad_id, to_char(day, 'YYYY-MM-DD') as day, barrio_id, account_views, guest_views from public.ad_daily_views order by 1, 2, 3`);
const active = async () => readServerAds(await db.rpc(null, 'get_active_ads'), 'https://x');
const send = (who: string | null, list: unknown) => db.rpc<number>(who, 'add_ad_views', { p_views: JSON.stringify(list) });
const addAd = (id: string, extra: Record<string, unknown> = {}) => {
  const row: Record<string, unknown> = { id, advertiser: 'Bicicletería', label: 'BICI', image_2x1: `${id}/ancho.webp`, active: true, ...extra };
  const keys = Object.keys(row);
  return db.sql(`insert into public.ads (${keys.join(', ')}) values (${keys.map((_, i) => `$${i + 1}`).join(', ')})`, Object.values(row));
};

beforeAll(async () => {
  db = await SupabaseTestDb.create();
  uid = await db.createUser();
}, 60000);
afterAll(() => db.close());

describe('Avisos: el catálogo', () => {
  it('arranca con los de la casa, los mismos que tiene el juego, todos prendidos', async () => {
    const rows = await db.sql<{ id: string; label: string }>('select id, label from public.ads where house and active order by id');
    expect(rows).toEqual([...HOUSE_ADS].map(({ id, label }) => ({ id, label })).sort((a, b) => (a.id < b.id ? -1 : 1)));
    expect(await active()).toEqual({ ads: [], houseOff: [] });
    expect(await db.sql('select id, public from storage.buckets')).toEqual([{ id: 'avisos', public: true }]);
  });

  it('el juego recibe sólo los activos, en fecha, sin saber quién los paga', async () => {
    await addAd('en-fecha', { starts_on: await today(3), ends_on: await today(0), image_2x3: 'en-fecha/alto.webp', barrios: ['versalles'], per_level: 3 });
    await addAd('apagado', { active: false });
    await addAd('ya-termino', { ends_on: await today(1) });
    await addAd('todavia-no', { starts_on: await today(-1) });
    await db.sql(`update public.ads set active = false where id = 'casa-tu-aviso'`);
    expect(JSON.stringify(await db.rpc(null, 'get_active_ads'))).not.toContain('Bicicletería');
    const { ads, houseOff } = await active();
    expect(ads.map((a) => a.id)).toEqual(['en-fecha']);
    expect(ads[0]).toMatchObject({ perLevel: 3, barrios: ['versalles'], art: { '2x1': { url: expect.stringContaining('/avisos/en-fecha/ancho.webp') }, '2x3': { url: expect.stringContaining('/avisos/en-fecha/alto.webp') } } });
    expect(houseOff).toEqual(['casa-tu-aviso']);
    expect(await db.rpc(uid, 'get_active_ads')).toEqual(await db.rpc(null, 'get_active_ads'));
  });

  it('no deja cargar imágenes de afuera, avisos sin anunciante ni fechas al revés, y nace apagado', async () => {
    for (const path of ['https://otro.com/x.webp', '../x.webp', 'a//b.webp', 'x.svg', 'x.html', 'Con Espacios.png']) expect(await errorOf(addAd('malo', { image_2x1: path })), path).toContain('ads_image_2x1_check');
    expect(await errorOf(addAd('malo', { advertiser: null }))).toContain('ads_paid_complete');
    expect(await errorOf(addAd('malo', { image_2x1: null }))).toContain('ads_paid_complete');
    expect(await errorOf(addAd('malo', { starts_on: await today(0), ends_on: await today(1) }))).toContain('ads_dates');
    expect(await errorOf(addAd('ID Malo'))).toContain('ads_id_check');
    expect(await errorOf(addAd('malo', { per_level: AD_TUNING.maxPerLevel + 1 }))).toContain('ads_per_level_check');
    await addAd('en-todas', { per_level: AD_TUNING.maxPerLevel, active: false });
    await db.sql(`insert into public.ads (id, advertiser, label, image_2x3) values ('sin-revisar', 'Alguien', 'HOLA', 'a/b.png')`);
    expect((await db.sql<{ active: boolean }>(`select active from public.ads where id = 'sin-revisar'`))[0].active).toBe(false);
  });
});

describe('Avisos: el conteo', () => {
  it('suma por aviso, día y barrio, con y sin cuenta por separado', async () => {
    const day = await today();
    expect(await send(null, [{ ad: 'casa-toby', barrio: 'versalles', day, n: 3 }, { ad: 'casa-toby', barrio: 'san-telmo', day, n: 1 }])).toBe(4);
    expect(await send(uid, [{ ad: 'casa-toby', barrio: 'versalles', day, n: 2 }])).toBe(2);
    expect(await send(null, [{ ad: 'casa-toby', barrio: 'versalles', day, n: 5 }])).toBe(5);
    expect(await views()).toEqual([
      { ad_id: 'casa-toby', day, barrio_id: 'san-telmo', account_views: 0, guest_views: 1 },
      { ad_id: 'casa-toby', day, barrio_id: 'versalles', account_views: 2, guest_views: 8 },
    ]);
  });

  it('descarta lo que no existe, lo viejo y lo que no es un número, y pone tope', async () => {
    await db.sql('delete from public.ad_daily_views');
    const day = await today();
    const ok = { ad: 'en-fecha', barrio: 'versalles', day, n: 1 };
    expect(await send(null, [{ ...ok, ad: 'no-existe' }, { ...ok, barrio: 'marte' }, { ...ok, day: await today(AD_LOG_DAYS + 1) }, { ...ok, day: await today(-1) }, { ...ok, day: '2027-13-45' }, { ...ok, n: -4 }, { ...ok, n: 0 }, { ...ok, n: '7' }, { ...ok, n: null }, null, 5, 'x'])).toBe(0);
    expect(await views()).toEqual([]);
    // El día más viejo que guarda el juego entra; repetir un renglón o inflarlo no pasa del tope.
    expect(await send(null, [{ ...ok, day: await today(AD_LOG_DAYS) }])).toBe(1);
    expect(await send(null, [{ ...ok, n: 999999 }, { ...ok, n: 999999 }])).toBe(200);
    expect(await errorOf(send(null, Array.from({ length: AD_BATCH + 1 }, () => ok)))).toContain('invalid_payload');
    expect(await send(null, Array.from({ length: AD_BATCH }, () => ok))).toBe(AD_BATCH);
    for (const bad of [null, {}, 'hola', 3]) expect(await errorOf(send(null, bad))).toContain('invalid_payload');
  });

  it('el informe suma por barrio y en total', async () => {
    await db.sql('delete from public.ad_daily_views');
    const [day, old] = [await today(), await today(5)];
    await send(uid, [{ ad: 'en-fecha', barrio: 'versalles', day, n: 4 }, { ad: 'en-fecha', barrio: 'san-telmo', day: old, n: 2 }]);
    await send(null, [{ ad: 'en-fecha', barrio: 'versalles', day: old, n: 10 }, { ad: 'casa-toby', barrio: 'versalles', day, n: 1 }]);
    const report = (from: string, to: string) => db.as<Record<string, unknown>>('service_role', null, `select aviso, anunciante, barrio, vistas::int, con_cuenta::int, sin_cuenta::int from public.ad_report($1, $2)`, [from, to]);
    expect(await report(old, day)).toEqual([
      { aviso: 'en-fecha', anunciante: 'Bicicletería', barrio: 'TOTAL', vistas: 16, con_cuenta: 6, sin_cuenta: 10 },
      { aviso: 'en-fecha', anunciante: 'Bicicletería', barrio: 'san-telmo', vistas: 2, con_cuenta: 2, sin_cuenta: 0 },
      { aviso: 'en-fecha', anunciante: 'Bicicletería', barrio: 'versalles', vistas: 14, con_cuenta: 4, sin_cuenta: 10 },
      { aviso: 'casa-toby', anunciante: 'DE LA CASA', barrio: 'TOTAL', vistas: 1, con_cuenta: 0, sin_cuenta: 1 },
      { aviso: 'casa-toby', anunciante: 'DE LA CASA', barrio: 'versalles', vistas: 1, con_cuenta: 0, sin_cuenta: 1 },
    ]);
    expect((await report(day, day)).find((r) => r.aviso === 'en-fecha')).toMatchObject({ barrio: 'TOTAL', vistas: 4 });
  });
});

describe('Avisos: la guía', () => {
  it('los ejemplos de docs/PUBLICIDAD.md andan tal cual', async () => {
    const blocks = [...GUIDE.matchAll(/```sql\n([\s\S]*?)```/g)].map((m) => m[1]);
    const inline = [...GUIDE.matchAll(/`((?:update|select) [^`]*;)`/g)].map((m) => m[1]);
    expect(blocks.length).toBe(3);
    expect(inline.length).toBe(1);
    for (const sql of [...blocks, ...inline]) await db.exec(sql);
    expect((await db.sql(`select active, per_level, house from public.ads where id in ('bici-enero', 'casa-tu-aviso') order by id`))).toEqual([
      { active: true, per_level: 2, house: false },
      { active: false, per_level: 1, house: true },
    ]);
    await db.exec(`update public.ads set barrios = '{versalles,san-telmo}' where id = 'bici-enero'`);
  });
});

describe('Avisos: permisos', () => {
  it('desde el juego no se pueden leer ni tocar las tablas ni el informe', async () => {
    for (const [role, who] of [['anon', null], ['authenticated', uid]] as const) {
      for (const sql of [
        'select * from public.ads',
        'select * from public.ad_daily_views',
        `insert into public.ads (id, advertiser, label, image_2x1, active) values ('trucho', 'x', 'x', 'x.png', true)`,
        `update public.ads set active = true`,
        'delete from public.ad_daily_views',
        `select * from public.ad_report('2020-01-01', '2030-01-01')`,
        'select private.today_ar()',
      ]) expect(await errorOf(db.as(role, who, sql)), `${role}: ${sql}`).toContain('permission denied');
    }
  });

  it('no queda guardado quién vio nada', async () => {
    const columns = await db.sql<{ column_name: string }>(`select column_name from information_schema.columns where table_schema = 'public' and table_name = 'ad_daily_views' order by ordinal_position`);
    expect(columns.map((c) => c.column_name)).toEqual(['ad_id', 'day', 'barrio_id', 'account_views', 'guest_views']);
  });
});
