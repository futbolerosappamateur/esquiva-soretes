import Phaser from 'phaser';
import { atlasData } from '../assets/atlasData';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, LAYOUT, SCENES } from '../config/constants';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { ENVIRONMENTS } from '../data/environments';
import { TRAFFIC_MODEL_BY_ID, TRAFFIC_MODELS, VEHICLE_ART } from '../data/traffic';
import { CLAY_TREES, CLAY_LAMPS, URBAN_ART, URBAN_KEYS } from '../data/urban';
import { COIN_SPIN, FX_FRAMES, NPC_ANIM, TEX } from '../graphics/keys';
import { displayScaleOf, fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { addShadow } from '../graphics/shadow';
import { isTouchPrimary } from '../input/device';
import { InputController } from '../input/InputController';
import { TouchControls } from '../input/TouchControls';
import { cruiseAt } from '../moto/motoCourse';
import { MOTO_LEVEL, motoLevel, type MotoLevel } from '../moto/motoLevel';
import { MotoRun, type LiveHazard, type MotoEvent } from '../moto/MotoRun';
import { MOTO } from '../moto/motoTuning';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { addPanel } from '../ui/Panel';
import { addText } from '../ui/text';
import { groundPieces } from '../world/ground/groundMath';
import { HouseRow } from '../world/houses/HouseRow';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { loadVehicleArt } from '../world/traffic/TrafficSystem';
import { VehicleView } from '../world/traffic/VehicleView';

const ART = { rider: 'moto-repartidor', things: 'moto-cosas', road: 'moto-avenida' } as const;
/** La cámara baja: se ve menos casa y mucha más calle. */
const LOOK_DOWN = 20;
/** La vereda es angosta: dónde termina, y dónde empieza la calle. */
const KERB = 150;
const ROAD_TOP = 156;
const PERIOD = 320;
const RIDER = 0.86;
/** Los ejes de las ruedas en el dibujo (scripts/moto/repartidor.mjs), desde el piso y el centro. */
const WHEELS = [{ x: -19, y: 9 }, { x: 21, y: 9 }];
const CROSS_CARS = ['car-red-front', 'taxi-front', 'car-blue-front', 'bus-front', 'car-green-front'];
const POOPS = ['sorete-rulo', 'sorete-trio', 'sorete-monton', 'sorete-bollo'];
const HUD = { scrollFactor: 0, depth: DEPTH.overlay };

const T = {
  title: 'ENTREGA ESPECIAL',
  how: 'LLEVÁ LAS PIZZAS ANTES DE QUE SE ENFRÍEN',
  keys: 'ARRIBA Y ABAJO: CAMBIÁS DE CARRIL · ESPACIO: SALTÁS\nDERECHA: ACELERÁS · IZQUIERDA: FRENÁS',
  touch: 'IZQUIERDA DE LA PANTALLA: MANEJÁS · DERECHA: SALTÁS',
  go: '¡DALE!',
  won: '¡LLEGÓ CALENTITA!',
  lost: 'SE ENFRIÓ EL PEDIDO',
  againTouch: 'TOCÁ LA PANTALLA: OTRA VUELTA',
  again: 'ENTER O TOCÁ LA PANTALLA: OTRA VUELTA · ESC: MENÚ',
  paused: 'PAUSA',
  resumeTouch: 'TOCÁ LA PANTALLA: SEGUIR',
  resume: 'P O TOCÁ LA PANTALLA: SEGUIR · ESC: MENÚ',
};
const OUCH = ['¡LA PUCHA!', '¡AY, MI PIZZA!', '¡UH, QUÉ GOLPE!', '¡ME COMÍ EL PISO!'];
const NEAR = ['¡FINITO!', '¡PERMISO!', '¡POR UN PELITO!'];
const STEP = 1 / 120;

interface Cull {
  obj: Phaser.GameObjects.Image;
  x0: number;
  x1: number;
}

interface HazardView {
  h: LiveHazard;
  /** Todo lo que lo dibuja, y cómo se mueve con él. */
  place: (dt: number) => void;
  objs: { setVisible(v: boolean): unknown; destroy(): void }[];
}

/**
 * Prueba del nivel de la moto (?prueba=moto, en desarrollo o con ?debug): una
 * entrega contra reloj por Palermo. La mecánica está en src/moto; acá sólo se
 * dibuja y suena. No toca la campaña, las monedas ni los puntajes.
 */
export class MotoScene extends Phaser.Scene {
  private level!: MotoLevel;
  private run!: MotoRun;
  private controls!: InputController;
  private sky: ClaySky | null = null;
  private houses!: HouseRow;
  private culls: Cull[] = [];
  private views: HazardView[] = [];
  private road: Phaser.GameObjects.Image[] = [];
  private moto!: Phaser.GameObjects.Container;
  private body!: Phaser.GameObjects.Image;
  private spokes: Phaser.GameObjects.Image[] = [];
  private shadow!: Phaser.GameObjects.Image;
  private pilot!: Phaser.GameObjects.Image;
  private bikeTurn = 0;
  private state: 'intro' | 'ride' | 'paused' | 'end' = 'intro';
  private clock = 0;
  private rest = 0;
  private jumpAsked = false;
  private camX = 0;
  private dust = 0;
  private heatBar!: Phaser.GameObjects.Graphics;
  private slice!: Phaser.GameObjects.Image;
  private seconds!: Phaser.GameObjects.BitmapText;
  private coins!: Phaser.GameObjects.BitmapText;
  private speedText!: Phaser.GameObjects.BitmapText;
  private signs: Phaser.GameObjects.Image[] = [];
  private pauseBox: Phaser.GameObjects.GameObject[] = [];
  private client!: Phaser.GameObjects.Sprite;

  constructor() {
    super(SCENES.MOTO);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/moto/${name}@${scale}.${ext}`;
    if (!this.textures.exists(ART.rider)) {
      this.load.atlas(ART.rider, url('repartidor'), atlasData(url('repartidor', 'json')));
      this.load.atlas(ART.things, url('cosas'), atlasData(url('cosas', 'json')));
      this.load.image(ART.road, url('avenida'));
    }
    loadAnimalArt(this, ['perra-negra', 'perro-grande']);
    loadVehicleArt(this, CARS);
  }

  create(): void {
    this.textures.get(ART.road).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of Object.values(ART)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { culls: [], views: [], road: [], spokes: [], signs: [], pauseBox: [], state: 'intro', clock: 0, rest: 0, jumpAsked: false, camX: -MOTO.screenX, bikeTurn: 0 });
    this.level = motoLevel();
    this.run = new MotoRun(this.level.course);
    this.controls = new InputController(this);
    // Los controles táctiles se pensaron para una escena que no se mueve: acá van pegados a la pantalla.
    const before = this.children.length;
    const touch = new TouchControls(this);
    for (const o of this.children.list.slice(before) as (Phaser.GameObjects.Image | Phaser.GameObjects.Graphics)[]) o.setScrollFactor(0).setDepth(DEPTH.overlay + o.depth / 100);
    touch.setShown(isTouchPrimary());
    this.cameras.main.setBackgroundColor('#8fd0f2');

    this.createStreet();
    this.createHazards();
    this.createMoto();
    this.createHud();
    this.createIntro();
    this.input.on('pointerdown', () => this.confirm());
    this.input.keyboard?.on('keydown-ENTER', () => this.confirm());
    this.input.keyboard?.on('keydown-ESC', () => this.state !== 'ride' && this.scene.start(SCENES.MENU));
    audio.playMusic(barrioMusicKey(MOTO_LEVEL.barrioId));
    const away = () => this.pause();
    this.game.events.on(Phaser.Core.Events.BLUR, away);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.BLUR, away);
      audio.setDucked(false);
    });
    this.draw(0);
  }

  // ---------------------------------------------------------------- la calle

  private track(obj: Phaser.GameObjects.Image, x0: number, x1: number): Cull {
    const cull = { obj, x0, x1 };
    this.culls.push(cull);
    return cull;
  }

  private createStreet(): void {
    const { door, corners } = this.level;
    const end = door + 900;
    this.sky = addClaySky(this, ENVIRONMENTS.day);
    this.houses = new HouseRow(this, this.level.houses, { night: false, tint: 0xffffff, track: (img, x0, x1) => this.track(img, x0, x1), ahead: 3200 });

    // La vereda, angosta: el borde de arriba y el cordón del mismo dibujo, pegados.
    const walk = displayScaleOf(this.textures.get(TEX.claySidewalk));
    const spans: { x0: number; x1: number; anchor: number }[] = [];
    let from = -PERIOD;
    for (const c of corners) {
      spans.push({ x0: from, x1: c.x0, anchor: c.x0 });
      from = c.x1;
    }
    spans.push({ x0: from, x1: end, anchor: from });
    for (const span of spans) {
      for (const { x, from: a, to: b } of groundPieces(span)) {
        const strip = (y: number, top: number, height: number, depth: number) => {
          const img = this.add.image(x, y - top, TEX.claySidewalk).setOrigin(0).setScale(walk).setDepth(depth);
          img.setCrop(a / walk, top / walk, (b - a) / walk, height / walk);
          this.track(img, x + a, x + b);
        };
        strip(LAYOUT.sidewalkTop, 0, KERB - LAYOUT.sidewalkTop, DEPTH.ground);
        strip(KERB, LAYOUT.curbTop - LAYOUT.sidewalkTop, ROAD_TOP - KERB, DEPTH.ground);
      }
    }
    // Las bocacalles: de lo que se ve a lo lejos hasta la avenida.
    for (const c of corners) {
      const img = fitToTexture(this.add.image(c.x0, 0, TEX.crossingRoad)).setOrigin(0).setDepth(DEPTH.groundOverlay + 1);
      const s = displayScaleOf(img.texture);
      img.setY(LAYOUT.streetTop - img.displayHeight);
      img.setCrop(0, 0, img.width, (ROAD_TOP - img.y) / s);
      this.track(img, c.x0, c.x0 + img.displayWidth);
    }
    // La avenida se va corriendo con la cámara: con tres pedazos alcanza.
    this.road = [0, 1, 2].map(() => fitToTexture(this.add.image(0, ROAD_TOP - 1, ART.road)).setOrigin(0).setDepth(DEPTH.ground - 1));

    // Árboles y faroles junto al cordón.
    const free = (x: number) => corners.every((c) => x < c.x0 - 26 || x > c.x1 + 26) && Math.abs(x - door) > 90;
    for (let i = 0, x = 60; x < end; i++, x += 172 + ((i * 53) % 70)) {
      if (!free(x)) continue;
      const art = URBAN_ART[i % 3 === 2 ? CLAY_LAMPS[i % CLAY_LAMPS.length] : CLAY_TREES[(i * 7) % CLAY_TREES.length]];
      const img = this.add.image(x, KERB - 1, URBAN_KEYS.urbanos, art.frame).setOrigin(art.foot.x / art.w, art.foot.y / art.h).setScale(0.86 / art.ppu).setDepth(KERB);
      this.track(img, x - art.w / art.ppu, x + art.w / art.ppu);
    }

    // El que espera las pizzas.
    this.client = fitToTexture(this.add.sprite(door + 34, 143, TEX.npc('portero'), 'idle')).setDepth(146).setFlipX(true);
    const arrow = this.thing('flecha', door + 34, 66).setDepth(DEPTH.effects);
    this.tweens.add({ targets: arrow, y: 73, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.culls.sort((a, b) => a.x0 - b.x0);
  }

  private thing(frame: string, x: number, y: number): Phaser.GameObjects.Image {
    return fitToTexture(this.add.image(x, y, ART.things, frame));
  }

  // ---------------------------------------------------------------- lo que hay en el camino

  private createHazards(): void {
    this.views = this.run.hazards.map((h) => this.viewOf(h));
  }

  private viewOf(h: LiveHazard): HazardView {
    const still = (...objs: Phaser.GameObjects.Image[]): HazardView => ({ h, objs, place: () => undefined });
    switch (h.kind) {
      case 'bache':
        return still(this.thing(`bache${h.look % 2}`, h.x, h.y).setDepth(DEPTH.groundDecal));
      case 'zanja':
        return still(this.thing('zanja', h.x, GAME_HEIGHT + LOOK_DOWN).setOrigin(0.5, 1).setDepth(DEPTH.groundDecal - 1));
      case 'lomo':
        return still(this.thing('lomo', h.x, ROAD_TOP).setOrigin(0.5, 0).setDepth(DEPTH.groundDecal - 2));
      case 'rampa':
        return still(this.thing('rampa', h.x, h.y + 11).setOrigin(0.5, 1).setDepth(h.y - 12));
      case 'cono':
        return still(addShadow(this, h.x, h.y + 1, 0.8), this.thing('cono', h.x, h.y + 2).setOrigin(0.5, 1).setDepth(h.y));
      case 'sorete': {
        const art = URBAN_ART[POOPS[h.look % POOPS.length]];
        return still(this.add.image(h.x, h.y + 4, URBAN_KEYS.urbanos, art.frame).setOrigin(0.5, 1).setScale(1 / art.ppu).setDepth(h.y));
      }
      case 'moneda': {
        const coin = fitToTexture(this.add.sprite(h.x, h.y - 9, TEX.coin)).setDepth(h.y).play({ key: COIN_SPIN.key, startFrame: h.look % 4 });
        return still(addShadow(this, h.x, h.y, 0.45), coin);
      }
      case 'fuego': {
        const flame = this.thing('fuego', h.x, h.y - 13).setDepth(h.y);
        return { h, objs: [flame], place: () => flame.setY(h.y - 13 + 2.4 * Math.sin(this.clock * 6)) };
      }
      case 'perro': {
        const art = ANIMAL_ART[h.look % 2 ? 'perra-negra' : 'perro-grande'];
        const anim = art.anims.correr ?? art.anims.caminar;
        const dog = this.add.image(h.x, h.y, art.key, anim.frames[0]).setOrigin(art.anchor.x / art.canvas.w, art.anchor.y / art.canvas.h).setScale(1 / ANIMAL_PPU);
        return {
          h,
          objs: [dog],
          place: () => {
            const i = h.awake && !h.done ? Math.floor(this.clock * anim.fps) % anim.frames.length : 0;
            dog.setPosition(h.x, h.y + 3).setDepth(h.y).setFrame(anim.frames[i]);
          },
        };
      }
      case 'cruce': {
        const car = fitToTexture(this.add.image(h.x, h.y, TEX.clayCross, CROSS_CARS[h.look % CROSS_CARS.length])).setOrigin(0.5, 1);
        return { h, objs: [car], place: () => car.setPosition(h.x, h.y + 14).setDepth(Math.max(DEPTH.groundOverlay + 2, h.y)).setVisible(h.awake && h.y < 360) };
      }
      case 'auto':
      case 'doble': {
        const id = CARS[h.look % CARS.length];
        const view = new VehicleView(this, VEHICLE_ART[id], TRAFFIC_MODEL_BY_ID[id]);
        const shadow = addShadow(this, h.x, h.y + 2, 5, 1.6);
        view.place(h.x, h.y + 5, 1);
        view.startBehavior();
        const objs: HazardView['objs'] = [view, shadow];
        if (h.kind === 'doble') objs.push(this.thing('baliza', h.x - 60, h.y + 5).setOrigin(0.5, 1).setDepth(h.y));
        let odometer = 0;
        return {
          h,
          objs,
          place: (dt) => {
            const speed = h.awake ? h.vx : 0;
            odometer += speed * dt;
            view.update(dt, { speed, accel: 0, odometer, stopped: speed ? 0 : 1 }, h.x, h.y + 5);
            shadow.setX(h.x);
          },
        };
      }
    }
  }

  // ---------------------------------------------------------------- la moto

  private createMoto(): void {
    this.shadow = addShadow(this, 0, 0, 3.4, 1.3);
    this.body = this.rider('anda0');
    this.spokes = WHEELS.map(({ x, y }) => fitToTexture(this.add.image(x, -y, ART.rider, 'rayos')));
    this.moto = this.add.container(0, 0, [this.body, ...this.spokes]).setScale(RIDER);
    this.pilot = this.rider('sentado').setScale(displayScaleOf(this.textures.get(ART.rider)) * RIDER).setVisible(false);
  }

  /** Un cuadro del repartidor, apoyado en el piso (el dibujo deja 2 u abajo). */
  private rider(frame: string): Phaser.GameObjects.Image {
    return fitToTexture(this.add.image(0, 0, ART.rider, frame)).setOrigin(0.5, this.footOf(frame));
  }

  private footOf(frame: string): number {
    const f = this.textures.getFrame(ART.rider, frame);
    const s = displayScaleOf(f.texture);
    return 1 - 2 / (f.realHeight * s);
  }

  private pose(frame: string): void {
    if (this.body.frame.name !== frame) this.body.setFrame(frame, true, false).setOrigin(0.5, this.footOf(frame));
  }

  // ---------------------------------------------------------------- carteles

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.5).fillRoundedRect(118, 4, 244, 26, 5).fillRoundedRect(4, 4, 56, 26, 5).fillRoundedRect(382, 4, 66, 26, 5);
    this.heatBar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.slice = this.thing('porcion', 132, 17).setScrollFactor(0).setDepth(DEPTH.overlay + 1);
    this.slice.setScale(this.slice.scale * 0.8);
    this.seconds = addText(this, 356, 17, '', { ...HUD, origin: [1, 0.5], color: 0xffffff });
    this.coins = addText(this, 30, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    fitToTexture(this.add.image(18, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.speedText = addText(this, GAME_WIDTH - 40, 17, '', { ...HUD, origin: [1, 0.5], color: 0x8fd8ff });
    this.signs = [0, 1, 2, 3].map(() => this.thing('aviso-cuidado', 0, 0).setScrollFactor(0).setDepth(DEPTH.overlay - 2).setVisible(false));
  }

  private createIntro(): void {
    const y = 104;
    const box = [
      addPanel(this, GAME_WIDTH / 2, y, 372, 104, DEPTH.overlay + 2).setScrollFactor(0),
      addText(this, GAME_WIDTH / 2, y - 34, T.title, { ...HUD, depth: DEPTH.overlay + 3, scale: 2, origin: 0.5, color: 0xffd23f }),
      addText(this, GAME_WIDTH / 2, y - 11, T.how, { ...HUD, depth: DEPTH.overlay + 3, origin: 0.5 }),
      addText(this, GAME_WIDTH / 2, y + 17, isTouchPrimary() ? T.touch : T.keys, { ...HUD, depth: DEPTH.overlay + 3, origin: 0.5, align: 'center', maxWidth: 336, color: 0xb9a6cc }),
    ];
    const count = (n: number) => {
      if (n === 0) {
        box.forEach((o) => o.destroy());
        this.shout(T.go, 0x6fe07a, 3);
        audio.play('start');
        this.controls.reset();
        this.state = 'ride';
        return;
      }
      if (n <= 3) {
        const t = addText(this, GAME_WIDTH / 2, 190, String(n), { ...HUD, scale: 3, origin: 0.5, color: 0xffffff });
        this.tweens.add({ targets: t, alpha: 0, y: 180, duration: 600, onComplete: () => t.destroy() });
        audio.play('click');
      }
      this.time.delayedCall(650, () => count(n - 1));
    };
    count(6);
  }

  private shout(text: string, color = 0xffffff, scale = 2): void {
    const t = addText(this, GAME_WIDTH / 2, 76, text, { ...HUD, scale, origin: 0.5, color });
    this.tweens.add({ targets: t, y: 60, alpha: 0, delay: 550, duration: 450, onComplete: () => t.destroy() });
  }

  private pause(): void {
    if (this.state !== 'ride') return;
    this.state = 'paused';
    audio.play('pause');
    audio.setDucked(true);
    this.tweens.pauseAll();
    this.pauseBox = [
      addPanel(this, GAME_WIDTH / 2, 130, 330, 70, DEPTH.overlay + 2).setScrollFactor(0),
      addText(this, GAME_WIDTH / 2, 118, T.paused, { ...HUD, depth: DEPTH.overlay + 3, scale: 2, origin: 0.5, color: 0xffd23f }),
      addText(this, GAME_WIDTH / 2, 144, isTouchPrimary() ? T.resumeTouch : T.resume, { ...HUD, depth: DEPTH.overlay + 3, origin: 0.5 }),
    ];
  }

  /** ENTER o tocar: seguir después de la pausa, u otra vuelta al terminar. */
  private confirm(): void {
    if (this.state === 'paused') {
      this.pauseBox.forEach((o) => o.destroy());
      this.tweens.resumeAll();
      audio.setDucked(false);
      this.controls.reset();
      this.state = 'ride';
    } else if (this.state === 'end' && this.clock > 1.6) this.scene.restart();
  }

  // ---------------------------------------------------------------- jugar

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.controls.update(dt);
    const pause = this.controls.consumePause();
    if (this.state === 'paused') {
      if (pause) this.confirm();
      return;
    }
    if (pause && this.state === 'ride') return this.pause();
    this.clock += dt;
    if (this.state === 'ride') {
      this.jumpAsked ||= this.controls.consumeJump();
      this.rest += dt;
      while (this.rest >= STEP && this.state === 'ride') {
        this.rest -= STEP;
        for (const e of this.run.step(STEP, { x: this.controls.moveX, y: this.controls.moveY, jump: this.jumpAsked })) this.react(e);
        this.jumpAsked = false;
      }
    }
    this.draw(dt);
  }

  private react(e: MotoEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'jump':
        audio.play('jump');
        break;
      case 'ramp':
        audio.play('doubleJump');
        this.shout('¡A VOLAR!', 0xffe14d);
        break;
      case 'land':
        audio.play('land');
        for (let i = 0; i < 5; i++) this.puff(run.x - 16 + i * 8, run.y + 2, -30 + i * 15);
        break;
      case 'slip':
        audio.play('splat');
        this.shout('¡PATINASTE EN UN SORETE!', 0xe8b98a);
        break;
      case 'bump':
        audio.play('land');
        this.cameras.main.shake(140, 0.006);
        break;
      case 'near':
        audio.play('closeCall');
        this.shout(Phaser.Utils.Array.GetRandom(NEAR), 0x8fd8ff);
        break;
      case 'pickup':
        audio.play(e.hazard.kind === 'moneda' ? 'coin' : 'bonus', run.coins % 8);
        if (e.hazard.kind === 'fuego') this.shout(`¡CALORCITO! +${MOTO.heat.flame} s`, 0xff9a3c);
        this.viewFor(e.hazard)?.objs.forEach((o) => o.setVisible(false));
        break;
      case 'crash':
        this.crash(e.by === 'perro');
        break;
      case 'up':
        audio.play('checkpoint');
        this.pilot.setVisible(false);
        this.bikeTurn = 0;
        this.moto.setScale(RIDER);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'cold':
        this.finish(false);
        break;
    }
  }

  private viewFor(h: LiveHazard): HazardView | undefined {
    return this.views.find((v) => v.h === h);
  }

  private crash(dog: boolean): void {
    const { run } = this;
    audio.play('lifeLost');
    if (dog) audio.play('yap');
    this.cameras.main.shake(220, 0.012);
    this.shout(Phaser.Utils.Array.GetRandom(OUCH), 0xff5a4a);
    for (let i = 0; i < 6; i++) {
      const star = this.thing('estrella', run.x + 10, run.y - 26).setDepth(DEPTH.effects);
      const a = (i / 6) * Math.PI * 2;
      this.tweens.add({ targets: star, x: star.x + Math.cos(a) * 46, y: star.y + Math.sin(a) * 30, angle: 200, alpha: 0, duration: 620, ease: 'Quad.out', onComplete: () => star.destroy() });
    }
    // El pibe sale volando y cae sentado; la moto queda tirada.
    const { pilot } = this;
    pilot.setFrame('vuela', true, false).setOrigin(0.5, 0.6).setVisible(true).setAngle(0).setDepth(run.y + 1);
    const from = { x: run.x + 6, y: run.y - 34 };
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 460,
      onUpdate: (tw) => {
        const t = tw.getValue() ?? 0;
        pilot.setPosition(from.x + 62 * t, from.y + 24 * t - 34 * Math.sin(Math.PI * t)).setAngle(50 * t);
      },
      onComplete: () => {
        if (!pilot.visible) return;
        pilot.setFrame('sentado', true, false).setOrigin(0.45, this.footOf('sentado')).setAngle(0).setPosition(from.x + 62, run.y + 2);
        for (let i = 0; i < 4; i++) this.puff(pilot.x - 12 + i * 8, run.y + 2, -30 + i * 20);
      },
    });
    this.tweens.addCounter({ from: 0, to: 1, duration: 420, onUpdate: (tw) => (this.bikeTurn = tw.getValue() ?? 0) });
  }

  private finish(won: boolean): void {
    this.state = 'end';
    this.clock = 0;
    this.signs.forEach((s) => s.setVisible(false));
    const { run } = this;
    if (won) {
      audio.play('victory');
      const { door } = this.level;
      // Frena en la puerta, se baja y entrega.
      this.tweens.add({ targets: run, x: door - 26, y: MOTO.road.minY, speed: 0, z: 0, duration: 620, ease: 'Quad.out' });
      this.time.delayedCall(640, () => {
        this.pose('sola');
        this.pilot.setFrame('entrega0', true, false).setOrigin(0.46, this.footOf('entrega0')).setAngle(0).setPosition(door + 2, 146).setDepth(147).setVisible(true);
        this.client.play(NPC_ANIM.wave('portero'));
        this.time.addEvent({ delay: 260, repeat: 9, callback: () => this.pilot.setFrame(this.pilot.frame.name === 'entrega0' ? 'entrega1' : 'entrega0', true, false) });
        for (let i = 0; i < 40; i++) {
          const bit = fitToTexture(this.add.image(door - 90 + Math.random() * 220, 10 + Math.random() * 40, TEX.fx, FX_FRAMES.confetti)).setTint([0xff5a4a, 0xffd23f, 0x6fe07a, 0x5fc3e0, 0xf08fb0][i % 5]).setDepth(DEPTH.effects);
          this.tweens.add({ targets: bit, y: 200 + Math.random() * 70, angle: 500, duration: 1400 + Math.random() * 1200, onComplete: () => bit.destroy() });
        }
      });
    } else audio.play('gameOver');
    this.time.delayedCall(won ? 1500 : 500, () => this.showResult(won));
  }

  private showResult(won: boolean): void {
    const { run } = this;
    const [cx, cy] = [GAME_WIDTH / 2, 196];
    const top = { ...HUD, depth: DEPTH.overlay + 3, origin: 0.5 as const };
    addPanel(this, cx, cy, 360, 118, DEPTH.overlay + 2).setScrollFactor(0);
    addText(this, cx, cy - 40, won ? T.won : T.lost, { ...top, scale: 2, color: won ? 0x6fe07a : 0x8fd8ff });
    for (let i = 0; i < 3; i++) {
      const star = this.thing('estrella', cx - 34 + i * 34, cy - 12).setScrollFactor(0).setDepth(DEPTH.overlay + 3);
      const size = star.scale * 2.2;
      const has = i < run.stars;
      star.setScale(size);
      if (!has) star.setTintFill(0x4a3657);
      else {
        star.setScale(0);
        this.tweens.add({ targets: star, scale: size, delay: 250 * i, duration: 300, ease: 'Back.out', onStart: () => audio.play('star', i) });
      }
    }
    const left = Math.round(run.progress * 100);
    addText(this, cx, cy + 16, won ? `TIEMPO ${run.time.toFixed(1)} s · LE SOBRARON ${run.heat.toFixed(1)} s · GOLPES ${run.falls} · MONEDAS ${run.coins}` : `HICISTE EL ${left} % DEL CAMINO · GOLPES ${run.falls} · MONEDAS ${run.coins}`, top);
    addText(this, cx, cy + 38, isTouchPrimary() ? T.againTouch : T.again, { ...top, color: 0xb9a6cc });
  }

  // ---------------------------------------------------------------- dibujar

  private puff(x: number, y: number, vx: number): void {
    const p = fitToTexture(this.add.image(x, y, TEX.fx, FX_FRAMES.dust)).setDepth(y + 1).setAlpha(0.7);
    this.tweens.add({ targets: p, x: x + vx, y: y - 8, alpha: 0, scale: p.scale * 1.6, duration: 380, onComplete: () => p.destroy() });
  }

  private draw(dt: number): void {
    const { run } = this;
    // Más rápido, la moto se va un poco para adelante en la pantalla.
    const lead = MOTO.screenX + (this.state === 'end' && run.phase === 'won' ? 90 : 26 * (run.speed / cruiseAt(1) - 0.7));
    this.camX += (run.x - lead - this.camX) * (dt === 0 ? 1 : Math.min(1, dt * 9));
    // Nunca se atrasa ni se adelanta tanto como para sacarla de la vista.
    this.camX = Phaser.Math.Clamp(this.camX, run.x - 230, run.x - 60);
    this.cameras.main.setScroll(this.camX, LOOK_DOWN);
    const x0 = this.camX;
    for (const c of this.culls) c.obj.setVisible(c.x1 > x0 - 40 && c.x0 < x0 + GAME_WIDTH + 40);
    this.houses.update(x0);
    this.sky?.update(dt, x0);
    const first = Math.floor(x0 / PERIOD);
    this.road.forEach((r, i) => r.setX((first + i) * PERIOD));

    this.views = this.views.filter((v) => {
      const near = v.h.x > x0 - 170 && v.h.x < x0 + GAME_WIDTH + 170;
      if (v.h.x < x0 - 170) {
        v.objs.forEach((o) => o.destroy());
        return false;
      }
      const taken = v.h.done && (v.h.kind === 'moneda' || v.h.kind === 'fuego');
      v.objs.forEach((o) => o.setVisible(near && !taken));
      if (near) v.place(dt);
      return true;
    });

    this.drawMoto(dt);
    this.drawHud();
  }

  private drawMoto(dt: number): void {
    const { run, moto, body } = this;
    const rolling = run.phase === 'ride' && this.state === 'ride';
    const rumble = rolling && !run.airborne ? 0.35 * Math.sin(run.x / 7) : 0;
    moto.setPosition(run.x, run.y + 3 - run.z + rumble).setDepth(run.y);
    this.shadow.setPosition(run.x, run.y + 3).setAlpha(0.34 * (1 - run.z / 130));
    for (const s of this.spokes) s.rotation += (run.speed * dt) / 9;
    if (run.phase === 'down') {
      this.pose('sola');
      // Pega un salto de trompa y queda tirada de costado, casi chata contra el piso.
      const t = this.bikeTurn;
      moto.setRotation(0.5 * Math.sin(Math.PI * t) + 0.1 * t).setScale(RIDER, RIDER * (1 - 0.45 * t));
      moto.y -= 14 * Math.sin(Math.PI * t);
      return;
    }
    if (this.state === 'end') {
      if (run.phase === 'won') moto.setRotation(0);
      return;
    }
    const gas = this.controls.moveX;
    this.pose(run.airborne ? 'salta' : run.slip > 0 ? 'patina' : gas > 0.3 ? 'acelera' : gas < -0.3 ? 'frena' : Math.floor(run.x / 46) % 2 ? 'anda1' : 'anda0');
    const wobble = run.slip > 0 ? 0.2 * Math.sin(this.clock * 24) * Math.min(1, run.slip * 2) : 0;
    const tilt = run.airborne ? Phaser.Math.Clamp(-run.vz / 1100, -0.3, 0.2) : (run.vy / MOTO.steer) * 0.07 - (gas > 0.3 ? 0.05 : 0);
    moto.rotation += (tilt + wobble - moto.rotation) * Math.min(1, dt * 14);
    // Recién levantado, titila: todavía no puede chocar.
    body.setAlpha(run.safe > 0 && Math.floor(this.clock * 12) % 2 ? 0.45 : 1);
    this.dust -= dt;
    if (rolling && !run.airborne && this.dust <= 0) {
      this.dust = run.slip > 0 ? 0.05 : 0.16;
      this.puff(run.x - 24, run.y + 2, -14);
    }
  }

  private drawHud(): void {
    const { run } = this;
    const k = run.heat / MOTO.heat.total;
    const g = this.heatBar.clear();
    const [x, y, w] = [146, 12, 168];
    g.fillStyle(0x2f2140, 1).fillRoundedRect(x, y, w, 10, 4);
    const low = run.heat < 12 && Math.floor(this.clock * 5) % 2 === 0;
    if (k > 0.03) g.fillStyle(low ? 0xffffff : k > 0.5 ? 0xff7a2e : k > 0.22 ? 0xffc23f : 0x6fb8f0, 1).fillRoundedRect(x, y, w * k, 10, 4);
    this.seconds.setText(String(Math.ceil(run.heat)));
    this.coins.setText(String(run.coins));
    this.speedText.setText(`${Math.round(run.speed * 0.2)} KM/H`);
    // Cuánto falta para la puerta.
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(140, GAME_HEIGHT - 9, 200, 5, 2);
    g.fillStyle(0xffd23f, 1).fillRoundedRect(140, GAME_HEIGHT - 9, Math.max(4, 200 * run.progress), 5, 2);

    // Los carteles: lo grande que está por entrar en la pantalla, a su altura.
    let n = 0;
    if (this.state === 'ride') {
      const edge = this.camX + GAME_WIDTH;
      for (const { h } of this.views) {
        if (n === this.signs.length) break;
        const sign = h.kind === 'zanja' ? 'aviso-salto' : h.kind === 'cruce' || h.kind === 'doble' || h.kind === 'auto' ? 'aviso-auto' : h.kind === 'perro' ? 'aviso-cuidado' : null;
        const front = h.x - h.rx;
        if (!sign || front < edge || front > edge + (run.speed - h.vx) * MOTO.warn) continue;
        const wide = h.ry > 100 || h.kind === 'cruce';
        const s = this.signs[n++].setFrame(sign).setVisible(Math.floor(this.clock * 7) % 3 !== 0);
        s.setPosition(GAME_WIDTH - 20, (wide ? 224 : Math.max(MOTO.road.minY, h.y)) - LOOK_DOWN - 8);
      }
    }
    for (; n < this.signs.length; n++) this.signs[n].setVisible(false);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): MotoRun {
    return this.run;
  }
}

/** Los autos de la calle: unos pocos, los de siempre (los de los acontecimientos especiales, no). */
const CARS = TRAFFIC_MODELS.filter((m) => m.weight > 0 && VEHICLE_ART[m.id] && m.kind !== 'camioneta').slice(0, 8).map((m) => m.id);
