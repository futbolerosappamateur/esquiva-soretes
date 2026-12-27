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
import { personMeta, standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { SortijaRun, type Ring, type SortijaEvent } from '../sortija/SortijaRun';
import { LENGTH, SORTIJA } from '../sortija/sortijaTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['caballo', 'yo', 'cosas'] as const;
const BACKS = ['pista', 'cerco', 'fondo'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof BACKS)[number]) => `sortija-${name}`;
const BARRIO = 'mataderos';
const GROUPS: ArtGroup[] = ['people', 'level', ...localPeople(BARRIO)];
const TILE = 480;
/** Por dónde pisa el caballo, dónde se paran los arcos y la gente, y el lugar del caballo en la pantalla. */
const FLOOR = 238;
const Y = { arch: 218, crowd: 206, track: 206, fence: 170 };
const SCREEN_X = 120;
/** Del apoyo del jinete a su cadera: lo que se hunde en la montura. */
const SEAT = 14;
const LEVELS = 7;
const POOPS = ['sorete-rulo', 'sorete-monton', 'sorete-bollo', 'sorete-rulo-2'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0xff8fb0];

const T = {
  title: 'LA SORTIJA',
  how: `ENSARTÁ ${SORTIJA.stars[0]} ARGOLLAS Y LLEGÁ ANTES DE QUE SE ACABE EL TIEMPO`,
  keys: 'ARRIBA Y ABAJO: MOVÉS EL PALILLO · ESPACIO: SALTÁS\nDERECHA: TALONEÁS · IZQUIERDA: SUJETÁS Y TIEMBLA MENOS',
  touch: 'ARRIBA Y ABAJO: MOVÉS EL PALILLO · BOTÓN: SALTÁS\nDERECHA: TALONEÁS · IZQUIERDA: SUJETÁS Y TIEMBLA MENOS',
  won: '¡QUÉ JINETE!',
  few: 'FALTARON ARGOLLAS',
  late: 'SE ACABÓ EL TIEMPO',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial a caballo de Mataderos: la carrera de sortija (suelto, con
 * ?prueba=sortija, en desarrollo o con ?debug). La mecánica está en
 * src/sortija; acá sólo se dibuja y suena.
 */
export class SortijaScene extends EspecialScene {
  private run!: SortijaRun;
  private sky: ClaySky | null = null;
  private strips: { img: Img; i: number; rate: number }[] = [];
  private props: { obj: Phaser.GameObjects.Sprite; y: number; hop: number }[] = [];
  private rings: Img[] = [];
  private ropes!: Phaser.GameObjects.Graphics;
  private blocks: Img[] = [];
  private coinViews: Phaser.GameObjects.Sprite[] = [];
  private pips: Img[] = [];
  private horse!: Phaser.GameObjects.Sprite;
  private rider!: Phaser.GameObjects.Sprite;
  private stick!: Img;
  private shade!: Phaser.GameObjects.Ellipse;
  private coinText!: Phaser.GameObjects.BitmapText;
  private timeText!: Phaser.GameObjects.BitmapText;
  private look = 0;
  private cheer = 0;
  private dust = 0;
  /** Segundos desde que terminó. */
  private after = 0;
  private lost: 'few' | 'late' = 'few';

  constructor() {
    super(SCENES.SORTIJA);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/sortija/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of BACKS) if (!this.textures.exists(art(name))) this.load.image(art(name), url(name));
    queueArt(this, ...GROUPS);
    queueUrbanAtlas(this, 'urbanos');
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const name of BACKS) this.textures.get(art(name)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const name of [...BACKS, ...SHEETS]) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { strips: [], props: [], rings: [], blocks: [], coinViews: [], pips: [], look: 0, cheer: 0, dust: 0, after: 0, lost: 'few' });
    this.run = new SortijaRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#9fd4f0');
    this.createField();
    this.createRace();
    this.createHud();
    this.showIntro({ ...T, y: 84 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  private createField(): void {
    this.sky = addClaySky(this, ENVIRONMENTS.spring);
    const strip = (name: (typeof BACKS)[number], y: number, depth: number, rate: number) => {
      for (const i of [0, 1]) this.strips.push({ img: fitToTexture(this.add.image(0, y, art(name))).setOrigin(0).setScrollFactor(0).setDepth(depth), i, rate });
    };
    strip('fondo', 76, DEPTH.skyline + 1, 0.3);
    strip('cerco', Y.fence, 12, 1);
    strip('pista', Y.track, 14, 1);
    const crowd = LOCAL_WALKERS[BARRIO];
    const rnd = new Phaser.Math.RandomDataGenerator([String(this.run.rings[0].z)]);
    const spots = [-60, -20, 150, 190];
    for (const r of this.run.rings) spots.push(r.x - 150 + rnd.between(-30, 20), r.x + 84 + rnd.between(0, 20), r.x + 122 + rnd.between(0, 60));
    for (let i = 0; i < 9; i++) spots.push(LENGTH - 130 + i * 44);
    spots.forEach((x, i) => {
      const key = TEX.npc(crowd[i % crowd.length]);
      if (!this.textures.exists(key)) return;
      const obj = standUp(this.add.sprite(x, Y.crowd, key, this.textures.get(key).has('quieto') ? 'quieto' : 'walk0'), { x: 0.5, y: 1 }).setDepth(10).setFlipX(i % 2 === 0);
      this.props.push({ obj, y: Y.crowd, hop: 1 + (i % 5) });
    });
    const arch = (frame: string, x: number) => this.thing(frame, x, Y.arch, 20).setOrigin(0.5, 0.985);
    arch('largada', 46);
    arch('llegada', LENGTH);
    for (const r of this.run.rings) arch(r.gold ? 'arcoOro' : 'arco', r.x);
  }

  private createRace(): void {
    const { run } = this;
    this.ropes = this.add.graphics().setDepth(21);
    this.rings = run.rings.map((r) => this.thing(r.gold ? 'argollaOro' : 'argolla', r.x, 0, 22));
    this.blocks = run.obstacles.map((o, i) => {
      if (o.kind !== 'sorete') return this.thing(o.kind, o.x, FLOOR + 5, 24).setOrigin(0.5, 0.95);
      const a = URBAN_ART[POOPS[i % POOPS.length]];
      return this.add.image(o.x, FLOOR + 3, URBAN_KEYS.urbanos, a.frame).setOrigin(0.5, 0.92).setScale(1.35 / a.ppu).setDepth(24);
    });
    this.coinViews = run.coinSpots.map((c, i) => fitToTexture(this.add.sprite(c.x, FLOOR - c.z, TEX.coin)).setDepth(26).play({ key: COIN_SPIN.key, startFrame: i % 4 }));
    this.shade = this.add.ellipse(0, FLOOR, 66, 9, 0x6a4a2a, 0.28).setDepth(23);
    this.horse = standUp(this.add.sprite(0, 0, art('caballo'), 'parado'), { x: 0.5, y: 1 }).setDepth(30);
    this.stick = this.thing('palillo', 0, 0, 31).setOrigin(0.12, 0.5);
    this.rider = standUp(this.add.sprite(0, 0, art('yo'), 'apunta3'), { x: 0.5, y: 1 }).setDepth(32);
  }

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 56, 26, 5).fillRoundedRect(66, 4, 196, 26, 5).fillRoundedRect(268, 4, 66, 26, 5);
    fitToTexture(this.add.image(17, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 29, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.pips = this.run.rings.map((r, i) => {
      const pip = this.thing(r.gold ? 'argollaOro' : 'argolla', 79 + i * 18.8, 17, DEPTH.overlay).setScrollFactor(0).setAlpha(0.35);
      return pip.setScale(pip.scale * 0.72);
    });
    this.timeText = addText(this, 301, 17, '', { ...HUD, scale: 2, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    // Para arriba en la pantalla, el palillo sube.
    for (const e of this.run.step(dt, { x: this.controls.moveX, aim: -this.controls.moveY, jump })) this.react(e);
  }

  private react(e: SortijaEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'jump':
        audio.play('jump');
        break;
      case 'land':
        audio.play('land');
        this.puff(5);
        break;
      case 'ring':
        this.catchRing(e.id, e.streak);
        break;
      case 'miss':
        audio.play('dodge');
        this.pips[e.id].setTint(0x5a3a4a);
        this.say(Math.abs(e.off) < SORTIJA.reach.ring * 1.8 ? '¡UY, AHÍ NOMÁS!' : e.off > 0 ? 'MUY ARRIBA' : 'MUY ABAJO', 0xffb09a);
        break;
      case 'bump': {
        audio.play('plate');
        this.cameras.main.shake(160, 0.006);
        this.say('¡EPA! HABÍA QUE SALTAR', 0xff9a6a);
        const b = this.blocks[e.id];
        this.tweens.add({ targets: b, x: b.x + 70, angle: 200, duration: 520, ease: 'Quad.out' });
        this.tweens.add({ targets: b, y: b.y - 34, duration: 260, yoyo: true, ease: 'Quad.out', onComplete: () => this.tweens.add({ targets: b, alpha: 0, duration: 300 }) });
        this.puff(9);
        break;
      }
      case 'poop': {
        audio.play('splat');
        this.say('¡PUAJ!', 0xffe9b0);
        const b = this.blocks[e.id];
        b.setScale(b.scaleX * 1.4, b.scaleY * 0.35);
        break;
      }
      case 'coin':
        audio.play('coin', run.coins % 8);
        this.coinViews[e.id].setVisible(false);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'few':
      case 'late':
        this.lost = e.type;
        this.finish(false);
        break;
    }
  }

  private catchRing(id: number, streak: number): void {
    const gold = this.run.rings[id].gold;
    this.cheer = 0.55;
    audio.play(gold ? 'missionDone' : 'star', Math.min(4, streak));
    this.say(gold ? '¡LA SORTIJA DE ORO!' : streak > 1 ? `¡${streak} SEGUIDAS!` : '¡ADENTRO!', gold ? 0xffd23f : 0x6fe07a, gold ? 2 : 1);
    // La argolla vuela del palillo a su lugar en el tablero.
    const img = this.rings[id];
    const pip = this.pips[id];
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 620,
      ease: 'Quad.in',
      onUpdate: (t) => {
        const k = t.getValue() ?? 1;
        const from = this.tipAt();
        img.setPosition(from.x - 8 + (this.look + pip.x - from.x + 8) * k, from.y + (pip.y - from.y) * k).setDepth(DEPTH.overlay);
      },
      onComplete: () => {
        img.setVisible(false);
        pip.setAlpha(1);
        this.tweens.add({ targets: pip, scale: pip.scale * 1.4, duration: 110, yoyo: true });
      },
    });
  }

  private say(text: string, color: number, scale = 1): void {
    const t = addText(this, GAME_WIDTH / 2, 50, text, { ...HUD, scale, origin: 0.5, color });
    this.tweens.add({ targets: t, y: 42, duration: 900, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 640, duration: 260 });
  }

  private puff(n: number): void {
    const x = this.here;
    for (let i = 0; i < n; i++) {
      const s = this.thing('polvito', x - 24 + Math.random() * 44, FLOOR, 29);
      const k = s.scale * (0.6 + Math.random() * 0.8);
      s.setScale(k);
      this.tweens.add({ targets: s, x: s.x - 8 - Math.random() * 26, y: FLOOR - 4 - Math.random() * 14, scale: k * 1.8, alpha: 0, duration: 340 + Math.random() * 260, onComplete: () => s.destroy() });
    }
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    audio.play(won ? 'victory' : 'gameOver');
    if (won) {
      for (let i = 0; i < 44; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(CONFETTI[i % CONFETTI.length]).setScrollFactor(0).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 180 + Math.random() * 100, angle: 500, delay: Math.random() * 500, duration: 1500 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    }
    this.time.delayedCall(won ? 2100 : 1500, () => {
      const detail = `ARGOLLAS ${run.caught} DE ${SORTIJA.rings} · TIEMPO ${run.time.toFixed(1).replace('.', ',')} S · MONEDAS ${run.coins}`;
      this.showResult({ title: won ? T.won : T[this.lost], color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 100 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  /** Dónde va el caballo: al terminar afloja y frena solo. */
  private get here(): number {
    const secs = 1.8;
    const t = Math.min(secs, this.after);
    return this.run.x + this.run.v * (t - (t * t) / (2 * secs));
  }
  private get pace(): number {
    return this.state === 'end' ? this.run.v * Math.max(0, 1 - this.after / 1.8) : this.run.v;
  }
  private tipAt(): { x: number; y: number } {
    const { tip } = this.run;
    return { x: tip.x + this.here - this.run.x, y: FLOOR - tip.z };
  }

  protected draw(dt: number): void {
    const { run } = this;
    if (this.state === 'end') {
      this.after += dt;
      run.stride += (this.pace / SORTIJA.tip.stride) * dt;
      run.z = Math.max(0, run.z - 90 * dt);
    }
    this.cheer = Math.max(0, this.cheer - dt);
    const x = this.here;
    // Más rápido, más se ve de lo que viene.
    const want = x - SCREEN_X + (this.pace - SORTIJA.speed.cruise) * 0.22;
    this.look = dt ? this.look + this.pace * dt + (want - this.look - this.pace * dt) * Math.min(1, dt * 4) : want;
    this.cameras.main.setScroll(this.look, 0);
    this.sky?.update(dt, this.look * 0.15);
    for (const s of this.strips) s.img.setX(s.i * TILE - Phaser.Math.Wrap(this.look * s.rate, 0, TILE));
    for (const p of this.props) p.obj.setY(p.y - (Math.abs(p.obj.x - x) < 260 ? 5 * Math.abs(Math.sin(this.clock * 6 + p.hop)) : 0));
    this.drawRings();
    this.drawHorse(x);
    this.drawHud();
    if (this.state !== 'ride' || run.z > 0) return;
    this.dust += dt * run.v;
    if (this.dust > 70) {
      this.dust = 0;
      this.puff(1);
    }
  }

  private ropeSwing(r: Ring): number {
    return 1.6 * Math.sin(this.clock * 2.3 + r.x);
  }

  private drawRings(): void {
    const { run, ropes } = this;
    ropes.clear();
    run.rings.forEach((r, i) => {
      if (Math.abs(r.x - this.look - GAME_WIDTH / 2) > 330) return;
      const y = FLOOR - run.ringZ(r);
      const dx = this.ropeSwing(r);
      const top = Y.arch - 131;
      const end = r.state === 'caught' ? top + 16 : y - 8.5;
      ropes.lineStyle(2.4, 0x8a5a3a, 1).lineBetween(r.x, top, r.x + dx, end).lineStyle(1.2, 0xf4dcae, 1).lineBetween(r.x, top, r.x + dx, end);
      if (r.state !== 'caught') this.rings[i].setPosition(r.x + dx, y);
    });
  }

  private drawHorse(x: number): void {
    const { run } = this;
    const ended = this.state === 'end';
    const still = this.state === 'intro' || (ended && this.pace < 25);
    const step = Math.floor((((run.stride % 1) + 1) % 1) * 8);
    const frame = run.z > 0 ? 'salta' : run.stun > 0 && !ended ? 'tropieza' : still ? 'parado' : `galope${step}`;
    if (this.horse.frame.name !== frame) this.horse.setFrame(frame, false, false);
    const y = FLOOR - run.z;
    this.horse.setPosition(x, y);
    this.shade.setPosition(x, FLOOR).setScale(1 - run.z / 90);
    // El jinete sube y baja con el lomo.
    const bob = frame.startsWith('galope') ? 1.5 * Math.sin((step / 8) * Math.PI * 2) : 0;
    const seat = this.textures.get(art('caballo'));
    const at = personMeta(seat)?.spots?.parado?.hand ?? { x: -1, y: 46 };
    const [rx, ry] = [x + at.x, y - at.y - bob + SEAT];
    const level = Phaser.Math.Clamp(Math.round(run.aim * (LEVELS - 1)), 0, LEVELS - 1);
    let pose = `apunta${level}`;
    if (ended) pose = run.phase === 'won' ? 'festeja' : 'triste';
    else if (run.stun > 0) pose = 'ay';
    if (this.rider.frame.name !== pose) this.rider.setFrame(pose, false, false);
    this.rider.setPosition(rx, ry);
    const hand = personMeta(this.textures.get(art('yo')))?.spots?.[pose]?.hand;
    this.stick.setVisible(!!hand);
    if (!hand) return;
    // El palillo va de la mano a la punta, que es la que cuenta.
    const tip = this.tipAt();
    const [hx, hy] = [rx + hand.x, ry - hand.y];
    const long = Math.hypot(tip.x - hx, tip.y - hy);
    const base = fitToTexture(this.stick).scaleY;
    this.stick.setPosition(hx, hy).setRotation(Math.atan2(tip.y - hy, tip.x - hx)).setScale(base * (long / 25), base);
  }

  private drawHud(): void {
    const { run } = this;
    this.coinText.setText(String(run.coins));
    const left = Math.max(0, SORTIJA.limit - run.time);
    this.timeText.setText(String(Math.ceil(left))).setTint(left < 8 ? 0xff7a5a : 0xffffff);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): SortijaRun {
    return this.run;
  }
}
