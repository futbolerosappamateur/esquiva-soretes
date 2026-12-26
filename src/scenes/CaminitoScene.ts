import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { CaminitoRun, type Ball, type Can, type CaminitoEvent, type Cell, type Coin, type Drop, type Pigeon } from '../caminito/CaminitoRun';
import { CAMINITO, NEED } from '../caminito/caminitoTuning';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { ENVIRONMENTS } from '../data/environments';
import { URBAN_ART, URBAN_KEYS } from '../data/urban';
import { COIN_SPIN, FX_FRAMES, NPC_ANIM, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { displayScaleOf, fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';
import { EspecialScene, HUD } from './EspecialScene';

const DIR = 'assets/caminito';
const ART = { me: 'caminito-yo', sheets: 'caminito-chapas', things: 'caminito-cosas', roller: 'caminito-rodillo' } as const;
const FILES: Record<keyof typeof ART, string> = { me: 'yo', sheets: 'chapas', things: 'cosas', roller: 'rodillo' };
const ROOF = 'caminito-techo';
const ROAD = 'moto-avenida';
const GROUPS: ArtGroup[] = ['people', 'level', 'people-la-boca'];
/** De atrás para adelante. */
const Z = { room: -905, people: -900, wall: -800, paint: -795, wet: -794, tag: -790, drop: -760, pole: -600, ladder: -590, plank: -580, things: 10, player: 100, ball: 120, bus: 200 };
const { floors, cell } = CAMINITO;
const WALL_TOP = floors[2] - cell.h;
/** Los pies se dibujan un poco más abajo del borde de la tabla, y en la vereda, más todavía. */
const FEET = [7, 2, 2];
const PIGEON_Y = WALL_TOP - 18;
const STRIDE = 34 / 8;
const HURRY = 25;
/** La mano del rodillo está a 7 u del borde de abajo de su dibujo de 24 × 32. */
const GRIP = { x: 12 / 24, y: 25 / 32 };
const TINT: Record<string, number> = { rojo: 0xff6a5a, amarillo: 0xffd23f, azul: 0x5fa8f0, verde: 0x6fe07a };
const NEIGHBOURS = ['tanguera', 'abuelo', 'pescador', 'vecina', 'hincha', 'musico', 'tanguero', 'lady', 'pintor', 'mate'];

const T = {
  title: 'PINTAR CAMINITO',
  how: 'PINTÁ LAS CHAPAS GRISES ANTES DE QUE LLEGUE EL MICRO',
  keys: 'QUEDATE FRENTE A UN TACHO PARA MOJAR EL RODILLO\nFLECHAS: CAMINÁS, SUBÍS Y BAJÁS · ESPACIO: SALTÁS',
  touch: 'QUEDATE FRENTE A UN TACHO PARA MOJAR EL RODILLO\nIZQUIERDA: CAMINÁS, SUBÍS Y BAJÁS · DERECHA: SALTÁS',
  won: '¡CAMINITO BRILLA!',
  lost: '¡LLEGARON LOS TURISTAS!',
};
const OUCH = { sorete: '¡PISASTE UN SORETE!', paloma: '¡PALOMA DE MIERDA!', pelota: '¡PELOTAZO!' };

type Img = Phaser.GameObjects.Image;
interface CellView {
  cell: Cell;
  paint: Img;
  wet: Phaser.GameObjects.Rectangle;
  tag: Img;
  splat: Img;
  tagScale: number;
}

/**
 * El nivel especial de La Boca: pintar las chapas de tres conventillos desde un
 * andamio (suelto, con ?prueba=caminito, en desarrollo o con ?debug). La
 * mecánica está en src/caminito; acá sólo se dibuja y suena.
 */
export class CaminitoScene extends EspecialScene {
  private run!: CaminitoRun;
  private sky: ClaySky | null = null;
  private me!: Phaser.GameObjects.Sprite;
  private roller!: Img;
  private hands: Record<string, [number, number, number]> = {};
  private cells: CellView[] = [];
  private cans = new Map<Can, Img>();
  private coinViews = new Map<Coin, Phaser.GameObjects.Sprite>();
  private poops: { img: Img; gone: () => boolean }[] = [];
  private birdViews = new Map<number, Img[]>();
  private dropViews = new Map<number, Img>();
  private ballViews = new Map<number, Img>();
  private people: Phaser.GameObjects.Sprite[][] = [];
  private pips!: Phaser.GameObjects.Graphics;
  private bar!: Phaser.GameObjects.Graphics;
  private miniRoller!: Img;
  private miniBus!: Img;
  private coinText!: Phaser.GameObjects.BitmapText;
  private doneText!: Phaser.GameObjects.BitmapText;
  private facing = 1;
  private ran = 0;
  private lastX = 0;
  private dipping = 0;
  private hurried = false;

  constructor() {
    super(SCENES.CAMINITO);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    for (const [name, key] of Object.entries(ART)) {
      const path = `${DIR}/${FILES[name as keyof typeof ART]}@${scale}`;
      if (!this.textures.exists(key)) this.load.atlas(key, `${path}.webp`, atlasData(`${path}.json`));
    }
    if (!this.textures.exists(ROOF)) this.load.image(ROOF, `${DIR}/techo@${scale}.webp`);
    if (!this.textures.exists(ROAD)) this.load.image(ROAD, `assets/moto/avenida@${scale}.webp`);
    loadAnimalArt(this, ['paloma']);
    queueArt(this, ...GROUPS);
    queueUrbanAtlas(this, 'urbanos');
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const key of [ROOF, ROAD]) this.textures.get(key).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [ROOF, ROAD, ...Object.values(ART)]) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.hands = (this.textures.get(ART.me).customData as { meta: { manos: Record<string, [number, number, number]> } }).meta.manos;
    Object.assign(this, { cells: [], cans: new Map(), coinViews: new Map(), poops: [], birdViews: new Map(), dropViews: new Map(), ballViews: new Map(), people: [], facing: 1, ran: 0, dipping: 0, hurried: false });
    this.run = new CaminitoRun(Math.floor(Math.random() * 1e6));
    this.lastX = this.run.worldX;
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#8fd0f2');
    this.sky = addClaySky(this, ENVIRONMENTS.day);
    this.createStreet();
    this.run.fronts.forEach((_, i) => this.createFront(i));
    this.roller = fitToTexture(this.add.image(0, 0, ART.roller, 'seco')).setOrigin(GRIP.x, GRIP.y).setDepth(Z.player + 1);
    this.me = standUp(this.add.sprite(0, 0, ART.me, 'saluda'), { x: 0.5, y: 1 }).setDepth(Z.player);
    this.createHud();
    this.showIntro({ ...T, y: 96 });
    audio.playMusic(barrioMusicKey('la-boca'));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = Z.things): Img {
    return fitToTexture(this.add.image(x, y, ART.things, frame)).setDepth(depth);
  }

  private sheetAt(frame: string, x: number, y: number, depth: number): Img {
    return fitToTexture(this.add.image(x, y, ART.sheets, frame)).setOrigin(0).setDepth(depth);
  }

  private createStreet(): void {
    const s = displayScaleOf(this.textures.get(TEX.claySidewalk));
    for (let x = 0; x < GAME_WIDTH * 3; x += 320) {
      this.add.image(x, floors[0] - 2, TEX.claySidewalk).setOrigin(0).setScale(s).setDepth(-20);
      fitToTexture(this.add.image(x, floors[0] + 20, ROAD)).setOrigin(0).setDepth(-19);
    }
  }

  private createFront(i: number): void {
    const x0 = i * GAME_WIDTH;
    const front = this.run.fronts[i];
    const windows: Phaser.GameObjects.Sprite[] = [];
    // La medianera, más atrás, tapa lo que queda entre casa y casa.
    for (const x of i === this.run.fronts.length - 1 ? [x0, x0 + GAME_WIDTH] : [x0]) for (const y of floors) this.sheetAt('pelada', x - cell.w / 2, y - cell.h, Z.room - 5).setTint(0xb08a80);
    const sheet = (frame: string, x: number, y: number, depth: number) => this.sheetAt(frame, x, y, depth);
    for (const c of front.cells) {
      const x = x0 + c.x - cell.w / 2;
      const y = floors[c.floor] - cell.h;
      if (c.kind === 'puerta') sheet('puerta', x, y, Z.wall);
      else if (c.kind === 'ventana') {
        sheet(`ventana${(c.col + c.floor + i) % 3}`, x, y, Z.wall);
        sheet('adentro', x + 14, y + 8, Z.room);
        // En casi todas hay alguien mirando.
        if ((c.col * 5 + c.floor * 3 + i) % 4 === 0) continue;
        const look = NEIGHBOURS[(c.id * 7 + i) % NEIGHBOURS.length];
        const who = standUp(this.add.sprite(x0 + c.x, y + 57, TEX.npc(look), 'walk0'), { x: 0.5, y: 1 }).setDepth(Z.people).setFlipX(c.col > 3);
        if (this.anims.exists(NPC_ANIM.idle(look))) who.play(NPC_ANIM.idle(look));
        windows.push(who);
      } else if (!c.asked) sheet(c.color, x, y, Z.wall);
      else {
        sheet('pelada', x, y, Z.wall);
        const tag = this.thing(`muestra-${c.color}`, x0 + c.x, y + 29, Z.tag);
        this.cells.push({
          cell: c,
          paint: sheet(c.color, x, y, Z.paint),
          wet: this.add.rectangle(x, y, cell.w, cell.h, 0xffffff).setOrigin(0).setDepth(Z.wet).setAlpha(0),
          tag,
          tagScale: tag.scale,
          splat: this.thing('manchon', x0 + c.x, y + 27, Z.tag - 1).setVisible(false),
        });
      }
    }
    this.people.push(windows);
    fitToTexture(this.add.image(x0, WALL_TOP - 15, ROOF)).setOrigin(0).setDepth(Z.pole - 1);

    // El andamio: caños, tablas (con sus huecos) y escaleras.
    for (const x of [13, 240, 467]) for (let y = floors[0]; y > floors[2] - 20; y -= cell.h) this.thing('cano', x0 + x, y, Z.pole).setOrigin(0.5, 1);
    for (const floor of [1, 2]) {
      const gaps = front.gaps.filter((g) => g.floor === floor).map((g) => g.x);
      const edges = [6, ...gaps.flatMap((x) => [x - CAMINITO.gap / 2, x + CAMINITO.gap / 2]), 474];
      for (let k = 0; k < edges.length; k += 2) this.plank(x0 + edges[k], x0 + edges[k + 1], floors[floor], k > 0, k + 2 < edges.length);
    }
    front.up.forEach((xs, floor) => xs.forEach((x) => this.thing('escalera', x0 + x, floors[floor] + (floor ? 1 : 3), Z.ladder).setOrigin(0.5, 1)));
    for (const can of front.cans) this.cans.set(can, this.thing(`tacho-${can.color}`, x0 + can.x, floors[0] + 5).setOrigin(0.5, 25 / 27));
    for (const s of front.soretes) {
      const art = URBAN_ART[['sorete-rulo', 'sorete-monton', 'sorete-bollo'][s.look]];
      const img = this.add.image(x0 + s.x, floors[s.floor] + FEET[s.floor] + 1, URBAN_KEYS.urbanos, art.frame).setOrigin(0.5, 1).setScale(0.85 / art.ppu).setDepth(Z.things + 1);
      this.poops.push({ img, gone: () => s.done });
    }
    for (const [k, c] of front.coins.entries()) this.coinViews.set(c, fitToTexture(this.add.sprite(x0 + c.x, c.y, TEX.coin)).setDepth(Z.things).play({ key: COIN_SPIN.key, startFrame: k % 4 }));
  }

  private plank(from: number, to: number, y: number, left: boolean, right: boolean): void {
    for (let x = from; x < to - 1; x += 56) {
      const p = this.thing('tablon', x, y, Z.plank).setOrigin(0, 0);
      const w = Math.min(57, to - x);
      if (w < 57) p.setCrop(0, 0, (p.width * w) / 57, p.height);
    }
    if (left) this.thing('borde', from + 2, y + 4, Z.plank + 1);
    if (right) this.thing('borde', to - 2, y + 4, Z.plank + 1);
  }

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.55).fillRoundedRect(4, 4, 54, 26, 5).fillRoundedRect(62, 4, 92, 26, 5).fillRoundedRect(158, 4, 66, 26, 5).fillRoundedRect(228, 4, 216, 26, 5);
    fitToTexture(this.add.image(16, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 27, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.miniRoller = fitToTexture(this.add.image(78, 18, ART.roller, 'seco')).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.miniRoller.setScale(this.miniRoller.scale * 0.72);
    this.pips = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    const tag = fitToTexture(this.add.image(172, 17, ART.sheets, 'rojo')).setScrollFactor(0).setDepth(DEPTH.overlay);
    tag.setScale(tag.scale * 0.3);
    this.doneText = addText(this, 184, 17, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.miniBus = this.thing('micro', 0, 16).setScrollFactor(0).setDepth(DEPTH.overlay + 1);
    this.miniBus.setScale(this.miniBus.scale * 0.27);
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, y: this.controls.moveY, jump })) this.react(e);
  }

  /** Dónde está quien pinta, en el mundo. */
  private get spot(): { x: number; y: number } {
    return { x: this.run.worldX, y: this.run.y };
  }

  private react(e: CaminitoEvent): void {
    const { run } = this;
    const { x, y } = this.spot;
    switch (e.type) {
      case 'jump':
        audio.play('jump');
        this.dust(x, y, 2);
        break;
      case 'land':
        audio.play('land');
        this.dust(x, y, 2);
        break;
      case 'climb':
        audio.play('dash');
        break;
      case 'dip': {
        audio.play('splash');
        this.dipping = 0.22;
        const can = this.cans.get(e.can);
        if (can) this.tweens.add({ targets: can, scaleY: can.scaleY * 0.86, duration: 80, yoyo: true });
        this.drips(x + 8 * this.facing, floors[0] - 12, TINT[e.can.color], 6);
        break;
      }
      case 'dry':
        audio.play('bleh');
        this.floating(x, y - 58, '¡SE SECÓ EL RODILLO!', 0xffe9b0);
        break;
      case 'painted': {
        audio.play('bonus', run.done % 8);
        const at = this.worldOf(e.cell);
        this.drips(at.x, at.y, TINT[e.cell.color], 10);
        break;
      }
      case 'spoiled': {
        audio.play('splat');
        const at = this.worldOf(e.cell);
        this.drips(at.x, at.y, 0xffffff, 8);
        this.floating(at.x, at.y - 22, '¡OTRA MANO!', 0xffffff);
        break;
      }
      case 'coin':
        audio.play('coin', run.coins % 8);
        this.coinViews.get(e.coin)?.setVisible(false);
        break;
      case 'pigeon':
        audio.play('coo');
        break;
      case 'scared':
        audio.play('flap');
        audio.play('coin', run.coins % 8);
        this.floating(run.at * GAME_WIDTH + e.pigeon.x, PIGEON_Y + 4, '¡FUERA! +1', 0xffd23f);
        break;
      case 'ball':
        audio.play('warning');
        break;
      case 'hit':
        audio.play(e.by === 'pelota' ? 'lifeLost' : 'splat');
        this.cameras.main.shake(180, 0.006);
        this.floating(x, y - 58, OUCH[e.by], 0xff8a7a);
        for (let i = 0; i < 5; i++) {
          const star = this.starImage(x, y - 34).setDepth(DEPTH.effects);
          const a = (i / 5) * Math.PI * 2;
          this.tweens.add({ targets: star, x: x + Math.cos(a) * 32, y: y - 34 + Math.sin(a) * 22, angle: 240, alpha: 0, duration: 600, onComplete: () => star.destroy() });
        }
        break;
      case 'front':
        this.cheer();
        if (run.at < run.fronts.length - 1) {
          audio.play('checkpoint');
          this.shout(['¡QUEDÓ HERMOSA!', '¡UNA MÁS Y ESTAMOS!'][run.at], 0x6fe07a);
        }
        break;
      case 'win':
        this.finish(true);
        break;
      case 'late':
        this.finish(false);
        break;
    }
  }

  private worldOf(c: Cell): { x: number; y: number } {
    return { x: this.run.at * GAME_WIDTH + c.x, y: floors[c.floor] - cell.h / 2 };
  }

  /** Los que miran por la ventana festejan cuando su casa queda lista. */
  private cheer(): void {
    for (const who of this.people[this.run.at] ?? []) this.tweens.add({ targets: who, y: '-=5', duration: 140, yoyo: true, repeat: 4, ease: 'Quad.out' });
    this.confetti(this.run.at * GAME_WIDTH);
  }

  private confetti(x0: number): void {
    for (let i = 0; i < 36; i++) {
      const bit = fitToTexture(this.add.image(x0 + Math.random() * GAME_WIDTH, -10 - Math.random() * 40, TEX.fx, FX_FRAMES.confetti)).setTint([0xff5a4a, 0xffd23f, 0x6fe07a, 0x5fc3e0, 0xf08fb0][i % 5]).setDepth(DEPTH.effects);
      this.tweens.add({ targets: bit, y: 290, angle: 500, duration: 1300 + Math.random() * 1300, onComplete: () => bit.destroy() });
    }
  }

  private dust(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const puff = fitToTexture(this.add.image(x + (Math.random() - 0.5) * 16, y + 1, TEX.fx, FX_FRAMES.dust)).setAlpha(0.7).setDepth(Z.player + 2);
      this.tweens.add({ targets: puff, x: puff.x + (Math.random() - 0.5) * 26, y: puff.y - 7, alpha: 0, duration: 400, onComplete: () => puff.destroy() });
    }
  }

  /** Gotitas de pintura para todos lados. */
  private drips(x: number, y: number, tint: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const drop = this.add.circle(x, y, 1.2 + Math.random() * 1.6, tint).setDepth(Z.player + 2);
      const a = Math.random() * Math.PI * 2;
      const r = 14 + Math.random() * 22;
      this.tweens.add({ targets: drop, x: x + Math.cos(a) * r, y: { value: y + Math.sin(a) * r + 12, ease: 'Quad.in' }, alpha: 0, duration: 420 + Math.random() * 200, onComplete: () => drop.destroy() });
    }
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const left = this.run.at * GAME_WIDTH;
    const t = addText(this, Phaser.Math.Clamp(x, left + 80, left + GAME_WIDTH - 80), Math.max(42, y), text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 10, alpha: 0, delay: 650, duration: 450, onComplete: () => t.destroy() });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    const x0 = run.at * GAME_WIDTH;
    // El micro para del lado donde no la tapa.
    const stop = x0 + (run.x > 240 ? 120 : 360);
    const bus = this.thing('micro', x0 - 100, GAME_HEIGHT - 4, Z.bus).setOrigin(0.5, 1);
    this.tweens.add({ targets: bus, x: stop, duration: won ? 1500 : 1100, ease: 'Cubic.out', onComplete: () => audio.play('horn') });
    if (won) {
      audio.play('victory');
      this.confetti(x0);
      // Los turistas sacan fotos.
      this.time.addEvent({
        delay: 330,
        repeat: 12,
        startAt: -1300,
        callback: () => {
          const flash = this.add.circle(bus.x - 44 + Math.random() * 88, bus.y - 42, 7, 0xffffff).setDepth(Z.bus + 1);
          this.tweens.add({ targets: flash, scale: 2.4, alpha: 0, duration: 230, onComplete: () => flash.destroy() });
        },
      });
    } else audio.play('gameOver');
    this.time.delayedCall(won ? 2300 : 1700, () => {
      const detail = won ? `SOBRARON ${run.left.toFixed(0)} s · GOLPES ${run.hits} · MONEDAS ${run.coins}` : `CHAPAS ${run.done} DE ${NEED} · GOLPES ${run.hits} · MONEDAS ${run.coins}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 104 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    const k = run.moving;
    this.cameras.main.setScroll((run.at + (run.phase === 'move' ? k * k * (3 - 2 * k) : 0)) * GAME_WIDTH, 0);
    this.sky?.update(dt, this.cameras.main.scrollX * 0.1);
    this.dipping = Math.max(0, this.dipping - dt);
    this.drawCells();
    this.drawMe(dt);
    this.drawBirds();
    this.drawFalling();
    for (const p of this.poops) if (p.img.visible && p.gone()) p.img.setVisible(false);
    this.drawHud(dt);
  }

  private drawCells(): void {
    const { run } = this;
    const here = this.state === 'ride' && run.phase === 'paint' ? run.cellAt(run.x, run.floor) : null;
    const wanted = here && here.paint < 1 && here.color !== run.brush?.color ? here : null;
    for (const v of this.cells) {
      const c = v.cell;
      v.paint.setVisible(c.paint > 0).setCrop(0, 0, v.paint.width, v.paint.height * c.paint);
      // Fresca, brilla; se apaga a medida que se seca.
      v.wet.setAlpha(c.fresh > 0 ? 0.2 * Math.min(1, c.fresh / 1.5) * (0.55 + 0.45 * Math.sin(this.clock * 9)) : 0);
      const pulse = v.cell === wanted ? 1.15 + 0.12 * Math.sin(this.clock * 14) : 1;
      v.tag.setVisible(c.paint < 1).setAlpha(1 - c.paint).setScale(v.tagScale * pulse);
      v.splat.setVisible(c.spoiled && c.paint < 0.5);
    }
    // El tacho del color que hace falta da saltitos.
    for (const can of run.front.cans) this.cans.get(can)?.setY(floors[0] + 5 - (wanted?.color === can.color ? 5 * Math.abs(Math.sin(this.clock * 8)) : 0));
  }

  private drawMe(dt: number): void {
    const { run, me, roller } = this;
    const { x, y } = this.spot;
    const dx = x - this.lastX;
    this.lastX = x;
    const moving = Math.abs(dx) > 0.05 && dt > 0;
    if (moving && !run.climbing) this.facing = Math.sign(dx);
    if (run.grounded && moving) this.ran += Math.abs(dx);
    let frame = 'quieta';
    if (this.state === 'intro') frame = 'saluda';
    else if (run.phase === 'won') frame = `gana${Math.floor(this.clock * 5) % 2}`;
    else if (run.phase === 'lost') frame = 'triste';
    else if (run.dizzy > 0) frame = 'golpe';
    else if (run.climbing) frame = `sube${Math.floor(run.climbing.t * 3.9) % 2}`;
    else if (run.phase === 'move' && run.moving < 0.3 && y < floors[0] - 1) frame = 'salta';
    else if (!run.grounded) frame = 'salta';
    else if (this.dipping > 0) frame = 'moja';
    else if (run.busy) frame = `pinta${[0, 1, 2][Math.min(2, Math.floor(run.busy.paint * 3))]}`;
    else if (moving) frame = `anda${Math.floor(this.ran / STRIDE) % 8}`;
    if (me.frame.name !== frame) me.setFrame(frame, false, false);
    // Entre un piso y otro, los pies pasan de a poco de una altura a la otra.
    const t = Phaser.Math.Clamp((y - floors[1]) / (floors[0] - floors[1]), 0, 1);
    const feet = y + FEET[1] + (FEET[0] - FEET[1]) * t;
    const back = frame.startsWith('pinta') || frame.startsWith('sube');
    const side = back ? 1 : this.facing;
    me.setPosition(x, feet).setFlipX(side < 0);
    const alpha = this.state === 'ride' && run.dizzy === 0 && run.safe > 0 && this.clock % 0.16 < 0.07 ? 0.45 : 1;
    me.setAlpha(alpha);
    const [hx, hy, angle] = this.hands[frame];
    const paint = run.brush?.color ?? 'seco';
    if (roller.frame.name !== paint) roller.setFrame(paint, false, false);
    roller.setPosition(x + hx * side, feet - hy).setFlipX(side < 0).setAngle(angle * side).setAlpha(alpha).setDepth(frame.startsWith('sube') ? Z.player - 1 : Z.player + 1);
  }

  private keep<V>(views: Map<number, V>, alive: { id: number }[], drop: (v: V) => void): void {
    for (const [id, v] of views) {
      if (alive.some((a) => a.id === id)) continue;
      drop(v);
      views.delete(id);
    }
  }

  private drawBirds(): void {
    const { run } = this;
    const art = ANIMAL_ART.paloma;
    const fly = art.anims.volar;
    this.keep(this.birdViews, run.pigeons, (v) => v.forEach((o) => o.destroy()));
    const make = (p: Pigeon): Img[] => {
      const made = [this.add.image(0, 0, art.key, fly.frames[0]).setScale(1.9 / ANIMAL_PPU).setDepth(Z.ball + 2), this.thing('aviso').setDepth(DEPTH.effects)];
      this.birdViews.set(p.id, made);
      return made;
    };
    for (const p of run.pigeons) {
      const [bird, sign] = this.birdViews.get(p.id) ?? make(p);
      const from = p.col > 3 ? 1 : -1;
      const x = run.at * GAME_WIDTH + p.x;
      const flap = fly.frames[Math.floor(p.t * fly.fps * 1.4) % fly.frames.length];
      if (p.mood === 'llega') {
        const u = 1 - Math.min(1, p.t / CAMINITO.pigeon.arrive);
        bird.setPosition(x + from * 150 * u, PIGEON_Y - 60 * u * u).setFlipX(from > 0).setFrame(flap, false, false);
      } else if (p.mood === 'avisa') {
        // Aletea en el lugar y tiembla cada vez más.
        bird.setPosition(x + Math.sin(this.clock * 40) * 1.6 * (p.t / CAMINITO.pigeon.warn), PIGEON_Y + 2 * Math.sin(p.t * 7)).setFrame(flap, false, false);
      } else bird.setPosition(x - from * 190 * p.t, PIGEON_Y - 110 * p.t).setFlipX(from > 0).setFrame(flap, false, false);
      sign.setVisible(p.mood === 'avisa' && this.clock % 0.26 < 0.17).setPosition(x, WALL_TOP + 14);
    }
  }

  private drawFalling(): void {
    const { run } = this;
    const x0 = run.at * GAME_WIDTH;
    this.keep(this.dropViews, run.drops, (v) => v.destroy());
    this.keep(this.ballViews, run.balls, (v) => v.destroy());
    const drop = (d: Drop): Img => {
      const v = fitToTexture(this.thing('cae', 0, 0, Z.ball), 1.5);
      this.dropViews.set(d.id, v);
      return v;
    };
    const ball = (b: Ball): Img => {
      const v = this.thing('aviso', 0, 0, Z.ball);
      this.ballViews.set(b.id, v);
      return v;
    };
    for (const d of run.drops) (this.dropViews.get(d.id) ?? drop(d)).setPosition(x0 + d.x, d.y);
    for (const b of run.balls) {
      const v = this.ballViews.get(b.id) ?? ball(b);
      if (b.warn > 0) v.setPosition(x0 + (b.dir > 0 ? 12 : GAME_WIDTH - 12), floors[0] - 14).setVisible(this.clock % 0.26 < 0.17);
      else v.setFrame('pelota', true, false).setVisible(true).setPosition(x0 + b.x, floors[0] - 1 - 5 * Math.abs(Math.sin(b.x * 0.055))).setAngle(b.x * 7);
    }
  }

  private drawHud(dt: number): void {
    const { run, bar, pips } = this;
    this.coinText.setText(String(run.coins));
    this.doneText.setText(`${run.done}/${NEED}`);
    const color = run.brush?.color;
    if (this.miniRoller.frame.name !== (color ?? 'seco')) this.miniRoller.setFrame(color ?? 'seco', false, false);
    pips.clear();
    const { coats, dry } = CAMINITO.roller;
    for (let i = 0; i < coats; i++) pips.fillStyle(run.brush && i < run.brush.coats ? TINT[run.brush.color] : 0x4a3657, 1).fillCircle(100 + i * 13, 13, 4.4);
    // Abajo, lo que falta para que se seque.
    pips.fillStyle(0x3a2d49, 1).fillRoundedRect(95, 21, 50, 4, 2);
    if (run.brush && run.brush.dry > 0.8) {
      const low = run.brush.dry < 4 && this.clock % 0.4 < 0.2;
      pips.fillStyle(low ? 0xff5a4a : 0xfff1d2, 1).fillRoundedRect(95, 21, (50 * run.brush.dry) / dry, 4, 2);
    }
    // El micro se acerca a Caminito.
    const t = 1 - run.left / CAMINITO.time;
    const low = run.left < HURRY;
    bar.clear().fillStyle(0x3a2d49, 1).fillRoundedRect(236, 20, 200, 5, 2);
    if (t > 0.02) bar.fillStyle(low && this.clock % 0.5 < 0.25 ? 0xffffff : low ? 0xff5a4a : 0x6fc3f0, 1).fillRoundedRect(236, 20, 200 * t, 5, 2);
    bar.fillStyle(0xffd23f, 1).fillRect(435, 9, 2, 16).fillTriangle(435, 9, 427, 12, 435, 15);
    this.miniBus.setPosition(248 + 172 * t, 13 + (low ? Math.sin(this.clock * 30) * 0.8 : 0));
    if (this.state !== 'ride' || !low || this.hurried || dt === 0) return;
    this.hurried = true;
    audio.play('warning');
    this.shout('¡YA SE VE EL MICRO!', 0xffd23f);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): CaminitoRun {
    return this.run;
  }
}
