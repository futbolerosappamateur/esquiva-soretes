/** Los números del frontón, en puntos de pantalla (480 × 270). */
export const FRONTON = {
  /** La cancha: los costados, el borde de arriba de la pared, la altura de la paleta y donde ya se escapó. */
  court: { left: 14, right: 466, top: 40, paddle: 214, out: 252 },
  /** La pelota: su radio, lo que corre en cada pared y lo que se apura con cada golpe de paleta (u/s). */
  ball: { r: 5, speed: [142, 154, 166], up: 1, max: 200, steep: 0.5 },
  /** Quien juega: lo que corre (u/s), la mitad de lo que cubre y cuánto abre el golpe con la punta (rad). */
  me: { speed: 350, half: 32, angle: 0.92 },
  /** El paletazo: cuánto antes del golpe vale apretar, y cada cuánto se puede (s). */
  smash: { window: 0.3, again: 0.55, speed: 1.25 },
  /** Los soretes pegados: el tamaño del casillero, dónde empiezan y la mitad de cada uno. */
  grid: { cols: 10, x: 60, y: 58, w: 40, h: 23, half: [15, 9.5] },
  /** La paloma: cada cuánto pasa (s), a qué altura, a qué velocidad y cuántas dan moneda por pared. */
  pigeon: { every: [6.5, 10], y: 163, speed: 74, half: [13, 10], paid: 3 },
  /** Lo que larga la paloma: cómo cae, a cuánto pega y lo que se patina (s). */
  drop: { speed: 92, half: 20, slip: 0.7 },
  /** Cuando quedan pocos, la paleta apunta un poco sola. */
  aim: { left: 4, pull: 0.7 },
  serve: 2.6,
  rest: 1.6,
  lives: 5,
  /** El turno de la cancha (s). */
  time: 170,
  score: { win: 400, piece: 20, life: 80, second: 3 },
  coins: { wall: 5, pigeon: 1 },
  /** Con cuántas pelotas perdidas, como mucho, hay tres y dos estrellas. */
  stars: { three: 1, two: 3 },
} as const;

/** Las tres paredes. o = sorete, d = sorete seco (dos pelotazos). */
export const WALLS: readonly (readonly string[])[] = [
  ['..oooooo..', '.oo....oo.', '..oooooo..'],
  ['....dd....', '...oooo...', '..oooooo..', '.oooooooo.'],
  ['o.oddddo.o', 'o.d.oo.d.o', 'oooo..oooo'],
];

export const PIECES = WALLS.flat().join('').replace(/\./g, '').length;
export const MAX_COINS = WALLS.length * (FRONTON.coins.wall + FRONTON.pigeon.paid * FRONTON.coins.pigeon);
/** Lo menos que se puede tardar: tres viajes de ida y vuelta por pared, a la máxima, y los descansos. */
export const MIN_TIME = (WALLS.length * 3 * 2 * (FRONTON.court.paddle - FRONTON.grid.y - FRONTON.grid.h * 4)) / (FRONTON.ball.max * FRONTON.smash.speed) + (WALLS.length - 1) * FRONTON.rest;
