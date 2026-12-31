import { describe, expect, it } from 'vitest';
import { parse, PeloteroRun, solve, type Dir, type PeloteroEvent } from '../src/pelotero/PeloteroRun';
import { JARDINES, MAX_COINS, MIN_TIME, PELOTERO } from '../src/pelotero/peloteroTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const over = (run: PeloteroRun) => run.phase === 'won' || run.phase === 'lost';
/** Deja correr `t` segundos. */
const pasa = (run: PeloteroRun, t: number) => {
  const out: PeloteroEvent[] = [];
  for (let k = 0; k < t / DT; k++) out.push(...run.step(DT));
  return out;
};
/** Un paso (o un empujón) para allá, hasta que termina. */
const paso = (run: PeloteroRun, dir: Dir) => [...run.step(DT, { dir }), ...pasa(run, 0.25)];

/** Sigue la solución más corta; `piensa` segundos antes de cada empujón, y cada tanto (`erra`) empuja cualquiera y lo deshace. */
function play({ piensa = 0, erra = 0, monedas = false } = {}) {
  const run = new PeloteroRun();
  let n = 0;
  while (!over(run)) {
    if (run.phase === 'rest' || run.walking) {
      run.step(DT);
      continue;
    }
    if (monedas && run.left.some((c) => run.goTo(c))) {
      run.step(DT);
      continue;
    }
    pasa(run, piensa);
    if (over(run)) break;
    n += 1;
    const s = solve(run.jardin, run.balls, run.me)!;
    if (erra && n % erra === 0) {
      const { w } = run.jardin;
      // Una vuelta al divino botón: la empuja y la trae de nuevo, si puede.
      const back = ((s.first!.dir + 2) % 4) as Dir;
      run.pushTo(run.balls.indexOf(s.first!.cell), s.first!.dir);
      while (run.walking) run.step(DT);
      if (!run.canUndo) continue;
      const ball = run.balls.indexOf(run.me + [1, w, -1, -w][s.first!.dir]);
      if (ball >= 0) run.pushTo(ball, back);
      while (run.walking) run.step(DT);
      continue;
    }
    expect(run.pushTo(run.balls.indexOf(s.first!.cell), s.first!.dir)).toBe(true);
  }
  return run;
}

describe('el escarabajo pelotero', () => {
  it('cada jardín está cerrado, tiene una cueva por bola y su par es el de la solución más corta', () => {
    for (const { rows, par, name } of JARDINES) {
      expect(new Set(rows.map((r) => r.length)).size, name).toBe(1);
      expect(rows[0] + rows[rows.length - 1] + rows.map((r) => r[0] + r[r.length - 1]).join(''), name).toMatch(/^#+$/);
      const j = parse(rows);
      expect(j.balls.length, name).toBe(j.goal.filter(Boolean).length);
      expect(solve(j, j.balls, j.me)?.pushes, name).toBe(par);
    }
  });

  it('camina, empuja de a una y no pasa a través de las plantas ni de dos bolas', () => {
    const run = new PeloteroRun();
    const [at] = run.balls;
    expect(paso(run, 0).map((e) => e.type)).toEqual(['blocked']);
    expect(paso(run, 2).map((e) => e.type)).toEqual(['step']);
    expect(paso(run, 2).map((e) => e.type)).toEqual(['push']);
    expect(run.balls[0]).toBe(at - 1);
    expect(run.pushes).toBe(1);
    // Con la tecla apretada contra la planta avisa una sola vez.
    const seguido = Array.from({ length: 200 }, () => run.step(DT, { dir: 2 })).flat();
    expect(seguido.filter((e) => e.type === 'blocked')).toHaveLength(1);
  });

  it('deshacer devuelve todo como estaba, y empezar de nuevo no repite monedas', () => {
    const run = new PeloteroRun();
    const before = [...run.balls];
    paso(run, 2);
    paso(run, 2);
    expect(run.canUndo).toBe(true);
    run.step(DT, { undo: true });
    expect(run.balls).toEqual(before);
    expect(run.pushes).toBe(0);
    expect(run.canUndo).toBe(false);
    run.goTo(run.left.find((c) => run.goTo(c))!);
    pasa(run, 3);
    expect(run.coins).toBe(1);
    const quedan = run.left.length;
    const s = solve(run.jardin, run.balls, run.me)!;
    run.pushTo(0, s.first!.dir);
    pasa(run, 3);
    run.step(DT, { restart: true });
    expect(run.balls).toEqual(before);
    expect(run.left).toHaveLength(quedan);
  });

  it('avisa cuando una bola quedó trabada, y la lupa muestra el empujón que sigue', () => {
    const run = new PeloteroRun();
    const s = solve(run.jardin, run.balls, run.me)!;
    expect(run.step(DT, { lupa: true })).toEqual([{ type: 'hint', ball: 0, dir: s.first!.dir }]);
    expect(run.lupas).toBe(PELOTERO.lupas - 1);
    // Contra el borde de la izquierda ya no sale nunca más.
    let last: PeloteroEvent[] = [];
    while (run.pushTo(0, 2)) last = pasa(run, 3);
    expect(last.some((e) => e.type === 'stuck')).toBe(true);
    expect(run.stuck).toBe(true);
    run.step(DT, { undo: true });
    expect(run.stuck).toBe(false);
  });

  it('sin moverse, se hace de noche y se pierde', () => {
    const run = new PeloteroRun();
    pasa(run, PELOTERO.time + 1);
    expect(run.phase).toBe('lost');
    expect(run.stars).toBe(0);
  });

  it('la vuelta perfecta entra en los límites del servidor, con todas las monedas o sin ninguna', () => {
    for (const run of [play(), play({ monedas: true })]) {
      expect(run.phase).toBe('won');
      expect(run.stars).toBe(3);
      expect(run.time).toBeGreaterThan(MIN_TIME);
      expectInLimits('pelotero', run);
    }
    expect(play({ monedas: true }).coins).toBe(MAX_COINS);
  });

  it('pensando con calma alcanza el tiempo, y equivocarse cuesta estrellas', () => {
    const calma = play({ piensa: 4, monedas: true });
    expect(calma.phase).toBe('won');
    const torpe = play({ piensa: 2, erra: 3 });
    expect(torpe.phase).toBe('won');
    expect(torpe.stars).toBeLessThan(3);
    expectInLimits('pelotero', torpe);
  });
});
