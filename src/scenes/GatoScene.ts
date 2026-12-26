import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { ENVIRONMENTS } from '../data/environments';
import { GatoRun, type GatoEvent, type Spot } from '../gato/GatoRun';
import { GATO } from '../gato/gatoTuning';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { EspecialScene, HUD } from './EspecialScene';

const ART = { things: 'gato-cosas', me: 'gato-yo' } as const;
const WALLS = ['pared0', 'pared1', 'patio', 'azotea'] as const;
const wallKey = (name: (typeof WALLS)[number]) => `gato-${name}`;
const GROUPS: ArtGroup[] = ['level'];
/** Alto de cada piso dibujado. */
const FLOOR_H = 150;
/** Dónde se pisa en el dibujo de cada apoyo: el alto del cuadro (se pisa a 22 del borde de arriba). */
const TALL: Record<Spot['kind'], number> = { balcon: 42, aire: 50, soga: 58, cornisa: 40, andamio: 34 };
/** A qué altura de la pantalla se ve a quien trepa. */
const EYE = 178;
const STRIDE = 6.4;
const HURRY = 20;

const T = {
  title: 'EL GATO DE LA AZOTEA',
  how: 'TREPÁ HASTA LA AZOTEA ANTES DE LA TORMENTA',
  keys: 'FLECHAS: CORRÉS · ESPACIO: SALTÁS\nLA ROPA TENDIDA REBOTA · ¡OJO CON LAS MACETAS!',
  touch: 'IZQUIERDA DE LA PANTALLA: CORRÉS · DERECHA: SALTÁS\nLA ROPA TENDIDA REBOTA · ¡OJO CON LAS MACETAS!',
  won: '¡MICHIFUZ A SALVO!',
  lost: '¡SE LARGÓ LA TORMENTA!',
};

type Img = Phaser.GameObjects.Image;

/**
 * El segundo nivel especial de San Telmo: trepar por los balcones de un
 * conventillo a buscar al gato (suelto, con ?prueba=gato, en desarrollo o con
 * ?debug). La mecánica está en src/gato; acá sólo se dibuja y suena.
 */
export class GatoScene extends EspecialScene {
  private run!: GatoRun;
  private sky: ClaySky | null = null;
  private me!: Phaser.GameObjects.Sprite;
  private cat!: Img;
  private meow!: Phaser.GameObjects.BitmapText;
  private spotViews = new Map<Spot, Img>();
  private coinViews = new Map<number, Phaser.GameObjects.Sprite>();
  private potViews = new Map<number, [pot: Img, sign: Img]>();
  private dark!: Phaser.GameObjects.Rectangle;
  private rain!: Phaser.GameObjects.Graphics;
  private bar!: Phaser.GameObjects.Graphics;
  private cloud!: Img;
  private climbed!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.BitmapText;
  private camY = 0;
  private ran = 0;
  private squash = 0;
  private hurried = false;
  private tick = 0;

