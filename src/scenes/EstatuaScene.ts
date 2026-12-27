import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import { localPeople, type ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { ENVIRONMENTS } from '../data/environments';
import { LOCAL_WALKERS } from '../data/people';
import { URBAN_ART, URBAN_KEYS } from '../data/urban';
import { EstatuaRun, type EstatuaEvent, type Pigeon } from '../estatua/EstatuaRun';
import { ESTATUA } from '../estatua/estatuaTuning';
import { COIN_SPIN, FX_FRAMES, NPC_ANIM, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'cosas'] as const;
const art = (name: (typeof SHEETS)[number] | 'fondo') => `estatua-${name}`;
const BARRIO = 'recoleta';
const GROUPS: ArtGroup[] = ['people', 'level', ...localPeople(BARRIO)];
const BIRD = 'paloma';
/** El pedestal (donde pisa la estatua), las palomas, el público y el sombrero. */
const TOP = 183;
/** Lo alto de la cabeza. */
const HEAD = TOP - 77;
const CX = GAME_WIDTH / 2;
const AIR = 72;
const CROWD = [26, 66, 106, 374, 414, 454];
const CROWD_Y = 252;
const HAT = { x: 326, y: 262 };
const EYES = { shut: 'ojo0', half: 'ojo1', open: 'ojo2' } as const;
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0xff8fb0];

const T = {
  title: 'LA ESTATUA VIVIENTE',
  how: 'QUE NO TE VEAN MOVERTE, Y QUE NO TE EMBOQUEN LAS PALOMAS',
  keys: 'IZQUIERDA Y DERECHA: TE CORRÉS, SÓLO CON EL OJO CERRADO\nESPACIO: AGRADECÉS CUANDO TE DEJAN UNA MONEDA',
  touch: 'IZQUIERDA Y DERECHA: TE CORRÉS, SÓLO CON EL OJO CERRADO\nBOTÓN: AGRADECÉS CUANDO TE DEJAN UNA MONEDA',
  won: '¡OVACIÓN DE PIE!',
  lost: 'LA ESTATUA SE FUE A BAÑAR',
};

type Img = Phaser.GameObjects.Image;

/**
 * El segundo especial de Recoleta: la estatua viviente de la feria (suelto, con
 * ?prueba=estatua, en desarrollo o con ?debug). La mecánica está en
 * src/estatua; acá sólo se dibuja y suena.
 */
