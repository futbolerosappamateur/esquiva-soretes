import { BARRIOS, type LevelRef } from '../data/campaign';
import { blockStats, type BlockStats } from './difficultyStats';
import { barrioDifficulty, barrioStep, buildLevel, levelDifficulty } from './levelBuilder';

/**
 * Reporte de dificultad de la campaña (`npm run dificultad`): la curva de cada
 * barrio y, por cada cuadra de cada nivel, las decisiones, el esquive, los
 * soretes y la gente. Sirve para ajustar DIFFICULTY_CURVE y LOAD_TUNING.
 */

export interface LevelReport {
  ref: LevelRef;
  id: string;
  name: string;
  difficulty: [number, number];
  blocks: BlockStats[];
}

export function levelReport(ref: LevelRef): LevelReport {
  const built = buildLevel(ref);
  return { ref, id: built.level.id, name: built.level.name, difficulty: levelDifficulty(ref), blocks: blockStats(built.layout) };
}

export function campaignReports(): LevelReport[] {
  return BARRIOS.flatMap((b) => b.levels.map((_, levelIndex) => levelReport({ barrioId: b.id, levelIndex })));
}

const num = (v: number, digits = 1) => v.toFixed(digits).replace('.', ',');
const range = ([a, b]: [number, number]) => `${num(a, 2)}–${num(b, 2)}`;
const avg = (list: number[]) => list.reduce((a, v) => a + v, 0) / Math.max(1, list.length);

export function campaignReport(): string {
  const out: string[] = [];
  out.push('Dificultad de la campaña (0 = tranqui, 1 = campo minado). Por cada 1000 px de vereda:');
  out.push('decisiones (objetivo del generador), esquive (px que hay que moverse en profundidad) y soretes.');
  for (const barrio of BARRIOS) {
    if (barrio.levels.length === 0) continue;
    const step = barrioStep(barrio.id);
    out.push('');
    out.push(`${barrio.name} · paso ${step + 1} de la curva: de ${range(barrioDifficulty(step))}`);
    barrio.levels.forEach((_, levelIndex) => {
      const r = levelReport({ barrioId: barrio.id, levelIndex });
      out.push(`  ${r.id} · ${r.name} · ${range(r.difficulty)}`);
      out.push('    cuadra  dificultad  decisiones     esquive  soretes  gente (celular)  vecinas');
      for (const b of r.blocks) {
        out.push(
          [
            `    ${String(b.index + 1).padStart(6)}`,
            range(b.difficulty).padStart(10),
            `${num(b.loadPer1000).padStart(5)} (${num((b.loadTarget / b.usable) * 1000)})`.padStart(12),
            num(b.dodgePer1000).padStart(10),
            num(b.poopsPer1000).padStart(8),
            `${b.crowd} (${b.distracted})`.padStart(16),
            String(b.water).padStart(8),
          ].join(' '),
        );
      }
      out.push(
        `    promedio: decisiones ${num(avg(r.blocks.map((b) => b.loadPer1000)))}, esquive ${num(avg(r.blocks.map((b) => b.dodgePer1000)))}, soretes ${num(avg(r.blocks.map((b) => b.poopsPer1000)))}`,
      );
    });
  }
  return out.join('\n');
}
