import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { CajonRun, CELLS, near, type CajonEvent, type Pieza } from '../cajon/CajonRun';
import { CAJON, PEDIDOS, PIEZAS, SORETE } from '../cajon/cajonTuning';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture, logicalPoint } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { isTouchPrimary } from '../input/device';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'ella'] as const;
const FIELD = 'taller';
const art = (name: (typeof SHEETS)[number] | typeof FIELD) => `cajon-${name}`;
const BARRIO = 'liniers';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a8a, 0xffcf3a, 0x4fb8f0, 0x6fd05a, 0xffffff];

const N = CAJON.lado;
/** La esquina del cajón, y lo que mide cada lugar. */
const ORIGEN = { x: 16, y: 36 };
const LADO = 31;
const ELLA = { x: 420, y: 250 };
/** La lista de lo que hay que juntar. */
const LISTA = { x: 250, y: 34, w: 218, h: 56 };

const T = {
  title: 'EL CAJÓN DE LA FERRETERA',
  how: 'CAMBIÁ DE LUGAR DOS PIEZAS Y ALINEÁ TRES IGUALES.',
  keys: 'ARRASTRÁ CON EL MOUSE, O FLECHAS Y ESPACIO\nDE A CUATRO: ¡TALADRO! LOS SORETES SE VAN ALINEANDO AL LADO.',
  touch: 'ARRASTRÁ UNA PIEZA HACIA LA DE AL LADO\nDE A CUATRO: ¡TALADRO! LOS SORETES SE VAN ALINEANDO AL LADO.',
  won: '¡TODO ARREGLADO!',
  lost: 'VOLVÉ MAÑANA',
};

type Img = Phaser.GameObjects.Image;
/** Una pieza en la pantalla, con lo que lleve encima. */
interface Vista {
  img: Img;
  coin?: Img;
  aro?: Img;
}

/**
 * El especial de Liniers: alinear de a tres las piezas del cajón para los
 * pedidos del barrio (suelto, con ?prueba=cajon, en desarrollo o con ?debug).
 * La mecánica está en src/cajon.
 */
