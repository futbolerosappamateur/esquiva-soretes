/**
 * Los números del nivel de pintar Caminito. Las medidas son unidades de la
 * pantalla (480 × 270); cada frente ocupa una pantalla.
 */
export const CAMINITO = {
  /** Lo que falta para que llegue el micro de los turistas (s). */
  time: 180,
  /** Dónde se apoyan los pies: la vereda y los dos pisos del andamio. */
  floors: [238, 180, 122],
  /** Las chapas: ocho por fila, tres filas. `half`: desde qué distancia del centro se llega a pintarla. */
  cell: { x0: 16, w: 56, h: 58, cols: 8, half: 18 },
  walk: 104,
  jump: 146,
  gravity: 640,
  /** Lo que tarda en subir un piso, y de cuán lejos se agarra la escalera. */
  climb: { secs: 0.36, reach: 13 },
  /** El rodillo: cuántas chapas pinta cada mojada, cuánto lleva pintar una, y cuándo se seca. */
  roller: { coats: 4, secs: 0.5, dry: 14, reach: 9, dip: 0.14 },
  /** Lo que tarda en secarse una chapa: hasta ahí, una paloma la arruina. */
  fresh: 4.5,
  gap: 32,
  dizzy: 0.9,
  safe: 1.5,
  sorete: 9,
  pigeon: { arrive: 0.7, warn: 1.6, leave: 0.8, scare: 26, fall: 170, y: 58, aim: 0.6 },
  ball: { warn: 1, speed: 112, r: 9 },
  /** Lo que tarda en pasar de un frente al otro (el reloj espera). */
  move: 1.7,
  /** Cada frente: cuántas chapas pide, de cuántos colores, y cada cuánto molestan. */
  fronts: [
    { need: 6, colors: 3, cans: [1, 4, 7], up: [[2, 6], [3, 5]], gaps: [], soretes: 2, pigeon: 9, ball: 0, coins: 3 },
    { need: 8, colors: 4, cans: [1, 3, 5, 7], up: [[2, 6], [1, 5]], gaps: [[1, 3]], soretes: 3, pigeon: 8.5, ball: 10, coins: 4 },
    { need: 8, colors: 4, cans: [1, 3, 5, 7], up: [[2, 6], [1, 7]], gaps: [[1, 4], [2, 3]], soretes: 4, pigeon: 7.5, ball: 8.5, coins: 5 },
  ],
  /** Cuánto tiene que sobrar (s) para la segunda y la tercera estrella. */
  stars: [35, 70],
  points: { arrive: 1000, chapa: 50, second: 20, hit: 60, coin: 25 },
} as const;

export const COLORS = ['rojo', 'amarillo', 'azul', 'verde'] as const;
export type Paint = (typeof COLORS)[number];
/** Los que ya estaban pintados pueden ser de cualquier color. */
export const DONE_COLORS = [...COLORS, 'naranja', 'celeste', 'rosa'] as const;

/** Cada frente (los huecos del andamio van delante de una ventana), de arriba a abajo: o = ventana, D = puerta, . = chapa. */
export const FRONTS: readonly (readonly string[])[] = [
  ['..o..o..', '.o....o.', 'o.D..o..'],
  ['.o..o..o', '...o..o.', '.o..D..o'],
  ['o..o...o', '.o..o...', '..o.D..o'],
];

/** El centro de cada columna, y el borde de cada una (ahí van las escaleras y los tachos). */
export const colX = (col: number): number => CAMINITO.cell.x0 + CAMINITO.cell.w * (col + 0.5);
export const edgeX = (k: number): number => CAMINITO.cell.x0 + CAMINITO.cell.w * k;
export const NEED = CAMINITO.fronts.reduce((n, f) => n + f.need, 0);
/** Las que cuelgan, y una por cada paloma que da el tiempo de espantar. */
export const MAX_COINS = CAMINITO.fronts.reduce((n, f) => n + f.coins, 0) + Math.ceil(CAMINITO.time / CAMINITO.fronts[2].pigeon) + 1;
