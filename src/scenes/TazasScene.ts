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
import { TazasRun, type Taza, type TazasEvent } from '../tazas/TazasRun';
import { RONDAS, TAZAS } from '../tazas/tazasTuning';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'ella'] as const;
const FIELD = 'feria';
const art = (name: (typeof SHEETS)[number] | typeof FIELD) => `tazas-${name}`;
const BARRIO = 'parque-avellaneda';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a8a, 0xffcf3a, 0x4fb8f0, 0x6fd05a, 0xffffff];

const ELLA = { x: 30, y: 126 };
/** Los dibujos de la taza: 64 × 60, apoyados en y = 55; la boca, en y = 22. */
const PIE = 55 / 60;
/** Cuánto sube la tapa al abrirse, y quien viaja al asomarse. */
const SUBE = { tapa: 34, asoma: 15 };

const T = {
  title: 'LAS TAZAS LOCAS',
  how: 'MIRÁ EN QUÉ TAZA VIAJA CADA CHICO Y NO LA PIERDAS DE VISTA.',
  keys: 'DESPUÉS, DESTAPALA: CLIC, O FLECHAS Y ESPACIO\n¡OJO CON EL SORETE! SI LOS ENCONTRÁS, HAY UNA TAZA DE YAPA.',
  touch: 'DESPUÉS, DESTAPALA CON EL DEDO\n¡OJO CON EL SORETE! SI LOS ENCONTRÁS, HAY UNA TAZA DE YAPA.',
  won: '¡QUÉ VISTA DE LINCE!',
  lost: 'SE TERMINÓ EL PASEO',
};

type Img = Phaser.GameObjects.Image;
/** Una taza en la pantalla, de atrás para adelante. */
interface Vista {
  fondo: Img;
  viaja: Img | null;
  frente: Img;
  tapa: Img;
  /** De tapada (0) a destapada (1). */
  abre: number;
}

/**
 * El especial de Parque Avellaneda: seguir con la vista las tazas giratorias
 * (suelto, con ?prueba=tazas, en desarrollo o con ?debug).
 * La mecánica está en src/tazas.
 */
export class TazasScene extends EspecialScene {
  private run!: TazasRun;
  private vistas = new Map<number, Vista>();
  private cursor!: Img;
  private ella!: Img;
  private globos: Img[] = [];
  private coinText!: Phaser.GameObjects.BitmapText;
  private infoText!: Phaser.GameObjects.BitmapText;
  /** La taza señalada (-1: ninguna). */
  private chosen = -1;
  private gesto: { frame: 'gana' | 'susto'; time: number } = { frame: 'gana', time: 0 };

