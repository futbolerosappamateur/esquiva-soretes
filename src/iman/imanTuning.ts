/** Los números de la pesca con imán. Las distancias van en unidades del juego y los tiempos en segundos; `y` es la hondura. */

/** La chatarra, de la más liviana a la más pesada: `from` es desde qué parte del fondo aparece (0 arriba, 1 abajo). */
export const JUNK = [
  { id: 'lata', kg: 1, from: 0, r: 9 },
  { id: 'llave', kg: 1, from: 0, r: 9 },
  { id: 'candado', kg: 2, from: 0, r: 9 },
  { id: 'herradura', kg: 2, from: 0.1, r: 10 },
  { id: 'sarten', kg: 3, from: 0.2, r: 11 },
  { id: 'pava', kg: 3, from: 0.25, r: 11 },
  { id: 'olla', kg: 4, from: 0.4, r: 12 },
  { id: 'trompeta', kg: 4, from: 0.5, r: 12 },
  { id: 'rueda', kg: 5, from: 0.6, r: 13 },
  { id: 'ancla', kg: 7, from: 0.75, r: 14 },
] as const;
/** Lo grande, que siempre está en el lecho: uno por tirada. */
export const TREASURES = [
  { id: 'bici', kg: 10, r: 20 },
  { id: 'heladera', kg: 12, r: 20 },
  { id: 'robot', kg: 15, r: 20 },
] as const;

/** Las tres tiradas: cada vez más hondo y con más bichos. `row` es cada cuánto cruza alguien. */
export const THROWS = [
  { depth: 1000, row: [82, 62], swim: [26, 52], junk: 16 },
  { depth: 1450, row: [74, 54], swim: [34, 66], junk: 22 },
  { depth: 1900, row: [68, 48], swim: [42, 78], junk: 28 },
] as const;

export const IMAN = {
  /** Por dónde se puede mover, de costado. */
  minX: 34,
  maxX: 446,
  /** Lo rápido que va para los costados y lo que tarda en tomar envión. */
  side: { speed: 215, grip: 9 },
  /** Baja cada vez más rápido y sube parejo; cargado, un poco más lento. */
  down: { from: 92, to: 150 },
  up: { speed: 128, perKg: 0.5, min: 98 },
  r: 9,
  /** Los primeros tramos, sin nadie. */
  clear: 170,
  fish: { r: 9, turn: 26 },
  poop: { r: 9, share: 0.34, swim: 0.35 },
  /** Bajando: a este golpe se asusta y sube. Después de cada uno, un respiro (s). */
  knocks: 3,
  safe: 1.1,
  /** Cuántas cosas aguanta pegadas. */
  holds: 14,
  /** El imantazo: hasta dónde atrae, cuánto dura y cada cuánto se carga. */
  pulse: { r: 78, time: 0.5, every: 3.2, pull: 330 },
  coins: { each: 7, r: 14 },
  /** Entre tirada y tirada (s). */
  rest: 2.6,
  /** Los kilos para ganar, y para dos y tres estrellas. */
  goal: 65,
  stars: { two: 105, three: 140 },
  score: { win: 400, kg: 12, coin: 10, treasure: 60 },
} as const;
export const MAX_COINS = THROWS.length * IMAN.coins.each;
/** Lo menos que se puede tardar: tocar enseguida las tres veces y volver a subir. */
export const MIN_TIME = (THROWS.length * IMAN.clear) / IMAN.down.to + (THROWS.length - 1) * IMAN.rest;
const HEAVIEST = Math.max(...JUNK.map((j) => j.kg));
/** Los puntos más altos: el imán lleno de anclas las tres veces, con lo grande de cada lecho. */
export const MAX_POINTS = IMAN.score.win + MAX_COINS * IMAN.score.coin + THROWS.length * (IMAN.holds * HEAVIEST * IMAN.score.kg + IMAN.score.treasure) + TREASURES.reduce((a, t) => a + t.kg, 0) * IMAN.score.kg;
