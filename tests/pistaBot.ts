import { PistaRun, type PistaEvent } from '../src/pista/PistaRun';
import { PISTA, puntoAt } from '../src/pista/pistaTuning';

const DT = 1 / 60;
export const terminada = (run: PistaRun) => run.phase === 'won' || run.phase === 'lost';
const vmax = (k: number) => Math.sqrt(PISTA.auto.agarre / Math.max(1e-4, Math.abs(k)));

/** ¿Conviene apretar? Mira la pista que viene y a los soretes; `filo`, qué tan al límite maneja (1: justo), y `tarda`, sus reflejos. */
export function conviene(run: PistaRun, filo: number, tarda = 0, decidido?: Set<number>): boolean {
  const { v, s, trazado } = run;
  const reflejo = v * tarda;
  const freno = (v * v) / (2 * PISTA.auto.frena) + reflejo;
  for (let d = reflejo; d < freno + 24; d += 4) {
    const puede = vmax(puntoAt(trazado, s + d).k) * filo;
    if (v * v > puede * puede + 2 * PISTA.auto.frena * (d - reflejo)) return false;
  }
  // Hasta que suelte va a seguir acelerando: lo tiene en cuenta.
  const w = v + 260 * tarda;
  const clavada = (w * w) / (2 * PISTA.auto.frena) + ((v + w) / 2) * tarda;
  for (const [i, c] of run.soretes.entries()) {
    const falta = (((c.s - s) % trazado.largo) + trazado.largo) % trazado.largo;
    // Ya lo está pasando: frenar ahí sería peor.
    if (falta > clavada + 60 || falta < PISTA.cuerda.largo + 3) continue;
    // ¿Va a estar libre mientras pasa? Lo calcula a ojo.
    const camino = Math.max(0, falta - PISTA.cuerda.largo);
    const llega = tarda + (Math.sqrt(v * v + 2 * 180 * camino) - v) / 180;
    const libre = [-0.16, 0, 0.12, 0.24, 0.36, 0.48, 0.6].every((q) => Math.abs(run.soretesEn(llega + q)[i].lado) > PISTA.cuerda.costado + 2);
    if (falta > clavada + PISTA.cuerda.largo + 8) {
      decidido?.delete(i);
      continue;
    }
    // Una vez que se manda, no duda.
    if (libre) decidido?.add(i);
    else if (!decidido?.has(i)) return false;
  }
  return true;
}

/** Juega entero con reflejos de persona: decide tarde y a veces se distrae. */
export function jugar(filo: number, tarda = 0, seed = 1, falla = 0, mira: (e: PistaEvent) => void = () => undefined): PistaRun {
  const run = new PistaRun();
  const cola: boolean[] = Array(Math.round(tarda / DT)).fill(false);
  let r = seed;
  const azar = () => (r = (r * 16807) % 2147483647) / 2147483647;
  let traba = 0;
  const decidido = new Set<number>();
  while (!terminada(run)) {
    cola.push(conviene(run, filo, tarda, decidido));
    let gas = cola.shift()!;
    // Un descuido: se queda apretando de más.
    if (traba <= 0 && azar() < falla * DT) traba = 0.25;
    traba -= DT;
    if (traba > 0) gas = true;
    run.step(DT, gas).forEach(mira);
  }
  return run;
}
