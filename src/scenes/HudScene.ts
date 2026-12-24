import Phaser from 'phaser';
import { PLAYER_TUNING } from '../config/balance';
import { GAME_WIDTH, SCENES } from '../config/constants';
import { UI_COLORS } from '../config/palette';
import { TEXTS, TEXTS2 } from '../config/texts';
import { formatDelta, formatTime } from '../core/LevelClock';
import { formatThousands } from '../core/math';
import type { LifeMark } from '../core/RunState';
import { getItem, type ItemId } from '../data/shop';
import { ICON_FRAMES, TEX, UI_FRAMES } from '../graphics/keys';
import { displayScaleOf, fitToTexture } from '../graphics/renderScale';
import { SIGNAL_FRAMES } from '../graphics/textures/crossingTextures';
import { isTouchPrimary } from '../input/device';
import { TouchControls } from '../input/TouchControls';
import { addText } from '../ui/text';
import type { GameScene, HudInit, ItemHud } from './GameScene';
import { addIcon, iconTexture } from '../graphics/textures/uiTextures';

const BAR = { x: 150, y: 262, w: 180, h: 4 };
/** Tira de los objetos que se llevan: debajo de los puntos (o de la misión, si hay una en marcha). */
const ITEMS_X = 13;
const ITEMS_Y = 57;
const ITEM_STEP = 22;

/** Interfaz durante la partida. Corre como escena aparte, encima del juego. */
export class HudScene extends Phaser.Scene {
  private gameScene!: GameScene;
  private data0!: HudInit;
  private scoreText!: Phaser.GameObjects.BitmapText;
  private coinText!: Phaser.GameObjects.BitmapText;
  private comboText!: Phaser.GameObjects.BitmapText;
  private comboBar!: Phaser.GameObjects.Graphics;
  private blockText!: Phaser.GameObjects.BitmapText;
  private progressBar!: Phaser.GameObjects.Graphics;
  private head!: Phaser.GameObjects.Image;
  private sneakers: Phaser.GameObjects.Image[] = [];
  /** El alfajor: una zapatilla de más, a la izquierda de las propias (se va cuando se gasta). */
  private spare?: Phaser.GameObjects.Image;
  private hadSpare = false;
  private itemBox!: Phaser.GameObjects.Container;
  private itemRing!: Phaser.GameObjects.Graphics;
  private itemKeys = '';
  private itemSlots = new Map<ItemId, number>();
  private sneakerBacking!: Phaser.GameObjects.Graphics;
  private phrase!: Phaser.GameObjects.BitmapText;
  private signalBox!: Phaser.GameObjects.Container;
  private signalIcon!: Phaser.GameObjects.Image;
  private signalText!: Phaser.GameObjects.BitmapText;
  private missionBox!: Phaser.GameObjects.Container;
  private missionText!: Phaser.GameObjects.BitmapText;
  private missionIcon!: Phaser.GameObjects.Image;
  private toast?: Phaser.GameObjects.BitmapText;
  /** Carteles grandes en espera (se muestran de a uno, nunca superpuestos). */
  private bannerQueue: (() => void)[] = [];
  private bannerBusy = false;
  private touch?: TouchControls;
  private displayedScore = 0;
  private lastMultiplier = 1;
  private lastBlockLabel = '';
  private sneakersShifted = false;
  private clock = 0;
  private timerText!: Phaser.GameObjects.BitmapText;
  private splitText!: Phaser.GameObjects.BitmapText;
  private abilityBox!: Phaser.GameObjects.Container;
  private abilityIcon!: Phaser.GameObjects.Image;
  private abilityRing!: Phaser.GameObjects.Graphics;

  constructor() {
    super(SCENES.HUD);
  }

