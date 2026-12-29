import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { fitToTexture, logicalPoint } from '../graphics/renderScale';
import { ICON_FRAMES, UI_FRAMES } from '../graphics/keys';
import { addIcon } from '../graphics/textures/uiTextures';
import { clamp } from '../core/math';
import { touchState } from './TouchState';

const JOY_RADIUS = 26;
const DEAD_ZONE = 0.18;
// Abajo, sobre la calle: así no tapan la vereda donde están los obstáculos.
const JOY_HOME = { x: 44, y: GAME_HEIGHT - 38 };
const JUMP_POS = { x: GAME_WIDTH - 40, y: GAME_HEIGHT - 38 };
/** Botón del poder especial: arriba del de salto (no se superpone con el joystick ni con el salto). */
export const SPECIAL_POS = { x: GAME_WIDTH - 46, y: GAME_HEIGHT - 92 };
const SPECIAL_RADIUS = 20;
const SPECIAL_SCALE = 1.5;
/** Botón del objeto que se usa a pedido (la lata de espinaca): a la izquierda del salto y del poder, sin pisarlos. */
export const ITEM_POS = { x: GAME_WIDTH - 96, y: GAME_HEIGHT - 62 };
const ITEM_RADIUS = 18;
export const PAUSE_BUTTON_POS = { x: GAME_WIDTH - 15, y: 14 };

/**
 * Controles táctiles: joystick flotante en la mitad izquierda (aparece donde
 * se apoya el pulgar), salto tocando la mitad derecha y botón de pausa.
 */
export class TouchControls {
  private readonly base: Phaser.GameObjects.Image;
  private readonly knob: Phaser.GameObjects.Image;
  private readonly jumpButton: Phaser.GameObjects.Image;
  private readonly pauseButton: Phaser.GameObjects.Image;
  private readonly specialBg: Phaser.GameObjects.Graphics;
  private readonly specialRing: Phaser.GameObjects.Graphics;
  private readonly specialIcon: Phaser.GameObjects.Image;
  private readonly itemBg: Phaser.GameObjects.Graphics;
  private readonly itemRing: Phaser.GameObjects.Graphics;
  private readonly itemIcon: Phaser.GameObjects.Image;
  private hasSpecial = false;
  private hasItem = false;
  private joyPointer: number | null = null;
  private jumpPointer: number | null = null;
  private readonly origin = { ...JOY_HOME };
  private enabled = true;
  private shown = false;

