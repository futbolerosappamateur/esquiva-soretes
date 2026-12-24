import {
  ANIMAL_ART,
  ANIMAL_TUNING,
  ANIMAL_VARIANT_BY_ID,
  animDuration,
  SPECIES_TUNING,
  type AnimalRole,
  type AnimalSpecies,
  type AnimalTemper,
} from '../../data/animals';
import { footprintsOverlap, type Footprint } from '../../systems/Collision';

/**
 * Lo básico de un animal, sin gráficos (se prueba solo): dónde está, hacia
 * dónde mira, en qué estado está y qué animación corresponde. Cada animal está
 * en un solo estado a la vez (máquina de estados): un gato no puede estar
 * caminando y durmiendo al mismo tiempo. Los comportamientos de cada rol están
 * en behaviors.ts.
 */

export type AnimalSound = 'meow' | 'woof' | 'yap' | 'growl' | 'coo' | 'chirp' | 'squeak' | 'rustle' | 'flap';

export interface AnimalPlayer {
  x: number;
  y: number;
  /** Altura del salto. */
  z: number;
  vx: number;
  vy: number;
}

export interface AnimalSolid {
  x: number;
  y: number;
  fp: Footprint;
}

/** Tramo de pared (fachada) por el que puede andar una lagartija. */
export interface WallSpan {
  x0: number;
  x1: number;
}

/** Escondite: un tacho, bolsas de basura, un montón de hojas, un árbol o el pie de la pared. */
export interface Hideout {
  x: number;
  y: number;
  kind: 'tacho' | 'bolsas' | 'hojas' | 'arbol' | 'pared';
}

export type AnimalEvent =
  | { type: 'sound'; name: AnimalSound; x: number; y: number; animal: Animal }
  /** Algo que espanta (un ladrido, un salto, un perro que corre): los pájaros vuelan, los gatos se alertan. */
  | { type: 'scare'; x: number; y: number; radius: number; by: Animal | null }
  /** Un "!" sobre el animal. */
  | { type: 'alert'; animal: Animal }
  | { type: 'chaseStart'; animal: Animal }
  /** El perro alcanzó al pibe. */
  | { type: 'caught'; animal: Animal }
  /** El pibe se escapó del perro. */
  | { type: 'escaped'; animal: Animal }
  /** Una rata entró o salió de un montón de hojas. */
  | { type: 'leaves'; x: number; y: number };

/** Lo que el animal necesita saber del mundo en cada paso. */
export interface AnimalWorld {
  /** Azar de los comportamientos (con semilla en las pruebas). */
  random(): number;
  /** El pibe (null si no hay, como en la escena de prueba). */
  player: AnimalPlayer | null;
  animals: readonly Animal[];
  /** Árboles, faroles, tachos: no se meten adentro. */
  solids: readonly AnimalSolid[];
  walls: readonly WallSpan[];
  hideouts: readonly Hideout[];
  /** Soretes cerca (los perros los olfatean). */
  smells: readonly { x: number; y: number }[];
  /** Tramos sin vereda (las calles que cruzan): no se meten. */
  gaps: readonly { x0: number; x1: number }[];
  /** Lo que se ve de la calle. */
  view: { left: number; right: number };
  emit(e: AnimalEvent): void;
}

/** Fuerza de la perspectiva: una unidad de profundidad pesa más que una a lo ancho. */
export const DEPTH_WEIGHT = 1.5;

export function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, (ay - by) * DEPTH_WEIGHT);
}

let nextId = 1;

export class Animal {
  readonly id = nextId++;
  readonly species: AnimalSpecies;
  readonly role: AnimalRole;
  x: number;
  y: number;
  /** Altura sobre el piso (pájaros, saltitos). En la pared, y es la altura en la pared (ver onWall). */
  z = 0;
  dir: 1 | -1;
  vx = 0;
  vy = 0;
  vz = 0;
  /** Estado de la máquina de estados y cuánto lleva en él. */
  state = 'inicio';
  t = 0;
  /** Cuenta regresiva genérica del estado actual. */
  timer = 0;
  /** Animación actual, desde cuándo y a qué ritmo (1 = el de la lámina). */
  anim = '';
  animT = 0;
  animRate = 1;
  visible = true;
  alpha = 1;
  /** Giro del dibujo (la lagartija que trepa). */
  rotation = 0;
  /** Lagartija en la pared: se dibuja detrás de todo lo de la vereda. */
  onWall = false;
  readonly temper: AnimalTemper;
  /** Perro que persigue al pibe. */
  chaser = false;
  /** Se fue: el sistema lo saca y reusa su dibujo. */
  done = false;
  homeX: number;
  homeY: number;
  targetX = 0;
  targetY = 0;
  /** Espanto pendiente (en grupo, cada uno reacciona con su pequeño retraso). */
  scare: { fromX: number; delay: number } | null = null;
  soundCooldown = 0;
  /** Escondite asignado (ratas, gato escapista). */
  hideout: Hideout | null = null;
  /** Cosas de cada comportamiento (contadores, a quién mira). */
  memo: Record<string, number> = {};

