import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { ComparsaRun, type ComparsaEvent, type Note, type Press } from '../comparsa/ComparsaRun';
import { BAR_SECS, COMPARSA } from '../comparsa/comparsaTuning';
import { KEY_BINDINGS } from '../config/controls';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { ENVIRONMENTS } from '../data/environments';
import { HOUSES, HOUSE_SETS } from '../data/houses';
import { URBAN_ART, URBAN_KEYS } from '../data/urban';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture, logicalPoint } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { addShadow } from '../graphics/shadow';
import { isTouchPrimary } from '../input/device';
import { uniqueKeyEvents } from '../input/keyEvents';
import { PAUSE_BUTTON_POS } from '../input/TouchControls';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { addClayGround } from '../world/ground/groundView';
import { queueHouses } from '../world/houses/houseArt';
import type { PlacedHouse } from '../world/houses/housePlan';
import { HouseRow } from '../world/houses/HouseRow';
import { dropCityArt } from '../world/map/cityArt';
import { addClaySky, type ClaySky } from '../world/sky/skyView';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'jefe', 'cuerda', 'personajes', 'vecinos', 'cosas'] as const;
const art = (name: (typeof SHEETS)[number]) => `comparsa-${name}`;
const GROUPS: ArtGroup[] = ['people', 'level'];
/** Dónde se ve a quien se maneja, y a qué altura de la calle va. */
const ME = { x: 168, y: 250 };
const LANE = { y: 52, half: 16, size: 0.84 };
/** El sol ya se fue: todo un poco más tibio. */
const DUSK = 0xffe2cc;
const SET = HOUSE_SETS.monserrat;
const STREET = [SET.start[0], ...SET.homes.flatMap((h, i) => [h, SET.shops[i]])];
const POOPS = ['sorete-rulo', 'sorete-trio', 'sorete-monton', 'sorete-bollo'];
/** Los de la comparsa: hoja, nombre del paso, a cuánto van de quien se maneja y por dónde. */
const BAND: [sheet: (typeof SHEETS)[number], name: string, dx: number, y: number][] = [
  ['cuerda', 'piano', -106, 226],
  ['cuerda', 'chico', -50, 230],
  ['jefe', 'jefe', 54, 229],
  ['personajes', 'gramillero', 108, 226],
  ['personajes', 'mama', 158, 231],
  ['personajes', 'escobero', 210, 226],
  ['personajes', 'bandera', 262, 231],
];
/** Los vecinos que se suman, por la vereda, en el orden en que llegan. */
const CREW: [look: string, dx: number][] = [['vecinita', -24], ['vecino', 78], ['npc:vecina', 184], ['npc:abuelo', -82], ['npc:duena', 236]];
/** Los que miran pasar. */
const WATCHERS = ['mate', 'turista', 'lady', 'musico', 'celular'];
const HOP = 0.44;
const TAP = 0.15;

const T = {
  title: 'LA COMPARSA',
  how: 'TOCÁ EL REPIQUE AL RITMO HASTA LA PLAZA',
  keys: 'FLECHA IZQUIERDA: MANO · FLECHA DERECHA: PALO\nCON UN SORETE, LOS DOS JUNTOS (O ESPACIO) Y LO SALTÁS',
  touch: 'IZQUIERDA DE LA PANTALLA: MANO · DERECHA: PALO\nCON UN SORETE, LOS DOS JUNTOS Y LO SALTÁS',
  won: '¡QUÉ COMPARSA!',
  lost: '¡SE DESARMÓ LA COMPARSA!',
};
const COLORS = { mano: 0xff7a90, palo: 0x6fb8f4, sorete: 0x9fe08a } as const;
const JOINED = ['¡SE SUMÓ UNA PIBA!', '¡SE SUMÓ UN VECINO!', '¡SE SUMÓ LA VECINA!', '¡SE SUMÓ EL ABUELO!', '¡BAILA TODO EL BARRIO!'];

type Img = Phaser.GameObjects.Image;
interface Walker {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Img;
  name: string;
  frames: number;
  dx: number;
}

/**
 * El segundo nivel especial de Monserrat: tocar el tambor en una comparsa de
 * candombe (suelto, con ?prueba=comparsa, en desarrollo o con ?debug). El reloj
 * es la música: la partida se acomoda a lo que se está oyendo. La mecánica está
 * en src/comparsa; acá sólo se dibuja y suena.
 */
