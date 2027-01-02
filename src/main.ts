import Phaser from 'phaser';
import { applySmoothFilter, installVersions } from './assets/AssetLoader';
import { audio } from './audio/AudioManager';
import { canvasSizeFor, installRenderScale, renderScale, watchRenderScale } from './graphics/renderScale';
import { importLegacyRecords } from './core/migrations';
import { recordsRepo } from './core/recordsRepository';
import { createRun } from './core/RunState';
import { saveStore } from './core/save';
import { debugFlags } from './debug/DebugOverlay';
import { BackdropTestScene } from './scenes/BackdropTestScene';
import { AnimalTestScene } from './scenes/AnimalTestScene';
import { LlamadaScene } from './scenes/LlamadaScene';
import { LimpiavidriosScene } from './scenes/LimpiavidriosScene';
import { BoteScene } from './scenes/BoteScene';
import { PicadoScene } from './scenes/PicadoScene';
import { GatoScene } from './scenes/GatoScene';
import { BarrileteScene } from './scenes/BarrileteScene';
import { ComparsaScene } from './scenes/ComparsaScene';
import { CaminitoScene } from './scenes/CaminitoScene';
import { BochasScene } from './scenes/BochasScene';
import { DragonScene } from './scenes/DragonScene';
import { MozoScene } from './scenes/MozoScene';
import { CorreoScene } from './scenes/CorreoScene';
import { SortijaScene } from './scenes/SortijaScene';
import { EstatuaScene } from './scenes/EstatuaScene';
import { GruaScene } from './scenes/GruaScene';
import { SenalesScene } from './scenes/SenalesScene';
import { ManiquiesScene } from './scenes/ManiquiesScene';
import { MudanzaScene } from './scenes/MudanzaScene';
import { TortillasScene } from './scenes/TortillasScene';
import { GalletitasScene } from './scenes/GalletitasScene';
import { MilongaScene } from './scenes/MilongaScene';
import { InundacionScene } from './scenes/InundacionScene';
import { EspumaScene } from './scenes/EspumaScene';
import { MinigolfScene } from './scenes/MinigolfScene';
import { AtascoScene } from './scenes/AtascoScene';
import { PulgasScene } from './scenes/PulgasScene';
import { ImanScene } from './scenes/ImanScene';
import { PelotasScene } from './scenes/PelotasScene';
import { FlipperScene } from './scenes/FlipperScene';
import { HeladoScene } from './scenes/HeladoScene';
import { MetegolScene } from './scenes/MetegolScene';
import { ArreoScene } from './scenes/ArreoScene';
import { BarredoraScene } from './scenes/BarredoraScene';
import { TesoroScene } from './scenes/TesoroScene';
import { CastilloScene } from './scenes/CastilloScene';
import { PocimaScene } from './scenes/PocimaScene';
import { AlunizajeScene } from './scenes/AlunizajeScene';
import { ColadosScene } from './scenes/ColadosScene';
import { PeloteroScene } from './scenes/PeloteroScene';
import { PinguinoScene } from './scenes/PinguinoScene';
import { PichonesScene } from './scenes/PichonesScene';
import { EspejosScene } from './scenes/EspejosScene';
import { CajonScene } from './scenes/CajonScene';
import { TazasScene } from './scenes/TazasScene';
import { PistaScene } from './scenes/PistaScene';
import { CablesScene } from './scenes/CablesScene';
import { CanteroScene } from './scenes/CanteroScene';
import { ClavadosScene } from './scenes/ClavadosScene';
import { RecitalScene } from './scenes/RecitalScene';
import { SupervecinaScene } from './scenes/SupervecinaScene';
import { DesfileScene } from './scenes/DesfileScene';
import { FrontonScene } from './scenes/FrontonScene';
import { TranviaScene } from './scenes/TranviaScene';
import { SapoScene } from './scenes/SapoScene';
import { RulemanesScene } from './scenes/RulemanesScene';
import { SubteScene } from './scenes/SubteScene';
import { ExposicionScene } from './scenes/ExposicionScene';
import { ReinaScene } from './scenes/ReinaScene';
import { CarreraScene } from './scenes/CarreraScene';
import { PaseaperrosScene } from './scenes/PaseaperrosScene';
import { MotoScene } from './scenes/MotoScene';
import { TreeTestScene } from './scenes/TreeTestScene';
import { MusicTestScene } from './scenes/MusicTestScene';
import { BarrioCompleteScene } from './scenes/BarrioCompleteScene';
import { BarrioScene } from './scenes/BarrioScene';
import { BootScene } from './scenes/BootScene';
import { CharacterSelectScene } from './scenes/CharacterSelectScene';
import { GameOverScene } from './scenes/GameOverScene';
import { GameScene } from './scenes/GameScene';
import { HowToPlayScene } from './scenes/HowToPlayScene';
import { HudScene } from './scenes/HudScene';
import { LeaderboardScene } from './scenes/LeaderboardScene';
import { LevelCompleteScene } from './scenes/LevelCompleteScene';
import { MenuScene } from './scenes/MenuScene';
import { NameEntryScene } from './scenes/NameEntryScene';
import { OptionsScene } from './scenes/OptionsScene';
import { PauseScene } from './scenes/PauseScene';
import { ProfileSelectScene } from './scenes/ProfileSelectScene';
import { RecordsScene } from './scenes/RecordsScene';
import { ShopScene } from './scenes/ShopScene';
import { WorldMapScene } from './scenes/WorldMapScene';
import { ads } from './social/adsService';
import { online } from './social/onlineSession';
import { openAccountPanel, openPublicProfile } from './social/ui/accountPanel';
import { attachOverlay, isPanelOpen } from './social/ui/overlay';

