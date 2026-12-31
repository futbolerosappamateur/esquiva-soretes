/** Los números de los colados del cumple. Los tiempos van en segundos. */
export const JUEGO = {
  /** Las cajas de regalo: tres filas de tres. */
  cajas: 9,
  /** Lo que se sacude la caja antes de abrirse, lo que tarda en asomar y en irse, y lo que queda ahí el que recibió un golpe. */
  aviso: 0.3,
  sube: 0.14,
  baja: 0.2,
  golpeado: 0.34,
  /** Lo que tarda el martillo en estar listo, y si le pegó a una caja sin nadie. */
  martillo: 0.15,
  alAire: 0.42,
  /** Al que le vuelan el bonete, le queda al menos esto para el segundo golpe. */
  sinBonete: 0.75,
  /** Antes de esta parte de su tiempo, el golpe es rápido. */
  rapido: 0.45,
  /** El dorado se queda menos. */
  oro: 0.72,
  porciones: 8,
  /** Lo que repone la abuela entre ronda y ronda (sin pasarse de la torta entera). */
  repone: 2,
  /** Porciones perdidas en todo el cumple, como mucho, para tres y dos estrellas. */
  stars: { three: 1, two: 5 },
  rondas: [
    { name: 'LLEGAN LOS INVITADOS', cada: 1.15, queda: 2.4, vienen: { sorete: 10, bonete: 2, oro: 4, amigo: 2 } },
    { name: 'LA HORA DE LOS JUEGOS', cada: 1, queda: 2.15, vienen: { sorete: 14, bonete: 4, oro: 4, amigo: 4 } },
    { name: '¡CORTAN LA TORTA!', cada: 0.88, queda: 2, vienen: { sorete: 18, bonete: 7, oro: 4, amigo: 6 } },
  ],
  rest: 2.6,
  score: { golpe: 10, oro: 15, rapido: 5, porcion: 25 },
} as const;

export type Quien = 'sorete' | 'bonete' | 'oro' | 'nena' | 'gato';

const suma = (f: (v: (typeof JUEGO.rondas)[number]['vienen']) => number) => JUEGO.rondas.reduce((n, r) => n + f(r.vienen), 0);
export const MAX_COINS = suma((v) => v.oro);
const { golpe, oro, rapido, porcion } = JUEGO.score;
export const MAX_POINTS = suma((v) => (v.sorete + v.bonete * 2) * golpe + v.oro * oro + (v.sorete + v.bonete + v.oro) * rapido) + JUEGO.porciones * porcion;
/** Lo menos que se tarda: van saliendo a su ritmo, por rápido que uno pegue. */
export const MIN_TIME = JUEGO.rondas.reduce((n, { cada, vienen }) => n + (vienen.sorete + vienen.bonete + vienen.oro + vienen.amigo - 1) * cada, 0) + (JUEGO.rondas.length - 1) * JUEGO.rest;