  constructor(
    readonly variant: string,
    x: number,
    y: number,
    dir: 1 | -1,
    temper: AnimalTemper = 'indiferente',
  ) {
    const def = ANIMAL_VARIANT_BY_ID[variant];
    if (!def) throw new Error(`animal desconocido: ${variant}`);
    this.species = def.species;
    this.role = def.role;
    this.x = x;
    this.y = y;
    this.homeX = x;
    this.homeY = y;
    this.dir = dir;
    this.temper = temper;
  }

  get tuning() {
    return SPECIES_TUNING[this.species];
  }

  /** Cambia de estado (y reinicia su reloj). */
  setState(state: string, timer = 0): void {
    this.state = state;
    this.t = 0;
    this.timer = timer;
  }

  /** Pone una animación (si ya está, sólo cambia el ritmo). */
  play(anim: string, rate = 1): void {
    if (!ANIMAL_ART[this.variant]?.anims[anim]) return;
    if (this.anim !== anim) {
      this.anim = anim;
      this.animT = 0;
    }
    this.animRate = rate;
  }

  /** ¿Terminó la animación actual (si no se repite)? */
  get animDone(): boolean {
    return this.animT >= animDuration(this.variant, this.anim) - 1e-6;
  }

  /** Ritmo de la caminata para que las patas acompañen a la velocidad (sin patinar). */
  gaitRate(anim: string, speed: number): number {
    const base = ANIMAL_ART[this.variant]?.anims[anim]?.speed;
    return base ? Math.max(0.35, Math.min(2.4, speed / base)) : 1;
  }

  /** Mira hacia x. */
  face(x: number): void {
    if (Math.abs(x - this.x) > 0.5) this.dir = x > this.x ? 1 : -1;
  }

  get foot(): Footprint {
    const f = this.tuning.foot;
    return { shape: 'ellipse', w: f.w, h: f.h };
  }
}

// ---------------------------------------------------------------------------
// Sentidos
// ---------------------------------------------------------------------------

export function playerSpeed(w: AnimalWorld): number {
  return w.player ? Math.hypot(w.player.vx, w.player.vy) : 0;
}

/** Hasta dónde el pibe espanta a este animal: más lejos si viene corriendo. */
export function reachOf(a: Animal, w: AnimalWorld, base = a.tuning.notice): number {
  return base + ANIMAL_TUNING.speedReach * playerSpeed(w);
}

/** Distancia al pibe (Infinity si no hay). */
export function playerDist(a: Animal, w: AnimalWorld): number {
  return w.player ? dist(a.x, a.y, w.player.x, w.player.y) : Infinity;
}

/** El animal de esas especies más cercano (que no sea él), con su distancia. */
export function nearest(a: Animal, w: AnimalWorld, species: readonly AnimalSpecies[], filter?: (o: Animal) => boolean): { o: Animal; d: number } | null {
  let best: { o: Animal; d: number } | null = null;
  for (const o of w.animals) {
    if (o === a || o.done || !o.visible || !species.includes(o.species) || o.onWall) continue;
    if (filter && !filter(o)) continue;
    const d = dist(a.x, a.y, o.x, o.y);
    if (!best || d < best.d) best = { o, d };
  }
  return best;
}

/** ¿Un perro que asusta? (corriendo o ladrando) */
export function dogThreat(o: Animal): boolean {
  return o.species === 'perro' && (Math.abs(o.vx) > 30 || o.anim === 'ladrar' || o.state === 'aviso' || o.state === 'perseguir');
}

/** ¿x cae en una calle que cruza (sin vereda)? */
export function inGap(w: AnimalWorld, x: number, margin = 0): boolean {
  return w.gaps.some((g) => x > g.x0 - margin && x < g.x1 + margin);
}

