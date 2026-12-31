import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { ColadosRun, type ColadosEvent } from '../colados/ColadosRun';
import { JUEGO } from '../colados/coladosTuning';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture, logicalPoint } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { isTouchPrimary } from '../input/device';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'cumple'] as const;
const FIELD = 'salon';
const art = (name: (typeof SHEETS)[number] | typeof FIELD) => `colados-${name}`;
const BARRIO = 'villa-santa-rita';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a8a, 0xffcf3a, 0x4fb8f0, 0x6fd05a, 0xa870f0];

/** Dónde apoya cada caja (el medio de abajo), y cuánto asoma el que sale. */
const CAJA = { x: 142, dx: 98, y: 124, dy: 68, alto: 28, asoma: 38 };
const lugar = (i: number) => ({ x: CAJA.x + (i % 3) * CAJA.dx, y: CAJA.y + Math.floor(i / 3) * CAJA.dy });
/** El dibujo del que se asoma, en unidades. */
const ALTO = 50;
const TORTA = { x: 432, y: 196 };
/** El teclado numérico, en el mismo orden que las cajas. */
const NUMEROS = [7, 8, 9, 4, 5, 6, 1, 2, 3].map((n) => `Numpad${n}`);

const T = {
  title: 'LOS COLADOS DEL CUMPLE',
  how: 'DALES A LOS SORETES ANTES DE QUE COMAN TORTA. ¡A LOS INVITADOS, NO!',
  keys: 'CON EL MOUSE: CLIC EN LA CAJA\nO FLECHAS Y ESPACIO, O EL TECLADO NUMÉRICO',
  touch: 'TOCÁ LA CAJA EN LA QUE SE ASOMAN',
  won: '¡QUE LOS CUMPLAS FELIZ!',
  late: 'SE COMIERON TODA LA TORTA',
};

type Img = Phaser.GameObjects.Image;
interface Caja {
  x: number;
  y: number;
  frente: Img;
  tapa: Img;
  atras: Img;
  quien: Img;
  escala: number;
}

/**
 * El especial de Villa Santa Rita: sacar a martillazos de cotillón a los
 * soretes que se colaron en los regalos (suelto, con ?prueba=colados, en
 * desarrollo o con ?debug). La mecánica está en src/colados.
 */
export class ColadosScene extends EspecialScene {
  private run!: ColadosRun;
  private cajas: Caja[] = [];
  private torta!: Img;
  private nena!: Img;
  private martillo!: Img;
  private coinText!: Phaser.GameObjects.BitmapText;
  private infoText!: Phaser.GameObjects.BitmapText;
  private at = 4;
  private repeat = 0;
  private pending: number[] = [];
  /** Lo que queda del golpe que se está dibujando. */
  private swing = 0;
  private gesto: { frame: 'gana' | 'susto'; time: number } = { frame: 'gana', time: 0 };

