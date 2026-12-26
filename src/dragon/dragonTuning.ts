/**
 * La danza del dragón (?prueba=dragon): todo lo ajustable. Las distancias van
 * en unidades del juego, los tiempos en segundos y las velocidades en unidades
 * por segundo. `y` es la profundidad: más grande, más cerca de quien mira.
 */
export const DRAGON = {
  /** El recorrido por Arribeños, hasta el portal. */
  length: 7000,
  /** El desfile no para: a cuánto arranca y a cuánto llega. */
  speed: [86, 124] as [number, number],
  /** Lo que se pisa de la calle. */
  street: { minY: 176, maxY: 298 },
  /** La cabeza: cuánto se mueve de costado y en profundidad, y entre qué lugares de la pantalla. */
  head: { vx: 58, vy: 116, minX: 130, maxX: 292, startX: 212 },
  jump: { v: 165, gravity: 560 },
  /** A esta altura ya pasa por arriba de los petardos y de los soretes. */
  clear: 5,
  /** Los que llevan el dragón, contando a quien se maneja: con cuántos sale, el dragón entero y a cuánto van. */
  carriers: { start: 4, max: 8, gap: 25, min: 2 },
  /** Cada cuántas lucecitas se suma alguien, y a cuánto quedan una de otra. */
  lights: { need: 14, every: 38, points: 10 },
  /** La perla va adelante, marcando el camino: a cuánto del borde izquierdo de la pantalla. */
  pearl: 400,
  /** Después de un choque, un ratito sin que pase nada. */
  safe: 1.7,
  /** El camino de la perla: cada cuánto dobla y cuánto se corre como mucho. */
  path: { every: 80, turn: 40, minY: 194, maxY: 284 },
  /** Los buscapiés cruzan por una línea recta, a contramano; se avisan antes. */
  rocket: { speed: 92, ahead: 235, apart: 24 },
  coins: 24,
  /** Dos estrellas: llegar con estos. Tres: con el dragón entero, y con estos choques como mucho. */
  stars: { two: 6, three: 8, hits: 3 },
  points: { arrive: 1000, carrier: 150, hit: 60 },
} as const;

/** Las lucecitas que entran en el recorrido, como mucho. */
export const MAX_LIGHTS = Math.ceil(DRAGON.length / DRAGON.lights.every);
