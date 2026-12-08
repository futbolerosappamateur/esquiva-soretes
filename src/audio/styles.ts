import { GAME_TRACK, type Channel, type Track } from './music';
import type { InstrumentName } from './synth';
import { BARS, CHORDS, FORM, MELODY_STEPS, SECTION_BARS, isNote, melodyBars, midiToNote, noteToMidi, pitchFrom, secondVoiceBars, type ChordName, type MelodyKind } from './theme';

/**
 * El tema del juego en otros géneros de la música argentina: cada barrio tiene
 * el suyo (data/barrioMusic.ts). Todos tocan la misma melodía sobre los mismos
 * acordes (theme.ts); acá se define lo que cambia: el compás, el tempo, quién
 * canta en cada sección y qué hace el acompañamiento compás por compás.
 *
 * Cada parte es un instrumento con su patrón: un token por paso, para un compás.
 *   .  silencio            -  sigue sonando la nota anterior
 *   x  golpe               X  golpe acentuado          o  golpe suave
 *   1 3 5 8  fundamental, tercera, quinta y octava del acorde del compás, en el bajo
 *   7        la séptima (en los acordes que la tienen; si no, la octava)
 *   1'  una octava arriba  5_  una octava abajo
 *   n   la fundamental del compás que viene    a  la nota que lleva a ella (un semitono abajo)
 *   C   el acorde cerrado  H  el mismo acorde una octava arriba
 *   G   el acorde abierto de la guitarra       P  fundamental y quinta (guitarra eléctrica)
 *   A3, D4+F4  notas escritas (en re menor: se transportan con el tema)
 *   C!  D4!  acentuado     C,  x,  suave
 */

export type StyleId =
  | 'milonga'
  | 'tango'
  | 'vals'
  | 'candombe'
  | 'murga'
  | 'chacarera'
  | 'carnavalito'
  | 'chamame'
  | 'cuarteto'
  | 'cumbia'
  | 'rock'
  | 'cachengue'
  | 'electrotango';

/** Lo que cambia de un barrio a otro dentro del mismo género. */
export interface StyleVariation {
  /** Semitonos que se transporta el tema (0 = re menor, como la milonga original). */
  transpose?: number;
  /** Tempo (si no se indica, el del género). */
  bpm?: number;
}

/** Un compás del tema, con lo que el arreglo necesita saber de él. */
interface Bar {
  /** Compás (0 a 23). */
  i: number;
  chord: ChordName;
  prev: ChordName;
  next: ChordName;
  /** Sección: 0 = A, 1 = B, 2 = C (el trío en mayor). */
  sec: number;
  /** Compás dentro de la sección (0 a 7). */
  k: number;
  /** Segundo compás de cada par (los acordes vienen casi siempre de a dos compases). */
  odd: boolean;
  /** El acorde cambió respecto del compás anterior. */
  first: boolean;
  /** El acorde cambia en el compás que viene. */
  last: boolean;
}

type Pattern = string | ((b: Bar) => string);

interface MelodyOptions {
  /** En qué compases canta (por defecto, en todos). */
  when?: (b: Bar) => boolean;
  /** 'second': la segunda voz (terceras o sextas abajo). */
  voice?: 'main' | 'second';
  /** Octavas arriba (+) o abajo (-). */
  octave?: number;
}

type Part = { inst: InstrumentName; vol: number; gate?: number } & ({ melody: MelodyOptions } | { pattern: Pattern });

interface StyleDef {
  name: string;
  /** Una línea para la prueba de música y la documentación. */
  about: string;
  bpm: number;
  stepsPerBeat: number;
  stepsPerBar: number;
  melody: MelodyKind;
  parts: Part[];
}

const mel = (inst: InstrumentName, vol: number, melody: MelodyOptions = {}): Part => ({ inst, vol, melody });
const pat = (inst: InstrumentName, vol: number, pattern: Pattern, gate?: number): Part => ({ inst, vol, pattern, gate });

