import Phaser from 'phaser';
import { audio } from '../audio/AudioManager';
import { DEPTH, GAME_WIDTH, SCENES } from '../config/constants';
import { UI_COLORS } from '../config/palette';
import { TEXTS2 } from '../config/texts';
import { applyEspecialResult, type EspecialOutcome, type EspecialRunSource } from '../core/especiales';
import { formatThousands } from '../core/math';
import { creditCoins } from '../core/progress';
import { saveStore } from '../core/save';
import { especialById, type EspecialDef } from '../data/especiales';
import { isTouchPrimary } from '../input/device';
import { InputController } from '../input/InputController';
import { TouchControls } from '../input/TouchControls';
import { online } from '../social/onlineSession';
import { submissionLabel } from '../social/submissionLabel';
import { Button } from '../ui/Button';
import { ButtonMenu } from '../ui/ButtonMenu';
import { addPanel } from '../ui/Panel';
import { addText } from '../ui/text';
import { leaveEspecial, type EspecialData } from './LlamadaScene';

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
 * pone su mecánica en `advance` y su dibujo en `draw`. Desde la campaña se
 * anota lo logrado y se sigue camino; con ?prueba= no se guarda nada.
 */
export abstract class EspecialScene extends Phaser.Scene {
  protected controls!: InputController;
  protected state: 'intro' | 'ride' | 'paused' | 'end' = 'intro';
  /** Segundos en pantalla (en pausa no corre; al terminar vuelve a cero). */
  protected clock = 0;
  private rest = 0;
  private jumpAsked = false;
  private pauseBox: { destroy(): void }[] = [];
  private touch!: TouchControls;
  /** El especial de la campaña que se está jugando (null: la prueba suelta). */
  private def: EspecialDef | null = null;
  private from: EspecialData['from'];
  private outcome: (EspecialOutcome & { score: number }) | null = null;
  /** Con un perfil online, el envío de esta vuelta a la cuenta. */
  private onlineRunId: string | null = null;

  init(data: EspecialData): void {
    this.def = especialById(data?.especial);
    this.from = data?.from;
  }

  /** Un pasito de la mecánica (siempre del mismo largo). */
  protected abstract advance(dt: number, jump: boolean): void;
  protected abstract draw(dt: number): void;
  /** La estrella del resultado, sin ubicar. */
  protected abstract starImage(x: number, y: number): Phaser.GameObjects.Image;

  /** Para el que tenga algo más que frenar (la comparsa, la música). */
  protected onPause(_paused: boolean): void {}

