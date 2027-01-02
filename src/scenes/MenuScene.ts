import Phaser from 'phaser';
import { artFiles, artReady, bringArt } from '../assets/AssetLoader';
import { fetchPeopleData } from '../assets/atlasData';
import { prefetcher } from '../assets/prefetch';
import { audio } from '../audio/AudioManager';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { UI_COLORS } from '../config/palette';
import { TEXTS, TEXTS2 } from '../config/texts';
import { formatThousands } from '../core/math';
import { records } from '../core/records';
import { pixelHouses } from '../debug/DebugOverlay';
import { saveStore } from '../core/save';
import { applyPlayerCharacter, characterFiles, queueCharacter } from '../graphics/characterTextures';
import { ObstacleManager } from '../entities/obstacles/ObstacleManager';
import { ANIM, cycleDistance } from '../graphics/animations';
import { TEX, UI_FRAMES } from '../graphics/keys';
import { isTouchPrimary } from '../input/device';
import { standUp } from '../graphics/people';
import { PLAYER_FEET } from '../graphics/textures/playerTextures';
import { fitToTexture, snapToPixel } from '../graphics/renderScale';
import { addShadow } from '../graphics/shadow';
import { addIcon, ensureLogo } from '../graphics/textures/uiTextures';
import { profileSession } from '../core/profileSession';
import { online } from '../social/onlineSession';
import { onlineStatusLabel } from '../social/onlineStatusLabel';
import { openAccountPanel } from '../social/ui/accountPanel';
import { isPanelOpen } from '../social/ui/overlay';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { EffectsSystem } from '../systems/EffectsSystem';
import { Button } from '../ui/Button';
import { ButtonMenu } from '../ui/ButtonMenu';
import { addClayLogo } from '../ui/clayLogo';
import { showSlowLoading } from '../ui/slowLoading';
import { addText } from '../ui/text';
import { queueHouses } from '../world/houses/houseArt';
import { housesNear, type PlacedHouse } from '../world/houses/housePlan';
import { menuStreet } from '../world/houses/levelHouses';
import type { LevelLayout } from '../world/LevelLayout';
import { cityMapFiles } from '../world/map/cityArt';
import { WorldView } from '../world/WorldView';

const UI_DEPTH = DEPTH.overlay;
const WALK_SPEED = 30;
const WALKER_SCREEN_X = 104;
const WALKER_Y = 199;
/** Con cuánta anticipación se bajan las casas que van pasando: dos pantallas (acá se pasea despacio). */
const HOUSES_AHEAD = GAME_WIDTH * 2;

/** Menú principal con una vereda de San Telmo animada de fondo. */
export class MenuScene extends Phaser.Scene {
  private layout!: LevelLayout;
  private houses!: PlacedHouse[];
  private skyColor = 0;
  private world!: WorldView;
  private obstacles!: ObstacleManager;
  private effects!: EffectsSystem;
  private walker!: Phaser.GameObjects.Sprite;
  private walkerShadow!: Phaser.GameObjects.Image;
  private menu!: ButtonMenu;
  private scroll = 0;

  constructor() {
    super(SCENES.MENU);
  }

  preload(): void {
    ({ layout: this.layout, houses: this.houses, skyColor: this.skyColor } = menuStreet());
    queueHouses(this, housesNear(this.houses, 0, 0), false);
    queueCharacter(this, saveStore.get().selectedCharacter, 'clean');
    loadAnimalArt(this, ['paloma']);
    showSlowLoading(this);
  }

  create(): void {
    this.scroll = 0;
    applyPlayerCharacter(this, saveStore.get().selectedCharacter, 'clean');
    // Carril libre para el paseante del menú.
    this.layout.obstacles = this.layout.obstacles.filter((o) => o.y < WALKER_Y - 16);
    this.cameras.main.setBackgroundColor(this.skyColor);

    this.world = new WorldView(this, this.layout, { houses: pixelHouses() ? null : this.houses, housesAhead: HOUSES_AHEAD, walkers: artReady('people') });
    this.effects = new EffectsSystem(this);
    this.obstacles = new ObstacleManager(this, this.layout.obstacles, this.effects);
    this.world.onPigeonScared = () => audio.play('flap');

    this.walkerShadow = addShadow(this, 0, WALKER_Y);
    this.walker = standUp(this.add.sprite(0, WALKER_Y, TEX.player(0), 'walk0').setDepth(WALKER_Y + 0.5), PLAYER_FEET);
    this.walker.play(ANIM.player(0, 'walk'));
    // Acá pasea más lento que en el juego: el paso se frena en la misma medida, para que los pies no patinen
    // (si el arte dice cuánto avanza en una vuelta del ciclo; si no, queda con su ritmo).
    const stride = cycleDistance(this.textures, TEX.player(0), 'walk');
    const walk = this.walker.anims.currentAnim;
    if (stride && walk) this.walker.anims.timeScale = (WALK_SPEED * walk.frames.length) / (stride * walk.frameRate);

    this.buildUi();
    this.fetchTheRest();
    audio.playMusic('menu');
    this.cameras.main.fadeIn(350, 18, 12, 24);
  }

