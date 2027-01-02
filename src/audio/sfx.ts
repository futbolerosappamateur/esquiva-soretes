import { noise, noteToFreq, tone, type SynthContext } from './synth';

/** Catálogo de efectos de sonido sintetizados. */
export type SfxName =
  | 'jump'
  | 'land'
  | 'splat'
  | 'plate'
  | 'tramBell'
  | 'bleh'
  | 'lifeLost'
  | 'dodge'
  | 'closeCall'
  | 'combo'
  | 'splash'
  | 'bonus'
  | 'victory'
  | 'gameOver'
  | 'click'
  | 'select'
  | 'pause'
  | 'flap'
  | 'start'
  | 'horn'
  | 'coin'
  | 'walkSignal'
  | 'warning'
  | 'phone'
  | 'scared'
  | 'mission'
  | 'missionDone'
  | 'unlock'
  | 'star'
  | 'checkpoint'
  | 'dash'
  | 'doubleJump'
  | 'turbo'
  | 'sprint'
  | 'sweep'
  | 'water'
  | 'thunder'
  | 'ice'
  | 'woof'
  | 'whistle'
  | 'tangle'
  | 'abilityReady'
  | 'record'
  | 'meow'
  | 'yap'
  | 'growl'
  | 'coo'
  | 'chirp'
  | 'squeak'
  | 'rustle'
  | 'rocket'
  | 'autito'
  | 'bop'
  | 'drumHand'
  | 'drumStick'
  | 'drumCall'
  | 'drumOff';

type SfxFn = (s: SynthContext, param: number) => void;

function melody(s: SynthContext, notes: [string, number][], type: OscillatorType, vol: number, gap = 0.0): number {
  let t = 0;
  for (const [n, d] of notes) {
    if (n !== '.') tone(s, { type, freq: noteToFreq(n), start: t, dur: d * 0.95, vol, attack: 0.005, hold: true, release: 0.04 });
    t += d + gap;
  }
  return t;
}

function chord(s: SynthContext, notes: string[], start: number, dur: number, vol: number): void {
  for (const n of notes) {
    tone(s, { type: 'square', freq: noteToFreq(n), start, dur, vol, attack: 0.004, filter: { type: 'lowpass', freq: 2400 } });
    tone(s, { type: 'triangle', freq: noteToFreq(n), start, dur, vol: vol * 0.8, attack: 0.004 });
  }
}

