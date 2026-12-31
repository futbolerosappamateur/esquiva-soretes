import Phaser from 'phaser';
import { AlunizajeRun, type AlunizajeEvent, type Mando } from '../alunizaje/AlunizajeRun';
import { JUEGO } from '../alunizaje/alunizajeTuning';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { COIN_SPIN, FX_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture, logicalPoint } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';
import { EspecialScene, HUD } from './EspecialScene';

const SHEETS = ['cosas', 'astro'] as const;
const LUNAS = ['luna0', 'luna1', 'luna2'] as const;
const art = (name: (typeof SHEETS)[number] | (typeof LUNAS)[number]) => `alunizaje-${name}`;
const BARRIO = 'villa-gral-mitre';
const GROUPS: ArtGroup[] = ['level'];
const CONFETTI = [0xff7a3a, 0xffd23f, 0x6ac8ec, 0xffffff, 0xe8567a];
const QUIETO: Mando = { x: 0, motor: false };
/** El medio de la nave, arriba de las patas. */
const MEDIO = 14;

const T = {
  title: 'EL ALUNIZAJE',
  how: 'POSATE DESPACITO AL LADO DE CADA SORETE Y PLANTÁ LA BANDERA.',
  keys: '← → PARA CORRERTE · ↑ O ESPACIO, EL MOTOR\nO CON EL MOUSE: APRETÁ, Y LA NAVE VA PARA AHÍ',
  touch: 'DEJÁ EL DEDO APOYADO Y LA NAVE VA PARA AHÍ\nSOLTALO Y CAE: ¡NO BAJES MUY RÁPIDO!',
  won: '¡LA LUNA QUEDÓ LIMPIA!',
  late: 'VUELTA A CASA, REMOLCADA',
};
const GOLPE = { piedra: '¡CUIDADO CON LAS PIEDRAS!', rapido: '¡MÁS DESPACIO!', sorete: '¡PUAJ, FLOTABA!' };

type Img = Phaser.GameObjects.Image;

/**
 * El especial de Villa General Mitre: posar la nave en la Luna (suelto, con
 * ?prueba=alunizaje, en desarrollo o con ?debug). La mecánica está en
 * src/alunizaje; acá sólo se dibuja, suena y se maneja.
 */
export class AlunizajeScene extends EspecialScene {
  private run!: AlunizajeRun;
  private fondo!: Img;
  private nave!: Img;
  private llama!: Img;
  private lados: Img[] = [];
  private flotan: Img[] = [];
  private pistas: { sorete: Img; bandera: Img; flecha: Img }[] = [];
  private monedas: Img[] = [];
  private vidas: Img[] = [];
  private tablero!: Phaser.GameObjects.Graphics;
  private coinText!: Phaser.GameObjects.BitmapText;
  private timeText!: Phaser.GameObjects.BitmapText;
  private space!: Phaser.Input.Keyboard.Key | null;
  /** Adónde quiere ir el dedo (null: no aprieta). */
  private dedo: { id: number; x: number; y: number } | null = null;
  private ruido = 0;
  private gesto: { frame: 'naveBien' | 'naveUy'; time: number } = { frame: 'naveBien', time: 0 };
  /** Al perder, la nave se va colgada del gancho. */
  private remolque: Img | null = null;

