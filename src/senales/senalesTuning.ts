/** Los números de la cabina de señales (medidas en unidades del juego y segundos). */
export const SENALES = {
  /** Los trenes que hay que mandar a su andén, y los errores que se bancan. */
  trains: 24,
  lives: 3,
  /** Por dónde entran, los tres cambios y dónde se frena en cada andén. */
  entry: { x: -14, y: 132 },
  switches: [{ x: 150, y: 132 }, { x: 258, y: 86 }, { x: 258, y: 186 }],
  stops: [{ x: 402, y: 60 }, { x: 402, y: 110 }, { x: 402, y: 162 }, { x: 402, y: 212 }],
  /** Lo que ocupa el cambio: mientras haya un tren encima, no se mueve. */
  points: { before: 5, after: 5 },
  /** Lo que tarda en volver a entrar otro tren, del primero al último. */
  every: [3.4, 1.6],
  /** Lo mínimo entre la cola de uno y la trompa del que sigue, en cualquier punto (s). */
  gap: 0.55,
  /** Cada tipo de tren: lo rápido que va, los coches y desde cuál aparece. */
  kinds: {
    comun: { speed: [74, 100], cars: 3, coins: 1 },
    expreso: { speed: [112, 124], cars: 2, coins: 2 },
    carguero: { speed: [58, 66], cars: 5, coins: 1 },
  },
  car: 22,
  /** Cuántos hay de los especiales, y desde cuál. */
  express: { count: 4, from: 5 },
  freight: { count: 3, from: 4 },
  /** Las palomas se posan en un cambio y lo traban: el primer toque las espanta. */
  pigeon: { from: 8, every: [6, 10], stay: 7, fly: 0.7 },
  score: { win: 1000, train: 40, life: 200 },
  /** Con cuántos errores como mucho hay tres y dos estrellas. */
  stars: { three: 0, two: 1 },
} as const;

export type Kind = keyof typeof SENALES.kinds;
export const MAX_COINS = SENALES.trains + SENALES.express.count;
/** Cuánto espera el tren `i` después del anterior, si nada lo demora. */
export const waitFor = (i: number): number => SENALES.every[0] + (SENALES.every[1] - SENALES.every[0]) * (i / (SENALES.trains - 1));
/** Lo menos que puede durar la guardia entera (sin contar el viaje del último). */
export const MIN_TIME = Array.from({ length: SENALES.trains - 1 }, (_, i) => waitFor(i + 1)).reduce((a, b) => a + b, 0);
