import { describe, expect, it } from 'vitest';
import { barrioMusicKey, styleMusicKey, trackFor } from '../src/audio/catalog';
import { GAME_TRACK, MILONGA_CHORD, TRACKS, type Track } from '../src/audio/music';
import { STYLES, STYLE_IDS, buildStyle, isStyleId, loopSeconds } from '../src/audio/styles';
import { INSTRUMENT_NAMES } from '../src/audio/synth';
import { BARS, CHORDS, FORM, MELODY_STEPS, chordTones, isNote, melodyBars, midiToNote, noteToMidi, secondVoiceBars, type MelodyKind } from '../src/audio/theme';
import { BARRIO_MUSIC, barrioMusic } from '../src/data/barrioMusic';
import { BARRIOS, seedFromString } from '../src/data/campaign';

/** Las notas de un token ("D4+F4+A4!" → [62, 65, 69]); vacío si es un golpe, un silencio o una nota sostenida. */
function pitches(token: string): number[] {
  const body = token.replace(/[!,]$/, '');
  if (body === '.' || body === '-' || body === 'x') return [];
  return body.split('+').map(noteToMidi);
}

/** Las notas de la melodía, en orden y sin las duraciones. */
function tune(kind: MelodyKind): number[][] {
  return melodyBars(kind).map((bar) => bar.flatMap(pitches));
}

const pc = (midi: number): number => ((midi % 12) + 12) % 12;

describe('el tema', () => {
  it('tiene 24 compases y una melodía para cada compás', () => {
    expect(BARS).toBe(24);
    for (const kind of ['binary', 'vals', 'seisOcho'] as const) {
      const bars = melodyBars(kind);
      expect(bars).toHaveLength(BARS);
      for (const bar of bars) expect(bar).toHaveLength(MELODY_STEPS[kind]);
    }
  });

  it('en tres tiempos canta las mismas notas que la milonga, compás por compás', () => {
    const original = tune('binary');
    expect(tune('vals')).toEqual(original);
    expect(tune('seisOcho')).toEqual(original);
  });

  it('ningún compás empieza sosteniendo una nota del anterior', () => {
    for (const kind of ['binary', 'vals', 'seisOcho'] as const) {
      for (const bar of melodyBars(kind)) expect(bar[0]).not.toBe('-');
    }
  });

  it('los acordes cerrados son los de la milonga original', () => {
    for (const [name, pattern] of Object.entries(MILONGA_CHORD)) {
      const written = pattern.split(/\s+/).find((t) => t.includes('+'))!;
      expect(CHORDS[name as keyof typeof CHORDS].voicing.map(midiToNote).join('+')).toBe(written);
    }
  });

  it('la segunda voz va entre una tercera y una sexta abajo, y sobre una nota del acorde canta otra nota del acorde', () => {
    const wrong: string[] = [];
    const second = secondVoiceBars();
    tune('binary').forEach((notes, i) => {
      const tones = chordTones(FORM[i]);
      expect(second[i]).toHaveLength(notes.length);
      notes.forEach((midi, n) => {
        const below = second[i][n];
        const ok = midi - below >= 3 && midi - below <= 9 && (!tones.has(pc(midi)) || tones.has(pc(below)));
        if (!ok) wrong.push(`compás ${i + 1}: ${midiToNote(midi)} con ${midiToNote(below)}`);
      });
    });
    expect(wrong).toEqual([]);
  });

  it('la segunda voz acompaña a la melodía: dentro de una sección no pega saltos mucho más grandes que ella', () => {
    const wrong: string[] = [];
    const melody = tune('binary');
    const second = secondVoiceBars();
    let prev: { midi: number; below: number } | null = null;
    melody.forEach((notes, i) => {
      if (i % 8 === 0) prev = null;
      notes.forEach((midi, n) => {
        const below = second[i][n];
        if (prev && Math.abs(below - prev.below - (midi - prev.midi)) > 3) wrong.push(`compás ${i + 1}: ${midiToNote(prev.below)} → ${midiToNote(below)} con la melodía ${midiToNote(prev.midi)} → ${midiToNote(midi)}`);
        prev = { midi, below };
      });
    });
    expect(wrong).toEqual([]);
  });
});

