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
import { isTouchPrimary } from '../input/device';
import { colorOf, EMPTY, kindOf, nameOf, POOP, PulgasRun, type PulgasEvent } from '../pulgas/PulgasRun';
import { ASKS, PULGAS, STALLS } from '../pulgas/pulgasTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'bichos'] as const;
const PIECES_ART = ['puesto'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof PIECES_ART)[number]) => `pulgas-${name}`;
const BARRIO = 'colegiales';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0x6fe07a];
/** La lona en la pantalla: los mismos números que scripts/pulgas/generar-pulgas.mjs. */
const AREA = { x: 18, y: 77, w: 444, h: 184 };
/** Donde se muestra lo que piden. */
const ASK = { x: 200, y: 51, w: 268 };
/** Lo que tarda un salto de pulga (s). */
const HOP = 0.45;

const T = {
  title: 'EL MERCADO DE PULGAS',
  how: 'BUSCÁ LO QUE TE PIDEN ENTRE TODAS LAS COSAS',
  keys: 'TOCALO CON EL MOUSE, O FLECHAS PARA IR Y ESPACIO PARA AGARRAR\nCAZÁ PULGAS Y NO METAS LA MANO EN UN SORETE',
  touch: 'TOCALO CON EL DEDO\nCAZÁ PULGAS Y NO METAS LA MANO EN UN SORETE',
  won: '¡VENDISTE TODO!',
  lost: '¡CERRÓ EL MERCADO!',
};

