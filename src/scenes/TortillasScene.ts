import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import { localPeople, type ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { LOCAL_WALKERS } from '../data/people';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { lookOf, TortillasRun, type Passenger, type Plate, type TortillasEvent } from '../tortillas/TortillasRun';
import { PEOPLE, TORTILLAS } from '../tortillas/tortillasTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'masas', 'cosas'] as const;
const PIECES = ['fondo', 'tren', 'puesto'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof PIECES)[number]) => `tortillas-${name}`;
const BARRIO = 'constitucion';
const GROUPS: ArtGroup[] = ['people', 'level', ...localPeople(BARRIO)];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0xb07ae0];
/** Los que viajan: los del barrio, y otros de paso. */
const CROWD = [...LOCAL_WALKERS[BARRIO], 'tourist', 'lady', 'walker'];
const { trains, burnt, perfect } = TORTILLAS;

/** El lugar `i` de la parrilla. */
const spotX = (i: number) => 64 + 46 * i;
const GRILL = 204;
/** El relojito de cada tortilla, atrás de ella: abajo lo taparía el joystick. */
const DIAL = { y: 183, w: 36, h: 7 };
const TRAY = { x: 288, y: 199 };
const FEET = 254;
/** Dónde espera cada uno, y la altura de su pedido. */
const placeX = (i: number) => 334 + 47 * i;
const BUBBLE = 170;
const TRAIN = { x: 236, y: 104, gone: 270 };
const DOOR = { x: 498, y: 208 };

const T = {
  title: 'TORTILLAS A LA PARRILLA',
  how: 'DALES DE COMER ANTES DE QUE SE LES VAYA EL TREN',
  keys: 'IZQUIERDA Y DERECHA: LUGAR · ESPACIO: PONÉS, DAS VUELTA Y SERVÍS\n(CON LA AGUJA EN LO VERDE) · ARRIBA: QUESO, YA DADA VUELTA',
  touch: 'JOYSTICK: ELEGÍS LUGAR, Y PARA ARRIBA PONÉS QUESO (YA DADA VUELTA)\nBOTÓN: PONÉS, DAS VUELTA Y SERVÍS, CON LA AGUJA EN LO VERDE',
  won: '¡TODOS VIAJAN CON LA PANZA LLENA!',
  lost: 'SE FUERON SIN COMER',
};

type Img = Phaser.GameObjects.Image;
type Sprite = Phaser.GameObjects.Sprite;
interface Guest {
  who: Passenger;
  sprite: Sprite;
  bubble: Img;
  icons: Img[];
  shown: string;
}

/**
 * El especial de Constitución: atender el puesto de tortillas de la estación
 * (suelto, con ?prueba=tortillas, en desarrollo o con ?debug). La mecánica está
 * en src/tortillas; acá sólo se dibuja y suena.
 */
