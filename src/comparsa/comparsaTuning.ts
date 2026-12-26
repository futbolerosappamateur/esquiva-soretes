/**
 * La comparsa (?prueba=comparsa): todo lo ajustable. Los tiempos van en
 * segundos y las distancias, en unidades del juego. El reloj es la música: un
 * compás tiene ocho pasos (semicorcheas) y los toques caen siempre en uno.
 */
export const COMPARSA = {
  /** El tempo del candombe de Monserrat (data/barrioMusic.ts): una prueba comprueba que coincidan. */
  bpm: 110,
  stepsPerBeat: 4,
  stepsPerBar: 8,
  /** Cuánto se corre un toque del momento justo y todavía vale (`salto`: con los dos golpes es más difícil). */
  window: { justo: 0.065, bien: 0.13, salto: 0.17 },
  /** Los dos golpes del salto, a lo sumo a esta distancia. */
  both: 0.13,
  /** La alegría de la comparsa (0 a 100): con cero se desarma. */
  joy: { start: 55, justo: 2.6, bien: 1.7, error: -6, sorete: -11, aire: -2 },
  /** En los primeros compases, mientras se le toma la mano, los errores pesan la mitad. */
  learn: 10,
  /** Los vecinos que se van sumando: el primero con esta alegría, y otro cada tanto. */
  crew: { from: 50, every: 10, max: 5, slack: 5 },
  coins: 24,
  /** Al volver de una pausa, lo que viene enseguida no cuenta como error. */
  grace: 1.1,
  /** Cuánto se avanza por la calle y cómo se acercan los toques por la guía. */
  walk: 40,
  lane: 150,
  points: { arrive: 1000, rhythm: 2000, coin: 25 },
  /** Tres estrellas: llegar, con esta precisión, y con esta otra. */
  stars: [0.65, 0.85],
} as const;

const M = COMPARSA;
/** Lo que dura un paso y un compás. */
export const STEP_SECS = 60 / M.bpm / M.stepsPerBeat;
export const BAR_SECS = STEP_SECS * M.stepsPerBar;

/**
 * Los dibujos de un compás: M = mano, P = palo, S = sorete (los dos a la vez).
 * Entre dos toques hay siempre dos pasos por lo menos.
 */
export const PATTERNS = {
  facil: ['M...P...', 'P...M...', 'M...M...', 'P...P...'],
  medio: ['M...P.P.', 'M.M.P...', 'P...M.M.', 'P.P.M...', 'M...P.M.'],
  /** El tres-tres-dos de la clave. */
  clave: ['M..P..M.', 'P..M..P.', 'M..M..P.', 'P..P..M.'],
  sorete: ['S...M...', 'S...P...'],
  sorpresa: ['M...S...', 'P...S...'],
  final: ['M.P.M.P.', 'P.M.P.M.', 'M..P..P.', 'M.M.P.P.'],
} as const;
export type PatternKind = keyof typeof PATTERNS;

/** Lo que va pasando, en compases. En «llamada» el jefe toca un compás y hay que contestarle igual. */
export const SECTIONS: readonly { name: string; bars: number; kinds: readonly PatternKind[]; call?: boolean; shout?: string }[] = [
  { name: 'entrada', bars: 2, kinds: [] },
  { name: 'paso', bars: 8, kinds: ['facil'] },
  { name: 'medio', bars: 6, kinds: ['medio', 'facil'] },
  { name: 'llamada', bars: 8, kinds: ['medio'], call: true, shout: 'ESCUCHÁ AL JEFE Y CONTESTALE' },
  { name: 'soretes', bars: 8, kinds: ['facil', 'sorete', 'facil', 'sorpresa'], shout: '¡OJO QUE HAY SORETES!' },
  { name: 'clave', bars: 8, kinds: ['clave', 'clave', 'facil'], shout: '¡AHORA CON SABOR!' },
  { name: 'llamada2', bars: 8, kinds: ['clave'], call: true, shout: '¡CONTESTALE AL JEFE!' },
  { name: 'final', bars: 14, kinds: ['final', 'facil', 'sorete', 'clave', 'medio'], shout: '¡YA SE VE LA PLAZA!' },
  { name: 'cierre', bars: 2, kinds: [], shout: '¡EL ÚLTIMO SALTO!' },
];
/** El cierre: siempre igual, con un salto de todos. */
export const CLOSING = ['M.P.M...', 'S.......'] as const;
export const BARS = SECTIONS.reduce((n, s) => n + s.bars, 0);
export const SONG_SECS = BARS * BAR_SECS;
