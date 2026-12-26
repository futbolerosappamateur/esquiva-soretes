import { describe, expect, it } from 'vitest';
import { CROSSING_TUNING, PLAYER_TUNING } from '../src/config/balance';
import { GAME_HEIGHT, GAME_WIDTH, LAYOUT } from '../src/config/constants';
import { RNG } from '../src/core/rng';
import {
  KIND_SPEED,
  REGULAR_MODELS,
  SPECIAL_EVENTS,
  SPECIAL_TUNING,
  TRAFFIC_MODELS,
  TRAFFIC_TUNING,
  VEHICLE_ART,
  type LaneDef,
} from '../src/data/traffic';
import { BARRIOS } from '../src/data/campaign';
import { CLAY_BINS, CLAY_CANOPIES, CLAY_LAMPS, CLAY_POOPS, CLAY_TREES, clayPoopFor, FOREGROUND_TREES, spotHash, URBAN_ART, urbanAtlasUrl } from '../src/data/urban';
import { chooseClayTree, treeOverlap, visibleBoxes } from '../src/world/clayTrees';
import { OBSTACLE_TYPES } from '../src/entities/obstacles/ObstacleTypes';
import { CrossingController, TRAFFIC_NEAR_STOP_Y, type CrossingGeometry } from '../src/world/crossing/CrossingController';
import { PHASE_ORDER, TrafficLight } from '../src/world/crossing/TrafficLight';
import { buildLevel } from '../src/world/levelBuilder';
import {
  isSpecialId,
  markSpecialShown,
  planSpecials,
  specialArt,
  specialAvailable,
  type SpecialHistory,
} from '../src/world/traffic/specialPlan';
import { StreetTraffic, type MainSignal, type StreetCar, type StreetCarSpec, type StreetIntersection } from '../src/world/traffic/StreetTraffic';
import { chooseLevelModels, deloreanAppearSpeed, laneAllows, MAIN_RED_BEFORE_CROSS, mainSignalFor, wheelTurn } from '../src/world/traffic/trafficRules';

const DT = 1 / 60;
const SLOW = 30000;
/** Archivos que genera el conversor (los atlas, con sus nombres de cuadro). */
const VEHICLE_ATLASES = import.meta.glob('../public/assets/vehiculos/*.json', { eager: true, import: 'default' }) as Record<string, { frames: Record<string, unknown> }>;
const VEHICLE_PNGS = Object.keys(import.meta.glob('../public/assets/vehiculos/*.png', { query: '?url', import: 'default' }));
const URBAN_IMAGES = Object.keys(import.meta.glob('../public/assets/urbanos/*.webp', { query: '?url', import: 'default' }));
const LANES = TRAFFIC_TUNING.lanes;
const FAR = LANES.findIndex((l) => l.id === 'lejano');
const NEAR = LANES.findIndex((l) => l.id === 'cercano');

// ---------------------------------------------------------------------------
// Ayudas
// ---------------------------------------------------------------------------

/** Autos de prueba de distintos largos (como los de verdad: de 56 a 112 unidades). */
const SPECS: StreetCarSpec[] = [
  { modelId: 'chico', length: 60, speedFactor: KIND_SPEED.chico },
  { modelId: 'sedan', length: 92, speedFactor: KIND_SPEED.sedan },
  { modelId: 'combi', length: 112, speedFactor: KIND_SPEED.combi },
];

function street(opts: { seed?: number; density?: number; intersections?: StreetIntersection[]; testPair?: boolean; lanes?: LaneDef[] } = {}): StreetTraffic {
  const rng = new RNG(opts.seed ?? 7);
  const pick = new RNG((opts.seed ?? 7) ^ 0x51);
  const sim = new StreetTraffic({
    lanes: opts.lanes ?? LANES,
    density: opts.density ?? 1,
    rng,
    pickModel: () => SPECS[Math.floor(pick.next() * SPECS.length)],
    intersections: opts.intersections ?? [],
    testPair: opts.testPair,
  });
  sim.specLookup = (id) => SPECS.find((s) => s.modelId === id) ?? { modelId: id, length: 100, speedFactor: 0.9 };
  return sim;
}

/** Esquina con un semáforo que maneja la prueba. */
function corner(x0: number, width = 104): StreetIntersection & { light: MainSignal; busy: boolean } {
  const c = {
    x0,
    x1: x0 + width,
    light: 'green' as MainSignal,
    busy: false,
    signal: () => c.light,
    crossBusy: () => c.busy,
  };
  return c;
}

const body = (c: StreetCar) => [c.x - c.length / 2, c.x + c.length / 2];
const overlaps = (c: StreetCar, x0: number, x1: number) => body(c)[1] > x0 && body(c)[0] < x1;

/** Corre la simulación con la cámara fija en [left, left + 480]; `each` se llama en cada paso. */
function run(sim: StreetTraffic, seconds: number, left = 0, each?: (t: number) => void): void {
  for (let t = 0; t < seconds; t += DT) {
    sim.update(DT, left, left + 480);
    each?.(t);
  }
}

