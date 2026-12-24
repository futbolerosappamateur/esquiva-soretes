// Dibuja el cielo y la ciudad lejana de plastilina (no salen de ningún dibujo: es todo por cuentas).
//
//   npm run cielo              → public/assets/cielo/*.webp (cada pieza en su proceso)
//   npm run cielo -- ciudad    → sólo esa pieza (dia, atardecer, noche, nublado, ciudad, ciudad-noche, cosas)
//   npm run cielo -- --rapido  → una pasada rápida, sólo en ×4 y con los bordes sin suavizar (para probar)
//
// Los cielos van en una sola versión, a 2 píxeles por unidad: son manchas suaves y, apenas
// fuera de foco, dejan adelante lo que importa. Las nubes, la luna, el sol y las estrellas van
// sueltas en un atlas ("cosas") y las acomoda el juego (src/world/sky). La ciudad se repite a lo
// ancho cada 512 u.
//
// Hace falta Python con Pillow para escribir los .webp (como en npm run logo).
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { clamp, fbm, hash, hex, insideBox, knead, lerp, mixColor, noise, range, roundEdge, smooth, thumb } from '../plastilina/plastilina.mjs';

/** Sólo se ve hasta donde empieza la vereda (y = 128). */
const SKY = { w: 480, h: 132 };
/** La ciudad va de y = 22 a 114: más abajo la tapan siempre las casas (src/world/sky/skyMath.ts). */
const CITY = { w: 512, h: 92, lap: 2 };

/** Un color tal como se tiene que ver ya iluminado (una pared lisa, de frente, sale apenas más clara). */
const LIT = [1.227, 1.198, 1.144];
const seen = (s) => hex(s).map((c, i) => Math.pow(Math.pow(c, 2.2) / LIT[i], 1 / 2.2));

// ================================================================== los cielos

/** Colores de arriba hacia el horizonte: [y, color]. Casi siempre se ve sólo hasta y = 75. */
const SKIES = {
  dia: { seed: 11, ramp: [[0, '#4b9ee2'], [26, '#6fb5ec'], [50, '#9fcff2'], [72, '#cfe7f5'], [132, '#dceef6']], streak: '#ffffff', amount: 0.3 },
  atardecer: { seed: 23, ramp: [[0, '#6b9cd2'], [16, '#93acd4'], [32, '#d3b9c6'], [48, '#f0bb9c'], [66, '#f8ca86'], [132, '#fadb9c']], streak: '#ffe3bd', amount: 0.42 },
  noche: { seed: 37, ramp: [[0, '#0f0d2a'], [24, '#1b183f'], [48, '#2d2757'], [74, '#4a3d70'], [132, '#5a4a7c']], streak: '#5d558f', amount: 0.3 },
  nublado: { seed: 53, ramp: [[0, '#8993a2'], [24, '#9aa4b0'], [50, '#b0b8c0'], [76, '#c6ccd0'], [132, '#d0d5d8']], streak: '#dfe4e8', amount: 0.55 },
};

function sky({ seed, ramp, streak, amount }) {
  const stops = ramp.map(([y, c]) => [y, seen(c)]);
  const light = seen(streak);
  const at = (y) => {
    const k = Math.max(1, stops.findIndex(([y1]) => y1 >= y));
    const [y0, a] = stops[k - 1];
    const [y1, b] = stops[k];
    return mixColor(a, b, clamp((y - y0) / (y1 - y0)));
  };
  return clayOf(SKY.w, SKY.h, { samples: 4, front: true }).render((x, y) => {
    // La plastilina se estiró con los dedos, de costado: los colores vecinos se mezclan en vetas.
    const sway = 7 * noise(x / 90, y / 60, seed);
    const vein = fbm(x / 8, y + sway, 11, 2, seed + 3);
    const color = at(clamp(y + 9 * vein, 0, SKY.h));
    const s = smooth(0.12, 0.62, fbm(x / 11, y + sway, 9, 3, seed + 5)) * amount * smooth(4, 40, y);
    const h = 0.6 * fbm(x / 9, y + sway, 8, 2, seed + 7) + 0.8 * thumb(x, y, seed + 9, 21, 0.55);
    return { h, color: mixColor(color, light, s) };
  });
}

