/** Los números de la estatua viviente (medidas en unidades del juego y segundos). */
export const ESTATUA = {
  /** Lugares donde pararse en el pedestal, y lo que hay entre uno y otro. */
  spots: 3,
  apart: 42,
  /** Un paso, y cada cuánto se repite con la tecla apretada. */
  step: 0.17,
  repeat: 0.3,
  /** Veces que mira el público. */
  rounds: 14,
  /** Lo que dura cada mirada y cada descuido, en la primera ronda y en la última. */
  look: [1.7, 2.2],
  away: [2, 1.3],
  /** Lo que se avisa antes de mirar, y lo que se perdona si ya miraron. */
  warn: 0.45,
  grace: 0.12,
  lives: 4,
  pigeon: {
    /** Aparecen apenas se distraen; el sorete cae con el público mirando, no antes de esto y no después de lo otro. */
    show: 0.12,
    first: 0.3,
    before: 0.45,
    fall: 0.34,
    /** Desde esta ronda pueden ser dos, y desde la otra siempre. */
    maybeTwo: 4,
    two: 9,
    /** Desde esta ronda alguna se arrepiente y cambia de lugar en medio del descuido. */
    feint: { from: 6, chance: 0.5, at: 0.4 },
    aimed: 0.8,
  },
  /** Quien se acerca a dejar una moneda: en cuántas rondas, y cuánto hay para agradecer. */
  gift: { count: 7, window: 0.8, at: [0.25, 0.5], from: 1 },
  bow: 0.5,
  /** Aplausos para dos y tres estrellas (uno por mirada quieta y limpia, y uno por agradecer). */
  stars: [15, 20],
  points: { win: 500, clap: 100, thanks: 150, life: 200 },
} as const;
export const MAX_CLAPS = ESTATUA.rounds + ESTATUA.gift.count;
/** Una moneda por aplauso. */
export const MAX_COINS = MAX_CLAPS;
const lerp = ([a, b]: readonly [number, number] | readonly number[], k: number): number => a + (b - a) * k;
export const lookSecs = (round: number): number => lerp(ESTATUA.look, round / (ESTATUA.rounds - 1));
export const awaySecs = (round: number): number => lerp(ESTATUA.away, round / (ESTATUA.rounds - 1));
/** Lo que dura la función entera. */
export const SHOW = Array.from({ length: ESTATUA.rounds }, (_, i) => lookSecs(i) + awaySecs(i)).reduce((a, b) => a + b, 0);
