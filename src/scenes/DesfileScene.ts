import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { atlasData } from '../assets/atlasData';
import type { ArtGroup } from '../assets/manifest';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey } from '../audio/catalog';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { UI_COLORS } from '../config/palette';
import { TEXTS2 } from '../config/texts';
import { finalStats } from '../core/especiales';
import { formatThousands } from '../core/math';
import { saveStore } from '../core/save';
import { DESFILE, PASOS } from '../data/desfile';
import { ANIM } from '../graphics/animations';
import { applyPlayerCharacter, queueCharacter } from '../graphics/characterTextures';
import { FX_FRAMES, TEX } from '../graphics/keys';
import { heightOf, standUp } from '../graphics/people';
import { displayScaleOf, fitToTexture } from '../graphics/renderScale';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { PLAYER_FEET } from '../graphics/textures/playerTextures';
import { Button } from '../ui/Button';
import { ButtonMenu } from '../ui/ButtonMenu';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { dropCityArt } from '../world/map/cityArt';

const GROUPS: ArtGroup[] = ['menu', 'level'];
const art = (name: string) => `desfile-${name}`;
const SHEETS = ['gente', 'carroza'] as const;
const CONFETTI = [0xffd23f, 0xff5a4e, 0x6fe07a, 0x8fd6ff, 0xd96f8f];
/** El paso del desfile: la velocidad, el lugar entre uno y otro y cuánto avanza cada uno en una vuelta de caminar. */
const MARCHA = { v: 42, lugar: 78, vuelta: 19.4 };
/** Dónde pisan, y dónde va la carroza. */
const PISO = 231;
const CARROZA = { x: 132, y: 186 };

/**
 * El final de la campaña: al completar los 48 barrios, la ciudad desfila por la avenida para quien la
 * recorrió entera. Se puede volver a ver desde los récords (y con ?prueba=desfile, en desarrollo o con ?debug).
 */
export class DesfileScene extends Phaser.Scene {
  private back: string = SCENES.WORLD_MAP;
  private marchan: { img: Phaser.GameObjects.Image; label: Phaser.GameObjects.BitmapText; x: number; id: string }[] = [];
  private carroza!: Phaser.GameObjects.Image;
  private hero!: Phaser.GameObjects.Sprite;
  private line!: Phaser.GameObjects.BitmapText;
  private clock = 0;
  private turn = -1;
  private lines: string[] = [];

  constructor() {
    super(SCENES.DESFILE);
  }

  init(data: { back?: string }): void {
    this.back = data?.back ?? SCENES.WORLD_MAP;
    Object.assign(this, { marchan: [], clock: 0, turn: -1 });
  }

