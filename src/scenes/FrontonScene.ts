import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { FrontonRun, type FrontonEvent, type Piece } from '../fronton/FrontonRun';
import { FRONTON, PIECES, WALLS } from '../fronton/frontonTuning';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { standUp } from '../graphics/people';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['yo', 'cosas'] as const;
const PIECES_ART = ['cancha'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof PIECES_ART)[number]) => `fronton-${name}`;
const BARRIO = 'almagro';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0x6fe07a];
const BIRD = ANIMAL_ART.paloma;
const FEET = 257;

const T = {
  title: 'EL FRONTÓN',
  how: 'LIMPIÁ LA PARED A PELOTAZOS, SIN QUE SE ESCAPE LA PELOTA',
  keys: 'FLECHAS: CORRÉS · ESPACIO JUSTO ANTES DE PEGARLE: ¡PALETAZO!\nCON LA PUNTA DE LA PALETA SALE CRUZADA · OJO CON LA PALOMA',
  touch: 'JOYSTICK: CORRÉS · BOTÓN JUSTO ANTES DE PEGARLE: ¡PALETAZO!\nCON LA PUNTA DE LA PALETA SALE CRUZADA · OJO CON LA PALOMA',
  won: '¡PARED IMPECABLE!',
  lost: '¡SE TERMINÓ EL PARTIDO!',
  late: 'SE ACABÓ EL TURNO DE LA CANCHA',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Almagro: el frontón, a pelotazos contra los soretes que
 * dejaron las palomas (suelto, con ?prueba=fronton, en desarrollo o con
 * ?debug). La mecánica está en src/fronton; acá sólo se dibuja y suena.
 */
export class FrontonScene extends EspecialScene {
  private run!: FrontonRun;
  private me!: Phaser.GameObjects.Sprite;
  private shade!: Phaser.GameObjects.Ellipse;
  private ball!: Img;
  private trail: Img[] = [];
  private bird!: Img;
  private dirt = new Map<number, Img>();
  private drops: Img[] = [];
  private hud!: Phaser.GameObjects.Graphics;
  private hearts: Img[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private wallText!: Phaser.GameObjects.BitmapText;
  private leftText!: Phaser.GameObjects.BitmapText;
  private timeText!: Phaser.GameObjects.BitmapText;
  private built = -1;
  private hitAt = -9;
  private missAt = -9;
  private side = 1;

  constructor() {
    super(SCENES.FRONTON);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/fronton/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of PIECES_ART) if (!this.textures.exists(art(name))) this.load.image(art(name), url(name));
    loadAnimalArt(this, ['paloma']);
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const key of PIECES_ART.map(art)) this.textures.get(key).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [...SHEETS, ...PIECES_ART].map(art)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new FrontonRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { trail: [], dirt: new Map(), drops: [], hearts: [], built: -1, hitAt: -9, missAt: -9, side: 1 });
    this.startSpecial();
    this.cameras.main.setBackgroundColor('#4ca680');
    fitToTexture(this.add.image(0, 0, art('cancha'))).setOrigin(0);
    this.shade = this.add.ellipse(0, FEET - 1, FRONTON.me.half * 2, 11, 0x5a2414, 0.36).setDepth(9);
    this.trail = [0, 1, 2, 3].map((i) => this.thing('fuego', 0, 0, 11).setAlpha(0.8 - i * 0.18).setVisible(false));
    this.ball = this.thing('pelota', 0, 0, 12);
    this.me = standUp(this.add.sprite(0, FEET, art('yo'), 'base0'), { x: 0.42, y: 0.92 }).setDepth(10);
    this.bird = this.add.image(-60, FRONTON.pigeon.y, BIRD.key).setOrigin(BIRD.anchor.x / BIRD.canvas.w, 0.5).setScale(1.9 / ANIMAL_PPU).setDepth(13);
    this.createHud();
    this.showIntro({ ...T, y: 104 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0, depth = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }

  /** Los soretes de la pared que toca, que van apareciendo de a uno. */
  private dirty(): void {
    this.built = this.run.wall;
    for (const img of this.dirt.values()) img.destroy();
    this.dirt.clear();
    this.run.pieces.forEach((p, i) => {
      const img = this.thing(p.hard ? 'seco0' : 'sorete', p.x, p.y, 5);
      const scale = img.scale;
      img.setScale(0);
      this.tweens.add({ targets: img, scale, delay: i * 22, duration: 200, ease: 'Back.Out' });
      this.dirt.set(p.id, img);
    });
  }

  private createHud(): void {
    this.hud = this.add.graphics().setDepth(DEPTH.overlay - 1);
    this.hud.fillStyle(0x120c18, 0.6).fillRoundedRect(4, 4, 48, 22, 5).fillRoundedRect(56, 4, 93, 22, 5).fillRoundedRect(153, 4, 84, 22, 5).fillRoundedRect(241, 4, 84, 22, 5).fillRoundedRect(329, 4, 56, 22, 5);
    fitToTexture(this.add.image(16, 15, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 27, 15, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.hearts = Array.from({ length: FRONTON.lives }, (_, i) => this.thing('corazon', 68 + i * 17, 15, DEPTH.overlay));
    this.wallText = addText(this, 195, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.leftText = addText(this, 283, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.timeText = addText(this, 357, 15, '', { ...HUD, origin: 0.5, color: 0xffffff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    if (Math.abs(this.controls.moveX) > 0.2) this.side = Math.sign(this.controls.moveX);
    for (const e of this.run.step(dt, { x: this.controls.moveX, press })) this.react(e);
  }

  private react(e: FrontonEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'serve':
        this.hitAt = this.clock;
        audio.play('jump');
        break;
      case 'bounce':
        audio.play('click');
        break;
      case 'paddle':
        this.hitAt = this.clock;
        this.side = run.bx < run.x ? -1 : 1;
        audio.play(e.smash ? 'bonus' : 'land');
        if (e.smash) {
          this.float(run.x, 196, '¡PALETAZO!', 0xffd23f);
          this.cameras.main.shake(90, 0.003);
        }
        break;
      case 'crack': {
        audio.play('land');
        const img = this.dirt.get(e.id);
        img?.setFrame('seco1', false, false);
        if (img) this.tweens.add({ targets: img, x: e.x + 2, duration: 40, yoyo: true, repeat: 2 });
        break;
      }
      case 'clean': {
        audio.play('splat');
        const img = this.dirt.get(e.id);
        this.dirt.delete(e.id);
        if (img) this.tweens.add({ targets: img, y: e.y + 70, angle: 160 * (e.x < run.bx ? -1 : 1), alpha: 0, duration: 420, ease: 'Quad.In', onComplete: () => img.destroy() });
        const shine = this.thing('limpio', e.x, e.y, 6);
        this.tweens.add({ targets: shine, angle: 90, alpha: 0, duration: 520, onComplete: () => shine.destroy() });
        break;
      }
      case 'miss':
        this.missAt = this.clock;
        audio.play('lifeLost');
        this.cameras.main.shake(200, 0.007);
        this.shout('¡SE TE ESCAPÓ!', 0xff8a6a);
        break;
      case 'pigeon':
        audio.play('flap');
        break;
      case 'shoo':
        audio.play(e.coin ? 'coin' : 'flap');
        this.float(e.x, FRONTON.pigeon.y - 16, e.coin ? '¡SHÚ! +1' : '¡SHÚ!', 0xffe14d);
        break;
      case 'drop':
        this.float(e.x, FRONTON.pigeon.y - 14, '¡PLOP!', 0xffb08a);
        break;
      case 'splat': {
        audio.play('splat');
        const s = this.thing('salpicon', e.x, FEET, 8);
        this.tweens.add({ targets: s, alpha: 0, delay: 1400, duration: 500, onComplete: () => s.destroy() });
        break;
      }
      case 'slip':
        audio.play('scared');
        this.float(run.x, 190, '¡PATINÁS!', 0xffb08a);
        break;
      case 'wall':
        audio.play('missionDone');
        this.shout(e.next === WALLS.length - 1 ? '¡LIMPITA! QUEDA UNA' : '¡LIMPITA! VA OTRA', 0x6fe07a);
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

  private float(x: number, y: number, text: string, color: number): void {
    const t = addText(this, Phaser.Math.Clamp(x, 66, GAME_WIDTH - 66), y, text, { ...HUD, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 10, duration: 900, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 650, duration: 250 });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    audio.play(won ? 'victory' : 'gameOver');
    if (won) {
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setTint(CONFETTI[i % CONFETTI.length]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 290, angle: 500, delay: Math.random() * 500, duration: 1300 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    }
    this.time.delayedCall(1700, () => {
      const detail = run.why === 'late' ? T.late : `SORETES LIMPIADOS: ${run.cleaned}/${PIECES} · TIEMPO: ${Math.round(run.time)} S`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail: detail, y: 100 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run } = this;
    if (run.wall !== this.built && run.phase !== 'rest') this.dirty();
    this.drawMe();
    this.drawBall();
    this.drawBird(dt);
    while (this.drops.length < run.drops.length) this.drops.push(this.thing('gota', 0, 0, 12));
    this.drops.forEach((img, i) => {
      const d = run.drops[i];
      img.setVisible(!!d);
      if (d) img.setPosition(d.x, d.y);
    });
    this.coinText.setText(String(run.coins));
    this.hearts.forEach((h, i) => (i < run.lives ? h.clearTint().setAlpha(1) : h.setTintFill(0x4a3657).setAlpha(0.8)));
    this.wallText.setText(`PARED ${run.wall + 1}/${WALLS.length}`);
    this.leftText.setText(`QUEDAN ${run.pieces.reduce((a: number, p: Piece) => a + p.hits, 0)}`);
    const left = Math.ceil(run.left);
    this.timeText.setText(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`).setTint(left < 20 ? 0xff8a6a : 0xffffff);
  }

  private drawMe(): void {
    const { run, me } = this;
    const moving = this.state === 'ride' && Math.abs(this.controls.moveX) > 0.15;
    let frame = `base${Math.floor(this.clock * 2.4) % 2}`;
    if (this.state === 'end') frame = run.phase === 'won' ? `gana${Math.floor(this.clock * 5) % 2}` : 'triste';
    else if (run.slip > 0) frame = 'patina';
    else if (this.clock - this.missAt < 0.9) frame = 'uy';
    else if (this.clock - this.hitAt < 0.2) frame = 'pega';
    else if (moving) frame = `corre${Math.floor(run.x / 17) & 3}`;
    if (me.frame.name !== frame) me.setFrame(frame, false, false);
    me.setX(run.x - this.side * 6).setFlipX(this.side < 0);
    this.shade.setX(run.x);
  }

  private drawBall(): void {
    const { run, ball } = this;
    const on = run.phase === 'play' || run.phase === 'serve';
    ball.setVisible(on).setPosition(run.bx, run.by).setAngle(run.time * 420);
    const v = Math.hypot(run.vx, run.vy) || 1;
    this.trail.forEach((t, i) => t.setVisible(on && run.fire).setPosition(run.bx - (run.vx / v) * (3 + i * 6), run.by - (run.vy / v) * (3 + i * 6)).setAngle(this.clock * 300 + i * 40));
  }

  private drawBird(dt: number): void {
    const { run, bird } = this;
    const p = run.pigeon;
    const { frames, fps } = BIRD.anims.volar;
    bird.setVisible(!!p).setFrame(frames[Math.floor(this.clock * fps) % frames.length]);
    if (!p) return;
    // Espantada, se va para arriba.
    const y = p.gone ? bird.y - dt * 120 : FRONTON.pigeon.y + 2.4 * Math.sin(this.clock * 6);
    bird.setPosition(p.x, y).setFlipX(p.dir < 0);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): FrontonRun {
    return this.run;
  }
}
