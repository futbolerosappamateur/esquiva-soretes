/**
 * Constantes estructurales del juego: resolución interna, claves de escenas,
 * distribución vertical de la calle y capas de profundidad.
 */

/** Resolución interna (16:9). Se escala sin deformar para cualquier pantalla. */
export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 270;

export const SCENES = {
  BOOT: 'Boot',
  MENU: 'Menu',
  HOW_TO: 'HowToPlay',
  OPTIONS: 'Options',
  GAME: 'Game',
  HUD: 'Hud',
  PAUSE: 'Pause',
  GAME_OVER: 'GameOver',
  LEVEL_COMPLETE: 'LevelComplete',
  WORLD_MAP: 'WorldMap',
  BARRIO: 'Barrio',
  CHARACTER: 'CharacterSelect',
  BARRIO_COMPLETE: 'BarrioComplete',
  RECORDS: 'Records',
  /** El desfile del final de la campaña. */
  DESFILE: 'Desfile',
  PROFILES: 'Profiles',
  NAME_ENTRY: 'NameEntry',
  LEADERBOARD: 'Leaderboard',
  SHOP: 'Shop',
  /** Prueba de los fondos por capas (?prueba=fondo). */
  BACKDROP_TEST: 'BackdropTest',
  /** Prueba de los animales (?prueba=animales). */
  ANIMAL_TEST: 'AnimalTest',
  TREE_TEST: 'TreeTest',
  /** Prueba de música: el tema en cada género (?prueba=musica). */
  MUSIC_TEST: 'MusicTest',
  /** Prueba del nivel de la moto (?prueba=moto). */
  MOTO: 'Moto',
  /** Prueba del nivel del limpiavidrios (?prueba=limpiavidrios). */
  LIMPIAVIDRIOS: 'Limpiavidrios',
  /** Prueba del nivel del paseaperros (?prueba=paseaperros). */
  PASEAPERROS: 'Paseaperros',
  /** Prueba del nivel de la carrera (?prueba=carrera). */
  CARRERA: 'Carrera',
  /** Prueba del nivel del bote (?prueba=bote). */
  BOTE: 'Bote',
  /** Prueba del nivel del picado (?prueba=picado). */
  PICADO: 'Picado',
  /** Prueba de la pelea final (?prueba=reina). */
  REINA: 'Reina',
  /** Prueba del nivel de trepar (?prueba=gato). */
  GATO: 'Gato',
  /** Prueba del nivel de volar (?prueba=barrilete). */
  BARRILETE: 'Barrilete',
  /** Prueba del nivel de tocar el tambor (?prueba=comparsa). */
  COMPARSA: 'Comparsa',
  /** Prueba del nivel de pintar las chapas (?prueba=caminito). */
  CAMINITO: 'Caminito',
  /** Prueba de la danza del dragón (?prueba=dragon). */
  DRAGON: 'Dragon',
  /** Prueba del mozo que cruza Corrientes (?prueba=mozo). */
  MOZO: 'Mozo',
  /** Prueba de la exposición canina (?prueba=exposicion). */
  EXPOSICION: 'Exposicion',
  /** Prueba del correo aéreo (?prueba=correo). */
  CORREO: 'Correo',
  /** Prueba de la estatua viviente (?prueba=estatua). */
  ESTATUA: 'Estatua',
  /** Prueba de la grúa del puerto (?prueba=grua). */
  GRUA: 'Grua',
  /** Prueba de la cabina de señales (?prueba=senales). */
  SENALES: 'Senales',
  /** Prueba de los maniquíes del Once (?prueba=maniquies). */
  MANIQUIES: 'Maniquies',
  /** Prueba de la mudanza de la milonga (?prueba=mudanza). */
  MUDANZA: 'Mudanza',
  /** Prueba de las tortillas de la estación (?prueba=tortillas). */
  TORTILLAS: 'Tortillas',
  /** Prueba de la fábrica de galletitas (?prueba=galletitas). */
  GALLETITAS: 'Galletitas',
  /** Prueba de la milonga a oscuras (?prueba=milonga). */
  MILONGA: 'Milonga',
  /** Prueba de la inundación (?prueba=inundacion). */
  INUNDACION: 'Inundacion',
  /** Prueba de la guerra de espuma (?prueba=espuma). */
  ESPUMA: 'Espuma',
  /** Prueba del minigolf (?prueba=minigolf). */
  MINIGOLF: 'Minigolf',
  /** Prueba del frontón (?prueba=fronton). */
  FRONTON: 'Fronton',
  /** Prueba del atasco (?prueba=atasco). */
  ATASCO: 'Atasco',
  /** Prueba del mercado de pulgas (?prueba=pulgas). */
  PULGAS: 'Pulgas',
  /** Prueba de la pesca con imán (?prueba=iman). */
  IMAN: 'Iman',
  /** Prueba del árbol de las pelotas (?prueba=pelotas). */
  PELOTAS: 'Pelotas',
  /** Prueba del flipper de la estación (?prueba=flipper). */
  FLIPPER: 'Flipper',
  /** Prueba de la torre de helado (?prueba=helado). */
  HELADO: 'Helado',
  /** Prueba del metegol del club (?prueba=metegol). */
  METEGOL: 'Metegol',
  /** Prueba del arreo de la facultad (?prueba=arreo). */
  ARREO: 'Arreo',
  /** Prueba del enredo de cables (?prueba=cables). */
  CABLES: 'Cables',
  /** Prueba de el cantero mágico (?prueba=cantero). */
  CANTERO: 'Cantero',
  /** Prueba de los clavados de la abuela (?prueba=clavados). */
  CLAVADOS: 'Clavados',
  /** Prueba de la prueba de sonido (?prueba=recital). */
  RECITAL: 'Recital',
  /** Prueba de la supervecina (?prueba=supervecina). */
  SUPERVECINA: 'Supervecina',
  /** Prueba de la pista de autitos (?prueba=pista). */
  PISTA: 'Pista',
  /** Prueba de las tazas locas (?prueba=tazas). */
  TAZAS: 'Tazas',
  /** Prueba del cajón de la ferretera (?prueba=cajon). */
  CAJON: 'Cajon',
  /** Prueba del rayo rebotador (?prueba=espejos). */
  ESPEJOS: 'Espejos',
  /** Prueba de los pichones saltarines (?prueba=pichones). */
  PICHONES: 'Pichones',
  /** Prueba del pingüino escapista (?prueba=pinguino). */
  PINGUINO: 'Pinguino',
  /** Prueba del escarabajo pelotero (?prueba=pelotero). */
  PELOTERO: 'Pelotero',
  /** Prueba de los colados del cumple (?prueba=colados). */
  COLADOS: 'Colados',
  /** Prueba del alunizaje (?prueba=alunizaje). */
  ALUNIZAJE: 'Alunizaje',
  /** Prueba de la pócima de la bruja (?prueba=pocima). */
  POCIMA: 'Pocima',
  /** Prueba de la defensa del castillo (?prueba=castillo). */
  CASTILLO: 'Castillo',
  /** Prueba del tesoro del baldío (?prueba=tesoro). */
  TESORO: 'Tesoro',
  /** Prueba de la barredora redonda (?prueba=barredora). */
  BARREDORA: 'Barredora',
  /** Prueba del tranvía (?prueba=tranvia). */
  TRANVIA: 'Tranvia',
  /** Prueba de la carrera de sortija (?prueba=sortija). */
  SORTIJA: 'Sortija',
  /** Prueba del juego del sapo (?prueba=sapo). */
  SAPO: 'Sapo',
  /** Prueba de la carrera de rulemanes (?prueba=rulemanes). */
  RULEMANES: 'Rulemanes',
  /** Prueba del último subte (?prueba=subte). */
  SUBTE: 'Subte',
  /** Prueba del partido de bochas (?prueba=bochas). */
  BOCHAS: 'Bochas',
  /** Alguien llama para pedir un nivel especial. */
  LLAMADA: 'Llamada',
} as const;

