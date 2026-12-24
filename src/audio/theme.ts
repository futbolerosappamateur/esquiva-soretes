import { GAME_TRACK, MILONGA_FORM, bars } from './music';

/**
 * El tema del juego ("Milonga del Sorete") sin el arreglo: la melodía, los
 * acordes y la forma. De acá salen las versiones en otros géneros (styles.ts):
 * todas tocan estas mismas notas sobre estos mismos acordes, y cambia lo demás
 * (el compás, el ritmo del acompañamiento, los instrumentos, el tempo).
 *
 * La melodía en dos tiempos es la de la milonga original, tal cual (se lee de
 * music.ts). Las de tres tiempos son la misma nota por nota, con las duraciones
 * acomodadas al compás (las pruebas comprueban que no cambió ninguna nota).
 */

export type ChordName = (typeof MILONGA_FORM)[number];

/** Los 24 compases: A (re menor), B (sol menor y vuelta) y C (el trío, en fa mayor). */
export const FORM: readonly ChordName[] = MILONGA_FORM;
export const BARS = FORM.length;
/** Compases por sección. */
export const SECTION_BARS = 8;

const NOTE_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
const NOTE = /^([A-G])([#b]?)(-?\d)$/;

export function isNote(token: string): boolean {
  return NOTE.test(token);
}

/** "A4" → 69 (número de nota MIDI). */
export function noteToMidi(note: string): number {
  const m = NOTE.exec(note);
  if (!m) throw new Error(`Nota inválida: "${note}"`);
  return (parseInt(m[3], 10) + 1) * 12 + NOTE_PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

export function midiToNote(midi: number): string {
  return `${NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}

const pc = (midi: number): number => ((midi % 12) + 12) % 12;

export interface ChordInfo {
  /** Fundamental (0 = do … 11 = si). */
  root: number;
  /** Tercera menor (3 semitonos) o mayor (4). */
  third: 3 | 4;
  /** Si es un acorde de séptima (dominante). */
  seventh: boolean;
  /** El acorde cerrado de la milonga original: ya está acomodado para que las voces se muevan poco. */
  voicing: number[];
}

export const CHORDS: Record<ChordName, ChordInfo> = {
  Dm: { root: 2, third: 3, seventh: false, voicing: [62, 65, 69] },
  A7: { root: 9, third: 4, seventh: true, voicing: [61, 64, 67] },
  Gm: { root: 7, third: 3, seventh: false, voicing: [62, 67, 70] },
  F: { root: 5, third: 4, seventh: false, voicing: [65, 69, 72] },
  C7: { root: 0, third: 4, seventh: true, voicing: [64, 67, 70] },
  Bb: { root: 10, third: 4, seventh: false, voicing: [62, 65, 70] },
};

/** Las notas del acorde (0–11). */
export function chordTones(chord: ChordName): Set<number> {
  const c = CHORDS[chord];
  const tones = new Set([c.root, pc(c.root + c.third), pc(c.root + 7)]);
  if (c.seventh) tones.add(pc(c.root + 10));
  return tones;
}

/** La nota más grave ≥ `low` que sea esa nota (0–11). */
export function pitchFrom(low: number, pitchClass: number): number {
  return low + pc(pitchClass - low);
}

// ---------------------------------------------------------------------------
// La melodía
// ---------------------------------------------------------------------------

export type MelodyKind = 'binary' | 'vals' | 'seisOcho';

function chunk(steps: string[], size: number): string[][] {
  const out: string[][] = [];
  for (let i = 0; i < steps.length; i += size) out.push(steps.slice(i, i + size));
  return out;
}

/** En dos tiempos (8 pasos por compás): la de la milonga. */
const BINARY = chunk(GAME_TRACK.channels[0].steps, 8);

/** En tres tiempos (6 corcheas por compás), con el ritmo del vals: larga, corta, media. */
const VALS = chunk(
  bars(
    'A4 - - D5 C#5 -', 'D5 - A4 - F4 D4', 'E4 - - G4 Bb4 -', 'A4 - - - . .',
    'C#5 - - E5 G5 -', 'F5 - E5 - D5 C#5', 'D5 - - A4 F4 -', 'D4 - - - A4 -',
    'Bb4 - - D5 G5 -', 'F5 - - E5 D5 -', 'F5 - - D5 A4 -', 'F4 - A4 - D5 -',
    'E5 - - C#5 A4 -', 'G4 - F4 - E4 C#4', 'D4 - F4 - A4 D5', 'D5 - - - . .',
    'A4 - C5 - F5 -', 'E5 - D5 - C5 Bb4', 'A4 - - C5 F5 -', 'E5 - F5 - G5 -',
    'F5 - D5 - Bb4 D5', 'C5 - A4 - F4 A4', 'G4 - Bb4 - E5 G5', 'A4 - - - E5 C#5',
  ),
  6,
);

/** En seis por ocho (6 corcheas por compás, en dos tiempos de tres): el balanceo del folklore. */
const SEIS_OCHO = chunk(
  bars(
    'A4 - - D5 - C#5', 'D5 - A4 F4 - D4', 'E4 - - G4 - Bb4', 'A4 - - - - .',
    'C#5 - - E5 - G5', 'F5 - E5 D5 - C#5', 'D5 - - A4 - F4', 'D4 - - . . A4',
    'Bb4 - - D5 - G5', 'F5 - - E5 - D5', 'F5 - - D5 - A4', 'F4 - A4 D5 - .',
    'E5 - - C#5 - A4', 'G4 - F4 E4 - C#4', 'D4 - F4 A4 - D5', 'D5 - - - - .',
    'A4 - C5 F5 - -', 'E5 - D5 C5 - Bb4', 'A4 - - C5 - F5', 'E5 - F5 G5 - -',
    'F5 - D5 Bb4 - D5', 'C5 - A4 F4 - A4', 'G4 - Bb4 E5 - G5', 'A4 - - E5 - C#5',
  ),
  6,
);

const MELODIES: Record<MelodyKind, string[][]> = { binary: BINARY, vals: VALS, seisOcho: SEIS_OCHO };

/** Pasos por compás de cada forma de la melodía. */
export const MELODY_STEPS: Record<MelodyKind, number> = { binary: 8, vals: 6, seisOcho: 6 };

/** La melodía compás por compás (cada compás, sus tokens). */
export function melodyBars(kind: MelodyKind): string[][] {
  return MELODIES[kind];
}

// ---------------------------------------------------------------------------
// La segunda voz
// ---------------------------------------------------------------------------

/** Re menor natural (la misma escala que fa mayor) y re menor armónica (con el do sostenido del La7). */
const NATURAL = new Set([2, 4, 5, 7, 9, 10, 0]);
const HARMONIC = new Set([2, 4, 5, 7, 9, 10, 1]);

/** Una tercera abajo dentro de la escala. */
function thirdBelow(midi: number, chord: ChordName): number {
  const base = chord === 'A7' ? HARMONIC : NATURAL;
  const scale = base.has(pc(midi)) ? base : HARMONIC;
  let below = midi;
  for (let found = 0; found < 2 && below > midi - 6; ) {
    below--;
    if (scale.has(pc(below))) found++;
  }
  return below;
}

/** Qué tan bien suena cada distancia entre las dos voces (menos es mejor): terceras, sextas, cuarta y el resto. */
const INTERVAL_COST: Record<number, number> = { 3: 0, 4: 0, 8: 1, 9: 1, 5: 2, 6: 4, 7: 4 };

let second: number[][] | null = null;

/**
 * La segunda voz, compás por compás: una nota debajo de cada nota de la melodía,
 * en el mismo orden (dúo de acordeones, de quenas, de guitarras).
 *  - Debajo de una nota de paso va una tercera abajo, dentro de la escala.
 *  - Debajo de una nota del acorde va otra nota del acorde: la que mejor sigue el
 *    movimiento de la melodía, prefiriendo las terceras, después las sextas y
 *    por último la cuarta.
 * Así el dúo no choca con el acompañamiento ni pega saltos que la melodía no da.
 */
export function secondVoiceBars(): number[][] {
  if (second) return second;
  let prevMelody = 0;
  let prevSecond = 0;
  second = BINARY.map((bar, i) => {
    const chord = FORM[i];
    const tones = chordTones(chord);
    // Cada sección empieza de nuevo: su primera nota no viene de ninguna otra.
    let fresh = i % SECTION_BARS === 0;
    return bar.filter(isNote).map((token) => {
      const midi = noteToMidi(token);
      let below = thirdBelow(midi, chord);
      if (tones.has(pc(midi))) {
        let best = Infinity;
        for (let interval = 3; interval <= 9; interval++) {
          const candidate = midi - interval;
          if (!tones.has(pc(candidate))) continue;
          const cost = INTERVAL_COST[interval] + (fresh ? 0 : Math.abs(candidate - prevSecond - (midi - prevMelody)));
          if (cost < best) {
            best = cost;
            below = candidate;
          }
        }
      }
      fresh = false;
      prevMelody = midi;
      prevSecond = below;
      return below;
    });
  });
  return second;
}
