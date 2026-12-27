import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import { localPeople, type ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, LAYOUT, SCENES } from '../config/constants';
import { ENVIRONMENTS } from '../data/environments';
import { HOUSES } from '../data/houses';
import { TRAFFIC_MODEL_BY_ID, VEHICLE_ART } from '../data/traffic';
import { URBAN_ART, URBAN_KEYS } from '../data/urban';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { addShadow } from '../graphics/shadow';
import { FLEET, MozoRun, type MozoEvent } from '../mozo/MozoRun';
import { ALL_ITEMS, MOZO } from '../mozo/mozoTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { queueHouses } from '../world/houses/houseArt';
import type { PlacedHouse } from '../world/houses/housePlan';
import { HouseRow } from '../world/houses/HouseRow';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { loadVehicleArt } from '../world/traffic/TrafficSystem';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';
import { VehicleView } from '../world/traffic/VehicleView';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'cosas'] as const;
const art = (name: (typeof SHEETS)[number]) => `mozo-${name}`;
const FLOOR = 'mozo-avenida';
const BARRIO = 'san-nicolas';
const GROUPS: ArtGroup[] = ['people', 'level', ...localPeople(BARRIO)];
const NIGHT = ENVIRONMENTS.night;
/** Más clara que en los niveles: Corrientes de noche tiene todas las marquesinas prendidas. */
const STREET_TINT = 0xb9b6e2;
const CAR_TINT = 0xd8d4f0;
/** Los negocios, de izquierda a derecha; el teatro queda justo enfrente del bar. */
const HOUSES_X: [string, number][] = [['libros-usados', -82], ['teatro-telon', 126.5], ['disqueria', 371]];
/** Los que esperan el pedido, en el orden de MOZO.orders. */
const CLIENTS = ['acomodador', 'bailarina', 'mago', 'librera', 'estatua'];
/** Los que cruzan la avenida. */
const CROWD = ['pizzera', 'abogada', 'mate', 'lady', 'tourist', 'musico'];
const POOPS = ['sorete-rulo', 'sorete-monton', 'sorete-bollo', 'sorete-rulo-2'];
/** La mano que lleva la bandeja, desde los pies (la palma de scripts/mozo/figuras.mjs). */
const HAND = { x: 10.6, y: 28.4 };
const ITEM = 0.82;
/** Cuánto sube la torre con cada cosa (u, antes de ITEM). */
const HEIGHTS = [7, 6, 6.4, 7.4, 7];
const STEPS = 6;
const STRIDE = 26;
const SPARKS = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0xff8fb0];

const T = {
  title: 'EL MOZO',
  how: 'LLEVÁ LOS PEDIDOS AL TEATRO ANTES DE QUE SE LEVANTE EL TELÓN',
  keys: 'SI LA TORRE SE INCLINA, CAMINÁ PARA ESE LADO\nFLECHAS: CAMINÁS · ESPACIO: LA AFIRMÁS CON LAS DOS MANOS',
  touch: 'SI LA TORRE SE INCLINA, CAMINÁ PARA ESE LADO\nIZQUIERDA DE LA PANTALLA: CAMINÁS · DERECHA: LA AFIRMÁS',
  won: '¡ARRIBA EL TELÓN!',
  lost: 'EMPEZÓ LA FUNCIÓN',
};

type Img = Phaser.GameObjects.Image;
interface PersonView {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Img;
  x: number;
  y: number;
  walked: number;
}

/**
 * El especial de San Nicolás: cruzar Corrientes con la bandeja llena (suelto,
 * con ?prueba=mozo, en desarrollo o con ?debug). La mecánica está en src/mozo;
 * acá sólo se dibuja y suena.
 */
