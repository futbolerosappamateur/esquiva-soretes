import { describe, expect, it } from 'vitest';
import { ASSET_MANIFEST } from '../src/assets/manifest';
import { ITEMS } from '../src/data/shop';
import { CROSS_MARGIN, VEHICLE_TYPES } from '../src/data/vehicles';
import { CLAY_PROPS, COIN_SPIN, ICON_FRAMES, UI_FRAMES } from '../src/graphics/keys';

interface Atlas {
  frames: Record<string, { frame: { w: number; h: number } }>;
  meta: { displayScale: number; smooth: boolean };
}
const ATLASES = import.meta.glob('../public/assets/objetos/*.json', { eager: true, import: 'default' }) as Record<string, Atlas>;
const FILES = Object.keys(import.meta.glob('../public/assets/objetos/*', { query: '?url' })).map((f) => f.split('/').pop()!);

/** Tamaño de cada cuadro en unidades del juego, en los dos detalles (tienen que coincidir). */
function sizes(name: string): Record<string, [number, number]> {
  const [low, high] = [4, 6].map((scale) => {
    const { frames, meta } = ATLASES[`../public/assets/objetos/${name}@${scale}.json`];
    expect(meta.smooth, name).toBe(true);
    return Object.fromEntries(Object.entries(frames).map(([k, f]) => [k, [f.frame.w * meta.displayScale, f.frame.h * meta.displayScale] as [number, number]]));
  });
  for (const [k, [w, h]] of Object.entries(low)) {
    expect(high[k][0], `${name}/${k}`).toBeCloseTo(w, 6);
    expect(high[k][1], `${name}/${k}`).toBeCloseTo(h, 6);
  }
  expect(Object.keys(high)).toEqual(Object.keys(low));
  return low;
}

describe('Objetos de plastilina', () => {
  it('están todos los archivos que carga el juego, en los dos detalles', () => {
    const used = ASSET_MANIFEST.filter((e) => e.url.startsWith('assets/objetos/'));
    expect(used.length).toBe(7);
    for (const e of used) {
      const file = e.url.replace('assets/objetos/', '');
      for (const scale of [4, 6]) for (const ext of ['webp', 'json']) expect(FILES).toContain(file.replace(/@\d\.webp/, `@${scale}.${ext}`));
    }
  });

  it('cada objeto de la tienda y cada zapatilla tiene su dibujo', () => {
    const icons = sizes('iconos');
    for (const item of ITEMS) expect(icons[item.icon], item.icon).toBeDefined();
    for (const frame of [ICON_FRAMES.coin, ICON_FRAMES.sneakerFlat, UI_FRAMES.sneakerClean, UI_FRAMES.sneakerDirty]) expect(icons[frame], frame).toBeDefined();
    // Las zapatillas del marcador van cada 22 unidades: no se pueden pisar.
    for (const frame of [ICON_FRAMES.sneakerFlat, UI_FRAMES.sneakerClean, UI_FRAMES.sneakerDirty]) expect(icons[frame][0]).toBeLessThanOrEqual(22);
  });

  it('la moneda gira con todos sus cuadros, del mismo tamaño', () => {
    const coin = sizes('monedas');
    for (const frame of COIN_SPIN.frames) expect(coin[frame], frame).toEqual(coin.c0);
  });

  it('los cruces tienen todos los semáforos y todos los vehículos, del tamaño de su huella', () => {
    const signals = sizes('semaforos');
    for (const frame of ['veh-red', 'veh-yellow', 'veh-green', 'veh-off', 'ped-stop', 'ped-walk', 'ped-off', 'pole']) expect(signals[frame], frame).toBeDefined();
    const big = sizes('peatonal');
    for (const frame of ['ped-stop', 'ped-walk', 'ped-off']) expect(big[frame]).toEqual(signals[frame].map((v) => v * 2));
    const cars = sizes('cruces');
    for (const v of VEHICLE_TYPES) {
      for (const facing of ['front', 'rear']) expect(cars[`${v.id}-${facing}`], `${v.id}-${facing}`).toEqual([v.width + CROSS_MARGIN.side * 2, v.length + v.height + CROSS_MARGIN.foot]);
    }
  });

  it('la vereda tiene la parada, las bolsas, el kiosco y una chapa de cada ancho', () => {
    const street = sizes('calle');
    for (const frame of [CLAY_PROPS.busStop, CLAY_PROPS.bags, CLAY_PROPS.kiosk, CLAY_PROPS.pole]) expect(street[frame], frame).toBeDefined();
    CLAY_PROPS.plateWidths.forEach((w, i) => {
      expect(street[CLAY_PROPS.plate(w)][0]).toBe(w);
      if (i > 0) expect(w).toBeGreaterThan(CLAY_PROPS.plateWidths[i - 1]);
    });
    const litter = sizes('basura');
    for (const frame of ['paper', 'can', 'bottle']) expect(litter[frame], frame).toBeDefined();
  });
});
