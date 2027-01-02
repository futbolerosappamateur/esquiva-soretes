/**
 * Manifiesto de gráficos definitivos.
 *
 * Cada entrada reemplaza a un gráfico provisional (los que genera el código, ver
 * graphics/textures): lleva la MISMA clave de textura y los mismos nombres de
 * frame que usa el juego (graphics/keys.ts) y su archivo está en /public/assets.
 * La lógica no cambia, y si un archivo falta queda el provisional.
 *
 * `group` dice cuándo hace falta. Al abrir el juego se baja sólo lo del menú; el
 * resto se va trayendo mientras se lo mira (assets/prefetch.ts) y cada escena
 * pide lo suyo en su preload (queueArt y applyArt, en assets/AssetLoader.ts).
 *
 * Formatos admitidos (PNG con fondo transparente):
 *  - image:       una imagen suelta (fachadas, autos, etc.).
 *  - spritesheet: grilla de cuadros iguales; `frames` les pone nombre en orden
 *                 ('idle0', 'idle1', 'walk0'...) para que coincidan con el juego.
 *  - atlas:       atlas de TexturePacker/Aseprite (JSON hash) con frames con nombre.
 *
 * `origin` es el punto de apoyo del sprite (fracción del cuadro): para los
 * personajes es el punto entre los pies, así todos se paran en el mismo lugar.
 *
 * Personajes: acá van sólo sus retratos (`char-<look>-portrait`, la ilustración
 * grande para elegirlos). Las hojas animadas pesan más y se baja sólo la del
 * elegido: ver data/playerArt.ts y graphics/characterTextures.ts.
 */
import type { SkyKind } from '../data/environments';
import { PEOPLE_ATLASES } from '../data/people';
import { PORTRAIT_LOOKS, portraitKey } from '../data/playerArt';
import { COIN_SPIN, FLY_BUZZ, STINK_WAVE, TEX } from '../graphics/keys';
import { detectArtScale } from '../graphics/renderScaleDetect';

export interface Origin {
  x: number;
  y: number;
}

export interface AnimDef {
  key: string;
  frames: string[];
  frameRate: number;
  repeat?: number;
}

/**
 * Cuándo hace falta cada dibujo:
 *  - 'menu':      se ve en el menú (o en lo que se abre encima). Es lo único que
 *                 se espera para abrir el juego: acá, cada archivo de más es demora.
 *  - 'portraits': los retratos, para elegir personaje.
 *  - 'people':    los vecinos y los perros (en el menú salen a pasear cuando llegan).
 *  - 'level':     lo que sólo se ve jugando.
 *  - 'especiales': cómo se presentan los niveles especiales (el mapa, el barrio y la llamada).
 *  - 'lluvia':    los charcos, las gotas y los paraguas: sólo los niveles con lluvia.
 *  - 'invierno':  los árboles pelados, el hielo y las bufandas: sólo los niveles de invierno.
 *  - 'people-…':  los vecinos que sólo andan por ese barrio (ver localPeople).
 */
export const ART_GROUPS = ['menu', 'portraits', 'people', 'level', 'especiales', 'lluvia', 'invierno', 'people-la-boca', 'people-palermo', 'people-villa-lugano', 'people-belgrano', 'people-san-nicolas', 'people-recoleta', 'people-mataderos', 'people-puerto-madero', 'people-retiro', 'people-balvanera', 'people-san-cristobal', 'people-constitucion', 'people-barracas', 'people-parque-patricios', 'people-nueva-pompeya', 'people-boedo', 'people-parque-chacabuco', 'people-caballito', 'people-almagro', 'people-villa-crespo', 'people-colegiales', 'people-nunez', 'people-saavedra', 'people-coghlan', 'people-villa-urquiza', 'people-villa-pueyrredon', 'people-agronomia', 'people-parque-chas', 'people-villa-ortuzar', 'people-chacarita', 'people-la-paternal', 'people-villa-gral-mitre', 'people-villa-santa-rita', 'people-villa-del-parque', 'people-villa-devoto', 'people-monte-castro', 'people-villa-real', 'people-liniers', 'people-parque-avellaneda', 'people-villa-riachuelo', 'people-villa-soldati', 'people-flores', 'people-floresta', 'people-velez-sarsfield', 'people-villa-luro'] as const;
export type ArtGroup = (typeof ART_GROUPS)[number];

/** El grupo de los vecinos propios de un barrio (ninguno, si no tiene). */
export const localPeople = (barrioId: string): ArtGroup[] => ART_GROUPS.filter((g) => g === `people-${barrioId}`);

