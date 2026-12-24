import Phaser from 'phaser';
import { DEPTH } from '../../config/constants';
import { SPECIAL_EVENTS, SPECIAL_TUNING, TRAFFIC_TUNING, VEHICLE_ART, type SpecialEventId } from '../../data/traffic';
import { TEX } from '../../graphics/keys';
import type { CrossingController } from '../crossing/CrossingController';
import type { PlannedSpecial } from './specialPlan';
import type { StreetCar, StreetTraffic } from './StreetTraffic';
import { deloreanAppearSpeed, mainSignalFor } from './trafficRules';
import type { TrafficSystem } from './TrafficSystem';
import type { VehicleView } from './VehicleView';

/**
 * Acontecimientos especiales (Mach 5, DeLorean, la Kombi y la persecución del
 * jeep): cuando le toca a uno, su carril se vacía (dejan de entrar autos y los
 * que están se van), espera un momento válido (el carril libre y sin una
 * esquina en conflicto), hace lo suyo y lo libera. Nunca dos a la vez. La
 * cámara no los sigue: pasan mientras el jugador sigue jugando.
 */

export type SpecialReaction = 'flyby' | 'appear' | 'chase';

export interface SpecialContext {
  scene: Phaser.Scene;
  traffic: TrafficSystem;
  controllers: readonly CrossingController[];
  left: number;
  right: number;
  /** Tinte de la ambientación (de noche). */
  tint: number;
  /** Reacciones del barrio (palomas, perros, hojas): sólo si están en la pantalla. */
  react(kind: SpecialReaction, x0: number, x1: number): void;
  sound(name: 'dash' | 'turbo' | 'scared' | 'horn' | 'whistle'): void;
}

interface RunningSpecial {
  /** Devuelve false cuando terminó. */
  update(dt: number, ctx: SpecialContext): boolean;
  destroy(): void;
}

const laneIndex = (id: 'lejano' | 'cercano') => TRAFFIC_TUNING.lanes.findIndex((l) => l.id === id);

const ready = (ctx: SpecialContext, ids: string[]) => ids.every((id) => !!VEHICLE_ART[id] && ctx.scene.textures.exists(VEHICLE_ART[id].key));

/**
 * ¿Se puede pasar de largo entre x0 y x1? Si en el camino hay una esquina con
 * semáforo, tiene que estar en verde para la calle (con tiempo de sobra) y sin
 * autos de la transversal cruzando.
 */
export function crossingFree(controllers: readonly CrossingController[], x0: number, x1: number, seconds: number): boolean {
  for (const ctl of controllers) {
    if (ctl.geo.roadX1 + 10 < x0 || ctl.geo.roadX0 - 10 > x1) continue;
    if (mainSignalFor(ctl.light) !== 'green' || ctl.light.timeLeftInPhase < seconds) return false;
    if (ctl.traffic.vehicles.length > 0) return false;
  }
  return true;
}

