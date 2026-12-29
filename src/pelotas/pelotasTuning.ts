/** Los números del árbol de las pelotas. Las distancias van en unidades del juego y los tiempos en segundos. */

/** Las pelotas perdidas del parque. Cada una se distingue por el dibujo, no sólo por el color. */
export const KINDS = ['futbol', 'basquet', 'tenis', 'playa', 'goma', 'estrella'] as const;
/** Lo que ocupa un lugar de la copa y no es una pelota. */
export const POOP = -1;

/** Los tres árboles: filas que arrancan llenas, cuántas clases, soretes y lo rápido que se dobla la rama. */
export const TREES = [
  { rows: 5, kinds: 4, poops: 3, sink: 0.75, pigeon: 0 },
  { rows: 6, kinds: 5, poops: 5, sink: 0.85, pigeon: 9 },
  { rows: 6, kinds: 6, poops: 7, sink: 0.95, pigeon: 6.5 },
] as const;

export const PELOTAS = {
  /** La copa: columnas de las filas pares (las impares tienen una menos), radio y alto de fila. */
  cols: 13,
  r: 12,
  rowH: 20.6,
  left: 84,
  top: 30,
  /** Si una pelota de la copa llega acá, se rompió la rama. */
  limit: 212,
  /** Desde dónde se tira, lo rápido que va y lo más de costado que se puede apuntar (radianes desde arriba). */
  from: { x: 240, y: 246 },
  speed: 560,
  maxAngle: 1.36,
  /** Lo rápido que gira la puntería con las flechas. */
  turn: 1.5,
  /** A qué distancia se engancha, en radios. */
  touch: 1.74,
  match: 3,
  /** Cada cosa que cae aliviana la rama y la levanta esto. */
  lift: 1,
  /** Con esta cantidad de pelotas o menos, las últimas caen solas. */
  last: 3,
  /** Cada cuánto toca una pelota que sirve ahí mismo (el resto, cualquiera de las que quedan). */
  kind: 0.7,
  /** Lo que se parecen las vecinas al armar la copa. */
  clump: 0.55,
  pigeon: { y: 186, speed: 74, r: 9 },
  coins: 7,
  rest: 2.4,
  /** Los segundos en total para dos y tres estrellas. */
  stars: { two: 150, three: 95 },
  score: { win: 400, ball: 8, hang: 12, poop: 25, coin: 10 },
} as const;
export const MAX_COINS = TREES.length * PELOTAS.coins;
/** Lugares que tiene una copa de `rows` filas. */
export const cellsIn = (rows: number): number => rows * PELOTAS.cols - Math.floor(rows / 2);
/** Lo menos que se puede tardar: los descansos y un tiro por árbol. */
export const MIN_TIME = (TREES.length - 1) * PELOTAS.rest + TREES.length * 0.05;
/** Los puntos más altos: todas las pelotas del comienzo caídas de colgadas. Las que tira quien juega no suman. */
export const MAX_POINTS = PELOTAS.score.win + MAX_COINS * PELOTAS.score.coin + TREES.reduce((a, t) => a + cellsIn(t.rows) * PELOTAS.score.hang + t.poops * PELOTAS.score.poop, 0);
