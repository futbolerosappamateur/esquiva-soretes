/**
 * Claves de texturas y frames. Mantenerlas centralizadas permite reemplazar
 * los gráficos provisionales por sprites definitivos sin tocar la lógica:
 * basta con cargar imágenes con estas mismas claves y nombres de frame.
 */
export const TEX = {
  /** Hoja del protagonista según cuántas zapatillas están sucias (0, 1 o 2). */
  player: (dirt: number) => `player-${dirt}`,
  playerHead: 'player-head',

  poops: 'poops',
  looseTile: 'loose-tile',
  leafPile: 'leaf-pile',
  leafCover: 'leaf-cover',

  sky: 'sky',
  clouds: 'clouds',
  skyline: 'skyline',
  /** Cielo de plastilina de cada ambiente (scripts/cielo): va atrás de las nubes, la luna y la ciudad. */
  claySky: (kind: string) => `cielo-${kind}`,
  /** Nubes, luna, sol y estrellas de plastilina, sueltas (atlas). */
  claySkyThings: 'cielo-cosas',
  /** Ciudad lejana de plastilina, de día y de noche: se repite a lo ancho. */
  clayCity: 'cielo-ciudad',
  clayCityNight: 'cielo-ciudad-noche',
  /** Parada, bolsas, kiosco y carteles de esquina de plastilina (scripts/objetos): ver CLAY_PROPS. */
  clayProps: 'objetos-calle',
  /** Marcos de las carteleras y avisos de la casa de cada formato (scripts/carteleras). */
  adFrames: 'carteleras-marcos',
  ads: (format: string) => `carteleras-avisos-${format}`,
  /** Autos y colectivos de plastilina de las calles que cruzan (cuadros `<id>-front` y `<id>-rear`). */
  clayCross: 'objetos-cruces',
  sidewalk: 'sidewalk',
  wallShadow: 'wall-shadow',
  curb: 'curb',
  street: 'street',
  crossStreet: 'cross-street',
  decals: 'decals',
  /** Vereda con cordón y calle de plastilina, si se cargaron (ver world/ground/). */
  claySidewalk: 'suelo-vereda',
  clayStreet: 'suelo-calle',
  /** Soretes de plastilina ya pisados (cuadros CLAY_SQUASHES), si se cargaron. */
  claySquash: 'suelo-pisados',
  /** Charcos, gotas, salpicaduras y paraguas (scripts/lluvia): sólo en los niveles con lluvia. */
  rain: 'lluvia-cosas',
  /** Árboles pelados, hielo, bufandas, vaho y copos (scripts/invierno): sólo en los niveles de invierno. */
  winter: 'invierno-cosas',
  /** Sombra redonda y suave de los que están parados en la vereda (ver graphics/shadow.ts). */
  softShadow: 'fx-soft-shadow',

  facade: (id: string) => `facade-${id}`,

  props: 'props',
  tree: (n: number) => `tree-${n}`,
  lamp: 'lamp',
  newsKiosk: 'news-kiosk',
  cornerSign: (street: string) => `corner-sign-${street}`,

  pigeon: 'pigeon',
  /** Los dibujos de los niveles especiales y el teléfono. */
  especiales: 'especiales',
  npcWalker: 'npc-walker',
  npcDog: (n: number) => `npc-dog-${n}`,
  npcLady: 'npc-lady',
  npcTourist: 'npc-tourist',

  fx: 'fx',
  stink: 'fx-stink',
  fly: 'fx-fly',
  plaf: 'fx-plaf',

  ui: 'ui',
  logo: 'logo',
  /** Logo definitivo de la portada, por capas (atlas), si se cargó: ver assets/manifest.ts y ui/clayLogo.ts. */
  logoArt: 'logo-capas',
  mascot: 'mascot',
  /** Flechita que marca la opción elegida en los menús. */
  cursor: 'menu-cursor',
  /** Íconos de los menús dibujados con detalle (ver addIcon). */
  iconsHd: 'icons-hd',
  /** Íconos y zapatillas del marcador de plastilina (scripts/objetos), con los mismos nombres de cuadro. */
  clayIcons: 'iconos-plastilina',
  /** Botones de la pantalla táctil de plastilina, con los nombres de UI_FRAMES. */
  clayControls: 'controles-plastilina',

  // --- v0.2 ---------------------------------------------------------------
  /** Calzada transversal de los cruces (con senda peatonal). */
  crossingRoad: 'crossing-road',
  signals: 'signals',
  hudSignal: 'hud-signal',
  glow: 'fx-glow',
  /** Íconos de interfaz (monedas, estrellas, candados, etc.). */
  icons: 'icons',
  coin: 'coin',
  litter: 'litter',
  /** Variantes de ambientación. */
  skyNight: 'sky-night',
  skyDusk: 'sky-dusk',
  skyOvercast: 'sky-overcast',
  skylineNight: 'skyline-night',
  treeAutumn: (n: number) => `tree-autumn-${n}`,
  treeBare: (n: number) => `tree-bare-${n}`,
  facadeNight: (id: string) => `facade-night-${id}`,
  lampLit: 'lamp-lit',
  /** NPC con comportamientos (portero, señora regando...). */
  npc: (id: string) => `npc-${id}`,
  /** Vista previa de cada personaje para la pantalla de selección. */
  characterPreview: (id: string) => `character-preview-${id}`,
  mapBase: 'world-map',
  mapToken: 'map-token',
} as const;

