/**
 * Los números del juego del sapo. La tapa de la mesa se mide de −1 a 1 a lo
 * ancho y de 0 (adelante) a 1 (atrás) a lo largo; `onScreen` dice dónde cae
 * cada punto en la pantalla (480 × 270).
 */
export const SAPO = {
  /** La tapa de la mesa en la pantalla: más angosta atrás. */
  table: { x: 240, front: 200, back: 122, half: { front: 118, back: 88 } },
  /** Cuántos tejos tira cada uno por ronda, y cuántas rondas son. */
  each: 5,
  rounds: 3,
  /** Los agujeros: dónde están, lo que valen y su tamaño (a lo ancho y a lo largo). */
  holes: [
    { id: 'a1', kind: 'hoyo', x: -0.62, d: 0.18, points: 10, r: 0.13, rd: 0.09 },
    { id: 'a2', kind: 'hoyo', x: 0.62, d: 0.18, points: 10, r: 0.13, rd: 0.09 },
    { id: 'b1', kind: 'hoyo', x: -0.3, d: 0.36, points: 20, r: 0.115, rd: 0.08 },
    { id: 'b2', kind: 'hoyo', x: 0.3, d: 0.36, points: 20, r: 0.115, rd: 0.08 },
    { id: 'c1', kind: 'hoyo', x: -0.72, d: 0.6, points: 30, r: 0.105, rd: 0.07 },
    { id: 'c2', kind: 'hoyo', x: 0.72, d: 0.6, points: 30, r: 0.105, rd: 0.07 },
    { id: 'molinete', kind: 'molinete', x: 0, d: 0.6, points: 50, r: 0.12, rd: 0.075 },
    { id: 'sapo', kind: 'sapo', x: 0, d: 0.93, points: 100, r: 0.07, rd: 0.042 },
  ],
  /** El radio del tejo, para dibujarlo (u). */
  tejo: 6,
  /** Apuntar: a qué velocidad se corre el aro y hasta dónde. */
  aim: { speed: 0.75, slow: 0.25, warm: 0.25, max: 0.85 },
  /** El pulso: cuánto tiembla en cada ronda y sus dos ritmos (s). */
  sway: { size: [0.045, 0.07, 0.095], beats: [1.7, 1.1] },
  /** La fuerza: el aro va hasta el fondo y vuelve; lo que tarda de ida en cada ronda (s). */
  power: { from: 0.02, to: 1.12, secs: [1.4, 1.2, 1.05] },
  /** Lo que hay para decidirse: después, tira sola. */
  clock: 10,
  swing: 0.22,
  fly: 0.55,
  /** Lo que resbala el tejo después de caer, y lo que se achica un agujero para el que llega resbalando. */
  slide: { length: 0.09, secs: 0.35, tight: 0.6 },
  /** El rato para mirar dónde quedó, y el cartel entre turnos. */
  rest: 0.55,
  change: 1.5,
  /** El molinete gira: deja pasar una parte de cada vuelta de aspa. */
  molinete: { secs: [1.5, 1.2, 1], open: 0.55 },
  /** En la última ronda el sapo cierra la boca cada tanto; antes parpadea. */
  mouth: { round: 2, open: 1.9, shut: 0.9, warn: 0.5 },
  /** El gato de la pulpería se pasea por la mesa desde la segunda ronda. */
  cat: { round: 1, d: 0.48, speed: 0.28, max: 1.35, r: 0.15, rd: 0.09, stop: [0.8, 2] },
  /** Un sorete tapa un agujero en cada ronda. */
  sorete: { points: -10 },
  /** Doña Pancha: cuánto emboca, a qué le tira (los pesos van como los agujeros) y lo que piensa. */
  rival: { hit: 0.55, wants: [1, 1, 2, 2, 2, 2, 3, 2], think: 0.55 },
  coins: { hoyo: 0, molinete: 1, sapo: 2 },
  /** Dos estrellas con tantos puntos y tres con tantos (siempre ganando). */
  stars: [400, 800],
  points: { win: 1000, each: 2, coin: 25 },
} as const;

export type Hole = (typeof SAPO.holes)[number];
export const THROWS = SAPO.each * SAPO.rounds;
export const MAX_COINS = THROWS * SAPO.coins.sapo;

/** Dónde se ve un punto de la tapa. */
export function onScreen(x: number, d: number): { x: number; y: number } {
  const { table } = SAPO;
  return { x: table.x + x * (table.half.front + (table.half.back - table.half.front) * d), y: table.front + (table.back - table.front) * d };
}
