import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { InundacionRun, mouths, STEPS, type Cell, type InundacionEvent, type Pipe } from '../inundacion/InundacionRun';
import { COLS, INUNDACION, RAINS, ROWS } from '../inundacion/inundacionTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'jefa', 'canos', 'cosas'] as const;
const PIECES = ['fondo', 'ola'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof PIECES)[number]) => `inundacion-${name}`;
const BARRIO = 'nueva-pompeya';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0xb07ae0];

/** La grilla, como está dibujada en el fondo. */
const GRID = { x: 100, y: 84, s: 40 };
const spot = (c: Cell) => ({ x: GRID.x + (c.col + 0.5) * GRID.s, y: GRID.y + (c.row + 0.5) * GRID.s });
/** La vereda, y hasta dónde sube el agua cuando se inunda. */
const STREET = { feet: 77, water: 82, flood: 32, right: 415 };
/** Lo que un codo entra desde la boca, contando la esquina. */
const BEND = 29;
const pipeFrame = ({ kind, turn }: Pick<Pipe, 'kind' | 'turn'>) => `${kind}${turn % (kind === 'recto' ? 2 : 4)}`;

const T = {
  title: 'SE VIENE EL AGUA',
  how: 'GIRÁ LOS CAÑOS PARA LLEVAR LA LLUVIA HASTA EL RIACHUELO',
  keys: 'FLECHAS: ELEGÍS UN CAÑO · ESPACIO: LO GIRÁS\nSI HAY UN SORETE TAPANDO, TRES TOQUES LO SACAN',
  touch: 'JOYSTICK: ELEGÍS UN CAÑO · BOTÓN: LO GIRÁS\nSI HAY UN SORETE TAPANDO, TRES TOQUES LO SACAN',
  won: '¡POMPEYA QUEDÓ SEQUITA!',
  lost: 'TERMINASTE NADANDO',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Nueva Pompeya: girar los caños para llevar la lluvia al río
 * (suelto, con ?prueba=inundacion, en desarrollo o con ?debug). La mecánica
 * está en src/inundacion; acá sólo se dibuja y suena.
 */
export class InundacionScene extends EspecialScene {
  private run!: InundacionRun;
  private me!: Phaser.GameObjects.Sprite;
  private boss!: Phaser.GameObjects.Sprite;
  private wave!: Img;
  private rainLines!: Phaser.GameObjects.Graphics;
  private cursor!: Img;
  private alarm!: Phaser.GameObjects.Rectangle;
  /** Los caños secos y, encima, los mismos con agua (se ven recortados). */
  private dry: Img[] = [];
  private wet: Img[] = [];
  private plugs = new Map<number, Img>();
  private loose = new Map<number, Img>();
  /** La bajada desde la calle y la salida al río: cambian de fila con cada aguacero. */
  private ends: Img[] = [];
  private down: Img[] = [];
  private outlet!: Img;
  private hearts: Img[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private rainText!: Phaser.GameObjects.BitmapText;
  private timeBar!: Phaser.GameObjects.Rectangle;
  private hint!: Phaser.GameObjects.BitmapText;
  /** Lo que tardaba el agua en llegar, para saber por dónde viene. */
  private coming = 1;
  private level = 0;
  private turned = -9;
  private flooded = -9;
  private drip = 0;

  constructor() {
    super(SCENES.INUNDACION);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/inundacion/${name}@${scale}.${ext}`;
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
    this.run = new InundacionRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { dry: [], wet: [], plugs: new Map(), loose: new Map(), ends: [], down: [], hearts: [], level: 0, turned: -9, flooded: -9, drip: 0 });
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#94624a');
    this.createStreet();
    this.createHud();
    this.layPipes();
    this.showIntro({ ...T, y: 164 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  private pipe(frame: string, c: Cell, depth: number): Img {
    const { x, y } = spot(c);
    return fitToTexture(this.add.image(x, y, art('canos'), frame)).setDepth(depth);
  }

  private createStreet(): void {
    fitToTexture(this.add.image(0, 0, art('fondo'))).setOrigin(0);
    const someone = (sheet: 'yo' | 'jefa', x: number) => standUp(this.add.sprite(0, 0, art(sheet), 'base0'), { x: 0.5, y: 1 }, 1).setPosition(x, STREET.feet).setDepth(3);
    this.me = someone('yo', 112);
    this.boss = someone('jefa', 148).setFlipX(true);
    this.wave = fitToTexture(this.add.image(0, STREET.water, art('ola'))).setOrigin(0).setDepth(3.5);
    this.rainLines = this.add.graphics().setDepth(3.8);
    this.alarm = this.add.rectangle(0, 0, 38, 38, 0xff4a3a).setDepth(1.5).setVisible(false);
    this.cursor = this.thing('cursor', 0, 0, 5);
  }

  /** Los caños del aguacero que empieza. */
  private layPipes(): void {
    const { run } = this;
    [...this.dry, ...this.wet, ...this.ends, ...this.down, ...this.plugs.values(), ...this.loose.values()].forEach((o) => o.destroy());
    this.plugs.clear();
    this.loose.clear();
    const at = (i: number) => ({ col: i % COLS, row: Math.floor(i / COLS) });
    this.dry = run.pipes.map((p, i) => this.pipe(pipeFrame(p), at(i), 2));
    this.wet = run.pipes.map((p, i) => this.pipe(`agua-${pipeFrame(p)}`, at(i), 2.1).setVisible(false));
    run.pipes.forEach((p, i) => {
      const { x, y } = spot(at(i));
      if (p.plug) this.plugs.set(i, this.thing('sorete', x, y - 1, 2.4));
      if (p.coin) this.loose.set(i, fitToTexture(this.add.image(x, y, TEX.coin, COIN_SPIN.frames[0])).setDepth(2.3));
    });
    const drop = Array.from({ length: run.entry + 1 }, (_, row) => ({ c: { col: -1, row }, f: row === run.entry ? 'codo3' : 'recto1' }));
    const exit = { col: COLS, row: run.exit };
    this.down = drop.map(({ c, f }) => this.pipe(`agua-${f}`, c, 2.1));
    this.outlet = this.pipe('agua-recto0', exit, 2.1).setVisible(false);
    const arrow = this.thing('flecha', spot(exit).x + 34, spot(exit).y, 2.5);
    this.tweens.add({ targets: arrow, x: arrow.x + 6, duration: 420, yoyo: true, repeat: -1 });
    this.ends = [...drop.map(({ c, f }) => this.pipe(f, c, 2)), this.pipe('recto0', exit, 2), this.outlet, arrow];
    this.coming = run.coming;
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 52, 22, 5).fillRoundedRect(60, 4, 92, 22, 5).fillRoundedRect(156, 4, 96, 22, 5).fillRoundedRect(256, 4, 102, 22, 5);
    fitToTexture(this.add.image(16, 15, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 15, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.hearts = Array.from({ length: INUNDACION.lives }, (_, i) => this.thing('corazon', 72 + i * 17, 15, DEPTH.overlay));
    this.rainText = addText(this, 204, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.thing('gota', 267, 15, DEPTH.overlay);
    this.add.rectangle(276, 15, 76, 8, 0x000000, 0.5).setOrigin(0, 0.5).setDepth(DEPTH.overlay);
    this.timeBar = this.add.rectangle(277, 15, 74, 6, 0x6ac8f8).setOrigin(0, 0.5).setDepth(DEPTH.overlay);
    this.hint = addText(this, 240, 256, '', { ...HUD, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    // Con el joystick en diagonal, lo que gane.
    const { moveX, moveY } = this.controls;
    const [ax, ay] = [Math.abs(moveX), Math.abs(moveY)];
    const x = ax > 0.4 && ax >= ay ? Math.sign(moveX) : 0;
    const y = ay > 0.4 && ay > ax ? Math.sign(moveY) : 0;
    for (const e of this.run.step(dt, { x, y, act: press })) this.react(e);
  }

  private react(e: InundacionEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'rain':
        this.layPipes();
        if (RAINS[run.rain].tanda !== RAINS[run.rain - 1].tanda) this.shout(RAINS[run.rain].tanda === 2 ? '¡DILUVIA!' : '¡HAY CAÑOS TAPADOS!', 0xffd23f);
        break;
      case 'move':
        audio.play('drumHand');
        break;
      case 'turn': {
        const i = e.at.row * COLS + e.at.col;
        const frame = pipeFrame(run.pipes[i]);
        audio.play('click');
        this.turned = this.clock;
        this.wet[i].setFrame(`agua-${frame}`, false, false);
        this.tweens.add({ targets: this.dry[i].setFrame(frame, false, false), angle: { from: -90, to: 0 }, duration: INUNDACION.turn * 900 });
        break;
      }
      case 'unplug': {
        const i = e.at.row * COLS + e.at.col;
        const left = run.pipes[i].plug;
        const plug = this.plugs.get(i);
        const { x, y } = spot(e.at);
        audio.play(left ? 'plate' : 'splat');
        this.turned = this.clock;
        this.drops(x, y, 3, 0x9a6636);
        if (!plug) break;
        this.tweens.add({ targets: plug, angle: { from: left % 2 ? 24 : -24, to: 0 }, duration: 160 });
        if (left) break;
        this.plugs.delete(i);
        this.float(x, y - 16, '¡DESTAPADO!', 0x6fe07a);
        this.tweens.add({ targets: plug, y: y - 50, alpha: 0, duration: 350, onComplete: () => plug.destroy() });
        break;
      }
      case 'stuck':
        audio.play('drumOff');
        break;
      case 'ready':
        audio.play('water');
        this.shout('¡AL RÍO!', 0x6fe07a);
        break;
      case 'flow': {
        const i = e.at.row * COLS + e.at.col;
        const coin = this.loose.get(i);
        if (!run.ready) audio.play('drumStick');
        if (!coin) break;
        this.loose.delete(i);
        audio.play('coin');
        this.tweens.add({ targets: coin.setDepth(6), y: coin.y - 26, alpha: 0, duration: 450, onComplete: () => coin.destroy() });
        break;
      }
      case 'leak':
        audio.play('warning');
        break;
      case 'flood':
        this.flooded = this.clock;
        this.coming = run.coming;
        audio.play('splash');
        this.time.delayedCall(200, () => audio.play('lifeLost'));
        this.cameras.main.shake(160, 0.004);
        if (run.lives > 0) this.shout('¡SE INUNDÓ! VUELVE A EMPEZAR EL AGUA', 0xff8a6a, 1);
        break;
      case 'done':
        audio.play('missionDone');
        this.shout(e.dry ? '¡PERFECTO!' : '¡SALVADOS!', 0x6fe07a);
        this.float(this.me.x + 18, 92, `+${e.coins}`, 0xffe14d);
        this.outlet.setVisible(true);
        for (let k = 0; k < 4; k++) this.time.delayedCall(k * 130, () => this.drops(spot({ col: COLS, row: run.exit }).x + 26, spot({ col: COLS, row: run.exit }).y, 5));
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  /** Gotas que saltan. */
  private drops(x: number, y: number, count: number, tint = 0xffffff): void {
    for (let i = 0; i < count; i++) {
      const img = this.thing('gota', x, y, 4).setTint(tint);
      const side = (Math.random() - 0.5) * 34;
      this.tweens.add({ targets: img, x: x + side, duration: 420 });
      this.tweens.add({ targets: img, y: y - 6 - Math.random() * 14, duration: 170, ease: 'Quad.out', onComplete: () => this.tweens.add({ targets: img, y: y + 16, alpha: 0, duration: 250, ease: 'Quad.in', onComplete: () => img.destroy() }) });
    }
  }

  private float(x: number, y: number, text: string, color: number): void {
    const t = addText(this, Phaser.Math.Clamp(x, 66, GAME_WIDTH - 66), y, text, { ...HUD, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 10, duration: 900, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 650, duration: 250 });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    audio.play(won ? 'victory' : 'gameOver');
    this.hint.setVisible(false);
    if (won) {
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(CONFETTI[i % CONFETTI.length]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 290, angle: 500, delay: Math.random() * 500, duration: 1300 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    }
    this.time.delayedCall(1700, () => {
      const saved = `LLEVASTE AL RÍO ${run.rain} DE ${RAINS.length} AGUACEROS`;
      const dry = run.dries === RAINS.length ? 'NO SE INUNDÓ NI UNA VEZ' : `AGUACEROS SIN INUNDAR: ${run.dries} DE ${RAINS.length}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail: won ? dry : saved, y: 100 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    this.drawWater(dt);
    this.drawPeople(dt);
    this.drawRain();
    const { x, y } = spot(this.run.cursor);
    this.cursor.setVisible(this.state !== 'end' && this.run.phase === 'flow').setPosition(Phaser.Math.Linear(this.cursor.x || x, x, Math.min(1, dt * 30)), Phaser.Math.Linear(this.cursor.y || y, y, Math.min(1, dt * 30)));
    const coin = COIN_SPIN.frames[Math.floor(this.clock * 9) % COIN_SPIN.frames.length];
    this.loose.forEach((c) => c.setFrame(coin, false, false));
    this.drawHud();
  }

  /** Muestra de un caño sólo lo que ya se llenó, entrando por el lado `from` y saliendo por `to`. */
  private reveal(img: Img, from: number, to: number, part: number): void {
    const area = [0, 0, GRID.s, GRID.s];
    /** Deja lo que está a menos de `depth` de ese lado. */
    const within = (side: number, depth: number) => {
      if (side === 0) area[0] = Math.max(area[0], GRID.s - depth);
      else if (side === 1) area[1] = Math.max(area[1], GRID.s - depth);
      else if (side === 2) area[2] = Math.min(area[2], depth);
      else area[3] = Math.min(area[3], depth);
    };
    if ((from + to) % 2 === 0) within(from, GRID.s * part);
    else {
      within(from, BEND * Math.min(1, part * 1.5));
      within((to + 2) % 4, BEND + (GRID.s - BEND) * Math.max(0, part * 3 - 2));
    }
    const k = img.frame.realWidth / GRID.s;
    img.setVisible(part > 0).setCrop(area[0] * k, area[1] * k, (area[2] - area[0]) * k, (area[3] - area[1]) * k);
  }

  private drawWater(dt: number): void {
    const { run } = this;
    // La bajada desde la calle.
    const come = (1 - Math.max(0, run.coming) / this.coming) * this.down.length;
    this.down.forEach((img, i) => this.reveal(img, 3, i === this.down.length - 1 ? 0 : 1, Phaser.Math.Clamp(come - i, 0, 1)));
    // Los caños, en el orden en que se llenaron.
    this.wet.forEach((w) => w.setVisible(false));
    let from = 2;
    run.wet.forEach((c, i) => {
      const m = mouths(run.pipeAt(c));
      const to = m[0] === from ? m[1] : m[0];
      this.reveal(this.wet[c.row * COLS + c.col], from, to, i === run.wet.length - 1 ? run.fill : 1);
      from = (to + 2) % 4;
    });
    // Donde se derrama: gotas, y el lugar que hay que arreglar titila.
    const spilling = run.spill > 0 && run.phase === 'flow' && this.state === 'ride';
    const back = STEPS[from];
    const last = run.wet[run.wet.length - 1] ?? { col: -1, row: run.entry };
    const next = { col: last.col - back[0], row: last.row - back[1] };
    const inside = next.col >= 0 && next.col < COLS && next.row >= 0 && next.row < ROWS;
    const { x, y } = spot(next);
    this.alarm.setVisible(spilling && inside).setPosition(x, y).setAlpha(0.45 + 0.4 * Math.sin(this.clock * 14));
    if (spilling && (this.drip -= dt) <= 0) {
      this.drip = 0.09;
      this.drops(x + back[0] * 20, y + back[1] * 20, 1);
    }
    const flood = this.state === 'end' && run.phase === 'lost' ? 1 : run.phase === 'flow' ? run.spill / INUNDACION.leak : 0;
    this.level = Phaser.Math.Linear(this.level, flood, Math.min(1, dt * (flood > this.level ? 10 : 2.4)));
    const h = this.level * STREET.flood;
    const k = this.wave.frame.realWidth / GAME_WIDTH;
    this.wave.setVisible(h > 0.5).setY(STREET.water - h).setCrop(0, 0, STREET.right * k, (h + 2 + Math.sin(this.clock * 5)) * k);
  }

  private drawPeople(dt: number): void {
    const { run, me, boss } = this;
    const beat = Math.floor(this.clock * 3.7) % 2;
    const upset = run.spill > 0 || this.clock - this.flooded < 0.9;
    let mine = this.clock - this.turned < 0.3 ? `gira${Math.floor(this.clock * 9) % 2}` : `base${beat}`;
    let hers = `base${1 - beat}`;
    if (this.state === 'end' && run.phase === 'lost') mine = hers = this.clock < 1 ? 'uy' : 'triste';
    else if (run.phase === 'rest' || run.phase === 'won') mine = hers = `gana${Math.floor(this.clock * 5) % 2}`;
    else if (upset) mine = hers = 'uy';
    if (me.frame.name !== mine) me.setFrame(mine, false, false);
    if (boss.frame.name !== hers) boss.setFrame(hers, false, false);
    // Con el agua alta, flotan un poquito.
    const lift = Math.max(0, this.level - 0.55) * 14;
    [me, boss].forEach((s, i) => s.setY(Phaser.Math.Linear(s.y, STREET.feet - lift - (lift ? Math.sin(this.clock * 5 + i * 2) : 0), Math.min(1, dt * 12))));
  }

  private drawRain(): void {
    const g = this.rainLines.clear();
    const { tanda } = RAINS[this.run.rain];
    if (this.run.phase === 'won') return;
    g.lineStyle(0.8, 0xe4f2ff, 0.6);
    for (let i = 0; i < 40 + tanda * 30; i++) {
      const fall = (i * 0.618 + this.clock * (1.5 + (i % 5) * 0.14)) % 1;
      const x = (i * 97.3) % (GAME_WIDTH + 20);
      const y = 22 + fall * 52;
      g.lineBetween(x - fall * 8, y, x - fall * 8 - 1.2, y + 6);
    }
  }

  private drawHud(): void {
    const { run } = this;
    this.coinText.setText(String(run.coins));
    this.rainText.setText(`AGUACERO ${run.rain + 1}/${RAINS.length}`);
    this.hearts.forEach((h, i) => (i < run.lives ? h.clearTint().setAlpha(1) : h.setTintFill(0x4a3657).setAlpha(0.8)));
    // Lo que falta para que llegue el agua o, si se derrama, para que se inunde.
    const spilling = run.spill > 0;
    const k = spilling ? 1 - run.spill / INUNDACION.leak : run.phase === 'flow' ? run.coming / this.coming : 0;
    this.timeBar.setScale(Phaser.Math.Clamp(k, 0, 1), 1).setFillStyle(spilling ? 0xff5a4a : 0x6ac8f8);
    this.hint.setVisible(this.state === 'ride').setText(this.words());
  }

  /** Lo que conviene hacer ahora, en pocas palabras. */
  private words(): string {
    const { run } = this;
    if (run.phase !== 'flow' || run.ready) return '';
    if (run.spill > 0) return '¡SE DERRAMA! ACOMODÁ EL CAÑO QUE TITILA';
    if (run.pipeAt(run.cursor).plug) return 'ESTÁ TAPADO: TRES TOQUES LO SACAN';
    return run.rain === 0 ? 'ARMÁ EL CAMINO HASTA LA FLECHA VERDE' : '';
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): InundacionRun {
    return this.run;
  }
}
