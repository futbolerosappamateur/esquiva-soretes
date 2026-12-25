import Phaser from 'phaser';
import { applySmoothFilter } from '../assets/AssetLoader';
import { getCharacter } from '../data/characters';
import { DIRT_LEVELS, PLAYER_LOOKS, playerSheetFiles, playerSheetKey } from '../data/playerArt';
import { ANIM, createPlayerAnimations } from './animations';
import { getLook } from './characterLooks';
import { TEX } from './keys';
import { buildSheet, PixelCanvas } from './PixelCanvas';
import { displayScaleOf } from './renderScale';
import { detectArtScale } from './renderScaleDetect';
import { generatePlayerTextures, PLAYER_POSES, renderPose } from './textures/playerTextures';

/**
 * Gráficos del personaje elegido: las hojas del jugador ('player-0..2'), su
 * cabecita y sus animaciones.
 *
 * Las hojas de plastilina pesan: se baja sólo la del personaje que se va a
 * usar (queueCharacter, en el preload de cada escena) y al ponérsela se suelta
 * la anterior (applyPlayerCharacter). Si no llegó, o si ese personaje no tiene,
 * lo dibuja el código.
 */
let applied: { look: string; clay: boolean } | null = null;

const lookOf = (characterId: string): string => getCharacter(characterId).lookId;
const sheetsReady = (textures: Phaser.Textures.TextureManager, look: string): boolean => DIRT_LEVELS.every((d) => textures.exists(playerSheetKey(look, d)));

let scale = 0;
const files = (look: string, dirt: number) => playerSheetFiles(look, dirt, (scale ||= detectArtScale([4, 6])));

/** Pone a bajar las hojas de un personaje, si hacen falta. Va en el preload de la escena que lo muestra. */
export function queueCharacter(scene: Phaser.Scene, characterId: string): void {
  const look = lookOf(characterId);
  if (!PLAYER_LOOKS.includes(look) || (applied?.look === look && applied.clay)) return;
  for (const d of DIRT_LEVELS) {
    const key = playerSheetKey(look, d);
    const { image, atlas } = files(look, d);
    if (!scene.textures.exists(key)) scene.load.atlas(key, image, atlas);
  }
}

const fetched = new Set<string>();
/**
 * Adelanta la bajada de un personaje que quizás se elija: queda en la memoria
 * del navegador, sin ocupar la placa de video. Si falla, se baja al jugar.
 */
export function prefetchCharacter(characterId: string): void {
  const look = lookOf(characterId);
  if (!PLAYER_LOOKS.includes(look) || applied?.look === look || fetched.has(look)) return;
  fetched.add(look);
  for (const d of DIRT_LEVELS) {
    for (const url of Object.values(files(look, d))) {
      fetch(url)
        .then((r) => r.arrayBuffer())
        .catch(() => fetched.delete(look));
    }
  }
}

export function applyPlayerCharacter(scene: Phaser.Scene, characterId: string): void {
  const { textures } = scene;
  const look = getLook(lookOf(characterId));
  const ready = sheetsReady(textures, look.id);
  if (applied?.look === look.id && (applied.clay || !ready) && textures.exists(TEX.player(0))) return;
  if (ready) {
    // Las recién bajadas pasan a ser las del jugador: no se copian, y las del anterior se sueltan.
    for (const d of DIRT_LEVELS) {
      if (textures.exists(TEX.player(d))) textures.remove(TEX.player(d));
      textures.renameTexture(playerSheetKey(look.id, d), TEX.player(d));
      applySmoothFilter(textures.get(TEX.player(d)));
    }
    buildHead(textures);
  } else {
    generatePlayerTextures(textures, look);
  }
  createPlayerAnimations(scene.anims, textures);
  applied = { look: look.id, clay: ready };
}

/** Copia un cuadro de una textura cargada a un lienzo (para recortarlo o analizarlo). */
export function frameCanvas(textures: Phaser.Textures.TextureManager, key: string, frame: string): PixelCanvas | null {
  if (!textures.exists(key)) return null;
  const tex = textures.get(key);
  if (!tex.has(frame)) return null;
  const f = tex.get(frame);
  const pc = new PixelCanvas(f.cutWidth, f.cutHeight);
  pc.ctx.drawImage(tex.getSourceImage() as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, f.cutWidth, f.cutHeight);
  return pc;
}

