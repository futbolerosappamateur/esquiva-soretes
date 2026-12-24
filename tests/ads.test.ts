import { describe, expect, it } from 'vitest';
import { ASSET_MANIFEST } from '../src/assets/manifest';
import { AD_BATCH, AD_LOG_DAYS, AdLog, buenosAiresDay, type AdLogStorage } from '../src/core/adLog';
import { RNG } from '../src/core/rng';
import { AD_TUNING, BILLBOARDS, fitsPanel, HOUSE_ADS, type Ad, type AdFormat, type BillboardKind } from '../src/data/ads';
import { BARRIOS } from '../src/data/campaign';
import { FACADE_SPECS, VERSALLES_SPECS } from '../src/graphics/facadeSpecs';
import { AdsService, readServerAds } from '../src/social/adsService';
import { planBillboards } from '../src/world/ads/adPlan';
import { assignAds } from '../src/world/ads/adRotation';
import { AdViewMeter } from '../src/world/ads/adViews';
import { coveredByTrees, plannedTree, planLevelTrees, visibleBoxes } from '../src/world/clayTrees';
import { buildLevel } from '../src/world/levelBuilder';

interface Atlas {
  frames: Record<string, { frame: { w: number; h: number } }>;
  meta: { displayScale: number };
}
const ATLASES = import.meta.glob('../public/assets/carteleras/*.json', { eager: true, import: 'default' }) as Record<string, Atlas>;
const FILES = Object.keys(import.meta.glob('../public/assets/carteleras/*', { query: '?url' })).map((f) => f.split('/').pop()!);
const FORMATS: AdFormat[] = ['2x1', '2x3'];
const PLAYABLE = BARRIOS.flatMap((b) => b.levels.map((_, i) => ({ barrioId: b.id, levelIndex: i })));
const paid = (id: string, over: Partial<Ad> = {}): Ad => ({ id, label: id, house: false, perLevel: 2, art: { '2x1': { url: `${id}-a` }, '2x3': { url: `${id}-b` } }, ...over });

describe('carteleras: los dibujos', () => {
  it('están los archivos que carga el juego y miden lo que dice src/data/ads.ts, en los dos detalles', () => {
    const used = ASSET_MANIFEST.filter((e) => e.url.startsWith('assets/carteleras/'));
    expect(used.length).toBe(3);
    for (const e of used) for (const scale of [4, 6]) for (const ext of ['webp', 'json']) expect(FILES).toContain(e.url.split('/').pop()!.replace(/@\d\.webp/, `@${scale}.${ext}`));
    for (const scale of [4, 6]) {
      const size = (atlas: string, frame: string) => {
        const { frames, meta } = ATLASES[`../public/assets/carteleras/${atlas}@${scale}.json`];
        expect(frames[frame], `${atlas}/${frame}`).toBeDefined();
        return [frames[frame].frame.w * meta.displayScale, frames[frame].frame.h * meta.displayScale].map((v) => Math.round(v * 1000) / 1000);
      };
      for (const [kind, def] of Object.entries(BILLBOARDS)) {
        expect(size('marcos', kind)).toEqual([def.w, def.h]);
        expect(size('marcos', `brillo-${def.format}`)).toEqual([def.panel.w, def.panel.h]);
        for (const ad of HOUSE_ADS) expect(size(`avisos-${def.format}`, ad.id), ad.id).toEqual([def.panel.w, def.panel.h]);
      }
    }
  });

  it('una imagen de otra proporción no entra: los avisos no se deforman', () => {
    expect(fitsPanel(432, 216, '2x1')).toBe(true);
    expect(fitsPanel(192, 288, '2x3')).toBe(true);
    expect(fitsPanel(400, 201, '2x1')).toBe(true);
    expect(fitsPanel(300, 250, '2x1')).toBe(false);
    expect(fitsPanel(288, 192, '2x3')).toBe(false);
    expect(fitsPanel(0, 0, '2x1')).toBe(false);
  });
});

