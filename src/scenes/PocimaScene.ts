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
import { PocimaRun, type PocimaEvent } from '../pocima/PocimaRun';
import { APESTOSA, JUEGO } from '../pocima/pocimaTuning';
import { listo } from '../pocima/receta';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'jefa'] as const;
const FIELD = 'cocina';
const art = (name: (typeof SHEETS)[number] | typeof FIELD) => `pocima-${name}`;
const BARRIO = 'la-paternal';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0x8ae05a, 0xffd23f, 0xa86af0, 0xffffff, 0xff8a2a];
/** El chorro de cada pócima. */
const CHORRO = [0x8a5a30, 0xff6fa8, 0xffd23f, 0x3fb8ee, 0x6fd44e, 0xa86af0, 0xff8a2a];
/** Los dos estantes: a qué altura queda el medio de los frascos, y la distancia entre ellos. */
const ESTANTES = [91, 197];
const MEDIO = 240;
const PASO = 56;
/** El fondo del frasco, desde su medio, y el alto de una capa. */
const FONDO = 36.4;
const CAPA = 16;
/** Los botones del costado. */
const BOTON = { x: 446, deshacer: 126, gato: 174, r: 20 };

const T = {
  title: 'LA PÓCIMA DE LA BRUJA',
  how: 'VOLCÁ UN FRASCO EN OTRO HASTA QUE CADA PÓCIMA QUEDE SOLA.',
  keys: 'CLIC EN UN FRASCO, Y CLIC DONDE LO VOLCÁS\nO FLECHAS Y ESPACIO · DESHACER (E) · EL GATO TRAE UN FRASCO (Q)',
  touch: 'TOCÁ UN FRASCO, Y DESPUÉS DÓNDE LO VOLCÁS\nEL GATO TRAE UN FRASCO VACÍO POR MESADA',
  won: '¡CADA PÓCIMA EN SU FRASCO!',
  late: 'HIRVIÓ EL CALDERO',
};

type Img = Phaser.GameObjects.Image;
interface Vaso {
  c: Phaser.GameObjects.Container;
  capas: Img[];
  corcho: Img | null;
  x: number;
  y: number;
}

/**
 * El especial de La Paternal: ordenar las pócimas mezcladas (suelto, con
 * ?prueba=pocima, en desarrollo o con ?debug). La mecánica está en src/pocima;
 * acá sólo se dibuja, suena y se toca. Los frascos siempre se redibujan según
 * la mecánica: si se toca más rápido que la animación, la animación se saltea.
 */
export class PocimaScene extends EspecialScene {
  private run!: PocimaRun;
  private vasos: Vaso[] = [];
  private cursor!: Img;
  private boss!: Img;
  private cat!: Img;
  private undo!: Img;
  private chorro!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.BitmapText;
  private moveText!: Phaser.GameObjects.BitmapText;
  private timeText!: Phaser.GameObjects.BitmapText;
  private at = 0;
  private repeat = 0;
  private bubble = 0;
  private pending: number[] = [];
  private asked: 'undo' | 'cat' | null = null;
  private mood: { frame: 'bien' | 'uy'; time: number } = { frame: 'bien', time: 0 };

