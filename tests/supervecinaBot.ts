import { SupervecinaRun } from '../src/supervecina/SupervecinaRun';
import { SUPERVECINA as C } from '../src/supervecina/supervecinaTuning';

const DT = 1 / 120;
/**
 * Juega una vuelta. 'mira': cada `pulso` segundos elige adónde ir, lejos de lo que le va a pegar y a la
 * altura de alguien; 'quieta': se queda donde le digan; 'azar': pasea sin mirar.
 */
export function jugar(seed: number, como: 'mira' | 'quieta' | 'azar', pulso = 0.25, mano = 260, donde = { x: 90, y: 140 }, tope = 300): SupervecinaRun {
  const run = new SupervecinaRun(seed);
  let proximo = 0;
  let meta = donde;
  const yo = { x: 90, y: 140 };
  for (let t = 0; t < tope && run.phase !== 'won' && run.phase !== 'lost'; t += DT) {
    let estornuda = false;
    if (como === 'azar') meta = { x: 130 + 90 * Math.sin(t * 0.9), y: 144 + 96 * Math.sin(t * 1.37 + seed) };
    if (como === 'mira' && t > proximo) {
      proximo = t + pulso;
      const cosas = [...run.balas.map((b) => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, r: 4 })), ...run.malos.map((m) => ({ x: m.x, y: m.y, vx: m.clase === 'cohete' ? (m.t < C.apunta - 0.15 ? 0 : -300) : m.clase === 'paloma' ? 0 : -C.malos[m.clase].v, vy: 0, r: C.malos[m.clase].r }))];
      const peligro = (x: number, y: number) => {
        let p = 0;
        for (const c of cosas)
          for (let s = 0; s <= 0.9; s += 0.1) {
            const k = Math.min(1, (s * mano) / (Math.hypot(x - yo.x, y - yo.y) || 1));
            const d = Math.hypot(c.x + c.vx * s - (yo.x + (x - yo.x) * k), c.y + c.vy * s - (yo.y + (y - yo.y) * k)) - c.r - C.cuerpo;
            if (d < 14) p += d < 3 ? 12 : 3;
          }
        return p;
      };
      const blancos = run.jefe ? [run.jefe.y] : run.malos.filter((m) => m.x > yo.x + 40).map((m) => m.y);
      let mejor = 1e9;
      for (const x of [50, 90, 130])
        for (let y = 50; y <= 240; y += 19) {
          const g = run.gatos[0];
          const v = peligro(x, y) + Math.min(70, ...blancos.map((b) => Math.abs(b - y))) * 0.05 + (g ? Math.min(90, Math.hypot(g.x - x, g.y - y)) * 0.03 : 0) + Math.hypot(x - yo.x, y - yo.y) * 0.008;
          if (v < mejor) [mejor, meta] = [v, { x, y }];
        }
      estornuda = mejor > 14;
    }
    const [dx, dy] = [meta.x - yo.x, meta.y - yo.y];
    const k = Math.min(1, (mano * DT) / (Math.hypot(dx, dy) || 1));
    yo.x += dx * k;
    yo.y += dy * k;
    run.step(DT, { mx: 0, my: 0, target: yo, estornuda });
  }
  return run;
}
