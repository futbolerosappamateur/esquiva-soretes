import TERRENOS from './terrenos.json';

/** Los números del alunizaje. Las medidas van en unidades de pantalla; los tiempos, en segundos. */
export const JUEGO = {
  ancho: 480,
  /** Hasta dónde se puede subir. */
  techo: 42,
  /** Lo que tira la Luna para abajo, el motor para arriba y los de los costados. */
  peso: 20,
  motor: 56,
  costado: 46,
  /** Lo que frena sola, por segundo. */
  freno: 0.5,
  max: 80,
  /** Media nave, para tocar el suelo; y el radio contra lo que flota. */
  medio: 9,
  radio: 11,
  /** Lo más rápido que se puede bajar y correrse al apoyar; y lo que cuenta como suavecito. */
  posar: { baja: 34, corre: 24 },
  suave: 17,
  /** El combustible: lo que gasta por segundo cada motor. En cada pista se carga entero. */
  nafta: { motor: 7, costado: 2.5, auxilio: 45 },
  /** Lo que dura sin poder golpearse de nuevo. */
  aire: 1.6,
  /** Al cuarto golpe, vuelve remolcada. */
  aguante: 4,
  /** Golpes, como mucho, para tres y dos estrellas. */
  stars: { three: 0, two: 2 },
  viajes: [
    { name: 'EL MAR TRANQUILO', flotan: 2, rapidez: 12, time: 70 },
    { name: 'EL VALLE DE LOS POZOS', flotan: 3, rapidez: 17, time: 90 },
    { name: 'EL LADO OSCURO', flotan: 4, rapidez: 22, time: 120 },
  ],
  rest: 2.6,
  /** Las monedas que flotan en cada viaje. */
  coins: 4,
  score: { pista: 40, suave: 20, coin: 10, entero: 50 },
} as const;

export interface Pista {
  x0: number;
  x1: number;
  y: number;
}
export interface Terreno {
  suelo: readonly (readonly [number, number])[];
  pistas: readonly Pista[];
}

/** El terreno de un viaje, derecho o en espejo. */
export function terreno(viaje: number, espejo: boolean): Terreno {
  const { suelo, pistas } = TERRENOS[viaje];
  const puntos = suelo.map(([x, y]) => [x, y] as const);
  const alto = (x: number) => puntos.find((p) => p[0] >= x)![1];
  const planas = pistas.map(([x0, x1]) => ({ x0, x1, y: alto(x1) }));
  if (!espejo) return { suelo: puntos, pistas: planas };
  const { ancho } = JUEGO;
  return {
    suelo: puntos.map(([x, y]) => [ancho - x, y] as const).reverse(),
    pistas: planas.map((p) => ({ x0: ancho - p.x1, x1: ancho - p.x0, y: p.y })).reverse(),
  };
}

const PISTAS = TERRENOS.reduce((n, t) => n + t.pistas.length, 0);
export const MAX_COINS = JUEGO.viajes.length * JUEGO.coins;
export const MAX_POINTS = PISTAS * (JUEGO.score.pista + JUEGO.score.suave) + MAX_COINS * JUEGO.score.coin + JUEGO.aguante * JUEGO.score.entero;
/** Lo menos que se tarda: los descansos, y un saltito por pista. */
export const MIN_TIME = (JUEGO.viajes.length - 1) * JUEGO.rest + PISTAS * 1.5;
