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
import { PistaRun, type PistaEvent } from '../pista/PistaRun';
import { CIRCUITOS, PISTA } from '../pista/pistaTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'autos', 'ella'] as const;
const FIELDS = CIRCUITOS.map((_, i) => `circuito${i}`);
const art = (name: string) => `pista-${name}`;
const BARRIO = 'villa-riachuelo';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a8a, 0xffcf3a, 0x4fb8f0, 0x6fd05a, 0xffffff];
const TAU = Math.PI * 2;

const ELLA = { x: 32, y: 262 };
/** El autito está modelado mirando para cada lado, así la luz siempre viene de arriba. */
const GIROS = 32;
const PILA = { x: 420, y: 8, w: 46, h: 10 };

const T = {
  title: 'LA PISTA DE AUTITOS',
  how: 'APRETÁ PARA ACELERAR Y SOLTÁ ANTES DE LAS CURVAS.',
  keys: 'MANTENÉ APRETADO ESPACIO, UNA FLECHA O EL MOUSE\n¡OJO CON LOS SORETES A CUERDA! VUELTA RÁPIDA, UNA MONEDA.',
  touch: 'MANTENÉ EL DEDO EN LA PANTALLA\n¡OJO CON LOS SORETES A CUERDA! VUELTA RÁPIDA, UNA MONEDA.',
  won: '¡BANDERA A CUADROS!',
  pila: 'SE GASTÓ LA PILA',
  autos: 'NO QUEDAN AUTITOS',
};
const coma = (n: number) => n.toFixed(1).replace('.', ',');

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Villa Riachuelo: manejar un autito de pista con un solo botón
 * (suelto, con ?prueba=pista, en desarrollo o con ?debug).
 * La mecánica está en src/pista.
 */
export class PistaScene extends EspecialScene {
  private run!: PistaRun;
  private mesa!: Img;
  private auto!: Img;
  private sombra!: Img;
  private ella!: Img;
  private bichos: Img[] = [];
  private vidas: Img[] = [];
  private pila!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.BitmapText;
  private infoText!: Phaser.GameObjects.BitmapText;
  private teclas: Phaser.Input.Keyboard.Key[] = [];
  /** Lo que falta para el próximo soplo de humo y para el próximo ruidito del motor. */
  private humo = 0;
  private motor = 0;
  /** La voltereta del que se cayó: de dónde sale, para dónde y hace cuánto. */
  private vuelo: { x: number; y: number; a: number; lado: number; t: number } | null = null;
  private gesto: { frame: 'gana' | 'susto'; time: number } = { frame: 'gana', time: 0 };