  constructor() {
    super(SCENES.POCIMA);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/pocima/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    if (!this.textures.exists(art(FIELD))) this.load.image(art(FIELD), url(FIELD));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(art(FIELD)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [...SHEETS, FIELD].map((n) => art(n as typeof FIELD))) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new PocimaRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { vasos: [], at: 0, repeat: 0, bubble: 0, pending: [], asked: null, mood: { frame: 'bien', time: 0 } });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art(FIELD))).setOrigin(0).setDepth(0);
    this.chorro = this.add.graphics().setDepth(3);
    this.cursor = this.thing('flecha').setDepth(7);
    this.boss = fitToTexture(this.add.image(38, 265, art('jefa'), 'mira')).setOrigin(36 / 82, 101 / 104).setDepth(6);
    this.createHud();
    this.armar();
    this.input.on('pointerdown', this.onTouch, this);
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const i = isTouchPrimary() ? -1 : this.under(p);
      if (i >= 0) this.at = i;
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
    const box = this.add.graphics().setDepth(DEPTH.overlay - 1);
    box.fillStyle(0x120c18, 0.62).fillRoundedRect(4, 4, 46, 18, 5).fillRoundedRect(150, 4, 180, 18, 5);
    box.fillCircle(BOTON.x, BOTON.deshacer, BOTON.r).fillCircle(BOTON.x, BOTON.gato, BOTON.r);
    fitToTexture(this.add.image(16, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.moveText = addText(this, 158, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.timeText = addText(this, 322, 13, '', { ...HUD, origin: [1, 0.5], color: 0x9fe0ff });
    this.undo = this.thing('deshacer', BOTON.x, BOTON.deshacer).setDepth(DEPTH.overlay);
    this.cat = this.thing('gato0', BOTON.x, BOTON.gato).setDepth(DEPTH.overlay);
    this.cat.setScale(this.cat.scale * 0.76);
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  /** El primer estante lleva la mitad de los frascos (o uno más). */
  private get arriba(): number {
    return Math.ceil(this.run.frascos.length / 2);
  }

  private place(i: number): { x: number; y: number } {
    const up = this.arriba;
    const [k, n, row] = i < up ? [i, up, 0] : [i - up, this.run.frascos.length - up, 1];
    return { x: MEDIO + (k - (n - 1) / 2) * PASO, y: ESTANTES[row] };
  }

  private armar(): void {
    for (const v of this.vasos) {
      this.tweens.killTweensOf([v.c, ...v.capas]);
      v.c.destroy();
    }
    this.vasos = this.run.frascos.map((_, i) => this.vaso(i));
    this.vasos.forEach((v, i) => {
      v.c.y = v.y - 26;
      v.c.setAlpha(0);
      this.tweens.add({ targets: v.c, y: v.y, alpha: 1, delay: i * 35, duration: 260, ease: 'Bounce.out' });
    });
    this.at = 0;
  }

  private vaso(i: number): Vaso {
    const { x, y } = this.place(i);
    const c = this.add.container(x, y, [this.thing('hueco', 0, 0).setAlpha(0.3), this.thing('vidrio')]).setDepth(2);
    const v: Vaso = { c, capas: [], corcho: null, x, y };
    this.llenar(v, i);
    return v;
  }

  /** Redibuja las capas de un frasco como están en la mecánica. */
  private llenar(v: Vaso, i: number): void {
    const f = this.run.frascos[i];
    this.tweens.killTweensOf(v.capas);
    v.capas.forEach((c) => c.destroy());
    v.capas = f.map((color, k) => {
      const img = this.thing(`capa${color}`, 0, FONDO - CAPA * (k + 0.5));
      v.c.addAt(img, k + 1);
      return img;
    });
    const tapado = listo(f, JUEGO.alto);
    if (!tapado && v.corcho) {
      this.tweens.killTweensOf(v.corcho);
      v.corcho.destroy();
      v.corcho = null;
    } else if (tapado && !v.corcho) {
      v.corcho = this.thing('corcho', 0, -43);
      v.c.add(v.corcho);
    }
  }

  /** Deja un frasco en su lugar, sin animación a medias. */
  private quieto(i: number): Vaso {
    const v = this.vasos[i];
    this.tweens.killTweensOf(v.c);
    v.c.setPosition(v.x, v.y).setAngle(0).setAlpha(1).setDepth(2);
    this.llenar(v, i);
    return v;
  }

  // ---------------------------------------------------------------- jugar

  /** El frasco que hay debajo del puntero (-1: ninguno). */
  private under(p: Phaser.Input.Pointer): number {
    const { x, y } = logicalPoint(p);
    return this.vasos.findIndex((v) => Math.abs(x - v.x) <= PASO / 2 && y >= v.y - 58 && y <= v.y + 47);
  }

  private onTouch(p: Phaser.Input.Pointer): void {
    if (this.state !== 'ride') return;
    const { x, y } = logicalPoint(p);
    const near = (cy: number) => Math.hypot(x - BOTON.x, y - cy) < BOTON.r + 4;
    if (near(BOTON.deshacer)) this.asked = 'undo';
    else if (near(BOTON.gato)) this.asked = 'cat';
    else {
      const i = this.under(p);
      if (i < 0) return;
      this.at = i;
      this.pending.push(i);
    }
  }

  protected advance(dt: number, press: boolean): void {
    const { run, controls } = this;
    for (const e of run.step(dt)) this.react(e);
    // Con el teclado, la flecha camina de a un frasco.
    const [mx, my] = [Math.round(controls.moveX), Math.round(controls.moveY)];
    if (!mx && !my) this.repeat = 0;
    else {
      const first = this.repeat === 0;
      this.repeat += dt;
      if (first || this.repeat > 0.3) {
        if (!first) this.repeat -= 0.13;
        const [n, up] = [run.frascos.length, this.arriba];
        if (mx) this.at = (this.at + mx + n) % n;
        else if (my > 0 && this.at < up) this.at = Math.min(n - 1, this.at + up);
        else if (my < 0 && this.at >= up) this.at -= up;
      }
    }
    if (press) this.pending.push(this.at);
    if (controls.consumeSpecial()) this.asked = 'undo';
    if (controls.consumeItem()) this.asked = 'cat';
    const todo = this.pending;
    this.pending = [];
    for (const i of todo) for (const e of run.tocar(i)) this.react(e);
    if (this.asked) {
      const list = this.asked === 'undo' ? run.deshacer() : run.gato();
      this.asked = null;
      for (const e of list) this.react(e);
    }
  }

  private react(e: PocimaEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'lift': {
        audio.play('click');
        const v = this.quieto(e.i);
        v.c.setDepth(4);
        this.tweens.add({ targets: v.c, y: v.y - 11, duration: 110, ease: 'Back.out' });
        break;
      }
      case 'drop': {
        const v = this.quieto(e.i);
        v.c.y = v.y - 11;
        this.tweens.add({ targets: v.c, y: v.y, duration: 110, ease: 'Quad.In' });
        break;
      }
      case 'no': {
        audio.play('squeak');
        const v = this.quieto(e.i);
        this.tweens.add({ targets: v.c, x: v.x + 3, duration: 45, yoyo: true, repeat: 2, onComplete: () => v.c.setX(v.x) });
        break;
      }
      case 'pour':
        this.pour(e);
        break;
      case 'cork': {
        const v = this.vasos[e.i];
        const cork = v.corcho;
        if (cork) {
          cork.setY(-80).setAlpha(0);
          this.tweens.add({ targets: cork, y: -43, alpha: 1, delay: 420, duration: 200, ease: 'Bounce.out' });
        }
        this.time.delayedCall(560, () => {
          audio.play('combo', e.i % 5);
          this.bubbles(v.x, v.y - 40, 5);
        });
        this.mood = { frame: 'bien', time: 1.4 };
        if (e.color === APESTOSA) this.floating(v.x, v.y - 56, '¡LA APESTOSA, BIEN TAPADA!', 0xffb08a);
        if (e.coin) {
          this.time.delayedCall(560, () => {
            audio.play('coin', run.coins % 8);
            const coin = fitToTexture(this.add.image(v.x, v.y - 40, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
            this.tweens.add({ targets: coin, x: 16, y: 13, delay: 120, duration: 600, ease: 'Quad.In', onComplete: () => coin.destroy() });
          });
        }
        break;
      }
      case 'undo':
        audio.play('sweep');
        this.chorro.clear();
        this.vasos.forEach((_, i) => this.quieto(i));
        break;
      case 'cat': {
        audio.play('meow');
        this.vasos.forEach((_, i) => this.quieto(i));
        // Se corren todos para hacerle lugar.
        this.vasos.forEach((v, i) => {
          Object.assign(v, this.place(i));
          this.tweens.add({ targets: v.c, x: v.x, y: v.y, duration: 260, ease: 'Sine.InOut' });
        });
        const nuevo = this.vaso(e.i);
        this.vasos.push(nuevo);
        nuevo.c.x = GAME_WIDTH + 40;
        this.tweens.add({ targets: nuevo.c, x: nuevo.x, duration: 650, ease: 'Quad.Out' });
        const michi = this.thing('gato0', GAME_WIDTH + 70, nuevo.y + 21).setDepth(5).setFlipX(true);
        const walk = this.time.addEvent({ delay: 90, loop: true, callback: () => michi.setFrame(michi.frame.name === 'gato0' ? 'gato1' : 'gato0') });
        this.tweens.chain({
          targets: michi,
          tweens: [
            { x: nuevo.x + 30, duration: 650, ease: 'Quad.Out', onComplete: () => michi.setFlipX(false) },
            { x: GAME_WIDTH + 60, delay: 350, duration: 700, ease: 'Quad.In' },
          ],
          onComplete: () => {
            walk.remove();
            michi.destroy();
          },
        });
        break;
      }
      case 'stuck':
        audio.play('warning');
        this.mood = { frame: 'uy', time: 2 };
        this.floating(MEDIO, 146, run.gatos > 0 ? '¡NO HAY SALIDA! DESHACÉ, O LLAMÁ AL GATO' : '¡NO HAY SALIDA! DESHACÉ ALGUNAS', 0xffb08a);
        break;
      case 'table':
        this.time.delayedCall(600, () => {
          audio.play('missionDone');
          this.confetti(14);
          for (const v of this.vasos) if (v.corcho) this.tweens.add({ targets: v.c, y: v.y - 9, delay: (v.x + v.y) % 200, duration: 170, yoyo: true, repeat: 1, ease: 'Quad.Out' });
          if (run.phase !== 'won') this.shout('¡QUÉ ORDEN! AHORA, LA OTRA MESADA', 0x6fe07a, 1.8);
        });
        this.mood = { frame: 'bien', time: 3 };
        break;
      case 'start':
        this.armar();
        this.shout(`MESADA ${run.mesada + 1}: ${JUEGO.mesadas[run.mesada].name}`, 0xffe14d, 2);
        break;
      case 'hurry':
        audio.play('scared');
        this.shout('¡ESTÁ POR HERVIR EL CALDERO!', 0xff8a6a, 2);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  /** Lleva un frasco al lado del otro, lo inclina, y las capas pasan. */
  private pour({ from, to, n, color }: Extract<PocimaEvent, { type: 'pour' }>): void {
    const b = this.quieto(to);
    const a = this.vasos[from];
    this.tweens.killTweensOf(a.c);
    // La mecánica ya volcó: por un momento, el de arriba todavía tiene sus capas y el de abajo, no.
    this.llenar(a, from);
    const salen = Array.from({ length: n }, (_, k) => {
      const img = this.thing(`capa${color}`, 0, FONDO - CAPA * (a.capas.length + k + 0.5));
      a.c.addAt(img, 1);
      return img;
    });
    a.capas.push(...salen);
    const suben = b.capas.slice(-n);
    suben.forEach((c) => c.setVisible(false));
    const lado = a.x === b.x ? (b.x > MEDIO ? 1 : -1) : Math.sign(a.x - b.x);
    a.c.setDepth(6);
    this.tweens.chain({
      targets: a.c,
      tweens: [
        { x: b.x + lado * 46, y: b.y - 40, angle: -lado * 72, duration: 170, ease: 'Sine.Out', onComplete: () => this.pasar(a, b, salen, suben, color, lado) },
        { x: a.x, y: a.y, angle: 0, delay: 80 + n * 80, duration: 190, ease: 'Sine.InOut', onComplete: () => a.c.setDepth(2) },
      ],
    });
  }

  private pasar(a: Vaso, b: Vaso, salen: Img[], suben: Img[], color: number, lado: number): void {
    audio.play('water');
    const ms = 60 + salen.length * 80;
    this.tweens.add({ targets: salen, alpha: 0, duration: ms });
    suben.forEach((img, k) => {
      if (!img.active) return;
      const [size, y] = [img.scaleY, img.y];
      img.setVisible(true).setScale(img.scaleX, 0);
      img.y = y + CAPA / 2;
      this.tweens.add({ targets: img, scaleY: size, y, delay: (k * ms) / suben.length, duration: ms / suben.length });
    });
    const [x, top, bottom] = [b.x + lado * 3, b.y - 52, suben.length ? b.y + suben[0].y : b.y];
    this.chorro.clear().fillStyle(CHORRO[color], 1).fillRoundedRect(x - 2.2, top, 4.4, bottom - top, 2).fillCircle(x + lado * 1.5, top, 3.4);
    this.time.delayedCall(ms, () => a.c.active && this.chorro.clear());
  }

  private bubbles(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const b = this.thing('burbuja', x + (Math.random() - 0.5) * 22, y).setDepth(6);
      b.setScale(b.scale * (0.5 + Math.random() * 0.7));
      this.tweens.add({ targets: b, y: y - 22 - Math.random() * 26, x: b.x + (Math.random() - 0.5) * 16, alpha: 0, duration: 600 + Math.random() * 500, onComplete: () => b.destroy() });
    }
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, Phaser.Math.Clamp(x, 100, GAME_WIDTH - 100), Math.max(36, y), text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 14, alpha: 0, delay: 700, duration: 650, onComplete: () => t.destroy() });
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
    this.time.delayedCall(won ? 700 : 0, () => audio.play(won ? 'victory' : 'gameOver'));
    if (won) this.confetti(40);
    else {
      this.vasos.forEach((_, i) => this.quieto(i));
      this.chorro.clear();
      for (let k = 0; k < 6; k++) this.time.delayedCall(k * 160, () => this.bubbles(446, 218, 6));
    }
    this.time.delayedCall(won ? 2200 : 1800, () => {
      const detail = `VOLCADAS: ${run.hechas} · LA RECETA PEDÍA: ${run.receta} · TIEMPO: ${Math.round(run.time)} S`;
      this.showResult({ title: won ? T.won : T.late, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 140 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run, clock } = this;
    const over = this.state === 'end';
    this.mood.time = Math.max(0, this.mood.time - dt);
    const v = this.vasos[this.at];
    const lifted = run.mano === this.at ? 11 : 0;
    this.cursor.setVisible(run.phase === 'play' && !over && this.state !== 'intro' && !isTouchPrimary()).setPosition(v.x, v.y - 55 - lifted + Math.sin(clock * 7) * 1.6);
    this.undo.setAlpha(run.puedeDeshacer && !over ? 1 : 0.3);
    this.cat.setAlpha(run.gatos > 0 && !over ? 1 : 0.25).setY(BOTON.gato + (run.gatos > 0 ? Math.sin(clock * 3) * 1.2 : 0));
    this.boss.setFrame(over ? (run.phase === 'won' ? `gana${Math.floor(clock * 5) % 2}` : 'triste') : this.mood.time > 0 ? this.mood.frame : 'mira');
    // El caldero burbujea cada vez más.
    this.bubble -= dt;
    if (this.bubble <= 0 && !over) {
      const k = run.left / JUEGO.mesadas[run.mesada].time;
      this.bubble = 0.12 + k * 0.7;
      this.bubbles(446, 220, 1);
    }
    this.coinText.setText(String(run.coins));
    this.moveText.setText(`VOLCADAS: ${run.hechas}`);
    const left = Math.ceil(run.left);
    this.timeText.setText(`${left} S`).setTint(left <= 15 ? 0xff8a6a : 0x9fe0ff);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): PocimaRun {
    return this.run;
  }
}