describe('carteleras: dónde van', () => {
  const ground = new Map([...FACADE_SPECS, ...VERSALLES_SPECS].map((f) => [f.id, f]));

  it(
    'en todos los niveles hay unas cuantas, separadas, sin tapar puertas, esquinas, vecinas ni la misión, y el nivel no cambia',
    () => {
      for (const ref of PLAYABLE) {
        const built = buildLevel(ref);
        const { layout, seed } = built;
        const name = `${ref.barrioId}-${ref.levelIndex + 1}`;
        const before = JSON.stringify(layout);
        const boxes = visibleBoxes(layout);
        const trees = layout.props.filter((p) => p.kind === 'tree');
        const plan = planLevelTrees(seed, trees, boxes, { x0: layout.startX, x1: layout.length });
        const drawn = trees.map((p) => ({ ...plannedTree(p, boxes, plan), x: p.x, y: p.y }));
        const cover = (box: Parameters<typeof coveredByTrees>[1]) => coveredByTrees(drawn, box);
        const spots = planBillboards(layout, { seed, cover });
        expect(planBillboards(layout, { seed, cover }), name).toEqual(spots);
        expect(JSON.stringify(layout), name).toBe(before);

        expect(spots.length, name).toBeGreaterThanOrEqual(layout.blocks.length);
        for (const b of layout.blocks) expect(spots.filter((s) => s.x >= b.startX && s.x < b.endX).length, name).toBeLessThanOrEqual(AD_TUNING.perBlock);
        spots.forEach((s, i) => {
          const at = `${name} ${s.kind} en ${Math.round(s.x)}`;
          const { w } = BILLBOARDS[s.kind];
          if (i > 0) expect(s.x - spots[i - 1].x, at).toBeGreaterThanOrEqual(AD_TUNING.minGap);
          expect(s.cover, at).toBeLessThanOrEqual(AD_TUNING.maxCover);
          expect(s.x - w / 2, at).toBeGreaterThan(layout.startX);
          expect(s.x + w / 2, at).toBeLessThan(layout.length);
          for (const c of layout.crossings) expect(s.x + w / 2 < c.x0 || s.x - w / 2 > c.x1, at).toBe(true);
          for (const l of layout.waterLadies) expect(Math.abs(l.x - s.x), at).toBeGreaterThan(w / 2 + 40);
          if (layout.mission) expect(Math.abs(layout.mission.giver.x - s.x), at).toBeGreaterThan(w / 2 + 40);
          const behind = layout.facades.filter((f) => f.x < s.x + w / 2 && f.x + f.width > s.x - w / 2).map((f) => ground.get(f.id)!);
          if (s.kind === 'cartelera') {
            // Entera sobre un paredón liso.
            expect(behind.map((f) => [f.ground, !!f.mural]), at).toEqual([['wall', false]]);
          } else {
            // Entre dos casas: la puerta de un negocio está en la punta derecha.
            expect(behind.length, at).toBe(2);
            expect(behind[0].ground, at).not.toBe('shop');
          }
        });
      }
    },
    60000,
  );

  it('no van donde hay un fondo por capas', () => {
    const { layout, seed } = buildLevel({ barrioId: 'versalles', levelIndex: 0 });
    const half = layout.length / 2;
    const spots = planBillboards(layout, { seed, blocked: (_, x1) => x1 > half });
    expect(spots.length).toBeGreaterThan(0);
    expect(spots.every((s) => s.x < half)).toBe(true);
  });
});

describe('carteleras: qué aviso va en cada una', () => {
  const spots = (n: number): { kind: BillboardKind }[] => Array.from({ length: n }, (_, i) => ({ kind: i % 3 === 0 ? 'cartelera' : 'afichera' }));

  it('sin anunciantes salen todos los de la casa, nunca dos veces seguidas el mismo', () => {
    for (let seed = 0; seed < 200; seed++) {
      const ids = assignAds(spots(10), HOUSE_ADS, 'versalles', new RNG(seed)).map((s) => s.ad.id);
      expect(new Set(ids).size).toBe(HOUSE_ADS.length);
      ids.forEach((id, i) => i > 0 && expect(id).not.toBe(ids[i - 1]));
    }
  });

  it('uno pago sale en las carteleras que contrató, nunca seguidas, y el resto es de la casa', () => {
    for (let perLevel = 1; perLevel <= AD_TUNING.maxPerLevel; perLevel++) {
      for (let seed = 0; seed < 100; seed++) {
        const slots = assignAds(spots(10), [...HOUSE_ADS, paid('bici', { perLevel })], 'versalles', new RNG(seed));
        const ids = slots.map((s) => s.ad.id);
        expect(ids.filter((id) => id === 'bici').length).toBe(perLevel);
        ids.forEach((id, i) => i > 0 && expect(id).not.toBe(ids[i - 1]));
        // Si la imagen no llega, abajo siempre hay uno de la casa (y tampoco se repite al lado).
        expect(slots.every((s) => s.backup.house)).toBe(true);
        slots.forEach((s, i) => i > 0 && expect(s.backup.id).not.toBe(slots[i - 1].backup.id));
      }
    }
  });

  it('respeta el barrio y el formato', () => {
    const list = [paid('sur', { barrios: ['san-telmo'] }), paid('oeste', { barrios: ['versalles', 'liniers'] }), paid('ancho', { perLevel: 4, art: { '2x1': { url: 'x' } } })];
    for (let seed = 0; seed < 200; seed++) {
      const all = spots(10);
      const slots = assignAds(all, [...HOUSE_ADS, ...list], 'versalles', new RNG(seed));
      slots.forEach((s, i) => expect(s.ad.art[BILLBOARDS[all[i].kind].format], s.ad.id).toBeDefined());
      const count = (id: string) => slots.filter((s) => s.ad.id === id).length;
      expect(count('sur')).toBe(0);
      expect(count('oeste')).toBe(2);
      // Hay cuatro carteleras apaisadas (0, 3, 6 y 9): entran las cuatro, salvo las que se llevó otro aviso.
      expect(count('ancho')).toBeGreaterThanOrEqual(2);
    }
  });

  it('si se vendieron más lugares de los que hay, se reparten en proporción', () => {
    const list = Array.from({ length: 5 }, (_, k) => paid(`p${k}`, { perLevel: k === 0 ? 4 : 2 }));
    const seen: Record<string, number> = {};
    for (let seed = 0; seed < 400; seed++) {
      const slots = assignAds(spots(6), [...HOUSE_ADS, ...list], 'versalles', new RNG(seed));
      slots.forEach((s) => (seen[s.ad.id] = (seen[s.ad.id] ?? 0) + 1));
    }
    const others = [1, 2, 3, 4].map((k) => seen[`p${k}`]);
    expect(Math.max(...others) / Math.min(...others)).toBeLessThan(1.25);
    expect(seen.p0).toBeGreaterThan(Math.max(...others) * 1.4);
  });
});

