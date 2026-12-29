import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { AtascoRun, type AtascoEvent, type Car } from '../atasco/AtascoRun';
import { ATASCO, BOARDS, EXIT, SIZE } from '../atasco/atascoTuning';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { isTouchPrimary } from '../input/device';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['autos', 'cosas'] as const;
const PIECES_ART = ['calle'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof PIECES_ART)[number]) => `atasco-${name}`;
const BARRIO = 'villa-crespo';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0x6fe07a];
const BIRD = ANIMAL_ART.paloma;
/** El tablero en la pantalla: los mismos números que scripts/atasco/generar-atasco.mjs. */
const X0 = 132;
const Y0 = 40;
const L = 36;
const GOAL = { x: 438, y: Y0 + (EXIT.row + 0.5) * L - 10 };
/** Con el dedo: cada cuánto avanza un lugar el auto que se arrastra (s). */
const DRAG = 0.035;

const T = {
  title: 'ATASCO EN WARNES',
  how: 'CORRÉ LOS AUTOS PARA QUE LA GRÚA PUEDA SALIR',
  keys: 'FLECHAS: ELEGÍS · ESPACIO: AGARRÁS EL AUTO, LO CORRÉS Y SOLTÁS\nTAMBIÉN PODÉS ARRASTRARLOS CON EL MOUSE',
  touch: 'ARRASTRÁ LOS AUTOS CON EL DEDO\nCADA UNO VA SÓLO PARA ADELANTE Y PARA ATRÁS',
  won: '¡AVENIDA LIBERADA!',
  lost: '¡SE HIZO DE NOCHE!',
};

type Img = Phaser.GameObjects.Image;
const middle = (c: Car, at = c.at) => {
  const along = (at + c.long / 2) * L;
  const side = (c.lane + 0.5) * L;
  return c.across ? { x: X0 + along, y: Y0 + side } : { x: X0 + side, y: Y0 + along };
};

/**
 * El especial de Villa Crespo: el atasco de Warnes, un rompecabezas de correr
 * autos (suelto, con ?prueba=atasco, en desarrollo o con ?debug). La mecánica
 * está en src/atasco; acá sólo se dibuja, suena y se arrastra.
 */
export class AtascoScene extends EspecialScene {
  private run!: AtascoRun;
  private cars: Img[] = [];
  private spots = new Map<number, Img>();
  private marks!: Phaser.GameObjects.Graphics;
  private poop!: Img;
  private bird!: Img;
  private birdGone = 0;
  private hud!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.BitmapText;
  private boardText!: Phaser.GameObjects.BitmapText;
  private movesText!: Phaser.GameObjects.BitmapText;
  private timeText!: Phaser.GameObjects.BitmapText;
  /** El auto que se arrastra: dónde se lo agarró, a dónde se lo quiere llevar y si ya se levantó el dedo. */
  private drag: { from: number; start: number; to: number; wait: number; blocked: boolean; up: boolean } | null = null;
  /** La mano sólo se ve si se juega con el teclado. */
  private keys = false;
  private built = -1;

