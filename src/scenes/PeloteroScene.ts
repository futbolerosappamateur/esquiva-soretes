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
import { PeloteroRun, VEC, type Dir, type PeloteroEvent, type PeloteroInput } from '../pelotero/PeloteroRun';
import { JARDINES, PELOTERO } from '../pelotero/peloteroTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'doctora'] as const;
const FIELD = 'plaza';
const art = (name: (typeof SHEETS)[number] | typeof FIELD) => `pelotero-${name}`;
const BARRIO = 'villa-del-parque';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a8a, 0xffcf3a, 0x4fb8f0, 0x6fd05a, 0xa870f0];

/** Lo que mide cada lugar, y el centro del tablero. */
const CELL = 32;
const CENTER = { x: 184, y: 147 };
const DOCTORA = { x: 424, y: 264 };
const BOTON = { x: 412, r: 17 };
const BOTONES = [
  { id: 'undo', art: 'deshacer', label: 'Z: DESHACER', short: 'DESHACER', y: 48 },
  { id: 'restart', art: 'denuevo', label: 'R: DE NUEVO', short: 'DE NUEVO', y: 90 },
  { id: 'lupa', art: 'lupita', label: 'L: PISTA', short: 'PISTA', y: 132 },
] as const;
type Boton = (typeof BOTONES)[number]['id'];
const TECLAS: Record<string, Boton> = { KeyZ: 'undo', Backspace: 'undo', KeyR: 'restart', KeyL: 'lupa' };