interface BaseEntry {
  group: ArtGroup;
  key: string;
  url: string;
  origin?: Origin;
  /** Dibujo con sombreado suave (ilustración): se filtra suave en vez de por píxeles. */
  smooth?: boolean;
  /**
   * Dibujo en alta resolución: cuántas unidades del juego ocupa cada píxel de
   * la imagen (por ejemplo, 0,25 para un dibujo hecho a 4 píxeles por unidad).
   * Quien lo muestre usa fitToTexture (ver graphics/renderScale.ts).
   */
  displayScale?: number;
  /** Animaciones extra (o reemplazos) definidas sobre esta textura. */
  anims?: AnimDef[];
}

export type AssetEntry =
  | (BaseEntry & { kind: 'image' })
  | (BaseEntry & { kind: 'spritesheet'; frameWidth: number; frameHeight: number; frames?: string[] })
  | (BaseEntry & { kind: 'atlas'; atlasUrl: string });

/** Retrato de un personaje (ilustración grande, en una sola versión): apoyado en el borde de abajo. */
const characterPortrait = (look: string): AssetEntry => ({
  kind: 'image',
  group: 'portraits',
  key: portraitKey(look),
  url: `assets/characters/${look}-portrait.webp`,
  origin: { x: 0.5, y: 1 },
  smooth: true,
});

/**
 * Piso de plastilina (scripts/suelo/generar-suelo.mjs → npm run suelo): vereda
 * con cordón, calle, las dos esquinas, los detalles del piso, la baldosa floja,
 * las hojas secas y los soretes pisados.
 */
const groundArt = (): AssetEntry[] => {
  const scale = detectArtScale([4, 6]);
  const url = (name: string, ext = 'webp') => `assets/suelo/${name}@${scale}.${ext}`;
  const image = (group: ArtGroup, key: string, name: string): AssetEntry => ({ kind: 'image', group, key, url: url(name), smooth: true, displayScale: 1 / scale });
  // La escala de los atlas viene en su .json.
  const atlas = (group: ArtGroup, key: string, name: string): AssetEntry => ({ kind: 'atlas', group, key, url: url(name), atlasUrl: url(name, 'json'), smooth: true });
  return [
    image('menu', TEX.claySidewalk, 'vereda'),
    image('menu', TEX.clayStreet, 'calle'),
    atlas('menu', TEX.decals, 'detalles'),
    atlas('menu', TEX.looseTile, 'floja'),
    atlas('menu', TEX.leafPile, 'hojas'),
    image('menu', TEX.leafCover, 'hojas-tapa'),
    image('level', TEX.crossingRoad, 'cruce'),
    image('level', TEX.crossStreet, 'final'),
    atlas('level', TEX.claySquash, 'pisados'),
  ];
};

/**
 * Cielo y ciudad lejana de plastilina (scripts/cielo/generar-cielo.mjs → npm run
 * cielo). Los cielos son manchas suaves: van en una sola versión, a 2 píxeles por unidad.
 */
const skyArt = (): AssetEntry[] => {
  const scale = detectArtScale([4, 6]);
  const sky = (group: ArtGroup, kind: SkyKind, name: string): AssetEntry => ({ kind: 'image', group, key: TEX.claySky(kind), url: `assets/cielo/${name}.webp`, smooth: true, displayScale: 1 / 2 });
  const city = (group: ArtGroup, key: string, name: string): AssetEntry => ({ kind: 'image', group, key, url: `assets/cielo/${name}@${scale}.webp`, smooth: true, displayScale: 1 / scale });
  return [
    sky('menu', 'day', 'dia'),
    sky('level', 'dusk', 'atardecer'),
    sky('level', 'night', 'noche'),
    sky('level', 'overcast', 'nublado'),
    city('menu', TEX.clayCity, 'ciudad'),
    city('level', TEX.clayCityNight, 'ciudad-noche'),
    { kind: 'atlas', group: 'menu', key: TEX.claySkyThings, url: `assets/cielo/cosas@${scale}.webp`, atlasUrl: `assets/cielo/cosas@${scale}.json`, smooth: true },
  ];
};

/**
 * Objetos simples de plastilina (scripts/objetos/generar-objetos.mjs → npm run
 * objetos): los íconos, los botones de la pantalla táctil, los efectos (polvo,
 * olor, moscas, «¡PLAF!»), las monedas, la basura de la misión, los semáforos y
 * lo que falta de la vereda.
 * La escala de cada atlas viene en su .json.
 */
