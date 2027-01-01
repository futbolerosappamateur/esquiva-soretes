import { describe, expect, it } from 'vitest';
import { PistaRun, type PistaEvent } from '../src/pista/PistaRun';
import { CIRCUITOS, MAX_COINS, MAX_POINTS, MIN_TIME, PISTA, puntoAt, TRAZADOS } from '../src/pista/pistaTuning';
import { expectInLimits } from './especialLimits';
import { conviene, jugar, terminada } from './pistaBot';

const DT = 1 / 60;

describe('la pista de autitos', () => {
  it('los circuitos entran en la pantalla, no se pisan y doblan sin tirones', () => {
    for (const t of TRAZADOS) {
      const m = t.puntos.length;
      for (let i = 0; i < m; i++) {
        const p = t.puntos[i];
        expect(p.x).toBeGreaterThan(60);
        expect(p.x).toBeLessThan(465);
        expect(p.y).toBeGreaterThan(24 + PISTA.ancho);
        expect(p.y).toBeLessThan(268 - PISTA.ancho);
        // Una curva más cerrada que la pista no se podría dibujar.
        expect(Math.abs(p.k)).toBeLessThan(1 / (PISTA.ancho * 2));
        const q = t.puntos[(i + 1) % m];
        expect(Math.abs(Math.atan2(Math.sin(q.a - p.a), Math.cos(q.a - p.a)))).toBeLessThan(0.2);
        for (let j = i + 1; j < m; j++) {
          const lejos = Math.min(j - i, m - (j - i)) * t.paso;
          if (lejos > 70) expect(Math.hypot(p.x - t.puntos[j].x, p.y - t.puntos[j].y)).toBeGreaterThan(PISTA.ancho * 2 + 6);
        }
      }
      // La meta está en un lugar donde no se dobla mucho.
      expect(Math.abs(puntoAt(t, 0).k)).toBeLessThan(0.02);
    }
  });

  it('los soretes a cuerda cruzan sólo su tramo y siempre a la vista', () => {
    CIRCUITOS.forEach((c, n) => {
      for (const { en } of c.cuerdas) {
        const t = TRAZADOS[n];
        const p = puntoAt(t, en * t.largo);
        for (const lado of [-PISTA.cuerda.lejos, PISTA.cuerda.lejos]) {
          const [x, y] = [p.x - Math.sin(p.a) * lado, p.y + Math.cos(p.a) * lado];
          expect(x).toBeGreaterThan(20);
          expect(x).toBeLessThan(472);
          expect(y).toBeGreaterThan(32);
          expect(y).toBeLessThan(262);
          for (const q of t.puntos) expect(Math.hypot(q.x - x, q.y - y)).toBeGreaterThan(PISTA.ancho + 6);
        }
      }
    });
  });

  it('a fondo todo el tiempo no se llega ni a completar una vuelta sin caerse', () => {
    for (let n = 0; n < CIRCUITOS.length; n++) {
      const run = new PistaRun();
      run.circuito = n;
      const out: PistaEvent[] = [];
      while (!out.length) out.push(...run.step(DT, true));
      expect(['cae', 'choca']).toContain(out[0].type);
      expect(run.vidas).toBe(PISTA.vidas - 1);
    }
  });

  it('soltando frena, y en la curva la cola vuelve sola', () => {
    const run = new PistaRun();
    while (run.cola < 0.5) run.step(DT, true);
    while (run.cola > 0) expect(run.step(DT, false)).toEqual([]);
    while (run.v > 0) run.step(DT, false);
    const { s } = run;
    run.step(DT, false);
    expect(run.s).toBe(s);
    expect(run.vidas).toBe(PISTA.vidas);
  });

  it('el que se cae vuelve al mismo lugar, sin perder la vuelta', () => {
    const run = new PistaRun();
    while (run.phase === 'corre') run.step(DT, true);
    const { s } = run;
    expect(run.phase).toBe('caido');
    const out: PistaEvent[] = [];
    while (!out.length) out.push(...run.step(DT, true));
    expect(out).toEqual([{ type: 'vuelve' }]);
    expect([run.s, run.v]).toEqual([s, 0]);
  });

  it('chocar contra un sorete cuesta un autito y se vuelve un poco más atrás', () => {
    const run = new PistaRun();
    run.circuito = 1;
    const c = run.soretes[0];
    run.s = c.s - PISTA.cuerda.largo + 2;
    const out: PistaEvent[] = [];
    for (let k = 0; k < 600 && !out.length; k++) out.push(...run.step(DT, false));
    expect(out[0].type).toBe('choca');
    expect(c.s - run.s).toBeGreaterThan(PISTA.cuerda.largo + 20);
    // Ahí atrás no lo vuelve a tocar.
    for (let k = 0; k < 900; k++) expect(run.step(DT, false).filter((e) => e.type === 'choca')).toEqual([]);
  });

  it('quedarse parado gasta la pila; caerse siempre gasta los autitos', () => {
    const quieto = new PistaRun();
    let fin: PistaEvent[] = [];
    while (!terminada(quieto)) fin = quieto.step(DT, false);
    expect(fin).toEqual([{ type: 'lose', por: 'pila' }]);
    const loco = new PistaRun();
    while (!terminada(loco)) fin = loco.step(DT, true);
    expect(fin[fin.length - 1]).toEqual({ type: 'lose', por: 'autos' });
    expect([loco.vidas, loco.stars]).toEqual([0, 0]);
  });

  it('cuatro vueltas por circuito; la que baja el tiempo vale una moneda', () => {
    const run = new PistaRun();
    const out: PistaEvent[] = [];
    while (run.circuito === 0) out.push(...run.step(DT, conviene(run, 0.95)));
    const vueltas = out.filter((e) => e.type === 'vuelta');
    expect(vueltas).toHaveLength(PISTA.vueltas);
    expect(out.slice(-2).map((e) => e.type)).toEqual(['done', 'larga']);
    expect(run.coins).toBe(vueltas.filter((e) => e.type === 'vuelta' && e.rapida).length);
    expect(run.pila).toBe(CIRCUITOS[1].pila);
  });

  it('con reflejos de persona y despacito se gana; las tres estrellas piden ir rápido', () => {
    const cuenta = (filo: number) => {
      const runs = Array.from({ length: 12 }, (_, i) => jugar(filo, 0.2, 77 * (i + 1), 0.05));
      return { gana: runs.filter((r) => r.phase === 'won').length, rapidas: runs.reduce((n, r) => n + r.rapidas, 0) / 12 };
    };
    const [lento, medio] = [cuenta(0.7), cuenta(0.85)];
    expect(lento.gana).toBeGreaterThan(8);
    expect(medio.gana).toBeGreaterThan(8);
    expect(lento.rapidas).toBeLessThan(PISTA.stars.rapidas);
    expect(medio.rapidas).toBeGreaterThan(lento.rapidas + 3);
  });

  it('un piloto perfecto saca tres estrellas, y la vuelta entra en los límites del servidor', () => {
    const run = jugar(1);
    expect([run.phase, run.stars]).toEqual(['won', 3]);
    expect(run.coins).toBeLessThanOrEqual(MAX_COINS);
    expect(run.score).toBeLessThanOrEqual(MAX_POINTS);
    expect(run.time).toBeGreaterThan(MIN_TIME);
  });

  it('las reglas del servidor la aceptan', () => {
    for (const filo of [1, 0.9, 0.8]) expectInLimits('pista', jugar(filo));
  });
});
