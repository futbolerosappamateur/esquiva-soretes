// La versión de noche de una casa: el mismo dibujo con el tinte de la noche del juego, las luces de
// adentro prendidas y el resplandor de cada una sobre la pared.
import { hex } from '../plastilina/plastilina.mjs';
import { Y } from './piezas.mjs';

/** El tinte de la noche: el mismo `worldTint` de src/data/environments.ts (hay una prueba que lo compara). */
export const NIGHT_TINT = '#6d76b0';
/** El color de la luz de los faroles de pared. */
const WARM = [1, 0.62, 0.27];
const CELLS = 2;

const linear = (c) => Math.pow(c, 2.2);

/** Desenfoque: tres pasadas de promedio, primero a lo ancho y después a lo alto. */
function blur(src, w, h, radius) {
  let a = src;
  for (let pass = 0; pass < 3; pass++) {
    for (const [n, m, step, line] of [[w, h, 1, w], [h, w, w, 1]]) {
      const b = new Float32Array(a.length);
      for (let j = 0; j < m; j++) {
        let sum = 0;
        for (let i = -radius; i <= radius; i++) sum += a[j * line + Math.min(n - 1, Math.max(0, i)) * step];
        for (let i = 0; i < n; i++) {
          b[j * line + i * step] = sum / (radius * 2 + 1);
          sum += a[j * line + Math.min(n - 1, i + radius + 1) * step] - a[j * line + Math.max(0, i - radius) * step];
        }
      }
      a = b;
    }
  }
  return a;
}

/**
 * `lamps`: faroles de pared, con su lugar (x, altura), hasta dónde llegan (r), cuánto alumbran (k) y,
 * si están abajo de un alero, la altura desde la que ya no alumbran (`roof`).
 */
export function atNight(day, lights, lamps = []) {
  const { pw, ph, s, w, h } = day;
  const tint = hex(NIGHT_TINT).map(linear);
  // El resplandor se calcula en grueso: es una mancha suave.
  const gw = w * CELLS;
  const gh = h * CELLS;
  const step = s / CELLS;
  const halo = [0, 1, 2].map((c) => {
    const g = new Float32Array(gw * gh);
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
      const o = (y * pw + x) * 4;
      g[Math.floor(y / step) * gw + Math.floor(x / step)] += (lights.data[o + c] * lights.data[o + 3]) / (step * step);
    }
    return blur(g, gw, gh, Math.round(4.5 * CELLS));
  });
  const soft = (g, x, y) => {
    const gx = Math.min(gw - 1.001, Math.max(0, (x + 0.5) / step - 0.5));
    const gy = Math.min(gh - 1.001, Math.max(0, (y + 0.5) / step - 0.5));
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const x1 = Math.min(gw - 1, x0 + 1);
    const y1 = Math.min(gh - 1, y0 + 1);
    const u = gx - x0;
    const v = gy - y0;
    return (g[y0 * gw + x0] * (1 - u) + g[y0 * gw + x1] * u) * (1 - v) + (g[y1 * gw + x0] * (1 - u) + g[y1 * gw + x1] * u) * v;
  };
  const out = Object.assign(Object.create(Object.getPrototypeOf(day)), day);
  out.data = new Float32Array(day.data.length);
  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      const o = (y * pw + x) * 4;
      const a = day.data[o + 3];
      if (a <= 0) continue;
      const on = lights.data[o + 3];
      let lamp = 0;
      for (const l of lamps) {
        const d = Math.hypot(x / s - l.x, (y / s - Y(l.up)) * 0.9) / l.r;
        if (d < 1 && !(l.roof && y / s < Y(l.roof))) lamp += l.k * (1 - d) ** 2 * 1.35;
      }
      for (let c = 0; c < 3; c++) {
        const near = soft(halo[c], x, y);
        const wall = day.data[o + c] * (tint[c] + 1.15 * near + lamp * WARM[c]) + 0.05 * near;
        out.data[o + c] = wall * (1 - on) + lights.data[o + c] * on;
      }
      out.data[o + 3] = a;
    }
  }
  return out;
}
