import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { CORREO } from '../src/correo/correoTuning';
import { buildingHalf, CorreoRun, type CorreoEvent, type CorreoInput } from '../src/correo/CorreoRun';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const STILL: CorreoInput = { x: 0, y: 0, drop: false };

/**
 * Vuela un poco más alto que el techo que viene, se corre si hay palomas y tira
 * cuando calcula que cae en el medio. `miss`: cuánto le erra al momento (segundos).
 */
function play(seed: number, { miss = 0, blind = false, pigeons = true }: { miss?: number; blind?: boolean; pigeons?: boolean } = {}) {
  const run = new CorreoRun(seed);
  const rng = new RNG(seed + 77);
  const events: CorreoEvent[] = [];
  let target = -1;
  let error = 0;
  while (run.phase === 'fly' && run.time < 120) {
    const roof = run.next;
    let want = 120;
    let drop = false;
    if (roof) {
      if (roof.id !== target) {
        target = roof.id;
        error = rng.range(-miss, miss);
      }
      want = Math.max(100, roof.high + 64);
      // `blind`: tira cuando lo tiene justo abajo, como si no hubiera envión ni viento.
      const falls = blind ? run.x : run.aim(roof.high);
      drop = falls + error * run.vx >= roof.x && falls < roof.x + 40 && run.parcels.length === 0;
    }
    const f = pigeons ? run.flocks.map((q) => run.flockAt(q)).find((q) => q.x > run.x - 30 && q.x < run.x + 210) : undefined;
    if (f && Math.abs(f.z - want) < 34) want = f.z > 120 ? f.z - 36 : f.z + 36;
    if (roof && Math.abs(roof.x - run.x) < 150) want = Math.max(want, roof.high + 22);
    events.push(...run.step(DT, { x: 0, y: Math.max(-1, Math.min(1, (run.z - want) / 8)), drop }));
  }
  return { run, events };
}

describe('el correo aéreo, jugado', () => {
  const sharp = seeds(40).map((s) => play(s, { miss: 0.12 }).run);
  const casual = seeds(40).map((s) => play(s, { miss: 0.32, pigeons: false }).run);

  it('quien apunta bien junta las tres estrellas', () => {
    expect(sharp.filter((r) => r.stars === 3).length).toBeGreaterThan(34);
  });

  it('a ojo casi siempre alcanza, pero cuesta la tercera', () => {
    expect(casual.filter((r) => r.stars >= 1).length).toBeGreaterThan(32);
    expect(casual.filter((r) => r.stars === 3).length).toBeLessThan(16);
  });

  it('tirando justo arriba del techo, sin pensar en el envión, no se llega', () => {
    for (const seed of seeds(30)) expect(play(seed, { blind: true }).run.phase).toBe('lost');
  });

  it('nada de lo que se logra se pasa de lo que acepta el servidor', () => {
    for (const run of [...sharp, ...casual, ...seeds(20).map((s) => play(s).run)]) if (run.phase === 'won') expectInLimits('correo', run);
  });
});

describe('el correo aéreo, por partes', () => {
  const roll = (run: CorreoRun, secs: number, input: (r: CorreoRun) => CorreoInput) => {
    const out: CorreoEvent[] = [];
    for (let t = 0; t < secs; t += DT) out.push(...run.step(DT, input(run)));
    return out.map((e) => e.type);
  };

  it('los edificios no se tapan, el viento cambia y todo entra en el recorrido', () => {
    for (const seed of seeds(60)) {
      const run = new CorreoRun(seed);
      expect(run.coinSpots).toHaveLength(CORREO.coins);
      run.roofs.slice(1).forEach((r, i) => {
        expect(r.x - run.roofs[i].x).toBeGreaterThan(400);
        expect(r.high).not.toBe(run.roofs[i].high);
      });
      expect(run.roofs[run.roofs.length - 1].x).toBeLessThan(CORREO.length - 400);
      expect(run.winds[0]).toBe(0);
      expect(Math.min(...run.winds.slice(1).map(Math.abs))).toBeGreaterThan(5);
      expect(Math.max(...run.winds.map(Math.abs))).toBeLessThanOrEqual(CORREO.wind.max);
      for (const c of run.coinSpots) {
        expect(c.z).toBeGreaterThan(CORREO.high.min);
        expect(c.z).toBeLessThan(CORREO.high.max);
        for (const r of run.roofs) expect(Math.abs(r.x - c.x) > buildingHalf(r) + CORREO.plane.half).toBe(true);
      }
    }
  });

  it('la marca dice la verdad: cae donde muestra', () => {
    const run = new CorreoRun(4);
    run.z = 160;
    const roof = run.roofs[0];
    let shown = 0;
    roll(run, 8, (r) => {
      const drop = r.parcels.length === 0 && roof.got === null && Math.abs(r.aim(roof.high) - roof.x) < 2;
      if (drop) shown = r.aim(roof.high);
      return { ...STILL, drop };
    });
    expect(Math.abs(shown - roof.x)).toBeLessThan(2);
    expect(roof.got).toBe('bullseye');
  });

  it('el viento a favor la lleva más lejos', () => {
    const run = new CorreoRun(4);
    const spots = [-40, 0, 40].map((wind) => {
      Object.assign(run, { winds: run.winds.map(() => wind) });
      return run.aim(44);
    });
    expect(spots[0]).toBeLessThan(spots[1] - 4);
    expect(spots[1]).toBeLessThan(spots[2] - 4);
  });

  it('tirada muy bajo se pierde: el paracaídas no llega a abrirse', () => {
    const drop = (z: number) => {
      const run = new CorreoRun(4);
      const roof = run.roofs[0];
      Object.assign(run, { x: roof.x, z, vx: 0, time: 1 });
      run.parcels.push({ id: 0, x: roof.x, z: z - CORREO.plane.tall, vx: 0, vz: 0, age: 0 });
      const enough = run.highEnough(roof.high);
      run.x = -2000;
      return { enough, events: roll(run, 3, () => STILL) };
    };
    const { high } = new CorreoRun(4).roofs[0];
    expect(drop(high + 30)).toMatchObject({ enough: false, events: expect.arrayContaining(['lost']) });
    expect(drop(high + 64)).toMatchObject({ enough: true, events: expect.arrayContaining(['deliver']) });
  });

  it('chocar un techo cuesta una sola encomienda y no termina el vuelo', () => {
    const run = new CorreoRun(4);
    const events = roll(run, 7, () => ({ ...STILL, y: 1 }));
    expect(events.filter((t) => t === 'bump')).toHaveLength(1);
    expect(run.left).toBe(CORREO.parcels - 1);
    expect(run.phase).toBe('fly');
  });

  it('sin encomiendas no tira nada, y sin entregas se pierde', () => {
    const run = new CorreoRun(4);
    run.left = 0;
    expect(roll(run, 0.5, () => ({ ...STILL, drop: true }))).toContain('empty');
    expect(roll(run, 90, () => ({ ...STILL, y: -1 }))).toContain('late');
    expect(run.stars).toBe(0);
  });
});