describe('los géneros', () => {
  const tracks = STYLE_IDS.map((id) => [id, buildStyle(id)] as const);

  it('la milonga sin variaciones es la original, sin tocar', () => {
    expect(buildStyle('milonga')).toBe(GAME_TRACK);
    expect(trackFor('game')).toBe(GAME_TRACK);
    expect(trackFor(barrioMusicKey('versalles'))).toBe(GAME_TRACK);
  });

  it('la milonga escrita como arreglo da las mismas notas que la original', () => {
    // Con un tempo apenas distinto se arma desde el arreglo (si no, devuelve la original).
    const rebuilt = buildStyle('milonga', { bpm: GAME_TRACK.bpm + 1 });
    expect(rebuilt.length).toBe(GAME_TRACK.length);
    expect(rebuilt.channels.map((c) => [c.inst, c.vol])).toEqual(GAME_TRACK.channels.map((c) => [c.inst, c.vol]));
    rebuilt.channels.forEach((channel, n) => {
      const original = GAME_TRACK.channels[n].steps;
      const steps = Array.from({ length: GAME_TRACK.length }, (_, s) => original[s % original.length]);
      expect(channel.steps).toEqual(steps);
    });
  });

  it.each(tracks)('%s: todas las partes miden lo mismo y sólo usan instrumentos que existen', (_id, track) => {
    expect(track.length % BARS).toBe(0);
    for (const channel of track.channels) {
      expect(INSTRUMENT_NAMES).toContain(channel.inst);
      expect(track.length % channel.steps.length).toBe(0);
      expect(channel.vol).toBeGreaterThan(0);
    }
  });

  it.each(tracks)('%s: todos los pasos son notas, golpes, silencios o notas sostenidas', (_id, track) => {
    const wrong: string[] = [];
    for (const channel of track.channels) {
      for (const token of channel.steps) {
        const body = token.replace(/[!,]$/, '');
        const ok = body === '.' || body === '-' || body === 'x' || body.split('+').every(isNote);
        if (!ok) wrong.push(`"${token}" en ${channel.inst}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it.each(tracks)('%s: alguien canta la melodía del tema en cada compás, nota por nota', (id, track) => {
    const def = STYLES[id];
    const size = def.stepsPerBar;
    const expected = tune(def.melody);
    for (let bar = 0; bar < BARS; bar++) {
      const sung = track.channels.some((channel) => {
        const steps = Array.from({ length: size }, (_, s) => channel.steps[(bar * size + s) % channel.steps.length]);
        // Sólo cuentan las partes de una sola voz (un acorde no es la melodía).
        if (steps.some((t) => t.includes('+') || t.startsWith('x'))) return false;
        const notes = steps.flatMap(pitches);
        return notes.length === expected[bar].length && notes.every((n, k) => n === expected[bar][k]);
      });
      expect(sung, `compás ${bar + 1}`).toBe(true);
    }
  });

  it.each(tracks)('%s: el bajo y los acordes del acompañamiento son del acorde del compás', (id, track) => {
    const size = STYLES[id].stepsPerBar;
    const wrong: string[] = [];
    for (const channel of track.channels) {
      if (!['bass', 'sub', 'chord', 'piano', 'guitar', 'charango', 'power', 'stab'].includes(channel.inst)) continue;
      channel.steps.forEach((token, step) => {
        const bar = Math.floor(step / size) % BARS;
        const tones = chordTones(FORM[bar]);
        const notes = pitches(token);
        // Las notas sueltas pueden ser de paso (los remates del piano, la nota que lleva al acorde siguiente).
        if (notes.length < 2) return;
        if (!notes.every((midi) => tones.has(pc(midi)))) wrong.push(`${token} en el compás ${bar + 1} (${FORM[bar]}) de ${channel.inst}`);
      });
    }
    expect(wrong).toEqual([]);
  });

  it.each(tracks)('%s: ninguna nota queda fuera del registro que suena bien', (_id, track) => {
    const wrong: string[] = [];
    for (const channel of track.channels) {
      if (channel.inst === 'tom') continue;
      for (const midi of channel.steps.flatMap(pitches)) {
        if (midi < noteToMidi('F1') || midi > noteToMidi('C7')) wrong.push(`${midiToNote(midi)} en ${channel.inst}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('una vuelta dura entre 18 y 35 segundos', () => {
    for (const [, track] of tracks) {
      expect(loopSeconds(track)).toBeGreaterThan(18);
      expect(loopSeconds(track)).toBeLessThan(35);
    }
  });

  it('transportar el tema mueve todas las notas lo mismo', () => {
    for (const id of STYLE_IDS) {
      const base = id === 'milonga' ? buildStyle(id, { bpm: GAME_TRACK.bpm + 1 }) : buildStyle(id);
      const up = buildStyle(id, { transpose: 2, bpm: base.bpm });
      base.channels.forEach((channel, n) => {
        // La melodía sube tal cual; el acompañamiento puede acomodarse de octava para no salirse de su registro.
        const fold = 'melody' in STYLES[id].parts[n] ? (m: number): number => m : pc;
        const expected = channel.steps.map((token) => pitches(token).map((m) => fold(m + 2)));
        const moved = up.channels[n].steps.map((token) => pitches(token).map(fold));
        expect(moved, `${id}, parte ${n + 1} (${channel.inst})`).toEqual(expected);
      });
    }
  });

  it('el menú y la milonga original siguen como estaban', () => {
    expect(TRACKS.game.bpm).toBe(118);
    expect(TRACKS.game.length).toBe(192);
    expect(TRACKS.menu.bpm).toBe(96);
    expect(TRACKS.menu.length).toBe(128);
    const digest = (track: Track): string => track.channels.map((c) => `${c.inst}:${c.vol}:${c.steps.join(' ')}`).join('|');
    // Huella de todas sus notas: si cambia, cambió cómo suena la música que ya se conoce.
    expect(seedFromString(digest(TRACKS.game))).toBe(1602339888);
    expect(seedFromString(digest(TRACKS.menu))).toBe(1029476058);
  });
});

describe('la música de cada barrio', () => {
  it('todos los barrios tienen su género, y existe', () => {
    for (const barrio of BARRIOS) {
      expect(BARRIO_MUSIC[barrio.id], barrio.id).toBeDefined();
      expect(isStyleId(barrioMusic(barrio.id).style)).toBe(true);
    }
    expect(Object.keys(BARRIO_MUSIC).sort()).toEqual(BARRIOS.map((b) => b.id).sort());
  });

  it('dos barrios seguidos en la campaña no comparten género', () => {
    for (let i = 1; i < BARRIOS.length; i++) {
      expect(barrioMusic(BARRIOS[i].id).style, `${BARRIOS[i - 1].id} y ${BARRIOS[i].id}`).not.toBe(barrioMusic(BARRIOS[i - 1].id).style);
    }
  });

  it('ningún barrio suena igual a otro', () => {
    const seen = new Map<string, string>();
    for (const barrio of BARRIOS) {
      const m = barrioMusic(barrio.id);
      const signature = `${m.style}|${m.transpose ?? 0}|${m.bpm ?? STYLES[m.style].bpm}`;
      expect(seen.get(signature), `${barrio.id} suena igual que ${seen.get(signature)}`).toBeUndefined();
      seen.set(signature, barrio.id);
    }
  });

  it('San Telmo suena a tango y cada barrio arma su tema', () => {
    expect(barrioMusic('san-telmo').style).toBe('tango');
    expect(trackFor(barrioMusicKey('san-telmo'))).toEqual(trackFor(styleMusicKey('tango')));
    for (const barrio of BARRIOS) {
      const track = trackFor(barrioMusicKey(barrio.id));
      expect(track.channels.length).toBeGreaterThan(2);
      expect(loopSeconds(track)).toBeGreaterThan(17);
      expect(loopSeconds(track)).toBeLessThan(36);
    }
  });

  it('un barrio que no está en la lista suena con la milonga original', () => {
    expect(trackFor(barrioMusicKey('barrio-que-no-existe'))).toBe(GAME_TRACK);
  });
});
