export interface Tablero {
  /**
   * El tablero resuelto: cada letra es un cable, con mayúscula en las dos puntas (el aparato y su
   * enchufe), y # un sorete. Todos tienen una sola solución que llena el tablero.
   */
  filas: readonly string[];
  /** Lo que aguanta el fusible, en segundos. */
  tiempo: number;
}

/** Los números de «El enredo de cables». */
export const CABLES = {
  vidas: 3,
  /** El descanso con todo prendido, antes del tablero que sigue. */
  fin: 2,
  /** Terminar con más de esta parte del tiempo vale la moneda. */
  rapido: 0.5,
  score: { win: 300, tablero: 100, vida: 100 },
} as const;

export const TABLEROS: readonly Tablero[] = [
  { filas: ['CBbA', 'cCba', 'bbba', 'BAaa'], tiempo: 36 },
  { filas: ['bbbbB', 'BCaaA', 'ccAdD', 'cDddC', 'ccccc'], tiempo: 50 },
  { filas: ['ADdCc', 'a#dDc', 'aaABc', 'CBbbc', 'ccccc'], tiempo: 54 },
  { filas: ['aaAEee', 'A#BcCe', 'bbbcDe', 'bcccde', 'bCddde', 'bBDEee'], tiempo: 76 },
  { filas: ['Aaaaaa', 'ccCBba', 'CD#Eba', 'ddeeba', 'd#Ebba', 'ddDBAa'], tiempo: 80 },
  { filas: ['aaaaafF', 'aBb#afE', 'aAbaafe', 'cCbA#fe', 'cBbfffe', 'cFffdDe', 'ccCDdEe'], tiempo: 110 },
  { filas: ['dddddDE', 'D#AEeee', 'CaaFfff', 'cAB#Ccf', 'ccbbBcf', 'Gcccccf', 'ggggGFf'], tiempo: 115 },
];

export const MAX_COINS = TABLEROS.length;
export const MAX_POINTS = CABLES.score.win + TABLEROS.length * CABLES.score.tablero + CABLES.vidas * CABLES.score.vida;
/** Lo menos que se puede tardar: un segundo por tablero, arrastrando sin pensar, y los descansos. */
export const MIN_TIME = TABLEROS.length + (TABLEROS.length - 1) * CABLES.fin;
