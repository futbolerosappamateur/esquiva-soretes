/** Los números de «El pingüino escapista». Los tiempos van en segundos. */
export const PINGUINO = {
  /** El tablero de hielo: columnas y filas de hexágonos (las filas impares, corridas medio lugar). */
  cols: 11,
  rows: 9,
  /** Lo que tarda el pingüino en dar un paso. */
  paso: 0.28,
  /** Entre una pista y la que sigue, o antes de volver a probar. */
  rest: 2.2,
  /** Cuántas veces se puede escapar en toda la vuelta: a la última, se pierde. */
  escapes: 3,
  /** Cuántas veces dice dónde conviene poner la nieve. */
  ayudas: 3,
  /** Monedas en cada pista: se juntan poniendo nieve encima. */
  coins: 3,
  /** Lo que falta para que se haga de noche. */
  time: 300,
  /** `mound`: lo que resta cada montón de nieve de los puntos de prolijo. */
  score: { win: 300, board: 100, neat: 60, mound: 3, second: 2 },
} as const;

/** Las pistas de hielo, de más fácil a más difícil: cuántos soretes congelados hay (el pingüino no los pisa). */
export const PISTAS: readonly { name: string; soretes: number }[] = [
  { name: 'LA PLAZA ARENALES', soretes: 26 },
  { name: 'EL PATIO', soretes: 22 },
  { name: 'LA CANCHITA', soretes: 19 },
  { name: 'EL LAGO HELADO', soretes: 16 },
];

export const MAX_COINS = PISTAS.length * PINGUINO.coins;
/** Lo menos que se puede tardar: los descansos (hace falta al menos un montón en cada pista). */
export const MIN_TIME = (PISTAS.length - 1) * PINGUINO.rest;
