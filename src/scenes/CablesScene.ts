import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { CablesRun, type CablesEvent } from '../cables/CablesRun';
import { CABLES, TABLEROS } from '../cables/cablesTuning';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'ella'] as const;
const FIELD = 'taller';
const art = (name: string) => `cables-${name}`;
const BARRIO = 'villa-soldati';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff5a8a, 0xffcf3a, 0x4fb8f0, 0x6fd05a, 0xffffff];

const ELLA = { x: 84, y: 262 };
/** El centro del tablero, lo más que ocupa y lo más grande que puede ser un casillero. */
const TABLERO = { x: 322, y: 149, lado: 232, casilla: 54 };
/** El casillero de los dibujos, en unidades del juego. */
const DIBUJO = 48;
const RELOJ = { x: 420, y: 8, w: 48, h: 10 };
/** Cada color tiene su aparato (y su figurita, para quien no distingue los colores). */
const COLORES = [0xf0503c, 0xffc828, 0x4a86f8, 0x52bc4c, 0xa868f4, 0xff8cc4, 0xfdfaf4];
const NOMBRES = ['LA LÁMPARA', 'LA RADIO', 'EL VENTILADOR', 'LA TELE', 'LA LICUADORA', 'LA TOSTADORA', 'LA PAVA'];

const T = {
  title: 'EL ENREDO DE CABLES',
  how: 'UNÍ CADA APARATO CON EL ENCHUFE DE SU COLOR.',
  keys: 'ARRASTRÁ CON EL MOUSE, O FLECHAS Y ESPACIO PARA AGARRAR\nLOS CABLES NO SE CRUZAN. ¡NI PASAN POR UN SORETE!',
  touch: 'ARRASTRÁ EL DEDO DESDE CADA APARATO\nLOS CABLES NO SE CRUZAN. ¡NI PASAN POR UN SORETE!',
  won: '¡SE HIZO LA LUZ!',
  lost: 'NO QUEDAN FUSIBLES',
};

type Img = Phaser.GameObjects.Image;
interface Punta {
  img: Img;
  par: number;
  aparato: boolean;
}

/**
 * El especial de Villa Soldati: tender los cables de cada aparato sin que se
 * crucen (suelto, con ?prueba=cables, en desarrollo o con ?debug).
 * La mecánica está en src/cables.
 */
export class CablesScene extends EspecialScene {
  private run!: CablesRun;
  private ella!: Img;
  private cursor!: Img;
  private pisos: Img[] = [];
  private tramos: Img[] = [];
  private puntas: Punta[] = [];
  private soretes: Img[] = [];
  private cintas: Img[] = [];
  private fusibles: Img[] = [];
  private barra!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.BitmapText;
  private infoText!: Phaser.GameObjects.BitmapText;
  private dicho: Phaser.GameObjects.BitmapText | null = null;
  /** El casillero elegido con las flechas, y si se está jugando así. */
  private elegido = 0;
  private teclado = false;
  private gesto: { frame: 'gana' | 'susto'; time: number } = { frame: 'gana', time: 0 };

