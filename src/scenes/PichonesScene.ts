import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture, logicalPoint } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { isTouchPrimary } from '../input/device';
import { esPichon, PichonesRun, toques, type PichonesEvent, type Volador } from '../pichones/PichonesRun';
import { MAX_COINS, PICHONES, PICHONES_EN_TOTAL, TANDAS } from '../pichones/pichonesTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'ellos'] as const;
const FIELD = 'valle';
const art = (name: (typeof SHEETS)[number] | typeof FIELD) => `pichones-${name}`;
const BARRIO = 'monte-castro';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a8a, 0xffcf3a, 0x4fb8f0, 0x6fd05a, 0xa870f0];

const PISO = 246;
/** Lo que hay del centro de la lona a cada uno de los que la llevan. */
const LEJOS = 46;

const T = {
  title: 'LOS PICHONES SALTARINES',
  how: 'LLEVÁ LA CAMA ELÁSTICA ADONDE CAE CADA PICHÓN: ¡TRES REBOTES Y AL NIDO!',
  keys: 'MOVÉ EL MOUSE, O FLECHAS A LOS COSTADOS\nATAJÁ LAS MONEDAS. ¡A LOS SORETES, DEJALOS CAER!',
  touch: 'ARRASTRÁ EL DEDO A LOS COSTADOS\nATAJÁ LAS MONEDAS. ¡A LOS SORETES, DEJALOS CAER!',
  won: '¡TODOS AL NIDO!',
  lost: 'MEJOR DAMOS CLASES DE VUELO',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Monte Castro: la cama elástica para los pichones de
 * pterodáctilo que todavía no vuelan (suelto, con ?prueba=pichones, en
 * desarrollo o con ?debug). La mecánica está en src/pichones.
 */
export class PichonesScene extends EspecialScene {
  private run!: PichonesRun;
  private volando = new Map<number, { img: Img; sombra: Img }>();
  private lona!: Img;
  private el!: Img;
  private ella!: Img;
  private mama!: Img;
  private caras: Img[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private infoText!: Phaser.GameObjects.BitmapText;
  /** Adónde apunta el mouse o el dedo (null: se está usando el teclado). */
  private target: number | null = null;
  private antes = 0;
  private hunde = 0;
  private susto = 0;
  private fiesta = 0;

  constructor() {
    super(SCENES.PICHONES);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/pichones/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    if (!this.textures.exists(art(FIELD))) this.load.image(art(FIELD), url(FIELD));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(art(FIELD)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const name of [...SHEETS, FIELD] as const) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new PichonesRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { volando: new Map(), caras: [], target: null, antes: this.run.x, hunde: 0, susto: 0, fiesta: 0 });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art(FIELD))).setOrigin(0).setDepth(0);
    this.mama = this.thing('mama0', 456, 100).setDepth(3);
    this.thing('nido', PICHONES.nido.x - 2, PICHONES.nido.y + 16).setDepth(6);
    this.lona = this.thing('lona0').setDepth(9);
    const quien = (n: string) => fitToTexture(this.add.image(0, PISO, art('ellos'), `${n}-quieto`)).setOrigin(42 / 96, 97 / 100).setDepth(8);
    this.el = quien('el');
    this.ella = quien('ella').setFlipX(true).setOrigin(1 - 42 / 96, 97 / 100);
    this.createHud();
    const seguir = (p: Phaser.Input.Pointer) => (this.target = logicalPoint(p).x);
    this.input.on('pointerdown', seguir);
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!isTouchPrimary() || p.isDown) seguir(p);
    });
    this.showIntro({ ...T, y: 146 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private createHud(): void {
    this.add.graphics().setDepth(DEPTH.overlay - 1).fillStyle(0x120c18, 0.62).fillRoundedRect(4, 4, 56, 18, 5).fillRoundedRect(66, 4, 220, 18, 5).fillRoundedRect(292, 4, 112, 18, 5);
    fitToTexture(this.add.image(16, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.infoText = addText(this, 74, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.caras = Array.from({ length: PICHONES.vidas }, (_, i) => this.thing('cara', 304 + i * 17.6, 13).setDepth(DEPTH.overlay));
    for (const c of this.caras) c.setScale(c.scale * 0.78);
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number): void {
    const move = this.controls.moveX;
    if (move) this.target = null;
    for (const e of this.run.step(dt, { move, target: this.target })) this.react(e);
  }

  private react(e: PichonesEvent): void {
    const { run } = this;
    const y = PICHONES.lona;
    switch (e.type) {
      case 'jump':
        audio.play('flap');
        break;
      case 'bounce':
        audio.play('jump');
        this.hunde = 0.16;
        if (e.perfect) {
          audio.play('combo', 2);
          this.floating(e.x, y - 34, '¡JUSTO!', 0xffe14d);
        }
        break;
      case 'saved':
        audio.play('bonus');
        this.quitar(e.id);
        this.fiesta = 0.9;
        this.floating(PICHONES.nido.x, PICHONES.nido.y - 40, '¡LLEGÓ!', 0x9ff0a0);
        break;
      case 'fall': {
        audio.play('scared');
        this.susto = 0.8;
        this.floating(e.x, y - 20, '¡UY!', 0xff8a6a);
        const v = this.volando.get(e.id);
        this.volando.delete(e.id);
        if (!v) break;
        // No le pasa nada: rueda, se levanta y se va corriendo.
        v.sombra.destroy();
        this.tweens.chain({
          targets: v.img,
          tweens: [
            { y: PISO - 10, angle: 200, duration: 200 },
            { angle: 360, y: PISO - 14, duration: 260 },
            { x: e.x < 240 ? -40 : 520, duration: 1100, ease: 'Quad.In', onStart: () => v.img.setFlipX(e.x < 240) },
          ],
          onComplete: () => v.img.destroy(),
        });
        this.polvo(e.x);
        break;
      }
      case 'splat':
        audio.play('splat');
        this.hunde = 0.3;
        this.susto = 0.8;
        this.quitar(e.id);
        this.floating(e.x, y - 24, '¡PUAJ!', 0xff8a6a);
        break;
      case 'miss':
        audio.play('land');
        this.quitar(e.id);
        this.polvo(e.x);
        break;
      case 'coin': {
        const v = this.volando.get(e.id);
        this.volando.delete(e.id);
        v?.sombra.destroy();
        audio.play('coin');
        v?.img.setDepth(DEPTH.overlay);
        if (v) this.tweens.add({ targets: v.img, x: 16, y: 13, duration: 420, ease: 'Quad.In', onComplete: () => v.img.destroy() });
        break;
      }
      case 'coinLost':
        this.quitar(e.id);
        break;
      case 'clear':
        audio.play('missionDone');
        this.fiesta = PICHONES.rest;
        this.confetti(14);
        if (run.tanda < TANDAS.length - 1) this.shout('¡MUY BIEN!', 0x6fe07a, 2);
        break;
      case 'start':
        audio.play('whistle');
        this.shout(TANDAS[run.tanda].name, 0xffe14d, 2);
        break;
      case 'win':
      case 'lose':
        this.finish(e.type === 'win');
        break;
    }
  }

  private quitar(id: number): void {
    const v = this.volando.get(id);
    v?.img.destroy();
    v?.sombra.destroy();
    this.volando.delete(id);
  }

  private polvo(x: number): void {
    for (let k = 0; k < 5; k++) {
      const c = this.thing('polvo', x, PISO - 4).setDepth(11);
      this.tweens.add({ targets: c, x: x + (k - 2) * 12, y: PISO - 12 - (k % 2) * 6, alpha: 0, duration: 420, onComplete: () => c.destroy() });
    }
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, x, Math.max(36, y), text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 12, alpha: 0, delay: 350, duration: 400, onComplete: () => t.destroy() });
  }

  private confetti(n: number): void {
    for (let i = 0; i < n; i++) {
      const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(CONFETTI[i % CONFETTI.length]).setDepth(DEPTH.effects);
      this.tweens.add({ targets: bit, y: 290, angle: 500, delay: Math.random() * 400, duration: 1200 + Math.random() * 1200, onComplete: () => bit.destroy() });
    }
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    this.time.delayedCall(won ? 700 : 300, () => audio.play(won ? 'victory' : 'gameOver'));
    if (won) this.confetti(40);
    this.time.delayedCall(won ? 2200 : 1800, () => {
      const detail = won ? `TROPIEZOS: ${run.tropiezos} · MONEDAS: ${run.coins} DE ${MAX_COINS}` : `EN EL NIDO: ${run.salvados} DE ${PICHONES_EN_TOTAL}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 110 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  private crear(v: Volador): { img: Img; sombra: Img } {
    const img = v.clase === 'moneda' ? fitToTexture(this.add.image(0, 0, TEX.coin, COIN_SPIN.frames[0])) : this.thing(v.clase === 'sorete' ? 'sorete' : `${v.clase}0`);
    const nuevo = { img: img.setDepth(10), sombra: this.thing('sombra', 0, PISO - 4).setDepth(2) };
    this.volando.set(v.id, nuevo);
    return nuevo;
  }

  protected draw(dt: number): void {
    const { run, clock } = this;
    const over = this.state === 'end';
    for (const v of run.enElAire) {
      const { img, sombra } = this.volando.get(v.id) ?? this.crear(v);
      const { x, y, k } = run.where(v);
      const pichon = esPichon(v.clase);
      img.setPosition(x, y - (pichon ? 12 : 8));
      if (pichon) img.setFrame(`${v.clase}${k > 0.8 ? 'Susto' : Math.floor(clock * 9 + v.id) % 2}`).setAngle(k > 0.8 ? 0 : (k - 0.4) * 30);
      else if (v.clase === 'moneda') img.setFrame(COIN_SPIN.frames[Math.floor(clock * 8) % COIN_SPIN.frames.length]);
      else img.setAngle(Math.sin(clock * 6) * 10);
      // La sombra marca dónde va a caer, y crece a medida que llega.
      const q = pichon ? toques(v)[v.salto] : toques(v)[0];
      sombra.setVisible(!!q);
      if (q) sombra.setPosition(q.x, PISO - 4).setAlpha(0.12 + 0.45 * k).setScale(fitToTexture(sombra).scale * (0.4 + 0.7 * k));
    }
    this.hunde = Math.max(0, this.hunde - dt);
    this.susto = Math.max(0, this.susto - dt);
    this.fiesta = Math.max(0, this.fiesta - dt);
    const corre = dt > 0 && Math.abs(run.x - this.antes) / dt > 25;
    this.antes = run.x;
    const pose = over ? (run.phase === 'won' ? `gana${Math.floor(clock * 5) % 2}` : 'susto') : this.susto > 0 ? 'susto' : corre ? `corre${Math.floor(clock * 12) % 4}` : 'quieto';
    this.el.setX(run.x - LEJOS).setFrame(`el-${pose}`);
    this.ella.setX(run.x + LEJOS).setFrame(`ella-${pose}`);
    this.lona.setPosition(run.x, PICHONES.lona + 8 + (over && run.phase === 'won' ? 26 : 0)).setFrame(this.hunde > 0 ? 'lona1' : 'lona0');
    this.mama.setFrame(`mama${this.fiesta > 0 || (over && run.phase === 'won') ? Math.floor(clock * 7) % 2 : 0}`);
    this.caras.forEach((c, i) => c.setAlpha(i < run.vidas ? 1 : 0.25));
    this.coinText.setText(String(run.coins));
    this.infoText.setText(`TANDA ${run.tanda + 1} DE ${TANDAS.length} · EN EL NIDO: ${run.salvados} DE ${PICHONES_EN_TOTAL}`);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): PichonesRun {
    return this.run;
  }
}