export class ComparsaScene extends EspecialScene {
  private run!: ComparsaRun;
  private sky: ClaySky | null = null;
  private row!: HouseRow;
  private band: Walker[] = [];
  private crew: (Walker & { at: number })[] = [];
  private me!: Phaser.GameObjects.Sprite;
  private myShadow!: Img;
  private poops = new Map<number, Img>();
  private icons = new Map<number, { img: Img; coin: Img | null }>();
  private lane!: Phaser.GameObjects.Graphics;
  private ring!: Phaser.GameObjects.Graphics;
  private laneTexts: { text: Phaser.GameObjects.BitmapText; t: number }[] = [];
  private pads: Partial<Record<'mano' | 'palo', Img>> = {};
  private bar!: Phaser.GameObjects.Graphics;
  private face!: Img;
  private goal!: Img;
  private coinText!: Phaser.GameObjects.BitmapText;
  private asked: Press[] = [];
  private playing = false;
  private resumedAt = 0;
  private seekAt = 0;
  private tap: { kind: 'mano' | 'palo'; left: number } = { kind: 'mano', left: 0 };
  private call = { stick: false, left: 0 };
  private hop = 0;
  private yuck = 0;
  private pulse = 0;
  /** Lo que se sigue bailando después de llegar. */
  private after = 0;

