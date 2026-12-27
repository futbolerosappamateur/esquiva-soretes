/** Los números del puesto de tortillas (segundos; la cocción, en "puntos": 1 es que ya está). */
export const TORTILLAS = {
  /** Lo que calienta cada lugar de la parrilla: en el medio hay más brasas. */
  heat: [0.85, 1, 1.2, 1, 0.85],
  /** Lo que tarda cada lado en un lugar común. */
  side: 3.4,
  /** Hasta acá no pasa nada si se toca de nuevo: es un toque de más. */
  settle: 0.3,
  /** Justo a punto hasta acá; después sirve igual, pero ya no está perfecta. */
  perfect: 1.45,
  burnt: 2.3,
  tray: 3,
  /** Cuántos esperan a la vez. */
  places: 3,
  /** Un toque corre un lugar; si se deja apretado, sigue de largo. */
  slide: { wait: 0.24, every: 0.12 },
  /** Cada tren: cuántos pasajeros vienen, cada cuánto, lo que esperan, los que piden dos y los que la quieren con queso. */
  trains: [
    { people: 5, first: 1, gap: 6.6, patience: 34, double: 0.2, cheese: 0 },
    { people: 7, first: 0.6, gap: 5.8, patience: 32, double: 0.3, cheese: 0.35 },
    { people: 8, first: 0.6, gap: 5.2, patience: 30, double: 0.4, cheese: 0.45 },
  ],
  /** El tren se va y llega el otro. */
  leave: 3.4,
  lives: 3,
  score: { win: 600, tortilla: 20, perfect: 15, person: 50, life: 150 },
  /** Con cuántos que se fueron sin comer y cuántas arruinadas, como mucho, hay tres y dos estrellas. */
  stars: { three: { lost: 0, spoiled: 1 }, two: { lost: 1, spoiled: 5 } },
} as const;

export const PEOPLE = TORTILLAS.trains.reduce((n, t) => n + t.people, 0);
/** Uno por pasajero, y otro si se fue contento. */
export const MAX_COINS = PEOPLE * 2;
/** Cada uno pide dos, como mucho. */
export const MAX_TORTILLAS = PEOPLE * 2;
/** Lo menos que se puede tardar: el último pasajero llega recién ahí. */
export const MIN_TIME = TORTILLAS.trains.reduce((t, w) => t + w.first + (w.people - 1) * w.gap, 0) + (TORTILLAS.trains.length - 1) * TORTILLAS.leave;
