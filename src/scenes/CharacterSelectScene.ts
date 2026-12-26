import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { prefetcher } from '../assets/prefetch';
import { audio } from '../audio/AudioManager';
import { GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { UI_COLORS } from '../config/palette';
import { TEXTS2 } from '../config/texts';
import { checkCharacterUnlocks, coinUnlockProgress, unlockProgress } from '../core/achievementsLogic';
import { formatTime } from '../core/LevelClock';
import type { GameMode } from '../core/leaderboard';
import { formatThousands } from '../core/math';
import { carriedItems } from '../core/progress';
import { recordsRepo } from '../core/recordsRepository';
import { createRun } from '../core/RunState';
import { saveStore } from '../core/save';
import { ABILITIES, abilityCooldown } from '../data/abilities';
import { ACHIEVEMENTS } from '../data/achievements';
import { getLevel, type LevelRef } from '../data/campaign';
import { CHARACTERS, isPlayable, statBars, type CharacterDef } from '../data/characters';
import { portraitKey } from '../data/playerArt';
import { ITEMS, type ItemId } from '../data/shop';
import { ANIM } from '../graphics/animations';
import { characterFiles, ensureCharacterPreview } from '../graphics/characterTextures';
import { ICON_FRAMES } from '../graphics/keys';
import { addIcon, addPanelImage } from '../graphics/textures/uiTextures';
import { PLAYER_FRAME } from '../graphics/textures/playerTextures';
import { fitToTexture } from '../graphics/renderScale';
import { addShadow } from '../graphics/shadow';
import { Button } from '../ui/Button';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { isTouchPrimary } from '../input/device';
import { uniqueKeyEvents } from '../input/keyEvents';
import { openShop } from './ShopScene';

const COLS = 3;
const CELL_W = 44;
const CELL_H = 50;
const GRID_X = 10;
const GRID_Y = 30;
const PANEL = { x: 152, y: 28, w: 322, h: 204 };
/** Cuánto hay que quedarse en un personaje para que se adelante la bajada de sus dibujos (ms). */
const PREFETCH_DELAY = 250;
/** Alto del retrato (ilustración grande) en la vista del personaje y en las fichas. */
const PORTRAIT_H = 76;
const CARD_PORTRAIT_H = 41;
/** Silueta de lo que todavía no se tiene: un violeta más claro que el panel, para que se adivine quién (o qué) es. */
const SILHOUETTE = 0x5f4a75;

/**
 * Selección de personaje (antes de cada partida), con estética arcade.
 * Muestra habilidad, pasiva, desventaja, estadísticas, récords con ese
 * personaje y, si está bloqueado, el desafío que falta cumplir.
 * El personaje no se puede cambiar en medio de una partida.
 */
export class CharacterSelectScene extends Phaser.Scene {
  private levelRef: LevelRef = { barrioId: 'san-telmo', levelIndex: 0 };
  private mode: GameMode = 'normal';
  private index = 0;
  private cells: { frame: Phaser.GameObjects.Image; sprite: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image }[] = [];
  private detail: Phaser.GameObjects.GameObject[] = [];
  private prefetch?: Phaser.Time.TimerEvent;
  /** Ya está entrando al nivel: los toques de más no vuelven a empezar el fundido. */
  private leaving = false;
  private playButton!: Button;
  private coinText!: Phaser.GameObjects.BitmapText;
  private coinIcon!: Phaser.GameObjects.Image;
  /** Los objetos de la tienda: a color los que van a la partida. */
  private bag: { id: ItemId; icon: Phaser.GameObjects.Image }[] = [];

  constructor() {
    super(SCENES.CHARACTER);
  }

  init(data: { levelRef?: LevelRef; mode?: GameMode }): void {
    if (data?.levelRef) this.levelRef = data.levelRef;
    this.mode = data?.mode ?? 'normal';
    this.cells = [];
    this.detail = [];
    this.leaving = false;
  }

  preload(): void {
    queueArt(this, 'portraits');
    showSlowLoading(this);
  }

  create(): void {
    const t = TEXTS2.character;
    applyArt(this, 'portraits');
    // Quien ya había juntado las monedas de un personaje lo encuentra destrabado al entrar.
    saveStore.update((s) => void checkCharacterUnlocks(s));
    this.cameras.main.setBackgroundColor('#2a1d33');
    addText(this, 10, 6, t.title, { scale: 2, color: UI_COLORS.yellow });
    const found = getLevel(this.levelRef);
    if (found) {
      const modeLabel = this.mode === 'timeTrial' ? TEXTS2.hud.timeTrial : 'NORMAL';
      addText(this, GAME_WIDTH - 8, 5, `${found.barrio.name} · NIVEL ${found.level.number} · ${modeLabel}`, { outline: false, color: UI_COLORS.gray, origin: [1, 0] });
    }
    // Las monedas, despegadas del cartel de abajo (antes los números apoyaban en su borde).
    this.coinText = addText(this, GAME_WIDTH - 8, 15, '', { color: UI_COLORS.yellow, origin: [1, 0] });
    this.coinIcon = addIcon(this, 0, 19, ICON_FRAMES.coin);
    this.buildBag();
    this.refreshWallet();

    const save = saveStore.get();
    CHARACTERS.forEach((c, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const x = GRID_X + col * CELL_W + CELL_W / 2;
      const y = GRID_Y + row * CELL_H;
      const frame = addPanelImage(this, x, y + CELL_H / 2, CELL_W - 2, CELL_H - 2).setInteractive({ useHandCursor: true });
      const sprite = this.figure(c, x, y + CELL_H - 3, CARD_PORTRAIT_H, 1, i % 3);
      const unlocked = this.isUnlocked(c);
      if (!unlocked) {
        // Silueta con candado (y signo de pregunta si es un personaje futuro).
        sprite.setTintFill(SILHOUETTE);
        addIcon(this, x + 12, y + 12, ICON_FRAMES.lock);
        if (c.unlock.kind === 'future') addText(this, x - 14, y + 4, '?', { color: UI_COLORS.gray });
      } else if (!save.seenCharacters.includes(c.id)) {
        // Etiqueta al pie de la ficha: arriba le tapaba la cabeza al personaje.
        const top = y + CELL_H - 13;
        const tag = addText(this, x, top - 1, '¡NUEVO!', { outline: false, color: 0x120c18, origin: [0.5, 0] });
        const w = Math.min(CELL_W - 4, Math.ceil(tag.width) + 4);
        const band = this.add.graphics();
        band.fillStyle(0x120c18, 1).fillRoundedRect(x - w / 2 - 1, top - 1, w + 2, 11, 3);
        band.fillStyle(0x6fe07a, 1).fillRoundedRect(x - w / 2, top, w, 9, 2);
        this.children.bringToTop(tag);
      }
      frame.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => (this.index === i ? this.confirm() : this.setIndex(i, true)));
      this.cells.push({ frame, sprite });
    });

    addPanelImage(this, PANEL.x + PANEL.w / 2, PANEL.y + PANEL.h / 2, PANEL.w, PANEL.h);
    this.playButton = new Button(this, GAME_WIDTH / 2 + 60, GAME_HEIGHT - 16, t.play, { width: 150, height: 20, onClick: () => this.confirm() });
    const back = new Button(this, 80, GAME_HEIGHT - 16, t.back, { width: 120, height: 20, onClick: () => this.back() });
    back.container.setDepth(5);
    new Button(this, GAME_WIDTH - 51, GAME_HEIGHT - 16, isTouchPrimary() ? TEXTS2.shop.openTouch : TEXTS2.shop.open, { width: 90, height: 20, onClick: () => this.toShop() });
    addText(this, GAME_WIDTH / 2 + 60, PANEL.y + PANEL.h + 2, t.locked4ever, { outline: false, color: UI_COLORS.gray, origin: [0.5, 0] });

    this.input.keyboard?.on('keydown', uniqueKeyEvents((e: KeyboardEvent) => {
      const n = CHARACTERS.length;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.setIndex((this.index - 1 + n) % n, true);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.setIndex((this.index + 1) % n, true);
      else if (e.code === 'ArrowUp' || e.code === 'KeyW') this.setIndex((this.index - COLS + n) % n, true);
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') this.setIndex((this.index + COLS) % n, true);
      else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') this.confirm();
      else if (e.code === 'KeyT') this.toShop();
      else if (e.code === 'Escape' || e.code === 'Backspace') this.back();
    }));

    const selected = CHARACTERS.findIndex((c) => c.id === save.selectedCharacter);
    this.setIndex(Math.max(0, selected), false);
    this.cameras.main.fadeIn(200, 18, 12, 24);
  }

  /**
   * Figura de un personaje parada con los pies en (x, y): su retrato (la
   * ilustración grande, con una respiración suave) si tiene, o si no el dibujo
   * animado del juego a la escala pedida.
   */
  private figure(c: CharacterDef, x: number, y: number, portraitH: number, spriteScale: number, startFrame: number): Phaser.GameObjects.Sprite | Phaser.GameObjects.Image {
    const portrait = portraitKey(c.lookId);
    if (this.textures.exists(portrait)) {
      const img = this.add.image(x, y, portrait).setOrigin(0.5, 1);
      const s = portraitH / img.height;
      img.setScale(s);
      this.tweens.add({ targets: img, scaleY: s * 1.015, duration: 1300 + startFrame * 170, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      return img;
    }
    const key = ensureCharacterPreview(this, c.id);
    const sprite = fitToTexture(this.add.sprite(x, y, key, 'idle0').setOrigin(PLAYER_FRAME.originX, PLAYER_FRAME.originY), spriteScale);
    sprite.play({ key: ANIM.preview(c.id), startFrame });
    return sprite;
  }

  private toShop(): void {
    openShop(this, () => this.refreshWallet());
  }

  /** Las monedas y los objetos que se llevan (cambian al pasar por la tienda). */
  private refreshWallet(): void {
    const save = saveStore.get();
    this.coinText.setText(formatThousands(save.wallet.coins));
    this.coinIcon.setX(Math.round(this.coinText.x - this.coinText.width - 7));
    const carried = carriedItems(save);
    this.bag.forEach(({ id, icon }) => {
      // Los que no lleva, en silueta (como los personajes trabados).
      if (carried.includes(id)) icon.clearTint().setAlpha(1);
      else icon.setTintFill(SILHOUETTE).setAlpha(0.8);
    });
  }

  /** La mochila, debajo de los personajes: qué objetos de la tienda van a esta partida. Tocarla abre la tienda. */
  private buildBag(): void {
    const cx = GRID_X + (COLS * CELL_W) / 2;
    const top = GRID_Y + Math.ceil(CHARACTERS.length / COLS) * CELL_H + 6;
    addText(this, cx, top, TEXTS2.character.bag, { outline: false, color: UI_COLORS.cream, origin: [0.5, 0] });
    this.bag = ITEMS.map((item, i) => ({ id: item.id, icon: addIcon(this, cx + (i - (ITEMS.length - 1) / 2) * 29, top + 26, item.icon, 1.4) }));
    this.add
      .zone(cx, top + 20, COLS * CELL_W, 44)
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.toShop());
  }

  private isUnlocked(c: CharacterDef): boolean {
    return isPlayable(c) && saveStore.get().unlocks.characters.includes(c.id);
  }

  private keep<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.detail.push(o);
    return o;
  }

  private setIndex(i: number, sound: boolean): void {
    this.index = i;
    if (sound) audio.play('click');
    this.cells.forEach((cell, k) => cell.frame.setTint(k === i ? 0xffe08a : 0xffffff));
    this.detail.forEach((o) => {
      this.tweens.killTweensOf(o);
      o.destroy();
    });
    this.detail = [];
    const c = CHARACTERS[i];
    const unlocked = this.isUnlocked(c);
    const t = TEXTS2.character;
    const px = PANEL.x + 8;
    let y = PANEL.y + 6;

    // Imagen grande del personaje.
    const feet = this.textures.exists(portraitKey(c.lookId)) ? PANEL.y + 81 : PANEL.y + 92;
    this.keep(addShadow(this, PANEL.x + 40, feet, 2).setAlpha(0.35).setDepth(0));
    const big = this.keep(this.figure(c, PANEL.x + 40, feet, PORTRAIT_H, 2, 0));
    if (!unlocked) big.setTintFill(SILHOUETTE);
    if (sound) this.tweens.add({ targets: big, alpha: { from: 0, to: 1 }, y: { from: big.y + 4, to: big.y }, duration: 160, ease: 'Quad.easeOut' });

    const tx = PANEL.x + 84;
    this.keep(addText(this, tx, y, c.name, { color: UI_COLORS.yellow }));
    y += 11;
    this.keep(addText(this, tx, y, c.role, { outline: false, color: UI_COLORS.orange }));
    y += 10;
    this.keep(addText(this, tx, y, c.description, { outline: false, color: UI_COLORS.cream, maxWidth: PANEL.w - 92 }));
    y = PANEL.y + 50;

    // Barras de estadísticas.
    const bars = statBars(c.stats);
    const g = this.keep(this.add.graphics());
    ([
      [t.speed, bars.speed],
      [t.jump, bars.jump],
      [t.control, bars.control],
    ] as [string, number][]).forEach(([label, v], k) => {
      const by = y + k * 10;
      this.keep(addText(this, tx, by, label, { outline: false, color: UI_COLORS.gray }));
      for (let b = 0; b < 5; b++) {
        g.fillStyle(b < v ? 0x6fe07a : 0x4a3657, 1).fillRect(tx + 57 + b * 9, by + 1, 7, 5);
      }
    });
    y = PANEL.y + 84;

    // Habilidad, pasiva y desventaja.
    if (c.ability) {
      const info = ABILITIES[c.ability];
      this.keep(addIcon(this, px + 8, y + 6, info.icon));
      this.keep(addText(this, px + 20, y, `${t.special}: ${info.name}`, { color: UI_COLORS.yellow }));
      this.keep(addText(this, PANEL.x + PANEL.w - 8, y, `${t.cooldown} ${abilityCooldown(c.ability)} S`, { outline: false, color: UI_COLORS.gray, origin: [1, 0] }));
      y += 10;
      this.keep(addText(this, px + 20, y, info.description, { outline: false, color: UI_COLORS.cream, maxWidth: PANEL.w - 30 }));
      y += 20;
    } else {
      this.keep(addText(this, px, y, `${t.special}: ${t.soon}`, { color: UI_COLORS.gray }));
      y += 20;
    }
    this.keep(addText(this, px, y, `${t.passive}: ${c.passive.name}`, { color: UI_COLORS.celeste }));
    y += 10;
    this.keep(addText(this, px, y, c.passive.description, { outline: false, color: UI_COLORS.cream, maxWidth: PANEL.w - 16 }));
    y += 12;
    if (c.drawback) {
      this.keep(addText(this, px, y, `${t.drawback}: ${c.drawback}`, { outline: false, color: 0xff9a8e, maxWidth: PANEL.w - 16 }));
      y += 12;
    }

    // Récords con este personaje en este nivel, o el desafío para desbloquearlo.
    y = PANEL.y + PANEL.h - 26;
    const found = getLevel(this.levelRef);
    if (unlocked && found) {
      const best = recordsRepo.profileCharacterBest(found.level.id, this.mode, saveStore.activeProfile().id, c.id);
      this.keep(addIcon(this, px + 5, y + 4, ICON_FRAMES.clock));
      this.keep(addText(this, px + 14, y, `${t.bestTime}: ${formatTime(best.time?.timeMs ?? null)}`, { color: UI_COLORS.white }));
      this.keep(addIcon(this, px + 5, y + 15, ICON_FRAMES.trophy));
      this.keep(addText(this, px + 14, y + 11, `${t.bestScore}: ${best.score ? formatThousands(best.score.score) : '-'}`, { color: UI_COLORS.white }));
    } else if (c.unlock.kind !== 'starter') {
      const save = saveStore.get();
      const prog = unlockProgress(save, c);
      const challenge = `${ACHIEVEMENTS[c.unlock.counter].label}: ${prog.current}/${prog.target}`;
      const coins = coinUnlockProgress(save, c);
      this.keep(addIcon(this, px + 5, y + 4, ICON_FRAMES.lock));
      if (coins) {
        // Dos caminos: su desafío o el total de monedas juntadas (gastarlas no lo baja).
        const [join, total] = t.orCoins;
        this.keep(addText(this, px + 14, y, `${t.challenge}: ${challenge}`, { color: UI_COLORS.white }));
        this.keep(addIcon(this, px + 5, y + 15, ICON_FRAMES.coin));
        this.keep(addText(this, px + 14, y + 11, `${join} ${coins.target} ${total}: ${coins.current}/${coins.target}`, { color: UI_COLORS.yellow }));
      } else {
        this.keep(addText(this, px + 14, y, t.futureCharacter, { color: UI_COLORS.orange }));
        this.keep(addText(this, px + 14, y + 11, challenge, { color: prog.done ? UI_COLORS.green : UI_COLORS.white }));
      }
    }

    this.prefetch?.remove(false);
    if (unlocked) this.prefetch = this.time.delayedCall(PREFETCH_DELAY, () => void prefetcher.add(characterFiles(c.id)));

    this.playButton.setEnabled(unlocked);
    this.playButton.setText(unlocked ? t.play : c.unlock.kind === 'future' ? t.soon : t.locked);
    if (unlocked) {
      saveStore.update((s) => {
        s.selectedCharacter = c.id;
        if (!s.seenCharacters.includes(c.id)) s.seenCharacters.push(c.id);
      });
    }
  }

  private confirm(): void {
    if (this.leaving) return;
    const c = CHARACTERS[this.index];
    if (!this.isUnlocked(c)) {
      audio.play('lifeLost');
      this.tweens.add({ targets: this.cells[this.index].frame, x: '+=3', duration: 50, yoyo: true, repeat: 2 });
      return;
    }
    this.leaving = true;
    saveStore.update((s) => (s.selectedCharacter = c.id));
    audio.play('start');
    this.cameras.main.fadeOut(240, 18, 12, 24);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENES.GAME, { run: createRun(this.levelRef, { mode: this.mode, characterId: c.id }) });
    });
  }

  private back(): void {
    audio.play('click');
    this.scene.start(SCENES.BARRIO, { barrioId: this.levelRef.barrioId, focus: this.levelRef.levelIndex, mode: this.mode });
  }
}
