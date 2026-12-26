import Phaser from 'phaser';
import { audio } from '../audio/AudioManager';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { isTouchPrimary } from '../input/device';
import { InputController } from '../input/InputController';
import { TouchControls } from '../input/TouchControls';
import { addPanel } from '../ui/Panel';
import { addText } from '../ui/text';

export const HUD = { scrollFactor: 0, depth: DEPTH.overlay };
const TOP = { ...HUD, depth: DEPTH.overlay + 3, origin: 0.5 as const };
const T = {
  go: '¡DALE!',
  again: 'ENTER O TOCÁ LA PANTALLA: OTRA VUELTA · ESC: MENÚ',
  againTouch: 'TOCÁ LA PANTALLA: OTRA VUELTA',
  paused: 'PAUSA',
  resume: 'P O TOCÁ LA PANTALLA: SEGUIR · ESC: MENÚ',
  resumeTouch: 'TOCÁ LA PANTALLA: SEGUIR',
};
const STEP = 1 / 120;

export interface IntroText {
  title: string;
  how: string;
  keys: string;
  touch: string;
  /** Centro del cartel, para que no tape a quien se maneja. */
  y?: number;
}

export interface ResultText {
  title: string;
  color: number;
  stars: number;
  detail: string;
  /** Centro del cartel. */
  y: number;
}

/**
 * Lo que comparten los niveles especiales (los de jugabilidad distinta): los
 * controles, la presentación con su cuenta, la pausa y el resultado. Cada uno
 * pone su mecánica en `advance` y su dibujo en `draw`.
 */
export abstract class EspecialScene extends Phaser.Scene {
  protected controls!: InputController;
  protected state: 'intro' | 'ride' | 'paused' | 'end' = 'intro';
  /** Segundos en pantalla (en pausa no corre; al terminar vuelve a cero). */
  protected clock = 0;
  private rest = 0;
  private jumpAsked = false;
  private pauseBox: Phaser.GameObjects.GameObject[] = [];

  /** Un pasito de la mecánica (siempre del mismo largo). */
  protected abstract advance(dt: number, jump: boolean): void;
  protected abstract draw(dt: number): void;
  /** La estrella del resultado, sin ubicar. */
  protected abstract starImage(x: number, y: number): Phaser.GameObjects.Image;