/** Frames de la hoja de íconos de interfaz. */
export const ICON_FRAMES = {
  coin: 'coin',
  star: 'star',
  starEmpty: 'star-empty',
  starSmall: 'star-small',
  starSmallEmpty: 'star-small-empty',
  lock: 'lock',
  check: 'check',
  badge: 'badge',
  /** La medalla al doble, para mostrarla en grande (sólo de plastilina). */
  badgeBig: 'badge-big',
  trash: 'trash',
  arrowDown: 'arrow-down',
  sneakerFlat: 'sneaker-flat',
  sun: 'sun',
  moon: 'moon',
  leaf: 'leaf',
  rain: 'rain',
  snow: 'snow',
  plus: 'plus',
  minus: 'minus',
  back: 'back',
  flag: 'flag',
  paw: 'paw',
  puddle: 'puddle',
  clock: 'clock',
  trophy: 'trophy',
  abDash: 'ab-dash',
  abDoubleJump: 'ab-double-jump',
  abTurbo: 'ab-turbo',
  abSprint: 'ab-sprint',
  abBroom: 'ab-broom',
  abHose: 'ab-hose',
  abSniff: 'ab-sniff',
  abWhistle: 'ab-whistle',
  /** Objetos de la tienda (data/shop.ts). */
  itemBroche: 'item-broche',
  itemEspinaca: 'item-espinaca',
  itemBotas: 'item-botas',
  itemAlfajor: 'item-alfajor',
} as const;

/** Nombres de frames dentro de la hoja de soretes. */
export const POOP_FRAMES = {
  pile: 'pile',
  log: 'log',
  nuggets: 'nuggets',
  squash: 'squash',
  giant: 'giant',
  giantSquash: 'giant-squash',
  camo: 'camo',
} as const;

/** Frames de la hoja de efectos. */
export const FX_FRAMES = {
  dust: 'dust',
  dustSmall: 'dust-small',
  drop: 'drop',
  chunk: 'chunk',
  spark: 'spark',
  confetti: 'confetti',
  exclaim: 'exclaim',
  leaf: 'leaf',
} as const;

/** Frames de la hoja de interfaz. */
export const UI_FRAMES = {
  sneakerClean: 'sneaker-clean',
  sneakerDirty: 'sneaker-dirty',
  joyBase: 'joy-base',
  joyKnob: 'joy-knob',
  jump: 'jump',
  jumpDown: 'jump-down',
  pause: 'pause',
  flag: 'flag',
  fullscreen: 'fullscreen',
} as const;

/** Frames de la hoja de props de vereda. */
export const PROP_FRAMES = {
  bin: 'bin',
  busStop: 'bus-stop',
  cafeTable: 'cafe-table',
  treePit: 'tree-pit',
  rootTiles: 'root-tiles',
  bags: 'bags',
} as const;

/** Calcomanías decorativas del piso. */
export const DECAL_FRAMES = ['crack1', 'crack2', 'stain1', 'stain2', 'gum', 'cover', 'patch', 'paper', 'butt'] as const;

/** Lo que sólo está en los detalles de plastilina: la línea de frenado de las esquinas y una hoja casi blanca, para teñir. */
export const STOP_LINE_FRAME = 'freno';
export const PETAL_FRAME = 'petal';

/** Marcas extra de la vereda rota (aparte de DECAL_FRAMES, para no cambiar los niveles existentes). */
export const BROKEN_DECAL_FRAMES = ['hole', 'bigCrack', 'rubble', 'crack1', 'crack2', 'patch'] as const;

/** Razas de los perros del paseador. */
export type DogKind = 'small' | 'medium' | 'big' | 'sausage';
export const DOG_KINDS: DogKind[] = ['small', 'medium', 'big', 'sausage'];

/** Animaciones de la gente y de los perros del barrio (`look`, el nombre de su textura: npc-<look>). */
export const NPC_ANIM = {
  walk: (look: string) => `npc-${look}-walk`,
  idle: (look: string) => `npc-${look}-idle`,
  sweep: (look: string) => `npc-${look}-sweep`,
  wave: (look: string) => `npc-${look}-wave`,
  water: (look: string) => `npc-${look}-water`,
  dog: (n: number) => `npc-dog-${n}-walk`,
  /** Parado, moviendo la cola (sólo los de plastilina). */
  dogWag: (n: number) => `npc-dog-${n}-wag`,
} as const;

/** El giro de la moneda: lo usan igual el dibujo provisional y el de plastilina, que lo reemplaza. */
export const COIN_SPIN = { key: 'coin-spin', frames: ['c0', 'c1', 'c2', 'c3'], frameRate: 8 };
/** El olor que ondula y el aleteo de las moscas, igual que la moneda: con el dibujo que haya. */
export const STINK_WAVE = { key: 'fx-stink', frames: ['stink0', 'stink1', 'stink2'], frameRate: 8 };
export const FLY_BUZZ = { key: 'fx-fly', frames: ['fly0', 'fly1'], frameRate: 20 };

/** Los dibujos de TEX.clayProps (scripts/objetos/generar-objetos.mjs, atlas "calle"). */
export const CLAY_PROPS = {
  busStop: 'parada',
  bags: 'bolsas',
  kiosk: 'kiosco',
  /** Cartel de esquina: el poste y la chapa vacía, en varios anchos (unidades). */
  pole: 'poste-chapa',
  plate: (width: number) => `chapa-${width}`,
  plateWidths: [30, 38, 46, 54, 62, 70, 78, 86, 94, 102, 110],
};
