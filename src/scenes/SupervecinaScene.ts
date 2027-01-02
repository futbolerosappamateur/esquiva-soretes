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
import { SupervecinaRun, type Malo, type SupervecinaEvent } from '../supervecina/SupervecinaRun';
import { MALOS, SUPERVECINA, TANDAS } from '../supervecina/supervecinaTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'malos', 'ella'] as const;
const PIECES = ['cielo', 'lejos', 'techos'] as const;
const art = (name: string) => `supervecina-${name}`;
const BARRIO = 'villa-luro';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a8a, 0xffcf3a, 0x4f9af0, 0x6fd05a, 0xffffff];
/** Las tiras que pasan de fondo: a qué altura va cada una y qué tan rápido. */
const TIRAS = [['lejos', 130, 9, 1], ['techos', 214, 42, 2]] as const;
/** El botón del estornudo para los dedos. */
const BOTON = { x: 446, y: 236, r: 25 };
/** Con el dedo se arrastra de lejos, así no la tapa. */
const ARRASTRE = 1.35;

const T = {
  title: 'LA SUPERVECINA',
  how: '¡EL DOCTOR PUAJ SE ESCAPÓ EN SU INODORO VOLADOR!',
  keys: 'MOUSE O FLECHAS: VOLÁS. LAS POMPAS SALEN SOLAS.\nCLIC O ESPACIO: SUPERESTORNUDO (HAY DOS). ¡RESCATÁ A LOS GATOS!',
  touch: 'ARRASTRÁ EL DEDO: VOLÁS. LAS POMPAS SALEN SOLAS.\nTOCÁ EL PAÑUELO: SUPERESTORNUDO (HAY DOS). ¡RESCATÁ A LOS GATOS!',
  won: '¡EL BARRIO ESTÁ A SALVO!',
  lost: 'SE ENREDÓ LA CAPA',
};

type Img = Phaser.GameObjects.Image;
type Punto = { x: number; y: number };

/**
 * El especial de Villa Luro: volar con la supervecina, limpiar el cielo de soretes a pompazos y ganarle
 * al Doctor Puaj (suelto, con ?prueba=supervecina, en desarrollo o con ?debug).
 * La mecánica está en src/supervecina.
 */
export class SupervecinaScene extends EspecialScene {
  private run!: SupervecinaRun;
  private ella!: Img;
  private doctor!: Img;
  private tiras: Img[][] = [];
  private malos = new Map<number, Img>();
  private pompas = new Map<number, Img>();
  private balas = new Map<number, Img>();
  private gatos = new Map<number, Img>();
  private vidas: Img[] = [];
  private panuelos: Img[] = [];
  private boton: Phaser.GameObjects.GameObject[] = [];
  private barra!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.BitmapText;
  private infoText!: Phaser.GameObjects.BitmapText;
  private target: Punto | null = null;
  private dedo: { id: number; desde: Punto; ella: Punto } | null = null;
  private estornuda = false;
  private cielo = 0;
  private contenta = 0;
  private sacudida = 0;
  private ladeo = 0;
  private antes = 0;

