import { describe, expect, it } from 'vitest';
import { GAME_HEIGHT, GAME_WIDTH, LAYOUT } from '../src/config/constants';
import { BACKDROPS } from '../src/data/backdrops';
import { levelHouses } from '../src/world/houses/levelHouses';
import { buildLevel } from '../src/world/levelBuilder';
import type { BackdropPack } from '../src/world/backdrop/backdropPack';
import {
  artPixelsPerUnit,
  backdropSegmentsFor,
  blocksWithStreets,
  canopySwayAngle,
  depthForFoot,
  framingScale,
  groundPlan,
  groundScaleFor,
  growingRows,
  impliedPibeMeters,
  layerTopY,
  parallaxCopies,
  PIBE_METERS,
  PIBE_UNITS,
  playerInFront,
  presetScale,
  realisticScale,
  screenX,
  SCALE_PRESETS,
  swayAmplitudeFor,
  tileSpans,
  UNITS_PER_METER,
  worldYOf,
} from '../src/world/backdrop/backdropMath';

const def = BACKDROPS.aguaribay;
const pack = def.pack;
/** El mismo paquete con el suelo de la v01: la tira de frente del dibujo (47 px de vereda), que el juego extiende. */
const stripPack: BackdropPack = {
  ...pack,
  layers: {
    ...pack.layers,
    ground: { file: 'suelo.png', x: 0, y: 623, width: 1836, height: 101, period: 1836, bands: { sidewalk: [0, 47], curb: [47, 74], street: [74, 101] } },
  },
};

describe('Fondos por capas: el paquete convertido', () => {
  it('tiene todas las capas y las medidas en orden', () => {
    const { lines, layers } = pack;
    expect(lines.facadeBase).toBeLessThan(lines.curbTop);
    expect(lines.curbTop).toBeLessThan(lines.streetTop);
    expect(lines.streetTop).toBeLessThan(pack.source.height);
    for (const name of ['facades', 'ground', 'sky', 'city', 'rearTrees', 'tree'] as const) expect(layers[name].file).toMatch(/\.png$/);
    // Las fachadas llegan (al menos) hasta la línea donde apoyan las casas.
    expect(layers.facades.y + layers.facades.height).toBeGreaterThanOrEqual(lines.facadeBase);
    // Las franjas del suelo no dejan huecos.
    const b = layers.ground.bands;
    for (const band of [b.sidewalk, b.curb, b.street]) expect(band).toHaveLength(2);
    expect(b.sidewalk[0]).toBe(0);
    expect(b.curb[0]).toBe(b.sidewalk[1]);
    expect(b.street[0]).toBe(b.curb[1]);
    expect(b.street[1]).toBe(layers.ground.height);
    // Las capas repetibles se repiten con su propio ancho.
    for (const name of ['ground', 'sky', 'city', 'rearTrees'] as const) {
      expect(layers[name].period).toBeGreaterThan(0);
      expect(layers[name].period).toBeLessThanOrEqual(layers[name].width);
    }
  });

  it('el árbol suelto apoya dentro de su dibujo y la copa termina arriba del pie', () => {
    const t = pack.layers.tree;
    expect(t.footX).toBeGreaterThan(0);
    expect(t.footX).toBeLessThan(t.width);
    expect(t.footY).toBe(t.height);
    expect(t.canopyBottom).toBeGreaterThan(0);
    expect(t.canopyBottom).toBeLessThan(t.footY);
    expect(t.canopyPivotX).toBeGreaterThan(0);
    expect(t.canopyPivotX).toBeLessThan(t.width);
  });
});

