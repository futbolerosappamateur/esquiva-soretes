import { describe, expect, it } from 'vitest';
import { ASSET_MANIFEST } from '../src/assets/manifest';
import { ITEMS } from '../src/data/shop';
import { CROSS_MARGIN, VEHICLE_TYPES } from '../src/data/vehicles';
import { ABILITIES } from '../src/data/abilities';
import { CLAY_PROPS, COIN_SPIN, FLY_BUZZ, FX_FRAMES, ICON_FRAMES, STINK_WAVE, UI_FRAMES } from '../src/graphics/keys';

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
    const wanted = used.flatMap((e) => {
      const file = e.url.replace('assets/objetos/', '');
      return [4, 6].flatMap((scale) => (e.kind === 'atlas' ? ['webp', 'json'] : ['webp']).map((ext) => file.replace(/@\d\.webp/, `@${scale}.${ext}`)));
    });
    expect([...FILES].sort()).toEqual(wanted.sort());
  });

  it('están todos los íconos: los de los menús, los objetos de la tienda, los poderes y las zapatillas', () => {
    const icons = sizes('iconos');
    for (const frame of [...Object.values(ICON_FRAMES), UI_FRAMES.sneakerClean, UI_FRAMES.sneakerDirty, UI_FRAMES.flag]) expect(icons[frame], frame).toBeDefined();
    for (const item of ITEMS) expect(icons[item.icon], item.icon).toBeDefined();
    // Los de los poderes entran en el círculo del marcador (radio 13) y en el botón táctil.
    for (const a of Object.values(ABILITIES)) expect(Math.max(...icons[a.icon]), a.icon).toBeLessThanOrEqual(14);
    // La medalla grande es la misma, al doble.
    expect(icons[ICON_FRAMES.badgeBig]).toEqual(icons[ICON_FRAMES.badge].map((v) => v * 2));
    // Las zapatillas del marcador van cada 22 unidades: no se pueden pisar.
    for (const frame of [ICON_FRAMES.sneakerFlat, UI_FRAMES.sneakerClean, UI_FRAMES.sneakerDirty]) expect(icons[frame][0]).toBeLessThanOrEqual(22);
  });

  it('están los botones de la pantalla táctil, y el de saltar no cambia de tamaño al apretarlo', () => {
    const touch = sizes('controles');
    for (const frame of [UI_FRAMES.joyBase, UI_FRAMES.joyKnob, UI_FRAMES.jump, UI_FRAMES.pause, UI_FRAMES.fullscreen]) expect(touch[frame], frame).toBeDefined();
    expect(touch[UI_FRAMES.jumpDown]).toEqual(touch[UI_FRAMES.jump]);
    expect(touch[UI_FRAMES.joyKnob][0]).toBeLessThan(touch[UI_FRAMES.joyBase][0] / 2);
  });

  it('están todos los efectos', () => {
    const fx = sizes('efectos');
    expect(Object.keys(fx).sort()).toEqual(Object.values(FX_FRAMES).sort());
    // Lo que salpica es chiquito.
    for (const frame of [FX_FRAMES.drop, FX_FRAMES.chunk, FX_FRAMES.confetti]) expect(Math.max(...fx[frame]), frame).toBeLessThanOrEqual(3);
  });

  it('la moneda, el olor y las moscas se mueven con todos sus cuadros, del mismo tamaño', () => {
    for (const [file, anim] of [['monedas', COIN_SPIN], ['olor', STINK_WAVE], ['moscas', FLY_BUZZ]] as const) {
      const all = sizes(file);
      for (const frame of anim.frames) expect(all[frame], `${file}/${frame}`).toEqual(all[anim.frames[0]]);
      // Sin las animaciones en el manifiesto, el nivel no arranca al reemplazar el dibujo provisional.
      expect(ASSET_MANIFEST.find((e) => e.url.includes(`/${file}@`))?.anims).toEqual([anim]);
    }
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
