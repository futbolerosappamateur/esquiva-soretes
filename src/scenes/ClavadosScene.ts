import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { ClavadosRun, type ClavadosEvent, type Entrada } from '../clavados/ClavadosRun';
import { CLAVADOS, SALTOS } from '../clavados/clavadosTuning';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'abuela'] as const;
const PIECES = ['club', 'agua'] as const;
const art = (name: string) => `clavados-${name}`;
const BARRIO = 'floresta';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a8a, 0xffcf3a, 0xff8a3a, 0x6fd05a, 0xffffff];

/** A qué altura de la pantalla está el agua. */
const AGUA = 240;
/** Hasta qué salto se ve la sombra que muestra cómo va a entrar. */
const CON_SOMBRA = 3;
/** El centro del cuerpo y los pies, en los dibujos de la abuela (92 × 96). */
const CENTRO = { estirada: [44 / 92, 58 / 96], bolita: [46 / 92, 74 / 96] } as const;
const PIES = [44 / 92, 93 / 96] as const;
const TECLAS = ['Space', 'ArrowUp', 'KeyW', 'ArrowDown', 'KeyS'];
const ESPERA = { x: 420, y: 8, w: 48, h: 10 };
const cuanto = (vueltas: number) => (vueltas ? `${vueltas} ${vueltas > 1 ? 'VUELTAS' : 'VUELTA'} Y MEDIA` : 'MEDIA VUELTA');

const T = {
  title: 'LOS CLAVADOS DE LA ABUELA',
  how: 'QUE ENTRE DE CABEZA, DERECHITA COMO UN PALO.',
  keys: 'ESPACIO O CLIC: SALTA. MANTENÉ APRETADO: GIRA HECHA BOLITA.\nSOLTÁ Y SE ESTIRA. ¡OJO CON LOS SORETES QUE FLOTAN!',
  touch: 'TOCÁ: SALTA. MANTENÉ APRETADO: GIRA HECHA BOLITA.\nSOLTÁ Y SE ESTIRA. ¡OJO CON LOS SORETES QUE FLOTAN!',
  won: '¡MEDALLA DE ORO!',
  lost: 'NO QUEDAN GORRAS',
};
const DICE: Record<Entrada, [string, number]> = {
  perfecta: ['¡PERFECTO! +1', 0xffe14d],
  buena: ['¡ADENTRO!', 0x8af09a],
  panza: ['¡PANZAZO!', 0xff8a6a],
  corta: ['¡FALTÓ GIRAR!', 0xff8a6a],
  sorete: ['¡PUAJ! ¡UN SORETE!', 0xff8a6a],
};

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Floresta: saltar del trampolín, girar hecha bolita y estirarse a tiempo para entrar
 * de cabeza (suelto, con ?prueba=clavados, en desarrollo o con ?debug).
 * La mecánica está en src/clavados.
 */
export class ClavadosScene extends EspecialScene {
  private run!: ClavadosRun;
  private abuela!: Img;
  private sombra!: Img;
  private trampolin!: Img;
  private soretes: Img[] = [];
  private gorras: Img[] = [];
  private giros: Img[] = [];
  private barra!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.BitmapText;
  private infoText!: Phaser.GameObjects.BitmapText;
  private tecla = false;
  private dedo = false;
  /** Lo que se dobla la tabla después de saltar. */
  private rebote = 0;
  /** La altura del trampolín que se está viendo (sube de a poco). */
  private alto = 0;

