import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { audio } from '../audio/AudioManager';
import { GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { UI_COLORS } from '../config/palette';
import { TEXTS2 } from '../config/texts';
import { especialProgress, especialRanking } from '../core/especiales';
import { formatThousands } from '../core/math';
import { saveStore } from '../core/save';
import { ESPECIALES, especialById, type EspecialDef } from '../data/especiales';
import { ICON_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture } from '../graphics/renderScale';
import { addIcon } from '../graphics/textures/uiTextures';
import { isTouchPrimary } from '../input/device';
import { Button } from '../ui/Button';
import { ButtonMenu } from '../ui/ButtonMenu';
import { addPanel } from '../ui/Panel';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';

export interface EspecialData {
  especial?: string;
  /** Si viene de la llamada (sigue al mapa) o de la pantalla del barrio (vuelve ahí). */
  from?: 'llamada' | 'barrio';
}

/** A dónde se vuelve de un especial. */
export function leaveEspecial(scene: Phaser.Scene, def: EspecialDef, from: EspecialData['from']): void {
  if (from === 'barrio') scene.scene.start(SCENES.BARRIO, { barrioId: def.barrioId, especial: true });
  else scene.scene.start(SCENES.WORLD_MAP, { focus: def.barrioId });
}

/**
 * La entrada a un nivel especial. Al completar un barrio suena el teléfono y
 * alguien pide una mano; desde la pantalla del barrio, muestra lo logrado y el
 * ranking propio del especial. Siempre se puede decir que no.
 */
export class LlamadaScene extends Phaser.Scene {
  private def: EspecialDef = ESPECIALES[0];
  private from: 'llamada' | 'barrio' = 'llamada';

  constructor() {
    super(SCENES.LLAMADA);
  }

  init(data: EspecialData): void {
    this.def = especialById(data?.especial) ?? ESPECIALES[0];
    this.from = data?.from ?? 'llamada';
  }

  preload(): void {
    queueArt(this, 'especiales');
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, 'especiales');
    this.cameras.main.setBackgroundColor('#2a1d33');
    this.cameras.main.fadeIn(220, 18, 12, 24);
    if (this.from === 'llamada') this.ring();
    else this.present();
  }

  private drawing(frame: string, x: number, y: number, size = 1): Phaser.GameObjects.Image | null {
    if (!this.textures.exists(TEX.especiales)) return null;
    const img = fitToTexture(this.add.image(x, y, TEX.especiales, frame));
    return img.setScale(img.scaleX * size);
  }

  private buttons(accept: string, decline: string, y: number): void {
    const cx = GAME_WIDTH / 2;
    const leave = () => leaveEspecial(this, this.def, this.from);
    const yes = new Button(this, cx - 84, y, accept, { width: 140, height: 20, onClick: () => this.scene.start(this.def.scene, { especial: this.def.id, from: this.from }) });
    const no = new Button(this, cx + 84, y, decline, { width: 140, height: 20, onClick: leave });
    const menu: ButtonMenu = new ButtonMenu(this, [{ button: yes, onAdjust: () => menu.focus(1, true) }, { button: no, onAdjust: () => menu.focus(0, true) }], { onBack: leave });
  }

  /** Suena el teléfono: atiende solo, y cuentan qué hace falta. */
  private ring(): void {
    const t = TEXTS2.especial;
    const cx = GAME_WIDTH / 2;
    audio.stopMusic();
    const phone = this.drawing('telefono0', cx, 128, 1.5);
    const title = addText(this, cx, 30, t.ring, { scale: 2, color: UI_COLORS.yellow, origin: 0.5 });
    this.tweens.add({ targets: title, scale: 2.2, duration: 160, yoyo: true, repeat: 8 });
    // Las rayitas del timbre, a los costados.
    const waves = this.add.graphics({ lineStyle: { width: 3, color: 0xffd23f } });
    for (const side of [-1, 1]) for (const r of [14, 24]) waves.beginPath().arc(cx + side * 70, 84, r, side < 0 ? 2.5 : -0.65, side < 0 ? 3.8 : 0.65).strokePath();
    const shake = this.time.addEvent({
      delay: 60,
      loop: true,
      callback: () => {
        const on = this.time.now % 1300 < 850;
        phone?.setFrame(on ? (Math.floor(this.time.now / 60) % 2 ? 'telefono1' : 'telefono2') : 'telefono0');
        waves.setVisible(on);
      },
    });
    const rings = this.time.addEvent({ delay: 1300, repeat: 1, startAt: 1299, callback: () => audio.play('phone') });
    let answered = false;
    const answer = () => {
      if (answered) return;
      answered = true;
      shake.remove();
      rings.remove();
      this.input.off(Phaser.Input.Events.POINTER_DOWN, answer);
      this.input.keyboard?.off('keydown', answer);
      this.tweens.killTweensOf(title);
      [phone, title, waves].forEach((o) => o?.destroy());
      audio.play('select');
      this.talk();
    };
    this.time.delayedCall(2700, answer);
    // Con apuro se atiende antes (no de entrada: el toque que cerró la pantalla anterior no cuenta).
    this.time.delayedCall(500, () => {
      if (answered) return;
      this.input.on(Phaser.Input.Events.POINTER_DOWN, answer);
      this.input.keyboard?.on('keydown', answer);
    });
  }

  private talk(): void {
    const { def } = this;
    const t = TEXTS2.especial;
    const cx = GAME_WIDTH / 2;
    addText(this, cx, 16, t.title, { color: UI_COLORS.orange, origin: 0.5 });
    addText(this, cx, 34, def.name, { scale: 2, color: UI_COLORS.yellow, origin: 0.5 });
    // Quién habla, en su globo; la puntita sale del teléfono.
    addPanel(this, 312, 100, 300, 84);
    this.drawing('telefono1', 82, 106, 1.15);
    addText(this, 312, 72, def.caller, { color: UI_COLORS.celeste, origin: 0.5 });
    addText(this, 312, 108, def.call, { color: UI_COLORS.white, origin: 0.5, align: 'center', maxWidth: 272 });
    const art = this.drawing(def.art, cx, 180, 0.8);
    if (art) this.tweens.add({ targets: art, y: 177, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.buttons(t.accept, t.decline, 234);
    addText(this, cx, GAME_HEIGHT - 12, t.optional, { outline: false, color: 0x8a7f96, origin: 0.5 });
    audio.playMusic('menu');
  }

  /** Desde el barrio: el dibujo, lo logrado y los mejores de este dispositivo. */
  private present(): void {
    const { def } = this;
    const t = TEXTS2.especial;
    const cx = GAME_WIDTH / 2;
    const save = saveStore.get();
    const mine = especialProgress(save, def.id);
    addText(this, cx, 16, t.title, { color: UI_COLORS.orange, origin: 0.5 });
    addText(this, cx, 34, def.name, { scale: 2, color: UI_COLORS.yellow, origin: 0.5 });
    addPanel(this, 126, 130, 216, 150);
    this.drawing(def.art, 126, 112, 1);
    for (let i = 0; i < 3; i++) addIcon(this, 126 + (i - 1) * 20, 176, i < mine.stars ? ICON_FRAMES.star : ICON_FRAMES.starEmpty);
    addText(this, 126, 192, mine.bestScore > 0 ? `${TEXTS2.barrio.record} ${formatThousands(mine.bestScore)}` : TEXTS2.barrio.noRecord, { color: mine.bestScore > 0 ? UI_COLORS.celeste : UI_COLORS.gray, origin: 0.5 });

    addPanel(this, 354, 130, 216, 150);
    addText(this, 354, 70, t.ranking, { color: UI_COLORS.yellow, origin: 0.5 });
    addText(this, 354, 82, t.rankingHere, { outline: false, color: 0xb9a6cc, origin: 0.5 });
    const rows = especialRanking(saveStore.profiles(), def.id);
    const me = saveStore.activeProfile().id;
    if (rows.length === 0) addText(this, 354, 136, t.rankingEmpty, { color: UI_COLORS.cream, origin: 0.5, align: 'center', maxWidth: 180 });
    rows.slice(0, 5).forEach((row, i) => {
      const y = 98 + i * 20;
      const color = row.id === me ? UI_COLORS.yellow : UI_COLORS.white;
      addText(this, 258, y, `${i + 1}. ${row.nickname}`, { color });
      addText(this, 450, y, formatThousands(row.score), { color, origin: [1, 0] });
    });
    this.buttons(t.play, t.back, 230);
    if (!isTouchPrimary()) addText(this, cx, GAME_HEIGHT - 12, t.keys, { outline: false, color: 0x8a7f96, origin: 0.5 });
    audio.playMusic('menu');
  }
}
