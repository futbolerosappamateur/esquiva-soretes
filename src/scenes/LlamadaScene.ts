import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { audio } from '../audio/AudioManager';
import { GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { UI_COLORS } from '../config/palette';
import { TEXTS2 } from '../config/texts';
import { campaignDone, especialProgress, especialRanking } from '../core/especiales';
import { formatThousands } from '../core/math';
import { saveStore } from '../core/save';
import { ESPECIALES, especialById, especialesOf, type EspecialDef } from '../data/especiales';
import { ICON_FRAMES, TEX } from '../graphics/keys';
import { fitToTexture } from '../graphics/renderScale';
import { addIcon } from '../graphics/textures/uiTextures';
import { isTouchPrimary } from '../input/device';
import { toSocialError } from '../social/backend';
import { online } from '../social/onlineSession';
import type { EspecialLeaderboard } from '../social/types';
import { openPublicProfile } from '../social/ui/accountPanel';
import { isPanelOpen } from '../social/ui/overlay';
import { Button } from '../ui/Button';
import { ButtonMenu } from '../ui/ButtonMenu';
import { addPanel } from '../ui/Panel';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { traerEscena } from './escenasEspeciales';

export interface EspecialData {
  especial?: string;
  /** Si viene de la llamada (sigue al mapa) o de la pantalla del barrio (vuelve ahí). */
  from?: 'llamada' | 'barrio';
}

/** A dónde se vuelve de un especial. Tras una llamada, si el barrio tiene otro, vuelve a sonar el teléfono. */
export function leaveEspecial(scene: Phaser.Scene, def: EspecialDef, from: EspecialData['from']): void {
  if (from === 'barrio') scene.scene.start(SCENES.BARRIO, { barrioId: def.barrioId, especial: def.id });
  else {
    const all = especialesOf(def.barrioId);
    const next = all[all.indexOf(def) + 1];
    if (next) scene.scene.start(SCENES.LLAMADA, { especial: next.id, from: 'llamada' });
    else if (campaignDone(saveStore.get())) scene.scene.start(SCENES.DESFILE);
    else scene.scene.start(SCENES.WORLD_MAP, { focus: def.barrioId });
  }
}

/**
 * La entrada a un nivel especial. Al completar un barrio suena el teléfono y
 * alguien pide una mano; desde la pantalla del barrio, muestra lo logrado y el
 * ranking propio del especial. Siempre se puede decir que no.
 */
export class LlamadaScene extends Phaser.Scene {
  private def: EspecialDef = ESPECIALES[0];
  private from: 'llamada' | 'barrio' = 'llamada';
  /** El ranking que se mira: el de este dispositivo o el de todos los jugadores. */
  private global = false;
  private rows: Phaser.GameObjects.GameObject[] = [];
  private sourceText!: Phaser.GameObjects.BitmapText;
  private sourceBtn: Button | null = null;
  /** Las respuestas del servidor que llegan tarde se descartan. */
  private request = 0;
  /** Dijo que sí y se está abriendo. */
  private going = false;
  private failed = 0;

  constructor() {
    super(SCENES.LLAMADA);
  }

  init(data: EspecialData): void {
    this.def = especialById(data?.especial) ?? ESPECIALES[0];
    this.from = data?.from ?? 'llamada';
    this.global = online.viewerProfileId() !== null;
    this.rows = [];
    this.sourceBtn = null;
    this.going = false;
    this.failed = 0;
  }

  preload(): void {
    queueArt(this, 'especiales');
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, 'especiales');
    // Mientras suena y cuentan qué pasa, se baja el especial. Si falla, se vuelve a pedir al aceptar.
    traerEscena(this, this.def.scene).catch(() => undefined);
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

  /** Abre el especial. Ya se viene bajando desde que sonó el teléfono: casi siempre está. */
  private accept(button: Button): void {
    if (this.going) return;
    this.going = true;
    const { def, from } = this;
    button.setText(TEXTS2.especial.fetching);
    traerEscena(this, def.scene).then(
      () => {
        if (this.scene.isActive() && this.def === def && this.going) this.scene.start(def.scene, { especial: def.id, from });
      },
      () => {
        if (!this.scene.isActive() || this.def !== def) return;
        // Con internet y sin poder bajarlo dos veces, es que se publicó una versión nueva: se vuelve a entrar (lo jugado está guardado).
        if (++this.failed > 1 && navigator.onLine) return location.reload();
        this.going = false;
        button.setText(TEXTS2.especial.fetchFailed);
      },
    );
  }

  private buttons(accept: string, decline: string, y: number): void {
    const cx = GAME_WIDTH / 2;
    const leave = () => leaveEspecial(this, this.def, this.from);
    // Con el modo online, en el medio va el botón para cambiar de ranking.
    const three = this.from === 'barrio' && online.configured;
    const [side, width] = three ? [142, 128] : [84, 140];
    const yes = new Button(this, cx - side, y, accept, { width, height: 20, onClick: () => this.accept(yes) });
    const no = new Button(this, cx + side, y, decline, { width, height: 20, onClick: leave });
    if (three) this.sourceBtn = new Button(this, cx, y, '', { width, height: 20, onClick: () => this.toggleSource() });
    const row = this.sourceBtn ? [yes, this.sourceBtn, no] : [yes, no];
    const menu: ButtonMenu = new ButtonMenu(this, row.map((button, i) => ({ button, onAdjust: (dir) => menu.focus(i + dir, true) })), { onBack: () => !isPanelOpen() && leave() });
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

  /** Desde el barrio: el dibujo, lo logrado y los mejores. */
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
    this.sourceText = addText(this, 354, 82, '', { outline: false, color: 0xb9a6cc, origin: 0.5 });
    this.buttons(t.play, t.back, 230);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.request++);
    this.showRanking();
    if (!isTouchPrimary()) addText(this, cx, GAME_HEIGHT - 12, t.keys, { outline: false, color: 0x8a7f96, origin: 0.5 });
    audio.playMusic('menu');
  }

  private toggleSource(): void {
    if (isPanelOpen()) return;
    this.global = !this.global;
    this.showRanking();
  }

  private showRanking(): void {
    const t = TEXTS2.especial;
    const o = TEXTS2.online;
    const request = ++this.request;
    this.clearRows();
    this.sourceText.setText(this.global ? t.rankingGlobal : t.rankingHere);
    this.sourceBtn?.setText(`${o.see}: ${this.global ? 'DISPOSITIVO' : o.source.global}`);
    if (!this.global) {
      const me = saveStore.activeProfile().id;
      const rows = especialRanking(saveStore.profiles(), this.def.id).slice(0, 5);
      if (rows.length === 0) this.message(t.rankingEmpty);
      rows.forEach((r, i) => this.row(i, i + 1, r.nickname, r.score, r.id === me));
      return;
    }
    this.message(o.loading);
    online.especialLeaderboard(this.def.id).then(
      (data) => request === this.request && this.showGlobal(data),
      (e) => {
        if (request !== this.request) return;
        this.clearRows();
        this.message(toSocialError(e).code === 'disabled' ? o.notConfigured : o.noConnection);
      },
    );
  }

  private showGlobal({ rows, me }: EspecialLeaderboard): void {
    this.clearRows();
    if (rows.length === 0) this.message(TEXTS2.especial.rankingEmpty);
    // Quien quedó más abajo se ve igual, en el último renglón.
    const list = me && !rows.some((r) => r.isMe) ? [...rows.slice(0, 4), me] : rows.slice(0, 5);
    list.forEach((r, i) => {
      const name = this.row(i, r.rank, r.nickname, r.score, r.isMe);
      // Tocando el apodo se ve su ficha, desde donde se lo puede reportar o bloquear.
      name.setInteractive({ useHandCursor: true }).on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
        if (isPanelOpen()) return;
        audio.play('click');
        openPublicProfile(r.profileId, () => this.scene.isActive() && this.showRanking());
      });
    });
  }

  private row(i: number, rank: number, nickname: string, score: number, mine: boolean): Phaser.GameObjects.BitmapText {
    const y = 98 + i * 20;
    const color = mine ? UI_COLORS.yellow : UI_COLORS.white;
    const name = addText(this, 258, y, `${rank}. ${nickname}`, { color });
    this.rows.push(name, addText(this, 450, y, formatThousands(score), { color, origin: [1, 0] }));
    return name;
  }

  private message(text: string): void {
    this.rows.push(addText(this, 354, 136, text, { color: UI_COLORS.cream, origin: 0.5, align: 'center', maxWidth: 180 }));
  }

  private clearRows(): void {
    this.rows.forEach((r) => r.destroy());
    this.rows = [];
  }
}
