import { artReady, whenArt } from '../../assets/AssetLoader';
import type { ArtGroup } from '../../assets/manifest';
import { portraitKey } from '../../data/playerArt';
import { frameCanvas } from '../../graphics/characterTextures';
import { getLook } from '../../graphics/characterLooks';
import { TEX } from '../../graphics/keys';
import { personMeta } from '../../graphics/people';
import { PLAYER_POSES, renderPose } from '../../graphics/textures/playerTextures';
import { getAvatar } from '../avatars';
import { overlayGame } from './overlay';

/**
 * Imágenes de los avatares para la interfaz HTML: se dibujan con los mismos
 * gráficos del juego (busto del personaje) y se guardan en memoria.
 */
const cache = new Map<string, string>();

/** De dónde salen: los retratos y, en los vecinos, su dibujo del juego. */
const ART: readonly ArtGroup[] = ['portraits', 'people'];

const FALLBACK =
  "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='80'>%F0%9F%92%A9</text></svg>";

/** Pone la imagen de un avatar. Si su dibujo de plastilina todavía está bajando, va el provisional y se cambia al llegar. */
export function showAvatar(img: HTMLImageElement, id: string): void {
  img.src = avatarUrl(id);
  if (!artReady(...ART)) whenArt(ART, () => (img.src = avatarUrl(id)));
}

function avatarUrl(id: string): string {
  const hit = cache.get(id);
  if (hit) return hit;
  const def = getAvatar(id);
  let url = '';
  try {
    if (def.lookId) {
      const clay = clayFigure(def.lookId);
      url = clay ? clayBust(clay) : bust(renderPose(PLAYER_POSES.idle0, getLook(def.lookId)).canvas);
    } else {
      const g = overlayGame();
      if (g?.textures.exists(TEX.mascot)) url = g.textures.getBase64(TEX.mascot, 'idle');
    }
  } catch {
    url = '';
  }
  if (!url) url = FALLBACK;
  if (artReady(...ART)) cache.set(def.id, url);
  return url;
}

/** El personaje de plastilina, de cuerpo entero: su retrato o, si es una vecina, su dibujo del juego. */
function clayFigure(look: string): HTMLCanvasElement | null {
  const textures = overlayGame()?.textures;
  if (!textures) return null;
  const portrait = frameCanvas(textures, portraitKey(look), '__BASE');
  if (portrait) return portrait.canvas;
  const npc = TEX.npc(look);
  if (!textures.exists(npc) || !personMeta(textures.get(npc))) return null;
  return frameCanvas(textures, npc, 'idle')?.canvas ?? null;
}

/** Lado del avatar de plastilina (píxeles): los más grandes se muestran a unos 60. */
const BUST_SIDE = 160;

/** Cabeza y hombros: el cuadrado de arriba, centrado en la cabeza (la mitad de arriba del dibujo). */
function clayBust(src: HTMLCanvasElement): string {
  const ctx = src.getContext('2d');
  if (!ctx) return '';
  const { width: w, height: h } = src;
  // La cabeza está en el tercio de arriba: ahí se mide su ancho (sin contar una escoba o un perro).
  const band = Math.round(h * 0.3);
  const px = ctx.getImageData(0, 0, w, band).data;
  let [x0, x1] = [w, -1];
  for (let i = 3; i < px.length; i += 4) {
    if (px[i] < 60) continue;
    const x = ((i - 3) / 4) % w;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
  }
  if (x1 < 0) return '';
  const side = h * 0.52;
  const out = document.createElement('canvas');
  out.width = out.height = BUST_SIDE;
  const octx = out.getContext('2d');
  if (!octx) return '';
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(src, (x0 + x1 + 1) / 2 - side / 2, -side * 0.03, side, side, 0, 0, BUST_SIDE, BUST_SIDE);
  return out.toDataURL();
}

/** Recorta cabeza y hombros del personaje pixelado (cuadrado desde lo más alto del dibujo). */
function bust(src: HTMLCanvasElement): string {
  const ctx = src.getContext('2d');
  if (!ctx) return '';
  const { width: w, height: hgt } = src;
  const px = ctx.getImageData(0, 0, w, hgt).data;
  let minX = w;
  let minY = hgt;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < hgt; y++) {
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] === 0) continue;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  if (maxX < 0) return src.toDataURL();
  const side = Math.min(w, Math.max(maxX - minX + 1, Math.round((maxY - minY + 1) * 0.62)) + 4);
  const x0 = Math.max(0, Math.min(w - side, Math.round((minX + maxX + 1) / 2 - side / 2)));
  const y0 = Math.max(0, minY - 2);
  const out = document.createElement('canvas');
  out.width = side;
  out.height = side;
  const octx = out.getContext('2d');
  if (!octx) return src.toDataURL();
  octx.imageSmoothingEnabled = false;
  octx.drawImage(src, x0, y0, side, side, 0, 0, side, side);
  return out.toDataURL();
}