const B = (b: Bar): boolean => b.sec === 1;
const C = (b: Bar): boolean => b.sec === 2;
const AB = (b: Bar): boolean => b.sec < 2;
const AC = (b: Bar): boolean => b.sec !== 1;
const REST8 = '. . . . . . . .';
/** Último compás de cada sección: donde van los remates. */
const fill = (b: Bar): boolean => b.k === SECTION_BARS - 1;
/** Los compases del tango con síncopa (el primero de cada par, en la primera mitad de B). */
const sincopa = (b: Bar): boolean => b.sec === 1 && b.k < 4 && !b.odd;

export const STYLES: Record<StyleId, StyleDef> = {
  // La original, escrita en este formato para poder transportarla (sin variación suena la de music.ts, tal cual).
  milonga: {
    name: 'Milonga',
    about: 'La original: el bajo en 3-3-2 y el bandoneón.',
    bpm: 118,
    stepsPerBeat: 4,
    stepsPerBar: 8,
    melody: 'binary',
    parts: [
      mel('lead', 0.05),
      pat('bass', 0.12, '1 - - 5 - - 8 -'),
      pat('chord', 0.025, '. . C . . C . .'),
      pat('hat', 0.025, 'x . x . x . x .'),
      pat('snare', 0.04, '. . . x . . x .'),
    ],
  },

  // Marcato en cuatro (bajo y piano en cada tiempo), síncopa en B, y el trío con el violín
  // cantando y el piano arpegiando. Sin percusión, como en la orquesta típica. El último
  // compás deja el "chan" de la dominante y el de la tónica cae al volver a empezar.
  tango: {
    name: 'Tango',
    about: 'Marcato en cuatro, síncopas y arrastre del contrabajo; en el trío canta el violín.',
    bpm: 120,
    stepsPerBeat: 4,
    stepsPerBar: 8,
    melody: 'binary',
    parts: [
      mel('lead', 0.05, { when: AB }),
      mel('violin', 0.048, { when: C }),
      mel('lead', 0.03, { when: C, voice: 'second' }),
      pat('bass', 0.11, (b) => {
        if (b.i === BARS - 1) return '1! - . . 1! - . .';
        if (C(b)) return b.first || !b.odd ? '1 - . . 5 - . .' : '5 - . . 8 - . .';
        if (sincopa(b)) return '1! - . . . . 5 -';
        return b.first || !b.odd ? '1! - . . 3 - . .' : '5 - . . 3 - . .';
      }),
      pat('arrastre', 0.1, (b) => (b.odd && AB(b) ? '. . . . . . . n' : REST8)),
      pat('piano', 0.04, (b) => {
        if (b.i === BARS - 1) return 'C! . . . C! . . .';
        if (C(b)) return "1' . 5' . 8' . 5' .";
        if (sincopa(b)) return 'C, . C! - - - C, .';
        // Donde la melodía descansa, el piano sube hasta la nota con la que ella vuelve.
        if (b.i === 3) return 'C! . . . A3 C#4 E4 G4';
        if (b.i === 15) return 'C! . . . D4 E4 F4 G4';
        return 'C! . . . C . . .';
      }),
      pat('chord', 0.022, (b) => (C(b) || sincopa(b) ? REST8 : 'C . . . C, . . .')),
    ],
  },

  // Tres tiempos: el bajo en el primero (con una nota de paso cuando cambia el acorde) y la
  // guitarra en el segundo y el tercero.
  vals: {
    name: 'Vals criollo',
    about: 'En tres tiempos: el bajo marca el primero y la guitarra los otros dos.',
    bpm: 174,
    stepsPerBeat: 2,
    stepsPerBar: 6,
    melody: 'vals',
    parts: [
      mel('violin', 0.048, { when: AC }),
      mel('lead', 0.05, { when: B }),
      mel('lead', 0.03, { when: C, voice: 'second' }),
      pat('bass', 0.14, (b) => `${b.first || !b.odd ? '1' : '5'} - . . ${b.last ? 'a -' : '. .'}`),
      pat('guitar', 0.036, '. . G . G .'),
    ],
  },

  // La cuerda de tambores: el chico no para, el piano (el grave) lleva la base, el repique
  // contesta y la clave se toca con el palo contra la madera. Dos compases del tema son una
  // vuelta de clave.
  candombe: {
    name: 'Candombe',
    about: 'Cuerda de tambores (chico, repique y piano) con la clave en la madera; cantan las trompetas.',
    bpm: 110,
    stepsPerBeat: 4,
    stepsPerBar: 8,
    melody: 'binary',
    parts: [
      mel('brass', 0.056),
      mel('brass', 0.034, { when: C, voice: 'second' }),
      pat('bass', 0.11, (b) => (b.odd ? '1 - . 5 - . 8 -' : '1 - . 1 - . 5 -')),
      pat('piano', 0.03, '. . C . . C . C,'),
      pat('clave', 0.036, (b) => (b.odd ? '. . x . x . . .' : 'x . . x . . x .')),
      pat('chico', 0.035, '. X x o . X x o'),
      pat('repique', 0.045, (b) => (fill(b) ? 'x x . x x . X X' : b.odd ? 'x . x x . X . .' : '. . x . x x . x')),
      pat('tpiano', 0.09, (b) => (b.odd ? 'X . . x . x x .' : 'X . . x . . x .')),
    ],
  },

  // Bombo con platillo, redoblante y silbato: la murga porteña. Canta el coro y contestan las
  // trompetas.
  murga: {
    name: 'Murga',
    about: 'Bombo con platillo, redoblante y silbato; canta el coro y contestan las trompetas.',
    bpm: 118,
    stepsPerBeat: 4,
    stepsPerBar: 8,
    melody: 'binary',
    parts: [
      mel('voices', 0.062, { when: AC }),
      mel('brass', 0.056, { when: B }),
      mel('brass', 0.032, { when: C, voice: 'second' }),
      pat('bass', 0.09, '1 - . . . . 5 -'),
      pat('murga', 0.12, (b) => (b.odd ? 'X . . x . x X .' : 'X . . x . . X .')),
      pat('platillo', 0.028, (b) => (b.k === 0 ? 'X . x . . . x .' : '. . x . . . x .')),
      pat('redoblante', 0.026, (b) => (fill(b) ? 'x x X x X x X X' : 'x . X x x . X x')),
      pat('whistle', 0.022, (b) => (fill(b) ? '. . . . x - x x' : REST8)),
    ],
  },

  // Seis por ocho. El bombo legüero calla el primer tiempo y pega en el segundo y el tercero
  // del tres por cuatro (el parche), con el aro marcando alrededor; la guitarra rasguea y
  // canta el violín, como en Santiago del Estero.
  chacarera: {
    name: 'Chacarera',
    about: 'Seis por ocho con bombo legüero y guitarra rasgueada; canta el violín.',
    bpm: 104,
    stepsPerBeat: 3,
    stepsPerBar: 6,
    melody: 'seisOcho',
    parts: [
      mel('violin', 0.045),
      mel('violin', 0.028, { when: C, voice: 'second' }),
      pat('bass', 0.1, (b) => (b.first || !b.odd ? '1 - - 5 - .' : '1 - - 3 - 5')),
      pat('guitar', 0.028, 'G! . G, . G G,'),
      pat('chasquido', 0.045, '. . . x . .'),
      pat('bombo', 0.12, (b) => (fill(b) ? '. . X . X X' : '. . X . X .')),
      pat('rim', 0.045, 'x x . x . o'),
    ],
  },

  // El galope del norte: una larga y dos cortas en el charango y en el aro del bombo. Canta
  // la quena, contestan los sikus y en el trío van juntos.
  carnavalito: {
    name: 'Carnavalito',
    about: 'El galope del norte: quena, sikus, charango y bombo.',
    bpm: 104,
    stepsPerBeat: 4,
    stepsPerBar: 8,
    melody: 'binary',
    parts: [
      mel('quena', 0.05, { when: AC }),
      mel('siku', 0.055, { when: B }),
      mel('siku', 0.036, { when: C, voice: 'second' }),
      pat('bass', 0.115, '1 - . . 5 - . .'),
      pat('charango', 0.022, 'H . H, H, H . H, H,'),
      pat('bombo', 0.11, 'X . . . x . . .'),
      pat('rim', 0.04, '. . x x . . x x'),
    ],
  },

  // Seis por ocho arriba y tres por cuatro abajo: el bajo va en el primer y el tercer tiempo
  // del tres, y la guitarra rasguea entre medio. Dos acordeones a dúo; en B contesta el
  // bandoneón. Sin percusión.
  chamame: {
    name: 'Chamamé',
    about: 'Dúo de acordeones sobre el rasguido de la guitarra; el bajo va en tres.',
    bpm: 92,
    stepsPerBeat: 3,
    stepsPerBar: 6,
    melody: 'seisOcho',
    parts: [
      mel('accordion', 0.03, { when: AC }),
      mel('accordion', 0.02, { when: AC, voice: 'second' }),
      mel('lead', 0.05, { when: B }),
      pat('bass', 0.11, (b) => (b.last && b.odd ? '1 - 3 - 5 .' : '1 - . . 5 .')),
      pat('guitar', 0.034, '. . G G, . G'),
    ],
  },

  // El tunga-tunga: el bajo en el tiempo ("tun") y el piano en el contratiempo ("ga"), rápido.
  // Acordeón y violín, como en los cuartetos de Córdoba.
  cuarteto: {
    name: 'Cuarteto',
    about: 'El tunga-tunga cordobés: bajo en el tiempo, piano a contratiempo, acordeón y violín.',
    bpm: 150,
    stepsPerBeat: 4,
    stepsPerBar: 8,
    melody: 'binary',
    parts: [
      mel('accordion', 0.033, { when: AC }),
      mel('violin', 0.052, { when: B }),
      mel('violin', 0.022, { when: C, octave: 1 }),
      pat('bass', 0.13, (b) => (b.odd ? '8 - . . 5 - . .' : '1 - . . 5 - . .')),
      pat('piano', 0.035, '. . C . . . C .'),
      pat('kick', 0.09, 'x . . . x . . .'),
      pat('guiro', 0.04, 'x . x x x . x x'),
      pat('tom', 0.06, (b) => (fill(b) ? '. . . . D4 A3 F3 D3' : REST8)),
    ],
  },

  // Güiro (raspado largo en el tiempo y dos cortos), el bajo "pum, pa-pum" y el teclado a
  // contratiempo. Canta el teclado, contesta el acordeón.
  cumbia: {
    name: 'Cumbia',
    about: 'Güiro, bajo y teclado a contratiempo; canta el teclado y contesta el acordeón.',
    bpm: 94,
    stepsPerBeat: 4,
    stepsPerBar: 8,
    melody: 'binary',
    parts: [
      mel('synth', 0.046, { when: AC }),
      mel('accordion', 0.03, { when: B }),
      mel('accordion', 0.018, { when: C, voice: 'second' }),
      pat('bass', 0.12, (b) => (b.odd ? '1 - - - 5 - 3 -' : '1 - - - 5 - 8 -')),
      pat('chord', 0.028, '. . C . . . C .'),
      pat('kick', 0.085, 'x . . . x . . .'),
      pat('guiroLong', 0.045, 'x . . . x . . .'),
      pat('guiro', 0.045, '. . x x . . x x'),
      pat('cowbell', 0.03, (b) => (C(b) ? 'x . . . x . . .' : REST8)),
      pat('tom', 0.06, (b) => (fill(b) ? '. . . . A3 A3 F3 D3' : REST8)),
    ],
  },

  // Batería (bombo en el uno, tambor en el dos), bajo en corcheas y guitarra con acordes de
  // quinta. La melodía, en la guitarra solista; en el trío, dos guitarras a dúo.
  rock: {
    name: 'Rock nacional',
    about: 'Batería, bajo en corcheas y guitarras eléctricas; en el trío, dos guitarras a dúo.',
    bpm: 132,
    stepsPerBeat: 4,
    stepsPerBar: 8,
    melody: 'binary',
    parts: [
      mel('eguitar', 0.04),
      mel('eguitar', 0.026, { when: C, voice: 'second' }),
      pat('bass', 0.1, (b) => (b.last ? '1 - 1 - 1 - 5 -' : '1 - 1 - 1 - 1 -')),
      pat('power', 0.018, (b) => (b.odd ? 'P - - . P, . P -' : 'P - - . P, . P, .')),
      pat('kick', 0.1, (b) => (b.odd ? 'x . . . . . x .' : 'x . . . . . . .')),
      pat('snare', 0.065, (b) => (fill(b) ? '. . . . x . x x' : '. . . . x . . .')),
      pat('hat', 0.022, 'x . x . x . x .'),
    ],
  },

  // El ritmo de boliche de ahora: bombo en cada tiempo, palmas en el "tres-tres-dos" y un
  // bajo grave y largo. Canta un sonido punteado y contesta el teclado.
  cachengue: {
    name: 'Cachengue',
    about: 'El ritmo de boliche de ahora: bombo en cada tiempo, palmas y un bajo bien grave.',
    bpm: 98,
    stepsPerBeat: 4,
    stepsPerBar: 8,
    melody: 'binary',
    parts: [
      mel('pluck', 0.085, { when: AC }),
      mel('synth', 0.044, { when: B }),
      mel('synth', 0.018, { when: C, voice: 'second' }),
      pat('sub', 0.07, (b) => (b.odd ? '1 - - 1 - - 5 -' : '1 - - 1 - - 1 -')),
      pat('chord', 0.02, 'C . . C . . C .'),
      pat('kick', 0.1, 'x . . . x . . .'),
      pat('clap', 0.055, '. . . x . . x .'),
      pat('hat', 0.02, 'x . x . x . x x'),
    ],
  },

  // Tango con base electrónica: bombo en cada tiempo, bajo saltando de octava y el bandoneón
  // en acordes cortos que se cierran.
  electrotango: {
    name: 'Tango electrónico',
    about: 'El bandoneón sobre una base electrónica: bombo en cada tiempo y bajo en octavas.',
    bpm: 124,
    stepsPerBeat: 4,
    stepsPerBar: 8,
    melody: 'binary',
    parts: [
      mel('lead', 0.05, { when: AB }),
      mel('violin', 0.048, { when: C }),
      pat('bass', 0.1, '1 - 8 - 1 - 8 -'),
      pat('stab', 0.034, (b) => (C(b) ? '. . C . . . C .' : 'C . . C . . C .')),
      pat('kick', 0.1, 'x . . . x . . .'),
      pat('clap', 0.06, '. . . . x . . .'),
      pat('openhat', 0.022, '. . x . . . x .'),
    ],
  },
};

