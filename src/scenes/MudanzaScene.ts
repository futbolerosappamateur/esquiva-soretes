import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { isFragile, MudanzaRun, shapeOf, sizeOf, type MudanzaEvent, type Thing } from '../mudanza/MudanzaRun';
import { MUDANZA, type ThingKind } from '../mudanza/mudanzaTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'jefe', 'muebles', 'cosas'] as const;
const PIECES = ['fondo', 'flete'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof PIECES)[number]) => `mudanza-${name}`;
const BARRIO = 'san-cristobal';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0xb07ae0];
const { tile, corner, rows, cols } = MUDANZA;
/** Dónde está la esquina de la caja adentro del dibujo del flete. */
const INSIDE = { x: 10, y: 8 };
/** La viga de donde cuelga todo, y el piso donde cae lo que no entró. */
const BEAM = 40;
const FLOOR = 262;
/** Lo que se corre el flete para desaparecer. */
const GONE = 390;
/** El cuadrito de lo que viene después. */
const NEXT = { x: 416, y: 62, w: 112, h: 66 };

const T = {
  title: 'LA MUDANZA DE LA MILONGA',
  how: 'ACOMODÁ LOS MUEBLES EN EL FLETE PARA QUE ENTRE TODO',
  keys: 'IZQUIERDA Y DERECHA: MOVÉS · ESPACIO: GIRÁS · ABAJO: SOLTÁS\n¡NO APOYES NADA ARRIBA DE LO FRÁGIL (!)!',
  touch: 'JOYSTICK: MOVÉS, Y PARA ABAJO SOLTÁS · BOTÓN: GIRÁS\n¡NO APOYES NADA ARRIBA DE LO FRÁGIL (!)!',
  won: '¡LLEGÓ TODA LA MILONGA!',
  lost: 'SE ROMPIÓ MEDIA MILONGA',
};

type Img = Phaser.GameObjects.Image;
type Sprite = Phaser.GameObjects.Sprite;

/**
 * El especial de San Cristóbal: cargar el flete de la milonga (suelto, con
 * ?prueba=mudanza, en desarrollo o con ?debug). La mecánica está en
 * src/mudanza; acá sólo se dibuja y suena.
 */