describe('carteleras: cuándo se cuenta una vista', () => {
  const at = (x: number, cover = 0) => ({ panel: { x0: x, x1: x + 72, y0: 80, y1: 116 }, cover });
  const run = (meter: AdViewMeter, seconds: number, left: number) => {
    const out: number[] = [];
    for (let t = 0; t < seconds - 1e-9; t += 1 / 60) out.push(...meter.update(1 / 60, left, left + 480));
    return out;
  };

  it('medio aviso a la vista durante un segundo seguido, y una sola vez por intento', () => {
    const meter = new AdViewMeter([at(100), at(900)]);
    expect(run(meter, 0.9, 0)).toEqual([]);
    expect(run(meter, 0.2, 0)).toEqual([0]);
    expect(run(meter, 5, 0)).toEqual([]);
    expect(run(meter, 1.1, 600)).toEqual([1]);
  });

  it('si se corta antes del segundo, empieza de nuevo', () => {
    const meter = new AdViewMeter([at(100)]);
    expect(run(meter, 0.8, 0)).toEqual([]);
    expect(run(meter, 0.1, 5000)).toEqual([]);
    expect(run(meter, 0.8, 0)).toEqual([]);
    expect(run(meter, 0.3, 0)).toEqual([0]);
  });

  it('no cuenta con menos de la mitad a la vista, por el borde de la pantalla o por un árbol', () => {
    expect(run(new AdViewMeter([at(100)]), 3, 100 + 40)).toEqual([]);
    expect(run(new AdViewMeter([at(100)]), 3, 100 + 30)).toEqual([0]);
    expect(run(new AdViewMeter([at(100, 0.25)]), 3, 100 + 30)).toEqual([]);
  });
});

