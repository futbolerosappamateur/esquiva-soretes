import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import { localPeople, type ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { ENVIRONMENTS } from '../data/environments';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { GruaRun, type Crate, type GruaEvent } from '../grua/GruaRun';
import { GRUA } from '../grua/gruaTuning';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'cosas'] as const;
const PIECES = ['fondo', 'agua', 'muelle'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof PIECES)[number]) => `grua-${name}`;
const BARRIO = 'puerto-madero';
const GROUPS: ArtGroup[] = ['people', 'level', ...localPeople(BARRIO)];
const BIRD = 'paloma';
const { barge, box, cable, trolley, truck } = GRUA;
/** El piso del muelle, dónde se para quien maneja y el piso del camión. */
const DOCK = 222;
const ME = 127;
const BED = 207;
/** Del centro del contenedor al gancho. */
const HOOK = box.h / 2 + 9;
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0x4fae6a];

const T = {
  title: 'LA GRÚA DEL PUERTO',
  how: 'CARGÁ LA BARCAZA ANTES DE QUE ZARPE, SIN QUE SE LADEE',
  keys: 'IZQUIERDA Y DERECHA: MOVÉS LA GRÚA · ESPACIO: SOLTÁS\nREPARTÍ EL PESO: LOS DE LA PESA VALEN DOBLE',
  touch: 'JOYSTICK: MOVÉS LA GRÚA · BOTÓN: SOLTÁS\nREPARTÍ EL PESO: LOS DE LA PESA VALEN DOBLE',
  won: '¡LEVEN ANCLAS!',
  lost: 'LA BARCAZA ZARPÓ SIN CARGA',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Puerto Madero: la grúa que carga la barcaza (suelto, con
 * ?prueba=grua, en desarrollo o con ?debug). La mecánica está en src/grua; acá
 * sólo se dibuja y suena.
 */
export class GruaScene extends EspecialScene {
  private run!: GruaRun;
  private sky: ClaySky | null = null;
  private me!: Phaser.GameObjects.Sprite;
  private trolley!: Img;
  private hook!: Img;
  private lines!: Phaser.GameObjects.Graphics;
  private guide!: Phaser.GameObjects.Graphics;
  private ship!: Phaser.GameObjects.Container;
  private captain!: Phaser.GameObjects.Sprite;
  private water!: Img;
  private sock!: Img;
  private bird!: Img;
  private crates = new Map<number, Phaser.GameObjects.Container>();
  private coinText!: Phaser.GameObjects.BitmapText;
  private cargoText!: Phaser.GameObjects.BitmapText;
  private timeText!: Phaser.GameObjects.BitmapText;
  private hint!: Phaser.GameObjects.BitmapText;
  private gauge!: Phaser.GameObjects.Graphics;
  /** La cara de quien maneja, y lo que le queda (s). */
  private mood: { frame: string; left: number } = { frame: '', left: 0 };
  private tilt = 0;
  private sail = 0;
  private lastTick = 0;
  private said: Phaser.GameObjects.BitmapText | null = null;

  constructor() {
    super(SCENES.GRUA);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/grua/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of PIECES) if (!this.textures.exists(art(name))) this.load.image(art(name), url(name));
    loadAnimalArt(this, [BIRD]);
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const name of PIECES) this.textures.get(art(name)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const name of [...SHEETS, ...PIECES]) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { crates: new Map(), mood: { frame: '', left: 0 }, tilt: 0, sail: 0, lastTick: 0, said: null });
    this.run = new GruaRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#9fd4f0');
    this.createPort();
    this.createHud();
    this.showIntro({ ...T, y: 112 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  private createPort(): void {
    this.sky = addClaySky(this, ENVIRONMENTS.day);
    fitToTexture(this.add.image(0, 0, art('fondo'))).setOrigin(0).setDepth(2);
    this.sock = this.thing('manga0', 0, 0, 3);
    this.sock.setScale(this.sock.scale * 0.66).setOrigin(0.16, 1);
    // La barcaza y todo lo que lleva: se mueven juntos. El cero es el medio de la cubierta.
    const hull = this.thing('barcaza', 0, -12).setOrigin(0.5, 0);
    const cabin = this.thing('casilla', 107, 3).setOrigin(0.5, 1);
    cabin.setScale(cabin.scale * 0.86);
    const key = TEX.npc('capitan');
    this.captain = standUp(this.add.sprite(-104, 2, key, this.textures.get(key).has('quieto') ? 'quieto' : 'walk0'), { x: 0.5, y: 1 });
    this.ship = this.add.container(barge.x, barge.deck, [cabin, this.captain, hull]).setDepth(6);
    this.water = fitToTexture(this.add.image(-20, 235, art('agua'))).setOrigin(0).setDepth(12);
    fitToTexture(this.add.image(0, DOCK - 5, art('muelle'))).setOrigin(0).setDepth(14);
    this.thing('camion', truck.x - 36, DOCK + 1.4, 15).setOrigin(0, 1);
    this.me = standUp(this.add.sprite(ME, DOCK + 2, art('yo'), 'base'), { x: 0.5, y: 1 }).setDepth(17);
    this.guide = this.add.graphics().setDepth(7);
    this.lines = this.add.graphics().setDepth(18);
    this.trolley = this.thing('carro', 0, trolley.y, 20);
    this.hook = this.thing('gancho', 0, 0, 20).setOrigin(0.5, 0.2);
    const a = ANIMAL_ART[BIRD];
    this.bird = this.add.image(0, 0, a.key, a.anims.volar.frames[0]).setOrigin(a.anchor.x / a.canvas.w, 0.6).setScale(2.1 / ANIMAL_PPU).setDepth(22).setVisible(false);
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 56, 24, 5).fillRoundedRect(66, 4, 78, 24, 5).fillRoundedRect(186, 4, 108, 24, 5).fillRoundedRect(362, 4, 72, 24, 5);
    fitToTexture(this.add.image(17, 16, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 29, 16, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.cargoText = addText(this, 105, 16, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.timeText = addText(this, 398, 16, '', { ...HUD, scale: 2, origin: 0.5, color: 0xffffff });
    this.gauge = this.add.graphics().setDepth(DEPTH.overlay);
    this.hint = addText(this, 282, 259, '', { ...HUD, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  /** El dibujo de un contenedor: el mismo mientras cuelga, cae y queda apilado. */
  private crate(c: Crate): Phaser.GameObjects.Container {
    let box = this.crates.get(c.id);
    if (!box) {
      box = this.add.container(0, 0, [this.thing(`${c.weight > 1 ? 'pesada' : 'caja'}${c.id % 4}`)]);
      this.crates.set(c.id, box);
    }
    if (c.dirty && box.length < 2) box.add(this.thing('mancha', c.id % 2 ? -7 : 7, -6));
    return box;
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, drop: press })) this.react(e);
  }

  private react(e: GruaEvent): void {
    switch (e.type) {
      case 'grab':
        audio.play('click');
        break;
      case 'drop':
        audio.play('jump');
        this.face('suelta', 0.5);
        break;
      case 'land': {
        const { crate } = e;
        audio.play('land');
        this.cameras.main.shake(80, crate.weight > 1 ? 0.005 : 0.0025);
        this.dust(this.run.slotX(crate.column), this.run.rowY(crate.row) + box.h / 2);
        // Pasa a viajar con la barcaza, detrás de la borda.
        const sprite = this.crate(crate).setRotation(0);
        this.ship.addAt(sprite, this.ship.length - 1);
        sprite.setPosition((crate.column - 1.5) * barge.pitch + crate.off, -box.h * (crate.row + 0.5));
        if (crate.perfect) {
          audio.play('star', Math.min(4, this.run.perfects - 1));
          this.say('¡PERFECTO!', 0xffd23f, 2);
        } else audio.play('coin', this.run.stack.length % 8);
        break;
      }
      case 'miss':
        audio.play('bleh');
        this.face('uy', 1);
        this.say('¡AL AGUA!', 0xff9a6a, 2);
        break;
      case 'slide':
        audio.play('bleh');
        this.face('uy', 1);
        this.say('¡SE LADEA!', 0xff9a6a, 2);
        this.cameras.main.shake(160, 0.005);
        break;
      case 'splash':
        audio.play('splat');
        this.splash(e.x);
        break;
      case 'bump':
        audio.play('splat');
        this.face('uy', 0.8);
        this.say('¡PALOMA!', 0xffe9b0, 2);
        break;
      case 'warn':
        audio.play('warning');
        this.say('VIENE VIENTO', 0xbfe6ff);
        break;
      case 'wind':
        audio.play('dash');
        break;
      case 'win':
        this.finish(true);
        break;
      case 'late':
        this.finish(false);
        break;
    }
  }

  private face(frame: string, left: number): void {
    this.mood = { frame, left };
  }

  private dust(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1;
      const dot = this.add.circle(x + side * 20, y, 1.5 + Math.random(), 0xfff6e0).setDepth(13);
      this.tweens.add({ targets: dot, x: dot.x + side * (6 + Math.random() * 10), y: y - 4 - Math.random() * 6, alpha: 0, duration: 320, onComplete: () => dot.destroy() });
    }
  }

  private splash(x: number): void {
    for (let i = 0; i < 16; i++) {
      const dot = this.add.circle(x + (Math.random() - 0.5) * 34, 242, 1.4 + Math.random() * 1.8, i % 3 ? 0xd8f4fa : 0x7cc4d8).setDepth(13);
      const up = 14 + Math.random() * 30;
      this.tweens.add({ targets: dot, x: dot.x + (Math.random() - 0.5) * 40, duration: 560 });
      this.tweens.chain({ targets: dot, tweens: [{ y: 242 - up, duration: 240, ease: 'Quad.out' }, { y: 250, duration: 320, ease: 'Quad.in' }], onComplete: () => dot.destroy() });
    }
  }

  private say(text: string, color: number, scale = 1): void {
    // Si justo pasan dos cosas, queda la última.
    if (this.said?.active) this.said.setVisible(false);
    const t = (this.said = addText(this, GAME_WIDTH / 2, 84, text, { ...HUD, scale, origin: 0.5, color }));
    this.tweens.add({ targets: t, y: 74, duration: 900, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 640, duration: 260 });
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
    // La barcaza se va, con o sin carga.
    this.tweens.add({ targets: this, sail: 300, delay: 700, duration: 4200, ease: 'Sine.in' });
    this.time.delayedCall(won ? 1900 : 1500, () => {
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail: `CARGADOS ${run.stack.length} · PERFECTOS ${run.perfects} · AL AGUA ${run.lost}`, y: 116 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    this.sky?.update(dt, 0);
    this.drawShip(dt);
    this.drawCrane();
    this.drawGuide();
    this.drawBird();
    this.drawMe(dt);
    const wind = run.push !== 0 && this.state === 'ride';
    const frame = wind || run.wind ? 'manga1' : 'manga0';
    if (this.sock.frame.name !== frame) this.sock.setFrame(frame, false, false);
    const dir = run.wind?.dir ?? 1;
    this.sock.setPosition(164, 32).setFlipX(dir < 0).setOrigin(dir < 0 ? 0.84 : 0.16, 1).setAlpha(run.wind && !wind ? 0.6 + 0.4 * Math.sin(this.clock * 20) : 1);
    this.drawHud();
  }

  private drawHud(): void {
    const { run } = this;
    this.coinText.setText(String(run.coins));
    this.cargoText.setText(`CARGA ${run.stack.length}/${GRUA.goal}`);
    const left = Math.ceil(run.left);
    this.timeText.setText(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`).setTint(left <= 15 ? 0xff8a6a : 0xffffff);
    if (this.state === 'ride' && left <= 10 && left !== this.lastTick) audio.play('click');
    this.lastTick = left;
    // La balanza: la aguja se corre para el lado cargado.
    const g = this.gauge.clear();
    const k = Phaser.Math.Clamp(this.tilt / GRUA.balance, -1, 1);
    g.fillStyle(0xe8563f).fillRoundedRect(194, 13, 92, 6, 3).fillStyle(0xffd23f).fillRect(208, 13, 64, 6).fillStyle(0x6fe07a).fillRect(224, 13, 32, 6);
    g.fillStyle(0xffffff).fillTriangle(240 + k * 42 - 5, 24, 240 + k * 42 + 5, 24, 240 + k * 42, 15).fillRect(239 + k * 42, 9, 2, 10);
    // Los primeros viajes se explican con palabras.
    const words = run.grabbing > 0 || run.stack.length > 1 ? '' : !run.load ? (run.lost || run.stack.length ? 'VOLVÉ AL CAMIÓN A BUSCAR OTRO' : '') : run.loadX < GRUA.dock ? 'LLEVALO HASTA LA BARCAZA' : 'ESPERÁ A QUE SE HAMAQUE MENOS Y SOLTÁ';
    this.hint.setVisible(this.state === 'ride').setText(words);
  }

  private drawShip(dt: number): void {
    const { run } = this;
    this.tilt += (run.moment - this.tilt) * Math.min(1, dt * 3);
    const drift = run.drift + this.sail;
    const bob = Math.sin(this.clock * 1.7) * 0.8;
    this.ship.setPosition(barge.x + drift, barge.deck + bob).setRotation(Phaser.Math.DegToRad(this.tilt * 0.8 + Math.sin(this.clock * 1.1) * 0.25));
    this.water.setX(-20 + 14 * Math.sin(this.clock * 0.5));
    for (const c of run.falling) {
      this.crate(c).setPosition(c.x, c.y).setDepth(c.lost ? 10 : 8).setRotation(c.lost ? this.crate(c).rotation + dt * Math.sign(c.vx) * 3 : this.crate(c).rotation * (1 - Math.min(1, dt * 8)));
    }
    // Lo que ya se hundió.
    const alive = new Set([run.load?.id, run.next.id, ...run.falling.map((c) => c.id), ...run.stack.map((c) => c.id)]);
    for (const [id, sprite] of this.crates) if (!alive.has(id)) {
      sprite.destroy();
      this.crates.delete(id);
    }
  }

  private drawCrane(): void {
    const { run } = this;
    // Al enganchar, el cable baja hasta el camión y vuelve a subir con la carga.
    const k = run.grabbing > 0 ? 1 - run.grabbing / truck.grab : 0;
    const reach = BED - box.h / 2 - trolley.y;
    const length = cable.length + (reach - cable.length) * Math.sin(Math.PI * k);
    const [sin, cos] = [Math.sin(run.angle), Math.cos(run.angle)];
    const at = (d: number): [number, number] => [run.x + d * sin, trolley.y + d * cos];
    const [hx, hy] = at(length - HOOK);
    this.lines.clear().lineStyle(1.6, 0x2f2b38).lineBetween(run.x + 2 * cos, trolley.y + 6, hx + 2 * cos, hy).lineBetween(run.x - 2 * cos, trolley.y + 6, hx - 2 * cos, hy);
    this.trolley.setPosition(run.x, trolley.y - 1);
    this.hook.setPosition(hx, hy).setRotation(-run.angle);
    const hung = run.load ?? (k > 0.5 ? run.next : null);
    if (hung) {
      const [x, y] = at(length);
      this.crate(hung).setPosition(x, y).setRotation(-run.angle).setDepth(19);
      // Las eslingas, del gancho a las dos puntas.
      const [ux, uy] = at(length - box.h / 2);
      this.lines.lineStyle(1.2, 0x2f2b38).lineBetween(hx, hy + 6, ux - 17 * cos, uy + 17 * sin).lineBetween(hx, hy + 6, ux + 17 * cos, uy - 17 * sin);
    }
    if (hung !== run.next) this.crate(run.next).setPosition(truck.x, BED - box.h / 2).setRotation(0).setDepth(16);
  }

  /** A plomo de la carga, y qué columnas se la bancan. */
  private drawGuide(): void {
    const { run } = this;
    const g = this.guide.clear();
    if (this.state !== 'ride' || !run.load) return;
    for (let i = 0; i < barge.columns; i++) {
      const row = run.height(i);
      const ok = row < barge.rows && run.holds(i, run.load.weight);
      const x = run.slotX(i);
      const y = run.rowY(row) + box.h / 2 - 5 + Math.sin(this.clock * 6) * 1.2;
      if (ok) g.fillStyle(0x3fc05a).fillTriangle(x - 6, y - 7, x + 6, y - 7, x, y);
      else g.lineStyle(3, 0xe8483a).lineBetween(x - 4, y - 8, x + 4, y).lineBetween(x + 4, y - 8, x - 4, y);
    }
    if (run.loadX < GRUA.dock) return;
    const near = [0, 1, 2, 3].filter((i) => Math.abs(run.loadX - run.slotX(i)) < barge.pitch / 2);
    const end = near.length ? run.rowY(run.height(near[0])) + box.h / 2 : 240;
    g.fillStyle(0xffffff, 0.75);
    for (let y = run.loadY + 14; y < end; y += 7) g.fillRect(run.loadX - 0.7, y, 1.4, 3.6);
  }

  private drawBird(): void {
    const p = this.run.pigeon;
    this.bird.setVisible(!!p);
    if (!p) return;
    const wings = ANIMAL_ART[BIRD].anims.volar;
    const up = p.scared ? 26 * Math.min(1, Math.abs(p.x - this.run.loadX) / 90) : 0;
    this.bird.setPosition(p.x, GRUA.pigeon.y - up + Math.sin(this.clock * 9) * 2).setFrame(wings.frames[Math.floor(this.clock * (p.scared ? 26 : 16)) % wings.frames.length], false, false).setFlipX(p.dir < 0);
  }

  private drawMe(dt: number): void {
    const { run, me } = this;
    this.mood.left = Math.max(0, this.mood.left - dt);
    let frame = 'base';
    if (this.state === 'end') frame = run.phase === 'won' ? `gana${Math.floor(this.clock * 5) % 2}` : 'triste';
    else if (this.mood.left > 0) frame = this.mood.frame;
    else if (Math.abs(run.v) > 12) frame = run.v < 0 ? 'izq' : 'der';
    if (me.frame.name !== frame) me.setFrame(frame, false, false);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): GruaRun {
    return this.run;
  }
}
