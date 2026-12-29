import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { HOUSE_SETS, HOUSES } from '../data/houses';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { TranviaRun, type Animal, type TramEvent } from '../tranvia/TranviaRun';
import { TRAM, type AnimalKind } from '../tranvia/tranviaTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { addHouse, queueHouses } from '../world/houses/houseArt';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'gente', 'coche', 'cosas'] as const;
const PIECES = ['calle'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof PIECES)[number]) => `tranvia-${name}`;
const BARRIO = 'caballito';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0x6fe07a];
const SET = HOUSE_SETS[BARRIO];
/** Las casas que se ven pasar: las del barrio, de a una. */
const STREET = SET.homes.flatMap((h, i) => [h, SET.shops[i % SET.shops.length], ...(i % 4 === 1 ? [SET.walls[(i >> 2) % SET.walls.length]] : [])]);

/** Dónde queda la trompa en la pantalla, y las alturas de la calle. */
const NOSE = 215;
const Y = { houses: 151, street: 148, rail: 236, people: 263, wire: 134 };
/** Las medidas del dibujo del tranvía (scripts/tranvia/generar-tranvia.mjs). */
const COCHE = { w: 210, h: 104, rail: 98, nose: 206, door: 136, cab: 178, windows: [24, 51, 78, 105], wheels: [34, 58, 146, 170] };
/** Hasta dónde bajan las cabezas en las ventanas: los hombros quedan tapados. */
const HEAD = 62;
const LOOKS: Record<AnimalKind, readonly [id: string, still: string, away: string]> = { gato: ['gato-naranja', 'quieto', 'caminar'], paloma: ['paloma', 'picotear', 'volar'], dormilon: ['gato-peludo', 'dormir', 'estirarse'] };
const ANIMALS = Object.values(LOOKS).map(([id]) => id);
const COLORS = { green: 'semaforo2', amber: 'semaforo1', red: 'semaforo0' } as const;

const T = {
  title: 'EL TRANVÍA DEL BARRIO',
  how: 'PARÁ JUSTO EN LA MARCA AMARILLA, SIN PASARTE',
  keys: 'FLECHAS: ACELERÁS Y FRENÁS · ESPACIO: LA CAMPANA\nOJO CON EL ROJO, LOS GATOS Y LOS SORETES EN LOS RIELES',
  touch: 'JOYSTICK: ACELERÁS Y FRENÁS · BOTÓN: LA CAMPANA\nOJO CON EL ROJO, LOS GATOS Y LOS SORETES EN LOS RIELES',
  won: '¡LLEGASTE A LA COCHERA!',
  lost: '¡TODOS ABAJO!',
  late: 'SE ACABÓ EL HORARIO',
  hint: 'LA FLECHA CELESTE: HASTA DÓNDE LLEGÁS SI FRENÁS YA',
};

type Img = Phaser.GameObjects.Image;
interface Pet {
  img: Img;
  animal: Animal;
  left: number;
}

/**
 * El especial de Caballito: manejar el tranvía viejo por el barrio, clavándolo
 * en cada parada (suelto, con ?prueba=tranvia, en desarrollo o con ?debug). La
 * mecánica está en src/tranvia; acá sólo se dibuja y suena.
 */
