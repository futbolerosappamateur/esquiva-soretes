import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';

/** Un charco de la vereda: hace patinar, pero no ensucia ni saca vidas. `kind` es el tamaño. */
export interface PuddlePlacement {
  x: number;
  y: number;
  kind: 0 | 1 | 2;
  flip: boolean;
}

export const RAIN = {
  /** Medio ancho y medio alto (u) de cada tamaño de charco, como están dibujados. */
  sizes: [{ rx: 14, ry: 4.5 }, { rx: 20, ry: 5.5 }, { rx: 27, ry: 7 }],
  /** Charcos por cada 1000 u de vereda. */
  per1000: 5,
  /** Lugar libre de soretes alrededor de un charco: patinar nunca tiene que obligar a pisar uno. */
  clear: { x: 30, y: 13 },
  /** Cuánto dura la patinada y cuánto frena mientras tanto (1 = como siempre). */
  slipTime: 0.6,
  slipDecel: 0.18,
  /** Hacia dónde cae: cuánto se corre de costado por cada unidad que baja. */
  slant: -0.2,
  /** Un refusilo cada tantos segundos, y cuánto tarda en oírse el trueno. */
  thunder: { first: 9, every: [20, 36] as const, delay: 0.9 },
};

export interface DropLayer {
  count: number;
  speed: number;
  scale: number;
  alpha: number;
  /** Cuánto acompaña a la cámara. */
  parallax: number;
  front: boolean;
}

/** La lluvia en tres capas: la de atrás cae detrás de la gente. */
export const DROP_LAYERS: readonly DropLayer[] = [
  { count: 46, speed: 400, scale: 0.75, alpha: 0.5, parallax: 0.5, front: false },
  { count: 42, speed: 540, scale: 1.15, alpha: 0.6, parallax: 1, front: true },
  { count: 18, speed: 720, scale: 1.8, alpha: 0.55, parallax: 1.5, front: true },
];

const MARGIN = 30;
const wrap = (v: number, size: number) => ((v % size) + size) % size;
/** Un número fijo entre 0 y 1 para cada gota. */
const fixed = (i: number, salt: number) => wrap(Math.sin(i * 127.1 + salt * 311.7) * 43758.5453, 1);

/** Dónde está una gota de una capa (en la pantalla) a los `t` segundos. */
export function dropAt(layer: DropLayer, i: number, t: number, scrollX: number): { x: number; y: number } {
  const h = GAME_HEIGHT + MARGIN * 2;
  const w = GAME_WIDTH + MARGIN * 2;
  const fall = fixed(i, 1) * h + t * layer.speed * (0.9 + 0.2 * fixed(i, 3));
  const turn = Math.floor(fall / h);
  const y = fall - turn * h;
  // En cada pasada cae por otro lado.
  const x = fixed(i + turn * 31, 2) * w + y * RAIN.slant - scrollX * layer.parallax;
  return { x: wrap(x, w) - MARGIN, y: y - MARGIN };
}

/** ¿Los pies están adentro del charco? */
export function inPuddle(p: PuddlePlacement, x: number, y: number): boolean {
  const { rx, ry } = RAIN.sizes[p.kind];
  return ((x - p.x) / rx) ** 2 + ((y - p.y) / ry) ** 2 < 1;
}