  constructor() {
    super(SCENES.ALUNIZAJE);
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/alunizaje/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    for (const name of LUNAS) if (!this.textures.exists(art(name))) this.load.image(art(name), url(name));
    queueArt(this, ...GROUPS);
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    for (const name of LUNAS) this.textures.get(art(name)).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const name of [...SHEETS, ...LUNAS]) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.run = new AlunizajeRun(Math.floor(Math.random() * 1e6));
    Object.assign(this, { flotan: [], pistas: [], monedas: [], vidas: [], dedo: null, ruido: 0, remolque: null, gesto: { frame: 'naveBien', time: 0 } });
    this.startSpecial('pausa');
    this.fondo = fitToTexture(this.add.image(0, 0, art('luna0'))).setOrigin(0).setDepth(0);
    this.llama = this.thing('llama0').setOrigin(0.5, 0.08).setDepth(5);
    this.lados = [-1, 1].map((d) => this.thing('chorro').setOrigin(0.1, 0.5).setFlipX(d < 0).setDepth(5));
    this.lados[0].setOrigin(0.9, 0.5);
    this.nave = this.thing('nave').setOrigin(0.5, 32 / 34).setDepth(6);
    this.createHud();
    this.armar();
    this.space = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE, false) ?? null;
    const mover = (p: Phaser.Input.Pointer) => {
      const { x, y } = logicalPoint(p);
      this.dedo = { id: p.id, x, y };
    };
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.state === 'ride' && mover(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.dedo?.id === p.id && p.isDown && mover(p));
    const soltar = (p: Phaser.Input.Pointer) => {
      if (this.dedo?.id === p.id) this.dedo = null;
    };
    this.input.on('pointerup', soltar);
    this.input.on('pointerupoutside', soltar);
    this.showIntro({ ...T, y: 176 });
    audio.playMusic(barrioMusicKey(BARRIO));
    this.draw(0);
  }

  // ---------------------------------------------------------------- armar

  private thing(frame: string, x = 0, y = 0): Img {
    return fitToTexture(this.add.image(x, y, art('cosas'), frame));
  }

  private createHud(): void {
    const box = this.add.graphics().setDepth(DEPTH.overlay - 1);
    box.fillStyle(0x120c18, 0.62).fillRoundedRect(4, 4, 46, 18, 5).fillRoundedRect(56, 4, 78, 18, 5).fillRoundedRect(140, 4, 190, 18, 5).fillRoundedRect(336, 4, 50, 18, 5);
    fitToTexture(this.add.image(16, 13, TEX.coin, COIN_SPIN.frames[0])).setDepth(DEPTH.overlay);
    this.coinText = addText(this, 28, 13, '0', { ...HUD, origin: [0, 0.5], color: 0xffe14d });
    this.vidas = Array.from({ length: JUEGO.aguante }, (_, i) => {
      const v = this.thing('nave', 67 + i * 18.6, 13).setDepth(DEPTH.overlay);
      return v.setScale(v.scale * 0.46);
    });
    addText(this, 144, 13, 'TANQUE', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    addText(this, 240, 13, 'CAÍDA', { ...HUD, origin: [0, 0.5], color: 0xffffff });
    this.tablero = this.add.graphics().setDepth(DEPTH.overlay);
    this.timeText = addText(this, 380, 13, '', { ...HUD, origin: [1, 0.5], color: 0x9fe0ff });
  }

  protected starImage(x: number, y: number): Img {
    return this.thing('star', x, y);
  }

  private armar(): void {
    const { run } = this;
    const viejos = [...this.flotan, ...this.monedas, ...this.pistas.flatMap((p) => Object.values(p))];
    this.tweens.killTweensOf(viejos);
    viejos.forEach((o) => o.destroy());
    this.fondo.setTexture(art(LUNAS[run.viaje])).setFlipX(run.espejo);
    this.flotan = run.flotan.map(() => this.thing('flota0').setDepth(4));
    this.monedas = run.monedas.map((m) => fitToTexture(this.add.image(m.x, m.y, TEX.coin, COIN_SPIN.frames[0])).setDepth(3));
    this.pistas = run.luna.pistas.map((p) => {
      // El sorete, en la punta de la pista: la nave baja al lado.
      const x = p.x0 + 9;
      const cx = (p.x0 + p.x1) / 2;
      return {
        sorete: this.thing('sorete', x, p.y + 1).setOrigin(0.5, 18.4 / 20).setDepth(2),
        bandera: this.thing('bandera0', x, p.y + 1).setOrigin(5.4 / 30, 33 / 34).setDepth(2).setVisible(false),
        flecha: this.thing('flecha', cx, p.y - 40).setDepth(3),
      };
    });
  }

  // ---------------------------------------------------------------- jugar

  /** Lo que se pide: con las flechas, o con el dedo, que la nave sigue. */
  private mando(): Mando {
    const { controls, dedo, run } = this;
    if (dedo) {
      const { x, y, vx, vy } = run.nave;
      const { peso, motor, costado } = JUEGO;
      // Se cuenta lo que tarda en frenar, para que no se pase de largo.
      const dx = dedo.x - x - (vx * Math.abs(vx)) / (2 * costado);
      const sigue = (vy * Math.abs(vy)) / (2 * (vy < 0 ? peso : motor - peso));
      // Apretar justo encima de la nave posada no la hace saltar.
      return { x: Math.abs(dx) < 5 ? 0 : Phaser.Math.Clamp(dx / 14, -1, 1), motor: y - MEDIO + sigue - dedo.y > (run.posada >= 0 ? 22 : 0) };
    }
    return { x: controls.moveX, motor: controls.moveY < -0.3 || !!this.space?.isDown };
  }

  protected advance(dt: number, _press: boolean): void {
    for (const e of this.run.step(dt, this.mando())) this.react(e);
  }

  private react(e: AlunizajeEvent): void {
    const { run } = this;
    const { x, y } = run.nave;
    switch (e.type) {
      case 'land': {
        audio.play('land');
        this.time.delayedCall(120, () => audio.play('combo', run.limpias % 6));
        this.gesto = { frame: 'naveBien', time: 1.8 };
        this.polvo(x, y, 8);
        const { sorete, bandera, flecha } = this.pistas[e.pista];
        flecha.setVisible(false);
        this.tweens.add({ targets: sorete, x, y: y - 14, scale: 0, duration: 380, ease: 'Back.in', onComplete: () => sorete.setVisible(false) });
        const alto = bandera.scaleY;
        bandera.setVisible(true).setScale(bandera.scaleX, 0);
        this.tweens.add({ targets: bandera, scaleY: alto, delay: 420, duration: 320, ease: 'Back.out' });
        this.floating(x, y - 46, e.suave ? '¡SUAVECITO!' : '¡ALUNIZÓ!', e.suave ? 0xffe14d : 0x9ff0a0);
        break;
      }
      case 'coin': {
        audio.play('coin', run.coins % 8);
        const m = this.monedas[e.i].setDepth(DEPTH.overlay);
        this.tweens.add({ targets: m, x: 16, y: 13, duration: 520, ease: 'Quad.In', onComplete: () => m.setVisible(false) });
        break;
      }
      case 'hit':
        audio.play(e.why === 'sorete' ? 'splat' : 'lifeLost');
        this.gesto = { frame: 'naveUy', time: 1.4 };
        this.cameras.main.shake(180, 0.006);
        this.polvo(x, e.why === 'sorete' ? y - MEDIO : y, 7, e.why === 'sorete' ? 0x8a5228 : 0xffffff);
        this.floating(x, y - 44, GOLPE[e.why], 0xffb08a);
        break;
      case 'empty':
        audio.play('warning');
        this.floating(x, y - 44, '¡SIN COMBUSTIBLE!', 0xff8a6a);
        break;
      case 'trip':
        this.time.delayedCall(500, () => {
          audio.play('missionDone');
          this.confetti(14);
          if (run.phase !== 'won') this.shout('¡IMPECABLE! VAMOS A OTRA LUNA', 0x6fe07a, 1.8);
        });
        break;
      case 'start':
        this.cameras.main.flash(260, 20, 14, 40);
        audio.play('turbo');
        this.armar();
        this.shout(`VIAJE ${run.viaje + 1}: ${JUEGO.viajes[run.viaje].name}`, 0xffe14d, 2);
        break;
      case 'hurry':
        audio.play('scared');
        this.shout('¡QUEDA POCO AIRE!', 0xff8a6a, 2);
        break;
      case 'win':
        this.finish(true);
        break;
      case 'lose':
        this.finish(false);
        break;
    }
  }

  private polvo(x: number, y: number, n: number, tint = 0xffffff): void {
    for (let i = 0; i < n; i++) {
      const lado = i % 2 ? 1 : -1;
      const p = this.thing('polvo', x + lado * 6, y - 1).setTint(tint).setDepth(7);
      p.setScale(p.scale * (0.5 + Math.random() * 0.5));
      this.tweens.add({ targets: p, x: x + lado * (12 + Math.random() * 20), y: y - 3 - Math.random() * 11, alpha: 0, duration: 450 + Math.random() * 400, ease: 'Quad.Out', onComplete: () => p.destroy() });
    }
  }

  private floating(x: number, y: number, text: string, color: number): void {
    const t = addText(this, Phaser.Math.Clamp(x, 100, GAME_WIDTH - 100), Math.max(36, y), text, { depth: DEPTH.effects, origin: 0.5, color });
    this.tweens.add({ targets: t, y: t.y - 14, alpha: 0, delay: 700, duration: 650, onComplete: () => t.destroy() });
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
    this.time.delayedCall(won ? 700 : 0, () => audio.play(won ? 'victory' : 'gameOver'));
    if (won) {
      this.confetti(40);
      // Baja la astronauta a festejar, del lado que tiene lugar.
      const { x, y } = run.nave;
      const p = run.luna.pistas[run.posada];
      const lado = x > (p.x0 + p.x1) / 2 ? -1 : 1;
      const astro = fitToTexture(this.add.image(x, y + 1, art('astro'), 'gana0')).setOrigin(22 / 46, 55 / 58).setDepth(7).setAlpha(0);
      this.tweens.add({ targets: astro, x: x + lado * 21, alpha: 1, delay: 500, duration: 320 });
      this.time.addEvent({ delay: 200, loop: true, callback: () => astro.setFrame(astro.frame.name === 'gana0' ? 'gana1' : 'gana0') });
    } else {
      const { x, y } = run.nave;
      this.remolque = this.thing('gancho', x, -20).setOrigin(0.5, 1).setDepth(7);
      this.tweens.chain({
        targets: this.remolque,
        tweens: [
          { y: y - 28, duration: 650, ease: 'Sine.Out' },
          { y: -50, delay: 150, duration: 1500, ease: 'Sine.In', onUpdate: () => this.remolque && this.nave.setY(this.remolque.y + 28) },
        ],
      });
    }
    this.time.delayedCall(won ? 2400 : 2000, () => {
      const detail = `BANDERAS: ${run.limpias} · SUAVECITAS: ${run.suaves} · GOLPES: ${run.golpes} · TIEMPO: ${Math.round(run.time)} S`;
      this.showResult({ title: won ? T.won : T.late, color: won ? 0x6fe07a : 0xff8a6a, stars: run.stars, detail, y: 96 });
    });
  }

  // ---------------------------------------------------------------- dibujar

  protected draw(dt: number): void {
    const { run, clock, nave } = this;
    const over = this.state === 'end';
    const { x, y, vx, vy } = run.nave;
    this.gesto.time = Math.max(0, this.gesto.time - dt);
    const won = run.phase === 'won';
    nave.setFrame(over ? (won ? 'naveBien' : 'naveUy') : this.gesto.time > 0 ? this.gesto.frame : 'nave');
    nave.setX(x).setAngle(run.posada >= 0 ? 0 : Phaser.Math.Clamp(vx * 0.22, -13, 13));
    // Al perder, después del primer cuadro, la altura la maneja el gancho.
    if (!over || won) nave.setY(y);
    nave.setAlpha(!over && run.aire > 0 && this.state === 'ride' && run.golpes > 0 && Math.floor(clock * 12) % 2 ? 0.45 : 1);
    const chorro = over ? QUIETO : run.chorro;
    this.llama.setVisible(chorro.motor).setPosition(x, y - 5).setFrame(`llama${Math.floor(clock * 14) % 2}`);
    this.lados[0].setVisible(chorro.x > 0.15).setPosition(x - 15, y - 14);
    this.lados[1].setVisible(chorro.x < -0.15).setPosition(x + 15, y - 14);
    this.ruido -= dt;
    if (this.ruido <= 0 && this.state === 'ride' && (chorro.motor || chorro.x)) {
      audio.play('rocket');
      this.ruido = 0.12;
    }
    run.flotan.forEach((s, i) => this.flotan[i]?.setPosition(s.x, s.y + Math.sin(clock * 2 + i) * 1.2).setAngle(Math.sin(clock * 1.3 + i * 2) * 14).setFrame(`flota${Math.floor(clock * 2 + i) % 2}`));
    const giro = COIN_SPIN.frames[Math.floor(clock * 10) % COIN_SPIN.frames.length];
    this.monedas.forEach((m) => m.setFrame(giro));
    this.pistas.forEach((p, i) => {
      p.bandera.setFrame(`bandera${Math.floor(clock * 3 + i) % 2}`);
      p.flecha.setVisible(!run.hechas[i] && !over).setY(run.luna.pistas[i].y - 42 + Math.sin(clock * 5) * 2.4);
    });
    this.vidas.forEach((v, i) => v.setAlpha(i < JUEGO.aguante - run.golpes ? 1 : 0.22));
    this.panel(vy);
    this.coinText.setText(String(run.coins));
    const left = Math.ceil(run.left);
    this.timeText.setText(`${left} S`).setTint(left <= 15 ? 0xff8a6a : 0x9fe0ff);
  }

  /** El tanque, y a qué velocidad cae: en lo verde, se puede apoyar. */
  private panel(vy: number): void {
    const { run, tablero: g } = this;
    const { baja, corre } = JUEGO.posar;
    g.clear().fillStyle(0x000000, 0.45).fillRoundedRect(186, 9, 48, 8, 3).fillRoundedRect(272, 9, 52, 8, 3);
    const w = (46 * run.nafta) / 100;
    if (w > 2) g.fillStyle(run.nafta < 25 ? 0xff6a4a : 0xffb02a, 1).fillRoundedRect(187, 10, w, 6, Math.min(2.4, w / 2));
    const tope = 60;
    const verde = (50 * baja) / tope;
    g.fillStyle(0x4fc86a, 1).fillRect(273, 10, verde, 6).fillStyle(0xe8503a, 1).fillRect(273 + verde, 10, 50 - verde, 6);
    const at = 273 + (50 * Phaser.Math.Clamp(vy, 0, tope)) / tope;
    g.fillStyle(0xffffff, 1).fillRoundedRect(at - 1.4, 7, 2.8, 12, 1);
    // Y al lado de la nave, cuando está por apoyar.
    const { x, y, vx } = run.nave;
    if (this.state !== 'ride' || run.posada >= 0 || run.phase !== 'play' || run.suelo(Phaser.Math.Clamp(x, 1, 479)) - y > 62) return;
    const bien = vy <= baja && Math.abs(vx) <= corre;
    g.fillStyle(0x120c18, 0.7).fillCircle(x + 24, y - 26, 5.4).fillStyle(bien ? 0x6fe07a : 0xff5a3a, 1).fillCircle(x + 24, y - 26, 3.8);
  }

  /** Para las pruebas en el navegador. */
  get debugRun(): AlunizajeRun {
    return this.run;
  }
}