  constructor() {
    super(SCENES.TAZAS);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/tazas/${name}@${scale}.${ext}`;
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
    this.run = new TazasRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { vistas: new Map(), globos: [], chosen: -1, gesto: { frame: 'gana', time: 0 } });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art(FIELD))).setOrigin(0).setDepth(0);
    this.ella = fitToTexture(this.add.image(ELLA.x, ELLA.y, art('ella'), 'mira0')).setOrigin(46 / 108, 129 / 132).setDepth(1);
    this.cursor = this.thing('cursor').setDepth(DEPTH.overlay - 2).setVisible(false);
    this.createHud();
    this.board();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.press(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!isTouchPrimary()) this.chosen = this.under(logicalPoint(p));
    });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => this.key(e));
    this.showIntro({ ...T, y: 146 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private createHud(): void {
    this.add.graphics().setDepth(DEPTH.overlay - 1).fillStyle(0x120c18, 0.62).fillRoundedRect(4, 4, 46, 18, 5).fillRoundedRect(56, 4, 240, 18, 5).fillRoundedRect(302, 4, 62, 18, 5);
    fitToTexture(this.add.image(16, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.infoText = addText(this, 64, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.globos = Array.from({ length: TAZAS.vidas }, (_, i) => this.thing('globo', 315 + i * 18, 13).setDepth(DEPTH.overlay));
    for (const g of this.globos) g.setScale(g.scale * 0.85);
  }

  /** Las tazas de la ronda que toca. */
  private board(): void {
    for (const v of this.vistas.values()) for (const o of [v.fondo, v.viaja, v.frente, v.tapa]) o?.destroy();
    this.vistas.clear();
    this.chosen = -1;
    let chicos = 0;
    for (const z of this.run.tazas) {
      const pie = (frame: string) => this.thing(frame).setOrigin(0.5, PIE);
      const viaja = z.adentro === 'nada' ? null : z.adentro === 'moneda' ? fitToTexture(this.add.image(0, 0, TEX.coin, COIN_SPIN.frames[0])) : pie(z.adentro === 'sorete' ? 'sorete' : (chicos++ + this.run.ronda) % 2 ? 'nena' : 'nene');
      this.vistas.set(z.id, { fondo: pie('fondo'), viaja, frente: pie('taza'), tapa: pie('tapa'), abre: 1 });
    }
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  /** Las de adelante se ven un poco más grandes. */
  private size(z: Taza): number {
    return 1 + ((z.y - TAZAS.centro.y) / TAZAS.radio.y) * 0.12;
  }

  // ---------------------------------------------------------------- jugar

  /** La taza que está abajo del puntero (-1: ninguna); si hay dos, la de adelante. */
  private under({ x, y }: { x: number; y: number }): number {
    const aca = this.run.tazas.filter((z) => {
      const s = this.size(z);
      return Math.abs(x - z.x) < 30 * s && y > z.y - 54 * s && y < z.y + 7 * s;
    });
    return aca.reduce<Taza | null>((a, b) => (a && a.y > b.y ? a : b), null)?.id ?? -1;
  }

  private pick(id: number): void {
    if (this.state !== 'ride' || id < 0) return;
    for (const e of this.run.pick(id)) this.react(e);
  }

  private press(p: Phaser.Input.Pointer): void {
    this.pick(this.under(logicalPoint(p)));
  }

  private key(e: KeyboardEvent): void {
    if (this.state !== 'ride' || !this.run.eligiendo) return;
    const dir = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[e.code];
    if (dir) {
      const aca = this.run.tazas.find((z) => z.id === this.chosen);
      const from = aca ?? { x: TAZAS.centro.x, y: TAZAS.centro.y };
      let best = Infinity;
      for (const z of this.run.tazas) {
        if (z.id === this.chosen || z.abierta) continue;
        const [dx, dy] = [z.x - from.x, (z.y - from.y) * 2];
        const along = dx * dir[0] + dy * dir[1];
        const cost = along + Math.abs(dx * dir[1] + dy * dir[0]) * 1.4;
        if (along > 4 && cost < best) {
          best = cost;
          this.chosen = z.id;
        }
      }
      return;
    }
    if (e.code === 'Space' && !e.repeat) this.pick(this.chosen);
  }

  protected advance(dt: number): void {
    for (const e of this.run.step(dt)) this.react(e);
  }

  private react(e: TazasEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'tapa':
        audio.play('land');
        break;
      case 'pase':
        audio.play('dash');
        break;
      case 'giro':
        audio.play('sweep');
        break;
      case 'elige':
        audio.play('whistle');
        this.shout(run.faltan > 1 ? `¿DÓNDE ESTÁN LOS ${run.faltan}?` : '¿DÓNDE ESTÁ?', 0xffe14d, 1.4);
        break;
      case 'chico':
        audio.play('combo');
        this.say(e.taza, '¡ACÁ!', 0x6fe07a);
        this.sparks(e.taza);
        this.gesto = { frame: 'gana', time: 1.2 };
        break;
      case 'moneda':
        audio.play('coin');
        this.say(e.taza, '+1', 0xffe14d);
        this.sparks(e.taza);
        break;
      case 'sorete':
        audio.play('bleh');
        this.cameras.main.shake(160, 0.004);
        this.say(e.taza, '¡PUAJ!', 0xff8a6a);
        this.gesto = { frame: 'susto', time: 1.4 };
        break;
      case 'nada':
        audio.play('bop');
        this.say(e.taza, run.phase === 'elige' ? 'VACÍA' : 'NADA', 0xffffff);
        if (run.phase === 'elige') this.gesto = { frame: 'susto', time: 1.2 };
        break;
      case 'yapa':
        audio.play('abilityReady');
        this.shout('¡UNA DE YAPA! ¿Y LA MONEDA?', 0xffe14d, 1.5);
        break;
      case 'done':
        audio.play('missionDone');
        this.confetti(12);
        break;
      case 'start':
        audio.play('click');
        this.board();
        break;
      case 'win':
      case 'lose':
        this.finish(e.type === 'win');
        break;
    }
  }

  private say(z: Taza, text: string, color: number): void {
    this.floating(z.x, z.y - 64, text, color);
  }

  private sparks(z: Taza): void {
    for (let k = 0; k < 8; k++) {
      const c = this.thing('chispa', z.x, z.y - 40).setDepth(DEPTH.overlay - 2);
      this.tweens.add({ targets: c, x: z.x + 44 * Math.cos(k * 0.785), y: z.y - 40 + 34 * Math.sin(k * 0.785), alpha: 0, duration: 480, onComplete: () => c.destroy() });
    }
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, x, y, text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 10, alpha: 0, delay: 700, duration: 450, onComplete: () => t.destroy() });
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
      const detail = won ? `GLOBOS: ${run.vidas} · MONEDAS: ${run.coins}` : `RONDAS GANADAS: ${run.ganadas} DE ${RONDAS.length}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 110 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  /** Arma cada taza donde está, con la tapa puesta o levantada. */
  private cups(dt: number): void {
    const { run, clock } = this;
    for (const z of run.tazas) {
      const v = this.vistas.get(z.id);
      if (!v) continue;
      v.abre = Phaser.Math.Clamp(v.abre + (z.abierta ? dt / 0.22 : -dt / 0.3), 0, 1);
      const a = v.abre * v.abre * (3 - 2 * v.abre);
      const s = this.size(z);
      const depth = 10 + z.y * 0.1;
      const salta = z.abierta && z.adentro === 'chico' ? 2.4 * Math.abs(Math.sin(clock * 7 + z.id)) : 0;
      v.fondo.setPosition(z.x, z.y).setDepth(depth);
      v.frente.setPosition(z.x, z.y).setDepth(depth + 0.004);
      v.tapa.setPosition(z.x, z.y - SUBE.tapa * s * a).setDepth(depth + 0.006).setAlpha(1 - a).setVisible(a < 1);
      fitToTexture(v.fondo).setScale(v.fondo.scale * s);
      fitToTexture(v.frente).setScale(v.frente.scale * s);
      fitToTexture(v.tapa).setScale(v.tapa.scale * s);
      if (!v.viaja) continue;
      const coin = z.adentro === 'moneda';
      v.viaja.setVisible(a > 0.02).setDepth(depth + 0.002);
      v.viaja.setPosition(z.x, z.y - (coin ? 28 * s + 20 * a : (SUBE.asoma * a - 12 * (1 - a)) * s - 8) - salta);
      fitToTexture(v.viaja).setScale(v.viaja.scale * (coin ? 1.5 * s : s));
      if (coin) v.viaja.setFrame(COIN_SPIN.frames[Math.floor(clock * 8) % COIN_SPIN.frames.length]);
    }
  }

  protected draw(dt: number): void {
    const { run, clock } = this;
    const over = this.state === 'end';
    this.cups(dt);
    const z = run.tazas.find((o) => o.id === this.chosen);
    this.cursor.setVisible(!over && run.eligiendo && z !== undefined && !z.abierta);
    if (z) this.cursor.setPosition(z.x, z.y - 64 * this.size(z) + 3 * Math.sin(clock * 7));
    this.gesto.time = Math.max(0, this.gesto.time - dt);
    const feliz = over ? run.phase === 'won' : this.gesto.time > 0 && this.gesto.frame === 'gana';
    const susto = over ? run.phase === 'lost' : this.gesto.time > 0 && this.gesto.frame === 'susto';
    this.ella.setFrame(susto ? 'susto' : feliz ? `gana${Math.floor(clock * 5) % 2}` : `mira${Math.floor(clock * 2.4) % 2}`);
    this.globos.forEach((g, i) => g.setAlpha(i < run.vidas ? 1 : 0.25));
    this.coinText.setText(String(run.coins));
    const que = run.phase === 'yapa' ? 'ELEGÍ UNA DE YAPA' : run.phase === 'elige' ? `FALTAN: ${run.faltan}` : run.phase === 'mezcla' ? '¡NO LOS PIERDAS!' : run.phase === 'fin' || run.phase === 'won' ? '¡ENCONTRADOS!' : run.phase === 'lost' ? 'TERMINADA' : '¡MIRÁ BIEN!';
    this.infoText.setText(`RONDA ${run.ronda + 1} DE ${RONDAS.length} · ${que}`);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): TazasRun {
    return this.run;
  }
}
