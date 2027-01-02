import { hideLoadingScreen, setLoadingProgress } from '../ui/loadingScreen';
import Phaser from 'phaser';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { ART_GROUPS, type ArtGroup } from '../assets/manifest';
import { prefetcher } from '../assets/prefetch';
import { SCENES } from '../config/constants';
import { traerEscena } from './escenasEspeciales';
import { createRun } from '../core/RunState';
import { saveStore } from '../core/save';
import { BARRIOS } from '../data/campaign';
import { especialById } from '../data/especiales';
import { CHARACTERS, type CharacterDef } from '../data/characters';
import { MENU_HOUSES } from '../data/houses';
import { debugFlags, pixelHouses } from '../debug/DebugOverlay';
import { createAnimations } from '../graphics/animations';
import { registerFonts } from '../graphics/BitmapFontBuilder';
import { queueCharacter } from '../graphics/characterTextures';
import { loadGameFont } from '../graphics/gameFont';
import { TEXTURE_STEPS } from '../graphics/textures';
import { loadAnimalArt } from '../systems/AnimalSystem';
import { queueHouses } from '../world/houses/houseArt';
import { queueUrbanAtlas } from '../world/traffic/trafficAssets';

/** Cuánto se arma por cuadro (ms): lo que falta espera al siguiente, así el porcentaje se sigue moviendo. Sólo se ve un texto: no hace falta más fluidez. */
const STEP_BUDGET = 50;

/**
 * Carga inicial. Espera sólo lo que se ve en el menú, que ya viene en camino
 * (start.ts; lo demás lo va trayendo el menú: MenuScene.fetchTheRest) y,
 * mientras tanto, arma por código los gráficos provisionales. Hasta que el menú
 * está listo se ve la pantalla de carga de la página (ui/loadingScreen.ts).
 */
export class BootScene extends Phaser.Scene {
  /** Qué dibujos se esperan: las escenas de prueba los usan todos. */
  private readonly groups: readonly ArtGroup[] = debugFlags.test ? ART_GROUPS : ['menu'];
  private readonly steps = TEXTURE_STEPS.filter((s) => !s.pixelHouses || pixelHouses());
  /** Se cumple cuando están los provisionales. */
  private built!: Promise<void>;

  constructor() {
    super(SCENES.BOOT);
  }