export class MozoScene extends EspecialScene {
  private run!: MozoRun;
  private sky: ClaySky | null = null;
  private row!: HouseRow;
  private yo!: Phaser.GameObjects.Sprite;
  private yoShadow!: Img;
  private tray!: Img;
  private tower: Img[] = [];
  private ready: Img[] = [];
  private clients: { sprite: Phaser.GameObjects.Sprite; shadow: Img }[] = [];
  private bubble!: Img;
  private pointer!: Img;
  private hint!: Img;
  private cars = new Map<number, VehicleView>();
  private people = new Map<number, PersonView>();
  private poops: Img[] = [];
  private coinViews: Phaser.GameObjects.GameObject[][] = [];
  private signals: { cars: Img[]; walk: Img[] } = { cars: [], walk: [] };
  private gauge!: Phaser.GameObjects.Graphics;
  private bar!: Phaser.GameObjects.Graphics;
  private hudWalk!: Img;
  private timeText!: Phaser.GameObjects.BitmapText;
  private servedText!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private walked = 0;
  private lookY = 80;
  /** Lo que se ve de la inclinación: la sigue con un poquito de retraso. */
  private lean = 0;
  private wobble = 0;

  constructor() {
    super(SCENES.MOZO);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/mozo/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    if (!this.textures.exists(FLOOR)) this.load.image(FLOOR, url('avenida'));
    queueArt(this, ...GROUPS);
    queueUrbanAtlas(this, 'urbanos');
    queueHouses(this, HOUSES_X.map(([id]) => id), true);
    loadVehicleArt(this, FLEET);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(FLOOR).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [FLOOR, ...SHEETS.map(art), ...FLEET.map((id) => VEHICLE_ART[id].key)]) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { tower: [], ready: [], clients: [], cars: new Map(), people: new Map(), poops: [], coinViews: [], signals: { cars: [], walk: [] }, walked: 0, lookY: 80, lean: 0, wobble: 0 });
    this.run = new MozoRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#1c2350');
    this.createStreet();
    this.createActors();
    this.createHud();
    this.showIntro({ ...T, y: 104 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private createStreet(): void {
    this.sky = addClaySky(this, NIGHT);
    const houses: PlacedHouse[] = HOUSES_X.map(([id, x]) => ({ id, x, width: HOUSES[id].w, free: [], panel: null }));
    this.row = new HouseRow(this, houses, { night: true, tint: NIGHT.worldTint, track: (obj) => ({ obj }), ahead: 900 });
    // A los costados, la avenida en espejo: se asoma cuando tiembla la pantalla.
    for (const i of [-1, 0, 1]) fitToTexture(this.add.image(i * GAME_WIDTH, LAYOUT.facadeBaseY, FLOOR)).setOrigin(0).setFlipX(i !== 0).setDepth(DEPTH.ground).setTint(STREET_TINT);
    // Dos semáforos por lado: el de los autos, en la línea de frenado; el de la gente, en la punta de la senda.
    const signal = (x: number, y: number, kind: 'cars' | 'walk') => {
      addShadow(this, x, y, 0.5);
      fitToTexture(this.add.image(x, y, TEX.signals, 'pole')).setOrigin(0.5, 1).setDepth(y);
      this.signals[kind].push(fitToTexture(this.add.image(x, y - 50, TEX.signals, kind === 'cars' ? 'veh-red' : 'ped-stop')).setOrigin(0.5, 0.5).setDepth(y + 0.1));
    };
    signal(112, 162, 'cars');
    signal(112, 299, 'cars');
    signal(384, 162, 'walk');
    signal(384, 299, 'walk');
    const barra = this.thing('barra', MOZO.bar.x, 353).setOrigin(0.5, 1).setDepth(340);
    addText(this, barra.x, 335, 'BAR', { depth: 341, origin: 0.5, color: 0x5a2430 });
    this.pointer = this.thing('flecha').setDepth(DEPTH.effects);
    this.hint = this.thing('flecha').setDepth(DEPTH.effects).setVisible(false);
  }

  private createActors(): void {
    this.clients = CLIENTS.map((look, i) => {
      const [x, y] = [MOZO.doors.x[i], 137 + (i % 2)];
      const key = TEX.npc(look);
      const frame = this.textures.get(key).has('quieto') ? 'quieto' : undefined;
      return { sprite: standUp(this.add.sprite(x, y, key, frame), { x: 0.5, y: 1 }).setDepth(y).setTint(NIGHT.actorTint), shadow: addShadow(this, x, y, 0.9) };
    });
    this.bubble = this.thing('globo').setOrigin(0.5, 1).setDepth(DEPTH.effects - 1);
    this.yoShadow = addShadow(this, 0, 0, 0.85);
    this.yo = standUp(this.add.sprite(0, 0, art('yo'), 'vuelve'), { x: 0.5, y: 1 });
    this.tray = this.thing('bandeja').setOrigin(0.5, 0.45);
    this.gauge = this.add.graphics().setDepth(DEPTH.effects);
  }

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 150, 26, 5).fillRoundedRect(184, 4, 112, 26, 5).fillRoundedRect(382, 4, 56, 26, 5);
    const cup = this.thing('cosa0', 18, 17).setScrollFactor(0).setDepth(DEPTH.overlay);
    cup.setScale(cup.scale * 0.95);
    this.servedText = addText(this, 32, 17, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.hudWalk = fitToTexture(this.add.image(200, 17, TEX.hudSignal, 'ped-stop')).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.hudWalk.setScale((this.hudWalk.scale * 22) / this.hudWalk.displayHeight);
    this.timeText = addText(this, 218, 17, '', { ...HUD, scale: 1, origin: [0, 0.5], color: 0xffd23f });
    fitToTexture(this.add.image(396, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 408, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, y: this.controls.moveY, jump })) this.react(e);
  }

  private react(e: MozoEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'pickup':
        audio.play('select');
        this.lean = 0;
        this.tower = this.stack(run.load);
        this.scatter();
        this.shout(run.order ? `PEDIDO ${run.order + 1}: ${run.load.length} COSAS` : '¡SALE LA PRIMERA BANDEJA!', 0xffe14d);
        break;
      case 'steady':
        audio.play('dash');
        break;
      case 'drop':
        this.drop(this.tower.pop(), e.side);
        break;
      case 'empty':
        this.shout('¡VOLVÉ AL BAR POR OTRA!', 0xff7a5a);
        break;
      case 'crash': {
        audio.play('horn');
        audio.play('lifeLost');
        this.cameras.main.shake(240, 0.009);
        this.tower.forEach((img, i) => this.drop(img, i % 2 ? 1 : -1, 26 + i * 9));
        this.tower = [];
        if (!e.kinds.length) this.shout('¡CUIDADO CON LOS AUTOS!', 0xff7a5a);
        break;
      }
      case 'horn':
        audio.play('horn');
        break;
      case 'light':
        if (e.phase === 'cruzar') audio.play('walkSignal');
        else if (e.phase === 'apurate' && run.onStreet) audio.play('warning');
        break;
      case 'bump': {
        audio.play('drumHand');
        const view = this.people.get(e.walker);
        if (view) {
          if (view.sprite.texture.has('queja')) view.sprite.setFrame('queja', true, false);
          this.puff(view.x, view.y - 34, 4);
        }
        break;
      }
      case 'slip':
        audio.play('splat');
        this.shout('¡PUAJ, JUSTO AHÍ!', 0xff7a5a);
        this.poops[e.index]?.setVisible(false);
        break;
      case 'coin':
        audio.play('coin');
        this.coinViews[e.index]?.forEach((o) => o.destroy());
        this.coinViews[e.index] = [];
        break;
      case 'served':
        this.serve(e.items, e.of, e.door);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'late':
        this.finish(false);
        break;
    }
  }

  private stack(kinds: readonly number[]): Img[] {
    return kinds.map((k) => {
      const img = this.thing(`cosa${k}`).setOrigin(0.5, 1).setData('kind', k);
      return img.setScale(img.scale * ITEM);
    });
  }

  /** Los soretes y las monedas de este viaje. */
  private scatter(): void {
    const { run } = this;
    this.poops.forEach((p) => p.destroy());
    this.coinViews.flat().forEach((o) => o.destroy());
    this.poops = run.poops.map((p, i) => {
      const a = URBAN_ART[POOPS[i % POOPS.length]];
      return this.add.image(p!.x, p!.y + 3, URBAN_KEYS.urbanos, a.frame).setOrigin(0.5, 0.92).setScale(1 / a.ppu).setDepth(p!.y - 1);
    });
    this.coinViews = run.coinSpots.map((c, i) => [addShadow(this, c!.x, c!.y, 0.45), fitToTexture(this.add.sprite(c!.x, c!.y - 9, TEX.coin)).setDepth(c!.y).play({ key: COIN_SPIN.key, startFrame: i % 4 })]);
  }

  /** Algo se cae de la torre y se hace cachos en el piso. */
  private drop(img: Img | undefined, side: number, far = 16 + Math.random() * 10): void {
    if (!img) return;
    const y = this.run.y + 2;
    const x = img.x + side * far;
    this.tweens.add({ targets: img, x, duration: 420 });
    this.tweens.add({ targets: img, y, angle: side * 200, duration: 420, ease: 'Quad.in', onComplete: () => {
      audio.play('plate');
      img.destroy();
      for (let i = 0; i < 5; i++) {
        const bit = this.thing('cacho', x, y).setDepth(y).setAngle(i * 70);
        bit.setScale(bit.scale * (0.5 + (i % 3) * 0.2));
        this.tweens.add({ targets: bit, x: x + (i - 2) * 6, y: { value: y - 9 - (i % 2) * 5, yoyo: true, duration: 150, ease: 'Quad.out' }, duration: 300 });
        this.tweens.add({ targets: bit, alpha: 0, delay: 1300, duration: 400, onComplete: () => bit.destroy() });
      }
    } });
  }

  private puff(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const s = this.thing('estrella', x, y).setDepth(DEPTH.effects).setTint(SPARKS[i % SPARKS.length]);
      const a = Math.random() * Math.PI * 2;
      const far = 12 + Math.random() * 20;
      this.tweens.add({ targets: s, x: x + Math.cos(a) * far, y: y + Math.sin(a) * far * 0.8, angle: 220, alpha: 0, duration: 420 + Math.random() * 260, ease: 'Quad.out', onComplete: () => s.destroy() });
    }
  }

  private serve(items: number, of: number, door: number): void {
    audio.play('missionDone');
    const { sprite, shadow } = this.clients[door];
    const all = items === of;
    this.shout(all ? '¡IMPECABLE!' : `LLEGARON ${items} DE ${of}`, all ? 0x6fe07a : 0xffe14d);
    this.puff(sprite.x, sprite.y - 40, all ? 12 : 5);
    this.tower.forEach((img, i) => this.tweens.add({ targets: img, x: sprite.x, y: sprite.y - 24, scale: img.scale * 0.4, alpha: 0, delay: i * 45, duration: 260, onComplete: () => img.destroy() }));
    this.tower = [];
    this.tweens.add({ targets: sprite, y: sprite.y - 9, duration: 170, yoyo: true, repeat: 2, ease: 'Quad.out' });
    this.tweens.add({ targets: [sprite, shadow], alpha: 0, delay: 1200, duration: 500 });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    this.pointer.setVisible(false);
    this.hint.setVisible(false);
    this.bubble.setVisible(false);
    if (won) {
      audio.play('victory');
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, 30, TEX.fx, FX_FRAMES.confetti)).setTint(SPARKS[i % SPARKS.length]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 200 + Math.random() * 90, angle: 500, duration: 1500 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    } else audio.play('gameOver');
    this.time.delayedCall(won ? 1900 : 1100, () => this.result(won));
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  private result(won: boolean): void {
    const { run } = this;
    const detail = won
      ? `SERVISTE ${run.served} DE ${ALL_ITEMS} · SOBRARON ${Math.floor(run.left)} S · MONEDAS ${run.coins}`
      : `PEDIDOS ${run.order} DE ${MOZO.orders.length} · SERVISTE ${run.served} · MONEDAS ${run.coins}`;
    this.showResult({ title: won ? (run.served === ALL_ITEMS ? '¡NI UNA GOTA!' : T.won) : T.lost, color: won ? 0x6fe07a : 0x8fd8ff, stars: run.stars, detail, y: 176 });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    const goal = Phaser.Math.Linear(30, 82, Phaser.Math.Clamp((run.y - 150) / 150, 0, 1));
    this.lookY += (goal - this.lookY) * Math.min(1, dt * 5);
    this.cameras.main.setScroll(0, this.lookY);
    this.row.update(0);
    this.sky?.update(dt, 0);
    this.drawYo(dt);
    this.drawCars(dt);
    this.drawPeople(dt);
    this.drawSigns();
    this.drawHud();
  }

  private drawYo(dt: number): void {
    const { run, yo } = this;
    const { x, y } = run;
    const loaded = run.load.length > 0;
    const [dx, dy] = [this.controls.moveX, this.controls.moveY];
    const moving = this.state === 'ride' && run.moving && !run.fly && !run.stun && !run.steady;
    // Cargado mira siempre para el mismo lado, así la torre no salta de una mano a la otra.
    if (loaded || this.state !== 'ride') yo.setFlipX(false);
    else if (moving && Math.abs(dx) > 0.2) yo.setFlipX(dx < 0);
    if (moving) this.walked += (Math.hypot(dx * MOZO.walker.vx, dy * MOZO.walker.vy) * (loaded ? (dx < -0.3 ? -1 : 1) : MOZO.walker.empty) * dt) / STRIDE;
    const step = Math.floor((((this.walked % 1) + 1) % 1) * STEPS);
    const pose = loaded ? 'lleva' : 'vuelve';
    let frame = moving ? `${pose}${step}` : pose;
    let z = 0;
    if (run.fly) {
      frame = 'vuela';
      z = 46 * 4 * run.fly.t * (1 - run.fly.t);
    } else if (run.stun || run.phase === 'lost') frame = 'mareo';
    else if (run.phase === 'won') {
      frame = 'festeja';
      z = Math.max(0, 11 * Math.sin(this.clock * 8));
    } else if (run.steady) frame = 'afirma';
    const blink = run.safe > 0 && this.state === 'ride' && this.clock % 0.2 < 0.1;
    yo.setFrame(frame, true, false).setPosition(x, y - z).setDepth(y).setAlpha(blink ? 0.5 : 1);
    this.yoShadow.setPosition(x, y).setAlpha(0.42 - Math.min(0.2, z / 120));

    this.lean += (run.tilt - this.lean) * Math.min(1, dt * 14);
    this.wobble += dt * (moving ? 11 : 4);
    this.tray.setVisible(loaded);
    if (loaded) {
      const bob = moving ? 0.5 * Math.sin(this.walked * Math.PI * 4) : 0;
      this.tray.setPosition(x + HAND.x, y - HAND.y - bob).setDepth(y - 0.2).setRotation(this.lean * 0.5);
      this.place(this.tower, x + HAND.x, y - HAND.y - 1 - bob, this.lean, y - 0.1);
      const danger = this.state === 'ride' && Math.abs(run.tilt) > MOZO.tray.limit * 0.8 && this.clock % 0.24 < 0.12;
      this.tower.forEach((img) => (danger ? img.setTint(0xff9a86) : img.clearTint()));
    }
    // La próxima bandeja espera armada en la barra.
    if (!loaded && !this.ready.length && run.phase === 'serve') {
      this.ready = this.stack(Array.from({ length: MOZO.orders[run.order] }, (_, i) => (i + run.order) % HEIGHTS.length));
      this.place(this.ready, MOZO.bar.x + 2, 319, 0, 340.5);
    } else if (loaded && this.ready.length) {
      this.ready.forEach((img) => img.destroy());
      this.ready = [];
    }
    this.gauge.clear();
    if (loaded && run.steadyWait > 0) {
      const k = 1 - run.steadyWait / MOZO.steady.wait;
      this.gauge.lineStyle(2.4, 0x120c18, 0.5).beginPath().arc(x - 13, y - 44, 4.6, 0, Math.PI * 2).strokePath();
      this.gauge.lineStyle(2.4, 0x8fe0ff, 1).beginPath().arc(x - 13, y - 44, 4.6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k).strokePath();
    }
  }

  /** La torre se dobla más arriba que abajo. */
  private place(tower: Img[], x: number, y: number, lean: number, depth: number): void {
    let [px, py] = [x, y];
    tower.forEach((img, i) => {
      const a = lean * (0.55 + 0.17 * i) + 0.012 * i * Math.sin(this.wobble + i * 0.9);
      img.setPosition(px, py).setRotation(a).setDepth(depth + i * 0.002);
      const h = HEIGHTS[img.getData('kind') as number] * ITEM;
      px += h * Math.sin(a);
      py -= h * Math.cos(a);
    });
  }

  private drawCars(dt: number): void {
    const { run, cars } = this;
    for (const c of run.cars) {
      let view = cars.get(c.id);
      if (!view) {
        view = new VehicleView(this, VEHICLE_ART[c.model], TRAFFIC_MODEL_BY_ID[c.model]);
        view.setTint(CAR_TINT);
        view.place(c.x, MOZO.cars.base[c.lane], 1);
        cars.set(c.id, view);
      }
      view.update(this.state === 'ride' ? dt : 0, c, c.x, MOZO.cars.base[c.lane]);
    }
    for (const [id, view] of cars) {
      if (run.cars.some((c) => c.id === id)) continue;
      view.destroy();
      cars.delete(id);
    }
  }

  private drawPeople(dt: number): void {
    const { run, people } = this;
    for (const p of run.people) {
      let v = people.get(p.id);
      if (!v) {
        const looks = CROWD.filter((look) => this.textures.exists(TEX.npc(look)));
        const sprite = standUp(this.add.sprite(p.x, p.y, TEX.npc(looks[p.look % looks.length]), 'walk0'), { x: 0.5, y: 1 }).setTint(NIGHT.actorTint);
        v = { sprite, shadow: addShadow(this, p.x, p.y, 0.85), x: p.x, y: p.y, walked: p.look / 9 };
        people.set(p.id, v);
      }
      const far = Math.hypot(p.x - v.x, p.y - v.y);
      v.walked += far / 24;
      const tex = v.sprite.texture;
      if (far > 0.01) v.sprite.setFrame(`walk${Math.floor((v.walked % 1) * 8)}`, true, false);
      else if (p.cross < 0.9 && dt > 0) v.sprite.setFrame(tex.has('quieto') ? 'quieto' : 'walk0', true, false);
      [v.x, v.y] = [p.x, p.y];
      v.sprite.setPosition(p.x, p.y).setDepth(p.y).setFlipX(p.side < 0);
      v.shadow.setPosition(p.x, p.y);
    }
    for (const [id, v] of people) {
      if (run.people.some((p) => p.id === id)) continue;
      v.sprite.destroy();
      v.shadow.destroy();
      people.delete(id);
    }
  }

  private drawSigns(): void {
    const { run } = this;
    const blink = this.clock % 0.4 < 0.2;
    const walk = run.light === 'cruzar' ? 'ped-walk' : run.light === 'apurate' ? (blink ? 'ped-walk' : 'ped-off') : 'ped-stop';
    const cars = run.light === 'autos' ? 'veh-green' : run.light === 'frenan' ? 'veh-yellow' : 'veh-red';
    this.signals.walk.forEach((s) => s.setFrame(walk, false, false));
    this.signals.cars.forEach((s) => s.setFrame(cars, false, false));
    this.hudWalk.setFrame(walk, false, false);
    if (run.phase !== 'serve') return;
    const loaded = run.load.length > 0;
    const { x } = run.door;
    const hop = 2 * Math.sin(this.clock * 6);
    this.bubble.setVisible(true).setPosition(x + 23, 100 + hop * 0.4);
    // La flecha dice a dónde ir: a la puerta de quien espera, o a la barra.
    this.pointer.setPosition(loaded ? x : MOZO.bar.x, (loaded ? 150 : 296) + hop).setAlpha(0.9);
    // En los primeros pedidos, además, para qué lado caminar cuando se tuerce.
    const help = loaded && run.order < 2 && Math.abs(run.tilt) > 0.17;
    this.hint.setVisible(help);
    if (help) {
      const side = Math.sign(run.tilt);
      this.hint.setPosition(run.x + side * (25 + hop), run.y - 14).setRotation((-side * Math.PI) / 2);
    }
  }

  private drawHud(): void {
    const { run, bar } = this;
    this.servedText.setText(`${run.served}/${ALL_ITEMS}`);
    this.coinText.setText(String(run.coins));
    const left = Math.ceil(run.left);
    this.timeText.setText(`TELÓN ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`).setTint(left <= 15 && this.clock % 0.5 < 0.25 ? 0xff5a4a : 0xffd23f);
    bar.clear();
    MOZO.orders.forEach((_, i) => {
      const px = 72 + i * 15.6;
      bar.fillStyle(0x3a2d49, 1).fillRoundedRect(px, 11, 12.6, 12, 3);
      if (i < run.order) bar.fillStyle(0x6fe07a, 1).fillRoundedRect(px, 11, 12.6, 12, 3);
      else if (i === run.order) bar.lineStyle(1.4, 0xffd23f, 1).strokeRoundedRect(px, 11, 12.6, 12, 3);
    });
  }
}
