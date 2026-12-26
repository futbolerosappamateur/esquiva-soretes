import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { BoteRun, BUOYS, DOCKS, type BoteEvent, type Drifter, type Passenger } from '../bote/BoteRun';
import { BOTE } from '../bote/boteTuning';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, LAYOUT, SCENES } from '../config/constants';
import { ENVIRONMENTS } from '../data/environments';
import { HOUSES } from '../data/houses';
import { CLAY_LAMPS, CLAY_TREES, URBAN_ART, URBAN_KEYS } from '../data/urban';
import { COIN_SPIN, FX_FRAMES, NPC_ANIM, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { displayScaleOf, fitToTexture } from '../graphics/renderScale';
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

const ART = { boat: 'bote-bote', things: 'bote-cosas', water: 'bote-agua', quay: 'bote-ribera', bank: 'bote-orilla' } as const;
const GROUPS: ArtGroup[] = ['people', 'level', 'people-la-boca'];
/** La cámara mira para abajo: casi toda la pantalla es río. */
const LOOK_DOWN = 62;
const WIDTH = BOTE.river.minX + BOTE.river.maxX;
const PERIOD = 320;
const WATER_Y = 162;
const BANK_Y = 287;
const STREET = ['esquina-puerto', 'conventillo-amarillo', 'cantina', 'casa-lila', 'conventillo-escalera', 'recuerdos', 'casa-azul-oro', 'conventillo-mitades', 'tangueria', 'casita-chapa', 'astillero', 'nautica', 'altos-de-chapa', 'parrilla'];
/** Los que cruzan: los de La Boca, y algunos de los de siempre. */
const LOOKS = ['hincha', 'tanguera', 'pescador', 'abuelo', 'pintor', 'musico', 'turista-mapa', 'lady', 'tanguero', 'mate', 'selfie', 'oficinista'];
/** Dónde va sentado cada uno (desde el centro del bote, mirando a la derecha). */
const SEATS = [-27, 19, 34];
/** La remada: la pala entra adelante, tira para atrás y vuelve por el aire. */
const ROWING = ['rema2', 'rema1', 'rema0', 'rema3'];
/** La línea del agua en el dibujo del bote (scripts/bote/generar-bote.mjs). */
const WATERLINE = 1 - 18 / 78;
const POOPS = ['sorete-rulo', 'sorete-trio', 'sorete-monton', 'sorete-bollo'];

const T = {
  title: 'EL BOTE',
  how: `CRUZÁ A ${BOTE.passengers} VECINOS ANTES DE QUE SE VAYA EL SOL`,
  keys: 'FLECHAS: REMÁS (EL BOTE SIGUE DE LARGO) · ESPACIO: REMADA FUERTE\nARRIMATE DESPACIO AL MUELLE DEL CARTELITO DE CADA UNO',
  touch: 'IZQUIERDA DE LA PANTALLA: REMÁS · DERECHA: REMADA FUERTE\nARRIMATE DESPACIO AL MUELLE DEL CARTELITO DE CADA UNO',
  won: '¡CRUZARON TODOS!',
  lost: 'SE FUE EL SOL',
};
const THANKS = ['¡GRACIAS!', '¡QUÉ REMO!', '¡LLEGUÉ!', '¡UN CAPO!', '¡GRACIAS, CHE!'];
const OUCH = ['¡AY!', '¡LA PUCHA!', '¡CUIDADO!'];

interface PersonView {
  p: Passenger;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  /** El globito con el cartel de su muelle. */
  bubble: Phaser.GameObjects.Image;
  sign: Phaser.GameObjects.Image;
  leaving: boolean;
}

/**
 * El nivel especial de La Boca: cruzar vecinos en bote por el Riachuelo antes
 * de que baje el sol (suelto, con ?prueba=bote, en desarrollo o con ?debug).
 * La mecánica está en src/bote; acá sólo se dibuja y suena.
 */
export class BoteScene extends EspecialScene {
  private run!: BoteRun;
  private sky: ClaySky | null = null;
  private row!: HouseRow;
  private water: Phaser.GameObjects.Image[] = [];
  private flow = 0;
  private boat!: Phaser.GameObjects.Image;
  private foam!: Phaser.GameObjects.Image;
  private rowing = 0;
  private burst = 0;
  private people: PersonView[] = [];
  private floats: { d: Drifter; img: Phaser.GameObjects.Image }[] = [];
  private buoys: Phaser.GameObjects.Image[] = [];
  private coinViews: Phaser.GameObjects.Sprite[] = [];
  private ship!: Phaser.GameObjects.Image;
  private warning!: Phaser.GameObjects.BitmapText;
  private signs: { img: Phaser.GameObjects.Image; base: number }[] = [];
  private arrows: Phaser.GameObjects.Image[] = [];
  private pointers: Phaser.GameObjects.Image[] = [];
  private dusk!: Phaser.GameObjects.Rectangle;
  private camX = 0;
  private bar!: Phaser.GameObjects.Graphics;
  private sun!: Phaser.GameObjects.Image;
  private countText!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private tick = 0;
  private wake = 0;

  constructor() {
    super(SCENES.BOTE);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/bote/${name}@${scale}.${ext}`;
    if (!this.textures.exists(ART.boat)) {
      this.load.atlas(ART.boat, url('bote'), atlasData(url('bote', 'json')));
      this.load.atlas(ART.things, url('cosas'), atlasData(url('cosas', 'json')));
      this.load.image(ART.water, url('agua'));
      this.load.image(ART.quay, url('ribera'));
      this.load.image(ART.bank, url('orilla'));
    }
    for (const group of GROUPS) queueArt(this, group);
    queueUrbanAtlas(this, 'urbanos');
    queueHouses(this, new Set(STREET), false);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const key of [ART.water, ART.quay, ART.bank]) this.textures.get(key).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of Object.values(ART)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { flow: 0, rowing: 0, burst: 0, camX: 0, tick: 0, wake: 0 });
    this.run = new BoteRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#8fd0f2');

    this.createRiver();
    this.createFloating();
    this.createPeople();
    this.createHud();
    this.showIntro({ ...T, y: 96 });
    audio.playMusic(barrioMusicKey('la-boca'));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Phaser.GameObjects.Image {
    return fitToTexture(this.add.image(x, y, ART.things, frame));
  }

  private strip(key: string, x: number, y: number, depth: number): Phaser.GameObjects.Image {
    return fitToTexture(this.add.image(x, y, key)).setOrigin(0).setDepth(depth);
  }

  private createRiver(): void {
    this.sky = addClaySky(this, ENVIRONMENTS.day);
    let x = -30;
    const houses = STREET.flatMap((id): PlacedHouse[] => {
      const { w: width } = HOUSES[id];
      if (x > WIDTH + 10) return [];
      const house = { id, x, width, free: [], panel: null };
      x += width - 1.5;
      return [house];
    });
    this.row = new HouseRow(this, houses, { night: false, tint: 0xffffff, track: (obj) => ({ obj }), ahead: WIDTH * 2 });
    // El agua se corre con la corriente; por eso arranca de más atrás.
    this.water = [0, 1, 2, 3].map(() => this.strip(ART.water, 0, WATER_Y, DEPTH.ground));
    for (let i = 0; i < 3; i++) {
      this.strip(ART.quay, i * PERIOD, LAYOUT.facadeBaseY, DEPTH.ground + 1);
      this.strip(ART.bank, i * PERIOD, BANK_Y, BOTE.river.maxY + 1);
    }
    // Faroles y árboles en la ribera.
    [36, 262, 316, 540, 590, 776].forEach((px, i) => {
      const art = URBAN_ART[i % 2 ? CLAY_TREES[(i * 3) % CLAY_TREES.length] : CLAY_LAMPS[0]];
      this.add.image(px, 143, URBAN_KEYS.urbanos, art.frame).setOrigin(art.foot.x / art.w, art.foot.y / art.h).setScale(0.8 / art.ppu).setDepth(143);
    });
    this.signs = [];
    for (const dock of DOCKS) {
      if (dock.north) this.thing('muelleNorte', dock.x, 143).setOrigin(0.5, 0).setDepth(DEPTH.ground + 2);
      else this.thing('muelleSur', dock.x, BANK_Y).setOrigin(0.5, 0).setDepth(BOTE.river.maxY + 2);
      const [sx, sy] = signSpot(dock);
      this.thing('palo', sx, sy).setOrigin(0.5, 1).setDepth(dock.north ? 150 : 330);
      const sign = this.thing(`signo${dock.id}`, sx, sy - 44).setDepth(dock.north ? 150 : 330);
      this.signs.push({ img: sign, base: sign.scale });
      this.tweens.add({ targets: sign, angle: { from: -4, to: 4 }, duration: 1300 + dock.id * 90, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    this.arrows = DOCKS.map((d) => this.thing('flecha').setFlipY(d.north).setDepth(DEPTH.effects).setVisible(false));
    this.arrows.forEach((a) => a.setScale(a.scale * 0.8));
    this.dusk = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0xff6a2c).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.foreground + 50).setAlpha(0);
  }

  private createFloating(): void {
    this.floats = this.run.drifters.map((d) => {
      if (d.kind === 'sorete') {
        const art = URBAN_ART[POOPS[d.look % POOPS.length]];
        return { d, img: this.add.image(0, 0, URBAN_KEYS.urbanos, art.frame).setOrigin(0.5, 0.86).setScale(0.95 / art.ppu) };
      }
      return { d, img: this.thing(d.kind === 'camalote' ? 'camalote' : `basura${d.look % 3}`).setOrigin(0.5, 0.66) };
    });
    this.buoys = BUOYS.map((b) => this.thing('boya', b.x, b.y).setOrigin(0.5, 33 / 38).setDepth(b.y));
    this.coinViews = this.run.coinSpots.map((c, i) => fitToTexture(this.add.sprite(c.x, c.y - 9, TEX.coin)).setDepth(c.y).play({ key: COIN_SPIN.key, startFrame: i % 4 }));
    this.ship = this.thing('barco0').setOrigin(0.5, 0.94).setVisible(false);
    this.foam = this.thing('espuma0').setOrigin(0.5, 0.5);
    this.boat = fitToTexture(this.add.image(0, 0, ART.boat, 'rema1')).setOrigin(0.5, WATERLINE);
  }

  private createPeople(): void {
    this.people = this.run.passengers.map((p) => {
      const look = LOOKS[p.id % LOOKS.length];
      const sprite = standUp(this.add.sprite(0, 0, TEX.npc(look), 'idle'), { x: 0.5, y: 1 }).setVisible(false);
      const sign = this.thing(`signo${p.to}`).setVisible(false);
      return { p, sprite, shadow: addShadow(this, 0, 0, 0.9).setVisible(false), bubble: this.thing('globo').setOrigin(0.43, 0.96).setVisible(false), sign: sign.setScale(sign.scale * 0.72), leaving: false };
    });
  }

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.5).fillRoundedRect(4, 4, 74, 26, 5).fillRoundedRect(134, 4, 212, 26, 5).fillRoundedRect(382, 4, 56, 26, 5);
    fitToTexture(this.add.image(20, 17, ART.boat, 'rema1')).setScrollFactor(0).setDepth(DEPTH.overlay).setDisplaySize(27, 18);
    this.countText = addText(this, 38, 17, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.sun = this.thing('sol', 0, 17).setScrollFactor(0).setDepth(DEPTH.overlay + 1);
    fitToTexture(this.add.image(396, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 408, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.pointers = DOCKS.map((d) => this.thing(`signo${d.id}`).setScrollFactor(0).setDepth(DEPTH.overlay - 2).setVisible(false));
    this.warning = addText(this, 0, 0, '¡BARCO!', { ...HUD, origin: 0.5, color: 0xff5a4a }).setVisible(false);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, jump: boolean): void {
    for (const e of this.run.step(dt, { x: this.controls.moveX, y: this.controls.moveY, jump })) this.react(e);
  }

  private react(e: BoteEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'stroke':
        audio.play('dash');
        this.burst = 0.45;
        this.splash(run.x - run.facing * 20, run.y + 4, 5);
        break;
      case 'board':
        audio.play('dodge');
        this.splash(run.x, run.y + 3, 2);
        break;
      case 'deliver':
        audio.play('bonus');
        this.arrive(this.people[e.passenger.id]);
        break;
      case 'coin':
        audio.play('coin', run.coins % 8);
        this.coinViews[e.index].setVisible(false);
        break;
      case 'bump':
        audio.play('land');
        this.cameras.main.shake(130, 0.006);
        this.floating(run.x, run.y - 56, Phaser.Utils.Array.GetRandom(OUCH));
        this.splash((run.x + e.at.x) / 2, run.y, 6);
        break;
      case 'edge':
        audio.play('land');
        break;
      case 'splat':
        audio.play('splat');
        this.shout('¡PUAJ! ¡UN SORETE FLOTANDO!', 0xe8b98a);
        this.splash(e.drifter.x, e.drifter.y, 6);
        break;
      case 'weeds':
        audio.play('squeak');
        this.floating(run.x, run.y - 56, '¡CAMALOTES!');
        break;
      case 'horn':
        audio.play('horn');
        break;
      case 'capsize':
        audio.play('lifeLost');
        this.cameras.main.shake(260, 0.012);
        this.shout('¡AL AGUA!', 0xff5a4a, 3);
        this.splash(run.x, run.y, 14);
        break;
      case 'up':
        audio.play('checkpoint');
        this.splash(run.x, run.y, 6);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'late':
        this.finish(false);
        break;
    }
  }

  /** Baja en su muelle, saluda y se va caminando por la orilla. */
  private arrive(v: PersonView): void {
    const { sprite, shadow } = v;
    const dock = DOCKS[v.p.to];
    const [x, y] = standSpot(dock);
    const side = v.p.id % 2 ? 1 : -1;
    v.leaving = true;
    v.bubble.setVisible(false);
    v.sign.setVisible(false);
    sprite.setPosition(x, y).setDepth(y).setFlipX(side < 0).setVisible(true).setAngle(0);
    shadow.setPosition(x, y).setDepth(y - 1).setVisible(true);
    this.floating(x, y - 52, THANKS[v.p.id % THANKS.length], 0x8fe89a);
    const walk = NPC_ANIM.walk(LOOKS[v.p.id % LOOKS.length]);
    if (this.anims.exists(walk)) sprite.play(walk);
    const targets = [sprite, shadow];
    // Primero sale del muelle, y después para su casa.
    this.tweens.add({ targets, y: dock.north ? 141 : 322, duration: 600, onUpdate: () => sprite.setDepth(sprite.y) });
    this.tweens.add({ targets, x: x + side * 95, delay: 500, duration: 2100 });
    this.tweens.add({ targets, alpha: 0, delay: 2100, duration: 500, onComplete: () => targets.forEach((o) => o.setVisible(false)) });
  }

  private splash(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const drop = this.thing('salpicon', x + (Math.random() - 0.5) * 34, y).setDepth(y + 12);
      const s = drop.scale * (0.6 + Math.random() * 0.7);
      drop.setScale(s);
      this.tweens.add({ targets: drop, x: drop.x + (Math.random() - 0.5) * 44, duration: 460 });
      this.tweens.add({ targets: drop, y: y - 14 - Math.random() * 20, duration: 230, yoyo: true, ease: 'Quad.out', onComplete: () => drop.destroy() });
    }
  }

  private floating(x: number, y: number, text: string, color = 0xffd23f): void {
    const t = addText(this, x, y, text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: y - 14, alpha: 0, delay: 600, duration: 450, onComplete: () => t.destroy() });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    [...this.pointers, ...this.arrows, this.warning].forEach((o) => o.setVisible(false));
    if (won) {
      audio.play('victory');
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(this.camX + Math.random() * GAME_WIDTH, 50 - Math.random() * 40, TEX.fx, FX_FRAMES.confetti)).setTint([0xff5a4a, 0xffd23f, 0x6fe07a, 0x5fc3e0, 0xf08fb0][i % 5]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 340, angle: 500, duration: 1600 + Math.random() * 1400, onComplete: () => bit.destroy() });
      }
    } else audio.play('gameOver');
    this.time.delayedCall(won ? 1500 : 900, () => {
      const detail = won
        ? `LE SOBRARON ${run.left.toFixed(0)} s AL SOL · GOLPES ${run.hits} · VUELCOS ${run.capsizes} · MONEDAS ${run.coins}`
        : `CRUZASTE A ${run.delivered} DE ${BOTE.passengers} · VUELCOS ${run.capsizes} · MONEDAS ${run.coins}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0x8fd8ff, stars: run.stars, detail, y: 104 });
    });
  }

  protected starImage(x: number, y: number): Phaser.GameObjects.Image {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    // El río no se detiene, aunque haya terminado.
    if (this.state === 'end') run.step(dt, { x: 0, y: 0, jump: false });
    const goal = Phaser.Math.Clamp(run.x - GAME_WIDTH / 2 + run.vx * 0.45, 0, WIDTH - GAME_WIDTH);
    this.camX += (goal - this.camX) * (dt === 0 ? 1 : Math.min(1, dt * 3.4));
    this.cameras.main.setScroll(this.camX, LOOK_DOWN);
    this.row.update(this.camX);
    this.sky?.update(dt, this.camX);
    this.flow = (this.flow + dt * BOTE.current * 0.8) % PERIOD;
    this.water.forEach((w, i) => w.setPosition((i - 1) * PERIOD + this.flow, WATER_Y + 0.8 * Math.sin(this.clock * 1.4)));
    this.drawBoat(dt);
    this.drawPeople();
    this.drawFloats();
    this.drawShip(dt);
    this.drawHud(dt);
  }

  private drawBoat(dt: number): void {
    const { run, boat } = this;
    const { moveX, moveY } = this.controls;
    this.burst = Math.max(0, this.burst - dt);
    const rows = this.state === 'ride' && run.phase === 'row' && Math.hypot(moveX, moveY) > 0.2;
    if (rows || this.burst > 0) this.rowing += dt * (this.burst > 0 ? 11 : 6);
    let frame = rows || this.burst > 0 ? ROWING[Math.floor(this.rowing) % ROWING.length] : 'rema3';
    if (run.phase === 'down') frame = 'volcado';
    else if (run.phase === 'won') frame = 'festeja';
    else if (run.stun > 0 || run.slip > 0) frame = 'golpe';
    if (boat.frame.name !== frame) boat.setFrame(frame, false, false);
    const bob = 1.1 * Math.sin(this.clock * 2.6) + (run.stun > 0 ? 1.6 * Math.sin(this.clock * 40) : 0);
    boat.setPosition(run.x, run.y + bob).setDepth(run.y).setFlipX(run.facing < 0);
    boat.setAngle(1.3 * Math.sin(this.clock * 1.9) + (run.slip > 0 ? 6 * Math.sin(this.clock * 18) : 0) - run.facing * 2.4 * (this.burst / 0.45));
    boat.setAlpha(run.safe > 0.7 && run.phase === 'row' && this.clock % 0.2 < 0.1 ? 0.5 : 1);
    this.foam.setFrame(`espuma${Math.floor(this.clock * 3) % 2}`, false, false).setPosition(run.x, run.y + 5 + bob * 0.4).setDepth(run.y + 0.02).setAlpha(0.85);
    // La estela, cuando va rápido.
    this.wake -= dt;
    const speed = Math.hypot(run.vx, run.vy);
    if (speed > 60 && this.wake <= 0 && this.state === 'ride') {
      this.wake = 0.13;
      const ring = this.thing('espuma0', run.x - Math.sign(run.vx || 1) * Math.min(40, Math.abs(run.vx) * 0.5), run.y + 4).setDepth(DEPTH.groundOverlay).setAlpha(0.55);
      const s = displayScaleOf(ring.texture);
      ring.setScale(s * 0.4);
      this.tweens.add({ targets: ring, scaleX: s * 0.8, alpha: 0, duration: 800, onComplete: () => ring.destroy() });
    }
  }

  private drawPeople(): void {
    const { run, boat } = this;
    let seat = 0;
    for (const v of this.people) {
      const { p, sprite, shadow, bubble, sign } = v;
      if (v.leaving) continue;
      const waiting = p.state === 'waiting';
      const aboard = p.state === 'aboard';
      for (const o of [sprite, sign]) o.setVisible(waiting || aboard);
      shadow.setVisible(waiting);
      bubble.setVisible(waiting);
      if (waiting) {
        const [x, y] = standSpot(DOCKS[p.from]);
        const hop = 2.4 * Math.max(0, Math.sin(this.clock * 5 + p.id));
        sprite.setPosition(x, y - hop).setDepth(y).setFlipX(run.x < x).setAngle(0);
        shadow.setPosition(x, y).setDepth(y - 1);
        bubble.setPosition(x + 9, y - 42).setDepth(DEPTH.foreground);
        sign.setPosition(x + 11, y - 61).setDepth(DEPTH.foreground + 1);
      } else if (aboard) {
        // Sentado atrás de la borda: el bote le tapa las piernas.
        const x = boat.x + SEATS[seat++ % SEATS.length] * run.facing;
        sprite.setPosition(x, boat.y + 1).setDepth(run.y - 0.1 + seat * 0.01).setFlipX(run.facing < 0).setAngle(boat.angle * 0.7);
        sign.setPosition(x, boat.y - 56).setDepth(DEPTH.foreground + 1);
      }
    }
  }

  private drawFloats(): void {
    for (const { d, img } of this.floats) {
      const shown = d.x > this.camX - 50 && d.x < this.camX + GAME_WIDTH + 50;
      img.setVisible(shown);
      if (shown) img.setPosition(d.x, d.y + 0.9 * Math.sin(this.clock * 2.2 + d.id)).setDepth(d.kind === 'camalote' ? d.y - 6 : d.y).setAngle(4 * Math.sin(this.clock * 1.3 + d.id * 2));
    }
    this.buoys.forEach((b, i) => b.setAngle(6 * Math.sin(this.clock * 1.7 + i * 1.4)));
  }

  private drawShip(dt: number): void {
    const { ship } = this.run;
    const { warning } = this;
    const coming = ship !== null && this.state === 'ride' && (ship.x < this.camX - 40 || ship.x > this.camX + GAME_WIDTH + 40) && ship.x > this.camX === ship.vx < 0;
    warning.setVisible(coming && this.clock % 0.4 < 0.26);
    this.ship.setVisible(ship !== null && ship.wait <= 0);
    if (!ship) return;
    warning.setPosition(ship.vx < 0 ? GAME_WIDTH - 34 : 34, ship.y - LOOK_DOWN - 14);
    this.ship.setFrame(`barco${ship.look % 2}`, true, false).setOrigin(0.5, 0.94);
    this.ship.setPosition(ship.x, ship.y + 5 + 0.8 * Math.sin(this.clock * 2)).setDepth(ship.y).setFlipX(ship.vx < 0);
    if (ship.wait <= 0 && Math.random() < dt * 9) {
      const puff = fitToTexture(this.add.image(ship.x - Math.sign(ship.vx) * 28, ship.y - 66, TEX.fx, FX_FRAMES.dust)).setAlpha(0.6).setDepth(ship.y + 1);
      if (ship.look % 2 === 0) this.tweens.add({ targets: puff, x: puff.x - ship.vx * 0.4, y: puff.y - 20, scale: puff.scale * 2, alpha: 0, duration: 800, onComplete: () => puff.destroy() });
      else puff.destroy();
    }
  }

  private drawHud(dt: number): void {
    const { run, bar } = this;
    this.countText.setText(`${run.delivered}/${BOTE.passengers}`);
    this.coinText.setText(String(run.coins));
    const t = run.left / BOTE.time;
    const low = run.left < 12;
    bar.clear().fillStyle(0x3a2d49, 1).fillRoundedRect(146, 12, 188, 10, 4);
    if (t > 0.03) bar.fillStyle(low && this.clock % 0.5 < 0.25 ? 0xffffff : low ? 0xff5a4a : t < 0.45 ? 0xff9a3c : 0xffd23f, 1).fillRoundedRect(146, 12, 188 * t, 10, 4);
    this.sun.setX(146 + 188 * t).setAngle(this.clock * 30);
    // El sol va bajando: se pone todo naranja.
    this.dusk.setAlpha(0.3 * (1 - t) ** 1.6);
    if (this.state !== 'ride') return;
    this.tick -= dt;
    if (low && this.tick <= 0) {
      this.tick = 1;
      audio.play('click');
    }
    const { aboard } = run;
    const goals = new Set(aboard.map((p) => p.to));
    const calls = new Set(aboard.length < BOTE.seats ? run.passengers.filter((p) => p.state === 'waiting').map((p) => p.from) : []);
    DOCKS.forEach((dock, i) => {
      // El muelle al que hay que ir: late su cartel y una flecha lo señala desde el agua.
      const goal = goals.has(i);
      const { img, base } = this.signs[i];
      img.setScale(base * (goal ? 1.18 + 0.12 * Math.sin(this.clock * 7) : 1));
      this.arrows[i].setVisible(goal).setPosition(dock.x, (dock.north ? 196 : 262) + 4 * Math.sin(this.clock * 7));
      // En el borde, el cartelito de los muelles que quedaron fuera de la vista.
      const x = dock.x - this.camX;
      const off = x < -10 || x > GAME_WIDTH + 10;
      const shown = off && (goals.has(i) || (aboard.length === 0 && calls.has(i)));
      const beat = 2 * Math.sin(this.clock * 9);
      this.pointers[i].setVisible(shown).setPosition(x < 0 ? 18 + beat : GAME_WIDTH - 18 - beat, dock.north ? 104 : 196).setAlpha(goals.has(i) ? 1 : 0.7);
    });
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): BoteRun {
    return this.run;
  }
}

/** Dónde se para el que espera, y dónde está plantado el cartel de cada muelle. */
const standSpot = (d: (typeof DOCKS)[number]): [number, number] => [d.x, d.north ? 163 : 309];
const signSpot = (d: (typeof DOCKS)[number]): [number, number] => [d.x + (d.north ? -44 : 46), d.north ? 150 : 326];