describe('avisos: el registro de vistas', () => {
  const memory = (): AdLogStorage & { value: unknown } => {
    const s = { value: null as unknown, load: () => JSON.parse(JSON.stringify(s.value)) as unknown, save: (v: unknown) => void (s.value = JSON.parse(JSON.stringify(v))) };
    return s;
  };
  const DAY = 24 * 3600_000;
  const noon = Date.UTC(2027, 0, 20, 15);

  it('junta por aviso, barrio y día de Buenos Aires, y queda guardado', () => {
    const storage = memory();
    let now = noon;
    const log = new AdLog(storage, () => now);
    log.add('casa-toby', 'versalles');
    log.add('casa-toby', 'versalles');
    log.add('casa-toby', 'san-telmo');
    now = Date.UTC(2027, 0, 21, 2, 59); // 23:59 del 20 en Buenos Aires
    log.add('casa-toby', 'versalles');
    now = Date.UTC(2027, 0, 21, 3, 0);
    log.add('casa-toby', 'versalles');
    expect(new AdLog(storage, () => now).pending()).toEqual([
      { ad: 'casa-toby', barrio: 'versalles', day: '2027-01-20', n: 3 },
      { ad: 'casa-toby', barrio: 'san-telmo', day: '2027-01-20', n: 1 },
      { ad: 'casa-toby', barrio: 'versalles', day: '2027-01-21', n: 1 },
    ]);
  });

  it('descuenta sólo lo que se mandó', () => {
    const log = new AdLog(memory(), () => noon);
    log.add('a', 'versalles');
    const sent = log.pending();
    log.add('a', 'versalles');
    log.confirm(sent);
    expect(log.total).toBe(1);
    log.confirm(log.pending());
    expect(log.pending()).toEqual([]);
  });

  it('olvida lo muy viejo y lo que no entiende', () => {
    const storage = memory();
    storage.value = [{ ad: 'a', barrio: 'b', day: buenosAiresDay(noon - (AD_LOG_DAYS + 1) * DAY), n: 4 }, { ad: 'a', barrio: 'b', day: buenosAiresDay(noon - AD_LOG_DAYS * DAY), n: 2 }, { ad: 3 }, null, 'x', { ad: 'a', barrio: 'b', day: 'ayer', n: 1 }, { ad: 'a', barrio: 'b', day: '2027-01-20', n: -5 }];
    expect(new AdLog(storage, () => noon).total).toBe(2);
    storage.value = { roto: true };
    expect(new AdLog(storage, () => noon).total).toBe(0);
  });

  it('manda de a tandas y, si falla, no pierde nada', async () => {
    const log = new AdLog(memory(), () => noon);
    for (let i = 0; i < AD_BATCH + 10; i++) log.add(`aviso-${i}`, 'versalles');
    const sizes: number[] = [];
    let fail = true;
    const service = new AdsService(
      async (fn, args) => {
        if (fail) throw new Error('sin conexión');
        if (fn === 'add_ad_views') sizes.push((args!.p_views as unknown[]).length);
        return null;
      },
      'https://x',
      log,
    );
    await service.flush();
    expect(log.total).toBe(AD_BATCH + 10);
    fail = false;
    await service.flush();
    expect(sizes).toEqual([AD_BATCH, 10]);
    expect(log.total).toBe(0);
  });

  it('sin modo online no sale ningún pedido: quedan los de la casa y las vistas en el dispositivo', async () => {
    const service = new AdsService(null, '', new AdLog(memory(), () => noon));
    await service.start();
    service.viewed(HOUSE_ADS[0], 'versalles');
    await service.flush();
    expect(service.inventory).toEqual([...HOUSE_ADS]);
    expect(service.log.total).toBe(1);
  });
});

describe('avisos: lo que manda el servidor', () => {
  const base = 'https://proyecto.supabase.co';

  it('arma la dirección sobre nuestro almacenamiento y nunca acepta una de afuera', () => {
    const { ads } = readServerAds(
      {
        ads: [
          { id: 'bici', label: 'BICI', perLevel: 3, barrios: ['versalles'], images: { '2x1': 'bici/ancho.webp', '2x3': 'https://otro.com/x.webp' } },
          { id: 'afuera', label: 'X', images: { '2x1': 'https://otro.com/x.png' } },
          { id: 'sube', label: 'X', images: { '2x1': '../privado/x.png' } },
          { id: 'ID MALO', label: 'X', images: { '2x1': 'x.png' } },
          { id: 'sin-imagen', label: 'X' },
          null,
        ],
        houseOff: ['casa-tu-aviso', 7],
      },
      base,
    );
    expect(ads).toEqual([{ id: 'bici', label: 'BICI', house: false, perLevel: 3, barrios: ['versalles'], art: { '2x1': { url: `${base}/storage/v1/object/public/avisos/bici/ancho.webp` } } }]);
    for (const raw of [null, undefined, 'x', 3, { ads: 'x', houseOff: 'x' }]) expect(readServerAds(raw, base)).toEqual({ ads: [], houseOff: [] });
  });

  it('suma los pagos a los de la casa, y la cartelera nunca queda vacía', async () => {
    const make = async (houseOff: string[]) => {
      const service = new AdsService(async () => ({ ads: [{ id: 'bici', label: 'BICI', images: { '2x1': 'b.webp' } }], houseOff }), base, new AdLog({ load: () => null, save: () => undefined }));
      await service.start();
      return service.inventory.map((a) => a.id);
    };
    expect(await make(['casa-tu-aviso'])).toEqual([...HOUSE_ADS.map((a) => a.id).filter((id) => id !== 'casa-tu-aviso'), 'bici']);
    expect(await make(HOUSE_ADS.map((a) => a.id))).toEqual([...HOUSE_ADS.map((a) => a.id), 'bici']);
  });

  it('los avisos de la casa tienen su dibujo en los dos formatos', () => {
    for (const ad of HOUSE_ADS) for (const f of FORMATS) expect(ad.art[f], ad.id).toEqual({ frame: ad.id });
  });
});
