import type { RNG } from '../../core/rng';
import { REGULAR_MODELS, SPECIAL_TUNING, TRAFFIC_TUNING, VEHICLE_ART, type LaneDef } from '../../data/traffic';
import type { CrossingController } from '../crossing/CrossingController';
import type { TrafficLight } from '../crossing/TrafficLight';
import type { MainSignal, StreetIntersection } from './StreetTraffic';

/**
 * Reglas del tránsito de la calle que no dependen del dibujo (se prueban sin
 * Phaser): el semáforo para la calle, las esquinas, qué modelos van en cada
 * nivel, cuánto gira una rueda y a qué velocidad aparece el DeLorean.
 */

/** Segundos finales del titileo peatonal en que la calle ya tiene rojo (para que nadie quede cruzando). */
export const MAIN_RED_BEFORE_CROSS = 1.2;

/**
 * Luz para los autos de la calle según el semáforo de la esquina: tienen verde
 * cuando los peatones de la vereda cruzan la transversal (van en paralelo),
 * amarillo al empezar a titilar el muñequito y rojo un poco antes de que
 * arranque la transversal (así no queda nadie a mitad del cruce).
 */
export function mainSignalFor(light: Pick<TrafficLight, 'phase' | 'timeLeftInPhase'>): MainSignal {
  if (light.phase === 'pedGreen') return 'green';
  if (light.phase === 'pedFlash') return light.timeLeftInPhase > MAIN_RED_BEFORE_CROSS ? 'yellow' : 'red';
  return 'red';
}

/** Esquinas con semáforo, para el tránsito de la calle. */
export function intersectionsFrom(controllers: readonly CrossingController[]): StreetIntersection[] {
  return controllers.map((ctl) => ({
    x0: ctl.geo.roadX0,
    x1: ctl.geo.roadX1,
    signal: () => mainSignalFor(ctl.light),
    crossBusy: (y0: number, y1: number) =>
      ctl.traffic.vehicles.some((v) => {
        const r = ctl.traffic.bodyRect(v);
        return r.y1 > y0 && r.y0 < y1;
      }),
  }));
}

/**
 * Modelos de un nivel: casi todos los que tienen ocupantes animados y el resto
 * al azar (según su peso). Sólo se bajan esos.
 */
export function chooseLevelModels(rng: RNG): string[] {
  const t = TRAFFIC_TUNING;
  const animated = rng.shuffle(REGULAR_MODELS.filter((m) => m.behaviors?.length)).slice(0, t.animatedPerLevel);
  const rest = REGULAR_MODELS.filter((m) => !animated.includes(m));
  const chosen = [...animated];
  while (chosen.length < t.modelsPerLevel && rest.length) {
    const m = rng.weighted(rest.map((item) => ({ item, weight: item.weight })));
    chosen.push(m);
    rest.splice(rest.indexOf(m), 1);
  }
  return chosen.map((m) => m.id);
}

/** ¿Puede ir por ese carril? Los muy altos, sólo por el de adelante (en el del cordón taparían la vereda). */
export function laneAllows(modelId: string, laneId: LaneDef['id']): boolean {
  const art = VEHICLE_ART[modelId];
  return !!art && (laneId === 'cercano' || art.heightU <= TRAFFIC_TUNING.maxFarLaneHeight);
}

/**
 * Cuánto gira una rueda (radianes) al recorrer una distancia: lo que avanza el
 * auto dividido el radio del neumático, así rueda sin patinar (una vuelta
 * entera cada 2π·r).
 */
export function wheelTurn(distance: number, radius: number): number {
  return distance / Math.max(0.5, radius);
}

/**
 * Velocidad del DeLorean mientras se materializa: un poco más rápido que la
 * cámara (que sólo avanza), así toda la aparición pasa en la pantalla aunque
 * el pibe camine o corra. Nunca más lento que el mínimo: ya viene andando.
 */
export function deloreanAppearSpeed(cameraSpeed: number): number {
  const d = SPECIAL_TUNING.delorean;
  return Math.min(d.maxSpeed, Math.max(d.minSpeed, cameraSpeed + d.relSpeed));
}
