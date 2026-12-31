import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { CastilloRun, cae, vuela, type CastilloEvent, type Quien } from '../castillo/CastilloRun';
import { JUEGO } from '../castillo/castilloTuning';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture, logicalPoint } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'tropa', 'jefa', 'vecina'] as const;
const FIELD = 'campo';
const art = (name: (typeof SHEETS)[number] | typeof FIELD) => `castillo-${name}`;
const BARRIO = 'chacarita';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xe8432f, 0xffd23f, 0x3f7fd0, 0xffffff, 0x4fae6a];
/** La catapulta (donde gira el brazo), la dragona en su torre, la caballera y la puerta. */
const EJE = { x: 100, y: 107 };
const DRAGONA = { x: 24, y: 102, r: 34 };
const JEFA = { x: 52, y: 131 };
const PUERTA = { x: 82, y: 237 };
/** Dónde se apoya cada uno en su dibujo. */
const PIES: Record<Quien['tipo'], [number, number]> = {
  soldado: [25 / 44, 41 / 44],
  corredor: [21 / 40, 33 / 36],
  paraguas: [31 / 56, 57 / 60],
  // Al del globo se le pega donde está él, colgado abajo.
  globo: [24 / 48, 34 / 76],
  general: [48 / 84, 80 / 84],
  vecina: [28 / 60, 79 / 82],
};
/** Los ángulos del brazo: suelto, cargado del todo y recién tirado. */
const BRAZO = { suelto: 6, cargado: -34, tiro: 96 };