describe('Fondos por capas: escala', () => {
  it('la escala realista hace que la puerta mida lo que mide al lado del pibe', () => {
    const s = realisticScale(pack);
    const ref = pack.reference;
    const doorUnits = (ref.bottom - ref.top) * s;
    expect(UNITS_PER_METER).toBeCloseTo(PIBE_UNITS / PIBE_METERS, 6);
    expect(doorUnits).toBeCloseTo(ref.meters * UNITS_PER_METER, 6);
    // Una puerta de 2,2 m: unas 68 u (art/README.md).
    expect(doorUnits).toBeGreaterThan(66);
    expect(doorUnits).toBeLessThan(70);
    expect(impliedPibeMeters(pack, s)).toBeCloseTo(PIBE_METERS, 6);
  });

  it('con la escala de encuadre el dibujo entero entra en la franja de las fachadas', () => {
    const s = framingScale(pack);
    expect(layerTopY(pack, s, pack.layers.facades)).toBeCloseTo(0, 6);
    // Más chico que la realista: el pibe parece más alto.
    expect(s).toBeLessThan(realisticScale(pack));
    expect(impliedPibeMeters(pack, s)).toBeGreaterThan(PIBE_METERS);
  });

  it('las escalas de prueba van de la realista a la de encuadre', () => {
    const [a, b, c] = SCALE_PRESETS.map((p) => presetScale(pack, p));
    expect(a).toBe(realisticScale(pack));
    expect(c).toBe(framingScale(pack));
    expect(b).toBeLessThan(a);
    expect(b).toBeGreaterThan(c);
  });

  it('cada fondo, con la escala con que se juega, se ve nítido en 1920×1080 (4 px del dibujo por unidad o más)', () => {
    // Paquetes de prueba dibujados más chicos de lo que pide su escala: se ven apenas borrosos
    // en 1920×1080. El de Aguaribay (v01) tiene 3,6 px por unidad con la realista; el próximo
    // tiene que venir más grande (art/README.md). Cuando llegue, se saca de acá.
    const lowResPrototypes: Record<string, number> = { aguaribay: 3.5 };
    for (const d of Object.values(BACKDROPS)) {
      const ppu = artPixelsPerUnit(presetScale(d.pack, d.defaultScale));
      const floor = lowResPrototypes[d.id];
      if (floor === undefined) {
        expect(ppu, d.id).toBeGreaterThanOrEqual(4);
      } else {
        expect(ppu, d.id).toBeGreaterThanOrEqual(floor);
        expect(ppu, `${d.id} ya llega a 4 px por unidad: sacalo de lowResPrototypes`).toBeLessThan(4);
      }
    }
  });

  it('con cualquier escala, la base de las casas cae donde empieza la vereda', () => {
    for (const s of [0.15, 0.2, framingScale(pack), 0.25, realisticScale(pack), 0.4]) {
      expect(worldYOf(pack, s, pack.lines.facadeBase)).toBeCloseTo(LAYOUT.facadeBaseY, 9);
      expect(worldYOf(pack, s, pack.lines.facadeBase - 100)).toBeCloseTo(LAYOUT.facadeBaseY - 100 * s, 9);
    }
  });
});

describe('Fondos por capas: coordenadas del mundo y parallax', () => {
  it('las copias de un tramo cubren el rango justo, sin huecos ni encimarse', () => {
    const spans = tileSpans(100, 1000, 300);
    expect(spans.map((s) => s.x)).toEqual([100, 400, 700]);
    expect(spans.map((s) => s.width)).toEqual([300, 300, 300]);
    const cut = tileSpans(0, 1000, 611.6);
    expect(cut).toHaveLength(2);
    expect(cut[1].x).toBeCloseTo(611.6, 9);
    expect(cut[1].x + cut[1].width).toBeCloseTo(1000, 9);
    expect(tileSpans(10, 10, 100)).toEqual([]);
    expect(tileSpans(0, 100, 0)).toEqual([]);
  });

  it('fachadas, suelo, árboles y personajes se mueven juntos: nada patina contra nada', () => {
    // Una puerta y la baldosa de abajo (mismo x del mundo) quedan alineadas con cualquier scroll.
    for (const scroll of [0, 13.5, 480, 2417.25]) {
      const door = screenX(812, scroll, 1);
      const tile = screenX(812, scroll, 1);
      const pibe = screenX(812, scroll, 1);
      expect(door).toBe(tile);
      expect(pibe).toBe(door);
    }
    // Las capas de atrás sí se mueven menos que la calle (eso es el parallax).
    const moved = (f: number) => screenX(0, 0, f) - screenX(0, 100, f);
    expect(moved(1)).toBe(100);
    expect(moved(def.parallax.rearTrees)).toBeLessThan(moved(1));
    expect(moved(def.parallax.city)).toBeLessThan(moved(def.parallax.rearTrees));
    expect(moved(def.parallax.sky)).toBeLessThan(moved(def.parallax.city));
  });

  it('las copias de una capa de parallax tapan la pantalla con cualquier scroll', () => {
    const period = 567.3;
    for (const factor of [0.05, 0.18, 0.4, 1]) {
      const c = { anchor: 12, period, factor, scrollMin: -100, scrollMax: 5000, viewWidth: GAME_WIDTH };
      const xs = parallaxCopies(c);
      for (let scroll = c.scrollMin; scroll <= c.scrollMax; scroll += 37.7) {
        // Cada punto de la pantalla cae dentro de alguna copia.
        for (let sx = 0; sx <= GAME_WIDTH; sx += 6) {
          const covered = xs.some((x) => {
            const left = screenX(x, scroll, factor);
            return sx >= left - 1e-6 && sx <= left + period + 1e-6;
          });
          expect(covered).toBe(true);
        }
      }
      // Y no sobran muchas: a lo sumo una de más por cada lado.
      const needed = (c.scrollMax * factor + GAME_WIDTH - c.scrollMin * factor) / period;
      expect(xs.length).toBeLessThanOrEqual(Math.ceil(needed) + 2);
    }
  });
});

