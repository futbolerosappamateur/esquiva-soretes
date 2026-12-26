import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { CARRERA } from '../carrera/carreraTuning';
import { CarreraRun, type CarreraEvent, type Rival } from '../carrera/CarreraRun';
import { curveAt, type Decor, type Thing } from '../carrera/pista';
import { suelo, Tramo, Vista, VISTA } from '../carrera/vista';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { ENVIRONMENTS } from '../data/environments';
import { CLAY_TREES, URBAN_ART, URBAN_KEYS } from '../data/urban';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { displayScaleOf, fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { addShadow } from '../graphics/shadow';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';
import { EspecialScene, HUD } from './EspecialScene';

const ART = { cars: 'carrera-autos', things: 'carrera-cosas', road: 'carrera-pista', grass: 'carrera-pasto', far: 'carrera-horizonte' } as const;
/** Dónde apoya el auto en su dibujo (scripts/carrera/generar-carrera.mjs). */
const FOOT = 1 - 16 / 66;
const FAR_W = 640;
const COLORS = ['celeste', 'verde', 'naranja', 'violeta', 'amarillo', 'celeste', 'verde'];
const POOPS = ['sorete-rulo', 'sorete-trio', 'sorete-monton', 'sorete-bollo'];
const DOG = 'perro-grande';
const dogRun = () => ANIMAL_ART[DOG].anims.correr ?? Object.values(ANIMAL_ART[DOG].anims)[0];

const T = {
  title: 'LA CARRERA',
  how: 'TRES VUELTAS CONTRA SIETE: HAY QUE LLEGAR AL PODIO',
  keys: 'IZQUIERDA Y DERECHA: DOBLÁS · ABAJO: FRENÁS\nPEGATE ATRÁS DE OTRO AUTO PARA CARGAR EL TURBO · ESPACIO: TURBO',
  touch: 'IZQUIERDA DE LA PANTALLA: DOBLÁS · DERECHA: TURBO\nPEGATE ATRÁS DE OTRO AUTO PARA CARGARLO',
  won: ['', '¡GANASTE LA CARRERA!', '¡SEGUNDO PUESTO!', '¡AL PODIO!'],
  lost: 'TE QUEDASTE SIN PODIO',
};

/** Algo parado en la pista: su dibujo, su tamaño a escala 1 y cuánto flota. */
interface Item {
  img: Phaser.GameObjects.Image;
  base: number;
  z: number;
  up: number;
}

/**
 * El nivel especial de Villa Lugano: una carrera de autos vista desde atrás
 * (suelta, con ?prueba=carrera, en desarrollo o con ?debug). La mecánica está
 * en src/carrera; acá sólo se dibuja y suena.
 */
export class CarreraScene extends EspecialScene {
  private run!: CarreraRun;
  private vista!: Vista;
  private sky: ClaySky | null = null;
  private skyX = 0;
  private far: Phaser.GameObjects.Image[] = [];
  private tramos: Tramo[] = [];
  private decor: (Item & { d: Decor })[] = [];
  private things: (Item & { t: Thing })[] = [];
  private rivals: { r: Rival; img: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Image }[] = [];
  private car!: Phaser.GameObjects.Image;
  private carShadow!: Phaser.GameObjects.Image;
  private flames: Phaser.GameObjects.Image[] = [];
  private lines!: Phaser.GameObjects.Graphics;
  private semaforo!: Phaser.GameObjects.Image;
  private bar!: Phaser.GameObjects.Graphics;
  private bolt!: Phaser.GameObjects.Image;
  private placeText!: Phaser.GameObjects.BitmapText;
  private lapText!: Phaser.GameObjects.BitmapText;
  private coins!: Phaser.GameObjects.BitmapText;
  private speedText!: Phaser.GameObjects.BitmapText;
  private smoke = 0;
  private hop = 0;

  constructor() {
    super(SCENES.CARRERA);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/carrera/${name}@${scale}.${ext}`;
    if (!this.textures.exists(ART.cars)) {
      this.load.atlas(ART.cars, url('autos'), atlasData(url('autos', 'json')));
      this.load.atlas(ART.things, url('cosas'), atlasData(url('cosas', 'json')));
      this.load.image(ART.road, url('pista'));
      this.load.image(ART.grass, url('pasto'));
      this.load.image(ART.far, url('horizonte'));
    }
    loadAnimalArt(this, [DOG]);
    queueArt(this, 'people', 'level');
    queueUrbanAtlas(this, 'urbanos');
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, 'people', 'level');
    this.textures.get(ART.far).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of Object.values(ART)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new CarreraRun(Math.floor(Math.random() * 1e6));
    this.vista = new Vista(this.run.pista);
    Object.assign(this, { skyX: 0, smoke: 0, hop: 0 });
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#8fd0f2');

    this.sky = addClaySky(this, ENVIRONMENTS.day);
    this.far = [0, 1].map(() => fitToTexture(this.add.image(0, 0, ART.far)).setOrigin(0, 1).setDepth(DEPTH.skyline + 1));
    this.add.rectangle(0, VISTA.horizon + 1, GAME_WIDTH, GAME_HEIGHT, 0x7ab852).setOrigin(0).setDepth(DEPTH.skyline + 2);
    const [grass, road] = [suelo(this, ART.grass), suelo(this, ART.road)];
    this.tramos = Array.from({ length: VISTA.draw }, () => new Tramo(this, this.vista, grass, road));
    this.createThings();
    this.createCars();
    this.createHud();
    this.showIntro(T);
    audio.playMusic(barrioMusicKey('villa-lugano'));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string): Phaser.GameObjects.Image {
    return fitToTexture(this.add.image(0, 0, ART.things, frame)).setOrigin(0.5, 1).setVisible(false);
  }

  private urban(id: string): Phaser.GameObjects.Image {
    const art = URBAN_ART[id];
    return this.add.image(0, 0, URBAN_KEYS.urbanos, art.frame).setOrigin(art.foot.x / art.w, art.foot.y / art.h).setScale(1 / art.ppu).setVisible(false);
  }

  private createThings(): void {
    const { pista } = this.run;
    // Más grandes que en la vereda: a esa velocidad hay que verlos venir.
    const item = (img: Phaser.GameObjects.Image, k: number, z: number, up = 0): Item => ({ img, base: img.scale * k, z, up });
    this.decor = pista.decor.map((d) => {
      const make = (): Item => {
        switch (d.kind) {
          case 'arbol':
            return item(this.urban(CLAY_TREES[d.look % CLAY_TREES.length]), 1.25, d.z);
          case 'tribuna':
            return item(this.thing('tribuna0'), 1.7, d.z);
          case 'cartel':
            return item(this.thing(`cartel${d.look % 3}`), 1.7, d.z);
          case 'curva':
            // Las flechas van para donde dobla: el cartel está del lado de afuera.
            return item(this.thing('curva').setFlipX(d.x > 0), 1.5, d.z);
          case 'arco':
            return item(this.thing('arco'), 1.86, d.z);
          default:
            return item(this.thing(d.kind), 1.4, d.z);
        }
      };
      return { ...make(), d };
    });
    this.things = pista.things.map((t) => {
      const make = (): Item => {
        if (t.kind === 'moneda') return item(fitToTexture(this.add.image(0, 0, TEX.coin, COIN_SPIN.frames[0])).setVisible(false), 1.7, t.z, 16);
        if (t.kind === 'sorete') return item(this.urban(POOPS[t.id % POOPS.length]), 1.9, t.z);
        if (t.kind === 'perro') {
          const art = ANIMAL_ART[DOG];
          return item(this.add.image(0, 0, art.key, dogRun().frames[0]).setOrigin(art.anchor.x / art.canvas.w, art.anchor.y / art.canvas.h).setScale(1 / ANIMAL_PPU).setFlipX(t.vx < 0).setVisible(false), 1.4, t.z);
        }
        return item(this.thing(t.kind), 1.5, t.z);
      };
      return { ...make(), t };
    });
  }

  private carImage(frame: string): Phaser.GameObjects.Image {
    return fitToTexture(this.add.image(0, 0, ART.cars, frame)).setOrigin(0.5, FOOT);
  }

  private createCars(): void {
    this.rivals = this.run.rivals.map((r) => ({ r, img: this.carImage(`${COLORS[r.id]}-recto`), shadow: addShadow(this, 0, 0) }));
    this.carShadow = addShadow(this, 0, 0);
    this.car = this.carImage('jugador-recto');
    this.flames = [0, 1].map(() => this.thing('llama0').setOrigin(0.5, 0));
    this.lines = this.add.graphics().setDepth(DEPTH.foreground);
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.5).fillRoundedRect(4, 4, 84, 30, 5).fillRoundedRect(128, 4, 224, 30, 5).fillRoundedRect(382, 4, 66, 30, 5);
    this.placeText = addText(this, 46, 19, '', { ...HUD, scale: 2, origin: 0.5, color: 0xffd23f });
    this.lapText = addText(this, GAME_WIDTH / 2, 12, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.bar = this.add.graphics().setDepth(DEPTH.overlay);
    this.bolt = this.thing('rayo').setOrigin(0.5).setPosition(141, 24).setDepth(DEPTH.overlay + 1).setVisible(true);
    this.bolt.setScale(this.bolt.scale * 0.62);
    fitToTexture(this.add.image(394, 12, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coins = addText(this, 404, 12, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.speedText = addText(this, 443, 25, '', { ...HUD, origin: [1, 0.5], color: 0x8fd8ff });
    this.semaforo = this.thing('luces0').setOrigin(0.5).setPosition(424, 186).setDepth(DEPTH.overlay + 1).setVisible(true);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, y: this.controls.moveY, turbo: jump })) this.react(e);
  }

  private react(e: CarreraEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'coin':
        audio.play('coin', run.coins % 8);
        break;
      case 'slip':
        audio.play('splat');
        this.shout('¡PISASTE UN SORETE!', 0xe8b98a);
        break;
      case 'cone':
        audio.play('land');
        this.knock(e.thing);
        break;
      case 'spin':
      case 'dog':
        audio.play('lifeLost');
        if (e.type === 'dog') audio.play('yap');
        this.shout(e.type === 'dog' ? '¡CUIDADO CON EL PERRO!' : '¡ACEITE!', 0xff5a4a);
        this.cameras.main.shake(200, 0.008);
        break;
      case 'bump':
        audio.play('land');
        this.hop = 1;
        this.cameras.main.shake(140, 0.007);
        this.stars();
        break;
      case 'draft':
        audio.play('dash');
        break;
      case 'full':
        audio.play('bonus');
        this.shout('¡TURBO LISTO!', 0x8fd8ff);
        break;
      case 'turbo':
        audio.play('turbo');
        this.shout('¡TURBO!', 0xffd23f);
        break;
      case 'empty':
        audio.play('click');
        break;
      case 'grass':
        audio.play('land');
        break;
      case 'pass':
        audio.play('dodge');
        if (e.place === 1) this.shout('¡VAS PRIMERO!', 0xffd23f);
        break;
      case 'lap':
        audio.play('checkpoint');
        if (e.lap < CARRERA.laps) this.shout(`VUELTA ${e.lap}`, 0xffffff);
        break;
      case 'last':
        this.shout('¡ÚLTIMA VUELTA!', 0xff9a3c);
        break;
      case 'finish':
        this.finish();
        break;
    }
  }

  /** El cono sale volando. */
  private knock(t: Thing): void {
    const p = this.vista.punto(t.z + Math.round((this.run.z - t.z) / this.run.pista.length) * this.run.pista.length, t.x * CARRERA.half);
    const cone = this.thing('cono').setOrigin(0.5).setPosition(p.x, p.y - 20).setDepth(DEPTH.foreground + 1).setVisible(true);
    cone.setScale(cone.scale * 1.7);
    const side = Math.sign(t.x - this.run.x) || 1;
    this.tweens.add({ targets: cone, x: p.x + side * 170, angle: side * 500, duration: 620 });
    this.tweens.add({ targets: cone, y: p.y - 95, duration: 310, yoyo: true, ease: 'Quad.out', onComplete: () => cone.destroy() });
  }

  private stars(): void {
    for (let i = 0; i < 6; i++) {
      const star = this.thing('estrella').setOrigin(0.5).setPosition(this.car.x, this.car.y - 24).setDepth(DEPTH.effects).setVisible(true);
      const a = (i / 6) * Math.PI * 2;
      this.tweens.add({ targets: star, x: star.x + Math.cos(a) * 56, y: star.y + Math.sin(a) * 34, angle: 200, alpha: 0, duration: 560, ease: 'Quad.out', onComplete: () => star.destroy() });
    }
  }

  private finish(): void {
    const { run } = this;
    this.end({ won: run.won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    if (run.won) {
      audio.play('victory');
      for (let i = 0; i < 46; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10 - Math.random() * 60, TEX.fx, FX_FRAMES.confetti)).setTint([0xff5a4a, 0xffd23f, 0x6fe07a, 0x5fc3e0, 0xf08fb0][i % 5]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 290, angle: 500, duration: 1500 + Math.random() * 1600, onComplete: () => bit.destroy() });
      }
    } else audio.play('gameOver');
    this.time.delayedCall(1500, () => {
      const title = run.won ? T.won[run.place] : T.lost;
      const detail = `PUESTO ${run.place} DE 8 · TIEMPO ${clockText(run.time)} · MONEDAS ${run.coins}`;
      this.showResult({ title, color: run.won ? 0x6fe07a : 0x8fd8ff, stars: run.stars, detail, y: 112 });
    });
  }

  protected starImage(x: number, y: number): Phaser.GameObjects.Image {
    return this.thing('estrella').setOrigin(0.5).setPosition(x, y).setVisible(true);
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run, vista } = this;
    // Pasada la bandera, los autos siguen de largo.
    if (this.state === 'end') run.step(dt, { x: 0, y: 0, turbo: false });
    vista.mira(run.z, run.x);

    const { length } = run.pista;
    const curve = curveAt(run.pista, run.z);
    this.skyX += curve * run.speed * dt * 0.16;
    this.sky?.update(dt, this.skyX * 0.4);
    const x = -(((this.skyX % FAR_W) + FAR_W) % FAR_W);
    this.far.forEach((f, i) => f.setPosition(x + i * FAR_W, VISTA.horizon + 5));

    this.tramos.forEach((t, i) => {
      t.z = (vista.first + i) * CARRERA.segment;
      const lap = ((t.z % length) + length) % length;
      t.largada = lap === CARRERA.segment;
      t.setDepth(400 - i);
    });

    const cheer = Math.floor(this.clock * 4) % 2;
    for (const it of this.decor) {
      const { d } = it;
      if (this.place(it, d.x * CARRERA.half) && d.kind === 'tribuna') it.img.setFrame(`tribuna${(cheer + d.look) % 2}`, false, false);
    }
    const spin = COIN_SPIN.frames[Math.floor(this.clock * 10) % COIN_SPIN.frames.length];
    for (const it of this.things) {
      const at = run.thingX(it.t);
      if (at === null) {
        it.img.setVisible(false);
        continue;
      }
      if (!this.place(it, at * CARRERA.half)) continue;
      if (it.t.kind === 'moneda') it.img.setFrame(spin, false, false);
      else if (it.t.kind === 'perro') {
        const anim = dogRun();
        it.img.setFrame(anim.frames[Math.floor(this.clock * anim.fps) % anim.frames.length], false, false);
      }
    }
    this.drawRivals();
    this.drawCar(dt, curve);
    this.drawHud();
  }

  /** Lo ubica en la pista si está a la vista. */
  private place(it: Item, x: number): boolean {
    const { vista, run } = this;
    const { length } = run.pista;
    const ahead = (((it.z - vista.camZ) % length) + length) % length;
    const max = (VISTA.draw - 2) * CARRERA.segment;
    if (ahead < VISTA.near || ahead > max) {
      it.img.setVisible(false);
      return false;
    }
    const z = vista.camZ + ahead;
    const p = vista.punto(z, x, it.up);
    it.img.setPosition(p.x, p.y).setScale(it.base * p.s).setDepth(vista.depth(z)).setVisible(true);
    // Lo del fondo aparece de a poco; lo que se viene encima de la cámara se va.
    it.img.setAlpha(Math.min(1, (max - ahead) / 500, (ahead - VISTA.near) / 40));
    return true;
  }

  private drawRivals(): void {
    const { vista, run } = this;
    for (const { r, img, shadow } of this.rivals) {
      const ahead = r.z - vista.camZ;
      const seen = ahead > VISTA.near && ahead < (VISTA.draw - 2) * CARRERA.segment;
      img.setVisible(seen);
      shadow.setVisible(seen);
      if (!seen) continue;
      const p = vista.punto(r.z, r.x * CARRERA.half);
      const turn = curveAt(run.pista, r.z) * 0.7 + r.lean * 0.5;
      this.pose(img, COLORS[r.id], turn);
      const rumble = this.state === 'ride' ? 0.5 * Math.sin(r.z / 9) * p.s : 0;
      const depth = vista.depth(r.z, 66);
      img.setPosition(p.x, p.y + rumble).setScale(displayScaleOf(img.texture) * 1.12 * p.s).setDepth(depth);
      this.shade(shadow, p.x, p.y, p.s, depth);
      const fade = Math.min(1, (ahead - VISTA.near) / 40);
      img.setAlpha(fade);
      shadow.setAlpha(0.4 * fade);
    }
  }

  private shade(shadow: Phaser.GameObjects.Image, x: number, y: number, s: number, depth: number): void {
    const k = displayScaleOf(shadow.texture) * s;
    shadow.setPosition(x, y + 6 * s).setScale(4.2 * k, 3.6 * k).setDepth(depth - 0.01);
  }

  /** Derecho, doblando poco o doblando mucho; para la izquierda, espejado. */
  private pose(img: Phaser.GameObjects.Image, id: string, turn: number): void {
    const t = Math.abs(turn);
    const frame = `${id}-${t > 0.75 ? 'mucho' : t > 0.2 ? 'poco' : 'recto'}`;
    if (img.frame.name !== frame) img.setFrame(frame, true, false).setOrigin(0.5, FOOT);
    img.setFlipX(turn < 0);
  }

  private drawCar(dt: number, curve: number): void {
    const { run, vista, car } = this;
    const p = vista.punto(run.z, run.x * CARRERA.half);
    const depth = vista.depth(run.z, 70);
    if (run.spin > 0) {
      const k = Math.floor((1 - run.spin / CARRERA.spin.time) * 16) % 8;
      const frame = k === 0 ? 'jugador-recto' : `jugador-trompo${k}`;
      if (car.frame.name !== frame) car.setFrame(frame, true, false).setOrigin(0.5, FOOT);
      car.setFlipX(false);
    } else this.pose(car, 'jugador', run.pressed * 0.8 + curve * 0.3);
    this.hop = Math.max(0, this.hop - dt * 3.4);
    const fast = run.speed / CARRERA.speed;
    const rumble = (run.onGrass ? 2.2 : 0.5) * fast * Math.sin(run.z / (run.onGrass ? 11 : 9)) - 7 * Math.sin(Math.PI * this.hop);
    car.setPosition(p.x, p.y + rumble).setScale(displayScaleOf(car.texture) * 1.12).setDepth(depth);
    car.setRotation(run.slip > 0 ? 0.1 * Math.sin(this.clock * 26) : 0);
    // Recién golpeado, titila: todavía no lo pueden tocar.
    car.setAlpha(run.safe > 0 && run.spin === 0 && this.state === 'ride' && Math.floor(this.clock * 12) % 2 ? 0.5 : 1);
    this.shade(this.carShadow, p.x, p.y, 1, depth);
    this.carShadow.setAlpha(0.42);

    const boosting = run.boosting > 0;
    this.flames.forEach((f, i) => {
      f.setVisible(boosting);
      if (!boosting) return;
      const k = displayScaleOf(f.texture);
      f.setFrame(`llama${(Math.floor(this.clock * 20) + i) % 2}`, false, false);
      f.setPosition(p.x + (i ? 9 : -9), p.y + rumble + 6).setScale(k, k * (0.95 + 0.25 * Math.sin(this.clock * 40 + i))).setDepth(depth + 0.02);
    });

    this.smoke -= dt;
    const dusty = run.onGrass ? 0x9ad26a : run.slip > 0 || run.spin > 0 ? 0xffffff : null;
    if (dusty !== null && run.speed > 150 && this.smoke <= 0 && this.state !== 'paused') {
      this.smoke = 0.05;
      const side = Math.random() < 0.5 ? -1 : 1;
      const puff = fitToTexture(this.add.image(p.x + side * 22, p.y + 8, TEX.fx, FX_FRAMES.dust)).setTint(dusty).setAlpha(0.8).setDepth(depth + 0.03);
      this.tweens.add({ targets: puff, x: puff.x + side * 24, y: puff.y + 16, scale: puff.scale * 2.4, alpha: 0, duration: 380, onComplete: () => puff.destroy() });
    }

    // El viento: rayitas a los costados en la succión, y más con el turbo.
    const g = this.lines.clear();
    if (this.state !== 'ride' || (!run.drafting && !boosting)) return;
    const n = boosting ? 16 : 8;
    for (let i = 0; i < n; i++) {
      const t = (this.clock * (boosting ? 2.6 : 1.7) + i * 0.618) % 1;
      const a = i * 2.399;
      const [cx, cy] = boosting ? [240, VISTA.horizon + 6] : [p.x, p.y - 20];
      const [r0, r1] = boosting ? [70 + 230 * t, 100 + 290 * t] : [34 + 40 * t, 46 + 50 * t];
      g.lineStyle(boosting ? 1.6 : 1.2, boosting ? 0xffffff : 0xbfeaff, (boosting ? 0.5 : 0.75) * Math.sin(Math.PI * t));
      g.lineBetween(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.6, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.6);
    }
  }

  private drawHud(): void {
    const { run } = this;
    this.placeText.setText(`${run.place}/8`);
    this.lapText.setText(`VUELTA ${run.lap}/${CARRERA.laps} · ${clockText(run.time)}`);
    this.coins.setText(String(run.coins));
    this.speedText.setText(`${Math.round(run.speed * 0.15)} KM/H`);
    const g = this.bar.clear();
    const [x, y, w] = [152, 20, 192];
    g.fillStyle(0x2f2140, 1).fillRoundedRect(x, y, w, 9, 4);
    const ready = run.charge >= CARRERA.turbo.min && run.boosting === 0;
    const blink = run.charge === 1 && Math.floor(this.clock * 5) % 2 === 0;
    if (run.charge > 0.04) g.fillStyle(blink ? 0xffffff : run.boosting > 0 ? 0xff7a2e : ready ? 0xffd23f : 0x6fb8f0, 1).fillRoundedRect(x, y, w * run.charge, 9, 4);
    // Desde acá ya se puede usar.
    g.fillStyle(0xffffff, 0.6).fillRect(x + w * CARRERA.turbo.min, y, 1, 9);
    this.bolt.setAlpha(ready || run.boosting > 0 ? 1 : 0.45);

    // El semáforo acompaña la cuenta de la presentación.
    const intro = this.state === 'intro';
    const lit = intro ? Phaser.Math.Clamp(Math.floor((this.clock - 1.95) / 0.65) + 1, 0, 3) : 4;
    this.semaforo.setFrame(`luces${lit}`, false, false).setVisible(intro || (this.state === 'ride' && run.time < 0.8));
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): CarreraRun {
    return this.run;
  }
}

const clockText = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
