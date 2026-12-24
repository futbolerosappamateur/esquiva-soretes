import { RNG } from '../../core/rng';

/**
 * Dónde va cada cosa del cielo de plastilina (sin Phaser, para poder probarlo).
 * Los dibujos los hace scripts/cielo/generar-cielo.mjs.
 */

/** La ciudad lejana se repite cada tantas unidades, y trae de más las primeras columnas. */
export const CITY_PERIOD = 512;
export const CITY_LAP = 2;
/** Borde de arriba de la ciudad en la pantalla: abajo la tapan siempre las casas. */
export const CITY_TOP = 22;
/** Cuánto se mueve la ciudad por cada unidad que avanza la calle. */
export const CITY_PARALLAX = 0.3;

export type CloudLayer = 'far' | 'near';

export interface CloudSpot {
  frame: string;
  /** Borde izquierdo al empezar y borde de arriba. */
  x: number;
  y: number;
  layer: CloudLayer;
}

/** Las de atrás son más chicas, están más cerca del horizonte y se mueven menos. */
export const CLOUD_LAYERS: Record<CloudLayer, { parallax: number; drift: number }> = {
  far: { parallax: 0.045, drift: 2.4 },
  near: { parallax: 0.08, drift: 4 },
};

/** Cada cuánto vuelve a pasar la misma nube: la pantalla y la nube más ancha, con aire. */
export const CLOUD_SPAN = 620;
/** Hasta dónde sale una nube por la izquierda antes de volver a entrar por la derecha. */
export const CLOUD_MARGIN = 110;

export const CLOUDS: readonly CloudSpot[] = [
  { frame: 'nube-5', x: 40, y: 38, layer: 'far' },
  { frame: 'nube-6', x: 168, y: 47, layer: 'far' },
  { frame: 'nube-3', x: 262, y: 33, layer: 'far' },
  { frame: 'nube-6', x: 398, y: 42, layer: 'far' },
  { frame: 'nube-5', x: 505, y: 45, layer: 'far' },
  { frame: 'nube-1', x: 96, y: 4, layer: 'near' },
  { frame: 'nube-3', x: 226, y: 20, layer: 'near' },
  { frame: 'nube-4', x: 318, y: 6, layer: 'near' },
  { frame: 'nube-2', x: 478, y: 16, layer: 'near' },
];

const mod = (a: number, n: number): number => ((a % n) + n) % n;

/** Borde izquierdo de una nube según cuánto avanzó la calle y cuánto hace que sopla el viento. */
export function cloudX(spot: Pick<CloudSpot, 'x' | 'layer'>, scrollX: number, seconds: number): number {
  const { parallax, drift } = CLOUD_LAYERS[spot.layer];
  return mod(spot.x - scrollX * parallax - seconds * drift + CLOUD_MARGIN, CLOUD_SPAN) - CLOUD_MARGIN;
}

/** Borde izquierdo de la primera copia de la ciudad (la segunda va CITY_PERIOD más a la derecha). */
export function cityX(scrollX: number): number {
  return -mod(scrollX * CITY_PARALLAX, CITY_PERIOD);
}

/** Centro de la luna (de noche) y del sol (al atardecer), en la pantalla. */
export const MOON = { x: 363, y: 25, r: 11.5 } as const;
export const SUN = { x: 126, y: 47 } as const;

export interface StarSpot {
  frame: string;
  x: number;
  y: number;
  /** Cuánto le cambia el brillo al titilar (0 = quieta), a qué ritmo y desde dónde. */
  twinkle: number;
  speed: number;
  phase: number;
}

/** Las estrellas, siempre las mismas: muchas bolitas y alguna de cinco puntas, sin tapar la luna. */
export function starSpots(count = 58): StarSpot[] {
  const rng = new RNG(808);
  const out: StarSpot[] = [];
  while (out.length < count) {
    const big = out.length % 8 === 0;
    const x = rng.range(4, 476);
    // Más arriba hay más: cerca del horizonte las tapa la luz de la ciudad.
    const y = 3 + 62 * Math.pow(rng.next(), 1.35);
    const apart = big ? 26 : 9;
    if (Math.hypot(x - MOON.x, y - MOON.y) < MOON.r + 12 || out.some((s) => Math.hypot(s.x - x, s.y - y) < apart)) continue;
    const frame = big ? rng.pick(['estrella-1', 'estrella-2']) : rng.pick(['punto-1', 'punto-2', 'punto-2']);
    out.push({ frame, x, y, twinkle: rng.chance(0.3) ? rng.range(0.2, 0.45) : 0, speed: rng.range(1.2, 2.6), phase: rng.range(0, Math.PI * 2) });
  }
  return out;
}

/** Opacidad de una estrella en un momento (nunca se apaga del todo ni destella). */
export function starAlpha(star: Pick<StarSpot, 'twinkle' | 'speed' | 'phase'>, seconds: number): number {
  return 1 - star.twinkle * (0.5 + 0.5 * Math.sin(seconds * star.speed + star.phase));
}