/** Bocanada suave (humo, vapor, polvo): se dibuja una vez. */
function puffTexture(scene: Phaser.Scene): string {
  const key = 'trafico-bocanada';
  if (scene.textures.exists(key)) return key;
  const size = 48;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  if (g) {
    // Unas bolitas encimadas, como el polvo de plastilina de los dibujos.
    const blobs = [
      [24, 26, 15],
      [15, 28, 10],
      [33, 28, 11],
      [22, 18, 10],
      [30, 20, 8],
    ];
    for (const [x, y, r] of blobs) {
      const grad = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.15, x, y, r);
      grad.addColorStop(0, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.7, 'rgba(236,228,214,0.8)');
      grad.addColorStop(1, 'rgba(214,204,188,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  }
  scene.textures.addCanvas(key, canvas)?.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return key;
}

/** Una bocanada que crece, sube un poco y se desvanece. */
function puff(scene: Phaser.Scene, x: number, y: number, size: number, tint: number, duration: number, depth: number, drift = -6): void {
  const key = puffTexture(scene);
  const img = scene.add.image(x, y, key).setScale(size / 48).setTint(tint).setAlpha(0.85).setDepth(depth);
  scene.tweens.add({
    targets: img,
    alpha: 0,
    scale: (size / 48) * 1.7,
    y: y + drift,
    x: x + (Math.random() - 0.5) * 8,
    duration,
    ease: 'Sine.easeOut',
    onComplete: () => img.destroy(),
  });
}

// ---------------------------------------------------------------------------
// Mach 5: pasa rapidísimo, con la bufanda al viento, líneas de velocidad y polvo.
// ---------------------------------------------------------------------------

/** El otro carril de la calle (son dos). */
const otherLane = (lane: number) => (lane === 0 ? 1 : 0);

class Mach5Run implements RunningSpecial {
  /** Los carriles que se vacían antes: el suyo y el de adelante. */
  static readonly lanes = [laneIndex(SPECIAL_EVENTS.mach5.lane), otherLane(laneIndex(SPECIAL_EVENTS.mach5.lane))];
  private readonly lane = laneIndex(SPECIAL_EVENTS.mach5.lane);
  /** El carril de adelante: mientras cruza la pantalla no entra nadie por ahí (un auto lo taparía). */
  private readonly front = otherLane(this.lane);
  private frontReserved = true;
  private readonly sim: StreetTraffic;
  private car: StreetCar | null = null;
  private readonly lines: Phaser.GameObjects.Graphics;
  /** Dónde dejó el último polvo: se deja según lo recorrido, no por tiempo. */
  private dustAt: number | null = null;
  private dust = 0;
  private reacted = false;
  private gone = 0;

  static canStart(ctx: SpecialContext): boolean {
    const sim = ctx.traffic.sim;
    const lane = laneIndex(SPECIAL_EVENTS.mach5.lane);
    const x0 = ctx.left - 350;
    const x1 = ctx.right + 350;
    return (
      ready(ctx, ['mach5']) &&
      sim.laneClear(lane, x0, x1) &&
      // Que no lo tape un auto del carril de adelante mientras cruza.
      sim.laneClear(otherLane(lane), ctx.left - 40, ctx.right + 40) &&
      crossingFree(ctx.controllers, x0, x1, 2.5)
    );
  }

  constructor(ctx: SpecialContext) {
    this.sim = ctx.traffic.sim;
    this.sim.reserved.add(this.lane);
    this.sim.reserved.add(this.front);
    const spec = ctx.traffic.specOf('mach5');
    const dir = TRAFFIC_TUNING.lanes[this.lane].dir;
    if (spec) {
      const x = dir === -1 ? ctx.right + 120 + spec.length / 2 : ctx.left - 120 - spec.length / 2;
      this.car = this.sim.injectSpecial(spec, this.lane, x, SPECIAL_EVENTS.mach5.speed);
    }
    this.lines = ctx.scene.add.graphics().setDepth(TRAFFIC_TUNING.lanes[this.lane].baseY + 0.5);
    ctx.sound('turbo');
  }

  update(dt: number, ctx: SpecialContext): boolean {
    const sim = this.sim;
    const lane = TRAFFIC_TUNING.lanes[this.lane];
    const car = this.car && sim.cars.includes(this.car) ? this.car : null;
    this.lines.clear();
    if (car) {
      const onScreen = car.x + car.length / 2 > ctx.left - 30 && car.x - car.length / 2 < ctx.right + 30;
      const past = car.dir === -1 ? car.x + car.length / 2 < ctx.left - 30 : car.x - car.length / 2 > ctx.right + 30;
      // Ya salió de la pantalla: el carril de adelante vuelve a tener autos.
      if (past) this.freeFront();
      const rear = car.x - car.dir * (car.length / 2);
      if (onScreen) {
        if (!this.reacted) {
          this.reacted = true;
          ctx.react('flyby', ctx.left, ctx.right);
        }
        // Líneas de velocidad detrás (finitas y cortas: dan la idea sin tapar nada).
        const h = VEHICLE_ART.mach5.heightU;
        for (let i = 0; i < 6; i++) {
          const y = lane.baseY - h * (0.18 + 0.12 * i);
          const len = 90 + 34 * ((i * 37) % 5) + Math.random() * 40;
          this.lines.lineStyle(1.6, 0xffffff, 0.75 - i * 0.07);
          this.lines.lineBetween(rear - car.dir * 4, y, rear - car.dir * (4 + len), y);
        }
        // Polvo: la nube de plastilina del dibujo, cada tanto según lo recorrido; queda un rato y se disipa.
        if ((this.dustAt === null || Math.abs(car.x - this.dustAt) >= 34) && this.dust < 22) {
          this.dustAt = car.x;
          this.dust++;
          this.dropDust(ctx, rear, lane.baseY);
        }
      }
      return true;
    }
    // Ya pasó: los carriles se liberan y queda el polvo desvaneciéndose.
    this.freeFront();
    sim.reserved.delete(this.lane);
    this.gone += dt;
    return this.gone < 2;
  }

  private freeFront(): void {
    if (!this.frontReserved) return;
    this.frontReserved = false;
    this.sim.reserved.delete(this.front);
  }

  private dropDust(ctx: SpecialContext, x: number, baseY: number): void {
    const art = VEHICLE_ART.mach5;
    const full = art.full?.find((f) => f.frame === 7);
    if (!full) {
      puff(ctx.scene, x, baseY - 6, 26, 0xeee4d4, 1500, baseY + 0.4);
      return;
    }
    const s = (0.7 + Math.random() * 0.35) / art.ppu;
    const img = ctx.scene.add
      .image(x + (Math.random() - 0.5) * 20, baseY + 2, art.key, 'm7')
      .setOrigin(0.5, 1)
      .setScale(s)
      .setFlipX(Math.random() < 0.5)
      .setAlpha(1)
      .setDepth(baseY + 0.4)
      .setTint(ctx.tint);
    ctx.scene.tweens.add({ targets: img, alpha: 0, scale: s * 1.5, y: img.y - 5, duration: 1500 + Math.random() * 700, ease: 'Quad.easeIn', onComplete: () => img.destroy() });
    // Y unas bocanadas que se levantan del piso.
    puff(ctx.scene, x + (Math.random() - 0.5) * 30, baseY - 2, 22 + Math.random() * 12, 0xe9dcc6, 1400, baseY + 0.45, -8);
  }

  destroy(): void {
    this.lines.destroy();
    this.freeFront();
    this.sim.reserved.delete(this.lane);
  }
}

// ---------------------------------------------------------------------------
// DeLorean: aparece andando. Chispas, un destello y humo mientras se
// materializa, echa vapor un rato y sigue de largo; en la calle quedan marcas
// de fuego que se apagan solas.
// ---------------------------------------------------------------------------

class DeloreanRun implements RunningSpecial {
  static readonly lanes = [laneIndex(SPECIAL_EVENTS.delorean.lane)];
  private readonly lane = laneIndex(SPECIAL_EVENTS.delorean.lane);
  private car: StreetCar | null = null;
  private view: VehicleView | null = null;
  private readonly arcs: Phaser.GameObjects.Graphics;
  private readonly trails: Phaser.GameObjects.Graphics;
  private readonly ghosts: Phaser.GameObjects.Image[] = [];
  private flash: Phaser.GameObjects.Image | null = null;
  private flashed = false;
  private t = 0;
  /** Las marcas de fuego: desde y hasta dónde (x del mundo). */
  private trailStart: number | null = null;
  private trailEnd = 0;
  private steam = 0;
  private released = false;
  /** Velocidad de la cámara (suavizada): mientras aparece, el auto la acompaña. */
  private camSpeed = 0;
  private prevLeft: number;

  /** Dónde aparece el centro del auto: a la izquierda del medio (lejos del joystick), porque avanza mientras se materializa. */
  static spot(ctx: SpecialContext): number {
    const d = SPECIAL_TUNING.delorean;
    return ctx.left + d.screenX + (Math.abs(ctx.left * 7919) % d.screenJitter);
  }

  static canStart(ctx: SpecialContext): boolean {
    const sim = ctx.traffic.sim;
    const lane = laneIndex(SPECIAL_EVENTS.delorean.lane);
    const x = DeloreanRun.spot(ctx);
    // Nadie justo atrás ni adelante (los de más adelante van más rápido que él mientras aparece).
    return ready(ctx, ['delorean']) && sim.laneClear(lane, x - 260, x + 260) && crossingFree(ctx.controllers, x - 100, ctx.right + 300, 6);
  }

  constructor(private readonly ctx: SpecialContext) {
    const sim = ctx.traffic.sim;
    const lane = TRAFFIC_TUNING.lanes[this.lane];
    sim.reserved.add(this.lane);
    this.prevLeft = ctx.left;
    const x = DeloreanRun.spot(ctx);
    const spec = ctx.traffic.specOf('delorean');
    this.arcs = ctx.scene.add.graphics().setDepth(lane.baseY + 1);
    this.trails = ctx.scene.add.graphics().setDepth(DEPTH.groundDecal + 2).setBlendMode(Phaser.BlendModes.ADD);
    if (!spec) return;
    // Ya viene andando (todavía no se lo ve): así la aparición acompaña a la pantalla.
    const v = deloreanAppearSpeed(0);
    this.car = sim.injectSpecial(spec, this.lane, x, v, v);
    ctx.traffic.external.add(this.car.id);
    this.view = ctx.traffic.takeView('delorean');
    if (!this.view) return;
    this.view.place(x, lane.baseY, lane.dir);
    this.view.setPartsAlpha(0);
    for (const f of VEHICLE_ART.delorean.full ?? []) this.ghosts.push(this.view.addArtImage(`m${f.frame}`, f.x, f.y).setAlpha(0));
    ctx.sound('dash');
    ctx.react('appear', x - 80, x + 160);
  }

  update(dt: number, ctx: SpecialContext): boolean {
    this.t += dt;
    const d = SPECIAL_TUNING.delorean;
    const sim = ctx.traffic.sim;
    const lane = TRAFFIC_TUNING.lanes[this.lane];
    const car = this.car && sim.cars.includes(this.car) ? this.car : null;
    const view = this.view;
    const art = VEHICLE_ART.delorean;
    const midY = lane.baseY - art.heightU * 0.5;

    // La cámara sólo avanza: cuánto se movió dice cuánto hay que acompañarla.
    const cam = Math.max(0, (ctx.left - this.prevLeft) / Math.max(dt, 1e-3));
    this.prevLeft = ctx.left;
    this.camSpeed += (cam - this.camSpeed) * Math.min(1, dt * 5);
    if (car) {
      // Mientras aparece, un poco más rápido que la pantalla (el tránsito lo mueve a esta velocidad); después acelera y se va.
      if (this.t < d.appearSeconds + 0.4) car.cruise = car.speed = deloreanAppearSpeed(this.camSpeed);
      else car.cruise = SPECIAL_EVENTS.delorean.speed;
    }

    // 1) Chispas eléctricas alrededor del auto, que todavía no se ve; siguen un poco durante la aparición.
    this.arcs.clear();
    if (car && this.t < 1.3) {
      const n = this.t < 0.6 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        this.arcs.lineStyle(1.2, k % 2 ? 0xbfe8ff : 0x7fc8ff, 0.9);
        let x = car.x + (Math.random() - 0.5) * 70;
        let y = midY + (Math.random() - 0.5) * 34;
        this.arcs.beginPath();
        this.arcs.moveTo(x, y);
        for (let s = 0; s < 5; s++) {
          x += (Math.random() - 0.5) * 22;
          y += (Math.random() - 0.5) * 16;
          this.arcs.lineTo(x, y);
        }
        this.arcs.strokePath();
      }
    }
    // 2) El destello, que va con el auto, y 3) el humo (vapor celestito), que queda atrás.
    if (car && this.t >= 0.55 && !this.flashed) {
      this.flashed = true;
      const flash = ctx.scene.add.image(car.x, midY, TEX.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(0xd8f0ff).setScale(0.5).setDepth(lane.baseY + 2);
      this.flash = flash;
      ctx.scene.tweens.add({
        targets: flash,
        scale: 9,
        alpha: 0,
        duration: 380,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (this.flash === flash) this.flash = null;
          flash.destroy();
        },
      });
      for (let k = 0; k < 7; k++) puff(ctx.scene, car.x + (k - 3) * 14, lane.baseY - 4 - Math.random() * 10, 26 + Math.random() * 14, 0xe4f0ff, 1100 + Math.random() * 600, lane.baseY + 0.6, -10);
    }
    if (this.flash && car) this.flash.x = car.x;
    // 4) Se materializa mientras avanza: los cuatro cuadros de la aparición, uno tras otro, y queda entero.
    if (view) {
      const appear = (this.t - 0.6) / 0.6;
      this.ghosts.forEach((g, i) => {
        const local = appear * this.ghosts.length - i;
        g.setAlpha(local < 0 ? 0 : local < 1 ? local : Math.max(0, 1 - (local - 1) * 1.6));
      });
      if (this.t >= 1.15) view.setPartsAlpha(Math.min(1, (this.t - 1.15) / 0.12));
      if (car) view.update(dt, car, car.x, lane.baseY);
    }
    // 5) Llega helado del viaje: echa vapor un rato mientras anda.
    if (car && this.t > 0.9 && this.t < 3) {
      this.steam -= dt;
      if (this.steam <= 0) {
        this.steam = 0.12;
        const px = car.x + (Math.random() - 0.5) * car.length * 0.7;
        puff(ctx.scene, px, lane.baseY - art.heightU * (0.5 + Math.random() * 0.35), 12 + Math.random() * 8, 0xeef6ff, 700 + Math.random() * 400, lane.baseY + 0.6, -12);
      }
    }
    // 6) Marcas de fuego en la calle desde donde apareció: se estiran mientras llega y se apagan solas.
    const hot = d.appearSeconds + 1.1;
    if (car && view && this.t >= 0.6 && this.t < hot) {
      const wheel = view.wheelPositions()[car.dir === 1 ? 0 : 1];
      if (wheel) {
        if (this.trailStart === null) this.trailStart = wheel.x;
        this.trailEnd = wheel.x;
      }
    }
    const fade = Math.max(0, Math.min(1, 1 - (this.t - hot) / 2.2));
    this.trails.clear();
    if (this.trailStart !== null && fade > 0) {
      const y = lane.baseY - 1;
      this.trails.lineStyle(4, 0xff7a2a, 0.35 * fade);
      this.trails.lineBetween(this.trailStart, y, this.trailEnd, y);
      this.trails.lineStyle(1.4, 0xfff2c0, 0.9 * fade);
      this.trails.lineBetween(this.trailStart, y, this.trailEnd, y);
    }
    if (!car && !this.released) {
      this.released = true;
      sim.reserved.delete(this.lane);
      // Los cuadros de la aparición van dentro del dibujo: se sacan antes de guardarlo para reusarlo.
      this.ghosts.forEach((g) => g.destroy());
      this.ghosts.length = 0;
      if (view) ctx.traffic.releaseView(view);
      this.view = null;
    }
    return !!car || fade > 0;
  }

  destroy(): void {
    this.arcs.destroy();
    this.trails.destroy();
    if (this.flash) {
      this.ctx.scene.tweens.killTweensOf(this.flash);
      this.flash.destroy();
      this.flash = null;
    }
    this.ghosts.forEach((g) => g.destroy());
    if (!this.released) {
      this.ctx.traffic.sim.reserved.delete(this.lane);
      if (this.car) this.ctx.traffic.sim.remove(this.car);
      if (this.view) this.ctx.traffic.releaseView(this.view);
    }
  }
}

// ---------------------------------------------------------------------------
// Kombi: la familia viajera entra como un auto más (frena en los semáforos), tranquila.
// ---------------------------------------------------------------------------

class KombiRun implements RunningSpecial {
  static readonly lanes: number[] = [];
  private readonly lane = laneIndex(SPECIAL_EVENTS.kombi.lane);
  private seen = false;
  private t = 0;

  static canStart(ctx: SpecialContext): boolean {
    const lane = laneIndex(SPECIAL_EVENTS.kombi.lane);
    return ready(ctx, ['kombi-amarilla']) && !ctx.traffic.sim.reserved.has(lane) && !ctx.traffic.sim.isQueued(lane);
  }

  constructor(ctx: SpecialContext) {
    ctx.traffic.sim.queueModel(this.lane, 'kombi-amarilla', SPECIAL_EVENTS.kombi.speed);
  }

  update(dt: number, ctx: SpecialContext): boolean {
    this.t += dt;
    const here = ctx.traffic.sim.cars.some((c) => c.modelId === 'kombi-amarilla');
    if (here) this.seen = true;
    // Termina cuando pasó (o si nunca pudo entrar en un buen rato).
    return here || (!this.seen && this.t < 40);
  }

  destroy(): void {}
}

// ---------------------------------------------------------------------------
// Jurassic: el jeep escapa a los saltos y el tiranosaurio lo persigue de atrás.
// ---------------------------------------------------------------------------

class JurassicRun implements RunningSpecial {
  static readonly lanes = [laneIndex(SPECIAL_EVENTS.jurassic.lane)];
  private readonly lane = laneIndex(SPECIAL_EVENTS.jurassic.lane);
  private jeep: StreetCar | null = null;
  private readonly dino: Phaser.GameObjects.Image | null = null;
  private dinoX = 0;
  private t = 0;
  private dust = 0;
  private reacted = false;

  static canStart(ctx: SpecialContext): boolean {
    const sim = ctx.traffic.sim;
    const lane = laneIndex(SPECIAL_EVENTS.jurassic.lane);
    return (
      ready(ctx, ['jeep-safari', 'tiranosaurio']) &&
      sim.laneClear(lane, ctx.left - 520, ctx.right + 260) &&
      crossingFree(ctx.controllers, ctx.left - 250, ctx.right + 300, 4.5)
    );
  }

  constructor(ctx: SpecialContext) {
    const sim = ctx.traffic.sim;
    const lane = TRAFFIC_TUNING.lanes[this.lane];
    sim.reserved.add(this.lane);
    const spec = ctx.traffic.specOf('jeep-safari');
    if (spec) {
      const x = lane.dir === 1 ? ctx.left - 140 - spec.length / 2 : ctx.right + 140 + spec.length / 2;
      this.jeep = sim.injectSpecial(spec, this.lane, x, SPECIAL_EVENTS.jurassic.speed);
      this.dinoX = x - lane.dir * 160;
    }
    const art = VEHICLE_ART.tiranosaurio;
    this.dino = ctx.scene.add
      .image(this.dinoX, lane.baseY, art.key, 'f0')
      .setOrigin(0.5, art.groundY / art.body.h)
      .setScale(1 / art.ppu)
      .setFlipX(art.faces !== lane.dir)
      .setDepth(lane.baseY - 0.5)
      .setTint(ctx.tint);
  }

  update(dt: number, ctx: SpecialContext): boolean {
    this.t += dt;
    const sim = ctx.traffic.sim;
    const lane = TRAFFIC_TUNING.lanes[this.lane];
    const jeep = this.jeep && sim.cars.includes(this.jeep) ? this.jeep : null;
    const art = VEHICLE_ART.tiranosaurio;
    const dinoLen = (art.body.w / art.ppu) * 0.7;
    if (jeep) {
      // El jeep va a los saltos (los pasajeros, a los gritos).
      const jv = ctx.traffic.viewOf(jeep);
      if (jv) jv.bumpy = true;
      // Distancia que cambia: a veces casi lo alcanza, a veces queda atrás.
      const gap = 34 + 26 * Math.sin(this.t * 1.3) + 10 * Math.sin(this.t * 3.7 + 1);
      this.dinoX = jeep.x - jeep.dir * (jeep.length / 2 + gap + dinoLen / 2);
      const onScreen = jeep.x - jeep.length / 2 < ctx.right && jeep.x + jeep.length / 2 > ctx.left;
      if (onScreen && !this.reacted) {
        this.reacted = true;
        ctx.react('chase', ctx.left, ctx.right);
        ctx.sound('scared');
      }
      // Polvo de las ruedas del jeep.
      this.dust -= dt;
      if (this.dust <= 0 && onScreen) {
        this.dust = 0.12;
        puff(ctx.scene, jeep.x - jeep.dir * (jeep.length * 0.45), lane.baseY - 3, 16 + Math.random() * 8, 0xe2d6c2, 900, lane.baseY + 0.3, -4);
      }
    } else {
      // El jeep ya se fue: el dinosaurio termina de cruzar a su velocidad.
      this.dinoX += lane.dir * SPECIAL_EVENTS.jurassic.speed * dt;
    }
    if (this.dino) {
      // Corre: los 8 cuadros de la carrera, más rápido cuanto más rápido va.
      this.dino.setFrame(`f${Math.floor(this.t * 15) % (art.frames ?? 8)}`);
      this.dino.setPosition(this.dinoX, lane.baseY);
      this.dino.setVisible(this.dinoX + dinoLen > ctx.left - 40 && this.dinoX - dinoLen < ctx.right + 40);
    }
    const dinoGone = lane.dir === 1 ? this.dinoX - dinoLen > ctx.right + 60 : this.dinoX + dinoLen < ctx.left - 60;
    if (!jeep && dinoGone) {
      sim.reserved.delete(this.lane);
      return false;
    }
    return true;
  }

  destroy(): void {
    this.dino?.destroy();
    this.jeep = null;
  }
}

// ---------------------------------------------------------------------------

interface RunKind {
  canStart(ctx: SpecialContext): boolean;
  /** Carriles que se vacían antes de empezar. */
  readonly lanes: readonly number[];
  new (ctx: SpecialContext): RunningSpecial;
}

const RUNS: Record<SpecialEventId, RunKind> = {
  mach5: Mach5Run,
  delorean: DeloreanRun,
  kombi: KombiRun,
  jurassic: JurassicRun,
};

/**
 * Los acontecimientos planeados de un nivel (specialPlan): espera el punto del
 * recorrido, un momento válido y que haya pasado un rato desde el anterior.
 */
export class SpecialEventManager {
  private readonly queue: PlannedSpecial[];
  private active: { id: SpecialEventId; run: RunningSpecial } | null = null;
  private sinceLast = Infinity;
  private retry = 0;
  private clock = 0;
  /** Carriles que se están vaciando para el próximo (no entran autos nuevos). */
  private clearing: { lanes: readonly number[]; t: number; sim: TrafficSystem['sim'] } | null = null;
  private clearPause = 0;

  constructor(
    plan: readonly PlannedSpecial[],
    private readonly span: { startX: number; length: number },
    private readonly onShown: (id: SpecialEventId) => void,
  ) {
    this.queue = [...plan];
  }

  get activeId(): SpecialEventId | null {
    return this.active?.id ?? null;
  }

  get pending(): readonly PlannedSpecial[] {
    return this.queue;
  }

  update(dt: number, playerX: number, ctx: SpecialContext): void {
    this.clock += dt;
    this.sinceLast += dt;
    if (this.active) {
      if (!this.active.run.update(dt, ctx)) {
        this.active.run.destroy();
        const done = this.active.id;
        this.active = null;
        this.sinceLast = 0;
        // Forzado para probar: vuelve a pasar al rato.
        if (this.forcedId === done) this.queue.push({ id: done, at: 0, forced: true });
      }
      return;
    }
    const next = this.queue[0];
    if (!next) return;
    const progress = (playerX - this.span.startX) / Math.max(1, this.span.length);
    if (!next.forced) {
      if (progress > 0.97) {
        this.stopClearing();
        this.queue.shift();
        return;
      }
      if (progress < next.at || this.sinceLast < SPECIAL_TUNING.minGapSeconds) return;
    } else if (this.clock < 1.5 || this.sinceLast < 4) return;
    const kind = RUNS[next.id];
    // Se vacía su carril: dejan de entrar autos y los que están se van (si no, con mucho tránsito nunca quedaba libre).
    if (!this.clearing && kind.lanes.length) {
      this.clearPause -= dt;
      if (this.clearPause > 0) return;
      this.clearing = { lanes: kind.lanes, t: 0, sim: ctx.traffic.sim };
      for (const lane of kind.lanes) ctx.traffic.sim.reserved.add(lane);
    }
    if (this.clearing) this.clearing.t += dt;
    this.retry -= dt;
    if (this.retry > 0) return;
    this.retry = 0.25;
    if (!kind.canStart(ctx)) {
      // Si en un buen rato no se pudo (una esquina en rojo, autos parados), los autos vuelven a pasar y se prueba más tarde.
      if (this.clearing && this.clearing.t > SPECIAL_TUNING.clearMaxSeconds) {
        this.stopClearing();
        this.clearPause = SPECIAL_TUNING.clearRetrySeconds;
      }
      return;
    }
    // El acontecimiento se queda con los carriles: los suelta él al terminar.
    this.clearing = null;
    this.queue.shift();
    if (next.forced) this.forcedId = next.id;
    this.active = { id: next.id, run: new kind(ctx) };
    this.onShown(next.id);
  }

  private forcedId: SpecialEventId | null = null;

  private stopClearing(): void {
    if (!this.clearing) return;
    for (const lane of this.clearing.lanes) this.clearing.sim.reserved.delete(lane);
    this.clearing = null;
  }

  destroy(): void {
    this.stopClearing();
    this.active?.run.destroy();
    this.active = null;
  }
}