export class TortillasScene extends EspecialScene {
  private run!: TortillasRun;
  private me!: Sprite;
  private train!: Img;
  private pointer!: Img;
  private dough: Img[] = [];
  private dials!: Phaser.GameObjects.Graphics;
  private bars!: Phaser.GameObjects.Graphics;
  private trayIcons: Img[] = [];
  private guests = new Map<number, Guest>();
  private hearts: Img[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private trainText!: Phaser.GameObjects.BitmapText;
  private leftText!: Phaser.GameObjects.BitmapText;
  private hint!: Phaser.GameObjects.BitmapText;
  private arrivals = 0;
  private smokeIn = 0;
  /** Lo que le queda a la pose de recién. */
  private pose = { name: 'base', left: 0 };

  constructor() {
    super(SCENES.TORTILLAS);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/tortillas/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of PIECES) if (!this.textures.exists(art(name))) this.load.image(art(name), url(name));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const name of PIECES) this.textures.get(art(name)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const name of [...SHEETS, ...PIECES]) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    Object.assign(this, { dough: [], trayIcons: [], guests: new Map(), hearts: [], arrivals: Math.floor(Math.random() * CROWD.length), smokeIn: 0, pose: { name: 'base', left: 0 } });
    this.run = new TortillasRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#eec994');
    this.createStation();
    this.createHud();
    this.showIntro({ ...T, y: 100 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  private masa(frame: string, x: number, y: number, depth: number): Img {
    return fitToTexture(this.add.image(x, y, art('masas'), frame)).setDepth(depth);
  }

  private createStation(): void {
    fitToTexture(this.add.image(0, 0, art('fondo'))).setOrigin(0);
    this.train = fitToTexture(this.add.image(TRAIN.x, TRAIN.y, art('tren'))).setOrigin(0).setDepth(1);
    this.me = standUp(this.add.sprite(spotX(2), 207, art('yo'), 'base'), { x: 0.5, y: 1 }, 1.35).setDepth(4);
    fitToTexture(this.add.image(36, 186, art('puesto'))).setOrigin(0).setDepth(6);
    this.thing('bandeja', TRAY.x, TRAY.y, 7);
    this.dough = TORTILLAS.heat.map((_, i) => this.masa('cruda', spotX(i), GRILL, 8).setVisible(false));
    this.dials = this.add.graphics().setDepth(9);
    this.pointer = this.thing('flecha', spotX(2), GRILL + 18, 10).setFlipY(true);
    this.bars = this.add.graphics().setDepth(14);
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 52, 22, 5).fillRoundedRect(60, 4, 62, 22, 5).fillRoundedRect(126, 4, 74, 22, 5).fillRoundedRect(204, 4, 88, 22, 5);
    fitToTexture(this.add.image(16, 15, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 15, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.hearts = Array.from({ length: TORTILLAS.lives }, (_, i) => this.thing('corazon', 73 + i * 18, 15, DEPTH.overlay));
    this.trainText = addText(this, 163, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.leftText = addText(this, 248, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.hint = addText(this, spotX(2), 262, '', { ...HUD, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    const { moveX, moveY } = this.controls;
    // Con el joystick, para un costado o para arriba, lo que gane: así no se pone queso sin querer.
    const up = moveY < -0.55 && -moveY > Math.abs(moveX) * 1.2;
    const x = Math.abs(moveX) > 0.35 && !up ? Math.sign(moveX) : 0;
    for (const e of this.run.step(dt, { x, act: press, up })) this.react(e);
  }

  private react(e: TortillasEvent): void {
    switch (e.type) {
      case 'move':
        audio.play('click');
        this.strike(this.controls.moveX < 0 ? 'izq' : 'der', 0.14);
        break;
      case 'nope':
        audio.play('drumOff');
        break;
      case 'full':
        audio.play('drumOff');
        this.float(TRAY.x, 170, 'BANDEJA LLENA', 0xff8a6a);
        break;
      case 'put':
        audio.play('splat');
        this.strike('pone', 0.25);
        this.puff(spotX(e.spot), GRILL - 6, 0xffffff, 0.5);
        break;
      case 'flip':
        audio.play('flap');
        this.strike('vuelta', 0.3);
        this.hop(e.spot);
        if (e.perfect) this.float(spotX(e.spot), GRILL - 64, '¡A PUNTO!', 0x6fe07a);
        break;
      case 'cheese':
        audio.play('select');
        this.strike('pone', 0.25);
        this.float(spotX(e.spot), GRILL - 64, '¡QUESO!', 0xffe14d);
        break;
      case 'burn':
        audio.play('warning');
        this.strike('uy', 0.8);
        for (let i = 0; i < 4; i++) this.puff(spotX(e.spot) + (i - 1.5) * 7, GRILL - 6, 0x4a4048, 0.9);
        this.float(spotX(e.spot), GRILL - 64, '¡SE QUEMÓ!', 0xff8a6a);
        break;
      case 'break': {
        audio.play('plate');
        this.strike('uy', 0.8);
        const bits = this.masa('rota', spotX(e.spot), GRILL, 8);
        this.tweens.add({ targets: bits, alpha: 0, y: GRILL + 5, delay: 500, duration: 350, onComplete: () => bits.destroy() });
        this.float(spotX(e.spot), GRILL - 64, '¡LE FALTABA!', 0xff8a6a);
        break;
      }
      case 'toss': {
        audio.play('sweep');
        const img = this.masa('quemada', spotX(e.spot), GRILL, 12);
        this.tweens.add({ targets: img, x: -30, y: 120, angle: -400, duration: 520, onComplete: () => img.destroy() });
        break;
      }
      case 'take':
        this.strike('sirve', 0.3);
        audio.play('land');
        this.fly(e.plate, spotX(e.spot), GRILL, e.to);
        if (e.plate.perfect) this.float(spotX(e.spot), GRILL - 64, '¡PERFECTA!', 0x6fe07a);
        break;
      case 'pass':
        this.fly(e.plate, TRAY.x, TRAY.y - 6, e.to);
        break;
      case 'come':
        this.welcome(e.who);
        break;
      case 'done':
        this.goodbye(e.who, e.happy);
        break;
      case 'miss':
        this.goodbye(e.who, null);
        break;
      case 'leave':
        audio.play('whistle');
        this.shout('¡SE VA EL TREN!', 0x6fe07a);
        this.tweens.add({ targets: this.train, x: TRAIN.x + TRAIN.gone, duration: 1400, delay: 300, ease: 'Quad.in', onComplete: () => this.nextTrain() });
        break;
      case 'arrive':
        audio.play('horn');
        this.shout(this.run.train + 1 === trains.length ? '¡ÚLTIMO TREN!' : `TREN ${this.run.train + 1}: ¡AHORA CON QUESO!`, 0xffd23f);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private strike(name: string, left: number): void {
    this.pose = { name, left };
  }

  private nextTrain(): void {
    this.tweens.add({ targets: this.train, x: TRAIN.x, duration: 1400, ease: 'Quad.out' });
  }

  /** El saltito de la vuelta. */
  private hop(spot: number): void {
    const img = this.dough[spot];
    this.tweens.killTweensOf(img);
    const size = img.scaleX;
    img.setPosition(spotX(spot), GRILL);
    this.tweens.add({ targets: img, y: GRILL - 22, duration: 130, ease: 'Quad.out', yoyo: true, onComplete: () => img.setPosition(spotX(spot), GRILL) });
    this.tweens.add({ targets: img, scaleY: { from: -size, to: size }, duration: 260 });
  }

  private puff(x: number, y: number, tint: number, alpha: number): void {
    const img = this.thing('humo', x, y, 11).setTint(tint).setAlpha(alpha);
    const size = img.scale;
    this.tweens.add({ targets: img, y: y - 34, x: x + 6, alpha: 0, scale: { from: size * 0.5, to: size * 1.3 }, duration: 900, onComplete: () => img.destroy() });
  }

  /** Una tortilla que va por el aire a quien la pidió, o a la bandeja. */
  private fly(plate: Plate, x: number, y: number, to: Passenger | null): void {
    const guest = to && this.guests.get(to.id);
    const target = guest ? { x: placeX(to.place) - 14, y: FEET - 34 } : { x: TRAY.x, y: TRAY.y - 6 };
    const img = this.masa(plate.cheese ? 'icoQueso' : 'ico', x, y, 13);
    this.tweens.add({ targets: img, x: target.x, duration: 330, ease: 'Sine.inOut', onComplete: () => img.destroy() });
    this.tweens.add({ targets: img, y: Math.min(y, target.y) - 34, duration: 165, ease: 'Quad.out' });
    this.tweens.add({ targets: img, y: target.y, delay: 165, duration: 165, ease: 'Quad.in' });
  }

  private welcome(who: Passenger): void {
    const key = TEX.npc(CROWD[this.arrivals++ % CROWD.length]);
    const sprite = standUp(this.add.sprite(DOOR.x, DOOR.y, key, 'walk0'), { x: 0.5, y: 1 }, 1.22).setDepth(3).setFlipX(true);
    const x = placeX(who.place);
    const bubble = this.thing('globo', x, BUBBLE, 12).setVisible(false);
    const guest: Guest = { who, sprite, bubble, icons: [], shown: '' };
    this.guests.set(who.id, guest);
    this.stroll(guest, x, FEET, 620, () => bubble.setVisible(true));
    audio.play('rustle');
  }

  private stroll(guest: Guest, x: number, y: number, duration: number, then: () => void): void {
    const { sprite } = guest;
    const frames = ['walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'walk7'].filter((f) => sprite.texture.has(f));
    sprite.setFlipX(x < sprite.x);
    this.tweens.add({
      targets: sprite, x, y, duration,
      onUpdate: () => sprite.setDepth(sprite.y > 240 ? 11 : 3).setFrame(frames[Math.floor(this.clock * 11) % frames.length], false, false),
      onComplete: then,
    });
  }

  /** Se va al tren: contento, conforme o (null) sin comer. */
  private goodbye(who: Passenger, happy: boolean | null): void {
    const guest = this.guests.get(who.id);
    if (!guest) return;
    this.guests.delete(who.id);
    const x = placeX(who.place);
    [guest.bubble, ...guest.icons].forEach((o) => o.destroy());
    this.tweens.killTweensOf(guest.sprite);
    if (happy === null) {
      audio.play('lifeLost');
      this.cameras.main.shake(140, 0.004);
      this.strike('uy', 0.9);
      this.float(x, BUBBLE, '¡SE CANSÓ DE ESPERAR!', 0xff8a6a);
    } else {
      this.time.delayedCall(300, () => audio.play('coin'));
      this.float(x, BUBBLE, happy ? '¡QUÉ RICA! +2' : '¡GRACIAS! +1', 0x6fe07a);
      for (let i = 0; i < (happy ? 7 : 3); i++) {
        const bit = this.thing(happy ? 'corazon' : 'chispa', x, FEET - 60, 13).setScale(0.1);
        this.tweens.add({ targets: bit, x: x + (i - 3) * 9, y: FEET - 92 - (i % 3) * 8, alpha: 0, delay: 280, duration: 700, onComplete: () => bit.destroy() });
      }
    }
    this.time.delayedCall(happy === null ? 60 : 520, () => this.stroll(guest, DOOR.x, happy === null ? FEET : DOOR.y + 20, 760, () => guest.sprite.destroy()));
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
      this.tweens.add({ targets: this.train, x: TRAIN.x + TRAIN.gone, duration: 1500, delay: 1400, ease: 'Quad.in' });
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(CONFETTI[i % CONFETTI.length]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 290, angle: 500, delay: Math.random() * 500, duration: 1300 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    }
    this.time.delayedCall(1700, () => {
      const spoiled = run.spoiled === 0 ? 'NO SE ARRUINÓ NINGUNA' : run.spoiled === 1 ? 'SE ARRUINÓ 1' : `SE ARRUINARON ${run.spoiled}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail: `COMIERON ${run.served} DE ${PEOPLE} · ${spoiled}`, y: 100 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    this.drawGrill(dt);
    this.drawGuests();
    this.drawMe(dt);
    this.drawHud();
  }

  private drawGrill(dt: number): void {
    const { run } = this;
    const g = this.dials.clear();
    this.smokeIn -= dt;
    const smoke = this.smokeIn <= 0;
    if (smoke) this.smokeIn = 0.34;
    run.spots.forEach((t, i) => {
      const img = this.dough[i].setVisible(!!t);
      const [x, on] = [spotX(i) - DIAL.w / 2, i === run.at];
      g.fillStyle(0x2a1a20, t || on ? 0.9 : 0.4).fillRoundedRect(x - 2, DIAL.y - 2, DIAL.w + 4, DIAL.h + 4, 3);
      if (on) g.lineStyle(1.2, 0xffd23f).strokeRoundedRect(x - 2, DIAL.y - 2, DIAL.w + 4, DIAL.h + 4, 3);
      if (!t) return;
      const look = lookOf(t);
      const frame = look === 'quemada' ? 'quemada' : t.side === 0 ? 'cruda' : t.cheese ? 'queso' : 'dorada';
      if (img.frame.name !== frame) img.setFrame(frame);
      // Crudo, a punto (lo verde), pasado y quemado.
      const at = (v: number) => (DIAL.w * Math.min(v, burnt)) / burnt;
      g.fillStyle(0xf3e2b8).fillRect(x, DIAL.y, at(1), DIAL.h);
      g.fillStyle(0x4fd06a).fillRect(x + at(1), DIAL.y, at(perfect) - at(1), DIAL.h);
      g.fillStyle(0xff9a3a).fillRect(x + at(perfect), DIAL.y, DIAL.w - at(perfect), DIAL.h);
      g.fillStyle(0x24181c).fillRect(x + at(t.done) - 1.5, DIAL.y - 3, 3, DIAL.h + 6).fillStyle(0xffffff).fillRect(x + at(t.done) - 0.7, DIAL.y - 2, 1.4, DIAL.h + 4);
      if (smoke && look !== 'cruda') this.puff(spotX(i) + 4, GRILL - 6, look === 'lista' ? 0xffffff : 0x6a6068, look === 'lista' ? 0.35 : 0.7);
    });
    this.pointer.setPosition(spotX(run.at), GRILL + 18 + 1.6 * Math.sin(this.clock * 6)).setVisible(this.state === 'ride' || this.state === 'intro');
    const tray = run.tray.map((p) => (p.cheese ? 'icoQueso' : 'ico'));
    if (tray.join() === this.trayIcons.map((i) => i.frame.name).join()) return;
    this.trayIcons.forEach((i) => i.destroy());
    this.trayIcons = tray.map((frame, i) => this.masa(frame, TRAY.x + (i - 1) * 9, TRAY.y - 4 - (i % 2) * 2, 8));
  }

  private drawGuests(): void {
    const g = this.bars.clear();
    for (const guest of this.guests.values()) {
      const { who, sprite, bubble } = guest;
      const x = placeX(who.place);
      if (!bubble.visible) continue;
      const k = who.left / who.patience;
      const hurry = k < 0.3;
      const frame = hurry && sprite.texture.has('queja') ? 'queja' : sprite.texture.has('quieto') ? 'quieto' : 'walk0';
      if (sprite.frame.name !== frame) sprite.setFrame(frame, false, false);
      const y = BUBBLE + (hurry ? 1.2 * Math.sin(this.clock * 22) : 0);
      bubble.setY(y);
      if (guest.shown !== who.order.join()) {
        guest.shown = who.order.join();
        guest.icons.forEach((i) => i.destroy());
        guest.icons = who.order.map((cheese, i) => this.masa(cheese ? 'icoQueso' : 'ico', x + (i - (who.order.length - 1) / 2) * 19, y - 5, 13));
      }
      guest.icons.forEach((i) => i.setY(y - 5));
      g.fillStyle(0x2a1a20, 0.85).fillRoundedRect(x - 20, y + 5, 40, 5, 2);
      g.fillStyle(k > 0.55 ? 0x4fd06a : k > 0.3 ? 0xffb03a : 0xff4a3a).fillRect(x - 19, y + 6, 38 * Math.max(0, k), 3);
    }
  }

  private drawMe(dt: number): void {
    const { run, pose } = this;
    pose.left = Math.max(0, pose.left - dt);
    let frame = pose.left > 0 ? pose.name : 'base';
    if (this.state === 'end') frame = run.phase === 'won' ? `gana${Math.floor(this.clock * 5) % 2}` : this.clock < 1 ? 'uy' : 'triste';
    if (this.me.frame.name !== frame) this.me.setFrame(frame, false, false);
    this.me.x += (spotX(run.at) - 8 - this.me.x) * Math.min(1, dt * 18);
  }

  private drawHud(): void {
    const { run } = this;
    this.coinText.setText(String(run.coins));
    this.trainText.setText(`TREN ${run.train + 1}/${trains.length}`);
    this.leftText.setText(run.remaining === 0 ? '¡LISTO!' : run.remaining === 1 ? 'FALTA 1' : `FALTAN ${run.remaining}`);
    this.hearts.forEach((h, i) => (i < run.lives ? h.clearTint().setAlpha(1) : h.setTintFill(0x4a3657).setAlpha(0.8)));
    this.hint.setVisible(this.state === 'ride').setText(this.words());
  }

  /** Lo que conviene hacer ahora, en pocas palabras. */
  private words(): string {
    const { run } = this;
    const t = run.spots[run.at];
    const missing = run.people.some((p) => p.order.includes(true)) && !run.spots.some((s) => s?.cheese);
    if (!t) return run.spots.every((s) => !s) && run.people.length ? 'PONÉ UNA A LA PARRILLA' : '';
    const look = lookOf(t);
    if (look === 'quemada') return 'QUEMADA: ¡TIRALA!';
    if (look !== 'cruda') return t.side === 0 ? '¡DALA VUELTA!' : '¡SACALA!';
    if (t.side === 1 && !t.cheese && missing) return 'ARRIBA: LE PONÉS QUESO';
    return run.sold < 2 ? 'ESPERÁ LO VERDE' : '';
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): TortillasRun {
    return this.run;
  }
}
