import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { FIELD, PelotasRun, type Hung, type PelotasEvent } from '../pelotas/PelotasRun';
import { KINDS, PELOTAS, POOP, TREES } from '../pelotas/pelotasTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'yo'] as const;
const PIECES_ART = ['parque', 'copa'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof PIECES_ART)[number]) => `pelotas-${name}`;
const BARRIO = 'saavedra';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0x6fe07a];
/** El mismo número que scripts/pelotas/generar-pelotas.mjs: el borde de abajo de la rama. */
const BRANCH = 146;
const FLOOR = 262;
const { from, r: BALL } = PELOTAS;
/** Quien tira y el canasto con la que sigue (tocarlo cambia una por otra). */
const ME = { x: from.x - 22, y: FLOOR };
const BASKET = { x: from.x + 52, y: 254 };

const T = {
  title: 'EL ÁRBOL DE LAS PELOTAS',
  how: 'JUNTÁ TRES IGUALES Y CAEN, CON TODO LO QUE COLGABA DE ELLAS',
  keys: 'MOUSE O FLECHAS: APUNTÁS · CLIC O ESPACIO: TIRÁS\nABAJO: CAMBIÁS LA PELOTA · ¡QUE LA RAMA NO TOQUE LA LÍNEA!',
  touch: 'ARRASTRÁ PARA APUNTAR Y SOLTÁ PARA TIRAR\nTOCÁ EL CANASTO: CAMBIÁS LA PELOTA · ¡QUE NO BAJE LA RAMA!',
  won: '¡PARQUE FELIZ!',
  lost: '¡SE DOBLÓ LA RAMA!',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Saavedra: el árbol de las pelotas (suelto, con
 * ?prueba=pelotas, en desarrollo o con ?debug). La mecánica está en
 * src/pelotas; acá sólo se dibuja, suena y se toca.
 */
export class PelotasScene extends EspecialScene {
  private run!: PelotasRun;
  private me!: Img;
  private crown!: Img;
  /** El resto de la rama, hasta salir de la pantalla por los dos lados: la misma copa, espejada. */
  private more!: Img[];
  private bird!: Img;
  private flying!: Img;
  private nowBall!: Img;
  private nextBall!: Img;
  private views = new Map<number, Img>();
  private marks = new Map<number, Img>();
  private lines!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.BitmapText;
  private treeText!: Phaser.GameObjects.BitmapText;
  private leftText!: Phaser.GameObjects.BitmapText;
  private timeText!: Phaser.GameObjects.BitmapText;
  private aim: number | null = null;
  private asked = false;
  private swap = false;
  /** El dedo que apunta: sólo si se apoyó con el juego andando. */
  private aiming = false;
  private playing = false;
  /** El sacudón de la copa y lo que dura el gesto de tirar. */
  private shaking = 0;
  private throwing = 0;

  constructor() {
    super(SCENES.PELOTAS);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/pelotas/${name}@${scale}.${ext}`;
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
    this.run = new PelotasRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { views: new Map(), marks: new Map(), aim: null, asked: false, swap: false, aiming: false, playing: false, shaking: 0, throwing: 0 });
    this.startSpecial('pausa');
    this.listen();
    fitToTexture(this.add.image(0, 0, art('parque'))).setOrigin(0).setDepth(0);
    this.crown = fitToTexture(this.add.image(GAME_WIDTH / 2, 0, art('copa'))).setOrigin(0.5, 0).setDepth(4);
    this.more = [0, 1].map(() => fitToTexture(this.add.image(0, 0, art('copa'))).setOrigin(0.5, 0).setFlipX(true).setDepth(3.9));
    // Cuatro puntos menos de cada lado: el espejo, corrido ocho, empalma justo en el corte.
    const { width, height } = this.crown.frame;
    const cut = (4 * width) / this.crown.displayWidth;
    this.crown.setCrop(cut, 0, width - 2 * cut, height);
    this.lines = this.add.graphics().setDepth(5);
    this.bird = this.thing('paloma0', 0, 0, 14).setVisible(false);
    this.flying = this.thing('futbol', 0, 0, 12).setVisible(false);
    this.me = fitToTexture(this.add.image(ME.x, ME.y, art('yo'), 'apunta')).setOrigin(28 / 66, 76 / 80).setDepth(15);
    this.nowBall = this.thing('futbol', from.x, from.y, 16);
    this.nextBall = this.thing('futbol', BASKET.x, BASKET.y - 12, 15);
    this.thing('canasto', BASKET.x, BASKET.y, 16);
    this.createHud();
    this.fill();
    this.showIntro({ ...T, y: 146 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  /** El mouse apunta siempre y tira con el clic; el dedo apunta apoyado y tira al soltarse. */
  private listen(): void {
    const at = (p: Phaser.Input.Pointer) => ({ x: (p.x / this.scale.width) * GAME_WIDTH, y: (p.y / this.scale.height) * GAME_HEIGHT });
    const angle = (p: Phaser.Input.Pointer) => {
      const { x, y } = at(p);
      return Math.atan2(x - from.x, Math.max(6, from.y - y));
    };
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.wasTouch || this.aiming) this.aim = angle(p);
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      // Tocar para seguir después de la pausa no es tirar.
      if (!this.playing || this.state !== 'ride') return;
      const { x, y } = at(p);
      if (Math.abs(x - BASKET.x) < 26 && y > 226) {
        this.swap = true;
        return;
      }
      this.aim = angle(p);
      if (p.wasTouch) this.aiming = true;
      else this.asked = true;
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!this.aiming) return;
      this.aiming = false;
      // Soltar abajo del todo es arrepentirse.
      if (this.state === 'ride' && at(p).y < from.y) this.asked = true;
    });
    this.input.keyboard?.on('keydown-DOWN', () => (this.swap = this.state === 'ride'));
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 8): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }
  private frameOf(kind: number): string {
    return kind === POOP ? 'sorete' : KINDS[kind];
  }
  private hang(b: Hung): Img {
    const { x, y } = this.run.at(b);
    const img = this.thing(this.frameOf(b.kind), x, y).setAngle(b.kind === POOP ? 0 : ((b.id * 53) % 50) - 25);
    this.views.set(b.id, img);
    if (b.coin) this.marks.set(b.id, fitToTexture(this.add.image(x, y, TEX.coin, COIN_SPIN.frames[0])).setDepth(9));
    return img;
  }
  private fill(): void {
    for (const o of [...this.views.values(), ...this.marks.values()]) o.destroy();
    this.views.clear();
    this.marks.clear();
    for (const b of this.run.cells) this.hang(b);
  }

  private createHud(): void {
    const box = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    box.fillStyle(0x120c18, 0.62).fillRoundedRect(4, 4, 48, 20, 5).fillRoundedRect(58, 4, 82, 20, 5).fillRoundedRect(146, 4, 128, 20, 5).fillRoundedRect(280, 4, 92, 20, 5);
    fitToTexture(this.add.image(16, 14, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 27, 14, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.treeText = addText(this, 99, 14, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.leftText = addText(this, 210, 14, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.timeText = addText(this, 326, 14, '', { ...HUD, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    const turn = this.controls.moveX;
    if (turn) this.aim = null;
    const { asked, swap } = this;
    this.asked = this.swap = false;
    for (const e of this.run.step(dt, { aim: this.aim, turn, fire: press || asked, swap })) this.react(e);
  }

  private react(e: PelotasEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'shoot':
        audio.play('jump');
        this.throwing = 0.3;
        break;
      case 'bounce':
        audio.play('land');
        break;
      case 'swap':
        audio.play('click');
        break;
      case 'hang':
        audio.play('click');
        this.hang(e.ball);
        this.shaking = 0.25;
        break;
      case 'pop':
        this.fall(e.same, e.hanging);
        break;
      case 'coin': {
        audio.play('coin', run.coins % 8);
        const mark = this.marks.get(e.ball.id);
        this.marks.delete(e.ball.id);
        if (mark) this.tweens.add({ targets: mark.setDepth(DEPTH.overlay), x: 16, y: 14, duration: 500, ease: 'Quad.In', onComplete: () => mark.destroy() });
        break;
      }
      case 'pigeon':
        audio.play('scared');
        this.shout('¡SE LA LLEVÓ LA PALOMA!', 0xffb08a, 1);
        break;
      case 'last':
        this.shout('¡LAS ÚLTIMAS CAEN SOLAS!', 0xffe14d, 1);
        break;
      case 'clear':
        audio.play('missionDone');
        if (run.treeN + 1 < TREES.length) this.time.delayedCall(700, () => this.shout('¡ÁRBOL LIBRE!', 0x6fe07a, 2));
        break;
      case 'tree':
        audio.play('start');
        this.fill();
        this.shout(run.treeN === 1 ? '¡OJO CON LAS PALOMAS!' : '¡EL ÚLTIMO!', 0xffe14d, 2);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  /** Las iguales saltan y caen; lo que colgaba se viene abajo detrás. */
  private fall(same: Hung[], hanging: Hung[]): void {
    const { run } = this;
    const all = [...same, ...hanging];
    audio.play(hanging.length > 3 ? 'abilityReady' : 'plate');
    if (hanging.length > 3) this.cameras.main.shake(160, 0.004);
    all.forEach((b, i) => {
      const img = this.views.get(b.id);
      this.views.delete(b.id);
      if (!img) return;
      const delay = i * 22;
      const floor = FLOOR - 6 - (b.id % 5) * 4;
      const time = 260 + (floor - img.y) * 2.4;
      img.setDepth(11);
      this.tweens.add({ targets: img, x: img.x + ((b.id * 37) % 60) - 30, angle: img.angle + 200, delay, duration: time + 260 });
      this.tweens.add({
        targets: img, y: floor, delay, duration: time, ease: 'Quad.In',
        onComplete: () => {
          if (b.kind === POOP) {
            audio.play('splat');
            this.stain(img.x, floor);
            img.destroy();
          } else this.tweens.add({ targets: img, y: floor - 26, alpha: 0, duration: 260, ease: 'Quad.Out', onComplete: () => img.destroy() });
        },
      });
    });
    if (!all.length) return;
    const mid = run.at(all[0]);
    const poops = all.filter((b) => b.kind === POOP).length;
    this.floating(mid.x, mid.y, poops ? `¡${all.length} Y UN SORETE MENOS!` : `¡${all.length}!`, all.length > 6 ? 0xffe14d : 0xffffff);
    for (let i = 0; i < 6; i++) {
      const leaf = this.thing('hoja', FIELD.minX + Math.random() * (FIELD.maxX - FIELD.minX), PELOTAS.top + run.sag, 13).setAngle(Math.random() * 360);
      this.tweens.add({ targets: leaf, y: FLOOR, x: leaf.x + (Math.random() - 0.5) * 80, angle: leaf.angle + 300, alpha: 0.2, duration: 1600 + Math.random() * 1200, onComplete: () => leaf.destroy() });
    }
  }
  private stain(x: number, y: number): void {
    const spot = this.thing('mancha', x, y, 6);
    this.tweens.add({ targets: spot, alpha: 0, delay: 1600, duration: 700, onComplete: () => spot.destroy() });
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, 0, y, text, { depth: DEPTH.effects, origin: 0.5, color });
    t.setX(Phaser.Math.Clamp(x, t.width / 2 + 6, GAME_WIDTH - t.width / 2 - 6));
    this.tweens.add({ targets: t, y: y - 24, alpha: 0, delay: 250, duration: 800, onComplete: () => t.destroy() });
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
    this.time.delayedCall(2000, () => {
      const detail = won ? `TIEMPO: ${Math.round(run.time)} S · PELOTAS: ${run.fallen} · SORETES: ${run.poops}` : `LLEGASTE AL ÁRBOL ${run.treeN + 1} DE ${TREES.length} · PELOTAS: ${run.fallen}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 120 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run, clock } = this;
    this.playing = this.state === 'ride';
    if (this.state !== 'paused') {
      this.shaking = Math.max(0, this.shaking - dt);
      this.throwing = Math.max(0, this.throwing - dt);
    }
    // La copa tiembla cuando le pegan y cuando está por llegar a la línea.
    const near = PELOTAS.limit - run.lowest;
    const nervous = this.playing && run.phase === 'play' && near < 22;
    const sway = (this.shaking > 0 ? 1.6 * Math.sin(clock * 60) * (this.shaking / 0.25) : 0) + (nervous ? 0.8 * Math.sin(clock * 34) : 0);
    this.crown.setPosition(GAME_WIDTH / 2 + sway, PELOTAS.top + run.sag - BRANCH);
    this.more.forEach((m, i) => m.setPosition(this.crown.x + (i ? 1 : -1) * (this.crown.displayWidth - 8), this.crown.y));
    for (const b of run.cells) {
      const { x, y } = run.at(b);
      this.views.get(b.id)?.setPosition(x + sway, y);
      this.marks.get(b.id)?.setPosition(x + sway + 6, y + 6);
    }
    this.drawAim(nervous, near);
    const { ball, pigeon } = run;
    this.flying.setVisible(!!ball);
    if (ball) this.flying.setFrame(KINDS[ball.kind]).setPosition(ball.x, ball.y).setAngle(clock * 500);
    this.bird.setVisible(!!pigeon);
    if (pigeon) this.bird.setPosition(pigeon.x, PELOTAS.pigeon.y + 4 * Math.sin(clock * 4)).setFlipX(pigeon.dir < 0).setFrame(`paloma${Math.floor(clock * 8) % 2}`);
    const going = run.phase === 'play' || run.phase === 'rest';
    this.nowBall.setFrame(KINDS[run.now]).setVisible(going && this.throwing <= 0);
    this.nextBall.setFrame(KINDS[run.next]).setVisible(going);
    this.me.setFrame(this.state === 'end' ? (run.phase === 'won' ? `gana${Math.floor(clock * 5) % 2}` : 'triste') : this.throwing > 0 ? 'tira' : 'apunta');
    this.coinText.setText(String(run.coins));
    this.treeText.setText(`ÁRBOL ${run.treeN + 1}/${TREES.length}`);
    this.leftText.setText(`QUEDAN ${run.left} PELOTAS`);
    this.timeText.setText(`TIEMPO ${Math.floor(run.time)}`);
  }

  /** Los puntitos por donde va a ir, el lugar donde queda y la línea que la copa no puede tocar. */
  private drawAim(nervous: boolean, near: number): void {
    const { run, lines, clock } = this;
    lines.clear();
    const y = PELOTAS.limit;
    const alarm = nervous && Math.sin(clock * 10) > 0;
    lines.fillStyle(alarm ? 0xff4a3a : 0xffffff, near < 60 ? 0.9 : 0.45);
    for (let x = FIELD.minX; x < FIELD.maxX; x += 12) lines.fillRect(x, y, 7, 1.6);
    if (this.state !== 'ride' || run.phase !== 'play') return;
    const { path, spot } = run.trace(run.angle);
    let skip = 22 + ((clock * 24) % 12);
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (; skip < len; skip += 12) lines.fillStyle(0x2a2030, 0.5).fillCircle(a.x + ((b.x - a.x) * skip) / len, a.y + ((b.y - a.y) * skip) / len + 0.8, 2.3).fillStyle(0xffffff, 0.95).fillCircle(a.x + ((b.x - a.x) * skip) / len, a.y + ((b.y - a.y) * skip) / len, 1.8);
      skip -= len;
    }
    if (!spot) return;
    const p = run.at(spot);
    lines.lineStyle(2, run.group(spot, run.now).length + 1 >= PELOTAS.match ? 0xffe14d : 0xffffff, 0.9).strokeCircle(p.x, p.y, BALL - 1.5);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): PelotasRun {
    return this.run;
  }
}
