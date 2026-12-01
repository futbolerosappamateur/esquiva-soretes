import { SPECIAL_EVENTS, SPECIAL_TUNING, type SpecialEventId } from '../../data/traffic';
import { loadJSON, saveJSON } from '../../core/storage';

/**
 * Qué acontecimientos especiales pasan en un nivel (sin gráficos: se prueba).
 *
 * Se sortea una vez por nivel (no por segundo): así una partida larga no se
 * llena de especiales. A lo sumo uno raro (Mach 5, DeLorean, Jurassic) y,
 * aparte, quizás la Kombi. Para que no se repitan al reiniciar, se guarda
 * cuándo pasó cada uno: no vuelve hasta dentro de unos niveles y unos minutos.
 */

export interface SpecialHistory {
  /** Niveles empezados (cuenta para la espera entre repeticiones). */
  plays: number;
  shown: Partial<Record<SpecialEventId, { play: number; at: number }>>;
}

export interface PlannedSpecial {
  id: SpecialEventId;
  /** Fracción del recorrido del nivel en la que empieza a intentarse. */
  at: number;
  /** Forzado para probar (?evento=): sin esperas ni probabilidades. */
  forced: boolean;
}

const KEY = 'acontecimientos';

export function loadSpecialHistory(): SpecialHistory {
  const h = loadJSON<SpecialHistory>(KEY, { plays: 0, shown: {} });
  return { plays: Number.isFinite(h.plays) ? h.plays : 0, shown: h.shown ?? {} };
}

export function saveSpecialHistory(h: SpecialHistory): void {
  saveJSON(KEY, h);
}

/** ¿Ya puede volver a pasar? (no se repite enseguida, aunque se reinicie el nivel). */
export function specialAvailable(id: SpecialEventId, h: SpecialHistory, now: number): boolean {
  const last = h.shown[id];
  if (!last) return true;
  return h.plays - last.play >= SPECIAL_TUNING.cooldownPlays && now - last.at >= SPECIAL_TUNING.cooldownMinutes * 60_000;
}

/** Anota que pasó (para la espera antes de que se repita). */
export function markSpecialShown(id: SpecialEventId, h: SpecialHistory, now: number): void {
  h.shown[id] = { play: h.plays, at: now };
}

export const SPECIAL_IDS = Object.keys(SPECIAL_EVENTS) as SpecialEventId[];

export function isSpecialId(v: string | null | undefined): v is SpecialEventId {
  return !!v && (SPECIAL_IDS as string[]).includes(v);
}

/**
 * Sorteo de un nivel. Cuenta el nivel como jugado (`h.plays`); quien lo llama
 * guarda el historial.
 */
export function planSpecials(h: SpecialHistory, now: number, random: () => number, forced: SpecialEventId | null = null): PlannedSpecial[] {
  h.plays++;
  if (forced) return [{ id: forced, at: 0, forced: true }];
  const [w0, w1] = SPECIAL_TUNING.window;
  const when = () => w0 + random() * (w1 - w0);
  const out: PlannedSpecial[] = [];
  const rares = SPECIAL_IDS.filter((id) => SPECIAL_EVENTS[id].rare && specialAvailable(id, h, now)).filter(
    (id) => random() < SPECIAL_EVENTS[id].chancePerLevel,
  );
  if (rares.length) out.push({ id: rares[Math.floor(random() * rares.length)], at: when(), forced: false });
  for (const id of SPECIAL_IDS) {
    if (SPECIAL_EVENTS[id].rare || !specialAvailable(id, h, now) || random() >= SPECIAL_EVENTS[id].chancePerLevel) continue;
    let at = when();
    // Lejos del otro, si hay uno.
    if (out.some((p) => Math.abs(p.at - at) < 0.25)) at = at > 0.5 ? at - 0.3 : at + 0.3;
    out.push({ id, at: Math.min(w1, Math.max(w0, at)), forced: false });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** Dibujos que necesitan los acontecimientos planeados (se bajan sólo esos). */
export function specialArt(plan: readonly PlannedSpecial[]): string[] {
  return [...new Set(plan.flatMap((p) => SPECIAL_EVENTS[p.id].art))];
}
