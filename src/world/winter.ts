import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';

export const WINTER = {
  /** El hielo patina más que el agua: cuánto dura y cuánto frena mientras tanto. */
  slide: { time: 0.7, decel: 0.12 },
  /** El vaho: cada cuánto respira alguien (s), cuánto dura la nubecita y cuántas a la vez. */
  breath: { every: 2.3, life: 1.1, pool: 8 },
  /** Copos de la nevada, y los barrios donde nieva. */
  flakes: 64,
  snowBarrios: ['villa-devoto'] as readonly string[],
};

const MARGIN = 10;
const wrap = (v: number, size: number) => ((v % size) + size) % size;
const fixed = (i: number, salt: number) => wrap(Math.sin(i * 127.1 + salt * 311.7) * 43758.5453, 1);

/** Dónde está un copo (en la pantalla) a los `t` segundos: cae despacio y se hamaca. */
export function flakeAt(i: number, t: number, scrollX: number): { x: number; y: number; size: number } {
  const size = 0.5 + 0.8 * fixed(i, 4);
  const w = GAME_WIDTH + MARGIN * 2;
  const h = GAME_HEIGHT + MARGIN * 2;
  const y = wrap(fixed(i, 1) * h + t * (16 + 26 * size), h);
  const x = wrap(fixed(i, 2) * w + Math.sin(t * (0.6 + fixed(i, 3)) + i) * 9 - t * 7 - scrollX * (0.5 + 0.5 * size), w);
  return { x: x - MARGIN, y: y - MARGIN, size };
}
