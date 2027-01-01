import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { CELLS, EspejosRun, type EspejosEvent, type Tramo } from '../espejos/EspejosRun';
import { ESPEJOS, SALAS } from '../espejos/espejosTuning';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture, logicalPoint } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { isTouchPrimary } from '../input/device';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'dueno'] as const;
const FIELD = 'taller';
const art = (name: (typeof SHEETS)[number] | typeof FIELD) => `espejos-${name}`;
const BARRIO = 'villa-real';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a8a, 0xffcf3a, 0x4fb8f0, 0x6fd05a, 0xffffff];

/** El medio de la primera baldosa, y lo que mide cada una. */
const FIRST = { x: 38, y: 48 };
const LADO = 32;
const DUENO = { x: 418, y: 252 };
const BOTON = { x: 424, y: 48, w: 96, h: 34 };

const T = {
  title: 'EL RAYO REBOTADOR',
  how: 'GIRÁ LOS ESPEJOS Y PRENDÉ TODAS LAS LAMPARITAS A LA VEZ.',
  keys: 'MOUSE, O FLECHAS Y ESPACIO · L: AYUDA\nLOS SORETES TAPAN LA LUZ. ¡CUIDÁ LOS GIROS!',
  touch: 'TOCÁ UN ESPEJO PARA GIRARLO\nLOS SORETES TAPAN LA LUZ. ¡CUIDÁ LOS GIROS!',
  won: '¡SE HIZO LA LUZ!',
  dark: 'A OSCURAS',
  late: 'SE PUSO EL SOL',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Villa Real: girar espejos para que el rayo de sol prenda
 * todas las lamparitas (suelto, con ?prueba=espejos, en desarrollo o con
 * ?debug). La mecánica está en src/espejos.
 */
export class EspejosScene extends EspecialScene {
  private run!: EspejosRun;
  /** Lo que hay en el piso de esta sala, para sacarlo al pasar a la otra. */
  private piso: Img[] = [];
  private espejos = new Map<number, Img>();
  private lamparas = new Map<number, Img>();
  private monedas = new Map<number, Img>();
  private rayo!: Phaser.GameObjects.Graphics;
  /** Hasta dónde llegó la luz desde el último giro (en unidades). */
  private avance = 0;
  private cursor!: Img;
  private ayuda!: Img;
  private dueno!: Img;
  private lupa!: Img;
  private soles: Img[] = [];
  private lupaText!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private infoText!: Phaser.GameObjects.BitmapText;
  private asked: { turn: number | null; hint: boolean } = { turn: null, hint: false };
  /** La baldosa elegida (-1: ninguna). */
  private chosen = -1;
  private gesto: { frame: 'gana' | 'susto'; time: number } = { frame: 'gana', time: 0 };

  constructor() {
    super(SCENES.ESPEJOS);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/espejos/${name}@${scale}.${ext}`;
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
    this.run = new EspejosRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { piso: [], espejos: new Map(), lamparas: new Map(), monedas: new Map(), soles: [], avance: 0, asked: { turn: null, hint: false }, chosen: -1, gesto: { frame: 'gana', time: 0 } });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art(FIELD))).setOrigin(0).setDepth(0);
    this.rayo = this.add.graphics().setDepth(3).setBlendMode(Phaser.BlendModes.ADD);
    this.dueno = fitToTexture(this.add.image(DUENO.x, DUENO.y, art('dueno'), 'mira0')).setOrigin(1 - 44 / 104, 125 / 128).setFlipX(true).setDepth(2);
    this.cursor = this.thing('cursor').setDepth(6).setVisible(false);
    this.ayuda = this.thing('ayuda').setDepth(6).setVisible(false);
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
    this.soles = Array.from({ length: ESPEJOS.vidas }, (_, i) => this.thing('sol', 315 + i * 18, 13).setDepth(DEPTH.overlay));
    for (const c of this.soles) c.setScale(c.scale * 0.85);
    this.lupa = this.thing('lupita', BOTON.x - 32, BOTON.y).setDepth(DEPTH.overlay);
    this.lupaText = addText(this, BOTON.x - 14, BOTON.y, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
  }

  private spot(cell: number): { x: number; y: number } {
    return { x: FIRST.x + (cell % ESPEJOS.cols) * LADO, y: FIRST.y + Math.floor(cell / ESPEJOS.cols) * LADO };
  }

  private angulo(m: number): number {
    return (this.run.mask >> m) & 1 ? 90 : 0;
  }

  /** Arma la sala que toca. */
  private plant(): void {
    const { sala, left } = this.run;
    for (const o of [...this.piso, ...this.espejos.values(), ...this.lamparas.values(), ...this.monedas.values()]) o.destroy();
    for (const m of [this.espejos, this.lamparas, this.monedas]) m.clear();
    this.piso = [this.thing('ventana', 11, FIRST.y + sala.row * LADO).setDepth(5), ...sala.soretes.map((c, i) => this.thing(`sorete${i % 2}`, this.spot(c).x, this.spot(c).y).setDepth(4))];
    sala.espejos.forEach((c, m) => {
      const { x, y } = this.spot(c);
      this.espejos.set(c, this.thing(m < sala.vidrios ? 'vidrio' : 'espejo', x, y).setAngle(this.angulo(m)).setDepth(2.5));
    });
    for (const c of sala.lamparas) this.lamparas.set(c, this.thing('apagada', this.spot(c).x, this.spot(c).y).setDepth(4));
    for (const c of left) {
      const { x, y } = this.spot(c);
      this.monedas.set(c, fitToTexture(this.add.image(x, y, TEX.coin, COIN_SPIN.frames[0])).setDepth(3.5));
    }
    this.avance = 0;
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  /** La baldosa que está abajo del puntero (-1: afuera). */
  private under({ x, y }: { x: number; y: number }): number {
    const c = Math.floor((x - FIRST.x) / LADO + 0.5);
    const r = Math.floor((y - FIRST.y) / LADO + 0.5);
    return c < 0 || r < 0 || c >= ESPEJOS.cols || r >= ESPEJOS.rows ? -1 : r * ESPEJOS.cols + c;
  }

  private press(p: Phaser.Input.Pointer): void {
    if (this.state !== 'ride') return;
    const at = logicalPoint(p);
    if (Math.abs(at.x - BOTON.x) <= BOTON.w / 2 && Math.abs(at.y - BOTON.y) <= BOTON.h / 2) {
      this.asked.hint = true;
      return;
    }
    const cell = this.under(at);
    if (cell >= 0) this.asked.turn = cell;
  }

  private key(e: KeyboardEvent): void {
    if (this.state !== 'ride') return;
    const dir = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[e.code];
    if (dir) {
      this.jump(dir[0], dir[1]);
      return;
    }
    if (e.repeat) return;
    if (e.code === 'Space' && this.chosen >= 0) this.asked.turn = this.chosen;
    if (e.code === 'KeyL') this.asked.hint = true;
  }

  /** Con las flechas se salta de espejo en espejo: al más cercano para ese lado. */
  private jump(dx: number, dy: number): void {
    const { espejos } = this.run.sala;
    if (!espejos.includes(this.chosen)) {
      this.chosen = Math.min(...espejos);
      return;
    }
    const a = this.spot(this.chosen);
    let best = Infinity;
    for (const c of espejos) {
      const b = this.spot(c);
      const lejos = (b.x - a.x) * dx + (b.y - a.y) * dy;
      const corrido = Math.abs((b.x - a.x) * dy) + Math.abs((b.y - a.y) * dx);
      if (lejos <= 0 || lejos + corrido * 2 >= best) continue;
      best = lejos + corrido * 2;
      this.chosen = c;
    }
  }

  protected advance(dt: number): void {
    const input = this.asked;
    this.asked = { turn: null, hint: false };
    for (const e of this.run.step(dt, input)) this.react(e);
  }

  private react(e: EspejosEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'turn': {
        const img = this.espejos.get(e.cell);
        audio.play('select');
        this.avance = 0;
        if (img) {
          this.tweens.killTweensOf(img);
          this.tweens.add({ targets: img, angle: this.angulo(run.sala.espejos.indexOf(e.cell)), duration: ESPEJOS.giro * 1000, ease: 'Back.Out' });
        }
        break;
      }
      case 'lamp': {
        const img = this.lamparas.get(e.cell);
        audio.play('bonus');
        if (img) this.tweens.add({ targets: img, scale: { from: fitToTexture(img).scale * 1.3, to: fitToTexture(img).scale }, duration: 260, ease: 'Back.Out' });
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
      case 'hint':
        audio.play('abilityReady');
        break;
      case 'noHint':
        audio.play('click');
        this.floating(BOTON.x, BOTON.y + 28, run.hint === null ? 'NO QUEDAN AYUDAS' : 'GIRÁ EL ROSA', 0xff8a6a);
        break;
      case 'done':
        audio.play('missionDone');
        this.gesto = { frame: 'gana', time: ESPEJOS.rest };
        this.confetti(14);
        if (run.board < SALAS.length - 1) this.shout('¡TODO PRENDIDO!', 0x6fe07a, 1.8);
        break;
      case 'out':
        audio.play('warning');
        this.gesto = { frame: 'susto', time: ESPEJOS.rest };
        if (run.vidas > 0) this.shout('SIN GIROS: PROBÁ OTRA VEZ', 0xff8a6a, 2);
        break;
      case 'start':
        audio.play('whistle');
        this.plant();
        this.shout(SALAS[run.board].name, 0xffe14d, 1.6);
        break;
      case 'win':
      case 'lose':
        this.finish(e.type === 'win');
        break;
    }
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
      const detail = won ? `GIROS DE MÁS: ${run.demas} · MONEDAS: ${run.coins} DE ${SALAS.length * ESPEJOS.coins}` : `SALAS PRENDIDAS: ${run.board} DE ${SALAS.length}`;
      this.showResult({ title: won ? T.won : run.vidas <= 0 ? T.dark : T.late, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 110 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  /** Un tramo del rayo, hasta donde llegó la luz. */
  private stretch({ x0, y0, x1, y1 }: Tramo): void {
    const { cols, rows } = ESPEJOS;
    // Afuera del piso, el rayo termina en el borde.
    const px = (x: number) => (x < 0 ? FIRST.x - LADO * 0.72 : x >= cols ? FIRST.x + LADO * (cols - 0.4) : FIRST.x + x * LADO);
    const py = (y: number) => (y < 0 ? FIRST.y - LADO * 0.6 : y >= rows ? FIRST.y + LADO * (rows - 0.4) : FIRST.y + y * LADO);
    const [ax, ay, bx, by] = [px(x0), py(y0), px(x1), py(y1)];
    const largo = Math.hypot(bx - ax, by - ay);
    const k = Math.min(1, this.avance / Math.max(1, largo));
    const [cx, cy] = [ax + (bx - ax) * k, ay + (by - ay) * k];
    const late = 0.9 + 0.1 * Math.sin(this.clock * 9);
    for (const [ancho, color, alfa] of [
      [11, 0xffb02a, 0.22 * late],
      [6, 0xffd84a, 0.42],
      [2.4, 0xfffbe0, 0.95],
    ] as const) this.rayo.lineStyle(ancho, color, alfa).lineBetween(ax, ay, cx, cy);
  }

  protected draw(dt: number): void {
    const { run, clock } = this;
    const over = this.state === 'end';
    this.avance += dt * 1500;
    this.rayo.clear();
    // A oscuras no hay rayo: se apaga cuando se terminan los giros.
    if (!(run.phase === 'lost' || (run.phase === 'rest' && !run.done))) for (const t of run.rayo.tramos) this.stretch(t);
    for (const [c, img] of this.lamparas) img.setFrame(run.lit(c) && this.avance > 60 ? 'prendida' : 'apagada');
    for (const c of this.monedas.values()) c.setFrame(COIN_SPIN.frames[Math.floor(clock * 8) % COIN_SPIN.frames.length]);
    const jugando = !over && run.phase === 'play';
    this.cursor.setVisible(jugando && this.chosen >= 0 && this.chosen < CELLS && run.isMirror(this.chosen));
    if (this.chosen >= 0) this.cursor.setPosition(this.spot(this.chosen).x, this.spot(this.chosen).y);
    this.ayuda.setVisible(jugando && run.hint !== null);
    if (run.hint !== null) this.ayuda.setPosition(this.spot(run.hint).x, this.spot(run.hint).y).setAlpha(0.8 + 0.2 * Math.sin(clock * 7));
    this.gesto.time = Math.max(0, this.gesto.time - dt);
    const feliz = over ? run.phase === 'won' : this.gesto.time > 0 && this.gesto.frame === 'gana';
    const susto = over ? run.phase === 'lost' : this.gesto.time > 0 && this.gesto.frame === 'susto';
    this.dueno.setFrame(susto ? 'susto' : feliz ? `gana${Math.floor(clock * 5) % 2}` : `mira${Math.floor(clock * 2.4) % 2}`);
    this.lupa.setAlpha(run.ayudas ? 1 : 0.35);
    this.lupaText.setText(`${isTouchPrimary() ? 'AYUDA' : 'L: AYUDA'} (${run.ayudas})`);
    this.soles.forEach((c, i) => c.setAlpha(i < run.vidas ? 1 : 0.25));
    this.coinText.setText(String(run.coins));
    const queda = Math.max(0, Math.ceil(ESPEJOS.time - run.time));
    this.infoText.setText(`SALA ${run.board + 1} DE ${SALAS.length} · GIROS: ${run.giros} · ${Math.floor(queda / 60)}:${String(queda % 60).padStart(2, '0')}`);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): EspejosRun {
    return this.run;
  }
}
