import Phaser from 'phaser';
import { TRAFFIC_TUNING, type OccupantBehavior, type TrafficModel, type VehicleArt } from '../../data/traffic';
import { wheelTurn } from './trafficRules';

/** Lo que la vista necesita del estado de un auto en la calle. */
export interface VehicleMotion {
  speed: number;
  accel: number;
  odometer: number;
  stopped: number;
}

interface WheelPart {
  img: Phaser.GameObjects.Image;
  /** Copia corrida (rastro) para cuando gira tan rápido que el ojo ya no ve los rayos. */
  ghost: Phaser.GameObjects.Image;
  /** Contenedor achatado para las llantas dibujadas en perspectiva. */
  holder?: Phaser.GameObjects.Container;
  /** Radio del neumático en unidades del juego. */
  radius: number;
  angle: number;
}

/**
 * Dibujo de un vehículo que circula. La carrocería es siempre la misma imagen;
 * encima van las ruedas, que giran sobre su propio centro según lo que avanza
 * el auto (ángulo = distancia / radio, así no patinan), y los ocupantes (sólo
 * lo que cambia en la cabina: ver scripts/vehiculos). Todo va en un
 * contenedor apoyado en el piso, entre las dos ruedas: el traqueteo, el
 * temblor de los autos viejos y la inclinación al frenar mueven el dibujo
 * entero, nunca la posición del auto en la calle.
 */
export class VehicleView {
  readonly container: Phaser.GameObjects.Container;
  readonly body: Phaser.GameObjects.Image;
  readonly scale: number;
  /** Punto de apoyo (px del dibujo): el piso, entre las dos ruedas. */
  readonly pivotX: number;
  readonly pivotY: number;
  private readonly wheels: WheelPart[] = [];
  private readonly occupant?: Phaser.GameObjects.Image;
  private dir: 1 | -1 = 1;
  private pitch = 0;
  private pitchVel = 0;
  private clock = 0;
  private readonly phase = Math.random() * Math.PI * 2;
  private behavior: { b: OccupantBehavior; step: number; wait: number } | null = null;
  /** Saltitos (el jeep escapando): altura actual y cuándo viene el próximo. */
  private hop = { t: 0, next: 0.6, height: 0 };
  bumpy = false;
  /** Velocidad a la que gira la rueda si no hay movimiento (el DeLorean apareciendo). */
  private frozenWheels = false;

  constructor(
    private readonly scene: Phaser.Scene,
    readonly art: VehicleArt,
    readonly model: TrafficModel,
  ) {
    this.scale = 1 / art.ppu;
    const w = art.wheels ?? [];
    this.pivotX = w.length >= 2 ? (w[0].x + w[w.length - 1].x) / 2 : art.body.w / 2;
    this.pivotY = art.groundY;
    this.container = scene.add.container(0, 0);
    this.body = scene.add.image(0, 0, art.key, 'body').setOrigin(0, 0).setScale(this.scale);
    this.body.setPosition(this.localX(0), this.localY(0));
    this.container.add(this.body);
    for (let i = 0; i < w.length; i++) {
      const wheel = w[i];
      const img = scene.add.image(0, 0, art.key, `w${i}`).setScale(this.scale);
      const ghost = scene.add.image(0, 0, art.key, `w${i}`).setScale(this.scale).setAlpha(0.45).setVisible(false);
      let holder: Phaser.GameObjects.Container | undefined;
      if (wheel.sx) {
        holder = scene.add.container(this.localX(wheel.x), this.localY(wheel.y), [ghost, img]).setScale(wheel.sx, 1);
        this.container.add(holder);
      } else {
        img.setPosition(this.localX(wheel.x), this.localY(wheel.y));
        ghost.setPosition(img.x, img.y);
        this.container.add([ghost, img]);
      }
      this.wheels.push({ img, ghost, holder, radius: wheel.r * this.scale, angle: Math.random() * Math.PI * 2 });
    }
    if (art.overlays?.some(Boolean)) {
      this.occupant = scene.add.image(0, 0, art.key, 'body').setOrigin(0, 0).setScale(this.scale).setVisible(false);
      this.container.add(this.occupant);
    }
  }

  /** x local (unidades) de un punto del dibujo. */
  localX(px: number): number {
    return (px - this.pivotX) * this.scale;
  }

  localY(py: number): number {
    return (py - this.pivotY) * this.scale;
  }

  /** Largo del dibujo (unidades). */
  get length(): number {
    return this.art.body.w * this.scale;
  }

  /** Lo vuelve a usar para otro auto del mismo modelo. */
  reset(): void {
    this.pitch = 0;
    this.pitchVel = 0;
    this.behavior = null;
    this.hop = { t: 0, next: 0.6, height: 0 };
    this.bumpy = false;
    this.frozenWheels = false;
    this.container.setAlpha(1).setVisible(true).setActive(true);
    this.body.setAlpha(1);
    this.wheels.forEach((w) => w.img.setAlpha(1));
  }

  /**
   * Ubica el auto: centro x, línea del piso y sentido. Si el dibujo mira para
   * el otro lado, se espeja entero (con la versión de carteles legibles si la hay).
   */
  place(x: number, baseY: number, dir: 1 | -1): void {
    this.dir = dir;
    const mirror = this.art.faces !== dir;
    this.container.setScale(mirror ? -1 : 1, 1);
    const readable = mirror && !!this.art.mirrored;
    this.body.setFrame(readable ? 'body-m' : 'body').setFlipX(readable);
    // El centro del dibujo queda en x (el punto de apoyo puede no estar en el medio).
    const centerLocal = (this.art.body.w / 2 - this.pivotX) * this.scale;
    this.container.setPosition(x - centerLocal * (mirror ? -1 : 1), baseY);
    this.container.setDepth(baseY);
  }

