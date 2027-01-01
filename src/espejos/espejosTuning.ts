/** Los números de «El rayo rebotador». Los tiempos van en segundos. */
export const ESPEJOS = {
  /** El piso del taller: columnas y filas de baldosas. */
  cols: 10,
  rows: 7,
  /** Lo que tarda un espejo en girar. */
  giro: 0.16,
  /** Entre una sala y la que sigue, o antes de volver a probar. */
  rest: 2.4,
  /** Los giros que hay de más en cada sala, por encima de los que hacen falta. */
  sobra: 8,
  /** Cuántas veces se puede quedar sin giros en toda la vuelta: a la última, se pierde. */
  vidas: 3,
  ayudas: 3,
  /** Monedas en cada sala: se juntan cuando les pasa el rayo. */
  coins: 2,
  /** Lo que falta para que se ponga el sol. */
  time: 300,
  /** Giros de más en toda la vuelta, como mucho, para tres y dos estrellas. */
  stars: { three: 10, two: 20 },
  score: { win: 300, sala: 100, giro: 5, second: 1 },
} as const;

export interface Sala {
  name: string;
  espejos: number;
  /** De los espejos, cuántos son de vidrio: el rayo sigue de largo y además rebota. */
  vidrios: number;
  soretes: number;
  lamparas: number;
  /** Los giros que hacen falta, por lo menos. */
  giros: number;
}
/** Las salas, de más fácil a más difícil. */
export const SALAS: readonly Sala[] = [
  { name: 'LA VIDRIERA', espejos: 5, vidrios: 0, soretes: 4, lamparas: 2, giros: 2 },
  { name: 'EL PASILLO', espejos: 6, vidrios: 0, soretes: 5, lamparas: 3, giros: 3 },
  { name: 'EL PROBADOR', espejos: 8, vidrios: 1, soretes: 6, lamparas: 3, giros: 4 },
  { name: 'EL DEPÓSITO', espejos: 9, vidrios: 1, soretes: 7, lamparas: 4, giros: 4 },
  { name: 'EL SALÓN DE LOS ESPEJOS', espejos: 11, vidrios: 2, soretes: 7, lamparas: 5, giros: 5 },
];

export const MAX_COINS = SALAS.length * ESPEJOS.coins;
/** Lo menos que se puede tardar: los descansos, y girar de a un espejo. */
export const MIN_TIME = (SALAS.length - 1) * ESPEJOS.rest;
export const MAX_POINTS = ESPEJOS.score.win + SALAS.length * (ESPEJOS.score.sala + ESPEJOS.sobra * ESPEJOS.score.giro);