/**
 * Distribución vertical de la calle (en píxeles internos).
 *
 * El eje Y del suelo representa PROFUNDIDAD dentro de la vereda:
 * valores chicos = cerca de las fachadas (fondo), valores grandes = cerca del cordón.
 * El salto es una altura (z) independiente que sólo desplaza el dibujo hacia arriba.
 */
export const LAYOUT = {
  facadeBaseY: 128,
  sidewalkTop: 128,
  sidewalkBottom: 214,
  /** Límite de los pies hacia el fondo de la vereda. */
  walkMinY: 140,
  /** Límite de los pies hacia el cordón. */
  walkMaxY: 208,
  curbTop: 214,
  curbHeight: 6,
  streetTop: 220,
  /** Carril de los peatones decorativos (detrás de la zona jugable). */
  npcLaneY: 135,
  /** Línea donde se plantan árboles, faroles y carteles (junto al cordón). */
  propFrontY: 209,
  /** Tamaño de cada baldosa en perspectiva. */
  tileW: 16,
  tileH: 8,
} as const;

/** Capas de dibujo. Las entidades usan su Y de suelo como profundidad (≈128..270). */
export const DEPTH = {
  sky: -1000,
  clouds: -990,
  skyline: -980,
  facades: -900,
  facadeDecor: -890,
  ground: -800,
  groundOverlay: -790,
  groundDecal: -700,
  shadow: -600,
  foreground: 900,
  effects: 1000,
  floatingText: 1100,
  overlay: 2000,
} as const;
