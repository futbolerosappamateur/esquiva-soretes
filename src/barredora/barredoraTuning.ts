/** Los números de la barredora redonda. Las distancias van en unidades del juego y los tiempos en segundos. */

/** Las calles redondas, de adentro para afuera: sus radios, desde el centro de la plaza. */
export const CENTRO = { x: 240, y: 147 } as const;
export const CALLES = [
  { rx: 86, ry: 44 },
  { rx: 142, ry: 74 },
  { rx: 198, ry: 104 },
] as const;
/** Las calles que las cruzan: cuántas esquinas tiene cada vuelta, y dónde cae la primera (en radianes). */
export const ESQUINAS = { n: 8, first: Math.PI / 8 } as const;

export const JUEGO = {
  /** Las vueltas: los soretes de cada calle (de adentro para afuera), los taxis perdidos, lo rápido que andan y el tiempo. */
  vueltas: [
    { name: 'BERLÍN', soretes: [10, 16, 22], taxis: 1, speed: 42, perro: false, time: 90 },
    { name: 'DUBLÍN', soretes: [12, 18, 24], taxis: 1, speed: 48, perro: true, time: 95 },
    { name: 'LONDRES', soretes: [12, 20, 26], taxis: 2, speed: 50, perro: true, time: 110 },
  ],
  rest: 2,
  barredora: { speed: 88, r: 13 },
  /** La velocidad de más, lo que dura y lo que hay que esperar para la otra. */
  turbo: { speed: 150, time: 1, wait: 2.6 },
  taxi: {
    /** De qué distancia choca. */
    r: 17,
    /** Las ganas de doblar para tu calle, o para cualquiera. */
    busca: 0.4,
    pasea: 0.2,
    /** No se te cruza justo adelante: tiene que haber lugar para que te quede una esquina por donde escapar (en radianes). */
    aire: 1.8,
  },
  /** El perro que anda suelto: va dejando de a uno, hasta el tope de cada vuelta. */
  perro: { speed: 34, every: 6, tope: 4 },
  /** El trompo del choque, y el rato que después no te chocan. */
  choque: { time: 0.9, gracia: 2.2 },
  /** Al sexto choque la barredora no da más. */
  aguante: 6,
  /** Choques, como mucho, para tres y dos estrellas. */
  stars: { three: 1, two: 3 },
  coins: 4,
  score: { sorete: 5, coin: 10, entero: 50 },
} as const;

export const MAX_COINS = JUEGO.vueltas.length * JUEGO.coins;
const SORETES = JUEGO.vueltas.reduce((n, v) => n + v.soretes[0] + v.soretes[1] + v.soretes[2] + (v.perro ? JUEGO.perro.tope : 0), 0);
export const MAX_POINTS = SORETES * JUEGO.score.sorete + MAX_COINS * JUEGO.score.coin + JUEGO.aguante * JUEGO.score.entero;
/** Lo menos que se tarda: dar cada vuelta casi entera, siempre a toda velocidad. */
const LARGO = CALLES.reduce((n, { rx, ry }) => n + 2 * Math.PI * Math.sqrt((rx * rx + ry * ry) / 2), 0);
export const MIN_TIME = (JUEGO.vueltas.length * LARGO * 0.7) / JUEGO.turbo.speed;
