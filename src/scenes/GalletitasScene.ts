import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { GalletitasRun, type GalletitasEvent, type Place, type Tin } from '../galletitas/GalletitasRun';
import { ENDS, FLOORS, GALLETITAS, GOLD_COINS, TINS } from '../galletitas/galletitasTuning';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'latas', 'cosas'] as const;
const PIECES = ['fondo', 'camion', 'cinta', 'cintaLarga'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof PIECES)[number]) => `galletitas-${name}`;
const BARRIO = 'barracas';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0xb07ae0];
const { shifts, pigeon: PIGEON } = GALLETITAS;

/** Donde apoya los pies en cada piso, y la altura de su cinta. */
const FEET = [226, 166, 106];
const beltY = (floor: number) => FEET[floor] - 15;
const SIDES = [104, 376];
/** De dónde sale y dónde termina cada cinta. */
const BELTS = [[396, 130], [130, 350], [350, 130]];
const beltX = (belt: number, pos: number) => BELTS[belt][0] + (BELTS[belt][1] - BELTS[belt][0]) * pos;
const TRUCK = { x: -2, y: 126 };
const MARKS = 7;

const T = {
  title: 'LA FÁBRICA DE GALLETITAS',
  how: 'PASÁ CADA LATA DE CINTA EN CINTA, HASTA EL CAMIÓN',
  keys: 'FLECHAS: SUBÍS, BAJÁS Y CRUZÁS. PARATE EN LA PUNTA DE LA CINTA Y LA\nLATA PASA SOLA · ESPACIO: ESPANTÁS A LA PALOMA DE TU PISO',
  touch: 'JOYSTICK: SUBÍS, BAJÁS Y CRUZÁS. PARATE EN LA PUNTA DE LA CINTA Y\nLA LATA PASA SOLA · BOTÓN: ESPANTÁS A LA PALOMA DE TU PISO',
  won: '¡SALIÓ TODO EL PEDIDO!',
  lost: 'SE PARÓ LA FÁBRICA',
};

type Img = Phaser.GameObjects.Image;
interface TinView {
  box: Phaser.GameObjects.Container;
  /** Va por el aire: no la mueve la cinta. */
  flying: boolean;
}

/**
 * El especial de Barracas: atajar las latas en la punta de cada cinta (suelto,
 * con ?prueba=galletitas, en desarrollo o con ?debug). La mecánica está en
 * src/galletitas; acá sólo se dibuja y suena.
 */
