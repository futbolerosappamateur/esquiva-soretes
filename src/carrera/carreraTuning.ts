/**
 * El nivel de la carrera (?prueba=carrera): todo lo ajustable. Las distancias
 * van en unidades del juego (a la altura del auto, una es una de la pantalla),
 * los tiempos en segundos y las velocidades en unidades por segundo. `x` va de
 * -1 a 1: de un piano al otro.
 */
export const CARRERA = {
  laps: 3,
  /** Medio ancho de la pista, y el largo de cada tramito con que se dibuja y se dobla. */
  half: 190,
  segment: 40,
  speed: 1220,
  accel: 420,
  brake: 900,
  /** De un lado al otro, por segundo, a fondo. */
  steer: 1.75,
  /** Cuánto tira para afuera la curva más cerrada, a fondo. */
  drift: 1.25,
  /** En el pasto: lo más rápido que se puede ir, y cuánto frena. */
  grass: { edge: 1.02, max: 0.42, brake: 1000, limit: 1.75 },
  turbo: {
    /** A esta distancia atrás de otro, y así de alineado, se va en la succión. */
    reach: 430,
    align: 0.27,
    /** Segundos de succión para llenarlo. */
    fill: 2.4,
    /** Con esto ya se puede usar, y lo que dura lleno. */
    min: 0.34,
    time: 2.8,
    boost: 1.3,
    accel: 1100,
    /** Una moneda también carga un poquito. */
    coin: 0.04,
  },
  /** Medio largo y medio ancho de un auto para los toques. */
  car: { long: 62, wide: 0.29 },
  bump: { slow: 0.78, push: 1.08, safe: 0.5 },
  slip: { time: 0.8, control: 0.25, slow: 0.72 },
  spin: { time: 1.15, slow: 0.3, safe: 1.4 },
  cone: { slow: 0.86 },
  rivals: {
    /** De cuánto va el más lento al más rápido (de la velocidad propia). */
    pace: [0.875, 1.005] as [number, number],
    /** Cuánto levantan en la curva más cerrada. */
    lift: 0.14,
    /** El que se escapa afloja, y el que quedó lejos se arrima: siempre hay carrera. */
    far: 2600,
    near: 500,
    ease: 0.94,
    push: 1.06,
    /** Con cuánta anticipación esquivan al que va más lento, y a qué ritmo se corren. */
    look: 330,
    steer: 0.55,
  },
  /** En la grilla: la distancia entre fila y fila. Uno larga último. */
  grid: 105,
  /** Para el puntaje: a este tiempo ya no suma nada. */
  par: 95,
} as const;
