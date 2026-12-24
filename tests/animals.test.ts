import { describe, expect, it } from 'vitest';
import { LAYOUT } from '../src/config/constants';
import { RNG } from '../src/core/rng';
import { getCharacter } from '../src/data/characters';
import {
  ANIMAL_ART,
  ANIMAL_MIX,
  ANIMAL_PPU,
  ANIMAL_TUNING,
  ANIMAL_VARIANTS,
  CHASE_TUNING,
  forcedVariants,
  ROLE_ANIMS,
  type AnimalTemper,
} from '../src/data/animals';
import { footprintsOverlap } from '../src/systems/Collision';
import { Animal, type AnimalEvent, type AnimalPlayer, type AnimalSolid, type AnimalWorld, type Hideout, type WallSpan } from '../src/world/animals/animalCore';
import { arriveAt, chaseSpeedAt, setupChaser, stepAnimal } from '../src/world/animals/behaviors';
import { planAnimals, type AnimalPlanInput } from '../src/world/animals/animalPlan';

const DT = 1 / 60;
const ATLASES = import.meta.glob('../public/assets/animales/*.json', { eager: true, import: 'default' }) as Record<
  string,
  { frames: Record<string, { frame: { w: number; h: number }; spriteSourceSize: { x: number; y: number; w: number; h: number }; sourceSize: { w: number; h: number } }> }
>;
const PNGS = Object.keys(import.meta.glob('../public/assets/animales/*.png', { query: '?url', import: 'default' }));
const STARTERS = ['player_default', 'player_girl', 'player_skater', 'player_runner'];

// ---------------------------------------------------------------------------
// Un mundo de prueba
// ---------------------------------------------------------------------------

interface TestWorld extends AnimalWorld {
  animals: Animal[];
  events: AnimalEvent[];
  player: AnimalPlayer | null;
}

function world(opts: { seed?: number; player?: AnimalPlayer | null; solids?: AnimalSolid[]; walls?: WallSpan[]; hideouts?: Hideout[]; gaps?: { x0: number; x1: number }[] } = {}): TestWorld {
  const rng = new RNG(opts.seed ?? 3);
  const w: TestWorld = {
    random: () => rng.next(),
    player: opts.player === undefined ? null : opts.player,
    animals: [],
    solids: opts.solids ?? [],
    walls: opts.walls ?? [{ x0: 0, x1: 2000 }],
    hideouts: opts.hideouts ?? [],
    smells: [],
    gaps: opts.gaps ?? [],
    view: { left: 0, right: 480 },
    events: [],
    emit: (e) => w.events.push(e),
  };
  return w;
}

function add(w: TestWorld, variant: string, x: number, y: number, dir: 1 | -1 = 1, temper: AnimalTemper = 'indiferente'): Animal {
  const a = new Animal(variant, x, y, dir, temper);
  w.animals.push(a);
  return a;
}

