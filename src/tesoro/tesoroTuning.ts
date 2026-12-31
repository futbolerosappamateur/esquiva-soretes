/** Los números del tesoro del baldío. Los tiempos van en segundos. */

export const JUEGO = {
  /** Los pozos: el tamaño del terreno, los soretes enterrados y el tiempo. */
  terrenos: [
    { name: 'LA ISLITA', cols: 8, rows: 6, soretes: 7, time: 80 },
    { name: 'LA BAHÍA', cols: 10, rows: 6, soretes: 10, time: 110 },
    { name: 'LA CALAVERA', cols: 12, rows: 7, soretes: 15, time: 160 },
  ],
  rest: 2.4,
  /** Lo que se tarda en dar una palada. */
  palada: 0.14,
  /** Al cuarto sorete desenterrado, se terminó la expedición. */
  aguante: 4,
  /** Soretes desenterrados, como mucho, para tres y dos estrellas. */
  stars: { three: 0, two: 1 },
  /** Las monedas enterradas en cada terreno. */
  coins: 4,
  /** Las veces que el loro sopla un lugar, por terreno. */
  loro: 1,
  score: { limpia: 5, coin: 10, entero: 50 },
} as const;

export const MAX_COINS = JUEGO.terrenos.length * JUEGO.coins;
const LIMPIAS = JUEGO.terrenos.reduce((n, t) => n + t.cols * t.rows - t.soretes, 0);
export const MAX_POINTS = LIMPIAS * JUEGO.score.limpia + MAX_COINS * JUEGO.score.coin + JUEGO.aguante * JUEGO.score.entero;
/** Lo menos que se tarda: los descansos entre terrenos y un puñado de paladas. */
export const MIN_TIME = (JUEGO.terrenos.length - 1) * JUEGO.rest + JUEGO.terrenos.length * 4 * JUEGO.palada;
