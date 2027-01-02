/**
 * Síntesis de sonido con Web Audio API. No usa archivos: todos los efectos
 * son originales y se generan en el momento.
 */

export interface SynthContext {
  ctx: AudioContext;
  out: AudioNode;
  noise: AudioBuffer;
  /** Momento base (segundos de AudioContext) para programar los sonidos. */
  now: number;
}

export interface ToneOptions {
  type: OscillatorType;
  freq: number;
  to?: number;
  start?: number;
  dur: number;
  vol: number;
  attack?: number;
  release?: number;
  detune?: number;
  vibrato?: { rate: number; depth: number; delay?: number };
  filter?: { type: BiquadFilterType; freq: number; q?: number; to?: number };
  /** Mantiene el volumen (sustain) en lugar de decaer exponencialmente. */
  hold?: boolean;
  /**
   * Arranca desafinada (`from` veces la nota) y llega a la nota en `time` segundos:
   * el arrastre del contrabajo, el toque del teclado de cumbia. No se combina con `to`.
   */
  bend?: { from: number; time: number };
}

export function tone(s: SynthContext, o: ToneOptions): void {
  const { ctx } = s;
  const t0 = s.now + (o.start ?? 0);
  const end = t0 + o.dur;
  const osc = ctx.createOscillator();
  osc.type = o.type;
  if (o.bend && !o.to) {
    osc.frequency.setValueAtTime(Math.max(1, o.freq * o.bend.from), t0);
    osc.frequency.exponentialRampToValueAtTime(o.freq, t0 + Math.min(o.bend.time, o.dur));
  } else {
    osc.frequency.setValueAtTime(o.freq, t0);
  }
  if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), end);
  if (o.detune) osc.detune.setValueAtTime(o.detune, t0);

  const g = ctx.createGain();
  const attack = o.attack ?? 0.005;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.vol), t0 + attack);
  if (o.hold) {
    const release = o.release ?? 0.06;
    g.gain.setValueAtTime(Math.max(0.0002, o.vol), Math.max(t0 + attack, end - release));
  }
  g.gain.exponentialRampToValueAtTime(0.0001, end);

  let node: AudioNode = osc;
  if (o.filter) {
    const f = ctx.createBiquadFilter();
    f.type = o.filter.type;
    f.frequency.setValueAtTime(o.filter.freq, t0);
    if (o.filter.to) f.frequency.exponentialRampToValueAtTime(o.filter.to, end);
    f.Q.value = o.filter.q ?? 0.8;
    osc.connect(f);
    node = f;
  }
  node.connect(g);
  g.connect(s.out);

  if (o.vibrato) {
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = o.vibrato.rate;
    lg.gain.setValueAtTime(0, t0);
    lg.gain.linearRampToValueAtTime(o.vibrato.depth, t0 + (o.vibrato.delay ?? 0) + 0.05);
    lfo.connect(lg);
    lg.connect(osc.frequency);
    lfo.start(t0);
    lfo.stop(end + 0.05);
  }
  osc.start(t0);
  osc.stop(end + 0.05);
}

export interface NoiseOptions {
  start?: number;
  dur: number;
  vol: number;
  filter: BiquadFilterType;
  freq: number;
  to?: number;
  q?: number;
  attack?: number;
}

export function noise(s: SynthContext, o: NoiseOptions): void {
  const { ctx } = s;
  const t0 = s.now + (o.start ?? 0);
  const end = t0 + o.dur;
  const src = ctx.createBufferSource();
  src.buffer = s.noise;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = o.filter;
  f.frequency.setValueAtTime(o.freq, t0);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, end);
  f.Q.value = o.q ?? 1;
  const g = ctx.createGain();
  // Callado desde antes de empezar. Si no, cuando el golpe cae justo en el borde de una muestra,
  // el ruido arranca una muestra antes que el volumen y esa muestra pasa entera: un "clic".
  g.gain.value = 0.0001;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.vol), t0 + (o.attack ?? 0.003));
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  src.connect(f);
  f.connect(g);
  g.connect(s.out);
  src.start(t0, Math.random() * 0.8);
  src.stop(end + 0.05);
}

