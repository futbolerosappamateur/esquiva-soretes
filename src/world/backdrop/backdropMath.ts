import { GAME_HEIGHT, LAYOUT } from '../../config/constants';
import type { LevelLayout } from '../LevelLayout';
import type { BackdropPack, PackLayer } from './backdropPack';

/**
 * Cuentas de los fondos por capas (sin Phaser: se pueden probar solas).
 *
 * Un fondo por capas es el dibujo de un tramo de cuadra separado en capas:
 *  - DETRÁS de las casas, con parallax (se mueven más lento que la calle):
 *    cielo, ciudad lejana y vegetación de atrás.
 *  - EN COORDENADAS DEL MUNDO (se mueven exactamente con la cámara, como los
 *    personajes y las colisiones): fachadas y suelo (vereda, cordón y calle).
 *  - Árboles sueltos: objetos del mundo que se ordenan por la profundidad de
 *    su pie, así el pibe pasa por delante o por detrás.
 *
 * Las fachadas nunca tienen parallax: si la pared se moviera distinto que la
 * vereda, el pibe "patinaría" contra las puertas y los árboles.
 */

/** El pibe mide 42 u y alrededor de 1,35 m: un metro son unas 31 u (ver art/README.md). */
export const PIBE_UNITS = 42;
export const PIBE_METERS = 1.35;
export const UNITS_PER_METER = PIBE_UNITS / PIBE_METERS;

/**
 * Escalas para probar (unidades del juego por píxel del dibujo):
 *  - realista: la puerta de referencia mide lo que mediría al lado del pibe;
 *  - encuadre: el dibujo entero (con el cielo de arriba) entra en la franja de las fachadas;
 *  - intermedia: a mitad de camino.
 */
export type ScalePreset = 'realista' | 'intermedia' | 'encuadre';
export const SCALE_PRESETS: readonly ScalePreset[] = ['realista', 'intermedia', 'encuadre'];

export function realisticScale(pack: BackdropPack): number {
  const r = pack.reference;
  return (r.meters * UNITS_PER_METER) / (r.bottom - r.top);
}

export function framingScale(pack: BackdropPack): number {
  return LAYOUT.facadeBaseY / (pack.lines.facadeBase - pack.layers.facades.y);
}

export function presetScale(pack: BackdropPack, preset: ScalePreset): number {
  if (preset === 'realista') return realisticScale(pack);
  if (preset === 'encuadre') return framingScale(pack);
  return Math.sqrt(realisticScale(pack) * framingScale(pack));
}

/** Cuánto mediría el pibe (en metros) al lado del dibujo mostrado con esta escala. */
export function impliedPibeMeters(pack: BackdropPack, scale: number): number {
  const r = pack.reference;
  const pxPerMeter = (r.bottom - r.top) / r.meters;
  return PIBE_UNITS / scale / pxPerMeter;
}

/** Píxeles del dibujo por unidad del juego (para que se vea nítido hacen falta tantos como la resolución de la pantalla). */
export function artPixelsPerUnit(scale: number): number {
  return 1 / scale;
}

/**
 * Unidades del juego por píxel de la imagen del suelo. Un suelo propio
 * (`pxPerUnit`) ya viene en unidades del juego y no cambia con la escala de
 * las fachadas; la tira del dibujo se arma con la escala del dibujo.
 */
export function groundScaleFor(pack: BackdropPack, scale: number): number {
  const ppu = pack.layers.ground.pxPerUnit;
  return ppu && ppu > 0 ? 1 / ppu : scale;
}

/** Fila del dibujo → y del mundo: la base de las fachadas cae en la línea donde empieza la vereda. */
export function worldYOf(pack: BackdropPack, scale: number, artY: number): number {
  return LAYOUT.facadeBaseY + (artY - pack.lines.facadeBase) * scale;
}

/** Y del mundo del borde de arriba de una capa recortada. */
export function layerTopY(pack: BackdropPack, scale: number, layer: Pick<PackLayer, 'y'>): number {
  return worldYOf(pack, scale, layer.y);
}

/** Un pedazo de una imagen repetida: dónde empieza y cuánto se ve (el último puede quedar cortado). */
export interface Span {
  x: number;
  width: number;
}

/** Copias de una imagen de ancho `period` puestas una al lado de la otra entre x0 y x1 (la última, cortada en x1). */
export function tileSpans(x0: number, x1: number, period: number): Span[] {
  const out: Span[] = [];
  if (!(period > 0) || x1 <= x0) return out;
  for (let x = x0; x < x1 - 1e-6; x += period) out.push({ x, width: Math.min(period, x1 - x) });
  return out;
}

