/** Los números del minigolf. La cancha se ve desde arriba, en puntos de pantalla (480 × 270). */
export const GOLF = {
  /** El borde de la cancha, por dentro. */
  court: { x0: 20, x1: 460, y0: 52, y1: 222 },
  ball: 3.6,
  /** El hoyo: a cuánto del centro cae la pelota, y a qué velocidad pasa de largo. */
  cup: { r: 7.4, max: 165 },
  /** Lo que frenan el pasto y la arena (u/s²), y lo que devuelve cada cosa. */
  drag: { grass: 95, sand: 520 },
  bounce: { wall: 0.8, pot: 1.05, dog: 0.9 },
  pot: 9,
  sorete: 7,
  coin: 9,
  /** La puntería (rad/s): un toque corto afina; apretado, gira más rápido. */
  aim: { slow: 0.3, fast: 1.7, warm: 0.28 },
  /** Hasta dónde llega con la barra vacía y con la barra llena, y lo que tarda en llenarse. */
  power: { near: 24, far: 430, secs: 1.35 },
  windup: 0.28,
  rest: 1.5,
  /** El perro va y viene. */
  dog: { r: 9 },
  lives: 5,
  score: { win: 500, stroke: 100, life: 60 },
  coins: { hole: 1, coin: 2, under: 2 },
  /** Con cuántos golpes de más, como mucho, hay tres y dos estrellas. */
  stars: { three: 1, two: 2 },
} as const;

export interface Spot { x: number; y: number }
export type Box = readonly [x0: number, y0: number, x1: number, y1: number];
export interface Hole {
  name: string;
  par: number;
  tee: Spot;
  cup: Spot;
  /** Los canteros, que hacen de pared. */
  walls?: readonly Box[];
  sand?: readonly Box[];
  water?: readonly Box[];
  /** Las macetas: rebotan fuerte. */
  pots?: readonly Spot[];
  soretes: readonly Spot[];
  coin: Spot;
  /** La puerta del molino: tapa el paso `shut` segundos de cada `every`. */
  gate?: { box: Box; every: number; shut: number };
  /** El perro: entre dos alturas, en `lap` segundos ida y vuelta. */
  dog?: { x: number; y0: number; y1: number; lap: number };
}

export const HOLES: readonly Hole[] = [
  { name: 'LA RECTA', par: 2, tee: { x: 70, y: 137 }, cup: { x: 390, y: 137 }, walls: [[20, 52, 460, 86], [20, 188, 460, 222]], soretes: [{ x: 250, y: 108 }, { x: 310, y: 166 }], coin: { x: 300, y: 112 } },
  { name: 'EL CODO', par: 3, tee: { x: 60, y: 188 }, cup: { x: 400, y: 84 }, walls: [[20, 52, 310, 154]], soretes: [{ x: 345, y: 110 }, { x: 250, y: 170 }], coin: { x: 440, y: 190 } },
  { name: 'EL ARENERO', par: 3, tee: { x: 60, y: 137 }, cup: { x: 412, y: 137 }, sand: [[190, 98, 290, 176]], soretes: [{ x: 372, y: 110 }, { x: 372, y: 172 }], coin: { x: 240, y: 74 } },
  { name: 'EL MOLINO', par: 3, tee: { x: 60, y: 137 }, cup: { x: 404, y: 92 }, walls: [[222, 52, 252, 116], [222, 158, 252, 222]], gate: { box: [230, 116, 244, 158], every: 2.6, shut: 1.1 }, soretes: [{ x: 336, y: 150 }, { x: 150, y: 96 }], coin: { x: 320, y: 196 } },
  { name: 'LAS MACETAS', par: 3, tee: { x: 60, y: 90 }, cup: { x: 414, y: 184 }, pots: [{ x: 170, y: 104 }, { x: 170, y: 172 }, { x: 246, y: 138 }, { x: 246, y: 74 }, { x: 246, y: 204 }, { x: 326, y: 104 }, { x: 326, y: 176 }], soretes: [{ x: 290, y: 200 }, { x: 380, y: 128 }], coin: { x: 208, y: 190 } },
  { name: 'EL PUENTECITO', par: 3, tee: { x: 64, y: 100 }, cup: { x: 410, y: 170 }, water: [[206, 52, 276, 118], [206, 156, 276, 222]], soretes: [{ x: 340, y: 110 }, { x: 150, y: 170 }], coin: { x: 240, y: 137 } },
  { name: 'EL PERRO CURIOSO', par: 3, tee: { x: 60, y: 137 }, cup: { x: 412, y: 137 }, walls: [[196, 52, 224, 104], [196, 170, 224, 222]], dog: { x: 270, y0: 84, y1: 190, lap: 5 }, sand: [[336, 60, 440, 98]], soretes: [{ x: 350, y: 178 }, { x: 140, y: 100 }], coin: { x: 390, y: 80 } },
  { name: 'LA ESE', par: 4, tee: { x: 60, y: 84 }, cup: { x: 420, y: 190 }, walls: [[160, 52, 186, 162], [294, 112, 320, 222]], soretes: [{ x: 110, y: 176 }, { x: 240, y: 84 }, { x: 382, y: 120 }], coin: { x: 240, y: 200 } },
  { name: 'EL HOYO DEL CAMPEÓN', par: 4, tee: { x: 56, y: 188 }, cup: { x: 420, y: 84 }, walls: [[292, 52, 316, 112], [292, 156, 316, 222]], gate: { box: [298, 112, 310, 156], every: 2.4, shut: 1.1 }, water: [[130, 52, 200, 142]], pots: [{ x: 388, y: 158 }], sand: [[352, 176, 440, 214]], soretes: [{ x: 244, y: 96 }, { x: 240, y: 190 }, { x: 350, y: 72 }], coin: { x: 440, y: 150 } },
];

export const lengthOf = (power: number): number => GOLF.power.near + (GOLF.power.far - GOLF.power.near) * power;
export const speedFor = (length: number): number => Math.sqrt(2 * GOLF.drag.grass * length);
export const powerFor = (length: number): number => Math.min(1, Math.max(0, (length - GOLF.power.near) / (GOLF.power.far - GOLF.power.near)));

/** Lo máximo sin contar las vidas: todos los hoyos de un solo golpe. */
export const MAX_HOLE_POINTS = HOLES.reduce((n, h) => n + h.par * GOLF.score.stroke, 0);
export const MAX_COINS = HOLES.length * (GOLF.coins.hole + GOLF.coins.coin + GOLF.coins.under);
/** Lo menos que se puede tardar: cada hoyo de un tirazo derecho. Las macetas pueden empujarla un poco más: por eso, la mitad. */
export const MIN_TIME = HOLES.reduce((n, h) => n + GOLF.windup + Math.hypot(h.cup.x - h.tee.x, h.cup.y - h.tee.y) / speedFor(GOLF.power.far) / 2, 0) + (HOLES.length - 1) * GOLF.rest;
