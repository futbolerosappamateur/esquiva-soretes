import Phaser from 'phaser';
import { atlasData } from './atlasData';
import { ASSET_MANIFEST, MANIFEST_PREFIX, type ArtGroup, type AssetEntry } from './manifest';
import { versioned } from './versions';

/**
 * Carga de los gráficos definitivos declarados en el manifiesto, por grupos. Se
 * bajan con una clave temporal (queueArt, en el preload de la escena) y al
 * empezar reemplazan al provisional con la clave real (applyArt, en el create):
 * así el juego no nota la diferencia.
 *
 * Al reemplazarlo, el provisional se borra: no puede estar puesto en nada que se
 * esté viendo. Por eso cada escena trae lo suyo antes de dibujar.
 */

/** Todo lo que baja Phaser se pide con su versión (assets/versions.ts). Va antes de crear el juego. */
export function installVersions(): void {
  const { load } = Phaser.Loader.File.prototype;
  Phaser.Loader.File.prototype.load = function (this: Phaser.Loader.File) {
    if (typeof this.url === 'string') this.url = versioned(this.url);
    load.call(this);
  };
}

/** Las claves que ya tienen su dibujo definitivo. */
const applied = new Set<string>();
/** Quiénes esperan algún grupo (whenArt). */
const waiting: { groups: readonly ArtGroup[]; run: () => void }[] = [];

const missing = (groups: readonly ArtGroup[]): AssetEntry[] => ASSET_MANIFEST.filter((e) => groups.includes(e.group) && !applied.has(e.key));

/** Pone a bajar los dibujos de esos grupos que todavía no están. Devuelve cuántos faltaban. */
export function queueArt(scene: Phaser.Scene, ...groups: ArtGroup[]): number {
  const { load, textures } = scene;
  let n = 0;
  for (const e of missing(groups)) {
    const key = MANIFEST_PREFIX + e.key;
    if (textures.exists(key)) continue;
    if (e.kind === 'image') load.image(key, e.url);
    else if (e.kind === 'spritesheet') load.spritesheet(key, e.url, { frameWidth: e.frameWidth, frameHeight: e.frameHeight });
    else load.atlas(key, e.url, atlasData(e.atlasUrl));
    n++;
  }
  return n;
}

/** Los dibujos que llegaron de esos grupos reemplazan a los provisionales. */
export function applyArt({ textures, anims }: Phaser.Scene, ...groups: ArtGroup[]): void {
  for (const e of missing(groups)) {
    const tmp = MANIFEST_PREFIX + e.key;
    if (!textures.exists(tmp)) continue; // el archivo no se pudo cargar: queda el provisional
    if (textures.exists(e.key)) textures.remove(e.key);
    textures.renameTexture(tmp, e.key);
    nameFrames(textures, e);
    // Quien está parado pide el cuadro 'idle', como en los provisionales: en los de plastilina se llama 'quieto'.
    const { frames } = textures.get(e.key) as { frames: Record<string, Phaser.Textures.Frame> };
    if (frames.quieto && !frames.idle) frames.idle = frames.quieto;
    applySmoothFilter(textures.get(e.key));
    if (e.smooth) textures.get(e.key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    if (e.displayScale) {
      // Dibujo en alta resolución: fitToTexture lo muestra a su tamaño en el juego.
      const tex = textures.get(e.key);
      const data = (tex.customData ?? {}) as { meta?: Record<string, unknown> };
      tex.customData = { ...data, meta: { ...data.meta, displayScale: e.displayScale, smooth: e.smooth === true || data.meta?.smooth === true } };
    }
    for (const a of e.anims ?? []) {
      if (anims.exists(a.key)) anims.remove(a.key);
      anims.create({ key: a.key, frames: a.frames.map((frame) => ({ key: e.key, frame })), frameRate: a.frameRate, repeat: a.repeat ?? -1 });
    }
    applied.add(e.key);
  }
  for (const w of waiting.splice(0)) whenArt(w.groups, w.run);
}

/**
 * Trae y pone dibujos con la escena ya andando, y avisa cuando están (o cuando
 * no se pudo). Sólo para grupos que no se estén viendo en su versión provisional.
 */
export function bringArt(scene: Phaser.Scene, groups: ArtGroup[], done?: () => void): void {
  const { load, events } = scene;
  const finish = () => {
    applyArt(scene, ...groups);
    done?.();
  };
  if (queueArt(scene, ...groups) === 0) return finish();
  // De a uno: pasar cada dibujo a la placa de video lleva su tiempo, y todos juntos trabarían la animación.
  const together = load.maxParallelDownloads;
  load.maxParallelDownloads = 1;
  const restore = () => {
    load.maxParallelDownloads = together;
    events.off(Phaser.Scenes.Events.SHUTDOWN, restore);
  };
  events.once(Phaser.Scenes.Events.SHUTDOWN, restore);
  load.once(Phaser.Loader.Events.COMPLETE, () => {
    restore();
    finish();
  });
  if (!load.isLoading()) load.start();
}

/** ¿Ya están puestos todos los dibujos de esos grupos? */
export const artReady = (...groups: readonly ArtGroup[]): boolean => missing(groups).length === 0;

/** Avisa cuando están puestos todos los dibujos de esos grupos (enseguida, si ya lo están). */
export function whenArt(groups: readonly ArtGroup[], run: () => void): void {
  if (artReady(...groups)) run();
  else waiting.push({ groups, run });
}

/** Los dibujos de esos grupos que todavía no se usaron, para adelantarlos (assets/prefetch.ts). */
export const artFiles = (...groups: ArtGroup[]): string[] => missing(groups).map((e) => e.url);

/**
 * Dibujos con sombreado suave (personajes definitivos, atlas con meta.smooth):
 * se filtran suave en vez de por píxeles, para que se vean prolijos al
 * achicarlos (dibujo sin placa de video) o agrandarlos (vista previa grande).
 */
export function applySmoothFilter(tex: Phaser.Textures.Texture): void {
  const meta = (tex.customData as { meta?: { smooth?: unknown } } | undefined)?.meta;
  if (meta?.smooth === true) tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
}

function nameFrames(textures: Phaser.Textures.TextureManager, e: AssetEntry): void {
  if (e.kind !== 'spritesheet' || !e.frames) return;
  const tex = textures.get(e.key);
  e.frames.forEach((name, i) => {
    const f = tex.get(i);
    if (f) tex.add(name, 0, f.cutX, f.cutY, f.cutWidth, f.cutHeight);
  });
}
