/** Los números del atasco de Warnes. */
export const SIZE = 6;
/** La fila de la salida, y el lugar desde el que la grúa ya está afuera. */
export const EXIT = { row: 2, at: 4 } as const;

export const ATASCO = {
  /** Con la dirección apretada: cuánto tarda en repetir la primera vez y las que siguen (s). */
  move: { first: 0.26, repeat: 0.13 },
  /** La paloma: cada cuánto elige un auto, cuánto avisa y cuánto queda frenado limpiando el vidrio (s). */
  pigeon: { every: [17, 26], warn: 1.4, stuck: 4.5 },
  /** Sin avanzar este rato, brilla el auto que conviene correr (s). */
  hint: 20,
  /** Lo que se tarda en irse la grúa y en llegar el atasco que sigue (s). */
  rest: 2.4,
  /** El turno (s). */
  time: 240,
  score: { win: 400, board: 150, neat: 100, extra: 10, second: 3 },
  coins: { board: 5, neat: 3 },
  /** Con cuántas corridas de más, como mucho, el atasco sale prolijo. */
  neat: 3,
  /** Corridas de más en toda la vuelta para tres y dos estrellas. */
  stars: { three: 8, two: 24 },
} as const;

/**
 * Los atascos, de más fácil a más difícil. A es la grúa, que sale por la
 * derecha; cada otra letra es un auto (dos lugares) o un camión (tres).
 * `par`: las corridas de la solución más corta (lo comprueba tests/atasco.test.ts).
 */
export const BOARDS: readonly { par: number; rows: readonly string[] }[] = [
  { par: 4, rows: ['HH.G..', '..BG..', 'AABCD.', 'II.CD.', '.E.CFF', '.E....'] },
  { par: 7, rows: ['..FCC.', '..F.G.', '.AABG.', '...BE.', 'DDD.E.', '......'] },
  { par: 10, rows: ['F...GG', 'F.BJJH', 'AABC.H', '..BCI.', 'EEE.I.', '.KKDD.'] },
];

export const MAX_COINS = BOARDS.length * (ATASCO.coins.board + ATASCO.coins.neat);
/** Lo menos que se puede tardar: los descansos y un pestañeo por corrida. */
export const MIN_TIME = (BOARDS.length - 1) * ATASCO.rest + BOARDS.reduce((a, b) => a + b.par, 0) * 0.05;
