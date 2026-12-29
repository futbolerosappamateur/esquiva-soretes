import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { ImanRun, type ImanEvent } from '../iman/ImanRun';
import { IMAN, THROWS } from '../iman/imanTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'bichos', 'yo'] as const;
const PIECES_ART = ['costa', 'agua', 'lecho'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof PIECES_ART)[number]) => `iman-${name}`;
const BARRIO = 'nunez';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a4a, 0xffd23f, 0x6fd0e0, 0xffffff, 0x6fe07a];
/** Los mismos números que scripts/iman/generar-iman.mjs: el agua empieza a esta altura de la costa. */
const COAST = { water: 206, h: 230, tile: 240 };
/** Quien tira la soga, en la punta del muelle, y el tarro donde va la chatarra. */
const ME = { x: 282, y: -36, hand: { x: -17, y: -31 } };
const BIN = { x: 396, y: -60 };
/** Lo que se ve abajo del imán cuando toca el fondo. */
const BED = 60;

const T = {
  title: 'LA PESCA CON IMÁN',
  how: 'SACÁ LA CHATARRA DEL RÍO, SIN MOLESTAR A LOS PECES',
  keys: 'FLECHAS: MOVÉS EL IMÁN · BAJANDO, ESQUIVÁ A TODOS\nSUBIENDO SE PEGA LO QUE TOCÁS · ESPACIO: ¡IMANTAZO!',
  touch: 'DEDO APOYADO: LLEVÁS EL IMÁN · BAJANDO, ESQUIVÁ A TODOS\nSUBIENDO SE PEGA LO QUE TOCÁS · UN TOQUE: ¡IMANTAZO!',
  won: '¡RÍO LIMPIO!',
  lost: '¡POCA CHATARRA!',
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Núñez: la pesca con imán en la Costanera (suelto, con
 * ?prueba=iman, en desarrollo o con ?debug). La mecánica está en src/iman;
 * acá sólo se dibuja, suena y se toca.
 */
export class ImanScene extends EspecialScene {
  private run!: ImanRun;
  private me!: Img;
  private magnet!: Img;
  private rope!: Phaser.GameObjects.Graphics;
  private ring!: Phaser.GameObjects.Graphics;
  /** La chatarra y las monedas de esta tirada, por número. */
  private junk: Img[] = [];
  private coinViews: Phaser.GameObjects.Sprite[] = [];
  private swimmers: Img[] = [];
  /** Lo propio de cada tirada: el lecho y las algas. */
  private bed: Img[] = [];
  private hud!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.BitmapText;
  private throwText!: Phaser.GameObjects.BitmapText;
  private kgText!: Phaser.GameObjects.BitmapText;
  private stateText!: Phaser.GameObjects.BitmapText;
  private asked = false;
  private scroll = -COAST.water;
  private bubble = 0;

  constructor() {
    super(SCENES.IMAN);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/iman/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of PIECES_ART) if (!this.textures.exists(art(name))) this.load.image(art(name), url(name));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const key of PIECES_ART.map(art)) this.textures.get(key).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const key of [...SHEETS, ...PIECES_ART].map(art)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new ImanRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { junk: [], coinViews: [], swimmers: [], bed: [], asked: false, scroll: -COAST.water, bubble: 0 });
    this.startSpecial('pausa');
    this.input.on('pointerdown', () => (this.asked = this.state === 'ride'));
    this.createRiver();
    this.createHud();
    this.fill();
    this.showIntro({ ...T, y: 62 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private piece(name: (typeof PIECES_ART)[number], y: number, depth: number): Img {
    return fitToTexture(this.add.image(0, y, art(name))).setOrigin(0).setDepth(depth);
  }
  private thing(frame: string, x = 0, y = 0, depth = 10): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame)).setDepth(depth);
  }
  private bug(frame: string, x = 0, y = 0, depth = 12): Img {
    return fitToTexture(this.add.image(x, y, art('bichos'), frame)).setDepth(depth);
  }

  private createRiver(): void {
    this.piece('costa', -COAST.water, 1);
    const deepest = Math.max(...THROWS.map((t) => t.depth)) + BED;
    // Cada vez más oscuro, para abajo.
    const [light, dark] = [Phaser.Display.Color.ValueToColor(0xffffff), Phaser.Display.Color.ValueToColor(0x6a86b8)];
    const tone = (y: number) => {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(light, dark, 100, Phaser.Math.Clamp((y / deepest) * 100, 0, 100));
      return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
    };
    const first = COAST.h - COAST.water;
    for (let y = first; y < deepest; y += COAST.tile) {
      const [top, bottom] = [tone(y - first), tone(y - first + COAST.tile)];
      this.piece('agua', y, 0).setTint(top, top, bottom, bottom);
    }
    this.rope = this.add.graphics().setDepth(18);
    this.ring = this.add.graphics().setDepth(19);
    this.me = fitToTexture(this.add.image(ME.x, ME.y, art('yo'), 'suelta')).setOrigin(28 / 66, 67 / 72).setDepth(17).setFlipX(true);
    this.me.setOrigin(1 - 28 / 66, 67 / 72);
    this.magnet = this.thing('iman', 0, 0, 20);
  }

  /** Lo que hay en el río en esta tirada. */
  private fill(): void {
    const { run } = this;
    for (const o of [...this.junk, ...this.coinViews, ...this.swimmers, ...this.bed]) o.destroy();
    const { depth } = run.shape;
    this.junk = run.junk.map((j) => this.thing(j.kind, j.x, j.y, j.big ? 9 : 8).setAngle(j.big ? 0 : ((j.id * 47) % 60) - 30));
    this.coinViews = run.coinsLeft.map((c) => fitToTexture(this.add.sprite(c.x, c.y, TEX.coin)).setDepth(11).play({ key: COIN_SPIN.key, startFrame: c.id % 4 }));
    this.swimmers = run.swimmers.map((s) => this.bug(s.kind === 'pez' ? `pez${s.look}0` : 'sorete', s.x, s.y));
    this.bed = [
      this.piece('lecho', depth - 30, 7),
      ...[24, 96, 150, 330, 392, 456].map((x, i) => this.bug(`alga${i % 2}`, x, depth + 14, 6).setOrigin(0.5, 1).setFlipX(i % 3 === 0)),
      ...Array.from({ length: Math.floor(depth / 260) }, (_, i) => this.bug(`alga${i % 2}`, i % 2 ? 8 : GAME_WIDTH - 8, 250 + i * 260, 6).setAngle(i % 2 ? 62 : -62)),
    ];
  }

  private createHud(): void {
    const box = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 1);
    box.fillStyle(0x120c18, 0.62).fillRoundedRect(4, 4, 48, 20, 5).fillRoundedRect(58, 4, 82, 20, 5).fillRoundedRect(146, 4, 128, 20, 5).fillRoundedRect(280, 4, 150, 20, 5);
    fitToTexture(this.add.image(16, 14, TEX.coin, COIN_SPIN.frames[0])).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 27, 14, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.throwText = addText(this, 99, 14, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.kgText = addText(this, 210, 14, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.stateText = addText(this, 355, 14, '', { ...HUD, origin: 0.5, color: 0xffffff });
    this.hud = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay - 0.5);
  }

  protected starImage(x: number, y: number): Img {
    return this.bug('estrella', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number, press: boolean): void {
    const finger = this.input.manager.pointers.find((p) => p.isDown);
    const to = finger ? finger.x / this.cameras.main.zoom : null;
    const act = press || this.asked;
    this.asked = false;
    for (const e of this.run.step(dt, { x: this.controls.moveX, to: to === null ? null : this.logicalX(to), act })) this.react(e);
  }
  /** El dedo, en unidades del juego (sin contar para dónde mira la cámara). */
  private logicalX(x: number): number {
    return (x / this.scale.width) * GAME_WIDTH * this.cameras.main.zoom;
  }

  private react(e: ImanEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'knock': {
        audio.play('scared');
        this.cameras.main.shake(140, 0.005);
        const text = e.last ? '¡TERCER GOLPE! ¡PARA ARRIBA!' : e.by.kind === 'pez' ? '¡CUIDADO CON EL PEZ!' : '¡PUAJ!';
        this.floating(run.x, run.y - 26, text, 0xffb08a);
        this.spray(run.x, run.y, 5);
        break;
      }
      case 'bottom':
        audio.play('land');
        this.cameras.main.shake(160, 0.004);
        this.floating(run.x, run.y - 30, '¡AL FONDO!', 0x6fe07a);
        break;
      case 'stick':
        audio.play(e.junk.big ? 'abilityReady' : 'plate');
        this.junk[e.junk.id].setDepth(21 - run.held.length / 100);
        this.floating(run.x, run.y - 24, `+${e.junk.kg} KG`, e.junk.big ? 0xffe14d : 0xffffff);
        break;
      case 'full':
        this.floating(run.x, run.y - 24, '¡NO ENTRA MÁS!', 0xffe14d);
        break;
      case 'splat': {
        audio.play('splat');
        this.swimmers[e.poop.id].setVisible(false);
        const stain = this.bug('mancha', e.poop.x, e.poop.y, 22);
        this.tweens.add({ targets: stain, alpha: 0, scale: stain.scale * 1.4, delay: 350, duration: 500, onComplete: () => stain.destroy() });
        this.floating(run.x, run.y - 24, e.lost ? `¡PUAJ! -${e.lost.kg} KG` : '¡PUAJ!', 0xffb08a);
        if (e.lost) {
          const img = this.junk[e.lost.id];
          this.tweens.add({ targets: img, y: img.y + 150, x: img.x + 30, angle: 260, alpha: 0, duration: 1100, ease: 'Quad.In', onComplete: () => img.setVisible(false) });
        }
        break;
      }
      case 'coin':
        audio.play('coin', run.coins % 8);
        this.coinViews[e.coin.id].setVisible(false);
        break;
      case 'pulse':
        audio.play('dash');
        break;
      case 'out':
        this.unload(e.kg);
        break;
      case 'throw':
        audio.play('splash');
        this.fill();
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  /** Lo pescado vuela al tarro del muelle. */
  private unload(kg: number): void {
    audio.play(kg > 0 ? 'missionDone' : 'land');
    this.spray(this.run.x, 0, 10);
    this.shout(kg > 0 ? `¡${kg} KILOS!` : '¡NADA!', kg > 0 ? 0x6fe07a : 0xffb08a, 2);
    this.run.held.forEach((j, i) => {
      const img = this.junk[j.id].setDepth(30);
      this.tweens.add({ targets: img, x: BIN.x, y: BIN.y - 40, angle: 360, scale: img.scale * 0.7, delay: i * 70, duration: 420, ease: 'Quad.Out', onComplete: () => this.tweens.add({ targets: img, y: BIN.y, alpha: 0, duration: 180, onComplete: () => img.setVisible(false) }) });
    });
  }

  private spray(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const drop = this.bug(y > 20 ? 'burbuja' : 'gota', x + (Math.random() - 0.5) * 30, y, 23);
      this.tweens.add({ targets: drop, x: drop.x + (Math.random() - 0.5) * 60, y: y - 26 - Math.random() * 34, alpha: 0, duration: 500 + Math.random() * 400, ease: 'Quad.Out', onComplete: () => drop.destroy() });
    }
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, 0, y, text, { depth: DEPTH.effects, origin: 0.5, color });
    t.setX(Phaser.Math.Clamp(x, t.width / 2 + 6, GAME_WIDTH - t.width / 2 - 6));
    // Acompaña al imán, que no se queda quieto.
    this.tweens.add({ targets: t, y: y + (this.run.phase === 'down' ? 44 : -70), duration: 900, onComplete: () => t.destroy() });
    this.tweens.add({ targets: t, alpha: 0, delay: 600, duration: 300 });
  }

  private finish(won: boolean): void {
    const { run } = this;
    this.end({ won, stars: run.stars, score: run.score, coins: run.coins, time: run.time });
    audio.play(won ? 'victory' : 'gameOver');
    if (won) {
      for (let i = 0; i < 40; i++) {
        const bit = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10, TEX.fx, FX_FRAMES.confetti)).setScrollFactor(0).setTint(CONFETTI[i % CONFETTI.length]).setDepth(DEPTH.effects);
        this.tweens.add({ targets: bit, y: 290, angle: 500, delay: Math.random() * 500, duration: 1300 + Math.random() * 1300, onComplete: () => bit.destroy() });
      }
    }
    this.time.delayedCall(2000, () => {
      const detail = won ? `KILOS: ${run.kg} · COSAS: ${run.pieces} · TESOROS: ${run.treasures} DE ${THROWS.length}` : `SACASTE ${run.kg} KILOS Y HACÍAN FALTA ${IMAN.goal}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 96 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run, clock } = this;
    const moving = run.phase === 'down' || run.phase === 'up';
    const diving = moving && this.state !== 'intro';
    // Bajando se mira para abajo; subiendo, para arriba.
    const want = !diving ? -COAST.water : Phaser.Math.Clamp(run.y - (run.phase === 'down' ? 78 : 188), -COAST.water, run.shape.depth + BED - GAME_HEIGHT);
    if (this.state !== 'paused') this.scroll += (want - this.scroll) * Math.min(1, dt * (diving ? 3.4 : 4.5));
    this.cameras.main.setScroll(0, this.scroll);

    this.magnet.setPosition(run.x, run.y + (diving ? 0 : 1.5 * Math.sin(clock * 3)));
    this.magnet.setAngle(Phaser.Math.Clamp(run.vx * 0.09, -20, 20)).setFrame(run.phase === 'up' ? 'prendido' : 'iman').setVisible(this.state !== 'end');
    this.magnet.setAlpha(run.safe > 0 && moving && clock % 0.16 < 0.07 ? 0.5 : 1);
    this.drawRope();
    this.drawJunk(dt);
    run.swimmers.forEach((s, i) => {
      const img = this.swimmers[i];
      if (!img || s.gone) return;
      img.setPosition(s.x, s.y + 2 * Math.sin(clock * 2 + i));
      if (s.kind === 'pez') img.setFrame(`pez${s.look}${Math.floor(clock * 5 + i) % 2}`).setFlipX(s.vx < 0);
      else img.setAngle(7 * Math.sin(clock * 1.7 + i));
    });
    run.coinsLeft.forEach((c, i) => this.coinViews[i]?.setY(c.y + 2 * Math.sin(clock * 2.6 + i)));
    this.me.setFrame(this.state === 'end' ? (run.phase === 'won' ? `gana${Math.floor(clock * 5) % 2}` : 'triste') : run.phase === 'up' ? `tira${Math.floor(clock * 4) % 2}` : 'suelta');
    this.bubble -= dt;
    if (diving && this.state === 'ride' && this.bubble <= 0 && run.y > 40) {
      this.bubble = 0.35;
      this.spray(run.x, run.y - 10, 1);
    }
    this.drawHud();
  }

  private drawRope(): void {
    const { rope, run } = this;
    rope.clear();
    if (this.state === 'end') return;
    const from = new Phaser.Math.Vector2(ME.x + ME.hand.x, ME.y + ME.hand.y);
    const to = new Phaser.Math.Vector2(this.magnet.x - Math.sin(this.magnet.rotation) * -15, this.magnet.y - 15);
    // La soga queda un poco atrás cuando el imán va de costado.
    const curve = new Phaser.Curves.QuadraticBezier(from, new Phaser.Math.Vector2(to.x - run.vx * 0.16, Math.max(from.y + 4, to.y - 110)), to);
    const points = curve.getPoints(20);
    rope.lineStyle(3.2, 0x8a5a2a, 1).strokePoints(points).lineStyle(1.8, 0xf0c888, 1).strokePoints(points);
  }

  private drawJunk(dt: number): void {
    const { run, clock, ring } = this;
    const held = new Map(run.held.map((j, i) => [j.id, i]));
    const k = Math.min(1, dt * 14);
    if (run.phase === 'up')
      run.junk.forEach((j) => {
        const img = this.junk[j.id];
        const i = held.get(j.id);
        if (j.state === 'river') img.setPosition(j.x, j.y);
        else if (i !== undefined) {
          // Colgadas en racimo, abajo del imán.
          const row = Math.floor(i / 3);
          const x = run.x + ((i % 3) - 1) * 15 + (row % 2) * 6 - run.vx * 0.012 * row;
          const y = run.y + 21 + row * 12 + (j.big ? 10 : 0);
          img.setPosition(img.x + (x - img.x) * k, img.y + (y - img.y) * Math.min(1, dt * 26));
        }
      });
    else if (run.phase === 'down') for (const j of run.junk) if (!j.big) this.junk[j.id].setY(j.y + 1.6 * Math.sin(clock * 1.6 + j.id));
    ring.clear();
    if (run.pulsing <= 0) return;
    const t = 1 - run.pulsing / IMAN.pulse.time;
    for (const d of [0, 0.34]) {
      const u = (t + d) % 1;
      ring.lineStyle(3, 0xffe14d, 0.9 * u).strokeCircle(run.x, run.y, IMAN.pulse.r * (1 - u) + 10);
    }
  }

  private drawHud(): void {
    const { run, hud } = this;
    this.coinText.setText(String(run.coins));
    this.throwText.setText(`TIRADA ${run.throwN + 1}/${THROWS.length}`);
    const up = run.phase === 'up';
    this.kgText.setText(`KILOS ${run.kg}${up && run.load ? `+${run.load}` : ''} DE ${IMAN.goal}`).setTint(run.kg + (up ? run.load : 0) >= IMAN.goal ? 0x6fe07a : 0xffffff);
    hud.clear();
    if (run.phase === 'down') {
      this.stateText.setText(`GOLPES ${run.knocks}/${IMAN.knocks}`).setTint(run.knocks + 1 >= IMAN.knocks ? 0xff8a6a : 0xffffff);
    } else if (up) {
      const ready = 1 - run.charge / IMAN.pulse.every;
      hud.fillStyle(ready >= 1 ? 0xd89a1a : 0x4a5a8a, 1).fillRoundedRect(283, 7, Math.max(6, 144 * ready), 14, 3);
      this.stateText.setText('¡IMANTAZO!').setTint(ready >= 1 ? 0xffffff : 0xb9a6cc);
    } else this.stateText.setText('');
    // Qué tan hondo va.
    hud.fillStyle(0x120c18, 0.5).fillRoundedRect(468, 36, 6, 200, 3).fillStyle(0xff5a4a, 1).fillCircle(471, 40 + 192 * (run.y / run.shape.depth), 4.4);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): ImanRun {
    return this.run;
  }
}
