/** Los números de la pócima de la bruja. Los tiempos van en segundos. */

export const JUEGO = {
  /** Las capas que entran en un frasco. */
  alto: 4,
  /** Las mesadas: cuántas pócimas hay mezcladas, los frascos vacíos y el tiempo. */
  mesadas: [
    { name: 'EL CALDITO', colores: 4, vacios: 2, time: 90 },
    { name: 'EL FILTRO DE AMOR', colores: 5, vacios: 2, time: 130 },
    { name: 'LA GRAN PÓCIMA', colores: 7, vacios: 2, time: 200 },
  ],
  rest: 2.6,
  /** Lo que se tarda en volcar un frasco en otro. */
  volcada: 0.3,
  /** Movidas contra las de la receta, entre todo, para tres y dos estrellas. */
  stars: { three: 1.2, two: 1.6 },
  /** Los frascos vacíos que trae el gato, por mesada. */
  gato: 1,
  /** Los primeros frascos listos de cada mesada traen una moneda. */
  coins: 4,
  score: { frasco: 20, coin: 10, receta: 50 },
} as const;

/** La pócima apestosa: la que tiene un sorete. Está en todas las mesadas. */
export const APESTOSA = 0;

const FRASCOS = JUEGO.mesadas.reduce((n, m) => n + m.colores, 0);
export const MAX_COINS = JUEGO.mesadas.length * JUEGO.coins;
export const MAX_POINTS = FRASCOS * JUEGO.score.frasco + MAX_COINS * JUEGO.score.coin + JUEGO.mesadas.length * JUEGO.score.receta;
/** Lo menos que se tarda: los descansos y una volcada por frasco. */
export const MIN_TIME = (JUEGO.mesadas.length - 1) * JUEGO.rest + (FRASCOS - JUEGO.mesadas.length) * JUEGO.volcada;
