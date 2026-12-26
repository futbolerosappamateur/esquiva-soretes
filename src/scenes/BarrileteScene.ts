import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { BarrileteRun, type BarrileteEvent, type Flyer, type HitBy } from '../barrilete/BarrileteRun';
import { BARRILETE } from '../barrilete/barrileteTuning';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { ENVIRONMENTS } from '../data/environments';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { EspecialScene, HUD } from './EspecialScene';

const ART = { things: 'barrilete-cosas', me: 'barrilete-yo' } as const;
const BACKS = ['bosque', 'suelo'] as const;
const backKey = (name: (typeof BACKS)[number]) => `barrilete-${name}`;
const GROUPS: ArtGroup[] = ['level'];
/** Cada cuánto se repiten los fondos. */
const TILE = 320;
/** El pasto (h = 0), en la pantalla. */
const GRASS = 224;
/** Dónde se ve el barrilete, y cuánto más atrás viene quien lo remonta. */
const KITE_X = 186;
const BEHIND = 118;
/** De los pies a la mano que tiene el piolín. */
const HAND = { x: 12, y: 21 };
/** El cruce de cañas del rombo, donde se ata, en su cuadro de 40 × 48. */
const CROSS = { x: 20 / 40, y: 19 / 48 };
const TAIL_FROM = 26;
const STRIDE = 7.4;
const BOWS = ['mono0', 'mono1', 'mono2'] as const;
const LINE = 0xfff6e0;

const T = {
  title: 'EL BARRILETE',
  how: 'LLEVALO VOLANDO HASTA EL PLANETARIO',
  keys: 'ESPACIO APRETADO: TIRÁS Y SUBE · SOLTÁS Y BAJA\nCADA GOLPE LE ARRANCA UN MOÑO DE LA COLA',
  touch: 'DEDO APOYADO: TIRÁS Y SUBE · LO LEVANTÁS Y BAJA\nCADA GOLPE LE ARRANCA UN MOÑO DE LA COLA',
  won: '¡LLEGÓ VOLANDO!',
  lost: '¡SE CORTÓ EL PIOLÍN!',
};
const OUCH: Record<HitBy, string> = { arbol: '¡LAS RAMAS!', nube: '¡LA NUBE!', paloma: '¡UNA PALOMA!', avion: '¡EL AVIÓN!', pasto: '¡AL PASTO!' };

type Img = Phaser.GameObjects.Image;

/**
 * El segundo nivel especial de Palermo: llevar volando un barrilete por los
 * Bosques hasta el Planetario (suelto, con ?prueba=barrilete, en desarrollo o
 * con ?debug). La mecánica está en src/barrilete; acá sólo se dibuja y suena.
 */
export class BarrileteScene extends EspecialScene {
  private run!: BarrileteRun;
  private sky: ClaySky | null = null;
  private backs: Record<(typeof BACKS)[number], Img[]> = { bosque: [], suelo: [] };
  private me!: Phaser.GameObjects.Sprite;
  private kite!: Img;
  private line!: Phaser.GameObjects.Graphics;
  private tail: Img[] = [];
  private prizeViews = new Map<number, Phaser.GameObjects.Sprite | Img>();
  private gustViews: { img: Img; x: number; dir: number; at: number; off: number }[] = [];
  private flyerViews = new Map<number, Img>();
  private others: { img: Img; x: number; h: number }[] = [];
  private bar!: Phaser.GameObjects.Graphics;
  private mini!: Img;
  private coinText!: Phaser.GameObjects.BitmapText;
  private bowIcons: Img[] = [];
  /** Las últimas alturas del barrilete: la cola pasa por donde pasó él. */
  private trail: { x: number; h: number }[] = [];
  /** Lo que se sigue corriendo después de llegar (o de que se corte). */
  private after = 0;
  private ran = 0;
  private tilt = 0;
  private stretch = 0;

