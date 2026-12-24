import Phaser from 'phaser';
import { PLAYER_TUNING } from '../config/balance';
import { JumpBuffer, KeyboardInputState } from './KeyboardInputState';
import { touchState } from './TouchState';
import { uniqueKeyEvents } from './keyEvents';

/**
 * Unifica teclado y controles táctiles en una sola lectura por cuadro:
 * dirección de movimiento, salto (con buffer) y pausa.
 *
 * Todo se toma de los eventos de teclado (keydown/keyup) y se procesa en
 * KeyboardInputState, que no depende de Phaser y tiene pruebas automáticas.
 */
export class InputController {
  moveX = 0;
  moveY = 0;
  readonly keys = new KeyboardInputState();
  private readonly jumpBuffer = new JumpBuffer(PLAYER_TUNING.jumpBufferTime);
  private pauseRequested = false;
  private specialRequested = false;
  private itemRequested = false;
  private restartRequested = false;
  private readonly keyboard: Phaser.Input.Keyboard.KeyboardPlugin | null;

  constructor(scene: Phaser.Scene) {
    this.keyboard = scene.input.keyboard;
    if (this.keyboard) {
      // Evita que las flechas y la barra espaciadora muevan la página.
      this.keyboard.addCapture('UP,DOWN,LEFT,RIGHT,SPACE');
      this.keyboard.on('keydown', this.onKeyDown);
      this.keyboard.on('keyup', this.onKeyUp);
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.keyboard?.off('keydown', this.onKeyDown);
        this.keyboard?.off('keyup', this.onKeyUp);
      });
    }
  }

  private readonly onKeyDown = uniqueKeyEvents((event) => this.keys.keyDown(event.code, event.repeat));

  private readonly onKeyUp = uniqueKeyEvents((event) => this.keys.keyUp(event.code));

  /** Se está moviendo en diagonal con el teclado (ahí muchos teclados no toman la barra espaciadora). */
  keyboardDiagonal = false;

  update(dt: number): void {
    let { x, y } = this.keys.direction();
    this.keyboardDiagonal = x !== 0 && y !== 0;
    if (x === 0 && y === 0 && touchState.active) {
      x = touchState.x;
      y = touchState.y;
    }
    this.moveX = x;
    this.moveY = y;

    this.jumpBuffer.update(dt);
    // Se consumen los dos orígenes siempre (no en cortocircuito) para no dejar pedidos colgados.
    const keyJump = this.keys.consumeJumpPress();
    const touchJump = touchState.consumeJump();
    if (keyJump || touchJump) this.jumpBuffer.request();
    if (this.keys.consumePausePress() || touchState.consumePause()) this.pauseRequested = true;
    const keySpecial = this.keys.consumeSpecialPress();
    const touchSpecial = touchState.consumeSpecial();
    if (keySpecial || touchSpecial) this.specialRequested = true;
    const keyItem = this.keys.consumeItemPress();
    const touchItem = touchState.consumeItem();
    if (keyItem || touchItem) this.itemRequested = true;
    if (this.keys.consumeRestartPress()) this.restartRequested = true;
  }

  /** Hay un salto pedido todavía sin usar (para el salto doble en el aire). */
  get jumpPending(): boolean {
    return this.jumpBuffer.pending;
  }

  consumeSpecial(): boolean {
    const v = this.specialRequested;
    this.specialRequested = false;
    return v;
  }

  /** Pidió usar el objeto que se usa a pedido (la lata de espinaca). */
  consumeItem(): boolean {
    const v = this.itemRequested;
    this.itemRequested = false;
    return v;
  }

  consumeRestart(): boolean {
    const v = this.restartRequested;
    this.restartRequested = false;
    return v;
  }

  /** Devuelve true si hay un salto pedido (y lo consume). */
  consumeJump(): boolean {
    return this.jumpBuffer.consume();
  }

  consumePause(): boolean {
    const v = this.pauseRequested;
    this.pauseRequested = false;
    return v;
  }

  /** Limpia teclas "trabadas" (por ejemplo, al volver de una pausa o de otra pestaña). */
  reset(): void {
    this.keys.clear();
    this.moveX = 0;
    this.moveY = 0;
    this.jumpBuffer.clear();
    this.pauseRequested = false;
    this.specialRequested = false;
    this.itemRequested = false;
    this.restartRequested = false;
    touchState.reset();
  }
}
