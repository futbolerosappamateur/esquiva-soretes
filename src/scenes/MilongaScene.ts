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
import { MilongaRun, type Cell, type MilongaEvent } from '../milonga/MilongaRun';
import { COLS, MILONGA, ROWS, SONGS, timeFor } from '../milonga/milongaTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'pareja', 'cosas'] as const;
const PIECES = ['fondo'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof PIECES)[number]) => `milonga-${name}`;
const BARRIO = 'parque-patricios';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0xb07ae0];

/** La pista, como está dibujada en el fondo. */
const FLOOR = { x: 84, y: 92, w: 52, h: 36 };
const tile = (c: Cell) => ({ x: FLOOR.x + (c.col + 0.5) * FLOOR.w, y: FLOOR.y + (c.row + 0.5) * FLOOR.h });
/** Donde apoyan los pies quienes están en una baldosa. */
const FEET = 9;
/** Donde se espera, a los costados de la pista. */
const [LEFT, RIGHT] = [58, 424];
/** Lo que se separan los maestros para abrazarse. */
const HUG = 8.5;
const CANDLES = [[38, 115], [38, 201], [442, 115], [442, 201]];
const DARK = 3;

const T = {
  title: 'LA MILONGA A OSCURAS',
  how: 'MIRÁ BIEN POR DÓNDE BAILAN LOS MAESTROS Y REPETÍ SUS PASOS',
  keys: 'FLECHAS: UN PASO POR TOQUE. FUERA DEL CAMINO, TODO SON SORETES\nESPACIO: PRENDÉS LA LUZ UN RATITO (HAY TRES EN TODA LA NOCHE)',
  touch: 'JOYSTICK: UN PASO POR TOQUE. FUERA DEL CAMINO, TODO SON SORETES\nBOTÓN: PRENDÉS LA LUZ UN RATITO (HAY TRES EN TODA LA NOCHE)',
  won: '¡TE APLAUDE TODA LA MILONGA!',
  lost: 'TE QUEDASTE SIN ZAPATOS',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Parque Patricios: bailar de memoria el camino de los maestros
 * (suelto, con ?prueba=milonga, en desarrollo o con ?debug). La mecánica está
 * en src/milonga; acá sólo se dibuja y suena.
 */
export class MilongaScene extends EspecialScene {
  private run!: MilongaRun;
  private me!: Phaser.GameObjects.Sprite;
  private el!: Phaser.GameObjects.Sprite;
  private ella!: Phaser.GameObjects.Sprite;
  private musician!: Phaser.GameObjects.Sprite;
  private night!: Phaser.GameObjects.Rectangle;
  private halo!: Img;
  private candles: Img[] = [];
  private prints: Img[] = [];
  /** Los soretes que se ven: los pisados y, al terminar el tema, todos los demás. */
  private mess: Img[] = [];
  private hearts: Img[] = [];
  private bulbs: Img[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private songText!: Phaser.GameObjects.BitmapText;
  private timeBar!: Phaser.GameObjects.Rectangle;
  private hint!: Phaser.GameObjects.BitmapText;
  private pos = { me: { x: LEFT, y: 0 }, duo: { x: LEFT + 40, y: 0 } };
  /** La baldosa donde pisó mal, mientras va y vuelve. */
  private lunge: { to: Cell; left: number } | null = null;
  private left = false;

  constructor() {
    super(SCENES.MILONGA);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/milonga/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of PIECES) if (!this.textures.exists(art(name))) this.load.image(art(name), url(name));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const name of PIECES) this.textures.get(art(name)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const name of [...SHEETS, ...PIECES]) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new MilongaRun(Math.floor(Math.random() * 1e6));
    const y = this.rowY(this.run.path[0].row);
    Object.assign(this, { candles: [], prints: [], mess: [], hearts: [], bulbs: [], lunge: null, left: false, pos: { me: { x: LEFT, y }, duo: { x: tile(this.run.path[0]).x, y } } });
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#743c40');
    this.createRoom();
    this.createHud();
    this.showIntro({ ...T, y: 112 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  private rowY(row: number): number {
    return tile({ col: 0, row }).y + FEET;
  }

  private createRoom(): void {
    fitToTexture(this.add.image(0, 0, art('fondo'))).setOrigin(0);
    const someone = (sheet: 'yo' | 'pareja', frame: string) => standUp(this.add.sprite(0, 0, art(sheet), frame), { x: 0.5, y: 1 }, 1);
    this.musician = someone('pareja', 'musico0').setPosition(306, 85).setDepth(1);
    this.night = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x140c30).setDepth(DARK).setAlpha(0);
    const glow = (x: number, y: number, size: number, color: number) => this.add.image(x, y, TEX.glow).setDisplaySize(size, size).setTint(color).setBlendMode(Phaser.BlendModes.ADD).setDepth(DARK + 0.1);
    this.candles = CANDLES.map(([x, y]) => glow(x, y, 70, 0xffa040));
    this.halo = glow(0, 0, 90, 0xffd890);
    this.me = someone('yo', 'base0');
    this.ella = someone('pareja', 'ella-base');
    this.el = someone('pareja', 'el-base');
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 52, 22, 5).fillRoundedRect(60, 4, 92, 22, 5).fillRoundedRect(156, 4, 56, 22, 5).fillRoundedRect(216, 4, 80, 22, 5).fillRoundedRect(300, 4, 84, 22, 5);
    fitToTexture(this.add.image(16, 15, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 15, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.hearts = Array.from({ length: MILONGA.lives }, (_, i) => this.thing('corazon', 72 + i * 17, 15, DEPTH.overlay));
    this.bulbs = Array.from({ length: MILONGA.lights }, (_, i) => this.thing('foco', 168 + i * 16, 15, DEPTH.overlay));
    this.songText = addText(this, 256, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.add.rectangle(308, 15, 68, 8, 0x000000, 0.5).setOrigin(0, 0.5).setDepth(DEPTH.overlay);
    this.timeBar = this.add.rectangle(309, 15, 66, 6, 0x6fe07a).setOrigin(0, 0.5).setDepth(DEPTH.overlay);
    this.hint = addText(this, GAME_WIDTH / 2, 253, '', { ...HUD, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    // Con el joystick en diagonal, lo que gane: así no pisa al costado sin querer.
    const { moveX, moveY } = this.controls;
    const [ax, ay] = [Math.abs(moveX), Math.abs(moveY)];
    const x = ax > 0.4 && ax >= ay ? Math.sign(moveX) : 0;
    const y = ay > 0.4 && ay > ax ? Math.sign(moveY) : 0;
    for (const e of this.run.step(dt, { x, y, act: press })) this.react(e);
  }

  private react(e: MilongaEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'song':
        this.prints.splice(0).forEach((p) => p.destroy());
        this.mess.splice(0).forEach((m) => this.tweens.add({ targets: m, alpha: 0, duration: 250, onComplete: () => m.destroy() }));
        if (SONGS[run.song].tanda !== SONGS[run.song - 1].tanda) this.shout(SONGS[run.song].tanda === 2 ? '¡ÚLTIMA TANDA!' : 'TANDA 2: ¡LAS HUELLAS SE BORRAN!', 0xffd23f);
        break;
      case 'show':
        audio.play('drumHand');
        this.addPrint(e.index);
        this.note(this.pos.duo.x, this.pos.duo.y - 44);
        break;
      case 'dark':
        audio.play('drumOff');
        this.shout('¡TE TOCA!', 0xffe14d);
        break;
      case 'step':
        this.left = e.to.col < e.from.col || (e.to.col === e.from.col && this.left);
        audio.play(e.fresh ? 'dodge' : 'click', run.index);
        if (e.fresh) this.note(tile(e.to).x, tile(e.to).y - 40);
        break;
      case 'splat': {
        this.left = e.at.col < run.at.col;
        this.lunge = { to: e.at, left: MILONGA.stun };
        audio.play('splat');
        this.time.delayedCall(200, () => audio.play('lifeLost'));
        this.cameras.main.shake(140, 0.004);
        const { x, y } = tile(e.at);
        this.mess.push(this.thing('pisado', x, y, DARK + 0.3));
        this.float(x, y - 44, '¡PUAJ!', 0xff8a6a);
        break;
      }
      case 'light':
        audio.play('abilityReady');
        break;
      case 'nolight':
        audio.play('drumOff');
        this.float(this.pos.me.x, this.pos.me.y - 56, 'NO QUEDAN LUCES', 0xff8a6a);
        break;
      case 'late':
        audio.play('lifeLost');
        this.shout('¡SE ACABÓ EL TEMA! MIRÁ OTRA VEZ', 0xff8a6a);
        break;
      case 'done':
        audio.play('missionDone');
        this.shout(e.clean ? '¡PERFECTO!' : '¡LLEGASTE!', 0x6fe07a);
        this.float(this.pos.me.x, this.pos.me.y - 60, `+${e.coins}`, 0xffe14d);
        this.reveal();
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  /** La huella que dejan los maestros, mirando para donde siguen. */
  private addPrint(i: number): void {
    const { path } = this.run;
    const [a, b] = i < path.length - 1 ? [path[i], path[i + 1]] : [path[i - 1], path[i]];
    const { x, y } = tile(path[i]);
    const img = this.thing('huella', x, y, DARK + 0.2).setAngle(Phaser.Math.RadToDeg(Math.atan2(b.row - a.row, b.col - a.col)));
    const size = img.scale;
    this.tweens.add({ targets: img, scale: { from: size * 1.5, to: size }, duration: 160 });
    this.prints.push(img);
  }

  /** Vuelve la luz y se ve todo lo que se esquivó. */
  private reveal(): void {
    const { path, splats } = this.run;
    const busy = (c: Cell) => [...path, ...splats].some((p) => p.col === c.col && p.row === c.row);
    for (let i = 0; i < COLS * ROWS; i++) {
      const cell = { col: i % COLS, row: Math.floor(i / COLS) };
      if (busy(cell)) continue;
      const { x, y } = tile(cell);
      const img = this.thing('sorete', x, y - 2, DARK + 0.3);
      const size = img.scale;
      this.tweens.add({ targets: img.setScale(0), scale: size, delay: 40 * cell.col + 100, duration: 220, ease: 'Back.out' });
      this.mess.push(img);
    }
  }

  private note(x: number, y: number): void {
    const img = this.thing('nota', x + 12, y, 9).setTint(CONFETTI[Math.floor(Math.random() * CONFETTI.length)]);
    this.tweens.add({ targets: img, x: x + 20, y: y - 18, angle: 20, alpha: 0, duration: 800, onComplete: () => img.destroy() });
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
    } else this.reveal();
    this.time.delayedCall(1700, () => {
      const danced = `BAILASTE ${run.song} DE ${SONGS.length} TEMAS`;
      const clean = run.cleans === SONGS.length ? 'TODOS LOS TEMAS PERFECTOS' : `TEMAS PERFECTOS: ${run.cleans} DE ${SONGS.length}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail: won ? clean : danced, y: 100 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    this.drawLight(dt);
    this.drawDuo(dt);
    this.drawMe(dt);
    this.musician.setFrame(`musico${[0, 1, 2, 1][Math.floor(this.clock * 3.7) % 4]}`, false, false);
    this.drawHud();
  }

  private drawLight(dt: number): void {
    const { run } = this;
    const playing = run.phase === 'dark' && this.state !== 'end';
    const dark = playing && run.lit <= 0 ? 0.76 : run.phase === 'show' || playing ? 0.24 : 0;
    this.night.setAlpha(Phaser.Math.Linear(this.night.alpha, dark, Math.min(1, dt * 14)));
    const k = this.night.alpha / 0.76;
    this.candles.forEach((c, i) => c.setAlpha(k * (0.5 + 0.08 * Math.sin(this.clock * 9 + i * 2))));
    this.halo.setAlpha(k * 0.42).setPosition(this.pos.me.x, this.pos.me.y - 14);
    // Las huellas: las de atrás se borran mientras bailan; a oscuras quedan las que ya se repitieron.
    const { trail } = SONGS[run.song];
    this.prints.forEach((p, i) => {
      const mine = playing && i <= run.best;
      const seen = run.phase === 'show' ? run.shown - i < trail : playing ? run.lit > 0 || mine : true;
      p.setTint(mine ? 0x7af08a : 0xffe14d).setAlpha(Phaser.Math.Linear(p.alpha, seen ? (mine ? 0.75 : 1) : 0, Math.min(1, dt * 12)));
    });
  }

  /** Acerca `p` a su lugar, a lo sumo a `speed` por segundo; dice si se movió. */
  private go(p: { x: number; y: number }, x: number, y: number, speed: number, dt: number): boolean {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < 0.5) return false;
    const k = Math.min(1, (speed * dt) / d);
    p.x += (x - p.x) * k;
    p.y += (y - p.y) * k;
    return true;
  }

  private drawDuo(dt: number): void {
    const { run, el, ella } = this;
    const { duo } = this.pos;
    const { path } = run;
    const end = path[path.length - 1];
    let to = { x: RIGHT, y: this.rowY(end.row) };
    if (run.phase === 'show') to = { x: tile(path[Math.max(0, run.shown)]).x, y: this.rowY(path[Math.max(0, run.shown)].row) };
    else if (run.phase === 'rest') to = { x: LEFT + 60, y: duo.y };
    const moving = this.go(duo, to.x, to.y, run.phase === 'show' && run.shown < 0 ? 420 : run.phase === 'dark' ? 160 : 270, dt);
    const frame = moving ? `paso${Math.floor(this.clock * 10) % 4}` : 'base';
    const sway = moving ? 0 : 0.6 * Math.sin(this.clock * 3.6);
    const depth = 5 + duo.y / 1000;
    ella.setFrame(`ella-${frame}`, false, false).setFlipX(true).setPosition(duo.x + HUG + sway, duo.y - 1).setDepth(depth);
    el.setFrame(`el-${frame}`, false, false).setPosition(duo.x - HUG + sway, duo.y).setDepth(depth + 0.0005);
  }

  private drawMe(dt: number): void {
    const { run, me, lunge } = this;
    const { me: p } = this.pos;
    if (lunge && (lunge.left -= dt) <= 0) this.lunge = null;
    const out = lunge && lunge.left > MILONGA.stun * 0.5;
    let to = { x: LEFT, y: this.rowY(run.path[0].row) };
    if (out) to = { x: tile(lunge.to).x, y: this.rowY(lunge.to.row) };
    else if (run.phase === 'dark' || this.state === 'end') to = { x: tile(run.at).x, y: this.rowY(run.at.row) };
    else if (run.phase === 'rest') to = { x: LEFT, y: p.y };
    const moving = this.go(p, to.x, to.y, 300, dt);
    let frame = `base${Math.floor(this.clock * 3.7) % 2}`;
    if (lunge) frame = 'uy';
    else if (moving) frame = `paso${Math.floor(this.clock * 13) % 4}`;
    if (this.state === 'end') frame = run.phase === 'won' ? `gana${Math.floor(this.clock * 5) % 2}` : this.clock < 1 ? 'uy' : 'triste';
    me.setPosition(p.x, p.y).setDepth(5 + p.y / 1000 + 0.0002).setFlipX(run.phase === 'rest' ? moving : run.phase === 'show' ? false : this.left);
    if (me.frame.name !== frame) me.setFrame(frame, false, false);
  }

  private drawHud(): void {
    const { run } = this;
    this.coinText.setText(String(run.coins));
    this.songText.setText(`TEMA ${run.song + 1}/${SONGS.length}`);
    this.hearts.forEach((h, i) => (i < run.lives ? h.clearTint().setAlpha(1) : h.setTintFill(0x4a3657).setAlpha(0.8)));
    this.bulbs.forEach((b, i) => (i < run.lights ? b.clearTint().setAlpha(1) : b.setTintFill(0x4a3657).setAlpha(0.8)));
    const k = run.phase === 'dark' ? run.left / timeFor(run.path.length) : 1;
    this.timeBar.setScale(Math.max(0, k), 1).setFillStyle(k > 0.5 ? 0x6fe07a : k > 0.25 ? 0xffd23f : 0xff5a4a);
    this.hint.setVisible(this.state === 'ride').setText(this.words());
  }

  /** Lo que conviene hacer ahora, en pocas palabras. */
  private words(): string {
    const { run } = this;
    if (run.phase === 'dark' && run.faults > 0 && run.lights === MILONGA.lights) return 'SI TE PERDISTE, CON EL BOTÓN (O ESPACIO) PRENDÉS LA LUZ';
    if (run.song > 0) return '';
    if (run.phase === 'show') return 'MIRÁ BIEN POR DÓNDE PASAN';
    return run.phase === 'dark' ? 'REPETÍ EL MISMO CAMINO, UN PASO POR VEZ' : '';
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): MilongaRun {
    return this.run;
  }
}
