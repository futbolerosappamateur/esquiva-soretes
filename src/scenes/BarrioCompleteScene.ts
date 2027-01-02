import Phaser from 'phaser';
import { audio } from '../audio/AudioManager';
import { GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { UI_COLORS } from '../config/palette';
import { TEXTS2 } from '../config/texts';
import { campaignDone } from '../core/especiales';
import { barrioStars } from '../core/progress';
import { saveStore } from '../core/save';
import { getBarrio } from '../data/campaign';
import { especialesOf } from '../data/especiales';
import { ANIM } from '../graphics/animations';
import { FX_FRAMES, ICON_FRAMES, TEX } from '../graphics/keys';
import { heightOf, standUp } from '../graphics/people';
import { applyPlayerCharacter, queueCharacter } from '../graphics/characterTextures';
import { fitToTexture } from '../graphics/renderScale';
import { PLAYER_FEET } from '../graphics/textures/playerTextures';
import { addShadow } from '../graphics/shadow';
import { Button } from '../ui/Button';
import { ButtonMenu } from '../ui/ButtonMenu';
import { addText } from '../ui/text';
import { addIcon } from '../graphics/textures/uiTextures';

/** Pantalla especial al completar los tres niveles de un barrio. */
export class BarrioCompleteScene extends Phaser.Scene {
  private barrioId = 'san-telmo';
  private unlocked: string | null = null;

  constructor() {
    super(SCENES.BARRIO_COMPLETE);
  }

  init(data: { barrioId?: string; unlocked?: string | null }): void {
    this.barrioId = data?.barrioId ?? 'san-telmo';
    this.unlocked = data?.unlocked ?? null;
  }

  preload(): void {
    queueCharacter(this, saveStore.get().selectedCharacter);
  }

  create(): void {
    applyPlayerCharacter(this, saveStore.get().selectedCharacter);
    const cx = GAME_WIDTH / 2;
    const t = TEXTS2.barrioDone;
    const barrio = getBarrio(this.barrioId);
    this.cameras.main.setBackgroundColor('#2a1d33');
    audio.play('victory');

    const title = addText(this, cx, 10, t.title, { scale: 2, color: UI_COLORS.yellow, origin: [0.5, 0] });
    this.tweens.add({ targets: title, scale: { from: 0.8, to: 2 }, duration: 500, ease: 'Back.easeOut' });
    addText(this, cx, 34, barrio?.name ?? '', { scale: 3, color: UI_COLORS.white, origin: [0.5, 0] });

    // La de plastilina viene dibujada al doble: en grande se ve nítida.
    const clayBadge = this.textures.exists(TEX.clayIcons) && this.textures.get(TEX.clayIcons).has(ICON_FRAMES.badgeBig);
    const badge = clayBadge ? addIcon(this, cx, 112, ICON_FRAMES.badgeBig, 2) : addIcon(this, cx, 112, ICON_FRAMES.badge, 4);
    this.tweens.add({ targets: badge, angle: { from: -8, to: 8 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // El personaje festeja, al doble (un adulto un poco menos: con los brazos en alto llegaría al título).
    const tall = heightOf(this.textures.get(TEX.player(0)), 'win0') ?? 0;
    const hero = standUp(this.add.sprite(cx - 96, 178, TEX.player(0), 'win0'), PLAYER_FEET, Math.min(2, 100 / Math.max(50, tall)));
    hero.play(ANIM.player(0, 'win'));
    addShadow(this, cx - 96, 178, 2).setDepth(-1);

    if (barrio) {
      const { stars, max } = barrioStars(saveStore.get(), barrio);
      addIcon(this, cx + 54, 154, ICON_FRAMES.star, 2);
      addText(this, cx + 70, 146, `${stars}/${max}`, { scale: 2, color: UI_COLORS.yellow, origin: [0, 0] });
    }
    const next = this.unlocked ? getBarrio(this.unlocked) : null;
    addText(this, cx, 190, next ? `${t.unlocked}: ${next.name}` : campaignDone(saveStore.get()) ? t.last : '', { color: next ? UI_COLORS.green : UI_COLORS.cream, origin: [0.5, 0], align: 'center', maxWidth: 400 });
    if (next) audio.play('unlock');

    // Papel picado.
    for (let i = 0; i < 40; i++) {
      const c = fitToTexture(this.add.image(Math.random() * GAME_WIDTH, -10 - Math.random() * 120, TEX.fx, FX_FRAMES.confetti)).setTint([0xffd23f, 0xff5a4e, 0x6fe07a, 0x8fd6ff, 0xd96f8f][i % 5]);
      this.tweens.add({ targets: c, y: GAME_HEIGHT + 10, x: c.x + (Math.random() * 40 - 20), angle: 360, duration: 2200 + Math.random() * 1800, delay: Math.random() * 1200, repeat: -1 });
    }

    // Antes de volver al mapa puede sonar el teléfono: el nivel especial del barrio.
    const [especial] = especialesOf(this.barrioId);
    const leave = () => {
      if (especial) this.scene.start(SCENES.LLAMADA, { especial: especial.id, from: 'llamada' });
      else if (campaignDone(saveStore.get())) this.scene.start(SCENES.DESFILE);
      else this.scene.start(SCENES.WORLD_MAP, { focus: this.barrioId });
    };
    const go = new Button(this, cx, 230, t.continue, { width: 160, height: 19, onClick: leave });
    new ButtonMenu(this, [{ button: go }], { onBack: leave });
    this.cameras.main.fadeIn(300, 18, 12, 24);
  }
}
