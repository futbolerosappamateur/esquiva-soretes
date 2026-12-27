import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import { localPeople, type ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { CORREO } from '../correo/correoTuning';
import { CorreoRun, type CorreoEvent, type Roof } from '../correo/CorreoRun';
import { ENVIRONMENTS } from '../data/environments';
import { LOCAL_WALKERS } from '../data/people';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['avion', 'edificios', 'cosas'] as const;
type Sheet = (typeof SHEETS)[number];
const art = (name: Sheet) => `correo-${name}`;
const BACKS = ['calle', 'fondo'] as const;
const back = (name: (typeof BACKS)[number]) => `correo-${name}`;
const BARRIO = 'villa-lugano';
const GROUPS: ArtGroup[] = ['people', 'level', ...localPeople(BARRIO)];
const TILE = 480;
/** La vereda, y dónde queda el avión en la pantalla. */
const STREET = 244;
const SCREEN_X = 128;
/** Lo que sobresale el dibujo de un edificio para arriba del techo. */
const ROOF_IN_ART = 26;
/** La hélice, desde el centro del avión. */
const NOSE = 24.6;
/** La gente se ve chica: el barrio se mira desde el aire. */
const SMALL = 0.52;
/** El aterrizaje: cuánto dura y hasta dónde carretea. */
const LANDING = { secs: 3, far: 300 };
const HANGAR = CORREO.length + 330;
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0xff8fb0];

const T = {
  title: 'EL CORREO AÉREO',
  how: 'TIRÁ LAS ENCOMIENDAS EN LOS TECHOS DONDE LAS ESPERAN',
  keys: 'FLECHAS: VOLÁS · ESPACIO: TIRÁS UNA ENCOMIENDA\nTIRALA ANTES DE LLEGAR, Y DESDE BIEN ALTO',
  touch: 'IZQUIERDA: VOLÁS · DERECHA: TIRÁS UNA ENCOMIENDA\nTIRALA ANTES DE LLEGAR, Y DESDE BIEN ALTO',
  won: '¡CORREO ENTREGADO!',
  lost: 'QUEDARON MUCHOS ESPERANDO',
};

type Img = Phaser.GameObjects.Image;
interface Waiting {
  sprite: Phaser.GameObjects.Sprite;
  y: number;
}

/**
 * El segundo especial de Villa Lugano, donde volaron los primeros aviones: el
 * correo aéreo (suelto, con ?prueba=correo, en desarrollo o con ?debug). La
 * mecánica está en src/correo; acá sólo se dibuja y suena.
 */
export class CorreoScene extends EspecialScene {
  private run!: CorreoRun;
  private sky: ClaySky | null = null;
  private rows: { imgs: Img[]; pace: number }[] = [];
  private scenery: { obj: Img; w: number }[] = [];
  private waiting: Waiting[] = [];
  private flocks: Img[][] = [];
  private coinViews: Phaser.GameObjects.Sprite[] = [];
  private parcels = new Map<number, Img>();
  private plane!: Phaser.GameObjects.Sprite;
  private prop!: Img;
  private pointer!: Img;
  private aim!: Img;
  private sock!: Img;
  private bar!: Phaser.GameObjects.Graphics;
  private leftText!: Phaser.GameObjects.BitmapText;
  private goalText!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private throwing = 0;
  private tilt = 0;
  private after = 0;