  protected startSpecial(): void {
    Object.assign(this, { state: 'intro', clock: 0, rest: 0, jumpAsked: false, pauseBox: [] });
    this.controls = new InputController(this);
    // Los controles táctiles se pensaron para una escena que no se mueve: acá van pegados a la pantalla.
    const before = this.children.length;
    const touch = new TouchControls(this);
    for (const o of this.children.list.slice(before) as (Phaser.GameObjects.Image | Phaser.GameObjects.Graphics)[]) o.setScrollFactor(0).setDepth(DEPTH.overlay + o.depth / 100);
    touch.setShown(isTouchPrimary());
    this.input.on('pointerdown', () => this.confirm());
    this.input.keyboard?.on('keydown-ENTER', () => this.confirm());
    this.input.keyboard?.on('keydown-ESC', () => this.state !== 'ride' && this.scene.start(SCENES.MENU));
    const away = () => this.pause();
    this.game.events.on(Phaser.Core.Events.BLUR, away);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.BLUR, away);
      audio.setDucked(false);
    });
  }

  protected showIntro(text: IntroText): void {
    const { y = 104 } = text;
    const countY = y > 150 ? 60 : 190;
    const countX = GAME_WIDTH / 2 + (y > 150 ? 90 : 0);
    const box = [
      addPanel(this, GAME_WIDTH / 2, y, 372, 104, DEPTH.overlay + 2).setScrollFactor(0),
      addText(this, GAME_WIDTH / 2, y - 34, text.title, { ...TOP, scale: 2, color: 0xffd23f }),
      addText(this, GAME_WIDTH / 2, y - 11, text.how, TOP),
      addText(this, GAME_WIDTH / 2, y + 17, isTouchPrimary() ? text.touch : text.keys, { ...TOP, align: 'center', maxWidth: 336, color: 0xb9a6cc }),
    ];
    const count = (n: number) => {
      if (n === 0) {
        box.forEach((o) => o.destroy());
        this.shout(T.go, 0x6fe07a, 3);
        audio.play('start');
        this.controls.reset();
        this.state = 'ride';
        return;
      }
      if (n <= 3) {
        const t = addText(this, countX, countY, String(n), { ...HUD, scale: 3, origin: 0.5, color: 0xffffff });
        this.tweens.add({ targets: t, alpha: 0, y: countY - 10, duration: 600, onComplete: () => t.destroy() });
        audio.play('click');
      }
      this.time.delayedCall(650, () => count(n - 1));
    };
    count(6);
  }

  protected shout(text: string, color = 0xffffff, scale = 2): void {
    const t = addText(this, GAME_WIDTH / 2, 76, text, { ...HUD, scale, origin: 0.5, color });
    this.tweens.add({ targets: t, y: 60, alpha: 0, delay: 550, duration: 450, onComplete: () => t.destroy() });
  }

  private pause(): void {
    if (this.state !== 'ride') return;
    this.state = 'paused';
    audio.play('pause');
    audio.setDucked(true);
    this.tweens.pauseAll();
    this.pauseBox = [
      addPanel(this, GAME_WIDTH / 2, 130, 330, 70, DEPTH.overlay + 2).setScrollFactor(0),
      addText(this, GAME_WIDTH / 2, 118, T.paused, { ...TOP, scale: 2, color: 0xffd23f }),
      addText(this, GAME_WIDTH / 2, 144, isTouchPrimary() ? T.resumeTouch : T.resume, TOP),
    ];
  }

  /** ENTER o tocar: seguir después de la pausa, u otra vuelta al terminar. */
  private confirm(): void {
    if (this.state === 'paused') {
      this.pauseBox.forEach((o) => o.destroy());
      this.tweens.resumeAll();
      audio.setDucked(false);
      this.controls.reset();
      this.state = 'ride';
    } else if (this.state === 'end' && this.clock > 1.6) this.scene.restart();
  }

  protected end(): void {
    this.state = 'end';
    this.clock = 0;
  }

  protected showResult({ title, color, stars, detail, y }: ResultText): void {
    const cx = GAME_WIDTH / 2;
    addPanel(this, cx, y, 360, 118, DEPTH.overlay + 2).setScrollFactor(0);
    addText(this, cx, y - 40, title, { ...TOP, scale: 2, color });
    for (let i = 0; i < 3; i++) {
      const star = this.starImage(cx - 34 + i * 34, y - 12).setScrollFactor(0).setDepth(DEPTH.overlay + 3);
      const size = star.scale * 2.2;
      star.setScale(size);
      if (i >= stars) star.setTintFill(0x4a3657);
      else {
        star.setScale(0);
        this.tweens.add({ targets: star, scale: size, delay: 250 * i, duration: 300, ease: 'Back.out', onStart: () => audio.play('star', i) });
      }
    }
    addText(this, cx, y + 16, detail, TOP);
    addText(this, cx, y + 38, isTouchPrimary() ? T.againTouch : T.again, { ...TOP, color: 0xb9a6cc });
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.controls.update(dt);
    const pause = this.controls.consumePause();
    if (this.state === 'paused') {
      if (pause) this.confirm();
      return;
    }
    if (pause && this.state === 'ride') return this.pause();
    this.clock += dt;
    if (this.state === 'ride') {
      this.jumpAsked ||= this.controls.consumeJump();
      this.rest += dt;
      while (this.rest >= STEP && this.state === 'ride') {
        this.rest -= STEP;
        this.advance(STEP, this.jumpAsked);
        this.jumpAsked = false;
      }
    }
    this.draw(dt);
  }
}