const T = {
  title: 'EL ESCARABAJO PELOTERO',
  how: 'EMPUJÁ LOS SORETES HASTA LAS CUEVAS. ¡NO SE PUEDE TIRAR DE ELLOS!',
  keys: 'FLECHAS, O ARRASTRÁ LA BOLA CON EL MOUSE\nZ: DESHACER · R: DE NUEVO · L: PISTA',
  touch: 'ARRASTRÁ LA BOLA PARA DONDE QUERÉS EMPUJARLA\nO TOCÁ UN LUGAR PARA IR CAMINANDO',
  won: '¡TODO BAJO TIERRA!',
  late: 'SE HIZO DE NOCHE',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Villa del Parque: el escarabajo que empuja los soretes hasta
 * las cuevas (suelto, con ?prueba=pelotero, en desarrollo o con ?debug). La
 * mecánica está en src/pelotero.
 */
export class PeloteroScene extends EspecialScene {
  private run!: PeloteroRun;
  private board: Phaser.GameObjects.GameObject[] = [];
  private balls: Img[] = [];
  private monedas = new Map<number, Img>();
  private bicho!: Img;
  private flecha!: Img;
  private doctora!: Img;
  private botones!: Record<Boton, Img>;
  private lupaText!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private infoText!: Phaser.GameObjects.BitmapText;
  private asked: Boton | null = null;
  /** La bola que se está arrastrando (-1: ninguna), y si ya la empujó. */
  private drag = { ball: -1, moved: false };
  private pointer = { x: 0, y: 0 };
  private gesto: { frame: 'gana' | 'susto'; time: number } = { frame: 'gana', time: 0 };
  private origin = { x: 0, y: 0 };

  constructor() {
    super(SCENES.PELOTERO);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/pelotero/${name}@${scale}.${ext}`;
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
    this.run = new PeloteroRun();
    Object.assign(this, { board: [], balls: [], monedas: new Map(), asked: null, drag: { ball: -1, moved: false }, gesto: { frame: 'gana', time: 0 } });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art(FIELD))).setOrigin(0).setDepth(0);
    this.doctora = fitToTexture(this.add.image(DOCTORA.x, DOCTORA.y, art('doctora'), 'mira0')).setOrigin(1 - 44 / 104, 121 / 124).setFlipX(true).setDepth(2);
    this.bicho = this.thing('bicho10').setDepth(12);
    this.flecha = this.thing('flecha').setDepth(16).setVisible(false);
    this.createHud();
    this.plant();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.press(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => (this.pointer = logicalPoint(p)));
    const up = () => this.release();
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', up);
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (this.state === 'ride' && !e.repeat && TECLAS[e.code]) this.asked = TECLAS[e.code];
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
    this.add.graphics().setDepth(DEPTH.overlay - 1).fillStyle(0x120c18, 0.62).fillRoundedRect(4, 4, 46, 18, 5).fillRoundedRect(56, 4, 300, 18, 5);
    fitToTexture(this.add.image(16, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.infoText = addText(this, 64, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    const disco = this.add.graphics().setDepth(DEPTH.overlay - 1).fillStyle(0x120c18, 0.62);
    this.botones = {} as Record<Boton, Img>;
    for (const b of BOTONES) {
      disco.fillRoundedRect(BOTON.x - BOTON.r - 28, b.y - BOTON.r, 126 - 18, BOTON.r * 2, 9);
      this.botones[b.id] = this.thing(b.art, BOTON.x - 28, b.y).setDepth(DEPTH.overlay);
      const t = addText(this, BOTON.x - 10, b.y, isTouchPrimary() ? b.short : b.label, { ...HUD, origin: [0, 0.5], color: 0xffffff });
      if (b.id === 'lupa') this.lupaText = t;
    }
  }

  private spot(cell: number): { x: number; y: number } {
    const { w } = this.run.jardin;
    return { x: this.origin.x + ((cell % w) + 0.5) * CELL, y: this.origin.y + (Math.floor(cell / w) + 0.5) * CELL };
  }

  /** Arma el jardín que toca. */
  private plant(): void {
    const { jardin, left } = this.run;
    for (const o of [...this.board, ...this.balls, ...this.monedas.values()]) o.destroy();
    this.monedas.clear();
    this.origin = { x: Math.round(CENTER.x - (jardin.w * CELL) / 2), y: Math.round(CENTER.y - (jardin.h * CELL) / 2) };
    this.board = jardin.wall.flatMap((wall, i) => {
      const { x, y } = this.spot(i);
      const [c, f] = [i % jardin.w, Math.floor(i / jardin.w)];
      if (wall) return [this.thing(`mata${(c * 5 + f * 3) % 3}`, x, y).setDepth(4 + f * 0.1)];
      const suelo = this.thing(`tierra${(c + f) % 2}`, x, y).setDepth(1);
      return jardin.goal[i] ? [suelo, this.thing('cueva', x, y).setDepth(2)] : [suelo];
    });
    for (const i of left) {
      const { x, y } = this.spot(i);
      this.monedas.set(i, fitToTexture(this.add.image(x, y, TEX.coin, COIN_SPIN.frames[0])).setDepth(3));
    }
    this.balls = this.run.balls.map(() => this.thing('bola').setDepth(11));
    this.drag = { ball: -1, moved: false };
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  /** El lugar que está abajo del puntero (-1: afuera). */
  private under({ x, y }: { x: number; y: number }): number {
    const { w, h } = this.run.jardin;
    const [c, f] = [Math.floor((x - this.origin.x) / CELL), Math.floor((y - this.origin.y) / CELL)];
    return c < 0 || f < 0 || c >= w || f >= h ? -1 : f * w + c;
  }

  private press(p: Phaser.Input.Pointer): void {
    if (this.state !== 'ride') return;
    this.pointer = logicalPoint(p);
    const { x, y } = this.pointer;
    const boton = BOTONES.find((b) => x > BOTON.x - BOTON.r - 28 && Math.abs(y - b.y) <= BOTON.r);
    if (boton) {
      this.asked = boton.id;
      return;
    }
    const cell = this.under(this.pointer);
    const ball = this.run.balls.indexOf(cell);
    this.drag = { ball, moved: false };
    if (ball < 0 && cell >= 0) this.run.goTo(cell);
  }

  /** Un toque sin arrastrar, con el escarabajo al lado: la empuja un lugar. */
  private release(): void {
    const { run, drag } = this;
    if (this.state === 'ride' && drag.ball >= 0 && !drag.moved) {
      const dir = VEC.findIndex((v) => run.me + v.x + v.y * run.jardin.w === run.balls[drag.ball]);
      if (dir >= 0) run.pushTo(drag.ball, dir as Dir);
    }
    this.drag = { ball: -1, moved: false };
  }

  /** Mientras se arrastra, la bola sigue al puntero de a un lugar. */
  private follow(): void {
    const { run, drag } = this;
    if (drag.ball < 0 || run.walking || run.phase !== 'play') return;
    const at = this.spot(run.balls[drag.ball]);
    const [dx, dy] = [this.pointer.x - at.x, this.pointer.y - at.y];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < CELL * 0.6) return;
    const dirs = [dx > 0 ? 0 : 2, dy > 0 ? 1 : 3] as Dir[];
    if (Math.abs(dy) > Math.abs(dx)) dirs.reverse();
    const len = [Math.max(Math.abs(dx), Math.abs(dy)), Math.min(Math.abs(dx), Math.abs(dy))];
    drag.moved = true;
    dirs.some((d, i) => len[i] >= CELL * 0.6 && run.pushTo(drag.ball, d));
  }

  protected advance(dt: number): void {
    const [mx, my] = [Math.round(this.controls.moveX), Math.round(this.controls.moveY)];
    const input: PeloteroInput = { dir: mx ? (mx > 0 ? 0 : 2) : my ? (my > 0 ? 1 : 3) : null };
    if (this.asked) input[this.asked] = true;
    this.asked = null;
    this.follow();
    for (const e of this.run.step(dt, input)) this.react(e);
  }

  private react(e: PeloteroEvent): void {
    const { run, bicho } = this;
    switch (e.type) {
      case 'step':
        break;
      case 'push': {
        audio.play('sweep');
        const m = this.thing('polvo', bicho.x, bicho.y).setDepth(10);
        const { x, y } = VEC[run.facing];
        this.tweens.add({ targets: m, x: m.x - x * 14, y: m.y - y * 14, alpha: 0, scale: m.scale * 1.8, duration: 320, onComplete: () => m.destroy() });
        break;
      }
      case 'blocked':
        audio.play('land');
        break;
      case 'coin': {
        const c = this.monedas.get(e.cell);
        this.monedas.delete(e.cell);
        audio.play('coin');
        c?.setDepth(DEPTH.overlay);
        if (c) this.tweens.add({ targets: c, x: 16, y: 13, duration: 420, ease: 'Quad.In', onComplete: () => c.destroy() });
        break;
      }
      case 'in': {
        const { x, y } = this.spot(run.balls[e.ball]);
        audio.play('bop');
        audio.play('combo', run.balls.filter((b) => run.jardin.goal[b]).length);
        this.floating(x, y - 20, '¡ADENTRO!', 0x9ff0a0);
        break;
      }
      case 'out':
        break;
      case 'undo':
      case 'restart':
        audio.play('dash');
        if (e.type === 'restart') this.plant();
        break;
      case 'stuck':
        audio.play('warning');
        this.gesto = { frame: 'susto', time: 1.6 };
        this.shout('ASÍ NO SALE: DESHACÉ', 0xffb08a, 2);
        break;
      case 'hint':
        audio.play('abilityReady');
        break;
      case 'noHint':
        audio.play('click');
        this.floating(BOTON.x, 158, run.lupas ? 'PROBÁ VOS' : 'NO QUEDAN PISTAS', 0xffb08a);
        break;
      case 'garden':
        audio.play('missionDone');
        this.gesto = { frame: 'gana', time: 2.2 };
        this.confetti(14);
        if (run.garden < JARDINES.length - 1) this.shout(run.pushes === run.par ? '¡PERFECTO!' : '¡JARDÍN LIMPIO!', 0x6fe07a, 2);
        break;
      case 'start':
        audio.play('whistle');
        this.plant();
        this.shout(JARDINES[run.garden].name, 0xffe14d, 2);
        break;
      case 'win':
      case 'lose':
        this.finish(e.type === 'win');
        break;
    }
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
      const detail = won ? `EMPUJONES DE MÁS: ${run.extra} · MONEDAS: ${run.coins}` : `JARDINES LIMPIOS: ${run.garden} DE ${JARDINES.length}`;
      this.showResult({ title: won ? T.won : T.late, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 110 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run, clock } = this;
    const over = this.state === 'end';
    const { move, jardin } = run;
    const v = move ? VEC[move.dir] : null;
    const at = this.spot(run.me);
    const t = move ? move.t * CELL : 0;
    // Cuando empuja va marcha atrás, con las patas de atrás en la bola, como los de verdad.
    const mira = move && move.ball >= 0 ? (move.dir + 2) % 4 : run.facing;
    const paso = move ? Math.floor(clock * 14) % 2 : 0;
    this.bicho
      .setFrame(over && run.phase === 'won' ? `fiesta${Math.floor(clock * 6) % 2}` : `bicho${mira}${paso}`)
      .setPosition(at.x + (v ? v.x * t : 0), at.y + (v ? v.y * t : 0) + (move ? 0 : Math.sin(clock * 3) * 0.4));
    this.balls.forEach((b, i) => {
      const cell = run.balls[i];
      const p = this.spot(cell);
      const rueda = move?.ball === i;
      const adentro = jardin.goal[cell] && !rueda;
      b.setFrame(adentro ? 'bolaFeliz' : rueda || run.stuck ? 'bolaMareo' : 'bola').setDepth(adentro ? 5 : 11);
      b.setPosition(p.x + (rueda ? v!.x * t : 0), p.y + (rueda ? v!.y * t : 0) + (adentro ? 1 : 0)).setAngle(rueda ? move!.t * 360 * (v!.x + v!.y) : 0);
      const k = fitToTexture(b).scale * (adentro ? 0.8 : 1);
      b.setScale(k);
    });
    for (const c of this.monedas.values()) c.setFrame(COIN_SPIN.frames[Math.floor(clock * 8) % COIN_SPIN.frames.length]);
    this.flecha.setVisible(!!run.hint && !over);
    if (run.hint) {
      const p = this.spot(run.balls[run.hint.ball]);
      const d = VEC[run.hint.dir];
      const k = 24 + Math.sin(clock * 7) * 3;
      this.flecha.setPosition(p.x + d.x * k, p.y + d.y * k).setAngle(run.hint.dir * 90);
    }
    this.gesto.time = Math.max(0, this.gesto.time - dt);
    const feliz = over ? run.phase === 'won' : this.gesto.time > 0 && this.gesto.frame === 'gana';
    const susto = over ? run.phase === 'lost' : this.gesto.time > 0 && this.gesto.frame === 'susto';
    this.doctora.setFrame(susto ? 'susto' : feliz ? `gana${Math.floor(clock * 5) % 2}` : `mira${Math.floor(clock * 1.4) % 2}`);
    this.botones.undo.setAlpha(run.canUndo ? 1 : 0.35);
    this.botones.restart.setAlpha(run.canUndo ? 1 : 0.35);
    this.botones.lupa.setAlpha(run.lupas ? 1 : 0.35);
    this.lupaText.setText(`${isTouchPrimary() ? 'PISTA' : 'L: PISTA'} (${run.lupas})`);
    this.coinText.setText(String(run.coins));
    const queda = Math.max(0, Math.ceil(PELOTERO.time - run.time));
    this.infoText.setText(`JARDÍN ${run.garden + 1} DE ${JARDINES.length} · EMPUJONES ${run.pushes} (IDEAL: ${run.par}) · ${Math.floor(queda / 60)}:${String(queda % 60).padStart(2, '0')}`);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): PeloteroRun {
    return this.run;
  }
}