  preload(): void {
    this.waitForFiles();
    queueUrbanAtlas(this, 'urbanos');
    if (!debugFlags.level && !debugFlags.test) {
      queueCharacter(this, saveStore.get().selectedCharacter, 'clean');
      queueHouses(this, MENU_HOUSES, false);
      loadAnimalArt(this, ['paloma']);
    }
    queueArt(this, ...this.groups);
    const labels = ['Zapatillas recién compradas', ...this.steps.map((s) => s.label)];
    this.load.on(Phaser.Loader.Events.PROGRESS, (fraction: number) => setLoadingProgress(fraction, labels));
    // Un archivo faltante no rompe nada: queda el gráfico provisional.
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => console.warn(`No se pudo cargar ${file.key}`));
    // Algunos provisionales llevan texto: la letra viene en un archivo aparte, y se espera.
    this.built = loadGameFont().then(() => this.buildTextures());
  }

  /**
   * Los archivos ya se están bajando: cada uno se carga cuando terminó de llegar (de la memoria del navegador),
   * en vez de pedirlo otra vez. Se esperan todos juntos: no hay nada que limitar.
   */
  private waitForFiles(): void {
    this.load.maxParallelDownloads = Infinity;
    this.load.on(Phaser.Loader.Events.ADD, (_key: string, _type: string, _loader: unknown, file: Phaser.Loader.File) => {
      if (typeof file.url !== 'string') return;
      const { url } = file;
      const load = file.load.bind(file);
      file.load = () => void prefetcher.now([url]).then(load);
    });
  }

  /** Arma los provisionales de a pocos, sin esperar a que terminen de bajar los definitivos. */
  private buildTextures(): Promise<void> {
    const steps = [...this.steps];
    return new Promise((done) => {
      const build = () => {
        const start = performance.now();
        while (steps.length > 0 && performance.now() - start < STEP_BUDGET) steps.shift()!.run(this.textures);
        if (steps.length > 0) return;
        this.events.off(Phaser.Scenes.Events.UPDATE, build);
        done();
      };
      this.events.on(Phaser.Scenes.Events.UPDATE, build);
    });
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#1d1424');
    void this.built.then(() => {
      if (this.sys.isActive()) this.open();
    });
  }

  private open(): void {
    registerFonts(this);
    createAnimations(this.anims);
    // Los definitivos reemplazan a los provisionales (y pueden redefinir animaciones).
    applyArt(this, ...this.groups);
    const [key, data] = this.firstScene();
    // Los especiales (al probarlos desde la dirección) vienen aparte.
    void traerEscena(this, key).then(() => this.go(key, data));
  }

  private go(key: string, data?: object): void {
    // La pantalla de carga se va cuando la escena ya tiene qué mostrar (un nivel, antes: baja lo suyo y lo dice).
    if (key === SCENES.GAME) hideLoadingScreen();
    else this.scene.get(key).events.once(Phaser.Scenes.Events.CREATE, hideLoadingScreen);
    this.scene.start(key, data);
  }

  /** El menú, o lo que pida la dirección (para probar). */
  private firstScene(): [key: string, data?: object] {
    const testing = import.meta.env.DEV || debugFlags.enabled;
    // ?prueba=fondo: los fondos por capas.
    if (debugFlags.test === 'fondo' || debugFlags.test === 'fondos') return [SCENES.BACKDROP_TEST];
    // ?prueba=animales: todas las animaciones de los animales (en desarrollo o con ?debug).
    if (debugFlags.test === 'animales' && testing) return [SCENES.ANIMAL_TEST];
    // ?prueba=arboles: los árboles animados junto a los quietos (en desarrollo o con ?debug).
    if (debugFlags.test === 'arboles' && testing) return [SCENES.TREE_TEST];
    // ?prueba=musica: el tema del juego en cada género, para escucharlos (en desarrollo o con ?debug).
    if (debugFlags.test === 'musica' && testing) return [SCENES.MUSIC_TEST];
    // ?prueba=moto: la entrega contra reloj, para probar si es divertida (en desarrollo o con ?debug).
    if (debugFlags.test === 'moto' && testing) return [SCENES.MOTO];
    // ?prueba=llamada (o llamada-limpiavidrios, o llamada-paseaperros): el final del barrio, con la llamada que trae el especial.
    if (debugFlags.test?.startsWith('llamada') && testing) return [SCENES.BARRIO_COMPLETE, { barrioId: (especialById(debugFlags.test.slice('llamada-'.length)) ?? especialById('moto')!).barrioId }];
    // ?prueba=limpiavidrios: bajar un edificio con sogas, limpiando los vidrios (ídem).
    if (debugFlags.test === 'limpiavidrios' && testing) return [SCENES.LIMPIAVIDRIOS];
    // ?prueba=paseaperros: juntar a la jauría que se soltó en la plaza (ídem).
    if (debugFlags.test === 'paseaperros' && testing) return [SCENES.PASEAPERROS];
    // ?prueba=bote: cruzar gente por el Riachuelo (ídem).
    if (debugFlags.test === 'bote' && testing) return [SCENES.BOTE];
    // ?prueba=picado: el partidito en el pasaje Aguaribay (ídem).
    if (debugFlags.test === 'picado' && testing) return [SCENES.PICADO];
    // ?prueba=gato: a trepar por los balcones, a buscar al gato (ídem).
    if (debugFlags.test === 'gato' && testing) return [SCENES.GATO];
    // ?prueba=barrilete: a volar por los Bosques de Palermo (ídem).
    if (debugFlags.test === 'barrilete' && testing) return [SCENES.BARRILETE];
    // ?prueba=comparsa: a tocar el tambor por Monserrat (ídem).
    if (debugFlags.test === 'comparsa' && testing) return [SCENES.COMPARSA];
    // ?prueba=caminito: a pintar las chapas de La Boca (ídem).
    if (debugFlags.test === 'caminito' && testing) return [SCENES.CAMINITO];
    // ?prueba=dragon: a llevar el dragón por el Barrio Chino (ídem).
    if (debugFlags.test === 'dragon' && testing) return [SCENES.DRAGON];
    // ?prueba=mozo: a cruzar Corrientes con la bandeja (ídem).
    if (debugFlags.test === 'mozo' && testing) return [SCENES.MOZO];
    // ?prueba=exposicion: a presentar al caniche en Recoleta (ídem).
    if (debugFlags.test === 'exposicion' && testing) return [SCENES.EXPOSICION];
    // ?prueba=estatua: a quedarse como una estatua en la plaza (ídem).
    if (debugFlags.test === 'estatua' && testing) return [SCENES.ESTATUA];
    // ?prueba=grua: a cargar la barcaza en el puerto (ídem).
    if (debugFlags.test === 'grua' && testing) return [SCENES.GRUA];
    // ?prueba=senales: a mover los cambios de vía en Retiro (ídem).
    if (debugFlags.test === 'senales' && testing) return [SCENES.SENALES];
    // ?prueba=maniquies: a juntar botones en la galería del Once (ídem).
    if (debugFlags.test === 'maniquies' && testing) return [SCENES.MANIQUIES];
    // ?prueba=tortillas: a atender el puesto de la estación (ídem).
    if (debugFlags.test === 'tortillas' && testing) return [SCENES.TORTILLAS];
    // ?prueba=atasco: a la avenida (ídem).
    if (debugFlags.test === 'atasco' && testing) return [SCENES.ATASCO];
    // ?prueba=pulgas: al mercado (ídem).
    if (debugFlags.test === 'pulgas' && testing) return [SCENES.PULGAS];
    // ?prueba=iman: al muelle (ídem).
    if (debugFlags.test === 'iman' && testing) return [SCENES.IMAN];
    // ?prueba=pelotas: al pie del árbol (ídem).
    if (debugFlags.test === 'pelotas' && testing) return [SCENES.PELOTAS];
    // ?prueba=flipper: el del bar de la estación (ídem).
    if (debugFlags.test === 'flipper' && testing) return [SCENES.FLIPPER];
    // ?prueba=helado: detrás del mostrador (ídem).
    if (debugFlags.test === 'helado' && testing) return [SCENES.HELADO];
    // ?prueba=desfile: el final de la campaña (ídem).
    if (debugFlags.test === 'desfile' && testing) return [SCENES.DESFILE];
    // ?prueba=supervecina: a la supervecina (ídem).
    if (debugFlags.test === 'supervecina' && testing) return [SCENES.SUPERVECINA];
    // ?prueba=recital: a la prueba de sonido (ídem).
    if (debugFlags.test === 'recital' && testing) return [SCENES.RECITAL];
    // ?prueba=clavados: a los clavados de la abuela (ídem).
    if (debugFlags.test === 'clavados' && testing) return [SCENES.CLAVADOS];
    // ?prueba=cantero: a el cantero mágico (ídem).
    if (debugFlags.test === 'cantero' && testing) return [SCENES.CANTERO];
    // ?prueba=cables: al enredo de cables (ídem).
    if (debugFlags.test === 'cables' && testing) return [SCENES.CABLES];
    // ?prueba=pista: a la pista de autitos (ídem).
    if (debugFlags.test === 'pista' && testing) return [SCENES.PISTA];
    // ?prueba=tazas: a las tazas locas (ídem).
    if (debugFlags.test === 'tazas' && testing) return [SCENES.TAZAS];
    // ?prueba=cajon: al cajón de la ferretera (ídem).
    if (debugFlags.test === 'cajon' && testing) return [SCENES.CAJON];
    // ?prueba=espejos: a los espejos del rayo rebotador (ídem).
    if (debugFlags.test === 'espejos' && testing) return [SCENES.ESPEJOS];
    // ?prueba=pichones: a la cama elástica de los pichones (ídem).
    if (debugFlags.test === 'pichones' && testing) return [SCENES.PICHONES];
    // ?prueba=pinguino: al lago del pingüino (ídem).
    if (debugFlags.test === 'pinguino' && testing) return [SCENES.PINGUINO];
    // ?prueba=pelotero: al jardín del escarabajo (ídem).
    if (debugFlags.test === 'pelotero' && testing) return [SCENES.PELOTERO];
    // ?prueba=colados: al cumpleaños (ídem).
    if (debugFlags.test === 'colados' && testing) return [SCENES.COLADOS];
    // ?prueba=alunizaje: a la Luna (ídem).
    if (debugFlags.test === 'alunizaje' && testing) return [SCENES.ALUNIZAJE];
    // ?prueba=pocima: a la cocina de la bruja (ídem).
    if (debugFlags.test === 'pocima' && testing) return [SCENES.POCIMA];
    // ?prueba=castillo: a la catapulta (ídem).
    if (debugFlags.test === 'castillo' && testing) return [SCENES.CASTILLO];
    // ?prueba=tesoro: a cavar (ídem).
    if (debugFlags.test === 'tesoro' && testing) return [SCENES.TESORO];
    // ?prueba=barredora: a dar vueltas (ídem).
    if (debugFlags.test === 'barredora' && testing) return [SCENES.BARREDORA];
    // ?prueba=arreo: al potrero de la facultad (ídem).
    if (debugFlags.test === 'arreo' && testing) return [SCENES.ARREO];
    // ?prueba=metegol: a la mesa del club (ídem).
    if (debugFlags.test === 'metegol' && testing) return [SCENES.METEGOL];
    // ?prueba=fronton: a la cancha (ídem).
    if (debugFlags.test === 'fronton' && testing) return [SCENES.FRONTON];
    // ?prueba=tranvia: a la cabina (ídem).
    if (debugFlags.test === 'tranvia' && testing) return [SCENES.TRANVIA];
    // ?prueba=minigolf: al hoyo (ídem).
    if (debugFlags.test === 'minigolf' && testing) return [SCENES.MINIGOLF];
    // ?prueba=espuma: a llenarlos de espuma (ídem).
    if (debugFlags.test === 'espuma' && testing) return [SCENES.ESPUMA];
    // ?prueba=inundacion: a girar los caños (ídem).
    if (debugFlags.test === 'inundacion' && testing) return [SCENES.INUNDACION];
    // ?prueba=milonga: a bailar de memoria (ídem).
    if (debugFlags.test === 'milonga' && testing) return [SCENES.MILONGA];
    // ?prueba=galletitas: a atajar latas en la fábrica (ídem).
    if (debugFlags.test === 'galletitas' && testing) return [SCENES.GALLETITAS];
    // ?prueba=mudanza: a cargar el flete de la milonga (ídem).
    if (debugFlags.test === 'mudanza' && testing) return [SCENES.MUDANZA];
    // ?prueba=sortija: a ensartar argollas al galope (ídem).
    if (debugFlags.test === 'sortija' && testing) return [SCENES.SORTIJA];
    // ?prueba=sapo: a embocar tejos en la pulpería (ídem).
    if (debugFlags.test === 'sapo' && testing) return [SCENES.SAPO];
    // ?prueba=correo: a repartir encomiendas en avión (ídem).
    if (debugFlags.test === 'correo' && testing) return [SCENES.CORREO];
    // ?prueba=rulemanes: a bajar la barranca en carrito (ídem).
    if (debugFlags.test === 'rulemanes' && testing) return [SCENES.RULEMANES];
    // ?prueba=subte: a correr por los techos del último subte (ídem).
    if (debugFlags.test === 'subte' && testing) return [SCENES.SUBTE];
    // ?prueba=bochas: a jugar a las bochas en Versalles (ídem).
    if (debugFlags.test === 'bochas' && testing) return [SCENES.BOCHAS];
    // ?prueba=reina: la pelea final, contra la Paloma Reina (ídem).
    if (debugFlags.test === 'reina' && testing) return [SCENES.REINA];
    // ?prueba=carrera: la carrera de autos de Villa Lugano (ídem).
    if (debugFlags.test === 'carrera' && testing) return [SCENES.CARRERA];
    // ?level=san-telmo-2 abre directamente ese nivel (para probar).
    for (const barrio of debugFlags.level ? BARRIOS : []) {
      const levelIndex = barrio.levels.findIndex((l) => l.id === debugFlags.level);
      const character = this.askedCharacter();
      if (levelIndex >= 0) return [SCENES.GAME, { run: createRun({ barrioId: barrio.id, levelIndex }, character ? { characterId: character.id } : {}) }];
    }
    return [SCENES.MENU];
  }

  /** ?personaje=skater (el look o el id): con quién se prueba el nivel de ?level=, en desarrollo o con ?debug. */
  private askedCharacter(): CharacterDef | undefined {
    const wanted = import.meta.env.DEV || debugFlags.enabled ? debugFlags.character : null;
    return wanted ? CHARACTERS.find((c) => c.id === wanted || c.lookId === wanted) : undefined;
  }
}
