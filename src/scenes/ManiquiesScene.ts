import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { DIRS, keyOf, ManiquiesRun, placeOf, type ManiquiesEvent, type Mannequin } from '../maniquies/ManiquiesRun';
import { MANIQUIES } from '../maniquies/maniquiesTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'maniquies', 'cosas'] as const;
const art = (name: (typeof SHEETS)[number] | 'fondo') => `maniquies-${name}`;
const BARRIO = 'balvanera';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0x4fae6a];
const SHADE = 'maniquies-penumbra';
/** Lo oscura que está la galería sin luz, y con la percha dorada. */
const DARK = [0.54, 0.1];
/** El tamaño de los personajes, para que entren en los pasillos. */
const SIZE = 0.62;

const T = {
  title: 'LOS MANIQUÍES DEL ONCE',
  how: 'SE CORTÓ LA LUZ: JUNTÁ LOS BOTONES Y QUE NO TE AGARREN',
  keys: 'FLECHAS: CAMINÁS · ESPACIO: UN PIQUE\nCON LA PERCHA DORADA, LOS MANIQUÍES SE ASUSTAN: ¡VESTILOS!',
  touch: 'JOYSTICK A LA IZQUIERDA: CAMINÁS · BOTÓN: UN PIQUE\nCON LA PERCHA DORADA, LOS MANIQUÍES SE ASUSTAN: ¡VESTILOS!',
  won: '¡NO FALTA NI UN BOTÓN!',
  lost: 'TE AGARRARON LOS MANIQUÍES',
};

type Img = Phaser.GameObjects.Image;
const toX = (c: number) => MANIQUIES.corner.x + c * MANIQUIES.tile;
const toY = (r: number) => MANIQUIES.corner.y + r * MANIQUIES.tile;

/**
 * Un especial de Balvanera: juntar los botones en la galería a oscuras
 * (suelto, con ?prueba=maniquies, en desarrollo o con ?debug). La mecánica
 * está en src/maniquies; acá sólo se dibuja y suena.
 */
