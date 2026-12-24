import { ITEM_TUNING, PLAYER_TUNING } from '../config/balance';
import type { AchievementCounts } from '../data/achievements';
import type { LevelRef } from '../data/campaign';
import { DEFAULT_CHARACTER_ID } from '../data/characters';
import type { ItemId } from '../data/shop';
import type { GameMode } from './leaderboard';

/** Qué le pasó a cada zapatilla perdida (para el ícono de la HUD). */
export type LifeMark = 'poop' | 'car';

/** Estado del puntaje que se puede guardar y restaurar (checkpoints). */
export interface ScoreSnapshot {
  score: number;
  bestStreak: number;
  dodged: number;
  closeCalls: number;
  hits: number;
  looseTiles: number;
  distancePoints: number;
  dodgePoints: number;
  bonusPoints: number;
  penaltyPoints: number;
  metersAwarded: number;
}

/**
 * Punto de control: se registra al completar cada cuadra. Guarda todo lo
 * necesario para retomar desde la esquina, sin poder cobrar dos veces los
 * bonus ni las monedas de lo que se juega después.
 */
export interface Checkpoint {
  /** Cuadras completadas al llegar a esta esquina. */
  blocksCompleted: number;
  x: number;
  y: number;
  score: ScoreSnapshot;
  coins: number;
  crossingsDone: number;
  missionDone: boolean;
  carHits: number;
  /** Tiempo del cronómetro al llegar a la esquina y parciales de cada esquina. */
  elapsedMs: number;
  splits: number[];
  missionsDone: number;
}

/** Estado de una partida de un nivel. */
export interface RunState {
  levelRef: LevelRef;
  /** Identificador único del intento (evita registrar dos veces el mismo récord). */
  runId: string;
  /** Intento del que viene (al retomar desde una esquina), o null. */
  parentRunId: string | null;
  mode: GameMode;
  /** Personaje elegido: no cambia durante la partida (ni al reintentar desde un checkpoint). */
  characterId: string;
  /** Semilla forzada por depuración (?seed); null = la del nivel. */
  seed: number | null;
  lives: number;
  lifeMarks: LifeMark[];
  /** Soretes pisados (determina qué tan sucias se ven las zapatillas; el que se comió el alfajor no cuenta). */
  poopHits: number;
  /** Objetos de la tienda que lleva en este intento y todavía no se gastaron (uno de cada uno). */
  items: ItemId[];
  /** Objetos que ya hicieron efecto en este intento: son los que se informan al servidor. */
  itemsUsed: ItemId[];
  /** Monedas juntadas en la partida y cuántas ya se acreditaron a la billetera. */
  coins: number;
  coinsBanked: number;
  /** Veces que se retomó desde un checkpoint. */
  continues: number;
  /** Partida asistida (checkpoint o atajo de depuración): no entra al ranking de velocidad. */
  assisted: boolean;
  checkpoint: Checkpoint | null;
  /** Soretes esquivados que ya se sumaron a las estadísticas guardadas. */
  dodgesSubmitted: number;
  missionDone: boolean;
  /** Misiones completadas en la partida (para la pantalla de resultados). */
  missionsDone: number;
  /** Bonus de primera vez de una misión ganado y todavía no acreditado (se guarda con las monedas). */
  missionFirstPending: string | null;
  crossingsDone: number;
  carHits: number;
  /** Logros de esta partida todavía no acreditados al perfil. */
  achievements: AchievementCounts;
  /** Tiempo con el que arranca el cronómetro (al retomar desde un checkpoint). */
  startElapsedMs: number;
  splits: number[];
}

let idCounter = 0;
/** Identificador que no se repite (sin `crypto.randomUUID`, que sólo existe con https o en localhost). */
export function uniqueId(prefix: string): string {
  idCounter++;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export const newRunId = (): string => uniqueId('r');

export interface RunOptions {
  seed?: number | null;
  mode?: GameMode;
  characterId?: string;
}

export function createRun(levelRef: LevelRef, opts: RunOptions = {}): RunState {
  return {
    levelRef: { ...levelRef },
    runId: newRunId(),
    parentRunId: null,
    mode: opts.mode ?? 'normal',
    characterId: opts.characterId ?? DEFAULT_CHARACTER_ID,
    seed: opts.seed ?? null,
    lives: PLAYER_TUNING.lives,
    lifeMarks: [],
    poopHits: 0,
    items: [],
    itemsUsed: [],
    coins: 0,
    coinsBanked: 0,
    continues: 0,
    assisted: false,
    checkpoint: null,
    dodgesSubmitted: 0,
    missionDone: false,
    missionsDone: 0,
    missionFirstPending: null,
    crossingsDone: 0,
    carHits: 0,
    achievements: {},
    startElapsedMs: 0,
    splits: [],
  };
}

/**
 * Partida nueva que retoma desde el último checkpoint: zapatillas limpias,
 * y puntaje, monedas, misiones y cronómetro exactamente como estaban en esa
 * esquina. Queda marcada como asistida (no entra al ranking de velocidad).
 */
export function runFromCheckpoint(run: RunState): RunState {
  const cp = run.checkpoint;
  if (!cp) return createRun(run.levelRef, { seed: run.seed, mode: run.mode, characterId: run.characterId });
  return {
    ...createRun(run.levelRef, { seed: run.seed, mode: run.mode, characterId: run.characterId }),
    parentRunId: run.runId,
    coins: cp.coins,
    // Lo de antes del checkpoint ya se acreditó al llegar a esa esquina.
    coinsBanked: cp.coins,
    continues: run.continues + 1,
    assisted: true,
    checkpoint: { ...cp, score: { ...cp.score }, splits: [...cp.splits] },
    dodgesSubmitted: run.dodgesSubmitted,
    missionDone: cp.missionDone,
    missionsDone: cp.missionsDone,
    crossingsDone: cp.crossingsDone,
    carHits: cp.carHits,
    startElapsedMs: cp.elapsedMs,
    splits: [...cp.splits],
  };
}

/** Le da al intento los objetos que se llevan (uno de cada uno). El alfajor suma su zapatilla desde el arranque. */
export function equipItems(run: RunState, items: readonly ItemId[]): void {
  run.items = [...new Set(items)];
  run.itemsUsed = [];
  if (run.items.includes('alfajor')) run.lives += ITEM_TUNING.alfajor.extraLives;
}

/** Gasta un objeto que lleva (queda anotado en el intento). false = no lo tenía o ya lo usó. */
export function spendRunItem(run: RunState, id: ItemId): boolean {
  if (!run.items.includes(id)) return false;
  run.items = run.items.filter((i) => i !== id);
  run.itemsUsed.push(id);
  return true;
}

/** Zapatillas limpias que le quedan, sin contar la del alfajor (el máximo es siempre el mismo). */
export function shoesLeft(run: RunState): number {
  return Math.min(PLAYER_TUNING.lives, run.lives);
}

/** Monedas pendientes de acreditar (y las marca como acreditadas). */
export function takeUnbankedCoins(run: RunState): number {
  const delta = Math.max(0, run.coins - run.coinsBanked);
  run.coinsBanked = run.coins;
  return delta;
}
