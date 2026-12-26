/**
 * Los números del partido de bochas. La cancha se ve desde arriba y se mide en
 * unidades de la pantalla (480 × 270).
 */
export const BOCHAS = {
  /** Los bordes de la cancha, por dentro de los tablones. */
  court: { x0: 14, x1: 466, y0: 108, y1: 212 },
  /** Desde dónde se tira. */
  from: { x: 58, y: 160 },
  /** El radio y el peso de cada una. */
  ball: { r: 6.6, mass: 1 },
  jack: { r: 3.8, mass: 0.7 },
  /** Cuántas tira cada uno por mano, y a cuántos puntos es el partido. */
  each: 3,
  goal: 5,
  /** Lo que frena el polvo de ladrillo (u/s²). */
  drag: 110,
  bounce: { ball: 0.7, wall: 0.5 },
  /** La puntería: hasta dónde gira (radianes) y a qué velocidad, la primera fracción de segundo más despacio. */
  aim: { max: 0.3, slow: 0.11, fast: 0.42, warm: 0.3 },
  /** La fuerza: hasta dónde llega la bocha con la barra vacía y con la barra llena, y lo que tarda en llenarse. */
  power: { near: 90, far: 500, secs: 1.25 },
  /** Lo que hay para decidirse: después, tira sola (s). */
  clock: 15,
  /** Lo que tarda el brazo en soltarla, lo que piensa el rival y lo que se mira el resultado de la mano. */
  windup: 0.3,
  think: [0.9, 1.6],
  count: 2.6,
  /** Todo quieto este rato: sigue el otro. */
  rest: 0.35,
  /** Dónde puede caer el bochín. */
  spot: { x: [280, 405], y: [128, 192] },
  /** El sorete frena la bocha en seco. */
  sorete: { r: 7, keep: 0.3, perHand: [1, 2, 2] },
  /** La perra da vueltas por la cancha desde esta mano (la primera es la 0), y desvía lo que le pasa cerca: conviene esperarla. */
  dog: { from: 1, x: 225, y: 160, wide: 92, tall: 38, lap: 13, r: 9, kick: 0.5, keep: 0.8 },
  coins: { perHand: 2, r: 9 },
  /** El rival: cuánto le erra al ángulo (radianes) y al largo (u), y cada cuánto va a sacar la tuya. */
  rival: { angle: 0.065, length: 65, hit: 0.25 },
  /** Con cuántos puntos del rival, a lo sumo, hay dos y tres estrellas. */
  stars: [3, 1],
  points: { win: 1000, apart: 200, coin: 25 },
} as const;

/** Lo más que puede durar un partido: en cada mano alguien suma. */
export const MAX_HANDS = BOCHAS.goal * 2 - 1;
/** La velocidad para que una bocha ruede esa distancia, y la fuerza de la barra que se la da. */
export const speedFor = (length: number): number => Math.sqrt(2 * BOCHAS.drag * Math.max(0, length));
export const lengthOf = (power: number): number => BOCHAS.power.near + (BOCHAS.power.far - BOCHAS.power.near) * power;
export const powerFor = (length: number): number => Math.min(1, Math.max(0, (length - BOCHAS.power.near) / (BOCHAS.power.far - BOCHAS.power.near)));
