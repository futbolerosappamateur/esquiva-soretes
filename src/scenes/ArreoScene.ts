import Phaser from 'phaser';
import { ArreoRun, type ArreoEvent, type Vaca } from '../arreo/ArreoRun';
import { JUEGO, TOTAL } from '../arreo/arreoTuning';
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
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'rodeo', 'perra', 'jefa'] as const;
const FIELD = 'campo';
const art = (name: (typeof SHEETS)[number] | typeof FIELD) => `arreo-${name}`;
const BARRIO = 'agronomia';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xe8432f, 0xffd23f, 0x3f8fc0, 0xffffff, 0x4fae6a];
/** Dónde se para la arriera: del otro lado del alambrado del corral. */
const [JEFA_X, JEFA_Y] = [424, 90];

const T = {
  title: 'EL ARREO DE LA FACULTAD',
  how: 'LAS VACAS ESCAPAN DE VOS: DALES LA VUELTA Y EMPUJALAS AL CORRAL.',
  keys: 'FLECHAS O MOUSE: CORRÉS · ESPACIO O CLIC: LADRÁS\nLA MARRÓN ES MAÑERA: ARRIMATE · OJO CON LO QUE VAN DEJANDO',
  touch: 'JOYSTICK: CORRÉS · BOTÓN: LADRÁS\nLA MARRÓN ES MAÑERA: ARRIMATE · OJO CON LO QUE VAN DEJANDO',
  won: '¡TODAS AL CORRAL!',
  lost: 'SE HIZO DE NOCHE',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Agronomía: la perra ovejera que junta las vacas del tambo
 * (suelto, con ?prueba=arreo, en desarrollo o con ?debug). La mecánica está en
 * src/arreo; acá sólo se dibuja, suena y se toca.
 */
export class ArreoScene extends EspecialScene {
  private run!: ArreoRun;
  private dog!: Img;
  private woof!: Img;
  private boss!: Img;
  private shade!: Phaser.GameObjects.Graphics;
  private cows = new Map<Vaca, { img: Img; pace: number }>();
  private poops = new Map<object, Img>();
  private coinText!: Phaser.GameObjects.BitmapText;
  private cowText!: Phaser.GameObjects.BitmapText;
  private timeText!: Phaser.GameObjects.BitmapText;
  private poopText!: Phaser.GameObjects.BitmapText;
  private pace = 0;
  private was = false;
  /** Adónde manda el mouse a la perra (null: se maneja con el teclado o el joystick). */
  private goal: { x: number; y: number } | null = null;
  private mouse = { x: -1, y: -1 };
  /** La alegría o el susto de la arriera, y lo que dura. */
  private mood: { frame: 'bien' | 'uy'; time: number } = { frame: 'bien', time: 0 };

  constructor() {
    super(SCENES.ARREO);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/arreo/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    if (!this.textures.exists(art(FIELD))) this.load.image(art(FIELD), url(FIELD));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(art(FIELD)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [...SHEETS, FIELD].map((n) => art(n as typeof FIELD))) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new ArreoRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { cows: new Map(), poops: new Map(), pace: 0, was: false, goal: null, mouse: { x: -1, y: -1 }, mood: { frame: 'bien', time: 0 } });
    this.startSpecial(true);
    fitToTexture(this.add.image(0, 0, art(FIELD))).setOrigin(0).setDepth(0);
    this.boss = fitToTexture(this.add.image(JEFA_X, JEFA_Y, art('jefa'), 'mira')).setOrigin(30 / 66, 77 / 80).setFlipX(true).setDepth(1);
    this.shade = this.add.graphics().setDepth(2);
    this.dog = fitToTexture(this.add.image(0, 0, art('perra'), 'mira')).setOrigin(20 / 44, 31 / 34);
    this.woof = this.thing('guau').setOrigin(0, 0.5).setVisible(false);
    this.createHud();
    this.showIntro({ ...T, y: 150 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private createHud(): void {
    const box = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    box.fillStyle(0x120c18, 0.62).fillRoundedRect(4, 4, 46, 18, 5).fillRoundedRect(54, 4, 46, 18, 5).fillRoundedRect(186, 4, 108, 18, 5);
    fitToTexture(this.add.image(16, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    const poop = this.thing('sorete', 67, 13).setDepth(DEPTH.overlay);
    poop.setScale(poop.scale * 0.62);
    this.poopText = addText(this, 80, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffb08a });
    this.thing('vaquita', 199, 13).setDepth(DEPTH.overlay);
    this.cowText = addText(this, 211, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.timeText = addText(this, 288, 13, '', { ...HUD, origin: [1, 0.5], color: 0x9fe0ff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    let bark = press;
    let { moveX: mx, moveY: my } = this.controls;
    if (mx || my) this.goal = null;
    // Con el mouse, la perra corre hasta donde está el puntero.
    if (!isTouchPrimary()) {
      const p = this.input.activePointer;
      const { x, y } = logicalPoint(p);
      if (x !== this.mouse.x || y !== this.mouse.y) {
        if (this.mouse.x >= 0) this.goal = { x, y };
        this.mouse = { x, y };
      }
      if (p.isDown && !this.was) bark = true;
      this.was = p.isDown;
      if (this.goal) {
        const [dx, dy] = [this.goal.x - this.run.perra.x, this.goal.y - this.run.perra.y];
        const d = Math.hypot(dx, dy);
        const go = Math.min(1, d / 14);
        if (d > 2) [mx, my] = [(dx / d) * go, (dy / d) * go];
      }
    }
    for (const e of this.run.step(dt, mx, my, bark)) this.react(e);
  }

  private react(e: ArreoEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'bark':
        audio.play('woof');
        break;
      case 'moo':
        this.floating(e.x, e.y - 40, '¡MUU!', 0xffffff);
        break;
      case 'in': {
        audio.play('coin', run.guardadas % 8);
        this.mood = { frame: 'bien', time: 1.2 };
        const coin = fitToTexture(this.add.image(e.x, e.y - 20, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
        this.tweens.add({ targets: coin, x: 16, y: 13, duration: 550, ease: 'Quad.In', onComplete: () => coin.destroy() });
        break;
      }
      case 'plop':
        audio.play('land');
        break;
      case 'slip': {
        audio.play('splat');
        this.mood = { frame: 'uy', time: 1.1 };
        const spot = this.thing('mancha', e.x, e.y).setDepth(2);
        this.tweens.add({ targets: spot, alpha: 0, delay: 2200, duration: 800, onComplete: () => spot.destroy() });
        this.floating(e.x, e.y - 26, '¡PUAJ!', 0xffb08a);
        break;
      }
      case 'round':
        audio.play('missionDone');
        this.confetti(12);
        this.shout('¡BIEN! VIENEN MÁS', 0x6fe07a, 2);
        break;
      case 'start':
        this.shout(run.tanda === JUEGO.tandas.length - 1 ? '¡ÚLTIMA TANDA!' : '¡SE ESCAPARON OTRAS!', 0xffe14d, 2);
        break;
      case 'hurry':
        audio.play('scared');
        this.shout('¡QUEDAN 10 SEGUNDOS!', 0xff8a6a, 2);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, x, y, text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: y - 16, alpha: 0, delay: 250, duration: 650, onComplete: () => t.destroy() });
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
    this.time.delayedCall(1800, () => {
      const detail = `VACAS: ${run.guardadas} DE ${TOTAL} · SORETES PISADOS: ${run.pisados} · TIEMPO: ${Math.round(run.time)} S`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 140 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run, clock } = this;
    const d = run.perra;
    const over = this.state === 'end';
    this.mood.time = Math.max(0, this.mood.time - dt);
    this.shade.clear().fillStyle(0x1c3a14, 0.26);

    // Los que están más abajo tapan a los de arriba.
    for (const v of run.vacas) if (!this.cows.has(v)) this.cows.set(v, { img: fitToTexture(this.add.image(v.x, v.y, art('rodeo'), `${v.tipo}-mira`)).setOrigin(30 / 66, 47 / 50), pace: Math.random() });
    for (const [v, cow] of this.cows) {
      if (!run.vacas.includes(v)) {
        // Las de la tanda anterior ya están en el tambo.
        cow.img.destroy();
        this.cows.delete(v);
        continue;
      }
      const speed = over ? 0 : Math.hypot(v.vx, v.vy);
      cow.pace += (speed * dt) / (v.tipo === 'ternero' ? 15 : 19);
      const step = Math.floor(cow.pace * 6) % 6;
      const eats = Math.sin(clock * 0.9 + cow.pace * 40) > 0.1;
      cow.img.setFrame(speed > 5 ? `${v.tipo}-${v.susto ? 'corre' : 'va'}${step}` : `${v.tipo}-${eats && !v.susto ? 'come' : 'mira'}`);
      const jump = over && run.phase === 'won' ? Math.abs(Math.sin(clock * 8 + v.y)) * 4 : 0;
      cow.img.setPosition(v.x, v.y - jump).setFlipX(v.dir < 0).setOrigin(v.dir < 0 ? 36 / 66 : 30 / 66, 47 / 50).setDepth(3 + v.y / 100);
      this.shade.fillEllipse(v.x, v.y, v.tipo === 'ternero' ? 24 : 36, 9);
    }

    for (const p of run.soretes) {
      if (this.poops.has(p)) continue;
      const img = this.thing('sorete', p.x, p.y).setOrigin(0.5, 0.82).setDepth(3 + (p.y - 4) / 100);
      const size = img.scale * 0.92;
      img.setScale(0);
      this.tweens.add({ targets: img, scale: size, duration: 260, ease: 'Back.out' });
      this.poops.set(p, img);
    }
    for (const [p, img] of this.poops) {
      if (run.soretes.includes(p as { x: number; y: number })) continue;
      this.tweens.killTweensOf(img);
      img.destroy();
      this.poops.delete(p);
    }

    const speed = Math.hypot(d.vx, d.vy);
    this.pace += (speed * dt) / 17;
    const frame = over ? (run.phase === 'won' ? `contenta${Math.floor(clock * 6) % 2}` : 'mira') : run.slipping > 0 ? 'patina' : run.barking > 0.35 ? 'ladra' : speed > 10 ? `corre${Math.floor(this.pace * 6) % 6}` : 'jadea';
    this.dog.setFrame(frame).setPosition(d.x, d.y).setFlipX(d.dir < 0).setOrigin(d.dir < 0 ? 24 / 44 : 20 / 44, 31 / 34).setDepth(3 + d.y / 100);
    this.dog.setAngle(run.slipping > 0 ? Math.sin(clock * 22) * 9 : 0);
    this.shade.fillEllipse(d.x, d.y, 24, 7);
    const loud = run.barking > 0;
    this.woof.setVisible(loud && !over).setPosition(d.x + d.dir * 18, d.y - 20).setFlipX(d.dir < 0).setOrigin(d.dir < 0 ? 1 : 0, 0.5).setAlpha(run.barking / JUEGO.ladrido.time).setDepth(DEPTH.effects);
    if (loud) this.shade.lineStyle(1.6, 0xffe14d, run.barking * 0.9).strokeEllipse(d.x, d.y, JUEGO.ladrido.r * 2 * (1.1 - run.barking / JUEGO.ladrido.time), JUEGO.ladrido.r * 1.5 * (1.1 - run.barking / JUEGO.ladrido.time));

    this.boss.setFrame(over ? (run.phase === 'won' ? `gana${Math.floor(clock * 5) % 2}` : 'triste') : this.mood.time > 0 ? this.mood.frame : 'mira');
    this.coinText.setText(String(run.coins));
    this.poopText.setText(String(run.pisados));
    this.cowText.setText(`${run.vacas.length - run.faltan}/${run.vacas.length}`);
    const left = Math.ceil(run.left);
    this.timeText.setText(`${left} S`).setTint(left <= 10 ? 0xff8a6a : 0x9fe0ff);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): ArreoRun {
    return this.run;
  }
}
