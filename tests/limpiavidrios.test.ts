import { describe, expect, it } from 'vitest';
import { buildFacade, cruiseAt, LIMPIA_LEVEL, limpiaLevel, PICKUPS } from '../src/limpiavidrios/facade';
import { LimpiaRun, type LimpiaInput } from '../src/limpiavidrios/LimpiaRun';
import { LIMPIA } from '../src/limpiavidrios/limpiaTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 60;
const VIEW = 270 - LIMPIA.screenY;
const still: LimpiaInput = { x: 0, y: 0, jump: false };

/** Una copia para probar qué pasaría, sólo con lo que ya se ve en la pantalla. */
function peek(run: LimpiaRun): LimpiaRun {
  const seen = (y: number) => y > run.y - 330 && y < run.y + VIEW + 10;
  const copy = Object.assign(Object.create(LimpiaRun.prototype) as LimpiaRun, run);
  return Object.assign(copy, { things: run.things.filter((h) => !h.done && seen(h.y) && (h.awake || h.kind === 'postigo')).map((h) => ({ ...h })), windows: run.windows.filter((w) => w.clean < 1 && seen(w.y)).map((w) => ({ ...w })) });
}
interface Plan { x: number; kick: number; y: number }
const drive = (run: LimpiaRun, plan: Plan, t: number): LimpiaInput => ({ x: Math.max(-1, Math.min(1, (plan.x - run.x - run.vx * 0.14) / 14)), y: plan.y, jump: plan.kick >= 0 && Math.abs(t - plan.kick) < DT / 2 });
const PLANS: Plan[] = [0, -1].flatMap((y) => LIMPIA.columns.flatMap((x) => [-1, 0, 0.2, 0.4].map((kick) => ({ x, y, kick }))));

function choose(run: LimpiaRun): Plan {
  let best = PLANS[0];
  let top = -Infinity;
  for (const plan of PLANS) {
    if (run.off && plan.kick >= 0) continue;
    const sim = peek(run);
    let score = -(plan.kick >= 0 ? 2 : 0) + plan.y * 0.5 - Math.abs(plan.x - run.x) * 0.002 - Math.abs(plan.x - 240) * 0.001;
    for (let i = 0; i < 96; i++) {
      for (const e of sim.step(DT, drive(sim, plan, i * DT))) {
        if (e.type === 'hit') score -= 100 - i;
        else if (e.type === 'clean') score += 6;
        else if (e.type === 'pickup') score += 0.6;
      }
    }
    if (score > top) [top, best] = [score, plan];
  }
  return best;
}

function play(seed: number): LimpiaRun {
  const run = new LimpiaRun(limpiaLevel(seed));
  let plan = choose(run);
  let since = 0;
  for (let i = 0; i < 60 * 120 && run.phase === 'down'; i++) {
    if (since > 0.12 && !(plan.kick >= 0 && since < plan.kick + DT)) {
      plan = choose(run);
      since = 0;
    }
    run.step(DT, drive(run, plan, since));
    since += DT;
  }
  if (seed === LIMPIA_LEVEL.seed) expectInLimits('limpiavidrios', run);
  return run;
}

describe('el nivel del limpiavidrios', () => {
  it('es siempre el mismo edificio', () => {
    expect(limpiaLevel()).toEqual(limpiaLevel());
    expect(buildFacade(20, 1)).not.toEqual(buildFacade(20, 2));
  });

  it('se puede bajar con tres estrellas, viendo sólo lo que entra en la pantalla', () => {
    for (const seed of [LIMPIA_LEVEL.seed, 1, 2]) {
      const run = play(seed);
      expect(run.phase, `semilla ${seed}`).toBe('won');
      if (seed === LIMPIA_LEVEL.seed) expect(run.stars).toBe(3);
    }
  }, 60_000);

  it('sin tocar nada se corta la soga', () => {
    const run = new LimpiaRun(limpiaLevel());
    for (let i = 0; i < 60 * 120; i++) run.step(DT, still);
    expect(run.phase).toBe('lost');
    expect(run.stars).toBe(0);
  });

  it('nada fijo tapa la ventana sucia que toca, y las de al lado del camino alcanzan', () => {
    const { dirty, things, length } = limpiaLevel();
    for (let f = 1; f < LIMPIA.floors - 1; f++) expect(dirty.some((d) => d.floor === f), `piso ${f}`).toBe(true);
    for (const h of things) if (!h.low && !h.wake && !PICKUPS.includes(h.kind)) expect(LIMPIA.columns.some((x) => Math.abs(x - h.x) > h.rx + LIMPIA.body.rx), h.kind).toBe(true);
    for (const h of things) expect(h.y).toBeLessThan(length);
  });

  it('se hamaca, frena, suelta y patea la pared', () => {
    expect(cruiseAt(1)).toBeGreaterThan(cruiseAt(0) * 1.5);
    const go = (input: LimpiaInput, seconds = 2) => {
      const run = new LimpiaRun({ length: 9000, dirty: [], things: [] });
      for (let i = 0; i < seconds * 60; i++) run.step(DT, input);
      return run;
    };
    expect(go({ ...still, y: 1 }).y).toBeGreaterThan(go(still).y + 20);
    expect(go({ ...still, y: -1 }).y).toBeLessThan(go(still).y - 20);
    expect(go({ ...still, x: -1 }).x).toBe(LIMPIA.minX);
    expect(go({ ...still, x: 1 }).x).toBe(LIMPIA.maxX);
    const run = new LimpiaRun({ length: 9000, dirty: [], things: [] });
    expect(run.step(DT, { ...still, jump: true })).toEqual([{ type: 'kick' }]);
    let top = 0;
    for (let i = 0; i < 90 && run.off; i++) {
      run.step(DT, still);
      top = Math.max(top, run.z);
    }
    expect(top).toBeGreaterThan(20);
    expect(run.z).toBe(0);
  });

  it('el rollo de soga devuelve una hebra, sin pasarse', () => {
    const thing = { kind: 'ovillo' as const, x: 240, y: 10, rx: 14, ry: 14, low: false, vx: 0, vy: 0, wake: 0, look: 0 };
    const run = new LimpiaRun({ length: 9000, dirty: [], things: [thing, { ...thing, y: 20 }] });
    run.rope = 3;
    for (let i = 0; i < 60; i++) run.step(DT, still);
    expect(run.rope).toBe(LIMPIA.rope);
  });
});
