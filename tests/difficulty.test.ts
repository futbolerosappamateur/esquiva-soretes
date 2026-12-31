import { describe, expect, it } from 'vitest';
import { DIFFICULTY_CURVE, LEVEL_GEN, LOAD_TUNING, PRESENTATION_TUNING } from '../src/config/balance';
import { traitsWith } from '../src/data/barrioTraits';
import { BARRIOS, getBarrio } from '../src/data/campaign';
import { ENVIRONMENTS } from '../src/data/environments';
import { blockStats } from '../src/world/difficultyStats';
import { campaignReport } from '../src/world/difficultyReport';
import { generateLevelLayout, type BlockSpec } from '../src/world/LevelGenerator';
import { barrioDifficulty, barrioStep, buildLevel, levelDifficulty } from '../src/world/levelBuilder';
import { PATTERNS, wallCount } from '../src/world/patterns';
import { THEMES } from '../src/world/themes';

const PLAYABLE = BARRIOS.filter((b) => b.levels.length > 0);
const street = { street: 'PRUEBA', from: 'A', to: 'B' };
const SEEDS = [101, 202, 303, 404, 505, 606, 707, 808];
const avg = (list: number[]) => list.reduce((a, v) => a + v, 0) / list.length;
const sd = (list: number[]) => {
  const m = avg(list);
  return Math.sqrt(avg(list.map((v) => (v - m) ** 2)));
};

/** Una cuadra suelta con dificultad pareja (sin rasgos de barrio). */
function block(d: number, seed: number, loadControl = true) {
  const blocks: BlockSpec[] = [{ street, length: 3664, difficulty: [d, d] }];
  return blockStats(generateLevelLayout({ theme: THEMES['san-telmo'], env: ENVIRONMENTS.day, seed, blocks, coins: false, loadControl }))[0];
}

describe('Curva de dificultad de la campaña', () => {
  it('cada barrio con niveles ocupa el paso siguiente de la curva', () => {
    expect(PLAYABLE.map((b) => barrioStep(b.id))).toEqual(PLAYABLE.map((_, i) => i));
    // El primero que todavía no tiene niveles iría a continuación.
    const next = BARRIOS.find((b) => b.levels.length === 0)!;
    expect(barrioStep(next.id)).toBe(PLAYABLE.length);
  });

  it('los picos suben de barrio en barrio sin llegar nunca a 1 y cada barrio arranca con un respiro', () => {
    let prevPeak = 0;
    for (let step = 0; step < 48; step++) {
      const [start, peak] = barrioDifficulty(step);
      expect(peak).toBeGreaterThan(prevPeak);
      expect(peak).toBeLessThan(1);
      expect(start).toBeLessThan(peak);
      if (step === 0) expect(start).toBe(0);
      else expect(start).toBeLessThan(prevPeak);
      prevPeak = peak;
    }
    expect(barrioDifficulty(0)[1]).toBeCloseTo(DIFFICULTY_CURVE.firstPeak, 9);
  });

  it('dentro de cada barrio, cada nivel arranca y termina más arriba que el anterior', () => {
    for (const barrio of PLAYABLE) {
      const ranges = barrio.levels.map((_, levelIndex) => levelDifficulty({ barrioId: barrio.id, levelIndex }));
      ranges.forEach(([d0, d1], i) => {
        expect(d1).toBeGreaterThan(d0);
        if (i > 0) {
          expect(d0).toBeGreaterThan(ranges[i - 1][0]);
          expect(d1).toBeGreaterThan(ranges[i - 1][1]);
        }
      });
    }
    // El juego empieza bien tranqui.
    expect(levelDifficulty({ barrioId: PLAYABLE[0].id, levelIndex: 0 })[0]).toBe(0);
  });

  it('los niveles toman la dificultad de la curva, salvo que la fijen a mano', () => {
    for (const barrio of PLAYABLE) for (const level of barrio.levels) expect(level.difficulty).toBeUndefined();
    const level = getBarrio('san-telmo')!.levels[1];
    try {
      level.difficulty = [0.11, 0.22];
      expect(levelDifficulty({ barrioId: 'san-telmo', levelIndex: 1 })).toEqual([0.11, 0.22]);
      expect(buildLevel({ barrioId: 'san-telmo', levelIndex: 1 }).layout.blocks[0].difficulty[0]).toBeCloseTo(0.11, 9);
    } finally {
      delete level.difficulty;
    }
  });
});