// ================================================================== las nubes, la luna, el sol y las estrellas

/** Bolitas aplastadas y pegadas: [x, y, radio] de cada una. */
const CLOUDS = {
  'nube-1': { w: 88, h: 34, balls: [[11, 25, 7.5], [23, 19.5, 11], [38, 15, 13.6], [54, 17.5, 11.8], [67.5, 22, 9.2], [78, 26.5, 6.2], [31, 26.5, 6.6], [46.5, 27, 6.4], [60, 27.5, 5.6]] },
  'nube-2': { w: 66, h: 26, balls: [[9, 18.5, 6.4], [20, 13.5, 9.6], [33.5, 12, 10.6], [46, 15.5, 8.4], [56, 20, 5.4], [27, 20, 5.4], [39.5, 20.5, 5]] },
  'nube-3': { w: 50, h: 20, balls: [[7.5, 14, 5], [17, 10.5, 7.8], [28.5, 9.5, 8.6], [38.5, 13, 6.2], [45, 15.8, 3.4], [22.5, 15.5, 4]] },
  'nube-4': { w: 104, h: 28, balls: [[9, 20.5, 6.4], [20, 16.5, 9], [34, 13, 11.2], [49, 14, 10], [62, 11.8, 10.6], [76, 15.5, 9], [88, 19, 6.8], [97, 21.5, 4.6], [27.5, 21.8, 5.4], [42, 22, 5.4], [56, 22, 5.2], [69.5, 22, 5]] },
  'nube-5': { w: 38, h: 16, balls: [[6, 11, 4], [14, 8.2, 6], [23, 7.4, 6.6], [31, 10.6, 4.6], [18.6, 12, 3.2]] },
  'nube-6': { w: 26, h: 11, balls: [[5, 7.6, 2.8], [11, 5.6, 4.4], [18, 6.6, 3.7], [22.4, 8.2, 2]] },
};

function cloud({ w, h, balls }, seed) {
  const top = seen('#fffaf0');
  const low = seen('#dde8f2');
  return clayOf(w, h, { front: true }).render((x, y) => {
    // Las bolitas se funden apenas entre sí: queda la marca de la unión, no una costura.
    let sum = 0;
    let edge = -9;
    const wx = x + 0.5 * noise(x / 5, y / 5, seed);
    const wy = y + 0.5 * noise(x / 5, y / 5, seed + 1);
    for (const [cx, cy, r] of balls) {
      const d = Math.hypot(wx - cx, wy - cy);
      edge = Math.max(edge, r - d);
      if (d < r) sum += Math.exp(((r * 0.25 + Math.sqrt(r * r - d * d)) * 0.62) / 0.5);
    }
    const a = smooth(-0.08, 0.1, edge);
    if (a <= 0.01) return null;
    const relief = sum > 0 ? 0.5 * Math.log(sum) : 0;
    const skin = 0.8 * knead(x, y, seed + 2) + 0.7 * thumb(x, y, seed + 3, 8, 0.5);
    return { h: relief + skin * smooth(0, 1.5, edge), color: mixColor(top, low, smooth(h * 0.35, h * 0.95, y)), a, shine: 0.05 };
  });
}

