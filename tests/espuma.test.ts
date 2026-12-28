import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { EspumaRun, type EspumaEvent, type EspumaInput } from '../src/espuma/EspumaRun';
import { ESPUMA, HITS, MAX_COINS, MIN_TIME, WAVES } from '../src/espuma/espumaTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const REST: EspumaInput = { x: 0, fire: false };
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** `eye`: desde qué altura ve venir el barro; `lag`: cada cuánto decide; `miss`: cuánto le erra; `vary`: de una persona a otra. */
function play(seed: number, { eye = 110, lag = 0.03, miss = 0, vary = 0 } = {}) {
  const run = new EspumaRun(seed);
  const rng = new RNG(seed + 77);
  const skill = 1 + vary * (rng.next() * 2 - 1);
  const events: EspumaEvent[] = [];
  let [wait, goal, off] = [0, 240, 0];
  while (run.phase !== 'won' && run.phase !== 'lost' && run.time < 600) {
    if ((wait -= DT) <= 0) {
      wait = lag * skill * (0.6 + 0.8 * rng.next());
      off = (rng.next() * 2 - 1) * miss * skill;
      const near = run.muds.filter((m) => m.y > eye * skill && Math.abs(m.x - run.x) < 22).sort((a, b) => b.y - a.y)[0];
      if (near) {
        // Se corre para el lado más corto que no tenga otra bombita.
        const free = [near.x - 25, near.x + 25].filter((x) => x > ESPUMA.me.min && x < ESPUMA.me.max && !run.muds.some((m) => m !== near && m.y > eye && Math.abs(m.x - x) < 15));
        goal = free.sort((a, b) => Math.abs(a - run.x) - Math.abs(b - run.x))[0] ?? near.x + 30;
      } else {
        const aim = run.foes.map((f) => { const p = run.place(f); return { x: p.x + run.dir * run.pace * ((ESPUMA.me.y - 34 - p.y) / ESPUMA.shot.speed), y: p.y }; });
        aim.sort((a, b) => Math.abs(a.x - run.x) - a.y * 0.8 - (Math.abs(b.x - run.x) - b.y * 0.8));
        goal = (aim[0]?.x ?? 240) - 5 + off;
      }
    }
    const d = goal - run.x;
    events.push(...run.step(DT, { x: Math.abs(d) < 3 ? 0 : Math.sign(d), fire: true }));
  }
  return { run, events };
}
const share = (runs: EspumaRun[], ok: (r: EspumaRun) => boolean) => runs.filter(ok).length / runs.length;
const table = (runs: EspumaRun[]) => runs.slice(0, 40).map((r) => `${r.phase[0]}${r.stars}*/${r.wave + 1}/${r.faults}f/${Math.round(r.time)}s`).join(' ');
const HUMAN = { eye: 172, lag: 0.3, miss: 16, vary: 0.28 };

describe('la guerra de espuma', () => {
  it('con reflejos se gana con todas las estrellas; a paso de persona, cuesta', () => {
    const good = seeds(40).map((s) => play(s).run);
    const human = seeds(120).map((s) => play(s, HUMAN).run);
    expect(share(good, (r) => r.stars === 3), table(good)).toBeGreaterThan(0.7);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeGreaterThan(0.6);
    expect(share(human, (r) => r.phase === 'won'), table(human)).toBeLessThan(0.97);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeGreaterThan(0.08);
    expect(share(human, (r) => r.stars === 3), table(human)).toBeLessThan(0.55);
  });

  it('quieto no se gana, tire o no tire', () => {
    for (const s of seeds(20)) for (const fire of [false, true]) {
      const run = new EspumaRun(s);
      while (run.phase !== 'lost' && run.phase !== 'won' && run.time < 600) run.step(DT, { x: 0, fire });
      expect(run.phase, `semilla ${s}`).toBe('lost');
    }
  });

  it('el pomo tira uno cada tanto, por más que se apriete, y tres por toque', () => {
    const one = new EspumaRun(3);
    let three = one.step(DT, { x: 0, fire: true }).filter((e) => e.type === 'shot').length;
    for (let t = 0; t < 2; t += DT) three += one.step(DT, REST).filter((e) => e.type === 'shot').length;
    expect(three).toBe(ESPUMA.shot.burst);
    const run = new EspumaRun(3);
    let shots = 0;
    for (let t = 0; t < 1; t += DT) shots += run.step(DT, { x: 0, fire: true }).filter((e) => e.type === 'shot').length;
    expect(shots).toBe(Math.ceil(1 / ESPUMA.shot.every));
  });

  it('los de galera aguantan dos chorritos y el rey, muchos', () => {
    expect(HITS).toMatchObject({ comun: 1, galera: 2 });
    const run = new EspumaRun(3);
    const foe = { kind: 'galera' as const, dx: 0, dy: 0, hits: 2 };
    run.foes = [foe, { kind: 'comun', dx: 120, dy: 0, hits: 1 }];
    const hit = () => { run.shots = [{ x: run.at.x, y: run.at.y + 13 }]; return run.step(DT, REST).filter((e) => e.type === 'hit')[0]; };
    expect(hit()).toMatchObject({ out: false });
    expect(hit()).toMatchObject({ out: true });
    expect(run.foes).toHaveLength(1);
  });

  it('la formación baja en cada punta, y si llega al cordón cuesta una vida y retrocede', () => {
    const run = new EspumaRun(5);
    const seen: EspumaEvent['type'][] = [];
    let y = run.at.y;
    let max = y;
    while (!seen.includes('reach')) {
      run.muds = [];
      seen.push(...run.step(DT, REST).map((e) => e.type));
      if (!seen.includes('reach')) { expect(run.at.y).toBeGreaterThanOrEqual(y); y = run.at.y; max = Math.max(max, y); }
    }
    expect(run.faults).toBe(1);
    expect(run.at.y).toBeLessThan(max);
  });

  it('la valla para el barro hasta que se rompe; después de un baldazo hay un respiro', () => {
    const run = new EspumaRun(5);
    const [x] = ESPUMA.fences.at;
    for (let i = 0; i < ESPUMA.fences.hits; i++) {
      run.muds = [{ x, y: ESPUMA.fences.y }];
      run.step(DT, REST);
    }
    expect(run.fences[0]).toBe(0);
    run.x = x;
    const splash = () => { run.muds = [{ x, y: ESPUMA.me.y - 8 }]; run.step(DT, REST); };
    splash();
    expect(run.faults).toBe(1);
    splash();
    expect(run.faults).toBe(1);
  });

  it('nada pasa de los topes del ranking', () => {
    expect(MIN_TIME).toBeGreaterThan(30);
    expect(WAVES).toHaveLength(8);
    for (const s of seeds(20)) for (const how of [{}, HUMAN]) {
      const { run } = play(s, how);
      expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
      if (run.phase === 'won') expectInLimits('espuma', run);
    }
  });
});
