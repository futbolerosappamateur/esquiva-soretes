import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import { localPeople, type ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, LAYOUT, SCENES } from '../config/constants';
import { ENVIRONMENTS } from '../data/environments';
import { HOUSES } from '../data/houses';
import { URBAN_ART, URBAN_KEYS } from '../data/urban';
import { ExposicionRun, MAX_NOTE, type ExpoEvent, type Pose, type Thing } from '../exposicion/ExposicionRun';
import { EXPO, EXPO_HOUSES } from '../exposicion/exposicionTuning';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { drawLeash, standUp } from '../graphics/people';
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

const SHEETS = ['yo', 'caniche', 'cosas'] as const;
const art = (name: (typeof SHEETS)[number]) => `exposicion-${name}`;
const FLOOR = 'exposicion-pista';
const FLOOR_W = 256;
const BARRIO = 'recoleta';
const GROUPS: ArtGroup[] = ['people', 'level', ...localPeople(BARRIO)];
const DAY = ENVIRONMENTS.day;
const JUDGES = ['senorona', 'coleccionista', 'modista'];
/** El centro de la mesa, justo adelante de la embajada, y dónde se sienta cada juez. */
const TABLE = 2146;
const SEATS = [-40, 0, 40];
/** El público, detrás de la soga. */
const CROWD = ['artesana', 'lady', 'botones', 'abuelo', 'titiritero', 'tourist', 'copero', 'mate'];
const POOPS = ['sorete-rulo', 'sorete-monton', 'sorete-bollo', 'sorete-rulo-2'];
/** Dónde queda quien presenta en la pantalla. */
const SCREEN_X = 118;
/** La mano de la correa y el collar, desde los pies (ver enganches, en scripts/exposicion/figuras.mjs). */
const HAND = { x: 9, y: 20 };
const COLLAR: Record<string, [number, number]> = { dospatas: [-3, 24.5], echado: [5.8, 11.6], panza: [8, 4], pata: [0, 20], sentado: [0, 18] };
const TRIP = 40;
const SPARKS = [0xe2458f, 0xffd23f, 0x6fd0e0, 0xffffff, 0xa5ded2];
/** Hacia dónde apunta la flecha de cada pose (el dibujo mira para arriba). */
const TURN: Record<Pose, number> = { dospatas: 0, echado: Math.PI, panza: -Math.PI / 2, pata: Math.PI / 2 };
/** La valla dibujada: el piso de atrás y el del medio, dentro del dibujo (ver generar-exposicion.mjs). */
const VALLA = { w: 36, h: 100, back: 22, front: 96, bands: 5 };

