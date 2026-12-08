import Phaser from 'phaser';
import { audio } from '../audio/AudioManager';
import { barrioMusicKey, styleMusicKey, trackFor, type MusicKey } from '../audio/catalog';
import { STYLES, STYLE_IDS, loopSeconds } from '../audio/styles';
import { BARS, SECTION_BARS } from '../audio/theme';
import { GAME_WIDTH, SCENES } from '../config/constants';
import { settings } from '../core/settings';
import { barrioMusic } from '../data/barrioMusic';
import { BARRIOS } from '../data/campaign';
import { uniqueKeyEvents } from '../input/keyEvents';
import { Button } from '../ui/Button';
import { addText } from '../ui/text';

const COLS = 3;
const BTN_W = 150;
const BTN_H = 18;
const GAP = 4;
const GRID_X = (GAME_WIDTH - (COLS * BTN_W + (COLS - 1) * GAP)) / 2 + BTN_W / 2;
const GRID_Y = 26;
const ROW = 21;
const MARGIN = 12;
const WIDE = GAME_WIDTH - MARGIN * 2;
const BAR_Y = 227;
const BAR_H = 9;

const NOTE_NAMES = ['DO', 'DO SOSTENIDO', 'RE', 'MI BEMOL', 'MI', 'FA', 'FA SOSTENIDO', 'SOL', 'SOL SOSTENIDO', 'LA', 'SI BEMOL', 'SI'];
/** La tonalidad del tema transportado (sin transportar está en re menor). */
const keyName = (transpose: number): string => `${NOTE_NAMES[(((2 + transpose) % 12) + 12) % 12]} MENOR`;

interface Entry {
  label: string;
  /** Lo que suena al elegirlo (null = silencio). */
  key: MusicKey | null;
  title: string;
  about: string;
  tonality: string;
  /** Compases de una vuelta y cada cuántos cambia de sección (0 = sin secciones). */
  bars: number;
  section: number;
  /** Los barrios que lo tocan, en el orden de la campaña. */
  barrios: { id: string; name: string }[];
}

/**
 * Prueba de música (?prueba=musica, en desarrollo o con ?debug): el tema del
 * juego en cada género, para escucharlos uno por uno, y con ↑ ↓ la versión de
 * cada barrio que toca ese género (otro tono, otro tempo).
 *
 * Teclas: ← → = género · ↑ ↓ = barrio · ESPACIO = silencio · ESC = menú.
 * En un nivel: ?level=versalles-1&musica=tango.
 */
export class MusicTestScene extends Phaser.Scene {
  private entries: Entry[] = [];
  private buttons: Button[] = [];
  private selected = 0;
  /** -1 = el género sin variaciones; si no, el barrio (índice en `barrios`). */
  private variant = -1;
  private heading!: Phaser.GameObjects.BitmapText;
  private about!: Phaser.GameObjects.BitmapText;
  private where!: Phaser.GameObjects.BitmapText;
  private now!: Phaser.GameObjects.BitmapText;
  private position!: Phaser.GameObjects.BitmapText;
  private progress!: Phaser.GameObjects.Graphics;

  constructor() {
    super(SCENES.MUSIC_TEST);
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#21142b');
    this.entries = [
      ...STYLE_IDS.map((id): Entry => ({
        label: STYLES[id].name,
        key: styleMusicKey(id),
        title: STYLES[id].name,
        about: STYLES[id].about,
        tonality: keyName(0),
        bars: BARS,
        section: SECTION_BARS,
        barrios: BARRIOS.filter((b) => barrioMusic(b.id).style === id).map((b) => ({ id: b.id, name: b.name })),
      })),
      {
        label: 'El del menú',
        key: 'menu',
        title: 'Tanguito de la Vereda',
        about: 'El otro tema original: suena en el menú y en el mapa, igual que siempre.',
        tonality: 'LA MENOR',
        bars: trackFor('menu').length / 8,
        section: 0,
        barrios: [],
      },
      { label: 'Silencio', key: null, title: 'Silencio', about: '', tonality: '', bars: 0, section: 0, barrios: [] },
    ];

    addText(this, GAME_WIDTH / 2, 3, 'PRUEBA DE MÚSICA: EL TEMA DEL JUEGO EN CADA GÉNERO', { color: 0xffd23f, origin: [0.5, 0] });
    this.entries.forEach((entry, i) => {
      const x = GRID_X + (i % COLS) * (BTN_W + GAP);
      const y = GRID_Y + Math.floor(i / COLS) * ROW;
      const button = new Button(this, x, y, entry.label, { width: BTN_W, height: BTN_H, onClick: () => this.choose(i) });
      this.buttons.push(button);
    });

    const text = (y: number, color: number): Phaser.GameObjects.BitmapText => addText(this, MARGIN, y, '', { color, outline: false, maxWidth: WIDE });
    this.heading = text(126, 0xffd23f);
    this.about = text(138, 0xfff4d6);
    this.where = text(161, 0xb9a8c9);
    this.now = text(193, 0x8fe3a0);
    this.position = text(BAR_Y + BAR_H + 4, 0xfff4d6);
    this.progress = this.add.graphics();
    new Button(this, MARGIN + 60, 214, '← barrio', { width: 120, height: 16, onClick: () => this.stepVariant(-1) });
    new Button(this, MARGIN + 184, 214, 'barrio →', { width: 120, height: 16, onClick: () => this.stepVariant(1) });
    addText(this, MARGIN, 257, '← → GÉNERO · ↑ ↓ BARRIO · ESPACIO SILENCIO · ESC MENÚ', { color: 0x8a7a9a, outline: false });

    const kb = this.input.keyboard;
    kb?.on('keydown-LEFT', uniqueKeyEvents(() => this.choose((this.selected + this.entries.length - 1) % this.entries.length)));
    kb?.on('keydown-RIGHT', uniqueKeyEvents(() => this.choose((this.selected + 1) % this.entries.length)));
    kb?.on('keydown-UP', uniqueKeyEvents(() => this.stepVariant(-1)));
    kb?.on('keydown-DOWN', uniqueKeyEvents(() => this.stepVariant(1)));
    kb?.on('keydown-SPACE', uniqueKeyEvents(() => this.choose(this.entries.length - 1)));
    kb?.on('keydown-ESC', uniqueKeyEvents(() => this.scene.start(SCENES.MENU)));

    this.choose(0);
  }