export class TranviaScene extends EspecialScene {
  private run!: TranviaRun;
  private tiles: Img[] = [];
  private coach!: Phaser.GameObjects.Container;
  private body!: Img;
  private me!: Phaser.GameObjects.Sprite;
  private wheels: Img[] = [];
  private heads: Img[] = [];
  private lamps: Img[] = [];
  private pets: Pet[] = [];
  private poops: Img[] = [];
  /** Los que esperan en cada parada, y su flecha. */
  private queues: Img[][] = [];
  private arrows: Img[] = [];
  private reach!: Img;
  private wire!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Graphics;
  private hearts: Img[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private stopText!: Phaser.GameObjects.BitmapText;
  private timeText!: Phaser.GameObjects.BitmapText;
  private hint!: Phaser.GameObjects.BitmapText;
  private aboard = 0;
  private rang = -9;
  private ouch = -9;
  private pushing = 0;

  constructor() {
    super(SCENES.TRANVIA);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/tranvia/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of PIECES) if (!this.textures.exists(art(name))) this.load.image(art(name), url(name));
    queueHouses(this, STREET, false);
    loadAnimalArt(this, ANIMALS);
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    const singles = PIECES.map(art);
    for (const key of singles) this.textures.get(key).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [...SHEETS.map(art), ...singles]) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new TranviaRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { tiles: [], wheels: [], heads: [], lamps: [], pets: [], poops: [], queues: [], arrows: [], hearts: [], aboard: 0, rang: -9, ouch: -9, pushing: 0 });
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#a8d8ec');
    this.createStreet();
    this.createCoach();
    this.createHud();
    this.showIntro({ ...T, y: 82 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  private createStreet(): void {
    const { run } = this;
    // Las casas, una al lado de la otra, desde antes de la salida hasta después de la última parada.
    for (let x = -NOSE - 60, i = 0; x < run.length + GAME_WIDTH; i++) {
      const id = STREET[i % STREET.length];
      addHouse(this, id, false, x, Y.houses);
      x += HOUSES[id].w;
    }
    this.tiles = [0, 1, 2].map(() => fitToTexture(this.add.image(0, Y.street, art('calle'))).setOrigin(0).setDepth(1));
    this.wire = this.add.graphics().setDepth(2).setScrollFactor(0);
    this.wire.lineStyle(1, 0x3a3644, 0.8).lineBetween(-20, Y.wire, GAME_WIDTH + 20, Y.wire);
    for (const l of run.lights) {
      this.thing('senda', l.x + 26, Y.street + 60, 2);
      this.lamps.push(this.thing('semaforo2', l.x + 12, Y.people - 2, 42).setOrigin(0.5, 1));
    }
    for (const s of run.soretes) this.poops.push(this.thing('sorete', s.x, Y.rail - 9, 4));
    for (const s of run.stops) {
      this.thing('marca', s.x, Y.rail - 6, 3);
      this.thing('parada', s.x - 122, Y.people + 3, 40).setOrigin(0.5, 1);
      const n = 2 + (s.id % 2);
      this.queues.push(Array.from({ length: n }, (_, i) => fitToTexture(this.add.image(s.x - 94 + i * 21, Y.people + (i % 2) * 3, art('gente'), `p${(s.id * 2 + i) % 6}a`)).setOrigin(0.5, 1).setDepth(41 + (i % 2) * 0.1)));
      this.arrows.push(this.thing('flecha', s.x, 172, 12));
    }
    for (const animal of run.animals) {
      const a = ANIMAL_ART[LOOKS[animal.kind][0]];
      this.pets.push({ animal, left: -1, img: this.add.image(animal.x, Y.rail + 2, a.key).setOrigin(a.anchor.x / a.canvas.w, a.anchor.y / a.canvas.h).setScale(1.7 / ANIMAL_PPU).setDepth(5).setFlipX(animal.id % 2 === 1) });
    }
    this.reach = this.thing('punto', 0, Y.rail + 6, 6).setAlpha(0.9);
  }

  private createCoach(): void {
    const at = (frame: string, x: number, y: number) => fitToTexture(this.add.image(x - COCHE.nose, y - COCHE.rail, art('coche'), frame));
    const whole = (frame: string) => at(frame, COCHE.w / 2, COCHE.h / 2);
    this.wheels = COCHE.wheels.map((x) => at('rueda', x, 90));
    this.heads = COCHE.windows.map((x) => fitToTexture(this.add.image(x - COCHE.nose, HEAD - COCHE.rail, art('gente'), 'c0a')).setOrigin(0.46, 1).setVisible(false));
    this.me = standUp(this.add.sprite(COCHE.cab - COCHE.nose, 72 - COCHE.rail, art('yo'), 'base0'), { x: 0.5, y: 1 });
    this.me.setPosition(COCHE.cab - COCHE.nose, 72 - COCHE.rail);
    this.body = whole('cerrado');
    const pole = at('trole', 64, 14).setFlip(true, true);
    this.coach = this.add.container(0, Y.rail, [whole('adentro'), ...this.heads, this.me, pole, ...this.wheels, this.body]).setDepth(20);
  }

  private createHud(): void {
    this.hud = this.add.graphics().setDepth(DEPTH.overlay - 1).setScrollFactor(0);
    const fixed = (o: Img) => o.setScrollFactor(0);
    fixed(fitToTexture(this.add.image(16, 15, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay));
    this.coinText = addText(this, 27, 15, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.hearts = Array.from({ length: TRAM.lives }, (_, i) => fixed(this.thing('corazon', 68 + i * 17, 15, DEPTH.overlay)));
    this.stopText = addText(this, 182, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.timeText = addText(this, 262, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.hint = addText(this, GAME_WIDTH / 2, 40, '', { ...HUD, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    this.pushing = this.controls.moveX;
    for (const e of this.run.step(dt, { x: this.controls.moveX, bell: press })) this.react(e);
  }

  private react(e: TramEvent): void {
    const { run } = this;
    const nose = run.x;
    switch (e.type) {
      case 'bell': {
        this.rang = this.clock;
        audio.play('tramBell');
        const ding = this.thing('tilin', nose + 12, Y.rail - 62, 46);
        this.tweens.add({ targets: ding, x: ding.x + 26, alpha: 0, duration: 380, onComplete: () => ding.destroy() });
        break;
      }
      case 'away': {
        const { kind, x } = run.animals[e.id];
        audio.play(kind === 'paloma' ? 'flap' : 'meow');
        this.float(x, Y.rail - 26, '¡PERDÓN!', 0xffffff);
        break;
      }
      case 'stir':
        audio.play('meow');
        this.float(run.animals[e.id].x, Y.rail - 26, '¿MRRR?', 0xffe08a);
        break;
      case 'slip':
        audio.play('splat');
        this.poops[e.id].setFrame('salpicon', true, true).setY(Y.rail);
        this.float(nose, Y.rail - 92, '¡PATINA EL FRENO!', 0xffb08a);
        break;
      case 'jolt':
      case 'red':
        this.ouch = this.clock;
        audio.play(e.type === 'red' ? 'whistle' : 'scared');
        audio.play('lifeLost');
        this.cameras.main.shake(260, 0.008);
        this.shout(e.type === 'red' ? '¡ESTABA EN ROJO!' : '¡FRENADÓN!', 0xff8a6a);
        break;
      case 'open': {
        audio.play(e.fine ? 'missionDone' : 'select');
        this.arrows[e.id].setVisible(false);
        this.shout(e.fine ? '¡CLAVADO!' : '¡CERQUITA!', e.fine ? 0x6fe07a : 0xffd23f);
        this.float(nose, Y.rail - 92, `+${e.coins}`, 0xffe14d);
        this.queues[e.id].forEach((p, i) => {
          this.tweens.add({ targets: p, x: nose - COCHE.nose + COCHE.door, y: Y.rail + 2, delay: 200 + i * 260, duration: 420 });
          this.tweens.add({ targets: p, alpha: 0, delay: 560 + i * 260, duration: 160, onComplete: () => this.sit(p) });
        });
        break;
      }
      case 'close':
        audio.play('land');
        break;
      case 'missed':
        this.ouch = this.clock;
        audio.play('lifeLost');
        this.arrows[e.id].setVisible(false);
        this.shout('¡TE PASASTE!', 0xff8a6a);
        this.queues[e.id].forEach((p) => p.setFrame(p.frame.name.replace('a', 'b'), true, true));
        this.float(run.stops[e.id].x - 70, Y.people - 66, '¡EPA, ESPERÁ!', 0xffffff);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
      case 'late':
        break;
    }
  }

  /** El que subió se asoma por una ventana. */
  private sit(p: Img): void {
    p.setVisible(false);
    const seat = this.heads[this.aboard++ % this.heads.length];
    seat.setFrame(`c${p.frame.name[1]}a`, true, true).setVisible(true);
  }

  private float(x: number, y: number, text: string, color: number): void {
    const t = addText(this, Phaser.Math.Clamp(x, 66, GAME_WIDTH - 66), y, text, { ...HUD, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 10, duration: 900, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 650, duration: 250 });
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
    this.time.delayedCall(1700, () => {
      const detail = run.why === 'late' ? T.late : `PARADAS CLAVADAS: ${run.fine} · TIEMPO: ${Math.round(run.time)} S`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail: detail, y: 100 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    const scroll = run.x - NOSE;
    this.cameras.main.scrollX = scroll;
    const first = Math.floor(scroll / GAME_WIDTH) - (scroll < 0 ? 1 : 0);
    this.tiles.forEach((t, i) => t.setX((first + i) * GAME_WIDTH));
    run.lights.forEach((l, i) => this.lamps[i].setFrame(COLORS[run.color(l)], false, false));
    this.drawCoach(dt);
    this.drawPets(dt);
    this.arrows.forEach((a, i) => a.setY(172 + 4 * Math.sin(this.clock * 6 + i)));
    this.queues.forEach((q, i) => {
      if (run.stops[i].state !== 'wait' || Math.abs(run.stops[i].x - run.x) > 300) return;
      // Lo ven venir y le hacen señas.
      q.forEach((p, k) => p.setFrame(`${p.frame.name.slice(0, 2)}${Math.sin(this.clock * 5 + k * 2) > 0.2 ? 'b' : 'a'}`, true, true));
    });
    this.drawHud();
  }

  private drawCoach(dt: number): void {
    const { run, me } = this;
    this.wheels.forEach((w) => (w.angle += ((run.v * dt) / 8.6) * (180 / Math.PI)));
    const shake = run.v > 4 ? 0.5 * Math.sin(run.x * 0.16) : 0;
    this.coach.setPosition(run.x, Y.rail + shake).setAngle(run.phase === 'jolt' ? 0.9 * Math.max(0, run.wait / TRAM.jolt) : 0);
    const body = run.phase === 'board' || run.phase === 'won' ? 'abierto' : 'cerrado';
    if (this.body.frame.name !== body) this.body.setFrame(body, false, false);
    const scared = this.clock - this.ouch < 1;
    this.heads.forEach((h, i) => h.setFrame(`${h.frame.name.slice(0, 2)}${scared ? 'b' : 'a'}`, true, true).setY(HEAD - COCHE.rail - (scared ? 2 : 0) + (run.v > 4 ? 0.6 * Math.sin(this.clock * 9 + i * 2) : 0)));
    let frame = `base${Math.floor(this.clock * 2.4) % 2}`;
    if (this.state === 'end') frame = run.phase === 'won' ? `gana${Math.floor(this.clock * 5) % 2}` : 'triste';
    else if (scared) frame = 'uy';
    else if (this.clock - this.rang < 0.3) frame = 'campana';
    else if (this.pushing < -0.25 && run.v > 0) frame = 'frena';
    else if (this.pushing > 0.25) frame = 'acelera';
    if (me.frame.name !== frame) me.setFrame(frame, false, false);
  }

  private drawPets(dt: number): void {
    for (const p of this.pets) {
      const [id, still, away] = LOOKS[p.animal.kind];
      const { anims } = ANIMAL_ART[id];
      if (p.animal.gone && p.left < 0) p.left = 0;
      const anim = anims[p.left >= 0 ? away : p.animal.kind === 'dormilon' && p.animal.rings < 2 ? 'despertar' : still];
      p.img.setFrame(anim.frames[Math.floor(this.clock * anim.fps) % anim.frames.length]);
      if (p.left < 0) continue;
      // Se va para la vereda de las casas; la paloma, volando.
      p.left += dt;
      p.img.x += dt * 26;
      p.img.y -= dt * (p.animal.kind === 'paloma' ? 120 : 62);
      p.img.setFlipX(false).setAlpha(Math.max(0, 1.6 - p.left)).setDepth(2.5);
    }
  }

  private drawHud(): void {
    const { run, hud } = this;
    this.coinText.setText(String(run.coins));
    this.hearts.forEach((h, i) => (i < run.lives ? h.clearTint().setAlpha(1) : h.setTintFill(0x4a3657).setAlpha(0.8)));
    const stop = run.next;
    this.stopText.setText(`PARADA ${stop ? stop.id + 1 : run.stops.length}/${run.stops.length}`);
    const left = Math.ceil(run.left);
    this.timeText.setText(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`).setTint(left < 20 ? 0xff8a6a : 0xffffff);
    const riding = this.state === 'ride' && run.phase === 'run';
    // Hasta dónde llega si frena ahora.
    const reach = (run.v * run.v) / (2 * run.braking);
    this.reach.setVisible(riding && run.v > 12).setX(run.x + reach);
    const hint = riding && run.x < run.stops[0].x - 20;
    this.hint.setVisible(hint).setText(T.hint);
    hud.clear().fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 48, 22, 5).fillRoundedRect(56, 4, 76, 22, 5).fillRoundedRect(136, 4, 92, 22, 5).fillRoundedRect(232, 4, 60, 22, 5).fillRoundedRect(296, 4, 146, 22, 5);
    if (hint) hud.fillRoundedRect((GAME_WIDTH - this.hint.width) / 2 - 8, 31, this.hint.width + 16, 18, 5);
    // El recorrido, con las paradas y los semáforos.
    const [x0, x1] = [306, 432];
    const px = (x: number) => x0 + (x1 - x0) * Math.min(1, x / run.length);
    hud.fillStyle(0x5a4a6a, 1).fillRoundedRect(x0, 13.5, x1 - x0, 3, 1.5).fillStyle(0xffd23f, 1).fillRoundedRect(x0, 13.5, Math.max(3, px(run.x) - x0), 3, 1.5);
    for (const s of run.stops) hud.fillStyle({ wait: 0xffffff, fine: 0x6fe07a, ok: 0xffd23f, missed: 0xff5a4a }[s.state], 1).fillCircle(px(s.x), 15, 3);
    hud.fillStyle(0xe8432f, 1).fillRoundedRect(px(run.x) - 5, 8, 10, 7, 2).fillStyle(0xfff3d4, 1).fillRect(px(run.x) - 3.4, 9.4, 6.8, 2.4);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): TranviaRun {
    return this.run;
  }
}