  create(data: HudInit): void {
    this.bannerQueue = [];
    this.bannerBusy = false;
    this.data0 = data;
    this.gameScene = this.scene.get(SCENES.GAME) as GameScene;
    this.sneakers = [];
    this.lastMultiplier = 1;
    this.lastBlockLabel = '';
    this.sneakersShifted = false;
    this.clock = 0;
    this.toast = undefined;
    this.itemKeys = '';
    this.itemSlots = new Map();
    const snap = this.gameScene.getHudSnapshot();
    this.displayedScore = snap.score;

    // Fondos semitransparentes: la HUD se lee sobre cualquier fachada.
    const backing = this.add.graphics();
    backing.fillStyle(0x120c18, 0.45).fillRoundedRect(2, 1, 92, 42, 4);
    backing.fillStyle(0x120c18, 0.45).fillRoundedRect(GAME_WIDTH / 2 - 78, 1, 156, 33, 4);
    this.sneakerBacking = this.add.graphics();

    addText(this, 8, 2, TEXTS.hud.score, { color: UI_COLORS.yellow });
    this.scoreText = addText(this, 7, 9, formatThousands(snap.score), { scale: 2, color: UI_COLORS.white });
    addIcon(this, 12, 32, ICON_FRAMES.coin);
    this.coinText = addText(this, 20, 29, `${snap.coins}`, { color: UI_COLORS.yellow });
    this.comboText = addText(this, 52, 29, '', { color: UI_COLORS.orange });
    this.comboBar = this.add.graphics();

    const cx = GAME_WIDTH / 2;
    const title = data.mode === 'timeTrial' ? `${TEXTS2.hud.timeTrial} · ${TEXTS2.hud.level} ${data.levelNumber}` : `${data.barrioName} · ${TEXTS2.hud.level} ${data.levelNumber}`;
    addText(this, cx, 2, title, { color: data.mode === 'timeTrial' ? UI_COLORS.orange : UI_COLORS.yellow, origin: [0.5, 0] });
    this.blockText = addText(this, cx, 12, '', { color: UI_COLORS.white, origin: [0.5, 0] });
    // Cronómetro (siempre visible) y, al lado, el mejor tiempo personal.
    this.timerText = addText(this, cx, 22, `${TEXTS2.hud.time} 00:00.0`, { color: UI_COLORS.celeste, origin: [0.5, 0] });
    this.splitText = addText(this, cx, 36, '', { color: UI_COLORS.green, origin: [0.5, 0] }).setVisible(false);
    if (data.bestTimeMs !== null) addText(this, cx + 76, 23, formatTime(data.bestTimeMs), { outline: false, color: 0x8a7f96, origin: [1, 0] });

    // Poder especial: ícono con el anillo de recarga y la tecla E (en el celular, el botón táctil).
    this.abilityRing = this.add.graphics();
    this.abilityIcon = this.add.image(0, 0, TEX.icons, ICON_FRAMES.abDash);
    const keyHint = addText(this, 14, -4, 'E', { color: UI_COLORS.yellow });
    const abBg = this.add.graphics();
    abBg.fillStyle(0x120c18, 0.55).fillCircle(0, 0, 13);
    this.abilityBox = this.add.container(18, 240, [abBg, this.abilityRing, this.abilityIcon, keyHint]).setVisible(false);

    for (let i = 0; i < PLAYER_TUNING.lives; i++) this.sneakers.push(addIcon(this, 0, 13, UI_FRAMES.sneakerClean));
    this.hadSpare = snap.items.some((i) => i.id === 'alfajor');
    this.spare = this.hadSpare ? addIcon(this, 0, 13, ICON_FRAMES.itemAlfajor, 1.2) : undefined;
    this.refreshSneakers(data.lifeMarks);
    this.placeSneakers(false);

    this.progressBar = this.add.graphics();
    this.add.image(BAR.x + BAR.w + 9, BAR.y - 3, TEX.ui, UI_FRAMES.flag);
    this.head = fitToTexture(this.add.image(BAR.x, BAR.y - 7, TEX.playerHead));

    // Semáforo peatonal grande (sólo en los cruces).
    this.signalIcon = fitToTexture(this.add.image(0, 0, TEX.hudSignal, SIGNAL_FRAMES.pedStop));
    this.signalText = addText(this, 0, 18, '', { color: UI_COLORS.white, origin: [0.5, 0] });
    const sigBg = this.add.graphics();
    sigBg.fillStyle(0x120c18, 0.6).fillRoundedRect(-30, -16, 60, 46, 4);
    this.signalBox = this.add.container(GAME_WIDTH - 40, 46, [sigBg, this.signalIcon, this.signalText]).setVisible(false);

    // Misión de la basura.
    const misBg = this.add.graphics();
    misBg.fillStyle(0x120c18, 0.5).fillRoundedRect(0, 0, 92, 15, 4);
    this.missionIcon = this.add.image(9, 7, TEX.icons, ICON_FRAMES.trash);
    this.missionText = addText(this, 18, 4, '', { color: UI_COLORS.celeste });
    this.missionBox = this.add.container(2, 46, [misBg, this.missionIcon, this.missionText]).setVisible(false);

    // Objetos de la tienda que lleva (el alfajor va con las zapatillas).
    this.itemBox = this.add.container(ITEMS_X, ITEMS_Y);
    this.itemRing = this.add.graphics();

    this.phrase = addText(this, cx, 66, '', { scale: 2, origin: 0.5 }).setVisible(false);

    if (this.sys.game.device.input.touch) {
      this.touch = new TouchControls(this);
      this.touch.setShown(isTouchPrimary());
      this.input.keyboard?.on('keydown', this.hideTouch, this);
    }

    this.showLevelIntro(data);

    const ev = this.gameScene.events;
    ev.on('hud:life-lost', this.onLifeLost, this);
    ev.on('hud:phrase', this.onPhrase, this);
    ev.on('hud:block', this.onBlock, this);
    ev.on('hud:checkpoint', this.onCheckpoint, this);
    ev.on('hud:split', this.onSplit, this);
    ev.on('hud:unlock', this.onUnlock, this);
    ev.on('hud:record', this.onRecord, this);
    ev.on('hud:ability-ready', this.onAbilityReady, this);
    ev.on('hud:item-used', this.onItemUsed, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      ev.off('hud:split', this.onSplit, this);
      ev.off('hud:unlock', this.onUnlock, this);
      ev.off('hud:record', this.onRecord, this);
      ev.off('hud:ability-ready', this.onAbilityReady, this);
      ev.off('hud:item-used', this.onItemUsed, this);
      ev.off('hud:life-lost', this.onLifeLost, this);
      ev.off('hud:phrase', this.onPhrase, this);
      ev.off('hud:block', this.onBlock, this);
      ev.off('hud:checkpoint', this.onCheckpoint, this);
      this.input.keyboard?.off('keydown', this.hideTouch, this);
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  private hideTouch(): void {
    this.touch?.setShown(false);
  }

  private placeSneakers(shifted: boolean): void {
    this.sneakersShifted = shifted;
    const right = GAME_WIDTH - (shifted ? 38 : 14);
    this.sneakers.forEach((s, i) => s.setX(right - (this.sneakers.length - 1 - i) * 22));
    let left = right - (this.sneakers.length - 1) * 22 - 14;
    if (this.spare) {
      this.spare.setX(left - 6);
      left -= 18;
    }
    this.sneakerBacking.clear();
    this.sneakerBacking.fillStyle(0x120c18, 0.45).fillRoundedRect(left, 2, right + 14 - left, 22, 4);
    this.signalBox?.setX(shifted ? GAME_WIDTH - 64 : GAME_WIDTH - 40);
  }

  /** Las zapatillas perdidas se marcan desde la derecha: sucia (sorete) o pisada (auto). */
  private refreshSneakers(allMarks: readonly LifeMark[]): void {
    // La primera que se perdió fue la del alfajor: las propias empiezan a contar después.
    const marks = this.hadSpare ? allMarks.slice(1) : allMarks;
    const n = this.sneakers.length;
    this.sneakers.forEach((icon, i) => {
      const lostIndex = n - 1 - i;
      const mark = marks[lostIndex];
      const frame = !mark ? UI_FRAMES.sneakerClean : mark === 'car' ? ICON_FRAMES.sneakerFlat : UI_FRAMES.sneakerDirty;
      fitToTexture(icon.setTexture(iconTexture(this.textures, frame), frame));
    });
  }

  /** Cartel grande en el centro. Si ya hay uno, espera su turno: nunca se superponen. */
  private banner(lines: { text: string; scale: number; color: number }[], delay = 0, hold = 2000): void {
    const show = () => {
      this.bannerBusy = true;
      const cx = GAME_WIDTH / 2;
      let y = 70;
      const objs = lines.map((l) => {
        const t = addText(this, cx, y, l.text, { scale: l.scale, color: l.color, origin: 0.5 }).setAlpha(0);
        y += 9 * l.scale + 6;
        return t;
      });
      this.tweens.add({ targets: objs, alpha: 1, delay, duration: 160 });
      this.tweens.add({
        targets: objs,
        alpha: 0,
        delay: delay + hold,
        duration: 400,
        onComplete: () => {
          objs.forEach((o) => o.destroy());
          this.bannerBusy = false;
          this.bannerQueue.shift()?.();
        },
      });
    };
    // El que llega mientras se ve otro, espera su turno.
    if (this.bannerBusy) this.bannerQueue.push(show);
    else show();
  }

  private blockLine(i: number): string {
    const b = this.data0.blocks[i];
    if (!b) return '';
    // Mientras no estén cargadas las esquinas, sólo la calle.
    return b.from && b.to ? `${b.street}, ENTRE ${b.from} Y ${b.to}` : b.street;
  }

  private showLevelIntro(data: HudInit): void {
    if (data.startBlock > 0) {
      this.banner([
        { text: `${TEXTS2.hud.block} ${data.startBlock + 1}/${data.blocks.length}`, scale: 3, color: UI_COLORS.yellow },
        { text: TEXTS2.game.checkpoint, scale: 1, color: UI_COLORS.green },
      ]);
      return;
    }
    this.banner([
      { text: `${TEXTS2.hud.level} ${data.levelNumber} · ${data.envLabel}`, scale: 3, color: UI_COLORS.yellow },
      { text: data.levelName, scale: 1, color: UI_COLORS.orange },
      { text: `${TEXTS2.hud.block} 1 · ${this.blockLine(0)}`, scale: 1, color: UI_COLORS.cream },
    ]);
    const go = addText(this, GAME_WIDTH / 2, 132, TEXTS.game.go, { scale: 2, color: UI_COLORS.orange, origin: 0.5 }).setAlpha(0);
    this.tweens.add({ targets: go, alpha: 1, delay: 700, duration: 120 });
    this.tweens.add({ targets: go, alpha: 0, delay: 2100, duration: 400, onComplete: () => go.destroy() });
  }

  private onBlock(index: number): void {
    if (index === 0) return;
    this.banner(
      [
        { text: `${TEXTS2.hud.block} ${index + 1}/${this.data0.blocks.length}`, scale: 3, color: UI_COLORS.yellow },
        { text: this.blockLine(index), scale: 1, color: UI_COLORS.cream },
      ],
      0,
      1600,
    );
  }

  private onCheckpoint(blocksCompleted: number): void {
    this.toast?.destroy();
    const t = addText(this, GAME_WIDTH / 2, BAR.y - 14, `${TEXTS2.game.checkpoint} · ${TEXTS2.hud.block} ${blocksCompleted}/${this.data0.blocks.length}`, {
      color: UI_COLORS.green,
      origin: [0.5, 1],
    });
    this.toast = t;
    this.tweens.add({ targets: t, alpha: 0, delay: 2200, duration: 400, onComplete: () => t.destroy() });
  }

  /** Diferencia con el mejor parcial personal en cada esquina. */
  private onSplit(deltaMs: number): void {
    this.tweens.killTweensOf(this.splitText);
    this.splitText
      .setText(`${TEXTS2.hud.split} ${formatDelta(deltaMs)}`)
      .setTint(deltaMs <= 0 ? UI_COLORS.green : UI_COLORS.red)
      .setVisible(true)
      .setAlpha(1);
    this.tweens.add({ targets: this.splitText, alpha: 0, delay: 2200, duration: 400, onComplete: () => this.splitText.setVisible(false) });
  }

  private onUnlock(name: string): void {
    this.banner(
      [
        { text: TEXTS2.hud.newCharacter, scale: 2, color: UI_COLORS.green },
        { text: name, scale: 1, color: UI_COLORS.yellow },
      ],
      0,
      2200,
    );
  }

  /** Animación del cronómetro cuando se bate un récord. */
  private onRecord(timeRecord: boolean): void {
    if (!timeRecord) return;
    this.timerText.setTint(UI_COLORS.green);
    this.tweens.add({ targets: this.timerText, scale: { from: 1.6, to: 1 }, duration: 380, ease: 'Back.easeOut', repeat: 2 });
  }

  /** Un objeto hizo efecto: su ícono salta y se desvanece (el del broche queda, porque sigue puesto). */
  private onItemUsed(id: ItemId): void {
    const slot = this.itemSlots.get(id);
    if (slot === undefined) return;
    const icon = addIcon(this, this.itemBox.x + slot * ITEM_STEP, this.itemBox.y, getItem(id)!.icon, 1.3);
    this.tweens.add({ targets: icon, y: '-=16', scale: icon.scaleX * 1.5, alpha: 0, duration: 520, ease: 'Quad.easeOut', onComplete: () => icon.destroy() });
  }

  /** La tira de objetos se rearma sólo cuando cambia algo; el anillo de la espinaca, en cada cuadro. */
  private updateItems(items: readonly ItemHud[], touchShown: boolean): void {
    const spinach = items.find((i) => i.id === 'espinaca') ?? null;
    this.touch?.setItem(spinach ? { left: spinach.left } : null);
    // Con los controles táctiles, la espinaca es un botón: no se repite en la tira.
    const shown = items.filter((i) => i.id !== 'alfajor' && !(touchShown && i.id === 'espinaca'));
    const keys = shown.map((i) => `${i.id}${i.left === null ? '' : '*'}`).join();
    if (keys !== this.itemKeys) {
      this.itemKeys = keys;
      this.itemSlots = new Map(shown.map((i, k) => [i.id, k]));
      this.itemBox.removeAll(true);
      shown.forEach((it, k) => {
        const bg = this.add.graphics();
        bg.fillStyle(0x120c18, 0.55).fillCircle(k * ITEM_STEP, 0, 10);
        this.itemBox.add([bg, addIcon(this, k * ITEM_STEP, 0, getItem(it.id)!.icon)]);
        if (it.id === 'espinaca' && it.left === null) this.itemBox.add(addText(this, k * ITEM_STEP + 5, 1, 'Q', { color: UI_COLORS.yellow }));
      });
    }
    const y = ITEMS_Y + (this.missionBox.visible ? 18 : 0);
    this.itemBox.setY(y);
    const g = this.itemRing;
    g.clear();
    shown.forEach((it, k) => {
      if (it.left === null || it.left <= 0) return;
      g.lineStyle(2, it.id === 'espinaca' ? 0xff8a1f : 0x7ccaf2, 1).beginPath();
      g.arc(ITEMS_X + k * ITEM_STEP, y, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * it.left, false);
      g.strokePath();
    });
  }

  private onAbilityReady(): void {
    this.tweens.add({ targets: this.abilityBox, scale: { from: 1.4, to: 1 }, duration: 260, ease: 'Back.easeOut' });
  }

  private onLifeLost(lives: number): void {
    const marks = this.gameScene.getHudSnapshot().lifeMarks;
    this.refreshSneakers(marks);
    if (this.spare) {
      // Se perdió la zapatilla de más: el alfajor se va y las propias quedan como estaban.
      const spare = this.spare;
      this.spare = undefined;
      this.placeSneakers(this.sneakersShifted);
      this.tweens.add({ targets: spare, y: '+=10', scale: spare.scaleX * 1.6, alpha: 0, duration: 480, ease: 'Quad.easeOut', onComplete: () => spare.destroy() });
      return;
    }
    const index = Math.max(0, Math.min(this.sneakers.length - 1, lives));
    const icon = this.sneakers[index];
    if (!icon) return;
    const size = displayScaleOf(icon.texture);
    this.tweens.add({ targets: icon, scale: { from: 2 * size, to: size }, duration: 260, ease: 'Back.easeOut' });
    this.tweens.add({ targets: icon, angle: { from: -15, to: 15 }, duration: 60, yoyo: true, repeat: 3, onComplete: () => icon.setAngle(0) });
  }

  private onPhrase(text: string, color: number): void {
    this.tweens.killTweensOf(this.phrase);
    // Con un cartel grande en pantalla, la frase va más abajo para no pisarlo.
    this.phrase.setY(this.bannerBusy ? 156 : 66);
    this.phrase.setText(text).setTint(color).setVisible(true).setAlpha(1).setScale(1);
    this.tweens.add({ targets: this.phrase, scale: 2, duration: 160, ease: 'Back.easeOut' });
    this.tweens.add({ targets: this.phrase, alpha: 0, delay: 1000, duration: 260, onComplete: () => this.phrase.setVisible(false) });
  }

  update(_time: number, delta: number): void {
    if (!this.gameScene.sys.isActive() && !this.gameScene.sys.isPaused()) return;
    const snap = this.gameScene.getHudSnapshot();
    const dt = Math.min(delta, 50) / 1000;
    this.clock += dt;

    // Contador "rodante" del puntaje.
    const diff = snap.score - this.displayedScore;
    if (Math.abs(diff) < 1) this.displayedScore = snap.score;
    else this.displayedScore += diff * Math.min(1, dt * 10) + Math.sign(diff) * 0.5;
    this.scoreText.setText(formatThousands(Math.round(this.displayedScore)));
    this.coinText.setText(`${snap.coins}`);
    this.timerText.setText(`${TEXTS2.hud.time} ${formatTime(snap.timeMs)}`);

    // Poder especial: anillo de recarga (lleno = listo).
    const ab = snap.ability;
    const touchShown = this.touch?.isShown ?? false;
    this.abilityBox.setVisible(ab !== null && !touchShown);
    this.touch?.setSpecial(ab ? { icon: ab.icon, charge: ab.charge, active: ab.active } : null);
    if (ab) {
      this.abilityIcon.setFrame(ab.icon).setAlpha(ab.ready || ab.active ? 1 : 0.45);
      const g = this.abilityRing;
      g.clear();
      g.lineStyle(2, 0x4a3657, 1).strokeCircle(0, 0, 11);
      const color = ab.active ? 0xff8a1f : ab.ready ? 0x6fe07a : 0xffd23f;
      const frac = ab.active ? 1 : ab.charge;
      if (frac > 0) {
        g.lineStyle(2, color, 1).beginPath();
        g.arc(0, 0, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac, false);
        g.strokePath();
      }
    }

    // Multiplicador
    if (snap.multiplier > 1) {
      this.comboText.setText(`×${snap.multiplier}`);
      this.comboBar.clear();
      this.comboBar.fillStyle(0x120c18, 1).fillRect(66, 31, 24, 5);
      this.comboBar.fillStyle(0xff8a1f, 1).fillRect(67, 32, Math.round(22 * snap.comboProgress), 3);
      if (snap.multiplier > this.lastMultiplier) {
        this.tweens.add({ targets: this.comboText, scale: { from: 2, to: 1 }, duration: 220, ease: 'Back.easeOut' });
      }
    } else if (this.lastMultiplier > 1) {
      this.comboText.setText('');
      this.comboBar.clear();
    }
    this.lastMultiplier = snap.multiplier;

    // Cuadra actual o esquina con cruce.
    const block = this.data0.blocks[snap.block - 1];
    const label = snap.crossing
      ? `${TEXTS2.hud.corner} ${this.data0.blocks[snap.crossing.index]?.to ?? ''}`.trim()
      : `${TEXTS2.hud.block} ${snap.block}/${snap.blocks} · ${block?.street ?? ''}`;
    if (label !== this.lastBlockLabel) {
      this.lastBlockLabel = label;
      this.blockText.setText(label);
    }

    // Semáforo peatonal grande en la HUD.
    const c = snap.crossing;
    this.signalBox.setVisible(c !== null);
    if (c) {
      const flashOn = Math.floor(this.clock * 2.5) % 2 === 0;
      if (c.signal === 'walk') {
        this.signalIcon.setFrame(SIGNAL_FRAMES.pedWalk);
        this.signalText.setText(TEXTS2.hud.cross).setTint(UI_COLORS.green);
      } else if (c.signal === 'flash') {
        this.signalIcon.setFrame(flashOn ? SIGNAL_FRAMES.pedWalk : SIGNAL_FRAMES.pedOff);
        this.signalText.setText(`${TEXTS2.hud.hurry} ${Math.ceil(c.secondsOfWalkLeft)}`).setTint(UI_COLORS.orange);
      } else {
        this.signalIcon.setFrame(SIGNAL_FRAMES.pedStop);
        this.signalText.setText(`${TEXTS2.hud.wait} ${Math.ceil(c.secondsUntilWalk)}`).setTint(c.onRoad ? UI_COLORS.red : UI_COLORS.white);
      }
    }

    // Misión.
    const m = snap.mission;
    this.missionBox.setVisible(m !== null && m.status === 'active');
    if (m && m.status === 'active') {
      const animal = m.kind === 'animal';
      this.missionIcon.setFrame(animal ? ICON_FRAMES.paw : ICON_FRAMES.trash);
      const done = m.collected >= m.required;
      this.missionText.setText(animal ? (done ? TEXTS2.hud.toOwner : `${TEXTS2.hud.dog} ${m.collected}/${m.required}`) : done ? TEXTS2.hud.tacho : `${TEXTS2.hud.trash} ${m.collected}/${m.required}`);
    }

    this.updateItems(snap.items, touchShown);

    // Barra de progreso del nivel, con una marca en cada esquina.
    const g = this.progressBar;
    g.clear();
    g.fillStyle(0x120c18, 0.85).fillRect(BAR.x - 2, BAR.y - 2, BAR.w + 4, BAR.h + 4);
    g.fillStyle(0x4a3657, 1).fillRect(BAR.x, BAR.y, BAR.w, BAR.h);
    g.fillStyle(0xffd23f, 1).fillRect(BAR.x, BAR.y, Math.round(BAR.w * snap.progress), BAR.h);
    g.fillStyle(0xfff3a0, 1).fillRect(BAR.x, BAR.y, Math.round(BAR.w * snap.progress), 1);
    this.data0.blockEnds.slice(0, -1).forEach((f) => {
      g.fillStyle(0xfff4d6, 1).fillRect(Math.round(BAR.x + BAR.w * f), BAR.y - 2, 1, BAR.h + 4);
    });
    this.head.setX(Math.round(BAR.x + BAR.w * snap.progress));

    const shift = this.touch?.isShown ?? false;
    if (shift !== this.sneakersShifted) this.placeSneakers(shift);
  }
}