const objectArt = (): AssetEntry[] => {
  const scale = detectArtScale([4, 6]);
  const atlas = (group: ArtGroup, key: string, name: string): AssetEntry => ({ kind: 'atlas', group, key, url: `assets/objetos/${name}@${scale}.webp`, atlasUrl: `assets/objetos/${name}@${scale}.json`, smooth: true });
  return [
    { ...atlas('especiales', TEX.especiales, ''), url: `assets/especiales/dibujos@${scale}.webp`, atlasUrl: `assets/especiales/dibujos@${scale}.json` } as AssetEntry,
    { ...atlas('lluvia', TEX.rain, ''), url: `assets/lluvia/cosas@${scale}.webp`, atlasUrl: `assets/lluvia/cosas@${scale}.json` } as AssetEntry,
    { ...atlas('invierno', TEX.winter, ''), url: `assets/invierno/cosas@${scale}.webp`, atlasUrl: `assets/invierno/cosas@${scale}.json` } as AssetEntry,
    atlas('menu', TEX.clayIcons, 'iconos'),
    // Con los controles viene el botón de pantalla completa, que está en el menú del celular.
    atlas('menu', TEX.clayControls, 'controles'),
    atlas('menu', TEX.fx, 'efectos'),
    { ...atlas('menu', TEX.stink, 'olor'), anims: [STINK_WAVE] },
    { ...atlas('menu', TEX.fly, 'moscas'), anims: [FLY_BUZZ] },
    atlas('menu', TEX.clayProps, 'calle'),
    { kind: 'image', group: 'level', key: TEX.plaf, url: `assets/objetos/plaf@${scale}.webp`, smooth: true, displayScale: 1 / scale },
    { ...atlas('level', TEX.coin, 'monedas'), anims: [COIN_SPIN] },
    atlas('level', TEX.litter, 'basura'),
    atlas('level', TEX.signals, 'semaforos'),
    atlas('level', TEX.hudSignal, 'peatonal'),
    atlas('level', TEX.clayCross, 'cruces'),
  ];
};

/** Carteleras de plastilina (npm run carteleras): los marcos y los avisos de la casa. Sin esto, no hay carteleras. */
const billboardArt = (): AssetEntry[] => {
  const scale = detectArtScale([4, 6]);
  const atlas = (key: string, name: string): AssetEntry => ({ kind: 'atlas', group: 'level', key, url: `assets/carteleras/${name}@${scale}.webp`, atlasUrl: `assets/carteleras/${name}@${scale}.json`, smooth: true });
  return [atlas(TEX.adFrames, 'marcos'), atlas(TEX.ads('2x1'), 'avisos-2x1'), atlas(TEX.ads('2x3'), 'avisos-2x3')];
};

/**
 * La gente del barrio y los perros que pasean, de plastilina (scripts/gente → npm run gente).
 * Sus animaciones reemplazan a las provisionales; el apoyo de los pies viene en cada .json.
 */
const peopleArt = (): AssetEntry[] => {
  const scale = detectArtScale([4, 6]);
  return PEOPLE_ATLASES.map(({ key, file, barrio, anims }) => ({ kind: 'atlas', group: (barrio && localPeople(barrio)[0]) || 'people', key, url: `assets/gente/${file}@${scale}.webp`, atlasUrl: `assets/gente/${file}@${scale}.json`, smooth: true, anims }));
};

export const ASSET_MANIFEST: AssetEntry[] = [
  // Logo de la portada, de plastilina y por capas (art/source/marca/logo-principal.png →
  // npm run logo): la placa, el sorete, sus chispas y la luz del farol, que anima ui/clayLogo.ts.
  // La escala (104 u de alto en el menú) y el filtro suave vienen en el .json del atlas.
  {
    kind: 'atlas',
    group: 'menu',
    key: 'logo-capas',
    url: 'assets/ui/logo-capas.webp',
    atlasUrl: 'assets/ui/logo-capas.json',
    smooth: true,
  },
  ...PORTRAIT_LOOKS.map(characterPortrait),
  ...skyArt(),
  ...objectArt(),
  ...groundArt(),
  ...billboardArt(),
  ...peopleArt(),
  // Ejemplos (descomentar cuando existan los archivos):
  // { kind: 'image', group: 'level', key: 'facade-casa-rosa', url: 'assets/facades/casa-rosa.png', origin: { x: 0, y: 1 } },
  // { kind: 'spritesheet', group: 'menu', key: 'poops', url: 'assets/poops.png', frameWidth: 32, frameHeight: 32, frames: ['pile', 'log', 'nuggets', 'squash', 'giant', 'giant-squash', 'camo'] },
];

/** Prefijo temporal con el que se cargan los archivos antes de reemplazar al provisional. */
export const MANIFEST_PREFIX = 'manifest:';

const origins = new Map<string, Origin>(ASSET_MANIFEST.filter((e) => e.origin).map((e) => [e.key, e.origin!]));

/** Origen declarado para una textura (o el que use el gráfico provisional). */
export function originFor(key: string, fallback: Origin): Origin {
  return origins.get(key) ?? fallback;
}
