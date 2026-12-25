/**
 * Manifiesto de gráficos definitivos.
 *
 * Hoy está vacío: todos los gráficos son provisionales y se generan por
 * código. Cuando lleguen las ilustraciones, alcanza con agregar entradas acá
 * (con la MISMA clave de textura y los mismos nombres de frame que usa el
 * juego, ver graphics/keys.ts) y copiar los archivos a /public/assets.
 * BootScene los carga y reemplaza al gráfico provisional; la lógica no cambia.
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

interface BaseEntry {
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
  const image = (key: string, name: string): AssetEntry => ({ kind: 'image', key, url: url(name), smooth: true, displayScale: 1 / scale });
  // La escala de los atlas viene en su .json.
  const atlas = (key: string, name: string): AssetEntry => ({ kind: 'atlas', key, url: url(name), atlasUrl: url(name, 'json'), smooth: true });
  return [
    image(TEX.claySidewalk, 'vereda'),
    image(TEX.clayStreet, 'calle'),
    image(TEX.crossingRoad, 'cruce'),
    image(TEX.crossStreet, 'final'),
    atlas(TEX.decals, 'detalles'),
    atlas(TEX.looseTile, 'floja'),
    atlas(TEX.leafPile, 'hojas'),
    image(TEX.leafCover, 'hojas-tapa'),
    atlas(TEX.claySquash, 'pisados'),
  ];
};

/**
 * Cielo y ciudad lejana de plastilina (scripts/cielo/generar-cielo.mjs → npm run
 * cielo). Los cielos son manchas suaves: van en una sola versión, a 2 píxeles por unidad.
 */
const skyArt = (): AssetEntry[] => {
  const scale = detectArtScale([4, 6]);
  const sky = (kind: SkyKind, name: string): AssetEntry => ({ kind: 'image', key: TEX.claySky(kind), url: `assets/cielo/${name}.webp`, smooth: true, displayScale: 1 / 2 });
  const city = (key: string, name: string): AssetEntry => ({ kind: 'image', key, url: `assets/cielo/${name}@${scale}.webp`, smooth: true, displayScale: 1 / scale });
  return [
    sky('day', 'dia'),
    sky('dusk', 'atardecer'),
    sky('night', 'noche'),
    sky('overcast', 'nublado'),
    city(TEX.clayCity, 'ciudad'),
    city(TEX.clayCityNight, 'ciudad-noche'),
    { kind: 'atlas', key: TEX.claySkyThings, url: `assets/cielo/cosas@${scale}.webp`, atlasUrl: `assets/cielo/cosas@${scale}.json`, smooth: true },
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
  const atlas = (key: string, name: string): AssetEntry => ({ kind: 'atlas', key, url: `assets/objetos/${name}@${scale}.webp`, atlasUrl: `assets/objetos/${name}@${scale}.json`, smooth: true });
  return [
    atlas(TEX.clayIcons, 'iconos'),
    atlas(TEX.clayControls, 'controles'),
    atlas(TEX.fx, 'efectos'),
    { ...atlas(TEX.stink, 'olor'), anims: [STINK_WAVE] },
    { ...atlas(TEX.fly, 'moscas'), anims: [FLY_BUZZ] },
    { kind: 'image', key: TEX.plaf, url: `assets/objetos/plaf@${scale}.webp`, smooth: true, displayScale: 1 / scale },
    { ...atlas(TEX.coin, 'monedas'), anims: [COIN_SPIN] },
    atlas(TEX.litter, 'basura'),
    atlas(TEX.clayProps, 'calle'),
    atlas(TEX.signals, 'semaforos'),
    atlas(TEX.hudSignal, 'peatonal'),
    atlas(TEX.clayCross, 'cruces'),
  ];
};

/** Carteleras de plastilina (npm run carteleras): los marcos y los avisos de la casa. Sin esto, no hay carteleras. */
const billboardArt = (): AssetEntry[] => {
  const scale = detectArtScale([4, 6]);
  const atlas = (key: string, name: string): AssetEntry => ({ kind: 'atlas', key, url: `assets/carteleras/${name}@${scale}.webp`, atlasUrl: `assets/carteleras/${name}@${scale}.json`, smooth: true });
  return [atlas(TEX.adFrames, 'marcos'), atlas(TEX.ads('2x1'), 'avisos-2x1'), atlas(TEX.ads('2x3'), 'avisos-2x3')];
};

/**
 * La gente del barrio y los perros que pasean, de plastilina (scripts/gente → npm run gente).
 * Sus animaciones reemplazan a las provisionales; el apoyo de los pies viene en cada .json.
 */
const peopleArt = (): AssetEntry[] => {
  const scale = detectArtScale([4, 6]);
  return PEOPLE_ATLASES.map(({ key, file, anims }) => ({ kind: 'atlas', key, url: `assets/gente/${file}@${scale}.webp`, atlasUrl: `assets/gente/${file}@${scale}.json`, smooth: true, anims }));
};

export const ASSET_MANIFEST: AssetEntry[] = [
  // Logo de la portada, de plastilina y por capas (art/source/marca/logo-principal.png →
  // npm run logo): la placa, el sorete, sus chispas y la luz del farol, que anima ui/clayLogo.ts.
  // La escala (104 u de alto en el menú) y el filtro suave vienen en el .json del atlas.
  {
    kind: 'atlas',
    key: 'logo-capas',
    url: 'assets/ui/logo-capas.webp',
    atlasUrl: 'assets/ui/logo-capas.json',
    smooth: true,
  },
  // Los personajes, para elegirlos.
  ...PORTRAIT_LOOKS.map(characterPortrait),
  ...groundArt(),
  ...skyArt(),
  ...objectArt(),
  ...billboardArt(),
  ...peopleArt(),
  // Ejemplos (descomentar cuando existan los archivos):
  // { kind: 'image', key: 'facade-casa-rosa', url: 'assets/facades/casa-rosa.png', origin: { x: 0, y: 1 } },
  // { kind: 'spritesheet', key: 'poops', url: 'assets/poops.png', frameWidth: 32, frameHeight: 32, frames: ['pile', 'log', 'nuggets', 'squash', 'giant', 'giant-squash', 'camo'] },
];

/** Prefijo temporal con el que se cargan los archivos antes de reemplazar al provisional. */
export const MANIFEST_PREFIX = 'manifest:';

const origins = new Map<string, Origin>(ASSET_MANIFEST.filter((e) => e.origin).map((e) => [e.key, e.origin!]));

/** Origen declarado para una textura (o el que use el gráfico provisional). */
export function originFor(key: string, fallback: Origin): Origin {
  return origins.get(key) ?? fallback;
}
