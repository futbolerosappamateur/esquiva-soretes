import Phaser from 'phaser';
import type { BackdropDef } from '../../data/backdrops';
import { groundPlan } from './backdropMath';

/**
 * Imágenes de un fondo por capas. No se cargan al arrancar el juego (pesan
 * varios MB): las pide la escena que las usa, en su preload.
 */
export type BackdropImage = 'sky' | 'city' | 'rearTrees' | 'facades' | 'ground' | 'tree';
const IMAGES: readonly BackdropImage[] = ['sky', 'city', 'rearTrees', 'facades', 'ground', 'tree'];

export function backdropKey(def: BackdropDef, name: string): string {
  return `fondo-${def.id}-${name}`;
}

/** Pone a cargar las imágenes del fondo que todavía no están. */
export function queueBackdrop(scene: Phaser.Scene, def: BackdropDef): void {
  for (const name of IMAGES) {
    const key = backdropKey(def, name);
    if (!scene.textures.exists(key)) scene.load.image(key, def.dir + def.pack.layers[name].file);
  }
}

/** ¿Se cargaron todas? (si falta alguna, la escena sigue con los gráficos de siempre). */
export function backdropLoaded(textures: Phaser.Textures.TextureManager, def: BackdropDef): boolean {
  return IMAGES.every((name) => textures.exists(backdropKey(def, name)));
}

/** Filtro suave (son ilustraciones, no pixel art) y los dos cuadros del árbol: la copa y el tronco. */
export function prepareBackdrop(textures: Phaser.Textures.TextureManager, def: BackdropDef): void {
  for (const name of IMAGES) textures.get(backdropKey(def, name)).setFilter(Phaser.Textures.FilterMode.LINEAR);
  const tree = textures.get(backdropKey(def, 'tree'));
  const t = def.pack.layers.tree;
  if (!tree.has('canopy')) tree.add('canopy', 0, 0, 0, t.width, t.canopyBottom);
  if (!tree.has('trunk')) tree.add('trunk', 0, 0, t.canopyBottom, t.width, t.height - t.canopyBottom);
}

/** Últimos suelos armados (uno por escala): se guardan unos pocos para cambiar de escala sin rearmarlos. */
const groundCache: string[] = [];
const GROUND_CACHE_SIZE = 3;

/**
 * Columnas de más a la derecha del suelo armado, iguales a las primeras: cada
 * copia se mete un poquito debajo de la siguiente. Phaser redondea a píxeles
 * sólo la esquina de cada imagen (el ancho queda con decimales), así que dos
 * copias justas pueden dejar una rayita de 1 píxel entre ellas.
 */
export const GROUND_PAD = 8;

/**
 * Suelo del juego armado con la tira del dibujo para una escala (ver
 * groundPlan): un lienzo del ancho repetible de la tira (más GROUND_PAD) y
 * del alto de vereda + cordón + calle. Se arma una vez por escala.
 */
export function groundTextureFor(textures: Phaser.Textures.TextureManager, def: BackdropDef, scale: number, inUse: readonly string[] = []): string {
  const g = def.pack.layers.ground;
  if (g.pxPerUnit) return ownGroundTexture(textures, def);
  const key = backdropKey(def, `suelo@${scale.toFixed(4)}`);
  if (textures.exists(key)) return key;
  const plan = groundPlan(def.pack, scale);
  const src = textures.get(backdropKey(def, 'ground')).getSourceImage() as CanvasImageSource;
  const canvas = document.createElement('canvas');
  const W = plan.width;
  canvas.width = W + GROUND_PAD;
  canvas.height = plan.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return backdropKey(def, 'ground');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  for (const b of plan.bands) {
    // Corrida `offsetX` con la vuelta (lo que sale por la izquierda entra por la derecha): sigue siendo repetible.
    ctx.drawImage(src, 0, b.srcY, W, b.srcH, -b.offsetX, b.dstY, W, b.dstH);
    if (b.offsetX > 0) ctx.drawImage(src, 0, b.srcY, W, b.srcH, W - b.offsetX, b.dstY, W, b.dstH);
  }
  // Juntas finitas entre las filas agregadas (más oscuras arriba, con un brillo debajo).
  for (const b of plan.bands) {
    if (!b.joint) continue;
    ctx.fillStyle = 'rgba(70, 38, 20, 0.32)';
    ctx.fillRect(0, b.dstY, W, 1.4);
    ctx.fillStyle = 'rgba(255, 228, 190, 0.14)';
    ctx.fillRect(0, b.dstY + 1.4, W, 1);
  }
  ctx.drawImage(canvas, 0, 0, GROUND_PAD, plan.height, W, 0, GROUND_PAD, plan.height);
  const tex = textures.addCanvas(key, canvas);
  tex?.setFilter(Phaser.Textures.FilterMode.LINEAR);
  groundCache.push(key);
  // Los que sobran (y nadie usa) se liberan.
  while (groundCache.length > GROUND_CACHE_SIZE) {
    const old = groundCache.find((k) => k !== key && !inUse.includes(k));
    if (!old) break;
    groundCache.splice(groundCache.indexOf(old), 1);
    if (textures.exists(old)) textures.remove(old);
  }
  return key;
}

/**
 * Suelo propio del paquete (ya en unidades del juego): la imagen tal cual, con
 * las GROUND_PAD columnas de más a la derecha. Sirve para cualquier escala de
 * las fachadas, así que se arma una sola vez.
 */
function ownGroundTexture(textures: Phaser.Textures.TextureManager, def: BackdropDef): string {
  const key = backdropKey(def, 'suelo@propio');
  if (textures.exists(key)) return key;
  const g = def.pack.layers.ground;
  const src = textures.get(backdropKey(def, 'ground')).getSourceImage() as CanvasImageSource;
  const canvas = document.createElement('canvas');
  canvas.width = g.period + GROUND_PAD;
  canvas.height = g.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return backdropKey(def, 'ground');
  ctx.drawImage(src, 0, 0, g.period, g.height, 0, 0, g.period, g.height);
  ctx.drawImage(src, 0, 0, GROUND_PAD, g.height, g.period, 0, GROUND_PAD, g.height);
  textures.addCanvas(key, canvas)?.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return key;
}
