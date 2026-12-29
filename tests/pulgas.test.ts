import { describe, expect, it } from 'vitest';
import { RNG } from '../src/core/rng';
import { nameOf, POOP, PulgasRun, type PulgasEvent } from '../src/pulgas/PulgasRun';
import { ASKS, COLORS, ITEMS, KINDS, MAX_COINS, MIN_TIME, PULGAS, STALLS } from '../src/pulgas/pulgasTuning';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const STILL = { x: 0, y: 0, act: false };
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/**
 * Alguien que busca: mira de a una cosa (`glance`, s cada una) en cualquier orden,
 * tarda en mover la mano (`hand`, s) y a veces se confunde (`slip`).
 */
function play(seed: number, { glance = 0.09, hand = 0.6, slip = 0.08, fleas = 0.2 } = {}) {
  const run = new PulgasRun(seed);
  const rng = new RNG(seed + 91);
  const events: PulgasEvent[] = [];
  const wait = (s: number) => {
    for (let t = 0; t < s; t += DT) events.push(...run.step(DT, STILL));
  };
  const touch = (cell: number) => events.push(...run.touch(cell % run.shape.cols, Math.floor(cell / run.shape.cols)));
  while (run.phase === 'play' || run.phase === 'rest') {
    if (run.wanted === null) {
      wait(DT);
      continue;
    }
    const seen = run.cells.filter((c) => c >= POOP).length;
    // Con la pista (se sacude), se ve enseguida.
    const { wanted } = run;
    for (let left = 1 + rng.next() * seen; left > 0 && !run.hint && run.phase === 'play'; left--) wait(glance);
    wait(hand);
    if (run.wanted !== wanted) continue;
    const flea = run.fleas.find((f) => f.cell !== null && run.cells[f.cell] !== wanted);
    if (flea && rng.next() < fleas) touch(flea.cell!);
    else if (rng.next() < slip) touch(rng.int(0, run.cells.length - 1));
    else touch(run.cells.indexOf(wanted!));
  }
  return { run, events };
}

