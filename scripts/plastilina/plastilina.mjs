// Un poco de plastilina hecha con cuentas: cada pieza es un relieve (alturas) y un
// color, que se iluminan como los muñecos del juego, con luz cálida desde arriba a
// la izquierda. Lo usan el piso (scripts/suelo) y el cielo (scripts/cielo).
//
// El piso se ve en ángulo: cada unidad hacia el fondo ocupa media en la pantalla. Por
// eso las formas se piensan sobre el piso (x, z) con z = 2 · y, y al dibujarlas quedan
// aplastadas a la mitad, igual que las baldosas (16 × 8 u en la pantalla, cuadradas en el piso).
// Lo que se ve de frente (nubes, edificios) se dibuja sin aplastar, con la opción `front`.

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mod = (a, n) => ((a % n) + n) % n;

/** Azar estable: el mismo dibujo cada vez que se genera. */
export function hash(a, b = 0, seed = 0) {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul((b | 0) + 0x165667b1, 0x9e3779b1) ^ Math.imul(seed | 0, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const range = (r, a, b) => a + (b - a) * r;

const DIR_X = Float64Array.from({ length: 256 }, (_, i) => Math.cos((i / 256) * Math.PI * 2));
const DIR_Y = Float64Array.from({ length: 256 }, (_, i) => Math.sin((i / 256) * Math.PI * 2));
function slope(ix, iy, seed, dx, dy) {
  const k = (hash(ix, iy, seed) * 256) | 0;
  return DIR_X[k] * dx + DIR_Y[k] * dy;
}

/** Ruido suave, de -1 a 1. `period` (en celdas) lo hace repetible a lo ancho. */
export function noise(x, y, seed = 0, period = 0) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = period ? mod(x0, period) : x0;
  const b = period ? mod(x0 + 1, period) : x0 + 1;
  const top = lerp(slope(a, y0, seed, fx, fy), slope(b, y0, seed, fx - 1, fy), ux);
  const bottom = lerp(slope(a, y0 + 1, seed, fx, fy - 1), slope(b, y0 + 1, seed, fx - 1, fy - 1), ux);
  return lerp(top, bottom, uy) * 1.5;
}

/** Suma de ruidos cada vez más finos. `width` = ancho repetible en unidades (0 = no se repite). */
export function fbm(x, z, size, octaves, seed, width = 0) {
  let sum = 0;
  let amp = 1;
  let norm = 0;
  let cell = size;
  for (let o = 0; o < octaves; o++) {
    // La celda se ajusta para que entre un número entero de veces en el ancho repetible.
    const period = width ? Math.max(1, Math.round(width / cell)) : 0;
    const c = period ? width / period : cell;
    sum += amp * noise(x / c, z / cell, seed + o * 101, period);
    norm += amp;
    amp *= 0.5;
    cell /= 2;
  }
  return sum / norm;
}

/** Distancia al borde de un rectángulo redondeado (positiva adentro). */
export function insideBox(x, z, halfW, halfH, r) {
  const qx = Math.abs(x) - halfW + r;
  const qz = Math.abs(z) - halfH + r;
  return r - Math.min(Math.max(qx, qz), 0) - Math.hypot(Math.max(qx, 0), Math.max(qz, 0));
}

/** Canto redondeado: 0 en el borde y 1 a `bevel` de distancia. */
export const roundEdge = (d, bevel) => {
  const t = 1 - clamp(d / bevel);
  return Math.sqrt(Math.max(0, 1 - t * t));
};

/** Superficie amasada: ondas grandes, abolladuras de dedos y granito fino. */
export function knead(x, z, seed, amount = 1, width = 0) {
  return amount * (0.3 * fbm(x, z, 9, 2, seed, width) + 0.11 * fbm(x, z, 2.1, 2, seed + 7, width));
}

/** Huellas: algún dedo apoyado, con sus rayitas. `cells` = tamaño de la zona donde cae cada uno. */
export function thumb(x, z, seed, cell = 13, chance = 0.4, width = 0) {
  let out = 0;
  const cx = Math.floor(x / cell);
  const cz = Math.floor(z / cell);
  const cols = width ? Math.round(width / cell) : 0;
  for (let j = cz - 1; j <= cz + 1; j++) {
    for (let i = cx - 1; i <= cx + 1; i++) {
      const k = cols ? ((i % cols) + cols) % cols : i;
      if (hash(k, j, seed) > chance) continue;
      const px = (i + range(hash(k, j, seed + 1), 0.2, 0.8)) * cell;
      const pz = (j + range(hash(k, j, seed + 2), 0.2, 0.8)) * cell;
      const a = hash(k, j, seed + 3) * Math.PI;
      const dx = (x - px) * Math.cos(a) + (z - pz) * Math.sin(a);
      const dz = -(x - px) * Math.sin(a) + (z - pz) * Math.cos(a);
      const d = Math.hypot(dx / 2.1, dz / 3);
      if (d >= 1) continue;
      const w = (1 - d * d) ** 2;
      out -= 0.2 * w;
      out += 0.028 * w * Math.sin(Math.hypot(dx, dz + 5) * 11);
    }
  }
  return out;
}

/** Poritos y pinchazos, bien chicos. */
export function pits(x, z, seed, cell = 3.4, chance = 0.5, width = 0) {
  const cx = Math.floor(x / cell);
  const cz = Math.floor(z / cell);
  const cols = width ? Math.round(width / cell) : 0;
  const c = cols ? width / cols : cell;
  const i = Math.floor(x / c);
  const k = cols ? ((i % cols) + cols) % cols : cx;
  if (hash(k, cz, seed) > chance) return 0;
  const px = (i + range(hash(k, cz, seed + 1), 0.2, 0.8)) * c;
  const pz = (cz + range(hash(k, cz, seed + 2), 0.2, 0.8)) * cell;
  const r = range(hash(k, cz, seed + 3), 0.22, 0.48);
  const d = Math.hypot(x - px, z - pz) / r;
  return d < 1 ? -0.3 * r * (1 - d * d) : 0;
}

export const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const toLinear = (c) => Math.pow(c, 2.2);
const toSrgb = (c) => Math.pow(clamp(c), 1 / 2.2);
export const mixColor = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** La luz de las piezas de plastilina: sol cálido de arriba a la izquierda y cielo celeste de relleno. */
const SUN = [1.06, 0.98, 0.84];
const SKY = [0.44, 0.47, 0.52];
const L = (() => {
  const v = [-0.5, -0.5, 0.72];
  const n = Math.hypot(...v);
  return v.map((c) => c / n);
})();
/** Un color tal como se tiene que ver ya iluminado (una pared lisa, de frente, sale apenas más clara). */
const LIT = [1.227, 1.198, 1.144];
export const seen = (s) => hex(s).map((c, i) => Math.pow(Math.pow(c, 2.2) / LIT[i], 1 / 2.2));
/** Hacia dónde brilla: a mitad de camino entre la luz y la cámara. */
const HALF = (() => {
  const v = [L[0], L[1] + 0.5, L[2] + 0.86];
  const n = Math.hypot(...v);
  return v.map((c) => c / n);
})();

/**
 * Un lienzo de plastilina de w × h unidades. `paint(x, y)` (en unidades) devuelve
 * qué hay en ese punto:
 *   h      altura (u)
 *   color  [r, g, b] de 0 a 1
 *   a      opacidad (1 si no se dice)
 *   shade  oscurecido extra (1 = nada): juntas, sombras que caen encima
 *   shine  cuánto brilla (0 a 1)
 *   glow   cuánta luz propia tiene (0 a 1): una ventana prendida, la luna
 *   normal la inclinación a mano, para caras que no son el piso (el frente del cordón)
 *
 * Con `front`, el dibujo se ve de frente y no apoyado en el piso.
 */
export class Clay {
  constructor(w, h, { samples = 12, wrap = false, front = false } = {}) {
    this.w = w;
    this.h = h;
    this.s = samples;
    this.wrap = wrap;
    this.front = front;
    this.pw = Math.round(w * samples);
    this.ph = Math.round(h * samples);
  }

  render(paint) {
    const { pw, ph, s } = this;
    const n = pw * ph;
    const height = new Float32Array(n);
    const rgb = new Float32Array(n * 3);
    const alpha = new Float32Array(n);
    const shade = new Float32Array(n);
    const shine = new Float32Array(n);
    const glow = new Float32Array(n);
    const normals = new Map();
    for (let py = 0; py < ph; py++) {
      for (let px = 0; px < pw; px++) {
        const i = py * pw + px;
        const p = paint((px + 0.5) / s, (py + 0.5) / s);
        if (!p) continue;
        height[i] = p.h ?? 0;
        rgb[i * 3] = toLinear(p.color[0]);
        rgb[i * 3 + 1] = toLinear(p.color[1]);
        rgb[i * 3 + 2] = toLinear(p.color[2]);
        alpha[i] = p.a ?? 1;
        shade[i] = p.shade ?? 1;
        shine[i] = p.shine ?? 0;
        glow[i] = p.glow ?? 0;
        if (p.normal) normals.set(i, p.normal);
      }
    }
    // Inclinación de cada punto (diferencias entre vecinos) y luz.
    const out = new Float32Array(n * 4);
    const at = (px, py) => {
      const x = this.wrap ? mod(px, pw) : clamp(px, 0, pw - 1);
      return height[clamp(py, 0, ph - 1) * pw + x];
    };
    for (let py = 0; py < ph; py++) {
      for (let px = 0; px < pw; px++) {
        const i = py * pw + px;
        const o = i * 4;
        if (alpha[i] <= 0) continue;
        let nx = -((at(px + 1, py) - at(px - 1, py)) * s) / 2;
        // Hacia el fondo, media unidad de pantalla es una del piso (de frente, una es una).
        let ny = -((at(px, py + 1) - at(px, py - 1)) * s) / (this.front ? 2 : 4);
        let nz = 1;
        const given = normals.get(i);
        if (given) {
          nx = nx * 0.6 + given[0];
          ny = ny * 0.6 + given[1];
          nz = given[2];
        }
        const len = Math.hypot(nx, ny, nz);
        nx /= len;
        ny /= len;
        nz /= len;
        const sun = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
        // La plastilina deja pasar un poquito de luz: las sombras no llegan a cortarse.
        const soft = sun * 0.9 + 0.1 * (0.5 + 0.5 * (nx * L[0] + ny * L[1] + nz * L[2]));
        const sky = 0.62 + 0.38 * nz;
        const spec = shine[i] * Math.pow(Math.max(0, nx * HALF[0] + ny * HALF[1] + nz * HALF[2]), 26);
        for (let c = 0; c < 3; c++) {
          const lit = rgb[i * 3 + c] * (SUN[c] * soft * 1.02 + SKY[c] * sky) + spec * SUN[c] * 0.5;
          out[o + c] = lerp(lit * shade[i], rgb[i * 3 + c], glow[i]);
        }
        out[o + 3] = clamp(alpha[i]);
      }
    }
    this.data = out;
    return this;
  }

  /** Los píxeles finales a `ppu` píxeles por unidad (promedia las muestras: bordes suaves). */
  pixels(ppu) {
    const k = this.s / ppu;
    if (!Number.isInteger(k)) throw new Error(`No se puede pasar de ${this.s} a ${ppu} por unidad`);
    const w = this.pw / k;
    const h = this.ph / k;
    if (!Number.isInteger(w) || !Number.isInteger(h)) throw new Error(`Un dibujo de ${this.w} × ${this.h} u no da píxeles enteros a ${ppu} por unidad`);
    const data = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let r = 0;
        let g = 0;
        let b = 0;
        let a = 0;
        for (let j = 0; j < k; j++) {
          for (let i = 0; i < k; i++) {
            const o = ((y * k + j) * this.pw + x * k + i) * 4;
            const al = this.data[o + 3];
            r += this.data[o] * al;
            g += this.data[o + 1] * al;
            b += this.data[o + 2] * al;
            a += al;
          }
        }
        const o = (y * w + x) * 4;
        if (a > 0) {
          data[o] = Math.round(toSrgb(r / a) * 255);
          data[o + 1] = Math.round(toSrgb(g / a) * 255);
          data[o + 2] = Math.round(toSrgb(b / a) * 255);
          data[o + 3] = Math.round((a / (k * k)) * 255);
        }
      }
    }
    return { w, h, data };
  }
}