  private choose(index: number): void {
    this.selected = index;
    this.variant = -1;
    this.play();
  }

  /** Pasa por las versiones del género: sin variaciones y la de cada barrio que lo toca. */
  private stepVariant(d: number): void {
    const n = this.entries[this.selected].barrios.length;
    if (n === 0) return;
    this.variant = ((this.variant + 1 + d + (n + 1)) % (n + 1)) - 1;
    this.play();
  }

  private play(): void {
    const entry = this.entries[this.selected];
    const barrio = this.variant >= 0 ? entry.barrios[this.variant] : undefined;
    const key = barrio ? barrioMusicKey(barrio.id) : entry.key;
    if (key) audio.playMusic(key);
    else audio.stopMusic();
    this.buttons.forEach((b, i) => b.setFocused(i === this.selected));

    if (!key) {
      this.heading.setText('SILENCIO');
      this.about.setText('');
      this.where.setText('');
      this.now.setText('');
      return;
    }
    const track = trackFor(key);
    const music = barrio ? barrioMusic(barrio.id) : undefined;
    const transpose = music?.transpose ?? 0;
    const tonality = transpose === 0 ? entry.tonality : keyName(transpose);
    this.heading.setText(`${entry.title} · ${track.bpm} BPM · ${tonality} · LA VUELTA DURA ${Math.round(loopSeconds(track))} S`.toUpperCase());
    this.about.setText(entry.about.toUpperCase());
    const n = entry.barrios.length;
    this.where.setText(n ? `LO TOCAN ${n} BARRIOS: ${entry.barrios.map((b) => b.name).join(' · ')}` : '');
    if (!n) this.now.setText('');
    else if (!barrio) this.now.setText('AHORA: EL GÉNERO SIN VARIACIONES (CON ↑ ↓ SE ESCUCHA EL DE CADA BARRIO)');
    else {
      const moved = transpose === 0 ? 'EN EL TONO ORIGINAL' : `${Math.abs(transpose)} SEMITONOS ${transpose > 0 ? 'ARRIBA' : 'ABAJO'}`;
      this.now.setText(`AHORA: ${barrio.name} (${this.variant + 1} DE ${n}) · ${moved} · ${track.bpm} BPM`);
    }
  }

  update(): void {
    const entry = this.entries[this.selected];
    const playing = audio.nowPlaying;
    this.progress.clear();
    if (!entry.key) {
      this.position.setText('');
      return;
    }
    const cell = Math.floor(WIDE / entry.bars);
    const bar = playing ? Math.floor((playing.step / trackFor(playing.key).length) * entry.bars) % entry.bars : -1;
    for (let i = 0; i < entry.bars; i++) {
      const sec = entry.section ? Math.floor(i / entry.section) : 0;
      this.progress.fillStyle(i === bar ? 0xffd23f : sec % 2 ? 0x6b4f80 : 0x4a3657, 1);
      this.progress.fillRect(MARGIN + i * cell, BAR_Y, cell - 1, BAR_H);
    }
    if (playing) {
      const sec = entry.section ? Math.floor(bar / entry.section) : -1;
      const section = sec < 0 ? '' : ` · SECCIÓN ${'ABC'[sec]}${sec === 2 ? ' (EL TRÍO, EN MAYOR)' : ''}`;
      this.position.setText(`COMPÁS ${bar + 1} DE ${entry.bars}${section}`);
    } else if (!settings.get().music) {
      this.position.setText('LA MÚSICA ESTÁ APAGADA EN LAS OPCIONES');
    } else {
      this.position.setText('TOCÁ UN BOTÓN O UNA TECLA PARA QUE EMPIECE A SONAR');
    }
  }
}
