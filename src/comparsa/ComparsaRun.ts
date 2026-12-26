import { RNG } from '../core/rng';
import { CLOSING, COMPARSA, PATTERNS, SECTIONS, SONG_SECS, STEP_SECS } from './comparsaTuning';

export type Hand = 'mano' | 'palo';
/** `salto`: los dos golpes de una vez (la barra espaciadora). */
export type Press = Hand | 'salto';
export interface Note {
  id: number;
  kind: Hand | 'sorete';
  /** En qué paso del tema cae, y en qué segundo. */
  step: number;
  t: number;
  /** La toca el jefe de cuerda: sólo hay que escucharla. */
  jefe: boolean;
  coin: boolean;
  state: 'viene' | 'justo' | 'bien' | 'mal' | 'perdonado';
}
export type ComparsaEvent =
  | { type: 'win' | 'lost' | 'aire' }
  | { type: 'section'; shout: string }
  | { type: 'jefe'; note: Note }
  | { type: 'hit'; note: Note; press: Press }
  | { type: 'miss'; note: Note; why: 'tarde' | 'cambiado' | 'pisado' }
  | { type: 'crew'; crew: number; joined: boolean };

const { window: win, joy, crew: people, stepsPerBar, stars, points } = COMPARSA;
const KIND: Record<string, Note['kind']> = { M: 'mano', P: 'palo', S: 'sorete' };

/** El último toque del compás, en pasos (-1 si no hay). */
const lastStep = (bar: string): number => Math.max(...[...bar].map((c, i) => (c === '.' ? -1 : i)), -1);

/** Los compases del tema: los propios y los del jefe. Cambian en cada partida. */
export function buildBars(rng: RNG): { pattern: string; jefe: boolean; section: number }[] {
  const out: { pattern: string; jefe: boolean; section: number }[] = [];
  SECTIONS.forEach(({ name, bars, kinds, call }, section) => {
    let asked = '';
    for (let i = 0; i < bars; i++) {
      const before = out[out.length - 1];
      let pattern = '........';
      if (name === 'cierre') pattern = CLOSING[i];
      else if (call && i % 2 === 1) pattern = asked;
      else if (kinds.length) {
        const kind = call ? kinds[0] : kinds[i % kinds.length];
        // Que no se repita el compás anterior, y que antes de un sorete haya tiempo de juntar las manos.
        const fits = PATTERNS[kind].filter((p) => p !== before?.pattern && p !== asked && !(p[0] === 'S' && lastStep(before.pattern) > 4));
        pattern = fits.length ? rng.pick(fits) : rng.pick(PATTERNS.facil);
        asked = pattern;
      }
      out.push({ pattern, jefe: !!call && i % 2 === 0, section });
    }
  });
  return out;
}

/** La lógica de la comparsa, sin dibujos: la maneja la escena y la toca un robot en las pruebas. */
export class ComparsaRun {
  time = 0;
  phase: 'play' | 'won' | 'lost' = 'play';
  joy: number = joy.start;
  coins = 0;
  streak = 0;
  best = 0;
  justos = 0;
  bienes = 0;
  /** Los errores: los que pasaron de largo, los cambiados y los soretes pisados. */
  misses = 0;
  /** Cuántos vecinos se sumaron a bailar. */
  crew = 0;
  readonly length = SONG_SECS;
  readonly notes: Note[] = [];
  /** Los toques que le corresponden al jugador. */
  readonly mine: number;
  private readonly shouts: { t: number; text: string }[] = [];
  /** El primer toque sin resolver: los de antes ya pasaron. */
  private next = 0;
  private half: { press: Hand; t: number; note: Note } | null = null;
  private graceUntil = -1;

  constructor(seed: number) {
    const rng = new RNG(seed);
    let last = -1;
    buildBars(rng).forEach(({ pattern, jefe, section }, bar) => {
      const { shout } = SECTIONS[section];
      if (section !== last && shout) this.shouts.push({ t: Math.max(0, (bar - 1.6) * stepsPerBar * STEP_SECS), text: shout });
      last = section;
      [...pattern].forEach((c, i) => {
        const step = bar * stepsPerBar + i;
        if (c !== '.') this.notes.push({ id: this.notes.length, kind: KIND[c], step, t: step * STEP_SECS, jefe, coin: false, state: 'viene' });
      });
    });
    const mine = this.notes.filter((n) => !n.jefe);
    this.mine = mine.length;
    // Las monedas, repartidas parejo a lo largo del recorrido.
    for (let i = 0; i < COMPARSA.coins; i++) {
      const [a, b] = [i, i + 1].map((k) => Math.floor((k * mine.length) / COMPARSA.coins));
      mine[rng.int(a, b - 1)].coin = true;
    }
    this.crew = this.crewFor();
  }