/** Una bola con luz propia y un halo suave: la luna y el sol. */
function globe({ size, r, color, halo, haloAlpha, glow, dents = [], seed }) {
  const c = size / 2;
  const body = seen(color);
  const ring = hex(halo);
  return clayOf(size, size, { front: true }).render((x, y) => {
    const d = Math.hypot(x - c + 0.25 * noise(x / 4, y / 4, seed), y - c + 0.25 * noise(x / 4, y / 4, seed + 1));
    const a = smooth(r + 0.08, r - 0.1, d);
    const far = clamp((d - r) / (c - r - 0.5));
    const mist = haloAlpha * (1 - far) ** 2.4;
    if (a <= 0.01) return mist > 0.004 ? { h: 0, color: ring, a: mist, glow: 1 } : null;
    let h = 0.42 * Math.sqrt(Math.max(0, r * r - d * d)) + 0.7 * knead(x, y, seed + 2) + 0.5 * thumb(x, y, seed + 3, 9, 0.4);
    let shade = 1;
    for (const [dx, dy, dr] of dents) {
      const q = Math.hypot(x - c - dx, y - c - dy) / dr;
      if (q < 1.35) h += dr * 0.3 * (q < 1 ? -((1 - q * q) ** 1.5) : 0) + dr * 0.1 * Math.exp(-(((q - 1.08) / 0.16) ** 2));
      shade *= lerp(0.86, 1, smooth(0.5, 1.05, q));
    }
    return { h, color: body, a: Math.max(a, mist), glow, shade, shine: 0.05 };
  });
}

/** Estrella de cinco puntas, como cortada con un molde, y con el canto redondeado. */
function star(size, r, color, seed) {
  const c = size / 2;
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5 + 0.12;
    const q = i % 2 ? r * 0.5 : r;
    return [c + Math.cos(a) * q, c + Math.sin(a) * q];
  });
  const body = seen(color);
  return clayOf(size, size, { front: true }).render((x, y) => {
    let dist = Infinity;
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[j];
      const [bx, by] = pts[i];
      const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
      dist = Math.min(dist, Math.hypot(x - lerp(ax, bx, t), y - lerp(ay, by, t)));
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    }
    const d = (inside ? dist : -dist) + 0.28;
    const a = smooth(-0.08, 0.1, d);
    return a > 0.01 ? { h: 0.7 * roundEdge(d, 0.8) + 0.2 * knead(x * 2, y * 2, seed), color: body, a, glow: 0.45, shine: 0.1 } : null;
  });
}

const dot = (size, r, color, seed) =>
  clayOf(size, size, { front: true }).render((x, y) => {
    const d = r - Math.hypot(x - size / 2, y - size / 2) + 0.1 * noise(x * 1.2, y * 1.2, seed);
    const a = smooth(-0.1, 0.12, d);
    return a > 0.01 ? { h: 0.6 * r * roundEdge(d, r), color: seen(color), a, glow: 0.5 } : null;
  });

const things = {
  ...Object.fromEntries(Object.entries(CLOUDS).map(([name, def], i) => [name, () => cloud(def, 500 + i * 20)])),
  luna: () => globe({ size: 56, r: 11.5, color: '#f6ecc9', halo: '#c9cffb', haloAlpha: 0.34, glow: 0.4, seed: 641, dents: [[-4, -3.4, 3.1], [3.6, 2.8, 2.4], [2.2, -5.6, 1.6], [-5.2, 4.2, 1.7], [-0.6, 6.6, 1.3], [6.6, -2.4, 1.2]] }),
  sol: () => globe({ size: 72, r: 13, color: '#ffc95c', halo: '#ffe2a0', haloAlpha: 0.6, glow: 0.5, seed: 661 }),
  'estrella-1': () => star(7, 2.7, '#ffe48f', 681),
  'estrella-2': () => star(5.5, 2, '#fff0bd', 683),
  'punto-1': () => dot(3, 0.95, '#fff3cf', 685),
  'punto-2': () => dot(2.5, 0.65, '#cfd6ff', 687),
};

// ================================================================== la ciudad lejana

const mod = (a, n) => ((a % n) + n) % n;