export class EstatuaScene extends EspecialScene {
  private run!: EstatuaRun;
  private sky: ClaySky | null = null;
  private me!: Phaser.GameObjects.Sprite;
  private stains: Img[] = [];
  private crowd: Phaser.GameObjects.Sprite[] = [];
  private giver!: Phaser.GameObjects.Sprite;
  private eye!: Img;
  private birds = new Map<number, { img: Img; mark: Img; x: number; y: number; gone: number }>();
  private lifePips: Img[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private clapText!: Phaser.GameObjects.BitmapText;
  private roundText!: Phaser.GameObjects.BitmapText;
  private hint!: Phaser.GameObjects.BitmapText;
  /** Lo que le queda a la cara de asco (s). */
  private yuck = 0;
  private laugh = 0;
  private said: Phaser.GameObjects.BitmapText | null = null;

  constructor() {
    super(SCENES.ESTATUA);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/estatua/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    if (!this.textures.exists(art('fondo'))) this.load.image(art('fondo'), url('fondo'));
    loadAnimalArt(this, [BIRD]);
    queueArt(this, ...GROUPS);
    queueUrbanAtlas(this, 'urbanos');
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(art('fondo')).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const name of [...SHEETS, 'fondo'] as const) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { stains: [], crowd: [], birds: new Map(), lifePips: [], yuck: 0, laugh: 0, said: null });
    this.run = new EstatuaRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#9fd4f0');
    this.createSquare();
    this.createHud();
    this.showIntro({ ...T, y: 84 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  private createSquare(): void {
    this.sky = addClaySky(this, ENVIRONMENTS.spring);
    fitToTexture(this.add.image(0, 0, art('fondo'))).setOrigin(0).setDepth(2);
    this.add.ellipse(CX, 246, 190, 14, 0x6a4a5a, 0.25).setDepth(3);
    this.thing('pedestal', CX, TOP - 7, 4).setOrigin(0.5, 0);
    this.thing('sombrero', HAT.x, HAT.y, 12).setOrigin(0.5, 0.9);
    this.me = standUp(this.add.sprite(CX, TOP, art('yo'), 'pose0'), { x: 0.5, y: 1 }).setDepth(8);
    const looks = LOCAL_WALKERS[BARRIO].filter((l) => this.textures.exists(TEX.npc(l)));
    this.crowd = CROWD.map((x, i) => {
      const key = TEX.npc(looks[i % looks.length]);
      return standUp(this.add.sprite(x, CROWD_Y + (i % 2) * 8, key, this.textures.get(key).has('quieto') ? 'quieto' : 'walk0'), { x: 0.5, y: 1 }).setDepth(14 + (i % 2));
    });
    const last = looks[looks.length - 1];
    this.giver = standUp(this.add.sprite(0, 268, TEX.npc(last), 'walk0'), { x: 0.5, y: 1 }).setDepth(18).setVisible(false);
    if (this.anims.exists(NPC_ANIM.walk(last))) this.giver.play(NPC_ANIM.walk(last));
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 56, 26, 5).fillRoundedRect(66, 4, 86, 26, 5).fillRoundedRect(326, 4, 112, 26, 5);
    fitToTexture(this.add.image(17, 17, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 29, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.lifePips = Array.from({ length: ESTATUA.lives }, (_, i) => this.thing('vida', 80 + i * 19, 17, DEPTH.overlay));
    this.clapText = addText(this, 333, 17, '', { ...HUD, origin: [0, 0.5], color: 0xffd23f });
    this.roundText = addText(this, 430, 17, '', { ...HUD, origin: [1, 0.5], color: 0xffffff });
    this.eye = this.thing('ojo0', CX, 25, DEPTH.overlay).setOrigin(0.5, 0.52);
    this.eye.setScale(this.eye.scale * 1.15);
    this.hint = addText(this, CX, 49, '', { ...HUD, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, press })) this.react(e);
  }

  private react(e: EstatuaEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'pigeons':
        run.pigeons.forEach((p) => this.addBird(p));
        audio.play('dash');
        break;
      case 'feint':
        audio.play('dodge');
        break;
      case 'warn':
        audio.play('warning');
        this.pop();
        break;
      case 'look':
        audio.play('click');
        this.pop();
        break;
      case 'step':
        audio.play('jump');
        break;
      case 'bow':
        audio.play('select');
        break;
      case 'caught':
        audio.play('bleh');
        this.laugh = 0.9;
        this.say('¡SE MOVIÓ!', 0xff9a6a, 2);
        this.hurt();
        break;
      case 'splat':
        audio.play('splat');
        this.yuck = 0.9;
        this.dropFrom(e.pigeon, true);
        this.say('¡PUAJ!', 0xffe9b0, 2);
        this.hurt();
        break;
      case 'plop':
        this.dropFrom(e.pigeon, false);
        break;
      case 'clap':
        audio.play('star', Math.min(4, Math.floor(run.round / 3)));
        this.tossCoin();
        this.hop();
        break;
      case 'gift':
        this.giveCoin();
        break;
      case 'thanks':
        audio.play('bonus');
        this.say('¡QUÉ EDUCACIÓN!', 0x6fe07a);
        this.hop();
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
      case 'away':
        break;
    }
  }

  private x(at: number): number {
    return CX + (at - 1) * ESTATUA.apart;
  }

  private pop(): void {
    const k = fitToTexture(this.eye).scale * 1.15;
    this.eye.setScale(k * 1.25);
    this.tweens.add({ targets: this.eye, scale: k, duration: 160 });
  }

  private hop(): void {
    this.crowd.forEach((s, i) => this.tweens.add({ targets: s, y: s.y - 6, duration: 110, delay: i * 25, yoyo: true, ease: 'Quad.out' }));
  }

  private hurt(): void {
    this.cameras.main.shake(130, 0.005);
    const pip = this.lifePips[this.run.lives];
    if (pip) this.tweens.add({ targets: pip, scale: pip.scale * 1.6, alpha: 0.15, duration: 260 });
  }

  /** Entra volando desde un costado y se queda arriba de su lugar. */
  private addBird(p: Pigeon): void {
    const a = ANIMAL_ART[BIRD];
    const side = p.id % 2 ? 1 : -1;
    const img = this.add.image(CX + side * 270, 44, a.key, a.anims.volar.frames[0]).setOrigin(a.anchor.x / a.canvas.w, 0.6).setScale(2.3 / ANIMAL_PPU).setDepth(20);
    const mark = this.thing('blanco', this.x(p.spot), TOP + 1, 6).setAlpha(0);
    this.birds.set(p.id, { img, mark, x: CX + side * 270, y: 44, gone: 0 });
  }

  private dropFrom(p: Pigeon, hit: boolean): void {
    const x = this.x(p.spot);
    const y = hit ? HEAD : TOP;
    const spot = this.thing('mancha', x, y, hit ? 9 : 7).setOrigin(0.5, hit ? 0.3 : 0.5);
    if (!hit) {
      audio.play('land');
      spot.setScale(spot.scaleX, spot.scaleY * 0.5);
      this.tweens.add({ targets: spot, alpha: 0, delay: 900, duration: 500, onComplete: () => spot.destroy() });
    } else {
      // La mancha de la cabeza se queda un rato, y va con ella.
      this.stains.push(spot);
      this.time.delayedCall(2600, () => {
        this.stains = this.stains.filter((s) => s !== spot);
        this.tweens.add({ targets: spot, alpha: 0, duration: 300, onComplete: () => spot.destroy() });
      });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dot = this.add.circle(x, y, 1.2 + Math.random(), 0x7a4a28).setDepth(21);
      this.tweens.add({ targets: dot, x: x + Math.cos(a) * 18, y: y + Math.sin(a) * 10 - 4, alpha: 0, duration: 340, onComplete: () => dot.destroy() });
    }
  }

  private tossCoin(): void {
    const from = this.crowd[Math.floor(Math.random() * this.crowd.length)];
    this.flyCoin(from.x, from.y - 40, 420);
  }

  private flyCoin(x: number, y: number, ms: number): void {
    const coin = fitToTexture(this.add.sprite(x, y, TEX.coin)).setDepth(30).play(COIN_SPIN.key);
    this.tweens.add({ targets: coin, x: HAT.x, duration: ms });
    this.tweens.chain({
      targets: coin,
      tweens: [
        { y: Math.min(y, HAT.y) - 34, duration: ms * 0.45, ease: 'Quad.out' },
        { y: HAT.y - 14, duration: ms * 0.55, ease: 'Quad.in' },
      ],
      onComplete: () => {
        coin.destroy();
        audio.play('coin', this.run.coins % 8);
      },
    });
  }

  /** Alguien pasa por adelante y deja una moneda: hay que agradecer. */
  private giveCoin(): void {
    const { window } = ESTATUA.gift;
    this.flyCoin(HAT.x + 30, 216, 240);
    const t = addText(this, HAT.x + 6, HAT.y - 34, '¡AGRADECÉ!', { ...HUD, origin: 0.5, color: 0x6fe07a });
    this.tweens.add({ targets: t, y: t.y - 5, duration: 130, yoyo: true, repeat: 2 });
    this.time.delayedCall(window * 1000, () => t.destroy());
  }

  private say(text: string, color: number, scale = 1): void {
    // Si justo pasan dos cosas, queda la última.
    if (this.said?.active) this.said.setVisible(false);
    const t = (this.said = addText(this, CX, 84, text, { ...HUD, scale, origin: 0.5, color }));
    this.tweens.add({ targets: t, y: 74, duration: 900, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 640, duration: 260 });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    audio.play(won ? 'victory' : 'gameOver');
    this.hint.setVisible(false);
    if (won) {
      for (let i = 0; i < 4; i++) this.time.delayedCall(i * 300, () => this.hop());
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(CONFETTI[i % CONFETTI.length]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 290, angle: 500, delay: Math.random() * 500, duration: 1300 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    }
    this.time.delayedCall(won ? 1900 : 1500, () => {
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail: `APLAUSOS ${run.claps} · MANCHAS ${run.stains} · MONEDAS ${run.coins}`, y: 100 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    this.sky?.update(dt, 0);
    this.yuck = Math.max(0, this.yuck - dt);
    this.laugh = Math.max(0, this.laugh - dt);
    this.drawStatue();
    this.drawCrowd();
    this.drawBirds(dt);
    const eyes = this.state === 'end' ? 'shut' : run.eyes;
    if (this.eye.frame.name !== EYES[eyes]) this.eye.setFrame(EYES[eyes], false, false);
    this.coinText.setText(String(run.coins));
    this.clapText.setText(`APLAUSOS ${run.claps}`);
    this.roundText.setText(`${Math.min(run.round + 1, ESTATUA.rounds)}/${ESTATUA.rounds}`);
    // Las primeras veces se explica con palabras.
    const words = eyes === 'open' ? '¡QUIETO COMO UNA ESTATUA!' : eyes === 'half' ? '¡YA MIRAN!' : 'NADIE MIRA: ¡CORRETE!';
    this.hint.setVisible(this.state === 'ride' && run.round < 2).setText(words).setTint(eyes === 'open' ? 0xff9a8a : eyes === 'half' ? 0xffd23f : 0x9ff0a0);
  }

  private drawStatue(): void {
    const { run, me } = this;
    let frame = `pose${run.spot}`;
    if (this.state === 'end') frame = run.phase === 'won' ? `gana${Math.floor(this.clock * 5) % 2}` : 'triste';
    else if (this.yuck > 0) frame = 'puaj';
    else if (run.bow > 0) frame = 'saluda';
    else if (run.moving > 0) frame = 'paso';
    if (me.frame.name !== frame) me.setFrame(frame, false, false);
    const x = this.x(run.at);
    const jump = run.moving > 0 ? 7 * Math.sin((run.moving / ESTATUA.step) * Math.PI) : 0;
    me.setPosition(x, TOP - jump).setFlipX(run.moving > 0 && run.spot < run.from);
    for (const s of this.stains) s.setPosition(x, HEAD - jump);
  }

  /** Miran a la estatua, o para cualquier lado cuando se distraen. */
  private drawCrowd(): void {
    const { run } = this;
    const watching = run.watching || this.state !== 'ride';
    const half = run.eyes === 'half';
    this.crowd.forEach((s, i) => {
      const left = i < 3;
      // Al avisar se van dando vuelta de a uno.
      const looks = watching || (half && run.t > run.away - ESTATUA.warn * (1 - (i % 3) / 3));
      s.setFlipX(looks ? !left : left);
      s.setAngle(this.laugh > 0 ? 5 * Math.sin(this.clock * 26 + i) : 0);
    });
    // Quien deja la moneda viene caminando desde el borde y después se va.
    const { gift } = run;
    const show = !!gift && run.watching && this.state === 'ride';
    this.giver.setVisible(show);
    if (!show) return;
    const d = run.t - gift.at;
    const walk = 190;
    const x = HAT.x + 34 + (d < 0 ? -d * walk : d > 0.3 ? (d - 0.3) * walk : 0);
    this.giver.setX(x).setFlipX(d < 0.3);
  }

  private drawBirds(dt: number): void {
    const { run } = this;
    const wings = ANIMAL_ART[BIRD].anims.volar;
    for (const [id, b] of this.birds) {
      const p = run.pigeons.find((q) => q.id === id);
      const busy = !!p && !p.done;
      if (busy) {
        b.x += (this.x(p.spot) - b.x) * Math.min(1, dt * 7);
        b.y += (AIR - b.y) * Math.min(1, dt * 6);
      } else {
        b.gone += dt;
        b.x += dt * 240 * (id % 2 ? -1 : 1);
        b.y -= dt * 70;
      }
      const flap = Math.sin(this.clock * 9 + id) * 2.5;
      b.img.setPosition(b.x, b.y + flap).setFrame(wings.frames[Math.floor(this.clock * 16 + id * 3) % wings.frames.length], false, false).setFlipX(busy ? b.x > this.x(p.spot) + 2 : id % 2 === 1);
      b.mark.setPosition(busy ? this.x(p.spot) : b.mark.x, TOP + 1).setAlpha(busy ? 0.65 + 0.3 * Math.sin(this.clock * 12) : 0);
      this.fallingPoop(b, p);
      if (b.gone > 2.2) {
        b.img.destroy();
        b.mark.destroy();
        this.birds.delete(id);
      }
    }
  }

  private readonly poops = new WeakMap<object, Img>();
  /** Lo que cae, un instante antes de llegar. */
  private fallingPoop(b: { img: Img; x: number }, p: Pigeon | undefined): void {
    const { run } = this;
    const { fall } = ESTATUA.pigeon;
    const left = p && !p.done && run.watching ? p.at - run.t : Infinity;
    let img = this.poops.get(b);
    if (left > fall || !p) {
      img?.setVisible(false);
      return;
    }
    if (!img) {
      const a = URBAN_ART['sorete-bollo'];
      img = this.add.image(0, 0, URBAN_KEYS.urbanos, a.frame).setScale(0.9 / a.ppu).setDepth(19);
      this.poops.set(b, img);
    }
    const k = 1 - Math.max(0, left) / fall;
    const end = Math.abs(run.at - p.spot) < 0.5 ? HEAD - 2 : TOP - 3;
    img.setVisible(true).setPosition(this.x(p.spot), AIR + 8 + (end - AIR - 8) * k * k).setRotation(this.clock * 9);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): EstatuaRun {
    return this.run;
  }
}
