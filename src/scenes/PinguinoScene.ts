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
import { CELLS, CENTER_CELL, EDGE, PinguinoRun, type PinguinoEvent } from '../pinguino/PinguinoRun';
import { PINGUINO, PISTAS } from '../pinguino/pinguinoTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'duena'] as const;
const FIELD = 'plaza';
const art = (name: (typeof SHEETS)[number] | typeof FIELD) => `pinguino-${name}`;
const BARRIO = 'villa-devoto';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a8a, 0xffcf3a, 0x4fb8f0, 0x6fd05a, 0xffffff];

/** El primer hexágono, y lo que hay entre uno y otro. */
const FIRST = { x: 22, y: 42 };
const STEP_X = 30;
const STEP_Y = 26;
/** Lo que se levanta el pingüino del centro de su lugar. */
const LIFT = 9;
const DUENA = { x: 420, y: 252 };
const BOTON = { x: 424, y: 48, w: 96, h: 34 };

const T = {
  title: 'EL PINGÜINO ESCAPISTA',
  how: 'PONÉ NIEVE PARA ENCERRARLO. POR CADA MONTÓN, ÉL DA UN PASO.',
  keys: 'MOUSE, O FLECHAS Y ESPACIO · L: AYUDA\nSE ESCAPA POR LOS BORDES AMARILLOS. ¡Y NO PISA SORETES!',
  touch: 'TOCÁ UN LUGAR PARA PONER NIEVE\nSE ESCAPA POR LOS BORDES AMARILLOS. ¡Y NO PISA SORETES!',
  won: '¡A CASITA!',
  gone: 'SE FUE DE PASEO',
  late: 'SE HIZO DE NOCHE',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Villa Devoto: encerrar con montones de nieve al pingüino que
 * se escapa (suelto, con ?prueba=pinguino, en desarrollo o con ?debug). La
 * mecánica está en src/pinguino.
 */
export class PinguinoScene extends EspecialScene {
  private run!: PinguinoRun;
  private soretes: Img[] = [];
  private nieve = new Map<number, Img>();
  private monedas = new Map<number, Img>();
  private pingu!: Img;
  private cursor!: Img;
  private ayuda!: Img;
  private duena!: Img;
  private lupa!: Img;
  private caritas: Img[] = [];
  private lupaText!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private infoText!: Phaser.GameObjects.BitmapText;
  private asked: { put: number | null; hint: boolean } = { put: null, hint: false };
  /** El lugar elegido (-1: ninguno). */
  private chosen = -1;
  private gesto: { frame: 'gana' | 'susto'; time: number } = { frame: 'gana', time: 0 };

  constructor() {
    super(SCENES.PINGUINO);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/pinguino/${name}@${scale}.${ext}`;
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
    this.run = new PinguinoRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { soretes: [], nieve: new Map(), monedas: new Map(), caritas: [], asked: { put: null, hint: false }, chosen: -1, gesto: { frame: 'gana', time: 0 } });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art(FIELD))).setOrigin(0).setDepth(0);
    for (let i = 0; i < CELLS; i++) {
      const { x, y } = this.spot(i);
      this.thing(EDGE[i] ? 'borde' : `hielo${i % 2}`, x, y).setDepth(1);
    }
    this.duena = fitToTexture(this.add.image(DUENA.x, DUENA.y, art('duena'), 'mira0')).setOrigin(1 - 44 / 104, 133 / 136).setFlipX(true).setDepth(2);
    this.cursor = this.thing('cursor').setDepth(3).setVisible(false);
    this.ayuda = this.thing('ayuda').setDepth(3).setVisible(false);
    this.pingu = this.thing('quieto');
    this.createHud();
    this.plant();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.press(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!isTouchPrimary()) this.chosen = this.under(logicalPoint(p));
    });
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
    g.fillRoundedRect(BOTON.x - BOTON.w / 2, BOTON.y - BOTON.h / 2, BOTON.w, BOTON.h, 9);
    fitToTexture(this.add.image(16, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.infoText = addText(this, 64, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.caritas = Array.from({ length: PINGUINO.escapes }, (_, i) => this.thing('carita', 315 + i * 18, 13).setDepth(DEPTH.overlay));
    for (const c of this.caritas) c.setScale(c.scale * 0.8);
    this.lupa = this.thing('lupita', BOTON.x - 32, BOTON.y).setDepth(DEPTH.overlay);
    this.lupaText = addText(this, BOTON.x - 14, BOTON.y, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
  }

  private spot(cell: number): { x: number; y: number } {
    const r = Math.floor(cell / PINGUINO.cols);
    return { x: FIRST.x + (cell % PINGUINO.cols) * STEP_X + (r % 2) * (STEP_X / 2), y: FIRST.y + r * STEP_Y };
  }

  /** Lo que está más abajo tapa a lo de más arriba. */
  private depthAt(y: number): number {
    return 4 + y / 100;
  }

  /** Arma la pista que toca. */
  private plant(): void {
    const { soretes, left } = this.run;
    for (const o of [...this.soretes, ...this.nieve.values(), ...this.monedas.values()]) o.destroy();
    this.nieve.clear();
    this.monedas.clear();
    this.soretes = soretes.flatMap((con, i) => {
      const { x, y } = this.spot(i);
      return con ? [this.thing(`sorete${i % 2}`, x, y - 3).setDepth(this.depthAt(y))] : [];
    });
    for (const i of left) {
      const { x, y } = this.spot(i);
      this.monedas.set(i, fitToTexture(this.add.image(x, y, TEX.coin, COIN_SPIN.frames[0])).setDepth(3.5));
    }
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  /** El lugar que está abajo del puntero (-1: afuera). */
  private under({ x, y }: { x: number; y: number }): number {
    let best = -1;
    let near = STEP_X * 0.58;
    for (let i = 0; i < CELLS; i++) {
      const p = this.spot(i);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < near) [best, near] = [i, d];
    }
    return best;
  }

  private press(p: Phaser.Input.Pointer): void {
    if (this.state !== 'ride') return;
    const at = logicalPoint(p);
    if (Math.abs(at.x - BOTON.x) <= BOTON.w / 2 && Math.abs(at.y - BOTON.y) <= BOTON.h / 2) {
      this.asked.hint = true;
      return;
    }
    const cell = this.under(at);
    if (cell >= 0) this.asked.put = cell;
  }

  private key(e: KeyboardEvent): void {
    if (this.state !== 'ride') return;
    const { cols, rows } = PINGUINO;
    const c = this.chosen >= 0 ? this.chosen : CENTER_CELL;
    const [x, y] = [c % cols, Math.floor(c / cols)];
    const to = { ArrowLeft: [x - 1, y], KeyA: [x - 1, y], ArrowRight: [x + 1, y], KeyD: [x + 1, y], ArrowUp: [x, y - 1], KeyW: [x, y - 1], ArrowDown: [x, y + 1], KeyS: [x, y + 1] }[e.code];
    if (to) {
      this.chosen = Phaser.Math.Clamp(to[1], 0, rows - 1) * cols + Phaser.Math.Clamp(to[0], 0, cols - 1);
      return;
    }
    if (e.repeat) return;
    if (e.code === 'Space' && this.chosen >= 0) this.asked.put = this.chosen;
    if (e.code === 'KeyL') this.asked.hint = true;
  }

  protected advance(dt: number): void {
    const input = this.asked;
    this.asked = { put: null, hint: false };
    for (const e of this.run.step(dt, input)) this.react(e);
  }

  private react(e: PinguinoEvent): void {
    const { run, pingu } = this;
    switch (e.type) {
      case 'put': {
        const { x, y } = this.spot(e.cell);
        const m = this.thing('monton', x, y - 14).setDepth(this.depthAt(y));
        this.nieve.set(e.cell, m);
        this.tweens.add({ targets: m, y: y - 2, duration: 140, ease: 'Quad.In' });
        audio.play('sweep');
        for (let k = 0; k < 6; k++) {
          const c = this.thing('polvo', x, y).setDepth(9);
          this.tweens.add({ targets: c, x: x + Math.cos(k) * 20, y: y + Math.sin(k) * 14 - 6, alpha: 0, scale: c.scale * 0.4, delay: 90, duration: 380, onComplete: () => c.destroy() });
        }
        break;
      }
      case 'coin': {
        const c = this.monedas.get(e.cell);
        this.monedas.delete(e.cell);
        audio.play('coin');
        c?.setDepth(DEPTH.overlay);
        if (c) this.tweens.add({ targets: c, x: 16, y: 13, duration: 420, ease: 'Quad.In', onComplete: () => c.destroy() });
        break;
      }
      case 'bad':
        audio.play('click');
        break;
      case 'move':
        audio.play('land');
        pingu.setFlipX(this.spot(e.to).x < this.spot(e.from).x);
        break;
      case 'hint':
        audio.play('abilityReady');
        break;
      case 'noHint':
        audio.play('click');
        this.floating(BOTON.x, BOTON.y + 28, run.ayudas ? (run.hint === null ? 'YA NO HAY FORMA' : 'AHÍ, EN EL ROSA') : 'NO QUEDAN AYUDAS', 0xff8a6a);
        break;
      case 'caught':
        audio.play('missionDone');
        this.gesto = { frame: 'gana', time: PINGUINO.rest };
        this.confetti(14);
        if (run.board < PISTAS.length - 1) this.shout('¡ENCERRADO!', 0x6fe07a, 2);
        break;
      case 'escape': {
        const { x, y } = this.spot(run.at);
        audio.play('warning');
        this.gesto = { frame: 'susto', time: PINGUINO.rest };
        if (run.escapes < PINGUINO.escapes) this.shout('¡SE ESCAPÓ! PROBÁ OTRA VEZ', 0xff8a6a, 2);
        // Sigue de largo, a los saltitos.
        const [dx, dy] = [x < 60 ? -70 : x > 300 ? 60 : 0, y < 60 ? -60 : y > 220 ? 60 : 0];
        this.tweens.add({ targets: this.fuga, x: dx, y: dy, duration: 900 });
        break;
      }
      case 'start':
        audio.play('whistle');
        this.tweens.killTweensOf(this.fuga);
        this.fuga.x = this.fuga.y = 0;
        this.plant();
        this.shout(PISTAS[run.board].name, 0xffe14d, 2);
        break;
      case 'win':
      case 'lose':
        this.finish(e.type === 'win');
        break;
    }
  }

  /** Lo que ya se alejó del tablero al escaparse. */
  private readonly fuga = { x: 0, y: 0 };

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
      const detail = won ? `SE ESCAPÓ: ${run.escapes} · MONEDAS: ${run.coins}` : `PISTAS GANADAS: ${run.board} DE ${PISTAS.length}`;
      this.showResult({ title: won ? T.won : run.escapes >= PINGUINO.escapes ? T.gone : T.late, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 110 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run, clock, fuga } = this;
    const over = this.state === 'end';
    const { move } = run;
    const a = this.spot(move?.from ?? run.at);
    const b = this.spot(move?.to ?? run.at);
    const t = move?.t ?? 0;
    const libre = !move && run.phase !== 'play' && !run.caught;
    const salto = move || libre ? Math.abs(Math.sin((move ? t : clock * 3) * Math.PI)) * 5 : 0;
    const [x, y] = [a.x + (b.x - a.x) * t + fuga.x, a.y + (b.y - a.y) * t + fuga.y];
    this.pingu
      .setFrame(libre ? `fiesta${Math.floor(clock * 6) % 2}` : run.caught ? `encerrado${Math.floor(clock * 2) % 2}` : move ? `pingu${Math.floor(t * 2) % 2}` : 'quieto')
      .setPosition(x, y - LIFT - salto + (move ? 0 : Math.sin(clock * 3) * 0.4))
      .setDepth(this.depthAt(y) + 0.02);
    for (const c of this.monedas.values()) c.setFrame(COIN_SPIN.frames[Math.floor(clock * 8) % COIN_SPIN.frames.length]);
    const jugando = this.state !== 'end' && run.phase === 'play';
    this.cursor.setVisible(jugando && this.chosen >= 0);
    if (this.chosen >= 0) {
      const p = this.spot(this.chosen);
      this.cursor.setPosition(p.x, p.y).setAlpha(run.canPut(this.chosen) ? 1 : 0.35).setDepth(9);
    }
    this.ayuda.setVisible(jugando && run.hint !== null);
    if (run.hint !== null) {
      const p = this.spot(run.hint);
      this.ayuda.setPosition(p.x, p.y).setAlpha(0.8 + 0.2 * Math.sin(clock * 7));
    }
    this.gesto.time = Math.max(0, this.gesto.time - dt);
    const feliz = over ? run.phase === 'won' : this.gesto.time > 0 && this.gesto.frame === 'gana';
    const susto = over ? run.phase === 'lost' : this.gesto.time > 0 && this.gesto.frame === 'susto';
    // Cuando lo tiene en brazos, en el hielo no queda nadie.
    const enBrazos = feliz && (over ? clock > 0.7 : this.gesto.time < PINGUINO.rest - 0.7);
    this.pingu.setVisible(!enBrazos);
    this.duena.setFrame(susto ? 'susto' : enBrazos ? `gana${Math.floor(clock * 5) % 2}` : `mira${Math.floor(clock * 2.4) % 2}`);
    this.lupa.setAlpha(run.ayudas ? 1 : 0.35);
    this.lupaText.setText(`${isTouchPrimary() ? 'AYUDA' : 'L: AYUDA'} (${run.ayudas})`);
    this.caritas.forEach((c, i) => c.setAlpha(i < PINGUINO.escapes - run.escapes ? 1 : 0.25));
    this.coinText.setText(String(run.coins));
    const queda = Math.max(0, Math.ceil(PINGUINO.time - run.time));
    this.infoText.setText(`PISTA ${run.board + 1} DE ${PISTAS.length} · NIEVE: ${run.mounds} · ${Math.floor(queda / 60)}:${String(queda % 60).padStart(2, '0')}`);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): PinguinoRun {
    return this.run;
  }
}
