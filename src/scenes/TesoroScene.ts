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
import { TesoroRun, type TesoroEvent } from '../tesoro/TesoroRun';
import { JUEGO } from '../tesoro/tesoroTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'jefa'] as const;
const FIELD = 'baldio';
const art = (name: (typeof SHEETS)[number] | typeof FIELD) => `tesoro-${name}`;
const BARRIO = 'villa-ortuzar';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xe8432f, 0xffd23f, 0x3f8fc0, 0xffffff, 0x4fae6a];
/** El lado de una casilla, y el centro del terreno en la pantalla. */
const LADO = 28;
const CENTRO = { x: 256, y: 146 };
/** Los botones del costado. */
const BOTON = { x: 456, bandera: 118, loro: 170, r: 19 };
const NUMEROS = [0xffffff, 0x7ad8ff, 0x8af08a, 0xff9a8a, 0xe0a8ff, 0xffd23f, 0x7af0d8, 0xffffff, 0xffb0d0];

const T = {
  title: 'EL TESORO DEL BALDÍO',
  how: 'DESTAPÁ TODO MENOS LOS SORETES. EL NÚMERO DICE CUÁNTOS TOCA.',
  keys: 'CLIC: CAVAR · CLIC DERECHO: BANDERITA\nO FLECHAS, ESPACIO Y E · EL LORO SOPLA UNA VEZ POR TERRENO (Q)',
  touch: 'TOCÁ PARA CAVAR · BOTÓN DE LA BANDERITA: MARCAR\nEL LORO SOPLA UNA VEZ POR TERRENO',
  won: '¡ENCONTRASTE EL TESORO!',
  dirty: 'LA PALA PIDIÓ LA BAJA',
  late: 'SUBIÓ LA MAREA',
};

type Img = Phaser.GameObjects.Image;
interface Celda {
  img: Img;
  flag: Img | null;
  /** Está destapada, pero todavía no se ve: el pozo se abre de a poco. */
  shown: boolean;
}

/**
 * El especial de Villa Ortúzar: el tesoro enterrado entre soretes (suelto, con
 * ?prueba=tesoro, en desarrollo o con ?debug). La mecánica está en src/tesoro;
 * acá sólo se dibuja, suena y se toca.
 */
export class TesoroScene extends EspecialScene {
  private run!: TesoroRun;
  private celdas: Celda[] = [];
  private board!: Phaser.GameObjects.Container;
  private cursor!: Img;
  private boss!: Img;
  private parrot!: Img;
  private flagButton!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.BitmapText;
  private poopText!: Phaser.GameObjects.BitmapText;
  private hitText!: Phaser.GameObjects.BitmapText;
  private timeText!: Phaser.GameObjects.BitmapText;
  private at = 0;
  private repeat = 0;
  /** Con la banderita elegida, tocar marca en vez de cavar. */
  private flagging = false;
  private pending: { i: number; flag: boolean }[] = [];
  private askParrot = false;
  private mood: { frame: 'bien' | 'uy'; time: number } = { frame: 'bien', time: 0 };