describe('el mercado de pulgas', () => {
  it('cada puesto tiene lo que le van a pedir, sin repetidos y con sus soretes', () => {
    expect(ITEMS).toBe(KINDS.length * COLORS.length);
    for (const seed of seeds(30)) {
      const run = new PulgasRun(seed);
      for (const [i, s] of STALLS.entries()) {
        expect(run.stall).toBe(i);
        const items = run.cells.filter((c) => c >= 0);
        expect(run.cells).toHaveLength(s.cols * s.rows);
        expect(new Set(items).size).toBe(items.length);
        expect(run.cells.filter((c) => c === POOP)).toHaveLength(s.poops);
        expect(new Set(run.asks).size).toBe(s.asks);
        for (const a of run.asks) expect(items).toContain(a);
        while (run.stall === i && run.phase !== 'won') {
          if (run.wanted === null) run.step(DT, STILL);
          else run.touch(run.cells.indexOf(run.wanted) % s.cols, Math.floor(run.cells.indexOf(run.wanted) / s.cols));
        }
      }
      expect(run.phase).toBe('won');
    }
  });

  it('pide con el género que va', () => {
    expect(nameOf(0)).toBe('LA LÁMPARA ROJA');
    expect(nameOf(KINDS.findIndex((k) => k.id === 'pato') * COLORS.length + 2)).toBe('EL PATITO AMARILLO');
  });

  it('con las flechas se llega a cualquier lugar, y el espacio agarra', () => {
    const run = new PulgasRun(3);
    const target = run.cells.indexOf(run.wanted!);
    const [col, row] = [target % run.shape.cols, Math.floor(target / run.shape.cols)];
    for (let i = 0; i < 400 && run.cursor.col !== col; i++) run.step(DT, { x: Math.sign(col - run.cursor.col), y: 0, act: false });
    run.step(DT, STILL);
    for (let i = 0; i < 400 && run.cursor.row !== row; i++) run.step(DT, { x: 0, y: Math.sign(row - run.cursor.row), act: false });
    expect(run.cursor).toEqual({ col, row });
    expect(run.step(DT, { x: 0, y: 0, act: true }).map((e) => e.type)).toContain('found');
    expect(run.found).toBe(1);
  });

  it('equivocarse y meter la mano en un sorete cuesta tiempo, y no deja insistir enseguida', () => {
    const run = new PulgasRun(5);
    const at = (cell: number) => run.touch(cell % run.shape.cols, Math.floor(cell / run.shape.cols));
    expect(at(run.cells.findIndex((c) => c >= 0 && c !== run.wanted))[0].type).toBe('wrong');
    expect(run.left).toBeCloseTo(PULGAS.time - PULGAS.cost.wrong);
    expect(at(run.cells.indexOf(POOP))).toEqual([]);
    for (let t = 0; t < PULGAS.oops + 0.05; t += DT) run.step(DT, STILL);
    const before = run.left;
    expect(at(run.cells.indexOf(POOP))[0].type).toBe('poop');
    expect(run.left).toBeCloseTo(before - PULGAS.cost.poop);
    expect(run.errors).toBe(2);
  });

  it('las pulgas cambian cosas de lugar sin perder ninguna, y cazarlas paga hasta el tope', () => {
    for (const seed of seeds(10)) {
      const run = new PulgasRun(seed);
      const before = [...run.cells].sort((a, b) => a - b);
      let swaps = 0;
      for (let t = 0; t < 40; t += DT) swaps += run.step(DT, STILL).filter((e) => e.type === 'swap').length;
      expect(swaps).toBeGreaterThan(1);
      expect([...run.cells].sort((a, b) => a - b)).toEqual(before);
    }
    const run = new PulgasRun(8);
    while (run.phase === 'play') {
      const flea = run.fleas.find((f) => f.cell !== null && run.cells[f.cell] !== run.wanted);
      if (flea) run.touch(flea.cell! % run.shape.cols, Math.floor(flea.cell! / run.shape.cols));
      run.step(DT, STILL);
    }
    expect(run.caught).toBeGreaterThan(PULGAS.maxFleas);
    expect(run.coins).toBe(PULGAS.maxFleas * PULGAS.coins.flea);
  });

  it('si se busca mucho lo mismo, aparece la pista; sin hacer nada, se pierde', () => {
    const run = new PulgasRun(2);
    const events: PulgasEvent[] = [];
    while (run.phase === 'play') events.push(...run.step(DT, STILL));
    expect(events.filter((e) => e.type === 'hint')).toHaveLength(1);
    expect(run.phase).toBe('lost');
    expect(run.stars).toBe(0);
    expect(run.time).toBeCloseTo(PULGAS.time, 0);
  });

  it('quien mira bien gana con tres estrellas; a paso de persona, casi siempre se gana y las estrellas cambian', () => {
    const sharp = seeds(30).map((s) => play(s, { glance: 0.045, hand: 0.45, slip: 0.02 }).run);
    expect(sharp.every((r) => r.phase === 'won')).toBe(true);
    expect(sharp.filter((r) => r.stars === 3).length).toBeGreaterThan(24);
    const people = seeds(60).map((s) => play(s, { glance: 0.15, hand: 0.9, slip: 0.14 }).run);
    const won = people.filter((r) => r.phase === 'won');
    expect(won.length).toBeGreaterThan(48);
    expect(won.filter((r) => r.stars < 3).length).toBeGreaterThan(15);
  });

  it('entra en los topes del servidor, hasta para quien juega perfecto', () => {
    for (const seed of seeds(20)) expectInLimits('pulgas', play(seed).run);
    const run = new PulgasRun(1);
    while (run.phase !== 'won') {
      const flea = run.fleas.find((f) => f.cell !== null && run.cells[f.cell] !== run.wanted);
      const cell = flea ? flea.cell! : run.wanted === null ? -1 : run.cells.indexOf(run.wanted);
      if (cell >= 0) run.touch(cell % run.shape.cols, Math.floor(cell / run.shape.cols));
      run.step(DT, STILL);
    }
    expect(run.found).toBe(ASKS);
    expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
    expect(run.time).toBeGreaterThan(MIN_TIME - 0.1);
    expectInLimits('pulgas', run);
  });
});