// ---------------------------------------------------------------------------
// Dibujos y modelos
// ---------------------------------------------------------------------------

describe('Autos: dibujos y modelos', () => {
  it('cada modelo tiene su dibujo, con dos ruedas dentro de la carrocería y apoyadas en el piso', () => {
    for (const m of TRAFFIC_MODELS) {
      const art = VEHICLE_ART[m.id];
      expect(art, m.id).toBeDefined();
      expect(art.wheels?.length, m.id).toBe(2);
      for (const w of art.wheels ?? []) {
        expect(w.x - w.r, m.id).toBeGreaterThan(-2);
        expect(w.x + w.r, m.id).toBeLessThan(art.body.w + 2);
        // El disco que gira es la parte de adentro de la rueda: nunca más grande que el neumático.
        expect(w.rr, m.id).toBeLessThan(w.r);
        expect(w.rr, m.id).toBeGreaterThan(w.r * 0.35);
        // Las ruedas tocan el piso (a lo sumo 1,5 unidades por encima de la línea de apoyo).
        expect(art.groundY - (w.y + w.r), m.id).toBeLessThan(1.5 * art.ppu);
      }
      // Las dos ruedas, a la misma altura (el auto no viene torcido).
      const [a, b] = art.wheels ?? [];
      expect(Math.abs(a.y + a.r - (b.y + b.r)), m.id).toBeLessThan(2.5 * art.ppu);
    }
  });

  it('los archivos del juego están y tienen la carrocería, las ruedas y los ocupantes', () => {
    for (const art of Object.values(VEHICLE_ART)) {
      expect(VEHICLE_PNGS, art.file).toContain(`../public/assets/vehiculos/${art.file}`);
      const atlas = VEHICLE_ATLASES[`../public/assets/vehiculos/${art.file.replace(/\.png$/, '.json')}`];
      expect(atlas, art.file).toBeDefined();
      const names = Object.keys(atlas.frames);
      if (art.frames) {
        for (let i = 0; i < art.frames; i++) expect(names, art.id).toContain(`f${i}`);
        continue;
      }
      expect(names, art.id).toEqual(expect.arrayContaining(['body', 'w0', 'w1']));
      (art.overlays ?? []).forEach((o, i) => {
        if (o) expect(names, art.id).toContain(`o${i}`);
      });
      if (art.mirrored) expect(names, art.id).toContain('body-m');
      for (const f of art.full ?? []) expect(names, art.id).toContain(`m${f.frame}`);
    }
  });

  it('todos están dibujados a la misma escala (4 píxeles por unidad) y con medidas creíbles', () => {
    for (const [id, art] of Object.entries(VEHICLE_ART)) {
      expect(art.ppu, id).toBe(4);
      expect(art.heightU, id).toBeGreaterThan(38);
      expect(art.heightU, id).toBeLessThan(66);
      expect(art.lengthU, id).toBeGreaterThan(54);
      expect(art.lengthU, id).toBeLessThan(116);
    }
    // Un Fiat 500 es más corto que una combi.
    expect(VEHICLE_ART['fiat500-amarillo'].lengthU).toBeLessThan(VEHICLE_ART['combi-crema'].lengthU);
  });

  it('las historias de los ocupantes usan cuadros que existen y que cambian algo', () => {
    for (const m of TRAFFIC_MODELS) {
      for (const b of m.behaviors ?? []) {
        const art = VEHICLE_ART[m.id];
        expect(art.overlays, `${m.id}/${b.id}`).toBeDefined();
        for (const f of b.frames) {
          expect(f, `${m.id}/${b.id}`).toBeGreaterThanOrEqual(0);
          expect(f, `${m.id}/${b.id}`).toBeLessThan(art.overlays!.length);
        }
        expect(b.frames.some((f) => art.overlays![f]), `${m.id}/${b.id}: ningún cuadro cambia la cabina`).toBe(true);
      }
    }
  });

  it('hay variedad: taxis, combis y camionetas, familias y autos con un solo conductor', () => {
    const kinds = (k: string) => REGULAR_MODELS.filter((m) => m.kind === k).length;
    expect(kinds('taxi')).toBeGreaterThanOrEqual(2);
    expect(kinds('combi')).toBeGreaterThanOrEqual(3);
    expect(kinds('camioneta')).toBeGreaterThanOrEqual(2);
    expect(REGULAR_MODELS.filter((m) => /familia/.test(m.occupants)).length).toBeGreaterThanOrEqual(4);
    expect(REGULAR_MODELS.filter((m) => /^un(a)? (conductor|conductora)$/.test(m.occupants)).length).toBeGreaterThanOrEqual(8);
    // Con ocupantes animados: charla, saludo, puño, risas, música...
    expect(REGULAR_MODELS.filter((m) => m.behaviors?.length).length).toBeGreaterThanOrEqual(6);
  });

  it('los especiales no salen en el tránsito de todos los días', () => {
    const regular = REGULAR_MODELS.map((m) => m.id);
    for (const id of ['kombi-amarilla', 'mach5', 'delorean', 'jeep-safari']) expect(regular).not.toContain(id);
  });

  it('el tiranosaurio no es un auto: tiene su propia animación de correr, sin ruedas', () => {
    const dino = VEHICLE_ART.tiranosaurio;
    expect(dino.frames).toBe(8);
    expect(dino.wheels).toBeUndefined();
    expect(TRAFFIC_MODELS.map((m) => m.id)).not.toContain('tiranosaurio');
  });

  it('las ruedas giran según lo que avanza el auto: una vuelta cada 2π·r (no patinan)', () => {
    const r = 9.5;
    expect(wheelTurn(2 * Math.PI * r, r)).toBeCloseTo(2 * Math.PI, 6);
    expect(wheelTurn(100, r) / wheelTurn(50, r)).toBeCloseTo(2, 6);
  });

  it('cada nivel elige unos 14 modelos, casi todos los animados, y siempre los mismos para la misma semilla', () => {
    const a = chooseLevelModels(new RNG(1234));
    const b = chooseLevelModels(new RNG(1234));
    expect(a).toEqual(b);
    expect(a.length).toBe(TRAFFIC_TUNING.modelsPerLevel);
    expect(new Set(a).size).toBe(a.length);
    const animated = a.filter((id) => REGULAR_MODELS.find((m) => m.id === id)?.behaviors?.length);
    expect(animated.length).toBeGreaterThanOrEqual(TRAFFIC_TUNING.animatedPerLevel);
  });
});