  constructor() {
    super(SCENES.GATO);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/gato/${name}@${scale}.${ext}`;
    if (!this.textures.exists(ART.things)) {
      for (const name of WALLS) this.load.image(wallKey(name), url(name));
      this.load.atlas(ART.things, url('cosas'), atlasData(url('cosas', 'json')));
      this.load.atlas(ART.me, url('yo'), atlasData(url('yo', 'json')));
    }
    for (const group of GROUPS) queueArt(this, group);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const name of WALLS) this.textures.get(wallKey(name)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [...WALLS.map(wallKey), ...Object.values(ART)]) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { spotViews: new Map(), coinViews: new Map(), potViews: new Map(), ran: 0, squash: 0, hurried: false, tick: 0 });
    this.run = new GatoRun(Math.floor(Math.random() * 1e6));
    this.camY = this.floorCam();
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#8a90b0');
    this.createBuilding();
    this.createClimb();
    this.createHud();
    this.showIntro({ ...T, y: 104 });
    audio.playMusic(barrioMusicKey('san-telmo'));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  /** La altura `h` del edificio, en la pantalla: para arriba es negativo. */
  private y(h: number): number {
    return -h;
  }

  /** Con quien trepa en el patio, el piso queda cerca del borde de abajo. */
  private floorCam(): number {
    return -(GAME_HEIGHT - 40);
  }

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, ART.things, frame));
  }

  private createBuilding(): void {
    const before = this.children.length;
    this.sky = addClaySky(this, ENVIRONMENTS.winter);
    // Desde la azotea se ve más abajo que desde la calle: la ciudad llega hasta el borde.
    for (const o of this.children.list.slice(before) as Img[]) if (o.depth === DEPTH.skyline) o.setY(178 - o.displayHeight);
    const wall = (name: (typeof WALLS)[number], y: number) => fitToTexture(this.add.image(0, y, wallKey(name))).setOrigin(0);
    // De abajo hacia arriba, cada piso apenas encimado con el otro, hasta la azotea.
    for (let i = 0; i * FLOOR_H < GATO.top; i++) {
      const h = Math.min((i + 1) * FLOOR_H, GATO.top);
      wall(i % 2 ? 'pared1' : 'pared0', this.y(h)).setDepth(DEPTH.facades - i * 0.01);
    }
    wall('patio', this.y(4)).setDepth(DEPTH.ground);
    wall('azotea', this.y(GATO.top)).setDepth(DEPTH.ground);
    this.thing('tanque', 396, this.y(GATO.top) + 3).setOrigin(0.5, 1).setDepth(DEPTH.facades - 1);
    this.thing('soga', 92, this.y(GATO.top) - 26).setDepth(DEPTH.facades - 1);
  }

  private createClimb(): void {
    const { run } = this;
    for (const s of run.spots) this.spotViews.set(s, this.thing(s.kind, s.x, this.y(s.h)).setOrigin(0.5, 22 / TALL[s.kind]).setDepth(40));
    for (const c of run.coinSpots) this.coinViews.set(c.id, fitToTexture(this.add.sprite(c.x, this.y(c.h), TEX.coin)).setDepth(44).play({ key: COIN_SPIN.key, startFrame: c.id % 4 }));
    this.cat = this.thing('gato0', run.cat.x, this.y(run.cat.h)).setOrigin(0.5, 31 / 34).setDepth(52);
    this.meow = addText(this, run.cat.x, this.y(run.cat.h) - 40, '¡MIAU!', { depth: 53, origin: 0.5, color: 0xffd23f });
    this.me = standUp(this.add.sprite(0, 0, ART.me, 'quieto'), { x: 0.5, y: 59 / 64 }).setDepth(50);
  }

  private createHud(): void {
    this.dark = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1a1c3a).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.effects - 3).setAlpha(0);
    this.rain = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.effects - 2);
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.5).fillRoundedRect(4, 4, 58, 26, 5).fillRoundedRect(134, 4, 212, 26, 5).fillRoundedRect(4, 38, 12, 132, 5);
    fitToTexture(this.add.image(18, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 30, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.cloud = this.thing('nube', 334, 17).setScrollFactor(0).setDepth(DEPTH.overlay + 1);
    // Cuánto se subió: una rayita al costado, con el gato arriba.
    this.climbed = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    const mini = this.thing('gato0', 10, 42).setScrollFactor(0).setDepth(DEPTH.overlay + 1);
    mini.setScale(mini.scale * 0.6);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, jump })) this.react(e);
  }

  private react(e: GatoEvent): void {
    const { run } = this;
    const y = this.y(run.h);
    switch (e.type) {
      case 'jump':
        audio.play('jump');
        this.dust(run.x, y, 2);
        break;
      case 'land':
        audio.play('land');
        this.squash = 0.12;
        this.dust(run.x, y, 2);
        break;
      case 'bounce': {
        audio.play('doubleJump');
        const spot = run.spots.find((s) => s.kind === 'soga' && Math.abs(s.h - run.h) < 1);
        const view = spot && this.spotViews.get(spot);
        if (!view) break;
        view.setFrame('soga1', false, false);
        this.time.delayedCall(160, () => view.setFrame('soga', false, false));
        break;
      }
      case 'crumble': {
        audio.play('rustle');
        const view = this.spotViews.get(e.spot);
        this.dust(e.spot.x, this.y(e.spot.h), 5);
        // Cae un pedazo igual, mientras la de verdad espera para volver.
        if (!view) break;
        const piece = this.thing('cornisa', view.x, view.y).setOrigin(view.originX, view.originY).setDepth(40);
        this.tweens.add({ targets: piece, y: piece.y + 260, angle: 30, alpha: 0, duration: 750, ease: 'Quad.in', onComplete: () => piece.destroy() });
        break;
      }
      case 'pot':
        audio.play('warning');
        break;
      case 'smash': {
        const at = this.y(e.pot.h);
        if (Math.abs(at - this.camY - GAME_HEIGHT / 2) < GAME_HEIGHT / 2) audio.play('land');
        this.dust(e.pot.x, at, 5);
        break;
      }
      case 'hurt':
        audio.play('lifeLost');
        this.cameras.main.shake(180, 0.006);
        this.floating(run.x, y - 62, '¡AY, LA MACETA!', 0xff8a7a);
        break;
      case 'coin':
        audio.play('coin', run.coins % 8);
        this.coinViews.get(e.coin.id)?.setVisible(false);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'late':
        this.finish(false);
        break;
    }
  }

  private dust(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const puff = fitToTexture(this.add.image(x + (Math.random() - 0.5) * 18, y - 2, TEX.fx, FX_FRAMES.dust)).setAlpha(0.7).setDepth(51);
      this.tweens.add({ targets: puff, x: puff.x + (Math.random() - 0.5) * 30, y: puff.y - 8, alpha: 0, duration: 420, onComplete: () => puff.destroy() });
    }
  }

  private floating(x: number, y: number, text: string, color = 0xffd23f): void {
    const t = addText(this, Phaser.Math.Clamp(x, 80, GAME_WIDTH - 80), y, text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: y - 14, alpha: 0, delay: 600, duration: 450, onComplete: () => t.destroy() });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    this.meow.setVisible(false);
    if (won) {
      audio.play('victory');
      audio.play('meow');
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10 - Math.random() * 40, TEX.fx, FX_FRAMES.confetti)).setScrollFactor(0).setTint([0xff5a4a, 0xffd23f, 0x6fe07a, 0x5fc3e0, 0xf08fb0][i % 5]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 290, angle: 500, duration: 1300 + Math.random() * 1600, onComplete: () => bit.destroy() });
      }
    } else {
      audio.play('gameOver');
      this.cameras.main.flash(260, 230, 236, 255);
    }
    this.time.delayedCall(won ? 1700 : 1400, () => {
      const detail = won
        ? `SOBRARON ${run.left.toFixed(0)} s · MACETAZOS ${run.hits} · MONEDAS ${run.coins}`
        : `SUBISTE EL ${Math.floor((run.best / GATO.top) * 100)}% · MACETAZOS ${run.hits} · MONEDAS ${run.coins}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0x8fd8ff, stars: run.stars, detail, y: won ? 196 : 104 });
    });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    // La cámara sube con quien trepa, y baja si se cae; en la azotea deja ver el cielo.
    const goal = Math.min(this.floorCam(), this.y(run.h) - (run.phase === 'won' ? 140 : EYE));
    // Nunca más arriba que esto: abajo de la ciudad no hay nada dibujado.
    const top = this.y(GATO.top) - 172;
    this.camY += (Math.max(top, goal) - this.camY) * (dt === 0 ? 1 : Math.min(1, dt * (run.vh < -200 ? 9 : 5)));
    this.cameras.main.setScroll(0, this.camY);
    this.sky?.update(dt, 0);
    this.drawMe(dt);
    this.drawSpots();
    this.drawPots();
    this.drawCat();
    this.drawStorm(dt);
    this.drawHud(dt);
  }

  private drawMe(dt: number): void {
    const { run, me } = this;
    const speed = Math.abs(run.vx);
    if (run.on && speed > 14) this.ran += speed * dt;
    this.squash = Math.max(0, this.squash - dt);
    let frame = 'quieto';
    if (run.phase === 'won') frame = `gana${Math.floor(this.clock * 5) % 2}`;
    else if (run.phase === 'lost') frame = 'triste';
    else if (run.stun > 0) frame = 'golpe';
    else if (!run.on) frame = run.vh > 0 ? 'sube' : 'baja';
    else if (speed > 14) frame = `corre${Math.floor(this.ran / STRIDE) % 8}`;
    if (me.frame.name !== frame) me.setFrame(frame, false, false);
    const base = fitToTexture(me).scale;
    // Al caer se aplasta apenas, como la plastilina.
    const k = this.squash / 0.12;
    me.setPosition(run.x, this.y(run.h)).setFlipX(run.facing < 0).setScale(base * (1 + 0.1 * k), base * (1 - 0.12 * k));
    me.setAlpha(run.phase === 'climb' && run.stun === 0 && run.safe > 0 && this.clock % 0.16 < 0.07 ? 0.45 : 1);
  }

  private drawSpots(): void {
    for (const [s, view] of this.spotViews) {
      if (s.kind === 'andamio') view.setX(s.x);
      if (s.kind !== 'cornisa') continue;
      const shaking = s.worn > 0 && s.gone === 0 && this.run.on === s;
      // Antes de volver, se la ve transparente.
      view.setPosition(s.x + (shaking ? Math.sin(this.clock * 70) * 1.4 : 0), this.y(s.h)).setAlpha(s.gone === 0 ? 1 : s.gone < 0.6 ? 0.4 : 0);
    }
  }

  private drawPots(): void {
    const { pots } = this.run;
    for (const [id, parts] of this.potViews) {
      if (pots.some((p) => p.id === id)) continue;
      parts.forEach((p) => p.destroy());
      this.potViews.delete(id);
    }
    for (const p of pots) {
      if (!this.potViews.has(p.id)) this.potViews.set(p.id, [this.thing(`maceta${p.look}`).setDepth(56), this.thing('aviso').setDepth(DEPTH.effects)]);
      const [pot, sign] = this.potViews.get(p.id)!;
      const falling = p.warn === 0;
      const y = this.y(p.h);
      // Mientras avisa, tiembla arriba; el signo queda a la vista aunque ella no se vea.
      pot.setPosition(p.x + (falling ? 0 : Math.sin(this.clock * 50) * 1.6), y).setAngle(falling ? (this.clock * 320) % 360 : 0);
      sign.setVisible(!falling && this.clock % 0.24 < 0.16).setPosition(p.x, Math.max(this.camY + 48, y + 22));
    }
  }

  private drawCat(): void {
    const { run, cat } = this;
    const mewing = this.clock % 2.6 < 0.6;
    cat.setFrame(mewing || run.phase === 'won' ? 'gato1' : 'gato0', false, false);
    // Rescatado, va sobre los brazos en alto.
    if (run.phase === 'won') cat.setPosition(run.x, this.y(run.h) - 41 - 2 * Math.abs(Math.sin(this.clock * 8)));
    this.meow.setVisible(run.phase === 'climb' && mewing);
    if (this.state === 'ride' && mewing && this.camY < this.y(GATO.top) + 200 && this.tick <= 0) {
      this.tick = 2.6;
      audio.play('meow');
    }
  }

  /** El cielo se va cerrando; con poco tiempo caen las primeras gotas. */
  private drawStorm(dt: number): void {
    const { run } = this;
    this.tick = Math.max(0, this.tick - dt);
    const lost = run.phase === 'lost';
    const near = run.phase === 'won' ? 0 : 1 - Math.min(1, run.left / GATO.time);
    this.dark.setAlpha(lost ? 0.42 : 0.3 * near * near);
    this.rain.clear();
    const drops = lost ? 90 : run.phase === 'climb' && run.left < HURRY ? Math.round(34 * (1 - run.left / HURRY)) : 0;
    if (!drops) return;
    this.rain.lineStyle(1.2, 0xc8e8ff, 0.7);
    for (let i = 0; i < drops; i++) {
      const x = ((i * 97.3 + 40) % (GAME_WIDTH + 60)) - 10;
      const y = (i * 53.7 + this.clock * (330 + (i % 5) * 26)) % (GAME_HEIGHT + 30);
      this.rain.lineBetween(x - y * 0.12 + 20, y - 10, x - y * 0.12 + 18.8, y);
    }
  }

  private drawHud(dt: number): void {
    const { run, bar } = this;
    this.coinText.setText(String(run.coins));
    const t = run.left / GATO.time;
    const low = run.left < HURRY;
    bar.clear().fillStyle(0x3a2d49, 1).fillRoundedRect(142, 12, 178, 10, 4);
    if (t > 0.03) bar.fillStyle(low && this.clock % 0.5 < 0.25 ? 0xffffff : low ? 0xff5a4a : 0x6fc3f0, 1).fillRoundedRect(142, 12, 178 * t, 10, 4);
    this.cloud.setAngle(low ? 8 * Math.sin(this.clock * 14) : 0);
    const up = Math.min(1, run.h / GATO.top);
    this.climbed.clear().fillStyle(0x5a4a68, 1).fillRect(9, 54, 2, 110).fillStyle(0xffd23f, 1).fillRect(9, 164 - 110 * up, 2, 110 * up).fillCircle(10, 164 - 110 * up, 3.4);
    if (this.state !== 'ride' || !low || this.hurried || dt === 0) return;
    this.hurried = true;
    audio.play('warning');
    this.shout('¡YA CAEN GOTAS!', 0x9fe8ff);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): GatoRun {
    return this.run;
  }
}