  /** `stick` en false: con los dedos no hay joystick, sólo el botón; 'pausa': ni siquiera el botón. */
  protected startSpecial(stick: boolean | 'pausa' = true): void {
    Object.assign(this, { state: 'intro', clock: 0, rest: 0, jumpAsked: false, pauseBox: [], outcome: null, onlineRunId: null });
    this.controls = new InputController(this);
    // Los controles táctiles se pensaron para una escena que no se mueve: acá van pegados a la pantalla.
    const before = this.children.length;
    const touch = (this.touch = new TouchControls(this, stick));
    for (const o of this.children.list.slice(before) as (Phaser.GameObjects.Image | Phaser.GameObjects.Graphics)[]) o.setScrollFactor(0).setDepth(DEPTH.overlay + o.depth / 100);
    touch.setShown(isTouchPrimary());
    this.input.on('pointerdown', () => this.confirm());
    this.input.keyboard?.on('keydown-ENTER', () => this.confirm());
    this.input.keyboard?.on('keydown-ESC', () => {
      // En la campaña, ESC en la pausa sigue jugando y en el resultado lo atienden los botones.
      if (this.def) {
        if (this.state === 'intro') this.leave();
      } else if (this.state !== 'ride') this.scene.start(SCENES.MENU);
    });
    const away = () => this.pause();
    this.game.events.on(Phaser.Core.Events.BLUR, away);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.BLUR, away);
      audio.setDucked(false);
    });
  }

  private leave(): void {
    if (this.def) leaveEspecial(this, this.def, this.from);
    else this.scene.start(SCENES.MENU);
  }

  private again(): void {
    this.scene.restart({ especial: this.def?.id, from: this.from });
  }

  /** Dos botones lado a lado, con teclado, mouse o dedo. */
  private choices(y: number, a: [string, () => void], b: [string, () => void], onBack: () => void): { menu: ButtonMenu; buttons: Button[] } {
    const depth = DEPTH.overlay + 4;
    const buttons = [a, b].map(([text, onClick], i) => new Button(this, GAME_WIDTH / 2 + (i ? 78 : -78), y, text, { width: 126, height: 18, depth, onClick }));
    const menu: ButtonMenu = new ButtonMenu(this, buttons.map((button, i) => ({ button, onAdjust: () => menu.focus(1 - i, true) })), { depth, onBack });
    return { menu, buttons };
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
    this.onPause(true);
    this.pauseBox = [
      addPanel(this, GAME_WIDTH / 2, 130, 330, 70, DEPTH.overlay + 2).setScrollFactor(0),
      addText(this, GAME_WIDTH / 2, 118, T.paused, { ...TOP, scale: 2, color: 0xffd23f }),
    ];
    if (this.def) {
      const t = TEXTS2.especial;
      const { menu, buttons } = this.choices(147, [t.go, () => this.resume()], [t.quit, () => this.leave()], () => undefined);
      this.pauseBox.push(menu, ...buttons);
    } else this.pauseBox.push(addText(this, GAME_WIDTH / 2, 144, isTouchPrimary() ? T.resumeTouch : T.resume, TOP));
  }

  private resume(): void {
    if (this.state !== 'paused') return;
    this.pauseBox.forEach((o) => o.destroy());
    this.pauseBox = [];
    this.tweens.resumeAll();
    audio.setDucked(false);
    this.controls.reset();
    this.state = 'ride';
    this.onPause(false);
  }

  /** En la prueba suelta, ENTER o tocar: seguir después de la pausa, u otra vuelta al terminar. */
  private confirm(): void {
    if (this.def) return;
    if (this.state === 'paused') this.resume();
    else if (this.state === 'end' && this.clock > 1.6) this.again();
  }

  /** Terminó la vuelta. En la campaña se guarda acá mismo, aunque se cierre el juego antes del cartel. */
  protected end(result: EspecialRunSource): void {
    this.state = 'end';
    this.clock = 0;
    const { def } = this;
    if (!def) return;
    // Los dedos ya no manejan: ahora tocan los botones.
    this.touch.setShown(false);
    this.touch.destroy();
    this.outcome = saveStore.update((s) => {
      const o = applyEspecialResult(s, def.id, result);
      if (o.coins > 0) creditCoins(s, o.coins);
      return { ...o, score: result.won ? result.score : 0 };
    });
    // En un perfil online manda el servidor: valida la vuelta, paga y la pone en el ranking.
    this.onlineRunId = online.reportEspecial(def.id, result);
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
    if (!this.def) {
      addText(this, cx, y + 16, detail, TOP);
      addText(this, cx, y + 38, isTouchPrimary() ? T.againTouch : T.again, { ...TOP, color: 0xb9a6cc });
      return;
    }
    addText(this, cx, y + 9, detail, TOP);
    const t = TEXTS2.especial;
    const o = this.outcome;
    const line = [o && o.score > 0 ? `${t.score} ${formatThousands(o.score)}` : '', o?.newRecord ? t.newRecord : '', o && o.coins > 0 ? `+${o.coins} ${t.coins}` : ''].filter(Boolean).join(' · ');
    addText(this, cx, y + 23, line, { ...TOP, color: UI_COLORS.yellow });
    // El estado del envío, pegado al cartel (se actualiza solo cuando contesta el servidor).
    const statusY = y > 190 ? y - 69 : y + 69;
    const strip = addPanel(this, cx, statusY, 360, 18, DEPTH.overlay + 2).setScrollFactor(0);
    const status = addText(this, cx, statusY, '', TOP);
    const refresh = () => {
      const label = submissionLabel(this.onlineRunId, !!o && o.score > 0);
      strip.setVisible(label !== null);
      status.setText(label?.text ?? '').setTint(label?.color ?? UI_COLORS.gray);
    };
    refresh();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, online.on(refresh));
    if (o?.newRecord) this.time.delayedCall(900, () => audio.play('record'));
    const { menu } = this.choices(y + 43, [t.go, () => this.leave()], [t.again, () => this.again()], () => this.leave());
    if (stars === 0) menu.focus(1, false);
    // Un ratito quietos: que no los apriete quien venía saltando.
    menu.setEnabled(false);
    this.time.delayedCall(600, () => menu.setEnabled(true));
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.controls.update(dt);
    const pause = this.controls.consumePause();
    if (this.state === 'paused') {
      if (pause) this.resume();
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