  constructor() {
    super(SCENES.PISTA);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/pista/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of FIELDS) if (!this.textures.exists(art(name))) this.load.image(art(name), url(name));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const name of FIELDS) this.textures.get(art(name)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const name of [...SHEETS, ...FIELDS]) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new PistaRun();
    Object.assign(this, { bichos: [], vidas: [], humo: 0, motor: 0, vuelo: null, gesto: { frame: 'gana', time: 0 } });
    this.startSpecial('pausa');
    this.mesa = fitToTexture(this.add.image(0, 0, art(FIELDS[0]))).setOrigin(0).setDepth(0);
    this.ella = fitToTexture(this.add.image(ELLA.x, ELLA.y, art('ella'), 'mira0')).setOrigin(46 / 108, 129 / 132).setDepth(30);
    this.sombra = this.thing('sombra').setDepth(19).setAlpha(0.35);
    this.auto = fitToTexture(this.add.image(0, 0, art('autos'), 'auto0')).setDepth(20);
    this.createHud();
    this.armar();
    const { SPACE, UP, RIGHT, W, D } = Phaser.Input.Keyboard.KeyCodes;
    this.teclas = [SPACE, UP, RIGHT, W, D].flatMap((c) => this.input.keyboard?.addKey(c, false) ?? []);
    this.showIntro({ ...T, y: 112 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1).fillStyle(0x120c18, 0.62);
    g.fillRoundedRect(4, 4, 42, 18, 5).fillRoundedRect(50, 4, 250, 18, 5).fillRoundedRect(304, 4, 92, 18, 5).fillRoundedRect(400, 4, 76, 18, 5);
    fitToTexture(this.add.image(15, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 26, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.infoText = addText(this, 57, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.vidas = Array.from({ length: PISTA.vidas }, (_, i) => this.thing('vida', 315 + i * 17.5, 13).setDepth(DEPTH.overlay));
    this.thing('rayo', 409, 13).setDepth(DEPTH.overlay);
    this.pila = this.add.graphics().setDepth(DEPTH.overlay);
  }

  /** La mesa del circuito que toca, con sus soretes a cuerda. */
  private armar(): void {
    fitToTexture(this.mesa.setTexture(art(FIELDS[this.run.circuito])));
    for (const b of this.bichos) b.destroy();
    this.bichos = this.run.soretes.map(() => this.thing('cuerda0').setOrigin(0.5, 22 / 25));
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  private get gas(): boolean {
    return this.teclas.some((k) => k.isDown) || this.input.manager.pointers.some((p) => p.isDown);
  }

  protected advance(dt: number): void {
    const { run } = this;
    const gas = this.gas;
    for (const e of run.step(dt, gas)) this.react(e);
    if (run.phase !== 'corre') return;
    this.motor -= dt;
    if (run.v > 12 && this.motor <= 0) {
      this.motor = 0.085;
      audio.play('autito', Math.round(run.v / 25));
    }
    this.humo -= dt;
    if (run.cola > 0.18 && this.humo <= 0) {
      this.humo = 0.06;
      this.soplo();
    }
  }

  private react(e: PistaEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'cae':
      case 'choca': {
        const p = run.aca;
        this.vuelo = { x: e.x, y: e.y, a: p.a, lado: e.type === 'cae' ? -Math.sign(p.k) || 1 : 0, t: 0 };
        audio.play(e.type === 'cae' ? 'scared' : 'splat');
        this.cameras.main.shake(140, 0.004);
        this.floating(e.x, e.y - 22, e.type === 'cae' ? '¡AFUERA!' : '¡PUAJ!', 0xff8a6a);
        this.gesto = { frame: 'susto', time: 1.3 };
        break;
      }
      case 'vuelve':
        this.vuelo = null;
        audio.play('click');
        break;
      case 'vuelta': {
        const { x, y } = run.aca;
        audio.play(e.rapida ? 'coin' : 'checkpoint');
        this.floating(x, y + 26, e.rapida ? `¡${coma(e.tiempo)}! +1` : coma(e.tiempo), e.rapida ? 0xffe14d : 0xffffff);
        if (e.rapida) this.gesto = { frame: 'gana', time: 1 };
        if (run.vueltas === PISTA.vueltas - 1) this.shout('¡ÚLTIMA VUELTA!', 0xffe14d, 1.5);
        break;
      }
      case 'done':
        audio.play('missionDone');
        this.confetti(14);
        this.gesto = { frame: 'gana', time: 2 };
        break;
      case 'larga':
        audio.play('start');
        this.armar();
        this.shout(run.nivel.nombre, 0xffe14d, 1.8);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false, e.por);
        break;
    }
  }

  private soplo(): void {
    const p = this.run.aca;
    const c = this.thing('humo', p.x - Math.cos(p.a) * 9, p.y - Math.sin(p.a) * 9).setDepth(18).setAlpha(0.8);
    this.tweens.add({ targets: c, scale: c.scale * 2, alpha: 0, duration: 380, onComplete: () => c.destroy() });
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, Phaser.Math.Clamp(x, 40, GAME_WIDTH - 40), y, text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 10, alpha: 0, delay: 800, duration: 450, onComplete: () => t.destroy() });
  }

  private confetti(n: number): void {
    for (let i = 0; i < n; i++) {
      const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(CONFETTI[i % CONFETTI.length]).setDepth(DEPTH.effects);
      this.tweens.add({ targets: bit, y: 290, angle: 500, delay: Math.random() * 400, duration: 1200 + Math.random() * 1200, onComplete: () => bit.destroy() });
    }
  }

  private finish(won: boolean, por: 'pila' | 'autos' = 'pila'): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    this.time.delayedCall(won ? 700 : 300, () => audio.play(won ? 'victory' : 'gameOver'));
    if (won) this.confetti(40);
    this.time.delayedCall(won ? 2200 : 1800, () => {
      const detail = won ? `VUELTAS RÁPIDAS: ${run.rapidas} · AUTITOS: ${run.vidas}` : `CIRCUITOS TERMINADOS: ${run.ganados} DE ${CIRCUITOS.length}`;
      this.showResult({ title: won ? T.won : T[por], color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 110 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  /** El autito mirando para `a`: el dibujo más parecido, y lo que falta se gira. */
  private poner(x: number, y: number, a: number, alto = 0): void {
    const g = ((a % TAU) + TAU) % TAU;
    const n = Math.round((g / TAU) * GIROS);
    this.auto.setFrame(`auto${n % GIROS}`).setPosition(x, y - alto).setRotation(g - (n * TAU) / GIROS);
    fitToTexture(this.auto);
    this.sombra.setPosition(x + 1 + alto * 0.2, y + 2 + alto * 0.1).setRotation(a);
  }

  protected draw(dt: number): void {
    const { run, clock } = this;
    const over = this.state === 'end';
    const p = run.aca;
    if (this.vuelo) {
      const v = this.vuelo;
      v.t += dt;
      const t = Math.min(1, v.t / 0.75);
      const vuelve = v.t > 0.95 && !over;
      if (vuelve) this.poner(p.x, p.y, p.a);
      else {
        // Sale derecho, un poco para afuera, dando vueltas.
        const q = v.a - v.lado * 0.25;
        const lejos = (v.lado ? 46 : 16) * (1 - (1 - t) * (1 - t));
        const salta = (k: number) => Math.abs(Math.sin(k * Math.PI * 1.5)) * (1 - k);
        this.poner(Phaser.Math.Clamp(v.x + Math.cos(q) * lejos, 14, GAME_WIDTH - 14), Phaser.Math.Clamp(v.y + Math.sin(q) * lejos, 30, 260), v.a + (v.lado || 1) * t * 9, 16 * salta(t));
      }
      this.auto.setAlpha(vuelve && Math.floor(clock * 12) % 2 ? 0.35 : 1);
    } else {
      // De cola: la trompa se mete en la curva.
      this.poner(p.x, p.y, p.a + Math.sign(p.k) * Math.min(1, run.cola) * 0.62);
      this.auto.setAlpha(1);
    }
    run.soretes.forEach((c, i) => {
      const b = this.bichos[i];
      if (!b) return;
      const at = run.puntoDe(c);
      // Parado se da cuerda; caminando, se bambolea.
      const paso = c.va ? Math.floor(clock * 9) % 2 : 0;
      b.setFrame(`cuerda${paso}`).setPosition(at.x + (c.va ? 0 : 0.5 * Math.sin(clock * 40)), at.y + 5).setDepth(at.y > p.y ? 21 : 17);
      b.setRotation(c.va ? 0.1 * Math.sin(clock * 18) : 0);
    });
    this.gesto.time = Math.max(0, this.gesto.time - dt);
    const feliz = over ? run.phase === 'won' : this.gesto.time > 0 && this.gesto.frame === 'gana';
    const susto = over ? run.phase === 'lost' : this.gesto.time > 0 && this.gesto.frame === 'susto';
    this.ella.setFrame(susto ? 'susto' : feliz ? `gana${Math.floor(clock * 5) % 2}` : `mira${Math.floor(clock * 2.4) % 2}`);
    this.vidas.forEach((g, i) => g.setAlpha(i < run.vidas ? 1 : 0.25));
    this.coinText.setText(String(run.coins));
    const k = run.pila / run.nivel.pila;
    const poca = k < 0.25;
    this.pila.clear().lineStyle(1, 0xffffff, 1).strokeRoundedRect(PILA.x, PILA.y, PILA.w, PILA.h, 2).fillStyle(0xffffff, 1).fillRect(PILA.x + PILA.w, PILA.y + 3, 2, 4);
    if (!poca || Math.floor(clock * 6) % 2) this.pila.fillStyle(poca ? 0xff5a4a : k < 0.5 ? 0xffcf3a : 0x6fd05a, 1).fillRect(PILA.x + 2, PILA.y + 2, (PILA.w - 4) * k, PILA.h - 4);
    const vuelta = Math.min(PISTA.vueltas, run.vueltas + 1);
    this.infoText.setText(run.phase === 'fin' || run.phase === 'won' ? `¡CIRCUITO ${run.circuito + 1} TERMINADO!` : `CIRCUITO ${run.circuito + 1} · VUELTA ${vuelta} DE ${PISTA.vueltas} · ${coma(run.reloj)} (MONEDA: ${coma(run.nivel.rapida)})`);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): PistaRun {
    return this.run;
  }
}
