export interface Cantero {
  ancho: number;
  alto: number;
  /** Hasta qué planta hay que llegar (el número en PLANTAS). */
  meta: number;
  /** Los movimientos que alcanza a regar cada regadera. */
  agua: number;
  /** Cada cuántos movimientos cae un sorete (0: nunca), y cuántos caen en total. */
  cada: number;
  soretes: number;
}

/** De la semilla al girasol: dos iguales hacen una de la que sigue. */
export const PLANTAS = ['SEMILLA', 'BROTE', 'PIMPOLLO', 'MARGARITA', 'TULIPÁN', 'ROSA', 'GIRASOL'] as const;

/** Los números de «El cantero mágico». */
export const CANTERO = {
  vidas: 3,
  /** Lo que tarda todo en deslizarse. */
  mueve: 0.13,
  /** El descanso con la flor abierta, antes del cantero que sigue. */
  fin: 2,
  /** De cada diez plantas nuevas, cuántas vienen ya brotadas. */
  brotada: 0.1,
  score: { win: 300, cantero: 100, vida: 100, abono: 10 },
} as const;

export const CANTEROS: readonly Cantero[] = [
  { ancho: 4, alto: 4, meta: 4, agua: 24, cada: 0, soretes: 0 },
  { ancho: 4, alto: 4, meta: 5, agua: 42, cada: 9, soretes: 3 },
  { ancho: 4, alto: 3, meta: 5, agua: 46, cada: 11, soretes: 3 },
  { ancho: 4, alto: 4, meta: 6, agua: 84, cada: 12, soretes: 5 },
];

export const MAX_COINS = CANTEROS.reduce((n, c) => n + c.soretes, 0);
export const MAX_POINTS = CANTERO.score.win + CANTEROS.length * CANTERO.score.cantero + CANTERO.vidas * CANTERO.score.vida + MAX_COINS * CANTERO.score.abono;
/** Lo menos que se puede tardar: con todas las plantas ya brotadas y sin parar un segundo. */
export const MIN_TIME = CANTEROS.reduce((t, c) => t + (2 ** (c.meta - 1) - 2) * CANTERO.mueve, 0) + (CANTEROS.length - 1) * CANTERO.fin;
