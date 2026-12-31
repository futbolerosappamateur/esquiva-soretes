import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { BarredoraRun, lugar, rumbo, type BarredoraEvent, type Rodante } from '../barredora/BarredoraRun';
import { CALLES, CENTRO, JUEGO } from '../barredora/barredoraTuning';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture, logicalPoint } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { isTouchPrimary } from '../input/device';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'autos', 'jefa', 'perro'] as const;
const FIELD = 'barrio';
const art = (name: (typeof SHEETS)[number] | typeof FIELD) => `barredora-${name}`;
const BARRIO = 'parque-chas';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xe8432f, 0xffd23f, 0x3f8fc0, 0xffffff, 0x4fae6a];
/** Los autos se dibujaron mirando para esta cantidad de lados. */
const VISTAS = 24;

const T = {
  title: 'LA BARREDORA REDONDA',
  how: 'ANDA SOLA: VOS DOBLÁS EN LAS ESQUINAS. ¡BARRÉ TODOS LOS SORETES!',
  keys: 'FLECHAS O MOUSE: ELEGÍS LA CALLE · ESPACIO O CLIC: TURBO\nLOS TAXIS VIENEN DE FRENTE: DOBLÁ ANTES DE CRUZARTE',
  touch: 'JOYSTICK: ELEGÍS LA CALLE · BOTÓN: TURBO\nLOS TAXIS VIENEN DE FRENTE: DOBLÁ ANTES DE CRUZARTE',
  won: '¡BARRIO IMPECABLE!',
  crashed: 'LA BARREDORA NO DA MÁS',
  late: 'SE HIZO TARDE',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Parque Chas: la barredora que limpia las calles redondas
 * (suelto, con ?prueba=barredora, en desarrollo o con ?debug). La mecánica está
 * en src/barredora; acá sólo se dibuja, suena y se toca.
 */
export class BarredoraScene extends EspecialScene {
  private run!: BarredoraRun;
  private me!: Img;
  private arrow!: Img;
  private boss!: Img;
  private dog!: Img;
  private taxis: { img: Img; duda: Img }[] = [];
  private things = new Map<object, Img>();
  private stars: Img[] = [];
  private marks!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.BitmapText;
  private crashText!: Phaser.GameObjects.BitmapText;
  private poopText!: Phaser.GameObjects.BitmapText;
  private timeText!: Phaser.GameObjects.BitmapText;
  private was = false;
  private held = 0;
  /** La calle que marca el mouse (null: se maneja con el teclado o el joystick). */
  private goal: number | null = null;
  private mouse = { x: -1, y: -1 };
  private puff = 0;
  /** La alegría o el susto de la que mira, y lo que dura. */
  private mood: { frame: 'bien' | 'uy'; time: number } = { frame: 'bien', time: 0 };

  constructor() {
    super(SCENES.BARREDORA);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/barredora/${name}@${scale}.${ext}`;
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
    this.run = new BarredoraRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { taxis: [], things: new Map(), was: false, held: 0, goal: null, mouse: { x: -1, y: -1 }, puff: 0, mood: { frame: 'bien', time: 0 } });
    this.startSpecial(true);
    fitToTexture(this.add.image(0, 0, art(FIELD))).setOrigin(0).setDepth(0);
    this.marks = this.add.graphics().setDepth(1);
    this.boss = fitToTexture(this.add.image(38, 264, art('jefa'), 'mira')).setOrigin(28 / 60, 67 / 70).setDepth(6);
    this.dog = fitToTexture(this.add.image(0, 0, art('perro'), 'va0')).setOrigin(17 / 38, 27 / 30).setVisible(false);
    this.dog.setScale(this.dog.scale * 0.72);
    this.me = fitToTexture(this.add.image(0, 0, art('autos'), 'a0')).setDepth(5);
    this.arrow = this.thing('flecha').setDepth(5.5).setVisible(false);
    this.stars = [0, 1, 2].map(() => this.thing('estrellita').setDepth(5.6).setVisible(false));
    this.createHud();
    this.showIntro({ ...T, y: 146 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private createHud(): void {
    const box = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    box.fillStyle(0x120c18, 0.62).fillRoundedRect(4, 4, 46, 18, 5).fillRoundedRect(54, 4, 62, 18, 5).fillRoundedRect(186, 4, 108, 18, 5);
    fitToTexture(this.add.image(16, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    const taxi = fitToTexture(this.add.image(68, 13, art('autos'), 'taxi0')).setDepth(DEPTH.overlay);
    taxi.setScale(taxi.scale * 0.62);
    this.crashText = addText(this, 82, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffb08a });
    this.thing('sorete', 199, 13).setDepth(DEPTH.overlay);
    this.poopText = addText(this, 211, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.timeText = addText(this, 288, 13, '', { ...HUD, origin: [1, 0.5], color: 0x9fe0ff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    const { yo } = this.run;
    let turbo = press;
    let pide: -1 | 0 | 1 | 'derecho' = 0;
    const { moveX: mx, moveY: my } = this.controls;
    if (Math.hypot(mx, my) > 0.4) {
      this.goal = null;
      // Se aprieta para donde se quiere ir en la pantalla: lo que apunta a la plaza es para adentro.
      const { x, y } = lugar(yo.calle, yo.a);
      const [rx, ry] = [x - CENTRO.x, y - CENTRO.y];
      const dot = (mx * rx + my * ry) / (Math.hypot(rx, ry) * Math.hypot(mx, my));
      const now = dot > 0.5 ? 1 : dot < -0.5 ? -1 : 0;
      // Una apretada, una esquina: si se deja apretado no sigue doblando solo.
      if (now && now !== this.held) pide = now;
      this.held = now || this.held;
    } else this.held = 0;
    // Con el mouse, la barredora busca la calle que marca el puntero.
    if (!isTouchPrimary()) {
      const p = this.input.activePointer;
      const { x, y } = logicalPoint(p);
      if (x !== this.mouse.x || y !== this.mouse.y) {
        if (this.mouse.x >= 0) {
          const far = (c: (typeof CALLES)[number]) => Math.abs(Math.hypot((x - CENTRO.x) / c.rx, (y - CENTRO.y) / c.ry) - 1) * c.ry;
          this.goal = CALLES.reduce((best, c, i) => (far(c) < far(CALLES[best]) ? i : best), 0);
        }
        this.mouse = { x, y };
      }
      if (p.isDown && !this.was) turbo = true;
      this.was = p.isDown;
      if (this.goal !== null && !yo.dobla) pide = (Math.sign(this.goal - yo.calle) as -1 | 0 | 1) || 'derecho';
    }
    for (const e of this.run.step(dt, pide, turbo)) this.react(e);
  }

  private react(e: BarredoraEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'sweep':
        audio.play('sweep');
        this.dust(e.x, e.y);
        break;
      case 'coin': {
        audio.play('coin', run.coins % 8);
        const coin = fitToTexture(this.add.image(e.x, e.y, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
        this.tweens.add({ targets: coin, x: 16, y: 13, duration: 550, ease: 'Quad.In', onComplete: () => coin.destroy() });
        break;
      }
      case 'turbo':
        audio.play('turbo');
        break;
      case 'turn':
        audio.play('dodge');
        break;
      case 'crash':
        audio.play('horn');
        audio.play('lifeLost');
        this.cameras.main.shake(180, 0.006);
        this.mood = { frame: 'uy', time: 1.3 };
        this.floating(e.x, e.y - 14, '¡PERDÓN, ESTOY PERDIDO!', 0xffb08a);
        break;
      case 'plop':
        audio.play('land');
        break;
      case 'round':
        audio.play('missionDone');
        this.mood = { frame: 'bien', time: 2 };
        this.confetti(12);
        this.shout('¡QUEDÓ BRILLANTE!', 0x6fe07a, 2);
        break;
      case 'start':
        this.goal = null;
        this.shout(`VUELTA ${run.vuelta + 1}: ${JUEGO.vueltas[run.vuelta].name}`, 0xffe14d, 2);
        break;
      case 'hurry':
        audio.play('scared');
        this.shout('¡QUEDAN 10 SEGUNDOS!', 0xff8a6a, 2);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private dust(x: number, y: number): void {
    const p = this.thing('polvo', x, y).setDepth(4.9);
    const size = p.scale;
    p.setScale(size * 0.5);
    this.tweens.add({ targets: p, scale: size * 1.1, alpha: 0, duration: 320, onComplete: () => p.destroy() });
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, Math.max(80, Math.min(GAME_WIDTH - 80, x)), Math.max(36, y), text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 14, alpha: 0, delay: 450, duration: 650, onComplete: () => t.destroy() });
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
    this.time.delayedCall(1800, () => {
      const detail = `SORETES BARRIDOS: ${run.barridos} · CHOQUES: ${run.choques} · TIEMPO: ${Math.round(run.time)} S`;
      this.showResult({ title: won ? T.won : run.left > 0 ? T.crashed : T.late, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 140 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  /** El cuadro del auto que mira para ese lado. */
  private view(o: Rodante, extra = 0): number {
    return ((Math.round(((rumbo(o) + extra) / (Math.PI * 2)) * VISTAS) % VISTAS) + VISTAS) % VISTAS;
  }

  protected draw(dt: number): void {
    const { run, clock } = this;
    const { yo } = run;
    const over = this.state === 'end';
    this.mood.time = Math.max(0, this.mood.time - dt);
    this.marks.clear();

    const p = lugar(yo.calle, yo.a);
    const spins = run.trompo > 0 && !over;
    this.me.setFrame(`${Math.floor(clock * 16) % 2 ? 'a' : 'b'}${this.view(yo, spins ? (JUEGO.choque.time - run.trompo) * 14 : 0)}`).setPosition(p.x, p.y);
    this.me.setAlpha(!spins && run.gracia > 0 && !over && Math.floor(clock * 10) % 2 ? 0.45 : 1);
    this.stars.forEach((s, i) => s.setVisible(spins).setPosition(p.x + Math.cos(clock * 7 + i * 2.1) * 14, p.y - 14 + Math.sin(clock * 7 + i * 2.1) * 4));
    if (run.turbo > 0 && !over) {
      this.puff -= dt;
      if (this.puff <= 0) {
        this.puff = 0.07;
        this.dust(p.x - Math.cos(rumbo(yo)) * 14, p.y - Math.sin(rumbo(yo)) * 14);
      }
    }

    // La flecha, en la esquina donde va a doblar.
    const turns = yo.quiere !== 0 && !yo.dobla && !over && run.phase === 'play';
    this.arrow.setVisible(turns);
    if (turns) {
      const e = run.esquina(yo);
      const [q, r] = [lugar(yo.calle, e), lugar(yo.calle + yo.quiere * 0.45, e)];
      this.arrow.setPosition(r.x, r.y).setRotation(Math.atan2(r.y - q.y, r.x - q.x) + Math.PI / 2).setAlpha(0.75 + 0.25 * Math.sin(clock * 12));
    }

    while (this.taxis.length < run.taxis.length) this.taxis.push({ img: fitToTexture(this.add.image(0, 0, art('autos'), 'taxi0')).setDepth(4.5), duda: this.thing('duda').setDepth(5.7) });
    this.taxis.forEach(({ img, duda }, i) => {
      const t = run.taxis[i];
      img.setVisible(!!t);
      duda.setVisible(!!t);
      if (!t) return;
      const q = lugar(t.calle, t.a);
      img.setFrame(`taxi${this.view(t)}`).setPosition(q.x, q.y);
      duda.setPosition(q.x, q.y - 17 + Math.sin(clock * 5 + i) * 1.5).setAngle(Math.sin(clock * 4 + i) * 12);
      // El guiño: avisa para qué lado va a doblar.
      if (t.quiere && !t.dobla && Math.floor(clock * 6) % 2) {
        const e = run.esquina(t);
        const [a, b] = [lugar(t.calle, e), lugar(t.calle + t.quiere * 0.5, e)];
        this.marks.lineStyle(3, 0xffb02a, 0.9).lineBetween(a.x, a.y, b.x, b.y);
      }
    });

    const { perro } = run;
    this.dog.setVisible(!!perro);
    if (perro) {
      const q = lugar(perro.calle, perro.a);
      const left = Math.cos(rumbo(perro)) < 0;
      this.dog.setFrame(`va${Math.floor(clock * 9) % 6}`).setPosition(q.x, q.y + 5).setFlipX(left).setOrigin(left ? 21 / 38 : 17 / 38, 27 / 30).setDepth(4);
    }

    // Lo que hay para juntar.
    const all = [...run.soretes, ...run.monedas];
    for (const c of all) {
      if (this.things.has(c)) continue;
      const coin = run.monedas.includes(c);
      const img = coin ? fitToTexture(this.add.image(c.x, c.y, TEX.coin, COIN_SPIN.frames[0])) : this.thing('sorete', c.x, c.y);
      const size = img.scale * (coin ? 1 : 0.86);
      img.setDepth(coin ? 3 : 2 + c.y / 1000).setScale(0);
      this.tweens.add({ targets: img, scale: size, duration: 260, ease: 'Back.out' });
      this.things.set(c, img);
    }
    const alive = new Set<object>(all);
    for (const [c, img] of this.things) {
      if (alive.has(c)) continue;
      this.tweens.killTweensOf(img);
      img.destroy();
      this.things.delete(c);
    }

    this.boss.setFrame(over ? (run.phase === 'won' ? `gana${Math.floor(clock * 5) % 2}` : 'triste') : this.mood.time > 0 ? this.mood.frame : 'mira');
    this.coinText.setText(String(run.coins));
    this.crashText.setText(`${run.choques}/${JUEGO.aguante}`);
    this.poopText.setText(String(run.soretes.length));
    const left = Math.ceil(run.left);
    this.timeText.setText(`${left} S`).setTint(left <= 10 ? 0xff8a6a : 0x9fe0ff);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): BarredoraRun {
    return this.run;
  }
}