  constructor() {
    super(SCENES.CABLES);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/cables/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    if (!this.textures.exists(art(FIELD))) this.load.image(art(FIELD), url(FIELD));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    this.textures.get(art(FIELD)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const name of [...SHEETS, FIELD]) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new CablesRun(Math.floor(Math.random() * 1e9) + 1);
    Object.assign(this, { pisos: [], tramos: [], puntas: [], soretes: [], cintas: [], fusibles: [], dicho: null, teclado: false, gesto: { frame: 'gana', time: 0 } });
    this.startSpecial('pausa');
    fitToTexture(this.add.image(0, 0, art(FIELD))).setOrigin(0).setDepth(0);
    this.ella = fitToTexture(this.add.image(ELLA.x, ELLA.y, art('ella'), 'mira0')).setOrigin(78 / 184, 221 / 224).setDepth(30);
    this.cursor = this.thing('cursor').setDepth(20).setVisible(false);
    this.createHud();
    this.armar();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.press(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.move(p));
    this.input.on('pointerup', () => {
      if (!this.teclado) this.run.soltar();
    });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => this.key(e));
    this.showIntro({ ...T, y: 112 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private createHud(): void {
    const g = this.add.graphics().setDepth(DEPTH.overlay - 1).fillStyle(0x120c18, 0.62);
    g.fillRoundedRect(4, 4, 42, 18, 5).fillRoundedRect(50, 4, 250, 18, 5).fillRoundedRect(304, 4, 92, 18, 5).fillRoundedRect(400, 4, 76, 18, 5);
    fitToTexture(this.add.image(15, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 26, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.infoText = addText(this, 57, 13, '', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.fusibles = Array.from({ length: CABLES.vidas }, (_, i) => this.thing('fusible', 323 + i * 26, 13).setDepth(DEPTH.overlay));
    this.thing('reloj', 410, 13).setDepth(DEPTH.overlay);
    this.barra = this.add.graphics().setDepth(DEPTH.overlay);
  }

  private get lado(): number {
    return Math.min(TABLERO.casilla, Math.floor(TABLERO.lado / this.run.n));
  }
  private at(c: number): { x: number; y: number } {
    const { n } = this.run;
    return { x: TABLERO.x + ((c % n) - (n - 1) / 2) * this.lado, y: TABLERO.y + (Math.floor(c / n) - (n - 1) / 2) * this.lado };
  }
  /** El casillero de un punto de la pantalla (-1: afuera; `cerca`: el del borde, si se pasó). */
  private lugar(px: number, py: number, cerca = false): number {
    const { n } = this.run;
    let x = Math.floor((px - TABLERO.x) / this.lado + n / 2);
    let y = Math.floor((py - TABLERO.y) / this.lado + n / 2);
    if (cerca) [x, y] = [Phaser.Math.Clamp(x, 0, n - 1), Phaser.Math.Clamp(y, 0, n - 1)];
    return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x;
  }
  /** Un dibujo de un casillero, del tamaño que tienen en este tablero. */
  private enCasilla(frame: string, c: number, depth: number): Img {
    const { x, y } = this.at(c);
    const img = this.thing(frame, x, y).setDepth(depth);
    return img.setScale((img.scale * this.lado) / DIBUJO);
  }

  /** El tablero que toca: los pisos, los soretes, los aparatos y sus enchufes. */
  private armar(): void {
    const { run } = this;
    for (const o of [...this.pisos, ...this.tramos, ...this.soretes, ...this.cintas, ...this.puntas.map((p) => p.img)]) {
      this.tweens.killTweensOf(o);
      o.destroy();
    }
    const todos = Array.from({ length: run.n * run.n }, (_, c) => c);
    this.pisos = todos.map((c) => this.enCasilla(`piso${((c % run.n) + Math.floor(c / run.n)) % 2}`, c, 2));
    this.tramos = todos.map((c) => this.enCasilla('c5', c, 5).setVisible(false));
    this.soretes = [...run.soretes].map((c) => this.enCasilla('sorete0', c, 8));
    this.puntas = run.pares.flatMap((p, par) => [
      { img: this.enCasilla(`aparato${run.colores[par]}off`, p.aparato, 9), par, aparato: true },
      { img: this.enCasilla(`enchufe${run.colores[par]}`, p.enchufe, 9), par, aparato: false },
    ]);
    this.cintas = [];
    this.elegido = run.pares[0].aparato;
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  // ---------------------------------------------------------------- jugar

  private press(p: Phaser.Input.Pointer): void {
    if (this.state !== 'ride') return;
    this.teclado = false;
    const c = this.lugar(p.worldX, p.worldY);
    if (c >= 0 && this.run.tomar(c)) audio.play('click');
  }

  private move(p: Phaser.Input.Pointer): void {
    if (this.state !== 'ride' || this.teclado || !p.isDown || this.run.activo < 0) return;
    for (const e of this.run.hacia(this.lugar(p.worldX, p.worldY, true))) this.react(e);
  }

  private key(e: KeyboardEvent): void {
    if (this.state !== 'ride' || this.run.phase !== 'juega') return;
    const { run } = this;
    const { n } = run;
    const hacia = ({ ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] } as Record<string, [number, number] | undefined>)[e.code];
    if (hacia) {
      e.preventDefault();
      if (!this.teclado) run.soltar();
      this.teclado = true;
      const [x, y] = [(this.elegido % n) + hacia[0], Math.floor(this.elegido / n) + hacia[1]];
      if (x < 0 || y < 0 || x >= n || y >= n) return;
      const c = y * n + x;
      if (run.activo >= 0) {
        for (const q of run.mover(c)) this.react(q);
        if (run.phase !== 'juega') return;
        // Si no pudo pasar, la mano se queda donde está; si llegó, queda en la punta.
        this.elegido = run.activo >= 0 ? run.mano : c;
      } else this.elegido = c;
    } else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
      e.preventDefault();
      this.teclado = true;
      if (run.activo >= 0) run.soltar();
      else if (run.tomar(this.elegido)) audio.play('click');
    }
  }

  protected advance(dt: number): void {
    for (const e of this.run.step(dt)) this.react(e);
  }

  private react(e: CablesEvent): void {
    const { run } = this;
    switch (e.type) {
      case 'paso':
        audio.play('click');
        break;
      case 'corta': {
        const { x, y } = this.at(e.lugar);
        audio.play('scared');
        this.floating(x, y - 10, '¡CORTADO!', 0xff8a6a);
        break;
      }
      case 'conecta': {
        audio.play('checkpoint');
        this.decir(`¡ANDA ${NOMBRES[run.colores[e.par]]}!`, 0xffffff);
        this.saltito(e.par);
        break;
      }
      case 'salta':
        audio.play('splat');
        this.cameras.main.shake(200, 0.005);
        this.cameras.main.flash(260, 255, 240, 180);
        this.gesto = { frame: 'susto', time: 1.5 };
        break;
      case 'ayuda': {
        this.shout('¡SALTÓ UN FUSIBLE!', 0xff8a6a, 2);
        const s = run.pares[e.par].solucion;
        this.cintas.push(this.enCasilla('cinta', s[Math.floor(s.length / 2)], 7));
        this.saltito(e.par);
        break;
      }
      case 'done':
        audio.play('missionDone');
        this.confetti(14);
        this.gesto = { frame: 'gana', time: CABLES.fin };
        if (e.rapido) {
          this.decir('¡RAPIDÍSIMO! +1', 0xffe14d);
          this.time.delayedCall(250, () => audio.play('coin'));
        }
        break;
      case 'start':
        audio.play('start');
        this.armar();
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  /** El aparato que se prende pega un saltito. */
  private saltito(par: number): void {
    for (const { img } of this.puntas.filter((p) => p.par === par)) {
      if (this.tweens.isTweening(img)) continue;
      this.tweens.add({ targets: img, scale: img.scale * 1.2, duration: 110, yoyo: true });
    }
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, Phaser.Math.Clamp(x, 60, GAME_WIDTH - 66), Math.max(34, y), text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 10, alpha: 0, delay: 700, duration: 450, onComplete: () => t.destroy() });
  }

  /** Lo que dice la que arregla todo, arriba de su cabeza (de a una cosa). */
  private decir(text: string, color: number): void {
    this.dicho?.destroy();
    this.dicho = addText(this, ELLA.x + 8, 146, text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: this.dicho, alpha: 0, delay: 1100, duration: 400 });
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
      const detail = won ? `TABLEROS RÁPIDOS: ${run.coins} · FUSIBLES: ${run.vidas}` : `TABLEROS RESUELTOS: ${run.ganados} DE ${TABLEROS.length}`;
      this.showResult({ title: won ? T.won : T.lost, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 110 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  /** Por qué lados sigue el cable desde un casillero: 1 arriba, 2 derecha, 4 abajo, 8 izquierda. */
  private lados(cable: number[], k: number): number {
    const { n } = this.run;
    const c = cable[k];
    return [cable[k - 1], cable[k + 1]].reduce((m, v) => (v === undefined ? m : m | (v === c - n ? 1 : v === c + n ? 4 : v === c + 1 ? 2 : 8)), 0);
  }

  protected draw(dt: number): void {
    const { run, clock } = this;
    const over = this.state === 'end';
    for (const t of this.tramos) t.setVisible(false);
    for (const p of this.pisos) p.clearTint();
    run.cables.forEach((cable, i) => {
      const color = COLORES[run.colores[i]];
      cable.forEach((c, k) => {
        const m = this.lados(cable, k);
        // El piso por donde pasa toma un poco del color: se ve de un vistazo qué falta.
        this.pisos[c].setTint(Phaser.Display.Color.ObjectToColor(Phaser.Display.Color.Interpolate.ColorWithColor(Phaser.Display.Color.ValueToColor(0xffffff), Phaser.Display.Color.ValueToColor(color), 10, 4)).color);
        if (m) this.tramos[c].setFrame(`c${m}`).setTint(color).setVisible(true);
      });
    });
    for (const { img, par, aparato } of this.puntas) {
      const on = run.conectado(par);
      if (aparato) img.setFrame(`aparato${run.colores[par]}${on ? 'on' : 'off'}`);
      img.setRotation(aparato && on ? 0.05 * Math.sin(clock * 9 + par) : 0);
    }
    this.soretes.forEach((s, i) => s.setFrame(`sorete${Math.floor(clock * 2 + i * 0.7) % 4 === 0 ? 1 : 0}`));
    const { x, y } = this.at(this.elegido);
    this.cursor.setVisible(this.teclado && run.phase === 'juega' && !over).setPosition(x, y);
    fitToTexture(this.cursor);
    this.cursor.setScale((this.cursor.scale * this.lado * (run.activo >= 0 ? 0.9 : 1.04 + 0.04 * Math.sin(clock * 7))) / DIBUJO);
    this.gesto.time = Math.max(0, this.gesto.time - dt);
    const feliz = over ? run.phase === 'won' : this.gesto.time > 0 && this.gesto.frame === 'gana';
    const susto = over ? run.phase === 'lost' : this.gesto.time > 0 && this.gesto.frame === 'susto';
    this.ella.setFrame(susto ? 'susto' : feliz ? `gana${Math.floor(clock * 5) % 2}` : `mira${Math.floor(clock * 2.4) % 2}`);
    this.fusibles.forEach((g, i) => g.setAlpha(i < run.vidas ? 1 : 0.25));
    this.coinText.setText(String(run.coins));
    const k = Math.max(0, run.queda / run.total);
    const poco = k < 0.2;
    // La rayita marca hasta cuándo se llega a la moneda.
    this.barra.clear().lineStyle(1, 0xffffff, 1).strokeRoundedRect(RELOJ.x, RELOJ.y, RELOJ.w, RELOJ.h, 2);
    if (!poco || Math.floor(clock * 6) % 2) this.barra.fillStyle(poco ? 0xff5a4a : k < CABLES.rapido ? 0xffcf3a : 0x6fd05a, 1).fillRect(RELOJ.x + 2, RELOJ.y + 2, (RELOJ.w - 4) * k, RELOJ.h - 4);
    this.barra.fillStyle(0xffffff, 1).fillRect(RELOJ.x + 2 + (RELOJ.w - 4) * CABLES.rapido, RELOJ.y + 1, 1, RELOJ.h - 2);
    const faltan = run.faltan;
    this.infoText.setText(faltan ? `TABLERO ${run.tablero + 1} DE ${TABLEROS.length} · ${faltan === 1 ? 'FALTA 1 CABLE' : `FALTAN ${faltan} CABLES`}` : `¡TABLERO ${run.tablero + 1} LISTO!`);
  }

  /** Para las pruebas en el navegador: la vuelta y dónde queda cada casillero. */
  get debugRun(): CablesRun {
    return this.run;
  }
  debugAt(c: number): { x: number; y: number } {
    return this.at(c);
  }
}
