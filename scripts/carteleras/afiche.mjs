// Con qué se arma un afiche de plastilina: los renglones, el fondo y los adornos.
import { box } from '../plastilina/formas.mjs';
import { letters, textWidth } from '../plastilina/letras.mjs';
import { hex, mixColor, roundEdge, smooth } from '../plastilina/plastilina.mjs';

/** El papel de cada formato (unidades del juego). */
export const PANEL = { '2x1': [72, 36], '2x3': [32, 48] };

/** Un renglón: con las mayúsculas de `cap` unidades, o más chicas si no entra en `max`. */
export const line = (text, cx, y, cap, max, color, opts = {}) => {
  const c = Math.min(cap, (cap * max) / textWidth(text, cap));
  return { d: letters(text, c, cx, y + (cap - c) / 2), color: hex(color), tall: 0.95, bevel: 0.5, skin: 0.35, shine: 0.15, ...opts };
};
/** El fondo del afiche: un color, amasado. */
export const back = ([w, h], top, bottom = top) => ({ d: box(w / 2, h / 2, w / 2 + 1, h / 2 + 1, 0.1), color: (x, y) => mixColor(hex(top), hex(bottom), smooth(0, h, y)), h: () => 0, skin: 1.1, shine: 0.05 });
/** Rayos de sol desde un punto. */
export const rays = (cx, cy, n, color, r) => ({
  d: (x, y) => {
    const a = (((Math.atan2(y - cy, x - cx) / (Math.PI * 2)) * n) % 1 + 1) % 1;
    const dist = Math.hypot(x - cx, y - cy);
    return Math.min((0.25 - Math.abs(a - 0.5)) * dist * (6.283 / n), r - dist);
  },
  color: hex(color),
  h: (x, y, d) => 0.25 * roundEdge(d, 0.5),
  skin: 0.8,
  flat: true,
});
export const sparkle = (x, y, r, color = '#ffffff') => ({
  d: (px, py) => {
    const u = Math.abs(px - x) / r;
    const v = Math.abs(py - y) / r;
    return (1 - (Math.sqrt(u) + Math.sqrt(v))) * r * 0.5;
  },
  color: hex(color),
  h: () => 0.8,
  glow: 0.3,
  skin: 0,
});