type Img = Phaser.GameObjects.Image;
/** Un numerito fijo para cada lugar, así las cosas quedan tiradas y no en fila. */
const wobble = (n: number, k: number) => {
  const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

/**
 * El especial de Colegiales: el mercado de pulgas, encontrar lo que pide cada
 * cliente (suelto, con ?prueba=pulgas, en desarrollo o con ?debug). La mecánica
 * está en src/pulgas; acá sólo se dibuja, suena y se toca.
 */
export class PulgasScene extends EspecialScene {
  private run!: PulgasRun;
  /** Lo que hay en cada lugar (null: vacío). */
  private things: (Img | null)[] = [];
  private fleas: { img: Img; from: { x: number; y: number }; to: { x: number; y: number }; t: number }[] = [];
  private hand!: Img;
  private ask!: Phaser.GameObjects.Container;
  private askIcon!: Img;
  private askText!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private stallText!: Phaser.GameObjects.BitmapText;
  private foundText!: Phaser.GameObjects.BitmapText;
  private timeText!: Phaser.GameObjects.BitmapText;
  /** La mano sólo se ve si se juega con el teclado. */
  private keys = false;
  private shown: number | null = null;

  constructor() {
    super(SCENES.PULGAS);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/pulgas/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of PIECES_ART) if (!this.textures.exists(art(name))) this.load.image(art(name), url(name));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const key of PIECES_ART.map(art)) this.textures.get(key).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [...SHEETS, ...PIECES_ART].map(art)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new PulgasRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { things: [], fleas: [], keys: !isTouchPrimary(), shown: null });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art('puesto'))).setOrigin(0);
    this.createHud();
    this.hand = this.bug('mano', 0, 0, 40).setOrigin(0.35, 0.1);
    this.fill();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.poke(p));
    this.showIntro({ ...T, y: 130 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private bug(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('bichos'), frame)).setDepth(depth);
  }

  private spot(cell: number): { x: number; y: number } {
    const { cols, rows } = this.run.shape;
    const [w, h] = [AREA.w / cols, AREA.h / rows];
    return { x: AREA.x + ((cell % cols) + 0.5) * w + wobble(cell, 1) * Math.max(0, w - 38) * 0.3, y: AREA.y + (Math.floor(cell / cols) + 0.5) * h + wobble(cell, 2) * Math.max(0, h - 36) * 0.25 };
  }

  /** Cuánto se agranda cada cosa: con menos cosas, más grandes. */
  private get size(): number {
    const { cols, rows } = this.run.shape;
    return Math.min(1.3, AREA.w / cols / 39, AREA.h / rows / 37);
  }

  /** El puesto que toca, con las cosas que van cayendo. */
  private fill(): void {
    const { run } = this;
    this.things.forEach((t) => t?.destroy());
    this.fleas.forEach((f) => f.img.destroy());
    this.things = run.cells.map((item, cell) => {
      if (item === EMPTY) return null;
      const { x, y } = this.spot(cell);
      const img = item === POOP ? this.bug('sorete', x, y) : fitToTexture(this.add.image(x, y, art('cosas'), `${kindOf(item).id}${colorOf(item)}`));
      const scale = img.scale * this.size;
      img.setDepth(5 + y / 100).setAngle(wobble(cell, 3) * 14).setAlpha(0).setScale(scale * 1.6);
      this.tweens.add({ targets: img, alpha: 1, scale, delay: cell * 14, duration: 200, ease: 'Quad.In' });
      return img;
    });
    this.fleas = run.fleas.map(() => ({ img: this.bug('pulga', -40, -40, 20), from: { x: -40, y: -40 }, to: { x: -40, y: -40 }, t: HOP }));
  }

  private createHud(): void {
    const hud = this.add.graphics().setDepth(DEPTH.overlay - 1);
    hud.fillStyle(0x120c18, 0.62).fillRoundedRect(4, 4, 48, 20, 5).fillRoundedRect(118, 4, 82, 20, 5).fillRoundedRect(204, 4, 96, 20, 5).fillRoundedRect(304, 4, 56, 20, 5);
    fitToTexture(this.add.image(16, 14, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 27, 14, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.stallText = addText(this, 159, 14, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.foundText = addText(this, 252, 14, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.timeText = addText(this, 332, 14, '', { ...HUD, origin: 0.5, color: 0xffffff });
    const bubble = this.add.graphics();
    bubble.fillStyle(0x2a1d33, 0.9).fillRoundedRect(-ASK.w / 2, -17, ASK.w, 34, 8).lineStyle(1.6, 0xffd23f, 1).strokeRoundedRect(-ASK.w / 2, -17, ASK.w, 34, 8);
    this.askIcon = fitToTexture(this.add.image(-ASK.w / 2 + 22, 0, art('cosas'), 'lampara0'));
    this.askIcon.setScale(this.askIcon.scale * 0.78);
    this.askText = addText(this, 18, 0, '', { origin: 0.5, color: 0xffffff });
    this.ask = this.add.container(ASK.x, ASK.y, [bubble, this.askIcon, this.askText]).setDepth(30).setVisible(false);
  }

  protected starImage(x: number, y: number): Img {
    return this.bug('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  private poke(p: Phaser.Input.Pointer): void {
    if (this.state !== 'ride') return;
    this.keys = false;
    const { cols, rows } = this.run.shape;
    // Una pulga se puede cazar tocándola a ella, aunque esté en el borde de su lugar.
    const flea = this.run.fleas.find((f) => f.cell !== null && this.run.cells[f.cell] !== this.run.wanted && Math.hypot(this.fleas[f.id].img.x - p.worldX, this.fleas[f.id].img.y - p.worldY) < 11);
    const cell = flea?.cell ?? null;
    const [col, row] = cell !== null ? [cell % cols, Math.floor(cell / cols)] : [Math.floor(((p.worldX - AREA.x) / AREA.w) * cols), Math.floor(((p.worldY - AREA.y) / AREA.h) * rows)];
    for (const e of this.run.touch(col, row)) this.react(e);
  }

  protected advance(dt: number, press: boolean): void {
    const { moveX, moveY } = this.controls;
    // El espacio agarra; un dedo o el mouse ya tocaron por su cuenta.
    if (press || moveX || moveY) this.keys = true;
    for (const e of this.run.step(dt, { x: moveX, y: moveY, act: press })) this.react(e);
  }

  private react(e: PulgasEvent): void {
    switch (e.type) {
      case 'move':
        audio.play('click');
        break;
      case 'ask':
        audio.play('click');
        break;
      case 'found':
        this.sell(e.cell, e.quick);
        break;
      case 'wrong':
        audio.play('scared');
        this.shake(e.cell);
        this.float(e.cell, `ESE NO · -${PULGAS.cost.wrong} S`, 0xffb08a);
        break;
      case 'poop': {
        audio.play('splat');
        this.shake(e.cell);
        const { x, y } = this.spot(e.cell);
        const stain = this.bug('mancha', x, y, 18);
        this.tweens.add({ targets: stain, alpha: 0, delay: 700, duration: 500, onComplete: () => stain.destroy() });
        this.float(e.cell, `¡PUAJ! -${PULGAS.cost.poop} S`, 0xffb08a);
        break;
      }
      case 'empty':
        audio.play('land');
        break;
      case 'hop': {
        const flea = this.fleas[e.flea];
        flea.from = e.from === null ? { x: -20, y: 40 } : { x: flea.img.x, y: flea.img.y };
        flea.to = this.perch(e.to);
        flea.t = 0;
        break;
      }
      case 'swap':
        this.swap(e.a, e.b);
        break;
      case 'caught': {
        audio.play(e.paid ? 'coin' : 'bonus');
        this.float(e.cell, e.paid ? '¡TE CACÉ! +1' : '¡TE CACÉ!', 0xffe14d);
        const { img } = this.fleas[e.flea];
        const ghost = this.bug('salto', img.x, img.y, 21);
        this.tweens.add({ targets: ghost, y: img.y - 60, angle: 400, alpha: 0, duration: 700, onComplete: () => ghost.destroy() });
        break;
      }
      case 'hint':
        audio.play('bonus');
        break;
      case 'done':
        audio.play('missionDone');
        if (e.stall + 1 < STALLS.length) this.shout('¡PUESTO VACÍO! VIENE OTRO', 0x6fe07a, 1.5);
        break;
      case 'stall':
        this.fill();
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private perch(cell: number): { x: number; y: number } {
    const { x, y } = this.spot(cell);
    return { x: x + wobble(cell, 4) * 5, y: y - 13 * this.size };
  }

  /** Lo encontrado vuela hasta quien lo pidió. */
  private sell(cell: number, quick: boolean): void {
    const img = this.things[cell];
    this.things[cell] = null;
    audio.play(quick ? 'bonus' : 'coin');
    this.float(cell, quick ? '¡AL TOQUE!' : '¡ESE!', 0x6fe07a);
    if (!img) return;
    this.tweens.killTweensOf(img);
    img.setDepth(35).setAlpha(1);
    this.tweens.add({ targets: img, x: ASK.x - ASK.w / 2 + 22, y: ASK.y, angle: 0, scale: img.scale * 0.6, duration: 380, ease: 'Quad.InOut', onComplete: () => img.destroy() });
  }

  private swap(a: number, b: number): void {
    const { things } = this;
    [things[a], things[b]] = [things[b], things[a]];
    for (const cell of [a, b]) {
      const img = things[cell];
      if (!img) continue;
      this.tweens.killTweensOf(img);
      const { x, y } = this.spot(cell);
      // En el aire se ven arriba de las demás.
      img.setAlpha(1).setDepth(12);
      this.tweens.add({ targets: img, x, y, duration: HOP * 1000, ease: 'Sine.InOut', onComplete: () => img.setDepth(5 + y / 100) });
    }
  }

  private shake(cell: number): void {
    const img = this.things[cell];
    if (!img) return;
    const { x } = this.spot(cell);
    this.tweens.add({ targets: img, x: x + 3, duration: 45, yoyo: true, repeat: 3, onComplete: () => img.setX(x) });
  }

  private float(cell: number, text: string, color: number): void {
    const { x, y } = this.spot(cell);
    const t = addText(this, Phaser.Math.Clamp(x, 60, GAME_WIDTH - 60), Math.max(84, y - 14), text, { ...HUD, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 12, duration: 900, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 650, duration: 250 });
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
    this.time.delayedCall(1700, () => {
      const detail = won ? `ERRORES: ${run.errors} · PULGAS: ${run.caught} · TIEMPO: ${Math.round(run.time)} S` : `ENCONTRASTE ${run.found} DE ${ASKS}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 130 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    const { wanted } = run;
    const playing = this.state === 'ride' || this.state === 'paused';
    // El pedido sigue a la vista después de un error: sólo se va cuando ya se encontró.
    const asked = playing && run.phase === 'play' && run.asked < run.asks.length ? run.asks[run.asked] : null;
    if (asked !== this.shown) {
      this.shown = asked;
      this.ask.setVisible(asked !== null);
      if (asked !== null) {
        this.askIcon.setFrame(`${kindOf(asked).id}${colorOf(asked)}`);
        this.askText.setText(`BUSCO ${nameOf(asked)}`);
        this.ask.setScale(0.7);
        this.tweens.add({ targets: this.ask, scale: 1, duration: 220, ease: 'Back.Out' });
      }
    }
    // Si hace rato que se busca, lo pedido se sacude.
    if (run.hint && wanted !== null) this.things[run.cells.indexOf(wanted)]?.setAngle(16 * Math.sin(this.clock * 11));
    this.drawFleas(dt);
    this.hand.setVisible(this.keys && playing && run.phase === 'play');
    if (this.hand.visible) {
      const { x, y } = this.spot(run.cursor.row * run.shape.cols + run.cursor.col);
      const k = Math.min(1, dt * 24);
      this.hand.setPosition(Phaser.Math.Linear(this.hand.x, x, k), Phaser.Math.Linear(this.hand.y, y + 2, k));
    }
    this.coinText.setText(String(run.coins));
    this.stallText.setText(`PUESTO ${run.stall + 1}/${STALLS.length}`);
    this.foundText.setText(`VENDIDOS ${run.found}/${ASKS}`);
    const left = Math.ceil(run.left);
    this.timeText.setText(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`).setTint(left < 20 ? 0xff8a6a : 0xffffff);
  }

  private drawFleas(dt: number): void {
    this.run.fleas.forEach((flea, i) => {
      const f = this.fleas[i];
      if (!f) return;
      f.t = Math.min(HOP, f.t + dt);
      const k = f.t / HOP;
      const air = k < 1;
      f.img.setVisible(flea.cell !== null && this.run.phase === 'play').setFrame(air ? 'salto' : 'pulga');
      f.img.setPosition(Phaser.Math.Linear(f.from.x, f.to.x, k), Phaser.Math.Linear(f.from.y, f.to.y, k) - 34 * 4 * k * (1 - k) + (air ? 0 : 0.8 * Math.sin(this.clock * 9 + i * 2)));
      if (air) f.img.setFlipX(f.to.x < f.from.x);
    });
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): PulgasRun {
    return this.run;
  }
  /** Dónde está un lugar en la pantalla. */
  debugSpot(cell: number): { x: number; y: number } {
    return this.spot(cell);
  }
}