  constructor() {
    super(SCENES.COLADOS);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/colados/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    if (!this.textures.exists(art(FIELD))) this.load.image(art(FIELD), url(FIELD));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(art(FIELD)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const name of [...SHEETS, FIELD] as const) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new ColadosRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { cajas: [], at: 4, repeat: 0, pending: [], swing: 0, gesto: { frame: 'gana', time: 0 } });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art(FIELD))).setOrigin(0).setDepth(0);
    this.torta = this.thing('torta8', TORTA.x, TORTA.y).setOrigin(0.5, 62 / 66).setDepth(2);
    this.nena = fitToTexture(this.add.image(44, 266, art('cumple'), 'mira0')).setOrigin(38 / 82, 109 / 112).setDepth(2);
    this.cajas = Array.from({ length: JUEGO.cajas }, (_, i) => {
      const { x, y } = lugar(i);
      const fila = 4 + Math.floor(i / 3) * 4;
      const papel = (i + Math.floor(i / 3)) % 3;
      const quien = this.thing('sorete', x, y).setOrigin(0.5, 0).setDepth(fila + 1).setVisible(false);
      return {
        x,
        y,
        atras: this.thing(`atras${papel}`, x, y - CAJA.alto + 3).setOrigin(0.5, 1).setDepth(fila).setVisible(false),
        quien,
        frente: this.thing(`frente${papel}`, x, y).setOrigin(0.5, 31 / 32).setDepth(fila + 2),
        tapa: this.thing(`tapa${papel}`, x, y - CAJA.alto + 5).setOrigin(0.5, 22 / 24).setDepth(fila + 3),
        escala: quien.scale,
      };
    });
    // Gira desde la punta del mango.
    this.martillo = this.thing('martillo').setOrigin(50 / 56, 6 / 50).setDepth(20);
    this.createHud();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const i = this.under(p);
      if (this.state === 'ride' && i >= 0) this.pending.push(i);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const i = isTouchPrimary() ? -1 : this.under(p);
      if (i >= 0) this.at = i;
    });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      const i = NUMEROS.indexOf(e.code);
      if (this.state === 'ride' && i >= 0 && !e.repeat) this.pending.push(i);
    });
    this.showIntro({ ...T, y: 146 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private createHud(): void {
    this.add.graphics().setDepth(DEPTH.overlay - 1).fillStyle(0x120c18, 0.62).fillRoundedRect(4, 4, 46, 18, 5).fillRoundedRect(56, 4, 204, 18, 5);
    fitToTexture(this.add.image(16, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.infoText = addText(this, 64, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  /** La caja que está abajo del puntero, contando al que se asoma (-1: ninguna). */
  private under(p: Phaser.Input.Pointer): number {
    const { x, y } = logicalPoint(p);
    return Array.from({ length: JUEGO.cajas }, (_, i) => lugar(i)).findIndex((c) => Math.abs(x - c.x) < CAJA.dx / 2 && y > c.y - CAJA.dy + 2 && y <= c.y + 2);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    this.elegir(dt);
    if (press) this.pending.push(this.at);
    const golpes = this.pending;
    this.pending = [];
    for (const e of this.run.step(dt, golpes)) this.react(e);
  }

  /** Las flechas mueven el martillo de caja en caja. */
  private elegir(dt: number): void {
    const [mx, my] = [Math.round(this.controls.moveX), Math.round(this.controls.moveY)];
    if (!mx && !my) {
      this.repeat = 0;
      return;
    }
    const first = this.repeat === 0;
    this.repeat += dt;
    if (!first && this.repeat < 0.24) return;
    if (!first) this.repeat -= 0.11;
    const [c, f] = [this.at % 3, Math.floor(this.at / 3)];
    this.at = Phaser.Math.Clamp(f + my, 0, 2) * 3 + Phaser.Math.Clamp(c + mx, 0, 2);
  }

  private golpe(caja: number): void {
    this.at = caja;
    this.swing = 0.17;
    audio.play('bop');
  }

  private react(e: ColadosEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'shake':
        audio.play('rustle');
        break;
      case 'up':
        if (e.quien === 'gato') audio.play('meow');
        break;
      case 'miss':
        this.golpe(e.caja);
        break;
      case 'hat': {
        this.golpe(e.caja);
        const c = this.cajas[e.caja];
        this.pum(c, 0.7);
        const g = this.thing('gorro', c.x, c.y - 66).setDepth(21);
        this.tweens.add({ targets: g, x: c.x + (e.caja % 2 ? 46 : -46), angle: 400, duration: 620 });
        this.tweens.add({ targets: g, y: g.y - 20, duration: 220, ease: 'Quad.Out', yoyo: true, hold: 0, onComplete: () => g.destroy() });
        this.floating(c.x, c.y - 74, '¡OTRO MÁS!', 0xffe14d);
        break;
      }
      case 'hit': {
        this.golpe(e.caja);
        const c = this.cajas[e.caja];
        this.pum(c, 1);
        audio.play(e.quien === 'oro' ? 'coin' : 'combo', run.sacados % 6);
        if (e.quien === 'oro') {
          const m = fitToTexture(this.add.image(c.x, c.y - 44, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
          this.tweens.add({ targets: m, x: 16, y: 13, duration: 520, ease: 'Quad.In', onComplete: () => m.destroy() });
        }
        if (e.rapido) this.floating(c.x, c.y - 72, '¡RÁPIDO!', 0x9ff0a0);
        break;
      }
      case 'friend': {
        this.golpe(e.caja);
        const c = this.cajas[e.caja];
        this.pum(c, 0.8);
        audio.play(e.quien === 'gato' ? 'meow' : 'lifeLost');
        this.floating(c.x, c.y - 74, e.quien === 'gato' ? '¡ERA EL GATO!' : '¡ERA UNA INVITADA!', 0xffb08a);
        this.pierde();
        break;
      }
      case 'bite': {
        // Pega el salto de la caja a la mesa.
        const c = this.cajas[e.caja];
        const s = this.thing('sorete', c.x, c.y - 40).setDepth(22);
        this.tweens.add({ targets: s, x: TORTA.x - 6, duration: 420 });
        this.tweens.add({ targets: s, y: TORTA.y - 34, duration: 420, ease: 'Back.in', onComplete: () => {
          audio.play('bleh');
          this.pierde();
          this.tweens.add({ targets: s, x: GAME_WIDTH + 40, y: TORTA.y - 70, angle: 200, duration: 380, onComplete: () => s.destroy() });
        } });
        break;
      }
      case 'round':
        audio.play('missionDone');
        this.gesto = { frame: 'gana', time: 2 };
        this.confetti(14);
        if (run.phase !== 'won') this.shout('¡AFUERA TODOS!', 0x6fe07a, 2);
        break;
      case 'start':
        audio.play('whistle');
        this.shout(JUEGO.rondas[run.ronda].name, 0xffe14d, 2);
        if (run.perdidas > 0) this.floating(TORTA.x - 20, TORTA.y - 74, '¡MÁS TORTA!', 0x9ff0a0);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
      case 'gone':
        break;
    }
  }

  /** Se fue una porción: migas, y la cumpleañera se agarra la cabeza. */
  private pierde(): void {
    this.gesto = { frame: 'susto', time: 1.1 };
    this.cameras.main.shake(140, 0.004);
    for (let i = 0; i < 8; i++) {
      const m = this.thing('miga', TORTA.x + (Math.random() - 0.5) * 40, TORTA.y - 18).setDepth(21);
      this.tweens.add({ targets: m, x: m.x + (Math.random() - 0.5) * 50, y: m.y - 10 - Math.random() * 24, duration: 260, ease: 'Quad.Out', yoyo: true, onComplete: () => m.destroy() });
    }
  }

  private pum(c: Caja, k: number): void {
    const p = this.thing('pum', c.x, c.y - 46).setDepth(3 + Math.floor((c.y - CAJA.y) / CAJA.dy + 0.5) * 4 + 1);
    const s = p.scale * k;
    p.setScale(s * 0.5);
    this.tweens.add({ targets: p, scale: s * 1.25, duration: 130, ease: 'Quad.Out' });
    this.tweens.add({ targets: p, alpha: 0, delay: 130, duration: 150, onComplete: () => p.destroy() });
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, x, Math.max(36, y), text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 12, alpha: 0, delay: 450, duration: 450, onComplete: () => t.destroy() });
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
    this.time.delayedCall(won ? 700 : 300, () => audio.play(won ? 'victory' : 'gameOver'));
    if (won) this.confetti(40);
    this.time.delayedCall(won ? 2200 : 1800, () => {
      const detail = `SACASTE: ${run.sacados} · RÁPIDOS: ${run.rapidos} · PORCIONES PERDIDAS: ${run.perdidas}`;
      this.showResult({ title: won ? T.won : T.late, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 110 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run, clock, nena } = this;
    const over = this.state === 'end';
    this.cajas.forEach((c, i) => {
      const v = run.cajas[i];
      const sube = run.asoma(i) * CAJA.asoma;
      const abierta = !!v && v.t > 0;
      const sacude = v && v.t <= 0 ? Math.sin(v.t * 70) * 1.8 : 0;
      c.frente.setX(c.x + sacude);
      c.tapa.setVisible(!abierta).setX(c.x + sacude).setAngle(sacude * 1.4);
      c.atras.setVisible(abierta);
      c.quien.setVisible(abierta && sube > 0.5);
      if (!v || !abierta) return;
      const uy = v.pum >= 0;
      const frame = v.quien === 'bonete' ? (v.gorro ? 'bonete' : 'sorete') : v.quien;
      c.quien.setFrame(uy ? (v.quien === 'bonete' ? 'soreteUy' : `${v.quien}Uy`) : frame);
      // El dibujo se corta a la altura del borde de la caja, para que no asome por abajo.
      const { width, height } = c.quien.frame;
      c.quien.setCrop(0, 0, width, (height * Math.min(ALTO, sube + 12)) / ALTO);
      const salta = uy ? 0 : Math.abs(Math.sin(clock * 7 + i)) * 1.6 * run.asoma(i);
      c.quien.setPosition(c.x + (uy ? Math.sin(v.pum * 60) * 1.6 : 0), c.y - CAJA.alto - sube - salta).setScale(c.escala * (uy ? 1.08 : 1), c.escala);
    });
    this.torta.setFrame(`torta${Math.max(0, run.porciones)}`);
    this.gesto.time = Math.max(0, this.gesto.time - dt);
    const feliz = over ? run.phase === 'won' : this.gesto.time > 0 && this.gesto.frame === 'gana';
    const susto = over ? run.phase === 'lost' : this.gesto.time > 0 && this.gesto.frame === 'susto';
    nena.setFrame(susto ? 'susto' : feliz ? `gana${Math.floor(clock * 5) % 2}` : `mira${Math.floor(clock * 1.4) % 2}`);
    // El martillo espera parado en el pasillo, al lado de la caja elegida, y cae de golpe.
    this.swing = Math.max(0, this.swing - dt);
    const { x, y } = lugar(this.at);
    const baja = this.swing > 0 ? 1 : 0;
    this.martillo.setPosition(x + 49, y - 2).setAngle(baja ? 66 : 124 + Math.sin(clock * 4) * 3).setVisible(!over && (this.swing > 0 || !isTouchPrimary())).setAlpha(run.espera > JUEGO.martillo ? 0.55 : 1);
    this.coinText.setText(String(run.coins));
    const quedan = run.faltan.length + run.cajas.filter(Boolean).length;
    this.infoText.setText(`RONDA ${run.ronda + 1} DE ${JUEGO.rondas.length} · FALTAN ${quedan} · TORTA ${Math.max(0, run.porciones)}/${JUEGO.porciones}`);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): ColadosRun {
    return this.run;
  }
}
