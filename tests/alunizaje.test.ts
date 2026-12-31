import { describe, expect, it } from 'vitest';
import { AlunizajeRun, type AlunizajeEvent, type Mando } from '../src/alunizaje/AlunizajeRun';
import { JUEGO, MAX_COINS, MAX_POINTS, terreno } from '../src/alunizaje/alunizajeTuning';
import { RNG } from '../src/core/rng';
import { expectInLimits } from './especialLimits';

const DT = 1 / 120;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const over = (run: AlunizajeRun) => run.phase === 'won' || run.phase === 'lost';
const NADA: Mando = { x: 0, motor: false };

/** Alguien que mira cada `lag` segundos, y a veces (`torpe`) aprieta cualquier cosa. */
function play(seed: number, lag: number, torpe: number, monedas = true) {
  const run = new AlunizajeRun(seed);
  const rng = new RNG(seed * 77 + 5);
  let mando = NADA;
  let next = 0;
  while (!over(run)) {
    if (run.time >= next) {
      next = run.time + lag * (0.6 + rng.next() * 0.8);
      const { nave: n, luna } = run;
      const pistas = luna.pistas.map((p, i) => ({ p, i, x: (p.x0 + p.x1) / 2 })).filter((q) => !run.hechas[q.i]);
      const goal = pistas.sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x))[0];
      const m = monedas ? run.monedas.filter((c) => !c.junta).sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x))[0] : undefined;
      let tx = goal?.x ?? n.x;
      let ty = 122;
      if (m) [tx, ty] = [m.x, m.y + 12];
      const dx = tx - n.x;
      // Lo que flota y viene cerca: se le pasa por abajo o por arriba.
      const peligro = run.flotan.find((s) => Math.abs(s.x - n.x) < 62 && Math.abs(s.y - (n.y - 12)) < 34);
      const dir = Math.sign(dx);
      const [a, b] = [n.x, n.x + dir * Math.min(40, Math.abs(dx))];
      const loma = Math.min(...Array.from({ length: 9 }, (_, k) => run.suelo(Math.max(1, Math.min(479, a - dir * 9 + ((b - a + dir * 18) * k) / 8)))));
      let vy: number;
      const baja = !m && goal && Math.abs(dx) < (goal.p.x1 - goal.p.x0) / 2 - 10;
      if (baja) vy = Math.max(12, Math.min(38, (goal.p.y - n.y) * 0.5));
      else vy = Math.max(-34, Math.min(34, (Math.min(ty, loma - 20) - n.y) * 0.9));
      let vx = Math.max(-34, Math.min(34, dx * 0.7));
      // De un pozo se sale para arriba, y recién ahí para el costado.
      if (!baja && n.y > loma - 6) vx = 0;
      if (peligro && !baja) {
        vy = Math.max(-34, Math.min(34, (Math.min(peligro.y + 36, run.suelo(n.x) - 12) - n.y) * 1.2));
        if (peligro.y + 30 > loma - 4) vx = 0;
      }
      mando = { x: Math.abs(vx - n.vx) < 3 ? 0 : Math.sign(vx - n.vx), motor: n.vy > vy };
      if (rng.next() < torpe) mando = { x: rng.pick([-1, 0, 1]), motor: rng.next() < 0.5 };
    }
    run.step(DT, mando);
  }
  return run;
}

/** Deja la nave arriba de la primera pista, sin nada alrededor. */
function arriba(run: AlunizajeRun, alto: number, vy = 0) {
  const p = run.luna.pistas[0];
  Object.assign(run, { flotan: [], monedas: [], aire: 0 });
  Object.assign(run.nave, { x: (p.x0 + p.x1) / 2, y: p.y - alto, vx: 0, vy });
}
const caer = (run: AlunizajeRun, t: number, mando = NADA) => {
  const out: AlunizajeEvent[] = [];
  for (let k = 0; k < t / DT; k++) out.push(...run.step(DT, mando));
  return out;
};

