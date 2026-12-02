import type Phaser from 'phaser';
import { DEPTH } from '../config/constants';
import { ANIMAL_ART, ANIMAL_PPU, ANIMAL_TUNING, ANIMAL_VARIANT_BY_ID, animalArtUrl, animalMixFor, forcedVariants, type AnimalSpecies } from '../data/animals';
import { FX_FRAMES, TEX } from '../graphics/keys';
import { Animal, dist, rangeOf, freeSpot, type AnimalEvent, type AnimalPlayer, type AnimalSolid, type AnimalSound, type AnimalWorld, type Hideout, type WallSpan } from '../world/animals/animalCore';
import { arriveAt, scareAnimal, setupChaser, stepAnimal } from '../world/animals/behaviors';
import type { AnimalSpot } from '../world/animals/animalPlan';

/** Pone a bajar (en segundo plano) los dibujos de estos animales. Devuelve cuántos faltaban. */
export function loadAnimalArt(scene: Phaser.Scene, variants: Iterable<string>): number {
  let n = 0;
  for (const id of new Set(variants)) {
    const art = ANIMAL_ART[id];
    if (!art || scene.textures.exists(art.key)) continue;
    const url = animalArtUrl(art);
    scene.load.atlas(art.key, url.png, url.json);
    n++;
  }
  return n;
}

export interface AnimalSystemEvents {
  /** El perro alcanzó al pibe. */
  onCaught?: (a: Animal) => void;
  onEscaped?: (a: Animal) => void;
  onChaseStart?: (a: Animal) => void;
  /** Un "!" sobre el animal. */
  onAlert?: (x: number, y: number) => void;
  /** Una rata entró o salió de las hojas. */
  onLeaves?: (x: number, y: number) => void;
  /** Un sonido (volumen de 0 a 1 según la distancia al pibe). */
  onSound?: (name: AnimalSound, volume: number) => void;
}

export interface AnimalSystemOptions {
  spots: AnimalSpot[];
  solids: readonly AnimalSolid[];
  hideouts: readonly Hideout[];
  walls: readonly WallSpan[];
  gaps: readonly { x0: number; x1: number }[];
  /** Soretes que siguen en la vereda (los perros los olfatean). */
  smells: () => readonly { x: number; y: number }[];
  barrioId: string;
  night: boolean;
  tint: number;
  shadowAlpha: number;
  seed: number;
  events: AnimalSystemEvents;
}

interface View {
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  variant: string;
}

/**
 * Los animales del barrio en el juego: ocupa los lugares del plan cuando la
 * cámara se acerca (ya están cuando llega el pibe), actualiza sólo a los que
 * están cerca de la pantalla, los dibuja (cuadro según el reloj de cada uno:
 * así no van todos sincronizados) y reusa los dibujos de los que se van.
 */
