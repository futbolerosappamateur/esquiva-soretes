/** Los números de la carrera de sortija (medidas en unidades del juego y segundos; `z` es la altura sobre la pista). */
export const SORTIJA = {
  start: 0,
  rings: 10,
  /** El primer arco, lo que hay entre uno y otro, y lo que falta después del último. */
  first: 620,
  gap: 600,
  rest: 260,
  /** Hay que llegar antes de esto. */
  limit: 36,
  /** Sujetando (←), al galope y taloneando (→). */
  speed: { slow: 140, cruise: 200, fast: 290, change: 260 },
  jump: { up: 185, gravity: 620 },
  /** La punta del palillo: entre qué alturas va, lo que sube por segundo (de 0 a 1), lo que se adelanta y cuánto la sacude el galope. */
  tip: { low: 54, high: 92, rate: 1.5, x: 35, shake: 3, stride: 105 },
  /** Lo que se perdona de altura: en las comunes y en la de oro, que es la última. */
  reach: { ring: 5.2, gold: 4.2 },
  /** Desde esta sortija la soga sube y baja: cuánto y cada cuántos segundos. */
  sway: { from: 4, high: 8, secs: [1.5, 2.2] },
  /** Lo que hay que saltar: dónde (después de cada arco), cuánto mide y cómo queda el caballo si se lo lleva puesto. */
  blocks: { at: [190, 300], half: 9, high: 11, slow: 80, stun: 0.85 },
  poops: { half: 6, high: 7, slow: 0.62 },
  /** Desde este arco hay dos cosas para saltar en cada tramo. */
  double: { from: 5, apart: 175 },
  coins: 24,
  goldCoins: 5,
  /** Sortijas para ganar, y para dos y tres estrellas. */
  stars: [5, 7, 9],
  points: { ring: 300, gold: 600, second: 40 },
} as const;

export const LENGTH = SORTIJA.first + SORTIJA.gap * (SORTIJA.rings - 1) + SORTIJA.rest;
export const MAX_COINS = SORTIJA.coins + SORTIJA.goldCoins;
