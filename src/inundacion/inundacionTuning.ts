/** Los números de «Se viene el agua» (segundos). */
export const INUNDACION = {
  /** Con la dirección apretada: la primera espera, y cada cuánto sigue el cursor. */
  move: { first: 0.24, repeat: 0.11 },
  /** Lo que tarda un caño en girar: mientras, no gira otra vez. */
  turn: 0.12,
  /** El agua que se derrama: lo que aguanta la calle antes de inundarse. */
  leak: 2.6,
  /** Después de inundarse, lo que tarda en volver a bajar el agua. */
  again: 4,
  /** Con el camino armado, corre así de rápido (por caño). */
  rush: 0.12,
  /** Entre un aguacero y el que sigue. */
  rest: 1.7,
  /** Los toques que hacen falta para sacar un tapón. */
  plug: 3,
  lives: 5,
  /**
   * Cada tanda: el largo de los caminos, lo que tarda el agua en llegar, lo que tarda en cada caño y
   * cuántos caños están tapados.
   */
  tandas: [
    { paths: [7, 8, 9], start: 9, tile: 1.4, plugs: 0 },
    { paths: [9, 10, 11], start: 8.5, tile: 1.2, plugs: 1 },
    { paths: [11, 12, 13], start: 8.5, tile: 1.1, plugs: 2 },
  ],
  score: { win: 600, pipe: 8, dry: 40, pace: 40, life: 120 },
  coins: { rain: 1, dry: 2 },
  /** Las monedas sueltas de cada aguacero, y las que se juntan como mucho si el agua pasa por ellas. */
  loose: 2,
  /** Con cuántas inundaciones, como mucho, hay tres y dos estrellas. */
  stars: { three: 1, two: 3 },
} as const;

export const COLS = 7;
export const ROWS = 4;
/** Todos los aguaceros, en orden. */
export const RAINS = INUNDACION.tandas.flatMap((t, tanda) => t.paths.map((length) => ({ tanda, length, start: t.start, tile: t.tile, plugs: t.plugs })));

/** Lo máximo sin contar las vidas: el agua por toda la grilla en cada aguacero. */
export const MAX_RAIN_POINTS = RAINS.length * (COLS * ROWS * INUNDACION.score.pipe + INUNDACION.score.dry + INUNDACION.score.pace);
export const MAX_COINS = RAINS.length * (INUNDACION.coins.rain + INUNDACION.coins.dry + INUNDACION.loose);
/** Lo menos que se puede tardar: con todo armado, el agua corre igual. */
export const MIN_TIME = RAINS.length * COLS * INUNDACION.rush + (RAINS.length - 1) * INUNDACION.rest;
