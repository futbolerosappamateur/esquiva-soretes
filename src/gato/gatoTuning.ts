/**
 * El gato de la azotea (?prueba=gato): todo lo ajustable. Las distancias van en
 * unidades del juego, los tiempos en segundos y las velocidades en unidades por
 * segundo. `h` es la altura desde el patio: para arriba.
 */
export const GATO = {
  /** Antes de que se largue la tormenta. */
  time: 90,
  /** A qué altura está la azotea. */
  top: 1350,
  wall: { min: 22, max: 458 },
  body: { half: 7, tall: 40 },
  run: { speed: 128, accel: 13, air: 7 },
  jump: { speed: 335, gravity: 900, fall: 430, late: 0.1, early: 0.14 },
  /** La soga de la ropa rebota sola, más alto que un salto. */
  bounce: 455,
  /** La cornisa floja: cuánto aguanta con alguien encima y cuánto tarda en volver. */
  loose: { hold: 0.8, back: 3 },
  /** El andamio va y viene. */
  swing: { reach: 36, speed: 0.95 },
  /** De un apoyo al otro: cuánto sube y cuánto hueco puede haber de costado. */
  step: { up: [38, 49], gap: 22, bounceUp: [70, 86] },
  half: { balcon: 38, aire: 21, soga: 32, cornisa: 27, andamio: 27 },
  /** Las macetas: avisan y caen. */
  pot: { every: [4.4, 2.6], warn: 1, gravity: 620, half: 10, stun: 0.7, safe: 1.5 },
  coin: { reach: 15 },
  /** Tres estrellas: que sobre este tiempo, y pocos macetazos. */
  stars: { left: 55, hits: 1 },
} as const;