/** Posición en pantalla (unidades) de algo con factor de parallax `factor`. */
export function screenX(worldX: number, scrollX: number, factor: number): number {
  return worldX - scrollX * factor;
}

export interface ParallaxCoverage {
  /** Posición de una copia de referencia (las demás van cada `period`). */
  anchor: number;
  period: number;
  factor: number;
  /** Scroll mínimo y máximo de la cámara. */
  scrollMin: number;
  scrollMax: number;
  /** Ancho visible (unidades). */
  viewWidth: number;
}

/**
 * Copias de una capa de parallax necesarias para que la pantalla quede
 * cubierta con cualquier scroll de la cámara entre scrollMin y scrollMax.
 * Devuelve la x (del mundo) de cada copia.
 */
export function parallaxCopies(c: ParallaxCoverage): number[] {
  if (!(c.period > 0)) return [];
  const from = c.scrollMin * c.factor;
  const to = c.scrollMax * c.factor + c.viewWidth;
  const first = Math.floor((from - c.anchor) / c.period);
  const last = Math.ceil((to - c.anchor) / c.period);
  const out: number[] = [];
  for (let k = first; k < last; k++) out.push(c.anchor + k * c.period);
  return out;
}

/**
 * Profundidad de dibujo de algo apoyado en el piso: su y (la misma regla que
 * los árboles, faroles y soretes de siempre). El pibe se dibuja en y + 0,5.
 */
export const PLAYER_DEPTH_BIAS = 0.5;

export function depthForFoot(footY: number): number {
  return footY;
}

/** ¿El pibe (pies en playerY) se dibuja delante de algo apoyado en footY? */
export function playerInFront(playerY: number, footY: number): boolean {
  return playerY + PLAYER_DEPTH_BIAS > depthForFoot(footY);
}

/** Ángulo (grados) de la copa que se mece: lento, de pocos píxeles; el tronco no se mueve. */
export function canopySwayAngle(time: number, phase: number, amplitudeDeg: number): number {
  return Math.sin(time * 1.7 + phase) * amplitudeDeg * 0.75 + Math.sin(time * 2.9 + phase * 1.3) * amplitudeDeg * 0.25;
}

/** Amplitud (grados) para que la punta de la copa se corra unos `px` píxeles del dibujo. */
export function swayAmplitudeFor(canopyHeightPx: number, px = 2.5): number {
  return (Math.atan2(px, Math.max(1, canopyHeightPx)) * 180) / Math.PI;
}

// ---------------------------------------------------------------------------
// Suelo: la tira del dibujo extendida hasta la profundidad que usa el juego
// ---------------------------------------------------------------------------

/** Una franja del suelo armado: filas del dibujo [srcY, srcY+srcH) estiradas a [dstY, dstY+dstH), corridas offsetX px. */
export interface GroundBand {
  srcY: number;
  srcH: number;
  dstY: number;
  dstH: number;
  offsetX: number;
  /** Fila agregada: lleva una junta finita arriba (la separa de la anterior). */
  joint: boolean;
}

export interface GroundPlan {
  width: number;
  height: number;
  /** Fila (px del suelo armado) donde empieza el cordón. */
  curbY: number;
  bands: GroundBand[];
}

/** Alturas de filas que crecen parejo (de s1 a s1·growth veces la original) y suman `total`. */
export function growingRows(total: number, srcH: number, firstScale: number, growth: number): number[] {
  if (total <= 0 || srcH <= 0) return [];
  const avg = (1 + growth) / 2;
  const n = Math.max(1, Math.round(total / (srcH * firstScale * avg)));
  const s1 = total / (srcH * n * avg);
  const heights: number[] = [];
  let acc = 0;
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const s = n === 1 ? s1 * avg : s1 * (1 + ((growth - 1) * i) / (n - 1));
    acc += srcH * s;
    const end = i === n - 1 ? total : Math.round(acc);
    heights.push(end - prev);
    prev = end;
  }
  return heights;
}

const GOLDEN = 0.6180339887;

/**
 * Cómo armar el suelo del juego con la tira de suelo del dibujo.
 *
 * El dibujo viene de frente: la vereda es una tira finita (en Aguaribay, 47
 * px ≈ 13 u) y el juego necesita 86 u de vereda para caminar en profundidad.
 * Arriba (contra las casas) va la tira tal cual; hacia el cordón se agregan
 * filas de baldosas copiadas de esa tira (sin sus primeras filas, que tienen
 * el pie de las paredes), cada vez un poco más altas (como vistas desde
 * arriba) y corridas para que las juntas no queden alineadas.
 * El cordón va tal cual con su borde en la línea del cordón (214 u) y la
 * calle, igual que la vereda: la tira del dibujo y más filas hacia la cámara.
 *
 * Todo en píxeles "del dibujo" (1 px = `scale` unidades), con el mismo ancho
 * repetible que la tira original.
 */
