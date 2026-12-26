import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { BochasRun, type Ball, type BochasEvent, type Coin, type Side } from '../bochas/BochasRun';
import { BOCHAS } from '../bochas/bochasTuning';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { URBAN_ART, URBAN_KEYS } from '../data/urban';
import { COIN_SPIN, FX_FRAMES, NPC_ANIM, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';
import { EspecialScene, HUD } from './EspecialScene';

const DIR = 'assets/bochas';
const ART = { yo: 'bochas-yo', el: 'bochas-roque', things: 'bochas-cosas' } as const;
const FILES: Record<keyof typeof ART, string> = { yo: 'yo', el: 'roque', things: 'cosas' };
const COURT = 'bochas-cancha';
const GROUPS: ArtGroup[] = ['people', 'level'];
const { court, from } = BOCHAS;
/** Dónde se para el que tira y dónde espera el otro (los pies). */
const SPOT = { throws: { x: 42, y: 174 }, waits: { x: 25, y: 121 } };
const METER = { x: 160, y: 238, w: 160, h: 11 };
const TINT: Record<Side, number> = { yo: 0xffd23f, el: 0x6fa8ff };
const PUBLIC = [
  { look: 'abuelo', x: 176 },
  { look: 'vecina', x: 205 },
  { look: 'mate', x: 318 },
  { look: 'lady', x: 346 },
];

const T = {
  title: 'LAS BOCHAS',
  how: 'DEJÁ TUS BOCHAS MÁS CERCA DEL BOCHÍN QUE DON ROQUE',
  keys: 'ARRIBA Y ABAJO: APUNTÁS · ESPACIO: EMPIEZA LA BARRA\nESPACIO OTRA VEZ: TIRÁS. A 5 PUNTOS.',
  touch: 'IZQUIERDA: APUNTÁS · DERECHA: EMPIEZA LA BARRA\nDERECHA OTRA VEZ: TIRÁS. A 5 PUNTOS.',
  won: '¡LE GANASTE A DON ROQUE!',
  lost: '¡GANÓ DON ROQUE!',
  mine: 'TU TIRO',
  his: 'TIRA DON ROQUE',
  aim: 'APUNTÁ',
  power: 'TIRÁ CUANDO LLEGUE AL BOCHÍN',
};

type Img = Phaser.GameObjects.Image;
interface BallView {
  ball: Ball;
  img: Img;
  rolled: number;
  x: number;
  y: number;
}

/**
 * El segundo nivel especial de Versalles: un partido de bochas contra Don Roque
 * (suelto, con ?prueba=bochas, en desarrollo o con ?debug). La mecánica está en
 * src/bochas; acá sólo se dibuja y suena.
 */
export class BochasScene extends EspecialScene {
  private run!: BochasRun;
  private who!: Record<Side, Phaser.GameObjects.Sprite>;
  private balls = new Map<number, BallView>();
  private spots: Img[] = [];
  private coinViews = new Map<Coin, Phaser.GameObjects.Sprite>();
  private dog!: Img;
  private guide!: Phaser.GameObjects.Graphics;
  private marks!: Phaser.GameObjects.Graphics;
  private meter!: Phaser.GameObjects.Graphics;
  private jackMark!: Img;
  private hint!: Phaser.GameObjects.BitmapText;
  private secs!: Phaser.GameObjects.BitmapText;
  private turnText!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private pointTexts!: Record<Side, Phaser.GameObjects.BitmapText>;
  private pips!: Record<Side, Img[]>;
  private crowd: Phaser.GameObjects.Sprite[] = [];
  /** Lo que falta para que baje el brazo quien acaba de tirar (s). */
  private follow = 0;

  constructor() {
    super(SCENES.BOCHAS);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    for (const [name, key] of Object.entries(ART)) {
      const path = `${DIR}/${FILES[name as keyof typeof ART]}@${scale}`;
      if (!this.textures.exists(key)) this.load.atlas(key, `${path}.webp`, atlasData(`${path}.json`));
    }
    if (!this.textures.exists(COURT)) this.load.image(COURT, `${DIR}/cancha@${scale}.webp`);
    loadAnimalArt(this, ['perra-negra']);
    queueArt(this, ...GROUPS);
    queueUrbanAtlas(this, 'urbanos');
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(COURT).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [COURT, ...Object.values(ART)]) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { balls: new Map(), spots: [], coinViews: new Map(), crowd: [], follow: 0 });
    this.run = new BochasRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.createClub();
    this.marks = this.add.graphics().setDepth(90);
    this.guide = this.add.graphics().setDepth(91);
    const player = (key: string, at: { x: number; y: number }) => standUp(this.add.sprite(at.x, at.y, key, 'quieto'), { x: 0.5, y: 1 });
    this.who = { yo: player(ART.yo, SPOT.throws), el: player(ART.el, SPOT.waits) };
    const art = ANIMAL_ART['perra-negra'];
    this.dog = this.add.image(0, 0, art.key, art.anims.caminar.frames[0]).setOrigin(art.anchor.x / art.canvas.w, art.anchor.y / art.canvas.h).setScale(1.35 / ANIMAL_PPU).setVisible(false);
    this.setHand();
    this.createHud();
    this.showIntro({ ...T, y: 96 });
    audio.playMusic(barrioMusicKey('versalles'));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, ART.things, frame)).setDepth(depth);
  }

  private createClub(): void {
    fitToTexture(this.add.image(0, 0, COURT)).setOrigin(0).setDepth(-20);
    this.thing('ventana', 92, 61, -10);
    this.thing('ventana', 416, 61, -10);
    this.thing('cartel', 254, 45, -9);
    addText(this, 254, 45, 'CLUB SOCIAL Y DEPORTIVO AGUARIBAY', { origin: 0.5, depth: -8, color: 0xffe9a8 });
    for (let i = 0; i < 5; i++) this.thing(`parra${i % 2}`, i * 100, 26, -7).setOrigin(0, 0.2);
    for (const x of [190, 332]) this.thing('banco', x, 91, -5);
    for (const { look, x } of PUBLIC) {
      const s = standUp(this.add.sprite(x, 99, TEX.npc(look), 'walk0'), { x: 0.5, y: 1 }).setDepth(-4).setFlipX(x > 260);
      if (this.anims.exists(NPC_ANIM.idle(look))) s.play(NPC_ANIM.idle(look));
      this.crowd.push(s);
    }
  }

  /** Lo que hay en la cancha al empezar cada mano. */
  private setHand(): void {
    for (const v of this.balls.values()) v.img.destroy();
    this.balls.clear();
    for (const s of this.spots) s.destroy();
    for (const c of this.coinViews.values()) c.destroy();
    this.coinViews.clear();
    this.spots = this.run.soretes.map((s) => {
      const art = URBAN_ART[['sorete-rulo', 'sorete-monton', 'sorete-bollo'][s.look]];
      return this.add.image(s.x, s.y + 6, URBAN_KEYS.urbanos, art.frame).setOrigin(0.5, 1).setScale(0.8 / art.ppu).setDepth(100 + s.y);
    });
    for (const [i, c] of this.run.coinSpots.entries()) this.coinViews.set(c, fitToTexture(this.add.sprite(c.x, c.y, TEX.coin)).setDepth(100 + c.y).play({ key: COIN_SPIN.key, startFrame: i % 4 }));
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 54, 26, 5).fillRoundedRect(62, 4, 124, 26, 5).fillRoundedRect(190, 4, 100, 26, 5).fillRoundedRect(294, 4, 150, 26, 5);
    fitToTexture(this.add.image(16, 17, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 27, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.turnText = addText(this, 240, 17, '', { ...HUD, origin: 0.5 });
    const side = (s: Side, name: string, x: number, balls: number): Phaser.GameObjects.BitmapText => {
      addText(this, x, 17, name, { ...HUD, origin: [0, 0.5], color: TINT[s] });
      this.pips[s] = [0, 1, 2].map((i) => {
        const pip = this.thing(`${s}0`, balls + i * 13, 17, DEPTH.overlay);
        return pip.setScale(pip.scale * 0.8);
      });
      return addText(this, balls - 16, 17, '0', { ...HUD, scale: 2, origin: 0.5, color: 0xffffff });
    };
    this.pips = { yo: [], el: [] };
    this.pointTexts = { yo: side('yo', 'VOS', 70, 142), el: side('el', 'DON ROQUE', 301, 404) };
    this.meter = this.add.graphics().setDepth(DEPTH.overlay);
    this.jackMark = this.thing('bochin', 0, METER.y - 7, DEPTH.overlay + 1);
    this.hint = addText(this, GAME_WIDTH / 2, METER.y + 21, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.secs = addText(this, SPOT.throws.x, SPOT.throws.y - 60, '', { ...HUD, scale: 2, origin: 0.5, color: 0xff8a7a });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    for (const e of this.run.step(dt, { y: this.controls.moveY, press })) this.react(e);
  }

  private react(e: BochasEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'hand':
        this.setHand();
        if (run.hand > 0) this.shout(`${run.points.yo} A ${run.points.el}`, 0xffffff);
        break;
      case 'turn':
        audio.play('select');
        break;
      case 'power':
        audio.play('click');
        break;
      case 'swing':
        audio.play('dodge');
        break;
      case 'throw':
        audio.play('land');
        this.follow = 0.7;
        this.dust(e.ball.x, e.ball.y, 3);
        break;
      case 'clack':
        audio.play('drumStick');
        if (e.force > 60) {
          this.cameras.main.shake(90, 0.003);
          this.spark(e.x, e.y);
        }
        break;
      case 'wall':
        audio.play('land');
        break;
      case 'dog':
        audio.play('woof');
        this.floating(e.ball.x, e.ball.y - 20, '¡PERRA!', 0xffffff);
        break;
      case 'sorete':
        audio.play('splat');
        this.floating(e.ball.x, e.ball.y - 18, e.ball.kind === 'yo' ? '¡TU BOCHA PISÓ UN SORETE!' : '¡DON ROQUE PISÓ UN SORETE!', 0xffe9b0);
        this.mud(e.sorete.x, e.sorete.y);
        break;
      case 'coin':
        audio.play('coin', run.coins % 8);
        this.coinViews.get(e.coin)?.setVisible(false);
        break;
      case 'count': {
        const mine = e.side === 'yo';
        audio.play(mine ? 'bonus' : 'bleh');
        this.shout(`${mine ? '¡' : 'DON ROQUE '}+${e.points}${mine ? (e.points > 1 ? ' PUNTOS!' : ' PUNTO!') : ''}`, TINT[e.side]);
        if (mine) this.cheer();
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

  private cheer(): void {
    this.crowd.forEach((s, i) => this.tweens.add({ targets: s, y: 94, duration: 130, delay: i * 50, yoyo: true, repeat: 3, ease: 'Quad.out', onComplete: () => s.setY(99) }));
  }

  private dust(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const puff = fitToTexture(this.add.image(x + (Math.random() - 0.5) * 10, y + 4, TEX.fx, FX_FRAMES.dust)).setTint(0xffc09a).setAlpha(0.7).setDepth(100 + y);
      this.tweens.add({ targets: puff, x: puff.x - 6 - Math.random() * 14, alpha: 0, duration: 420, onComplete: () => puff.destroy() });
    }
  }

  private spark(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const dot = this.add.circle(x, y, 1.6, 0xffffff).setDepth(DEPTH.effects);
      this.tweens.add({ targets: dot, x: x + Math.cos(a) * 15, y: y + Math.sin(a) * 15, alpha: 0, duration: 260, onComplete: () => dot.destroy() });
    }
  }

  private mud(x: number, y: number): void {
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 8 + Math.random() * 14;
      const dot = this.add.circle(x, y, 1.2 + Math.random() * 1.6, 0x6f4322).setDepth(DEPTH.effects);
      this.tweens.add({ targets: dot, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, alpha: 0, duration: 480, onComplete: () => dot.destroy() });
    }
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, Phaser.Math.Clamp(x, 90, GAME_WIDTH - 90), y, text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: y - 10, alpha: 0, delay: 700, duration: 450, onComplete: () => t.destroy() });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    audio.play(won ? 'victory' : 'gameOver');
    if (won) {
      this.cheer();
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10 - Math.random() * 40, TEX.fx, FX_FRAMES.confetti)).setTint([0xff5a4a, 0xffd23f, 0x6fe07a, 0x5fc3e0, 0xf08fb0][i % 5]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 290, angle: 500, duration: 1300 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    }
    this.time.delayedCall(won ? 1700 : 1300, () => {
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail: `${run.points.yo} A ${run.points.el} · MANOS ${run.hand + 1} · MONEDAS ${run.coins}`, y: 120 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    this.follow = Math.max(0, this.follow - dt);
    this.drawPlayers(dt);
    this.drawBalls();
    this.drawDog();
    this.drawGuide();
    this.drawMarks();
    this.drawHud();
    this.run.soretes.forEach((s, i) => this.spots[i]?.setVisible(!s.done));
  }

  private drawPlayers(dt: number): void {
    const { run } = this;
    for (const side of ['yo', 'el'] as const) {
      const s = this.who[side];
      const mine = run.turn === side;
      // Se cruzan caminando: el que tira pasa adelante.
      const to = mine ? SPOT.throws : SPOT.waits;
      const k = 1 - Math.exp(-dt * 7);
      s.setPosition(s.x + (to.x - s.x) * k, s.y + (to.y - s.y) * k).setDepth(100 + s.y);
      let frame = 'quieto';
      const over = run.phase === 'won' ? 'yo' : run.phase === 'lost' ? 'el' : run.phase === 'count' ? run.result?.side : null;
      if (over) frame = over === side ? `gana${Math.floor(this.clock * 5) % 2}` : 'triste';
      else if (this.state === 'intro') frame = 'quieto';
      else if (mine && run.phase === 'swing') frame = 'tira0';
      else if (mine && this.follow > 0) frame = 'tira1';
      else if (mine && (run.phase === 'aim' || run.phase === 'power')) frame = 'apunta';
      if (s.frame.name !== frame) s.setFrame(frame, false, false);
    }
  }

  private drawBalls(): void {
    for (const b of this.run.balls) {
      let v = this.balls.get(b.id);
      if (!v) {
        v = { ball: b, img: this.thing(b.kind === 'bochin' ? 'bochin' : `${b.kind}0`), rolled: 0, x: b.x, y: b.y };
        this.balls.set(b.id, v);
      }
      const gone = Math.hypot(b.x - v.x, b.y - v.y) * (b.x < v.x ? -1 : 1);
      Object.assign(v, { x: b.x, y: b.y, rolled: v.rolled + gone });
      v.img.setPosition(b.x, b.y).setDepth(100 + b.y);
      if (b.kind === 'bochin') continue;
      // Un sexto de vuelta por cuadro.
      const i = ((Math.floor(v.rolled / ((Math.PI * 2 * b.r) / 6)) % 6) + 6) % 6;
      const frame = `${b.kind}${b.muddy ? '-barro' : ''}${i}`;
      if (v.img.frame.name !== frame) v.img.setFrame(frame, false, false);
    }
  }

  private drawDog(): void {
    const { dog } = this.run;
    this.dog.setVisible(!!dog);
    if (!dog) return;
    const walk = ANIMAL_ART['perra-negra'].anims.caminar;
    const i = dog.busy > 0.4 ? 0 : Math.floor(this.clock * walk.fps) % walk.frames.length;
    this.dog.setPosition(dog.x, dog.y + 11).setDepth(100 + dog.y + 6).setFlipX(dog.dir < 0).setFrame(walk.frames[i], false, false);
  }

  /** Los puntitos que muestran para dónde sale. */
  private drawGuide(): void {
    const { run, guide } = this;
    guide.clear();
    if (this.state === 'intro' || (run.phase !== 'aim' && run.phase !== 'power')) return;
    const mine = run.turn === 'yo';
    for (let i = 0; i < (mine ? 14 : 5); i++) {
      const d = 14 + i * 13 + ((this.clock * 20) % 13);
      const [x, y] = [from.x + Math.cos(run.angle) * d, from.y + Math.sin(run.angle) * d];
      if (y < court.y0 + 2 || y > court.y1 - 2) break;
      guide.fillStyle(mine ? 0xffffff : TINT.el, (mine ? 0.95 : 0.6) * (1 - i / 16)).fillCircle(x, y, 2 - i * 0.07);
    }
  }

  /** Las que van sumando llevan un aro; al contar, la tiza las une con el bochín. */
  private drawMarks(): void {
    const { run, marks } = this;
    marks.clear();
    const lead = run.leading;
    if (!lead || run.phase === 'roll') return;
    const { x, y } = run.jack;
    const pulse = 1.2 * Math.sin(this.clock * 6);
    for (const b of lead.balls) {
      if (run.phase === 'count' || run.phase === 'won' || run.phase === 'lost') marks.lineStyle(1.6, 0xffffff, 0.9).lineBetween(b.x, b.y, x, y);
      marks.lineStyle(1.8, 0xffffff, 0.9).strokeCircle(b.x, b.y, b.r + 3.4 + pulse);
    }
  }

  private drawHud(): void {
    const { run, meter } = this;
    const mine = run.turn === 'yo';
    const playing = this.state !== 'intro' && this.state !== 'end';
    this.coinText.setText(String(run.coins));
    for (const s of ['yo', 'el'] as const) {
      this.pointTexts[s].setText(String(run.points[s]));
      this.pips[s].forEach((p, i) => p.setAlpha(i < run.left[s] ? 1 : 0.2));
    }
    this.turnText.setText(mine ? T.mine : T.his).setTint(TINT[run.turn]);
    const charging = playing && mine && run.phase === 'power';
    const aiming = playing && mine && run.phase === 'aim';
    const shown = playing && mine && (run.phase === 'aim' || run.phase === 'power' || run.phase === 'swing');
    this.secs.setVisible((aiming || charging) && run.clock < 5.5).setText(String(Math.ceil(run.clock)));
    this.hint.setVisible(aiming || charging).setText(aiming ? T.aim : T.power);
    this.jackMark.setVisible(shown);
    meter.clear();
    if (!shown) return;
    const { x, y, w, h } = METER;
    meter.fillStyle(0x120c18, 0.75).fillRoundedRect(x - 5, y - 17, w + 10, h + 22, 5);
    meter.fillStyle(0x3a2d49, 1).fillRoundedRect(x, y, w, h, 3);
    if (run.power > 0.02) meter.fillStyle(run.power > 0.85 ? 0xff5a4a : 0x6fe07a, 1).fillRoundedRect(x, y, w * run.power, h, 3);
    // La rayita: la fuerza que hace falta para llegar al bochín.
    const at = x + w * run.needed;
    meter.fillStyle(0xffffff, 1).fillRect(at - 1, y - 3, 2, h + 5);
    this.jackMark.setX(at);
    meter.fillStyle(0xffd23f, 1).fillRect(x + w * run.power - 1, y - 1, 3, h + 2);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): BochasRun {
    return this.run;
  }
}
