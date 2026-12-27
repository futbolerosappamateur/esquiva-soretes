/**
 * Los números del último subte (medidas en unidades y segundos). Hay dos
 * maneras de medir: sobre el tren (`x`, desde la cola) y sobre la vía. Lo que
 * cuelga del túnel está quieto en la vía, así que sobre el tren viene de
 * frente a la velocidad que lleva.
 */
export const SUBTE = {
  /** Cuánto falta para la terminal. */
  time: 80,
  speed: [140, 190],
  cars: { count: 12, length: 260, gap: 26 },
  start: 40,
  /** La tapa del techo de la cabina, desde el comienzo del último vagón. */
  hatch: 150,
  run: 80,
  crawl: 34,
  jump: { speed: 235, gravity: 760 },
  /** Alto de pie y agachado, y medio ancho. */
  body: { tall: 33, low: 16, half: 5 },
  /** Lo que viene de frente: `from` y `to`, desde y hasta qué altura del techo ocupa. */
  hazards: {
    viga: { length: 16, from: 22, to: 200 },
    techo: { length: 130, from: 22, to: 200 },
    valla: { length: 12, from: 0, to: 13 },
  },
  /** Cada cuánto aparece algo, y las estaciones, donde no cuelga nada. */
  every: [1.7, 2.6],
  stations: { first: 2300, every: 3300, length: 960, count: 4 },
  /** Las curvas: avisan, y después tiran para atrás a quien no va agachado. */
  curves: { at: [11, 25, 39, 53, 67], jitter: 2, warn: 1.2, time: 1.2, push: 115 },
  hit: { stun: 0.55, back: 46, safe: 1.1 },
  slip: { stun: 0.7, half: 6, clear: 5 },
  /** Lo que tarda en volver a subir quien se cae entre dos vagones. */
  fall: 1.4,
  coins: 3,
  points: { arrive: 1000, second: 50 },
  /** Segundos de sobra para la segunda y la tercera estrella. */
  stars: { two: 11, three: 22 },
} as const;

const { cars, hatch } = SUBTE;
export const PITCH = cars.length + cars.gap;
export const GOAL = (cars.count - 1) * PITCH + hatch;
export const MAX_COINS = (cars.count - 2) * SUBTE.coins;
