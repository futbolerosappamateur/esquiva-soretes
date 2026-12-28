/** Los números de «Guerra de espuma» (segundos y puntos de pantalla). */
export const ESPUMA = {
  /** Por dónde se corre, y a cuánto. */
  me: { min: 36, max: 444, speed: 190, y: 236, half: 9, tall: 24 },
  /** Los chorritos: cuántos por toque, cada cuánto sale uno y a cuánto suben. */
  shot: { burst: 3, every: 0.27, speed: 310 },
  /** Las bombitas de barro que tiran. */
  mud: { half: 5 },
  /** Lo que dura el resbalón después de un baldazo: mientras, no se puede volver a perder. */
  safe: 1.8,
  /** La formación: lo que hay de uno a otro, los bordes, lo que baja en cada punta y hasta dónde puede llegar. */
  gap: { x: 36, y: 27 },
  edge: { min: 30, max: 450 },
  top: 66,
  down: 9,
  line: 190,
  /** Lo que retrocede la formación cuando llega al cordón. */
  back: 64,
  /** Las vallas: paran el barro; la espuma pasa por arriba. */
  fences: { at: [120, 240, 360], y: 206, half: 21, hits: 4 },
  /** La carroza que cruza una vez por pasada, con caramelos y monedas. */
  float: { from: 7, speed: 74, y: 43, half: 20 },
  rest: 2,
  lives: 5,
  score: { comun: 20, galera: 40, rey: 500, float: 60, dry: 60, win: 600, life: 120 },
  coins: { wave: 2, dry: 2, float: 2, rey: 6 },
  /** Con cuántos golpes, como mucho, hay tres y dos estrellas. */
  stars: { three: 2, two: 3 },
} as const;

export type Kind = 'comun' | 'galera' | 'rey';
export const HITS: Record<Kind, number> = { comun: 1, galera: 2, rey: 20 };

/** Cada pasada: quiénes vienen (c: común, g: de galera, R: el rey), a cuánto marchan y cada cuánto tiran. */
export const WAVES = [
  { tanda: 0, rows: ['cccccccc', 'cccccccc'], speed: 26, rush: 46, mud: 1.7, fall: 90 },
  { tanda: 0, rows: ['.cccccc.', 'cccccccc', '.cccccc.'], speed: 27, rush: 48, mud: 1.55, fall: 94 },
  { tanda: 0, rows: ['ccc..ccc', 'ccc..ccc', 'ccc..ccc'], speed: 28, rush: 50, mud: 1.45, fall: 98 },
  { tanda: 1, rows: ['gggggg', 'cccccc', 'cccccc'], speed: 30, rush: 52, mud: 1.4, fall: 100 },
  { tanda: 1, rows: ['g.g.g.g.g', '.c.c.c.c.', 'g.g.g.g.g', '.c.c.c.c.'], speed: 31, rush: 54, mud: 1.3, fall: 103 },
  { tanda: 1, rows: ['..gggg..', '.cccccc.', 'gccccccg'], speed: 32, rush: 56, mud: 1.25, fall: 106 },
  { tanda: 2, rows: ['cgcgcgcg', 'gcgcgcgc', 'cccccccc'], speed: 33, rush: 58, mud: 1.18, fall: 109 },
  { tanda: 2, rows: ['c...R...c', 'g.......g', 'cc.....cc'], speed: 36, rush: 40, mud: 1.08, fall: 111 },
] as const;

export const kindOf = (ch: string): Kind | null => (ch === 'c' ? 'comun' : ch === 'g' ? 'galera' : ch === 'R' ? 'rey' : null);
const all = WAVES.flatMap((w) => w.rows.flatMap((r) => [...r].map(kindOf).filter((k) => k !== null)));

/** Lo máximo sin contar las vidas: todos, todas las carrozas y ninguna salpicadura. */
export const MAX_WAVE_POINTS = all.reduce((n, k) => n + ESPUMA.score[k], 0) + WAVES.length * (ESPUMA.score.float + ESPUMA.score.dry);
export const MAX_COINS = WAVES.length * (ESPUMA.coins.wave + ESPUMA.coins.dry + ESPUMA.coins.float) + ESPUMA.coins.rey;
/** Lo menos que se puede tardar: cada chorrito moja a uno solo. */
export const MIN_TIME = (all.reduce((n, k) => n + HITS[k], 0) - WAVES.length) * ESPUMA.shot.every + (WAVES.length - 1) * ESPUMA.rest;
