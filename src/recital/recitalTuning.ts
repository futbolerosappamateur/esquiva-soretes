/** Las pilas de cajas que tapan el escenario: c, una caja de cartón; B, un baúl (dos golpes); o, un bombo que no se rompe. */
export const PILAS: readonly (readonly string[])[] = [
  [
    'ccccccccc',
    '.ccccccc.',
    '..ccccc..',
  ],
  [
    'cc.ccc.cc',
    'cBc.c.cBc',
    '.c.BBB.c.',
    'o..ccc..o',
  ],
  [
    'BcBcBcBcB',
    'c.c.c.c.c',
    '.co.B.oc.',
    'cc..c..cc',
  ],
];
export const COLUMNAS = 9;

/** Los números de «La prueba de sonido». */
export const RECITAL = {
  vidas: 4,
  /** La cancha: las torres de parlantes a los costados, el techo y el borde del escenario. */
  izquierda: 78,
  derecha: 402,
  techo: 28,
  fondo: 272,
  /** Las cajas: dónde empieza la pila y cuánto mide cada una. */
  arriba: 46,
  ancho: 36,
  alto: 17,
  /** La guitarra: a qué altura va, media medida, y qué tan rápido la llevan las teclas. */
  guitarra: 242,
  media: 35,
  tecla: 350,
  mano: 900,
  /** Resbalosa por un sorete: cuánto se achica y cuánto dura. */
  chica: 0.66,
  resbala: 6,
  /** La púa: su tamaño, lo rápido que arranca, lo que gana por golpe de guitarra y el tope. */
  pua: 4,
  arranca: 185,
  gana: 2,
  tope: 240,
  /** Lo más que se abre al rebotar en la punta de la guitarra (en radianes, desde la vertical). */
  abre: 1.02,
  /** Lo que espera la púa pegada a la guitarra antes de salir sola. */
  espera: 4,
  /** Lo que cae de las cajas, por pila. */
  monedas: 4,
  soretes: [2, 3, 4],
  ecos: 2,
  cae: 62,
  /** Hasta cuántas púas a la vez. */
  puas: 3,
  /** Si en este tiempo no se rompe nada, el público grita y se cae una caja sola. */
  aburre: 6,
  descanso: 2.4,
  score: { win: 300, caja: 5, moneda: 10, vida: 100 },
} as const;

const cuenta = (c: string) => PILAS.reduce((n, p) => n + [...p.join('')].filter((x) => x === c).length, 0);
export const CAJAS = cuenta('c') + cuenta('B');
export const MAX_COINS = RECITAL.monedas * PILAS.length;
export const MAX_POINTS = RECITAL.score.win + CAJAS * RECITAL.score.caja + MAX_COINS * RECITAL.score.moneda + RECITAL.vidas * RECITAL.score.vida;
/** Lo menos que se puede tardar: con todas las púas encerradas entre las cajas, más los descansos. */
export const MIN_TIME = ((CAJAS + cuenta('B')) * 4) / RECITAL.tope / RECITAL.puas + (PILAS.length - 1) * RECITAL.descanso;
