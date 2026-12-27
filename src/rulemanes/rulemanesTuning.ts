/** Los números de la carrera de carritos de rulemanes (medidas en unidades y segundos). */
export const RULE = {
  length: 7000,
  start: 60,
  /** Las lomas: cada cuánto cambia de subida a bajada, cuánto suben y cuánto baja la barranca entera. */
  hills: { half: [140, 210], high: [30, 48], drop: 0.03, flat: 190 },
  gravity: 300,
  /** Haciendo peso, la gravedad se multiplica. */
  weight: 3,
  /** Soltar después de hacer peso (al menos ese rato) lo hace saltar. */
  hop: { charge: 0.12, up: 92 },
  drag: 0.14,
  /** Lo menos (empujando con los pies) y lo más que anda. */
  speed: { min: 62, max: 380, push: 110 },
  /** El golpe de caer mal, y cuándo un vuelo cuenta como perfecto. */
  landing: { hard: 130, soft: 75, air: 0.32, boost: 22, forgive: 0.6 },
  /** Un sorete en la rueda: queda a esta parte de la velocidad y por un rato rueda pesado. */
  poop: { every: [2, 4], keep: 0.4, sticky: 1.4, stickyDrag: 1.1, at: [42, 68], reach: 7, high: 7 },
  coins: 24,
  /** Cuándo llega cada rival, del más rápido al más lento. */
  rivals: [42, 48, 56],
  points: { arrive: 1000, second: 60 },
} as const;
