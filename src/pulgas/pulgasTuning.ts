/** Los números del mercado de pulgas. */

/** Los cachivaches: `la` dice si se pide «la» o «el» (el dibujo es `<id><color>`). */
export const KINDS = [
  { id: 'lampara', name: 'LÁMPARA', la: true },
  { id: 'silla', name: 'SILLA', la: true },
  { id: 'tetera', name: 'TETERA', la: true },
  { id: 'reloj', name: 'RELOJ', la: false },
  { id: 'telefono', name: 'TELÉFONO', la: false },
  { id: 'sombrero', name: 'SOMBRERO', la: false },
  { id: 'paraguas', name: 'PARAGUAS', la: false },
  { id: 'taza', name: 'TAZA', la: true },
  { id: 'valija', name: 'VALIJA', la: true },
  { id: 'pato', name: 'PATITO', la: false },
  { id: 'radio', name: 'RADIO', la: true },
  { id: 'guitarra', name: 'GUITARRA', la: true },
  { id: 'botella', name: 'BOTELLA', la: true },
  { id: 'zapato', name: 'ZAPATO', la: false },
] as const;
export const COLORS = [
  { el: 'ROJO', la: 'ROJA' },
  { el: 'AZUL', la: 'AZUL' },
  { el: 'AMARILLO', la: 'AMARILLA' },
  { el: 'VERDE', la: 'VERDE' },
] as const;
/** Todos los cachivaches distintos que hay: en un puesto nunca se repite uno. */
export const ITEMS = KINDS.length * COLORS.length;

/** Los puestos, de menos a más revueltos. */
export const STALLS = [
  { cols: 8, rows: 3, poops: 2, fleas: 1, asks: 5 },
  { cols: 9, rows: 4, poops: 3, fleas: 2, asks: 5 },
  { cols: 10, rows: 5, poops: 5, fleas: 3, asks: 5 },
] as const;
export const ASKS = STALLS.reduce((a, s) => a + s.asks, 0);

export const PULGAS = {
  /** Con la dirección apretada: cuánto tarda en repetir la primera vez y las que siguen (s). */
  move: { first: 0.24, repeat: 0.09 },
  /** Cada cuánto salta una pulga, y cada cuántos saltos cambia dos cosas de lugar. */
  flea: { every: [2.2, 3.6], swap: 3, back: 9 },
  /** Buscando lo mismo este rato, lo pedido se sacude (s). */
  hint: 13,
  /** Lo que cuesta equivocarse o meter la mano en un sorete (s). */
  cost: { wrong: 4, poop: 7 },
  /** Un respiro después de cada toque malo (s). */
  oops: 0.45,
  /** Lo que tarda en llegar el cliente que sigue, y el puesto que sigue (s). */
  next: 0.5,
  rest: 2.2,
  /** El turno (s). */
  time: 150,
  score: { win: 400, found: 60, quick: 40, flea: 25, second: 4 },
  /** Encontrado antes de este rato, suma lo de rápido (s). */
  quick: 5,
  coins: { stall: 5, flea: 1 },
  /** Cuántas pulgas cazadas pagan, como mucho. */
  maxFleas: 8,
  /** Lo que sobra del turno para tres y dos estrellas (s). */
  stars: { three: 70, two: 35 },
} as const;

export const MAX_COINS = STALLS.length * PULGAS.coins.stall + PULGAS.maxFleas * PULGAS.coins.flea;
/** Lo menos que se puede tardar: los descansos y los clientes que se acercan. */
export const MIN_TIME = (STALLS.length - 1) * PULGAS.rest + (ASKS - STALLS.length) * PULGAS.next;
