import { COIN_TUNING, ESPECIAL_TUNING } from '../config/balance';
import { BARRIOS } from '../data/campaign';
import { ESPECIALES, especialById } from '../data/especiales';
import { barrioStars, completedLevels, isBarrioCompleted, type EspecialProgress, type SaveData } from './progress';

/** Las reglas de los niveles especiales: cuándo se abren, qué premio dan y su propio récord. */

const NEVER: EspecialProgress = { won: false, stars: 0, bestScore: 0, plays: 0 };
export const especialProgress = (save: Readonly<SaveData>, id: string): EspecialProgress => save.especiales[id] ?? NEVER;

/** Se abre al completar su barrio (también si ya estaba completo de antes). */
export function isEspecialUnlocked(save: Readonly<SaveData>, id: string): boolean {
  const def = especialById(id);
  return def !== null && (isBarrioCompleted(save as SaveData, def.barrioId) || especialProgress(save, id).plays > 0);
}

export interface EspecialResult {
  won: boolean;
  stars: number;
  score: number;
  /** Monedas juntadas en el camino. */
  coins: number;
}

/** Lo que cuenta una escena al terminar: además, los segundos que duró. */
export type EspecialRunSource = EspecialResult & { time: number };

export interface EspecialOutcome {
  newStars: number;
  newRecord: boolean;
  /** Lo que va a la billetera: las estrellas nuevas y parte de lo juntado. */
  coins: number;
}

/**
 * Anota una vuelta. Las estrellas y el récord nunca bajan; perder no quita
 * nada. No toca los niveles, los barrios ni los rankings de siempre.
 */
export function applyEspecialResult(save: SaveData, id: string, r: EspecialResult): EspecialOutcome {
  const prev = especialProgress(save, id);
  const stars = r.won ? Math.max(prev.stars, Math.min(3, Math.max(1, r.stars))) : prev.stars;
  const score = r.won ? Math.max(0, Math.floor(r.score)) : 0;
  const newStars = stars - prev.stars;
  save.especiales[id] = { won: prev.won || r.won, stars, bestScore: Math.max(prev.bestScore, score), plays: prev.plays + 1 };
  return { newStars, newRecord: score > prev.bestScore, coins: newStars * COIN_TUNING.newStarCoins * ESPECIAL_TUNING.starWorth + Math.floor(r.coins * ESPECIAL_TUNING.coinShare) };
}

/** El ranking del especial entre los perfiles de este dispositivo, de mayor a menor. */
export function especialRanking(profiles: readonly { id: string; nickname: string; data: Readonly<SaveData> }[], id: string): { id: string; nickname: string; score: number; stars: number }[] {
  return profiles
    .map((p) => ({ id: p.id, nickname: p.nickname, score: especialProgress(p.data, id).bestScore, stars: especialProgress(p.data, id).stars }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
}

/** ¿Ya completó los 48 barrios? Entonces la ciudad le hace un desfile. */
export const campaignDone = (save: Readonly<SaveData>): boolean => BARRIOS.every((b) => isBarrioCompleted(save as SaveData, b.id));

/** Lo que se cuenta en el desfile del final. */
export function finalStats(saved: Readonly<SaveData>) {
  const save = saved as SaveData;
  const total = (f: (b: (typeof BARRIOS)[number]) => number) => BARRIOS.reduce((n, b) => n + f(b), 0);
  return {
    barrios: total((b) => Number(isBarrioCompleted(save, b.id))),
    niveles: total((b) => completedLevels(save, b)),
    estrellas: total((b) => barrioStars(save, b).stars),
    maxEstrellas: total((b) => barrioStars(save, b).max),
    especiales: ESPECIALES.filter((e) => especialProgress(save, e.id).won).length,
    maxEspeciales: ESPECIALES.length,
    monedas: save.wallet.totalEarned,
  };
}
