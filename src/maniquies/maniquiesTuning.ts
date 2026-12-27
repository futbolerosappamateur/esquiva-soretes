/** Los números de los maniquíes del Once (medidas en casilleros y segundos). */
export const MANIQUIES = {
  /** La galería vista de arriba: # es un puesto y . un pasillo. */
  map: [
    '.................',
    '.###.#.###.#.###.',
    '.....#.....#.....',
    '.#.###.#.#.###.#.',
    '.#.....#.#.....#.',
    '.#.###.....###.#.',
    '.#...#.###.#...#.',
    '.###.#.###.#.###.',
    '.................',
    '.###.###.###.###.',
    '.................',
  ],
  /** Dónde cae cada cosa en la pantalla (u). */
  tile: 21,
  corner: { x: 72, y: 47 },
  start: [8, 8],
  /** El probador: de ahí salen, por la cortina de arriba. */
  home: [8, 6],
  hangers: [[0, 2], [16, 2], [0, 8], [16, 8]],
  lives: 3,
  speed: 5.1,
  sprint: { factor: 1.55, time: 1.1, rest: 5 },
  /** Los maniquíes: lo rápido que ruedan al empezar y con todo juntado, y cuándo sale cada uno. */
  chase: { speed: [2.85, 3.85], out: [0.5, 3, 7, 12], modes: [5, 15] },
  /** La percha dorada: lo que dura el miedo, y lo que tarda el que se vistió en volver a salir. */
  hanger: { time: 6.5, speed: 2.5, back: 4.5, blink: 1.8 },
  touch: 0.62,
  /** Después de un susto: todos a su lugar y un respiro. */
  grace: 1.6,
  score: { win: 1000, button: 10, dress: 50, life: 200 },
  /** Un botón de cada tantos es de nácar: vale una moneda. */
  pearl: 7,
  /** Con cuántos sustos como mucho hay tres y dos estrellas. */
  stars: { three: 0, two: 1 },
} as const;

export const COLS = MANIQUIES.map[0].length;
export const ROWS = MANIQUIES.map.length;
export const isOpen = (c: number, r: number): boolean => MANIQUIES.map[r]?.[c] === '.';
const same = ([a, b]: readonly number[], c: number, r: number): boolean => a === c && b === r;
/** Dónde hay un botón al empezar: en todos los pasillos, menos donde arranca el pibe y donde hay perchas. */
export const BUTTONS: readonly (readonly [number, number])[] = MANIQUIES.map.flatMap((row, r) =>
  [...row].flatMap((cell, c) => (cell === '.' && !same(MANIQUIES.start, c, r) && !MANIQUIES.hangers.some((h) => same(h, c, r)) ? [[c, r] as const] : [])));

const DRESSES = MANIQUIES.hangers.length * MANIQUIES.chase.out.length;
export const MAX_COINS = Math.ceil(BUTTONS.length / MANIQUIES.pearl) + DRESSES;
/** 50, 100, 150 y 200 por cada percha. */
export const MAX_DRESS = MANIQUIES.hangers.length * MANIQUIES.score.dress * 10;
/** Lo menos que se puede tardar: un botón por casillero, corriendo siempre que se puede. */
export const MIN_TIME = BUTTONS.length / (MANIQUIES.speed * (1 + ((MANIQUIES.sprint.factor - 1) * MANIQUIES.sprint.time) / (MANIQUIES.sprint.time + MANIQUIES.sprint.rest))) * 0.95;