  constructor() {
    super(SCENES.SUPERVECINA);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/supervecina/${name}@${scale}.${ext}`;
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
    this.run = new SupervecinaRun(Math.floor(Math.random() * 1e9) + 1);
    Object.assign(this, { malos: new Map(), pompas: new Map(), balas: new Map(), gatos: new Map(), target: null, dedo: null, estornuda: false, cielo: 0, contenta: 0, sacudida: 0, ladeo: 0, antes: this.run.y });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art('cielo'))).setOrigin(0).setDepth(0);
    this.tiras = TIRAS.map(([n, y, , d]) => [0, 1].map(() => fitToTexture(this.add.image(0, y, art(n))).setOrigin(0).setDepth(d)));
    this.ella = fitToTexture(this.add.image(0, 0, art('ella'), 'vuela0')).setOrigin(47 / 96, 33 / 60).setDepth(12);
    this.doctor = this.malo('doctor0', 9).setOrigin(50 / 104, 58 / 112).setVisible(false);
    this.createHud();
    this.escuchar();
    this.showIntro({ ...T, y: 190 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  protected onPause(): void {
    this.dedo = null;
    this.estornuda = false;
  }

  /** El mouse la lleva adonde apunta; el dedo la arrastra desde donde esté. */
  private escuchar(): void {
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!isTouchPrimary()) {
        this.target = logicalPoint(p);
        return;
      }
      if (!this.dedo || this.dedo.id !== p.id) return;
      const q = logicalPoint(p);
      const { desde, ella } = this.dedo;
      this.target = { x: ella.x + (q.x - desde.x) * ARRASTRE, y: ella.y + (q.y - desde.y) * ARRASTRE };
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.state !== 'ride') return;
      const q = logicalPoint(p);
      if (!isTouchPrimary()) {
        this.target = { x: q.x, y: q.y };
        this.estornuda = true;
      } else if (Math.hypot(q.x - BOTON.x, q.y - BOTON.y) < BOTON.r + 6) this.estornuda = true;
      else this.dedo = { id: p.id, desde: { x: q.x, y: q.y }, ella: { x: this.run.x, y: this.run.y } };
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.dedo?.id !== p.id) return;
      this.dedo = null;
      if (isTouchPrimary()) this.target = null;
    });
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private malo(frame: string, depth: number): Img {
    return fitToTexture(this.add.image(0, 0, art('malos'), frame)).setDepth(depth);
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1).fillStyle(0x120c18, 0.62);
    g.fillRoundedRect(4, 4, 42, 18, 5).fillRoundedRect(50, 4, 84, 18, 5).fillRoundedRect(138, 4, 62, 18, 5).fillRoundedRect(204, 4, 196, 18, 5);
    fitToTexture(this.add.image(15, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 26, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.vidas = Array.from({ length: SUPERVECINA.vidas }, (_, i) => this.thing('corazon', 62 + i * 20, 13).setDepth(DEPTH.overlay));
    this.panuelos = Array.from({ length: SUPERVECINA.supers }, (_, i) => this.thing('panuelo', 154 + i * 28, 13).setDepth(DEPTH.overlay));
    for (const p of this.panuelos) p.setScale(p.scale * 0.7);
    this.infoText = addText(this, 211, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.barra = this.add.graphics().setDepth(DEPTH.overlay);
    const fondo = this.add.graphics().setDepth(DEPTH.overlay - 1).fillStyle(0x120c18, 0.5).fillCircle(BOTON.x, BOTON.y, BOTON.r).lineStyle(2, 0xffffff, 0.7).strokeCircle(BOTON.x, BOTON.y, BOTON.r);
    const dibujo = this.thing('panuelo', BOTON.x, BOTON.y).setDepth(DEPTH.overlay);
    this.boton = [fondo, dibujo.setScale(dibujo.scale * 1.3)];
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    const { moveX: mx, moveY: my } = this.controls;
    if (mx || my) this.target = null;
    const estornuda = this.estornuda || (jump && !isTouchPrimary());
    this.estornuda = false;
    for (const e of this.run.step(dt, { mx, my, target: this.target, estornuda })) this.react(e);
  }

  private react(e: SupervecinaEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'tanda':
        this.shout(`TANDA ${e.n + 1} DE ${TANDAS.length}`, 0xffe14d);
        audio.play('checkpoint');
        break;
      case 'jefe':
        this.shout('¡EL DOCTOR PUAJ!', 0xc8f88a, 3);
        audio.play('warning');
        break;
      case 'enojo':
        this.shout('¡SE ENOJÓ!', 0xff8a6a);
        audio.play('growl');
        break;
      case 'ataque':
        audio.play('horn');
        break;
      case 'pum':
        audio.play('combo', 1 + (run.limpios % 5));
        this.salpicar(e.malo.x, e.malo.y, 1.3);
        break;
      case 'toca':
        this.salpicar(e.x, e.y, 0.6);
        if (run.jefe) this.sacudida = 0.12;
        break;
      case 'gato':
        audio.play('coin');
        audio.play('meow');
        this.contenta = 0.9;
        this.floating(e.x, e.y - 24, '¡MIAU! +1', 0xffe14d);
        break;
      case 'golpe':
        audio.play('splat');
        this.cameras.main.shake(200, 0.006);
        this.floating(run.x, run.y - 26, '¡PUAJ!', 0xff8a6a);
        break;
      case 'estornudo':
        this.estornudo();
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private salpicar(x: number, y: number, s: number): void {
    const i = this.thing('plaf', x, y).setDepth(14);
    const { scale } = i;
    i.setScale(scale * s * 0.4);
    this.tweens.add({ targets: i, scale: scale * s, alpha: 0, angle: 40, duration: 260, onComplete: () => i.destroy() });
  }

  private estornudo(): void {
    audio.play('water');
    audio.play('rocket');
    this.cameras.main.shake(300, 0.005);
    this.floating(this.run.x + 20, this.run.y - 28, '¡AAACHÍS!', 0xa8ecff, 2);
    for (let k = 0; k < 26; k++) {
      const a = (k / 25 - 0.5) * 1.5;
      const i = this.thing('pompa', this.run.x + 24, this.run.y).setDepth(15);
      const s = i.scale;
      this.tweens.add({ targets: i, x: i.x + 430 * Math.cos(a), y: i.y + 330 * Math.sin(a), scale: s * (2 + (k % 3)), alpha: 0.1, duration: 480 + (k % 5) * 50, onComplete: () => i.destroy() });
    }
  }

  private floating(x: number, y: number, text: string, color: number, scale = 1): void {
    const t = addText(this, Phaser.Math.Clamp(x, 60, GAME_WIDTH - 60), Math.max(36, y), text, { depth: DEPTH.effects, origin: 0.5, color, scale });
    this.tweens.add({ targets: t, y: t.y - 14, alpha: 0, delay: 500, duration: 400, onComplete: () => t.destroy() });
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
    if (won) {
      this.confetti(50);
      for (let k = 0; k < 6; k++) this.time.delayedCall(k * 160, () => this.salpicar(this.doctor.x + (Math.random() - 0.5) * 60, this.doctor.y + (Math.random() - 0.5) * 60, 2));
      this.tweens.add({ targets: this.doctor, x: 560, y: -60, angle: 540, duration: 1900, ease: 'Quad.in' });
      audio.play('splash');
    } else this.tweens.add({ targets: this.ella, y: 330, angle: 50, duration: 1400, ease: 'Quad.in' });
    this.time.delayedCall(won ? 2500 : 1800, () => {
      const detail = won ? `GATOS RESCATADOS: ${run.coins} · CORAZONES: ${run.vidas}` : `SORETES LIMPIADOS: ${run.limpios} DE ${MALOS}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 110 });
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

  private cuadro(m: Malo): string {
    const ritmo = m.clase === 'cohete' ? 12 : m.clase === 'paloma' ? 6 : 7;
    return `${m.clase}${Math.floor(this.clock * ritmo + m.id * 0.4) % 2}`;
  }

  protected draw(dt: number): void {
    const { run, clock } = this;
    if (this.state !== 'end') this.cielo += dt;
    this.contenta = Math.max(0, this.contenta - dt);
    this.sacudida = Math.max(0, this.sacudida - dt);
    TIRAS.forEach(([, , v], i) => {
      const x = -((this.cielo * v) % GAME_WIDTH);
      this.tiras[i][0].setX(x);
      this.tiras[i][1].setX(x + GAME_WIDTH);
    });
    this.seguirA(run.malos, this.malos, (m) => this.malo(this.cuadro(m), 8));
    for (const m of run.malos) {
      const i = this.malos.get(m.id)!.setFrame(this.cuadro(m));
      if (m.clase === 'cohete' && m.t < SUPERVECINA.apunta) i.x += Math.sin(clock * 50) * 1.4;
    }
    this.seguirA(run.pompas, this.pompas, () => this.thing('pompa').setDepth(11));
    this.seguirA(run.balas, this.balas, () => this.thing('bala').setDepth(13));
    for (const b of run.balas) this.balas.get(b.id)?.setRotation(clock * 5 + b.id);
    this.seguirA(run.gatos, this.gatos, () => this.thing('gato').setDepth(7).setOrigin(0.5, 0.6));
    for (const g of run.gatos) this.gatos.get(g.id)?.setRotation(0.1 * Math.sin(clock * 2.4 + g.id));
    if (run.jefe) {
      this.doctor.setVisible(true).setFrame(`${run.aguante < SUPERVECINA.jefe.enojo ? 'enojo' : 'doctor'}${Math.floor(clock * 14) % 2}`);
      if (run.phase === 'jefe') this.doctor.setPosition(run.jefe.x + (this.sacudida ? Math.sin(clock * 70) * 1.5 : 0), run.jefe.y);
    }
    if (this.state !== 'end' || run.phase === 'won') {
      // Se ladea un poco para donde va.
      const v = dt ? (run.y - this.antes) / dt : 0;
      this.ladeo += (Phaser.Math.Clamp(v / 420, -0.4, 0.4) - this.ladeo) * (1 - Math.exp(-10 * dt));
      this.antes = run.y;
      const golpe = run.titila > SUPERVECINA.titila - 0.5;
      this.ella.setFrame(golpe ? 'golpe' : this.contenta > 0 || run.phase === 'won' ? 'gana' : `vuela${Math.floor(clock * 5) % 2}`).setRotation(this.ladeo);
      this.ella.setPosition(run.x, run.y + 1.5 * Math.sin(clock * 3)).setAlpha(run.titila > 0 && Math.floor(clock * 14) % 2 ? 0.35 : 1);
    } else this.ella.setFrame('golpe').setAlpha(1);
    this.vidas.forEach((c, i) => c.setAlpha(i < run.vidas ? 1 : 0.22));
    this.panuelos.forEach((c, i) => c.setAlpha(i < run.supers ? 1 : 0.22));
    const conDedos = isTouchPrimary() && this.state !== 'end';
    for (const b of this.boton as (Img | Phaser.GameObjects.Graphics)[]) b.setVisible(conDedos).setAlpha(run.supers ? 1 : 0.3);
    this.coinText.setText(String(run.coins));
    this.barra.clear();
    if (run.jefe) {
      this.infoText.setText('DOCTOR PUAJ');
      this.barra.lineStyle(1, 0xffffff, 1).strokeRoundedRect(296, 8, 98, 10, 2).fillStyle(run.aguante < SUPERVECINA.jefe.enojo ? 0xff6a4a : 0xa8f06a, 1).fillRect(298, 10, 94 * run.aguante, 6);
    } else this.infoText.setText(run.tanda < TANDAS.length ? `TANDA ${run.tanda + 1} DE ${TANDAS.length} · LIMPIADOS: ${run.limpios}` : '¡SE ACERCA ALGO!');
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): SupervecinaRun {
    return this.run;
  }
}
