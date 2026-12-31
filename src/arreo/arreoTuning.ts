/** Los números del arreo de la facultad. Las distancias van en unidades del juego y los tiempos en segundos. */

/** El potrero, y la tranquera del corral, que está en el lado derecho. */
export const POTRERO = { x0: 20, x1: 384, y0: 92, y1: 254 } as const;
export const TRANQUERA = { x: 384, mid: 172, half: 36 } as const;
/** La manga: desde acá los alambrados se cierran en embudo hasta la tranquera. */
export const MANGA = 306;
/** El borde de arriba y el de abajo del potrero, a la altura `x`. */
export function bordes(x: number): [number, number] {
  const k = Math.max(0, Math.min(1, (x - MANGA) / (TRANQUERA.x - MANGA)));
  return [POTRERO.y0 + (TRANQUERA.mid - TRANQUERA.half - POTRERO.y0) * k, POTRERO.y1 + (TRANQUERA.mid + TRANQUERA.half - POTRERO.y1) * k];
}
/** El corral: adónde va a parar cada vaca que entra. */
export const CORRAL = { x0: 404, x1: 460, y0: 112, y1: 244 } as const;

export type Tipo = 'overa' | 'marron' | 'ternero';
/**
 * Cada vaca: de qué distancia se asusta, lo rápido que escapa (y con un ladrido) y lo que ocupa.
 * La marrón es mañera, hay que arrimarse; el ternero dispara enseguida.
 */
export const VACAS: Record<Tipo, { miedo: number; corre: number; ladrido: number; r: number }> = {
  overa: { miedo: 62, corre: 60, ladrido: 92, r: 13 },
  marron: { miedo: 44, corre: 46, ladrido: 88, r: 14 },
  ternero: { miedo: 74, corre: 78, ladrido: 112, r: 9 },
};

export const JUEGO = {
  /** Las vacas de cada tanda, y el tiempo para guardarlas. */
  tandas: [
    { vacas: ['overa', 'overa', 'overa'], time: 42 },
    { vacas: ['overa', 'overa', 'marron', 'ternero'], time: 52 },
    { vacas: ['overa', 'overa', 'marron', 'ternero', 'ternero'], time: 62 },
  ] as readonly { vacas: readonly Tipo[]; time: number }[],
  rest: 1.8,
  perro: { speed: 132, r: 8, x: 60, y: 172 },
  /** El ladrido: hasta dónde llega, lo que dura el susto y lo que hay que esperar para el otro. */
  ladrido: { r: 104, time: 0.7, wait: 1.5 },
  /** Cuando nadie las molesta: lo rápido que caminan. */
  calma: 14,
  /** Lo que dejan por el camino: cada cuánto (con susto, antes) y cuántos puede haber. */
  sorete: { min: 4.5, max: 9, apuro: 1.7, tope: 9, r: 7 },
  /** El resbalón: lo que dura, y el rato que después no se vuelve a pisar. */
  resbalon: { time: 0.85, gracia: 1.1 },
  /** Soretes pisados, como mucho, para tres y dos estrellas. */
  stars: { three: 1, two: 4 },
  score: { vaca: 50, coin: 10, limpio: 25, limpios: 8 },
} as const;

export const TOTAL = JUEGO.tandas.reduce((n, t) => n + t.vacas.length, 0);
/** Una moneda por vaca guardada. */
export const MAX_COINS = TOTAL;
export const MAX_POINTS = TOTAL * (JUEGO.score.vaca + JUEGO.score.coin) + JUEGO.score.limpios * JUEGO.score.limpio;
/** Dónde pueden aparecer. */
export const SALIDA = { x0: 90, x1: 250, y0: 112, y1: 234 } as const;
/** Lo menos que se tarda: de la aparición más cercana al corral, a la corrida más rápida, en cada tanda. */
export const MIN_TIME = JUEGO.tandas.length * ((TRANQUERA.x - SALIDA.x1) / VACAS.ternero.ladrido) + (JUEGO.tandas.length - 1) * JUEGO.rest;
