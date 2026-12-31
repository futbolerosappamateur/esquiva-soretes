/** Los números de «Los pichones saltarines». Los tiempos van en segundos y las medidas en unidades de pantalla. */
export const PICHONES = {
  /** Dónde caen, siempre: tres lugares marcados en el piso. */
  lugares: [150, 240, 330],
  /** La altura de la cama elástica, del risco de donde saltan y del nido. */
  lona: 208,
  risco: { x: 76, y: 92 },
  nido: { x: 430, y: 108 },
  /** La cama elástica: hasta dónde agarra para cada lado, y desde qué tan cerca del medio el rebote es perfecto. */
  medio: 30,
  perfecto: 10,
  /** Lo más rápido que corren los que la llevan: con las teclas, y atrás del mouse o el dedo. */
  corre: 360,
  sigue: 720,
  /** Entre dónde y dónde se mueve. */
  desde: 124,
  hasta: 356,
  /** Lo que tarda cada salto, y lo alto que es. */
  salto: { pichon: { dura: 1.5, alto: 118 }, gordo: { dura: 1.95, alto: 150 }, rapido: { dura: 1.15, alto: 84 } },
  /** Lo que tarda en caer lo que viene de arriba. */
  cae: 1.7,
  /** Un sorete nunca cae donde hay que estar: ni un rato antes ni un rato después. */
  aire: 0.45,
  vidas: 6,
  rest: 2.4,
  /** Tropiezos en toda la vuelta, como mucho, para tres y dos estrellas. */
  stars: { three: 1, two: 3 },
  score: { llega: 20, perfecto: 5, vida: 25 },
} as const;

/** Las tandas: cuántos saltan de cada uno, cuánto pasa como poco entre salto y salto, y lo que sobra para ir de un lugar al otro. */
export const TANDAS = [
  { name: 'EL PRIMER VUELO', pichon: 8, gordo: 0, rapido: 0, soretes: 2, monedas: 3, cada: 1.5, sobra: 0.5 },
  { name: 'HERMANOS Y PRIMOS', pichon: 6, gordo: 2, rapido: 2, soretes: 3, monedas: 3, cada: 1.2, sobra: 0.36 },
  { name: '¡TODA LA BANDADA!', pichon: 6, gordo: 3, rapido: 3, soretes: 5, monedas: 4, cada: 0.9, sobra: 0.26 },
] as const;
export type Tanda = (typeof TANDAS)[number];

export const cuantos = (t: Tanda): number => t.pichon + t.gordo + t.rapido;
export const PICHONES_EN_TOTAL = TANDAS.reduce((n, t) => n + cuantos(t), 0);
export const MAX_COINS = TANDAS.reduce((n, t) => n + t.monedas, 0);
export const MAX_POINTS = PICHONES_EN_TOTAL * (PICHONES.score.llega + PICHONES.lugares.length * PICHONES.score.perfecto) + PICHONES.vidas * PICHONES.score.vida;
/** Lo menos que se tarda: saltan a su ritmo, por bien que uno los ataje. */
export const MIN_TIME = TANDAS.reduce((n, t) => n + (cuantos(t) - 1) * t.cada + 4 * PICHONES.salto.rapido.dura, 0) + (TANDAS.length - 1) * PICHONES.rest;
