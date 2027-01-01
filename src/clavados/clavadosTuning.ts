export interface Salto {
  /** Lo alto que está el trampolín sobre el agua. */
  alto: number;
  /** Las vueltas que hay que dar antes de la media que deja de cabeza. */
  vueltas: number;
  /** Los soretes que pasean flotando, y qué tan rápido. */
  soretes: number;
  ritmo: number;
}

/** Los números de «Los clavados de la abuela». */
export const CLAVADOS = {
  vidas: 3,
  /** La gravedad y el envión del trampolín. */
  g: 130,
  envion: 85,
  /** Del centro del cuerpo a los pies parada, y a las manos cuando entra al agua. */
  pies: 26,
  manos: 24,
  /** Vueltas por segundo: estirada y hecha bolita. */
  lento: 0.16,
  rapido: 1.35,
  /** Qué tan rápido pasa de una a la otra. */
  cambio: 14,
  /** Apenas salta todavía no se puede hacer bolita. */
  despegue: 0.14,
  /** Cuánto se puede errar la entrada, en vueltas: perfecta, y todavía de cabeza. */
  perfecta: 0.07,
  buena: 0.17,
  /** Dónde salta y dónde cae. */
  salida: 142,
  caida: 262,
  /** Lo que se hamacan los soretes alrededor de donde cae, y a cuánto la tocan. */
  paseo: 84,
  toca: 27,
  /** Lo que se puede esperar arriba antes del silbato. */
  espera: 12,
  /** Entre un salto y el otro. */
  descanso: 1.9,
  score: { win: 300, salto: 50, vida: 100, perfecta: 10, yapa: 15 },
} as const;

export const SALTOS: readonly Salto[] = [
  { alto: 80, vueltas: 0, soretes: 0, ritmo: 0 },
  { alto: 90, vueltas: 1, soretes: 0, ritmo: 0 },
  { alto: 100, vueltas: 1, soretes: 1, ritmo: 1.1 },
  { alto: 110, vueltas: 1, soretes: 1, ritmo: 1.5 },
  { alto: 130, vueltas: 2, soretes: 0, ritmo: 0 },
  { alto: 130, vueltas: 1, soretes: 2, ritmo: 1.2 },
  { alto: 145, vueltas: 2, soretes: 1, ritmo: 1.5 },
  { alto: 150, vueltas: 2, soretes: 2, ritmo: 1.4 },
];

/** Lo que tarda en llegar al agua. */
export const vuelo = (alto: number): number => {
  const { g, envion, pies, manos } = CLAVADOS;
  return (envion + Math.sqrt(envion * envion + 2 * g * (alto + pies - manos))) / g;
};

export const MAX_COINS = SALTOS.length;
export const MAX_POINTS = CLAVADOS.score.win + SALTOS.length * (CLAVADOS.score.salto + CLAVADOS.score.perfecta + CLAVADOS.score.yapa) + CLAVADOS.vidas * CLAVADOS.score.vida;
/** Lo menos que se puede tardar: saltando siempre en el acto y sin fallar. */
export const MIN_TIME = SALTOS.reduce((t, s) => t + vuelo(s.alto), 0) + (SALTOS.length - 1) * CLAVADOS.descanso;