export class AnimalSystem {
  readonly animals: Animal[] = [];
  private readonly pending: AnimalSpot[];
  private readonly views = new Map<number, View>();
  private readonly pool = new Map<string, View[]>();
  private readonly events: AnimalEvent[] = [];
  private seed: number;
  private arrivalIn: number;
  private player: AnimalPlayer | null = null;
  private left = 0;
  private right = 0;
  /** Animales que se fuerzan para probar (?animal=). */
  forced: string | null = null;
  private forcedCooldown = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly opts: AnimalSystemOptions,
  ) {
    this.pending = [...opts.spots].sort((a, b) => a.x - b.x);
    this.seed = opts.seed >>> 0 || 1;
    this.arrivalIn = rangeOf(() => this.random(), ANIMAL_TUNING.arrivalEvery);
  }

  /** Variantes que va a necesitar el nivel (para bajar sus dibujos). */
  static variantsOf(spots: readonly AnimalSpot[], extra: string[] = []): string[] {
    return [...new Set([...spots.map((s) => s.variant), ...extra])];
  }

  private random(): number {
    // xorshift: rápido y con semilla (el comportamiento es de ambiente, no cambia el nivel).
    let x = this.seed;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.seed = x >>> 0;
    return this.seed / 4294967296;
  }

  private world(): AnimalWorld {
    const left = this.left - ANIMAL_TUNING.activeMargin;
    const right = this.right + ANIMAL_TUNING.activeMargin;
    return {
      random: () => this.random(),
      player: this.player,
      animals: this.animals,
      solids: this.opts.solids.filter((s) => s.x > left && s.x < right),
      walls: this.opts.walls,
      hideouts: this.opts.hideouts.filter((h) => h.x > left - 200 && h.x < right + 200),
      smells: this.opts.smells().filter((s) => s.x > left && s.x < right),
      gaps: this.opts.gaps,
      view: { left: this.left, right: this.right },
      emit: (e) => this.events.push(e),
    };
  }

  update(dt: number, player: AnimalPlayer | null, left: number, right: number): void {
    this.player = player;
    this.left = left;
    this.right = right;
    this.activateSpots();
    this.forceSpawns(dt);
    const w = this.world();
    this.scheduleArrivals(dt, w);
    const lo = left - ANIMAL_TUNING.activeMargin;
    const hi = right + ANIMAL_TUNING.activeMargin;
    for (const a of this.animals) {
      if (a.x < lo || a.x > hi) continue;
      stepAnimal(a, dt, w);
    }
    this.handleEvents();
    // Los que se fueron (o quedaron muy atrás) dejan su lugar.
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      if (a.done || a.x < left - ANIMAL_TUNING.despawnBehind || a.x > right + ANIMAL_TUNING.despawnBehind * 2) {
        this.release(a);
        this.animals.splice(i, 1);
      }
    }
    this.sync();
  }

  /** Ocupa los lugares que se acercan a la pantalla (si su dibujo ya llegó y no hay demasiados). */
  private activateSpots(): void {
    const ahead = this.right + ANIMAL_TUNING.spawnAhead;
    while (this.pending.length && this.pending[0].x < ahead) {
      const spot = this.pending[0];
      if (spot.x < this.left - 120) {
        // Quedó atrás sin aparecer (el pibe arrancó más adelante): se descarta.
        this.pending.shift();
        continue;
      }
      const art = ANIMAL_ART[spot.variant];
      if (!art || !this.scene.textures.exists(art.key)) {
        // Su dibujo todavía no llegó: espera (sin frenar a los que vienen detrás de otra especie).
        const next = this.pending.findIndex((s) => this.scene.textures.exists(ANIMAL_ART[s.variant]?.key ?? '') && s.x < ahead);
        if (next < 0) return;
        const [s] = this.pending.splice(next, 1);
        this.spawn(s);
        continue;
      }
      this.pending.shift();
      this.spawn(spot);
    }
  }

  private countOf(species: AnimalSpecies): number {
    return this.animals.reduce((n, a) => n + (a.species === species ? 1 : 0), 0);
  }

  /** Crea un animal en su lugar. Devuelve null si ya hay demasiados (salvo los que se fuerzan para probar). */
  spawn(spot: AnimalSpot, force = false): Animal | null {
    const def = ANIMAL_VARIANT_BY_ID[spot.variant];
    if (!def) return null;
    if (!force && (this.animals.length >= ANIMAL_TUNING.maxActive || this.countOf(def.species) >= ANIMAL_TUNING.maxPerSpecies[def.species])) return null;
    const a = new Animal(spot.variant, spot.x, spot.y, spot.dir, spot.temper);
    if (spot.chaser) setupChaser(a, ANIMAL_ART[spot.variant].size.w * 0.42);
    if (spot.hideout) a.hideout = spot.hideout;
    if (spot.onWall) {
      a.onWall = true;
      a.z = spot.z ?? 20;
    }
    // Cada uno con su reloj (que no se muevan todos iguales) y algunos gatos, cazadores.
    a.animT = this.random() * 3;
    if (def.species === 'gato') a.memo.hunter = this.random() < 0.3 ? 1 : 0;
    this.animals.push(a);
    return a;
  }

  /** Bandadas que llegan volando (palomas; de día también algunos gorriones). */
  private scheduleArrivals(dt: number, w: AnimalWorld): void {
    const mix = animalMixFor(this.opts.barrioId);
    const rate = (mix.per1000.paloma ?? 0) * (this.opts.night ? (mix.night.paloma ?? 1) : 1);
    if (rate <= 0 || !this.scene.textures.exists(ANIMAL_ART.paloma.key)) return;
    this.arrivalIn -= dt * Math.max(0.2, rate / 0.5);
    if (this.arrivalIn > 0) return;
    this.arrivalIn = rangeOf(() => this.random(), ANIMAL_TUNING.arrivalEvery);
    const count = 2 + Math.floor(this.random() * 3);
    if (this.countOf('paloma') + count > ANIMAL_TUNING.maxPerSpecies.paloma) return;
    // Bajan en la vereda, lejos del pibe, en un lugar libre; vienen desde fuera de la pantalla.
    const p = this.player;
    const tx = this.left + 200 + this.random() * Math.max(10, this.right - this.left - 240);
    const ty = 150 + this.random() * 50;
    const spot = freeSpot(w, tx, ty, { shape: 'ellipse', w: 8, h: 3 });
    if (!spot || (p && dist(spot.x, spot.y, p.x, p.y) < 120)) return;
    const fromRight = this.random() < 0.6;
    for (let k = 0; k < count; k++) {
      const a = this.spawn({ variant: 'paloma', x: fromRight ? this.right + 40 + k * 14 : this.left - 40 - k * 14, y: spot.y + (this.random() - 0.5) * 8, dir: fromRight ? -1 : 1, temper: 'indiferente' });
      if (!a) break;
      arriveAt(a, spot.x + (this.random() - 0.5) * 22, a.y, 55 + this.random() * 25 + k * 4);
    }
  }

  /** ?animal=: pone a prueba una especie (o todas) delante del pibe, y la repone cuando se va. */
  private forceSpawns(dt: number): void {
    if (!this.forced || !this.player) return;
    this.forcedCooldown -= dt;
    const alive = this.animals.some((a) => a.memo.forced);
    if (alive || this.forcedCooldown > 0) return;
    const ids = forcedVariants(this.forced);
    if (!ids.every((id) => this.scene.textures.exists(ANIMAL_ART[id]?.key ?? ''))) return;
    const p = this.player;
    let x = Math.max(p.x + 60, this.left + 130);
    ids.forEach((id, k) => {
      const def = ANIMAL_VARIANT_BY_ID[id];
      const chaser = this.forced === 'perseguidor' || (this.forced === 'todos' && id === 'perro-grande');
      const y = def.role === 'guardian' ? 142 : def.role === 'trepadora' ? 130 : def.role === 'dormilon' || def.role === 'ladrador' || def.role === 'miron' ? 134 : 150 + ((k * 17) % 50);
      const spot: AnimalSpot = { variant: id, x, y, dir: -1, temper: k % 3 === 0 ? 'amistoso' : k % 3 === 1 ? 'timido' : 'indiferente', chaser, onWall: def.role === 'trepadora', z: 24 };
      if (def.role === 'escapista' || def.role === 'escurridiza') spot.hideout = { x, y, kind: 'tacho' };
      const count = def.role === 'saltarin' || def.role === 'bandada' ? 3 : 1;
      for (let i = 0; i < count; i++) {
        const a = this.spawn({ ...spot, x: x + i * 10, y: spot.y + i * 3 }, true);
        if (a) a.memo.forced = 1;
      }
      x += this.forced === 'todos' ? 26 : 60;
    });
    this.forcedCooldown = 3;
  }

  private handleEvents(): void {
    const ev = this.events.splice(0);
    for (const e of ev) {
      switch (e.type) {
        case 'sound': {
          if (e.x < this.left - 20 || e.x > this.right + 20) break;
          const p = this.player;
          const d = p ? dist(e.x, e.y, p.x, p.y) : 200;
          const volume = Math.max(0.25, Math.min(1, 1 - d / 420));
          this.opts.events.onSound?.(e.name, volume);
          break;
        }
        case 'scare':
          this.scareAround(e.x, e.y, e.radius, e.x, e.by);
          break;
        case 'alert': {
          const art = ANIMAL_ART[e.animal.variant];
          this.opts.events.onAlert?.(e.animal.x, e.animal.y - art.size.h - 4);
          break;
        }
        case 'chaseStart':
          this.opts.events.onChaseStart?.(e.animal);
          break;
        case 'caught':
          this.opts.events.onCaught?.(e.animal);
          break;
        case 'escaped':
          this.opts.events.onEscaped?.(e.animal);
          break;
        case 'leaves':
          this.opts.events.onLeaves?.(e.x, e.y);
          break;
      }
    }
  }

  /** Espanta a los que están cerca de (x, y): los pájaros vuelan (de a uno), los gatos y las ratas se alertan. */
  private scareAround(x: number, y: number, radius: number, fromX: number, by: Animal | null): number {
    let n = 0;
    for (const a of this.animals) {
      if (a === by || a.done || a.species === 'perro') continue;
      const d = dist(a.x, a.y, x, y);
      if (d > radius) continue;
      scareAnimal(a, fromX, 0.04 + this.random() * 0.25 + d / 400);
      n++;
    }
    return n;
  }

  /** Algo grande pasó por la calle (el Mach 5, el tiranosaurio): se espanta lo que está en ese tramo. Devuelve cuántos pájaros. */
  scareRange(x0: number, x1: number, fromX: number): number {
    let birds = 0;
    for (const a of this.animals) {
      if (a.done || a.species === 'perro' || a.x < x0 || a.x > x1) continue;
      scareAnimal(a, fromX, 0.03 + this.random() * 0.3);
      if (a.species === 'paloma' || a.species === 'gorrion') birds++;
    }
    return birds;
  }

  /** ¿Hay algún perro en ese tramo? */
  dogsNear(x0: number, x1: number): boolean {
    return this.animals.some((a) => a.species === 'perro' && a.visible && a.x > x0 && a.x < x1);
  }

  /** El perro que está persiguiendo ahora (para la depuración y los avisos). */
  get chasing(): Animal | null {
    return this.animals.find((a) => a.state === 'perseguir') ?? null;
  }

  setTint(tint: number): void {
    this.opts.tint = tint;
    for (const v of this.views.values()) v.sprite.setTint(tint);
  }

  // ------------------------------------------------------------------ dibujo

  private take(a: Animal): View {
    const art = ANIMAL_ART[a.variant];
    const stored = this.pool.get(a.variant)?.pop();
    if (stored) {
      stored.sprite.setVisible(true).setActive(true);
      stored.shadow.setVisible(true);
      return stored;
    }
    const frame = art.anims[Object.keys(art.anims)[0]].frames[0];
    const sprite = this.scene.add
      .image(a.x, a.y, art.key, frame)
      .setOrigin(art.anchor.x / art.canvas.w, art.anchor.y / art.canvas.h)
      .setScale(1 / ANIMAL_PPU);
    if (this.opts.tint !== 0xffffff) sprite.setTint(this.opts.tint);
    const f = ANIMAL_VARIANT_BY_ID[a.variant];
    const foot = f ? a.tuning.foot : { w: 8, h: 3 };
    const shadow = this.scene.add
      .image(a.x, a.y, TEX.fx, FX_FRAMES.shadow)
      .setScale((foot.w * 1.5) / 16, (foot.h * 1.7) / 6)
      .setDepth(DEPTH.shadow);
    return { sprite, shadow, variant: a.variant };
  }

  private release(a: Animal): void {
    const v = this.views.get(a.id);
    if (!v) return;
    this.views.delete(a.id);
    v.sprite.setVisible(false).setActive(false).setRotation(0).setAlpha(1);
    v.shadow.setVisible(false);
    const list = this.pool.get(v.variant) ?? [];
    list.push(v);
    this.pool.set(v.variant, list);
  }

  private sync(): void {
    const lo = this.left - 60;
    const hi = this.right + 60;
    for (const a of this.animals) {
      const onScreen = a.visible && a.x > lo && a.x < hi && a.anim !== '';
      let v = this.views.get(a.id);
      if (!onScreen) {
        if (v) {
          v.sprite.setVisible(false);
          v.shadow.setVisible(false);
        }
        continue;
      }
      if (!v) {
        v = this.take(a);
        this.views.set(a.id, v);
      }
      const art = ANIMAL_ART[a.variant];
      const anim = art.anims[a.anim];
      const n = anim.frames.length;
      let idx = Math.floor(Math.max(0, a.animT) * anim.fps);
      idx = anim.loop ? idx % n : Math.min(n - 1, idx);
      v.sprite.setFrame(anim.frames[idx]);
      v.sprite
        .setVisible(true)
        .setPosition(a.x, a.y - a.z)
        .setFlipX(a.dir < 0)
        .setRotation(a.rotation)
        .setAlpha(a.alpha)
        .setDepth(a.onWall ? DEPTH.facadeDecor + 5 : a.y);
      // Sombra suave en el piso (se achica y se aclara con la altura; en la pared no hay).
      const air = Math.min(1, a.z / 60);
      v.shadow
        .setVisible(!a.onWall)
        .setPosition(a.x, a.y)
        .setAlpha(this.opts.shadowAlpha * 0.75 * (1 - air) * a.alpha);
    }
  }

  /** Para pruebas y depuración. */
  counts(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const a of this.animals) out[a.species] = (out[a.species] ?? 0) + 1;
    return out;
  }

  destroy(): void {
    for (const v of this.views.values()) {
      v.sprite.destroy();
      v.shadow.destroy();
    }
    for (const list of this.pool.values()) {
      for (const v of list) {
        v.sprite.destroy();
        v.shadow.destroy();
      }
    }
    this.views.clear();
    this.pool.clear();
    this.animals.length = 0;
  }
}
