/**
 * El nivel del bote (?prueba=bote): todo lo ajustable. Las distancias van en
 * unidades del juego, los tiempos en segundos y las velocidades en unidades por
 * segundo. `y` es la profundidad: más grande, más cerca de quien mira.
 */
export const BOTE = {
  /** Por dónde se puede remar: de una orilla a la otra. */
  river: { minX: 40, maxX: 760, minY: 180, maxY: 282 },
  passengers: 12,
  /** Cuántos esperan a la vez, y cuántos entran en el bote. */
  waiting: 3,
  seats: 3,
  time: 80,
  /** El remo: cuánto empuja y cuánto frena el agua. No hay freno: el bote sigue de largo. */
  row: 172,
  drag: 1.25,
  /** De una orilla a la otra se avanza menos: es la perspectiva. */
  depth: 0.7,
  /** La corriente, en el medio del río (contra las orillas casi no tira). */
  current: 30,
  /** La remada fuerte. */
  stroke: { push: 112, every: 1.1 },
  body: { rx: 27, ry: 6 },
  /** Para subir o bajar gente: cerca del muelle y despacito. */
  dock: { rx: 34, ry: 17, speed: 78, every: 0.42 },
  /** Lo que tarda en aparecer otro que quiera cruzar. */
  next: 1.2,
  bump: { bounce: 0.55, stun: 0.3, safe: 0.7 },
  poop: { time: 0.8, control: 0.25 },
  weeds: 0.42,
  capsize: { down: 1.7, safe: 2.4 },
  ship: { first: 7, every: [6.5, 9.5] as [number, number], speed: [82, 118] as [number, number], warn: 1.7, rx: 50, ry: 11, lanes: [216, 248] as [number, number] },
  float: { camalote: 4, basura: 6, sorete: 5 },
  coins: 16,
  /** Tres estrellas: cruzarlos a todos con este resto, y sin darse vuelta. */
  stars: { spare: 24, capsizes: 0 },
} as const;
