import { expect } from 'vitest';
import { computeEspecialRules, maxEspecialScore } from '../src/social/rules/especialRules';

const RULES = computeEspecialRules();

/** Una vuelta jugada de verdad nunca puede pasarse de los topes con los que valida el servidor. */
export function expectInLimits(id: string, run: { time: number; score: number; coins: number }): void {
  const rules = RULES.find((r) => r.id === id)!;
  const ms = Math.round(run.time * 1000);
  expect(ms, `${id}: tiempo`).toBeGreaterThan(rules.minTimeMs);
  expect(run.coins, `${id}: monedas`).toBeLessThanOrEqual(rules.maxCoins);
  expect(run.score, `${id}: puntaje`).toBeLessThanOrEqual(maxEspecialScore(rules, ms, run.coins));
}
