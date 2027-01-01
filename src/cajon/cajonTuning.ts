/** Las piezas que hay en el cajón; el lugar en la lista es su número. */
export const PIEZAS = ['tuerca', 'martillo', 'tornillo', 'pincel', 'candado', 'resorte'] as const;
/** El número de los soretes: no se mueven ni se alinean; se van con lo que se alinea al lado. */
export const SORETE = -1;

/** Los números de «El cajón de la ferretera». Los tiempos van en segundos. */
export const CAJON = {
  /** El cajón: tantos lugares de ancho como de alto. */
  lado: 7,
  /** Lo que tardan en cambiar de lugar, y en desaparecer lo que se alineó. */
  cambio: 0.16,
  limpia: 0.24,
  /** La caída: con cuánta velocidad arranca y cuánto se apura (en lugares). */
  cae: 5,
  apura: 46,
  rest: 2.4,
  /** Cuántas veces se puede quedar sin movimientos en toda la vuelta: a la última, se pierde. */
  vidas: 3,
  /** Después de tanto rato quieto, muestra un movimiento que sirve. */
  pista: 7,
  /** Monedas en cada pedido, pegadas a una pieza. */
  coins: 2,
  /** Movimientos de sobra en toda la vuelta, como poco, para tres y dos estrellas. */
  stars: { three: 24, two: 12 },
  score: { win: 300, pedido: 100, sobra: 10 },
} as const;

export interface Pedido {
  name: string;
  /** Cuántas clases de piezas hay. */
  clases: number;
  /** Lo que hay que juntar: [pieza, cuántas]. Los soretes, siempre todos. */
  pide: readonly (readonly [number, number])[];
  soretes: number;
  movimientos: number;
}
export const PEDIDOS: readonly Pedido[] = [
  { name: 'LA CANILLA QUE GOTEA', clases: 5, pide: [[0, 12], [1, 12]], soretes: 0, movimientos: 16 },
  { name: 'EL PORTÓN TRABADO', clases: 5, pide: [[4, 12], [2, 12]], soretes: 5, movimientos: 17 },
  { name: 'LA CUCHA DEL PERRO', clases: 6, pide: [[3, 12], [1, 12], [2, 12]], soretes: 6, movimientos: 22 },
  { name: 'LA CALESITA', clases: 6, pide: [[5, 14], [0, 14], [3, 14]], soretes: 8, movimientos: 25 },
];

export const MAX_COINS = PEDIDOS.length * CAJON.coins;
export const MAX_POINTS = CAJON.score.win + PEDIDOS.reduce((n, p) => n + CAJON.score.pedido + p.movimientos * CAJON.score.sobra, 0);
/** Lo menos que se puede tardar: los descansos, y un movimiento por pedido. */
export const MIN_TIME = (PEDIDOS.length - 1) * CAJON.rest + PEDIDOS.length * (CAJON.cambio + CAJON.limpia);
