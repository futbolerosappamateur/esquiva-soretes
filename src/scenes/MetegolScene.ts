import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture, logicalPoint } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { isTouchPrimary } from '../input/device';
import { MetegolRun, type MetegolEvent } from '../metegol/MetegolRun';
import { JUEGO, MESA, VARILLAS, type Side } from '../metegol/metegolTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'yo', 'gente'] as const;
const ROOM = 'salon';
const art = (name: (typeof SHEETS)[number] | typeof ROOM) => `metegol-${name}`;
const BARRIO = 'villa-pueyrredon';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xe8432f, 0xffd23f, 0x3f8fc0, 0xffffff, 0x4fae6a];
/** Los que juegan y los que miran, parados atrás de la mesa. */
const [ME_X, RIVAL_X, FEET] = [128, 352, 74];
/** Lo rápido que sube y baja la altura elegida con el teclado o el joystick. */
const AIM_SPEED = 210;

const T = {
  title: 'EL METEGOL DEL CLUB',
  how: 'SOS LOS ROJOS Y ATACÁS PARA LA DERECHA. ¡GANA EL QUE HACE CUATRO!',
  keys: 'FLECHAS O MOUSE: MOVÉS A TODOS · ESPACIO O CLIC: PATEÁS\nCON LA PUNTA DEL PIE SALE CRUZADA · OJO CON LA PALOMA',
  touch: 'JOYSTICK: MOVÉS A TODOS · BOTÓN: PATEÁS\nCON LA PUNTA DEL PIE SALE CRUZADA · OJO CON LA PALOMA',
  won: '¡CAMPEONES DEL CLUB!',
  lost: 'GANARON LOS AZULES',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Villa Pueyrredón: la final de metegol (suelto, con
 * ?prueba=metegol, en desarrollo o con ?debug). La mecánica está en
 * src/metegol; acá sólo se dibuja, suena y se toca.
 */
export class MetegolScene extends EspecialScene {
  private run!: MetegolRun;
  private aim: number = MESA.mid;
  private men: Img[][] = [];
  private handles: Img[] = [];
  private ball!: Img;
  private shade!: Phaser.GameObjects.Graphics;
  private pigeon!: Img;
  private me!: Img;
  private rival!: Img;
  private crowd: { img: Img; name: string }[] = [];
  private poops = new Map<object, Img>();
  private coins = new Map<object, Img>();
  private coinText!: Phaser.GameObjects.BitmapText;
  private goalText!: Phaser.GameObjects.BitmapText;
  private was = false;
  private mouseY = -1;
  private spin = 0;
  /** El festejo o la bronca, y lo que dura. */
  private mood: { side: Side | null; time: number } = { side: null, time: 0 };

  constructor() {
    super(SCENES.METEGOL);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/metegol/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    if (!this.textures.exists(art(ROOM))) this.load.image(art(ROOM), url(ROOM));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(art(ROOM)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [...SHEETS, ROOM].map((n) => art(n as typeof ROOM))) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new MetegolRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { aim: MESA.mid, was: false, mouseY: -1, spin: 0, mood: { side: null, time: 0 }, poops: new Map(), coins: new Map() });
    this.startSpecial(true);
    fitToTexture(this.add.image(0, 0, art(ROOM))).setOrigin(0).setDepth(0);
    // Los que juegan quedan atrás de la mesa: se los ve de la cintura para arriba.
    const stand = (sheet: 'yo' | 'gente', frame: string, x: number, flip: boolean) => fitToTexture(this.add.image(x, FEET, art(sheet), frame)).setOrigin(30 / 66, 76 / 80).setFlipX(flip).setDepth(1);
    this.me = stand('yo', 'mira', ME_X, false);
    this.rival = stand('gente', 'rival-mira', RIVAL_X, true);
    this.crowd = [
      { img: stand('gente', 'siestero-mira', 206, false), name: 'siestero' },
      { img: stand('gente', 'tejedora-mira', 274, true), name: 'tejedora' },
    ];
    this.crowd.concat({ img: this.me, name: '' }, { img: this.rival, name: '' }).forEach(({ img }) => this.behindTable(img));
    this.shade = this.add.graphics().setDepth(3);
    this.men = VARILLAS.map((v) => {
      const bar = fitToTexture(this.add.image(v.x, 162, art('cosas'), 'varilla')).setDepth(6);
      bar.setDisplaySize(bar.displayWidth, 214);
      return Array.from({ length: v.men }, () => this.thing(`${v.side}0`, v.x, 0, 7).setOrigin(13 / 32, 0.5).setFlipX(v.side === 'rival'));
    });
    this.handles = VARILLAS.map((v) => this.thing('mango', v.x, 0, 9));
    this.ball = this.thing('pelota', 0, 0, 5);
    this.pigeon = this.thing('paloma0', -60, 60, 20).setVisible(false);
    this.createHud();
    this.showIntro({ ...T, y: 150 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 8): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }
  /** Corta el dibujo donde empieza la mesa. */
  private behindTable(img: Img): void {
    const hide = this.make.graphics({}, false).fillRect(0, 0, GAME_WIDTH, 58);
    img.setMask(hide.createGeometryMask());
  }

  private createHud(): void {
    const box = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    box.fillStyle(0x120c18, 0.62).fillRoundedRect(4, 20, 46, 18, 5).fillRoundedRect(208, 2, 64, 19, 5);
    fitToTexture(this.add.image(16, 29, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 29, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    box.fillStyle(0xe8432f, 1).fillCircle(218, 11.5, 5).fillStyle(0x3f8fc0, 1).fillCircle(262, 11.5, 5);
    this.goalText = addText(this, 240, 11.5, '0 - 0', { ...HUD, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    let kick = press;
    // Con el mouse, los jugadores van a donde está el puntero.
    if (!isTouchPrimary()) {
      const p = this.input.activePointer;
      const { y } = logicalPoint(p);
      if (y !== this.mouseY) {
        if (this.mouseY >= 0) this.aim = y;
        this.mouseY = y;
      }
      if (p.isDown && !this.was) kick = true;
      this.was = p.isDown;
    }
    this.aim = Phaser.Math.Clamp(this.aim + this.controls.moveY * AIM_SPEED * dt, MESA.y0 + 10, MESA.y1 - 10);
    for (const e of this.run.step(dt, this.aim, kick)) this.react(e);
  }

  private react(e: MetegolEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'swing':
        audio.play('jump');
        break;
      case 'kick':
        audio.play('land');
        this.puff(e.x, e.y);
        break;
      case 'block':
      case 'wall':
        audio.play('click');
        break;
      case 'coin': {
        audio.play('coin', run.coins % 8);
        const coin = fitToTexture(this.add.image(e.x, e.y, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
        this.tweens.add({ targets: coin, x: 16, y: 30, duration: 450, ease: 'Quad.In', onComplete: () => coin.destroy() });
        break;
      }
      case 'drop':
        this.fly(e.x, e.y);
        break;
      case 'splat': {
        audio.play('splat');
        const spot = this.thing('mancha', e.x, e.y, 4);
        this.tweens.add({ targets: spot, alpha: 0, delay: 1800, duration: 700, onComplete: () => spot.destroy() });
        this.floating(e.x, e.y - 14, '¡PUAJ!', 0xffb08a);
        break;
      }
      case 'goal': {
        const mine = e.side === 'me';
        this.mood = { side: e.side, time: JUEGO.rest };
        audio.play(mine ? 'missionDone' : 'scared');
        this.cameras.main.shake(180, 0.004);
        const last = run.goals[e.side] === JUEGO.goles - 1;
        if (mine) this.confetti(14);
        this.shout(mine ? '¡GOOOL!' : 'GOL DE ELLOS', mine ? 0x6fe07a : 0xffb08a, mine ? 3 : 2);
        if (last) this.time.delayedCall(800, () => run.phase === 'rest' && this.shout(mine ? '¡FALTA UNO!' : '¡CUIDADO, LES FALTA UNO!', mine ? 0xffe14d : 0xffb08a, 2));
        break;
      }
      case 'serve':
        audio.play('click');
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private puff(x: number, y: number): void {
    const ring = this.add.circle(x, y, 5).setStrokeStyle(1.6, 0xffffff, 0.8).setDepth(8);
    this.tweens.add({ targets: ring, scale: 2.4, alpha: 0, duration: 220, onComplete: () => ring.destroy() });
  }

  /** La paloma pasa y deja caer lo suyo. */
  private fly(x: number, y: number): void {
    const from = x < GAME_WIDTH / 2 ? GAME_WIDTH + 40 : -40;
    audio.play('abilityReady');
    this.tweens.killTweensOf(this.pigeon);
    this.pigeon.setVisible(true).setPosition(from, y - 24).setFlipX(from > 0);
    this.tweens.add({ targets: this.pigeon, x: from > 0 ? -40 : GAME_WIDTH + 40, duration: 1700, onComplete: () => this.pigeon.setVisible(false) });
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, x, y, text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: y - 18, alpha: 0, delay: 200, duration: 650, onComplete: () => t.destroy() });
  }

  private confetti(n: number): void {
    for (let i = 0; i < n; i++) {
      const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(CONFETTI[i % CONFETTI.length]).setDepth(DEPTH.effects);
      this.tweens.add({ targets: bit, y: 290, angle: 500, delay: Math.random() * 400, duration: 1200 + Math.random() * 1200, onComplete: () => bit.destroy() });
    }
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    audio.play(won ? 'victory' : 'gameOver');
    if (won) this.confetti(40);
    this.time.delayedCall(2400, () => {
      const detail = `${run.goals.me} A ${run.goals.rival} · TIROS: ${run.shots} · TIEMPO: ${Math.round(run.time)} S`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 140 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run, clock } = this;
    this.mood.time = Math.max(0, this.mood.time - dt);
    const b = run.ball;
    this.shade.clear().fillStyle(0x0c2a14, 0.28);
    VARILLAS.forEach((v, i) => {
      const kick = run.kicking[v.side] > 0;
      run.men(i).forEach((y, k) => {
        this.men[i][k].setFrame(`${v.side}${kick ? 1 : 0}`).setY(y);
        this.shade.fillEllipse(v.x + 3, y + 5, 20, 16);
      });
      // El mango asoma del lado de quien maneja: los tuyos, abajo; los de ellos, arriba.
      this.handles[i].setY((v.side === 'me' ? 262 : 63) + run.offs[i] * 0.12);
    });
    if (run.phase === 'play') this.shade.fillEllipse(b.x + 2, b.y + 4, 11, 8);
    this.spin += (Math.hypot(b.vx, b.vy) * dt * Math.sign(b.vx || 1)) / 5;
    this.ball.setFrame(run.dirty > 0 ? 'embarrada' : 'pelota').setPosition(b.x, b.y).setRotation(this.spin * 0.5);
    this.ball.setVisible(run.phase === 'play');

    this.sync(this.poops, run.soretes, (p) => {
      const img = this.thing('sorete', p.x, p.y, 4);
      const size = img.scaleX;
      img.setScale(size * 2.4).setAlpha(0);
      this.tweens.add({ targets: img, scale: size, alpha: 1, delay: 500, duration: 300, ease: 'Quad.In' });
      return img;
    });
    this.sync(this.coins, run.loose, (p) => fitToTexture(this.add.image(p.x, p.y, TEX.coin, COIN_SPIN.frames[0])).setDepth(4));
    const frame = COIN_SPIN.frames[Math.floor(clock * 9) % COIN_SPIN.frames.length];
    for (const coin of this.coins.values()) coin.setFrame(frame);
    if (this.pigeon.visible) this.pigeon.setFrame(`paloma${Math.floor(clock * 9) % 2}`);

    // Las caras.
    const over = this.state === 'end';
    const glad: Side | null = over ? (run.phase === 'won' ? 'me' : 'rival') : this.mood.time > 0 ? this.mood.side : null;
    this.me.setFrame(over ? (glad === 'me' ? `gana${Math.floor(clock * 5) % 2}` : 'triste') : glad === 'me' ? 'bien' : glad ? 'uy' : 'mira');
    this.rival.setFrame(glad === 'rival' ? 'rival-bien' : glad ? 'rival-uy' : 'rival-mira');
    const jump = (on: boolean, k: number) => (on ? Math.abs(Math.sin(clock * 9 + k)) * 5 : 0);
    this.me.setY(FEET - jump(glad === 'me', 0));
    this.rival.setY(FEET - jump(glad === 'rival', 0));
    this.crowd.forEach(({ img, name }, k) => img.setFrame(`${name}-${glad === 'me' ? 'bien' : 'mira'}`).setY(FEET - jump(glad === 'me', k + 1)));
    this.coinText.setText(String(run.coins));
    this.goalText.setText(`${run.goals.me} - ${run.goals.rival}`);
  }

  /** Un dibujo por cada cosa de la mesa: pone los que faltan y saca los que sobran. */
  private sync(shown: Map<object, Img>, list: { x: number; y: number }[], make: (p: { x: number; y: number }) => Img): void {
    for (const p of list) if (!shown.has(p)) shown.set(p, make(p));
    for (const [p, img] of shown) {
      if (list.includes(p as { x: number; y: number })) continue;
      this.tweens.killTweensOf(img);
      img.destroy();
      shown.delete(p);
    }
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): MetegolRun {
    return this.run;
  }
}
