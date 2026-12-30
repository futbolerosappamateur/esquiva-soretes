/** Los números del flipper de la estación. Las distancias van en unidades del juego y los tiempos en segundos. */

export type Punto = readonly [number, number];

/** La bolita y la mesa. La mesa va de `left` a `right`; el carril de salida, de `lane` a `right`. */
export const MESA = { left: 104, right: 376, lane: 360, top: 8, bottom: 270, mid: 232 } as const;
export const R = 6;

/** Las paredes, de a tramos. */
const arco = (cx: number, cy: number, r: number, a: number, b: number, n = 8): Punto[] =>
  Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(a + ((b - a) * i) / n), cy + r * Math.sin(a + ((b - a) * i) / n)] as const);
export const PAREDES: readonly (readonly Punto[])[] = [
  // El borde, con las dos puntas redondas.
  [[MESA.left, 186], ...arco(MESA.left + 56, MESA.top + 56, 56, Math.PI, 1.5 * Math.PI), ...arco(MESA.right - 56, MESA.top + 56, 56, 1.5 * Math.PI, 2 * Math.PI), [MESA.right, 262]],
  // El carril de salida.
  [[MESA.lane, 84], [MESA.lane, 262]],
  // Las rampas que llevan a los flippers.
  [[MESA.left, 186], [178, 226]],
  [[MESA.lane, 186], [286, 226]],
  // El túnel, con su techito.
  [[204, 56], [210, 32], [232, 25], [254, 32], [260, 56]],
];
/** La puertita del carril: deja salir y no deja volver. */
export const PUERTITA: readonly [Punto, Punto] = [[MESA.lane, 84], [MESA.right, 66]];
/** La barrera del túnel, cerrada hasta tener las cuatro letras. */
export const BARRERA: readonly [Punto, Punto] = [[204, 56], [260, 56]];
export const BOCA = { x0: 210, x1: 254, y: 50 } as const;

/** Los flippers: dónde giran, el largo, el grueso y los ángulos (0 = horizontal, + = para abajo). */
export const FLIPPER = { pivots: [[182, 229], [282, 229]] as readonly Punto[], length: 42, r: 4, rest: 0.5, up: -0.52, speed: 17, back: 9 } as const;
/** Las campanas que rebotan. */
export const CAMPANAS = [{ x: 164, y: 84 }, { x: 300, y: 84 }] as const;
/** Las letras T, R, E, N: tablitas contra los costados. */
export const LETRAS = [{ x: 107, y: 122 }, { x: 107, y: 154 }, { x: 357, y: 122 }, { x: 357, y: 154 }] as const;
export const LETRA = { w: 3, h: 13 } as const;
/** Dónde pueden aparecer los soretes de cada tren. */
export const LUGARES: readonly Punto[] = [[150, 128], [314, 128], [196, 152], [268, 152], [232, 172], [182, 112], [282, 112]];

/** Los tres trenes: cuántos soretes tiene la mesa, lo inclinada que está y las letras que ya vienen prendidas. */
export const TRENES = [
  { soretes: 2, gravity: 235, lit: [1, 2] },
  { soretes: 3, gravity: 255, lit: [3] },
  { soretes: 4, gravity: 275, lit: [] },
] as const satisfies readonly { soretes: number; gravity: number; lit: readonly number[] }[];

export const JUEGO = {
  bolitas: 6,
  /** Lo más rápido que puede ir. */
  max: 520,
  /** Lo que devuelve la pared, el flipper, la campana (velocidad de salida) y una letra. */
  rebote: { wall: 0.5, flipper: 0.35, bell: 235, letter: 0.6 },
  /** Lo que frena un sorete, que además se va. */
  freno: 0.25,
  roce: 0.12,
  /** El resorte: la velocidad de salida y lo que puede variar. */
  resorte: { speed: 470, extra: 40, wait: 5 },
  /** Si se va enseguida, vuelve sola (una vez por bolita). */
  gracia: 9,
  /** Quieta tanto tiempo, la mesa da un golpecito. */
  quieta: 2.5,
  coins: 7,
  coinR: 6,
  rest: 2.6,
  /** Bolitas perdidas, como mucho, para tres y dos estrellas. */
  stars: { three: 1, two: 2 },
  score: { train: 250, letter: 25, sorete: 20, bell: 5, coin: 10, ball: 100 },
  /** Las campanadas que suman: de ahí en más, sólo suenan. */
  bells: 80,
} as const;
/** Dónde van las monedas de cada tren. */
export const MONEDAS: readonly Punto[] = [[130, 100], [334, 100], [200, 92], [264, 92], [168, 178], [296, 178], [232, 146]];
export const MAX_COINS = TRENES.length * JUEGO.coins;
/** Lo menos que se puede tardar: los descansos y un segundo por tren. */
export const MIN_TIME = (TRENES.length - 1) * JUEGO.rest + TRENES.length;
export const MAX_POINTS =
  TRENES.reduce((a, t) => a + t.soretes * JUEGO.score.sorete + JUEGO.score.train + (LETRAS.length - t.lit.length) * JUEGO.score.letter, 0) + MAX_COINS * JUEGO.score.coin + JUEGO.bells * JUEGO.score.bell + (JUEGO.bolitas - 1) * JUEGO.score.ball;