  preload(): void {
    const scale = detectArtScale([4, 6]);
    const url = (name: string, ext = 'webp') => `assets/desfile/${name}@${scale}.${ext}`;
    for (const name of SHEETS) if (!this.textures.exists(art(name))) this.load.atlas(art(name), url(name), atlasData(url(name, 'json')));
    if (!this.textures.exists(art('avenida'))) this.load.image(art('avenida'), url('avenida'));
    queueArt(this, ...GROUPS);
    queueCharacter(this, saveStore.get().selectedCharacter, 'clean');
    dropCityArt(this.textures);
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, ...GROUPS);
    applyPlayerCharacter(this, saveStore.get().selectedCharacter, 'clean');
    this.textures.get(art('avenida')).customData = { meta: { displayScale: 1 / detectArtScale([4, 6]), smooth: true } };
    for (const name of [...SHEETS, 'avenida']) this.textures.get(art(name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
    const cx = GAME_WIDTH / 2;
    const t = TEXTS2.desfile;
    fitToTexture(this.add.image(0, 0, art('avenida'))).setOrigin(0).setDepth(0);
    this.carroza = fitToTexture(this.add.image(-120, CARROZA.y, art('carroza'), 'carroza0')).setOrigin(0.5, 1).setDepth(2);
    // Quien juega va parado arriba del podio.
    const tall = heightOf(this.textures.get(TEX.player(0)), 'win0') ?? 60;
    this.hero = standUp(this.add.sprite(0, 0, TEX.player(0), 'win0'), PLAYER_FEET, Math.min(1.1, 66 / tall)).setDepth(3);
    this.hero.play(ANIM.player(0, 'win'));
    DESFILE.forEach((d, i) => {
      const img = this.add.image(0, PISO, art('gente'), `${d.id}0`).setDepth(5);
      img.setScale(displayScaleOf(img.texture));
      const label = addText(this, 0, PISO + 3, d.name, { origin: [0.5, 0], color: i % 2 ? UI_COLORS.cream : UI_COLORS.yellow, depth: 6 });
      this.marchan.push({ img, label, x: -60 - i * MARCHA.lugar, id: d.id });
    });

    const title = addText(this, cx, 6, t.title, { scale: 3, color: UI_COLORS.yellow, origin: [0.5, 0], depth: DEPTH.overlay });
    this.tweens.add({ targets: title, scale: { from: title.scale * 0.5, to: title.scale }, duration: 600, ease: 'Back.easeOut' });
    this.line = addText(this, cx, 36, '', { color: UI_COLORS.white, origin: [0.5, 0], depth: DEPTH.overlay, align: 'center', maxWidth: 440 });
    const s = finalStats(saveStore.get());
    this.lines = [
      t.intro,
      `${t.barrios}: ${s.barrios} · ${t.niveles}: ${s.niveles}`,
      `${t.estrellas}: ${s.estrellas}/${s.maxEstrellas}`,
      `${t.especiales}: ${s.especiales}/${s.maxEspeciales}`,
      `${t.monedas}: ${formatThousands(s.monedas)}`,
      s.estrellas < s.maxEstrellas ? t.faltan.replace('{n}', String(s.maxEstrellas - s.estrellas)) : t.todas,
      t.gracias,
    ];

    const leave = () => {
      audio.play('click');
      this.scene.start(this.back);
    };
    const go = new Button(this, GAME_WIDTH - 52, 259, t.seguir, { width: 92, height: 17, onClick: leave, depth: DEPTH.overlay });
    new ButtonMenu(this, [{ button: go }], { onBack: leave });
    this.confetti();
    this.time.addEvent({ delay: 1500, loop: true, callback: () => this.cohete() });
    audio.play('victory');
    audio.playMusic(barrioMusicKey('la-boca')); // la murga
    this.cameras.main.fadeIn(400, 18, 12, 24);
    this.place();
  }

  update(_time: number, delta: number): void {
    this.clock += Math.min(0.05, delta / 1000);
    this.place();
    const turn = Math.floor(this.clock / 4.2) % this.lines.length;
    if (turn === this.turn) return;
    this.turn = turn;
    this.line.setText(this.lines[turn]).setAlpha(0);
    this.tweens.add({ targets: this.line, alpha: 1, duration: 300 });
  }

  /** Todos en su lugar: la carroza entra y se queda; la gente pasa y vuelve a pasar. */
  private place(): void {
    const { clock } = this;
    const llega = Phaser.Math.Easing.Cubic.Out(Math.min(1, clock / 3.4));
    const x = -130 + (CARROZA.x + 130) * llega;
    this.carroza.setPosition(x, CARROZA.y + 0.8 * Math.sin(clock * 5) * (1 - llega)).setFrame(`carroza${llega < 1 ? Math.floor(clock * 8) % 2 : 0}`);
    this.hero.setPosition(x + 27, CARROZA.y - 67);
    const largo = DESFILE.length * MARCHA.lugar;
    const avance = clock * MARCHA.v;
    const paso = Math.floor((avance / MARCHA.vuelta) * PASOS.length);
    this.marchan.forEach((m, i) => {
      // Al salir por la derecha vuelve al final de la fila.
      const px = ((((m.x + avance + 60) % largo) + largo) % largo) - 60;
      const visible = m.x + avance > -60 && px < GAME_WIDTH + 60;
      m.img.setVisible(visible).setX(px);
      m.label.setVisible(visible).setX(Math.round(px));
      if (visible) m.img.setFrame(`${m.id}${(paso + i) % PASOS.length}`, false, false);
    });
  }

  private confetti(): void {
    for (let i = 0; i < 46; i++) {
      const c = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10 - Math.random() * 120, TEX.fx, FX_FRAMES.confetti)).setTint(CONFETTI[i % 5]).setDepth(7);
      this.tweens.add({ targets: c, y: GAME_HEIGHT + 10, x: c.x + (Math.random() * 60 - 30), angle: 360, duration: 3000 + Math.random() * 2600, delay: Math.random() * 2400, repeat: -1 });
    }
  }

  /** Un fuego artificial: una lluvia redonda de papelitos. */
  private cohete(): void {
    const x = 40 + Math.random() * (GAME_WIDTH - 80);
    const y = 60 + Math.random() * 50;
    const color = CONFETTI[Math.floor(Math.random() * CONFETTI.length)];
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI * 2) / 16;
      const c = fitToTexture(this.add.image(x, y, TEX.fx, FX_FRAMES.confetti)).setTint(color).setDepth(1);
      const r = 26 + (k % 2) * 12;
      this.tweens.add({ targets: c, x: x + r * Math.cos(a), y: y + r * Math.sin(a) + 8, alpha: 0, duration: 900, ease: 'Quad.out', onComplete: () => c.destroy() });
    }
  }
}
