import { ClavadosRun } from '../src/clavados/ClavadosRun';

const DT = 1 / 120;
/** Ruido con forma de campana, siempre igual para la misma semilla. */
function campana(seed: number): () => number {
  let s = seed * 7919 + 13;
  const u = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  return () => u() + u() + u() + u() + u() + u() - 3;
}

/**
 * Juega una vuelta entera. 'mira': espera a que no haya soretes y suelta a tiempo, con un error al
 * soltar de `pulso` segundos; 'azar': salta cuando sea y aprieta cualquier rato.
 */
export function jugar(seed: number, como: 'mira' | 'azar', pulso = 0.06, tope = 400): ClavadosRun {
  const run = new ClavadosRun(seed);
  const r = campana(seed);
  let [espera, suelta, desde] = [0.7, 0, -1];
  for (let t = 0; t < tope && run.phase !== 'won' && run.phase !== 'lost'; t += DT) {
    let apreta = false;
    if (run.phase === 'tabla') {
      apreta = run.t > espera && (como === 'azar' || run.libre(8));
      if (apreta) {
        suelta = como === 'azar' ? 0.9 + r() * 0.9 : r() * pulso;
        desde = -1;
      }
    } else if (run.phase === 'aire') {
      if (como === 'azar') apreta = run.t < suelta;
      else {
        if (desde < 0 && run.final >= run.nivel.vueltas + 0.5) desde = run.t;
        // El que se adelanta suelta antes; el que se atrasa, después.
        const falta = (run.nivel.vueltas + 0.5 - run.final) / 1.19;
        apreta = run.nivel.vueltas + 0.5 > 0.5 || run.final < 0.5 ? (desde < 0 ? falta > -suelta : run.t - desde < suelta) : false;
      }
    } else espera = 0.7;
    run.step(DT, apreta);
  }
  return run;
}