export class ManiquiesScene extends EspecialScene {
  private run!: ManiquiesRun;
  private me!: Phaser.GameObjects.Sprite;
  private others: Phaser.GameObjects.Sprite[] = [];
  /** Lo que le falta a cada maniquí para acomodarse al salir de la cortina. */
  private settle: number[] = [];
  private dressed: boolean[] = [];
  private buttons = new Map<number, Img>();
  private hangers = new Map<number, Img>();
  private shade!: Img;
  private hearts: Img[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private leftText!: Phaser.GameObjects.BitmapText;
  private sprintBar!: Phaser.GameObjects.Graphics;
  private hint!: Phaser.GameObjects.BitmapText;
  private left = false;

  constructor() {
    super(SCENES.MANIQUIES);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/maniquies/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    if (!this.textures.exists(art('fondo'))) this.load.image(art('fondo'), url('fondo'));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(art('fondo')).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const name of [...SHEETS, 'fondo'] as const) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { others: [], settle: [], dressed: [], buttons: new Map(), hangers: new Map(), hearts: [], left: false });
    this.run = new ManiquiesRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#3a3058');
    this.createGallery();
    this.createHud();
    this.showIntro({ ...T, y: 116 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  private createGallery(): void {
    fitToTexture(this.add.image(0, 0, art('fondo'))).setOrigin(0);
    const { run } = this;
    for (const [key, pearl] of run.buttons) {
      const [c, r] = [key % 100, Math.floor(key / 100)];
      const b = this.thing(pearl ? 'nacar' : `boton${(c * 3 + r * 5) % 4}`, toX(c), toY(r), 2);
      this.buttons.set(key, b.setScale(b.scale * (pearl ? 0.92 : 0.78)));
    }
    // Las perchas brillan aunque no haya luz.
    for (const key of run.hangers) this.hangers.set(key, this.thing('percha', toX(key % 100), toY(Math.floor(key / 100)), 41));
    this.me = this.person('yo', 'base');
    this.others = run.mannequins.map((m) => this.person('maniquies', `rueda${m.id}a`).setPosition(...this.slot(m)));
    this.settle = run.mannequins.map(() => 0);
    this.dressed = run.mannequins.map(() => false);
    if (!this.textures.exists(SHADE)) {
      const [w, h] = [GAME_WIDTH, GAME_HEIGHT];
      const canvas = this.textures.createCanvas(SHADE, w, h)!;
      const g = canvas.context;
      const glow = g.createRadialGradient(w / 2, h / 2, 14, w / 2, h / 2, 92);
      glow.addColorStop(0, 'rgba(22,12,44,0)');
      glow.addColorStop(0.45, 'rgba(22,12,44,0.25)');
      glow.addColorStop(1, 'rgba(22,12,44,1)');
      g.fillStyle = glow;
      g.fillRect(0, 0, w, h);
      canvas.refresh();
      canvas.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    // El doble de grande: alcanza a tapar todo esté donde esté el pibe.
    this.shade = this.add.image(0, 0, SHADE).setDepth(40).setAlpha(DARK[0]);
  }

  private person(sheet: 'yo' | 'maniquies', frame: string): Phaser.GameObjects.Sprite {
    const s = standUp(this.add.sprite(0, 0, art(sheet), frame), { x: 0.5, y: 1 });
    return s.setScale(s.scale * SIZE);
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 52, 22, 5).fillRoundedRect(60, 4, 52, 22, 5).fillRoundedRect(116, 4, 64, 22, 5).fillRoundedRect(184, 4, 62, 22, 5);
    fitToTexture(this.add.image(16, 15, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 15, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.thing('boton0', 72, 15, DEPTH.overlay);
    this.leftText = addText(this, 84, 15, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    addText(this, 148, 11, 'PIQUE', { ...HUD, origin: 0.5, color: 0xffffff });
    this.sprintBar = this.add.graphics().setDepth(DEPTH.overlay);
    this.hearts = Array.from({ length: MANIQUIES.lives }, (_, i) => this.thing('corazon', 197 + i * 18, 15, DEPTH.overlay));
    this.hint = addText(this, 342, 15, '', { ...HUD, origin: 0.5, align: 'center', maxWidth: 184, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  /** Dónde espera cada maniquí adentro del probador. */
  private slot(m: Mannequin): [number, number] {
    return [toX(MANIQUIES.home[0]) + (m.id - 1.5) * 13, toY(MANIQUIES.home[1] + 1) + 6];
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    for (const e of this.run.step(dt, { dir: this.wanted(), sprint: press })) this.react(e);
  }

  /** Con dos flechas a la vez gana la que dobla: así se toman bien las esquinas. */
  private wanted(): number | null {
    const { moveX, moveY } = this.controls;
    const h = Math.abs(moveX) > 0.4 ? (moveX > 0 ? 0 : 2) : null;
    const v = Math.abs(moveY) > 0.4 ? (moveY > 0 ? 1 : 3) : null;
    if (h === null || v === null) return h ?? v;
    const ratio = Math.abs(moveX) / Math.abs(moveY);
    if (ratio > 1.6) return h;
    if (ratio < 0.625) return v;
    return this.run.me.dir % 2 === 0 ? v : h;
  }

  private react(e: ManiquiesEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'button': {
        const b = this.buttons.get(keyOf(e.c, e.r));
        this.buttons.delete(keyOf(e.c, e.r));
        if (b) this.tweens.add({ targets: b, scale: b.scale * 1.7, alpha: 0, duration: 130, onComplete: () => b.destroy() });
        if (e.pearl) {
          audio.play('coin', run.coins % 8);
          this.float(toX(e.c), toY(e.r) - 12, '+1', 0xffe14d);
        } else audio.play('click');
        break;
      }
      case 'hanger': {
        const h = this.hangers.get(keyOf(e.c, e.r));
        this.hangers.delete(keyOf(e.c, e.r));
        h?.destroy();
        audio.play('start');
        this.float(toX(e.c), toY(e.r) - 16, '¡A VESTIRLOS!', 0xffe14d);
        break;
      }
      case 'dress':
        audio.play('coin', 7);
        this.dressed[e.who.id] = true;
        this.float(toX(e.x), toY(e.y) - 22, `¡QUÉ PINTA! +${e.points}`, 0x8dff8a);
        break;
      case 'out':
        this.dressed[e.who.id] = false;
        this.settle[e.who.id] = 0.3;
        break;
      case 'sprint':
        audio.play('dash');
        break;
      case 'hit':
        audio.play('bleh');
        this.cameras.main.shake(160, 0.005);
        this.float(this.me.x, this.me.y - 38, '¡TE AGARRÓ!', 0xff8a6a);
        break;
      case 'restart':
        this.dressed.fill(false);
        audio.play('land');
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private float(x: number, y: number, text: string, color: number): void {
    const t = addText(this, Phaser.Math.Clamp(x, 60, GAME_WIDTH - 60), Math.max(38, y), text, { ...HUD, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 10, duration: 850, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 600, duration: 250 });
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
    this.time.delayedCall(1500, () => {
      const missing = run.buttons.size;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail: won ? `SUSTOS ${run.hits} · VESTIDOS ${run.dressed}` : `${missing === 1 ? 'FALTABA 1 BOTÓN' : `FALTABAN ${missing} BOTONES`} · VESTIDOS ${run.dressed}`, y: 116 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    this.drawMe();
    this.drawMannequins(dt);
    this.drawLight(dt);
    this.drawHud();
  }

  private stand(s: Phaser.GameObjects.Sprite, x: number, y: number, frame: string, left: boolean): void {
    if (s.frame.name !== frame) s.setFrame(frame, false, false);
    if (s.flipX !== left) s.setFlipX(left).setOrigin(1 - s.originX, s.originY);
    s.setPosition(x, y).setDepth(10 + y / 100);
  }

  private drawMe(): void {
    const { run } = this;
    const p = placeOf(run.me);
    const dx = DIRS[run.me.dir][0];
    if (dx && run.moving) this.left = dx < 0;
    let frame = 'base';
    if (this.state === 'end') frame = run.phase === 'won' ? `gana${Math.floor(this.clock * 5) % 2}` : this.clock < 0.8 ? 'uy' : 'triste';
    else if (run.grace > 0) frame = 'uy';
    else if (run.moving && this.state !== 'intro') frame = `camina${Math.floor(run.time * (run.running > 0 ? 15 : 10)) % 4}`;
    this.stand(this.me, toX(p.x), toY(p.y) + 7, frame, this.left);
  }

  private drawMannequins(dt: number): void {
    const { run } = this;
    for (const m of run.mannequins) {
      const s = this.others[m.id];
      const inside = m.wait > 0;
      const p = placeOf(m);
      const [x, y] = inside ? this.slot(m) : [toX(p.x), toY(p.y) + 7];
      // Adentro del probador se acomodan de a poco; afuera están justo donde dice la mecánica.
      this.settle[m.id] = Math.max(0, this.settle[m.id] - dt);
      const k = inside ? Math.min(1, dt * 5) : this.settle[m.id] > 0 ? Math.min(1, dt * 14) : 1;
      const beat = Math.floor(this.clock * 6 + m.id) % 2;
      const fading = run.fear < MANIQUIES.hanger.blink && Math.floor(run.fear * 7) % 2 === 0;
      const frame = this.dressed[m.id] ? `vestido${m.id}` : m.scared && !fading ? `susto${beat}` : `rueda${m.id}${beat ? 'b' : 'a'}`;
      const dx = DIRS[m.dir][0];
      this.stand(s, s.x + (x - s.x) * k, s.y + (y - s.y) * k, frame, inside || !dx ? s.flipX : dx < 0);
    }
  }

  /** La linterna alumbra alrededor del pibe; con la percha dorada vuelve la luz. */
  private drawLight(dt: number): void {
    const lit = this.run.fear > 0 || this.state === 'end';
    const goal = DARK[lit ? 1 : 0];
    this.shade.setAlpha(this.shade.alpha + (goal - this.shade.alpha) * Math.min(1, dt * 6)).setPosition(this.me.x, this.me.y - 14).setScale(2.1);
    let i = 0;
    for (const h of this.hangers.values()) h.setAngle(8 * Math.sin(this.clock * 3 + i++));
  }

  private drawHud(): void {
    const { run } = this;
    this.coinText.setText(String(run.coins));
    this.leftText.setText(String(run.buttons.size));
    const { time, rest } = MANIQUIES.sprint;
    const full = run.running > 0 ? run.running / time : 1 - run.tired / rest;
    this.sprintBar.clear().fillStyle(0x4a3657).fillRect(122, 18, 52, 4).fillStyle(run.running > 0 ? 0x6fd0e0 : full >= 1 ? 0x6fe07a : 0xffb04a).fillRect(122, 18, 52 * full, 4);
    this.hearts.forEach((h, i) => (i < run.lives ? h.clearTint().setAlpha(1) : h.setTintFill(0x4a3657).setAlpha(0.8)));
    this.hint.setVisible(this.state === 'ride').setText(this.words());
  }

  /** Lo que conviene hacer ahora, en pocas palabras. */
  private words(): string {
    const { run } = this;
    if (run.fear > 0) return '¡ESTÁN ASUSTADOS! TOCALOS PARA VESTIRLOS';
    if (run.time < 5) return 'JUNTÁ TODOS LOS BOTONES DEL PISO';
    if (run.time < 13 && run.hangers.size === MANIQUIES.hangers.length) return 'LAS PERCHAS DORADAS LOS ASUSTAN';
    if (run.buttons.size <= 10) return run.buttons.size === 1 ? '¡FALTA UNO SOLO!' : `¡FALTAN ${run.buttons.size} NADA MÁS!`;
    return '';
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): ManiquiesRun {
    return this.run;
  }
}
