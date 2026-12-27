/**
 * Los números de la exposición canina (medidas en unidades y segundos). Son
 * tres vueltas a la misma pista: el caniche va adelante, atado a la correa, y
 * al final de cada vuelta los jueces piden poses.
 */
export const EXPO = {
  /** Una vuelta: justo lo que miden las casas de la escena (ver EXPO_HOUSES). */
  lap: 2258,
  start: 100,
  /** Dónde frena quien presenta, frente a la mesa de los jueces. */
  stop: 2045,
  /** Cada vuelta, más rápido. */
  speed: [104, 118, 132],
  /** La alfombra, para las patas del caniche; quien lo lleva corre un poco más acá. */
  lane: { min: 166, max: 232, spots: [178, 199, 220], kid: 14 },
  /** Cuánto se adelanta el perro y cuánto tarda en seguir la mano. */
  leash: { lead: 38, follow: 7 },
  hand: 96,
  jump: { time: 0.62, high: 26 },
  /** Lo que aparece en cada vuelta: diez pruebas, mezcladas. */
  laps: [
    { valla: 4, aro: 1, charco: 2, gato: 2, sorete: 1 },
    { valla: 3, aro: 2, charco: 2, gato: 2, sorete: 1 },
    { valla: 3, aro: 3, charco: 1, gato: 2, sorete: 1 },
  ],
  first: 330,
  gap: 168,
  jitter: 10,
  coins: 4,
  valla: { clear: 11 },
  aro: { clear: 8, side: 11 },
  /** Hasta cuánto del medio del salto cuenta como perfecto (de 0 a 0,5). */
  perfect: 0.17,
  charco: { x: 13, y: 9 },
  sorete: { x: 8, y: 9 },
  /** Desde dónde tienta, con qué fuerza tira y cuándo ya no lo para nadie. */
  gato: { far: 100, past: 12, near: 34, pull: 64, edge: 8 },
  stun: { valla: 0.35, charco: 0.3, gato: 1.3, sorete: 0.8 },
  /** Las poses de cada vuelta, cuánto se muestra cada una y cuánto se espera la respuesta. */
  poses: [3, 4, 5],
  show: 0.8,
  answer: 2.6,
  bow: 1.1,
  /** Lo que baja la nota de conducta. */
  faults: { charco: 1, gato: 2, sorete: 2 },
  /** Sobre 30 (tres notas de 10): aprobar, y la segunda y la tercera estrella. */
  notes: { pass: 16, two: 22, three: 27 },
  points: { arrive: 1000, note: 100 },
} as const;

/** Las casas de una vuelta, de izquierda a derecha: la embajada queda detrás de los jueces. */
export const EXPO_HOUSES = ['feria-artesanos', 'plaza-gomero', 'gran-hotel', 'joyeria', 'palacio-alvear', 'spa-canino', 'museo', 'galeria-arte', 'bomboneria', 'embajada-canina'] as const;
