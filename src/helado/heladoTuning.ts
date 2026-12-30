/** Los números de la torre de helado. Las distancias van en unidades del juego y los tiempos en segundos. */

/** El cucurucho: el medio, el borde de arriba y el piso. */
export const CONO = { x: 240, y: 214, floor: 250 } as const;
/** Las bochas: lo que sube cada una y su medio ancho. */
export const BOCHA = { step: 14, r: 13 } as const;
/** La cuchara que va y viene. */
export const CUCHARA = { y: 34, side: 84 } as const;

/** Los tres pedidos: cuántas bochas (sin la cereza), lo rápida que va la cuchara, el tiempo y cada cuántas se cuela un sorete. */
export const PEDIDOS = [
  { bochas: 5, speed: 1.25, time: 40, soretes: 1 },
  { bochas: 7, speed: 1.45, time: 50, soretes: 2 },
  { bochas: 9, speed: 1.65, time: 60, soretes: 3 },
] as const satisfies readonly { bochas: number; speed: number; time: number; soretes: number }[];
export const GUSTOS = 7;

export const JUEGO = {
  vidas: 6,
  /** La caída. */
  fall: { from: 130, gravity: 900 },
  /** Hasta dónde agarra lo de abajo, y hasta dónde es perfecta (queda derechita). */
  agarra: 18,
  perfecta: 4,
  /** Lo torcida que puede quedar la punta antes de venirse abajo, y cuántas bochas se caen. */
  limite: 32,
  derrumbe: 2,
  /** El bamboleo: por lo torcida, por lo alta, y su velocidad. */
  baile: { lean: 0.1, tall: 0.16, speed: 2.4 },
  /** Lo que tarda en venir la cuchara siguiente. */
  otra: 0.3,
  /** El sorete se va solo después de tanto. */
  sorete: 2.6,
  /** Cuando se derrite, el tiempo que se perdona. */
  perdon: 15,
  rest: 2.6,
  /** Vidas perdidas, como mucho, para tres y dos estrellas. */
  stars: { three: 1, two: 3 },
  score: { bocha: 20, perfecta: 15, sorete: 25, pedido: 120, coin: 10, vida: 60 },
} as const;

const all = (pick: (p: (typeof PEDIDOS)[number]) => number) => PEDIDOS.reduce((a, p) => a + pick(p), 0);
/** Una moneda por cada una perfecta (con la cereza): al rehacer lo caído no se gana de nuevo. */
export const MAX_COINS = all((p) => p.bochas + 1);
/** Lo menos que tarda en caer una bocha: desde la cuchara hasta la punta de la torre más alta. */
const drop = CONO.y - BOCHA.step * (PEDIDOS[PEDIDOS.length - 1].bochas + 1) - CUCHARA.y;
const { from, gravity } = JUEGO.fall;
const FALL = (Math.sqrt(from * from + 2 * gravity * drop) - from) / gravity;
export const MIN_TIME = (PEDIDOS.length - 1) * JUEGO.rest + MAX_COINS * FALL;
export const MAX_POINTS =
  MAX_COINS * (JUEGO.score.bocha + JUEGO.score.perfecta + JUEGO.score.coin) + all((p) => p.soretes) * JUEGO.score.sorete + PEDIDOS.length * JUEGO.score.pedido + (JUEGO.vidas - 1) * JUEGO.score.vida;
