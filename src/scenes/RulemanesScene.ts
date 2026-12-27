import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import { localPeople, type ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { ENVIRONMENTS } from '../data/environments';
import { LOCAL_WALKERS } from '../data/people';
import { URBAN_ART, URBAN_KEYS } from '../data/urban';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { RulemanesRun, type RuleEvent } from '../rulemanes/RulemanesRun';
import { RULE } from '../rulemanes/rulemanesTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'rivales', 'cosas'] as const;
const art = (name: (typeof SHEETS)[number]) => `rulemanes-${name}`;
const BACKS = ['pasto', 'fondo'] as const;
const back = (name: (typeof BACKS)[number]) => `rulemanes-${name}`;
const BARRIO = 'belgrano';
const GROUPS: ArtGroup[] = ['people', 'level', ...localPeople(BARRIO)];
/** Lo que mide una pieza de pasto (y del fondo), y cada cuánto se dobla para seguir la loma. */
const TILE = 480;
const FOLD = 6;
const DEEP = 200;
/** Dónde queda el carrito en la pantalla. */
const SCREEN = { x: 132, y: 172 };
/** El carrito va por el medio del sendero, un poco más abajo que el borde. */
const LANE = 5;
/** Los ejes del dibujo, para los rulemanes que giran. */
const AXLES = [-11, 20];
const WHEEL = 3.6;
const POOPS = ['sorete-rulo', 'sorete-monton', 'sorete-bollo', 'sorete-rulo-2'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0xff8fb0];
const RIVAL_COLORS = [0x9a6ae0, 0x35b594, 0x4f9ff0];
const PLACES = ['1RO', '2DO', '3RO', '4TO'];

const T = {
  title: 'CARRERA DE RULEMANES',
  how: 'BAJÁ LA BARRANCA Y LLEGÁ ANTES QUE LOS OTROS CARRITOS',
  keys: 'ESPACIO APRETADO: HACÉS PESO Y AGARRÁS VELOCIDAD EN LAS BAJADAS\nAL SOLTAR SALTÁS: SOLTÁ EN LAS SUBIDAS Y ANTES DE LOS SORETES',
  touch: 'DEDO APRETADO: HACÉS PESO Y AGARRÁS VELOCIDAD EN LAS BAJADAS\nAL SOLTAR SALTÁS: SOLTÁ EN LAS SUBIDAS Y ANTES DE LOS SORETES',
  wins: ['¡GANASTE LA CARRERA!', '¡SEGUNDO PUESTO!', '¡TERCER PUESTO!'],
  lost: 'LLEGARON TODOS ANTES',
};

type Img = Phaser.GameObjects.Image;
interface Cart {
  body: Phaser.GameObjects.Sprite;
  wheels: Img[];
  spin: number;
  tilt: number;
}

/**
 * El segundo especial de Belgrano: la carrera de carritos de rulemanes (suelto,
 * con ?prueba=rulemanes, en desarrollo o con ?debug). La mecánica está en
 * src/rulemanes; acá sólo se dibuja y suena.
 */
export class RulemanesScene extends EspecialScene {
  private run!: RulemanesRun;
  private sky: ClaySky | null = null;
  private trees: Img[] = [];
  private grass: { rope: Phaser.GameObjects.Rope; x: number }[] = [];
  private props: { obj: Img | Phaser.GameObjects.Sprite; x: number; y: number; hop: number }[] = [];
  private coinViews: Phaser.GameObjects.Sprite[] = [];
  private poopViews: Img[] = [];
  private me!: Cart;
  private rivals: Cart[] = [];
  private bar!: Phaser.GameObjects.Graphics;
  private placeText!: Phaser.GameObjects.BitmapText;
  private speedText!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private lookX = 0;
  private lookY = 0;
  private ouch = 0;
  private dust = 0;
  /** Lo que sigue rodando después de llegar. */
  private after = 0;
  private endX = 0;

  constructor() {
    super(SCENES.RULEMANES);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/rulemanes/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of BACKS) if (!this.textures.exists(back(name))) this.load.image(back(name), url(name));
    queueArt(this, ...GROUPS);
    queueUrbanAtlas(this, 'urbanos');
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const name of BACKS) this.textures.get(back(name)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [...BACKS.map(back), ...SHEETS.map(art)]) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { trees: [], grass: [], props: [], coinViews: [], poopViews: [], rivals: [], ouch: 0, dust: 0, after: 0, endX: 0 });
    this.run = new RulemanesRun(Math.floor(Math.random() * 1e6));
    this.lookX = this.run.x - SCREEN.x;
    this.lookY = this.ground(this.run.x) - SCREEN.y;
    this.startSpecial(false);
    this.cameras.main.setBackgroundColor('#9fd4f0');
    this.createHill();
    this.createRace();
    this.createHud();
    this.showIntro({ ...T, y: 76 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  /** Altura del piso en la pantalla (para abajo es más). */
  private ground(x: number): number {
    return -this.run.hills.height(x);
  }

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private createHill(): void {
    this.sky = addClaySky(this, ENVIRONMENTS.spring);
    this.trees = [0, 1].map(() => fitToTexture(this.add.image(0, 0, back('fondo'))).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.skyline + 1));
    // El pasto, en tiras que siguen las lomas: una sola vez, y después quedan quietas.
    const steps = TILE / FOLD;
    for (let x0 = -TILE; x0 < RULE.length + TILE * 2; x0 += TILE) {
      const rope = this.add.rope(0, 0, back('pasto'), undefined, Array.from({ length: steps + 1 }, (_, i) => ({ x: i * FOLD, y: 0 }))).setDepth(20);
      for (let i = 0; i <= steps; i++) {
        const y = this.ground(x0 + i * FOLD);
        rope.vertices.set([i * FOLD, y, i * FOLD, y + DEEP], i * 4);
        rope.uv.set([i / steps, 0.002, i / steps, 0.998], i * 4);
      }
      rope.setPosition(x0, 0);
      rope.dirty = false;
      this.grass.push({ rope, x: x0 });
    }
    // Al costado: árboles, faroles, bancos y la gente que vino a mirar.
    const rnd = new Phaser.Math.RandomDataGenerator([String(this.run.poops.length + this.run.hills.turns[2].x)]);
    const put = (obj: Img | Phaser.GameObjects.Sprite, x: number, sink: number, depth: number, hop = 0) => this.props.push({ obj: obj.setDepth(depth).setVisible(false), x, y: this.ground(x) + sink, hop });
    for (let x = -140, i = 0; x < RULE.length + 600; x += rnd.between(88, 150), i++) {
      if (Math.abs(x - RULE.start) < 110 || Math.abs(x - RULE.length) < 120) continue;
      const kind = i % 7 === 3 ? 'farol' : i % 7 === 5 ? 'banco' : `arbol${rnd.between(0, 2)}`;
      put(this.thing(kind).setOrigin(0.5, 0.97), x, 3, kind.startsWith('arbol') ? 8 : 10);
    }
    const crowd = LOCAL_WALKERS[BARRIO];
    const people = [-30, 0, 34, 118, 150, ...Array.from({ length: 22 }, (_, i) => 420 + i * 290 + rnd.between(-60, 60)), ...[-150, -118, -86, 84, 112, 146, 182, 214].map((d) => RULE.length + d)];
    people.forEach((x, i) => {
      const key = TEX.npc(crowd[i % crowd.length]);
      if (!this.textures.exists(key)) return;
      put(standUp(this.add.sprite(0, 0, key, this.textures.get(key).has('quieto') ? 'quieto' : 'walk0'), { x: 0.5, y: 1 }).setFlipX(i % 2 === 0), x, 3, 12, 1 + (i % 5));
    });
    put(this.thing('largada').setOrigin(0.5, 0.985), RULE.start + 18, 4, 14);
    put(this.thing('llegada').setOrigin(0.5, 0.985), RULE.length, 4, 14);
    for (const dx of [640, 668, 654]) put(this.thing('fardo').setOrigin(0.5, 0.93), RULE.length + dx, dx === 654 ? -18 : 4, 24);
  }

  private createRace(): void {
    const { run } = this;
    this.poopViews = run.poops.map((p, i) => {
      const a = URBAN_ART[POOPS[i % POOPS.length]];
      return this.add.image(p.x, this.ground(p.x) + LANE + 1, URBAN_KEYS.urbanos, a.frame).setOrigin(0.5, 0.92).setScale(1.1 / a.ppu).setRotation(-Math.atan(run.hills.slope(p.x))).setDepth(40);
    });
    this.coinViews = run.coinSpots.map((c, i) => fitToTexture(this.add.sprite(c.x, this.ground(c.x) + LANE - c.z - 8, TEX.coin)).setDepth(41).play({ key: COIN_SPIN.key, startFrame: i % 4 }));
    this.rivals = RULE.rivals.map((_, i) => this.cart('rivales', `rival${i}-va`, 30 + i));
    this.me = this.cart('yo', 'va', 50);
  }

  private cart(sheet: 'yo' | 'rivales', frame: string, depth: number): Cart {
    return {
      body: standUp(this.add.sprite(0, 0, art(sheet), frame), { x: 32 / 76, y: 56 / 62 }).setDepth(depth),
      wheels: AXLES.map(() => this.thing('ruleman').setDepth(depth + 0.5)),
      spin: 0,
      tilt: 0,
    };
  }

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 62, 26, 5).fillRoundedRect(72, 4, 226, 26, 5).fillRoundedRect(304, 4, 72, 26, 5).fillRoundedRect(382, 4, 56, 26, 5);
    this.placeText = addText(this, 35, 17, '', { ...HUD, scale: 2, origin: 0.5, color: 0xffd23f });
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.speedText = addText(this, 340, 17, '', { ...HUD, origin: 0.5, color: 0xffffff });
    fitToTexture(this.add.image(396, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 408, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
  }

  // ---------------------------------------------------------------- jugar

  private get holding(): boolean {
    const { keys } = this.controls;
    return keys.isHeld('jump') || keys.isHeld('down') || this.input.manager.pointers.some((p) => p.isDown);
  }

  protected advance(dt: number): void {
    for (const e of this.run.step(dt, { hold: this.holding })) this.react(e);
  }

  private react(e: RuleEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'hop':
        audio.play('jump');
        break;
      case 'takeoff':
        if (run.speed > 170) audio.play('dash');
        break;
      case 'land':
        audio.play(e.quality === 'hard' ? 'plate' : 'land');
        this.puff(e.quality === 'hard' ? 9 : 5);
        if (e.quality === 'perfect') {
          audio.play('star', 1);
          this.say('¡CAÍDA PERFECTA!', 0x6fe07a);
        } else if (e.quality === 'hard') {
          this.ouch = 0.6;
          this.cameras.main.shake(150, 0.006);
          this.say('¡AY, LA COLA!', 0xff9a6a);
        }
        break;
      case 'coin':
        audio.play('coin');
        this.coinViews[e.id].setVisible(false);
        break;
      case 'poop': {
        audio.play('splat');
        this.say('¡PUAJ! RUEDAS PEGAJOSAS', 0xff7a5a);
        const v = this.poopViews[e.id];
        v.setScale(v.scaleX * 1.3, v.scaleY * 0.35);
        break;
      }
      case 'pass':
        audio.play(e.ahead ? 'whistle' : 'warning');
        if (e.ahead) this.say(run.place === 1 ? '¡VAS PRIMERO!' : '¡LO PASASTE!', 0xffe14d);
        break;
      case 'rival':
        if (e.place < RULE.rivals.length) this.shout(`YA LLEGÓ EL ${PLACES[e.place - 1]}`, 0xffffff, 1);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'late':
        this.finish(false);
        break;
    }
  }

  private say(text: string, color: number): void {
    const t = addText(this, GAME_WIDTH / 2, 52, text, { ...HUD, scale: 1, origin: 0.5, color });
    this.tweens.add({ targets: t, y: 42, duration: 900, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 640, duration: 260 });
  }

  private puff(n: number): void {
    const { run } = this;
    const y = this.ground(run.x) + LANE;
    for (let i = 0; i < n; i++) {
      const s = this.thing('polvito', run.x - 8 + Math.random() * 20, y).setDepth(49);
      const k = s.scale * (0.5 + Math.random() * 0.7);
      s.setScale(k);
      this.tweens.add({ targets: s, x: s.x - 10 - Math.random() * 30, y: y - 4 - Math.random() * 14, scale: k * 1.7, alpha: 0, duration: 340 + Math.random() * 260, onComplete: () => s.destroy() });
    }
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.endX = run.x;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    if (won) {
      audio.play('victory');
      for (let i = 0; i < 44; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(CONFETTI[i % CONFETTI.length]).setScrollFactor(0).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 170 + Math.random() * 100, angle: 500, delay: Math.random() * 500, duration: 1500 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    } else audio.play('whistle');
    this.time.delayedCall(won ? 2300 : 1500, () => {
      const detail = `${won ? `TIEMPO ${run.time.toFixed(1).replace('.', ',')} S` : `TE FALTARON ${Math.ceil((RULE.length - run.x) / 20)} METROS`} · SORETES ${run.poopsHit} · MONEDAS ${run.coins}`;
      this.showResult({ title: won ? T.wins[run.place - 1] : T.lost, color: won ? 0x6fe07a : 0x8fd8ff, stars: run.stars, detail, y: 106 });
    });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- dibujar

  /** Dónde se dibuja el carrito: después de la llegada sigue de largo y frena solo. */
  private get here(): { x: number; y: number; v: number } {
    const { run } = this;
    if (this.state !== 'end') return { x: run.x, y: -run.y, v: run.speed };
    const secs = 2.4;
    const t = Math.min(secs, this.after);
    const from = Math.min(run.vx, 330);
    const x = this.endX + from * (t - (t * t) / (2 * secs));
    // Lo que venía volando baja enseguida.
    const high = Math.max(0, run.high - 90 * this.after);
    return { x, y: this.ground(x) - high, v: from * (1 - t / secs) };
  }

  protected draw(dt: number): void {
    const { run } = this;
    if (this.state === 'end') this.after += dt;
    this.ouch = Math.max(0, this.ouch - dt);
    const { x, y, v } = this.here;
    // Más rápido, más se ve de lo que viene.
    const ease = (r: number) => (dt ? Math.min(1, dt * r) : 1);
    this.lookX += v * dt * 0.98 + (x - SCREEN.x + Math.max(0, v - 150) * 0.12 - this.lookX - v * dt * 0.98) * ease(4);
    const g = this.ground(x + 50);
    const wantY = Math.min(g - SCREEN.y, y - 82);
    this.lookY += (wantY - this.lookY) * ease(5);
    this.cameras.main.setScroll(this.lookX, this.lookY);
    const left = this.lookX;

    this.sky?.update(dt, left * 0.2);
    this.trees.forEach((t, i) => t.setPosition(i * TILE - ((left * 0.32) % TILE), 84 - Phaser.Math.Clamp(this.lookY * 0.06, -10, 14)));
    for (const s of this.grass) s.rope.setVisible(s.x + TILE > left - 10 && s.x < left + GAME_WIDTH + 10);
    for (const p of this.props) {
      const near = p.x > left - 90 && p.x < left + GAME_WIDTH + 90;
      p.obj.setVisible(near);
      if (near) p.obj.setPosition(p.x, p.y - (p.hop ? 4 * Math.abs(Math.sin(this.clock * 6 + p.hop)) : 0));
    }
    this.drawMe(dt, x, y, v);
    this.rivals.forEach((r, i) => this.drawRival(r, i, dt));
    this.drawHud();
    if (this.state !== 'ride' || !run.grounded || run.speed < 150) return;
    this.dust += dt * run.speed;
    if (this.dust > 60) {
      this.dust = 0;
      this.puff(1);
    }
  }

  private place(cart: Cart, frame: string, x: number, y: number, tilt: number, v: number, dt: number): void {
    cart.tilt += (tilt - cart.tilt) * (dt ? Math.min(1, dt * 14) : 1);
    cart.spin += (v * dt) / WHEEL;
    const a = -cart.tilt;
    cart.body.setFrame(frame, true, false).setPosition(x, y + LANE).setRotation(a);
    cart.wheels.forEach((w, i) => w.setPosition(x + AXLES[i] * Math.cos(a) + WHEEL * Math.sin(a), y + LANE + AXLES[i] * Math.sin(a) - WHEEL * Math.cos(a)).setRotation(cart.spin));
  }

  private drawMe(dt: number, x: number, y: number, v: number): void {
    const { run } = this;
    let frame = 'va';
    if (this.state === 'end') frame = run.phase === 'won' ? 'vuela' : 'triste';
    else if (run.sticky > 0) frame = 'asco';
    else if (this.ouch > 0) frame = 'golpe';
    else if (run.hold) frame = 'peso';
    else if (!run.grounded && run.high > 9) frame = 'vuela';
    const tilt = this.state === 'end' ? Math.atan(run.hills.slope(x)) : run.tilt;
    this.place(this.me, frame, x, y, tilt, v, dt);
    const tint = run.sticky > 0 && this.state === 'ride' ? 0xb98a5a : 0xffffff;
    this.me.wheels.forEach((w) => w.setTint(tint));
  }

  /** Los rivales van solos: saltan en las crestas cuando vienen rápido. */
  private drawRival(cart: Cart, i: number, dt: number): void {
    const { run } = this;
    const time = run.time + (this.state === 'end' ? this.after : 0);
    const x = Math.min(RULE.length + 250 + i * 70, run.rivalX(i, time));
    const v = x >= RULE.length + 250 + i * 70 ? 0 : (run.rivalX(i, time + 0.05) - run.rivalX(i, time)) * 20;
    const slope = run.hills.slope(x);
    const before = run.hills.slope(x - 40);
    const fly = v > 120 && before > 0.05 && slope < before ? Math.min(12, (before - slope) * 26) : 0;
    const frame = fly > 6 ? 'vuela' : slope < -0.12 ? 'peso' : 'va';
    this.place(cart, `rival${i}-${frame}`, x, this.ground(x) - 1 - fly, Math.atan(slope), v, dt);
    const near = x > this.lookX - 60 && x < this.lookX + GAME_WIDTH + 60;
    [cart.body, ...cart.wheels].forEach((o) => o.setVisible(near));
  }

  private drawHud(): void {
    const { run, bar } = this;
    this.placeText.setText(PLACES[run.place - 1]).setTint(run.place === 1 ? 0x6fe07a : run.place === 4 ? 0xff8a6a : 0xffd23f);
    this.coinText.setText(String(run.coins));
    this.speedText.setText(`${Math.round(run.speed / 8)} KM/H`);
    const at = (x: number) => 82 + 200 * Phaser.Math.Clamp((x - RULE.start) / (RULE.length - RULE.start), 0, 1);
    bar.clear().fillStyle(0xffffff, 0.35).fillRoundedRect(82, 15.5, 200, 3, 1.5);
    for (let i = 0; i < 6; i++) bar.fillStyle(i % 2 ? 0x2b2734 : 0xffffff, 1).fillRect(284 + (i % 2) * 3, 11 + Math.floor(i / 2) * 4, 3, 4).fillStyle(i % 2 ? 0xffffff : 0x2b2734, 1).fillRect(287 - (i % 2) * 3, 11 + Math.floor(i / 2) * 4, 3, 4);
    RULE.rivals.forEach((_, i) => bar.fillStyle(RIVAL_COLORS[i], 1).fillCircle(at(run.rivalX(i)), 17, 3.4));
    bar.fillStyle(0xffffff, 1).fillCircle(at(run.x), 17, 5).fillStyle(0xe8443a, 1).fillCircle(at(run.x), 17, 3.8);
  }
}