export class CajonScene extends EspecialScene {
  private run!: CajonRun;
  private vistas = new Map<number, Vista>();
  /** El hueco del cajón: afuera, las piezas no se ven. */
  private hueco!: Phaser.Display.Masks.GeometryMask;
  private cursor!: Img;
  private pistas: Img[] = [];
  private ella!: Img;
  private cascos: Img[] = [];
  private lista: { img: Img; text: Phaser.GameObjects.BitmapText }[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private infoText!: Phaser.GameObjects.BitmapText;
  private nombre!: Phaser.GameObjects.BitmapText;
  private asked: [number, number] | null = null;
  /** El lugar elegido (-1: ninguno), y si ya está agarrado para cambiarlo. */
  private chosen = -1;
  private held = false;
  private drag: { cell: number; x: number; y: number } | null = null;
  private gesto: { frame: 'gana' | 'susto'; time: number } = { frame: 'gana', time: 0 };

  constructor() {
    super(SCENES.CAJON);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/cajon/${name}@${scale}.${ext}`;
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
    this.run = new CajonRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { vistas: new Map(), pistas: [], cascos: [], lista: [], asked: null, chosen: -1, held: false, drag: null, gesto: { frame: 'gana', time: 0 } });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art(FIELD))).setOrigin(0).setDepth(0);
    // Lo que entra por arriba no se ve hasta que está adentro del cajón.
    this.hueco = this.make.graphics().fillStyle(0xffffff).fillRect(ORIGEN.x, ORIGEN.y, LADO * N, LADO * N).createGeometryMask();
    this.ella = fitToTexture(this.add.image(ELLA.x, ELLA.y, art('ella'), 'mira0')).setOrigin(1 - 68 / 160, 187 / 190).setFlipX(true).setDepth(2);
    this.cursor = this.thing('cursor').setDepth(6).setVisible(false);
    this.pistas = [0, 1].map(() => this.thing('pista').setDepth(6).setVisible(false));
    this.createHud();
    this.order();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.press(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.move(p));
    this.input.on('pointerup', () => (this.drag = null));
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => this.key(e));
    this.showIntro({ ...T, y: 146 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1).fillStyle(0x120c18, 0.62).fillRoundedRect(4, 4, 46, 18, 5).fillRoundedRect(56, 4, 240, 18, 5).fillRoundedRect(302, 4, 62, 18, 5);
    g.fillRoundedRect(LISTA.x, LISTA.y, LISTA.w, LISTA.h, 9);
    fitToTexture(this.add.image(16, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.infoText = addText(this, 64, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.cascos = Array.from({ length: CAJON.vidas }, (_, i) => this.thing('casco', 315 + i * 18, 13).setDepth(DEPTH.overlay));
    for (const c of this.cascos) c.setScale(c.scale * 0.85);
    this.nombre = addText(this, LISTA.x + LISTA.w / 2, LISTA.y + 11, '', { ...HUD, origin: 0.5, color: 0xffe14d });
  }

  /** La lista del pedido que toca. */
  private order(): void {
    const { run } = this;
    for (const { img, text } of this.lista) {
      img.destroy();
      text.destroy();
    }
    this.nombre.setText(PEDIDOS[run.board].name);
    const ancho = LISTA.w / run.falta.length;
    this.lista = run.falta.map(([kind], i) => {
      const x = LISTA.x + ancho * (i + 0.5);
      const img = this.thing(this.frame(kind), x - 10, LISTA.y + 36).setDepth(DEPTH.overlay);
      return { img: img.setScale(img.scale * 0.84), text: addText(this, x + 5, LISTA.y + 37, '', { ...HUD, origin: [0, 0.5], color: 0xffffff }) };
    });
  }

  private frame(kind: number): string {
    return kind === SORETE ? 'sorete' : PIEZAS[kind];
  }
  private at(x: number, y: number): { x: number; y: number } {
    return { x: ORIGEN.x + (x + 0.5) * LADO, y: ORIGEN.y + (y + 0.5) * LADO };
  }
  private spot(cell: number): { x: number; y: number } {
    return this.at(cell % N, Math.floor(cell / N));
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  /** El lugar que está abajo del puntero (-1: afuera). */
  private under({ x, y }: { x: number; y: number }): number {
    const c = Math.floor((x - ORIGEN.x) / LADO);
    const r = Math.floor((y - ORIGEN.y) / LADO);
    return c < 0 || r < 0 || c >= N || r >= N ? -1 : r * N + c;
  }

  private swap(a: number, b: number): void {
    this.asked = [a, b];
    this.held = false;
    this.drag = null;
  }

  private press(p: Phaser.Input.Pointer): void {
    if (this.state !== 'ride') return;
    const at = logicalPoint(p);
    const cell = this.under(at);
    if (cell < 0) {
      this.held = false;
      return;
    }
    // También se puede tocar una y después la de al lado.
    if (this.held && near(this.chosen, cell)) {
      this.swap(this.chosen, cell);
      return;
    }
    this.chosen = cell;
    this.held = this.run.canMove(cell);
    this.drag = this.held ? { cell, ...at } : null;
    if (this.held) audio.play('click');
  }

  private move(p: Phaser.Input.Pointer): void {
    if (this.state !== 'ride') return;
    const at = logicalPoint(p);
    const { drag } = this;
    if (!p.isDown) {
      if (!isTouchPrimary() && !this.held) this.chosen = this.under(at);
      return;
    }
    if (!drag) return;
    const [dx, dy] = [at.x - drag.x, at.y - drag.y];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < LADO * 0.45) return;
    this.toward(drag.cell, Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0, Math.abs(dx) > Math.abs(dy) ? 0 : Math.sign(dy));
  }

  /** Cambia una pieza con la que tiene para ese lado. */
  private toward(cell: number, dx: number, dy: number): void {
    const [x, y] = [(cell % N) + dx, Math.floor(cell / N) + dy];
    this.drag = null;
    if (x >= 0 && y >= 0 && x < N && y < N) this.swap(cell, y * N + x);
  }

  private key(e: KeyboardEvent): void {
    if (this.state !== 'ride') return;
    const dir = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[e.code];
    if (dir) {
      if (this.chosen < 0) this.chosen = Math.floor(CELLS / 2);
      else if (this.held) {
        const from = this.chosen;
        this.toward(from, dir[0], dir[1]);
        if (this.asked) this.chosen = this.asked[1];
      } else {
        const [x, y] = [Phaser.Math.Clamp((this.chosen % N) + dir[0], 0, N - 1), Phaser.Math.Clamp(Math.floor(this.chosen / N) + dir[1], 0, N - 1)];
        this.chosen = y * N + x;
      }
      return;
    }
    if (e.code === 'Space' && !e.repeat) {
      this.held = !this.held && this.run.canMove(this.chosen);
      if (this.held) audio.play('click');
    }
  }

  protected advance(dt: number): void {
    // Lo que se pide mientras caen las piezas vale para cuando terminan.
    const swap = this.run.ready ? this.asked : null;
    if (swap || this.run.phase !== 'play') this.asked = null;
    for (const e of this.run.step(dt, { swap })) this.react(e);
  }

  private react(e: CajonEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'swap':
        audio.play('dash');
        break;
      case 'bad':
        audio.play('click');
        break;
      case 'clear':
        audio.play(e.cadena > 1 ? 'combo' : 'bop');
        if (e.cadena > 1) this.floating(ORIGEN.x + (LADO * N) / 2, ORIGEN.y + 30, `¡CADENA DE ${e.cadena}!`, 0xffe14d);
        for (const p of e.piezas) this.burst(p);
        break;
      case 'drill': {
        const { x, y } = this.spot(e.cell);
        audio.play('warning');
        this.cameras.main.shake(140, 0.004);
        for (const [w, h] of [
          [LADO * N, 10],
          [10, LADO * N],
        ]) {
          const r = this.add.rectangle(w > h ? ORIGEN.x + w / 2 : x, w > h ? y : ORIGEN.y + h / 2, w, h, 0xfff4b0, 0.85).setDepth(7);
          this.tweens.add({ targets: r, alpha: 0, scaleX: w > h ? 1 : 0.2, scaleY: w > h ? 0.2 : 1, duration: 320, onComplete: () => r.destroy() });
        }
        break;
      }
      case 'made': {
        const { x, y } = this.spot(e.cell);
        audio.play('abilityReady');
        this.floating(x, y - 14, '¡TALADRO!', 0xff8ab4);
        break;
      }
      case 'land':
        audio.play('land');
        break;
      case 'shuffle':
        audio.play('sweep');
        this.shout('¡SACUDÓN!', 0xffe14d, 1.2);
        break;
      case 'done':
        audio.play('missionDone');
        this.gesto = { frame: 'gana', time: CAJON.rest };
        this.confetti(14);
        if (run.board < PEDIDOS.length - 1) this.shout('¡ARREGLADO!', 0x6fe07a, 1.8);
        break;
      case 'out':
        audio.play('warning');
        this.gesto = { frame: 'susto', time: CAJON.rest };
        if (run.vidas > 0) this.shout('SIN MOVIMIENTOS: PROBÁ OTRA VEZ', 0xff8a6a, 2);
        break;
      case 'start':
        audio.play('whistle');
        this.order();
        break;
      case 'win':
      case 'lose':
        this.finish(e.type === 'win');
        break;
    }
  }

  /** Lo que se va: si hacía falta, vuela a la lista; la moneda, al contador. */
  private burst(p: Pieza): void {
    const { x, y } = this.at(p.x, p.y);
    const meta = this.run.falta.findIndex(([k]) => k === p.kind);
    const img = this.thing(this.frame(p.kind), x, y).setDepth(8);
    const a = this.lista[meta]?.img;
    if (a) this.tweens.add({ targets: img, x: a.x, y: a.y, scale: img.scale * 0.7, duration: 380 + Math.random() * 120, ease: 'Quad.In', onComplete: () => img.destroy() });
    else this.tweens.add({ targets: img, scale: 0, angle: 90, duration: 220, onComplete: () => img.destroy() });
    for (let k = 0; k < 2; k++) {
      const c = this.thing('chispa', x, y).setDepth(8);
      this.tweens.add({ targets: c, x: x + (Math.random() - 0.5) * 34, y: y + (Math.random() - 0.5) * 34, alpha: 0, duration: 340, onComplete: () => c.destroy() });
    }
    if (!p.coin) return;
    audio.play('coin');
    const c = fitToTexture(this.add.image(x, y, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.tweens.add({ targets: c, x: 16, y: 13, duration: 460, ease: 'Quad.In', onComplete: () => c.destroy() });
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, x, y, text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 10, alpha: 0, delay: 700, duration: 450, onComplete: () => t.destroy() });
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
      const detail = won ? `MOVIMIENTOS DE SOBRA: ${run.sobra} · MONEDAS: ${run.coins}` : `PEDIDOS ENTREGADOS: ${run.board} DE ${PEDIDOS.length}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 110 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  /** Pone cada pieza donde está, con su moneda y su aro. */
  private pieces(): void {
    const { run, clock, hueco } = this;
    const quedan = new Set<number>();
    for (const p of run.grid) {
      if (!p) continue;
      quedan.add(p.id);
      let v = this.vistas.get(p.id);
      if (!v) {
        v = { img: this.thing(this.frame(p.kind)).setDepth(4).setMask(hueco) };
        this.vistas.set(p.id, v);
      }
      const { x, y } = this.at(p.x, p.y);
      v.img.setPosition(x, y);
      if (p.coin && !v.coin) v.coin = fitToTexture(this.add.image(x, y, TEX.coin, COIN_SPIN.frames[0])).setDepth(5).setMask(hueco);
      v.coin?.setPosition(x + 8, y + 8).setVisible(p.coin).setFrame(COIN_SPIN.frames[Math.floor(clock * 8) % COIN_SPIN.frames.length]);
      if (p.taladro && !v.aro) v.aro = this.thing('aro').setDepth(5).setMask(hueco);
      v.aro?.setPosition(x, y).setAngle(clock * 90);
    }
    for (const [id, v] of this.vistas) {
      if (quedan.has(id)) continue;
      for (const o of [v.img, v.coin, v.aro]) o?.destroy();
      this.vistas.delete(id);
    }
  }

  protected draw(dt: number): void {
    const { run, clock } = this;
    const over = this.state === 'end';
    this.pieces();
    const jugando = !over && run.phase === 'play';
    this.cursor.setVisible(jugando && this.chosen >= 0 && run.mode === 'quieto');
    if (this.chosen >= 0) {
      const { x, y } = this.spot(this.chosen);
      this.cursor.setPosition(x, y).setAlpha(this.held ? 0.75 + 0.25 * Math.sin(clock * 12) : 0.6);
    }
    this.pistas.forEach((p, i) => {
      p.setVisible(jugando && run.hint !== null);
      if (run.hint) p.setPosition(this.spot(run.hint[i]).x, this.spot(run.hint[i]).y).setAlpha(0.7 + 0.3 * Math.sin(clock * 6));
    });
    this.gesto.time = Math.max(0, this.gesto.time - dt);
    const feliz = over ? run.phase === 'won' : this.gesto.time > 0 && this.gesto.frame === 'gana';
    const susto = over ? run.phase === 'lost' : this.gesto.time > 0 && this.gesto.frame === 'susto';
    this.ella.setFrame(susto ? 'susto' : feliz ? `gana${Math.floor(clock * 5) % 2}` : `mira${Math.floor(clock * 2.4) % 2}`);
    this.lista.forEach(({ img, text }, i) => {
      const n = run.falta[i]?.[1] ?? 0;
      img.setAlpha(n ? 1 : 0.5);
      text.setText(n ? String(n) : '¡YA!').setTint(n ? 0xffffff : 0x6fe07a);
    });
    this.cascos.forEach((c, i) => c.setAlpha(i < run.vidas ? 1 : 0.25));
    this.coinText.setText(String(run.coins));
    this.infoText.setText(`PEDIDO ${run.board + 1} DE ${PEDIDOS.length} · MOVIMIENTOS: ${run.movimientos}`);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): CajonRun {
    return this.run;
  }
}
