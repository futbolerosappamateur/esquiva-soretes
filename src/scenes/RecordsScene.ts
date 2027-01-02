import Phaser from 'phaser';
import { audio } from '../audio/AudioManager';
import { GAME_WIDTH, SCENES } from '../config/constants';
import { UI_COLORS } from '../config/palette';
import { TEXTS2 } from '../config/texts';
import { campaignDone } from '../core/especiales';
import { formatThousands } from '../core/math';
import { barrioStars, levelProgress } from '../core/progress';
import { records } from '../core/records';
import { saveStore } from '../core/save';
import { BARRIOS } from '../data/campaign';
import { ICON_FRAMES } from '../graphics/keys';
import { Button } from '../ui/Button';
import { ButtonMenu, type MenuItem } from '../ui/ButtonMenu';
import { addDim, addPanel } from '../ui/Panel';
import { addText } from '../ui/text';
import { addIcon } from '../graphics/textures/uiTextures';

const PANEL = { w: 420, h: 258, y: 135 };
/** Ancho útil del cartel (las estadísticas y la grilla de barrios). */
const INNER_W = 384;
const BUTTON_H = 17;
/** Los barrios van de a seis por página: tres columnas de dos. */
const GRID_COLS = 3;
export const RECORDS_PAGE = 6;
const COL_W = 114;
const BARRIO_H = 54;
const LEVEL_H = 12;
const TOP = { title: 12, stats: 42, pager: 88, grid: 106 };

/** Récords personales y estadísticas (superpuesta al menú). */
export class RecordsScene extends Phaser.Scene {
  private from: string = SCENES.MENU;
  private page = 0;
  private shown: Phaser.GameObjects.GameObject[] = [];
  private pageText!: Phaser.GameObjects.BitmapText;

  constructor() {
    super(SCENES.RECORDS);
  }

  init(data: { from?: string }): void {
    this.from = data?.from ?? SCENES.MENU;
    this.shown = [];
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const t = TEXTS2.records;
    const r = records.get();
    const save = saveStore.get();
    const totalStars = BARRIOS.reduce((acc, b) => acc + barrioStars(save, b).stars, 0);
    const maxStars = BARRIOS.reduce((acc, b) => acc + barrioStars(save, b).max, 0);
    const rows: [string, string][] = [
      [t.best, formatThousands(r.bestScore)],
      [t.coins, formatThousands(save.wallet.coins)],
      [t.levels, `${save.stats.levelsCompleted}`],
      [t.stars, `${totalStars}/${maxStars}`],
      [t.played, formatThousands(r.gamesPlayed)],
      [t.dodged, formatThousands(r.totalDodged)],
    ];
    addDim(this, 0.6);
    addPanel(this, cx, PANEL.y, PANEL.w, PANEL.h);
    addText(this, cx, TOP.title, t.title, { scale: 2, color: UI_COLORS.yellow, origin: [0.5, 0] });

    // Las estadísticas, en dos columnas.
    const left = cx - INNER_W / 2;
    const half = (INNER_W - 24) / 2;
    rows.forEach(([label, value], i) => {
      const x = left + (i % 2) * (half + 24);
      const y = TOP.stats + Math.floor(i / 2) * 14;
      addText(this, x, y, label, { color: UI_COLORS.cream });
      addText(this, x + half, y, value, { color: i === 0 ? UI_COLORS.yellow : UI_COLORS.white, origin: [1, 0] });
    });

    const pages = Math.ceil(BARRIOS.length / RECORDS_PAGE);
    const turn = (dir: number) => this.show((this.page + dir + pages) % pages);
    this.pageText = addText(this, cx, TOP.pager, '', { color: UI_COLORS.cream, origin: [0.5, 0] });
    const y = PANEL.y + PANEL.h / 2 - 19;
    const done = campaignDone(save);
    const back = new Button(this, done ? cx - 62 : cx, y, t.back, { width: 104, height: BUTTON_H, onClick: () => this.close() });
    const prev = new Button(this, left + 24, y, '<', { width: 48, height: BUTTON_H, onClick: () => turn(-1) });
    const next = new Button(this, left + INNER_W - 24, y, '>', { width: 48, height: BUTTON_H, onClick: () => turn(1) });
    // Con las flechas de los costados se pasa de página desde cualquier botón.
    const items: MenuItem[] = [back, prev, next].map((button) => ({ button, onAdjust: turn }));
    if (done) items.splice(1, 0, { button: new Button(this, cx + 62, y, t.parade, { width: 104, height: BUTTON_H, onClick: () => this.toParade() }), onAdjust: turn });
    new ButtonMenu(this, items, { onBack: () => this.close() });
    // Arranca en la página del barrio en el que anda.
    this.show(Math.max(0, Math.floor(BARRIOS.findIndex((b) => b.id === save.currentBarrio) / RECORDS_PAGE)), false);
  }

  private show(page: number, sound = true): void {
    if (sound) audio.play('click');
    this.page = page;
    for (const o of this.shown) o.destroy();
    this.shown = [];
    const save = saveStore.get();
    const from = page * RECORDS_PAGE;
    this.pageText.setText(`${TEXTS2.records.barrios} ${from + 1}-${Math.min(BARRIOS.length, from + RECORDS_PAGE)}/${BARRIOS.length}`);
    const step = (INNER_W - COL_W) / (GRID_COLS - 1);
    BARRIOS.slice(from, from + RECORDS_PAGE).forEach((b, i) => {
      const x = Math.round(GAME_WIDTH / 2 - INNER_W / 2 + (i % GRID_COLS) * step);
      let y = TOP.grid + Math.floor(i / GRID_COLS) * BARRIO_H;
      this.shown.push(addText(this, x, y, b.name, { color: UI_COLORS.yellow }));
      for (const l of b.levels) {
        y += LEVEL_H;
        const lp = levelProgress(save, l.id);
        this.shown.push(addText(this, x, y, `${TEXTS2.barrio.level} ${l.number}`, { color: UI_COLORS.cream }));
        // Las estrellas, a la altura del medio de las letras.
        for (let s = 0; s < 3; s++) this.shown.push(addIcon(this, x + 44 + s * 10, y + 6, s < lp.stars ? ICON_FRAMES.starSmall : ICON_FRAMES.starSmallEmpty));
        this.shown.push(addText(this, x + COL_W, y, lp.bestScore > 0 ? formatThousands(lp.bestScore) : '-', { color: UI_COLORS.white, origin: [1, 0] }));
      }
    });
  }

  private toParade(): void {
    this.scene.stop(this.from);
    this.scene.start(SCENES.DESFILE, { back: SCENES.MENU });
  }

  private close(): void {
    this.scene.resume(this.from);
    this.scene.stop();
  }
}