const T = {
  title: 'LA EXPOSICIÓN CANINA',
  how: 'LUCÍ AL CANICHE Y REPETÍ LAS POSES QUE PIDEN LOS JUECES',
  keys: 'ESPACIO: SALTA EL CANICHE · ARRIBA Y ABAJO: LO LLEVÁS\nSI LO TIENTA UN GATO, TIRÁ PARA EL OTRO LADO',
  touch: 'DERECHA DE LA PANTALLA: SALTA EL CANICHE · IZQUIERDA: LO LLEVÁS\nSI LO TIENTA UN GATO, TIRÁ PARA EL OTRO LADO',
  won: '¡CON CINTA Y TODO!',
  lost: 'NOS QUEDAMOS SIN CINTA',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Recoleta: presentar al caniche de la Embajada Canina (suelto,
 * con ?prueba=exposicion, en desarrollo o con ?debug). La mecánica está en
 * src/exposicion; acá sólo se dibuja y suena.
 */
export class ExposicionScene extends EspecialScene {
  private run!: ExposicionRun;
  private sky: ClaySky | null = null;
  private row!: HouseRow;
  private floor!: Phaser.GameObjects.TileSprite;
  private yo!: Phaser.GameObjects.Sprite;
  private yoShadow!: Img;
  private dog!: Phaser.GameObjects.Sprite;
  private dogShadow!: Img;
  private leash!: Phaser.GameObjects.Graphics;
  private things = new Map<number, Img[]>();
  private coinViews: Phaser.GameObjects.GameObject[][] = [];
  /** Lo que está quieto a lo largo de la pista: se esconde fuera de cámara. */
  private still: { obj: Img | Phaser.GameObjects.Sprite; x: number }[] = [];
  private crowd: { sprite: Phaser.GameObjects.Sprite; y: number; phase: number }[] = [];
  private cheer = 0;
  private board!: Img;
  private boardDog!: Img;
  private boardArrow!: Img;
  private slots: Img[] = [];
  private pointer!: Img;
  private bar!: Phaser.GameObjects.Graphics;
  private lapText!: Phaser.GameObjects.BitmapText;
  private noteText!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private walked = 0;
  /** La pose que está haciendo frente a los jueces. */
  private pose: Pose | 'sentado' | null = null;
  private poseTime = 0;
  private dirt = 0;
  private shown = 0;

  constructor() {
    super(SCENES.EXPOSICION);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/exposicion/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    if (!this.textures.exists(FLOOR)) this.load.image(FLOOR, url('pista'));
    queueArt(this, ...GROUPS);
    queueUrbanAtlas(this, 'urbanos');
    queueHouses(this, ['embajada-canina', ...EXPO_HOUSES.slice(0, 3)], false);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(FLOOR).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [FLOOR, ...SHEETS.map(art)]) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { things: new Map(), coinViews: [], still: [], crowd: [], cheer: 0, slots: [], walked: 0, pose: null, poseTime: 0, dirt: 0, shown: 0 });
    this.run = new ExposicionRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#8fd0ea');
    this.createRing();
    this.createThings();
    this.createActors();
    this.createHud();
    this.showIntro({ ...T, y: 104 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }
  private keep<T extends Img | Phaser.GameObjects.Sprite>(obj: T): T {
    this.still.push({ obj, x: obj.x });
    return obj;
  }

  private createRing(): void {
    this.sky = addClaySky(this, DAY);
    // Las mismas casas en cada vuelta; una más a cada punta, para que no se vea el final.
    const houses: PlacedHouse[] = [];
    const put = (id: string, x: number) => houses.push({ id, x, width: HOUSES[id].w, free: [], panel: null });
    put('embajada-canina', -HOUSES['embajada-canina'].w);
    let x = 0;
    for (let lap = 0; lap < EXPO.laps.length; lap++) for (const id of EXPO_HOUSES) {
      put(id, x);
      x += HOUSES[id].w;
    }
    put(EXPO_HOUSES[0], x);
    this.row = new HouseRow(this, houses, { night: false, tint: DAY.worldTint, track: (obj) => ({ obj }), ahead: 900 });
    const src = this.textures.get(FLOOR).getSourceImage();
    this.floor = this.add.tileSprite(0, LAYOUT.facadeBaseY, GAME_WIDTH + 40, src.height * (FLOOR_W / src.width), FLOOR).setOrigin(0).setDepth(DEPTH.ground);
    this.floor.setTileScale(FLOOR_W / src.width);

    const end = EXPO.laps.length * EXPO.lap;
    const tables = EXPO.laps.map((_, lap) => lap * EXPO.lap + TABLE);
    const free = (px: number, far: number) => tables.every((t) => Math.abs(px - t) > far);
    for (let px = -40; px < end + 200; px += 32) if (free(px + 16, 74)) this.keep(this.thing('vallado', px, 151)).setOrigin(0.1, 0.9).setDepth(151);
    for (let i = 0, px = -20; px < end + 200; i++, px += 46 + ((i * 37) % 34)) if (free(px, 96)) this.person(CROWD[(i * 5) % CROWD.length], px, 142 + (i % 3), i);
    for (const t of tables) {
      JUDGES.forEach((look, i) => this.person(look, t + SEATS[i], 147, i));
      this.keep(this.thing('mesa', t, 158)).setOrigin(0.5, 0.95).setDepth(158);
    }
  }

  private person(look: string, x: number, y: number, i: number): void {
    const key = TEX.npc(look);
    if (!this.textures.exists(key)) return;
    const sprite = standUp(this.add.sprite(x, y, key, this.textures.get(key).has('quieto') ? 'quieto' : 'walk0'), { x: 0.5, y: 1 }).setDepth(y).setFlipX(i % 2 === 1);
    this.keep(sprite);
    this.keep(addShadow(this, x, y, 0.85));
    this.crowd.push({ sprite, y, phase: (i * 1.7) % 6.3 });
  }

  private createThings(): void {
    const { run } = this;
    const { lane } = EXPO;
    for (const t of run.things) {
      let views: Img[] = [];
      switch (t.kind) {
        case 'valla':
          views = this.hurdle('valla', t.x);
          break;
        case 'aro':
          // El dibujo apoya la mitad de adelante 4,5 u más abajo que la de atrás.
          views = [this.thing('aroAtras', t.x, t.y).setOrigin(0.5, 43 / 52).setDepth(t.y - 13), this.thing('aroAdelante', t.x, t.y).setOrigin(0.5, 43 / 52).setDepth(t.y + 12)];
          break;
        case 'charco':
          views = t.at.map((y, i) => this.thing('charco', t.x + (i ? 5 : -3), y + 1).setDepth(DEPTH.ground + 1).setFlipX(i === 1));
          break;
        case 'sorete':
          views = t.at.map((y, i) => {
            const a = URBAN_ART[POOPS[(t.id + i) % POOPS.length]];
            return this.add.image(t.x + (i ? 3 : -2), y + lane.kid + 2, URBAN_KEYS.urbanos, a.frame).setOrigin(0.5, 0.92).setScale(1 / a.ppu).setDepth(y + lane.kid - 1);
          });
          break;
        case 'gato':
          views = [this.keep(addShadow(this, t.x, t.y, 0.6)), this.thing('gato0', t.x, t.y).setOrigin(20 / 36, 32 / 36).setDepth(t.y).setFlipX(true)];
          break;
      }
      views.forEach((v) => this.keep(v));
      this.things.set(t.id, views);
    }
    this.coinViews = run.coinSpots.map((c, i) => [addShadow(this, c.x, c.y, 0.45), fitToTexture(this.add.sprite(c.x, c.y - 10, TEX.coin)).setDepth(c.y).play({ key: COIN_SPIN.key, startFrame: i % 4 })]);
  }

  /** La valla va de punta a punta de la alfombra: en franjas, para que se pueda pasar entre medio. */
  private hurdle(frame: string, x: number): Img[] {
    const top = EXPO.lane.min - 8 - VALLA.back;
    return Array.from({ length: VALLA.bands }, (_, i) => {
      const img = this.thing(frame, x, top).setOrigin(0.5, 0);
      const h = img.frame.realHeight / VALLA.bands;
      return img.setCrop(0, i * h, img.frame.realWidth, h).setDepth(top + ((i + 1) * VALLA.h) / VALLA.bands + (frame === 'valla' ? 0 : -60));
    });
  }

  private createActors(): void {
    this.dogShadow = addShadow(this, 0, 0, 0.8);
    this.yoShadow = addShadow(this, 0, 0, 0.85);
    this.dog = standUp(this.add.sprite(0, 0, art('caniche'), 'quieto'), { x: 0.5, y: 1 });
    this.yo = standUp(this.add.sprite(0, 0, art('yo'), 'quieto'), { x: 0.5, y: 1 });
    this.leash = this.add.graphics();
    this.pointer = this.thing('flecha').setDepth(DEPTH.effects).setVisible(false);
    this.board = this.thing('globo').setOrigin(0.5, 0.95).setDepth(DEPTH.effects - 3).setVisible(false);
    this.boardDog = fitToTexture(this.add.image(0, 0, art('caniche'), 'quieto')).setOrigin(26 / 58, 48 / 52).setDepth(DEPTH.effects - 2).setVisible(false);
    this.boardArrow = this.thing('flecha').setDepth(DEPTH.effects - 2).setVisible(false);
    this.slots = Array.from({ length: Math.max(...EXPO.poses) }, () => {
      const s = this.thing('flecha').setDepth(DEPTH.effects - 2).setVisible(false);
      return s.setData('size', s.scale);
    });
  }

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 92, 26, 5).fillRoundedRect(140, 4, 200, 26, 5).fillRoundedRect(382, 4, 56, 26, 5);
    this.lapText = addText(this, 12, 17, '', { ...HUD, scale: 1, origin: [0, 0.5], color: 0xffffff });
    addText(this, 148, 17, 'NOTA', { ...HUD, scale: 1, origin: [0, 0.5], color: 0xffd23f });
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.noteText = addText(this, 332, 17, '', { ...HUD, scale: 1, origin: [1, 0.5], color: 0xffffff });
    fitToTexture(this.add.image(396, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 408, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, y: this.controls.moveY, jump })) this.react(e);
  }

  private find(id: number): Thing {
    return this.run.things.find((t) => t.id === id)!;
  }

  private react(e: ExpoEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'jump':
        audio.play('jump');
        break;
      case 'clear':
        audio.play(e.perfect ? 'bonus' : 'dodge');
        this.puff(run.dogX, run.dogY - run.z - 14, e.perfect ? 9 : 3);
        if (e.perfect) this.cheer = 0.9;
        this.say(e.perfect ? '¡PERFECTO!' : 'BIEN', e.perfect ? 0x6fe07a : 0xffffff);
        break;
      case 'knock': {
        audio.play('plate');
        const { x } = this.find(e.id);
        this.things.get(e.id)!.forEach((v) => this.drop(v));
        this.things.set(e.id, this.hurdle('vallaCaida', x).map((v) => this.keep(v)));
        this.cameras.main.shake(140, 0.005);
        this.say('¡HAY QUE SALTARLA!', 0xff9a6a);
        break;
      }
      case 'miss':
        audio.play('bleh');
        this.say('¡POR ADENTRO DEL ARO!', 0xff9a6a);
        break;
      case 'tempt':
        audio.play('meow');
        audio.play('yap');
        break;
      case 'resist':
        audio.play('combo');
        this.say('¡QUÉ CONDUCTA!', 0x6fe07a);
        break;
      case 'chase':
        audio.play('growl');
        audio.play('meow');
        this.say('¡SE FUE CON EL GATO!', 0xff7a5a);
        this.flee(e.id);
        break;
      case 'dirty':
        audio.play('splash');
        this.dirt = 4;
        this.say('¡SE EMBARRÓ!', 0xff9a6a);
        for (let i = 0; i < 10; i++) {
          const d = this.thing('gota', run.dogX, run.dogY - 4).setDepth(DEPTH.effects);
          const a = -Math.PI * Math.random();
          this.tweens.add({ targets: d, x: d.x + Math.cos(a) * 26, y: { value: d.y + Math.sin(a) * 24, ease: 'Quad.out', duration: 220, yoyo: true }, alpha: { value: 0, delay: 300, duration: 140 }, duration: 440, onComplete: () => d.destroy() });
        }
        break;
      case 'slip':
        audio.play('splat');
        this.say('¡PUAJ, JUSTO AHÍ!', 0xff7a5a);
        break;
      case 'coin':
        audio.play('coin');
        this.coinViews[e.index].forEach((o) => o.destroy());
        this.coinViews[e.index] = [];
        break;
      case 'show':
        audio.play('select');
        this.shown = this.clock;
        this.boardDog.setFrame(e.pose, false, false);
        this.boardArrow.setRotation(TURN[e.pose]);
        break;
      case 'answer':
        audio.play('whistle');
        this.say('¡AHORA VOS!', 0xffe14d);
        break;
      case 'pose':
        audio.play('star', e.index);
        this.setPose(e.pose, 0.8);
        this.puff(run.dogX, run.dogY - 22, 6);
        this.cheer = 0.6;
        break;
      case 'judged': {
        const all = e.hits === e.of;
        audio.play(all ? 'missionDone' : 'bleh');
        this.shout(all ? '¡DE MEMORIA!' : `${e.hits} DE ${e.of} POSES`, all ? 0x6fe07a : 0xffe14d);
        if (all) this.cheer = 1.4;
        else this.setPose('sentado', 1);
        break;
      }
      case 'go':
        this.pose = null;
        audio.play('start');
        this.shout(run.lap + 1 === EXPO.laps.length ? '¡ÚLTIMA VUELTA!' : `VUELTA ${run.lap + 1}`, 0xffe14d);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private setPose(pose: Pose | 'sentado', time: number): void {
    this.pose = pose;
    this.poseTime = time;
  }

  /** Un cartelito que sube desde el caniche. */
  private say(text: string, color: number): void {
    const { run } = this;
    const t = addText(this, run.dogX + 10, run.dogY - run.z - 44, text, { origin: 0.5, depth: DEPTH.effects, color });
    this.tweens.add({ targets: t, y: t.y - 16, x: t.x + (run.phase === 'run' ? 34 : 0), duration: 750, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 520, duration: 230 });
  }

  private drop(obj: Img): void {
    const i = this.still.findIndex((s) => s.obj === obj);
    if (i >= 0) this.still.splice(i, 1);
    obj.destroy();
  }

  /** El gato se va corriendo, y el caniche le ladra. */
  private flee(id: number): void {
    const [shadow, cat] = this.things.get(id)!;
    const up = this.find(id).y < EXPO.lane.spots[1];
    this.drop(shadow);
    const i = this.still.findIndex((s) => s.obj === cat);
    if (i >= 0) this.still.splice(i, 1);
    this.things.set(id, []);
    cat.setFrame('gato1', false, false).setFlipX(false);
    this.tweens.add({ targets: cat, x: cat.x + 190, duration: 1100, ease: 'Quad.in', onComplete: () => cat.destroy() });
    this.tweens.add({ targets: cat, y: cat.y - (up ? 7 : 10), duration: 130, yoyo: true, repeat: 3, ease: 'Quad.out' });
    for (const delay of [250, 600, 950]) this.time.delayedCall(delay, () => audio.play('yap'));
  }

  private puff(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const s = this.thing('estrella', x, y).setDepth(DEPTH.effects).setTint(SPARKS[i % SPARKS.length]);
      const a = Math.random() * Math.PI * 2;
      const far = 12 + Math.random() * 20;
      this.tweens.add({ targets: s, x: x + Math.cos(a) * far + 20, y: y + Math.sin(a) * far * 0.8, angle: 220, alpha: 0, duration: 420 + Math.random() * 260, ease: 'Quad.out', onComplete: () => s.destroy() });
    }
  }

  /** Los jueces levantan las notas, de a uno, y recién después sale el resultado. */
  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    this.pose = null;
    const table = run.lap * EXPO.lap + TABLE;
    run.notes.forEach((note, i) => this.time.delayedCall(350 + i * 750, () => {
      const x = table + SEATS[i] * 1.3;
      const card = this.thing('paleta', x, 104).setDepth(DEPTH.effects);
      const size = card.scale * 1.25;
      const text = addText(this, x, 98.5, String(note), { scale: 2, origin: 0.5, depth: DEPTH.effects + 1, color: 0x5a2446 });
      const label = addText(this, x, 76, ['SALTO', 'CONDUCTA', 'POSES'][i], { origin: 0.5, depth: DEPTH.effects + 1, color: 0xffffff });
      card.setScale(0);
      this.tweens.add({ targets: card, scale: size, duration: 260, ease: 'Back.out' });
      for (const t of [text, label]) this.tweens.add({ targets: t.setAlpha(0), alpha: 1, delay: 140, duration: 120 });
      audio.play(note >= 8 ? 'star' : note >= 5 ? 'select' : 'bleh', i);
    }));
    this.time.delayedCall(2900, () => {
      audio.play(won ? 'victory' : 'gameOver');
      if (!won) return;
      this.cheer = 6;
      const left = this.cameras.main.scrollX;
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(left + Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(SPARKS[i % SPARKS.length]).setDepth(DEPTH.effects + 2);
        this.tweens.add({ targets: bit, y: 170 + Math.random() * 90, angle: 500, duration: 1500 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    });
    this.time.delayedCall(won ? 4300 : 3900, () => this.result(won));
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  private result(won: boolean): void {
    const { run } = this;
    const [salto, conducta, poses] = run.notes;
    const need = won ? '' : ` · HACÍAN FALTA ${EXPO.notes.pass}`;
    this.showResult({
      title: won ? (run.note === MAX_NOTE ? '¡TREINTA PUNTOS!' : T.won) : T.lost,
      color: won ? 0x6fe07a : 0x8fd8ff,
      stars: run.stars,
      detail: `SALTO ${salto} · CONDUCTA ${conducta} · POSES ${poses}${need} · MONEDAS ${run.coins}`,
      y: 188,
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    const left = run.x - SCREEN_X;
    this.cameras.main.setScroll(left, 0);
    this.row.update(left);
    this.sky?.update(dt, left);
    this.floor.setX(left - 20).setTilePosition(((left - 20) * this.textures.get(FLOOR).getSourceImage().width) / FLOOR_W, 0);
    for (const { obj, x } of this.still) obj.setVisible(x > left - 80 && x < left + GAME_WIDTH + 80);
    this.cheer = Math.max(0, this.cheer - dt);
    for (const c of this.crowd) if (c.sprite.visible) c.sprite.y = c.y - (this.cheer ? 4 * Math.abs(Math.sin(this.clock * 9 + c.phase)) * Math.min(1, this.cheer * 2) : 0);
    this.drawPair(dt);
    this.drawCats();
    this.drawBoard();
    this.drawHud();
  }

  private drawPair(dt: number): void {
    const { run, yo, dog } = this;
    const running = this.state === 'ride' && run.speed > 0;
    const [x, y, dx, dy] = [run.x, run.kidY, run.dogX, run.dogY];
    if (running) this.walked += (run.speed * dt) / TRIP;
    const step = (n: number, k = 1) => Math.floor(((this.walked * k) % 1) * n);

    // Quien presenta salta la valla cuando le toca, un rato después que el caniche.
    const hurdle = run.things.find((t) => t.kind === 'valla' && Math.abs(t.x - x) < 24);
    const hop = hurdle && this.things.get(hurdle.id)!.length ? 15 * (1 - ((hurdle.x - x) / 24) ** 2) : 0;
    let pose = running ? `corre${step(6)}` : 'quieto';
    if (hop > 0) pose = 'salta';
    else if (run.cat && this.state === 'ride') pose = 'frena';
    else if (run.stun > 0) pose = 'mareo';
    else if (this.pose && this.pose !== 'sentado') pose = 'marca';
    else if (run.phase === 'lost') pose = 'triste';
    else if (run.phase === 'won') pose = 'festeja';
    const party = run.phase === 'won' ? Math.max(0, 9 * Math.sin(this.clock * 8)) : 0;
    const slide = pose === 'frena' ? Math.sin(this.clock * 40) * 0.5 : 0;
    yo.setFrame(pose, true, false).setPosition(x, y - hop - party + slide).setDepth(y);
    this.yoShadow.setPosition(x, y).setAlpha(0.4 - Math.min(0.2, hop / 90));

    this.poseTime -= dt;
    if (this.poseTime <= 0) this.pose = null;
    let trick = running ? `trota${step(6, 1.35)}` : 'quieto';
    if (run.air !== null) trick = run.air < 0.3 ? 'sube' : run.air < 0.7 ? 'vuela' : 'baja';
    else if (run.cat) trick = running && step(2, 3) ? 'tira' : `trota${step(6, 1.8)}`;
    else if (run.stun > 0.4) trick = 'tira';
    else if (this.pose) trick = this.pose;
    else if (run.phase === 'won') trick = 'dospatas';
    else if (run.phase === 'lost') trick = 'sentado';
    dog.setFrame(trick, true, false).setPosition(dx, dy - run.z).setDepth(dy + 0.5);
    this.dirt = Math.max(0, this.dirt - dt);
    dog.setTint(this.dirt ? 0xa9b8cc : 0xffffff);
    this.dogShadow.setPosition(dx, dy).setAlpha(0.42 - run.z / 130);

    const [cx, cy] = COLLAR[trick] ?? [5.6, 18];
    const hand = pose === 'festeja' ? { x: x + 8, y: y - 34 - party } : { x: x + HAND.x, y: y - HAND.y - hop };
    this.leash.clear().setDepth(Math.min(y, dy) + 0.2);
    drawLeash(this.leash, hand, { x: dx + cx, y: dy - run.z - cy }, 0xe2458f, 1.3, run.cat ? 0.4 : 4);
  }

  /** Los gatos miran, y el que está tentando maúlla. La flecha dice para dónde tirar. */
  private drawCats(): void {
    const { run, pointer } = this;
    for (const t of run.things) {
      if (t.kind !== 'gato') continue;
      const cat = this.things.get(t.id)![1];
      if (cat?.visible) cat.setFrame(run.cat === t && this.clock % 0.5 < 0.3 ? 'gato1' : 'gato0', false, false);
    }
    const { cat } = run;
    pointer.setVisible(!!cat && this.state === 'ride');
    if (!cat) return;
    const away = cat.y < EXPO.lane.spots[1] ? 1 : -1;
    pointer.setPosition(run.dogX + 34, run.dogY - 14 + away * (4 + 3 * Math.sin(this.clock * 14))).setRotation(away > 0 ? Math.PI : 0);
  }

  private drawBoard(): void {
    const { run, board, boardDog, boardArrow } = this;
    const watching = run.phase === 'watch' && this.state !== 'end';
    const open = watching || run.phase === 'repeat';
    board.setVisible(open);
    const x = run.lap * EXPO.lap + TABLE;
    board.setPosition(x, 104);
    const show = watching && run.index >= 0;
    const pop = 1 + 0.12 * Math.max(0, 1 - (this.clock - this.shown) * 6);
    boardDog.setVisible(show).setPosition(x - 13, 88).setScale(1 / detectArtScale([4, 6]) * 0.86 * pop);
    boardArrow.setVisible(show).setPosition(x + 23, 66);
    // Al repetir, un punto por cada pose que falta; al acertar se vuelve su flecha.
    const n = run.sequence.length;
    this.slots.forEach((s, i) => {
      const on = run.phase === 'repeat' && i < n;
      s.setVisible(on);
      if (!on) return;
      s.setPosition(x + (i - (n - 1) / 2) * 13.4, 78);
      if (i < run.index) s.setFrame('flecha').setScale(s.getData('size') * 0.62).clearTint().setRotation(TURN[run.sequence[i]]);
      else s.setFrame('gota').setScale(s.getData('size') * 1.15).setTintFill(i === run.index && this.clock % 0.5 < 0.25 ? 0xe2458f : 0xffffff).setRotation(0);
    });
  }

  private drawHud(): void {
    const { run, bar } = this;
    this.lapText.setText(`VUELTA ${run.lap + 1}/${EXPO.laps.length}`);
    this.coinText.setText(String(run.coins));
    this.noteText.setText(String(run.note));
    const [x, w] = [188, 116];
    bar.clear().fillStyle(0x3a2d49, 1).fillRoundedRect(x, 12, w, 10, 3);
    const k = run.note / MAX_NOTE;
    if (k > 0) bar.fillStyle(run.note >= EXPO.notes.pass ? 0x6fe07a : 0xe2458f, 1).fillRoundedRect(x, 12, Math.max(6, w * k), 10, 3);
    for (const mark of Object.values(EXPO.notes)) bar.fillStyle(run.note >= mark ? 0xffffff : 0xffd23f, 1).fillRect(x + (w * mark) / MAX_NOTE - 0.8, 9.5, 1.6, 15);
  }
}
