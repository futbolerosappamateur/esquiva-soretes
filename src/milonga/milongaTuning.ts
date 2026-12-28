/** Los números de la milonga a oscuras (segundos). */
export const MILONGA = {
  /** Lo que tarda un paso; mientras, no se puede dar otro. */
  step: 0.2,
  /** Con la dirección apretada, cada cuánto da otro paso solo. */
  repeat: 0.55,
  /** Después de pisar un sorete: el susto, sin poder moverse. */
  stun: 0.75,
  /** Antes de que arranquen los maestros, y lo que se ve el camino entero antes de que se corte la luz. */
  ready: 0.7,
  hold: 0.9,
  /** Entre un tema y el que sigue. */
  rest: 1.5,
  /** Lo que dura prendida la luz que se pide, y cuántas hay en toda la noche. */
  light: 1.4,
  lights: 3,
  lives: 5,
  /**
   * Cada tanda: los pasos de cada tema, lo que tardan los maestros en cada uno y cuántas huellas quedan a
   * la vista atrás de ellos.
   */
  tandas: [
    { paths: [6, 7, 8], beat: 0.5, trail: 99 },
    { paths: [8, 9, 10], beat: 0.44, trail: 5 },
    { paths: [10, 11, 12], beat: 0.4, trail: 4 },
  ],
  /** El tiempo para repetir cada camino: esto, y esto otro por paso. */
  time: { base: 6, step: 1.1 },
  score: { win: 600, step: 10, clean: 40, pace: 30, life: 120, light: 50 },
  /** Lo que paga cada tema, y lo que suma si salió sin pisar nada. */
  coins: { song: 2, clean: 2 },
  /** Con cuántos soretes (o tiempos perdidos), como mucho, hay tres y dos estrellas. */
  stars: { three: 1, two: 3 },
} as const;

export const COLS = 6;
export const ROWS = 4;
/** Todos los temas de la noche, en orden. */
export const SONGS = MILONGA.tandas.flatMap((t, tanda) => t.paths.map((length) => ({ tanda, length, beat: t.beat, trail: t.trail })));
export const timeFor = (length: number): number => MILONGA.time.base + MILONGA.time.step * length;

const STEPS = SONGS.reduce((n, s) => n + s.length - 1, 0);
/** Lo máximo sin contar las vidas ni las luces que sobran. */
export const MAX_SONG_POINTS = STEPS * MILONGA.score.step + SONGS.length * (MILONGA.score.clean + MILONGA.score.pace);
export const MAX_COINS = SONGS.length * (MILONGA.coins.song + MILONGA.coins.clean);
/** Lo menos que se puede tardar: mirar bailar a los maestros no se saltea. */
export const MIN_TIME = SONGS.reduce((t, s) => t + MILONGA.ready + (s.length - 1) * s.beat + (s.length - 2) * MILONGA.step + MILONGA.hold, 0) + (SONGS.length - 1) * MILONGA.rest;
