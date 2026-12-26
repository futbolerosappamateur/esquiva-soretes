/**
 * El picado (?prueba=picado): todo lo ajustable. Las distancias van en unidades
 * del juego, los tiempos en segundos y las velocidades en unidades por segundo.
 * `y` es la profundidad: más grande, más cerca de quien mira.
 */
export const PICADO = {
  /** Hasta dónde se puede ir: la calle y las dos veredas. */
  field: { minX: 26, maxX: 690, minY: 148, maxY: 318 },
  /** Los cordones: entre uno y otro, la calle. */
  street: { top: 178, bottom: 300 },
  /** El arco: dos mochilas en el piso. */
  goal: { x: 640, y: 239, half: 29 },
  goals: 5,
  time: 90,
  start: { x: 120, y: 239 },
  run: { speed: 142, ball: 120, accel: 8, depth: 0.78 },
  /** Sin la pelota, el botón es un pique. */
  sprint: { boost: 1.65, time: 0.35, every: 1.3 },
  /** La pelota va un poco adelante del pie. */
  ball: { lead: 11, reach: 15, drag: 1.05, bounce: 0.6 },
  /** El tiro. Con arriba o abajo entra por ese palo, haciendo comba. */
  shot: { speed: 345, drag: 0.55, corner: 20, curve: 105, slowest: 1.7, again: 0.35 },
  rivals: [{ x: 270, y: 225 }, { x: 400, y: 262 }, { x: 510, y: 216 }],
  rival: { speed: 82, perGoal: 0.06, zone: 138, near: 36, tell: 0.27, lunge: 215, lungeTime: 0.28, down: 1.1, reach: 13, kick: 235 },
  keeper: { x: 628, speed: 57, perGoal: 0.05, range: 24, reach: 9.5, arms: 26 },
  /** Lo que dura la pelota embarrada, y cuánto frena. */
  mud: { time: 5, speed: 0.74, shot: 0.66, drag: 1.9 },
  poops: 7,
  slip: 0.55,
  stun: 0.45,
  car: { first: 7, every: [8, 12] as [number, number], warn: 2.4, speed: 300, y: 239, rx: 40, ry: 21, hurt: 1.6 },
  /** Lo que tarda un vecino en devolver la pelota. */
  newBall: 1.5,
  party: 1.5,
  coins: 14,
  /** Tres estrellas: ganar con este resto, y sin sustos con los autos. */
  stars: { spare: 30, scares: 0 },
} as const;