  /** Elige una historia de los ocupantes para esta pasada. */
  startBehavior(rnd: () => number = Math.random): void {
    const list = this.model.behaviors ?? [];
    if (!list.length || !this.occupant) return;
    const b = list[Math.floor(rnd() * list.length)];
    this.behavior = { b, step: 0, wait: 0.3 + rnd() * 1.6 };
  }

  setTint(tint: number): void {
    this.body.setTint(tint);
    this.occupant?.setTint(tint);
    this.wheels.forEach((w) => {
      w.img.setTint(tint);
      w.ghost.setTint(tint);
    });
  }

  /** Ruedas quietas (aunque el auto "se mueva" en un efecto). */
  freezeWheels(frozen: boolean): void {
    this.frozenWheels = frozen;
  }

  update(dt: number, m: VehicleMotion, x: number, baseY: number): void {
    this.clock += dt;
    const t = TRAFFIC_TUNING;
    // Ruedas: giran según la distancia recorrida y su radio. Hacia adelante del dibujo.
    const sign = this.art.faces;
    for (const w of this.wheels) {
      if (this.frozenWheels) continue;
      const delta = wheelTurn(m.speed * dt, w.radius);
      // Muy rápido (el Mach 5), el ojo ya no ve cuánto gira: se limita el paso y se deja un rastro.
      const fast = delta > 0.55;
      const step = fast ? 0.55 + (delta % 0.35) : delta;
      w.angle += sign * step;
      w.img.setRotation(w.angle);
      w.ghost.setVisible(fast);
      if (fast) w.ghost.setRotation(w.angle - sign * 0.32);
    }

    // Traqueteo: una ondulación suave según lo recorrido (los viejos, un poco más) y, parados, un temblor de motor.
    const amp = this.model.old ? t.bob.oldAmplitude : t.bob.amplitude;
    let bob = amp * Math.sin((m.odometer / t.bob.wavelength) * Math.PI * 2 + this.phase) * Math.min(1, m.speed / 40);
    if (m.speed < 1 && this.model.old) bob += t.bob.idleShake * Math.sin(this.clock * 70 + this.phase);
    // Saltitos del jeep: cada tanto, un salto corto.
    if (this.bumpy) {
      this.hop.next -= dt;
      if (this.hop.next <= 0 && this.hop.t <= 0) {
        this.hop.t = 0.3;
        this.hop.height = 1.6 + Math.random() * 1.6;
        this.hop.next = 0.5 + Math.random() * 0.9;
      }
      if (this.hop.t > 0) {
        this.hop.t = Math.max(0, this.hop.t - dt);
        bob -= this.hop.height * Math.sin((1 - this.hop.t / 0.3) * Math.PI);
      }
    }

    // Inclinación: al frenar baja la trompa, al arrancar se sienta atrás (resorte amortiguado).
    const target = Phaser.Math.Clamp(-m.accel * t.pitch.perAccel, -t.pitch.max, t.pitch.max);
    this.pitchVel += (t.pitch.stiffness * (target - this.pitch) - t.pitch.damping * this.pitchVel) * dt;
    this.pitch += this.pitchVel * dt;

    const mirror = this.art.faces !== this.dir;
    const centerLocal = (this.art.body.w / 2 - this.pivotX) * this.scale;
    this.container.setPosition(x - centerLocal * (mirror ? -1 : 1), baseY + bob);
    this.container.setRotation(this.dir * this.pitch);

    this.updateOccupants(dt);
  }

  private updateOccupants(dt: number): void {
    const occ = this.occupant;
    const st = this.behavior;
    if (!occ || !st) return;
    if (st.wait > 0) {
      st.wait -= dt;
      occ.setVisible(false);
      return;
    }
    const frameDur = 1 / st.b.fps;
    const step = Math.floor(st.step);
    const index = st.b.frames[step];
    const over = this.art.overlays?.[index];
    if (over) {
      occ.setFrame(`o${index}`).setPosition(this.localX(over.x), this.localY(over.y)).setVisible(true);
    } else occ.setVisible(false);
    st.step += dt / frameDur;
    if (st.step >= st.b.frames.length) {
      // Pausa y otra vuelta (a veces con otra historia).
      st.step = 0;
      st.wait = 0.8 + Math.random() * 2.6;
      if (Math.random() < 0.4) this.startBehavior();
    }
  }

  setVisible(v: boolean): void {
    this.container.setVisible(v);
  }

  destroy(): void {
    this.container.destroy();
  }

  /** Una imagen del atlas del vehículo en coordenadas del dibujo (para efectos: la aparición del DeLorean). */
  addArtImage(frame: string, px: number, py: number): Phaser.GameObjects.Image {
    const img = this.scene.add.image(this.localX(px), this.localY(py), this.art.key, frame).setOrigin(0, 0).setScale(this.scale);
    this.container.add(img);
    return img;
  }

  /** Transparencia de la carrocería, las ruedas y los ocupantes. */
  setPartsAlpha(a: number): void {
    this.body.setAlpha(a);
    this.occupant?.setAlpha(a);
    this.wheels.forEach((w) => w.img.setAlpha(a));
  }

  /** Posición del mundo de un punto del dibujo (para el polvo y las marcas en la calle). */
  worldOf(px: number, py: number): { x: number; y: number } {
    const p = this.container.getWorldTransformMatrix().transformPoint(this.localX(px), this.localY(py));
    return { x: p.x, y: p.y };
  }

  /** Centro de cada rueda en el mundo. */
  wheelPositions(): { x: number; y: number }[] {
    return (this.art.wheels ?? []).map((w) => this.worldOf(w.x, w.y + w.r));
  }
}