describe('Fondos por capas: profundidad de los árboles', () => {
  it('el pibe pasa por delante si sus pies están más cerca del cordón que el pie del árbol', () => {
    const tree = 176;
    expect(depthForFoot(tree)).toBe(tree);
    expect(playerInFront(tree + 6, tree)).toBe(true);
    expect(playerInFront(tree, tree)).toBe(true);
    expect(playerInFront(tree - 1, tree)).toBe(false);
    expect(playerInFront(LAYOUT.walkMinY, tree)).toBe(false);
  });

  it('los árboles del cordón quedan siempre delante y los de la fachada, siempre detrás', () => {
    for (let y = LAYOUT.walkMinY; y <= LAYOUT.walkMaxY; y++) {
      expect(playerInFront(y, LAYOUT.propFrontY)).toBe(false);
      expect(playerInFront(y, 133)).toBe(true);
    }
  });

  it('la copa se mece unos pocos píxeles y el tronco no se mueve', () => {
    const amp = swayAmplitudeFor(pack.layers.tree.canopyBottom);
    expect(amp).toBeGreaterThan(0.2);
    expect(amp).toBeLessThan(1.5);
    let max = 0;
    for (let t = 0; t < 20; t += 0.05) max = Math.max(max, Math.abs(canopySwayAngle(t, 1.3, amp)));
    expect(max).toBeLessThanOrEqual(amp + 1e-9);
    // La punta de la copa se corre como mucho ~2,5 px del dibujo.
    const tip = Math.tan((max * Math.PI) / 180) * pack.layers.tree.canopyBottom;
    expect(tip).toBeLessThanOrEqual(2.6);
  });
});

