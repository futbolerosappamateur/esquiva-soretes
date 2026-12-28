import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { dogAt, gateShut, glide, MinigolfRun, type MinigolfEvent } from '../minigolf/MinigolfRun';
import { GOLF, type Box } from '../minigolf/minigolfTuning';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'canteros', 'cosas'] as const;
const PIECES = ['fondo'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof PIECES)[number]) => `minigolf-${name}`;
const BARRIO = 'parque-chacabuco';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0x6fe07a];
/** La barra de la fuerza, en el caminito. */
const METER = { x: 160, y: 239, w: 160, h: 9 };

const T = {
  title: 'EL MINIGOLF DEL PARQUE',
  how: 'NUEVE HOYOS: NO TE PASES DE LOS GOLPES DE CADA UNO',
  keys: 'FLECHAS: APUNTÁS · ESPACIO: LARGÁS LA BARRA Y LE PEGÁS\nLOS SORETES Y EL AGUA TE DEVUELVEN LA PELOTA',
  touch: 'JOYSTICK: APUNTÁS · BOTÓN: LARGÁS LA BARRA Y LE PEGÁS\nLOS SORETES Y EL AGUA TE DEVUELVEN LA PELOTA',
  won: '¡CAMPEÓN DEL PARQUE!',
  lost: 'TE QUEDASTE SIN GOLPES',
  aim: 'APUNTÁ PARA LOS COSTADOS Y APRETÁ',
  power: 'APRETÁ DE NUEVO PARA PEGARLE',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Parque Chacabuco: nueve hoyos de minigolf entre canteros,
 * arena, molinos y soretes (suelto, con ?prueba=minigolf, en desarrollo o con
 * ?debug). La mecánica está en src/minigolf; acá sólo se dibuja y suena.
 */
export class MinigolfScene extends EspecialScene {
  private run!: MinigolfRun;
  private me!: Phaser.GameObjects.Sprite;
  private ballImg!: Img;
  private flag!: Img;
  /** Lo que se cambia con cada hoyo. */
  private set: Phaser.GameObjects.GameObject[] = [];
  private coinImg: Phaser.GameObjects.Sprite | null = null;
  private door: Img | null = null;
  private blades: Img | null = null;
  private dog: Img | null = null;
  private guide!: Phaser.GameObjects.Graphics;
  private meter!: Phaser.GameObjects.Graphics;
  private hearts: Img[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private holeText!: Phaser.GameObjects.BitmapText;
  private hitText!: Phaser.GameObjects.BitmapText;
  private hint!: Phaser.GameObjects.BitmapText;
  private left = false;
  private follow = -9;
  private ouch = -9;
  private yay = -9;

  constructor() {
    super(SCENES.MINIGOLF);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/minigolf/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of PIECES) if (!this.textures.exists(art(name))) this.load.image(art(name), url(name));
    loadAnimalArt(this, ['perra-negra']);
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const name of PIECES) this.textures.get(art(name)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const name of [...SHEETS, ...PIECES]) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new MinigolfRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { set: [], hearts: [], coinImg: null, door: null, blades: null, dog: null, left: false, follow: -9, ouch: -9, yay: -9 });
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#5fae48');
    fitToTexture(this.add.image(0, 0, art('fondo'))).setOrigin(0);
    this.guide = this.add.graphics().setDepth(90);
    this.ballImg = this.thing('pelota');
    this.flag = this.thing('bandera0').setOrigin(5 / 30, 42 / 44);
    this.me = standUp(this.add.sprite(0, 0, art('yo'), 'base0'), { x: 0.5, y: 1 }, 1);
    this.createHud();
    this.setHole();
    this.me.setPosition(...this.stand());
    this.showIntro({ ...T, y: 180 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  /** Los canteros, el agua, los soretes y todo lo del hoyo que empieza. */
  private setHole(): void {
    const h = this.run.now;
    this.set.forEach((o) => o.destroy());
    Object.assign(this, { set: [], door: null, blades: null, dog: null });
    const keep = <T extends Phaser.GameObjects.GameObject>(o: T): T => (this.set.push(o), o);
    const lay = (kind: string, boxes: readonly Box[] | undefined, depth: number) => boxes?.forEach(([x0, y0, x1, y1]) => keep(fitToTexture(this.add.image((x0 + x1) / 2, (y0 + y1) / 2, art('canteros'), `${kind}${x1 - x0}x${y1 - y0}`)).setDepth(depth)));
    lay('arena', h.sand, 1);
    lay('agua', h.water, 2);
    lay('seco', h.walls, 4);
    // Entre los dos charcos, el puentecito.
    if (h.water?.length === 2) keep(this.thing('puente', (h.water[0][0] + h.water[0][2]) / 2, 137, 3));
    keep(this.thing('hoyo', h.cup.x, h.cup.y, 5));
    for (const s of h.soretes) keep(this.thing('sorete', s.x, s.y - 4, 100 + s.y));
    for (const p of h.pots ?? []) keep(this.thing('maceta', p.x, p.y - 7, 100 + p.y));
    if (h.gate) {
      const [x0, y0, x1, y1] = h.gate.box;
      this.door = keep(this.thing('puerta', (x0 + x1) / 2, (y0 + y1) / 2, 6));
      keep(this.thing('molino', (x0 + x1) / 2, y0 - 26, 100 + y0));
      this.blades = keep(this.thing('aspas', (x0 + x1) / 2, y0 - 35, 101 + y0));
    }
    if (h.dog) {
      const a = ANIMAL_ART['perra-negra'];
      this.dog = keep(this.add.image(0, 0, a.key, a.anims.caminar.frames[0]).setOrigin(a.anchor.x / a.canvas.w, a.anchor.y / a.canvas.h).setScale(1.35 / ANIMAL_PPU));
    }
    this.coinImg = keep(fitToTexture(this.add.sprite(h.coin.x, h.coin.y, TEX.coin)).setDepth(100 + h.coin.y).play(COIN_SPIN.key));
    this.flag.setPosition(h.cup.x, h.cup.y).setDepth(100 + h.cup.y);
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 48, 22, 5).fillRoundedRect(56, 4, 92, 22, 5).fillRoundedRect(152, 4, 74, 22, 5).fillRoundedRect(230, 4, 108, 22, 5);
    fitToTexture(this.add.image(16, 15, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 27, 15, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.hearts = Array.from({ length: GOLF.lives }, (_, i) => this.thing('corazon', 68 + i * 17, 15, DEPTH.overlay));
    this.holeText = addText(this, 189, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.hitText = addText(this, 284, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.meter = this.add.graphics().setDepth(DEPTH.overlay);
    this.hint = addText(this, GAME_WIDTH / 2, METER.y + 20, '', { ...HUD, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, press })) this.react(e);
  }

  private react(e: MinigolfEvent): void {
    const { run } = this;
    const { ball } = run;
    switch (e.type) {
      case 'hole':
        this.setHole();
        this.ballImg.setVisible(true);
        // El del primero espera a que se vaya el «¡DALE!».
        this.time.delayedCall(run.hole ? 0 : 1000, () => this.state === 'ride' && this.shout(run.now.name, 0xffd23f));
        break;
      case 'power':
        audio.play('click');
        break;
      case 'swing':
        audio.play('dodge');
        break;
      case 'hit':
        this.follow = this.clock;
        audio.play('drumStick');
        break;
      case 'coin':
        audio.play('coin');
        this.coinImg?.setVisible(false);
        this.float(run.now.coin.x, run.now.coin.y - 12, `+${GOLF.coins.coin}`, 0xffe14d);
        break;
      case 'bump':
        this.bump(e);
        break;
      case 'stop':
        break;
      case 'extra':
        this.ouch = this.clock;
        audio.play('lifeLost');
        this.float(this.me.x, this.me.y - 46, '¡GOLPE DE MÁS!', 0xff8a6a);
        break;
      case 'sunk': {
        this.yay = this.clock;
        audio.play('missionDone');
        this.ballImg.setVisible(false);
        const words = e.strokes === 1 ? '¡HOYO EN UNO!' : e.strokes < e.par ? '¡GOLAZO!' : e.strokes === e.par ? '¡ADENTRO!' : '¡AL FIN!';
        this.shout(words, 0x6fe07a);
        this.float(ball.x, ball.y - 40, `+${e.coins}`, 0xffe14d);
        if (e.strokes < e.par) audio.play('bonus');
        break;
      }
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private bump(e: Extract<MinigolfEvent, { type: 'bump' }>): void {
    switch (e.what) {
      case 'wall':
      case 'gate':
        if (e.force > 12) audio.play(e.what === 'gate' ? 'plate' : 'land');
        break;
      case 'pot':
        audio.play('drumHand');
        break;
      case 'dog':
        audio.play('woof');
        this.float(e.x, e.y - 22, '¡GUAU!', 0xffffff);
        break;
      case 'water':
        audio.play('splash');
        this.splash('chapoteo', e.x, e.y - 8);
        this.float(e.x, e.y - 26, '¡AL AGUA!', 0xa8e8ff);
        break;
      case 'sorete':
        audio.play('splat');
        this.splash('salpicon', e.x, e.y);
        this.float(e.x, e.y - 24, '¡PUAJ!', 0xffb08a);
        this.cameras.main.shake(110, 0.003);
        break;
      case 'sunk':
        audio.play('checkpoint');
        break;
    }
  }

  private splash(frame: string, x: number, y: number): void {
    const img = this.thing(frame, x, y, 100 + y + 12);
    const size = img.scale;
    this.tweens.add({ targets: img, scale: { from: size * 0.4, to: size }, duration: 140, ease: 'Back.out' });
    this.tweens.add({ targets: img, alpha: 0, delay: 500, duration: 350, onComplete: () => img.destroy() });
  }

  private float(x: number, y: number, text: string, color: number): void {
    const t = addText(this, Phaser.Math.Clamp(x, 66, GAME_WIDTH - 66), y, text, { ...HUD, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 10, duration: 900, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 650, duration: 250 });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    audio.play(won ? 'victory' : 'gameOver');
    this.hint.setVisible(false);
    if (won) {
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(CONFETTI[i % CONFETTI.length]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 290, angle: 500, delay: Math.random() * 500, duration: 1300 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    }
    this.time.delayedCall(1700, () => {
      const total = run.card.reduce((n, k) => n + k, 0);
      const detail = `${run.card.length} HOYOS EN ${total} GOLPES · DE MÁS: ${run.faults}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail: detail, y: 100 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    const h = run.now;
    this.ballImg.setPosition(run.ball.x, run.ball.y - 1).setDepth(99 + run.ball.y);
    this.flag.setFrame(`bandera${Math.floor(this.clock * 3) % 2}`, false, false);
    this.door?.setAlpha(gateShut(h, run.time) ? 1 : 0.18);
    // Las aspas giran más rápido con el paso abierto.
    if (this.blades) this.blades.angle += dt * (gateShut(h, run.time) ? 30 : 190);
    const dog = dogAt(h, run.time);
    if (this.dog && dog) {
      const walk = ANIMAL_ART['perra-negra'].anims.caminar;
      this.dog.setPosition(dog.x, dog.y + 10).setDepth(100 + dog.y).setFlipX(dog.dir < 0).setFrame(walk.frames[Math.floor(this.clock * walk.fps) % walk.frames.length], false, false);
    }
    this.drawMe(dt);
    this.drawGuide();
    this.drawHud();
  }

  /** Dónde se para para pegarle: atrás de la pelota. */
  private stand(): [number, number] {
    const { ball, angle } = this.run;
    const c = Math.cos(angle);
    if (Math.abs(c) > 0.12) this.left = c < 0;
    return [ball.x + (this.left ? 12 : -12), ball.y + 1];
  }

  private drawMe(dt: number): void {
    const { run, me } = this;
    if (run.phase === 'aim' || run.phase === 'power') {
      const [x, y] = this.stand();
      const k = 1 - Math.exp(-dt * 10);
      me.setPosition(me.x + (x - me.x) * k, me.y + (y - me.y) * k);
    }
    let frame = `base${Math.floor(this.clock * 2.4) % 2}`;
    if (this.state === 'end') frame = run.phase === 'won' ? `gana${Math.floor(this.clock * 5) % 2}` : 'triste';
    else if (run.phase === 'rest' || this.clock - this.yay < 0.6) frame = `gana${Math.floor(this.clock * 5) % 2}`;
    else if (this.clock - this.ouch < 0.7) frame = 'uy';
    else if (run.phase === 'swing') frame = 'tira0';
    else if (run.phase === 'roll') frame = this.clock - this.follow < 0.6 ? 'tira1' : 'base0';
    if (me.frame.name !== frame) me.setFrame(frame, false, false);
    me.setFlipX(this.left).setDepth(100 + me.y);
  }

  /** Los puntitos: para dónde sale y el primer rebote. */
  private drawGuide(): void {
    const { run, guide } = this;
    guide.clear();
    if (this.state !== 'ride' || (run.phase !== 'aim' && run.phase !== 'power')) return;
    const still = { ...run.now, gate: undefined, dog: undefined, soretes: [], water: undefined };
    const b = { x: run.ball.x, y: run.ball.y, vx: Math.cos(run.angle), vy: Math.sin(run.angle) };
    const from = 12 + ((this.clock * 20) % 12);
    let next = from;
    for (let d = 0; d < 190; d += 2) {
      const v = Math.hypot(b.vx, b.vy) || 1;
      Object.assign(b, { vx: (b.vx / v) * 240, vy: (b.vy / v) * 240 });
      glide(b, still, 0, 1 / 120);
      if (d < next) continue;
      next += 12;
      const k = 1 - d / 200;
      guide.fillStyle(0x1f4a24, 0.5 * k).fillCircle(b.x, b.y + 1, 2.4).fillStyle(0xffffff, 0.95 * k).fillCircle(b.x, b.y, 1.9);
    }
  }

  private drawHud(): void {
    const { run, meter } = this;
    this.coinText.setText(String(run.coins));
    this.holeText.setText(`HOYO ${run.hole + 1}/${run.holes.length}`);
    const { par } = run.now;
    const hit = run.phase === 'aim' || run.phase === 'power' || run.phase === 'swing' ? run.strokes + 1 : run.strokes;
    this.hitText.setText(`GOLPE ${Math.max(1, hit)} DE ${par}`).setTint(hit > par ? 0xff8a6a : 0xffffff);
    this.hearts.forEach((h, i) => (i < run.lives ? h.clearTint().setAlpha(1) : h.setTintFill(0x4a3657).setAlpha(0.8)));
    const aiming = this.state === 'ride' && run.phase === 'aim';
    const charging = this.state === 'ride' && (run.phase === 'power' || run.phase === 'swing');
    this.hint.setVisible((aiming || run.phase === 'power') && run.hole < 2).setText(aiming ? T.aim : T.power);
    meter.clear();
    if (!aiming && !charging) return;
    const { x, y, w, h } = METER;
    meter.fillStyle(0x120c18, 0.75).fillRoundedRect(x - 5, y - 4, w + 10, h + 8, 5).fillStyle(0x3a2d49, 1).fillRoundedRect(x, y, w, h, 3);
    if (run.power > 0.02) meter.fillStyle(run.power > 0.8 ? 0xff5a4a : run.power > 0.5 ? 0xffb03a : 0x6fe07a, 1).fillRoundedRect(x, y, w * run.power, h, 3);
    meter.fillStyle(0xffffff, 0.45);
    for (const k of [0.25, 0.5, 0.75]) meter.fillRect(x + w * k - 0.5, y, 1, h);
    if (charging) meter.fillStyle(0xffd23f, 1).fillRect(x + w * run.power - 1, y - 1, 3, h + 2);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): MinigolfRun {
    return this.run;
  }
}