  constructor() {
    super(SCENES.COMPARSA);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/comparsa/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const group of GROUPS) queueArt(this, group);
    queueUrbanAtlas(this, 'urbanos');
    queueHouses(this, new Set(STREET.slice(0, 6)), false);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const name of SHEETS) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { band: [], crew: [], poops: new Map(), icons: new Map(), laneTexts: [], pads: {}, asked: [], playing: false, resumedAt: 0, seekAt: 0, hop: 0, yuck: 0, pulse: 0, after: 0 });
    Object.assign(this, { tap: { kind: 'mano', left: 0 }, call: { stick: false, left: 0 } });
    this.run = new ComparsaRun(Math.floor(Math.random() * 1e6));
    this.startSpecial('pausa');
    this.listen();
    this.cameras.main.setBackgroundColor('#f2b48c');
    this.createStreet();
    this.createBand();
    this.createLane();
    this.createHud();
    this.showIntro({ ...T, y: 104 });
    audio.playMusic(barrioMusicKey('monserrat'));
    this.draw(0);
  }

  /** Cada golpe se anota cuando llega: acá no se puede mantener apretado. */
  private listen(): void {
    const has = (keys: readonly string[], code: string) => keys.includes(code);
    const onKey = uniqueKeyEvents((e) => {
      if (e.repeat) return;
      if (has(KEY_BINDINGS.left, e.code)) this.ask('mano');
      else if (has(KEY_BINDINGS.right, e.code)) this.ask('palo');
      else if (has(KEY_BINDINGS.jump, e.code) || has(KEY_BINDINGS.up, e.code)) this.ask('salto');
    });
    this.input.keyboard?.on('keydown', onKey);
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const { x, y } = logicalPoint(pointer);
      if (Math.hypot(x - PAUSE_BUTTON_POS.x, y - PAUSE_BUTTON_POS.y) < 18) return;
      this.ask(x < GAME_WIDTH / 2 ? 'mano' : 'palo');
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard?.off('keydown', onKey));
  }

  private ask(press: Press): void {
    // El toque que saca de la pausa no es un golpe.
    if (this.state === 'ride' && this.time.now - this.resumedAt > 80) this.asked.push(press);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  /** Por dónde va quien se maneja, en ese segundo del tema. */
  private xAt(t: number): number {
    return ME.x + t * COMPARSA.walk;
  }

  private createStreet(): void {
    const end = this.xAt(this.run.length) + GAME_WIDTH;
    this.sky = addClaySky(this, ENVIRONMENTS.autumn);
    const houses: PlacedHouse[] = [];
    for (let x = -20, i = 0; x < end; i++) {
      const id = STREET[i % STREET.length];
      houses.push({ id, x, width: HOUSES[id].w, free: [], panel: null });
      x += HOUSES[id].w - 1.5;
    }
    this.row = new HouseRow(this, houses, { night: false, tint: DUSK, track: (obj) => ({ obj }), ahead: 900 });
    addClayGround(this, [{ anchor: 0, x0: 0, x1: end }], { anchor: 0, x0: 0, x1: end }, DUSK);
    // Papel picado de vereda a vereda.
    for (let x = 60; x < end; x += 214) {
      const g = this.thing('guirnalda', x, 72).setOrigin(0.5, 0).setDepth(DEPTH.facadeDecor + 5);
      g.setScale(g.scaleX * 1.34, g.scaleY * 1.1);
    }
    for (let x = 250, i = 0; x < end - 300; x += 330, i++) {
      const key = TEX.npc(WATCHERS[i % WATCHERS.length]);
      if (!this.textures.exists(key)) continue;
      const frame = ['quieto', 'idle', 'walk0'].find((f) => this.textures.get(key).has(f));
      addShadow(this, x, 146, 0.9);
      standUp(this.add.sprite(x, 146, key, frame), { x: 0.5, y: 1 }).setDepth(146).setTint(DUSK);
    }
    const arco = this.thing('arco', this.xAt(this.run.length) + 60, 236).setOrigin(0.5, 1).setDepth(212);
    arco.setScale(arco.scale * 1.3);
  }

  private walker(key: string, name: string, dx: number, y: number): Walker {
    const texture = this.textures.get(key);
    const frames = texture.has(`${name}7`) ? 8 : 6;
    return { sprite: standUp(this.add.sprite(ME.x + dx, y, key, `${name}0`), { x: 0.5, y: 1 }).setDepth(y), shadow: addShadow(this, 0, y, 0.95), name, frames, dx };
  }

  private createBand(): void {
    this.band = BAND.map(([sheet, name, dx, y]) => this.walker(art(sheet), name, dx, y));
    this.crew = CREW.flatMap(([look, dx], i) => {
      const npc = look.startsWith('npc:');
      const key = npc ? TEX.npc(look.slice(4)) : art('vecinos');
      const name = npc ? 'walk' : look;
      // Entran por la izquierda y se van por donde vinieron.
      return this.textures.get(key).has(`${name}0`) ? [{ ...this.walker(key, name, dx, 198 + (i % 2) * 5), at: i < this.run.crew ? dx : -ME.x - 50 }] : [];
    });
    this.me = standUp(this.add.sprite(ME.x, ME.y, art('yo'), 'espera'), { x: 0.5, y: 1 }).setDepth(ME.y);
    this.myShadow = addShadow(this, ME.x, ME.y);
    this.run.notes
      .filter((n) => n.kind === 'sorete')
      .forEach((n, i) => {
        const a = URBAN_ART[POOPS[i % POOPS.length]];
        this.poops.set(n.id, this.add.image(this.xAt(n.t) + 8, ME.y + 2, URBAN_KEYS.urbanos, a.frame).setOrigin(0.5, 0.86).setScale(0.95 / a.ppu).setDepth(ME.y - 1));
      });
  }

  private createLane(): void {
    this.lane = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 6);
    this.ring = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 2);
    for (const { jefe, t } of this.calls()) {
      const text = addText(this, 0, LANE.y - LANE.half - 1, jefe ? 'EL JEFE' : 'VOS', { ...HUD, depth: DEPTH.overlay - 3, origin: [0, 0.5], color: jefe ? 0xd9b8ff : 0xffe14d });
      this.laneTexts.push({ text, t });
    }
    if (!isTouchPrimary()) return;
    for (const [kind, x] of [['mano', 40], ['palo', GAME_WIDTH - 40]] as const) this.pads[kind] = fitToTexture(this.thing(kind, x, GAME_HEIGHT - 36), 1.6).setScrollFactor(0).setDepth(DEPTH.overlay - 1).setAlpha(0.9);
  }

  /** Los compases en que llama el jefe, y los de la respuesta. */
  private calls(): { jefe: boolean; t: number }[] {
    const bars = new Set(this.run.notes.filter((n) => n.jefe).map((n) => Math.floor(n.step / COMPARSA.stepsPerBar)));
    return [...bars].flatMap((bar) => [{ jefe: true, t: bar * BAR_SECS }, { jefe: false, t: (bar + 1) * BAR_SECS }]);
  }

  private createHud(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.5).fillRoundedRect(4, 4, 58, 26, 5).fillRoundedRect(68, 4, 150, 26, 5).fillRoundedRect(224, 4, 214, 26, 5);
    fitToTexture(this.add.image(18, 17, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 30, 17, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.bar = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.face = this.thing('feliz', 82, 17).setScrollFactor(0).setDepth(DEPTH.overlay + 1);
    this.goal = this.thing('arco', 424, 17).setScrollFactor(0).setDepth(DEPTH.overlay + 1);
    this.goal.setScale(this.goal.scale * 0.13);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number): void {
    const { run } = this;
    if (!this.playing) {
      this.playing = true;
      audio.playSong('comparsa', 0);
    }
    const presses = this.asked;
    this.asked = [];
    for (const e of run.step(this.inTune(dt), presses)) this.react(e);
  }

  /** Acomoda el paso del tiempo a lo que se está oyendo (sin sonido, corre el reloj de siempre). */
  private inTune(dt: number): number {
    const heard = audio.songTime;
    if (heard === null) return dt;
    const drift = heard - this.run.time;
    if (Math.abs(drift) < 0.3) return dt * (1 + Phaser.Math.Clamp(drift * 4, -0.3, 0.3));
    // Se trabó la pantalla o recién se prendió el sonido: la música va a buscar a la partida.
    if (this.time.now - this.seekAt > 600) {
      this.seekAt = this.time.now;
      audio.playSong('comparsa', this.run.time);
    }
    return dt;
  }

  protected onPause(paused: boolean): void {
    if (paused) return audio.stopMusic();
    this.asked = [];
    this.resumedAt = this.time.now;
    this.run.forgive();
    if (this.playing) audio.playSong('comparsa', this.run.time);
  }

  private react(e: ComparsaEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'section':
        this.announce(e.shout);
        break;
      case 'jefe':
        audio.play('drumCall', e.note.kind === 'palo' ? 1 : 0);
        this.call = { stick: e.note.kind === 'palo', left: TAP };
        this.burst(e.note, 0xd9b8ff);
        break;
      case 'hit': {
        const exact = e.note.state === 'justo';
        const jump = e.note.kind === 'sorete';
        if (jump) {
          this.hop = HOP;
          audio.play('drumHand', 1);
          audio.play('jump');
        } else {
          audio.play(e.note.kind === 'mano' ? 'drumHand' : 'drumStick', exact ? 1 : 0);
          this.tap = { kind: e.note.kind as 'mano' | 'palo', left: TAP };
        }
        this.press(jump ? 'salto' : e.press);
        if (e.note.coin) audio.play('coin');
        this.burst(e.note, exact ? 0xffffff : COLORS[e.note.kind]);
        this.pulse = 1;
        if (run.streak % 20 === 0) this.floating(`¡RACHA DE ${run.streak}!`, 0xffe14d, 96);
        else this.floating(jump ? '¡LO SALTASTE!' : exact ? '¡JUSTO!' : 'BIEN', exact ? 0x9ff0a0 : 0xffffff);
        break;
      }
      case 'miss': {
        const icon = this.icons.get(e.note.id);
        icon?.img.setTint(0x8a7f96);
        icon?.coin?.setVisible(false);
        if (e.why === 'pisado') {
          this.yuck = 0.5;
          audio.play('splat');
          this.cameras.main.shake(160, 0.005);
          const poop = this.poops.get(e.note.id);
          if (poop) this.tweens.add({ targets: poop, scaleY: poop.scaleY * 0.35, scaleX: poop.scaleX * 1.4, duration: 90 });
          this.floating('¡LO PISASTE!', 0xff8a7a);
        } else {
          audio.play('drumOff');
          this.floating(e.why === 'tarde' ? '¡SE PASÓ!' : e.note.kind === 'mano' ? '¡ERA CON LA MANO!' : '¡ERA CON EL PALO!', 0xff8a7a);
        }
        break;
      }
      case 'aire':
        audio.play('drumOff');
        break;
      case 'crew':
        if (e.joined) {
          audio.play('combo', e.crew);
          this.floating(JOINED[e.crew - 1], 0xffe14d, 102);
        }
        break;
      case 'win':
      case 'lost':
        this.finish(e.type === 'win');
        break;
    }
  }

  private press(press: Press): void {
    for (const kind of ['mano', 'palo'] as const) {
      const pad = this.pads[kind];
      if (!pad || (press !== 'salto' && press !== kind)) continue;
      this.tweens.killTweensOf(pad);
      const size = fitToTexture(pad, 1.6).scale;
      pad.setScale(size * 0.84);
      this.tweens.add({ targets: pad, scale: size, duration: 140 });
    }
  }

  /** Lo que viene, en el medio y sin tapar la guía. */
  private announce(text: string): void {
    const t = addText(this, GAME_WIDTH / 2, 128, text, { ...HUD, scale: 1.5, origin: 0.5, color: 0xffe14d });
    this.tweens.add({ targets: t, y: 122, alpha: 0, delay: 1500, duration: 400, onComplete: () => t.destroy() });
  }

  private floating(text: string, color: number, y = 80): void {
    const t = addText(this, ME.x, y, text, { ...HUD, origin: 0.5, color });
    this.tweens.add({ targets: t, y: y - 9, alpha: 0, delay: 260, duration: 300, onComplete: () => t.destroy() });
  }

  /** El toque acertado salta de la guía. */
  private burst(note: Note, tint: number): void {
    const icon = this.icons.get(note.id);
    if (!icon) return;
    this.icons.delete(note.id);
    const { img, coin } = icon;
    this.tweens.add({ targets: img.setTint(tint).setDepth(DEPTH.overlay), scale: img.scale * 1.5, alpha: 0, duration: 220, onComplete: () => img.destroy() });
    if (coin) this.tweens.add({ targets: coin, x: 18, y: 17, duration: 380, ease: 'Quad.in', onComplete: () => coin.destroy() });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    if (won) {
      audio.play('victory');
      for (let i = 0; i < 44; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10 - Math.random() * 40, TEX.fx, FX_FRAMES.confetti)).setScrollFactor(0).setTint([0xff5a4a, 0xffd23f, 0x6fe07a, 0x5fc3e0, 0xf08fb0][i % 5]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 290, angle: 500, duration: 1300 + Math.random() * 1600, onComplete: () => bit.destroy() });
      }
    } else {
      audio.stopMusic();
      audio.play('gameOver');
    }
    this.tweens.add({ targets: [this.lane, this.ring, ...this.laneTexts.map((l) => l.text), ...Object.values(this.pads), ...[...this.icons.values()].flatMap((i) => (i.coin ? [i.img, i.coin] : [i.img]))], alpha: 0, duration: 300 });
    this.time.delayedCall(won ? 2100 : 1700, () => {
      const got = `MONEDAS ${run.coins} DE ${COMPARSA.coins}`;
      const detail = won ? `A TIEMPO ${Math.round(run.accuracy * 100)}% · RACHA ${run.best} · ${got}` : `RECORRISTE EL ${Math.floor((run.time / run.length) * 100)}% · ${got}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0x8fd8ff, stars: run.stars, detail, y: 104 });
    });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    if (this.state === 'end' && run.phase === 'won') this.after += dt;
    // Al llegar, dan un par de pasos más y se quedan bailando abajo del arco.
    const x = this.xAt(run.time) + 24 * Math.min(1, this.after / 0.8);
    const scroll = x - ME.x;
    this.cameras.main.setScroll(scroll, 0);
    this.sky?.update(dt, scroll);
    this.row.update(scroll);
    this.tap.left -= dt;
    this.call.left -= dt;
    this.hop = Math.max(0, this.hop - dt);
    this.yuck = Math.max(0, this.yuck - dt);
    this.pulse = Math.max(0, this.pulse - dt * 6);
    this.drawPeople(dt, x);
    if (this.state !== 'end') this.drawLane();
    this.drawHud();
  }

  private drawPeople(dt: number, x: number): void {
    const { run, me } = this;
    const lost = run.phase === 'lost';
    // La vuelta del paso son dos tiempos de la música. Antes de largar marcan el paso en el lugar.
    const turn = ((this.state === 'intro' ? this.clock : run.time + this.after) / BAR_SECS) % 1;
    const step = (w: Walker, name = w.name) => {
      const frame = `${name}${lost ? 0 : Math.floor(turn * w.frames) % w.frames}`;
      if (w.sprite.frame.name !== frame) w.sprite.setFrame(frame, false, false);
      w.shadow.setX(w.sprite.x);
    };
    for (const w of this.band) {
      w.sprite.setX(x + w.dx);
      if (w.name === 'jefe' && this.call.left > 0) {
        w.sprite.setFrame(`llama${(Math.floor(turn * 3) * 2 + (this.call.stick ? 1 : 0)) % 6}`, false, false);
        w.shadow.setX(w.sprite.x);
      } else step(w);
    }
    this.crew.forEach((w, i) => {
      const want = i < run.crew ? w.dx : -ME.x - 50;
      w.at += Phaser.Math.Clamp(want - w.at, -130 * dt, 150 * dt);
      w.sprite.setX(x + w.at).setFlipX(want < w.at - 2);
      step(w);
    });
    const i = Math.floor(turn * 8) % 8;
    let frame = `quieto${i}`;
    let up = 0;
    if (lost) frame = 'triste';
    else if (this.state === 'end') frame = `gana${Math.floor(this.clock * 5) % 2}`;
    else if (this.hop > 0) {
      const t = 1 - this.hop / HOP;
      up = 26 * 4 * t * (1 - t);
      frame = t < 0.5 ? 'salta0' : 'salta1';
    } else if (this.yuck > 0) frame = 'pisa';
    else if (this.tap.left > 0) frame = `${this.tap.kind}${i}`;
    if (me.frame.name !== frame) me.setFrame(frame, false, false);
    me.setPosition(x, ME.y - up);
    this.myShadow.setX(x).setAlpha(0.3 - up * 0.006);
  }

  private drawLane(): void {
    const { run, lane, ring } = this;
    const at = (t: number) => ME.x + (t - run.time) * COMPARSA.lane;
    const [top, tall] = [LANE.y - LANE.half, LANE.half * 2];
    lane.clear().fillStyle(0x120c18, 0.74).fillRect(0, top, GAME_WIDTH, tall);
    this.laneTexts.forEach(({ text, t }, i) => {
      // El compás del jefe, en violeta; el de la respuesta, en amarillo.
      const [a, b] = [Math.max(0, at(t) - 15), Math.min(GAME_WIDTH, at(t + BAR_SECS) - 17)];
      text.setVisible(b > a && b - a > 30).setX(a + 3);
      if (b > a) lane.fillStyle(i % 2 ? 0xffcf2e : 0x9a5fe0, i % 2 ? 0.22 : 0.4).fillRect(a, top, b - a, tall);
    });
    // Las rayitas de cada tiempo ayudan a ver el pulso.
    const beat = BAR_SECS / 2;
    for (let t = Math.ceil((run.time - 1.2) / beat) * beat; at(t) < GAME_WIDTH; t += beat) if (t >= 0) lane.fillStyle(0xffffff, 0.16).fillRect(at(t) - 0.5, top, 1, tall);
    const near = 1 - ((run.time / beat) % 1);
    ring.clear().lineStyle(2.4, 0xfff1d2, 1).strokeCircle(ME.x, LANE.y, 14.5 + 2.5 * this.pulse + 1.4 * near ** 3);
    for (const n of run.notes) {
      const x = at(n.t);
      let icon = this.icons.get(n.id);
      if (x < -20 || x > GAME_WIDTH + 20 || (!icon && n.state !== 'viene')) {
        if (icon) {
          icon.img.destroy();
          icon.coin?.destroy();
          this.icons.delete(n.id);
        }
        continue;
      }
      if (!icon) {
        const img = fitToTexture(this.thing(n.kind).setScrollFactor(0).setDepth(DEPTH.overlay - 4), LANE.size * (n.jefe ? 0.72 : 1));
        if (n.jefe) img.setTint(0xd9c4ff);
        const coin = n.coin ? fitToTexture(this.add.image(0, 0, TEX.coin, COIN_SPIN.frames[0]), 0.8).setScrollFactor(0).setDepth(DEPTH.overlay - 3) : null;
        icon = { img, coin };
        this.icons.set(n.id, icon);
      }
      const gone = n.state === 'mal' || n.state === 'perdonado';
      icon.img.setPosition(x, LANE.y).setAlpha(gone ? 0.5 : 1);
      icon.coin?.setPosition(x + 10, LANE.y - 10).setAlpha(gone ? 0 : 1);
    }
  }

  private drawHud(): void {
    const { run, bar } = this;
    this.coinText.setText(String(run.coins));
    this.face.setFrame(run.joy < 35 ? 'triste' : 'feliz', false, false);
    const joy = run.joy / 100;
    const color = run.joy < 35 ? 0xf0705a : run.joy < 60 ? 0xffd23f : 0x6fe07a;
    bar.clear().fillStyle(0x3a2d49, 1).fillRoundedRect(96, 12, 114, 10, 4).fillRoundedRect(234, 14, 174, 6, 3);
    if (joy > 0.07) bar.fillStyle(color, 1).fillRoundedRect(96, 12, 114 * joy, 10, 4);
    const t = Phaser.Math.Clamp(run.time / run.length, 0, 1);
    if (t > 0.035) bar.fillStyle(0xff9a5a, 1).fillRoundedRect(234, 14, 174 * t, 6, 3);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): ComparsaRun {
    return this.run;
  }
}