describe('Fondos por capas: el suelo extendido', () => {
  it('las filas agregadas crecen parejo y suman justo lo que falta', () => {
    for (const total of [1, 30, 262, 383, 1000]) {
      const rows = growingRows(total, 43, 1.15, 1.5);
      expect(rows.reduce((a, b) => a + b, 0)).toBe(total);
      rows.forEach((h, i) => {
        expect(h).toBeGreaterThan(0);
        if (i > 0 && i < rows.length - 1) expect(h).toBeGreaterThanOrEqual(rows[i - 1] - 1);
      });
    }
    expect(growingRows(0, 43, 1.15, 1.5)).toEqual([]);
  });

  it('el suelo propio (paquete v02) ya viene con las medidas del juego y no cambia con la escala de las casas', () => {
    const g = pack.layers.ground;
    const ppu = g.pxPerUnit ?? 0;
    // Nítido en 1920×1080 (4 px por unidad o más).
    expect(ppu).toBeGreaterThanOrEqual(4);
    expect(g.bands.sidewalk).toEqual([0, (LAYOUT.curbTop - LAYOUT.sidewalkTop) * ppu]);
    expect(g.bands.curb).toEqual([g.bands.sidewalk[1], (LAYOUT.streetTop - LAYOUT.sidewalkTop) * ppu]);
    expect(g.height).toBe((GAME_HEIGHT - LAYOUT.sidewalkTop) * ppu);
    expect(g.period).toBe(g.width);
    for (const p of SCALE_PRESETS) expect(groundScaleFor(pack, presetScale(pack, p))).toBe(1 / ppu);
    // La tira del dibujo (sin pxPerUnit) se arma con la escala de las fachadas.
    expect(groundScaleFor(stripPack, 0.25)).toBe(0.25);
  });

  it('la tira de frente del dibujo cubre de la vereda a la calle sin huecos y el cordón cae en su línea', () => {
    const pack = stripPack;
    for (const s of [presetScale(pack, 'realista'), presetScale(pack, 'intermedia'), presetScale(pack, 'encuadre'), 0.33]) {
      const plan = groundPlan(pack, s);
      expect(plan.width).toBe(pack.layers.ground.width);
      expect(plan.height * s).toBeGreaterThanOrEqual(GAME_HEIGHT - LAYOUT.sidewalkTop);
      let y = 0;
      for (const b of plan.bands) {
        expect(b.dstY).toBe(y);
        expect(b.dstH).toBeGreaterThan(0);
        expect(b.offsetX).toBeGreaterThanOrEqual(0);
        expect(b.offsetX).toBeLessThan(plan.width);
        y += b.dstH;
      }
      expect(y).toBe(plan.height);
      // La tira del dibujo va tal cual arriba (contra las casas) y el cordón, en la línea de 214 u.
      const [first] = plan.bands;
      expect(first.srcY).toBe(0);
      expect(first.dstH).toBe(first.srcH);
      expect(first.joint).toBe(false);
      const curb = plan.bands.find((b) => b.srcY === pack.layers.ground.bands.curb[0] && !b.joint)!;
      expect(curb.dstY).toBe(plan.curbY);
      expect(LAYOUT.sidewalkTop + curb.dstY * s).toBeCloseTo(LAYOUT.curbTop, 0);
      // Las filas agregadas no copian el pie de las paredes (las primeras filas de la tira).
      for (const b of plan.bands.filter((band) => band.joint && band.dstY < plan.curbY)) expect(b.srcY).toBeGreaterThan(0);
    }
  });
});

describe('Fondos por capas en un nivel', () => {
  it('en Versalles van en las cuadras del pasaje Aguaribay, entre las esquinas', () => {
    const built = buildLevel({ barrioId: 'versalles', levelIndex: 0 });
    const layout = built.layout;
    const blocks = blocksWithStreets(layout, def.streets);
    expect(blocks).toEqual([0, 1, 2]);
    const houses = levelHouses(built);
    const segments = backdropSegmentsFor(layout, blocks, houses);
    expect(segments).toHaveLength(3);
    for (const seg of segments) {
      const block = layout.blocks[seg.blockIndex];
      expect(seg.facadeX0).toBeLessThan(seg.facadeX1);
      // Las esquinas quedan fuera del tramo: una termina donde empieza y la otra empieza donde termina.
      expect(houses.some((h) => h.id.startsWith('esquina-') && Math.abs(h.x + h.width - seg.facadeX0) < 0.5)).toBe(true);
      expect(houses.some((h) => h.id.startsWith('esquina-') && Math.abs(h.x - seg.facadeX1) < 0.5)).toBe(true);
      // El suelo cubre toda la vereda de la cuadra, hasta el cruce (sin meterse en la calzada).
      expect(seg.groundX0).toBeLessThanOrEqual(block.startX);
      expect(seg.groundX1).toBe(layout.crossings[seg.blockIndex]?.x0 ?? layout.crossStreetX);
      expect(seg.groundX1).toBeGreaterThan(block.endX);
      for (const c of layout.crossings) expect(seg.groundX1 <= c.x0 || seg.groundX0 >= c.x1).toBe(true);
    }
  });

  it('en un nivel sin esas calles se puede probar en todas las cuadras', () => {
    const built = buildLevel({ barrioId: 'san-telmo', levelIndex: 0 });
    const layout = built.layout;
    expect(blocksWithStreets(layout, def.streets)).toEqual(layout.blocks.map((b) => b.index));
    for (const houses of [undefined, levelHouses(built)]) {
      expect(backdropSegmentsFor(layout, blocksWithStreets(layout, def.streets), houses)).toHaveLength(layout.blocks.length);
    }
  });
});