export const SFX: Record<SfxName, SfxFn> = {
  jump: (s) => {
    tone(s, { type: 'square', freq: 280, to: 640, dur: 0.14, vol: 0.13, filter: { type: 'lowpass', freq: 3000 } });
    tone(s, { type: 'triangle', freq: 560, to: 1280, dur: 0.1, vol: 0.06 });
  },
  land: (s) => {
    noise(s, { dur: 0.07, vol: 0.16, filter: 'lowpass', freq: 600 });
  },
  /** El repique del jugador, con la mano (redondo) y con el palo (seco). `param` 1: justo a tiempo. */
  drumHand: (s, exact) => {
    tone(s, { type: 'sine', freq: 300, to: 205, dur: 0.17, vol: exact ? 0.34 : 0.24, attack: 0.002 });
    noise(s, { dur: 0.03, vol: 0.1, filter: 'bandpass', freq: 1100, q: 1 });
  },
  drumStick: (s, exact) => {
    tone(s, { type: 'sine', freq: 455, to: 345, dur: 0.11, vol: exact ? 0.27 : 0.19, attack: 0.002 });
    noise(s, { dur: 0.026, vol: 0.2, filter: 'bandpass', freq: 2300, q: 1.2 });
  },
  /** El del jefe, que llama: más agudo. `param` 1: con el palo. */
  drumCall: (s, stick) => {
    tone(s, { type: 'sine', freq: stick ? 640 : 480, to: stick ? 500 : 360, dur: 0.12, vol: 0.24, attack: 0.002 });
    noise(s, { dur: 0.025, vol: 0.16, filter: 'bandpass', freq: stick ? 2900 : 1700, q: 1.2 });
  },
  /** Un golpe fuera de lugar: el parche apagado. */
  drumOff: (s) => {
    tone(s, { type: 'triangle', freq: 120, to: 88, dur: 0.09, vol: 0.16, attack: 0.002 });
    noise(s, { dur: 0.05, vol: 0.09, filter: 'lowpass', freq: 420 });
  },
  splat: (s) => {
    // "¡SPLORCH!": ruido pastoso que baja + golpe grave.
    noise(s, { dur: 0.34, vol: 0.55, filter: 'lowpass', freq: 2000, to: 160, q: 5 });
    tone(s, { type: 'sine', freq: 230, to: 50, dur: 0.28, vol: 0.45 });
    tone(s, { type: 'square', freq: 95, to: 40, dur: 0.14, vol: 0.1, start: 0.02 });
    noise(s, { dur: 0.12, vol: 0.2, filter: 'bandpass', freq: 500, q: 8, start: 0.12 });
  },
  plate: (s) => {
    // Loza que se rompe: el golpe y los cachitos que rebotan.
    noise(s, { dur: 0.09, vol: 0.3, filter: 'highpass', freq: 2600 });
    [2350, 3120, 2780, 3740].forEach((freq, i) => tone(s, { type: 'triangle', freq, to: freq * 0.93, dur: 0.09, vol: 0.13 - i * 0.025, start: 0.01 + i * 0.055 }));
    noise(s, { dur: 0.05, vol: 0.12, filter: 'highpass', freq: 4000, start: 0.13 });
  },
  tramBell: (s) => {
    // «¡Tilín, tilín!»: dos golpes de bronce, cada uno con sus armónicos.
    for (const start of [0, 0.16]) {
      [[1320, 0.16, 0.5], [2640, 0.07, 0.3], [3565, 0.05, 0.18]].forEach(([freq, vol, dur]) => tone(s, { type: 'sine', freq, dur, vol, start }));
      noise(s, { dur: 0.02, vol: 0.08, filter: 'highpass', freq: 5000, start });
    }
  },
  bleh: (s) => {
    // "¡Bleeeh!" con formante de voz y vibrato.
    tone(s, {
      type: 'sawtooth',
      freq: 270,
      to: 150,
      dur: 0.5,
      vol: 0.16,
      hold: true,
      vibrato: { rate: 10, depth: 22 },
      filter: { type: 'bandpass', freq: 950, q: 2.2 },
    });
    tone(s, { type: 'square', freq: 135, to: 75, dur: 0.5, vol: 0.05, hold: true, filter: { type: 'lowpass', freq: 800 } });
  },
  lifeLost: (s) => {
    melody(s, [['E5', 0.08], ['C5', 0.08], ['G4', 0.16]], 'square', 0.09);
  },
  dodge: (s, streak) => {
    const step = Math.min(14, Math.max(0, streak));
    const f = 700 * Math.pow(2, step / 12);
    tone(s, { type: 'triangle', freq: f, dur: 0.07, vol: 0.09 });
    tone(s, { type: 'square', freq: f * 2, dur: 0.04, vol: 0.025 });
  },
  closeCall: (s) => {
    noise(s, { dur: 0.2, vol: 0.18, filter: 'bandpass', freq: 600, to: 3600, q: 2 });
    tone(s, { type: 'sine', freq: 1200, to: 1900, dur: 0.1, vol: 0.05, start: 0.05 });
  },
  combo: (s) => {
    melody(s, [['C5', 0.05], ['E5', 0.05], ['G5', 0.05], ['C6', 0.12]], 'square', 0.08);
  },
  splash: (s) => {
    noise(s, { dur: 0.28, vol: 0.32, filter: 'bandpass', freq: 1500, to: 700, q: 1.2 });
    for (let i = 0; i < 4; i++) {
      const f = 500 + Math.random() * 900;
      tone(s, { type: 'sine', freq: f, to: f * 1.6, dur: 0.05, vol: 0.06, start: 0.05 + i * 0.045 });
    }
  },
  bonus: (s) => {
    tone(s, { type: 'square', freq: 988, dur: 0.08, vol: 0.1 });
    tone(s, { type: 'square', freq: 1319, dur: 0.3, vol: 0.1, start: 0.08 });
  },
  victory: (s) => {
    const t = melody(
      s,
      [
        ['G4', 0.1],
        ['C5', 0.1],
        ['E5', 0.1],
        ['G5', 0.2],
        ['E5', 0.1],
        ['G5', 0.35],
        ['.', 0.12],
      ],
      'square',
      0.09,
    );
    // El clásico "chan-chan" del final de un tango.
    chord(s, ['G3', 'B3', 'D4', 'F4'], t, 0.12, 0.06);
    chord(s, ['C3', 'E4', 'G4', 'C5'], t + 0.42, 0.22, 0.07);
  },
  gameOver: (s) => {
    // Trombón triste.
    const notes: [number, number][] = [
      [233.08, 0.32],
      [220.0, 0.32],
      [207.65, 0.32],
      [196.0, 1.0],
    ];
    let t = 0;
    notes.forEach(([f, d], i) => {
      tone(s, {
        type: 'sawtooth',
        freq: f,
        start: t,
        dur: d,
        vol: 0.16,
        hold: true,
        attack: 0.03,
        release: 0.12,
        filter: { type: 'lowpass', freq: 1300, q: 1.5 },
        vibrato: i === notes.length - 1 ? { rate: 6, depth: 6, delay: 0.15 } : undefined,
      });
      t += d;
    });
  },
  click: (s) => {
    tone(s, { type: 'square', freq: 880, dur: 0.04, vol: 0.07 });
  },
  select: (s) => {
    tone(s, { type: 'square', freq: 660, to: 990, dur: 0.07, vol: 0.08 });
  },
  pause: (s) => {
    tone(s, { type: 'square', freq: 523, dur: 0.06, vol: 0.07 });
    tone(s, { type: 'square', freq: 392, dur: 0.1, vol: 0.07, start: 0.07 });
  },
  flap: (s) => {
    for (let i = 0; i < 3; i++) noise(s, { start: i * 0.055, dur: 0.035, vol: 0.06, filter: 'bandpass', freq: 1100, q: 1.5 });
  },
  start: (s) => {
    melody(s, [['C5', 0.06], ['E5', 0.06], ['G5', 0.06], ['C6', 0.16]], 'square', 0.08);
  },
  // --- v0.2 ---------------------------------------------------------------
  horn: (s) => {
    // Bocina de auto porteño: dos notas desafinadas y "nasales".
    for (const [f, start] of [[392, 0], [370, 0.17]] as const) {
      tone(s, { type: 'sawtooth', freq: f, start, dur: 0.15, vol: 0.16, hold: true, filter: { type: 'bandpass', freq: 900, q: 1.6 } });
      tone(s, { type: 'square', freq: f * 1.26, start, dur: 0.15, vol: 0.08, hold: true, filter: { type: 'lowpass', freq: 1800 } });
    }
  },
  coin: (s) => {
    melody(s, [['B5', 0.05], ['E6', 0.11]], 'square', 0.1);
  },
  walkSignal: (s) => {
    // "Pip pip pip" del semáforo peatonal.
    for (let i = 0; i < 3; i++) tone(s, { type: 'square', freq: 1760, start: i * 0.13, dur: 0.06, vol: 0.07 });
  },
  /** El ring del teléfono: dos campanillas que se alternan rapidito, dos veces. */
  phone: (s) => {
    for (const start of [0, 0.55]) {
      for (let i = 0; i < 10; i++) tone(s, { type: 'triangle', freq: i % 2 ? 1180 : 940, dur: 0.05, vol: 0.13, start: start + i * 0.04 });
    }
  },
  warning: (s) => {
    tone(s, { type: 'square', freq: 440, start: 0, dur: 0.1, vol: 0.1 });
    tone(s, { type: 'square', freq: 330, start: 0.12, dur: 0.16, vol: 0.1 });
  },
  scared: (s) => {
    tone(s, { type: 'triangle', freq: 520, to: 1400, dur: 0.22, vol: 0.16 });
    tone(s, { type: 'square', freq: 700, to: 1800, dur: 0.18, vol: 0.06, start: 0.04 });
  },
  mission: (s) => {
    melody(s, [['G5', 0.08], ['C6', 0.08], ['E6', 0.14]], 'square', 0.09);
  },
  missionDone: (s) => {
    chord(s, ['C5', 'E5', 'G5'], 0, 0.12, 0.05);
    chord(s, ['D5', 'F5', 'A5'], 0.13, 0.12, 0.05);
    chord(s, ['E5', 'G5', 'C6'], 0.26, 0.3, 0.06);
  },
  unlock: (s) => {
    melody(s, [['C5', 0.07], ['E5', 0.07], ['G5', 0.07], ['C6', 0.07], ['E6', 0.22]], 'square', 0.09);
    noise(s, { dur: 0.4, vol: 0.05, filter: 'highpass', freq: 5000, start: 0.3 });
  },
  star: (s, i) => {
    const notes = ['E5', 'G5', 'C6'];
    tone(s, { type: 'square', freq: noteToFreq(notes[Math.max(0, Math.min(2, i))]), dur: 0.16, vol: 0.1, filter: { type: 'lowpass', freq: 3500 } });
    tone(s, { type: 'triangle', freq: noteToFreq(notes[Math.max(0, Math.min(2, i))]) * 2, dur: 0.2, vol: 0.06 });
  },
  checkpoint: (s) => {
    melody(s, [['A5', 0.06], ['D6', 0.06], ['A6', 0.12]], 'triangle', 0.12);
  },
  // --- v0.3: habilidades y récords ----------------------------------------
  dash: (s) => {
    noise(s, { dur: 0.16, vol: 0.22, filter: 'bandpass', freq: 1200, to: 4200, q: 1.5 });
    tone(s, { type: 'square', freq: 520, to: 980, dur: 0.08, vol: 0.06 });
  },
  doubleJump: (s) => {
    tone(s, { type: 'square', freq: 420, to: 980, dur: 0.12, vol: 0.12, filter: { type: 'lowpass', freq: 3500 } });
    tone(s, { type: 'triangle', freq: 840, to: 1960, dur: 0.1, vol: 0.06, start: 0.03 });
  },
  turbo: (s) => {
    tone(s, { type: 'sawtooth', freq: 140, to: 620, dur: 0.45, vol: 0.12, filter: { type: 'lowpass', freq: 1800 } });
    noise(s, { dur: 0.4, vol: 0.08, filter: 'bandpass', freq: 800, to: 3000, q: 1.2 });
  },
  /** El motor de la nave: un soplido corto, que se repite mientras empuja. */
  rocket: (s) => {
    noise(s, { dur: 0.17, vol: 0.13, filter: 'lowpass', freq: 520, to: 340 });
  },
  /** El zumbido del autito de pista, más agudo cuanto más rápido va (`n`, de 0 a 10). */
  autito: (s, n) => {
    tone(s, { type: 'triangle', freq: 150 + n * 34, to: 158 + n * 36, dur: 0.1, vol: 0.05, filter: { type: 'lowpass', freq: 1400 } });
  },
  /** El martillo de cotillón: un golpecito y el chifle que se aplasta. */
  bop: (s) => {
    tone(s, { type: 'sine', freq: 230, to: 90, dur: 0.09, vol: 0.2 });
    tone(s, { type: 'triangle', freq: 1250, to: 620, dur: 0.1, start: 0.02, vol: 0.09 });
    tone(s, { type: 'triangle', freq: 700, to: 1080, dur: 0.07, start: 0.13, vol: 0.045 });
  },
  sprint: (s) => {
    melody(s, [['E5', 0.06], ['A5', 0.06], ['E6', 0.12]], 'square', 0.08);
  },
  sweep: (s) => {
    noise(s, { dur: 0.32, vol: 0.2, filter: 'highpass', freq: 1800, to: 900 });
    noise(s, { dur: 0.2, vol: 0.12, filter: 'highpass', freq: 2400, start: 0.18 });
  },
  water: (s) => {
    noise(s, { dur: 1.6, vol: 0.14, filter: 'bandpass', freq: 2600, q: 0.8 });
  },
  // Un trueno lejano: un golpe grave que se va rodando.
  thunder: (s) => {
    noise(s, { dur: 2.6, vol: 0.3, filter: 'lowpass', freq: 240, to: 60, q: 0.4, attack: 0.12 });
    noise(s, { dur: 1.1, vol: 0.16, filter: 'lowpass', freq: 420, to: 90, q: 0.4, start: 0.35, attack: 0.1 });
    noise(s, { dur: 1.5, vol: 0.12, filter: 'lowpass', freq: 170, to: 50, q: 0.4, start: 1.2, attack: 0.3 });
  },
  // El hielo que cruje y el zapato que se va.
  ice: (s) => {
    noise(s, { dur: 0.05, vol: 0.14, filter: 'highpass', freq: 3800 });
    noise(s, { dur: 0.04, vol: 0.1, filter: 'bandpass', freq: 2600, q: 2, start: 0.07 });
    noise(s, { dur: 0.3, vol: 0.07, filter: 'bandpass', freq: 1900, to: 3600, q: 1.5, start: 0.04, attack: 0.06 });
  },
  woof: (s) => {
    for (const start of [0, 0.18]) {
      tone(s, { type: 'sawtooth', freq: 300, to: 180, dur: 0.1, vol: 0.18, start, filter: { type: 'lowpass', freq: 1100 } });
      noise(s, { dur: 0.08, vol: 0.08, filter: 'bandpass', freq: 700, start });
    }
  },
  whistle: (s) => {
    tone(s, { type: 'sine', freq: 2600, dur: 0.5, vol: 0.13, hold: true, vibrato: { rate: 28, depth: 120 } });
  },
  tangle: (s) => {
    tone(s, { type: 'triangle', freq: 330, to: 220, dur: 0.25, vol: 0.12 });
  },
  abilityReady: (s) => {
    tone(s, { type: 'triangle', freq: noteToFreq('E6'), dur: 0.08, vol: 0.06 });
  },
  record: (s) => {
    melody(s, [['C5', 0.08], ['E5', 0.08], ['G5', 0.08], ['C6', 0.08], ['G5', 0.08], ['C6', 0.3]], 'square', 0.1);
    chord(s, ['C5', 'E5', 'G5'], 0.56, 0.4, 0.05);
  },
  // --- Animales (el parámetro es el volumen: más bajo cuanto más lejos del pibe) --------
  meow: (s, p) => {
    // Maullido: sube y baja, con una "boca" que se abre (filtro).
    const v = p > 0 ? p : 1;
    tone(s, { type: 'sawtooth', freq: 560, to: 760, dur: 0.16, vol: 0.07 * v, filter: { type: 'bandpass', freq: 1400, q: 3, to: 2200 } });
    tone(s, { type: 'sawtooth', freq: 760, to: 470, dur: 0.24, start: 0.15, vol: 0.07 * v, filter: { type: 'bandpass', freq: 2200, q: 3, to: 1100 } });
    tone(s, { type: 'sine', freq: 620, to: 520, dur: 0.36, vol: 0.04 * v, vibrato: { rate: 9, depth: 18 } });
  },
  yap: (s, p) => {
    // Ladrido de perro chico: agudo y corto.
    const v = p > 0 ? p : 1;
    tone(s, { type: 'sawtooth', freq: 720, to: 430, dur: 0.07, vol: 0.13 * v, filter: { type: 'lowpass', freq: 2600 } });
    noise(s, { dur: 0.05, vol: 0.05 * v, filter: 'bandpass', freq: 1500 });
  },
  growl: (s, p) => {
    // Gruñido del perro grande (cuando alcanza al pibe).
    const v = p > 0 ? p : 1;
    tone(s, { type: 'sawtooth', freq: 110, to: 90, dur: 0.45, vol: 0.14 * v, vibrato: { rate: 24, depth: 14 }, filter: { type: 'lowpass', freq: 600 } });
    noise(s, { dur: 0.4, vol: 0.05 * v, filter: 'lowpass', freq: 500 });
  },
  coo: (s, p) => {
    // Arrullo de paloma: "cuuu-cu", grave y redondo.
    const v = p > 0 ? p : 1;
    tone(s, { type: 'sine', freq: 330, to: 290, dur: 0.32, vol: 0.06 * v, vibrato: { rate: 7, depth: 10 }, attack: 0.04 });
    tone(s, { type: 'sine', freq: 300, to: 260, dur: 0.16, start: 0.36, vol: 0.05 * v, attack: 0.03 });
  },
  chirp: (s, p) => {
    // Gorriones: piiips cortitos.
    const v = p > 0 ? p : 1;
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) tone(s, { type: 'sine', freq: 3600 + Math.random() * 600, to: 4600, dur: 0.05, start: i * 0.09, vol: 0.035 * v });
  },
  squeak: (s, p) => {
    // Chillido de rata.
    const v = p > 0 ? p : 1;
    tone(s, { type: 'square', freq: 2800, to: 3400, dur: 0.06, vol: 0.03 * v, filter: { type: 'bandpass', freq: 3200, q: 4 } });
    tone(s, { type: 'square', freq: 3000, to: 2600, dur: 0.05, start: 0.08, vol: 0.025 * v, filter: { type: 'bandpass', freq: 3000, q: 4 } });
  },
  rustle: (s, p) => {
    // Algo que se mete entre las hojas secas.
    const v = p > 0 ? p : 1;
    for (let i = 0; i < 4; i++) noise(s, { start: i * 0.05 + Math.random() * 0.02, dur: 0.06, vol: 0.05 * v, filter: 'highpass', freq: 2600 + Math.random() * 1500 });
  },
};