  constructor() {
    super(SCENES.CORREO);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/correo/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of BACKS) if (!this.textures.exists(back(name))) this.load.image(back(name), url(name));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const name of BACKS) this.textures.get(back(name)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [...BACKS.map(back), ...SHEETS.map(art)]) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { rows: [], scenery: [], waiting: [], flocks: [], coinViews: [], parcels: new Map(), throwing: 0, tilt: 0, after: 0 });
    this.run = new CorreoRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#9fd4f0');
    this.createTown();
    this.createFlight();
    this.createHud();
    this.showIntro({ ...T, y: 184 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, sheet: Sheet = 'cosas'): Img {
    return fitToTexture(this.add.image(x, y, art(sheet), frame));
  }

  private createTown(): void {
    const before = this.children.length;
    this.sky = addClaySky(this, ENVIRONMENTS.spring);
    // La ciudad queda más abajo, detrás de los monoblocks.
    for (const o of this.children.list.slice(before) as Img[]) if (o.depth === DEPTH.skyline) o.setY(STREET - 52 - o.displayHeight);
    const row = (name: (typeof BACKS)[number], y: number, depth: number, pace: number) =>
      this.rows.push({ pace, imgs: [0, 1].map(() => fitToTexture(this.add.image(0, y, back(name))).setOrigin(0).setScrollFactor(0).setDepth(depth)) });
    row('fondo', STREET - 148, DEPTH.skyline + 1, 0.35);
    row('calle', STREET, 20, 1);

    this.rows[0].imgs.forEach((o) => o.setTint(0xb9cfe6));

    const put = (frame: string, x: number, depth: number, y = STREET + 3) => {
      const obj = this.thing(frame, x, y, 'edificios').setOrigin(0.5, 1).setDepth(depth);
      this.scenery.push({ obj, w: obj.displayWidth / 2 });
      return obj;
    };
    const { run } = this;
    const crowd = LOCAL_WALKERS[BARRIO];
    for (const r of run.roofs) {
      const kind = (CORREO.targets.high as readonly number[]).indexOf(r.high);
      this.scenery.push({ obj: this.thing(`edificio${kind}`, r.x, STREET - r.high - ROOF_IN_ART, 'edificios').setOrigin(0.5, 0).setDepth(18), w: 46 });
      const key = TEX.npc(crowd[r.id % crowd.length]);
      const y = STREET - r.high + 1;
      const sprite = standUp(this.add.sprite(r.x + r.half + 7, y, key, this.textures.get(key).has('quieto') ? 'quieto' : 'walk0'), { x: 0.5, y: 1 }).setDepth(17).setFlipX(true);
      sprite.setScale(sprite.scaleX * SMALL);
      this.waiting.push({ sprite, y });
    }
    // Entre edificio y edificio, casitas y árboles.
    const rnd = new Phaser.Math.RandomDataGenerator([String(run.roofs[0].x)]);
    for (let x = -100, i = 0; x < CORREO.length + 180; x += rnd.between(48, 74), i++) {
      if (run.roofs.some((r) => Math.abs(r.x - x) < 84)) continue;
      put(i % 3 === 1 ? `casita${rnd.between(0, 2)}` : `arbolito${rnd.between(0, 1)}`, x, 12 + (i % 3 === 1 ? 1 : 0));
    }
    put('hangar', HANGAR, 14);
    this.thing('manga', HANGAR + 96, STREET - 78).setOrigin(0.08, 0.5).setDepth(15);
    this.add.rectangle(HANGAR + 95, STREET + 2, 2.4, 82, 0xf4f0f8).setOrigin(0.5, 1).setDepth(14);
  }

  private createFlight(): void {
    const { run } = this;
    this.flocks = run.flocks.map(() => [0, 1, 2].map((i) => this.thing('paloma0').setFlipX(true).setDepth(60 + i).setVisible(false)));
    this.coinViews = run.coinSpots.map((c, i) => fitToTexture(this.add.sprite(c.x, STREET - c.z, TEX.coin)).setDepth(41).play({ key: COIN_SPIN.key, startFrame: i % 4 }));
    this.pointer = this.thing('flecha').setRotation(Math.PI).setDepth(45);
    this.aim = this.thing('mira').setDepth(46).setVisible(false);
    this.plane = standUp(this.add.sprite(0, 0, art('avion'), 'va'), { x: 36 / 76, y: 36 / 60 }).setDepth(70);
    this.prop = this.thing('helice').setDepth(71);
  }

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 56, 26, 5).fillRoundedRect(66, 4, 216, 26, 5).fillRoundedRect(288, 4, 88, 26, 5).fillRoundedRect(382, 4, 56, 26, 5);
    this.thing('caja', 18, 16).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.leftText = addText(this, 32, 17, '', { ...HUD, scale: 1, origin: [0, 0.5], color: 0xffffff });
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.goalText = addText(this, 246, 17, '', { ...HUD, scale: 1, origin: 0.5, color: 0xffd23f });
    addText(this, 296, 17, 'VIENTO', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.sock = this.thing('manga', 356, 14).setScrollFactor(0).setDepth(DEPTH.overlay);
    fitToTexture(this.add.image(396, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 408, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, y: this.controls.moveY, drop: jump })) this.react(e);
  }

  private react(e: CorreoEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'drop':
        audio.play('dash');
        this.throwing = 0.35;
        break;
      case 'empty':
        audio.play('warning');
        this.say('¡NO QUEDAN ENCOMIENDAS!', 0xff9a6a, run.x, run.z + 30);
        break;
      case 'deliver': {
        audio.play('star', e.bullseye ? 2 : 0);
        this.say(e.bullseye ? '¡JUSTO EN EL MEDIO!' : '¡LLEGÓ!', e.bullseye ? 0xffe14d : 0x6fe07a, e.x, e.z + 44);
        this.burst('estrella', e.x, e.z + 10, e.bullseye ? 9 : 5);
        this.thing('caja', e.x, STREET - e.z + 1).setOrigin(0.5, 0.95).setDepth(19);
        const goal = CORREO.stars.indexOf(run.delivered as (typeof CORREO.stars)[number]);
        if (goal >= 0) {
          audio.play('record');
          this.shout(goal ? '¡OTRA ESTRELLA!' : '¡YA ALCANZA PARA CUMPLIR!', 0xffd23f, 1);
        }
        break;
      }
      case 'lost':
        audio.play('plate');
        this.say(e.low ? '¡MUY BAJITO! NO SE ABRIÓ' : '¡UY!', 0xff9a6a, e.x, e.z + 22);
        this.burst('pluma', e.x, e.z + 6, 4);
        break;
      case 'missed':
        this.waiting[e.roof].sprite.setTint(0xb8b4c8);
        break;
      case 'bump':
        audio.play(e.what === 'roof' ? 'plate' : 'tangle');
        this.cameras.main.shake(180, 0.007);
        this.burst(e.what === 'roof' ? 'estrella' : 'pluma', run.x + 10, run.z, 9);
        this.say(e.what === 'roof' ? '¡EL TECHO!' : '¡LAS PALOMAS!', 0xff7a5a, run.x, run.z + 34);
        break;
      case 'coin':
        audio.play('coin');
        this.coinViews[e.id].setVisible(false);
        break;
      case 'wind':
        audio.play('whistle');
        this.say(e.wind > 0 ? 'VIENTO A FAVOR' : 'VIENTO EN CONTRA', 0x8fd8ff, run.x + 90, 176);
        break;
      case 'win':
      case 'late':
        this.finish(e.type === 'win');
        break;
    }
  }

  private say(text: string, color: number, x: number, z: number): void {
    const t = addText(this, x, Math.max(44, STREET - z), text, { origin: 0.5, depth: DEPTH.effects, color });
    this.tweens.add({ targets: t, y: t.y - 12, duration: 950, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 680, duration: 270 });
  }

  private burst(frame: string, x: number, z: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const s = this.thing(frame, x, STREET - z).setDepth(DEPTH.effects - 1);
      s.setScale(s.scale * 0.7);
      const a = Math.random() * Math.PI * 2;
      const far = 12 + Math.random() * 20;
      this.tweens.add({ targets: s, x: x + Math.cos(a) * far, y: s.y + Math.sin(a) * far, angle: 200, alpha: 0, duration: 420 + Math.random() * 300, ease: 'Quad.out', onComplete: () => s.destroy() });
    }
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    this.time.delayedCall(LANDING.secs * 550, () => audio.play('squeak'));
    this.time.delayedCall(LANDING.secs * 1000, () => {
      audio.play(won ? 'victory' : 'land');
      if (!won) return;
      for (let i = 0; i < 44; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(CONFETTI[i % CONFETTI.length]).setScrollFactor(0).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 170 + Math.random() * 90, angle: 500, delay: Math.random() * 400, duration: 1400 + Math.random() * 1200, onComplete: () => bit.destroy() });
      }
    });
    this.time.delayedCall(LANDING.secs * 1000 + 1100, () => {
      const detail = `ENTREGAS ${run.delivered} DE ${CORREO.targets.count} · EN EL MEDIO ${run.bullseyes} · MONEDAS ${run.coins}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0x8fd8ff, stars: run.stars, detail, y: 104 });
    });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- dibujar

  /** Dónde está el avión en el dibujo: al terminar aterriza al lado del hangar. */
  private get here(): { x: number; z: number; tilt: number; going: number } {
    const { run } = this;
    if (this.state !== 'end') return { x: run.x, z: run.z, tilt: -run.vz / 300, going: 1 };
    const t = Math.min(1, this.after / LANDING.secs);
    const down = Math.min(1, t / 0.55);
    const ease = down * down * (3 - 2 * down);
    // La pista queda delante de la vereda.
    return { x: run.x + LANDING.far * (1 - (1 - t) ** 2), z: run.z + (-1 - run.z) * ease, tilt: 0.22 * Math.sin(Math.PI * down) - (down === 1 ? 0 : 0.06), going: 1 - t };
  }

  protected draw(dt: number): void {
    const { run } = this;
    if (this.state === 'end') this.after += dt;
    this.throwing = Math.max(0, this.throwing - dt);
    const here = this.here;
    const left = here.x - SCREEN_X;
    this.cameras.main.setScroll(left, 0);
    this.sky?.update(dt, left * 0.12);
    for (const { imgs, pace } of this.rows) imgs.forEach((o, i) => o.setX(i * TILE - (((left * pace) % TILE) + TILE) % TILE));
    const seen = (x: number, w: number) => x + w > left - 10 && x - w < left + GAME_WIDTH + 10;
    for (const { obj, w } of this.scenery) obj.setVisible(seen(obj.x, w));
    this.drawWaiting(seen);
    this.drawFlocks(seen);
    run.coinSpots.forEach((c, i) => !run.taken.has(i) && this.coinViews[i].setVisible(seen(c.x, 10)));
    this.drawParcels();
    this.drawPlane(dt, here);
    this.drawHud();
  }

  private drawWaiting(seen: (x: number, w: number) => boolean): void {
    const { run } = this;
    const next = this.state === 'end' ? null : run.next;
    run.roofs.forEach((r, i) => {
      const { sprite, y } = this.waiting[i];
      const happy = r.got === 'yes' || r.got === 'bullseye';
      const hop = happy ? 6 * Math.abs(Math.sin(this.clock * 9)) : r === next ? 2.5 * Math.abs(Math.sin(this.clock * 6)) : 0;
      sprite.setVisible(seen(r.x, 60)).setY(y - hop);
    });
    this.pointer.setVisible(!!next);
    if (next) this.pointer.setPosition(next.x, STREET - next.high - 24 + 3 * Math.sin(this.clock * 6));
    this.drawAim(next);
  }

  /** En las primeras, una marca muestra dónde caería si se tira ahora. */
  private drawAim(next: Roof | null): void {
    const { run } = this;
    const on = this.state === 'ride' && !!next && next.id < CORREO.guided && next.x - run.x < 330 && run.parcels.length === 0;
    this.aim.setVisible(on);
    if (!on) return;
    const x = run.aim(next.high);
    const good = Math.abs(x - next.x) < next.half && run.highEnough(next.high);
    this.aim.setPosition(x, STREET - next.high - 4).setTint(good ? 0x6fe07a : run.highEnough(next.high) ? 0xffffff : 0xff7a5a).setAngle(this.clock * 90);
  }

  private drawFlocks(seen: (x: number, w: number) => boolean): void {
    const { run } = this;
    run.flocks.forEach((f, id) => {
      const { x, z } = run.flockAt(f);
      const near = seen(x, 40);
      this.flocks[id].forEach((v, i) => {
        v.setVisible(near);
        if (near) v.setFrame(`paloma${[0, 1, 2, 1][Math.floor(this.clock * 9 + i * 1.3) % 4]}`, false, false).setPosition(x + [-9, 6, 11][i], STREET - z + [0, -10, 9][i]);
      });
    });
  }

  private drawParcels(): void {
    const { run } = this;
    const flying = new Set(run.parcels.map((p) => p.id));
    for (const [id, v] of this.parcels) {
      if (flying.has(id)) continue;
      v.destroy();
      this.parcels.delete(id);
    }
    for (const p of run.parcels) {
      let v = this.parcels.get(p.id);
      if (!v) this.parcels.set(p.id, (v = this.thing('caja').setDepth(55)));
      const open = p.age > CORREO.drop.open;
      // El paracaídas cuelga más arriba: lo que cae en el techo es la caja.
      v.setFrame(open ? `paracaidas${p.id % 3}` : 'caja', true, false).setOrigin(0.5, open ? 40 / 42 : 0.9).setPosition(p.x, STREET - p.z).setRotation(open ? (p.vx - run.wind) * 0.0022 : p.age * 3);
    }
  }

  private drawPlane(dt: number, here: { x: number; z: number; tilt: number; going: number }): void {
    const { run, plane } = this;
    this.tilt += (here.tilt - this.tilt) * (dt ? Math.min(1, dt * 10) : 1);
    const sway = here.going > 0.5 && this.state !== 'end' ? 1.1 * Math.sin(this.clock * 3.2) : 0;
    const wobble = run.stun > 0 ? 0.24 * Math.sin(this.clock * 26) : 0;
    const a = this.tilt + wobble;
    const y = STREET - here.z + sway - (this.state === 'end' && here.going < 0.45 ? 16 : 16 * Math.max(0, Math.min(1, this.after / (LANDING.secs * 0.55))));
    const frame = this.state === 'end' ? (run.phase === 'won' ? 'festeja' : 'va') : run.stun > 0 ? 'golpe' : this.throwing > 0 ? 'tira' : 'va';
    const blink = run.safe > 0 && run.stun === 0 && this.state === 'ride' && this.clock % 0.2 < 0.1;
    plane.setFrame(frame, true, false).setPosition(here.x, y).setRotation(a).setAlpha(blink ? 0.55 : 1);
    const { prop } = this;
    const size = prop.scaleX;
    prop.setPosition(here.x + NOSE * Math.cos(a), y + NOSE * Math.sin(a)).setRotation(a).setScale(size, here.going > 0 ? size * Math.cos(this.clock * 47) : size).setAlpha(plane.alpha);
  }

  private drawHud(): void {
    const { run, bar } = this;
    this.leftText.setText(String(run.left)).setTint(run.left <= 3 ? 0xff7a5a : 0xffffff);
    this.coinText.setText(String(run.coins));
    const goal = CORREO.stars.find((n) => run.delivered < n) ?? CORREO.targets.count;
    this.goalText.setText(`${run.delivered}/${goal}`).setTint(run.delivered >= CORREO.stars[0] ? 0x6fe07a : 0xffd23f);
    const { wind } = run;
    const k = Math.abs(wind) / CORREO.wind.max;
    // Con viento se acuesta para ese lado; sin viento, cuelga.
    const droop = (1 - Math.min(1, k + (k ? 0.2 : 0))) * 1.35 + 0.05 * Math.sin(this.clock * 9);
    this.sock.setFlipX(wind < 0).setOrigin(0.5).setRotation(wind < 0 ? -droop : droop);
    bar.clear();
    run.roofs.forEach((r, i) => {
      const x = 77 + i * 11;
      const color = r.got === null ? 0xffffff : r.got === 'missed' ? 0xe8554a : r.got === 'bullseye' ? 0xffd23f : 0x6fe07a;
      bar.fillStyle(color, r.got === null ? 0.35 : 1).fillRoundedRect(x - 4, 13, 8, 8, 2);
      if (r === run.next && this.state !== 'end') bar.lineStyle(1.2, 0xffffff, 1).strokeRoundedRect(x - 5, 12, 10, 10, 3);
    });
  }
}