// ---------------------------------------------------------------------------
// Carriles
// ---------------------------------------------------------------------------

describe('Carriles', () => {
  it('dos carriles con sentidos opuestos, dentro de la calle', () => {
    expect(LANES).toHaveLength(2);
    expect(LANES[0].dir).toBe(-LANES[1].dir);
    for (const l of LANES) {
      expect(l.baseY).toBeGreaterThan(LAYOUT.streetTop + 20);
      expect(l.baseY).toBeLessThanOrEqual(GAME_HEIGHT);
    }
    // El del cordón está más al fondo y va hacia la izquierda (se maneja por la derecha).
    expect(LANES[FAR].baseY).toBeLessThan(LANES[NEAR].baseY);
    expect(LANES[FAR].dir).toBe(-1);
  });

  it('en el carril del cordón sólo van los que casi no asoman sobre la vereda', () => {
    for (const m of REGULAR_MODELS) {
      const art = VEHICLE_ART[m.id];
      if (!laneAllows(m.id, 'lejano')) continue;
      // El techo, a lo sumo 4 unidades por encima del borde de la zona donde se camina.
      expect(LANES[FAR].baseY - art.heightU, m.id).toBeGreaterThan(LAYOUT.walkMaxY - 4);
    }
    // Las combis, sólo por el carril de adelante.
    expect(laneAllows('combi-crema', 'lejano')).toBe(false);
    expect(laneAllows('combi-crema', 'cercano')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Tránsito de la calle
// ---------------------------------------------------------------------------

describe('Tránsito de la calle', () => {
  it(
    'nadie estacionado: sin semáforos, todos los autos circulan todo el tiempo',
    () => {
      const sim = street({ density: 1.6 });
      sim.populate(0, 480);
      let maxStopped = 0;
      let seen = 0;
      run(sim, 180, 0, () => {
        for (const c of sim.cars) {
          maxStopped = Math.max(maxStopped, c.stopped);
          expect(c.speed).toBeGreaterThan(20);
        }
        seen = Math.max(seen, sim.cars.length);
      });
      expect(seen).toBeGreaterThan(2);
      expect(maxStopped).toBe(0);
    },
    SLOW,
  );

  it(
    'cada auto respeta su carril y su sentido, sin encimarse con el de adelante',
    () => {
      const sim = street({ seed: 99, density: 2 });
      sim.populate(0, 480);
      const laneOf = new Map<number, number>();
      const lastX = new Map<number, number>();
      run(sim, 150, 0, () => {
        for (const c of sim.cars) {
          expect(c.dir).toBe(LANES[c.lane].dir);
          const lane = laneOf.get(c.id);
          if (lane === undefined) laneOf.set(c.id, c.lane);
          else expect(c.lane).toBe(lane);
          const prev = lastX.get(c.id);
          if (prev !== undefined) expect(c.dir * (c.x - prev)).toBeGreaterThanOrEqual(-1e-6);
          lastX.set(c.id, c.x);
        }
        for (let lane = 0; lane < LANES.length; lane++) {
          const list = sim.cars.filter((c) => c.lane === lane).sort((a, b) => a.x - b.x);
          for (let k = 1; k < list.length; k++) {
            const gap = body(list[k])[0] - body(list[k - 1])[1];
            expect(gap).toBeGreaterThanOrEqual(TRAFFIC_TUNING.minGap * 0.5 - 0.01);
          }
        }
      });
    },
    SLOW,
  );

  it(
    'aparecen fuera de la pantalla (entran de a poco por los bordes)',
    () => {
      const sim = street({ seed: 5, density: 2 });
      sim.populate(0, 480);
      const known = new Set(sim.cars.map((c) => c.id));
      let fresh = 0;
      run(sim, 120, 0, () => {
        for (const c of sim.cars) {
          if (known.has(c.id)) continue;
          known.add(c.id);
          fresh++;
          // Enteros fuera de la pantalla al aparecer.
          expect(body(c)[1] <= 0 || body(c)[0] >= 480, `auto ${c.id} en ${c.x}`).toBe(true);
        }
      });
      expect(fresh).toBeGreaterThan(10);
    },
    SLOW,
  );

  it(
    'la calle tiene ratos sin autos y ratos con varios (no es un desfile parejo)',
    () => {
      const sim = street({ seed: 11 });
      sim.populate(0, 480);
      const samples: number[] = [];
      let k = 0;
      run(sim, 400, 0, () => {
        if (k++ % 30 === 0) samples.push(sim.cars.filter((c) => overlaps(c, 0, 480)).length);
      });
      const empty = samples.filter((n) => n === 0).length / samples.length;
      const busy = samples.filter((n) => n >= 3).length / samples.length;
      expect(empty).toBeGreaterThan(0.1);
      expect(empty).toBeLessThan(0.75);
      expect(busy).toBeGreaterThan(0.03);
    },
    SLOW,
  );

  it(
    'con el semáforo en rojo frenan antes de la esquina, y con el verde arrancan y pasan',
    () => {
      const c = corner(2000);
      c.light = 'red';
      const sim = street({ seed: 21, density: 2, intersections: [c] });
      let stoppedAtLine = 0;
      run(sim, 40, 1760, () => {
        for (const car of sim.cars) {
          expect(overlaps(car, c.x0, c.x1), `auto ${car.id} en la esquina con rojo`).toBe(false);
          const front = car.x + (car.dir * car.length) / 2;
          const line = car.dir === 1 ? c.x0 - TRAFFIC_TUNING.stopMargin : c.x1 + TRAFFIC_TUNING.stopMargin;
          if (car.speed < 0.5 && Math.abs(front - line) < 1.5) stoppedAtLine++;
        }
      });
      expect(stoppedAtLine).toBeGreaterThan(0);
      // Verde: los que esperaban cruzan.
      c.light = 'green';
      let crossed = 0;
      run(sim, 20, 1760, () => {
        crossed = Math.max(crossed, sim.cars.filter((car) => overlaps(car, c.x0, c.x1)).length);
      });
      expect(crossed).toBeGreaterThan(0);
    },
    SLOW,
  );

  it(
    'si el semáforo cambia de golpe, el que ya no llega a frenar pasa y el resto frena',
    () => {
      const c = corner(2000);
      const sim = street({ lanes: [LANES[NEAR]], testPair: true, intersections: [c] });
      // Un auto a 20 unidades de la línea, a toda velocidad: ya no frena.
      for (let k = 0; k < 300 && !sim.cars.length; k++) sim.update(DT, 1760, 2240);
      const car = sim.cars[0] ?? null;
      expect(car).not.toBeNull();
      car!.x = c.x0 - TRAFFIC_TUNING.stopMargin - 20 - car!.length / 2;
      car!.speed = 150;
      c.light = 'red';
      let entered = false;
      run(sim, 3, 1760, () => {
        if (sim.cars.includes(car!) && overlaps(car!, c.x0, c.x1)) entered = true;
      });
      expect(entered).toBe(true);
      // Otro, lejos: frena.
      const sim2 = street({ lanes: [LANES[NEAR]], testPair: true, intersections: [c] });
      for (let k = 0; k < 300 && !sim2.cars.length; k++) sim2.update(DT, 1760, 2240);
      const far = sim2.cars[0]!;
      far.x = c.x0 - 260;
      far.speed = 150;
      run(sim2, 6, 1760);
      expect(overlaps(far, c.x0, c.x1)).toBe(false);
      expect(far.speed).toBeLessThan(0.5);
    },
    SLOW,
  );

  it(
    'no se meten en la esquina mientras cruzan los de la transversal',
    () => {
      const c = corner(2000);
      c.busy = true;
      const sim = street({ seed: 33, density: 2, intersections: [c] });
      run(sim, 30, 1760, () => {
        for (const car of sim.cars) expect(overlaps(car, c.x0, c.x1)).toBe(false);
      });
    },
    SLOW,
  );

  it(
    'no bloquean la esquina: si del otro lado no hay lugar, esperan antes',
    () => {
      const a = corner(2000);
      // Otra esquina enseguida, en rojo: la fila que se forma no tiene que quedar adentro de la primera.
      const b = corner(a.x1 + 150);
      b.light = 'red';
      const sim = street({ seed: 3, density: 3, intersections: [a, b], lanes: [LANES[NEAR]] });
      run(sim, 60, 1800, () => {
        for (const car of sim.cars) if (car.speed < 1) expect(overlaps(car, a.x0, a.x1), `auto ${car.id} parado en la esquina`).toBe(false);
      });
    },
    SLOW,
  );

  it('prueba de dos autos: uno por carril', () => {
    const sim = street({ testPair: true, density: 3 });
    let both = false;
    run(sim, 30, 0, () => {
      for (let lane = 0; lane < LANES.length; lane++) expect(sim.cars.filter((c) => c.lane === lane).length).toBeLessThanOrEqual(1);
      if (sim.cars.length === 2) both = true;
    });
    expect(both).toBe(true);
  });

  it('un carril reservado para un especial no recibe autos nuevos', () => {
    const sim = street({ density: 3 });
    sim.reserved.add(FAR);
    run(sim, 30);
    expect(sim.cars.filter((c) => c.lane === FAR)).toHaveLength(0);
    expect(sim.cars.filter((c) => c.lane === NEAR).length).toBeGreaterThan(0);
  });

  it('van claramente más rápido que el pibe corriendo (con 118 a 172 había autos que iban a la par)', () => {
    // Le sacan más de 50 por segundo: cruzan la pantalla en menos de 10 segundos aunque el pibe corra.
    const fast = PLAYER_TUNING.runSpeed + 50;
    const slowest = TRAFFIC_TUNING.speed[0] * Math.min(...REGULAR_MODELS.map((m) => KIND_SPEED[m.kind]));
    expect(slowest).toBeGreaterThan(fast);
    expect(SPECIAL_EVENTS.kombi.speed).toBeGreaterThan(fast);
    const sim = street({ density: 1.5 });
    sim.populate(0, 480);
    let seen = 0;
    run(sim, 20, 0, () => {
      for (const c of sim.cars) {
        expect(c.cruise).toBeGreaterThan(fast);
        seen++;
      }
    });
    expect(seen).toBeGreaterThan(0);
  });

  it('la Kombi pedida entra con su propia velocidad', () => {
    const sim = street({ lanes: [LANES[NEAR]], density: 0.5 });
    sim.queueModel(0, 'kombi-amarilla', SPECIAL_EVENTS.kombi.speed);
    let kombi: StreetCar | undefined;
    for (let k = 0; k < 1200 && !kombi; k++) {
      sim.update(DT, 0, 480);
      kombi = sim.cars.find((c) => c.modelId === 'kombi-amarilla');
    }
    expect(kombi).toBeDefined();
    expect(kombi!.cruise).toBe(SPECIAL_EVENTS.kombi.speed);
    expect(sim.isQueued(0)).toBe(false);
  });

  it(
    'al vaciar los carriles para un acontecimiento quedan libres a tiempo, aunque haya mucho tránsito y el pibe corra',
    () => {
      const d = SPECIAL_TUNING.delorean;
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const sim = street({ seed, density: TRAFFIC_TUNING.barrio.monserrat });
        let left = 0;
        sim.populate(left, left + GAME_WIDTH);
        // Un rato de tránsito normal, con la cámara siguiendo al pibe que corre.
        for (let k = 0; k < 600; k++) {
          left += PLAYER_TUNING.runSpeed * DT;
          sim.update(DT, left, left + GAME_WIDTH);
        }
        // Le toca a un acontecimiento: dejan de entrar autos por los dos carriles.
        sim.reserved.add(NEAR);
        sim.reserved.add(FAR);
        let delorean = Infinity;
        let mach5 = Infinity;
        for (let t = 0; t < SPECIAL_TUNING.clearMaxSeconds; t += DT) {
          left += PLAYER_TUNING.runSpeed * DT;
          const right = left + GAME_WIDTH;
          sim.update(DT, left, right);
          const x = left + d.screenX;
          if (delorean === Infinity && sim.laneClear(NEAR, x - 260, x + 260)) delorean = t;
          if (mach5 === Infinity && sim.laneClear(FAR, left - 350, right + 350) && sim.laneClear(NEAR, left - 40, right + 40)) mach5 = t;
        }
        expect(delorean, `semilla ${seed}`).toBeLessThan(SPECIAL_TUNING.clearMaxSeconds);
        expect(mach5, `semilla ${seed}`).toBeLessThan(SPECIAL_TUNING.clearMaxSeconds);
      }
    },
    SLOW,
  );
});

// ---------------------------------------------------------------------------
// Semáforos de la calle y de la transversal
// ---------------------------------------------------------------------------

describe('Semáforo de la calle', () => {
  it('la calle tiene verde cuando cruzan los peatones (en paralelo) y nunca a la vez que la transversal', () => {
    const light = new TrafficLight(CROSSING_TUNING.timing);
    const seen = new Set<string>();
    for (let t = 0; t < light.cycleLength * 2; t += 0.05) {
      light.update(0.05);
      const main = mainSignalFor(light);
      seen.add(`${light.phase}:${main}`);
      if (light.vehicle !== 'red') expect(main).toBe('red');
      if (main === 'green') expect(light.phase).toBe('pedGreen');
      if (light.phase === 'pedFlash' && light.timeLeftInPhase <= MAIN_RED_BEFORE_CROSS) expect(main).toBe('red');
    }
    expect(seen.has('pedGreen:green')).toBe(true);
    expect(seen.has('pedFlash:yellow')).toBe(true);
    expect(PHASE_ORDER).toContain('pedFlash');
  });
});

describe('Transversales y la calle', () => {
  function geometry(dir: 1 | -1): CrossingGeometry {
    const x0 = 4000;
    const roadX0 = x0 + CROSSING_TUNING.roadInset;
    const roadX1 = x0 + CROSSING_TUNING.width - CROSSING_TUNING.roadInset;
    const laneW = (roadX1 - roadX0) / 2;
    return { x0, x1: x0 + CROSSING_TUNING.width, roadX0, roadX1, laneXs: [roadX0 + laneW / 2, roadX0 + laneW * 1.5], dir };
  }

  it(
    'los que vienen desde la cámara esperan el rojo antes de la calle, fuera de la pantalla',
    () => {
      const ctl = new CrossingController(geometry(-1), { timing: CROSSING_TUNING.timing, density: 2, seed: 77 });
      ctl.prewarm(4);
      for (let t = 0; t < 12; t += DT) ctl.traffic.update(DT, 'red');
      const stopped = ctl.traffic.vehicles.filter((v) => v.speed < 0.5);
      expect(stopped.length).toBeGreaterThan(0);
      for (const v of stopped) {
        const r = ctl.traffic.bodyRect(v);
        expect(r.y0).toBeGreaterThanOrEqual(TRAFFIC_NEAR_STOP_Y - 0.5);
        expect(r.y0).toBeGreaterThan(GAME_HEIGHT);
      }
    },
    SLOW,
  );

  it(
    'no entran a la calle mientras la cruza un auto de ella',
    () => {
      for (const dir of [1, -1] as const) {
        const ctl = new CrossingController(geometry(dir), { timing: CROSSING_TUNING.timing, density: 2, seed: 5 });
        ctl.traffic.mainStreet = { y0: LAYOUT.streetTop, y1: LAYOUT.streetTop + 52, busy: () => true };
        for (let t = 0; t < 20; t += DT) {
          ctl.traffic.update(DT, 'green');
          for (const v of ctl.traffic.vehicles) {
            const r = ctl.traffic.bodyRect(v);
            expect(r.y1 > LAYOUT.streetTop + 1 && r.y0 < LAYOUT.streetTop + 51, `dir ${dir}: un auto adentro de la calle`).toBe(false);
          }
        }
      }
    },
    SLOW,
  );
});

// ---------------------------------------------------------------------------
// Acontecimientos especiales
// ---------------------------------------------------------------------------

const fresh = (): SpecialHistory => ({ plays: 0, shown: {} });

describe('Acontecimientos especiales', () => {
  it('se sortean una vez por nivel: a lo sumo uno raro, y la Kombi aparte', () => {
    // Con todas las probabilidades a favor.
    const plan = planSpecials(fresh(), 0, () => 0);
    const rares = plan.filter((p) => SPECIAL_EVENTS[p.id].rare);
    expect(rares).toHaveLength(1);
    expect(plan.map((p) => p.id)).toContain('kombi');
    for (const p of plan) {
      expect(p.at).toBeGreaterThanOrEqual(SPECIAL_TUNING.window[0]);
      expect(p.at).toBeLessThanOrEqual(SPECIAL_TUNING.window[1]);
    }
    // Con todas en contra, nada.
    expect(planSpecials(fresh(), 0, () => 0.999)).toHaveLength(0);
  });

  it('son raros: en 5000 niveles el Mach 5 sale cerca del 5 % y la Kombi bastante más', () => {
    const rng = new RNG(2024);
    const count: Record<string, number> = {};
    for (let i = 0; i < 5000; i++) for (const p of planSpecials(fresh(), 0, () => rng.next())) count[p.id] = (count[p.id] ?? 0) + 1;
    const rate = (id: string) => (count[id] ?? 0) / 5000;
    expect(rate('mach5')).toBeGreaterThan(0.025);
    expect(rate('mach5')).toBeLessThan(0.065);
    expect(rate('delorean')).toBeLessThan(0.065);
    expect(rate('jurassic')).toBeLessThan(0.075);
    expect(rate('kombi')).toBeGreaterThan(0.15);
    expect(rate('kombi')).toBeLessThan(0.25);
  });

  it('al reiniciar no se repite: el mismo no vuelve hasta dentro de unos niveles y unos minutos', () => {
    const h = fresh();
    let now = 0;
    const first = planSpecials(h, now, () => 0).find((p) => SPECIAL_EVENTS[p.id].rare)!;
    markSpecialShown(first.id, h, now);
    for (let k = 0; k < SPECIAL_TUNING.cooldownPlays - 1; k++) {
      now += 30_000;
      expect(planSpecials(h, now, () => 0).map((p) => p.id)).not.toContain(first.id);
    }
    // Ya pasaron los niveles, pero no los minutos: todavía no.
    now += 30_000;
    expect(specialAvailable(first.id, { ...h, plays: h.plays + 1 }, now)).toBe(false);
    // Pasaron los dos.
    expect(specialAvailable(first.id, { ...h, plays: h.plays + 1 }, now + SPECIAL_TUNING.cooldownMinutes * 60_000)).toBe(true);
  });

  it('forzado para probar (?evento=): sólo ese, desde el principio', () => {
    const plan = planSpecials(fresh(), 0, () => 0.999, 'delorean');
    expect(plan).toEqual([{ id: 'delorean', at: 0, forced: true }]);
    expect(isSpecialId('mach5')).toBe(true);
    expect(isSpecialId('batimovil')).toBe(false);
    expect(isSpecialId(null)).toBe(false);
  });

  it('sólo se bajan los dibujos de los que van a pasar', () => {
    expect(specialArt([{ id: 'jurassic', at: 0.5, forced: false }]).sort()).toEqual(['jeep-safari', 'tiranosaurio']);
    expect(specialArt([])).toEqual([]);
    for (const ev of Object.values(SPECIAL_EVENTS)) for (const id of ev.art) expect(VEHICLE_ART[id], id).toBeDefined();
  });

  it('el Mach 5 es el más rápido de la calle, pero se ve qué es: tarda más de un segundo en cruzar la pantalla', () => {
    const mach5 = SPECIAL_EVENTS.mach5;
    const fastest = TRAFFIC_TUNING.speed[1] * Math.max(...REGULAR_MODELS.map((m) => KIND_SPEED[m.kind]));
    expect(mach5.speed).toBeGreaterThan(fastest * 1.5);
    // Si el pibe corre hacia el otro lado, la pantalla va a su encuentro y pasa más rápido.
    const lane = LANES.find((l) => l.id === mach5.lane)!;
    const against = lane.dir === -1 ? PLAYER_TUNING.runSpeed : 0;
    expect((GAME_WIDTH + VEHICLE_ART.mach5.lengthU) / (mach5.speed + against)).toBeGreaterThan(1);
  });

  it('el DeLorean aparece andando: toda la aparición queda en la pantalla aunque el pibe camine o corra', () => {
    const d = SPECIAL_TUNING.delorean;
    const len = VEHICLE_ART.delorean.lengthU;
    // Va para el mismo lado que avanza la cámara (que nunca vuelve atrás).
    expect(LANES.find((l) => l.id === SPECIAL_EVENTS.delorean.lane)!.dir).toBe(1);
    // Aparece lejos del joystick (abajo a la izquierda).
    expect(d.screenX - len / 2).toBeGreaterThan(90);
    // Cámara quieta, caminando, corriendo, con el sprint, con el turbo y adelantándose para encuadrar un cruce.
    const cams = [0, PLAYER_TUNING.walkSpeed, PLAYER_TUNING.runSpeed, PLAYER_TUNING.runSpeed * 1.4, PLAYER_TUNING.runSpeed * 1.65, 260];
    for (const cam of cams) {
      for (const jitter of [0, d.screenJitter - 1]) {
        let x = d.screenX + jitter;
        for (let t = 0; t < d.appearSeconds; t += DT) {
          const v = deloreanAppearSpeed(cam);
          // Siempre hacia adelante (las ruedas giran) y un poco más rápido que la pantalla.
          expect(v).toBeGreaterThan(0);
          expect(v).toBeGreaterThanOrEqual(Math.min(cam, d.maxSpeed - d.relSpeed));
          x += (v - cam) * DT;
          expect(x - len / 2, `cámara a ${cam}`).toBeGreaterThan(0);
          expect(x + len / 2, `cámara a ${cam}`).toBeLessThan(GAME_WIDTH);
        }
      }
    }
    // Y después se va más rápido que el pibe con el turbo.
    expect(SPECIAL_EVENTS.delorean.speed).toBeGreaterThan(PLAYER_TUNING.runSpeed * 1.65);
  });
});

// ---------------------------------------------------------------------------
// Objetos de plastilina de la vereda
// ---------------------------------------------------------------------------

describe('Objetos de plastilina', () => {
  it('están todos en el atlas, con su tipo', () => {
    const check = (ids: string[], kind: string) => ids.forEach((id) => expect(URBAN_ART[id]?.kind, id).toBe(kind));
    check(CLAY_TREES, 'tree');
    check(CLAY_CANOPIES, 'canopy');
    check(CLAY_LAMPS, 'lamp');
    check(CLAY_BINS, 'bin');
    for (const sets of Object.values(CLAY_POOPS)) for (const set of sets) check(set, 'poop');
    for (const name of ['urbanos', 'frente'] as const) expect(URBAN_IMAGES, name).toContain(`../public/${urbanAtlasUrl(name).image}`);
    // Los faroles saben dónde está su luz.
    for (const id of CLAY_LAMPS) expect(URBAN_ART[id].head, id).toBeDefined();
  });

  it('cada sorete conserva su tipo (y su huella) y alterna entre dibujos parecidos', () => {
    for (const [type, sets] of Object.entries(CLAY_POOPS)) {
      expect(OBSTACLE_TYPES[type as keyof typeof OBSTACLE_TYPES].variants.length, type).toBe(sets.length);
      sets.forEach((options, v) => {
        const seen = new Set<string>();
        for (let x = 0; x < 4000; x += 37) {
          const art = clayPoopFor(type, v, x, 170);
          expect(options).toContain(art!.id);
          seen.add(art!.id);
          // Siempre el mismo para el mismo lugar.
          expect(clayPoopFor(type, v, x, 170)!.id).toBe(art!.id);
        }
        expect(seen.size, `${type} ${v}`).toBe(options.length);
      });
    }
    expect(clayPoopFor('looseTile', 0, 10, 10)).toBeNull();
  });

  it('las copas de primer plano cuelgan desde arriba de la pantalla y no llegan a la vereda', () => {
    const f = FOREGROUND_TREES;
    // Tapan cielo y techos, nunca donde se juega.
    expect(f.bottomY).toBeLessThan(LAYOUT.sidewalkTop);
    for (const id of CLAY_CANOPIES) {
      const art = URBAN_ART[id];
      expect(art.atlas, id).toBe('frente');
      // Más altas que lo que se ve de ellas: el borde de arriba queda fuera de la pantalla aunque se mezan.
      const height = (art.h * f.scale) / art.ppu;
      expect(height, id).toBeGreaterThan(f.bottomY + 2 * f.sway);
      // Enteras de lado a lado: salen de los árboles chicos de la vereda, no de los grandes (que venían cortados).
      expect((art.w * f.scale) / art.ppu, id).toBeLessThan(GAME_WIDTH * 0.6);
    }
  });
});

describe('Sin autos estacionados', () => {
  it(
    'los niveles ya no traen autos estacionados',
    () => {
      const built = buildLevel({ barrioId: 'versalles', levelIndex: 0 });
      expect('cars' in built.layout).toBe(false);
    },
    SLOW,
  );
});

describe('Árboles de plastilina', () => {
  const PLAYABLE = BARRIOS.filter((b) => b.levels.length > 0).flatMap((b) => b.levels.map((_, i) => ({ barrioId: b.id, levelIndex: i })));

  it(
    'en todos los niveles, los árboles de plastilina tapan menos cosas que los provisionales y casi todos ninguna',
    () => {
      let trees = 0;
      let clear = 0;
      let changed = 0;
      let hiddenNow = 0;
      let hiddenBefore = 0;
      for (const ref of PLAYABLE) {
        const layout = buildLevel(ref).layout;
        const boxes = visibleBoxes(layout);
        for (const p of layout.props) {
          if (p.kind !== 'tree') continue;
          trees++;
          const near = boxes.filter((b) => b.x1 > p.x - 130 && b.x0 < p.x + 130 && b.y0 < p.y);
          const choice = chooseClayTree(p, boxes);
          const art = URBAN_ART[choice.id];
          if (choice.overlap === 0) clear++;
          if (choice.scale !== 1 || choice.id !== CLAY_TREES[(p.variant + spotHash(p.x, p.y)) % CLAY_TREES.length]) changed++;
          for (const b of near) {
            if (treeOverlap(art, choice.scale, choice.flip, p.x, p.y, [b]) > 0) hiddenNow++;
            // El provisional: tronco de ±8 u hasta 82 u de alto y copa de ±23 u entre 82 y 132 u (art/README.md).
            const trunk = b.x1 > p.x - 8 && b.x0 < p.x + 8 && b.y1 > p.y - 82;
            const crown = b.x1 > p.x - 23 && b.x0 < p.x + 23 && b.y0 < p.y - 82 && b.y1 > p.y - 132;
            if (trunk || crown) hiddenBefore++;
          }
        }
      }
      expect(trees).toBeGreaterThan(100);
      expect(hiddenNow).toBeLessThanOrEqual(hiddenBefore);
      expect(clear / trees).toBeGreaterThan(0.9);
      // La mayoría queda con el modelo que le toca por su lugar (hay variedad).
      expect(changed / trees).toBeLessThan(0.6);
    },
    120000,
  );

  it('la silueta sirve para saber qué tapa: un sorete debajo de la copa se detecta', () => {
    const art = URBAN_ART['arbol-amarillo'];
    const p = { kind: 'tree' as const, x: 1000, y: LAYOUT.propFrontY, variant: 0 };
    // La copa más baja del amarillo llega a la vereda: un sorete al fondo, 30 unidades al costado del tronco.
    const lowest = Math.max(...(art.rows ?? []).filter(([, l, r]) => r - l > art.w * 0.5).map(([y]) => y));
    const leafY = p.y + (lowest - art.foot.y) / art.ppu;
    const box = { x0: p.x + 25, x1: p.x + 37, y0: leafY - 4, y1: leafY + 4 };
    expect(treeOverlap(art, 1, false, p.x, p.y, [box])).toBeGreaterThan(0);
    // Lejos, nada.
    expect(treeOverlap(art, 1, false, p.x, p.y, [{ x0: p.x + 300, x1: p.x + 310, y0: 150, y1: 160 }])).toBe(0);
  });
});