export function emitSound(a: Animal, w: AnimalWorld, name: AnimalSound, cooldown = ANIMAL_TUNING.soundCooldown): void {
  if (a.soundCooldown > 0) return;
  a.soundCooldown = cooldown;
  w.emit({ type: 'sound', name, x: a.x, y: a.y, animal: a });
}

// ---------------------------------------------------------------------------
// Movimiento por el piso
// ---------------------------------------------------------------------------

function blocked(w: AnimalWorld, x: number, y: number, fp: Footprint): boolean {
  for (const s of w.solids) {
    if (Math.abs(s.x - x) > 40) continue;
    if (footprintsOverlap(x, y, fp, s.x, s.y, s.fp)) return true;
  }
  return false;
}

/**
 * Avanza hacia (tx, ty) a esa velocidad sin meterse en árboles, faroles ni
 * tachos (los rodea corriéndose de costado) ni bajarse de la vereda. Devuelve
 * cuánto se movió.
 */
export function moveToward(a: Animal, w: AnimalWorld, tx: number, ty: number, speed: number, dt: number, band = ANIMAL_TUNING.groundBand): number {
  const dx = tx - a.x;
  const dy = (ty - a.y) * DEPTH_WEIGHT;
  const d = Math.hypot(dx, dy);
  if (d < 0.5 || speed <= 0) {
    a.vx = 0;
    a.vy = 0;
    return 0;
  }
  const step = Math.min(d, speed * dt);
  let nx = a.x + (dx / d) * step;
  let ny = a.y + ((dy / d) * step) / DEPTH_WEIGHT;
  ny = Math.max(band[0], Math.min(band[1], ny));
  const fp = a.foot;
  if (blocked(w, nx, ny, fp)) {
    // Lo rodea: prueba correrse hacia el fondo o hacia el cordón (lo que quede más cerca del destino).
    const options = [-1, 1]
      .map((s) => ({ s, y: Math.max(band[0], Math.min(band[1], a.y + s * Math.max(1.2, step * 1.4))) }))
      .filter((o) => !blocked(w, a.x + (dx / d) * step * 0.35, o.y, fp))
      .sort((p, q) => Math.abs(p.y - ty) - Math.abs(q.y - ty));
    if (options.length) {
      nx = a.x + (dx / d) * step * 0.35;
      ny = options[0].y;
    } else {
      a.vx = 0;
      a.vy = 0;
      return 0;
    }
  }
  if (inGap(w, nx) && !inGap(w, a.x)) {
    // No se baja a la calle que cruza.
    a.vx = 0;
    a.vy = 0;
    return 0;
  }
  const moved = Math.hypot(nx - a.x, (ny - a.y) * DEPTH_WEIGHT);
  a.vx = (nx - a.x) / Math.max(dt, 1e-6);
  a.vy = (ny - a.y) / Math.max(dt, 1e-6);
  if (Math.abs(nx - a.x) > 0.01) a.dir = nx > a.x ? 1 : -1;
  a.x = nx;
  a.y = ny;
  return moved;
}

/** Un lugar libre del piso cerca de (x, y) (para aterrizar, para ir a la pared). */
export function freeSpot(w: AnimalWorld, x: number, y: number, fp: Footprint, band = ANIMAL_TUNING.groundBand): { x: number; y: number } | null {
  for (let k = 0; k < 12; k++) {
    const px = x + (k === 0 ? 0 : (w.random() - 0.5) * 40);
    const py = Math.max(band[0], Math.min(band[1], y + (k === 0 ? 0 : (w.random() - 0.5) * 30)));
    if (!blocked(w, px, py, fp) && !inGap(w, px, 10)) return { x: px, y: py };
  }
  return null;
}

/** Elige con pesos. */
export function pickWeighted<T>(random: () => number, items: readonly { item: T; weight: number }[]): T | null {
  const total = items.reduce((s, i) => s + Math.max(0, i.weight), 0);
  if (total <= 0) return null;
  let r = random() * total;
  for (const i of items) {
    r -= Math.max(0, i.weight);
    if (r <= 0) return i.item;
  }
  return items[items.length - 1]?.item ?? null;
}

export function rangeOf(random: () => number, [a, b]: readonly [number, number]): number {
  return a + random() * (b - a);
}