/** Edificios, una iglesia, tanques, cúpulas, antenas y copas de árboles, de adelante hacia atrás. */
function cityPlan() {
  const items = [];
  const row = ({ seed, w, top, gap, depth, skip }) => {
    let x = 0;
    for (let k = 0; x < CITY.w - 10; k++) {
      const r = (n) => hash(k, n, seed);
      const bw = range(r(1), ...w);
      const cx = x + bw / 2;
      x += bw + range(r(2), ...gap);
      if (skip && cx > skip[0] - bw / 2 && cx < skip[1] + bw / 2) continue;
      items.push({ kind: 'casa', cx, hw: bw / 2, top: range(r(3) ** 1.4, top[1], top[0]), depth, tone: Math.floor(r(4) * 5), roof: Math.floor(r(5) * 7), col: range(r(6), 4.4, 5.8), line: range(r(7), 5.6, 7), seed: seed + k * 13 });
    }
  };
  // Copas de árboles: lo más cercano.
  for (let k = 0; k < 15; k++) {
    const r = (n) => hash(k, n, 901);
    if (r(1) < 0.25) continue;
    items.push({ kind: 'copa', cx: (k + range(r(2), 0.1, 0.9)) * (CITY.w / 15), hw: range(r(3), 10, 20), top: range(r(4), 41, 54), depth: 0, tone: Math.floor(r(5) * 3), seed: 905 + k * 7 });
  }
  items.push({ kind: 'iglesia', cx: 322, hw: 27, top: 14, depth: 1, tone: 1, seed: 960 });
  row({ seed: 1001, w: [24, 46], top: [33, 50], gap: [-1, 7], depth: 1, skip: [296, 348] });
  row({ seed: 2001, w: [15, 30], top: [11, 38], gap: [1, 12], depth: 2 });
  // De adelante hacia atrás.
  return items.sort((a, b) => a.depth - b.depth || (a.kind === 'casa' ? 1 : 0) - (b.kind === 'casa' ? 1 : 0));
}

const LOOK = {
  dia: {
    haze: '#b9d3e6',
    // Cuánto aire hay adelante de cada fila: copas, edificios cercanos, edificios lejanos.
    air: [0.34, 0.5, 0.76],
    walls: ['#e2cfae', '#dcae9e', '#a9b7cb', '#d9bd84', '#cfd0c4'],
    leaves: ['#7f9f5e', '#8aa765', '#6f9462'],
    glass: '#6f8ba6',
    lit: 0,
  },
  noche: {
    haze: '#4b4177',
    air: [0.3, 0.42, 0.68],
    walls: ['#34305c', '#3b2f5a', '#2c3160', '#38345c', '#323563'],
    leaves: ['#26304f', '#2a3452', '#232c4c'],
    glass: '#1f1c42',
    lit: 0.34,
  },
};

