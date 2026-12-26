import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import { localPeople, type ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, LAYOUT, SCENES } from '../config/constants';
import { ENVIRONMENTS } from '../data/environments';
import { HOUSES, HOUSE_SETS } from '../data/houses';
import { LOCAL_WALKERS } from '../data/people';
import { URBAN_ART, URBAN_KEYS } from '../data/urban';
import { DragonRun, type DragonEvent, type Rocket, type Spot } from '../dragon/DragonRun';
import { DRAGON } from '../dragon/dragonTuning';
import type { Fixed } from '../dragon/recorrido';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { addShadow } from '../graphics/shadow';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { queueHouses } from '../world/houses/houseArt';
import type { PlacedHouse } from '../world/houses/housePlan';
import { HouseRow } from '../world/houses/HouseRow';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'gente', 'perlera', 'bicho', 'cosas'] as const;
const art = (name: (typeof SHEETS)[number]) => `dragon-${name}`;
const FLOOR = 'dragon-calle';
const BARRIO = 'belgrano';
const GROUPS: ArtGroup[] = ['people', 'level', ...localPeople(BARRIO)];
const NIGHT = ENVIRONMENTS.night;
/** La calle de noche, más clara que en los niveles: la alumbran los faroles, y se tiene que ver lo que hay. */
const STREET_TINT = 0xb0aede;
const LOOK_DOWN = 44;
const FLOOR_LONG = 320;
const SET = HOUSE_SETS[BARRIO];
const STREET = [SET.start[0], ...SET.homes.flatMap((h, i) => [SET.shops[i], h])];
const POOPS = ['sorete-rulo', 'sorete-trio', 'sorete-monton', 'sorete-bollo'];
const CAST = ['uno', 'dos', 'tres'];
/** Dónde termina el palo de cada uno (igual que en scripts/dragon/figuras.mjs). */
const POLE = { x: 5, y: 47 };
/** Cada cuánto va un aro del cuerpo. */
const RING = 5.2;
const STEPS = 6;
/** Lo que se avanza en una vuelta del paso. */
const STRIDE = 34;
const SPARKS = [0xff5a4a, 0xffd23f, 0xff9a3c, 0xffffff, 0xff8fb0];

const T = {
  title: 'LA DANZA DEL DRAGÓN',
  how: 'LLEVÁS LA CABEZA: SEGUÍ A LA PERLA HASTA EL PORTAL',
  keys: 'FLECHAS: LLEVÁS LA CABEZA · ESPACIO: SALTÁS\nTODOS PISAN Y SALTAN DONDE LO HICISTE VOS: CUIDÁ LA COLA',
  touch: 'IZQUIERDA DE LA PANTALLA: LLEVÁS LA CABEZA · DERECHA: SALTÁS\nTODOS PISAN Y SALTAN DONDE LO HICISTE VOS: CUIDÁ LA COLA',
  won: '¡QUÉ DRAGÓN!',
  lost: 'SE DESARMÓ EL DRAGÓN',
};
const HIT: Record<string, string> = { soretes: '¡PUAJ, JUSTO AHÍ!', petardos: '¡LOS PETARDOS!', puesto0: '¡LOS PANCITOS!', puesto1: '¡LOS MOLINETES!', buscapie: '¡UN BUSCAPIÉ!' };

type Img = Phaser.GameObjects.Image;
interface Carrier {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Img;
  name: string;
  /** Al sumarse viene corriendo de atrás: 1 recién llega, 0 ya está en su lugar. */
  late: number;
}

/**
 * El especial de Belgrano: llevar la cabeza del dragón por Arribeños, de noche
 * (suelto, con ?prueba=dragon, en desarrollo o con ?debug). La mecánica está en
 * src/dragon; acá sólo se dibuja y suena.
 */
