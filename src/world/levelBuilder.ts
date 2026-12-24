import { blockLengthFor, CAMPAIGN_TUNING, CROSSING_TUNING, DIFFICULTY_CURVE, PIXELS_PER_METER, SCORING, SPEED_BONUS, STAR_RULES, WATER_TUNING } from '../config/balance';
import { lerp } from '../core/math';
import { traitsWith, type BarrioTraits } from '../data/barrioTraits';
import { BARRIOS, getBarrio, getLevel, seedFromString, type BarrioDef, type LevelDef, type LevelRef } from '../data/campaign';
import { getEnvironment, type EnvironmentDef } from '../data/environments';
import { OBSTACLE_TYPES } from '../entities/obstacles/ObstacleTypes';
import { generateLevelLayout, type BlockSpec } from './LevelGenerator';
import type { LevelLayout } from './LevelLayout';
import { THEMES, type NeighborhoodTheme } from './themes';

export interface StarThresholds {
  two: number;
  three: number;
}

/** Un nivel listo para jugar: datos de campaña + mundo generado. */
export interface BuiltLevel {
  ref: LevelRef;
  barrio: BarrioDef;
  level: LevelDef;
  env: EnvironmentDef;
  theme: NeighborhoodTheme;
  traits: BarrioTraits;
  seed: number;
  layout: LevelLayout;
  stars: StarThresholds;
}

export interface BuildOverrides {
  seed?: number | null;
  environment?: string | null;
  /** Usa los rasgos de otro barrio (para probarlos en un nivel que ya existe). */
  traitsFrom?: string | null;
}

/** Rasgos con los que se arma un nivel del barrio (o los de otro barrio, para probar). */
export function traitsFor(barrio: BarrioDef, traitsFrom?: string | null): BarrioTraits {
  const source = traitsFrom ? getBarrio(traitsFrom) : undefined;
  return traitsWith((source ?? barrio).traits);
}

/** Lugar del barrio en la curva de dificultad: cuántos barrios con niveles hay antes que él en la campaña. */
export function barrioStep(barrioId: string): number {
  let step = 0;
  for (const b of BARRIOS) {
    if (b.id === barrioId) return step;
    if (b.levels.length > 0) step++;
  }
  return step;
}

/** Recorrido de un barrio en la curva (DIFFICULTY_CURVE): dónde arranca su primer nivel y dónde termina el último. */
export function barrioDifficulty(step: number): [number, number] {
  const c = DIFFICULTY_CURVE;
  const peak = (s: number) => 1 - (1 - c.firstPeak) * c.peakApproach ** s;
  return [step === 0 ? 0 : c.restart * peak(step - 1), peak(step)];
}

/** Dificultad al comienzo y al final de un nivel: la que fija el nivel o la que le toca en la curva de la campaña. */
export function levelDifficulty(ref: LevelRef): [number, number] {
  const found = getLevel(ref);
  if (!found) throw new Error(`Nivel inexistente: ${ref.barrioId} #${ref.levelIndex + 1}`);
  if (found.level.difficulty) return found.level.difficulty;
  const [start, peak] = barrioDifficulty(barrioStep(ref.barrioId));
  const spans = DIFFICULTY_CURVE.levels;
  const [a, b] = spans[Math.min(ref.levelIndex, spans.length - 1)];
  return [lerp(start, peak, a), lerp(start, peak, b)];
}

/** Cuadras del nivel con su largo y su tramo de dificultad. */
export function blockSpecsFor(level: LevelDef, difficulty: [number, number]): BlockSpec[] {
  const n = Math.min(level.blocks.length, CAMPAIGN_TUNING.blocksPerLevel);
  const length = blockLengthFor(level.durationScale ?? 1);
  const [d0, d1] = difficulty;
  return level.blocks.slice(0, n).map((street, i) => ({
    street,
    length,
    difficulty: [lerp(d0, d1, i / n), lerp(d0, d1, (i + 1) / n)] as [number, number],
    script: level.scripts?.[i],
  }));
}

export function levelSeed(level: LevelDef): number {
  return level.seed ?? seedFromString(level.id);
}

export function buildLevel(ref: LevelRef, overrides: BuildOverrides = {}): BuiltLevel {
  const found = getLevel(ref);
  if (!found) throw new Error(`Nivel inexistente: ${ref.barrioId} #${ref.levelIndex + 1}`);
  const { barrio, level } = found;
  const env = getEnvironment(overrides.environment ?? level.environment);
  const theme = THEMES[barrio.theme] ?? THEMES['san-telmo'];
  const seed = overrides.seed ?? levelSeed(level);
  const traits = traitsFor(barrio, overrides.traitsFrom);
  const layout = generateLevelLayout({
    theme,
    env,
    seed,
    blocks: blockSpecsFor(level, levelDifficulty(ref)),
    traffic: level.traffic ?? 1,
    missionBlock: level.missionBlock ?? null,
    missionId: level.missionId,
    waterBlocks: level.waterBlocks,
    traits,
    // El primer nivel de cada barrio presenta su mecánica de a poco.
    presentsBarrio: ref.levelIndex === 0,
  });
  return { ref, barrio, level, env, theme, traits, seed, layout, stars: level.stars ?? starThresholds(layout) };
}

/**
 * Puntaje de referencia de un nivel: lo que sumaría una partida muy buena
 * (todos los metros, todos los soretes con un multiplicador típico, todos los
 * cruces en verde y la mitad de las cuadras perfectas).
 */
export function referenceScore(layout: LevelLayout): number {
  const meters = Math.floor((layout.length - layout.startX) / PIXELS_PER_METER);
  const dodgeables = layout.obstacles.filter((o) => OBSTACLE_TYPES[o.type].dodgeable).length;
  return (
    meters * SCORING.pointsPerMeter +
    dodgeables * SCORING.dodgePoints * STAR_RULES.referenceMultiplier +
    layout.crossings.length * (CROSSING_TUNING.greenBonus + CROSSING_TUNING.cleanBonus) +
    layout.blocks.length * SCORING.perfectBlockBonus * 0.5 +
    layout.waterLadies.length * WATER_TUNING.dodgeBonus
  );
}

const round500 = (v: number) => Math.max(500, Math.round(v / 500) * 500);

export function starThresholds(layout: LevelLayout): StarThresholds {
  const ref = referenceScore(layout);
  return { two: round500(ref * STAR_RULES.twoStarsFraction), three: round500(ref * STAR_RULES.threeStarsFraction) };
}

/** Estrellas logradas al completar un nivel (completar ya da una). */
export function starsFor(score: number, thresholds: StarThresholds): number {
  if (score >= thresholds.three) return 3;
  if (score >= thresholds.two) return 2;
  return 1;
}

/** Tiempos (segundos) para el bonus de velocidad: excelente, bueno y aceptable. */
export interface SpeedTargets {
  excellent: number;
  good: number;
  ok: number;
}

/** Umbrales por defecto: fracciones de la duración estimada del nivel (ver SPEED_BONUS). */
export function speedTargets(layout: LevelLayout): SpeedTargets {
  const est = estimatedDuration(layout);
  const f = SPEED_BONUS.fractions;
  return { excellent: Math.round(est * f.excellent), good: Math.round(est * f.good), ok: Math.round(est * f.ok) };
}

/** Duración estimada (segundos) de un nivel en una partida normal. */
export function estimatedDuration(layout: LevelLayout): number {
  const walk = (layout.length - layout.startX) / CAMPAIGN_TUNING.estimatedSpeed;
  return walk + layout.crossings.length * CAMPAIGN_TUNING.estimatedCrossingSeconds;
}
