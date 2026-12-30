import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { HeladoRun, type Carga, type HeladoEvent } from '../helado/HeladoRun';
import { CONO, CUCHARA, JUEGO, PEDIDOS } from '../helado/heladoTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'yo', 'clientes'] as const;
const ROOM = 'local';
const art = (name: (typeof SHEETS)[number] | typeof ROOM) => `helado-${name}`;
const BARRIO = 'villa-urquiza';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff9ab8, 0xffd23f, 0x94d8f6, 0xffffff, 0xa4e6b4];
/** El color de la salpicadura de cada gusto (los del arte). */
const SPLASH = [0xff9ab8, 0x7a4a2e, 0xfff0c4, 0xa4e6b4, 0xffb27a, 0xc8a0ea, 0x94d8f6];
const [ME_X, CLIENT_X, FEET] = [112, 368, 258];

const T = {
  title: 'LA TORRE DE HELADO',
  how: 'SOLTÁ CADA BOCHA JUSTO ARRIBA DE LA OTRA. ¡SI SE TUERCE, SE CAE!',
  keys: 'ESPACIO O CLIC: SOLTÁS LO QUE TRAE LA CUCHARA\nSI TRAE UN SORETE, DEJALO PASAR O TIRALO AL COSTADO',
  touch: 'TOCÁ LA PANTALLA: SOLTÁS LO QUE TRAE LA CUCHARA\nSI TRAE UN SORETE, DEJALO PASAR O TIRALO AL COSTADO',
  won: '¡QUÉ RICO!',
  lost: 'SE CAYÓ TODO',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Villa Urquiza: armar helados altísimos (suelto, con
 * ?prueba=helado, en desarrollo o con ?debug). La mecánica está en src/helado;
 * acá sólo se dibuja, suena y se toca.
 */
export class HeladoScene extends EspecialScene {
  private run!: HeladoRun;
  private me!: Img;
  private client!: Img;
  private spoon!: Img;
  private cargo!: Img;
  private scoops: Img[] = [];
  private cherry!: Img;
  private hearts: Img[] = [];
  private guide!: Phaser.GameObjects.Graphics;
  private bar!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.BitmapText;
  private orderText!: Phaser.GameObjects.BitmapText;
  private leftText!: Phaser.GameObjects.BitmapText;
  private was = false;
  /** El gesto de la heladera, y lo que le dura. */
  private mood: { frame: string; time: number } = { frame: 'mira', time: 0 };
  /** Lo que tarda en irse el cliente con su helado. */
  private leaving = false;

  constructor() {
    super(SCENES.HELADO);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/helado/${name}@${scale}.${ext}`;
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
    this.run = new HeladoRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { was: false, mood: { frame: 'mira', time: 0 }, leaving: false, scoops: [] });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art(ROOM))).setOrigin(0).setDepth(0);
    this.guide = this.add.graphics().setDepth(3);
    this.client = fitToTexture(this.add.image(CLIENT_X, FEET, art('clientes'), 'espera0')).setOrigin(30 / 66, 76 / 80).setFlipX(true).setDepth(4);
    this.me = fitToTexture(this.add.image(ME_X, FEET, art('yo'), 'mira')).setOrigin(30 / 66, 76 / 80).setDepth(4);
    this.thing('cono', CONO.x, CONO.y - 6, 9).setOrigin(0.5, 0);
    this.scoops = Array.from({ length: Math.max(...PEDIDOS.map((p) => p.bochas)) }, (_, i) => this.thing('bocha0', 0, 0, 10 + i * 0.1).setVisible(false));
    this.cherry = this.thing('cereza', 0, 0, 12).setOrigin(0.5, 17 / 26).setVisible(false);
    this.cargo = this.thing('bocha0', 0, 0, 14);
    this.spoon = this.thing('cuchara', 0, 0, 13).setOrigin(17 / 66, 14 / 40);
    this.createHud();
    this.showIntro({ ...T, y: 120 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 8): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  private createHud(): void {
    const box = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    box.fillStyle(0x120c18, 0.62).fillRoundedRect(4, 20, 80, 18, 5).fillRoundedRect(4, 41, 80, 25, 5).fillRoundedRect(390, 28, 86, 34, 5);
    fitToTexture(this.add.image(18, 29, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 30, 29, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.orderText = addText(this, 44, 50, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.leftText = addText(this, 433, 37, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.hearts = Array.from({ length: JUEGO.vidas }, (_, i) => this.thing('corazon', 401 + i * 13, 52, DEPTH.overlay).setScale(this.spoon.scaleX * 0.72));
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    const held = this.input.manager.pointers.some((p) => p.isDown);
    const fresh = held && !this.was;
    this.was = held;
    for (const e of this.run.step(dt, press || fresh)) this.react(e);
  }

  private feel(frame: string, time = 1): void {
    this.mood = { frame, time };
  }

  private react(e: HeladoEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'drop':
        audio.play('jump');
        break;
      case 'land': {
        const top = run.cherry ? { x: this.cherryX(), y: run.target.y } : run.spot(run.tower.length - 1);
        audio.play(e.perfect ? 'coin' : 'land', run.perfects % 8);
        if (e.perfect) {
          this.floating(top.x, top.y - 14, '¡PERFECTA!', 0xffe14d);
          this.feel('bien', 0.7);
        }
        if (e.coin) {
          const coin = fitToTexture(this.add.image(top.x, top.y, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
          this.tweens.add({ targets: coin, x: 18, y: 30, duration: 500, ease: 'Quad.In', onComplete: () => coin.destroy() });
        }
        break;
      }
      case 'miss':
        this.splash(e.x, e.what);
        this.floating(e.x, CONO.floor - 24, '¡UY!', 0xffb08a);
        this.feel('uy', 1.2);
        this.warn();
        break;
      case 'dodge':
        audio.play('abilityReady');
        if (e.x === null) this.throwAway();
        else this.splash(e.x, 'sorete');
        this.floating(e.x ?? run.spoonX, e.x === null ? CUCHARA.y + 26 : CONO.floor - 24, '¡AFUERA!', 0x6fe07a);
        this.feel('bien', 0.8);
        break;
      case 'yuck': {
        audio.play('splat');
        const { x, y } = run.target;
        const bad = this.thing('sorete', x, y, 15);
        this.tweens.add({ targets: bad, x: x + 70, y: 290, angle: 200, duration: 800, ease: 'Quad.In', onComplete: () => bad.destroy() });
        this.shout('¡PUAJ, ERA UN SORETE!', 0xffb08a, 1);
        this.feel('uy', 1.4);
        this.warn();
        break;
      }
      case 'topple':
        audio.play('scared');
        this.topple(e.from);
        this.shout('¡SE CAYÓ LA PUNTA!', 0xffb08a, 1);
        this.feel('uy', 1.4);
        this.warn();
        break;
      case 'melt':
        audio.play('scared');
        this.shout('¡SE DERRITE!', 0x9ad8ff, 2);
        this.drip();
        this.warn();
        break;
      case 'served':
        this.serve();
        break;
      case 'next':
        this.leaving = false;
        this.client.setFrame(`espera${run.pedidoN}`).setPosition(GAME_WIDTH + 40, FEET);
        this.tweens.add({ targets: this.client, x: CLIENT_X, duration: 600, ease: 'Quad.Out' });
        this.shout(run.pedidoN + 1 < PEDIDOS.length ? '¡OTRO MÁS ALTO!' : '¡EL MÁS ALTO DE TODOS!', 0xffe14d, 2);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private warn(): void {
    if (this.run.lives === 1) this.time.delayedCall(700, () => this.run.phase !== 'lost' && this.shout('¡CUIDADO, QUEDA UNA VIDA!', 0xffb08a, 1));
  }
  private cherryX(): number {
    const { run } = this;
    return CONO.x + (run.cherry?.off ?? 0) + run.sway(run.tower.length);
  }

  /** La mancha en el mostrador o en el piso. */
  private splash(x: number, what: Carga): void {
    audio.play('splat');
    const color = what === 'sorete' ? 0x8a5a30 : what === 'cereza' ? 0xe8283a : SPLASH[what];
    const spot = this.thing('mancha', x, CONO.floor + 2, 16).setTint(color);
    this.tweens.add({ targets: spot, alpha: 0, delay: 1500, duration: 600, onComplete: () => spot.destroy() });
  }
  /** Se tuvo paciencia: el sorete vuela a la basura. */
  private throwAway(): void {
    const bad = this.thing('sorete', this.run.spoonX, CUCHARA.y, 15);
    this.tweens.add({ targets: bad, x: bad.x < CONO.x ? -30 : GAME_WIDTH + 30, y: 120, angle: 360, duration: 700, onComplete: () => bad.destroy() });
  }
  private topple(from: number): void {
    const { run } = this;
    this.scoops.slice(from).forEach((s, i) => {
      if (!s.visible) return;
      const d = s.x < CONO.x ? -1 : 1;
      const piece = this.thing(s.frame.name, s.x, s.y, 15);
      this.tweens.add({ targets: piece, x: s.x + d * (40 + i * 16), angle: d * 160, duration: 650 });
      this.tweens.add({ targets: piece, y: CONO.floor, duration: 650, ease: 'Quad.In', onComplete: () => piece.destroy() });
    });
    this.time.delayedCall(650, () => run.phase !== 'won' && this.splash(CONO.x + 60, 0));
  }
  private drip(): void {
    this.run.tower.forEach((_, i) => {
      const { x, y } = this.run.spot(i);
      for (const d of [-9, 8]) {
        const drop = this.thing('gota', x + d, y + 4, 15);
        this.tweens.add({ targets: drop, y: CONO.floor, alpha: 0.4, delay: i * 40, duration: 700, ease: 'Quad.In', onComplete: () => drop.destroy() });
      }
    });
  }

  /** Listo: el cliente festeja y, si viene otro, se va con el helado. */
  private serve(): void {
    const { run } = this;
    audio.play('missionDone');
    this.feel('bien', 2);
    this.client.setFrame(`feliz${run.pedidoN}`);
    this.tweens.add({ targets: this.client, y: FEET - 10, duration: 160, yoyo: true, repeat: 3 });
    for (let i = 0; i < 6; i++) {
      const heart = this.thing('corazon', CLIENT_X - 20 + i * 8, FEET - 76, 20);
      this.tweens.add({ targets: heart, y: FEET - 120 - (i % 3) * 14, alpha: 0, delay: i * 120, duration: 900, onComplete: () => heart.destroy() });
    }
    if (run.pedidoN + 1 >= PEDIDOS.length) return;
    this.shout('¡QUÉ PINTA!', 0x6fe07a, 2);
    this.time.delayedCall(1300, () => {
      if (run.phase !== 'rest') return;
      this.leaving = true;
      this.tweens.add({ targets: this.client, x: GAME_WIDTH + 50, duration: 900, ease: 'Quad.In' });
    });
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, x, y, text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: y - 18, alpha: 0, delay: 200, duration: 650, onComplete: () => t.destroy() });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    audio.play(won ? 'victory' : 'gameOver');
    if (won) {
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(CONFETTI[i % CONFETTI.length]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 290, angle: 500, delay: Math.random() * 500, duration: 1300 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    }
    this.time.delayedCall(2400, () => {
      const detail = won ? `PERFECTAS: ${run.perfects} · VIDAS PERDIDAS: ${run.lost} · TIEMPO: ${Math.round(run.time)} S` : `HELADOS: ${run.pedidoN} DE ${PEDIDOS.length} · PERFECTAS: ${run.perfects}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 120 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run, clock } = this;
    if (this.state !== 'paused') this.mood.time = Math.max(0, this.mood.time - dt);
    this.scoops.forEach((s, i) => {
      s.setVisible(i < run.tower.length && !this.leaving);
      if (!s.visible) return;
      const { x, y } = run.spot(i);
      s.setFrame(`bocha${run.tower[i].gusto}`).setPosition(x, y);
    });
    this.cherry.setVisible(!!run.cherry && !this.leaving).setPosition(this.cherryX(), run.target.y + 1);

    // La cuchara, con lo que trae; mientras algo cae, va vacía.
    const busy = run.phase === 'swing' || run.phase === 'wait' || run.phase === 'fall';
    this.spoon.setVisible(busy).setPosition(run.spoonX, CUCHARA.y + 2);
    const falling = run.phase === 'fall';
    const frame = run.load === 'sorete' || run.load === 'cereza' ? run.load : `bocha${run.load}`;
    const wobble = run.load === 'sorete' && !falling ? Math.sin(clock * 14) * 5 : 0;
    this.cargo.setVisible(run.phase === 'swing' || falling).setFrame(frame).setAngle(wobble);
    this.cargo.setPosition(falling ? run.ball.x : run.spoonX, falling ? run.ball.y : CUCHARA.y);

    // En el primero, una guía de puntitos muestra dónde va a caer.
    this.guide.clear();
    if (run.phase === 'swing' && run.pedidoN === 0 && this.state === 'ride') {
      this.guide.fillStyle(0x7a4a8a, 0.5);
      for (let y = CUCHARA.y + 22; y < run.target.y; y += 9) this.guide.fillCircle(run.spoonX, y, 1.3);
    }

    const over = this.state === 'end';
    this.me.setFrame(over ? (run.phase === 'won' ? `gana${Math.floor(clock * 5) % 2}` : 'triste') : this.mood.time > 0 ? this.mood.frame : 'mira');
    this.hearts.forEach((h, i) => h.setAlpha(i < run.lives ? 1 : 0.22));
    this.coinText.setText(String(run.coins));
    this.orderText.setText(`HELADO ${run.pedidoN + 1}/${PEDIDOS.length}`);
    const left = Math.max(0, Math.ceil(run.left));
    this.leftText.setText(`TIEMPO ${left}`).setTint(left <= 8 ? 0xff8a6a : 0xffffff);
    // Lo que falta para la cereza.
    const done = run.tower.length / run.pedido.bochas;
    this.bar.clear().fillStyle(0xffffff, 0.2).fillRoundedRect(8, 58, 72, 5, 2.5).fillStyle(0xff9ab8, 1);
    if (done > 0) this.bar.fillRoundedRect(8, 58, Math.max(5, 72 * done), 5, 2.5);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): HeladoRun {
    return this.run;
  }
}
