/** Los números del metegol del club. Las distancias van en unidades del juego y los tiempos en segundos. */

/** La mesa: los bordes, el medio y el arco (lo que mide para cada lado). */
export const MESA = { x0: 50, x1: 430, y0: 76, y1: 248, mid: 162, arco: 33 } as const;
export const PELOTA = { r: 5, max: 420, min: 125, minX: 60, drag: 0.22 } as const;

export type Side = 'me' | 'rival';
/** Las ocho varillas, de tu arco al de ellos: de quién es, cuántos jugadores tiene, cada cuánto y lo que se corre. */
export const VARILLAS = (
  [
    ['me', 1, 0, 26],
    ['me', 2, 62, 44],
    ['rival', 2, 62, 44],
    ['me', 3, 52, 24],
    ['rival', 3, 52, 24],
    ['me', 2, 62, 44],
    ['rival', 2, 62, 44],
    ['rival', 1, 0, 26],
  ] as const
).map(([side, men, gap, range], i) => ({ side: side as Side, men, gap, range, x: MESA.x0 + ((MESA.x1 - MESA.x0) * (i + 0.5)) / 8 }));

export const JUEGO = {
  goles: 4,
  /** El cuerpo que ataja, y hasta dónde llega el pie. */
  cuerpo: 6,
  pie: { x: 16, y: 12 },
  /** Lo que dura la patada, y lo que hay que esperar para la otra. */
  patada: { time: 0.15, wait: 0.32 },
  /** La fuerza de cada uno, y lo cruzada que sale con la punta del pie. */
  tiro: { me: 390, rival: 240, dirty: 200, angle: 0.62 },
  /** Lo rápido que corren tus varillas. */
  speed: 300,
  /** El rebote en un jugador, y en la baranda. */
  rebote: { man: 0.45, wall: 0.9 },
  /** El otro, según cuántos goles le hiciste: lo rápido que va, lo que le pifia, cada cuánto mira y las ganas de patear. */
  rival: [
    { speed: 54, error: 26, look: 0.44, eager: 3.4 },
    { speed: 62, error: 23, look: 0.4, eager: 3.9 },
    { speed: 70, error: 21, look: 0.37, eager: 4.4 },
    { speed: 80, error: 19, look: 0.34, eager: 4.9 },
  ],
  /** El arquero de ellos es medio dormido: corre esta parte de lo que corren los demás. */
  arquero: 0.7,
  rest: 1.5,
  serve: 120,
  /** La paloma: cuándo tira el primero, cada cuánto y cuántos puede haber. La pelota embarrada va lenta un rato. */
  sorete: { first: 9, every: 10, max: 2, r: 8, dirty: 2.4, speed: 75 },
  /** Las monedas de la mesa. */
  coin: { first: 5, every: 7, max: 2, total: 6, r: 8 },
  /** Goles en contra, como mucho, para tres y dos estrellas. */
  stars: { three: 1, two: 3 },
  score: { gol: 100, coin: 10, valla: 40 },
} as const;

/** Una por gol y las que van apareciendo en la mesa. */
export const MAX_COINS = JUEGO.goles + JUEGO.coin.total;
export const MAX_POINTS = JUEGO.goles * (JUEGO.score.gol + JUEGO.score.valla) + MAX_COINS * JUEGO.score.coin;
/** Lo menos que se tarda: del medio al arco a toda velocidad, una vez por gol, y los festejos. */
export const MIN_TIME = (JUEGO.goles - 1) * JUEGO.rest + (JUEGO.goles * ((MESA.x1 - MESA.x0) / 2 - PELOTA.r)) / PELOTA.max;