audio.init();
// Se dibuja con la resolución de la pantalla (ver graphics/renderScale.ts): antes de crear el juego.
installRenderScale();
installVersions();
// Los récords de la v0.2 pasan (una sola vez) a la nueva tabla de récords.
importLegacyRecords();

const canvasSize = canvasSizeFor(renderScale());
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: canvasSize.width,
  height: canvasSize.height,
  backgroundColor: '#120c18',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: {
    activePointers: 3,
  },
  // El audio lo maneja nuestro propio sintetizador (audio/AudioManager.ts).
  audio: { noAudio: true },
  render: { powerPreference: 'high-performance' },
  // Los efectos por objeto de Phaser no se usan, y prepararlos demora el arranque.
  disablePreFX: true,
  banner: false,
  // El orden define qué escena se dibuja encima de cuál.
  scene: [
    BootScene,
    MenuScene,
    WorldMapScene,
    BarrioScene,
    CharacterSelectScene,
    BarrioCompleteScene,
    HowToPlayScene,
    OptionsScene,
    RecordsScene,
    ProfileSelectScene,
    NameEntryScene,
    LeaderboardScene,
    ShopScene,
    GameScene,
    HudScene,
    PauseScene,
    GameOverScene,
    LevelCompleteScene,
    BackdropTestScene,
    AnimalTestScene,
    MotoScene,
    LimpiavidriosScene,
    PaseaperrosScene,
    CarreraScene,
    BoteScene,
    PicadoScene, ReinaScene, GatoScene, BarrileteScene, ComparsaScene, CaminitoScene, BochasScene, DragonScene, MozoScene, ExposicionScene, SubteScene, RulemanesScene, CorreoScene, SapoScene, SortijaScene, EstatuaScene, GruaScene, SenalesScene, ManiquiesScene, MudanzaScene, TortillasScene, GalletitasScene, MilongaScene, InundacionScene, EspumaScene, MinigolfScene, TranviaScene, FrontonScene, AtascoScene, PulgasScene, ImanScene, PelotasScene, FlipperScene, HeladoScene, MetegolScene, ArreoScene, BarredoraScene, TesoroScene, CastilloScene, PocimaScene, AlunizajeScene, ColadosScene, PeloteroScene, PinguinoScene, PichonesScene, EspejosScene, CajonScene, TazasScene, PistaScene, CablesScene, CanteroScene, ClavadosScene, RecitalScene, SupervecinaScene, DesfileScene,
    LlamadaScene,
    TreeTestScene,
    MusicTestScene,
  ],
});

// Los dibujos con sombreado (plastilina: árboles, autos, animales...) se filtran suave, se carguen
// cuando se carguen: con el filtro por píxeles del pixel art quedan serruchados al agrandarlos.
game.textures.on(Phaser.Textures.Events.ADD, (_key: string, texture: Phaser.Textures.Texture) => applySmoothFilter(texture));

// La resolución sigue al tamaño de la ventana (y baja sola si el equipo no da abasto).
watchRenderScale(game);

// Modo online (si está configurado): arranca en segundo plano, sin frenar el juego.
attachOverlay(game);
let termsPrompted = false;
online.on(() => {
  if (isPanelOpen()) return;
  // Enlace para elegir una contraseña nueva, o cuenta recién confirmada que todavía no aceptó las condiciones.
  const needsTerms = online.status === 'signedIn' && online.account?.adultConfirmed !== true && !termsPrompted;
  if (online.passwordRecovery || needsTerms) {
    termsPrompted = true;
    openAccountPanel();
  }
});
void online.init();
void ads.start();

// Acceso para pruebas automatizadas y depuración (sólo en desarrollo o con ?debug).
if (import.meta.env.DEV || debugFlags.enabled) {
  (window as unknown as { __ESQUIVA__: object }).__ESQUIVA__ = {
    game,
    audio,
    saveStore,
    recordsRepo,
    createRun,
    online,
    openAccountPanel,
    openPublicProfile,
  };
}
