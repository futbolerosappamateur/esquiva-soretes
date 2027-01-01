/** Lo que puede haber adentro de una taza. */
export type Adentro = 'chico' | 'sorete' | 'moneda' | 'nada';

export interface Ronda {
  /** Cuántas tazas giran, cuántos chicos hay que encontrar y cuántos soretes se subieron. Siempre hay una moneda. */
  tazas: number;
  chicos: number;
  soretes: number;
  /** Cuántos pases tiene la mezcla, y cuánto dura cada uno (en segundos). */
  pases: number;
  paso: number;
  /** Con qué frecuencia cambian dos pares a la vez, y con cuál gira toda la plataforma. */
  doble: number;
  giro: number;
}

/** Los números de «Las tazas locas». Los tiempos van en segundos y las medidas en unidades de pantalla. */
export const TAZAS = {
  /** La plataforma, vista un poco de arriba. */
  centro: { x: 240, y: 182 },
  radio: { x: 150, y: 52 },
  /** Lo que se ven destapadas, lo que tarda en bajar la tapa y el descanso entre pase y pase. */
  muestra: 2.1,
  tapa: 0.5,
  respiro: 0.07,
  /** Lo que se queda todo destapado al final de la ronda. */
  fin: 1.9,
  vidas: 3,
  score: { win: 300, ronda: 100, vida: 100 },
} as const;

export const RONDAS: readonly Ronda[] = [
  { tazas: 3, chicos: 1, soretes: 0, pases: 4, paso: 0.72, doble: 0, giro: 0 },
  { tazas: 3, chicos: 1, soretes: 1, pases: 6, paso: 0.6, doble: 0, giro: 0 },
  { tazas: 4, chicos: 1, soretes: 1, pases: 7, paso: 0.56, doble: 0, giro: 0.2 },
  { tazas: 4, chicos: 2, soretes: 1, pases: 6, paso: 0.62, doble: 0, giro: 0.2 },
  { tazas: 5, chicos: 1, soretes: 1, pases: 9, paso: 0.48, doble: 0.25, giro: 0.15 },
  { tazas: 5, chicos: 2, soretes: 1, pases: 8, paso: 0.56, doble: 0.2, giro: 0.2 },
  { tazas: 6, chicos: 2, soretes: 2, pases: 9, paso: 0.52, doble: 0.3, giro: 0.2 },
  { tazas: 6, chicos: 2, soretes: 2, pases: 11, paso: 0.46, doble: 0.4, giro: 0.2 },
];

export const MAX_COINS = RONDAS.length;
export const MAX_POINTS = TAZAS.score.win + RONDAS.length * TAZAS.score.ronda + TAZAS.vidas * TAZAS.score.vida;
/** Lo menos que se puede tardar: lo que dura cada mezcla, elegir en el momento y los descansos. */
export const MIN_TIME = RONDAS.reduce((n, r) => n + TAZAS.muestra + TAZAS.tapa + r.pases * (r.paso + TAZAS.respiro), 0) + (RONDAS.length - 1) * TAZAS.fin;