export class GalletitasScene extends EspecialScene {
  private run!: GalletitasRun;
  private me!: Phaser.GameObjects.Sprite;
  private truck!: Phaser.GameObjects.Container;
  private views = new Map<number, TinView>();
  private marks: Img[][] = [];
  private alarms: Img[] = [];
  private bird!: Img;
  private birdLeft = 0;
  private dropIn = 0;
  private hearts: Img[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private shiftText!: Phaser.GameObjects.BitmapText;
  private leftText!: Phaser.GameObjects.BitmapText;
  private hint!: Phaser.GameObjects.BitmapText;
  private aboard = 0;
  private roll = 0;
  /** Lo que le queda a la pose de recién. */
  private pose = { name: 'base', left: 0 };

  constructor() {
    super(SCENES.GALLETITAS);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/galletitas/${name}@${scale}.${ext}`;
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
    Object.assign(this, { views: new Map(), marks: [], alarms: [], hearts: [], aboard: 0, roll: 0, birdLeft: 0, dropIn: 0, pose: { name: 'base', left: 0 } });
    this.run = new GalletitasRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#f6e2bc');
    this.createFactory();
    this.createHud();
    this.showIntro({ ...T, y: 112 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  private lata(frame: string, x: number, y: number, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('latas'), frame)).setDepth(depth);
  }

  private createFactory(): void {
    fitToTexture(this.add.image(0, 0, art('fondo'))).setOrigin(0);
    this.truck = this.add.container(TRUCK.x, TRUCK.y, [fitToTexture(this.add.image(0, 0, art('camion'))).setOrigin(0)]).setDepth(2);
    this.me = standUp(this.add.sprite(SIDES[0], FEET[0], art('yo'), 'base'), { x: 0.5, y: 1 }, 1).setDepth(4);
    for (let f = 0; f < FLOORS; f++) {
      const [a, b] = [Math.min(...BELTS[f]), Math.max(...BELTS[f])];
      fitToTexture(this.add.image((a + b) / 2, beltY(f) - 1, art(f === 0 ? 'cintaLarga' : 'cinta'))).setOrigin(0.5, 0).setDepth(6);
      this.marks.push(Array.from({ length: MARKS }, () => this.thing('marca', 0, beltY(f) + 0.8, 6.5)));
      this.alarms.push(this.thing('aviso', beltX(f, 1), beltY(f) - 34, 12).setVisible(false));
    }
    this.bird = this.thing('paloma0', 0, 0, 9).setVisible(false);
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 52, 22, 5).fillRoundedRect(60, 4, 80, 22, 5).fillRoundedRect(144, 4, 80, 22, 5).fillRoundedRect(228, 4, 88, 22, 5);
    fitToTexture(this.add.image(16, 15, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 15, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.hearts = Array.from({ length: GALLETITAS.lives }, (_, i) => this.thing('corazon', 73 + i * 18, 15, DEPTH.overlay));
    this.shiftText = addText(this, 184, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.leftText = addText(this, 272, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.hint = addText(this, GAME_WIDTH / 2, 253, '', { ...HUD, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    // Con el joystick en diagonal, lo que gane: así no cruza sin querer al subir.
    const { moveX, moveY } = this.controls;
    const [ax, ay] = [Math.abs(moveX), Math.abs(moveY)];
    const x = ax > 0.4 && ax >= ay ? Math.sign(moveX) : 0;
    const y = ay > 0.4 && ay > ax ? Math.sign(moveY) : 0;
    for (const e of this.run.step(dt, { x, y, act: press })) this.react(e);
  }

  private react(e: GalletitasEvent): void {
    switch (e.type) {
      case 'step':
        audio.play('click');
        break;
      case 'out':
        audio.play('drumOff');
        this.addTin(e.tin);
        this.puff(402, beltY(0) - 16, 0.6);
        break;
      case 'edge':
        audio.play('warning');
        break;
      case 'catch':
        this.pass(e.tin, e.from, e.last);
        break;
      case 'dirty': {
        audio.play('splat');
        const view = this.views.get(e.tin.id);
        view?.box.add(this.lata('mugre', 0, -20));
        this.float(beltX(e.tin.belt, PIGEON.at), beltY(e.tin.belt) - 34, '¡PUAJ!', 0xff8a6a);
        break;
      }
      case 'break':
        this.smash(e.tin);
        break;
      case 'pigeon':
        audio.play('coo');
        this.birdLeft = PIGEON.warn;
        this.float(this.birdX(e.belt), beltY(e.belt) - 40, '¡PALOMA!', 0xffe14d);
        break;
      case 'shoo':
        audio.play('flap');
        audio.play('dodge');
        this.strike('espanta', 0.5);
        this.float(this.birdX(e.belt), beltY(e.belt) - 34, '¡FUERA!', 0x6fe07a);
        this.sendAway();
        break;
      case 'bored':
        this.sendAway();
        break;
      case 'whiff':
        audio.play('dodge');
        this.strike('espanta', 0.3);
        break;
      case 'leave':
        audio.play('horn');
        this.shout('¡CAMIÓN LLENO!', 0x6fe07a);
        this.sendAway();
        this.tweens.add({ targets: this.truck, x: TRUCK.x - 110, duration: 1200, delay: 500, ease: 'Quad.in', onComplete: () => this.nextTruck() });
        break;
      case 'arrive':
        audio.play('whistle');
        this.shout(this.run.shift + 1 === shifts.length ? '¡ÚLTIMO CAMIÓN!' : `TURNO ${this.run.shift + 1}: ¡OJO CON LAS PALOMAS!`, 0xffd23f);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private strike(name: string, left: number): void {
    this.pose = { name, left };
  }

  private addTin(tin: Tin): void {
    const frame = tin.golden ? 'dorada' : `lata${tin.id % 4}`;
    const box = this.add.container(beltX(0, 0), beltY(0), [this.lata(frame, 0, -11.4)]).setDepth(7);
    this.views.set(tin.id, { box, flying: false });
  }

  /** De la punta de una cinta a la de arriba, o al tobogán del camión. */
  private pass(tin: Tin, from: Place, last: boolean): void {
    const view = this.views.get(tin.id);
    if (!view) return;
    const { box } = view;
    this.strike('pasa', 0.3);
    view.flying = true;
    box.setAngle(0).setDepth(8);
    const hand = SIDES[from.side] + (from.side ? -10 : 10);
    if (!last) {
      audio.play('land');
      const to = { x: beltX(from.floor + 1, 0.02), y: beltY(from.floor + 1) };
      this.tweens.chain({
        targets: box,
        tweens: [
          { x: hand, y: box.y - 22, duration: 110, ease: 'Quad.out' },
          { x: to.x, y: to.y, duration: 170, ease: 'Quad.in' },
        ],
        onComplete: () => Object.assign(view, { flying: false }) && box.setDepth(7),
      });
      return;
    }
    this.views.delete(tin.id);
    audio.play(tin.dirty ? 'bleh' : 'coin');
    const seat = this.aboard++;
    if (tin.dirty) this.float(SIDES[0] + 8, FEET[2] - 54, 'SUCIA: NO SUMA', 0xff8a6a);
    else this.float(SIDES[0] + 8, FEET[2] - 54, tin.golden ? `¡DORADA! +${GOLD_COINS}` : '+1', tin.golden ? 0xffe14d : 0x6fe07a);
    this.tweens.chain({
      targets: box,
      tweens: [
        { x: 92, y: 99, angle: -30, duration: 150 },
        { x: 60, y: 126, duration: 260, ease: 'Quad.in' },
        { x: this.truck.x + 17 + (seat % 6) * 10, y: TRUCK.y + (seat < 6 ? 31 : 49), angle: 0, scale: 0.42, duration: 200 },
      ],
      onComplete: () => {
        // Viaja con el camión.
        box.setPosition(17 + (seat % 6) * 10, seat < 6 ? 31 : 49);
        this.truck.add(box);
      },
    });
  }

  private smash(tin: Tin): void {
    const view = this.views.get(tin.id);
    this.views.delete(tin.id);
    audio.play('plate');
    this.time.delayedCall(160, () => audio.play('lifeLost'));
    this.cameras.main.shake(140, 0.004);
    this.strike('uy', 0.8);
    if (!view) return;
    const dir = ENDS[tin.belt] ? 1 : -1;
    const ground = FEET[tin.belt] - 4;
    this.tweens.add({ targets: view.box, x: view.box.x + dir * 12, angle: dir * 80, y: ground, duration: 200, ease: 'Quad.in', onComplete: () => {
      const { x } = view.box;
      view.box.destroy();
      const bits = this.lata('rota', x, ground - 3, 8);
      this.puff(x, ground - 8, 0.8);
      this.tweens.add({ targets: bits, alpha: 0, delay: 900, duration: 400, onComplete: () => bits.destroy() });
    } });
    this.float(beltX(tin.belt, 1), beltY(tin.belt) - 30, '¡SE CAYÓ!', 0xff8a6a);
  }

  /** El camión lleno se va con sus latas; el otro llega vacío. */
  private nextTruck(): void {
    this.truck.list.slice(1).forEach((o) => o.destroy());
    this.aboard = 0;
    this.tweens.add({ targets: this.truck, x: TRUCK.x, duration: 1100, ease: 'Quad.out' });
  }

  private birdX(belt: number): number {
    return beltX(belt, PIGEON.at);
  }

  private sendAway(): void {
    if (!this.bird.visible) return;
    const ghost = this.thing('paloma0', this.bird.x, this.bird.y, 13).setFlipX(true);
    this.bird.setVisible(false);
    this.tweens.add({ targets: ghost, x: ghost.x - 180, y: -30, duration: 900, ease: 'Quad.in', onUpdate: () => ghost.setFrame(`paloma${Math.floor(this.clock * 14) % 2}`), onComplete: () => ghost.destroy() });
  }

  private puff(x: number, y: number, alpha: number): void {
    const img = this.thing('humo', x, y, 11).setAlpha(alpha);
    const size = img.scale;
    this.tweens.add({ targets: img, y: y - 16, alpha: 0, scale: { from: size * 0.5, to: size * 1.2 }, duration: 600, onComplete: () => img.destroy() });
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
    this.sendAway();
    if (won) {
      this.tweens.add({ targets: this.truck, x: TRUCK.x - 110, duration: 1300, delay: 1100, ease: 'Quad.in' });
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(CONFETTI[i % CONFETTI.length]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 290, angle: 500, delay: Math.random() * 500, duration: 1300 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    }
    this.time.delayedCall(1700, () => {
      const dirty = run.dirty === 0 ? 'NINGUNA SUCIA' : run.dirty === 1 ? '1 SUCIA' : `${run.dirty} SUCIAS`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail: `CARGASTE ${run.loaded} DE ${TINS} LATAS · ${dirty}`, y: 100 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    this.drawBelts(dt);
    this.drawBird(dt);
    this.drawMe(dt);
    this.drawHud();
  }

  private drawBelts(dt: number): void {
    const { run } = this;
    if (this.state === 'ride' || this.state === 'intro') this.roll += dt / shifts[run.shift].belt;
    this.marks.forEach((list, f) => list.forEach((m, i) => m.setX(beltX(f, (this.roll + i / MARKS) % 1))));
    const shaking = [false, false, false];
    for (const tin of run.tins) {
      const view = this.views.get(tin.id);
      if (!view || view.flying) continue;
      const wobble = tin.pos >= 1 ? 7 + 9 * (tin.edge / GALLETITAS.teeter) : 0;
      if (wobble) shaking[tin.belt] = true;
      view.box.setPosition(beltX(tin.belt, tin.pos), beltY(tin.belt)).setAngle(wobble * Math.sin(this.clock * 20));
    }
    this.alarms.forEach((a, f) => a.setVisible(shaking[f] && this.state === 'ride').setY(beltY(f) - 36 + 2 * Math.sin(this.clock * 16)));
  }

  private drawBird(dt: number): void {
    const { pigeon } = this.run;
    if (!pigeon || this.state === 'end') return;
    // Llega volando desde arriba a la derecha y se queda aleteando encima de la cinta.
    this.birdLeft = Math.max(0, this.birdLeft - dt);
    const k = (this.birdLeft / PIGEON.warn) ** 1.6;
    this.bird.setVisible(true).setFlipX(true).setPosition(this.birdX(pigeon.belt) + 190 * k, beltY(pigeon.belt) - 33 - 60 * k + 2 * Math.sin(this.clock * 7)).setFrame(`paloma${Math.floor(this.clock * 11) % 2}`);
    if (pigeon.age < 0 || this.state !== 'ride') return;
    this.dropIn -= dt;
    if (this.dropIn > 0) return;
    this.dropIn = 0.42;
    const drop = this.thing('sorete', this.bird.x, this.bird.y + 12, 8.5);
    this.tweens.add({ targets: drop, y: beltY(pigeon.belt) - 2, duration: 240, ease: 'Quad.in', onComplete: () => drop.destroy() });
  }

  private drawMe(dt: number): void {
    const { run, pose, me } = this;
    pose.left = Math.max(0, pose.left - dt);
    const { at, to } = run;
    const k = to ? 1 - Math.max(0, run.left) / run.total : 0;
    const next = to ?? at;
    me.setPosition(SIDES[at.side] + (SIDES[next.side] - SIDES[at.side]) * k, FEET[at.floor] + (FEET[next.floor] - FEET[at.floor]) * k);
    let frame = 'base';
    let left = at.side === 1;
    if (to && to.side !== at.side) {
      left = to.side === 0;
      frame = `corre${Math.floor(k * 16) % 8}`;
    } else if (to) frame = `trepa${Math.floor(k * 4) % 2}`;
    else if (pose.left > 0) frame = pose.name;
    else if (ENDS[at.floor] === at.side && run.tins.some((t) => t.belt === at.floor && t.pos > 0.7)) frame = 'agarra';
    if (this.state === 'end') frame = run.phase === 'won' ? `gana${Math.floor(this.clock * 5) % 2}` : this.clock < 1 ? 'uy' : 'triste';
    me.setFlipX(left);
    if (me.frame.name !== frame) me.setFrame(frame, false, false);
  }

  private drawHud(): void {
    const { run } = this;
    this.coinText.setText(String(run.coins));
    this.shiftText.setText(`TURNO ${run.shift + 1}/${shifts.length}`);
    this.leftText.setText(run.remaining === 0 ? '¡LISTO!' : run.remaining === 1 ? 'FALTA 1' : `FALTAN ${run.remaining}`);
    this.hearts.forEach((h, i) => (i < run.lives ? h.clearTint().setAlpha(1) : h.setTintFill(0x4a3657).setAlpha(0.8)));
    this.hint.setVisible(this.state === 'ride').setText(this.words());
  }

  /** Lo que conviene hacer ahora, en pocas palabras. */
  private words(): string {
    const { run } = this;
    if (run.pigeon && run.shooed === 0) return run.at.floor === run.pigeon.belt ? '¡ESPANTALA!' : 'ANDÁ AL PISO DE LA PALOMA Y ESPANTALA';
    if (run.loaded > 0 || !run.tins.length) return '';
    return ['ESPERÁ LA LATA EN LA PUNTA DE ABAJO', 'AHORA, A LA OTRA PUNTA, UN PISO MÁS ARRIBA', 'Y LA ÚLTIMA: ARRIBA DE TODO, AL LADO DEL TOBOGÁN'][Math.max(...run.tins.map((t) => t.belt))];
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): GalletitasRun {
    return this.run;
  }
}