  constructor() {
    super(SCENES.TESORO);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/tesoro/${name}@${scale}.${ext}`;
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
    this.run = new TesoroRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { celdas: [], repeat: 0, flagging: false, pending: [], askParrot: false, mood: { frame: 'bien', time: 0 } });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art(FIELD))).setOrigin(0).setDepth(0);
    this.board = this.add.container(0, 0).setDepth(2);
    this.cursor = this.thing('cursor').setDepth(4);
    this.boss = fitToTexture(this.add.image(44, 258, art('jefa'), 'mira')).setOrigin(28 / 60, 71 / 74).setDepth(6);
    this.createHud();
    this.armar();
    this.input.mouse?.disableContextMenu();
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
    box.fillStyle(0x120c18, 0.62).fillRoundedRect(4, 4, 46, 18, 5).fillRoundedRect(54, 4, 56, 18, 5).fillRoundedRect(196, 4, 120, 18, 5);
    fitToTexture(this.add.image(16, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    const shovel = this.thing('pala', 66, 13).setDepth(DEPTH.overlay);
    shovel.setScale(shovel.scale * 0.6);
    this.hitText = addText(this, 78, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffb08a });
    const poop = this.thing('sorete', 210, 13).setDepth(DEPTH.overlay);
    poop.setScale(poop.scale * 0.72);
    this.poopText = addText(this, 222, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.timeText = addText(this, 310, 13, '', { ...HUD, origin: [1, 0.5], color: 0x9fe0ff });
    // La banderita y el loro.
    this.flagButton = this.add.graphics().setDepth(DEPTH.overlay - 1);
    this.add.graphics().setDepth(DEPTH.overlay - 1).fillStyle(0x120c18, 0.62).fillCircle(BOTON.x, BOTON.loro, BOTON.r);
    this.thing('bandera', BOTON.x, BOTON.bandera).setDepth(DEPTH.overlay);
    this.parrot = this.thing('loro0', BOTON.x, BOTON.loro).setDepth(DEPTH.overlay);
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  private place(i: number): { x: number; y: number } {
    const { cols, rows } = this.run;
    return { x: CENTRO.x + ((i % cols) - (cols - 1) / 2) * LADO, y: CENTRO.y + (Math.floor(i / cols) - (rows - 1) / 2) * LADO };
  }

  private armar(): void {
    const { run } = this;
    this.tweens.killTweensOf(this.board.list);
    this.board.removeAll(true);
    this.celdas = run.casillas.map((c, i) => {
      const { x, y } = this.place(i);
      const img = this.thing(`tapa${(i * 7 + Math.floor(i / run.cols) * 3) % 3}`, x, y);
      this.board.add(img);
      const celda: Celda = { img, flag: null, shown: false };
      if (c.abierta) this.open(celda, i);
      return celda;
    });
    this.at = Math.floor(run.rows / 2) * run.cols + Math.floor(run.cols / 2);
  }

  /** Destapa una casilla: la tierra, y su número. */
  private open(celda: Celda, i: number): void {
    if (celda.shown) return;
    celda.shown = true;
    celda.flag?.destroy();
    celda.flag = null;
    const { x, y } = this.place(i);
    const c = this.run.casillas[i];
    celda.img.setFrame(`pozo${i % 2}`);
    if (c.sorete) this.board.add(this.thing('sorete', x, y));
    else if (c.n) this.board.add(addText(this, x, y, String(c.n), { origin: 0.5, scale: 2, color: NUMEROS[c.n] }));
  }

  // ---------------------------------------------------------------- jugar

  /** La casilla que hay debajo del puntero (-1: ninguna). */
  private under(p: Phaser.Input.Pointer): number {
    const { cols, rows } = this.run;
    const { x, y } = logicalPoint(p);
    const [a, b] = [Math.floor((x - CENTRO.x) / LADO + cols / 2), Math.floor((y - CENTRO.y) / LADO + rows / 2)];
    return a >= 0 && b >= 0 && a < cols && b < rows ? b * cols + a : -1;
  }

  private onTouch(p: Phaser.Input.Pointer): void {
    if (this.state !== 'ride') return;
    const { x, y } = logicalPoint(p);
    const near = (cy: number) => Math.hypot(x - BOTON.x, y - cy) < BOTON.r + 4;
    if (near(BOTON.bandera)) {
      this.flagging = !this.flagging;
      audio.play('click');
      return;
    }
    if (near(BOTON.loro)) {
      this.askParrot = true;
      return;
    }
    const i = this.under(p);
    if (i < 0) return;
    this.at = i;
    this.pending.push({ i, flag: this.flagging || p.rightButtonDown() });
  }

  protected advance(dt: number, press: boolean): void {
    const { run, controls } = this;
    for (const e of run.step(dt)) this.react(e);
    // Con el teclado, el cursor camina de a una casilla.
    const [mx, my] = [Math.round(controls.moveX), Math.round(controls.moveY)];
    if (!mx && !my) this.repeat = 0;
    else {
      const first = this.repeat === 0;
      this.repeat += dt;
      if (first || this.repeat > 0.3) {
        if (!first) this.repeat -= 0.11;
        const { cols, rows } = run;
        const x = Phaser.Math.Clamp((this.at % cols) + mx, 0, cols - 1);
        const y = Phaser.Math.Clamp(Math.floor(this.at / cols) + my, 0, rows - 1);
        this.at = y * cols + x;
      }
    }
    if (press) this.pending.push({ i: this.at, flag: this.flagging });
    if (controls.consumeSpecial()) this.pending.push({ i: this.at, flag: true });
    if (controls.consumeItem()) this.askParrot = true;
    const todo = this.pending;
    this.pending = [];
    for (const { i, flag } of todo) for (const e of flag ? run.marcar(i) : run.cavar(i)) this.react(e);
    if (this.askParrot) {
      this.askParrot = false;
      for (const e of run.soplar()) this.react(e);
    }
  }

  private react(e: TesoroEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'clean': {
        if (!e.lejos) audio.play('sweep');
        const celda = this.celdas[e.i];
        this.time.delayedCall(e.lejos * 45, () => {
          if (!celda.img.active) return;
          this.open(celda, e.i);
          this.dust(e.i);
        });
        break;
      }
      case 'coin': {
        audio.play('coin', run.coins % 8);
        const { x, y } = this.place(e.i);
        const coin = fitToTexture(this.add.image(x, y, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
        this.tweens.add({ targets: coin, x: 16, y: 13, delay: 150, duration: 600, ease: 'Quad.In', onComplete: () => coin.destroy() });
        break;
      }
      case 'poop': {
        audio.play('splat');
        audio.play('lifeLost');
        this.cameras.main.shake(180, 0.006);
        this.open(this.celdas[e.i], e.i);
        this.mood = { frame: 'uy', time: 1.4 };
        const { x, y } = this.place(e.i);
        this.floating(x, y - 12, '¡PUAJ! ESE NO ERA EL TESORO', 0xffb08a);
        break;
      }
      case 'flag': {
        audio.play('click');
        const celda = this.celdas[e.i];
        celda.flag?.destroy();
        celda.flag = null;
        if (!e.on) break;
        const { x, y } = this.place(e.i);
        celda.flag = this.thing('bandera', x, y - 2);
        this.board.add(celda.flag);
        break;
      }
      case 'parrot': {
        audio.play('chirp');
        const celda = this.celdas[e.i];
        celda.flag?.destroy();
        celda.flag = null;
        this.at = e.i;
        const { x, y } = this.place(e.i);
        const bird = this.thing('loro0', BOTON.x, BOTON.loro).setDepth(DEPTH.overlay);
        const flap = this.time.addEvent({ delay: 90, loop: true, callback: () => bird.setFrame(bird.frame.name === 'loro0' ? 'loro1' : 'loro0') });
        this.tweens.chain({
          targets: bird,
          tweens: [
            { x: x + 16, y: y - 16, duration: 550, ease: 'Sine.InOut', onComplete: () => this.floating(x, y - 26, '¡ACÁ NO HAY NADA FEO! ¡CRUAC!', 0x8af08a) },
            { x: -30, y: 40, delay: 900, duration: 700, ease: 'Sine.In' },
          ],
          onComplete: () => {
            flap.remove();
            bird.destroy();
          },
        });
        break;
      }
      case 'chest': {
        audio.play('missionDone');
        this.mood = { frame: 'bien', time: 3 };
        this.confetti(14);
        const chest = this.thing('cofre0', CENTRO.x, CENTRO.y + 20).setDepth(5);
        const size = chest.scale * 1.5;
        chest.setScale(0);
        this.tweens.add({ targets: chest, scale: size, y: CENTRO.y, duration: 450, ease: 'Back.out', onComplete: () => chest.setFrame('cofre1') });
        this.time.delayedCall(JUEGO.rest * 1000 - 100, () => run.phase !== 'won' && chest.destroy());
        if (run.phase !== 'won') this.shout('¡UN COFRE! ADENTRO HAY OTRO MAPA', 0x6fe07a, 2);
        break;
      }
      case 'start':
        this.armar();
        this.shout(`TERRENO ${run.terreno + 1}: ${JUEGO.terrenos[run.terreno].name}`, 0xffe14d, 2);
        break;
      case 'hurry':
        audio.play('scared');
        this.shout('¡QUEDAN 15 SEGUNDOS!', 0xff8a6a, 2);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private dust(i: number): void {
    const { x, y } = this.place(i);
    const p = this.thing('polvo', x, y).setDepth(3);
    const size = p.scale;
    p.setScale(size * 0.6);
    this.tweens.add({ targets: p, scale: size * 1.3, y: y - 6, alpha: 0, duration: 340, onComplete: () => p.destroy() });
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
    audio.play(won ? 'victory' : 'gameOver');
    if (won) this.confetti(40);
    // Al perder se ve dónde estaban los que faltaban.
    else run.casillas.forEach((c, i) => c.sorete && !c.abierta && this.time.delayedCall(200 + (i % 12) * 60, () => this.open(this.celdas[i], i)));
    this.time.delayedCall(won ? 2000 : 2400, () => {
      const detail = `CASILLAS LIMPIAS: ${run.limpias} · SORETES: ${run.pisados} · TIEMPO: ${Math.round(run.time)} S`;
      this.showResult({ title: won ? T.won : run.left > 0 ? T.dirty : T.late, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 140 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run, clock } = this;
    const over = this.state === 'end';
    this.mood.time = Math.max(0, this.mood.time - dt);
    const { x, y } = this.place(this.at);
    this.cursor.setVisible(run.phase === 'play' && !over && this.state !== 'intro').setPosition(x, y).setAlpha(0.8 + 0.2 * Math.sin(clock * 8));
    this.flagButton.clear().fillStyle(this.flagging ? 0xe8432f : 0x120c18, this.flagging ? 0.9 : 0.62).fillCircle(BOTON.x, BOTON.bandera, BOTON.r);
    if (this.flagging) this.flagButton.lineStyle(2, 0xffe14d, 1).strokeCircle(BOTON.x, BOTON.bandera, BOTON.r);
    this.parrot.setAlpha(run.loro > 0 && !over ? 1 : 0.25).setY(BOTON.loro + (run.loro > 0 ? Math.sin(clock * 3) * 1.2 : 0));
    this.boss.setFrame(over ? (run.phase === 'won' ? `gana${Math.floor(clock * 5) % 2}` : 'triste') : this.mood.time > 0 ? this.mood.frame : 'mira');
    this.coinText.setText(String(run.coins));
    this.hitText.setText(`${run.pisados}/${JUEGO.aguante}`);
    // Los que quedan por marcar.
    this.poopText.setText(String(run.casillas.filter((c) => c.sorete).length - run.casillas.filter((c) => c.bandera || (c.sorete && c.abierta)).length));
    const left = Math.ceil(run.left);
    this.timeText.setText(`${left} S`).setTint(left <= 15 ? 0xff8a6a : 0x9fe0ff);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): TesoroRun {
    return this.run;
  }
}