export function groundPlan(pack: BackdropPack, scale: number): GroundPlan {
  const g = pack.layers.ground;
  const [sw0, sw1] = g.bands.sidewalk;
  const [cb0, cb1] = g.bands.curb;
  const [st0, st1] = g.bands.street;
  const height = Math.ceil((GAME_HEIGHT - LAYOUT.sidewalkTop) / scale);
  const curbY = Math.min(height, Math.round((LAYOUT.curbTop - LAYOUT.sidewalkTop) / scale));
  const bands: GroundBand[] = [];
  const offset = (i: number) => Math.round(((i * GOLDEN + 0.29) % 1) * g.width);
  let row = 0;

  const fill = (srcY: number, srcH: number, skip: number, dstY: number, dstEnd: number, firstScale: number, growth: number) => {
    // La tira original, tal cual...
    const native = Math.max(0, Math.min(srcH, dstEnd - dstY));
    if (native > 0) bands.push({ srcY, srcH: native, dstY, dstH: native, offsetX: 0, joint: false });
    // ...y las filas agregadas.
    const copyY = srcY + Math.min(skip, srcH - 1);
    const copyH = srcY + srcH - copyY;
    let y = dstY + native;
    for (const h of growingRows(dstEnd - y, copyH, firstScale, growth)) {
      bands.push({ srcY: copyY, srcH: copyH, dstY: y, dstH: h, offsetX: offset(++row), joint: true });
      y += h;
    }
  };

  fill(sw0, sw1 - sw0, 4, 0, curbY, 1.15, 1.5);
  const curbH = Math.max(0, Math.min(cb1 - cb0, height - curbY));
  if (curbH > 0) bands.push({ srcY: cb0, srcH: curbH, dstY: curbY, dstH: curbH, offsetX: 0, joint: false });
  fill(st0, st1 - st0, 2, curbY + curbH, height, 1.1, 1.6);
  return { width: g.width, height, curbY, bands };
}

// ---------------------------------------------------------------------------
// Dónde va el fondo en un nivel
// ---------------------------------------------------------------------------

/** Tramo de un nivel con fondo por capas: las fachadas van entre las esquinas; el suelo, por toda la vereda. */
export interface BackdropSegment {
  blockIndex: number;
  facadeX0: number;
  facadeX1: number;
  groundX0: number;
  groundX1: number;
}

/** Cuadras que se dibujan con un fondo: las de sus calles o, si el nivel no tiene ninguna, todas. */
export function blocksWithStreets(layout: LevelLayout, streets: readonly string[]): number[] {
  const matching = layout.blocks.filter((b) => streets.includes(b.street.street)).map((b) => b.index);
  return matching.length > 0 ? matching : layout.blocks.map((b) => b.index);
}

/**
 * Tramos de fondo de las cuadras elegidas. Las esquinas (provisionales) siguen
 * siendo las de siempre: el fondo va entre la esquina de partida y la de
 * llegada, y el suelo cubre toda la vereda de la cuadra (hasta el cruce).
 * `houses`: las casas que se dibujan (sin esto, las provisionales).
 */
export function backdropSegmentsFor(layout: LevelLayout, blocks: readonly number[], houses: readonly { x: number; width: number }[] = layout.facades): BackdropSegment[] {
  const out: BackdropSegment[] = [];
  const minFacadeX = houses.reduce((m, f) => Math.min(m, f.x), Infinity);
  for (const i of blocks) {
    const seg = layout.blocks[i];
    if (!seg) continue;
    const startX = i === 0 ? Math.min(seg.startX, minFacadeX) : seg.startX;
    const cornerX = i < layout.crossings.length ? layout.crossings[i].x0 : layout.crossStreetX;
    const startCorner = houses.find((f) => Math.abs(f.x - startX) < 0.5);
    // La esquina de llegada es la última fachada de la cuadra que termina justo en la esquina.
    let endCorner: (typeof houses)[number] | undefined;
    for (const f of houses) if (f.x > startX && Math.abs(f.x + f.width - cornerX) < 0.5) endCorner = f;
    const facadeX0 = startCorner ? startCorner.x + startCorner.width : startX + 128;
    const facadeX1 = endCorner ? endCorner.x : cornerX - 128;
    if (facadeX1 > facadeX0) out.push({ blockIndex: i, facadeX0, facadeX1, groundX0: startX, groundX1: cornerX });
  }
  return out;
}
