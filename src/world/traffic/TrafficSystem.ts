import type Phaser from 'phaser';
import { RNG } from '../../core/rng';
import { KIND_SPEED, TRAFFIC_MODEL_BY_ID, TRAFFIC_TUNING, VEHICLE_ART, vehicleArtUrl, type TrafficModel } from '../../data/traffic';
import type { CrossingController } from '../crossing/CrossingController';
import { LAYOUT } from '../../config/constants';
import { StreetTraffic, type StreetCar, type StreetCarSpec } from './StreetTraffic';
import { intersectionsFrom, laneAllows } from './trafficRules';
import { VehicleView } from './VehicleView';

/** Pone a bajar (en segundo plano, sin frenar el nivel) los dibujos que faltan. Devuelve cuántos. */
export function loadVehicleArt(scene: Phaser.Scene, ids: readonly string[]): number {
  let n = 0;
  for (const id of ids) {
    const art = VEHICLE_ART[id];
    if (!art || scene.textures.exists(art.key)) continue;
    const url = vehicleArtUrl(art);
    scene.load.atlas(art.key, url.png, url.json);
    n++;
  }
  return n;
}

export interface TrafficSystemOptions {
  controllers: readonly CrossingController[];
  /** Multiplicador de la cantidad de autos (barrio × nivel × ambientación). */
  density: number;
  /** Modelos del nivel (los dibujos pueden ir llegando de a poco). */
  models: readonly string[];
  seed: number;
  /** Tinte de la ambientación (de noche, más oscuros). */
  tint: number;
  /** Prueba de dos autos (?transito=prueba): uno por carril. */
  testPair?: boolean;
}

/**
 * El tránsito de la calle: la simulación (StreetTraffic) y el dibujo de cada
 * auto. Los dibujos se reusan: cuando un auto se va, su vista queda guardada
 * para el próximo del mismo modelo.
 */
export class TrafficSystem {
  readonly sim: StreetTraffic;
  private readonly views = new Map<number, VehicleView>();
  private readonly pool = new Map<string, VehicleView[]>();
  private readonly recent: string[] = [];
  private readonly rng: RNG;
  private started = false;
  /** Autos manejados por un acontecimiento especial (su vista la maneja él). */
  readonly external = new Set<number>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly opts: TrafficSystemOptions,
  ) {
    this.rng = new RNG(opts.seed);
    this.sim = new StreetTraffic({
      lanes: TRAFFIC_TUNING.lanes,
      density: opts.density,
      rng: this.rng,
      pickModel: (lane) => this.pick(lane),
      intersections: intersectionsFrom(opts.controllers),
      testPair: opts.testPair,
    });
    this.sim.specLookup = (id) => this.specOf(id);
    // Los de la transversal no entran a la calle mientras un auto de ella está cruzando.
    for (const ctl of opts.controllers) {
      ctl.traffic.mainStreet = {
        y0: LAYOUT.streetTop,
        y1: LAYOUT.streetTop + 52,
        busy: (x0, x1) => this.sim.cars.some((c) => c.x + c.length / 2 > x0 && c.x - c.length / 2 < x1),
      };
    }
  }

  /** Datos de un modelo para la simulación (null si su dibujo todavía no llegó). */
  specOf(modelId: string): StreetCarSpec | null {
    const art = VEHICLE_ART[modelId];
    const model = TRAFFIC_MODEL_BY_ID[modelId];
    if (!art || !model || !this.scene.textures.exists(art.key)) return null;
    return { modelId, length: art.lengthU, speedFactor: KIND_SPEED[model.kind] };
  }

  private pick(lane: number): StreetCarSpec | null {
    const laneId = TRAFFIC_TUNING.lanes[lane]?.id;
    if (!laneId) return null;
    const options = this.opts.models.filter((id) => laneAllows(id, laneId) && this.scene.textures.exists(VEHICLE_ART[id].key));
    if (!options.length) return null;
    // Que no se repita el mismo modelo seguido (si hay de dónde elegir).
    const fresh = options.filter((id) => !this.recent.includes(id));
    const list = fresh.length ? fresh : options;
    const id = this.rng.weighted(list.map((item) => ({ item, weight: TRAFFIC_MODEL_BY_ID[item].weight })));
    this.recent.push(id);
    if (this.recent.length > 4) this.recent.shift();
    return this.specOf(id);
  }

  /** Vista de un modelo (reusada si hay una guardada). */
  takeView(modelId: string): VehicleView | null {
    const art = VEHICLE_ART[modelId];
    const model: TrafficModel | undefined = TRAFFIC_MODEL_BY_ID[modelId];
    if (!art || !model || !this.scene.textures.exists(art.key)) return null;
    const stored = this.pool.get(modelId)?.pop();
    const view = stored ?? new VehicleView(this.scene, art, model);
    view.reset();
    view.setTint(this.opts.tint);
    view.startBehavior();
    return view;
  }

  releaseView(view: VehicleView): void {
    view.setVisible(false);
    view.container.setActive(false);
    const list = this.pool.get(view.art.id) ?? [];
    list.push(view);
    this.pool.set(view.art.id, list);
  }

  update(dt: number, left: number, right: number): void {
    if (!this.started) {
      // La calle arranca con autos (en cuanto haya algún dibujo).
      if (!this.opts.models.some((id) => this.scene.textures.exists(VEHICLE_ART[id]?.key ?? ''))) return;
      this.started = true;
      this.sim.populate(left, right);
    }
    this.sim.update(dt, left, right);
    this.syncViews(dt, left, right);
  }

  private syncViews(dt: number, left: number, right: number): void {
    const alive = new Set<number>();
    for (const car of this.sim.cars) {
      if (this.external.has(car.id)) continue;
      alive.add(car.id);
      let view = this.views.get(car.id);
      if (!view) {
        view = this.takeView(car.modelId) ?? undefined;
        if (!view) continue;
        this.views.set(car.id, view);
      }
      const lane = TRAFFIC_TUNING.lanes[car.lane];
      view.place(car.x, lane.baseY, car.dir);
      const visible = car.x + car.length / 2 > left - 20 && car.x - car.length / 2 < right + 20;
      view.setVisible(visible);
      if (visible) view.update(dt, car, car.x, lane.baseY);
    }
    for (const [id, view] of this.views) {
      if (alive.has(id)) continue;
      this.releaseView(view);
      this.views.delete(id);
    }
  }

  viewOf(car: StreetCar): VehicleView | undefined {
    return this.views.get(car.id);
  }

  destroy(): void {
    this.views.forEach((v) => v.destroy());
    this.pool.forEach((list) => list.forEach((v) => v.destroy()));
    this.views.clear();
    this.pool.clear();
  }
}