describe('el alunizaje', () => {
  it('las pistas son planas, derechas y en espejo, y entran en la pantalla', () => {
    JUEGO.viajes.forEach((_, v) => {
      for (const espejo of [false, true]) {
        const run = new AlunizajeRun(1);
        run.luna = terreno(v, espejo);
        expect(run.luna.suelo[0][0]).toBe(0);
        expect(run.luna.suelo[run.luna.suelo.length - 1][0]).toBe(JUEGO.ancho);
        for (const p of run.luna.pistas) {
          expect(p.x1 - p.x0).toBeGreaterThan(38);
          expect(p.y).toBeLessThan(245);
          for (const x of [p.x0, (p.x0 + p.x1) / 2, p.x1]) expect(run.suelo(x)).toBeCloseTo(p.y, 5);
        }
      }
    });
  });

  it('bajar despacio posa la nave y junta el sorete; caer de golpe, rebota', () => {
    const bien = new AlunizajeRun(2);
    arriba(bien, 5);
    expect(caer(bien, 1.5)).toEqual([{ type: 'land', pista: 0, suave: true }]);
    expect(bien.posada).toBe(0);
    expect(bien.golpes).toBe(0);
    const mal = new AlunizajeRun(2);
    arriba(mal, 60, 40);
    expect(caer(mal, 1.6)[0]).toEqual({ type: 'hit', why: 'rapido' });
    expect(mal.golpes).toBe(1);
    expect(mal.hechas[0]).toBe(false);
  });

  it('las piedras golpean, y después de un golpe hay un rato de aire', () => {
    const run = new AlunizajeRun(3);
    arriba(run, 0);
    Object.assign(run.nave, { x: 240, y: 120 });
    const e = caer(run, 6).filter((x) => x.type === 'hit');
    expect(e[0]).toEqual({ type: 'hit', why: 'piedra' });
    expect(run.golpes).toBeLessThanOrEqual(3);
  });

  it('el motor gasta y en la pista se carga; sin combustible, cae', () => {
    const run = new AlunizajeRun(4);
    arriba(run, 5);
    caer(run, 1.5);
    run.nafta = 100;
    caer(run, 1, { x: 0, motor: true });
    expect(run.nafta).toBeLessThan(95);
    expect(run.posada).toBe(-1);
    run.nafta = 0.01;
    expect(caer(run, 0.2, { x: 0, motor: true }).some((e) => e.type === 'empty')).toBe(true);
    expect(run.chorro.motor).toBe(false);
  });

  it('con pulso, los tres viajes salen enteros, y sin pasarse de los topes', () => {
    const runs = seeds(24).map((s) => play(s, 0.08, 0));
    console.log('pulso', runs.map((r) => `${r.phase === 'won' ? r.stars : 'x' + r.viaje}/${r.golpes}/${r.coins}/${Math.round(r.time)}/${Object.values(r.causas).join('')}`).join(' '));
    expect(runs.filter((r) => r.phase === 'won').length).toBeGreaterThan(21);
    expect(runs.filter((r) => r.stars === 3).length).toBeGreaterThan(8);
    expect(runs.some((r) => r.coins === MAX_COINS)).toBe(true);
    for (const r of runs) {
      expect(r.score).toBeLessThanOrEqual(MAX_POINTS);
      expectInLimits('alunizaje', r);
    }
  });

  it('distraerse se paga', () => {
    const nota = (l: AlunizajeRun[]) => l.reduce((n, r) => n + r.stars, 0) / l.length;
    const medio = seeds(24).map((s) => play(s, 0.2, 0.08));
    const mal = seeds(24).map((s) => play(s, 0.4, 0.3));
    for (const [n, l] of [['medio', medio], ['mal', mal]] as const) console.log(n, l.map((r) => `${r.phase === 'won' ? r.stars : 'x' + r.viaje}/${r.golpes}/${Math.round(r.time)}/${Object.values(r.causas).join('')}`).join(' '));
    expect(nota(medio)).toBeGreaterThan(nota(mal) + 0.3);
    for (const r of [...medio, ...mal]) expectInLimits('alunizaje', r);
  });

  it('se pierde al cuarto golpe, y también si se acaba el tiempo', () => {
    const run = new AlunizajeRun(5);
    while (!over(run)) run.step(DT, NADA);
    expect(run.phase).toBe('lost');
    expect(run.golpes).toBe(JUEGO.aguante);
    const tarde = new AlunizajeRun(5);
    arriba(tarde, 5);
    caer(tarde, JUEGO.viajes[0].time + 1);
    expect(tarde.phase).toBe('lost');
    expect(tarde.stars).toBe(0);
  });
});
