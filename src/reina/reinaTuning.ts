/**
 * La Paloma Reina (?prueba=reina), la pelea final: todo lo ajustable. Las
 * distancias van en unidades del juego, los tiempos en segundos y las
 * velocidades en unidades por segundo. `y` es la profundidad: más grande, más
 * cerca de quien mira.
 */
export const REINA = {
  field: { minX: 24, maxX: 456, minY: 176, maxY: 258 },
  start: { x: 240, y: 226 },
  run: { speed: 138, accel: 9, depth: 0.76 },
  /** Con las manos vacías, el botón es un pique. */
  sprint: { boost: 1.75, time: 0.3, every: 1.1 },
  lives: 4,
  hurt: { stun: 0.45, safe: 1.7 },
  /** Cuántos bombuchazos aguanta: cada tercio se enoja más. */
  hp: 15,
  /** Las bombuchas: cuántas hay en el piso, cuántas se llevan y cuánto tardan en llegar a la Reina. */
  balloon: { ground: 3, carry: 2, every: 2.4, reach: 15, flight: 0.55, again: 0.3, wide: 30, first: 1 },
  queen: { minX: 70, maxX: 410, home: 240, speed: [74, 98, 122], flinch: 0.6 },
  /** Lo que tira: cuánto avisa la sombra, cada cuánto, y el charco que deja. */
  bomb: { warn: [1, 0.88, 0.76], every: [0.8, 0.62, 0.5], rx: 19, ry: 12, spread: 34, puddle: 4.5, slow: 0.55 },
  /** Cuántas tira antes de hacer otra cosa. */
  volley: [6, 7, 8],
  /** La pasada al ras: avisa por qué franja, cruza y queda cansada en el piso. */
  swoop: { warn: 1.15, speed: 430, ry: 12, rx: 34, tired: [2.8, 2.3, 1.9] },
  /** La bandada: palomas en fila, con un hueco para pasar. */
  flock: { rows: 5, gap: 1, warn: 1.1, speed: 165, rx: 9, ry: 7 },
  coin: { life: 5, reach: 15 },
  /** El tiempo de referencia: ganar antes suma. */
  par: 120,
  /** Tres estrellas: ganarle en este tiempo, y que la ensucien pocas veces. */
  stars: { time: 60, hits: 1 },
} as const;
