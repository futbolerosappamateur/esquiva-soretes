import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { EspumaRun, type EspumaEvent, type Foe } from '../espuma/EspumaRun';
import { ESPUMA, HITS, WAVES } from '../espuma/espumaTuning';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'murga', 'cosas'] as const;
const PIECES = ['fondo'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof PIECES)[number]) => `espuma-${name}`;
const BARRIO = 'boedo';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0xb07ae0];
/** Lo que se corre cada dibujo para que el cuerpo quede en su lugar (los de galera son más altos). */
const LIFT = { comun: -2, galera: -5, rey: -8 } as const;

const T = {
  title: 'GUERRA DE ESPUMA',
  how: 'LLENALOS DE ESPUMA ANTES DE QUE LLEGUEN AL CORDÓN',
  keys: 'FLECHAS: TE MOVÉS · ESPACIO: TRES CHORRITOS DE ESPUMA\nESQUIVÁ EL BARRO, O REVENTALO CON LA ESPUMA',
  touch: 'JOYSTICK: TE MOVÉS · BOTÓN: TRES CHORRITOS DE ESPUMA\nESQUIVÁ EL BARRO, O REVENTALO CON LA ESPUMA',
  won: '¡EL CORSO ES TUYO!',
  lost: 'TE BAILARON ENCIMA',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Boedo: parar con espuma a los soretes que vienen marchando
 * por la avenida (suelto, con ?prueba=espuma, en desarrollo o con ?debug). La
 * mecánica está en src/espuma; acá sólo se dibuja y suena.
 */
export class EspumaScene extends EspecialScene {
  private run!: EspumaRun;
  private me!: Phaser.GameObjects.Sprite;
  private foes = new Map<Foe, Img>();
  private shots: Img[] = [];
  private muds: Img[] = [];
  private fences: Img[] = [];
  private floatImg!: Img;
  private crown!: Phaser.GameObjects.Rectangle;
  private crownBack!: Phaser.GameObjects.Rectangle;
  private hearts: Img[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private waveText!: Phaser.GameObjects.BitmapText;
  private hint!: Phaser.GameObjects.BitmapText;
  private left = false;
  private fired = -9;
  private hurt = -9;
  /** El paso de la murga: marca el golpe del bombo. */
  private beat = 0;

  constructor() {
    super(SCENES.ESPUMA);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/espuma/${name}@${scale}.${ext}`;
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
    this.run = new EspumaRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { foes: new Map(), shots: [], muds: [], fences: [], hearts: [], left: false, fired: -9, hurt: -9, beat: 0 });
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#4a4468');
    fitToTexture(this.add.image(0, 0, art('fondo'))).setOrigin(0);
    this.me = standUp(this.add.sprite(0, 0, art('yo'), 'base0'), { x: 0.5, y: 1 }, 1).setDepth(5);
    this.fences = ESPUMA.fences.at.map((x) => this.thing('valla0', x, ESPUMA.fences.y, 3));
    this.floatImg = this.thing('carroza', 0, ESPUMA.float.y + 2, 1).setVisible(false);
    this.crownBack = this.add.rectangle(0, 0, 54, 5, 0x120c18, 0.7).setDepth(6).setVisible(false);
    this.crown = this.add.rectangle(0, 0, 52, 3, 0xff6aa0).setOrigin(0, 0.5).setDepth(6.1).setVisible(false);
    this.createHud();
    this.lineUp();
    this.showIntro({ ...T, y: 196 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  /** La formación de la pasada que empieza. */
  private lineUp(): void {
    this.foes.forEach((img) => img.destroy());
    this.foes.clear();
    for (const foe of this.run.foes) this.foes.set(foe, fitToTexture(this.add.image(0, 0, art('murga'), `${foe.kind}0`)).setDepth(2 + foe.dy / 1000));
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1);
    g.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 52, 22, 5).fillRoundedRect(60, 4, 92, 22, 5).fillRoundedRect(156, 4, 84, 22, 5);
    fitToTexture(this.add.image(16, 15, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 15, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.hearts = Array.from({ length: ESPUMA.lives }, (_, i) => this.thing('corazon', 72 + i * 17, 15, DEPTH.overlay));
    this.waveText = addText(this, 198, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.hint = addText(this, 240, 256, '', { ...HUD, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    const { moveX } = this.controls;
    for (const e of this.run.step(dt, { x: Math.abs(moveX) > 0.15 ? moveX : 0, fire: press })) this.react(e);
  }

  private react(e: EspumaEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'wave':
        this.lineUp();
        if (run.foes.some((f) => f.kind === 'rey')) this.shout('¡LLEGÓ EL REY MOMO!', 0xffd23f);
        else if (WAVES[run.wave].tanda !== WAVES[run.wave - 1].tanda) this.shout(WAVES[run.wave].tanda === 2 ? '¡LOS ÚLTIMOS!' : '¡CON GALERA AGUANTAN DOS!', 0xffd23f);
        break;
      case 'shot':
        this.fired = this.clock;
        audio.play('dodge');
        break;
      case 'hit': {
        const img = this.foes.get(e.foe);
        const rey = e.foe.kind === 'rey';
        audio.play(e.out ? 'splash' : 'plate');
        this.puff(e.x + (rey ? (Math.random() - 0.5) * 34 : 0), e.y + (rey ? 6 : 0), e.out ? (rey ? 2.4 : 0.8) : 0.5);
        if (!img) break;
        if (!e.out) {
          this.tweens.add({ targets: img, angle: { from: Math.random() < 0.5 ? 14 : -14, to: 0 }, duration: 180 });
          break;
        }
        this.foes.delete(e.foe);
        // Sale volando, hecho una nube.
        this.tweens.add({ targets: img, y: img.y - 26, angle: (Math.random() - 0.5) * 300, scale: img.scale * 0.4, alpha: 0, duration: 420, onComplete: () => img.destroy() });
        if (rey) {
          audio.play('bonus');
          this.float(e.x, e.y - 34, `+${ESPUMA.coins.rey}`, 0xffe14d);
          this.cameras.main.shake(260, 0.005);
        }
        break;
      }
      case 'mud':
        audio.play('drumOff');
        break;
      case 'pop':
        audio.play('drumStick');
        this.puff(e.x, e.y, 0.3);
        break;
      case 'fence':
        audio.play('drumOff');
        this.tweens.add({ targets: this.fences[e.i], angle: { from: 5, to: 0 }, duration: 160 });
        if (run.fences[e.i] === 0) this.tweens.add({ targets: this.fences[e.i], y: ESPUMA.fences.y + 14, angle: 24, alpha: 0, duration: 320 });
        break;
      case 'float':
        audio.play('horn');
        break;
      case 'candy':
        audio.play('coin');
        this.puff(e.x, e.y, 0.9);
        this.float(e.x, e.y + 14, `+${e.coins}`, 0xffe14d);
        break;
      case 'splat': {
        this.hurt = this.clock;
        audio.play('splat');
        this.time.delayedCall(200, () => audio.play('lifeLost'));
        this.cameras.main.shake(140, 0.004);
        const spot = this.thing('salpicon', run.x, ESPUMA.me.y - 2, 4);
        this.tweens.add({ targets: spot, alpha: 0, delay: 1500, duration: 500, onComplete: () => spot.destroy() });
        this.float(run.x, ESPUMA.me.y - 56, '¡PUAJ!', 0xff8a6a);
        break;
      }
      case 'reach':
        this.hurt = this.clock;
        audio.play('lifeLost');
        this.cameras.main.shake(200, 0.004);
        this.shout('¡LLEGARON AL CORDÓN!', 0xff8a6a);
        break;
      case 'clear':
        audio.play('missionDone');
        this.shout(e.dry ? '¡PERFECTO!' : '¡LIMPITO!', 0x6fe07a);
        this.float(run.x, ESPUMA.me.y - 56, `+${e.coins}`, 0xffe14d);
        if (WAVES[run.wave + 1] && WAVES[run.wave + 1].tanda !== WAVES[run.wave].tanda) this.mend();
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  /** Antes de cada tanda vuelven a poner las vallas. */
  private mend(): void {
    this.time.delayedCall(700, () => this.fences.forEach((f, i) => {
      this.tweens.killTweensOf(f);
      f.setAngle(0).setAlpha(1);
      this.tweens.add({ targets: f, y: { from: ESPUMA.fences.y - 14, to: ESPUMA.fences.y }, delay: i * 80, duration: 220, ease: 'Bounce.out' });
    }));
  }

  private puff(x: number, y: number, k: number): void {
    const img = this.thing('nube', x, y, 4.5).setAngle(Math.random() * 360);
    const size = img.scale * k;
    this.tweens.add({ targets: img, scale: { from: size * 0.4, to: size }, duration: 130, ease: 'Back.out' });
    this.tweens.add({ targets: img, alpha: 0, y: y + 6, delay: 240, duration: 320, onComplete: () => img.destroy() });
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
      const held = `PARASTE ${run.wave} DE ${WAVES.length} PASADAS`;
      const dry = run.drys === WAVES.length ? 'NI UNA SOLA SALPICADURA' : `PASADAS SIN UNA MANCHA: ${run.drys} DE ${WAVES.length}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail: won ? dry : held, y: 100 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    const step = Math.floor(this.beat) % 2;
    this.beat += dt * (3 + run.pace / 14);
    this.foes.forEach((img, foe) => {
      const { x, y } = run.place(foe);
      const kind = foe.kind === 'galera' && foe.hits < HITS.galera ? 'mojado' : foe.kind;
      const frame = `${kind}${step}`;
      if (img.frame.name !== frame) img.setFrame(frame, false, false);
      img.setPosition(x, y + LIFT[foe.kind] - 2.4 * Math.abs(Math.sin(this.beat * Math.PI)));
    });
    this.pool(this.shots, run.shots, 'chorro', 4);
    this.pool(this.muds, run.muds, 'barro', 4.2);
    this.fences.forEach((f, i) => { if (run.fences[i] > 0) f.setFrame(`valla${ESPUMA.fences.hits - run.fences[i]}`, false, false); });
    this.floatImg.setVisible(!!run.float);
    if (run.float) this.floatImg.setPosition(run.float.x, ESPUMA.float.y + 2 + Math.sin(this.clock * 9) * 0.6).setFlipX(run.float.dir < 0);
    this.drawMe();
    this.drawHud();
  }

  /** Un dibujo por cada cosa que vuela; los que sobran quedan escondidos. */
  private pool(imgs: Img[], at: { x: number; y: number }[], frame: string, depth: number): void {
    while (imgs.length < at.length) imgs.push(this.thing(frame, 0, 0, depth));
    imgs.forEach((img, i) => img.setVisible(i < at.length).setPosition(at[i]?.x ?? 0, at[i]?.y ?? 0));
  }

  private drawMe(): void {
    const { run, me } = this;
    const moving = this.state === 'ride' && Math.abs(run.going) > 0.05;
    if (moving) this.left = run.going < 0;
    let frame = `base${Math.floor(this.clock * 3.7) % 2}`;
    if (this.state === 'end') frame = run.phase === 'won' ? `gana${Math.floor(this.clock * 5) % 2}` : this.clock < 1 ? 'uy' : 'triste';
    else if (this.clock - this.hurt < 0.45) frame = 'uy';
    else if (moving) frame = `paso${Math.floor(this.clock * 12) % 4}`;
    else if (this.clock - this.fired < 0.1) frame = 'tira';
    if (me.frame.name !== frame) me.setFrame(frame, false, false);
    me.setPosition(run.x, ESPUMA.me.y).setFlipX(this.left).setAlpha(run.safe > 0 && this.state === 'ride' ? 0.55 + 0.45 * Math.sin(this.clock * 26) : 1);
  }

  private drawHud(): void {
    const { run } = this;
    this.coinText.setText(String(run.coins));
    this.waveText.setText(`PASADA ${run.wave + 1}/${WAVES.length}`);
    this.hearts.forEach((h, i) => (i < run.lives ? h.clearTint().setAlpha(1) : h.setTintFill(0x4a3657).setAlpha(0.8)));
    const king = run.foes.find((f) => f.kind === 'rey');
    this.crown.setVisible(!!king);
    this.crownBack.setVisible(!!king);
    if (king) {
      const { x, y } = run.place(king);
      this.crownBack.setPosition(x, y + 32);
      this.crown.setPosition(x - 26, y + 32).setScale(king.hits / HITS.rey, 1);
    }
    this.hint.setVisible(this.state === 'ride').setText(this.words());
  }

  /** Lo que conviene hacer ahora, en pocas palabras. */
  private words(): string {
    const { run } = this;
    if (run.phase !== 'war') return '';
    if (run.float && run.wave < 3) return '¡LA CARROZA! SI LE DAS, TIRA MONEDAS';
    return run.wave === 0 ? 'CADA TOQUE DEL BOTÓN (O ESPACIO) SON TRES CHORRITOS' : '';
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): EspumaRun {
    return this.run;
  }
}