  constructor() {
    super(SCENES.ATASCO);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/atasco/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of PIECES_ART) if (!this.textures.exists(art(name))) this.load.image(art(name), url(name));
    loadAnimalArt(this, ['paloma']);
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const key of PIECES_ART.map(art)) this.textures.get(key).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [...SHEETS, ...PIECES_ART].map(art)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new AtascoRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { cars: [], spots: new Map(), birdGone: 9, drag: null, keys: !isTouchPrimary(), built: -1 });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art('calle'))).setOrigin(0);
    this.marks = this.add.graphics().setDepth(8);
    this.poop = this.thing('gigante', GOAL.x, GOAL.y, 7);
    this.bird = this.add.image(-60, -60, BIRD.key).setOrigin(BIRD.anchor.x / BIRD.canvas.w, 0.5).setScale(2 / ANIMAL_PPU).setDepth(14);
    this.createHud();
    this.fill();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.grab(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.aim(p));
    const up = () => {
      if (this.drag) this.drag.up = true;
    };
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', up);
    this.showIntro({ ...T, y: 104 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  /** Los autos del atasco que toca, que van cayendo de a uno. */
  private fill(): void {
    const { run } = this;
    this.built = run.board;
    this.cars.forEach((c) => c.destroy());
    this.spots.forEach((s) => s.destroy());
    this.spots.clear();
    const used = { a: run.board * 3, b: run.board };
    this.cars = run.cars.map((c, i) => {
      const way = c.across ? 'h' : 'v';
      const frame = c.id === 0 ? 'grua' : c.long === 2 ? `a${used.a++ % 8}${way}` : `b${used.b++ % 3}${way}`;
      const { x, y } = middle(c);
      const img = fitToTexture(this.add.image(x, y, art('autos'), frame)).setDepth(6);
      const scale = img.scale;
      img.setScale(scale * 1.7).setAlpha(0);
      this.tweens.add({ targets: img, scale, alpha: 1, delay: i * 45, duration: 220, ease: 'Quad.In' });
      return img;
    });
    this.tweens.killTweensOf(this.poop);
    this.poop.setPosition(GOAL.x, GOAL.y).setAlpha(1).setAngle(0);
  }

  private createHud(): void {
    this.hud = this.add.graphics().setDepth(DEPTH.overlay - 1);
    this.hud.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 48, 22, 5).fillRoundedRect(132, 4, 92, 22, 5).fillRoundedRect(228, 4, 92, 22, 5).fillRoundedRect(324, 4, 56, 22, 5);
    fitToTexture(this.add.image(16, 15, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 27, 15, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.boardText = addText(this, 178, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.movesText = addText(this, 274, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.timeText = addText(this, 352, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- arrastrar

  private grab(p: Phaser.Input.Pointer): void {
    if (this.state !== 'ride') return;
    const [x, y] = [p.worldX, p.worldY];
    this.keys = false;
    this.drag = null;
    for (const e of this.run.touch(Math.floor((x - X0) / L), Math.floor((y - Y0) / L))) this.react(e);
    const { held } = this.run;
    if (held === null) return;
    const car = this.run.cars[held];
    this.drag = { from: car.across ? x : y, start: car.at, to: car.at, wait: 0, blocked: false, up: false };
  }

  private aim(p: Phaser.Input.Pointer): void {
    const { drag, run } = this;
    if (!drag || drag.up || run.held === null) return;
    const car = run.cars[run.held];
    const to = drag.start + Math.round(((car.across ? p.worldX : p.worldY) - drag.from) / L);
    if (to !== drag.to) Object.assign(drag, { to, blocked: drag.blocked && Math.sign(to - car.at) === Math.sign(drag.to - car.at) });
  }

  private follow(dt: number): void {
    const { drag, run } = this;
    if (!drag) return;
    if (run.held === null) {
      this.drag = null;
      return;
    }
    drag.wait -= dt;
    const car = run.cars[run.held];
    const dir = Math.sign(drag.to - car.at);
    if (dir && !drag.blocked) {
      if (drag.wait > 0) return;
      drag.wait = DRAG;
      const events = run.pull(dir, false);
      drag.blocked = events.some((e) => e.type === 'honk');
      for (const e of events) this.react(e);
      return;
    }
    if (!drag.up) return;
    this.drag = null;
    for (const e of run.letGo()) this.react(e);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    const { moveX, moveY } = this.controls;
    if (press || moveX || moveY) this.keys = true;
    this.follow(dt);
    // Mientras se arrastra con el dedo, las flechas no cuentan.
    const input = this.drag ? { x: 0, y: 0, act: false } : { x: moveX, y: moveY, act: press };
    for (const e of this.run.step(dt, input)) this.react(e);
  }

  private react(e: AtascoEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'move':
        audio.play('click');
        break;
      case 'grab':
        audio.play('jump');
        break;
      case 'drop':
        audio.play('land');
        break;
      case 'slide':
        audio.play('click');
        break;
      case 'honk': {
        audio.play('horn');
        const img = this.cars[e.car];
        this.tweens.add({ targets: img, angle: 3, duration: 45, yoyo: true, repeat: 2, onComplete: () => img.setAngle(0) });
        this.float(e.car, '¡BIIIP!', 0xffd23f);
        break;
      }
      case 'busy':
        audio.play('scared');
        this.float(e.car, 'LIMPIANDO EL VIDRIO', 0xffb08a);
        break;
      case 'aim':
        audio.play('flap');
        this.birdGone = 0;
        this.bird.setPosition(-20, 40);
        break;
      case 'plop': {
        audio.play('splat');
        const { x, y } = middle(run.cars[e.car]);
        this.spots.get(e.car)?.destroy();
        this.spots.set(e.car, this.thing('mancha', x, y, 7));
        this.float(e.car, '¡PLOP!', 0xffb08a);
        break;
      }
      case 'hint':
        audio.play('bonus');
        this.shout('PROBÁ CON EL QUE BRILLA', 0x6fe07a, 1);
        break;
      case 'out':
        this.depart(e.neat);
        break;
      case 'board':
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

  /** La grúa sale, engancha el sorete gigante y se lo lleva. */
  private depart(neat: boolean): void {
    const truck = this.cars[0];
    audio.play('missionDone');
    this.shout(neat ? '¡SALIÓ! PROLIJITO' : '¡SALIÓ!', 0x6fe07a);
    this.tweens.add({
      targets: truck,
      x: GOAL.x - 50,
      duration: 620,
      ease: 'Quad.InOut',
      onComplete: () => {
        audio.play('horn');
        this.tweens.add({ targets: [truck, this.poop], x: '+=150', duration: 900, ease: 'Quad.In' });
        this.tweens.add({ targets: this.poop, angle: 7, duration: 110, yoyo: true, repeat: 3 });
      },
    });
  }

  private float(id: number, text: string, color: number): void {
    const { x, y } = middle(this.run.cars[id]);
    const t = addText(this, Phaser.Math.Clamp(x, 80, GAME_WIDTH - 80), y - 8, text, { ...HUD, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 10, duration: 900, onComplete: () => t.destroy() });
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
      const detail = won ? `CORRIDAS DE MÁS: ${run.extra} · TIEMPO: ${Math.round(run.time)} S` : `ATASCOS RESUELTOS: ${run.solved}/${BOARDS.length}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 104 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    const out = run.phase === 'rest' || run.phase === 'won' || run.board !== this.built;
    run.cars.forEach((c, i) => {
      const img = this.cars[i];
      if (c.id === 0 && out) return;
      const { x, y } = middle(c);
      const k = Math.min(1, dt * 26);
      img.setPosition(Phaser.Math.Linear(img.x, x, k), Phaser.Math.Linear(img.y, y, k)).setDepth(run.held === c.id ? 9 : 6);
      const spot = this.spots.get(c.id);
      if (!spot) return;
      spot.setPosition(img.x, img.y).setDepth(img.depth + 1).setAlpha(Math.min(1, c.stuck / 0.8));
      if (c.stuck > 0) return;
      spot.destroy();
      this.spots.delete(c.id);
    });
    this.drawMarks(out);
    this.drawBird(dt);
    this.coinText.setText(String(run.coins));
    this.boardText.setText(`ATASCO ${Math.min(run.board + 1, BOARDS.length)}/${BOARDS.length}`);
    this.movesText.setText(`CORRIDAS ${run.moves}`);
    const left = Math.ceil(run.left);
    this.timeText.setText(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`).setTint(left < 30 ? 0xff8a6a : 0xffffff);
  }

  private drawMarks(out: boolean): void {
    const { marks, run } = this;
    marks.clear();
    if (out || this.state === 'end') return;
    const frame = (c: Car, color: number, alpha: number, wide: number) => {
      const { x, y } = this.cars[c.id];
      const [w, h] = c.across ? [c.long * L - 2, L - 2] : [L - 2, c.long * L - 2];
      marks.lineStyle(wide, color, alpha).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 8);
    };
    if (run.hint !== null) frame(run.cars[run.hint], 0x8aff9a, 0.55 + 0.45 * Math.sin(this.clock * 7), 3);
    if (run.held !== null) {
      const c = run.cars[run.held];
      frame(c, 0xffe14d, 1, 2.4);
      // Para dónde puede ir, con dos flechitas.
      const { x, y } = this.cars[c.id];
      const far = (c.long * L) / 2 + 5 + 1.5 * Math.sin(this.clock * 8);
      for (const d of [-1, 1]) {
        const nose = d < 0 ? c.at - 1 : c.at + c.long;
        if (nose < 0 || nose >= SIZE || (c.across ? run.carAt(nose, c.lane) : run.carAt(c.lane, nose))) continue;
        marks.fillStyle(0xffe14d, 1);
        if (c.across) marks.fillTriangle(x + d * far, y - 6, x + d * far, y + 6, x + d * (far + 8), y);
        else marks.fillTriangle(x - 6, y + d * far, x + 6, y + d * far, x, y + d * (far + 8));
      }
    } else if (this.keys) {
      const c = run.carAt(run.cursor.col, run.cursor.row);
      if (c) frame(c, 0xffffff, 0.95, 2);
      else marks.lineStyle(2, 0xffffff, 0.8).strokeRoundedRect(X0 + run.cursor.col * L + 4, Y0 + run.cursor.row * L + 4, L - 8, L - 8, 6);
    }
  }

  /** La paloma va hasta el auto que eligió, larga lo suyo y sigue de largo. */
  private drawBird(dt: number): void {
    const { run, bird } = this;
    const { frames, fps } = BIRD.anims.volar;
    bird.setFrame(frames[Math.floor(this.clock * fps) % frames.length]);
    if (run.aim) {
      const { x, y } = middle(run.cars[run.aim.car]);
      const k = 1 - run.aim.in / ATASCO.pigeon.warn;
      bird.setVisible(true).setPosition(Phaser.Math.Linear(-20, x, k), Phaser.Math.Linear(40, y - 14, k));
      return;
    }
    this.birdGone += dt;
    bird.setVisible(this.birdGone < 3).setPosition(bird.x + dt * 190, bird.y - dt * 70);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): AtascoRun {
    return this.run;
  }
}
