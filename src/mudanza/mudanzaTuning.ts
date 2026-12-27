/** Las cosas de la milonga: qué casilleros ocupa cada una (derecha, como se la ve de frente). */
export const THINGS = {
  piano: ['###', '###'],
  ropero: ['##', '##', '##'],
  mesa: ['###', '.#.'],
  sillon: ['#..', '###'],
  cartel: ['.##', '##.'],
  alfombra: ['####'],
  contrabajo: ['#', '#', '#'],
  silla: ['#.', '##'],
  parlante: ['#', '#'],
  gramofono: ['#', '#'],
  bola: ['#'],
} as const;
export type ThingKind = keyof typeof THINGS;

/** Los números de la mudanza (medidas en casilleros y segundos). */
export const MUDANZA = {
  cols: 9,
  rows: 6,
  /** Dónde cae cada cosa en la pantalla (u): el casillero y la esquina de arriba de la caja. */
  tile: 21,
  corner: { x: 138, y: 102 },
  /** Lo frágil: si le apoyan algo encima, se rompe (y cuesta una vida, igual que lo que se cae). */
  fragile: ['gramofono', 'bola'] as readonly ThingKind[],
  /** Cada viaje: lo que hay que cargar y lo rápido que baja la soga. */
  trips: [
    { speed: 1.7, load: ['piano', 'mesa', 'silla', 'sillon', 'parlante', 'alfombra', 'contrabajo', 'gramofono', 'silla'] },
    { speed: 2.1, load: ['ropero', 'cartel', 'mesa', 'silla', 'sillon', 'alfombra', 'parlante', 'parlante', 'contrabajo', 'gramofono', 'bola', 'silla', 'silla'] },
    { speed: 2.5, load: ['piano', 'ropero', 'cartel', 'mesa', 'silla', 'silla', 'sillon', 'alfombra', 'contrabajo', 'parlante', 'gramofono', 'bola', 'bola'] },
  ] as readonly { speed: number; load: readonly ThingKind[] }[],
  /** De dónde cuelga cada cosa al aparecer (casilleros arriba de la caja). */
  hang: 3,
  fast: 17,
  /** Un toque mueve un casillero; si se deja apretado, sigue de largo. */
  slide: { wait: 0.21, every: 0.075 },
  /** Lo que se puede acomodar todavía cuando ya tocó, y lo que tarda en venir la que sigue. */
  settle: 0.42,
  swap: 0.3,
  /** Cuántas veces puede treparse cada cosa al girar contra otra. */
  climbs: 3,
  /** El flete se va y vuelve vacío. */
  leave: 2.6,
  lives: 3,
  score: { win: 1000, thing: 20, fragile: 100, life: 200 },
  coins: { fragile: 2 },
  /** Con cuántas roturas como mucho hay tres y dos estrellas. */
  stars: { three: 0, two: 1 },
} as const;

const ALL = MUDANZA.trips.flatMap((t) => t.load);
export const TOTAL = ALL.length;
export const FRAGILES = ALL.filter((k) => MUDANZA.fragile.includes(k)).length;
export const MAX_COINS = TOTAL + FRAGILES * MUDANZA.coins.fragile;
/** Lo menos que se puede tardar: soltar todo de golpe, y cada cosa baja al menos hasta entrar en la caja. */
export const MIN_TIME = TOTAL * (MUDANZA.swap + MUDANZA.hang / MUDANZA.fast) * 0.95 + (MUDANZA.trips.length - 1) * MUDANZA.leave;