export class DragonScene extends EspecialScene {
  private run!: DragonRun;
  private sky: ClaySky | null = null;
  private row!: HouseRow;
  private floors: Img[] = [];
  private carriers: Carrier[] = [];
  private head!: Img;
  private rings: Img[] = [];
  private tail!: Img;
  /** El largo que se ve del cuerpo: crece y se achica de a poco. */
  private long = 0;
  private bearer!: Carrier;
  private things: { thing: Fixed; parts: Img[] }[] = [];
  private lamps: Img[] = [];
  private coinViews: Phaser.GameObjects.GameObject[][] = [];
  private rockets = new Map<number, { img: Img; sign: Img; rocket: Rocket }>();
  private lane!: Phaser.GameObjects.Graphics;
  private bar!: Phaser.GameObjects.Graphics;
  private goal!: Img;
  private coinText!: Phaser.GameObjects.BitmapText;
  private bite = 0;
  private streak = 0;

  constructor() {
    super(SCENES.DRAGON);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/dragon/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    if (!this.textures.exists(FLOOR)) this.load.image(FLOOR, url('calle'));
    queueArt(this, ...GROUPS);
    queueUrbanAtlas(this, 'urbanos');
    queueHouses(this, new Set(STREET.slice(0, 6)), true);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(FLOOR).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [FLOOR, ...SHEETS.map(art)]) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { floors: [], carriers: [], rings: [], things: [], lamps: [], coinViews: [], rockets: new Map(), bite: 0, streak: 0 });
    this.run = new DragonRun(Math.floor(Math.random() * 1e6));
    this.long = (this.run.carriers - 1) * DRAGON.carriers.gap;
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#1c2350');
    this.createStreet();
    this.createThings();
    this.createDragon();
    this.createHud();
    this.showIntro({ ...T, y: 100 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private createStreet(): void {
    const end = DRAGON.length + GAME_WIDTH + 100;
    this.sky = addClaySky(this, NIGHT);
    const houses: PlacedHouse[] = [];
    for (let x = -20, i = 0; x < end; i++) {
      const id = STREET[i % STREET.length];
      houses.push({ id, x, width: HOUSES[id].w, free: [], panel: null });
      x += HOUSES[id].w - 1.5;
    }
    this.row = new HouseRow(this, houses, { night: true, tint: NIGHT.worldTint, track: (obj) => ({ obj }), ahead: 900 });
    // Con tres tramos de calle alcanza: el que queda atrás pasa adelante.
    this.floors = [0, 1, 2].map(() => fitToTexture(this.add.image(0, LAYOUT.facadeBaseY, FLOOR)).setOrigin(0).setDepth(DEPTH.ground).setTint(STREET_TINT));
    for (let x = 70; x < end; x += 226) this.thing('guirnalda', x, 50).setOrigin(0.5, 0).setDepth(DEPTH.facadeDecor + 5);
    // Los que salieron a mirar.
    const looks = [...LOCAL_WALKERS[BARRIO], 'mate', 'lady', 'tourist', 'musico'];
    for (let x = 230, i = 0; x < end; x += 74 + ((i * 37) % 60), i++) {
      const key = TEX.npc(looks[(i * 5) % looks.length]);
      if (!this.textures.exists(key)) continue;
      const frame = ['quieto', 'idle', 'walk0'].find((f) => this.textures.get(key).has(f));
      const y = 146 + (i % 3) * 3;
      addShadow(this, x, y, 0.9);
      const who = standUp(this.add.sprite(x, y, key, frame), { x: 0.5, y: 1 }).setDepth(y).setTint(NIGHT.actorTint).setFlipX(i % 2 === 0);
      this.tweens.add({ targets: who, y: y - 3, duration: 210 + (i % 4) * 30, yoyo: true, repeat: -1, ease: 'Quad.out' });
    }
    const portal = this.thing('portal', DRAGON.length + 96, 204).setOrigin(0.5, 1).setDepth(204);
    portal.setScale(portal.scale * 0.85);
    addText(this, portal.x, 204 - 135 * 0.85, 'ARRIBEÑOS', { depth: 204.1, origin: 0.5, color: 0xffe9a8 });
  }

  private createThings(): void {
    const { map } = this.run;
    const { minY, maxY } = DRAGON.street;
    this.things = map.things.map((thing) => {
      if (thing.kind === 'petardos') {
        const parts: Img[] = [];
        for (let y = minY - 8, i = 0; y <= maxY + 10; y += 7.5, i++) parts.push(this.thing('petardo', thing.x + (i % 2 ? 2 : -2), y).setOrigin(0.5, 0.8).setDepth(y - 2).setFlipX(i % 2 === 0));
        return { thing, parts };
      }
      if (thing.kind === 'soretes') {
        const a = URBAN_ART[POOPS[thing.id % POOPS.length]];
        return { thing, parts: [this.add.image(thing.x, thing.y + 3, URBAN_KEYS.urbanos, a.frame).setOrigin(0.5, 0.92).setScale(1 / a.ppu).setDepth(thing.y - 1)] };
      }
      const shadow = addShadow(this, thing.x, thing.y + 2, 3.2, 2.2);
      return { thing, parts: [this.thing(thing.kind, thing.x, thing.y + 7).setOrigin(0.5, 1).setDepth(thing.y), shadow] };
    });
    // Las lucecitas flotan a la altura de la boca del dragón.
    this.lamps = map.lights.map((p) => this.thing('luz', p.x, p.y - p.z - 45).setDepth(p.y + 2).setVisible(false));
    this.coinViews = map.coins.map((c, i) => [addShadow(this, c.x, c.y, 0.45), fitToTexture(this.add.sprite(c.x, c.y - 9, TEX.coin)).setDepth(c.y).play({ key: COIN_SPIN.key, startFrame: i % 4 })]);
    this.lane = this.add.graphics().setDepth(DEPTH.ground + 1);
  }

  private carrier(sheet: 'yo' | 'gente' | 'perlera', name: string, late = 0): Carrier {
    return { sprite: standUp(this.add.sprite(0, 0, art(sheet), `${name}quieto`), { x: 0.5, y: 1 }), shadow: addShadow(this, 0, 0, 0.8), name, late };
  }

  private addCarrier(late: number): void {
    const i = this.carriers.length;
    this.carriers.push(i === 0 ? this.carrier('yo', '') : this.carrier('gente', `${CAST[(i - 1) % CAST.length]}-`, late));
  }

  private createDragon(): void {
    const part = (frame: string, ox: number, oy: number): Img => fitToTexture(this.add.image(0, 0, art('bicho'), frame)).setOrigin(ox, oy);
    this.bearer = this.carrier('perlera', '');
    for (let i = 0; i < this.run.carriers; i++) this.addCarrier(0);
    const most = Math.ceil(((DRAGON.carriers.max - 1) * DRAGON.carriers.gap) / RING) + 2;
    this.rings = Array.from({ length: most }, (_, i) => part(`aro${i % 2}`, 0.5, 26 / 32));
    this.tail = part('cola', 28 / 40, 27 / 34);
    this.head = part('cabeza0', 24 / 60, 39 / 56);
  }

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.55).fillRoundedRect(4, 4, 158, 26, 5).fillRoundedRect(168, 4, 208, 26, 5).fillRoundedRect(382, 4, 56, 26, 5);
    const face = fitToTexture(this.add.image(20, 18, art('bicho'), 'cabeza0')).setScrollFactor(0).setDepth(DEPTH.overlay);
    face.setScale(face.scale * 0.5);
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.goal = this.thing('portal', 362, 17).setScrollFactor(0).setDepth(DEPTH.overlay + 1);
    this.goal.setScale(this.goal.scale * 0.115);
    fitToTexture(this.add.image(396, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 408, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, y: this.controls.moveY, jump })) this.react(e);
  }

  private react(e: DragonEvent): void {
    switch (e.type) {
      case 'jump':
        audio.play('jump');
        this.bite = 0.35;
        break;
      case 'land':
        audio.play('land');
        break;
      case 'light': {
        this.streak++;
        audio.play('dodge', this.streak % 12);
        this.bite = 0.16;
        const img = this.lamps[e.index];
        this.tweens.add({ targets: img, scale: img.scale * 1.9, alpha: 0, duration: 200, onComplete: () => img.destroy() });
        break;
      }
      case 'coin':
        audio.play('coin');
        this.coinViews[e.index].forEach((o) => o.destroy());
        break;
      case 'join':
        audio.play('missionDone');
        this.addCarrier(1);
        this.shout(e.carriers === DRAGON.carriers.max ? '¡EL DRAGÓN ENTERO!' : '¡SE SUMÓ UNO MÁS A LA COLA!', 0xffe14d);
        break;
      case 'rocket':
        audio.play('warning');
        this.rockets.set(e.rocket.id, { rocket: e.rocket, img: this.thing('buscapie0', e.rocket.x, e.rocket.y).setOrigin(10 / 38, 0.82), sign: this.thing('aviso').setScrollFactor(0).setDepth(DEPTH.overlay - 3) });
        break;
      case 'hit':
        this.hit(e.by, e.at, e.lost, e.thing);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'broken':
        this.finish(false);
        break;
    }
  }

  private hit(by: string, at: Spot, lost: Spot, id: number): void {
    this.streak = 0;
    audio.play(by === 'soretes' ? 'splat' : 'lifeLost');
    this.cameras.main.shake(200, 0.008);
    this.shout(HIT[by], 0xff7a5a);
    this.sparks(at.x, at.y - at.z - 18, 12);
    const view = this.things.find((v) => v.thing.id === id);
    if (by === 'petardos') this.pop(id);
    else if (view && by === 'soretes') view.parts.forEach((p) => p.destroy());
    const rocket = this.rockets.get(id);
    if (rocket) this.dropRocket(id);
    // El último se queda, mareado, en el lugar donde se soltó.
    const last = this.carriers.length > 1 ? this.carriers.pop()! : null;
    if (!last) return;
    last.sprite.setPosition(lost.x, lost.y).setFrame(`${last.name}mareo`, true, false).setDepth(lost.y).setAlpha(1);
    last.shadow.setPosition(lost.x, lost.y);
    this.tweens.add({ targets: last.sprite, angle: { from: -7, to: 7 }, duration: 240, yoyo: true, repeat: 6, onComplete: () => [last.sprite, last.shadow].forEach((o) => o.destroy()) });
  }

  private dropRocket(id: number): void {
    const view = this.rockets.get(id);
    view?.img.destroy();
    view?.sign.destroy();
    this.rockets.delete(id);
  }

  /** La tira de petardos revienta, de a uno. */
  private pop(id: number): void {
    const at = this.things.findIndex((v) => v.thing.id === id);
    if (at < 0) return;
    const [{ parts }] = this.things.splice(at, 1);
    parts.forEach((p, i) =>
      this.time.delayedCall(i * 26, () => {
        if (i % 5 === 0) audio.play('drumStick');
        this.sparks(p.x, p.y - 4, 2);
        p.destroy();
      }),
    );
  }

  private sparks(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const s = this.thing('estrella', x, y).setDepth(DEPTH.effects).setTint(SPARKS[i % SPARKS.length]);
      const a = Math.random() * Math.PI * 2;
      const far = 14 + Math.random() * 26;
      this.tweens.add({ targets: s, x: x + Math.cos(a) * far, y: y + Math.sin(a) * far * 0.8, angle: 220, alpha: 0, duration: 420 + Math.random() * 260, ease: 'Quad.out', onComplete: () => s.destroy() });
    }
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    [...this.rockets.keys()].forEach((id) => this.dropRocket(id));
    this.lane.clear();
    if (won) {
      audio.play('victory');
      // Fuegos artificiales sobre el portal.
      this.time.addEvent({ delay: 260, repeat: 9, startAt: 260, callback: () => this.sparks(run.scroll + 120 + Math.random() * 300, 66 + Math.random() * 44, 14) });
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(run.scroll + Math.random() * GAME_WIDTH, 40, TEX.fx, FX_FRAMES.confetti)).setTint(SPARKS[i % SPARKS.length]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 220 + Math.random() * 90, angle: 500, duration: 1500 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    } else audio.play('gameOver');
    this.time.delayedCall(won ? 2000 : 1000, () => this.result(won));
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  private result(won: boolean): void {
    const { run } = this;
    const { max } = DRAGON.carriers;
    const detail = won
      ? `DRAGÓN DE ${run.carriers} · CHOQUES ${run.hits} · LUCES ${run.lights} · MONEDAS ${run.coins}`
      : `LLEGASTE AL ${Math.round(run.progress * 100)} % · LUCES ${run.lights} · MONEDAS ${run.coins}`;
    this.showResult({ title: won ? (run.carriers === max ? '¡EL DRAGÓN ENTERO!' : T.won) : T.lost, color: won ? 0x6fe07a : 0x8fd8ff, stars: run.stars, detail, y: 100 });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    const camX = run.scroll;
    this.cameras.main.setScroll(camX, LOOK_DOWN);
    this.row.update(camX);
    this.sky?.update(dt, camX);
    this.floors.forEach((f, i) => f.setX((Math.floor(camX / FLOOR_LONG) + i) * FLOOR_LONG));
    this.bite = Math.max(0, this.bite - dt);
    this.drawDragon(dt);
    this.drawBearer();
    this.drawThings();
    this.drawRockets();
    this.drawHud();
  }

  /** Lo que salta cada uno sin que lo pida nadie: al llegar, el dragón baila en el lugar. */
  private party(i: number): number {
    return this.run.phase === 'won' ? Math.max(0, 13 * Math.sin(this.clock * 7 - i * 0.8)) : 0;
  }

  private drawCarrier(c: Carrier, at: Spot, i: number): void {
    const moving = this.state === 'ride' || (this.state === 'end' && this.run.phase === 'won');
    const z = at.z + this.party(i);
    const step = Math.floor((((at.x / STRIDE + i * 0.37) % 1) + 1) % 1 * STEPS);
    const idle = this.run.phase === 'lost' ? 'mareo' : 'quieto';
    c.sprite.setFrame(c.name + (z > 3 ? 'salta' : moving && this.state === 'ride' ? `paso${step}` : idle), true, false);
    const x = at.x - c.late * c.late * 170;
    c.sprite.setPosition(x, at.y - z).setDepth(at.y).setAlpha(this.run.safe > 0 && this.state === 'ride' && this.clock % 0.2 < 0.1 ? 0.5 : 1);
    c.shadow.setPosition(x, at.y).setAlpha(0.42 - Math.min(0.2, z / 120));
  }

  private drawDragon(dt: number): void {
    const { run } = this;
    const goal = (this.carriers.length - 1) * DRAGON.carriers.gap;
    this.long += Phaser.Math.Clamp(goal - this.long, -120 * dt, 46 * dt);
    this.carriers.forEach((c, i) => {
      c.late = Math.max(0, c.late - dt * 1.5);
      this.drawCarrier(c, run.carrierAt(i), i);
    });
    const { gap } = DRAGON.carriers;
    const sunk = run.phase === 'lost' ? Math.min(30, this.clock * 60) : 0;
    const place = (back: number): { x: number; y: number; depth: number } => {
      const p = run.placeBehind(back);
      // La tela cuelga un poco entre palo y palo, y ondula con el paso.
      const sag = 3.4 * Math.sin((Math.PI * (back % gap)) / gap) ** 2;
      const wave = 1.6 * Math.sin(this.clock * 6 - back * 0.06);
      return { x: p.x + POLE.x, y: p.y - p.z - this.party(back / gap) - POLE.y + sag + wave + sunk, depth: p.y + 1 };
    };
    const shown = Math.floor(Math.max(0, this.long - 4) / RING);
    this.rings.forEach((ring, i) => {
      ring.setVisible(i < shown);
      if (i >= shown) return;
      const back = 9 + i * RING;
      const [at, next] = [place(back), place(back + 4)];
      ring.setPosition(at.x, at.y).setDepth(at.depth - i * 0.002).setRotation(Phaser.Math.Clamp(Math.atan2(at.y - next.y, at.x - next.x), -0.8, 0.8));
    });
    const end = place(9 + shown * RING);
    const before = place(9 + shown * RING + 6);
    this.tail.setPosition(end.x, end.y).setDepth(end.depth - 0.2).setRotation(Math.atan2(end.y - before.y, end.x - before.x) + 0.12 * Math.sin(this.clock * 9));
    const front = place(0);
    this.head
      .setFrame(this.bite > 0 || run.phase === 'won' ? 'cabeza1' : 'cabeza0', true, false)
      .setPosition(front.x + 2, front.y)
      .setDepth(run.y + 1.5)
      .setRotation(Phaser.Math.Clamp(-run.vz / 600, -0.25, 0.25) + 0.05 * Math.sin(this.clock * 5));
  }

  private drawBearer(): void {
    const { run, bearer } = this;
    const x = run.scroll + DRAGON.pearl;
    const at = { x: x - POLE.x, y: run.map.pathY(x), z: run.map.pathZ(x) };
    this.drawCarrier(bearer, at, 0);
    bearer.sprite.setAlpha(1);
    if (run.phase === 'lost') bearer.sprite.setFrame('quieto', true, false);
  }

  private drawThings(): void {
    const { run } = this;
    const [from, to] = [run.scroll - 60, run.scroll + GAME_WIDTH + 60];
    for (const { thing, parts } of this.things) for (const p of parts) if (p.active) p.setVisible(thing.x > from && thing.x < to);
    // Pasó la cola: la tira revienta atrás.
    const tail = run.carrierAt(run.carriers - 1).x;
    const past = this.things.find((v) => v.thing.kind === 'petardos' && v.thing.x < tail - 14);
    if (past && this.state === 'ride') this.pop(past.thing.id);
    // Las lucecitas las va dejando la perla.
    const pearl = run.scroll + DRAGON.pearl;
    run.map.lights.forEach((p, i) => {
      if (!run.lightsLeft[i]) return;
      const seen = p.x > from && p.x < pearl;
      this.lamps[i].setVisible(seen);
      if (seen) this.lamps[i].setY(p.y - p.z - 45 + 1.6 * Math.sin(this.clock * 5 + i)).setAngle(this.clock * 60);
    });
  }

  private drawRockets(): void {
    const { run, lane } = this;
    lane.clear();
    for (const [id, { img, sign, rocket }] of this.rockets) {
      if (!run.rockets.includes(rocket)) {
        this.dropRocket(id);
        continue;
      }
      const sx = rocket.x - run.scroll;
      img.setPosition(rocket.x, rocket.y + Math.sin(this.clock * 20)).setDepth(rocket.y).setFrame(`buscapie${Math.floor(this.clock * 14) % 2}`, true, false);
      const away = sx > GAME_WIDTH - 6;
      sign.setVisible(away).setPosition(GAME_WIDTH - 20 + 2 * Math.sin(this.clock * 12), Phaser.Math.Clamp(rocket.y - LOOK_DOWN - 6, 44, GAME_HEIGHT - 16));
      // La línea por la que viene: hay que sacar de ahí el dragón entero.
      lane.fillStyle(0xffd23f, 0.6 + 0.25 * Math.sin(this.clock * 14));
      for (let x = run.scroll - (run.scroll % 16); x < Math.min(rocket.x - 8, run.scroll + GAME_WIDTH); x += 16) lane.fillRoundedRect(x, rocket.y - 2, 10, 4, 2);
    }
  }

  private drawHud(): void {
    const { run, bar } = this;
    const { max } = DRAGON.carriers;
    this.coinText.setText(String(run.coins));
    bar.clear();
    // Un casillero por cada uno que lleva el dragón; el que sigue se va llenando con las lucecitas.
    for (let i = 0; i < max; i++) {
      const x = 40 + i * 14.6;
      bar.fillStyle(0x3a2d49, 1).fillRoundedRect(x, 11, 12, 12, 3);
      const full = i < run.carriers ? 1 : i === run.carriers ? run.charge / DRAGON.lights.need : 0;
      if (full > 0.1) bar.fillStyle(i < run.carriers ? (run.carriers <= DRAGON.carriers.min ? 0xff5a4a : 0xffc933) : 0x8a6fd0, 1).fillRoundedRect(x, 11 + 12 * (1 - full), 12, 12 * full, Math.min(3, 6 * full));
    }
    bar.fillStyle(0x3a2d49, 1).fillRoundedRect(178, 13, 168, 8, 4);
    if (run.progress > 0.03) bar.fillStyle(0xe8392e, 1).fillRoundedRect(178, 13, 168 * run.progress, 8, 4);
  }
}
