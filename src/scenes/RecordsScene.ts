import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { UI_COLORS } from '../config/palette';
import { TEXTS2 } from '../config/texts';
import { formatThousands } from '../core/math';
import { barrioStars, levelProgress } from '../core/progress';
import { records } from '../core/records';
import { saveStore } from '../core/save';
import { BARRIOS } from '../data/campaign';
import { ICON_FRAMES } from '../graphics/keys';
import { Button } from '../ui/Button';
import { ButtonMenu } from '../ui/ButtonMenu';
import { addDim, addPanel } from '../ui/Panel';
import { addText } from '../ui/text';
import { addIcon } from '../graphics/textures/uiTextures';

const PANEL_W = 400;
/** Ancho útil del cartel (los renglones de estadísticas y la grilla de barrios). */
const INNER_W = 360;
const BUTTON_H = 17;
/** Barrios por fila y lo que mide cada columna: nivel, estrellas y puntaje. */
const GRID_COLS = 3;
const COL_W = 108;
const BARRIO_NAME_H = 12;
const GRID_ROW_GAP = 6;
/** Medidas verticales: holgadas con una sola fila de barrios, apretadas cuando hay dos. */
const ROOMY = { pad: 10, title: 28, statRow: 13, gridGap: 12, levelRow: 11, buttonGap: 14, bottom: 11 };
const COMPACT = { pad: 8, title: 26, statRow: 12, gridGap: 8, levelRow: 10, buttonGap: 10, bottom: 9 };

/** Récords personales y estadísticas (superpuesta al menú). */
export class RecordsScene extends Phaser.Scene {
  private from: string = SCENES.MENU;

  constructor() {
    super(SCENES.RECORDS);
  }

  init(data: { from?: string }): void {
    this.from = data?.from ?? SCENES.MENU;
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const t = TEXTS2.records;
    const r = records.get();
    const save = saveStore.get();
    const playable = BARRIOS.filter((b) => b.levels.length > 0);
    const totalStars = playable.reduce((acc, b) => acc + barrioStars(save, b).stars, 0);
    const rows: [string, string][] = [
      [t.best, formatThousands(r.bestScore)],
      [t.coins, formatThousands(save.wallet.coins)],
      [t.levels, `${save.stats.levelsCompleted}`],
      [t.stars, `${totalStars}/${playable.length * 9}`],
      [t.played, formatThousands(r.gamesPlayed)],
      [t.dodged, formatThousands(r.totalDodged)],
    ];

    // Los barrios van en columnas, de a tres por fila: uno debajo del otro no entran (el tercero quedaba tapado por el botón).
    const maxLevels = Math.max(...playable.map((b) => b.levels.length));
    const gridRows = Math.max(1, Math.ceil(playable.length / GRID_COLS));
    const m = gridRows === 1 ? ROOMY : COMPACT;
    const blockH = BARRIO_NAME_H + maxLevels * m.levelRow;
    const gridH = gridRows * blockH + (gridRows - 1) * GRID_ROW_GAP;
    // El cartel mide lo que ocupa lo que muestra y queda centrado.
    const panelH = Math.min(GAME_HEIGHT - 8, m.pad + m.title + rows.length * m.statRow + m.gridGap + gridH + m.buttonGap + BUTTON_H + m.bottom);
    const top = Math.round((GAME_HEIGHT - panelH) / 2);
    addDim(this, 0.6);
    addPanel(this, cx, top + panelH / 2, PANEL_W, panelH);
    addText(this, cx, top + m.pad, t.title, { scale: 2, color: UI_COLORS.yellow, origin: [0.5, 0] });

    const left = cx - INNER_W / 2;
    const right = cx + INNER_W / 2;
    let y = top + m.pad + m.title;
    rows.forEach(([label, value], i) => {
      addText(this, left, y, label, { color: UI_COLORS.cream });
      addText(this, right, y, value, { color: i === 0 ? UI_COLORS.yellow : UI_COLORS.white, origin: [1, 0] });
      y += m.statRow;
    });

    const gridTop = y + m.gridGap;
    const colStep = (INNER_W - COL_W) / (GRID_COLS - 1);
    playable.forEach((b, i) => {
      const row = Math.floor(i / GRID_COLS);
      // La última fila, si no está completa, queda centrada.
      const inRow = Math.min(GRID_COLS, playable.length - row * GRID_COLS);
      const x0 = Math.round(left + (i % GRID_COLS) * colStep + ((GRID_COLS - inRow) * colStep) / 2);
      let by = gridTop + row * (blockH + GRID_ROW_GAP);
      addText(this, x0, by, b.name, { color: UI_COLORS.yellow });
      by += BARRIO_NAME_H;
      b.levels.forEach((l) => {
        const lp = levelProgress(save, l.id);
        addText(this, x0, by, `${TEXTS2.barrio.level} ${l.number}`, { color: UI_COLORS.cream });
        // Las estrellas, a la altura del medio de las letras.
        for (let s = 0; s < 3; s++) addIcon(this, x0 + 42 + s * 10, by + 6, s < lp.stars ? ICON_FRAMES.starSmall : ICON_FRAMES.starSmallEmpty);
        addText(this, x0 + COL_W, by, lp.bestScore > 0 ? formatThousands(lp.bestScore) : '-', { color: UI_COLORS.white, origin: [1, 0] });
        by += m.levelRow;
      });
    });

    const back = new Button(this, cx, Math.round(top + panelH - m.bottom - BUTTON_H / 2), t.back, { width: 130, height: BUTTON_H, onClick: () => this.close() });
    new ButtonMenu(this, [{ button: back }], { onBack: () => this.close() });
  }

  private close(): void {
    this.scene.resume(this.from);
    this.scene.stop();
  }
}
