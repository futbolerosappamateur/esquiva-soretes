import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, LAYOUT, SCENES } from '../config/constants';
import { ENVIRONMENTS } from '../data/environments';
import { HOUSES } from '../data/houses';
import { TRAFFIC_MODEL_BY_ID, TRAFFIC_MODELS, VEHICLE_ART } from '../data/traffic';
import { CLAY_LAMPS, CLAY_TREES, URBAN_ART, URBAN_KEYS } from '../data/urban';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { addShadow } from '../graphics/shadow';
import { PicadoRun, type PicadoEvent } from '../picado/PicadoRun';
import { PICADO } from '../picado/picadoTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { queueHouses } from '../world/houses/houseArt';
import type { PlacedHouse } from '../world/houses/housePlan';
import { HouseRow } from '../world/houses/HouseRow';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';
import { loadVehicleArt } from '../world/traffic/TrafficSystem';
import { VehicleView } from '../world/traffic/VehicleView';
import { EspecialScene, HUD } from './EspecialScene';

const KIDS = ['yo', 'rival0', 'rival1', 'rival2', 'arquero'] as const;
const ART = { floor: 'picado-piso', things: 'picado-cosas' } as const;
const kidKey = (name: (typeof KIDS)[number]) => `picado-${name}`;
const GROUPS: ArtGroup[] = ['people', 'level'];
/** La cámara mira para abajo: casi toda la pantalla es calle. */
const LOOK_DOWN = 66;
const WIDTH = PICADO.field.maxX + PICADO.field.minX;
const PERIOD = 320;
const STREET = ['esquina-despensa', 'chalet', 'casa-fortinera', 'casa-verde', 'kiosco', 'casa-ladrillo', 'casa-curva', 'casa-blanca', 'ph', 'casa-garage', 'heladeria', 'dos-plantas'];
/** Los vecinos que miran desde la vereda. */
const CROWD: [look: string, x: number][] = [['abuelo', 150], ['vecina', 352], ['mate', 377], ['musico', 556]];
const POOPS = ['sorete-rulo', 'sorete-trio', 'sorete-monton', 'sorete-bollo'];
/** Los autos del pasaje: los de siempre, sin los de los acontecimientos especiales. */
const CARS = TRAFFIC_MODELS.filter((m) => m.weight > 0 && VEHICLE_ART[m.id] && m.kind !== 'camioneta' && m.kind !== 'combi').slice(0, 5).map((m) => m.id);
/** Cuánto avanza un pibe por cuadro de la corrida. */
const STRIDE = 6.4;
const HUNGRY = 15;

const T = {
  title: 'EL PICADO',
  how: `METÉ ${PICADO.goals} GOLES ANTES DE QUE LLAMEN A COMER`,
  keys: 'FLECHAS: CORRÉS · ESPACIO: PATEÁS (CON ↑ O ↓, AL PALO Y CON COMBA)\nSI GRITAN ¡AUTO!, A LA VEREDA CON PELOTA Y TODO',
  touch: 'IZQUIERDA DE LA PANTALLA: CORRÉS · DERECHA: PATEÁS (CON ARRIBA O ABAJO, AL PALO)\nSI GRITAN ¡AUTO!, A LA VEREDA CON PELOTA Y TODO',
  won: '¡GANASTE EL PICADO!',
  lost: '¡A COMER!',
};
const CHEERS = ['¡GOLAZO!', '¡AL ÁNGULO!', '¡QUÉ COMBA!', '¡GOOOL!', '¡LA CLAVASTE!'];
const DODGES = ['¡OLE!', '¡QUÉ GAMBETA!', '¡PASÓ DE LARGO!'];

interface KidView {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  /** Lo corrido, para elegir el cuadro. */
  ran: number;
  x: number;
  y: number;
}

/**
 * El nivel especial de Versalles: un picado en el pasaje Aguaribay, con dos
 * mochilas de arco (suelto, con ?prueba=picado, en desarrollo o con ?debug).
 * La mecánica está en src/picado; acá sólo se dibuja y suena.
 */