/** Parte de arriba del dibujo que se toma como cabeza (gorra y cara; en los personajes cabezones, casi la mitad). */
const HEAD_FRACTION = 0.47;
/** Lado de la cabecita en unidades del juego. */
const HEAD_UNITS = 18;

/** Cabecita de la barra de progreso (y del mapa), del dibujo que tiene puesto el jugador. */
function buildHead(textures: Phaser.Textures.TextureManager): void {
  const key = TEX.player(0);
  const sheet = textures.get(key);
  // Un dibujo con más detalle da una cabecita con más detalle (que se muestra más chica).
  const unit = displayScaleOf(sheet);
  const size = Math.round(HEAD_UNITS / unit);
  // Los que se modelan traen la cabeza sola; de los otros se recorta del cuadro de reposo.
  const head = sheet.has('head') ? wholeFrame(textures, key, 'head') : cutHead(textures, key, size);
  if (!head) return;
  const tex = head.addTo(textures, TEX.playerHead);
  tex.customData = { meta: { displayScale: unit, smooth: (sheet.customData as { meta?: { smooth?: unknown } }).meta?.smooth === true } };
  applySmoothFilter(tex);
}

/** Un cuadro recortado, otra vez en su lugar dentro del tamaño entero. */
function wholeFrame(textures: Phaser.Textures.TextureManager, key: string, frame: string): PixelCanvas {
  const f = textures.getFrame(key, frame);
  const pc = new PixelCanvas(f.realWidth, f.realHeight);
  pc.ctx.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, f.x, f.y, f.cutWidth, f.cutHeight);
  return pc;
}

/**
 * La cabeza recortada del cuadro de reposo: la busca, la encuadra entera (con
 * visera y todo, sea cual sea la proporción del dibujo) y difumina el corte
 * del cuello.
 */
function cutHead(textures: Phaser.Textures.TextureManager, key: string, size: number): PixelCanvas | null {
  const src = frameCanvas(textures, key, 'idle0');
  if (!src) return null;
  const { width: w, height: h } = src;
  const px = src.ctx.getImageData(0, 0, w, h).data;
  const solid = (x: number, y: number) => px[(y * w + x) * 4 + 3] > 40;
  let top = -1;
  let bottom = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue;
      if (top < 0) top = y;
      bottom = y;
      break;
    }
  }
  if (top < 0) return null;
  // Caja de la cabeza: lo dibujado en la parte de arriba de la figura.
  const headBottom = top + Math.round((bottom - top + 1) * HEAD_FRACTION);
  let x0 = w;
  let x1 = -1;
  for (let y = top; y <= headBottom; y++) {
    for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
    }
  }
  const side = Math.max(x1 - x0 + 1, headBottom - top + 1) * 1.06;
  const sx = (x0 + x1 + 1) / 2 - side / 2;
  const sy = top - side * 0.03;
  const head = new PixelCanvas(size, size);
  const ctx = head.ctx;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src.canvas, sx, sy, side, side, 0, 0, size, size);
  // El corte de abajo (cuello, hombros) se desvanece en vez de quedar recto.
  ctx.globalCompositeOperation = 'destination-in';
  const fade = ctx.createLinearGradient(0, size * 0.76, 0, size);
  fade.addColorStop(0, 'rgba(0, 0, 0, 1)');
  fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over';
  return head;
}

/** Hoja chiquita con algunas poses pixeladas de un personaje, para la pantalla de elegir si su retrato no llegó. */
export function ensureCharacterPreview(scene: Phaser.Scene, characterId: string): string {
  const key = TEX.characterPreview(characterId);
  if (!scene.textures.exists(key)) {
    const look = getLook(lookOf(characterId));
    buildSheet(
      scene.textures,
      key,
      ['idle0', 'idle1', 'blink'].map((name) => ({ name, canvas: renderPose(PLAYER_POSES[name], look) })),
      3,
    );
  }
  const anim = ANIM.preview(characterId);
  if (!scene.anims.exists(anim)) {
    scene.anims.create({
      key: anim,
      frames: ['idle0', 'idle0', 'idle1', 'idle1', 'blink', 'idle0', 'idle1'].map((frame) => ({ key, frame })),
      frameRate: 4,
      repeat: -1,
    });
  }
  return key;
}
