export type Clase = 'volador' | 'casco' | 'cohete' | 'paloma';
/** Un grupo que entra por la derecha: cuándo, quiénes, cuántos, cada cuánto y cuánto más abajo va cada uno. */
export interface Grupo {
  t: number;
  clase: Clase | 'gato';
  n: number;
  cada?: number;
  baja?: number;
}

/** Las tres tandas antes del Doctor Puaj. */
export const TANDAS: readonly (readonly Grupo[])[] = [
  [
    { t: 0.5, clase: 'volador', n: 5, cada: 0.35 },
    { t: 3.5, clase: 'gato', n: 1 },
    { t: 4, clase: 'volador', n: 5, cada: 0.35, baja: 22 },
    { t: 7.5, clase: 'casco', n: 2, cada: 0.1, baja: 70 },
    { t: 9.5, clase: 'gato', n: 1 },
    { t: 10.5, clase: 'volador', n: 6, cada: 0.28, baja: -20 },
    { t: 13.5, clase: 'paloma', n: 1 },
    { t: 14, clase: 'volador', n: 4, cada: 0.35 },
  ],
  [
    { t: 0.5, clase: 'volador', n: 6, cada: 0.28, baja: 24 },
    { t: 3, clase: 'cohete', n: 2, cada: 0.9, baja: 60 },
    { t: 5, clase: 'gato', n: 1 },
    { t: 5.5, clase: 'paloma', n: 2, cada: 0.2, baja: 90 },
    { t: 8.5, clase: 'casco', n: 3, cada: 0.1, baja: 54 },
    { t: 11, clase: 'cohete', n: 3, cada: 0.7, baja: -50 },
    { t: 12.5, clase: 'gato', n: 1 },
    { t: 13.5, clase: 'volador', n: 7, cada: 0.25, baja: -18 },
  ],
  [
    { t: 0.5, clase: 'casco', n: 3, cada: 0.3, baja: 50 },
    { t: 2.5, clase: 'paloma', n: 2, cada: 0.2, baja: 80 },
    { t: 4.5, clase: 'cohete', n: 3, cada: 0.6, baja: 55 },
    { t: 6, clase: 'gato', n: 1 },
    { t: 7, clase: 'volador', n: 8, cada: 0.22, baja: 20 },
    { t: 9.5, clase: 'cohete', n: 4, cada: 0.5, baja: -45 },
    { t: 11.5, clase: 'gato', n: 1 },
    { t: 12, clase: 'paloma', n: 3, cada: 0.2, baja: 62 },
    { t: 14.5, clase: 'casco', n: 4, cada: 0.1, baja: 46 },
  ],
];

/** Los números de «La supervecina». */
export const SUPERVECINA = {
  vidas: 4,
  supers: 2,
  /** Por dónde puede volar. */
  campo: { x0: 26, x1: 300, y0: 42, y1: 246 },
  /** Lo rápido que va: con las teclas y siguiendo al dedo o al mouse. */
  tecla: 215,
  mano: 520,
  /** Lo que mide para los golpes (el cuerpo, sin la capa) y para rescatar gatos. */
  cuerpo: 7,
  brazos: 20,
  /** Las pompas de jabón: cada cuánto sale una, a qué velocidad y cuánto miden. */
  cada: 0.16,
  pompa: 340,
  radio: 5,
  /** Después de un golpe titila y no le pasa nada. */
  titila: 2,
  /** La pausa entre tandas, y lo que dura cada tanda después del último grupo. */
  descanso: 2,
  cola: 4.5,
  /** Los malos: golpes que aguantan, velocidad y tamaño. */
  malos: {
    volador: { aguanta: 1, v: 105, r: 10 },
    casco: { aguanta: 4, v: 62, r: 12 },
    cohete: { aguanta: 1, v: 300, r: 9 },
    paloma: { aguanta: 3, v: 110, r: 11 },
  },
  /** El cohete se asoma y apunta este rato antes de salir disparado. */
  apunta: 0.9,
  /** La paloma: dónde se queda, cuánto y cada cuánto tira. */
  posta: 404,
  queda: 3.4,
  tira: 1.05,
  bala: 112,
  gato: 52,
  /** El Doctor Puaj, en su inodoro volador. */
  jefe: { aguanta: 84, x: 398, r: 30, sube: 74, ritmo: 0.8, ataca: 2.1, apurado: 1.45, enojo: 0.45 },
  /** Lo que le saca el superestornudo al jefe. */
  estornudo: 10,
  score: { win: 300, malo: 4, gato: 10, vida: 100 },
} as const;

const suma = (f: (g: Grupo) => boolean) => TANDAS.flat().reduce((n, g) => n + (f(g) ? g.n : 0), 0);
export const MAX_COINS = suma((g) => g.clase === 'gato');
export const MALOS = suma((g) => g.clase !== 'gato');
export const duracion = (tanda: number): number => TANDAS[tanda][TANDAS[tanda].length - 1].t + SUPERVECINA.cola;
export const MAX_POINTS = SUPERVECINA.score.win + MALOS * SUPERVECINA.score.malo + MAX_COINS * SUPERVECINA.score.gato + SUPERVECINA.vidas * SUPERVECINA.score.vida;
/** Lo menos que se puede tardar: las tandas enteras y el jefe recibiendo todas las pompas y los estornudos. */
export const MIN_TIME = TANDAS.reduce((t, _, i) => t + duracion(i) + SUPERVECINA.descanso, 0) + (SUPERVECINA.jefe.aguanta - SUPERVECINA.supers * SUPERVECINA.estornudo) * SUPERVECINA.cada;
