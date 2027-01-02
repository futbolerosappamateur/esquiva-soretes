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
import { RecitalRun, type Caja, type RecitalEvent } from '../recital/RecitalRun';
import { CAJAS, PILAS, RECITAL } from '../recital/recitalTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'banda'] as const;
const PIECES = ['escenario', 'publico'] as const;
const art = (name: string) => `recital-${name}`;
const BARRIO = 'velez-sarsfield';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a8a, 0xffcf3a, 0x4f9af0, 0x6fd05a, 0xffffff];
/** La banda, atrás de las cajas: quién es, dónde está y a qué ritmo se mueve. */
const BANDA = [['bajista', 146, 2.1], ['cantante', 240, 1.9], ['trompetista', 334, 2.3]] as const;
const TABLAS = 130;

const T = {
  title: 'LA PRUEBA DE SONIDO',
  how: 'LAS CAJAS TAPAN A LA BANDA. ¡ROMPELAS CON LA PÚA!',
  keys: 'MOUSE O FLECHAS: MUEVE LA GUITARRA. CLIC O ESPACIO: LANZA LA PÚA.\nAGARRÁ LAS MONEDAS Y EL PARLANTE. ¡LOS SORETES, NO!',
  touch: 'ARRASTRÁ EL DEDO: MUEVE LA GUITARRA. AL SOLTAR, SALE LA PÚA.\nAGARRÁ LAS MONEDAS Y EL PARLANTE. ¡LOS SORETES, NO!',
  won: '¡ARRANCÓ EL RECITAL!',
  lost: 'NO QUEDAN PÚAS',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Vélez Sarsfield: hacer rebotar la púa con la guitarra para romper las cajas que
 * tapan a la banda (suelto, con ?prueba=recital, en desarrollo o con ?debug).
 * La mecánica está en src/recital.
 */
export class RecitalScene extends EspecialScene {
  private run!: RecitalRun;
  private guitarra!: Img;
  private banda: Img[] = [];
  private cajas = new Map<number, Img>();
  private puas = new Map<number, Img>();
  private cosas = new Map<number, Img>();
  private vidas: Img[] = [];
  private publico!: Img;
  private coinText!: Phaser.GameObjects.BitmapText;
  private infoText!: Phaser.GameObjects.BitmapText;
  private barra!: Phaser.GameObjects.Graphics;
  private target: number | null = null;
  private saca = false;
  /** Lo que se hunde la guitarra al pegarle a la púa, y lo que salta el público. */
  private golpe = 0;
  private salto = 0;

  constructor() {
    super(SCENES.RECITAL);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/recital/${name}@${scale}.${ext}`;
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
    this.run = new RecitalRun(Math.floor(Math.random() * 1e9) + 1);
    Object.assign(this, { cajas: new Map(), puas: new Map(), cosas: new Map(), target: null, saca: false, golpe: 0, salto: 0 });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art('escenario'))).setOrigin(0).setDepth(0);
    this.banda = BANDA.map(([n, x]) => fitToTexture(this.add.image(x, TABLAS, art('banda'), `${n}0`)).setOrigin(0.5, 73 / 76).setDepth(3));
    this.guitarra = this.thing('guitarra', 240, RECITAL.guitarra).setDepth(12);
    this.publico = fitToTexture(this.add.image(0, 244, art('publico'))).setOrigin(0).setDepth(16);
    this.apilar(false);
    this.createHud();
    const seguir = (p: Phaser.Input.Pointer) => (this.target = logicalPoint(p).x);
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!isTouchPrimary() || p.isDown) seguir(p);
    });
    // Con el dedo primero se acomoda y sale al levantarlo; con el mouse, en el acto.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      seguir(p);
      if (!isTouchPrimary() && this.state === 'ride') this.saca = true;
    });
    this.input.on('pointerup', () => {
      if (isTouchPrimary() && this.state === 'ride') this.saca = true;
    });
    this.showIntro({ ...T, y: 184 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  protected onPause(): void {
    this.saca = false;
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private cuadro(c: Caja): string {
    if (c.clase === 'bombo') return 'bombo';
    if (c.clase === 'baul') return c.golpes > 1 ? 'baul' : 'baul-abierto';
    return `caja${c.id % 3}`;
  }

  /** La pila nueva cae del techo, de a una fila. */
  private apilar(cayendo: boolean): void {
    this.cajas.forEach((i) => i.destroy());
    this.cajas.clear();
    for (const c of this.run.cajas) {
      const img = this.thing(this.cuadro(c), c.x, c.y).setDepth(6);
      this.cajas.set(c.id, img);
      if (!cayendo) continue;
      img.y = c.y - 130;
      this.tweens.add({ targets: img, y: c.y, delay: (114 - c.y) * 5 + (c.id % 5) * 24, duration: 360, ease: 'Bounce.out' });
    }
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1).fillStyle(0x120c18, 0.62);
    g.fillRoundedRect(4, 4, 42, 18, 5).fillRoundedRect(50, 4, 176, 18, 5).fillRoundedRect(230, 4, 88, 18, 5);
    fitToTexture(this.add.image(15, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 26, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.infoText = addText(this, 57, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.vidas = Array.from({ length: RECITAL.vidas }, (_, i) => this.thing('pua', 244 + i * 20, 13).setDepth(DEPTH.overlay));
    for (const v of this.vidas) v.setScale(v.scale * 1.2);
    this.barra = this.add.graphics().setDepth(13);
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    const move = this.controls.moveX;
    if (move) this.target = null;
    const saca = this.saca || (jump && !isTouchPrimary());
    this.saca = false;
    for (const e of this.run.step(dt, { move, target: this.target, saca })) this.react(e);
  }

  private react(e: RecitalEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'saca':
        audio.play('dash');
        break;
      case 'pared':
        audio.play('bop');
        break;
      case 'guitarra':
        audio.play('combo', 1);
        this.golpe = 1;
        break;
      case 'bombo': {
        audio.play('drumHand', 1);
        const i = this.cajas.get(e.caja.id);
        if (i) this.latir(i);
        break;
      }
      case 'raja': {
        audio.play('drumStick');
        const i = this.cajas.get(e.caja.id)?.setFrame(this.cuadro(e.caja));
        if (i) this.latir(i);
        break;
      }
      case 'rompe':
        audio.play('combo', 2 + (run.rotas % 5));
        if (e.solo) this.floating(e.caja.x, e.caja.y, '¡EL PÚBLICO AYUDA!', 0xffffff);
        this.romper(e.caja);
        this.salto = 0.5;
        break;
      case 'agarra': {
        const { clase, x, y } = e.cosa;
        if (clase === 'moneda') {
          audio.play('coin');
          this.floating(x, y - 10, '+1', 0xffe14d);
        } else if (clase === 'eco') {
          audio.play('abilityReady');
          this.floating(x, y - 14, '¡ECO, ECO, ECO!', 0x8ad8ff);
        } else {
          audio.play('splat');
          this.cameras.main.shake(160, 0.004);
          this.floating(x, y - 14, '¡PUAJ! ¡RESBALA!', 0xff8a6a);
        }
        break;
      }
      case 'cae':
        audio.play(run.puas.length ? 'bop' : 'scared');
        if (!run.puas.length) this.floating(e.x, 226, '¡SE LA LLEVÓ EL PÚBLICO!', 0xff8a6a);
        this.salto = 1;
        break;
      case 'pila':
        audio.play('bonus');
        this.shout('¡ESO!', 0xffe14d, 3);
        this.salto = 2;
        this.confetti(16);
        break;
      case 'start':
        this.apilar(true);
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

  private latir(i: Img): void {
    const s = fitToTexture(i).scale;
    this.tweens.add({ targets: i, scale: s * 1.16, duration: 60, yoyo: true });
  }

  private romper(c: Caja): void {
    const img = this.cajas.get(c.id);
    this.cajas.delete(c.id);
    if (!img) return;
    this.tweens.add({ targets: img, scale: img.scale * 1.25, alpha: 0, angle: c.id % 2 ? 12 : -12, duration: 150, onComplete: () => img.destroy() });
    for (let k = 0; k < 4; k++) {
      const b = this.thing('pedazo', c.x + (k - 1.5) * 8, c.y).setDepth(11).setAngle(k * 80);
      this.tweens.add({ targets: b, x: b.x + (k - 1.5) * 16, y: c.y + 46, angle: b.angle + 260, alpha: 0, duration: 520, ease: 'Quad.in', onComplete: () => b.destroy() });
    }
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, Phaser.Math.Clamp(x, 80, GAME_WIDTH - 80), Math.max(34, y), text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 14, alpha: 0, delay: 600, duration: 400, onComplete: () => t.destroy() });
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
    this.time.delayedCall(won ? 500 : 300, () => audio.play(won ? 'victory' : 'gameOver'));
    if (won) this.confetti(50);
    this.time.delayedCall(won ? 2400 : 1800, () => {
      const detail = won ? `PÚAS QUE QUEDARON: ${run.vidas} · MONEDAS: ${run.coins}` : `CAJAS ROTAS: ${run.rotas} DE ${CAJAS}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 184 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  /** Cada cosa del juego con su dibujo: aparecen y se van solas. */
  private seguirA<V extends { id: number; x: number; y: number }>(todas: readonly V[], dibujos: Map<number, Img>, nuevo: (v: V) => Img): void {
    for (const v of todas) {
      let i = dibujos.get(v.id);
      if (!i) dibujos.set(v.id, (i = nuevo(v)));
      i.setPosition(v.x, v.y);
    }
    if (dibujos.size === todas.length) return;
    const van = new Set(todas.map((v) => v.id));
    dibujos.forEach((i, id) => {
      if (van.has(id)) return;
      i.destroy();
      dibujos.delete(id);
    });
  }

  protected draw(dt: number): void {
    const { run, clock } = this;
    this.golpe = Math.max(0, this.golpe - dt * 7);
    this.salto = Math.max(0, this.salto - dt);
    const fiesta = run.phase === 'won' || run.phase === 'fin';
    this.banda.forEach((b, i) => {
      const [n, , ritmo] = BANDA[i];
      const t = clock * ritmo * (fiesta ? 2 : 1);
      b.setFrame(`${n}${Math.floor(t * 2) % 2}`).setY(TABLAS - (fiesta ? 5 * Math.abs(Math.sin(t * 3.1)) : 0));
    });
    this.seguirA(run.puas, this.puas, () => this.thing('pua').setDepth(14));
    this.seguirA(run.cosas, this.cosas, (c) => this.thing(c.clase).setDepth(13));
    for (const p of run.puas) this.puas.get(p.id)?.setRotation(run.phase === 'vuela' ? Math.atan2(p.vy, p.vx) + Math.PI / 2 : 0);
    for (const c of run.cosas) this.cosas.get(c.id)?.setRotation(0.16 * Math.sin(clock * 5 + c.id));
    fitToTexture(this.guitarra);
    const patina = run.resbala > 0;
    this.guitarra.setPosition(run.x + (patina ? Math.sin(clock * 34) * 0.8 : 0), RECITAL.guitarra + this.golpe * 2.4).setFrame(patina ? 'guitarra-sucia' : 'guitarra').setScale(this.guitarra.scaleX * (run.media / RECITAL.media), this.guitarra.scaleY);
    this.publico.setY(244 - (this.salto > 0 || fiesta ? 5 * Math.abs(Math.sin(clock * 9)) : 1.4 * Math.abs(Math.sin(clock * 3))));
    this.barra.clear();
    if (run.phase === 'pegada' && this.state === 'ride') this.barra.fillStyle(0x120c18, 0.6).fillRect(run.x - 15, 221, 30, 4).fillStyle(run.apuro < 0.35 ? 0xff8a5a : 0x8af09a, 1).fillRect(run.x - 14, 222, 28 * run.apuro, 2);
    this.vidas.forEach((v, i) => v.setAlpha(i < run.vidas ? 1 : 0.22));
    this.coinText.setText(String(run.coins));
    this.infoText.setText(`PILA ${run.pila + 1} DE ${PILAS.length} · FALTAN ${run.quedan}`);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): RecitalRun {
    return this.run;
  }
}