  /** De 0 a 1: los toques justos valen uno y los que entran raspando, un poco menos. */
  get accuracy(): number {
    return (this.justos + 0.7 * this.bienes) / this.mine;
  }

  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + stars.filter((s) => this.accuracy >= s).length;
  }

  get score(): number {
    return points.arrive + Math.round(points.rhythm * this.accuracy) + this.coins * points.coin;
  }

  /** Después de una pausa: lo que llega enseguida se perdona. */
  forgive(): void {
    this.graceUntil = this.time + COMPARSA.grace;
    this.half = null;
  }

  step(dt: number, presses: readonly Press[] = []): ComparsaEvent[] {
    if (this.phase !== 'play') return [];
    const events: ComparsaEvent[] = [];
    this.time += dt;
    while (this.shouts.length && this.shouts[0].t <= this.time) events.push({ type: 'section', shout: this.shouts.shift()!.text });
    for (const press of presses) this.press(press, events);
    this.expire(events);
    this.updateCrew(events);
    if (this.joy <= 0) {
      this.phase = 'lost';
      events.push({ type: 'lost' });
    } else if (this.time >= this.length) {
      this.phase = 'won';
      events.push({ type: 'win' });
    }
    return events;
  }

  private reach(note: Note): number {
    return note.kind === 'sorete' ? win.salto : win.bien;
  }

  /** El toque pendiente más cercano a este momento, si alguno está a tiro. */
  private near(): Note | null {
    let best: Note | null = null;
    for (let i = this.next; i < this.notes.length; i++) {
      const n = this.notes[i];
      if (n.t > this.time + win.salto) break;
      if (n.jefe || n.state !== 'viene' || Math.abs(n.t - this.time) > this.reach(n)) continue;
      if (!best || Math.abs(n.t - this.time) < Math.abs(best.t - this.time)) best = n;
    }
    return best;
  }

  private press(press: Press, events: ComparsaEvent[]): void {
    const { half } = this;
    if (half && half.press !== press && press !== 'salto' && this.time - half.t <= COMPARSA.both) return this.hit(half.note, half.t, 'salto', events);
    const note = this.near();
    if (!note) {
      this.cheer(joy.aire);
      events.push({ type: 'aire' });
    } else if (note.kind !== 'sorete') {
      if (press === note.kind) this.hit(note, this.time, press, events);
      else this.miss(note, 'cambiado', events);
    } else if (press === 'salto') this.hit(note, this.time, press, events);
    else this.half = { press, t: this.time, note };
  }

  private hit(note: Note, at: number, press: Press, events: ComparsaEvent[]): void {
    const exact = Math.abs(note.t - at) <= win.justo;
    note.state = exact ? 'justo' : 'bien';
    if (exact) this.justos++;
    else this.bienes++;
    this.best = Math.max(this.best, ++this.streak);
    if (note.coin) this.coins++;
    this.half = null;
    this.cheer(exact ? joy.justo : joy.bien);
    events.push({ type: 'hit', note, press });
  }

  private miss(note: Note, why: 'tarde' | 'cambiado' | 'pisado', events: ComparsaEvent[]): void {
    note.state = 'mal';
    this.misses++;
    this.streak = 0;
    const learning = note.step < COMPARSA.learn * stepsPerBar;
    this.cheer((why === 'pisado' ? joy.sorete : joy.error) * (learning ? 0.5 : 1));
    events.push({ type: 'miss', note, why });
  }

  /** Lo que ya no se llega a tocar. */
  private expire(events: ComparsaEvent[]): void {
    for (; this.next < this.notes.length; this.next++) {
      const n = this.notes[this.next];
      if (n.jefe) {
        if (this.time < n.t) break;
        n.state = 'justo';
        events.push({ type: 'jefe', note: n });
      } else if (n.state === 'viene') {
        // Con un golpe del salto ya dado, se espera al otro.
        const wait = this.half?.note === n ? Math.max(n.t + win.salto, this.half.t + COMPARSA.both) : n.t + this.reach(n);
        if (this.time <= wait) break;
        if (n.t <= this.graceUntil) n.state = 'perdonado';
        else this.miss(n, n.kind === 'sorete' ? 'pisado' : 'tarde', events);
      }
    }
  }

  private cheer(by: number): void {
    this.joy = Math.min(100, Math.max(0, this.joy + by));
  }

  private crewFor(): number {
    const up = Math.floor((this.joy - people.from) / people.every) + 1;
    // Para que no entren y salgan todo el tiempo, se van recién un poco más abajo.
    const down = Math.floor((this.joy + people.slack - people.from) / people.every) + 1;
    return Math.min(people.max, Math.max(0, up, Math.min(this.crew, down)));
  }

  private updateCrew(events: ComparsaEvent[]): void {
    const crew = this.crewFor();
    if (crew === this.crew) return;
    const joined = crew > this.crew;
    this.crew = crew;
    events.push({ type: 'crew', crew, joined });
  }
}