const T = {
  title: 'LA DEFENSA DEL CASTILLO',
  how: 'QUE LOS SORETES NO LLEGUEN A LA PUERTA. ¡Y NO MOJES A LAS VECINAS!',
  keys: 'MANTENÉ EL CLIC O ESPACIO PARA CARGAR Y SOLTÁ PARA TIRAR\nLA DRAGONA AYUDA UNA VEZ POR OLEADA (Q, O CLIC EN ELLA)',
  touch: 'MANTENÉ EL DEDO PARA CARGAR Y SOLTÁ PARA TIRAR\nTOCÁ A LA DRAGONA: AYUDA UNA VEZ POR OLEADA',
  won: '¡EL CASTILLO ESTÁ A SALVO!',
  lost: 'TIRARON LA PUERTA ABAJO',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Chacarita: la catapulta de pompas contra el ejército de
 * soretes (suelto, con ?prueba=castillo, en desarrollo o con ?debug). La
 * mecánica está en src/castillo; acá sólo se dibuja, suena y se toca.
 */
export class CastilloScene extends EspecialScene {
  private run!: CastilloRun;
  private tropa = new Map<number, Img>();
  private pompas = new Map<number, Img>();
  private mark!: Img;
  private dots!: Phaser.GameObjects.Graphics;
  private arm!: Img;
  private load1!: Img;
  private door!: Img;
  private boss!: Img;
  private dragon!: Img;
  private hint!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private doorText!: Phaser.GameObjects.BitmapText;
  private leftText!: Phaser.GameObjects.BitmapText;
  private wetText!: Phaser.GameObjects.BitmapText;
  /** Los dedos (o el mouse) que no cargan: los que tocaron a la dragona, la pausa o un botón. */
  private readonly ignored = new Set<number>();
  private askDragon = false;
  private blowing = 0;
  private swing = 0;
  private mood: { frame: 'bien' | 'uy'; time: number } = { frame: 'bien', time: 0 };

  constructor() {
    super(SCENES.CASTILLO);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/castillo/${name}@${scale}.${ext}`;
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
    this.run = new CastilloRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { askDragon: false, blowing: 0, swing: 0, mood: { frame: 'bien', time: 0 } });
    this.tropa.clear();
    this.pompas.clear();
    this.ignored.clear();
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art(FIELD))).setOrigin(0).setDepth(0);
    this.door = this.thing('puerta0', PUERTA.x, PUERTA.y).setOrigin(0.5, 53 / 54).setDepth(1);
    this.dragon = this.thing('dragona0', DRAGONA.x, DRAGONA.y).setOrigin(0.5, 54 / 56).setDepth(3);
    this.boss = fitToTexture(this.add.image(JEFA.x, JEFA.y, art('jefa'), 'mira')).setOrigin(26 / 56, 61 / 64).setDepth(3);
    this.arm = this.thing('brazo', EJE.x, EJE.y).setOrigin(46 / 56, 14.6 / 20).setDepth(4);
    this.load1 = this.thing('pompa').setDepth(4.1);
    this.load1.setScale(this.load1.scale * 0.75);
    this.thing('armazon', EJE.x - 5, EJE.y + 26).setOrigin(25 / 52, 1).setDepth(5);
    this.mark = this.thing('marca').setDepth(2);
    this.dots = this.add.graphics().setDepth(DEPTH.effects - 1);
    this.createHud();
    this.input.on('pointerdown', this.onTouch, this);
    this.showIntro({ ...T, y: 128 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private createHud(): void {
    const box = this.add.graphics().setDepth(DEPTH.overlay - 1);
    box.fillStyle(0x120c18, 0.62).fillRoundedRect(4, 4, 46, 18, 5).fillRoundedRect(54, 4, 50, 18, 5).fillRoundedRect(108, 4, 50, 18, 5).fillRoundedRect(196, 4, 112, 18, 5);
    fitToTexture(this.add.image(16, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    const small = (img: Img, k: number) => img.setScale(img.scale * k).setDepth(DEPTH.overlay);
    small(this.thing('corazon', 67, 13), 0.8);
    this.doorText = addText(this, 80, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffb0a0 });
    small(this.thing('pompa', 121, 13), 0.6);
    this.wetText = addText(this, 133, 13, '', { ...HUD, origin: [0, 0.5], color: 0x9fe0ff });
    this.leftText = addText(this, 252, 13, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.hint = addText(this, DRAGONA.x + 4, 38, 'Q', { ...HUD, origin: 0.5, color: 0xffe14d });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  private onTouch(p: Phaser.Input.Pointer): void {
    if (this.state !== 'ride') return;
    const { x, y } = logicalPoint(p);
    const dragon = Math.hypot(x - DRAGONA.x, y - (DRAGONA.y - 26)) < DRAGONA.r;
    if (dragon) this.askDragon = true;
    // Arriba están los carteles y la pausa.
    if (dragon || y < 28) this.ignored.add(p.id);
  }

  protected override onPause(paused: boolean): void {
    // El toque para seguir jugando no es un tiro.
    if (!paused) for (const p of this.input.manager.pointers) if (p.isDown) this.ignored.add(p.id);
  }

  private holding(): boolean {
    let hold = this.controls.keys.isHeld('jump');
    for (const p of this.input.manager.pointers) {
      if (!p.isDown) this.ignored.delete(p.id);
      else if (!this.ignored.has(p.id)) hold = true;
    }
    return hold;
  }

  protected advance(dt: number): void {
    const { run, controls } = this;
    if (controls.consumeItem() || controls.consumeSpecial()) this.askDragon = true;
    if (this.askDragon) {
      this.askDragon = false;
      for (const e of run.soplar()) this.react(e);
    }
    for (const e of run.step(dt, this.holding())) this.react(e);
  }

  private react(e: CastilloEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'shot':
        audio.play('jump');
        this.swing = 1;
        break;
      case 'splash':
        audio.play('splash');
        this.foam(e.x, e.y, e.y < JUEGO.piso - 4 ? 0.6 : 1);
        if (e.n > 1) this.floating(e.x, e.y - 40, `¡${e.n} DE UN SAQUE!`, 0xffe14d);
        break;
      case 'gone': {
        audio.play(e.tipo === 'general' ? 'missionDone' : 'squeak');
        this.pop(e.x, e.y);
        if (e.tipo === 'general') {
          this.mood = { frame: 'bien', time: 2.5 };
          this.shout('¡CAYÓ EL GENERAL!', 0x6fe07a, 2);
        }
        if (e.coin) {
          audio.play('coin', run.coins % 8);
          const coin = fitToTexture(this.add.image(e.x, e.y - 14, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
          this.tweens.add({ targets: coin, x: 16, y: 13, delay: 150, duration: 650, ease: 'Quad.In', onComplete: () => coin.destroy() });
        }
        break;
      }
      case 'hurt':
        audio.play('dodge');
        if (e.tipo === 'general') this.floating(e.x, JUEGO.piso - 74, '¡MIS BIGOTES!', 0xffb08a);
        break;
      case 'wet':
        audio.play('bleh');
        this.mood = { frame: 'uy', time: 1.6 };
        this.floating(e.x, JUEGO.piso - 74, '¡EH, QUE VENGO DE LA PELUQUERÍA!', 0xff9a8a);
        break;
      case 'home':
        audio.play('bonus');
        this.floating(PUERTA.x + 30, 172, '¡LLEGÓ A CASA!', 0x8af08a);
        break;
      case 'door': {
        audio.play('plate');
        audio.play('lifeLost');
        this.cameras.main.shake(180, 0.004 * e.golpe + 0.002);
        this.mood = { frame: 'uy', time: 1.6 };
        this.splinters(5 + e.golpe * 2);
        break;
      }
      case 'dragon':
        audio.play('growl');
        this.blowing = 1.1;
        this.breath();
        break;
      case 'general':
        audio.play('warning');
        this.shout('¡AHÍ VIENE EL GENERAL!', 0xff8a6a, 2);
        break;
      case 'rest':
        audio.play('checkpoint');
        this.mood = { frame: 'bien', time: 2.4 };
        this.confetti(12);
        this.shout('¡OLEADA SUPERADA!', 0x6fe07a, 2);
        break;
      case 'start':
        this.shout(`OLEADA ${run.oleada + 1}: ${JUEGO.oleadas[run.oleada].name}`, 0xffe14d, 2);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  // ---------------------------------------------------------------- efectos

  private foam(x: number, y: number, k: number): void {
    const f = this.thing('espuma', x, y + 6).setOrigin(0.5, 34 / 36).setDepth(6);
    const size = f.scale * k;
    f.setScale(size * 0.3);
    this.tweens.chain({ targets: f, tweens: [{ scale: size, duration: 130, ease: 'Back.out' }, { alpha: 0, scaleX: size * 1.15, delay: 260, duration: 420 }], onComplete: () => f.destroy() });
    for (let i = 0; i < 6; i++) this.bubble(x + (i - 2.5) * 10 * k, y - 8);
  }

  private bubble(x: number, y: number, delay = 0): void {
    const b = this.thing('chica', x, y).setDepth(7);
    const size = b.scale * (0.6 + Math.random() * 0.7);
    b.setScale(size);
    this.tweens.add({ targets: b, x: x + (Math.random() - 0.5) * 40, y: y - 24 - Math.random() * 36, alpha: 0, delay, duration: 700 + Math.random() * 400, ease: 'Sine.Out', onComplete: () => b.destroy() });
  }

  /** Quedó limpito: un par de pompas y un brillo. */
  private pop(x: number, y: number): void {
    const s = this.thing('star', x, y - 12).setDepth(7);
    const size = s.scale;
    s.setScale(0);
    this.tweens.add({ targets: s, scale: size * 1.8, y: y - 34, angle: 140, alpha: { from: 1, to: 0 }, duration: 620, onComplete: () => s.destroy() });
  }

  private splinters(n: number): void {
    for (let i = 0; i < n; i++) {
      const p = this.thing('astilla', PUERTA.x + 10, 210).setDepth(7);
      this.tweens.add({ targets: p, x: p.x + 14 + Math.random() * 50, y: { value: 238, ease: 'Bounce.out' }, angle: Math.random() * 500, duration: 500 + Math.random() * 300, onComplete: () => this.tweens.add({ targets: p, alpha: 0, duration: 300, onComplete: () => p.destroy() }) });
    }
  }

  /** El soplido de la dragona: una lluvia de pompas hasta donde llega. */
  private breath(): void {
    for (let i = 0; i < 34; i++) {
      const b = this.thing(i % 3 ? 'pompa' : 'chica', DRAGONA.x + 26, DRAGONA.y - 32).setDepth(7);
      const size = b.scale * (0.6 + Math.random() * 0.7);
      b.setScale(size * 0.3);
      const x = 116 + Math.random() * (JUEGO.dragona.hasta - 116);
      this.tweens.add({ targets: b, x, y: 130 + Math.random() * 100, scale: size, delay: i * 14, duration: 420, ease: 'Quad.Out', onComplete: () => this.tweens.add({ targets: b, y: b.y - 30, alpha: 0, duration: 450, onComplete: () => b.destroy() }) });
    }
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, 0, Math.max(36, y), text, { depth: DEPTH.effects, origin: 0.5, color });
    t.setX(Phaser.Math.Clamp(x, t.width / 2 + 6, GAME_WIDTH - t.width / 2 - 6));
    this.tweens.add({ targets: t, y: t.y - 14, alpha: 0, delay: 800, duration: 600, onComplete: () => t.destroy() });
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
    this.time.delayedCall(won ? 1600 : 1800, () => {
      const detail = `SORETES LIMPIOS: ${run.limpios} · PUERTA: ${run.puerta}/${JUEGO.aguante} · VECINAS MOJADAS: ${run.mojadas}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 128 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  /** Los que marchan: uno por uno, con su paso. */
  private drawTroop(): void {
    const { run, clock } = this;
    const over = this.state === 'end';
    const alive = new Set<number>();
    for (const q of run.quienes) {
      alive.add(q.id);
      let img = this.tropa.get(q.id);
      const lane = (q.id * 5) % 7;
      if (!img) {
        const own = q.tipo === 'vecina';
        img = fitToTexture(this.add.image(0, 0, art(own ? 'vecina' : 'tropa'), own ? 'va0' : `${q.tipo}0`)).setOrigin(own ? 1 - PIES.vecina[0] : PIES[q.tipo][0], PIES[q.tipo][1]).setFlipX(own);
        // Los de más abajo van adelante; quienes vuelan, por encima de todos.
        img.setDepth(5.2 + lane * 0.05 + (q.alto ? 0.5 : 0));
        this.tropa.set(q.id, img);
      }
      const step = clock * q.v * 0.14 + q.id;
      const two = Math.floor(step * 2) % 2;
      let frame = `${q.tipo}${two}`;
      if (q.tipo === 'vecina') frame = `${q.mojada ? 'moja' : 'va'}${Math.floor(step * 2) % 4}`;
      else if (q.tipo === 'paraguas' && q.hp < 2) frame = `mojado${two}`;
      else if (q.tipo === 'general' && over) frame = 'generaluy';
      const bob = q.alto ? Math.sin(clock * 3 + q.id) * 3 : 0;
      img.setFrame(frame).setPosition(q.x, JUEGO.piso - q.alto + bob + (q.alto ? 0 : lane));
      if (q.mojada) img.setTint(0xb8dcff);
    }
    for (const [id, img] of this.tropa) {
      if (alive.has(id)) continue;
      this.tropa.delete(id);
      this.tweens.add({ targets: img, alpha: 0, duration: 160, onComplete: () => img.destroy() });
    }
  }

  protected draw(dt: number): void {
    const { run, clock } = this;
    const over = this.state === 'end';
    this.mood.time = Math.max(0, this.mood.time - dt);
    this.blowing = Math.max(0, this.blowing - dt);
    this.swing = Math.max(0, this.swing - dt * 3.4);
    this.drawTroop();
    // Las pompas que vuelan.
    const flying = new Set<number>();
    for (const p of run.pompas) {
      flying.add(p.id);
      let img = this.pompas.get(p.id);
      if (!img) this.pompas.set(p.id, (img = this.thing('pompa').setDepth(6.5)));
      const { x, y } = vuela(p.a, Math.min(1, p.t));
      img.setPosition(x, y).setAngle(clock * 220);
    }
    for (const [id, img] of this.pompas) {
      if (flying.has(id)) continue;
      img.destroy();
      this.pompas.delete(id);
    }
    // El brazo de la catapulta: baja al cargar, y pega el latigazo al tirar.
    const k = run.carga;
    const angle = k !== null ? Phaser.Math.Linear(BRAZO.suelto, BRAZO.cargado, k) : this.swing > 0.75 ? BRAZO.tiro : Phaser.Math.Linear(BRAZO.suelto, BRAZO.tiro, this.swing / 0.75);
    this.arm.setAngle(angle);
    const a = Phaser.Math.DegToRad(angle);
    // La pompa espera en el balde, que está en la otra punta del brazo.
    const [bx, by] = [-37, -8];
    this.load1.setVisible(!over && this.swing < 0.2).setPosition(EJE.x + bx * Math.cos(a) - by * Math.sin(a), EJE.y + bx * Math.sin(a) + by * Math.cos(a));
    // La puntería.
    this.dots.clear();
    this.mark.setVisible(k !== null && !over);
    if (k !== null && !over) {
      const to = cae(k);
      this.mark.setPosition(to, JUEGO.piso + 4);
      for (let i = 1; i < 16; i++) {
        const { x, y } = vuela(to, i / 16);
        this.dots.fillStyle(0x2b2730, 0.35).fillCircle(x + 0.6, y + 0.8, 2.1).fillStyle(0xffffff, 0.95).fillCircle(x, y, 1.7);
      }
    }
    this.door.setFrame(`puerta${run.puerta >= 4 ? 0 : run.puerta >= 2 ? 1 : 2}`).setVisible(run.puerta > 0);
    const ready = run.dragona > 0 && !over;
    this.dragon.setFrame(this.blowing > 0 ? 'dragona1' : 'dragona0').setTint(ready || this.blowing > 0 ? 0xffffff : 0x9a9ab0).setY(DRAGONA.y + (ready ? Math.abs(Math.sin(clock * 3)) * -1.6 : 0));
    this.hint.setVisible(ready && run.phase === 'play').setY(38 + Math.sin(clock * 4) * 1.5);
    this.boss.setFrame(over ? (run.phase === 'won' ? `gana${Math.floor(clock * 5) % 2}` : 'triste') : this.mood.time > 0 ? this.mood.frame : 'mira');
    this.coinText.setText(String(run.coins));
    this.doorText.setText(`${run.puerta}/${JUEGO.aguante}`);
    this.wetText.setText(String(run.mojadas));
    this.leftText.setText(`${run.oleada + 1}/${JUEGO.oleadas.length} · FALTAN ${run.faltan}`);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): CastilloRun {
    return this.run;
  }
}
