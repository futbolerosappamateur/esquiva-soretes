import { hideLoadingScreen, setLoadingProgress } from '../ui/loadingScreen';
import Phaser from 'phaser';
import { applyManifest, queueManifest } from '../assets/AssetLoader';
import { GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { UI_COLORS } from '../config/palette';
import { createRun } from '../core/RunState';
import { saveStore } from '../core/save';
import { BARRIOS } from '../data/campaign';
import { CHARACTERS, DEFAULT_CHARACTER_ID, type CharacterDef } from '../data/characters';
import { debugFlags, pixelHouses } from '../debug/DebugOverlay';
import { createAnimations } from '../graphics/animations';
import { loadGameFont, registerFonts } from '../graphics/BitmapFontBuilder';
import { queueCharacter } from '../graphics/characterTextures';
import { TEXTURE_STEPS } from '../graphics/textures';
import { addText } from '../ui/text';
import { queueHouses } from '../world/houses/houseArt';
import { housesNear } from '../world/houses/housePlan';
import { menuStreet } from '../world/houses/levelHouses';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';

/**
 * Carga inicial: gráficos definitivos declarados en el manifiesto (si los
 * hay), la letra del juego, texturas provisionales y animaciones. Lo hace por
 * pasos para poder mostrar el progreso.
 */
export class BootScene extends Phaser.Scene {
  private readonly steps = TEXTURE_STEPS.filter((s) => !s.pixelHouses || pixelHouses());
  private step = 0;
  private bar!: Phaser.GameObjects.Graphics;
  private label!: Phaser.GameObjects.BitmapText;

  constructor() {
    super(SCENES.BOOT);
  }

  preload(): void {
    queueManifest(this.load);
    // De los personajes, sólo el elegido: es el que pasea por el menú (los demás, cuando se eligen).
    queueCharacter(this, debugFlags.level ? (this.askedCharacter()?.id ?? DEFAULT_CHARACTER_ID) : saveStore.get().selectedCharacter);
    // Los árboles, faroles y soretes de plastilina ya se ven en la vereda del menú (si no, ahí quedaban los pixelados hasta jugar un nivel).
    queueUrbanAtlas(this, 'urbanos');
    // Las primeras casas del menú (las demás se bajan a medida que pasan).
    if (!debugFlags.level) queueHouses(this, housesNear(menuStreet().houses, 0), false);
    // Mientras bajan los dibujos, el porcentaje en la pantalla de carga de la página.
    this.load.on(Phaser.Loader.Events.PROGRESS, (fraction: number) => setLoadingProgress(fraction));
    // Un archivo faltante no rompe nada: queda el gráfico provisional.
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => console.warn(`No se pudo cargar ${file.key}`));
  }

  /** ?personaje=skater (el look o el id): con quién se prueba el nivel de ?level=, en desarrollo o con ?debug. */
  private askedCharacter(): CharacterDef | undefined {
    const wanted = import.meta.env.DEV || debugFlags.enabled ? debugFlags.character : null;
    return wanted ? CHARACTERS.find((c) => c.id === wanted || c.lookId === wanted) : undefined;
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#1d1424');
    // La letra viene en un archivo aparte: se espera a que esté (tarda un instante) antes de escribir.
    void loadGameFont().then(() => {
      if (this.sys.isActive()) this.start();
    });
  }

  private start(): void {
    registerFonts(this);
    // Desde acá se ve la barra de progreso del juego.
    hideLoadingScreen();
    const cx = GAME_WIDTH / 2;
    addText(this, cx, GAME_HEIGHT / 2 - 34, 'ESQUIVA SORETES', { scale: 2, color: UI_COLORS.yellow, origin: 0.5 });
    this.label = addText(this, cx, GAME_HEIGHT / 2 + 22, '', { color: UI_COLORS.cream, origin: 0.5 });
    this.bar = this.add.graphics();
    this.step = 0;
    this.showProgress();
    this.time.delayedCall(30, () => this.runStep());
  }

  private showProgress(): void {
    const total = this.steps.length;
    const w = 200;
    const x = Math.round(GAME_WIDTH / 2 - w / 2);
    const y = Math.round(GAME_HEIGHT / 2 + 4);
    this.bar.clear();
    this.bar.fillStyle(0x120c18, 1).fillRect(x - 2, y - 2, w + 4, 10);
    this.bar.fillStyle(0x4a3657, 1).fillRect(x, y, w, 6);
    this.bar.fillStyle(0xffd23f, 1).fillRect(x, y, Math.round((w * this.step) / total), 6);
    const next = this.steps[this.step];
    this.label.setText(next ? `${next.label.toUpperCase()}...` : '¡LISTO!');
  }

  private runStep(): void {
    if (this.step < this.steps.length) {
      this.steps[this.step].run(this.textures);
      this.step++;
      this.showProgress();
      this.time.delayedCall(16, () => this.runStep());
      return;
    }
    createAnimations(this.anims);
    // Los definitivos reemplazan a los provisionales (y pueden redefinir animaciones).
    applyManifest(this.textures, this.anims);
    // ?prueba=fondo abre la escena de prueba de los fondos por capas.
    if (debugFlags.test === 'fondo' || debugFlags.test === 'fondos') {
      this.scene.start(SCENES.BACKDROP_TEST);
      return;
    }
    // ?prueba=animales: todas las animaciones de los animales (en desarrollo o con ?debug).
    if (debugFlags.test === 'animales' && (import.meta.env.DEV || debugFlags.enabled)) {
      this.scene.start(SCENES.ANIMAL_TEST);
      return;
    }
    // ?prueba=arboles: los árboles animados junto a los quietos (en desarrollo o con ?debug).
    if (debugFlags.test === 'arboles' && (import.meta.env.DEV || debugFlags.enabled)) {
      this.scene.start(SCENES.TREE_TEST);
      return;
    }
    // ?prueba=musica: el tema del juego en cada género, para escucharlos (en desarrollo o con ?debug).
    if (debugFlags.test === 'musica' && (import.meta.env.DEV || debugFlags.enabled)) {
      this.scene.start(SCENES.MUSIC_TEST);
      return;
    }
    // ?level=san-telmo-2 abre directamente ese nivel (para probar).
    if (debugFlags.level) {
      const character = this.askedCharacter();
      for (const barrio of BARRIOS) {
        const levelIndex = barrio.levels.findIndex((l) => l.id === debugFlags.level);
        if (levelIndex >= 0) {
          this.scene.start(SCENES.GAME, { run: createRun({ barrioId: barrio.id, levelIndex }, character ? { characterId: character.id } : {}) });
          return;
        }
      }
    }
    this.scene.start(SCENES.MENU);
  }
}