  /**
   * `stick` en false: no se muestra el joystick (los niveles que se juegan con un solo botón).
   * 'pausa': tampoco el salto, sólo la pausa (el nivel pone sus propios botones).
   */
  constructor(private readonly scene: Phaser.Scene, private readonly stick: boolean | 'pausa' = true) {
    this.base = addIcon(scene, JOY_HOME.x, JOY_HOME.y, UI_FRAMES.joyBase).setDepth(50).setAlpha(0.6);
    this.knob = addIcon(scene, JOY_HOME.x, JOY_HOME.y, UI_FRAMES.joyKnob).setDepth(51).setAlpha(0.8);
    this.jumpButton = addIcon(scene, JUMP_POS.x, JUMP_POS.y, UI_FRAMES.jump).setDepth(50).setAlpha(0.9);
    this.pauseButton = addIcon(scene, PAUSE_BUTTON_POS.x, PAUSE_BUTTON_POS.y, UI_FRAMES.pause).setDepth(50);
    this.specialBg = scene.add.graphics().setDepth(50);
    this.specialBg.fillStyle(0x120c18, 0.55).fillCircle(SPECIAL_POS.x, SPECIAL_POS.y, 16);
    this.specialRing = scene.add.graphics().setDepth(51);
    this.specialIcon = addIcon(scene, SPECIAL_POS.x, SPECIAL_POS.y, ICON_FRAMES.abDash, SPECIAL_SCALE).setDepth(52);
    this.itemBg = scene.add.graphics().setDepth(50);
    this.itemBg.fillStyle(0x120c18, 0.55).fillCircle(ITEM_POS.x, ITEM_POS.y, 14);
    this.itemRing = scene.add.graphics().setDepth(51);
    this.itemIcon = addIcon(scene, ITEM_POS.x, ITEM_POS.y, ICON_FRAMES.itemEspinaca, 1.25).setDepth(52);

    scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.onDown, this);
    scene.input.on(Phaser.Input.Events.POINTER_MOVE, this.onMove, this);
    scene.input.on(Phaser.Input.Events.POINTER_UP, this.onUp, this);
    scene.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.onUp, this);
    this.setShown(false);
  }

  get isShown(): boolean {
    return this.shown;
  }

  setShown(shown: boolean): void {
    this.shown = shown;
    this.pauseButton.setVisible(shown);
    this.jumpButton.setVisible(shown && this.stick !== 'pausa');
    [this.base, this.knob].forEach((o) => o.setVisible(shown && this.stick === true));
    [this.specialBg, this.specialRing, this.specialIcon].forEach((o) => o.setVisible(shown && this.hasSpecial));
    [this.itemBg, this.itemRing, this.itemIcon].forEach((o) => o.setVisible(shown && this.hasItem));
    if (!shown) this.release();
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.release();
  }

  private release(): void {
    this.joyPointer = null;
    this.jumpPointer = null;
    touchState.active = false;
    touchState.x = 0;
    touchState.y = 0;
    this.origin.x = JOY_HOME.x;
    this.origin.y = JOY_HOME.y;
    this.base.setPosition(JOY_HOME.x, JOY_HOME.y);
    this.knob.setPosition(JOY_HOME.x, JOY_HOME.y);
    this.jumpButton.setFrame(UI_FRAMES.jump);
  }

  private onDown(pointer: Phaser.Input.Pointer): void {
    if (!pointer.wasTouch) return;
    const pt = logicalPoint(pointer);
    if (!this.shown) this.setShown(true);
    if (!this.enabled) return;
    const dx = pt.x - PAUSE_BUTTON_POS.x;
    const dy = pt.y - PAUSE_BUTTON_POS.y;
    if (dx * dx + dy * dy < 18 * 18) {
      touchState.queuePause();
      return;
    }
    // Sólo la pausa: lo demás lo toca el nivel, y acá no tiene que contar como joystick ni como salto.
    if (this.stick === 'pausa') return;
    const sx = pt.x - SPECIAL_POS.x;
    const sy = pt.y - SPECIAL_POS.y;
    if (this.hasSpecial && sx * sx + sy * sy < (SPECIAL_RADIUS + 4) * (SPECIAL_RADIUS + 4)) {
      touchState.queueSpecial();
      fitToTexture(this.specialIcon, SPECIAL_SCALE * 0.8);
      this.scene.time.delayedCall(120, () => fitToTexture(this.specialIcon, SPECIAL_SCALE));
      return;
    }
    const ix = pt.x - ITEM_POS.x;
    const iy = pt.y - ITEM_POS.y;
    if (this.hasItem && ix * ix + iy * iy < (ITEM_RADIUS + 3) * (ITEM_RADIUS + 3)) {
      touchState.queueItem();
      return;
    }
    if (pt.x < GAME_WIDTH * 0.5) {
      if (this.joyPointer !== null) return;
      this.joyPointer = pointer.id;
      this.origin.x = clamp(pt.x, JOY_RADIUS + 6, GAME_WIDTH * 0.5 - JOY_RADIUS);
      this.origin.y = clamp(pt.y, 60, GAME_HEIGHT - JOY_RADIUS - 6);
      this.base.setPosition(this.origin.x, this.origin.y);
      this.updateStick(pointer);
    } else {
      this.jumpPointer = pointer.id;
      touchState.queueJump();
      this.jumpButton.setFrame(UI_FRAMES.jumpDown);
    }
  }

  private onMove(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.joyPointer) this.updateStick(pointer);
  }

  private onUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.joyPointer) {
      this.joyPointer = null;
      touchState.active = false;
      touchState.x = 0;
      touchState.y = 0;
      this.base.setPosition(JOY_HOME.x, JOY_HOME.y);
      this.knob.setPosition(JOY_HOME.x, JOY_HOME.y);
    }
    if (pointer.id === this.jumpPointer) {
      this.jumpPointer = null;
      this.jumpButton.setFrame(UI_FRAMES.jump);
    }
  }

  private updateStick(pointer: Phaser.Input.Pointer): void {
    const pt = logicalPoint(pointer);
    let dx = pt.x - this.origin.x;
    let dy = pt.y - this.origin.y;
    const len = Math.hypot(dx, dy);
    if (len > JOY_RADIUS) {
      dx = (dx / len) * JOY_RADIUS;
      dy = (dy / len) * JOY_RADIUS;
    }
    this.knob.setPosition(this.origin.x + dx, this.origin.y + dy);
    let nx = dx / JOY_RADIUS;
    let ny = dy / JOY_RADIUS;
    if (Math.abs(nx) < DEAD_ZONE) nx = 0;
    if (Math.abs(ny) < DEAD_ZONE) ny = 0;
    touchState.active = true;
    // Un poco de ganancia: no hace falta llevar el pulgar hasta el borde.
    touchState.x = clamp(nx * 1.35, -1, 1);
    touchState.y = clamp(ny * 1.35, -1, 1);
  }

  /** Ícono y recarga del poder (null = el personaje no tiene poder). */
  setSpecial(info: { icon: string; charge: number; active: boolean } | null): void {
    this.hasSpecial = info !== null;
    const visible = this.shown && this.hasSpecial;
    [this.specialBg, this.specialRing, this.specialIcon].forEach((o) => o.setVisible(visible));
    if (!info || !visible) return;
    const ready = info.charge >= 1 && !info.active;
    this.specialIcon.setFrame(info.icon).setAlpha(ready || info.active ? 1 : 0.45);
    const g = this.specialRing;
    g.clear();
    g.lineStyle(3, 0x4a3657, 0.9).strokeCircle(SPECIAL_POS.x, SPECIAL_POS.y, 17);
    const frac = info.active ? 1 : info.charge;
    if (frac > 0) {
      g.lineStyle(3, info.active ? 0xff8a1f : ready ? 0x6fe07a : 0xffd23f, 1).beginPath();
      g.arc(SPECIAL_POS.x, SPECIAL_POS.y, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac, false);
      g.strokePath();
    }
  }

  /** La lata de espinaca: cerrada (`left` = null) o cuánto turbo le queda (1 → 0). null = no lleva ninguna. */
  setItem(info: { left: number | null } | null): void {
    this.hasItem = info !== null;
    const visible = this.shown && this.hasItem;
    [this.itemBg, this.itemRing, this.itemIcon].forEach((o) => o.setVisible(visible));
    if (!info || !visible) return;
    const g = this.itemRing;
    g.clear();
    g.lineStyle(3, 0x4a3657, 0.9).strokeCircle(ITEM_POS.x, ITEM_POS.y, 15);
    const frac = info.left ?? 1;
    if (frac <= 0) return;
    g.lineStyle(3, info.left === null ? 0x6fe07a : 0xff8a1f, 1).beginPath();
    g.arc(ITEM_POS.x, ITEM_POS.y, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac, false);
    g.strokePath();
  }

  destroy(): void {
    this.scene.input.off(Phaser.Input.Events.POINTER_DOWN, this.onDown, this);
    this.scene.input.off(Phaser.Input.Events.POINTER_MOVE, this.onMove, this);
    this.scene.input.off(Phaser.Input.Events.POINTER_UP, this.onUp, this);
    this.scene.input.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.onUp, this);
    touchState.reset();
  }
}