export class PicadoScene extends EspecialScene {
  private run!: PicadoRun;
  private sky: ClaySky | null = null;
  private row!: HouseRow;
  private me!: KidView;
  private rivals: KidView[] = [];
  private keeper!: KidView;
  private mark!: Phaser.GameObjects.Image;
  private ball!: Phaser.GameObjects.Image;
  private ballShadow!: Phaser.GameObjects.Image;
  private tells: Phaser.GameObjects.Image[] = [];
  private bags: Phaser.GameObjects.Image[] = [];
  private coinViews: Phaser.GameObjects.Sprite[] = [];
  private crowd: Phaser.GameObjects.Sprite[] = [];
  private carView: VehicleView | null = null;
  private carShadow!: Phaser.GameObjects.Image;
  private warning!: Phaser.GameObjects.BitmapText;
  private finder!: Phaser.GameObjects.Image;
  private rolled = 0;
  private kicked = 0;
  private dived = 0;
  /** Si el último tiro fue con comba. */
  private curved = true;
  private cheer = 0;
  private camX = 0;
  private bar!: Phaser.GameObjects.Graphics;
  private plate!: Phaser.GameObjects.Image;
  private countText!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private tick = 0;
  private called = false;

  constructor() {
    super(SCENES.PICADO);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/picado/${name}@${scale}.${ext}`;
    if (!this.textures.exists(ART.floor)) {
      this.load.image(ART.floor, url('piso'));
      this.load.atlas(ART.things, url('cosas'), atlasData(url('cosas', 'json')));
      for (const name of KIDS) this.load.atlas(kidKey(name), url(name), atlasData(url(name, 'json')));
    }
    for (const group of GROUPS) queueArt(this, group);
    queueUrbanAtlas(this, 'urbanos');
    queueHouses(this, new Set(STREET), false);
    loadVehicleArt(this, CARS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(ART.floor).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [ART.floor, ART.things, ...KIDS.map(kidKey), ...CARS.map((id) => VEHICLE_ART[id].key)]) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { rolled: 0, kicked: 0, dived: 0, cheer: 0, camX: 0, tick: 0, called: false, curved: true, carView: null });
    this.run = new PicadoRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#8fd0f2');

    this.createStreet();
    this.createMatch();
    this.createHud();
    this.showIntro({ ...T, y: 72 });
    audio.playMusic(barrioMusicKey('versalles'));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Phaser.GameObjects.Image {
    return fitToTexture(this.add.image(x, y, ART.things, frame));
  }

  private createStreet(): void {
    this.sky = addClaySky(this, ENVIRONMENTS.day);
    let x = -24;
    const houses = STREET.flatMap((id): PlacedHouse[] => {
      const { w: width } = HOUSES[id];
      if (x > WIDTH + 10) return [];
      const house = { id, x, width, free: [], panel: null };
      x += width - 1.5;
      return [house];
    });
    this.row = new HouseRow(this, houses, { night: false, tint: 0xffffff, track: (obj) => ({ obj }), ahead: WIDTH * 2 });
    for (let i = 0; i * PERIOD < WIDTH; i++) fitToTexture(this.add.image(i * PERIOD, LAYOUT.facadeBaseY, ART.floor)).setOrigin(0).setDepth(DEPTH.ground);
    // Árboles y faroles junto al cordón de las casas.
    [64, 214, 300, 462, 606, 700].forEach((px, i) => {
      const art = URBAN_ART[i === 1 || i === 4 ? CLAY_LAMPS[0] : CLAY_TREES[(i * 2) % CLAY_TREES.length]];
      this.add.image(px, 144, URBAN_KEYS.urbanos, art.frame).setOrigin(art.foot.x / art.w, art.foot.y / art.h).setScale(0.85 / art.ppu).setDepth(144);
    });
    this.thing('circulo', (PICADO.start.x + PICADO.goal.x) / 2 - 40, PICADO.goal.y).setDepth(DEPTH.ground + 1);
    this.thing('linea', PICADO.goal.x + 2, PICADO.goal.y).setDepth(DEPTH.ground + 1);
    this.thing('rayuela', 250, 312).setDepth(DEPTH.ground + 1);
    this.crowd = CROWD.filter(([look]) => this.textures.exists(TEX.npc(look))).map(([look, px], i) => {
      addShadow(this, px, 140, 0.9).setDepth(139);
      return standUp(this.add.sprite(px, 140, TEX.npc(look), 'idle'), { x: 0.5, y: 1 }).setDepth(140 + i * 0.01).setFlipX(px > 400);
    });
  }

  private createMatch(): void {
    const { run } = this;
    const kid = (name: (typeof KIDS)[number], x: number, y: number): KidView => ({
      sprite: standUp(this.add.sprite(x, y, kidKey(name)), { x: 0.5, y: 0.914 }),
      shadow: addShadow(this, x, y, 0.8),
      ran: 0,
      x,
      y,
    });
    for (const p of run.poops) {
      const art = URBAN_ART[POOPS[p.look]];
      this.add.image(p.x, p.y, URBAN_KEYS.urbanos, art.frame).setOrigin(0.5, 0.86).setScale(0.95 / art.ppu).setDepth(p.y - 2);
    }
    this.coinViews = run.coinSpots.map((c, i) => fitToTexture(this.add.sprite(c.x, c.y - 9, TEX.coin)).setDepth(c.y).play({ key: COIN_SPIN.key, startFrame: i % 4 }));
    this.bags = [-1, 1].map((s, i) => {
      const y = PICADO.goal.y + s * (PICADO.goal.half + 1);
      addShadow(this, PICADO.goal.x + 2, y + 1, 0.8);
      return this.thing(`mochila${i}`, PICADO.goal.x + 2, y + 3).setOrigin(0.5, 0.94).setDepth(y);
    });
    this.mark = this.thing('marca').setDepth(DEPTH.ground + 2);
    this.me = kid('yo', run.x, run.y);
    this.rivals = run.rivals.map((r) => kid(`rival${r.id}` as 'rival0', r.x, r.y));
    this.tells = run.rivals.map(() => this.thing('aviso').setVisible(false).setDepth(DEPTH.effects));
    this.keeper = kid('arquero', run.keeper.x, run.keeper.y);
    this.ballShadow = addShadow(this, 0, 0, 0.35);
    this.ball = this.thing('pelota0').setOrigin(0.5, 12.5 / 15);
    this.carShadow = addShadow(this, 0, 0, 5, 1.6).setVisible(false);
  }

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.5).fillRoundedRect(4, 4, 62, 26, 5).fillRoundedRect(134, 4, 212, 26, 5).fillRoundedRect(382, 4, 56, 26, 5);
    const icon = this.thing('pelota0', 19, 17).setScrollFactor(0).setDepth(DEPTH.overlay);
    icon.setScale(icon.scale * 1.3);
    this.countText = addText(this, 32, 17, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.plate = this.thing('plato', 146, 17).setScrollFactor(0).setDepth(DEPTH.overlay + 1);
    fitToTexture(this.add.image(396, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 408, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.warning = addText(this, 0, 0, '¡AUTO!', { ...HUD, origin: 0.5, scale: 2, color: 0xff5a4a }).setVisible(false);
    // Si la pelota queda fuera de la vista, en el borde se ve para qué lado.
    this.finder = this.thing('pelota0').setScrollFactor(0).setDepth(DEPTH.overlay).setVisible(false);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, y: this.controls.moveY, jump })) this.react(e);
  }

  private react(e: PicadoEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'shoot':
        audio.play('dash');
        this.kicked = 0.3;
        this.curved = e.curved;
        this.dust(run.ball.x, run.ball.y, 3);
        break;
      case 'sprint':
        audio.play('jump');
        this.dust(run.x, run.y, 3);
        break;
      case 'pick':
        audio.play('click');
        break;
      case 'goal':
        audio.play('bonus');
        this.cheer = 1.5;
        this.shout(CHEERS[(run.goals - 1) % CHEERS.length], 0x6fe07a, 3);
        this.confetti(16, PICADO.goal.x);
        this.bags.forEach((b, i) => this.tweens.add({ targets: b, angle: i ? 9 : -9, duration: 90, yoyo: true, repeat: 2 }));
        break;
      case 'save':
        audio.play('land');
        this.dived = 0.45;
        this.floating(run.keeper.x - 10, run.keeper.y - 52, '¡ATAJÓ!');
        // Derecho se la ataja casi siempre: hay que avisarlo.
        if (!this.curved) this.shout('AL PALO Y CON COMBA: ↑ O ↓ AL PATEAR', 0xffd23f, 1);
        this.curved = true;
        break;
      case 'out':
        audio.play('squeak');
        this.floating(PICADO.goal.x - 20, run.ball.y - 40, '¡AFUERA!');
        break;
      case 'void':
        audio.play('squeak');
        this.shout('¡NO VALE, VENÍA UN AUTO!', 0xffd23f);
        break;
      case 'steal':
        audio.play('land');
        this.cameras.main.shake(110, 0.005);
        this.floating(run.x, run.y - 56, '¡TE LA SACARON!', 0xff8a7a);
        this.dust(run.x, run.y, 4);
        break;
      case 'clear':
        audio.play('flap');
        break;
      case 'dodge':
        audio.play('dodge');
        this.floating(run.x, run.y - 56, DODGES[e.rival.id % DODGES.length], 0x8fe89a);
        break;
      case 'mud':
        audio.play('splat');
        this.floating(run.ball.x, run.ball.y - 30, '¡PUAJ, LA PELOTA!', 0xe8b98a);
        break;
      case 'slip':
        audio.play('splat');
        this.floating(run.x, run.y - 56, '¡PUAJ!', 0xe8b98a);
        break;
      case 'coin':
        audio.play('coin', run.coins % 8);
        this.coinViews[e.index].setVisible(false);
        break;
      case 'car':
        audio.play('horn');
        this.shout('¡AUTOOO!', 0xff5a4a, 3);
        break;
      case 'hurt':
        audio.play('lifeLost');
        this.cameras.main.shake(240, 0.01);
        this.floating(run.x, run.y - 56, '¡UY, CASI!', 0xff5a4a);
        this.dust(run.x, run.y, 6);
        break;
      case 'pop':
        audio.play('bleh');
        this.floating(run.ball.x, run.ball.y - 26, '¡LA PINCHÓ!', 0xff8a7a);
        break;
      case 'back':
        audio.play('checkpoint');
        this.floating(run.ball.x, 128, '¡AHÍ VA OTRA!', 0x8fe89a);
        break;
      case 'kickoff':
        audio.play('whistle');
        [this.me, ...this.rivals].forEach((v, i) => Object.assign(v, i ? { x: run.rivals[i - 1].x, y: run.rivals[i - 1].y } : { x: run.x, y: run.y }));
        break;
      case 'win':
        this.finish(true);
        break;
      case 'late':
        this.finish(false);
        break;
    }
  }

  private dust(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const puff = fitToTexture(this.add.image(x + (Math.random() - 0.5) * 14, y - 2, TEX.fx, FX_FRAMES.dust)).setAlpha(0.7).setDepth(y + 1);
      this.tweens.add({ targets: puff, x: puff.x + (Math.random() - 0.5) * 26, y: puff.y - 8, alpha: 0, duration: 420, onComplete: () => puff.destroy() });
    }
  }

  private confetti(n: number, x: number, wide = 120): void {
    for (let i = 0; i < n; i++) {
      const bit = fitToTexture(this.add.image(x + (Math.random() - 0.5) * wide, 110 - Math.random() * 40, TEX.fx, FX_FRAMES.confetti)).setTint([0xff5a4a, 0xffd23f, 0x6fe07a, 0x5fc3e0, 0xf08fb0][i % 5]).setDepth(DEPTH.effects);
      this.tweens.add({ targets: bit, y: 340, angle: 500, duration: 1300 + Math.random() * 1400, onComplete: () => bit.destroy() });
    }
  }

  private floating(x: number, y: number, text: string, color = 0xffd23f): void {
    const t = addText(this, Phaser.Math.Clamp(x, this.camX + 60, this.camX + GAME_WIDTH - 60), y, text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: y - 14, alpha: 0, delay: 600, duration: 450, onComplete: () => t.destroy() });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    [this.warning, this.finder, ...this.tells].forEach((o) => o.setVisible(false));
    if (won) {
      audio.play('victory');
      this.confetti(40, this.camX + GAME_WIDTH / 2, GAME_WIDTH);
    } else {
      audio.play('gameOver');
      this.shout('¡CHICOS, A COMEEER!', 0xffd23f);
    }
    this.time.delayedCall(won ? 1700 : 1300, () => {
      const detail = won
        ? `SOBRARON ${run.left.toFixed(0)} s · TE LA SACARON ${run.steals} · SUSTOS ${run.scares} · MONEDAS ${run.coins}`
        : `METISTE ${run.goals} DE ${PICADO.goals} · TE LA SACARON ${run.steals} · SUSTOS ${run.scares} · MONEDAS ${run.coins}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0x8fd8ff, stars: run.stars, detail, y: 104 });
    });
  }

  protected starImage(x: number, y: number): Phaser.GameObjects.Image {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    // El auto que venía sigue de largo, aunque haya terminado.
    if (this.state === 'end') run.step(dt, { x: 0, y: 0, jump: false });
    // La cámara muestra un poco más para el lado del arco.
    const focus = run.ball.state === 'shot' ? run.ball.x : run.x + run.vx * 0.35 + 34;
    const goal = Phaser.Math.Clamp(focus - GAME_WIDTH / 2, 0, WIDTH - GAME_WIDTH);
    this.camX += (goal - this.camX) * (dt === 0 ? 1 : Math.min(1, dt * 4));
    this.cameras.main.setScroll(this.camX, LOOK_DOWN);
    this.row.update(this.camX);
    this.sky?.update(dt, this.camX);
    this.cheer = Math.max(0, this.cheer - dt);
    this.drawMe(dt);
    this.drawOthers(dt);
    this.drawBall(dt);
    this.drawCar(dt);
    this.crowd.forEach((s, i) => s.setY(140 - (this.cheer > 0 || run.phase === 'won' ? 5 * Math.abs(Math.sin(this.clock * 9 + i)) : 0)));
    this.drawHud(dt);
  }

  /** Ubica a un pibe y le elige el cuadro: `pose`, o la corrida según lo que avanzó. */
  private place(v: KidView, x: number, y: number, dt: number, left: boolean, pose: string | null, still = 'quieto'): void {
    const moved = Math.hypot(x - v.x, y - v.y);
    Object.assign(v, { x, y });
    const running = dt > 0 && moved / dt > 12;
    if (running) v.ran += Math.min(moved, 8);
    const frame = pose ?? (running ? `corre${Math.floor(v.ran / STRIDE) % 8}` : still);
    if (v.sprite.frame.name !== frame) v.sprite.setFrame(frame, false, false);
    v.sprite.setPosition(x, y).setDepth(y).setFlipX(left);
    v.shadow.setPosition(x, y).setDepth(DEPTH.ground + 3);
  }

  private drawMe(dt: number): void {
    const { run, me } = this;
    this.kicked = Math.max(0, this.kicked - dt);
    let pose: string | null = null;
    if (run.phase === 'party' || run.phase === 'won') pose = `gana${Math.floor(this.clock * 5) % 2}`;
    else if (run.phase === 'lost') pose = 'triste';
    else if (run.stun > 0.9) pose = 'sentado';
    else if (run.stun > 0) pose = 'resbala';
    else if (this.kicked > 0) pose = 'patea';
    this.place(me, run.x, run.y, dt, run.facing < 0, pose);
    this.mark.setPosition(run.x, run.y).setAlpha(0.65 + 0.25 * Math.sin(this.clock * 6));
  }

  private drawOthers(dt: number): void {
    const { run } = this;
    const lost = run.phase === 'lost';
    run.rivals.forEach((r, i) => {
      const pose = lost ? 'gana0' : run.phase !== 'play' ? 'quieto' : r.state === 'tell' ? 'avisa' : r.state === 'lunge' ? 'barrida' : r.state === 'down' ? 'sentado' : null;
      this.place(this.rivals[i], r.x, r.y, dt, r.facing < 0, pose);
      this.tells[i].setVisible(this.state === 'ride' && r.state === 'tell').setPosition(r.x, r.y - 54);
      if (r.state === 'lunge' && Math.random() < dt * 30) this.dust(r.x, r.y, 1);
    });
    this.dived = Math.max(0, this.dived - dt);
    const { keeper } = run;
    const pose = run.phase === 'party' || run.phase === 'won' ? 'triste' : this.dived > 0 ? 'vuela' : `ataja${Math.floor(this.clock * 4) % 2}`;
    this.place(this.keeper, keeper.x, keeper.y, dt, true, pose);
  }

  private drawBall(dt: number): void {
    const { run, ball } = this;
    const b = run.ball;
    const shown = b.state !== 'gone';
    ball.setVisible(shown);
    this.ballShadow.setVisible(shown);
    // Lo que va por el aire es sólo dibujo: la mecánica es en el piso.
    const speed = b.state === 'mine' ? Math.hypot(run.vx, run.vy) : Math.hypot(b.vx, b.vy);
    const way = (b.state === 'mine' ? run.vx : b.vx) < 0 ? -1 : 1;
    this.rolled += way * speed * dt;
    const up = b.state === 'shot' && b.vx > 0 ? Math.min(11, Math.max(0, b.vx - 90) * 0.05) : 0;
    const turn = ((Math.floor(this.rolled / 5.2) % 6) + 6) % 6;
    const frame = `${b.mud > 0 ? 'barro' : 'pelota'}${turn}`;
    if (ball.frame.name !== frame) ball.setFrame(frame, false, false);
    ball.setPosition(b.x, b.y + 1 - up).setDepth(b.y + 0.5);
    this.ballShadow.setPosition(b.x, b.y + 1).setDepth(DEPTH.ground + 3);
    const x = b.x - this.camX;
    const off = shown && this.state === 'ride' && (x < -6 || x > GAME_WIDTH + 6);
    this.finder.setVisible(off).setPosition(x < 0 ? 14 : GAME_WIDTH - 14, Phaser.Math.Clamp(b.y - LOOK_DOWN, 60, 240)).setAlpha(0.6 + 0.4 * Math.sin(this.clock * 9));
  }

  private drawCar(dt: number): void {
    const { car } = this.run;
    if (!car) {
      this.carView?.container.destroy();
      this.carView = null;
      this.carShadow.setVisible(false);
      this.warning.setVisible(false);
      return;
    }
    if (!this.carView) {
      const id = CARS[car.look % CARS.length];
      this.carView = new VehicleView(this, VEHICLE_ART[id], TRAFFIC_MODEL_BY_ID[id]);
      this.carView.startBehavior();
    }
    const { speed } = PICADO.car;
    const y = car.y + 10;
    this.carView.place(car.x, y, car.dir);
    this.carView.update(dt, { speed: car.wait > 0 ? 0 : speed, accel: 0, odometer: Math.abs(car.x), stopped: 0 }, car.x, y);
    this.carShadow.setVisible(true).setPosition(car.x, y).setDepth(y - 1);
    const x = car.x - this.camX;
    const coming = this.state === 'ride' && (car.dir < 0 ? x > GAME_WIDTH + 30 : x < -30);
    this.warning.setVisible(coming && this.clock % 0.4 < 0.27).setPosition(car.dir < 0 ? GAME_WIDTH - 48 : 48, car.y - LOOK_DOWN - 8);
  }

  private drawHud(dt: number): void {
    const { run, bar } = this;
    this.countText.setText(`${run.goals}/${PICADO.goals}`);
    this.coinText.setText(String(run.coins));
    const t = run.left / PICADO.time;
    const low = run.left < HUNGRY;
    bar.clear().fillStyle(0x3a2d49, 1).fillRoundedRect(150, 12, 184, 10, 4);
    if (t > 0.03) bar.fillStyle(low && this.clock % 0.5 < 0.25 ? 0xffffff : low ? 0xff5a4a : 0xffd23f, 1).fillRoundedRect(150, 12, 184 * t, 10, 4);
    this.plate.setAngle(low ? 8 * Math.sin(this.clock * 14) : 0);
    if (this.state !== 'ride') return;
    this.tick -= dt;
    if (!low) return;
    if (!this.called) {
      this.called = true;
      this.shout('¡YA ESTÁ LA COMIDAAA!', 0xffd23f);
    }
    if (this.tick <= 0) {
      this.tick = 1;
      audio.play('click');
    }
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): PicadoRun {
    return this.run;
  }
}