/** Corre el mundo `seconds` segundos; `each` se llama en cada paso (para mover al pibe). */
function run(w: TestWorld, seconds: number, each?: (t: number) => void): void {
  for (let t = 0; t < seconds; t += DT) {
    each?.(t);
    for (const a of w.animals) stepAnimal(a, DT, w);
    // El sistema reparte los espantos (ladridos, saltos) a los de alrededor.
    for (const e of w.events.splice(0)) {
      w.events.push(e);
      if (e.type === 'scare') {
        for (const o of w.animals) {
          if (o === e.by || o.species === 'perro') continue;
          if (Math.hypot(o.x - e.x, (o.y - e.y) * 1.5) < e.radius && !o.scare) o.scare = { fromX: e.x, delay: 0.1 };
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Dibujos
// ---------------------------------------------------------------------------

describe('Animales: dibujos', () => {
  it('cada animal tiene las animaciones que su comportamiento necesita, y nada más se le pide', () => {
    for (const v of ANIMAL_VARIANTS) {
      const art = ANIMAL_ART[v.id];
      expect(art, v.id).toBeDefined();
      for (const anim of ROLE_ANIMS[v.role]) expect(art.anims[anim], `${v.id}/${anim}`).toBeDefined();
    }
  });

  it('los archivos del juego tienen todos los cuadros, dentro de un lienzo común con el apoyo en los pies', () => {
    for (const art of Object.values(ANIMAL_ART)) {
      const json = Object.entries(ATLASES).find(([k]) => k.endsWith(`/${art.file}.json`))?.[1];
      expect(json, art.id).toBeDefined();
      expect(PNGS.some((p) => p.endsWith(`/${art.file}.png`)), `${art.file}.png`).toBe(true);
      // El punto de apoyo queda adentro del lienzo, abajo (los pies).
      expect(art.anchor.x).toBeGreaterThan(0);
      expect(art.anchor.x).toBeLessThan(art.canvas.w);
      expect(art.anchor.y).toBeGreaterThan(art.canvas.h * 0.6);
      for (const [name, anim] of Object.entries(art.anims)) {
        expect(anim.frames.length, `${art.id}/${name}`).toBeGreaterThan(0);
        expect(anim.fps).toBeGreaterThan(0);
        for (const f of anim.frames) {
          const fr = json!.frames[f];
          expect(fr, `${art.id}: falta el cuadro ${f}`).toBeDefined();
          // Todos los cuadros del animal comparten el lienzo (no cambia de lugar al cambiar de animación).
          expect(fr.sourceSize).toEqual(art.canvas);
          expect(fr.spriteSourceSize.x).toBeGreaterThanOrEqual(0);
          expect(fr.spriteSourceSize.y).toBeGreaterThanOrEqual(0);
          expect(fr.spriteSourceSize.x + fr.frame.w).toBeLessThanOrEqual(art.canvas.w);
          expect(fr.spriteSourceSize.y + fr.frame.h).toBeLessThanOrEqual(art.canvas.h);
        }
      }
    }
  });

  it('tamaños creíbles junto al pibe (42 u): gorrión < paloma < gato < perro', () => {
    const h = (id: string) => ANIMAL_ART[id].size.h;
    expect(h('gorrion')).toBeLessThan(h('paloma'));
    expect(h('paloma')).toBeLessThan(h('gato-gris'));
    expect(h('gato-gris')).toBeLessThan(h('perra-negra'));
    expect(h('perra-negra')).toBeLessThan(h('perro-grande') + 0.5);
    for (const art of Object.values(ANIMAL_ART)) expect(art.size.h, art.id).toBeLessThan(25);
    expect(ANIMAL_PPU).toBe(4);
  });

  it('los ciclos de caminar y correr acompañan a la velocidad (para que las patas no patinen)', () => {
    for (const art of Object.values(ANIMAL_ART)) {
      for (const name of ['caminar', 'correr', 'huir', 'pared']) {
        const a = art.anims[name];
        if (a && a.loop) expect(a.speed, `${art.id}/${name}`).toBeGreaterThan(0);
      }
    }
  });
});

// ---------------------------------------------------------------------------
// Gatos
// ---------------------------------------------------------------------------

describe('Gatos', () => {
  it('el dormilón se despierta cuando llega el pibe, se sienta a mirar y vuelve a dormir cuando se va (un estado a la vez)', () => {
    const player: AnimalPlayer = { x: -200, y: 152, z: 0, vx: 0, vy: 0 };
    const w = world({ player });
    const cat = add(w, 'gato-peludo', 100, 134);
    const states = new Set<string>();
    run(w, 2, () => states.add(cat.state));
    expect(cat.state).toBe('dormir');
    run(w, 4, (t) => {
      player.x = Math.min(100, -40 + t * 80);
      states.add(cat.state);
    });
    expect(['despertar', 'estirarse', 'sentado']).toContain(cat.state);
    player.x = 600;
    run(w, 20, () => states.add(cat.state));
    expect(cat.state).toBe('dormir');
    for (const s of ['dormir', 'despertar', 'sentado', 'acostarse']) expect(states.has(s), s).toBe(true);
  });

  it('no todos reaccionan igual: el amistoso se acerca y el tímido se aleja', () => {
    const player: AnimalPlayer = { x: 100, y: 170, z: 0, vx: 0, vy: 0 };
    const w = world({ player });
    const friend = add(w, 'gato-naranja', 140, 170, -1, 'amistoso');
    const shy = add(w, 'gato-negro', 60, 170, 1, 'timido');
    friend.setState('parar', 5);
    shy.setState('parar', 5);
    run(w, 1.5);
    expect(Math.abs(friend.x - player.x)).toBeLessThan(32);
    expect(Math.abs(shy.x - player.x)).toBeGreaterThan(45);
    expect(w.events.some((e) => e.type === 'sound' && e.name === 'meow')).toBe(true);
  });

  it('un perro que corre espanta al gato: se refugia junto a la pared y mira desde ahí', () => {
    const w = world();
    const cat = add(w, 'gato-gris', 200, 180);
    cat.setState('parar', 10);
    const dog = add(w, 'perro-grande', 150, 175);
    dog.setState('perseguir');
    dog.vx = 110;
    run(w, 2.5, () => {
      dog.vx = 110;
      dog.state = 'perseguir';
    });
    expect(['refugio', 'vigilar']).toContain(cat.state);
    expect(cat.y).toBeLessThanOrEqual(ANIMAL_TUNING.wallBand[1] + 1);
  });

  it('el gatito salta sobre una paloma y la paloma se va volando', () => {
    const w = world();
    const kitten = add(w, 'gatito', 100, 150, 1);
    const pigeon = add(w, 'paloma', 140, 150, -1);
    run(w, 4);
    expect(kitten.memo.cool).toBeDefined();
    expect(pigeon.state === 'volar' || pigeon.done || pigeon.z > 0).toBe(true);
  });

  it('el escapista está escondido y sale corriendo cuando se acerca alguien (y se va de la pantalla)', () => {
    const player: AnimalPlayer = { x: -100, y: 175, z: 0, vx: 0, vy: 0 };
    const w = world({ player });
    const cat = add(w, 'gato-colorado', 200, 205);
    run(w, 1);
    expect(cat.visible).toBe(false);
    player.x = 170;
    run(w, 4);
    expect(cat.done).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Perros
// ---------------------------------------------------------------------------

describe('Perros', () => {
  it('la perrita camina, se para y olfatea (nunca queda clavada)', () => {
    const w = world();
    const dog = add(w, 'perra-negra', 300, 170);
    const seen = new Set<string>();
    let moved = 0;
    let last = dog.x;
    run(w, 30, () => {
      seen.add(dog.state);
      moved += Math.abs(dog.x - last);
      last = dog.x;
    });
    expect(seen.has('caminar')).toBe(true);
    expect(seen.has('olfatear') || seen.has('parar')).toBe(true);
    expect(moved).toBeGreaterThan(60);
  });

  it('el perro chico ladra cuando pasa el pibe, y el ladrido hace volar a las palomas de al lado', () => {
    const player: AnimalPlayer = { x: 400, y: 175, z: 0, vx: 0, vy: 0 };
    const w = world({ player });
    const dog = add(w, 'perro-chico', 100, 134);
    const pigeon = add(w, 'paloma', 120, 150);
    run(w, 1);
    expect(dog.state).toBe('quieto');
    player.x = 160;
    run(w, 2);
    expect(w.events.some((e) => e.type === 'sound' && e.name === 'yap')).toBe(true);
    expect(pigeon.state === 'volar' || pigeon.state === 'alerta' || pigeon.done).toBe(true);
  });

  it('los perros grandes que no persiguen sólo ladran desde su lugar', () => {
    const player: AnimalPlayer = { x: 150, y: 170, z: 0, vx: 0, vy: 0 };
    const w = world({ player });
    const dog = add(w, 'perro-grande', 100, 136);
    run(w, 3);
    expect(dog.state).toBe('guardia');
    expect(dog.x).toBe(100);
    expect(w.events.some((e) => e.type === 'sound' && e.name === 'woof')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// La persecución
// ---------------------------------------------------------------------------

/** Un perro que persigue, ya corriendo, y el pibe `gap` unidades adelante, alejándose a `speed`. */
function chaseScenario(speed: number, gap: number, opts: { jumpAt?: number; solids?: AnimalSolid[]; gaps?: { x0: number; x1: number }[] } = {}) {
  const player: AnimalPlayer = { x: 100 + gap, y: 170, z: 0, vx: speed, vy: 0 };
  const w = world({ player, solids: opts.solids, gaps: opts.gaps });
  const dog = add(w, 'perro-grande', 100, 170, 1);
  setupChaser(dog, ANIMAL_ART['perro-grande'].size.w * 0.42);
  dog.memo.chased = 1;
  dog.setState('perseguir');
  let maxT = 0;
  let inside = false;
  let outOfBand = false;
  run(w, 10, (t) => {
    player.x += speed * DT;
    player.z = opts.jumpAt !== undefined && Math.abs(dog.x + dog.memo.reach - player.x) < 14 ? 12 : 0;
    if (dog.state === 'perseguir') maxT = Math.max(maxT, dog.t);
    for (const s of w.solids) if (footprintsOverlap(dog.x, dog.y, dog.foot, s.x, s.y, s.fp)) inside = true;
    if (dog.y < LAYOUT.walkMinY - 0.01 || dog.y > LAYOUT.walkMaxY + 0.01) outOfBand = true;
    void t;
  });
  const caught = w.events.filter((e) => e.type === 'caught').length;
  const escaped = w.events.filter((e) => e.type === 'escaped').length;
  return { caught, escaped, maxT, inside, outOfBand, dog };
}

describe('Persecución del perro', () => {
  it('lo ve venir, le ladra un momento y recién después sale corriendo', () => {
    const player: AnimalPlayer = { x: 300, y: 170, z: 0, vx: 0, vy: 0 };
    const w = world({ player });
    const dog = add(w, 'perro-grande', 100, 142, -1);
    setupChaser(dog, 11);
    run(w, 1);
    expect(dog.state).toBe('guardia');
    player.x = 180;
    run(w, 0.3);
    expect(dog.state).toBe('aviso');
    expect(w.events.some((e) => e.type === 'alert')).toBe(true);
    run(w, CHASE_TUNING.alertTime);
    expect(dog.state).toBe('perseguir');
    expect(w.events.some((e) => e.type === 'chaseStart')).toBe(true);
  });

  it('alcanza al que se queda quieto o camina (una sola vez) y después abandona', () => {
    for (const speed of [0, getCharacter('player_default').stats.walkSpeed]) {
      const r = chaseScenario(speed, 40);
      expect(r.caught, `a ${speed}`).toBe(1);
      expect(r.dog.state === 'rendido' || r.dog.state === 'guardia').toBe(true);
    }
  });

  it('los cuatro personajes del comienzo se escapan corriendo (incluida la nena del monopatín)', () => {
    for (const id of STARTERS) {
      const run = getCharacter(id).stats.runSpeed;
      const r = chaseScenario(run, 45);
      expect(r.caught, id).toBe(0);
      expect(r.escaped, id).toBe(1);
    }
  });

  it('saltar justo cuando llega lo esquiva', () => {
    const r = chaseScenario(0, 40, { jumpAt: 0 });
    expect(r.caught).toBe(0);
  });

  it('no hay persecuciones infinitas: abandona antes del tiempo máximo', () => {
    // El pibe va a la misma velocidad que el perro: nunca lo alcanza ni se aleja.
    const r = chaseScenario(CHASE_TUNING.speed, 60);
    expect(r.maxT).toBeLessThanOrEqual(CHASE_TUNING.maxTime + 0.05);
    expect(r.escaped).toBe(1);
    expect(chaseSpeedAt(CHASE_TUNING.maxTime)).toBeLessThan(getCharacter('player_girl').stats.runSpeed);
  });

  it('rodea árboles y faroles sin meterse adentro, y no se baja de la vereda', () => {
    const solids: AnimalSolid[] = [];
    for (let x = 150; x < 900; x += 70) solids.push({ x, y: 170, fp: { shape: 'rect', w: 9, h: 4 } });
    const r = chaseScenario(80, 40, { solids });
    expect(r.inside).toBe(false);
    expect(r.outOfBand).toBe(false);
  });

  it('no cruza la calle: si el pibe se va a la calle que cruza, abandona en la esquina', () => {
    const r = chaseScenario(115, 40, { gaps: [{ x0: 260, x1: 360 }] });
    expect(r.caught).toBe(0);
    expect(r.dog.x).toBeLessThan(262);
    expect(r.escaped).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// Palomas y gorriones
// ---------------------------------------------------------------------------

describe('Palomas y gorriones', () => {
  it('las palomas se alertan, despegan, ganan altura y se van volando (no desaparecen en la pantalla)', () => {
    const player: AnimalPlayer = { x: -300, y: 170, z: 0, vx: 0, vy: 0 };
    const w = world({ player, seed: 11 });
    const flock = [add(w, 'paloma', 200, 160), add(w, 'paloma', 214, 166), add(w, 'paloma', 226, 158)];
    run(w, 1);
    expect(flock.every((p) => p.z === 0)).toBe(true);
    const takeoff = new Map<Animal, number>();
    let vanishedOnScreen = false;
    run(w, 6, (t) => {
      player.x = Math.min(170, -100 + t * 200);
      for (const p of flock) {
        if (p.state === 'volar' && !takeoff.has(p)) takeoff.set(p, t);
        if (p.done && p.x > w.view.left && p.x < w.view.right && p.z < 12) vanishedOnScreen = true;
      }
    });
    expect(takeoff.size).toBe(3);
    // Con pequeñas diferencias de tiempo, no todas en el mismo cuadro.
    expect(new Set([...takeoff.values()].map((t) => t.toFixed(3))).size).toBeGreaterThan(1);
    expect(vanishedOnScreen).toBe(false);
  });

  it('algunas llegan volando, bajan y aterrizan en la vereda (y siguen en el piso)', () => {
    const w = world({ seed: 5 });
    const p = add(w, 'paloma', 520, 160, -1);
    arriveAt(p, 300, 165, 60);
    const states = new Set<string>();
    run(w, 8, () => states.add(p.state));
    expect(states.has('aterrizar')).toBe(true);
    expect(p.z).toBe(0);
    expect(Math.abs(p.x - 300)).toBeLessThan(45);
    expect(['quieto', 'picotear', 'caminar']).toContain(p.state);
  });

  it('los gorriones van a los saltitos y se espantan de más lejos si el pibe corre', () => {
    const w = world({ seed: 2 });
    const s = add(w, 'gorrion', 200, 170);
    let hopped = false;
    run(w, 12, () => {
      if (s.state === 'saltitos' && s.z > 1) hopped = true;
    });
    expect(hopped).toBe(true);
    // Corriendo, el pibe los espanta desde más lejos que caminando.
    const reach = (vx: number) => {
      const player: AnimalPlayer = { x: 0, y: 170, z: 0, vx, vy: 0 };
      const w2 = world({ player });
      const b = add(w2, 'gorrion', 100, 170);
      b.setState('quieto', 5);
      for (let x = 0; x < 100; x += 1) {
        player.x = x;
        stepAnimal(b, DT, w2);
        if (b.state !== 'quieto') return 100 - x;
      }
      return 0;
    };
    expect(reach(124)).toBeGreaterThan(reach(40));
  });

  it('el gorrión vuela cortito y vuelve a bajar más allá', () => {
    const player: AnimalPlayer = { x: 150, y: 170, z: 0, vx: 0, vy: 0 };
    const w = world({ player, seed: 4 });
    w.view = { left: -400, right: 1400 };
    const s = add(w, 'gorrion', 180, 170, 1);
    const states = new Set<string>();
    run(w, 6, () => states.add(s.state));
    expect(states.has('volar')).toBe(true);
    expect(states.has('aterrizar') || s.done).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Ratas y lagartijas
// ---------------------------------------------------------------------------

describe('Ratas', () => {
  it('se asoma de su escondite cuando el pibe la puede ver, cruza y se vuelve a esconder (no es enemiga)', () => {
    const hideouts: Hideout[] = [{ x: 300, y: 205, kind: 'tacho' }, { x: 420, y: 205, kind: 'bolsas' }];
    const player: AnimalPlayer = { x: 120, y: 170, z: 0, vx: 0, vy: 0 };
    const w = world({ player, hideouts, seed: 9 });
    const rat = add(w, 'rata', 300, 202);
    rat.hideout = hideouts[0];
    const seen = new Set<string>();
    run(w, 12, () => seen.add(rat.state));
    expect(seen.has('asomada')).toBe(true);
    expect(rat.done).toBe(true);
    expect(w.events.some((e) => e.type === 'caught')).toBe(false);
  });

  it('si el pibe se acerca, se asusta y escapa', () => {
    const player: AnimalPlayer = { x: 200, y: 170, z: 0, vx: 0, vy: 0 };
    const w = world({ player, seed: 1 });
    const rat = add(w, 'rata', 240, 180);
    rat.visible = true;
    rat.setState('cruzar', 5);
    rat.targetX = 400;
    rat.targetY = 180;
    const seen = new Set<string>();
    run(w, 3, () => seen.add(rat.state));
    expect(seen.has('susto')).toBe(true);
    expect(w.events.some((e) => e.type === 'sound' && e.name === 'squeak')).toBe(true);
  });
});

describe('Lagartijas', () => {
  it('andan por la pared (no por el piso de la vereda) y se esconden si alguien se acerca', () => {
    const walls = [{ x0: 100, x1: 220 }];
    const player: AnimalPlayer = { x: -400, y: 170, z: 0, vx: 0, vy: 0 };
    const w = world({ player, walls, seed: 6 });
    const liz = add(w, 'lagartija', 160, LAYOUT.facadeBaseY + 2);
    liz.onWall = true;
    liz.z = 20;
    let offWall = false;
    run(w, 30, () => {
      if (liz.visible && (liz.x < 98 || liz.x > 222)) offWall = true;
      if (liz.onWall && (liz.z < 0 || liz.z > ANIMAL_TUNING.wallHeight[1] + 7)) offWall = true;
      // En el piso, sólo al pie de la pared (nunca en la vereda por donde camina el pibe).
      if (liz.y !== LAYOUT.facadeBaseY + 2) offWall = true;
    });
    expect(offWall).toBe(false);
    const seen = new Set<string>();
    run(w, 3, (t) => {
      player.x = 120 + t * 40;
      player.vx = 40;
      seen.add(liz.state);
    });
    expect(seen.has('alerta') || seen.has('huir') || seen.has('escondida')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Dónde aparecen
// ---------------------------------------------------------------------------

function planInput(barrioId: string, seed = 7, night = false): AnimalPlanInput {
  const blocks = [0, 1, 2, 3, 4].map((i) => ({ startX: 200 + i * 1300, endX: 200 + i * 1300 + 1150 }));
  const solids: AnimalSolid[] = [];
  const hideouts: Hideout[] = [];
  for (let x = 260; x < 6700; x += 130) {
    solids.push({ x, y: LAYOUT.propFrontY, fp: { shape: 'rect', w: 9, h: 4 } });
    hideouts.push({ x, y: LAYOUT.propFrontY, kind: x % 260 === 0 ? 'arbol' : 'tacho' });
  }
  const avoid = Array.from({ length: 80 }, (_, i) => ({ x: 300 + i * 80, y: 150 + ((i * 37) % 50), w: 12, h: 6 }));
  return {
    seed,
    barrioId,
    night,
    blocks,
    start: { x: 120, y: 170 },
    levelStartX: 120,
    levelLength: 6500,
    avoid,
    solids,
    hideouts,
    walls: blocks.map((b) => ({ x0: b.startX + 10, x1: b.endX - 10 })),
    pigeons: [{ x: 900, y: 160 }, { x: 912, y: 168 }, { x: 3000, y: 180 }],
  };
}

describe('Dónde aparecen', () => {
  it('Versalles: gatos, perros, palomas, gorriones, lagartijas y alguna rata', () => {
    const species = new Set<string>();
    const counts: Record<string, number> = {};
    for (let seed = 1; seed <= 20; seed++) {
      for (const s of planAnimals(planInput('versalles', seed))) {
        const sp = ANIMAL_VARIANTS.find((v) => v.id === s.variant)!.species;
        species.add(sp);
        counts[sp] = (counts[sp] ?? 0) + 1;
      }
    }
    for (const sp of ['gato', 'perro', 'paloma', 'gorrion', 'lagartija', 'rata']) expect(species.has(sp), sp).toBe(true);
    // Los gatos son de lo más común; las ratas, pocas.
    expect(counts.gato).toBeGreaterThan(counts.perro);
    expect(counts.rata).toBeLessThan(counts.gato / 4);
  });

  it('el centro tiene menos gatos y más ratas que Versalles, y de noche salen más ratas y no hay gorriones', () => {
    const total = (barrio: string, sp: string, night = false) =>
      Array.from({ length: 30 }, (_, i) => planAnimals(planInput(barrio, i + 1, night)).filter((s) => ANIMAL_VARIANTS.find((v) => v.id === s.variant)!.species === sp).length).reduce((a, b) => a + b, 0);
    expect(total('monserrat', 'gato')).toBeLessThan(total('versalles', 'gato'));
    expect(total('monserrat', 'rata')).toBeGreaterThan(total('versalles', 'rata'));
    expect(total('versalles', 'rata', true)).toBeGreaterThan(total('versalles', 'rata'));
    expect(total('versalles', 'gorrion', true)).toBe(0);
    expect(ANIMAL_MIX.monserrat.chaseChance).toBeLessThan(ANIMAL_MIX.versalles.chaseChance);
  });

  it('nadie aparece encima del pibe, de un sorete, de una moneda ni adentro de un árbol o un tacho', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const input = planInput('versalles', seed);
      for (const s of planAnimals(input)) {
        if (s.hideout || s.onWall !== undefined || s.variant === 'paloma') continue;
        expect(Math.abs(s.x - input.start.x) < 140 && Math.abs(s.y - input.start.y) < 60, `${s.variant} sobre el pibe`).toBe(false);
        for (const o of input.avoid) expect(Math.abs(o.x - s.x) < o.w / 2 && Math.abs(o.y - s.y) < o.h / 2, `${s.variant} sobre algo`).toBe(false);
        for (const so of input.solids) expect(footprintsOverlap(s.x, s.y, { shape: 'ellipse', w: 8, h: 3 }, so.x, so.y, so.fp), `${s.variant} en un sólido`).toBe(false);
      }
    }
  });

  it('las ratas y el gato escapista empiezan en un escondite; las lagartijas, en una pared', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const input = planInput('versalles', seed);
      for (const s of planAnimals(input)) {
        const role = ANIMAL_VARIANTS.find((v) => v.id === s.variant)!.role;
        if (role === 'escurridiza' || role === 'escapista') expect(s.hideout, s.variant).toBeDefined();
        if (role === 'trepadora') expect(input.walls.some((w) => s.x >= w.x0 && s.x <= w.x1)).toBe(true);
      }
    }
  });

  it('a lo sumo un perro que persigue por nivel, y siempre el mismo con la misma semilla', () => {
    let levelsWithChase = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const spots = planAnimals(planInput('versalles', seed));
      const chasers = spots.filter((s) => s.chaser).length;
      expect(chasers).toBeLessThanOrEqual(1);
      if (chasers) levelsWithChase++;
    }
    // Poco frecuente: en una parte de los niveles.
    expect(levelsWithChase).toBeGreaterThan(10);
    expect(levelsWithChase).toBeLessThan(45);
    expect(planAnimals(planInput('versalles', 33))).toEqual(planAnimals(planInput('versalles', 33)));
  });

  it('las palomas del nivel quedan en sus lugares, y las que están juntas forman una bandada', () => {
    const spots = planAnimals(planInput('versalles', 4)).filter((s) => s.variant === 'paloma');
    expect(spots.map((s) => [s.x, s.y])).toEqual([[900, 160], [912, 168], [3000, 180]]);
    expect(spots[0].group).toBe(spots[1].group);
    expect(spots[2].group).not.toBe(spots[0].group);
  });

  it('?animal= para probar: especie, variante, perseguidor o todos', () => {
    expect(forcedVariants('todos')).toHaveLength(ANIMAL_VARIANTS.length);
    expect(forcedVariants('perseguidor')).toEqual(['perro-grande']);
    expect(forcedVariants('gato').length).toBeGreaterThanOrEqual(6);
    expect(forcedVariants('gato-tuxedo')).toEqual(['gato-tuxedo']);
    expect(forcedVariants('dinosaurio')).toEqual([]);
  });
});
