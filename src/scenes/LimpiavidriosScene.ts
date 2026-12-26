import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { ENVIRONMENTS } from '../data/environments';
import { URBAN_ART, URBAN_KEYS } from '../data/urban';
import { COIN_SPIN, FX_FRAMES, NPC_ANIM, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { displayScaleOf, fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { LIMPIA_LEVEL, limpiaLevel } from '../limpiavidrios/facade';
import { LimpiaRun, POSTIGO_OPENS, type LimpiaEvent, type LiveThing, type LiveWindow } from '../limpiavidrios/LimpiaRun';
import { LIMPIA } from '../limpiavidrios/limpiaTuning';
import { loadAnimalArt } from '../systems/AnimalSystem';
import type { ArtGroup } from '../assets/manifest';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';
import { EspecialScene, HUD } from './EspecialScene';

const DIR = 'assets/limpiavidrios';
const WHO = 'limpia-limpiador';
const THINGS = 'limpia-cosas';
const WALL = (name: string) => `limpia-${name}`;
const PIECES = ['pared', 'medianera', 'azotea', 'entrada', 'cornisa'];
/** De la prueba de la moto se usan los carteles de aviso y la estrella. */
const SIGNS = 'moto-cosas';
const ROAD = 'moto-avenida';
/** Cuánto se ve por debajo de la puerta al llegar: ahí va el resultado. */
const BELOW = 126;
/** De atrás para adelante. */
const Z = { room: -905, people: -900, wall: -800, dirt: -795, frame: -790, side: -785, stuck: -700, shadow: 90, rope: 99, player: 100, flying: 200 };
/** El dibujo del limpiavidrios mide 64 × 92: la argolla de donde cuelga, y cuánto queda arriba de su centro. */
const RING = { x: 34 / 64, y: 1 - 76.4 / 92, above: 36 };
/** Debajo del último piso: hasta dónde llega el edificio cuando apoya los pies. */
const GROUND = 28;
const ENTRY = 112;
const POOPS_AT = [138, 262, 372];

const T = {
  title: 'EL LIMPIAVIDRIOS',
  how: 'BAJÁ DEL EDIFICIO Y DEJÁ LOS VIDRIOS BRILLANTES',
  keys: 'IZQUIERDA Y DERECHA: TE HAMACÁS · ESPACIO: PATEÁS LA PARED\nARRIBA: FRENÁS · ABAJO: SOLTÁS LA SOGA',
  touch: 'IZQUIERDA DE LA PANTALLA: TE HAMACÁS\nDERECHA: PATEÁS LA PARED',
  won: '¡QUEDARON RELUCIENTES!',
  meh: '¡LLEGASTE A LA VEREDA!',
  lost: 'SE CORTÓ LA SOGA',
};
const OUCH: Record<string, string> = {
  aire: '¡CUIDADO CON EL AIRE!',
  ropa: '¡TE LLEVASTE LA ROPA!',
  postigo: '¡POSTIGAZO!',
  balcon: '¡EL BALCÓN!',
  cornisa: '¡HAY QUE PATEAR LA PARED!',
  vecina: '¡SEÑORA, LA ALFOMBRA!',
  maceta: '¡MACETAZO!',
  paloma: '¡PALOMA DE MIERDA!',
};
/** Los que andan por su casa, y los que se quedan mirando. */
const INSIDE = ['abuelo', 'lady', 'mate', 'yoga', 'oficinista', 'musico', 'celular', 'vecina', 'barbudo', 'pintor'];
/** Lo que se dibuja: también los vecinos de La Boca y de Palermo, que acá viven en el edificio. */
const GROUPS: ArtGroup[] = ['people', 'level', 'people-la-boca', 'people-palermo'];
const CATS: [string, string][] = [['gato-tuxedo', 'mirar'], ['gatito', 'jugar'], ['gato-peludo', 'sentado']];

interface Resident {
  objs: Phaser.GameObjects.Sprite[];
  move: (t: number) => void;
}

interface Room {
  y: number;
  objs: Phaser.GameObjects.Image[];
  resident: Resident | null;
  dirt: { img: Phaser.GameObjects.Image; window: LiveWindow } | null;
}

interface ThingView {
  thing: LiveThing;
  objs: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[];
  place: (dt: number) => void;
}

/**
 * El nivel especial del centro: se baja un edificio en una silleta, limpiando
 * vidrios (suelto, con ?prueba=limpiavidrios, en desarrollo o con ?debug). La
 * mecánica está en src/limpiavidrios; acá sólo se dibuja y suena.
 */
export class LimpiavidriosScene extends EspecialScene {
  private run!: LimpiaRun;
  private sky: ClaySky | null = null;
  private walls: Phaser.GameObjects.Image[] = [];
  private sides: { img: Phaser.GameObjects.Image; k: number; from: number }[] = [];
  private rooms: Room[] = [];
  private views: ThingView[] = [];
  private body!: Phaser.GameObjects.Image;
  private shade!: Phaser.GameObjects.Image;
  private rope!: Phaser.GameObjects.TileSprite;
  private camY = 0;
  private wiping = 0;
  private tilt = 0;
  private lives: Phaser.GameObjects.Image[] = [];
  private signs: Phaser.GameObjects.Image[] = [];
  private coins!: Phaser.GameObjects.BitmapText;
  private windowsText!: Phaser.GameObjects.BitmapText;
  private floorText!: Phaser.GameObjects.BitmapText;
  private bar!: Phaser.GameObjects.Graphics;
  private porter!: Phaser.GameObjects.Sprite;

  constructor() {
    super(SCENES.LIMPIAVIDRIOS);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const atlas = (key: string, path: string) => {
      if (!this.textures.exists(key)) this.load.atlas(key, `${path}@${scale}.webp`, atlasData(`${path}@${scale}.json`));
    };
    atlas(WHO, `${DIR}/limpiador`);
    atlas(THINGS, `${DIR}/cosas`);
    atlas(SIGNS, 'assets/moto/cosas');
    for (const name of PIECES) if (!this.textures.exists(WALL(name))) this.load.image(WALL(name), `${DIR}/${name}@${scale}.webp`);
    if (!this.textures.exists(ROAD)) this.load.image(ROAD, `assets/moto/avenida@${scale}.webp`);
    loadAnimalArt(this, ['paloma', ...CATS.map(([id]) => id)]);
    queueArt(this, ...GROUPS);
    queueUrbanAtlas(this, 'urbanos');
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const key of [ROAD, ...PIECES.map(WALL)]) this.textures.get(key).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [WHO, THINGS, SIGNS, ROAD, ...PIECES.map(WALL)]) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { walls: [], sides: [], rooms: [], views: [], lives: [], signs: [], camY: -LIMPIA.screenY, wiping: 0, tilt: 0 });
    this.run = new LimpiaRun(limpiaLevel());
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#8fd0f2');
    this.createBuilding();
    this.views = this.run.things.map((h) => this.viewOf(h));
    this.createPlayer();
    this.createHud();
    this.showIntro({ ...T, y: 200 });
    audio.playMusic(barrioMusicKey(LIMPIA_LEVEL.barrioId));
    this.draw(0);
  }

  // ---------------------------------------------------------------- el edificio

  private thing(frame: string, x: number, y: number, depth = Z.stuck): Phaser.GameObjects.Image {
    return fitToTexture(this.add.image(x, y, THINGS, frame)).setDepth(depth);
  }

  private createBuilding(): void {
    const { length } = this.run.facade;
    const piece = (name: string, x: number, y: number, depth: number) => fitToTexture(this.add.image(x, y, WALL(name))).setOrigin(0).setDepth(depth);
    // El cielo está hecho para verse sobre las casas: acá ocupa toda la pantalla, con la ciudad más abajo.
    const before = this.children.length;
    this.sky = addClaySky(this, ENVIRONMENTS.day);
    for (const o of this.children.list.slice(before) as Phaser.GameObjects.Image[]) {
      if (o.depth === DEPTH.sky) o.setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
      else if (o.depth === DEPTH.skyline) o.setY(GAME_HEIGHT - o.displayHeight);
    }
    // La pared y las medianeras se van corriendo con la cámara: con cuatro pisos alcanza.
    this.walls = [0, 1, 2, 3].map(() => piece('pared', LIMPIA.left, 0, Z.wall));
    const half = Math.round(LIMPIA.floors * 0.4) * LIMPIA.floor;
    const low = Math.round(LIMPIA.floors * 0.15) * LIMPIA.floor;
    this.sides = [0, 1, 2, 3].flatMap((k) => [
      { img: piece('medianera', LIMPIA.left - 40, 0, Z.side).setTint(0xf2ddd2), k, from: half },
      { img: piece('medianera', LIMPIA.left + LIMPIA.width, 0, Z.side), k, from: low },
    ]);
    piece('azotea', LIMPIA.left, -42, Z.side);
    const ground = length + GROUND;
    piece('entrada', LIMPIA.left, ground - ENTRY, Z.side);
    addText(this, LIMPIA.left + LIMPIA.width / 2, ground - ENTRY + 14, 'EDIFICIO BRILLO', { origin: 0.5, depth: Z.side + 1, color: 0xffe9b0 });
    const s = displayScaleOf(this.textures.get(TEX.claySidewalk));
    for (const x of [0, 320]) {
      fitToTexture(this.add.image(x, ground + 90, ROAD)).setOrigin(0).setDepth(Z.side);
      this.add.image(x, ground, TEX.claySidewalk).setOrigin(0).setScale(s).setDepth(Z.side + 1);
    }
    // Los soretes de la vereda: hay que mirar dónde se aterriza.
    for (const [i, x] of POOPS_AT.entries()) {
      const art = URBAN_ART[['sorete-rulo', 'sorete-monton', 'sorete-bollo'][i]];
      this.add.image(x, ground + 17, URBAN_KEYS.urbanos, art.frame).setOrigin(0.5, 1).setScale(1 / art.ppu).setDepth(Z.player - 1);
    }
    this.porter = standUp(this.add.sprite(LIMPIA.left + LIMPIA.width / 2 + 52, ground + 6, TEX.npc('portero'), 'idle'), { x: 0.5, y: 1 }).setDepth(Z.player - 2).setFlipX(true).play(NPC_ANIM.idle('portero'));

    for (let floor = 0; floor < LIMPIA.floors; floor++) LIMPIA.columns.forEach((x, column) => this.rooms.push(this.roomAt(floor, column, x)));
  }

  private roomAt(floor: number, column: number, x: number): Room {
    const y = floor * LIMPIA.floor + LIMPIA.window.y;
    const look = (floor * 7 + column * 13 + ((floor * column) % 5)) % 30;
    const dirty = this.run.windows.find((w) => w.floor === floor && w.column === column);
    const objs = [this.thing(`cuarto${(floor * 2 + column + (look % 5)) % 3}`, x, y, Z.room), this.thing('marco', x, y + 2, Z.frame)];
    const forced = this.run.things.find((h) => Math.abs(h.x - x) < 4 && Math.abs(h.y - y) < 45 && (h.kind === 'vecina' || h.kind === 'postigo'));
    const resident = forced ? this.neighbour(forced.kind === 'vecina' ? 'senora' : 'abuelo', x, y, 0) : dirty || look % 2 === 0 ? this.residentAt(look, x, y) : null;
    let dirt: Room['dirt'] = null;
    if (dirty) {
      const img = this.thing(`mugre${dirty.look % 2}`, x, y, Z.dirt).setFlipX(dirty.look % 4 > 1);
      objs.push(img);
      dirt = { img, window: dirty };
    }
    return { y, objs, resident, dirt };
  }

  /** Quién vive ahí: alguien que va y viene, una pareja bailando el tango o un gato. */
  private residentAt(look: number, x: number, y: number): Resident {
    if (look % 7 === 2) return this.tango(x, y);
    if (look % 7 === 4 || look % 7 === 6) return this.cat(CATS[look % CATS.length], x, y);
    return this.neighbour(INSIDE[look % INSIDE.length], x, y, 11);
  }

  private neighbour(look: string, x: number, y: number, range: number): Resident {
    const who = standUp(this.add.sprite(x, y + 40, TEX.npc(look), look === 'senora' ? 'idle' : 'walk0'), { x: 0.5, y: 1 }).setDepth(Z.people);
    if (range && this.anims.exists(NPC_ANIM.walk(look))) who.play({ key: NPC_ANIM.walk(look), startFrame: 0, frameRate: 6 });
    const start = x * 0.7 + y;
    return {
      objs: [who],
      move: (t) => {
        if (!range) return;
        const u = t * 0.8 + start;
        who.setX(x + range * Math.sin(u)).setFlipX(Math.cos(u) < 0);
      },
    };
  }

  private tango(x: number, y: number): Resident {
    const pair = ['tanguero', 'tanguera'].map((look, i) => {
      const who = standUp(this.add.sprite(x, y + 42, TEX.npc(look), 'walk0'), { x: 0.5, y: 1 }).setDepth(Z.people + i).setFlipX(i === 1);
      if (this.anims.exists(NPC_ANIM.walk(look))) who.play({ key: NPC_ANIM.walk(look), startFrame: i * 4, frameRate: 7 });
      return who;
    });
    return { objs: pair, move: (t) => pair.forEach((who, i) => who.setX(x + (i ? 8 : -8) + 5 * Math.sin(t * 1.6 + x)).setRotation(0.08 * Math.sin(t * 1.6 + x + 1))) };
  }

  private cat([id, name]: [string, string], x: number, y: number): Resident {
    const art = ANIMAL_ART[id];
    const anim = art.anims[name];
    const cat = this.add.sprite(x, y + 31, art.key, anim.frames[0]).setOrigin(art.anchor.x / art.canvas.w, art.anchor.y / art.canvas.h).setScale(2.3 / ANIMAL_PPU).setDepth(Z.people);
    return { objs: [cat], move: (t) => cat.setFrame(anim.frames[Math.floor(t * anim.fps + x) % anim.frames.length]) };
  }

  // ---------------------------------------------------------------- lo que estorba

  private viewOf(h: LiveThing): ThingView {
    const still = (...objs: ThingView['objs']): ThingView => ({ thing: h, objs, place: () => undefined });
    switch (h.kind) {
      case 'aire': {
        const drop = this.thing('gota', h.x + 12, h.y, Z.stuck - 1);
        return { thing: h, objs: [drop, this.thing('aire', h.x, h.y + 2)], place: () => {
          const u = (this.clock * 0.9 + h.look * 0.13) % 1;
          drop.setPosition(h.x + 12, h.y + 14 + 70 * u * u).setAlpha(1 - u);
        } };
      }
      case 'ropa': {
        const line = this.thing(`ropa${h.look % 2}`, h.x, h.y - 13).setOrigin(0.5, 0.1);
        return { thing: h, objs: [line], place: () => line.setRotation(0.035 * Math.sin(this.clock * 2.4 + h.x)) };
      }
      case 'cornisa':
        return still(fitToTexture(this.add.image(h.x, h.y + 4, WALL('cornisa'))).setDepth(Z.stuck));
      case 'balcon':
        return still(this.thing('balcon', h.x, h.y));
      case 'vecina': {
        const rug = this.thing('alfombra0', h.x, h.y - 24).setOrigin(0.5, 0);
        let dust = 0;
        return { thing: h, objs: [rug], place: (dt) => {
          rug.setFrame(Math.floor(this.clock * 5) % 2 ? 'alfombra1' : 'alfombra0').setRotation(0.12 * Math.sin(this.clock * 15.7));
          dust -= dt;
          if (dust <= 0) {
            dust = 0.4;
            this.puff(h.x, h.y + 24, 18 * Math.sin(this.clock * 7));
          }
        } };
      }
      case 'postigo': {
        const leaves = [-1, 1].map((side) => this.thing('postigo', h.x + side * 25, h.y).setOrigin(0, 0.5));
        const s = leaves[0].scaleX;
        return { thing: h, objs: leaves, place: () => {
          // Tiembla para avisar, y de golpe se abre para afuera.
          const open = h.awake ? Phaser.Math.Clamp((h.age - POSTIGO_OPENS + 0.06) / 0.16, 0, 1) : 0;
          const shake = h.awake && open === 0 ? 1.4 * Math.sin(this.clock * 60) : 0;
          leaves.forEach((leaf, i) => leaf.setX(h.x + (i ? 25 : -25) + shake).setScale((i ? -1 : 1) * s * Math.cos(Math.PI * open), leaf.scaleY).setDepth(open > 0.5 ? Z.stuck + 1 : Z.stuck));
        } };
      }
      case 'maceta': {
        const pot = this.thing('maceta', h.x, h.y, Z.flying);
        return { thing: h, objs: [pot], place: () => pot.setPosition(h.x, h.y).setRotation(0.5 * Math.sin(h.age * 6)) };
      }
      case 'paloma': {
        const art = ANIMAL_ART.paloma;
        const fly = art.anims.volar;
        const bird = this.add.image(h.x, h.y, art.key, fly.frames[0]).setScale(1.15 / ANIMAL_PPU).setDepth(Z.flying).setFlipX(h.vx < 0);
        return { thing: h, objs: [bird], place: () => bird.setPosition(h.x, h.y + 4 * Math.sin(h.age * 5)).setFrame(fly.frames[Math.floor(h.age * fly.fps) % fly.frames.length]) };
      }
      case 'ovillo': {
        const roll = this.thing('ovillo', h.x, h.y);
        return { thing: h, objs: [roll], place: () => roll.setY(h.y + 2 * Math.sin(this.clock * 4)) };
      }
      case 'moneda':
        return still(fitToTexture(this.add.sprite(h.x, h.y, TEX.coin)).setDepth(Z.stuck).play({ key: COIN_SPIN.key, startFrame: h.look % 4 }));
    }
  }

  // ---------------------------------------------------------------- el limpiavidrios

  private createPlayer(): void {
    const figure = () => fitToTexture(this.add.image(0, 0, WHO, 'saluda')).setOrigin(RING.x, RING.y);
    this.shade = figure().setTintFill(0x1c1426).setAlpha(0.26).setDepth(Z.shadow);
    this.rope = this.add.tileSprite(0, 0, 5, 220, THINGS, 'soga').setOrigin(0.5, 1).setDepth(Z.rope);
    const s = displayScaleOf(this.textures.get(THINGS));
    this.rope.setTileScale(s, s);
    this.body = figure().setDepth(Z.player);
  }

  private pose(frame: string): void {
    if (this.body.frame.name === frame) return;
    for (const img of [this.body, this.shade]) img.setFrame(frame, true, false).setOrigin(RING.x, RING.y);
  }

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.5).fillRoundedRect(4, 4, 56, 26, 5).fillRoundedRect(66, 4, 104, 26, 5).fillRoundedRect(176, 4, 176, 26, 5).fillRoundedRect(358, 4, 92, 26, 5);
    fitToTexture(this.add.image(18, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coins = addText(this, 30, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.lives = Array.from({ length: LIMPIA.rope }, (_, i) => this.thing('ovillo', 82 + i * 24, 17, DEPTH.overlay).setScrollFactor(0));
    for (const l of this.lives) l.setScale(l.scale * 0.8);
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.windowsText = addText(this, 344, 17, '', { ...HUD, origin: [1, 0.5], color: 0xffffff });
    this.floorText = addText(this, 442, 17, '', { ...HUD, origin: [1, 0.5], color: 0x8fd8ff });
    this.signs = [0, 1, 2].map(() => fitToTexture(this.add.image(0, 0, SIGNS, 'aviso-cuidado')).setScrollFactor(0).setDepth(DEPTH.overlay - 2).setVisible(false));
  }

  protected starImage(x: number, y: number): Phaser.GameObjects.Image {
    return fitToTexture(this.add.image(x, y, SIGNS, 'estrella'));
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, y: this.controls.moveY, jump })) this.react(e);
  }

  private react(e: LimpiaEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'kick':
        audio.play('jump');
        for (const dx of [2, 10]) this.puff(run.x + dx, run.y + 14, dx * 2);
        break;
      case 'touch':
        audio.play('land');
        break;
      case 'clean':
        audio.play('bonus', run.cleaned % 8);
        this.shineOn(e.window);
        break;
      case 'pickup':
        audio.play(e.thing.kind === 'moneda' ? 'coin' : 'checkpoint', run.coins % 8);
        if (e.thing.kind === 'ovillo') this.shout('¡SOGA NUEVA!', 0xffe9b0);
        this.views.find((v) => v.thing === e.thing)?.objs.forEach((o) => o.setVisible(false));
        break;
      case 'wake':
        if (e.thing.kind === 'maceta' || e.thing.kind === 'paloma') audio.play('warning');
        break;
      case 'hit':
        this.hurt(e.by, e.thing);
        break;
      case 'win':
        this.arrive();
        break;
      case 'snap':
        this.fall();
        break;
    }
  }

  private shineOn(w: LiveWindow): void {
    for (const [dx, dy, delay] of [[-12, -18, 0], [10, -4, 90], [-4, 16, 180]]) {
      const spark = this.starImage(w.x + dx, w.y + dy).setDepth(DEPTH.effects).setScale(0);
      this.tweens.add({ targets: spark, scale: displayScaleOf(spark.texture) * 1.2, angle: 120, delay, duration: 190, yoyo: true, onComplete: () => spark.destroy() });
    }
    // Al que está adentro le encanta.
    const room = this.rooms.find((r) => r.dirt?.window === w);
    if (room?.resident) this.tweens.add({ targets: room.resident.objs, y: '-=6', duration: 130, yoyo: true, repeat: 1, ease: 'Quad.out' });
  }

  private hurt(by: string, h: LiveThing): void {
    const { run } = this;
    audio.play('lifeLost');
    this.cameras.main.shake(200, 0.01);
    if (run.phase === 'down') this.shout(OUCH[by] ?? '¡AY!', 0xff5a4a);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bit = by === 'maceta' ? this.thing('tiesto', h.x, h.y, DEPTH.effects) : this.starImage(run.x, run.y - 14).setDepth(DEPTH.effects);
      this.tweens.add({ targets: bit, x: bit.x + Math.cos(a) * 46, y: bit.y + Math.sin(a) * 34 + (by === 'maceta' ? 40 : 0), angle: 260, alpha: 0, duration: 620, ease: 'Quad.out', onComplete: () => bit.destroy() });
    }
  }

  private arrive(): void {
    const { run } = this;
    this.end({ won: true, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    const ground = run.facade.length + GROUND + 14;
    const stepped = POOPS_AT.some((x) => Math.abs(x - run.x) < 17);
    this.body.setVisible(false);
    this.shade.setVisible(false);
    this.tweens.add({ targets: this.rope, y: '-=260', duration: 700, ease: 'Quad.in' });
    const who = fitToTexture(this.add.image(run.x, ground, WHO, 'festeja0')).setOrigin(0.5, 1 - 2 / 74).setDepth(Z.player);
    this.time.addEvent({ delay: 240, repeat: 14, callback: () => who.setFrame(who.frame.name === 'festeja0' ? 'festeja1' : 'festeja0') });
    this.porter.play(NPC_ANIM.wave('portero'));
    if (stepped) {
      audio.play('splat');
      this.shout('¡Y PISASTE UN SORETE!', 0xe8b98a);
    } else audio.play('victory');
    for (let i = 0; i < 6; i++) this.puff(run.x - 20 + i * 8, ground, -30 + i * 12);
    for (let i = 0; i < 40; i++) {
      const bit = fitToTexture(this.add.image(20 + Math.random() * 440, this.camY - 10 - Math.random() * 30, TEX.fx, FX_FRAMES.confetti)).setTint([0xff5a4a, 0xffd23f, 0x6fe07a, 0x5fc3e0, 0xf08fb0][i % 5]).setDepth(DEPTH.effects);
      this.tweens.add({ targets: bit, y: ground - 20 + Math.random() * 60, angle: 500, duration: 1400 + Math.random() * 1200, onComplete: () => bit.destroy() });
    }
    this.time.delayedCall(1500, () => this.showResult({ title: run.shine >= LIMPIA.stars.clean ? T.won : T.meh, color: 0x6fe07a, stars: run.stars, detail: this.score(), y: 209 }));
  }

  private score(): string {
    const { run } = this;
    return `VIDRIOS ${run.cleaned} DE ${run.windows.length} · GOLPES ${run.hits} · MONEDAS ${run.coins}`;
  }

  /** Se cortó la soga: cae, y lo ataja el toldo (no le pasa nada). */
  private fall(): void {
    const { run } = this;
    this.end({ won: false, stars: 0, score: 0, coins: run.coins, time: run.time });
    audio.play('doubleJump');
    this.pose('golpe');
    this.shade.setVisible(false);
    this.tweens.add({ targets: this.rope, y: '-=240', duration: 500, ease: 'Quad.in' });
    this.tweens.add({ targets: this.body, y: '+=330', angle: 200, duration: 900, ease: 'Quad.in' });
    this.time.delayedCall(950, () => {
      audio.play('gameOver');
      this.cameras.main.shake(160, 0.008);
      this.showResult({ title: T.lost, color: 0xff8a6a, stars: 0, detail: `TE ATAJÓ EL TOLDO · BAJASTE ${Math.floor(run.y / LIMPIA.floor)} PISOS · VIDRIOS ${run.cleaned}`, y: 172 });
      const who = fitToTexture(this.add.image(GAME_WIDTH / 2, 20, WHO, 'sentado')).setOrigin(0.45, 1 - 2 / 48).setScrollFactor(0).setDepth(DEPTH.overlay + 4);
      this.tweens.add({ targets: who, y: 115, duration: 600, ease: 'Bounce.out' });
    });
  }

  // ---------------------------------------------------------------- dibujar

  private puff(x: number, y: number, vx: number): void {
    const p = fitToTexture(this.add.image(x, y, TEX.fx, FX_FRAMES.dust)).setDepth(Z.player + 1).setAlpha(0.7);
    this.tweens.add({ targets: p, x: x + vx, y: y - 6, alpha: 0, scale: p.scale * 1.6, duration: 380, onComplete: () => p.destroy() });
  }

  protected draw(dt: number): void {
    const { run } = this;
    // Al llegar abajo la cámara se frena, y se ve la vereda.
    const last = run.facade.length + GROUND + BELOW - GAME_HEIGHT;
    this.camY = Math.min(last, run.y - LIMPIA.screenY);
    this.cameras.main.setScroll(0, this.camY);
    this.sky?.update(dt, run.y * 0.02);
    const top = this.camY;
    const bottom = top + GAME_HEIGHT;
    const first = Math.max(0, Math.floor(top / LIMPIA.floor));
    this.walls.forEach((w, i) => w.setY((first + i) * LIMPIA.floor).setVisible(first + i < LIMPIA.floors));
    for (const s of this.sides) s.img.setY((first + s.k) * LIMPIA.floor).setVisible((first + s.k) * LIMPIA.floor >= s.from && (first + s.k) * LIMPIA.floor < run.facade.length + GROUND);
    for (const room of this.rooms) {
      const seen = room.y > top - 50 && room.y < bottom + 50;
      room.objs.forEach((o) => o.setVisible(seen));
      room.resident?.objs.forEach((o) => o.setVisible(seen));
      if (!seen) continue;
      room.resident?.move(this.clock);
      if (room.dirt) this.drawDirt(room.dirt);
    }
    this.views = this.views.filter((v) => {
      const { thing: h } = v;
      if (h.done && h.y < top - 60) {
        v.objs.forEach((o) => o.destroy());
        return false;
      }
      const seen = h.awake || h.kind === 'postigo' ? h.y > top - 60 && h.y < bottom + 60 && !(h.done && ['moneda', 'ovillo', 'maceta'].includes(h.kind)) : false;
      v.objs.forEach((o) => o.setVisible(seen));
      if (seen) v.place(dt);
      return true;
    });
    if (this.state !== 'end') this.drawPlayer(dt);
    this.drawHud(top);
  }

  /** La mugre se va de arriba para abajo, como pasa el secador. */
  private drawDirt({ img, window: w }: NonNullable<Room['dirt']>): void {
    if (w.clean >= 1) img.setVisible(false);
    else img.setCrop(0, img.height * w.clean, img.width, img.height * (1 - w.clean));
  }

  private drawPlayer(dt: number): void {
    const { run, body, shade, rope } = this;
    this.tilt += (-(run.vx / LIMPIA.swing) * 0.2 - this.tilt) * Math.min(1, dt * 7);
    const idle = 0.02 * Math.sin(this.clock * 2);
    const wild = run.dizzy > 0 ? 0.35 * Math.sin(this.clock * 20) * run.dizzy : 0;
    const grow = 1 + run.z * 0.006;
    const s = displayScaleOf(body.texture) * grow;
    const y = run.y - RING.above * grow;
    body.setPosition(run.x, y).setRotation(-this.tilt + idle + wild).setScale(s);
    // Cuanto más lejos de la pared, más lejos queda la sombra.
    shade.setPosition(run.x + 4 + run.z * 0.35, y + 5 + run.z * 0.5).setRotation(body.rotation).setScale(s).setAlpha(0.28 - run.z * 0.003);
    rope.setPosition(run.x, y + 1).setRotation(-this.tilt * 0.35).setTilePosition(0, -run.y / displayScaleOf(this.textures.get(THINGS)));
    const busy = this.run.windows.some((w) => w.clean > 0 && w.clean < 1);
    this.wiping = busy ? 0.25 : Math.max(0, this.wiping - dt);
    const wave = [0, 1, 2, 1][Math.floor(this.clock * (this.wiping > 0 ? 12 : 3)) % 4];
    this.pose(this.state === 'intro' ? 'saluda' : run.dizzy > 0 ? 'golpe' : run.off ? 'patea' : `limpia${wave}`);
    body.setAlpha(run.safe > 0 && run.dizzy === 0 && Math.floor(this.clock * 12) % 2 ? 0.45 : 1);
  }

  private drawHud(top: number): void {
    const { run } = this;
    this.coins.setText(String(run.coins));
    this.lives.forEach((l, i) => (i < run.rope ? l.clearTint().setAlpha(1) : l.setTintFill(0x4a3657).setAlpha(0.8)));
    this.windowsText.setText(`${run.cleaned}/${run.windows.length}`);
    this.floorText.setText(run.progress >= 1 ? 'VEREDA' : `PISO ${LIMPIA.floors - Math.floor(run.y / LIMPIA.floor)}`);
    const g = this.bar.clear();
    const [x, y, w] = [184, 12, 110];
    g.fillStyle(0x2f2140, 1).fillRoundedRect(x, y, w, 10, 4);
    if (run.shine > 0.05) g.fillStyle(run.shine >= LIMPIA.stars.clean ? 0x6fe07a : 0x5fc3e0, 1).fillRoundedRect(x, y, w * run.shine, 10, 4);
    // La marca de la estrella.
    g.fillStyle(0xffd23f, 1).fillRect(x + w * LIMPIA.stars.clean - 1, y - 2, 2, 14);

    let n = 0;
    if (this.state === 'ride') {
      for (const { thing: h } of this.views) {
        if (n === this.signs.length) break;
        if (!h.awake || h.done) continue;
        const above = h.kind === 'maceta' && h.y < top - 14;
        const aside = h.kind === 'paloma' && (h.x < -10 || h.x > GAME_WIDTH + 10) && Math.sign(240 - h.x) === Math.sign(h.vx);
        if (!above && !aside) continue;
        this.signs[n++].setPosition(above ? h.x : h.x < 0 ? 20 : GAME_WIDTH - 20, above ? 50 : h.y - top).setVisible(Math.floor(this.clock * 7) % 3 !== 0);
      }
    }
    for (; n < this.signs.length; n++) this.signs[n].setVisible(false);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): LimpiaRun {
    return this.run;
  }
}
