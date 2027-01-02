import { RecitalRun } from '../src/recital/RecitalRun';
import { RECITAL as C } from '../src/recital/recitalTuning';

const DT = 1 / 120;
/** Dónde va a cruzar la guitarra una púa que baja, con los rebotes de los costados. */
function adonde(x: number, y: number, vx: number, vy: number): number {
  const [a, b] = [C.izquierda + C.pua, C.derecha - C.pua];
  const w = b - a;
  const u = (((x + (vx * (C.guitarra - 9 - y)) / vy - a) % (2 * w)) + 2 * w) % (2 * w);
  return a + (u > w ? 2 * w - u : u);
}

/**
 * Juega una vuelta. 'sigue': lleva la guitarra adonde cae la púa, con un error de `error` píxeles que
 * cambia en cada golpe y una mano de `mano` px/s; 'azar': la pasea de un lado al otro.
 */
export function jugar(seed: number, como: 'sigue' | 'azar', error = 14, mano = 260, tope = 900): RecitalRun {
  const run = new RecitalRun(seed);
  let s = seed * 7919 + 13;
  const u = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const campana = () => u() + u() + u() + u() + u() + u() - 3;
  let [e, x] = [0, 240];
  for (let t = 0; t < tope && run.phase !== 'won' && run.phase !== 'lost'; t += DT) {
    let meta = 240 + 130 * Math.sin(t * 1.3);
    if (como === 'sigue') {
      const baja = run.puas.filter((p) => p.vy > 0 && p.y > 120).sort((a, b) => b.y - a.y)[0];
      const rica = run.cosas.filter((c) => c.clase !== 'sorete' && c.y > 150)[0];
      meta = baja ? adonde(baja.x, baja.y, baja.vx, baja.vy) + e : rica ? rica.x : run.x;
    }
    x += Math.max(-mano * DT, Math.min(mano * DT, meta - x));
    for (const ev of run.step(DT, { move: 0, target: x, saca: run.t > 0.6 })) if (ev.type === 'guitarra') e = campana() * error * 1.41 + (u() - 0.5) * 26;
  }
  return run;
}