export function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Cuatro segundos de lluvia que se repiten sin corte: un siseo parejo y muchas gotitas que pican encima. */
export function createRainBuffer(ctx: AudioContext): AudioBuffer {
  const length = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
  const fade = ctx.sampleRate * 0.0025;
  for (let d = 0; d < 360; d++) {
    const at = Math.floor(Math.random() * length);
    const vol = 0.3 + Math.random() * 0.9;
    for (let i = 0; i < fade * 6; i++) data[(at + i) % length] += (Math.random() * 2 - 1) * vol * Math.min(1, i / 20) * Math.exp(-i / fade);
  }
  return buffer;
}

const NOTE_INDEX: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Convierte "A4", "C#5" o "Bb3" a frecuencia en Hz. */
export function noteToFreq(note: string): number {
  const m = note.match(/^([A-G])([#b]?)(-?\d)$/);
  if (!m) return 440;
  let semitone = NOTE_INDEX[m[1]];
  if (m[2] === '#') semitone += 1;
  if (m[2] === 'b') semitone -= 1;
  const octave = parseInt(m[3], 10);
  const midi = (octave + 1) * 12 + semitone;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// ---------------------------------------------------------------------------
// Instrumentos para la música
// ---------------------------------------------------------------------------

type Voice = (s: SynthContext, notes: string[], start: number, dur: number, vol: number) => void;

const LP: BiquadFilterType = 'lowpass';
const BP: BiquadFilterType = 'bandpass';
const HP: BiquadFilterType = 'highpass';

/** Vibrato sólo en las notas largas: en las cortas no se llega a oír y cuesta un oscilador. */
function vib(dur: number, f: number, rate: number, depth: number, delay: number, min = 0.3): ToneOptions['vibrato'] {
  return dur > min ? { rate, depth: f * depth, delay } : undefined;
}

const INSTRUMENTS = {
  // --- Los cinco de la milonga original y del tango del menú. No tocarlos: cambia cómo suena el juego. ---

  /** "Bandoneón" de 8 bits: dos sierras desafinadas apenas, con filtro y vibrato. */
  lead: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      const f = noteToFreq(n);
      const common = { start, dur, vol, attack: 0.02, release: 0.05, hold: true, filter: { type: 'lowpass' as BiquadFilterType, freq: 2100, q: 0.7 } };
      tone(s, { ...common, type: 'sawtooth', freq: f, detune: -7, vibrato: dur > 0.3 ? { rate: 5.5, depth: f * 0.008, delay: 0.18 } : undefined });
      tone(s, { ...common, type: 'sawtooth', freq: f, detune: 7, vol: vol * 0.8 });
      tone(s, { ...common, type: 'square', freq: f / 2, vol: vol * 0.25 });
    }
  },
  bass: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      const f = noteToFreq(n);
      tone(s, { type: 'square', freq: f, start, dur: Math.min(dur, 0.5), vol, attack: 0.004, filter: { type: 'lowpass', freq: 700, q: 1.2 } });
      tone(s, { type: 'sine', freq: f, start, dur: Math.min(dur, 0.5), vol: vol * 0.8, attack: 0.004 });
    }
  },
  chord: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      tone(s, { type: 'square', freq: noteToFreq(n), start, dur: Math.min(dur, 0.11), vol, attack: 0.003, filter: { type: 'lowpass', freq: 2600 } });
    }
  },
  hat: (s, _notes, start, _dur, vol) => {
    noise(s, { start, dur: 0.035, vol, filter: 'highpass', freq: 7000 });
  },
  snare: (s, _notes, start, _dur, vol) => {
    noise(s, { start, dur: 0.1, vol, filter: 'bandpass', freq: 1900, q: 0.9 });
    tone(s, { type: 'triangle', freq: 190, to: 120, start, dur: 0.07, vol: vol * 0.6 });
  },

  // --- Los que cantan la melodía en los demás estilos ---

  /** Violín: sierra con ataque de arco y vibrato. */
  violin: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      const f = noteToFreq(n);
      tone(s, { type: 'sawtooth', freq: f, start, dur, vol, attack: 0.045, release: 0.07, hold: true, filter: { type: LP, freq: 3200, q: 0.9 }, vibrato: vib(dur, f, 6, 0.007, 0.1, 0.22) });
      tone(s, { type: 'triangle', freq: f, start, dur, vol: vol * 0.5, attack: 0.045, release: 0.07, hold: true });
    }
  },
  /** Quena: casi una onda pura, con el soplido al empezar. */
  quena: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      const f = noteToFreq(n);
      tone(s, { type: 'sine', freq: f, start, dur, vol, attack: 0.035, release: 0.06, hold: true, vibrato: vib(dur, f, 5, 0.006, 0.14, 0.25) });
      tone(s, { type: 'triangle', freq: f * 2, start, dur, vol: vol * 0.16, attack: 0.05, release: 0.06, hold: true });
      noise(s, { start, dur: Math.min(dur, 0.09), vol: vol * 0.45, filter: BP, freq: Math.min(f * 2, 5200), q: 1.4, attack: 0.012 });
    }
  },
  /** Siku (zampoña): hueco y con mucho aire; las notas largas se sueltan antes. */
  siku: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      const f = noteToFreq(n);
      const d = Math.min(Math.max(dur, 0.16), 0.55);
      tone(s, { type: 'triangle', freq: f, start, dur: d, vol, attack: 0.025, release: 0.09, hold: true });
      tone(s, { type: 'sine', freq: f * 2, start, dur: d, vol: vol * 0.3, attack: 0.025, release: 0.09, hold: true });
      noise(s, { start, dur: Math.min(d, 0.1), vol: vol * 0.6, filter: BP, freq: Math.min(f * 2.5, 5200), q: 1.1, attack: 0.008 });
    }
  },
  /** Acordeón: dos lengüetas cuadradas que baten entre sí, más una octava arriba. */
  accordion: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      const f = noteToFreq(n);
      const common = { start, dur, attack: 0.018, release: 0.05, hold: true, filter: { type: LP, freq: 3000, q: 0.6 } };
      tone(s, { ...common, type: 'square', freq: f, vol, detune: -9 });
      tone(s, { ...common, type: 'square', freq: f, vol: vol * 0.8, detune: 9 });
      tone(s, { ...common, type: 'sawtooth', freq: f * 2, vol: vol * 0.28 });
    }
  },
  /** Trompetas: la sierra se va abriendo (el filtro sube) como un metal. */
  brass: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      const f = noteToFreq(n);
      const common = { start, dur, attack: 0.028, release: 0.05, hold: true, filter: { type: LP, freq: 1000, to: 2800, q: 1.1 } };
      tone(s, { ...common, type: 'sawtooth', freq: f, vol, vibrato: vib(dur, f, 5.5, 0.006, 0.16) });
      tone(s, { ...common, type: 'sawtooth', freq: f, vol: vol * 0.6, detune: 9 });
    }
  },
  /** Coro de murga: voces gruesas, desafinadas entre sí y con una octava abajo. */
  voices: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      const f = noteToFreq(n);
      const common = { start, dur, attack: 0.05, release: 0.08, hold: true };
      tone(s, { ...common, type: 'sawtooth', freq: f, vol, detune: -14, filter: { type: BP, freq: 1050, q: 0.8 }, vibrato: vib(dur, f, 5.2, 0.009, 0.08, 0.2) });
      tone(s, { ...common, type: 'sawtooth', freq: f, vol: vol * 0.8, detune: 13, filter: { type: BP, freq: 850, q: 0.8 } });
      tone(s, { ...common, type: 'square', freq: f / 2, vol: vol * 0.45, filter: { type: LP, freq: 1100 } });
    }
  },
  /** Teclado de cumbia: brillante, entra desde un poco más abajo y vibra. */
  synth: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      const f = noteToFreq(n);
      const common = { start, dur, attack: 0.008, release: 0.04, hold: true, bend: { from: 0.944, time: 0.045 } };
      tone(s, { ...common, type: 'sawtooth', freq: f, vol, filter: { type: LP, freq: 3400, q: 2.2 }, vibrato: vib(dur, f, 6.5, 0.011, 0.09, 0.2) });
      tone(s, { ...common, type: 'square', freq: f, vol: vol * 0.45, detune: 6, filter: { type: LP, freq: 2600 } });
    }
  },
  /** Sonido punteado y corto (el del cachengue). */
  pluck: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      const f = noteToFreq(n);
      const d = Math.min(Math.max(dur, 0.14), 0.42);
      tone(s, { type: 'square', freq: f, start, dur: d, vol, attack: 0.004, filter: { type: LP, freq: 4200, to: 900, q: 1.4 } });
      tone(s, { type: 'triangle', freq: f * 2, start, dur: d * 0.6, vol: vol * 0.4, attack: 0.004 });
    }
  },
  /** Guitarra eléctrica solista: nasal, con cuerpo una octava abajo. */
  eguitar: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      const f = noteToFreq(n);
      const common = { start, dur, attack: 0.01, release: 0.05, hold: true, bend: { from: 0.97, time: 0.03 } };
      tone(s, { ...common, type: 'sawtooth', freq: f, vol, filter: { type: BP, freq: 1500, q: 0.7 }, vibrato: vib(dur, f, 6, 0.01, 0.12, 0.28) });
      tone(s, { ...common, type: 'square', freq: f, vol: vol * 0.7, filter: { type: LP, freq: 2400, q: 1.5 } });
      tone(s, { ...common, type: 'square', freq: f / 2, vol: vol * 0.3, filter: { type: LP, freq: 1200 } });
    }
  },

  // --- Los que acompañan ---

  /** Piano: golpe claro que se apaga. */
  piano: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      const f = noteToFreq(n);
      const d = Math.min(Math.max(dur, 0.18), 0.6);
      tone(s, { type: 'triangle', freq: f, start, dur: d, vol, attack: 0.003, filter: { type: LP, freq: 3800, to: 900 } });
      tone(s, { type: 'square', freq: f, start, dur: d * 0.5, vol: vol * 0.22, attack: 0.003, filter: { type: LP, freq: 2200 } });
    }
  },
  /** Guitarra criolla: cada cuerda entra un instante después de la anterior (rasgueo). */
  guitar: (s, notes, start, dur, vol) => {
    const d = Math.min(Math.max(dur, 0.14), 0.5);
    notes.forEach((n, i) => {
      const f = noteToFreq(n);
      const t = start + i * 0.011;
      tone(s, { type: 'triangle', freq: f, start: t, dur: d, vol, attack: 0.003 });
      tone(s, { type: 'sawtooth', freq: f, start: t, dur: d * 0.6, vol: vol * 0.35, attack: 0.003, filter: { type: LP, freq: 2600, to: 700 } });
    });
  },
  /** Charango: agudo, finito y muy corto. */
  charango: (s, notes, start, dur, vol) => {
    const d = Math.min(Math.max(dur, 0.09), 0.16);
    notes.forEach((n, i) => {
      tone(s, { type: 'square', freq: noteToFreq(n), start: start + i * 0.007, dur: d, vol, attack: 0.002, filter: { type: HP, freq: 600 } });
    });
  },
  /** Guitarra eléctrica rítmica (acordes de quinta). */
  power: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      const f = noteToFreq(n);
      const common = { start, dur, attack: 0.006, release: 0.03, hold: true, filter: { type: LP, freq: 1700, q: 1.2 } };
      tone(s, { ...common, type: 'sawtooth', freq: f, vol });
      tone(s, { ...common, type: 'square', freq: f, vol: vol * 0.6, detune: 8 });
    }
  },
  /** Acorde de bandoneón que se cierra enseguida (el del tango electrónico). */
  stab: (s, notes, start, dur, vol) => {
    const d = Math.min(Math.max(dur, 0.12), 0.22);
    for (const n of notes) {
      tone(s, { type: 'sawtooth', freq: noteToFreq(n), start, dur: d, vol, attack: 0.004, filter: { type: LP, freq: 3200, to: 500, q: 2 } });
    }
  },
  /** Arrastre del contrabajo: sube resbalando y creciendo hasta la nota del tiempo fuerte. */
  arrastre: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      const f = noteToFreq(n);
      const bend = { from: 0.62, time: dur };
      tone(s, { type: 'square', freq: f, start, dur, vol, attack: dur * 0.7, bend, filter: { type: LP, freq: 600, q: 1 } });
      tone(s, { type: 'sine', freq: f, start, dur, vol: vol * 0.8, attack: dur * 0.7, bend });
    }
  },
  /**
   * Bajo grave y largo, que cae desde arriba (el del cachengue). La octava y la onda cuadrada
   * le dan armónicos: en un parlante chico (un celular) la nota grave sola no se oye.
   */
  sub: (s, notes, start, dur, vol) => {
    for (const n of notes) {
      const f = noteToFreq(n);
      tone(s, { type: 'sine', freq: f, start, dur, vol, attack: 0.004, release: 0.08, hold: true, bend: { from: 1.8, time: 0.035 } });
      tone(s, { type: 'triangle', freq: f * 2, start, dur: Math.min(dur, 0.3), vol: vol * 0.4, attack: 0.004 });
      tone(s, { type: 'square', freq: f, start, dur: Math.min(dur, 0.3), vol: vol * 0.2, attack: 0.004, filter: { type: LP, freq: 500, q: 0.8 } });
    }
  },

  // --- Percusión (no usa las notas, salvo el tom) ---

  kick: (s, _notes, start, _dur, vol) => {
    tone(s, { type: 'sine', freq: 150, to: 42, start, dur: 0.16, vol, attack: 0.002 });
    noise(s, { start, dur: 0.012, vol: vol * 0.5, filter: LP, freq: 3000 });
  },
  openhat: (s, _notes, start, _dur, vol) => {
    noise(s, { start, dur: 0.16, vol, filter: HP, freq: 6500 });
  },
  /** Palmas: tres chasquidos pegados y la cola. */
  clap: (s, _notes, start, _dur, vol) => {
    for (let i = 0; i < 3; i++) noise(s, { start: start + i * 0.011, dur: 0.02, vol: vol * 0.7, filter: BP, freq: 1250, q: 1.3 });
    noise(s, { start: start + 0.03, dur: 0.09, vol: vol * 0.8, filter: BP, freq: 1100, q: 0.9 });
  },
  /** Parche del bombo legüero: grave y con cuerpo. */
  bombo: (s, _notes, start, _dur, vol) => {
    tone(s, { type: 'sine', freq: 105, to: 58, start, dur: 0.3, vol, attack: 0.003 });
    noise(s, { start, dur: 0.06, vol: vol * 0.5, filter: LP, freq: 260 });
  },
  /** Aro del bombo: el "tac" de la madera. */
  rim: (s, _notes, start, _dur, vol) => {
    noise(s, { start, dur: 0.028, vol, filter: BP, freq: 1700, q: 2.5 });
    tone(s, { type: 'triangle', freq: 820, to: 700, start, dur: 0.03, vol: vol * 0.6 });
  },
  /** Bombo de murga (el platillo va aparte). */
  murga: (s, _notes, start, _dur, vol) => {
    tone(s, { type: 'sine', freq: 88, to: 44, start, dur: 0.34, vol, attack: 0.003 });
    noise(s, { start, dur: 0.08, vol: vol * 0.45, filter: LP, freq: 200 });
  },
  platillo: (s, _notes, start, _dur, vol) => {
    noise(s, { start, dur: 0.2, vol, filter: HP, freq: 5200 });
    noise(s, { start, dur: 0.06, vol: vol * 0.6, filter: BP, freq: 3400, q: 0.8 });
  },
  redoblante: (s, _notes, start, _dur, vol) => {
    noise(s, { start, dur: 0.06, vol, filter: BP, freq: 2600, q: 0.7 });
    noise(s, { start, dur: 0.03, vol: vol * 0.6, filter: HP, freq: 6000 });
  },
  /** Güiro, el raspado corto. */
  guiro: (s, _notes, start, _dur, vol) => {
    noise(s, { start, dur: 0.04, vol, filter: BP, freq: 4200, q: 2.2 });
  },
  /** Güiro, el raspado largo (tres dientes seguidos). */
  guiroLong: (s, _notes, start, _dur, vol) => {
    for (let i = 0; i < 3; i++) noise(s, { start: start + i * 0.028, dur: 0.03, vol: vol * (0.7 + 0.15 * i), filter: BP, freq: 3800 + i * 250, q: 2.2 });
  },
  cowbell: (s, _notes, start, _dur, vol) => {
    tone(s, { type: 'square', freq: 545, start, dur: 0.11, vol: vol * 0.6, attack: 0.002, filter: { type: BP, freq: 900, q: 1.5 } });
    tone(s, { type: 'square', freq: 815, start, dur: 0.11, vol: vol * 0.5, attack: 0.002, filter: { type: BP, freq: 900, q: 1.5 } });
  },
  /** Clave o madera (el palo contra la caja del tambor). */
  clave: (s, _notes, start, _dur, vol) => {
    tone(s, { type: 'sine', freq: 2350, start, dur: 0.045, vol, attack: 0.001 });
    tone(s, { type: 'triangle', freq: 1180, start, dur: 0.03, vol: vol * 0.4, attack: 0.001 });
  },
  /** Tambores de candombe: chico (agudo), repique (medio) y piano (grave). */
  chico: (s, _notes, start, _dur, vol) => {
    tone(s, { type: 'sine', freq: 540, to: 430, start, dur: 0.07, vol, attack: 0.002 });
    noise(s, { start, dur: 0.02, vol: vol * 0.5, filter: BP, freq: 2400, q: 1.2 });
  },
  repique: (s, _notes, start, _dur, vol) => {
    tone(s, { type: 'sine', freq: 390, to: 300, start, dur: 0.1, vol, attack: 0.002 });
    noise(s, { start, dur: 0.025, vol: vol * 0.5, filter: BP, freq: 1900, q: 1.2 });
  },
  tpiano: (s, _notes, start, _dur, vol) => {
    tone(s, { type: 'sine', freq: 150, to: 82, start, dur: 0.22, vol, attack: 0.003 });
    noise(s, { start, dur: 0.03, vol: vol * 0.35, filter: LP, freq: 500 });
  },
  /** Tom o timbal: la nota dice qué tan agudo suena ("x" = uno medio). */
  tom: (s, notes, start, _dur, vol) => {
    const f = notes.length ? noteToFreq(notes[0]) : 160;
    tone(s, { type: 'sine', freq: f * 1.35, to: f, start, dur: 0.16, vol, attack: 0.002 });
    noise(s, { start, dur: 0.02, vol: vol * 0.35, filter: BP, freq: 1500, q: 1 });
  },
  /** Silbato de murga. */
  whistle: (s, _notes, start, dur, vol) => {
    const d = Math.max(dur * 0.9, 0.09);
    tone(s, { type: 'sine', freq: 2900, start, dur: d, vol, attack: 0.006, release: 0.03, hold: true, vibrato: { rate: 34, depth: 150, delay: 0 } });
    noise(s, { start, dur: d, vol: vol * 0.3, filter: BP, freq: 3000, q: 3 });
  },
  /** Chasquido: la mano apagando las cuerdas de la guitarra. */
  chasquido: (s, _notes, start, _dur, vol) => {
    noise(s, { start, dur: 0.03, vol, filter: BP, freq: 2800, q: 1.1 });
  },
} satisfies Record<string, Voice>;

export type InstrumentName = keyof typeof INSTRUMENTS;

export const INSTRUMENT_NAMES = Object.keys(INSTRUMENTS) as InstrumentName[];

export function playInstrument(s: SynthContext, inst: InstrumentName, notes: string[], start: number, dur: number, vol: number): void {
  INSTRUMENTS[inst](s, notes, start, dur, vol);
}