export const STYLE_IDS = Object.keys(STYLES) as StyleId[];

export function isStyleId(id: string): id is StyleId {
  return Object.prototype.hasOwnProperty.call(STYLES, id);
}

// ---------------------------------------------------------------------------
// Del arreglo a las notas
// ---------------------------------------------------------------------------

function barInfo(i: number): Bar {
  const chord = FORM[i];
  const prev = FORM[(i + BARS - 1) % BARS];
  const next = FORM[(i + 1) % BARS];
  return { i, chord, prev, next, sec: Math.floor(i / SECTION_BARS), k: i % SECTION_BARS, odd: i % 2 === 1, first: chord !== prev, last: chord !== next };
}

/** El transporte, llevado a no más de media octava para arriba o para abajo. */
function shift(transpose: number): number {
  return ((((transpose + 6) % 12) + 12) % 12) - 6;
}

/** Registro del bajo: la fundamental queda siempre entre sol 1 y fa sostenido 2. */
const BASS_LOW = 31;
/** Registro de la guitarra criolla (de mi 2 para arriba) y de la eléctrica (de sol 2). */
const GUITAR_LOW = 40;
const POWER_LOW = 43;

const DEGREE = /^([13578])('*)(_*)$/;

function resolveToken(raw: string, b: Bar, transpose: number, where: string): string {
  if (raw === '.' || raw === '-') return raw;
  const marked = raw.endsWith('!') || raw.endsWith(',');
  const mark = marked ? raw[raw.length - 1] : '';
  const token = marked ? raw.slice(0, -1) : raw;
  if (token === 'x') return `x${mark}`;
  if (token === 'X') return 'x!';
  if (token === 'o') return 'x,';

  const t = shift(transpose);
  const chord = CHORDS[b.chord];
  const notes = (midis: number[]): string => midis.map(midiToNote).join('+') + mark;
  const bassRoot = (name: ChordName): number => pitchFrom(BASS_LOW, CHORDS[name].root + t);

  const degree = DEGREE.exec(token);
  if (degree) {
    const up = { '1': 0, '3': chord.third, '5': 7, '7': chord.seventh ? 10 : 12, '8': 12 }[degree[1]] ?? 0;
    return notes([bassRoot(b.chord) + up + 12 * (degree[2].length - degree[3].length)]);
  }
  if (token === 'n') return notes([bassRoot(b.next)]);
  if (token === 'a') return notes([bassRoot(b.next) - 1]);

  const close = chord.voicing.map((m) => m + t);
  if (token === 'C') return notes(close);
  if (token === 'H') return notes(close.map((m) => m + 12));
  if (token === 'G') {
    const root = pitchFrom(GUITAR_LOW, chord.root + t);
    return notes([root, root + 7, root + (chord.seventh ? 10 : 12), root + 12 + chord.third]);
  }
  if (token === 'P') {
    const root = pitchFrom(POWER_LOW, chord.root + t);
    return notes([root, root + 7]);
  }

  const written = token.split('+');
  if (written.every(isNote)) return notes(written.map((n) => noteToMidi(n) + t));
  throw new Error(`Música: no entiendo "${raw}" en ${where}`);
}

function patternSteps(pattern: Pattern, stepsPerBar: number, transpose: number, where: string): string[] {
  const steps: string[] = [];
  for (let i = 0; i < BARS; i++) {
    const b = barInfo(i);
    const tokens = (typeof pattern === 'string' ? pattern : pattern(b)).trim().split(/\s+/);
    if (tokens.length !== stepsPerBar) throw new Error(`Música: el compás ${i + 1} de ${where} tiene ${tokens.length} pasos y van ${stepsPerBar}`);
    for (const token of tokens) steps.push(resolveToken(token, b, transpose, where));
  }
  return steps;
}

function melodySteps(kind: MelodyKind, opts: MelodyOptions, transpose: number): string[] {
  const t = shift(transpose) + 12 * (opts.octave ?? 0);
  const second = opts.voice === 'second' ? secondVoiceBars() : null;
  const steps: string[] = [];
  melodyBars(kind).forEach((tokens, i) => {
    const sings = opts.when ? opts.when(barInfo(i)) : true;
    // La segunda voz tiene una nota por cada nota de la melodía del compás, en el mismo orden.
    let n = 0;
    for (const token of tokens) {
      if (!sings) steps.push('.');
      else if (token === '.' || token === '-') steps.push(token);
      else steps.push(midiToNote((second ? second[i][n++] : noteToMidi(token)) + t));
    }
  });
  return steps;
}

/** El tema en ese género (y, si se indica, transportado o con otro tempo). */
export function buildStyle(id: StyleId, variation: StyleVariation = {}): Track {
  const transpose = variation.transpose ?? 0;
  // La milonga sin cambios es la original, nota por nota: no se vuelve a armar.
  if (id === 'milonga' && shift(transpose) === 0 && (variation.bpm ?? GAME_TRACK.bpm) === GAME_TRACK.bpm) return GAME_TRACK;
  const def = STYLES[id];
  if (MELODY_STEPS[def.melody] !== def.stepsPerBar) throw new Error(`Música: la melodía de ${id} no entra en su compás`);
  const channels: Channel[] = def.parts.map((part, n) => {
    const where = `${id}, parte ${n + 1} (${part.inst})`;
    const steps = 'melody' in part ? melodySteps(def.melody, part.melody, transpose) : patternSteps(part.pattern, def.stepsPerBar, transpose, where);
    const channel: Channel = { inst: part.inst, vol: part.vol, steps };
    if (part.gate !== undefined) channel.gate = part.gate;
    return channel;
  });
  return { bpm: variation.bpm ?? def.bpm, stepsPerBeat: def.stepsPerBeat, length: def.stepsPerBar * BARS, channels };
}

/** Cuánto dura una vuelta del tema, en segundos. */
export function loopSeconds(track: Track): number {
  return (track.length * 60) / track.bpm / track.stepsPerBeat;
}
