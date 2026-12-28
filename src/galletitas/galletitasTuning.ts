/** Los números de la fábrica de galletitas (segundos). */
export const GALLETITAS = {
  /** Subir o bajar un piso por la escalera; cruzar de una punta a la otra por la pasarela. */
  climb: 0.26,
  cross: 0.46,
  /** Lo que tarda en pasar una lata a la cinta de arriba (mientras, no camina). */
  lift: 0.16,
  /** Desde acá (0 a 1 de la cinta) ya se la puede agarrar. */
  reach: 0.9,
  /** Lo que aguanta en la punta, tambaleando, antes de caerse. */
  teeter: 2.1,
  /** Cada turno: cuántas latas salen, cada cuánto, lo que tarda cada cinta y las palomas que entran. */
  shifts: [
    { tins: 8, first: 0.8, gap: 4.6, belt: 6.2, pigeons: 0 },
    { tins: 10, first: 0.6, gap: 4.1, belt: 5.8, pigeons: 3 },
    { tins: 12, first: 0.6, gap: 3.7, belt: 5.3, pigeons: 4 },
  ],
  /** Lo que puede correrse la salida de cada una (parte de `gap`). */
  jitter: 0.16,
  /** La paloma: avisa mientras llega volando, y después se queda parada en el medio de la cinta. */
  pigeon: { warn: 1.7, stay: 7, at: 0.52, near: 0.07 },
  /** Se va el camión y llega el otro. */
  leave: 3.2,
  lives: 4,
  score: { win: 600, tin: 40, neat: 20, shoo: 25, life: 150 },
  /** Con cuántas rotas y cuántas sucias, como mucho, hay tres y dos estrellas. */
  stars: { three: { broken: 0, dirty: 1 }, two: { broken: 2, dirty: 4 } },
} as const;

export const FLOORS = 3;
/** Dónde termina cada cinta: 0, a la izquierda; 1, a la derecha. Van en zigzag, de abajo para arriba. */
export const ENDS = [0, 1, 0] as const;

export const TINS = GALLETITAS.shifts.reduce((n, s) => n + s.tins, 0);
export const PIGEONS = GALLETITAS.shifts.reduce((n, s) => n + s.pigeons, 0);
/** Las doradas de cada turno: una por la mitad y la última. */
export const isGolden = (index: number, tins: number): boolean => index === tins - 1 || index === Math.floor(tins / 2) - 1;
/** Lo que paga una dorada limpia; las demás, una. */
export const GOLD_COINS = 3;
export const MAX_COINS = TINS + GALLETITAS.shifts.length * 2 * (GOLD_COINS - 1);
/** Lo menos que se puede tardar: la última de cada turno sale recién ahí, y le faltan las tres cintas. */
export const MIN_TIME =
  GALLETITAS.shifts.reduce((t, s) => t + s.first + (s.tins - 1) * s.gap * (1 - GALLETITAS.jitter) + FLOORS * s.belt * GALLETITAS.reach, 0) + (GALLETITAS.shifts.length - 1) * GALLETITAS.leave;