function city(look) {
  const haze = seen(look.haze);
  const walls = look.walls.map(seen);
  const leaves = look.leaves.map(seen);
  const glass = seen(look.glass);
  const warm = ['#ffd27a', '#ffc25e', '#ffe2a6'].map(hex);
  const items = cityPlan();
  // Qué hay cerca de cada columna, para no recorrer la ciudad entera en cada punto.
  const near = Array.from({ length: CITY.w }, (_, i) =>
    items.filter((it) => {
      const d = mod(i + 0.5 - it.cx + CITY.w / 2, CITY.w) - CITY.w / 2;
      return Math.abs(d) < it.hw + 4;
    }),
  );
  const airy = (color, depth, y) => mixColor(color, haze, clamp(look.air[depth] + 0.16 * smooth(40, 92, y)));

  /** Ventanas en grilla, hundidas con la punta de un palito. Devuelve [cuánto de ventana, prendida]. */
  const windows = (it, u, v) => {
    const cols = Math.max(1, Math.floor((it.hw * 2 - 3) / it.col));
    const left = -(cols * it.col) / 2;
    const i = Math.floor((u - left) / it.col);
    const j = Math.floor((v - 3.4) / it.line);
    if (i < 0 || i >= cols || j < 0) return [0, 0];
    if (hash(i, j, it.seed) < 0.08) return [0, 0];
    const du = u - left - (i + 0.5) * it.col - range(hash(i, j, it.seed + 1), -0.2, 0.2);
    const dv = v - 3.4 - (j + 0.5) * it.line - range(hash(i, j, it.seed + 2), -0.2, 0.2);
    const d = insideBox(du, dv, it.col * 0.23, it.line * 0.27, 0.45);
    return [smooth(-0.12, 0.3, d), hash(i, j, it.seed + 3) < look.lit ? 1 + Math.floor(hash(i, j, it.seed + 4) * 3) : 0];
  };

  const box = (u, y, cx, cy, hw, hh, r, seed) => insideBox(u - cx + 0.22 * noise(u / 4, y / 4, seed), y - cy + 0.22 * noise(u / 4, y / 4, seed + 1), hw, hh, r);

  /** Lo que lleva arriba cada edificio: [distancia al borde, abombado]. */
  const roofOf = (it, u, y) => {
    const t = it.top;
    const best = [-9, 1];
    if (y > t + 4) return best;
    const put = (d, bulge = 1) => d > best[0] && ((best[0] = d), (best[1] = bulge));
    // La cornisa, apenas más ancha que el edificio.
    put(box(u, y, 0, t + 0.9, it.hw + 0.7, 1.1, 0.7, it.seed + 21));
    if (it.roof === 0 || it.roof === 5) {
      // Tanque de agua, sobre sus patas.
      const tx = -it.hw * 0.42;
      put(box(u, y, tx, t - 6.4, 3.5, 2.6, 1.1, it.seed + 23), 1.6);
      put(box(u, y, tx - 2.3, t - 2, 0.55, 2.6, 0.4, it.seed + 24));
      put(box(u, y, tx + 2.3, t - 2, 0.55, 2.6, 0.4, it.seed + 25));
    } else if (it.roof === 1) {
      // Antena de televisión: un palo con varillas, cada vez más cortas.
      put(box(u, y, it.hw * 0.3, t - 4, 0.42, 4.6, 0.4, it.seed + 26));
      for (let k = 0; k < 4; k++) put(box(u, y, it.hw * 0.3 + 0.5, t - 7.9 + k * 1.35, 1.5 + k * 0.45, 0.34, 0.3, it.seed + 27 + k));
    } else if (it.roof === 2 && it.hw > 9) {
      // Cúpula con su bolita.
      const r = Math.min(it.hw * 0.62, 7.5);
      put(y < t + 0.5 ? r - Math.hypot(u, (y - t) * 0.86) : -9, 2.4);
      put(1.05 - Math.hypot(u, y - (t - r / 0.86 - 0.7)), 1);
    } else if (it.roof === 3) {
      // Cuartito de la terraza.
      put(box(u, y, it.hw * 0.25, t - 2.4, it.hw * 0.36, 2.9, 0.8, it.seed + 28));
    }
    return best;
  };

  const paintItem = (it, x, y) => {
    const u = mod(x - it.cx + CITY.w / 2, CITY.w) - CITY.w / 2;
    const v = y - it.top;
    // Nada llega más arriba que esto (lo más alto es una antena).
    if (v < -12) return null;
    if (it.kind === 'copa') {
      // Bollos de hojas: una copa ancha con lomos.
      let d = -9;
      let relief = 0;
      for (let k = 0; k < 6; k++) {
        const q = (n) => hash(k, n, it.seed);
        const bx = lerp(-0.72, 0.72, k / 5) * it.hw;
        const r = it.hw * range(q(1), 0.34, 0.46);
        const by = it.top + r + 5 * Math.abs(k / 5 - 0.5) + range(q(2), 0, 2.4);
        const e = r - Math.hypot(u - bx, y - by) + 0.9 * fbm(x, y, 3, 2, it.seed + 3, CITY.w);
        if (e > d) {
          d = e;
          relief = 0.55 * Math.sqrt(Math.max(0, r * r - (r - e) ** 2));
        }
      }
      if (y > it.top + it.hw * 0.7 && Math.abs(u) < it.hw * 0.95) d = Math.max(d, 1.5);
      if (d <= -0.1) return null;
      const leaf = fbm(x, y, 2.2, 2, it.seed + 5, CITY.w);
      return { d, h: relief + 0.75 * leaf, color: airy(leaves[it.tone].map((c) => clamp(c * (1 + 0.18 * leaf))), 0, y), shade: 1 };
    }
    if (it.kind === 'iglesia') {
      const nave = box(u, y, 0, it.top + 60, 17, 30, 1, it.seed);
      const front = 15.5 - Math.abs(u) * 0.9 - (it.top + 32 - y > 0 ? (it.top + 32 - y) * 1.6 : 0);
      const gable = y > it.top + 18 && y < it.top + 34 ? front : -9;
      let d = Math.max(nave, gable);
      let bulge = 1;
      let hole = 0;
      for (const side of [-1, 1]) {
        const tx = side * 21.5;
        const tower = box(u, y, tx, it.top + 56, 5.2, 44, 0.9, it.seed + 3 + side);
        const dome = y < it.top + 12.6 ? 5 - Math.hypot(u - tx, (y - it.top - 12) * 0.62) : -9;
        const needle = box(u, y, tx, it.top + 1.6, 0.42, 3.2, 0.4, it.seed + 9);
        const arm = box(u, y, tx, it.top + 0.6, 1.4, 0.36, 0.3, it.seed + 10);
        const best = Math.max(tower, dome, needle, arm);
        if (best > d) {
          d = best;
          bulge = dome === best ? 2 : 1;
          hole = tower === best ? smooth(-0.1, 0.3, insideBox(u - tx, y - it.top - 20, 1.5, 3.2, 1.4)) : 0;
        }
      }
      if (nave === d || gable === d) hole = smooth(-0.1, 0.3, 3 - Math.hypot(u, y - it.top - 34));
      if (d <= -0.1) return null;
      const on = look.lit > 0 && hole > 0.5;
      return { d, h: 0.9 * bulge * roundEdge(d, 1.3 * bulge) - 0.7 * hole, color: on ? warm[0] : airy(mixColor(walls[4], glass, hole), 1, y), glow: on ? 0.8 : 0, shade: lerp(1, on ? 1 : 0.8, hole) };
    }
    const wall = v > 0 ? insideBox(u + 0.25 * noise(y / 7, it.cx, it.seed + 11), v - 60, it.hw, 60.2, 0.9) : -9;
    const [roof, bulge] = roofOf(it, u, y);
    const d = Math.max(wall, roof);
    if (d <= -0.1) return null;
    const isRoof = roof > wall || (v < 2 && roof > 0);
    let color = walls[it.tone];
    let h = 1.1 * bulge * roundEdge(d, 1.2 * bulge) + (isRoof ? 0.7 : 0);
    let glow = 0;
    if (!isRoof) {
      const [win, on] = windows(it, u, v);
      h -= 0.75 * win;
      if (on && win > 0) {
        color = mixColor(color, warm[on - 1], win);
        glow = 0.85 * win;
      } else color = mixColor(color, glass, 0.62 * win);
    }
    return { d, h, color: glow > 0.3 ? color : airy(color, it.depth, y), glow, shade: 1 };
  };

  return clayOf(CITY.w + CITY.lap, CITY.h, { front: true }).render((px, y) => {
    const x = px % CITY.w;
    const skin = 0.55 * knead(x, y, 71, 1, CITY.w);
    let out = null;
    let shadow = 0;
    for (const it of near[Math.floor(x)]) {
      const p = paintItem(it, x, y);
      if (!p) continue;
      const a = smooth(-0.1, 0.12, p.d);
      if (p.d > 0.12 || !out) {
        out = { h: p.h + skin + (3 - it.depth) * 0.2, color: p.color, a: out ? 1 : a, glow: p.glow, shade: p.shade * lerp(1, 0.86, shadow), shine: 0.02 };
        if (a >= 1) break;
      }
      shadow = Math.max(shadow, a);
    }
    return out;
  });
}

// ================================================================== salida

const pieces = {
  ...Object.fromEntries(Object.entries(SKIES).map(([name, def]) => [name, () => sky(def)])),
  ciudad: () => city(LOOK.dia),
  'ciudad-noche': () => city(LOOK.noche),
};

await generar({ script: import.meta.url, carpeta: 'cielo', pieces, atlases: { cosas: things }, soft: { dia: 2, atardecer: 2, noche: 2, nublado: 2 } });
