import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { CanteroRun, SORETE, type CanteroEvent, type Lado, type Planta } from '../cantero/CanteroRun';
import { CANTERO, CANTEROS, PLANTAS } from '../cantero/canteroTuning';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'ella'] as const;
const FIELD = 'jardin';
const art = (name: string) => `cantero-${name}`;
const BARRIO = 'flores';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a8a, 0xffcf3a, 0xff8a3a, 0x6fd05a, 0xffffff];

const ELLA = { x: 78, y: 262 };
const TABLERO = { x: 322, y: 149, lado: 54 };
/** La escalera de plantas, arriba a la izquierda. */
const ESCALA = { x: 21, y: 47, paso: 26, lado: 25 };
const AGUA = { x: 420, y: 8, w: 48, h: 10 };
/** Lo que hay que arrastrar para que cuente. */
const ARRASTRE = 16;
const MUEVE = CANTERO.mueve * 1000;
const LADOS: Record<string, Lado | undefined> = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };

const T = {
  title: 'EL CANTERO MÁGICO',
  how: 'DOS PLANTAS IGUALES SE JUNTAN Y CRECEN.',
  keys: 'FLECHAS, O ARRASTRÁ CON EL MOUSE: SE MUEVEN TODAS JUNTAS\nHACÉ CRECER ALGO AL LADO DE UN SORETE Y SERÁ ABONO.',
  touch: 'DESLIZÁ EL DEDO: SE MUEVEN TODAS JUNTAS\nHACÉ CRECER ALGO AL LADO DE UN SORETE Y SERÁ ABONO.',
  won: '¡QUÉ PRIMAVERA!',
  lost: 'NO QUEDAN REGADERAS',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Flores: juntar plantas iguales hasta que salga el girasol
 * (suelto, con ?prueba=cantero, en desarrollo o con ?debug).
 * La mecánica está en src/cantero.
 */
export class CanteroScene extends EspecialScene {
  private run!: CanteroRun;
  private ella!: Img;
  private marca!: Img;
  private pozos: Img[] = [];
  private escala: Img[] = [];
  private plantas = new Map<number, Img>();
  private regaderas: Img[] = [];
  private barra!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.BitmapText;
  private infoText!: Phaser.GameObjects.BitmapText;
  private dicho: Phaser.GameObjects.BitmapText | null = null;
  /** El último pedido, que espera a que todo termine de deslizarse. */
  private pedido: Lado | null = null;
  private desde: { x: number; y: number } | null = null;
  private gesto: { frame: 'gana' | 'susto'; time: number } = { frame: 'gana', time: 0 };

  constructor() {
    super(SCENES.CANTERO);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/cantero/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    if (!this.textures.exists(art(FIELD))) this.load.image(art(FIELD), url(FIELD));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(art(FIELD)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const name of [...SHEETS, FIELD]) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new CanteroRun(Math.floor(Math.random() * 1e9) + 1);
    Object.assign(this, { pozos: [], escala: [], plantas: new Map(), regaderas: [], dicho: null, pedido: null, desde: null, gesto: { frame: 'gana', time: 0 } });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art(FIELD))).setOrigin(0).setDepth(0);
    this.ella = fitToTexture(this.add.image(ELLA.x, ELLA.y, art('ella'), 'mira0')).setOrigin(78 / 184, 221 / 224).setDepth(30);
    this.escala = PLANTAS.map((_, k) => this.chica(`planta${k}`, ESCALA.x + k * ESCALA.paso, ESCALA.y, ESCALA.lado).setDepth(4));
    this.marca = this.chica('marca', 0, ESCALA.y, ESCALA.lado + 3).setDepth(5);
    this.createHud();
    this.armar();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => (this.desde = { x: p.worldX, y: p.worldY }));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.arrastra(p));
    this.input.on('pointerup', () => (this.desde = null));
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      const lado = LADOS[e.code];
      if (lado !== undefined && this.state === 'ride' && !e.repeat) this.pedido = lado;
    });
    this.showIntro({ ...T, y: 112 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }
  /** Un dibujo de un casillero, achicado a `lado`. */
  private chica(frame: string, x: number, y: number, lado: number): Img {
    const img = this.thing(frame, x, y);
    return img.setScale((img.scale * lado) / TABLERO.lado);
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1).fillStyle(0x120c18, 0.62);
    g.fillRoundedRect(4, 4, 42, 18, 5).fillRoundedRect(50, 4, 250, 18, 5).fillRoundedRect(304, 4, 92, 18, 5).fillRoundedRect(400, 4, 76, 18, 5);
    fitToTexture(this.add.image(15, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 26, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.infoText = addText(this, 57, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.regaderas = Array.from({ length: CANTERO.vidas }, (_, i) => this.thing('regadera', 323 + i * 26, 13).setDepth(DEPTH.overlay));
    this.thing('gota', 411, 13).setDepth(DEPTH.overlay);
    this.barra = this.add.graphics().setDepth(DEPTH.overlay);
  }

  private at(c: number): { x: number; y: number } {
    const { ancho, alto } = this.run.nivel;
    return { x: TABLERO.x + ((c % ancho) - (ancho - 1) / 2) * TABLERO.lado, y: TABLERO.y + (Math.floor(c / ancho) - (alto - 1) / 2) * TABLERO.lado };
  }

  /** El cantero que toca: los pozos y las primeras semillas. */
  private armar(): void {
    const { run } = this;
    for (const o of [...this.pozos, ...this.plantas.values()]) {
      this.tweens.killTweensOf(o);
      o.destroy();
    }
    this.plantas.clear();
    this.pozos = Array.from({ length: run.nivel.ancho * run.nivel.alto }, (_, c) => {
      const { x, y } = this.at(c);
      return this.thing('pozo', x, y).setDepth(2);
    });
    for (const p of run.plantas) this.nace(p, 0);
    const { meta } = run.nivel;
    this.escala.forEach((e, k) => e.setAlpha(k <= meta ? 1 : 0.3));
    this.marca.setX(ESCALA.x + meta * ESCALA.paso);
  }

  private nace(p: Planta, delay: number): void {
    const { x, y } = this.at(p.c);
    const img = this.thing(p.k === SORETE ? 'sorete0' : `planta${p.k}`, x, p.k === SORETE ? y - 26 : y).setDepth(p.k === SORETE ? 9 : 8);
    const { scale } = img;
    img.setScale(0);
    this.plantas.set(p.id, img);
    this.tweens.add({ targets: img, scale, y, delay, duration: p.k === SORETE ? 200 : 150, ease: 'Back.out' });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  private arrastra(p: Phaser.Input.Pointer): void {
    if (this.state !== 'ride' || !this.desde || !p.isDown) return;
    const [dx, dy] = [p.worldX - this.desde.x, p.worldY - this.desde.y];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < ARRASTRE) return;
    this.pedido = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
    this.desde = null;
  }

  protected advance(dt: number): void {
    const { run } = this;
    for (const e of run.step(dt)) this.react(e);
    if (run.phase !== 'juega') this.pedido = null;
    if (this.pedido === null || !run.lista) return;
    const lado = this.pedido;
    this.pedido = null;
    for (const e of run.mover(lado)) this.react(e);
  }

  private react(e: CanteroEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'nada':
        audio.play('bop');
        break;
      case 'mueve':
        audio.play('sweep');
        for (const { id, a } of e.viajes) {
          const img = this.plantas.get(id);
          if (!img) continue;
          this.asentar(img);
          this.tweens.add({ targets: img, ...this.at(a), duration: MUEVE, ease: 'Quad.out' });
        }
        break;
      case 'crece': {
        const [img, otra] = [this.plantas.get(e.id), this.plantas.get(e.otra)];
        this.plantas.delete(e.otra);
        this.time.delayedCall(MUEVE, () => {
          otra?.destroy();
          if (!img?.active) return;
          fitToTexture(img.setFrame(`planta${e.k}`));
          this.tweens.add({ targets: img, scale: img.scale * 1.18, duration: 90, yoyo: true });
        });
        if (e.k >= 3) audio.play('star', Math.min(2, e.k - 3));
        break;
      }
      case 'abona': {
        const img = this.plantas.get(e.id);
        this.plantas.delete(e.id);
        const { x, y } = this.at(e.c);
        this.time.delayedCall(MUEVE, () => {
          audio.play('coin');
          this.floating(x, y - 12, '¡ABONO! +1', 0xffe14d);
          if (img?.active) this.tweens.add({ targets: img, scale: 0, angle: 180, duration: 260, onComplete: () => img.destroy() });
        });
        break;
      }
      case 'nace':
        this.nace(e.planta, MUEVE);
        if (e.planta.k === SORETE) this.time.delayedCall(MUEVE, () => audio.play('splat'));
        break;
      case 'poda':
        audio.play('scared');
        this.cameras.main.shake(180, 0.004);
        this.gesto = { frame: 'susto', time: 1.5 };
        this.decir(e.por === 'agua' ? '¡SIN AGUA! LLENO OTRA' : '¡SE LLENÓ! SACO YUYOS', 0xff8a6a);
        for (const id of e.ids) {
          const img = this.plantas.get(id);
          this.plantas.delete(id);
          if (img) this.tweens.add({ targets: img, alpha: 0, scale: 0, delay: MUEVE, duration: 320, onComplete: () => img.destroy() });
        }
        break;
      case 'done':
        audio.play('missionDone');
        this.confetti(14);
        this.gesto = { frame: 'gana', time: CANTERO.fin };
        this.decir(`¡SALIÓ! ¡${PLANTAS[run.nivel.meta]}!`, 0xffe14d);
        break;
      case 'start':
        audio.play('start');
        this.armar();
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  /** Corta lo que estaba haciendo un dibujo y lo deja de su tamaño. */
  private asentar(img: Img): void {
    this.tweens.killTweensOf(img);
    fitToTexture(img);
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, Phaser.Math.Clamp(x, 60, GAME_WIDTH - 50), Math.max(34, y), text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 12, alpha: 0, delay: 600, duration: 400, onComplete: () => t.destroy() });
  }

  /** Lo que dice la del vivero, arriba de su cabeza (de a una cosa). */
  private decir(text: string, color: number): void {
    this.dicho?.destroy();
    this.dicho = addText(this, ELLA.x + 14, 134, text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: this.dicho, alpha: 0, delay: 1400, duration: 400 });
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
      const detail = won ? `SORETES ABONADOS: ${run.coins} · REGADERAS: ${run.vidas}` : `CANTEROS TERMINADOS: ${run.ganados} DE ${CANTEROS.length}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 110 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run, clock } = this;
    const over = this.state === 'end';
    for (const p of run.plantas) {
      const img = this.plantas.get(p.id);
      if (!img) continue;
      if (p.k === SORETE) img.setFrame(`sorete${Math.floor(clock * 2 + p.id * 0.7) % 4 === 0 ? 1 : 0}`);
      // Las que ya florecieron se hamacan un poco.
      else if (p.k >= 3) img.setRotation(0.035 * Math.sin(clock * 2.6 + p.id));
    }
    const latido = 1 + 0.05 * Math.sin(clock * 5);
    fitToTexture(this.marca);
    this.marca.setScale((this.marca.scale * (ESCALA.lado + 3) * latido) / TABLERO.lado);
    this.gesto.time = Math.max(0, this.gesto.time - dt);
    const feliz = over ? run.phase === 'won' : this.gesto.time > 0 && this.gesto.frame === 'gana';
    const susto = over ? run.phase === 'lost' : this.gesto.time > 0 && this.gesto.frame === 'susto';
    this.ella.setFrame(susto ? 'susto' : feliz ? `gana${Math.floor(clock * 5) % 2}` : `mira${Math.floor(clock * 2.4) % 2}`);
    this.regaderas.forEach((g, i) => g.setAlpha(i < run.vidas ? 1 : 0.25));
    this.coinText.setText(String(run.coins));
    const k = Math.max(0, run.agua / run.nivel.agua);
    const poca = k < 0.25;
    this.barra.clear().lineStyle(1, 0xffffff, 1).strokeRoundedRect(AGUA.x, AGUA.y, AGUA.w, AGUA.h, 2);
    if (!poca || Math.floor(clock * 6) % 2) this.barra.fillStyle(poca ? 0xff5a4a : 0x5ac0ff, 1).fillRect(AGUA.x + 2, AGUA.y + 2, (AGUA.w - 4) * k, AGUA.h - 4);
    this.infoText.setText(run.phase === 'fin' || run.phase === 'won' ? `¡CANTERO ${run.cantero + 1} FLORECIDO!` : `CANTERO ${run.cantero + 1} DE ${CANTEROS.length} · HASTA: ${PLANTAS[run.nivel.meta]} · AGUA: ${Math.max(0, run.agua)}`);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): CanteroRun {
    return this.run;
  }
}