  constructor() {
    super(SCENES.BARRILETE);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/barrilete/${name}@${scale}.${ext}`;
    if (!this.textures.exists(ART.things)) {
      for (const name of BACKS) this.load.image(backKey(name), url(name));
      this.load.atlas(ART.things, url('cosas'), atlasData(url('cosas', 'json')));
      this.load.atlas(ART.me, url('yo'), atlasData(url('yo', 'json')));
    }
    for (const group of GROUPS) queueArt(this, group);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const name of BACKS) this.textures.get(backKey(name)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [...BACKS.map(backKey), ...Object.values(ART)]) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { tail: [], prizeViews: new Map(), gustViews: [], flyerViews: new Map(), others: [], bowIcons: [], trail: [], after: 0, ran: 0, tilt: 0, stretch: 0 });
    this.run = new BarrileteRun(Math.floor(Math.random() * 1e6));
    this.startSpecial(false);
    this.cameras.main.setBackgroundColor('#9fd4f0');
    this.createPark();
    this.createFlight();
    this.createHud();
    this.showIntro({ ...T, y: 206 });
    audio.playMusic(barrioMusicKey('palermo'));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private y(h: number): number {
    return GRASS - h;
  }

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, ART.things, frame));
  }

  private createPark(): void {
    const before = this.children.length;
    this.sky = addClaySky(this, ENVIRONMENTS.spring);
    // No hay casas adelante: la ciudad baja hasta esconderse detrás de los árboles.
    for (const o of this.children.list.slice(before) as Img[]) if (o.depth === DEPTH.skyline) o.setY(GRASS - 52 - o.displayHeight);
    const row = (name: (typeof BACKS)[number], y: number, depth: number) =>
      Array.from({ length: Math.ceil(GAME_WIDTH / TILE) + 1 }, () => fitToTexture(this.add.image(0, y, backKey(name))).setOrigin(0).setScrollFactor(0).setDepth(depth));
    this.backs = { bosque: row('bosque', GRASS - 74, DEPTH.facades), suelo: row('suelo', GRASS - 6, DEPTH.ground) };
    const end = this.run.length;
    this.thing('planetario', end + 176, GRASS + 5).setOrigin(0.5, 126 / 128).setDepth(DEPTH.facades + 5);
    this.others = [[122, 172, 0], [186, 186, 1], [262, 158, 2]].map(([x, h, look]) => ({ img: this.thing(`otro${look}`).setDepth(DEPTH.facades + 4), x: end + x, h }));
  }

  private createFlight(): void {
    const { run } = this;
    // Los árboles siguen por detrás del pasto; las nubes, por arriba del borde.
    for (const b of run.blocks) {
      if (b.kind === 'arbol') this.thing(`arbol${b.look}`, b.x, this.y(b.h)).setOrigin(0.5, 1.6 / 190).setDepth(DEPTH.ground - 1);
      else this.thing(`nube${b.look}`, b.x, this.y(b.h)).setOrigin(0.5, 147 / 150).setDepth(20);
    }
    for (const g of run.gusts) for (let i = 0; i < 8; i++) this.gustViews.push({ img: this.thing('rafaga').setFlipY(g.dir < 0).setDepth(18), x: g.x + (((i * 5) % 8) - 3.5) * 14, dir: g.dir, at: g.x, off: i * 47 });
    for (const p of run.prizes) {
      const view = p.kind === 'moneda' ? fitToTexture(this.add.sprite(p.x, this.y(p.h), TEX.coin)).play({ key: COIN_SPIN.key, startFrame: p.id % 4 }) : this.thing('mono0', p.x, this.y(p.h));
      if (p.kind === 'mono') view.setScale(view.scale * 1.5);
      this.prizeViews.set(p.id, view.setDepth(30));
    }
    this.line = this.add.graphics().setDepth(44);
    this.tail = Array.from({ length: BARRILETE.bows.max }, (_, i) => this.thing(BOWS[i % 3]).setDepth(45));
    this.kite = this.thing('barrilete').setOrigin(CROSS.x, CROSS.y).setDepth(50);
    this.me = standUp(this.add.sprite(0, 0, ART.me, 'quieto'), { x: 0.5, y: 61 / 66 }).setDepth(48);
  }

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.5).fillRoundedRect(4, 4, 58, 26, 5).fillRoundedRect(68, 4, 104, 26, 5).fillRoundedRect(180, 4, 230, 26, 5);
    fitToTexture(this.add.image(18, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 30, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.bowIcons = Array.from({ length: BARRILETE.bows.max }, (_, i) => this.thing(BOWS[i % 3], 80 + i * 20, 17).setScrollFactor(0).setDepth(DEPTH.overlay));
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    const goal = this.thing('planetario', 394, 17).setScrollFactor(0).setDepth(DEPTH.overlay + 1);
    goal.setScale(goal.scale * 0.17);
    this.mini = this.thing('barrilete', 190, 16).setScrollFactor(0).setDepth(DEPTH.overlay + 2);
    this.mini.setScale(this.mini.scale * 0.4);
  }

  // ---------------------------------------------------------------- jugar

  /** Tirar: la barra, la flecha para arriba, el botón del mouse o cualquier dedo apoyado. */
  private get pulling(): boolean {
    const { keys } = this.controls;
    return keys.isHeld('jump') || keys.isHeld('up') || this.input.manager.pointers.some((p) => p.isDown);
  }

  protected advance(dt: number): void {
    for (const e of this.run.step(dt, this.pulling)) this.react(e);
  }

  private react(e: BarrileteEvent): void {
    const { run } = this;
    const y = this.y(run.h);
    switch (e.type) {
      case 'warn':
        audio.play('warning');
        break;
      case 'gust':
        audio.play('dash');
        this.floating(run.x + 20, y - 34, e.gust.dir > 0 ? '¡VIENTO PARA ARRIBA!' : '¡VIENTO PARA ABAJO!', 0xe8fbff);
        break;
      case 'prize': {
        this.prizeViews.get(e.prize.id)?.setVisible(false);
        if (e.prize.kind === 'moneda') audio.play('coin', run.coins % 8);
        else {
          audio.play('abilityReady');
          this.floating(run.x, y - 34, '¡OTRO MOÑO!', 0xff9ab0);
        }
        break;
      }
      case 'hit': {
        audio.play('lifeLost');
        this.cameras.main.shake(180, 0.006);
        this.floating(run.x + 10, y - 34, OUCH[e.by], 0xff8a7a);
        this.stretch = 0.2;
        // Se le vuela el último moño.
        const from = this.tail[run.bows];
        const lost = this.thing(BOWS[run.bows % 3], from.x, from.y).setDepth(52);
        this.tweens.add({ targets: lost, x: lost.x - 50, y: lost.y + 90, angle: -400, alpha: 0, duration: 900, ease: 'Quad.in', onComplete: () => lost.destroy() });
        break;
      }
      case 'win':
        this.finish(true);
        break;
      case 'cut':
        this.finish(false);
        break;
    }
  }

  private floating(x: number, y: number, text: string, color = 0xffd23f): void {
    const t = addText(this, x, Math.max(48, y), text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, x: x + 60, y: t.y - 12, alpha: 0, delay: 500, duration: 450, onComplete: () => t.destroy() });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    if (won) {
      audio.play('victory');
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10 - Math.random() * 40, TEX.fx, FX_FRAMES.confetti)).setScrollFactor(0).setTint([0xff5a4a, 0xffd23f, 0x6fe07a, 0x5fc3e0, 0xf08fb0][i % 5]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 290, angle: 500, duration: 1300 + Math.random() * 1600, onComplete: () => bit.destroy() });
      }
    } else audio.play('gameOver');
    this.time.delayedCall(won ? 2100 : 1700, () => {
      const got = `MONEDAS ${run.coins} DE ${run.totalCoins}`;
      const detail = won ? `MOÑOS ${run.bows} · ${got} · GOLPES ${run.hits}` : `RECORRISTE EL ${Math.floor((run.x / run.length) * 100)}% · ${got}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0x8fd8ff, stars: run.stars, detail, y: won ? 196 : 104 });
    });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    // Al terminar no se frena de golpe.
    const ending = this.state === 'end' ? run.speed * Math.max(0, 1 - this.clock / 0.9) : 0;
    this.after += ending * dt;
    const scroll = run.x + this.after - KITE_X;
    this.cameras.main.setScroll(scroll, 0);
    this.sky?.update(dt, scroll * 0.5);
    for (const [name, pace] of [['bosque', 0.45], ['suelo', 1]] as const) {
      const from = -Phaser.Math.Wrap(scroll * pace, 0, TILE);
      this.backs[name].forEach((img, i) => img.setX(from + i * TILE));
    }
    this.drawKite(dt);
    this.drawMe(dt, this.state === 'ride' ? run.speed : ending);
    this.drawFlyers();
    this.drawGusts();
    this.drawParty();
    this.drawHud();
  }

  private drawKite(dt: number): void {
    const { run, kite } = this;
    const lost = run.phase === 'lost';
    // Cortado, se lo lleva el viento; en la fiesta sube con los demás.
    const gone = lost ? this.clock : 0;
    const x = run.x + this.after + gone * gone * 60;
    let h = run.h + gone * 34 + gone * gone * 20;
    if (run.phase === 'won') h += (140 + 6 * Math.sin(this.clock * 2) - h) * Math.min(1, this.clock * 0.7);
    else if (this.state === 'intro') h += 4 * Math.sin(this.clock * 2.4);
    this.stretch = Math.max(0, this.stretch - dt);
    const want = lost ? gone * 200 : 14 - run.vh * 0.17 + 3 * Math.sin(this.clock * 5);
    this.tilt += (want - this.tilt) * (dt === 0 ? 1 : Math.min(1, dt * 10));
    const base = fitToTexture(kite).scale;
    const k = this.stretch / 0.2;
    kite.setFrame(run.safe > 0.6 || lost ? 'susto' : 'barrilete', false, false);
    kite.setPosition(x, this.y(h)).setAngle(this.tilt).setScale(base * (1 + 0.16 * k), base * (1 - 0.16 * k));
    kite.setAlpha(run.phase === 'fly' && run.safe > 0 && this.clock % 0.16 < 0.07 ? 0.5 : 1);
    this.drawStrings(x, h, lost);
  }

  /** El piolín hasta la mano, y la cola con los moños que quedan. */
  private drawStrings(x: number, h: number, lost: boolean): void {
    const { run, line } = this;
    const { trail } = this;
    if (this.state !== 'paused') trail.push({ x, h });
    while (trail.length > 2 && trail[1].x < x - 110) trail.shift();
    line.clear().lineStyle(1.3, LINE, 0.95);
    if (!lost) {
      const hx = run.x + this.after - BEHIND + HAND.x;
      const hy = GRASS + 8 - HAND.y;
      // Tirante, casi derecho; flojo, hace panza.
      const sag = run.pulling && run.phase === 'fly' ? 5 : 22;
      const y = this.y(h);
      const curve = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(hx, hy), new Phaser.Math.Vector2((hx + x) / 2, Math.min(GRASS + 4, (hy + y) / 2 + sag)), new Phaser.Math.Vector2(x, y));
      line.strokePoints(curve.getPoints(18));
    }
    // La cola sale de la punta de abajo y pasa por donde pasó el barrilete.
    const a = Phaser.Math.DegToRad(this.tilt);
    const [tx, ty] = [x - Math.sin(a) * TAIL_FROM, this.y(h) + Math.cos(a) * TAIL_FROM];
    const at = (back: number) => {
      const p = trail.find((q) => q.x >= x - back) ?? trail[trail.length - 1];
      const t = Math.min(1, back / 40);
      const own = ty + (this.y(p.h) - this.y(h)) * t + 9 * t + (2 + 3 * t) * Math.sin(this.clock * 7 - back * 0.13);
      return { x: tx - back * 0.86, y: Math.min(GRASS + 10, own) };
    };
    const bows = Math.max(0, run.bows);
    const long = 10 + bows * 14;
    line.lineStyle(1.6, LINE, 1).strokePoints(Array.from({ length: 13 }, (_, i) => new Phaser.Math.Vector2(at((i / 12) * long))));
    this.tail.forEach((bow, i) => {
      const [p, q] = [at(12 + i * 14), at(16 + i * 14)];
      bow.setVisible(i < bows).setPosition(p.x, p.y).setAngle(Phaser.Math.RadToDeg(Math.atan2(p.y - q.y, p.x - q.x)) + 90);
    });
  }

  private drawMe(dt: number, speed: number): void {
    const { run, me } = this;
    this.ran += speed * dt;
    let frame = 'quieto';
    if (this.state === 'end' && speed === 0) frame = run.phase === 'won' ? `gana${Math.floor(this.clock * 5) % 2}` : 'triste';
    else if (speed > 0) frame = `${run.pulling && run.phase === 'fly' ? 'tira' : 'corre'}${Math.floor(this.ran / STRIDE) % 8}`;
    if (me.frame.name !== frame) me.setFrame(frame, false, false);
    me.setPosition(run.x + this.after - BEHIND, GRASS + 8);
  }

  private drawFlyers(): void {
    const { flyers } = this.run;
    for (const [id, view] of this.flyerViews) {
      if (flyers.some((f) => f.id === id)) continue;
      view.destroy();
      this.flyerViews.delete(id);
    }
    const view = (f: Flyer): Img => {
      const known = this.flyerViews.get(f.id);
      if (known) return known;
      const made = this.thing(f.kind === 'avion' ? 'aviso' : 'paloma0').setDepth(DEPTH.effects - 5).setFlipX(f.kind === 'paloma');
      this.flyerViews.set(f.id, made);
      return made;
    };
    for (const f of flyers) {
      const v = view(f);
      if (f.kind === 'paloma') v.setFrame(`paloma${[0, 1, 2, 1][Math.floor(this.clock * 9 + f.id) % 4]}`, false, false).setPosition(f.x, this.y(f.h));
      // Mientras avisa, el signo titila en el borde, a la altura por la que va a pasar.
      else if (f.warn > 0) fitToTexture(v, 1.4).setPosition(this.cameras.main.scrollX + GAME_WIDTH - 18, this.y(f.h)).setVisible(this.clock % 0.26 < 0.17);
      else fitToTexture(v.setFrame(`avion${Math.floor(this.clock * 24) % 2}`, true, false)).setVisible(true).setPosition(f.x, this.y(f.h)).setAngle(2 * Math.sin(this.clock * 6));
    }
  }

  /** Las flechas de viento corren para el lado que empujan. */
  private drawGusts(): void {
    const tall = GRASS - 20;
    for (const { img, x, dir, at, off } of this.gustViews) {
      const near = Math.abs(at - this.run.x) < GAME_WIDTH;
      img.setVisible(near);
      if (!near) continue;
      const up = Phaser.Math.Wrap(this.clock * 130 + off, 0, tall);
      const t = up / tall;
      img.setPosition(x, dir > 0 ? GRASS - up : GRASS - tall + up).setAlpha(0.85 * Math.min(1, 5 * t, 5 * (1 - t)));
    }
  }

  private drawParty(): void {
    this.others.forEach(({ img, x, h }, i) => img.setPosition(x + 5 * Math.sin(this.clock * 1.1 + i * 2), this.y(h + 7 * Math.sin(this.clock * 1.7 + i * 1.4))).setAngle(12 * Math.sin(this.clock * 1.3 + i)));
  }

  private drawHud(): void {
    const { run, bar } = this;
    this.coinText.setText(String(run.coins));
    this.bowIcons.forEach((icon, i) => (i < run.bows ? icon.clearTint().setAlpha(1) : icon.setTintFill(0x5a4a68).setAlpha(0.8)));
    const t = Phaser.Math.Clamp(run.x / run.length, 0, 1);
    bar.clear().fillStyle(0x3a2d49, 1).fillRoundedRect(190, 14, 186, 6, 3);
    if (t > 0.03) bar.fillStyle(0x6fc3f0, 1).fillRoundedRect(190, 14, 186 * t, 6, 3);
    this.mini.setPosition(190 + 186 * t, 16);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): BarrileteRun {
    return this.run;
  }
}