  constructor() {
    super(SCENES.CLAVADOS);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/clavados/${name}@${scale}.${ext}`;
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
    this.run = new ClavadosRun(Math.floor(Math.random() * 1e9) + 1);
    Object.assign(this, { soretes: [], gorras: [], giros: [], tecla: false, dedo: false, rebote: 0, alto: this.run.nivel.alto });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art('club'))).setOrigin(0).setDepth(0);
    fitToTexture(this.add.image(150, AGUA - 8, art('agua'))).setOrigin(0).setDepth(20).setAlpha(0.86);
    this.trampolin = this.thing('trampolin').setOrigin(0, 24 / 40).setDepth(8);
    this.sombra = fitToTexture(this.add.image(CLAVADOS.caida, AGUA, art('abuela'), 'estirada')).setOrigin(...CENTRO.estirada).setDepth(21).setTintFill(0x123a7a).setAlpha(0.34);
    this.abuela = fitToTexture(this.add.image(0, 0, art('abuela'), 'lista0')).setDepth(10);
    this.soretes = [0, 1].map((i) => this.thing('sorete0').setOrigin(0.5, 41 / 46).setDepth(18 + i));
    this.createHud();
    const suelta = () => (this.dedo = false);
    this.input.on('pointerdown', () => (this.dedo = this.state === 'ride'));
    this.input.on('pointerup', suelta).on('pointerupoutside', suelta);
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (TECLAS.includes(e.code) && this.state === 'ride') this.tecla = true;
    });
    this.input.keyboard?.on('keyup', (e: KeyboardEvent) => {
      if (TECLAS.includes(e.code)) this.tecla = false;
    });
    this.showIntro({ ...T, y: 190 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  protected onPause(): void {
    this.tecla = this.dedo = false;
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1).fillStyle(0x120c18, 0.62);
    g.fillRoundedRect(4, 4, 42, 18, 5).fillRoundedRect(50, 4, 226, 18, 5).fillRoundedRect(280, 4, 52, 18, 5).fillRoundedRect(336, 4, 70, 18, 5).fillRoundedRect(410, 4, 66, 18, 5);
    fitToTexture(this.add.image(15, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 26, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.infoText = addText(this, 57, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.giros = [0, 1].map((i) => this.thing('giro', 297 + i * 18, 13).setDepth(DEPTH.overlay));
    this.gorras = Array.from({ length: CLAVADOS.vidas }, (_, i) => this.thing('gorra', 350 + i * 21, 13).setDepth(DEPTH.overlay));
    this.barra = this.add.graphics().setDepth(DEPTH.overlay);
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  protected advance(dt: number): void {
    for (const e of this.run.step(dt, this.tecla || this.dedo)) this.react(e);
  }

  private react(e: ClavadosEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'salta':
        if (e.silbato) {
          audio.play('whistle');
          this.floating(CLAVADOS.salida + 20, AGUA - run.nivel.alto - 62, '¡VAMOS, ABUELA!', 0xffffff);
        }
        audio.play('jump');
        this.rebote = 1;
        break;
      case 'bolita':
        audio.play('dash');
        break;
      case 'vuelta':
        audio.play('combo', e.n);
        break;
      case 'entra':
        this.entra(e.como, e.yapa);
        break;
      case 'start':
        audio.play('click');
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private entra(como: Entrada, yapa: boolean): void {
    const bien = como === 'perfecta' || como === 'buena';
    const fina = como === 'perfecta';
    const x = CLAVADOS.caida;
    const ola = this.thing(fina ? 'chapuzon0' : 'chapuzon1', x, AGUA + 4).setOrigin(0.5, 1).setDepth(19);
    const { scale } = ola;
    ola.setScale(scale * 0.4, scale * 0.2);
    this.tweens.add({ targets: ola, scaleX: scale * (como === 'buena' ? 0.8 : 1), scaleY: scale * (como === 'buena' ? 0.8 : 1), duration: 150, ease: 'Quad.out', yoyo: true, hold: 130, onComplete: () => ola.destroy() });
    audio.play('splash');
    const [texto, color] = DICE[como];
    this.floating(x, AGUA - 62, texto, color, 2);
    if (yapa) this.floating(x, AGUA - 40, '¡Y UNA VUELTA DE MÁS!', 0xffffff);
    if (fina) audio.play('coin');
    if (bien) {
      audio.play('star', fina ? 2 : 0);
      if (fina) this.confetti(10);
    } else {
      audio.play(como === 'sorete' ? 'splat' : 'scared');
      this.cameras.main.shake(180, 0.005);
    }
  }

  private floating(x: number, y: number, text: string, color: number, scale = 1): void {
    const t = addText(this, Phaser.Math.Clamp(x, 70, GAME_WIDTH - 80), Math.max(34, y), text, { depth: DEPTH.effects, origin: 0.5, color, scale });
    this.tweens.add({ targets: t, y: t.y - 12, alpha: 0, delay: 900, duration: 400, onComplete: () => t.destroy() });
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
      const detail = won ? `SALTOS PERFECTOS: ${run.coins} · GORRAS: ${run.vidas}` : `SALTOS LOGRADOS: ${run.ganados} DE ${SALTOS.length}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 110 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run, clock } = this;
    const { nivel } = run;
    const enTabla = run.phase === 'tabla';
    // Al cambiar de salto el trampolín sube (o baja) con la abuela arriba.
    this.alto += (nivel.alto - this.alto) * (1 - Math.exp(-7 * dt));
    if (!enTabla) this.alto = nivel.alto;
    this.rebote = Math.max(0, this.rebote - dt * 1.3);
    const tabla = AGUA - this.alto;
    this.trampolin.setPosition(18, tabla + 1).setRotation(0.05 * this.rebote * Math.sin(this.rebote * 26));
    this.dibujarAbuela(tabla);
    this.sombra.setVisible(run.phase === 'aire' && run.salto < CON_SOMBRA).setRotation(run.final * Math.PI * 2);
    const van = run.soretes();
    // Mientras festeja un salto siguen los de ese salto; los que no van, se hunden.
    this.soretes.forEach((s, i) => {
      const hay = i < van.length;
      s.setVisible(hay);
      if (hay) s.setPosition(van[i], AGUA + 2 + 1.5 * Math.sin(clock * 2.4 + i * 2)).setRotation(0.06 * Math.sin(clock * 1.9 + i)).setFrame(`sorete${Math.floor(clock * 2 + i * 0.7) % 4 === 0 ? 1 : 0}`);
    });
    this.gorras.forEach((g, i) => g.setAlpha(i < run.vidas ? 1 : 0.25));
    this.giros.forEach((g, i) => {
      g.setVisible(i < nivel.vueltas);
      const dada = (run.phase === 'aire' || run.phase === 'agua' || run.phase === 'won') && run.giro >= i + 1;
      g.setAlpha(dada ? 1 : 0.35).setTint(dada ? 0xffe14d : 0xffffff);
    });
    this.coinText.setText(String(run.coins));
    const k = run.paciencia;
    const poca = k < 0.3;
    this.barra.clear().lineStyle(1, 0xffffff, 1).strokeRoundedRect(ESPERA.x, ESPERA.y, ESPERA.w, ESPERA.h, 2);
    if (!poca || Math.floor(clock * 6) % 2) this.barra.fillStyle(poca ? 0xff5a4a : 0x8af09a, 1).fillRect(ESPERA.x + 2, ESPERA.y + 2, (ESPERA.w - 4) * k, ESPERA.h - 4);
    this.infoText.setText(`SALTO ${run.salto + 1} DE ${SALTOS.length} · ${cuanto(nivel.vueltas)}`);
  }

  private dibujarAbuela(tabla: number): void {
    const { run, clock, abuela } = this;
    const { caida, salida } = CLAVADOS;
    if (run.phase === 'tabla') {
      abuela.setFrame(`lista${Math.floor(clock * 2.4) % 2}`).setOrigin(...PIES).setPosition(salida - 6, tabla + 1).setRotation(0).setDepth(10).setVisible(true).setAlpha(1);
      return;
    }
    if (run.phase === 'aire') {
      abuela.setFrame(run.bolita ? 'bolita' : 'estirada').setOrigin(...CENTRO[run.bolita ? 'bolita' : 'estirada']).setPosition(run.x, AGUA - run.h).setRotation(run.giro * Math.PI * 2);
      return;
    }
    // Ya en el agua: se hunde y después asoma para ver qué tal estuvo.
    const t = this.state === 'end' ? clock : run.t;
    const bien = run.phase === 'won' || run.ultima === 'perfecta' || run.ultima === 'buena';
    if (t < 0.3) {
      abuela.setDepth(15).setPosition(caida, AGUA - CLAVADOS.manos + t * 190).setAlpha(1 - t * 2);
      return;
    }
    const sube = Math.min(1, Math.max(0, (t - 0.55) / 0.3));
    abuela.setFrame(bien ? `gana${Math.floor(clock * 5) % 2}` : 'susto').setOrigin(...PIES).setRotation(0).setDepth(15).setAlpha(sube > 0 ? 1 : 0).setPosition(caida, AGUA + 70 - 42 * sube + 1.4 * Math.sin(clock * 3));
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): ClavadosRun {
    return this.run;
  }
}