  /**
   * Al abrir el juego se baja sólo lo que se ve acá. Lo demás se trae mientras
   * se mira el menú, en el orden en que va a aparecer: el mapa, los personajes,
   * lo del nivel y la gente (que recién ahí sale a pasear por la vereda).
   */
  private fetchTheRest(): void {
    let here = true;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => (here = false));
    void prefetcher.add([...cityMapFiles(), ...artFiles('portraits'), ...characterFiles(saveStore.get().selectedCharacter), ...artFiles('level', 'especiales')]);
    void Promise.all([fetchPeopleData(), prefetcher.add(artFiles('people'))]).then(() => {
      if (here) bringArt(this, ['portraits', 'people'], () => this.world.addWalkers());
    });
  }

  private buildUi(): void {
    const cx = GAME_WIDTH / 2;
    // El logo definitivo (de plastilina, por capas: el sorete salta y el farol titila)
    // o, si no está, el provisional con el sorete al lado.
    const clay = addClayLogo(this, cx, 3, UI_DEPTH);
    const art = clay !== null;
    let logoBottom: number;
    if (clay) {
      this.tweens.add({ targets: clay.container, y: 5, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      logoBottom = 3 + clay.height;
    } else {
      ensureLogo(this.textures);
      const logo = fitToTexture(this.add.image(cx, 7, TEX.logo)).setOrigin(0.5, 0).setScrollFactor(0).setDepth(UI_DEPTH);
      this.tweens.add({ targets: logo, y: 10, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      const mascot = this.add
        .sprite(Math.round(cx + logo.displayWidth / 2 + 10), 88, TEX.mascot, 'idle')
        .setOrigin(0.5, 1)
        .setScrollFactor(0)
        .setDepth(UI_DEPTH);
      mascot.play(ANIM.mascot);
      // Se aplasta y estira (escala relativa a la de su dibujo con detalle).
      const ms = fitToTexture(mascot).scaleX;
      this.tweens.add({ targets: mascot, scaleY: ms * 0.86, scaleX: ms * 1.12, duration: 260, yoyo: true, repeat: -1, repeatDelay: 380, ease: 'Quad.easeOut' });
      logoBottom = 92;
    }

    const subtitleY = Math.round(logoBottom + (art ? 2 : 8));
    addText(this, cx, subtitleY, TEXTS.subtitle.toUpperCase(), { color: UI_COLORS.cream, origin: [0.5, 0], scrollFactor: 0, depth: UI_DEPTH });

    const make = (y: number, label: string, onClick: () => void) =>
      new Button(this, cx, y, label, { width: 128, height: 18, onClick, depth: UI_DEPTH });
    const first = subtitleY + 20;
    const play = make(first, TEXTS.menu.play, () => this.startGame());
    const profile = make(first + 20, TEXTS2.profiles.change, () => this.openProfiles());
    const howTo = make(first + 40, TEXTS.menu.howTo, () => this.openOverlay(SCENES.HOW_TO));
    const options = make(first + 60, TEXTS.menu.options, () => this.openOverlay(SCENES.OPTIONS));
    const recordsBtn = make(first + 80, TEXTS2.menu.records, () => this.openOverlay(SCENES.RECORDS));
    this.menu = new ButtonMenu(this, [{ button: play }, { button: profile }, { button: howTo }, { button: options }, { button: recordsBtn }], { depth: UI_DEPTH });

    // Quién juega, con un fondo suave: por atrás pasan los carteles de los negocios.
    const backing = this.add.graphics().setScrollFactor(0).setDepth(UI_DEPTH);
    const player = addText(this, 6, 6, `${TEXTS2.profiles.playingAs}: ${saveStore.activeProfile().nickname}`, { color: UI_COLORS.celeste, scrollFactor: 0, depth: UI_DEPTH });
    // Estado online (modo local, invitado, conectado...). Tocándolo se abre la cuenta.
    const status = addText(this, 6, 16, '', { outline: false, scrollFactor: 0, depth: UI_DEPTH });
    // Área táctil más grande que el texto (para tocarlo con el dedo).
    const hit = new Phaser.Geom.Rectangle(0, 0, 1, 1);
    status.setInteractive({ hitArea: hit, hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true });
    const refreshStatus = () => {
      const label = onlineStatusLabel();
      status.setText(label.text).setTint(label.color);
      hit.setTo(-6, -6, status.width + 12, status.height + 10);
      backing.clear().fillStyle(0x120c18, 0.6).fillRoundedRect(2, 2, Math.max(player.width, status.width) + 9, 27, 4);
    };
    refreshStatus();
    const off = online.on(refreshStatus);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, off);
    status.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.openAccount());

    const best = records.get().bestScore;
    addText(this, cx, first + 94, best > 0 ? `${TEXTS.menu.record}: ${formatThousands(best)}` : TEXTS.menu.noRecord, {
      color: UI_COLORS.yellow,
      origin: [0.5, 0],
      scrollFactor: 0,
      depth: UI_DEPTH,
    });

    const touch = isTouchPrimary();
    addText(this, cx, GAME_HEIGHT - 14, touch ? TEXTS.menu.touchHint : TEXTS.menu.keyboardHint, {
      color: UI_COLORS.cream,
      origin: [0.5, 0],
      scrollFactor: 0,
      depth: UI_DEPTH,
    });
    addText(this, GAME_WIDTH - 4, GAME_HEIGHT - 4, TEXTS2.menu.version, { outline: false, color: UI_COLORS.gray, origin: [1, 1], scrollFactor: 0, depth: UI_DEPTH });

    if (touch && this.scale.fullscreen.available) {
      const fs = addIcon(this, GAME_WIDTH - 14, 14, UI_FRAMES.fullscreen)
        .setScrollFactor(0)
        .setDepth(UI_DEPTH)
        .setInteractive({ useHandCursor: true });
      fs.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => toggleFullscreen(this));
    }
  }

  private startGame(): void {
    this.menu.setEnabled(false);
    audio.play('start');
    this.cameras.main.fadeOut(260, 18, 12, 24);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      // Una vez por sesión se elige quién juega (perfiles locales).
      if (profileSession.chosen) this.scene.start(SCENES.WORLD_MAP);
      else this.scene.start(SCENES.PROFILES, { next: 'map' });
    });
  }

  private openProfiles(): void {
    this.menu.setEnabled(false);
    this.scene.start(SCENES.PROFILES, { next: 'menu' });
  }

  private openAccount(): void {
    if (isPanelOpen()) return;
    this.menu.setEnabled(false);
    audio.play('click');
    // Al cerrar se rearma el menú (puede haber cambiado el perfil activo).
    openAccountPanel({ onClose: () => this.scene.restart() });
  }

  private openOverlay(key: string): void {
    this.scene.launch(key, { from: SCENES.MENU });
    this.scene.pause();
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.scroll += WALK_SPEED * dt;
    if (this.scroll > this.layout.length - GAME_WIDTH * 2) this.scroll = 0;
    const sx = snapToPixel(this.scroll);
    this.cameras.main.setScroll(sx, 0);
    const wx = sx + WALKER_SCREEN_X;
    this.walker.setX(wx);
    this.walkerShadow.setX(wx);
    this.world.update(dt, sx, wx, WALKER_Y);
    this.obstacles.cull(sx, sx + GAME_WIDTH);
    this.effects.update(dt);
  }
}

/** Pantalla completa (sólo con gesto del usuario) y, si se puede, bloqueo horizontal. */
export function toggleFullscreen(scene: Phaser.Scene): void {
  if (scene.scale.isFullscreen) {
    scene.scale.stopFullscreen();
    return;
  }
  scene.scale.startFullscreen();
  const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  orientation.lock?.('landscape').catch(() => undefined);
}