export class MudanzaScene extends EspecialScene {
  private run!: MudanzaRun;
  private me!: Sprite;
  private boss!: Sprite;
  /** El flete con lo cargado: se va y vuelve todo junto. */
  private truck!: Phaser.GameObjects.Container;
  private loads = new Map<number, Img>();
  private hanging: { id: number; img: Img; x: number; angle: number; turns: number } | null = null;
  private trolley!: Img;
  private hook!: Img;
  private rope!: Phaser.GameObjects.Graphics;
  private ghost!: Phaser.GameObjects.Graphics;
  private hearts: Img[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private tripText!: Phaser.GameObjects.BitmapText;
  private leftText!: Phaser.GameObjects.BitmapText;
  private hint!: Phaser.GameObjects.BitmapText;
  private nextImages: Img[] = [];
  private nextKey = '';
  /** Lo que le queda a la cara de susto o de alivio. */
  private mood = { name: 'suelta' as 'suelta' | 'uy', left: 0 };
  private side = 0;

  constructor() {
    super(SCENES.MUDANZA);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/mudanza/${name}@${scale}.${ext}`;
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
    Object.assign(this, { loads: new Map(), hanging: null, hearts: [], nextImages: [], nextKey: '', mood: { name: 'suelta', left: 0 }, side: 0 });
    this.run = new MudanzaRun(Math.floor(Math.random() * 1e6));
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#2c2a66');
    this.createStreet();
    this.createHud();
    this.showIntro({ ...T, y: 116 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  private furniture(kind: ThingKind, broken = false): Img {
    return fitToTexture(this.add.image(0, 0, art('muebles'), broken ? `${kind}Roto` : kind));
  }

  private createStreet(): void {
    fitToTexture(this.add.image(0, 0, art('fondo'))).setOrigin(0);
    this.truck = this.add.container(corner.x, corner.y, [fitToTexture(this.add.image(-INSIDE.x, -INSIDE.y, art('flete'))).setOrigin(0)]).setDepth(5);
    this.ghost = this.add.graphics().setDepth(6);
    this.rope = this.add.graphics().setDepth(7);
    this.hook = this.thing('gancho', 0, 0, 8);
    this.trolley = this.thing('carro', corner.x + (cols * tile) / 2, BEAM - 5, 9);
    this.boss = standUp(this.add.sprite(50, 256, art('jefe'), 'espera0'), { x: 0.5, y: 1 }).setDepth(11);
    this.me = standUp(this.add.sprite(102, FLOOR, art('yo'), 'base'), { x: 0.5, y: 1 }).setDepth(12);
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 52, 22, 5).fillRoundedRect(60, 4, 62, 22, 5).fillRoundedRect(126, 4, 74, 22, 5).fillRoundedRect(204, 4, 74, 22, 5);
    g.fillRoundedRect(NEXT.x - NEXT.w / 2, NEXT.y - NEXT.h / 2, NEXT.w, NEXT.h, 6);
    fitToTexture(this.add.image(16, 15, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 15, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.hearts = Array.from({ length: MUDANZA.lives }, (_, i) => this.thing('corazon', 73 + i * 18, 15, DEPTH.overlay));
    this.tripText = addText(this, 163, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.leftText = addText(this, 241, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    addText(this, NEXT.x, NEXT.y - NEXT.h / 2 + 8, 'DESPUÉS VIENE', { ...HUD, origin: 0.5, color: 0xffd23f });
    this.hint = addText(this, corner.x + (cols * tile) / 2, FLOOR - 1, '', { ...HUD, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    const { moveX, moveY } = this.controls;
    // Con el joystick, para un costado o para abajo, lo que gane: así no se suelta nada sin querer.
    const down = moveY > 0.55 && moveY > Math.abs(moveX) * 1.2;
    const x = Math.abs(moveX) > 0.35 && !down ? Math.sign(moveX) : 0;
    for (const e of this.run.step(dt, { x, down, turn: press })) this.react(e);
  }

  /** El centro de una cosa, medido desde la esquina de la caja. */
  private center(t: Thing): { x: number; y: number } {
    const { w, h } = sizeOf(t.kind, t.turn);
    return { x: (t.col + w / 2) * tile, y: (t.y + h / 2) * tile };
  }

  private react(e: MudanzaEvent): void {
    switch (e.type) {
      case 'move':
        audio.play('click');
        break;
      case 'turn':
        audio.play('flap');
        if (this.hanging) this.hanging.turns++;
        break;
      case 'blocked':
        audio.play('drumOff');
        break;
      case 'land': {
        const img = this.release();
        const { x, y } = this.center(e.thing);
        this.truck.add(img.setPosition(x, y).setAngle(e.thing.turn * 90));
        this.loads.set(e.thing.id, img);
        audio.play('land');
        if (e.hard) this.cameras.main.shake(70, 0.0016);
        this.tweens.add({ targets: this.truck, y: corner.y + 1.6, duration: 55, yoyo: true });
        this.mood = { name: 'suelta', left: 0.4 };
        break;
      }
      case 'crush': {
        const img = this.loads.get(e.thing.id);
        img?.setFrame(`${e.thing.kind}Roto`);
        const { x, y } = this.center(e.thing);
        this.ouch(corner.x + x, corner.y + y, '¡CRAC! ERA FRÁGIL');
        break;
      }
      case 'crash':
        this.drop(e.thing);
        break;
      case 'leave':
        this.shout('¡DALE, ARRANCÁ!', 0x6fe07a);
        audio.play('horn');
        this.tweens.add({ targets: this.truck, x: corner.x + GONE, duration: 1050, delay: 250, ease: 'Quad.in', onComplete: () => this.comeBack() });
        break;
      case 'arrive':
        this.shout(this.run.trip + 1 === MUDANZA.trips.length ? '¡ÚLTIMO VIAJE!' : `VIAJE ${this.run.trip + 1}`, 0xffd23f);
        audio.play('checkpoint');
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  /** Suelta del gancho lo que colgaba. */
  private release(): Img {
    const { img } = this.hanging!;
    this.hanging = null;
    return img;
  }

  /** Vuelve vacío, del otro lado. */
  private comeBack(): void {
    for (const img of this.loads.values()) img.destroy();
    this.loads.clear();
    this.truck.x = corner.x - GONE;
    this.tweens.add({ targets: this.truck, x: corner.x, duration: 1050, ease: 'Quad.out' });
  }

  /** Lo que no entró resbala para la calle y se hace pedazos. */
  private drop(t: Thing): void {
    const img = this.release().setDepth(13);
    const n = this.run.crashes - 1;
    const x = corner.x + 40 + ((n * 62) % 150);
    this.tweens.add({ targets: img, x, duration: 520, ease: 'Sine.out' });
    this.tweens.add({ targets: img, angle: img.angle + 150, duration: 520 });
    this.tweens.add({
      targets: img, y: FLOOR - 8, duration: 520, ease: 'Quad.in',
      onComplete: () => {
        img.destroy();
        this.thing(`pedazos${n % 3}`, x, FLOOR - 7, 13);
        this.ouch(x, FLOOR - 16, isFragile(t.kind) ? '¡CRAC!' : '¡NO ENTRÓ!');
      },
    });
    this.mood = { name: 'uy', left: 1.2 };
  }

  private ouch(x: number, y: number, text: string): void {
    audio.play('plate');
    this.cameras.main.shake(150, 0.005);
    this.mood = { name: 'uy', left: 1.1 };
    this.float(x, y - 14, text, 0xff8a6a);
    for (let i = 0; i < 9; i++) {
      const bit = this.thing('astilla', x, y, 14).setTint(CONFETTI[i % CONFETTI.length]);
      this.tweens.add({ targets: bit, x: x + (i - 4) * 9, angle: 300, alpha: 0, duration: 620, onComplete: () => bit.destroy() });
      this.tweens.add({ targets: bit, y: y - 18 - (i % 3) * 9, duration: 240, ease: 'Quad.out', yoyo: true });
    }
  }

  private float(x: number, y: number, text: string, color: number): void {
    const t = addText(this, Phaser.Math.Clamp(x, 70, GAME_WIDTH - 70), Math.max(38, y), text, { ...HUD, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 10, duration: 1000, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 750, duration: 250 });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    audio.play(won ? 'victory' : 'gameOver');
    this.hint.setVisible(false);
    if (won) {
      this.tweens.add({ targets: this.truck, x: corner.x + GONE, duration: 1300, delay: 500, ease: 'Quad.in' });
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(CONFETTI[i % CONFETTI.length]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 290, angle: 500, delay: Math.random() * 500, duration: 1300 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    }
    this.time.delayedCall(1700, () => {
      const broken = run.damage === 0 ? 'NO SE ROMPIÓ NADA' : run.damage === 1 ? 'SE ROMPIÓ 1 COSA' : `SE ROMPIERON ${run.damage} COSAS`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail: `CARGADAS ${run.carried} · ${broken}`, y: 116 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    this.drawHanging(dt);
    this.drawGhost();
    this.drawPeople(dt);
    this.drawNext();
    this.drawHud();
  }

  private drawHanging(dt: number): void {
    const t = this.run.current;
    if (t && this.hanging?.id !== t.id) {
      const img = this.furniture(t.kind).setDepth(8);
      this.hanging = { id: t.id, img, x: corner.x + this.center(t).x, angle: 0, turns: 0 };
    }
    const h = this.hanging;
    this.rope.clear();
    this.hook.setVisible(true);
    if (!h || !t) {
      this.rope.lineStyle(1.6, 0xf0e0c0).lineBetween(this.trolley.x, BEAM, this.trolley.x, BEAM + 10);
      this.hook.setPosition(this.trolley.x, BEAM + 13);
      return;
    }
    const { x, y } = this.center(t);
    const k = Math.min(1, dt * 26);
    h.x += (corner.x + x - h.x) * k;
    h.angle += (h.turns * 90 - h.angle) * Math.min(1, dt * 20);
    h.img.setPosition(h.x, corner.y + y).setAngle(h.angle);
    this.trolley.x = h.x;
    // La soga agarra el casillero de más arriba que esté más al medio.
    const cells = shapeOf(t.kind, t.turn).filter(([, r]) => r === 0).map(([c]) => (t.col + c + 0.5) * tile - x);
    const grip = cells.length > 1 ? (cells[0] + cells[cells.length - 1]) / 2 : cells[0];
    const top = corner.y + t.y * tile;
    this.rope.lineStyle(1.6, 0xf0e0c0).lineBetween(h.x, BEAM, h.x + grip, Math.max(BEAM, top - 4));
    this.hook.setPosition(h.x + grip, Math.max(BEAM + 2, top - 3));
  }

  /** La marca de dónde va a quedar: blanca si está bien, roja si algo se rompe. */
  private drawGhost(): void {
    const g = this.ghost.clear();
    const { run } = this;
    const t = run.current;
    if (!t || this.state !== 'ride') return;
    const y = run.landing(t.kind, t.turn, t.col, t.y);
    const cells = shapeOf(t.kind, t.turn).map(([c, r]) => [t.col + c, y + r] as const);
    const bad = this.trouble(cells) !== null;
    const has = (c: number, r: number) => cells.some(([a, b]) => a === c && b === r);
    g.fillStyle(bad ? 0xff5a4a : 0xffffff, bad ? 0.34 : 0.2).lineStyle(1.4, bad ? 0xff8a6a : 0xffffff, 0.9);
    for (const [c, r] of cells) {
      const [x0, y0] = [corner.x + c * tile, corner.y + r * tile];
      g.fillRect(x0, y0, tile, tile);
      if (!has(c, r - 1)) g.lineBetween(x0, y0, x0 + tile, y0);
      if (!has(c, r + 1)) g.lineBetween(x0, y0 + tile, x0 + tile, y0 + tile);
      if (!has(c - 1, r)) g.lineBetween(x0, y0, x0, y0 + tile);
      if (!has(c + 1, r)) g.lineBetween(x0 + tile, y0, x0 + tile, y0 + tile);
    }
  }

  private trouble(cells: readonly (readonly [number, number])[]): 'sobra' | 'fragil' | null {
    if (cells.some(([, r]) => r < 0)) return 'sobra';
    const crushed = cells.some(([c, r]) => {
      const under = r + 1 < rows ? this.run.at(c, r + 1) : null;
      return under && isFragile(under.kind) && !under.broken;
    });
    return crushed ? 'fragil' : null;
  }

  private drawPeople(dt: number): void {
    const { run, mood } = this;
    mood.left = Math.max(0, mood.left - dt);
    const beat = Math.floor(this.clock * 5) % 2;
    this.side = Math.abs(this.controls.moveX) > 0.35 ? Math.sign(this.controls.moveX) : 0;
    let [me, boss] = ['base', `espera${Math.floor(this.clock * 1.6) % 2}`];
    if (this.state === 'end') [me, boss] = run.phase === 'won' ? [`gana${beat}`, `gana${1 - beat}`] : this.clock < 1 ? ['uy', 'susto'] : ['triste', 'triste'];
    else if (mood.left > 0) [me, boss] = mood.name === 'uy' ? ['uy', 'susto'] : ['suelta', boss];
    else if (run.away > 0) boss = `gana${beat}`;
    else if (this.state === 'ride' && this.side) me = this.side < 0 ? 'izq' : 'der';
    for (const [s, frame] of [[this.me, me], [this.boss, boss]] as const) if (s.frame.name !== frame) s.setFrame(frame, false, false);
  }

  /** Las dos que siguen: la primera más grande. */
  private drawNext(): void {
    const next = this.run.queue.slice(0, 2);
    const key = next.join();
    if (key === this.nextKey) return;
    this.nextKey = key;
    this.nextImages.forEach((i) => i.destroy());
    this.nextImages = next.map((kind, i) => {
      const { w, h } = sizeOf(kind, 0);
      const size = Math.min(i ? 0.42 : 0.74, (i ? 30 : 62) / (w * tile), (i ? 30 : 44) / (h * tile));
      const img = this.furniture(kind).setPosition(NEXT.x + (i ? 36 : -18), NEXT.y + 8).setDepth(DEPTH.overlay);
      return img.setScale(img.scale * size).setAlpha(i ? 0.75 : 1);
    });
  }

  private drawHud(): void {
    const { run } = this;
    const left = run.queue.length + (run.current ? 1 : 0);
    this.coinText.setText(String(run.coins));
    this.tripText.setText(`VIAJE ${run.trip + 1}/${MUDANZA.trips.length}`);
    this.leftText.setText(left === 1 ? 'QUEDA 1' : `QUEDAN ${left}`);
    this.hearts.forEach((h, i) => (i < run.lives ? h.clearTint().setAlpha(1) : h.setTintFill(0x4a3657).setAlpha(0.8)));
    this.hint.setVisible(this.state === 'ride').setText(this.words());
  }

  /** Lo que conviene hacer ahora, en pocas palabras. */
  private words(): string {
    const { run } = this;
    const t = run.current;
    if (!t) return '';
    const y = run.landing(t.kind, t.turn, t.col, t.y);
    const trouble = this.trouble(shapeOf(t.kind, t.turn).map(([c, r]) => [t.col + c, y + r] as const));
    if (trouble === 'sobra') return '¡AHÍ NO ENTRA! BUSCALE OTRO LUGAR';
    if (trouble === 'fragil') return '¡CUIDADO, ABAJO HAY ALGO FRÁGIL!';
    if (isFragile(t.kind)) return 'ES FRÁGIL: QUE QUEDE ARRIBA DE TODO';
    if (run.trip === 0 && run.carried < 2) return 'GIRALO Y ACOMODALO SIN DEJAR HUECOS';
    return '';
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): MudanzaRun {
    return this.run;
  }
}