describe('Reparto parejo de la dificultad', () => {
  it('cada patrón dice cuántas decisiones pide y una pared cuenta como una sola', () => {
    for (const p of PATTERNS) expect(typeof p.load).toBe('function');
    const rest = PATTERNS.find((p) => p.id === 'rest')!;
    expect(rest.load([], [])).toBe(0);
    const wall = [0, 9, 18, 27].map((dy) => ({ type: 'poop' as const, x: 300 + (dy % 2), y: 150 + dy, variant: 0 }));
    expect(wallCount(wall)).toBe(1);
    expect(wallCount([...wall, ...wall.map((o) => ({ ...o, x: o.x + 80 }))])).toBe(2);
  });

  it('las decisiones de cada cuadra quedan cerca del objetivo y varían poco de una cuadra a otra', () => {
    for (const d of [0.1, 0.5, 0.9]) {
      const blocks = SEEDS.map((seed) => block(d, seed));
      for (const b of blocks) {
        expect(Math.abs(b.load - b.loadTarget), `d=${d}`).toBeLessThan(LOAD_TUNING.tolerance * 2.5);
      }
      expect(sd(blocks.map((b) => b.loadPer1000))).toBeLessThan(0.9);
    }
  });

  it('cuanto más difícil, más decisiones y más esquive', () => {
    const at = (d: number) => SEEDS.map((seed) => block(d, seed));
    const [easy, mid, hard] = [at(0.1), at(0.5), at(0.9)];
    const mean = (list: ReturnType<typeof at>, key: 'loadPer1000' | 'dodgePer1000') => avg(list.map((b) => b[key]));
    expect(mean(mid, 'loadPer1000')).toBeGreaterThan(mean(easy, 'loadPer1000'));
    expect(mean(hard, 'loadPer1000')).toBeGreaterThan(mean(mid, 'loadPer1000'));
    expect(mean(mid, 'dodgePer1000')).toBeGreaterThan(mean(easy, 'dodgePer1000') * 1.5);
    expect(mean(hard, 'dodgePer1000')).toBeGreaterThan(mean(mid, 'dodgePer1000') * 1.4);
  });

  it('con el control, las cuadras difíciles se parecen más entre sí que sin él', () => {
    const dodge = (control: boolean) => SEEDS.map((seed) => block(0.85, seed, control).dodgePer1000);
    expect(sd(dodge(true))).toBeLessThan(sd(dodge(false)) * 0.85);
  });

  it('en promedio, cada nivel de un barrio pide más que el anterior: más esquive o, donde hay gente, más gente', () => {
    for (const barrio of PLAYABLE) {
      const levels = barrio.levels.map((_, levelIndex) => {
        const stats = SEEDS.slice(0, 4).map((seed) => blockStats(buildLevel({ barrioId: barrio.id, levelIndex }, { seed }).layout));
        return { dodge: avg(stats.map((s) => avg(s.map((b) => b.dodgePer1000)))), crowd: avg(stats.map((s) => avg(s.map((b) => b.crowd)))) };
      });
      for (let i = 1; i < levels.length; i++) {
        const [prev, cur] = [levels[i - 1], levels[i]];
        // La gente se lleva parte del presupuesto de los soretes (LOAD_TUNING.crowdShare).
        const harder = cur.dodge > prev.dodge || (cur.crowd > prev.crowd && cur.dodge >= prev.dodge * 0.9);
        expect(harder, `${barrio.id} nivel ${i + 1}: ${JSON.stringify(cur)} contra ${JSON.stringify(prev)}`).toBe(true);
      }
    }
    // Arma cuatro veces cada nivel de la campaña (ya son más de cien): con todas las pruebas corriendo a la vez pasa el minuto.
  }, 240_000);

  it('el reporte de la campaña tiene todos los niveles', () => {
    const report = campaignReport();
    for (const barrio of PLAYABLE) for (const level of barrio.levels) expect(report).toContain(level.id);
  });
});

describe('El primer nivel de cada barrio presenta su mecánica de a poco', () => {
  const m1 = buildLevel({ barrioId: 'monserrat', levelIndex: 0 }).layout;
  const m2 = buildLevel({ barrioId: 'monserrat', levelIndex: 1 }).layout;
  const inBlock = (layout: typeof m1, i: number) => layout.crowd.filter((p) => p.x >= layout.blocks[i].startX && p.x < layout.blocks[i].endX);

  it('en Monserrat 1 la gente aumenta cuadra por cuadra y los del celular llegan recién en la tercera', () => {
    const counts = m1.blocks.map((_, i) => inBlock(m1, i).length);
    expect(counts[0]).toBeLessThan(counts[4] / 2);
    for (let i = 1; i < counts.length; i++) expect(counts[i]).toBeGreaterThanOrEqual(counts[i - 1]);
    expect(inBlock(m1, 0).some((p) => p.distracted)).toBe(false);
    expect(inBlock(m1, 1).some((p) => p.distracted)).toBe(false);
    expect(m1.crowd.some((p) => p.distracted)).toBe(true);
  });

  it('la primera persona viene sola, atenta y caminando hacia el pibe', () => {
    const first = PRESENTATION_TUNING.firstPerson;
    const x = m1.blocks[0].startX + LEVEL_GEN.startClear + first.at;
    const person = m1.crowd.find((p) => p.x === x)!;
    expect(person).toBeDefined();
    expect(person.distracted).toBe(false);
    expect(person.dir).toBe(-1);
    expect(m1.crowd.filter((p) => p !== person && Math.abs(p.x - x) < first.alone)).toHaveLength(0);
  });

  it('en Monserrat 2 la gente ya está completa desde la primera cuadra', () => {
    expect(inBlock(m2, 0).length).toBeGreaterThan(inBlock(m2, 4).length * 0.6);
    expect(inBlock(m2, 0).some((p) => p.distracted)).toBe(true);
  });

  it('en un barrio de vereda rota, las baldosas flojas de más también llegan de a poco', () => {
    const lugano = traitsWith(getBarrio('villa-lugano')!.traits);
    const tiles = (presentsBarrio: boolean, i: number) =>
      SEEDS.reduce((n, seed) => {
        const blocks: BlockSpec[] = Array.from({ length: 5 }, () => ({ street, length: 3664, difficulty: [0.4, 0.4] as [number, number] }));
        const l = generateLevelLayout({ theme: THEMES['san-telmo'], env: ENVIRONMENTS.day, seed, blocks, traits: lugano, presentsBarrio, coins: false });
        return n + l.obstacles.filter((o) => o.type === 'looseTile' && o.x >= l.blocks[i].startX && o.x < l.blocks[i].endX).length;
      }, 0);
    expect(tiles(true, 0)).toBeLessThan(tiles(false, 0) * 0.8);
    expect(tiles(true, 0)).toBeLessThan(tiles(true, 4));
  });
});
