import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { FlipperRun, type FlipperEvent } from '../flipper/FlipperRun';
import { BARRERA, CAMPANAS, FLIPPER, JUEGO, LETRAS, MESA, TRENES } from '../flipper/flipperTuning';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'yo'] as const;
const PIECES_ART = ['mesa', 'tren'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof PIECES_ART)[number]) => `flipper-${name}`;
const BARRIO = 'coghlan';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0x6fe07a];
/** Dónde va el farol de cada letra, al lado de su tablita. */
const LUCES = LETRAS.map((l) => ({ x: l.x + (l.x < MESA.mid ? 18 : -18), y: l.y }));
const RESORTE = { x: 368, y: 257 };

const T = {
  title: 'EL FLIPPER DE LA ESTACIÓN',
  how: 'PRENDÉ LAS CUATRO LETRAS Y METÉ LA BOLITA EN EL TÚNEL: ¡SALE UN TREN!',
  keys: 'FLECHAS IZQUIERDA Y DERECHA, O CLIC DE CADA LADO: LOS FLIPPERS\nESPACIO: TIRÁS LA BOLITA · HAY QUE DESPACHAR TRES TRENES',
  touch: 'TOCÁ A LA IZQUIERDA O A LA DERECHA: MOVÉS ESE FLIPPER\nCUALQUIER TOQUE TIRA LA BOLITA · HAY QUE DESPACHAR TRES TRENES',
  won: '¡SALIERON TODOS!',
  lost: 'NO QUEDAN BOLITAS',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Coghlan: el flipper del bar de la estación (suelto, con
 * ?prueba=flipper, en desarrollo o con ?debug). La mecánica está en
 * src/flipper; acá sólo se dibuja, suena y se toca.
 */
export class FlipperScene extends EspecialScene {
  private run!: FlipperRun;
  private me!: Img;
  private ball!: Img;
  private arms: Img[] = [];
  private bells: Img[] = [];
  private boards: Img[] = [];
  private lamps: Img[] = [];
  private gate!: Img;
  private door!: Img;
  private spring!: Img;
  private train!: Img;
  private spare: Img[] = [];
  private soretes = new Map<number, Img>();
  private money = new Map<number, Img>();
  private trail!: Phaser.GameObjects.Graphics;
  private keys: Phaser.Input.Keyboard.Key[][] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private trainText!: Phaser.GameObjects.BitmapText;

  private timeText!: Phaser.GameObjects.BitmapText;
  private was = [false, false];
  private path: { x: number; y: number }[] = [];
  /** El gesto de quien mira la partida, y lo que le dura. */
  private mood: { frame: string; time: number } = { frame: 'mira', time: 0 };
  private lift = 0;
  private lastWall = 0;

  constructor() {
    super(SCENES.FLIPPER);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/flipper/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of PIECES_ART) if (!this.textures.exists(art(name))) this.load.image(art(name), url(name));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const key of PIECES_ART.map(art)) this.textures.get(key).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [...SHEETS, ...PIECES_ART].map(art)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new FlipperRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { soretes: new Map(), money: new Map(), was: [false, false], path: [], mood: { frame: 'mira', time: 0 }, lift: 0, lastWall: 0 });
    this.startSpecial('pausa');
    const { LEFT, RIGHT, A, D } = Phaser.Input.Keyboard.KeyCodes;
    this.keys = [[LEFT, A], [RIGHT, D]].map((codes) => codes.flatMap((c) => this.input.keyboard?.addKey(c) ?? []));
    fitToTexture(this.add.image(0, 0, art('mesa'))).setOrigin(0).setDepth(0);
    this.lamps = LUCES.map(({ x, y }, n) => this.thing(`luz${n}0`, x, y, 3));
    this.boards = LETRAS.map(({ x, y }) => this.thing('tabla', x, y, 5));
    this.bells = CAMPANAS.map(({ x, y }) => this.thing('campana0', x, y, 6));
    this.gate = this.thing('barrera', BARRERA[0][0], BARRERA[0][1], 7).setOrigin(3 / 64, 0.5);
    this.door = this.thing('puertita', (MESA.lane + MESA.right) / 2, 75, 5);
    this.spring = this.thing('resorte', RESORTE.x, RESORTE.y, 4).setOrigin(0.5, 0);
    this.trail = this.add.graphics().setDepth(7.5);
    this.ball = this.thing('bolita', 0, 0, 8);
    this.arms = FLIPPER.pivots.map(([x, y], i) => this.thing('flipper', x, y, 9).setOrigin(8 / 58, 0.5).setFlipY(i === 1));
    this.me = fitToTexture(this.add.image(44, 262, art('yo'), 'mira')).setOrigin(30 / 66, 76 / 80).setDepth(10);
    this.train = fitToTexture(this.add.image(-120, 266, art('tren'))).setOrigin(0.5, 1).setDepth(20).setVisible(false);
    this.createHud();
    this.dress();
    this.showIntro({ ...T, y: 120 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 8): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }
  /** Los soretes y las monedas de este tren. */
  private dress(): void {
    for (const o of [...this.soretes.values(), ...this.money.values()]) o.destroy();
    this.soretes = new Map(this.run.soretes.map((s) => [s.n, this.thing('sorete', s.x, s.y, 5)]));
    this.money = new Map(this.run.money.map((m) => [m.n, fitToTexture(this.add.image(m.x, m.y, TEX.coin, COIN_SPIN.frames[0])).setDepth(4)]));
  }

  private createHud(): void {
    const box = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    box.fillStyle(0x120c18, 0.62).fillRoundedRect(4, 4, 80, 20, 5).fillRoundedRect(4, 28, 80, 20, 5).fillRoundedRect(396, 28, 80, 20, 5).fillRoundedRect(396, 52, 80, 32, 5);
    fitToTexture(this.add.image(18, 14, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 30, 14, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.trainText = addText(this, 44, 38, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.timeText = addText(this, 436, 38, '', { ...HUD, origin: 0.5, color: 0xffffff });
    addText(this, 436, 61, 'BOLITAS', { ...HUD, origin: 0.5, color: 0xffffff });
    this.spare = Array.from({ length: JUEGO.bolitas }, (_, i) => this.thing('bolita', 406 + i * 12, 75, DEPTH.overlay).setScale(this.ball.scaleX * 0.7));
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  /** Con teclas, con el mouse o con los dedos: cada mitad de la pantalla es un flipper. */
  private held(): boolean[] {
    const sides = this.keys.map((keys) => keys.some((k) => k.isDown));
    for (const p of this.input.manager.pointers) if (p.isDown) sides[p.x < this.scale.width / 2 ? 0 : 1] = true;
    return sides;
  }

  protected advance(dt: number, press: boolean): void {
    const [left, right] = this.held();
    const fresh = (left && !this.was[0]) || (right && !this.was[1]);
    this.was = [left, right];
    for (const e of this.run.step(dt, { left, right, fire: press || fresh })) this.react(e);
    const { ball, phase } = this.run;
    if (phase === 'play') this.path = [...this.path, { x: ball.x, y: ball.y }].slice(-14);
  }

  private feel(frame: string, time = 1): void {
    this.mood = { frame, time };
  }

  private react(e: FlipperEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'launch':
        audio.play('jump');
        this.path = [];
        break;
      case 'flip':
        audio.play('click');
        break;
      case 'wall':
        // Una bolita rodando da muchos golpecitos: con uno cada tanto alcanza.
        if (run.time - this.lastWall < 0.12) break;
        this.lastWall = run.time;
        audio.play('land');
        break;
      case 'bell':
        audio.play('coin', run.bells % 8);
        this.tweens.add({ targets: this.bells[e.n], scale: this.arms[0].scaleX * 1.18, duration: 60, yoyo: true });
        break;
      case 'letter':
        audio.play('plate');
        this.floating(LUCES[e.n].x, LUCES[e.n].y - 10, '¡TOC!', 0xffe14d);
        this.feel('bien', 0.8);
        break;
      case 'open':
        audio.play('abilityReady');
        this.shout('¡AL TÚNEL!', 0x6fe07a, 2);
        break;
      case 'sorete':
        this.smash(e.n);
        break;
      case 'coin': {
        audio.play('coin', run.coins % 8);
        const coin = this.money.get(e.n);
        this.money.delete(e.n);
        if (coin) this.tweens.add({ targets: coin.setDepth(DEPTH.overlay), x: 18, y: 14, duration: 450, ease: 'Quad.In', onComplete: () => coin.destroy() });
        break;
      }
      case 'nudge':
        audio.play('land');
        this.cameras.main.shake(120, 0.004);
        break;
      case 'saved':
        audio.play('click');
        this.shout('¡ESA NO VALE!', 0x9ad8ff, 1);
        break;
      case 'drain':
        audio.play('scared');
        this.feel('uy', 1.4);
        if (run.balls === 1) this.shout('¡LA ÚLTIMA BOLITA!', 0xffb08a, 1);
        break;
      case 'train':
        this.depart();
        break;
      case 'next':
        this.dress();
        this.shout(run.trainN + 1 < TRENES.length ? '¡OTRO TREN!' : '¡EL ÚLTIMO TREN!', 0xffe14d, 2);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private smash(n: number): void {
    audio.play('splat');
    const s = this.soretes.get(n);
    this.soretes.delete(n);
    if (!s) return;
    const spot = this.thing('mancha', s.x, s.y, 2);
    this.tweens.add({ targets: spot, alpha: 0, delay: 1800, duration: 700, onComplete: () => spot.destroy() });
    this.floating(s.x, s.y - 8, '¡PUAJ!', 0xffb08a);
    s.destroy();
  }

  /** Sale el tren: cruza toda la pantalla, por delante de la mesa. */
  private depart(): void {
    audio.play('missionDone');
    this.shout(`¡SALIÓ EL TREN ${this.run.trainN + 1}!`, 0x6fe07a, 2);
    this.feel('bien', 2);
    this.tweens.add({ targets: this.train.setPosition(-110, 266).setVisible(true), x: GAME_WIDTH + 120, duration: 2400, ease: 'Sine.In', onComplete: () => this.train.setVisible(false) });
    for (let i = 0; i < 9; i++)
      this.time.delayedCall(300 + i * 220, () => {
        const puff = this.thing('humo', this.train.x + 74, 210, 19).setScale(this.arms[0].scaleX * 0.7);
        this.tweens.add({ targets: puff, y: 170, alpha: 0, scale: puff.scale * 2, duration: 900, onComplete: () => puff.destroy() });
      });
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, x, y, text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: y - 20, alpha: 0, delay: 200, duration: 700, onComplete: () => t.destroy() });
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
    this.time.delayedCall(2400, () => {
      const detail = won ? `BOLITAS PERDIDAS: ${run.lost} · CAMPANADAS: ${run.bells} · TIEMPO: ${Math.round(run.time)} S` : `TRENES: ${run.trainN} DE ${TRENES.length} · CAMPANADAS: ${run.bells}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 120 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run, clock } = this;
    if (this.state !== 'paused') {
      this.mood.time = Math.max(0, this.mood.time - dt);
      // La barrera sube y baja de a poco.
      this.lift += Math.max(-dt * 3, Math.min(dt * 3, (run.open ? 1 : 0) - this.lift));
    }
    this.gate.setRotation(-1.35 * this.lift);
    this.door.setVisible(!run.inLane);
    run.letters.forEach((on, n) => {
      // Con las cuatro prendidas, titilan.
      const lit = on && !(run.open && Math.floor(clock * 6) % 2);
      this.lamps[n].setFrame(`luz${n}${lit ? 1 : 0}`);
      this.boards[n].setVisible(!on);
    });
    this.bells.forEach((b, n) => b.setFrame(run.rang[n] < 0.14 ? 'campana1' : 'campana0'));
    this.arms.forEach((arm, i) => arm.setRotation(i ? Math.PI - run.flippers[1] : run.flippers[0]));
    const { ball } = run;
    const seen = run.phase === 'play' || run.phase === 'ready';
    this.ball.setVisible(seen).setPosition(ball.x, ball.y);
    this.trail.clear();
    if (run.phase === 'play') this.path.forEach((p, i) => this.trail.fillStyle(0xffffff, 0.026 * i).fillCircle(p.x, p.y, 1.5 + i * 0.24));
    this.spring.y = RESORTE.y + (run.phase === 'ready' && this.state === 'ride' ? 2 + 2 * Math.sin(clock * 6) : 0);
    this.spare.forEach((s, i) => s.setVisible(i < run.balls));
    const over = this.state === 'end';
    this.me.setFrame(over ? (run.phase === 'won' ? `gana${Math.floor(clock * 5) % 2}` : 'triste') : this.mood.time > 0 ? this.mood.frame : 'mira');
    this.coinText.setText(String(run.coins));
    this.trainText.setText(`TREN ${run.trainN + 1}/${TRENES.length}`);
    this.timeText.setText(`TIEMPO ${Math.floor(run.time)}`);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): FlipperRun {
    return this.run;
  }
}
