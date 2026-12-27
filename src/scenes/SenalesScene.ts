import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import { localPeople, type ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { pathOf, pointAt, REACH, SenalesRun, type SenalesEvent, type Train } from '../senales/SenalesRun';
import { SENALES, type Kind } from '../senales/senalesTuning';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'cosas'] as const;
const art = (name: (typeof SHEETS)[number] | 'fondo') => `senales-${name}`;
const BARRIO = 'retiro';
const GROUPS: ArtGroup[] = ['people', 'level', ...localPeople(BARRIO)];
const BIRD = 'paloma';
/** Dónde va el disco de cada cambio, al costado de la vía. */
const DISCS = [{ x: 150, y: 106 }, { x: 258, y: 60 }, { x: 258, y: 212 }];
const WAITING = [['viajera', 'mochilero'], ['cafetera', 'viajera'], ['diariero', 'guarda'], ['mochilero', 'maquinista']] as const;
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0x4fae6a];

const T = {
  title: 'LA CABINA DE SEÑALES',
  how: 'MANDÁ CADA TREN AL ANDÉN DE SU COLOR Y SU DIBUJO',
  keys: 'IZQUIERDA, ARRIBA Y ABAJO: ELEGÍS EL CAMBIO\nESPACIO: LO MOVÉS (CON UN TREN ENCIMA, NO SE PUEDE)',
  touch: 'JOYSTICK A LA IZQUIERDA, ARRIBA O ABAJO: ELEGÍS EL CAMBIO\nBOTÓN: LO MOVÉS (CON UN TREN ENCIMA, NO SE PUEDE)',
  won: '¡TODOS A HORARIO!',
  lost: 'SE ARMÓ UN LÍO BÁRBARO',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Retiro: los cambios de vía de la estación (suelto, con
 * ?prueba=senales, en desarrollo o con ?debug). La mecánica está en
 * src/senales; acá sólo se dibuja y suena.
 */
export class SenalesScene extends EspecialScene {
  private run!: SenalesRun;
  private me!: Phaser.GameObjects.Sprite;
  private discs: Img[] = [];
  private dots!: Phaser.GameObjects.Graphics;
  private bird!: Img;
  private cars = new Map<number, Img[]>();
  private waiting: Phaser.GameObjects.Sprite[][] = [];
  private coming: Img[] = [];
  private hearts: Img[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private trainText!: Phaser.GameObjects.BitmapText;
  private hint!: Phaser.GameObjects.BitmapText;
  private mood: { frame: string; left: number } = { frame: '', left: 0 };
  /** Los cambios que ya movió: para la ayuda del principio. */
  private pulls = 0;

  constructor() {
    super(SCENES.SENALES);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/senales/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    if (!this.textures.exists(art('fondo'))) this.load.image(art('fondo'), url('fondo'));
    loadAnimalArt(this, [BIRD]);
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(art('fondo')).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const name of [...SHEETS, 'fondo'] as const) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { discs: [], cars: new Map(), waiting: [], coming: [], hearts: [], mood: { frame: '', left: 0 }, pulls: 0 });
    this.run = new SenalesRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#86b552');
    this.createYard();
    this.createHud();
    this.showIntro({ ...T, y: 136 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  private createYard(): void {
    fitToTexture(this.add.image(0, 0, art('fondo'))).setOrigin(0);
    this.dots = this.add.graphics().setDepth(2);
    this.discs = DISCS.map(({ x, y }) => this.thing('disco0', x, y, 6));
    this.me = standUp(this.add.sprite(50, 247, art('yo'), 'base'), { x: 0.5, y: 1 }).setDepth(8);
    this.waiting = WAITING.map((looks, p) => looks.map((look, i) => {
      const key = TEX.npc(look);
      const s = standUp(this.add.sprite(SENALES.stops[p].x - 22 + i * 34, SENALES.stops[p].y - 11, key, this.textures.get(key).has('quieto') ? 'quieto' : 'walk0'), { x: 0.5, y: 1 });
      return s.setScale(s.scale * 0.46).setFlipX(i === 1).setDepth(3 + p * 0.1);
    }));
    const a = ANIMAL_ART[BIRD];
    this.bird = this.add.image(0, 0, a.key, a.anims.volar.frames[0]).setOrigin(a.anchor.x / a.canvas.w, 0.8).setScale(1.9 / ANIMAL_PPU).setDepth(22).setVisible(false);
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 56, 24, 5).fillRoundedRect(66, 4, 86, 24, 5).fillRoundedRect(158, 4, 150, 24, 5).fillRoundedRect(314, 4, 64, 24, 5);
    fitToTexture(this.add.image(17, 16, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 29, 16, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.trainText = addText(this, 109, 16, '', { ...HUD, origin: 0.5, color: 0xffffff });
    addText(this, 166, 16, 'VIENEN', { ...HUD, origin: [0, 0.5], color: 0xb9a6cc });
    this.coming = [0, 1, 2].map((i) => {
      const img = this.thing('vagon0', 226 + i * 30, 16, DEPTH.overlay);
      return img.setScale(img.scale * (i ? 0.86 : 1.06)).setAlpha(i ? 0.8 : 1);
    });
    this.hearts = Array.from({ length: SENALES.lives }, (_, i) => this.thing('corazon', 327 + i * 19, 16, DEPTH.overlay));
    this.hint = addText(this, 262, 260, '', { ...HUD, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  /** Los coches de un tren, de la trompa a la cola. */
  private wagons(t: Train): Img[] {
    let list = this.cars.get(t.id);
    if (!list) {
      const head: Record<Kind, string> = { comun: 'loco', expreso: 'bala', carguero: 'loco' };
      list = Array.from({ length: t.cars }, (_, i) => this.thing(`${i === 0 ? head[t.kind] : t.kind === 'carguero' ? 'carga' : 'vagon'}${t.platform}`, -40, 0, 10));
      this.cars.set(t.id, list);
    }
    return list;
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    const { moveX, moveY } = this.controls;
    const pick = Math.abs(moveY) > 0.5 && Math.abs(moveY) >= Math.abs(moveX) ? (moveY < 0 ? 1 : 2) : moveX < -0.5 ? 0 : null;
    for (const e of this.run.step(dt, { pick, press })) this.react(e);
  }

  private react(e: SenalesEvent): void {
    switch (e.type) {
      case 'pick':
        audio.play('click');
        break;
      case 'toggle':
        this.pulls++;
        audio.play('land');
        this.mood = { frame: this.run.set[e.at] ? 'tira1' : 'tira0', left: 0.35 };
        this.pop(e.at);
        break;
      case 'blocked':
        audio.play('bleh');
        this.mood = { frame: 'uy', left: 0.5 };
        this.float(DISCS[e.at].x, DISCS[e.at].y - 18, '¡TREN ENCIMA!', 0xff9a6a);
        break;
      case 'shoo':
        audio.play('dash');
        this.mood = { frame: 'tira0', left: 0.35 };
        this.float(DISCS[e.at].x, DISCS[e.at].y - 24, '¡FUERA!', 0xffe9b0);
        break;
      case 'pigeon':
        audio.play('warning');
        break;
      case 'enter':
        if (e.train.kind === 'expreso') {
          audio.play('dash');
          this.float(70, 112, '¡EXPRESO!', 0xffd23f);
        }
        break;
      case 'right': {
        audio.play('coin', this.run.streak % 8);
        const { x, y } = SENALES.stops[e.platform];
        this.float(x - 6, y - 30, e.train.coins > 1 ? '¡BIEN! +2' : '¡BIEN!', 0x8dff8a);
        for (const s of this.waiting[e.platform]) this.tweens.add({ targets: s, y: SENALES.stops[e.platform].y - 18, duration: 120, yoyo: true, repeat: 1 });
        break;
      }
      case 'wrong': {
        audio.play('splat');
        this.mood = { frame: 'uy', left: 1 };
        this.cameras.main.shake(140, 0.004);
        const { x, y } = SENALES.stops[e.platform];
        this.float(x - 14, y - 30, '¡ESTE NO ERA!', 0xff8a6a);
        for (const s of this.waiting[e.platform]) this.tweens.add({ targets: s, angle: { from: -9, to: 9 }, duration: 80, yoyo: true, repeat: 3, onComplete: () => s.setAngle(0) });
        break;
      }
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private pop(at: number): void {
    const disc = this.discs[at];
    this.tweens.add({ targets: disc, scale: { from: disc.scale * 1.18, to: disc.scale }, duration: 130 });
  }

  private float(x: number, y: number, text: string, color: number): void {
    const t = addText(this, Phaser.Math.Clamp(x, 50, GAME_WIDTH - 50), y, text, { ...HUD, origin: 0.5, color });
    this.tweens.add({ targets: t, y: y - 10, duration: 850, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 600, duration: 250 });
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
    this.time.delayedCall(1500, () => {
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail: `BIEN ${run.right} · PERDIDOS ${run.wrong}`, y: 116 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    this.drawTrains(dt);
    this.drawSwitches();
    this.drawBird();
    this.drawMe(dt);
    this.drawHud();
  }

  private drawTrains(dt: number): void {
    const { run } = this;
    // Al terminar, lo que estaba en viaje sigue de largo.
    if (this.state === 'end') for (const t of run.trains) t.head += t.speed * dt;
    const alive = new Set(run.trains.map((t) => t.id));
    for (const t of run.trains) this.wagons(t).forEach((car, i) => {
      const q = pointAt(pathOf(t), t.head - SENALES.car * (i + 0.5));
      car.setPosition(q.x, q.y).setRotation(q.angle).setVisible(t.head - SENALES.car * i > 0);
    });
    for (const [id, list] of this.cars) if (!alive.has(id)) {
      list.forEach((c) => c.destroy());
      this.cars.delete(id);
    }
  }

  /** Los discos y, sobre los rieles, por dónde va a seguir el tren. */
  private drawSwitches(): void {
    const { run } = this;
    const g = this.dots.clear();
    this.discs.forEach((disc, at) => {
      const mine = at === run.picked && this.state !== 'end';
      const frame = mine ? 'disco1' : 'disco0';
      if (disc.frame.name !== frame) disc.setFrame(frame, false, false);
      const goal = run.set[at] ? 0.5 : -0.5;
      disc.setRotation(disc.rotation + (goal - disc.rotation) * 0.35);
      if (mine) g.lineStyle(2, 0xffe27a, 0.55 + 0.35 * Math.sin(this.clock * 7)).strokeCircle(disc.x, disc.y, 17.5);
      const p = at === 0 ? run.set[0] * 2 : (at - 1) * 2 + run.set[at];
      const from = REACH[p][at === 0 ? 'first' : 'second'];
      g.fillStyle(mine ? 0xffe27a : 0xffffff, mine ? 0.95 : 0.7);
      for (let i = 0; i < 6; i++) {
        const q = pointAt(p, from + 6 + ((i * 12 + this.clock * 16) % 72));
        g.fillCircle(q.x, q.y, 2.1);
      }
    });
  }

  private drawBird(): void {
    const p = this.run.pigeon;
    this.bird.setVisible(!!p);
    if (!p) return;
    const { anims } = ANIMAL_ART[BIRD];
    const { x, y } = DISCS[p.at];
    const k = p.flying > 0 ? 1 - p.flying / SENALES.pigeon.fly : 0;
    const frames = (p.flying > 0 ? anims.volar : Object.values(anims)[0]).frames;
    this.bird.setPosition(x + 90 * k, y - 4 - 110 * k).setFrame(frames[Math.floor(this.clock * (p.flying > 0 ? 24 : 3)) % frames.length], false, false).setAlpha(1 - k * k);
  }

  private drawMe(dt: number): void {
    const { run, me } = this;
    this.mood.left = Math.max(0, this.mood.left - dt);
    let frame = 'base';
    if (this.state === 'end') frame = run.phase === 'won' ? `gana${Math.floor(this.clock * 5) % 2}` : 'triste';
    else if (this.mood.left > 0) frame = this.mood.frame;
    if (me.frame.name !== frame) me.setFrame(frame, false, false);
  }

  private drawHud(): void {
    const { run } = this;
    this.coinText.setText(String(run.coins));
    this.trainText.setText(`TRENES ${run.right + run.wrong}/${SENALES.trains}`);
    this.hearts.forEach((h, i) => (i < run.lives ? h.clearTint().setAlpha(1) : h.setTintFill(0x4a3657).setAlpha(0.8)));
    this.coming.forEach((img, i) => {
      const o = run.queue[i];
      img.setVisible(!!o);
      if (o && img.frame.name !== `vagon${o.platform}`) img.setFrame(`vagon${o.platform}`, false, false);
    });
    this.hint.setVisible(this.state === 'ride').setText(this.words());
  }

  /** Los primeros cambios se explican con palabras. */
  private words(): string {
    const { run } = this;
    if (run.pigeon && run.pigeon.flying === 0) return 'UNA PALOMA TRABA EL CAMBIO: TOCALO PARA ESPANTARLA';
    if (this.pulls > 3 || run.right + run.wrong > 3) return '';
    const t = run.trains.find((o) => o.second === null);
    if (!t) return 'ELEGÍ UN CAMBIO CON LAS FLECHAS';
    const need = t.first === null ? Math.floor(t.platform / 2) : t.platform % 2;
    const at = t.first === null ? 0 : 1 + t.first;
    if (run.set[at] === need) return '¡ASÍ ESTÁ BIEN! DEJALO PASAR';
    return run.picked === at ? 'MOVÉ EL CAMBIO: QUE LOS PUNTOS VAYAN A SU ANDÉN' : 'ELEGÍ EL CAMBIO DONDE ESTÁ POR LLEGAR EL TREN';
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): SenalesRun {
    return this.run;
  }
}
