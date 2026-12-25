// Modela en plastilina el mapa de la ciudad, a partir de los límites reales de los 48 barrios.
//
//   npm run mapa               → public/assets/mapa/*.webp (cada grupo de barrios en su proceso)
//   npm run mapa -- base       → sólo esa pieza (base, barrios-1 a barrios-5, cosas)
//   npm run mapa -- --rapido   → una pasada rápida, sólo en ×4 y con los bordes sin suavizar (para probar)
//
// Cada barrio es una pieza suelta de plastilina casi blanca: el juego la tiñe según su estado
// (src/world/map/ClayCity.ts). Abajo va la base: el río, el Riachuelo y la provincia, que son
// decorativos y aproximados. Las medidas son las del mapa sin acercar; como el juego lo muestra al
// doble o al triple, los barrios llevan el doble de detalle.
//
// Hace falta Python con Pillow para escribir los .webp (como en npm run logo).
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model, poly, stick } from '../plastilina/formas.mjs';
import { field, letters, readField, textWidth } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, knead, lerp, mixColor, noise, pits, range, roundEdge, seen, smooth, thumb } from '../plastilina/plastilina.mjs';
import { amasar, caja, ciudad, rellenar, rumbo } from './ciudad.mjs';

const CITY = await ciudad();
const FAST = process.argv.includes('--rapido');

// ================================================================== los barrios

/** Lo que se le saca a cada pieza (la mitad de la canaleta que la separa de la de al lado) y sus puntas redondeadas. */
const PIECE = { quita: 0.2, punta: 0.75, miga: 1.5, bevel: 1.05, tall: 1.05 };
/** Las calles, marcadas con un palito: una cada tantas unidades (unas dos cuadras). */
const STREETS = { cell: 2.9, width: 0.16, deep: 0.17 };
/** Casi blanca: teñida, da el color justo. */
const RAW = seen('#ececec');

function barrio({ rings }, k) {
  const [x0, y0, x1, y1] = caja(rings);
  const [w, h] = [x1 - x0, y1 - y0];
  const res = FAST ? 8 : 24;
  const mask = rellenar(new Uint8Array(w * res * h * res), w * res, h * res, rings, x0, y0, res);
  const d = amasar(mask, w * res, h * res, x0, y0, res, PIECE);
  const turn = rumbo(rings);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  /** Cuánto se hunde el palito: líneas a mano, apenas torcidas. */
  const street = (v, across, seed) => {
    const t = (v + 0.16 * noise(across / 6, v / 6, seed)) / STREETS.cell;
    const near = Math.abs(t - Math.round(t)) * STREETS.cell;
    return Math.exp(-((near / STREETS.width) ** 2));
  };
  const clay = clayOf(w, h, { front: true, zoom: 2 }).render((px, py) => {
    const [x, y] = [x0 + px, y0 + py];
    const inside = d(x, y);
    if (inside <= 0) return null;
    const u = x * c + y * s;
    const v = -x * s + y * c;
    const marks = Math.max(street(u, v, 40 + k), street(v, u, 90 + k)) * smooth(0.7, 1.5, inside);
    // El amasado va al doble de fino: en pantalla queda del tamaño del resto del juego.
    const skin = 0.5 * (0.42 * knead(x * 2, y * 2, 300 + k * 7) + 0.55 * thumb(x * 2, y * 2, 303 + k * 7, 10, 0.4) + 0.4 * pits(x * 2, y * 2, 305 + k * 7));
    return { h: PIECE.tall * roundEdge(inside, PIECE.bevel) + skin - STREETS.deep * marks, color: RAW, shine: 0.16, shade: 1 - 0.1 * marks };
  });
  return Object.assign(clay, { at: { x: x0, y: y0, w: CITY.width, h: CITY.height } });
}

/** Los barrios repartidos en grupos parejos: cada uno se modela en su proceso. */
const GROUPS = 5;
const groups = Array.from({ length: GROUPS }, () => ({ size: 0, list: [] }));
CITY.barrios
  .map((b, k) => {
    const [x0, y0, x1, y1] = caja(b.rings);
    return { b, k, size: (x1 - x0) * (y1 - y0) };
  })
  .sort((a, b) => b.size - a.size)
  .forEach((it) => {
    const g = groups.reduce((a, b) => (b.size < a.size ? b : a));
    g.size += it.size;
    g.list.push(it);
  });

// ================================================================== la base

// Estos puntos están medidos desde la esquina de arriba a la izquierda de la ciudad.

/**
 * La provincia: al norte, la orilla que sigue hacia Vicente López; después pasa por abajo de la
 * ciudad (que la tapa) y sale por la boca del Riachuelo hacia Avellaneda.
 */
const LAND = [
  [-200, -48], [37, -48], [40, -40], [47, -35], [49, -28], [57, -24], [59, -16], [67, -11], [71, -3], [76, 3],
  [62, 36], [50, 76], [65, 136], [100, 168], [135, 162], [162, 156],
  [171, 158], [179, 161], [186, 168], [192, 178], [203, 189], [210, 203], [224, 214], [231, 228], [245, 240], [251, 256], [263, 276],
  [-200, 276],
];
/** Los que dan al Riachuelo: entre ellos y la provincia pasa el agua. */
const RIVERSIDE = ['VILLA RIACHUELO', 'VILLA SOLDATI', 'NUEVA POMPEYA', 'BARRACAS', 'LA BOCA'];
/** El río Matanza, que llega desde el sudoeste. */
const MATANZA = [[74, 229], [69, 238], [58, 245], [53, 256], [40, 263], [34, 278]];
/** Los accesos: salen de la General Paz y del puente. */
const ROADS = [
  [[46, 24], [26, 4], [0, -10], [-22, -32], [-32, -50]],
  [[1, 119], [-32, 116], [-66, 124], [-106, 116], [-200, 122]],
  [[22, 182], [0, 200], [-24, 208], [-54, 232], [-80, 278]],
  [[170, 162], [182, 180], [190, 202], [212, 232], [224, 278]],
];

/** Un punto medido desde la esquina de la ciudad, en el mapa. */
const here = ([x, y]) => [x + CITY.margin, y + CITY.marginY];

const near = (pts, x, y) => {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
    best = Math.min(best, Math.hypot(x - lerp(ax, bx, t), y - lerp(ay, by, t)));
  }
  return best;
};

function base() {
  const [W, H] = [CITY.width, CITY.height];
  const res = FAST ? 4 : 6;
  const [w, h] = [W * res, H * res];
  const sheet = () => new Uint8Array(w * h);
  // Lo que ocupan las piezas tal como quedaron: sin los muelles más finos ni las orillas de los diques, que son agua.
  const all = sheet();
  const south = sheet();
  for (const b of CITY.barrios) {
    const [x0, y0, x1, y1] = caja(b.rings);
    const [bw, bh] = [(x1 - x0) * res, (y1 - y0) * res];
    const d = amasar(rellenar(new Uint8Array(bw * bh), bw, bh, b.rings, x0, y0, res), bw, bh, x0, y0, res, PIECE);
    for (let py = 0; py < bh; py++) {
      for (let px = 0; px < bw; px++) if (d(x0 + (px + 0.5) / res, y0 + (py + 0.5) / res) > 0) all[(y0 * res + py) * w + x0 * res + px] = 255;
    }
    if (RIVERSIDE.includes(b.key)) rellenar(south, w, h, b.rings, 0, 0, res);
  }
  const cityField = field(w, h, all);
  const city = (x, y) => readField(cityField, x * res - 0.5, y * res - 0.5) / res;
  const riverside = field(w, h, south);
  // La provincia, sin lo que ocupan el Riachuelo y el Matanza.
  const land = rellenar(sheet(), w, h, [LAND.map(here)], 0, 0, res);
  const matanza = MATANZA.map(here);
  const roads = ROADS.map((r) => r.map(here));
  const [tipX, tipY] = here([74, 228]); // la punta de Villa Riachuelo
  for (let i = 0; i < land.length; i++) {
    const [x, y] = [((i % w) + 0.5) / res, (Math.floor(i / w) + 0.5) / res];
    if (riverside.d[i] > -2.9 * res && y > tipY - 72 && x > tipX - 1) land[i] = 0;
    else if (x < tipX + 6 && y > tipY - 4 && near(matanza, x, y) < 1.5) land[i] = 0;
  }
  const shore = amasar(land, w, h, 0, 0, res, { punta: 1.6 });

  /** Un cartel: el texto, centrado en ese punto (medido desde la esquina de la ciudad), y la caja que hay que dejarle libre. */
  const label = (text, cap, at) => {
    const [cx, y] = here(at);
    const half = textWidth(text, cap) / 2 + 2;
    return { d: letters(text, cap, cx, y), box: [cx - half, y - 2, cx + half, y + cap + 3] };
  };
  const river = label('RÍO DE LA PLATA', 5, [282, 58]);
  const province = [label('PROVINCIA DE', 4.2, [-74, 138]), label('BUENOS AIRES', 4.2, [-74, 145.5])];
  const inProvince = (x, y) => Math.max(...province.map((l) => l.d(x, y)));
  const taken = (x, y, m) => province.some(({ box: [a, b, c, e] }) => x > a - m && x < c + m && y > b - m && y < e + m) || roads.some((r) => near(r, x, y) < m + 0.8);

  // Arbolitos y casas de la provincia, desparramados.
  const CELL = 6;
  const cols = Math.ceil(W / CELL);
  const things = new Map();
  for (let j = 0; j * CELL < H; j++) {
    for (let i = 0; i < cols; i++) {
      const r = (n) => hash(i, j, 700 + n);
      const [x, y] = [(i + range(r(1), 0.2, 0.8)) * CELL, (j + range(r(2), 0.2, 0.8)) * CELL];
      const woods = fbm(x, y, 46, 2, 77);
      if (r(0) > 0.34 + 0.9 * woods || shore(x, y) < 3.4 || city(x, y) > -5.2) continue;
      const size = range(r(3), 1.1, 2.1);
      if (taken(x, y, size + 0.8)) continue;
      const house = r(4) < 0.24 - 0.5 * woods;
      things.set(j * cols + i, { x, y, r: house ? 1.9 : size, house, turn: range(r(5), -0.5, 0.5), tone: r(6), seed: i * 31 + j });
    }
  }
  const TREES = ['#5f9443', '#74a94c', '#4f8440', '#8bb552'].map(hex);
  const ROOFS = ['#d9694a', '#c9563f', '#e08a52', '#b8574d'].map(hex);
  /** Qué hay en ese punto: el árbol o la casa, y qué tan adentro. */
  const thingAt = (x, y) => {
    const [ci, cj] = [Math.floor(x / CELL), Math.floor(y / CELL)];
    let best = null;
    for (let j = cj - 1; j <= cj + 1; j++) {
      for (let i = ci - 1; i <= ci + 1; i++) {
        const t = things.get(j * cols + i);
        if (!t) continue;
        const [dx, dy] = [x - t.x, y - t.y];
        let d;
        if (t.house) {
          const [u, v] = [dx * Math.cos(t.turn) + dy * Math.sin(t.turn), -dx * Math.sin(t.turn) + dy * Math.cos(t.turn)];
          d = Math.min(1.75 - Math.abs(u), 1.25 - Math.abs(v));
          if (!best || d > best.d) best = { d, t, ridge: 1 - Math.abs(v) / 1.25 };
        } else {
          d = t.r * (1 + 0.12 * noise(Math.atan2(dy, dx) * 1.6 + 9, t.seed, 5)) - Math.hypot(dx, dy);
          if (!best || d > best.d) best = { d, t };
        }
      }
    }
    return best;
  };

  const [deep, blue, light, foam] = ['#2f74b8', '#3f8bcb', '#6db0e2', '#d9effa'].map(seen);
  const [grass, dry, sand] = ['#8fb45a', '#a9c06a', '#dcc68c'].map(seen);
  const [asphalt, floor, cream, ink] = ['#a39aa5', '#33253c', '#fff4d6', '#e4f3fb'].map(seen);

  return clayOf(W, H, { front: true }).render((x, y) => {
    const inCity = city(x, y);
    // La sombra que hacen las piezas de los barrios en lo que tienen al lado.
    const under = inCity > -4 ? 1 - 0.42 * smooth(-1.9, 0.2, city(x - 0.75, y - 0.9)) : 1;
    if (inCity > -0.5) return { h: 0, color: floor };
    const inLand = shore(x, y);
    if (inLand > 0) {
      const skin = 0.5 * (0.6 * knead(x * 1.6, y * 1.6, 811) + 0.6 * thumb(x * 1.6, y * 1.6, 813, 11, 0.4));
      const text = inProvince(x, y);
      if (text > 0) return { h: 1.4 + 0.5 * roundEdge(text, 0.4), color: cream, shade: under, shine: 0.1 };
      const thing = thingAt(x, y);
      if (thing && thing.d > 0) {
        const { d, t, ridge } = thing;
        if (t.house) return { h: 1.6 + 1.1 * ridge + 0.4 * roundEdge(d, 0.3), color: ROOFS[Math.floor(t.tone * 4)], shine: 0.15 };
        return { h: 1.4 + t.r * 0.95 * roundEdge(d, t.r) + 0.3 * noise(x * 1.3, y * 1.3, t.seed), color: TREES[Math.floor(t.tone * 4)], shine: 0.12 };
      }
      const cast = thingAt(x - 0.7, y - 0.85);
      const shade = under * (1 - 0.4 * (cast ? smooth(-0.7, 0.3, cast.d) : 0)) * (1 - 0.35 * smooth(-0.35, 0.1, inProvince(x - 0.4, y - 0.5)));
      // La General Paz bordea la ciudad por el oeste; los accesos salen de ahí.
      const ring = y < tipY - 6 && (x < tipX + 3 || y < CITY.marginY + 16) ? 0.75 - Math.abs(inCity + 1.6) : -9;
      const road = Math.max(ring, ...roads.map((r) => 0.62 - near(r, x + 0.4 * noise(x / 9, y / 9, 61), y)));
      if (road > 0 && inLand > 1) return { h: 1.05 + 0.1 * roundEdge(road, 0.3), color: asphalt, shade: shade * lerp(0.88, 1, smooth(0, 0.25, road)) };
      const patch = smooth(-0.35, 0.5, fbm(x, y, 34, 3, 821));
      const color = mixColor(mixColor(grass, dry, patch), sand, smooth(1.5, 0.5, inLand));
      return { h: 1.25 * roundEdge(inLand, 1.5) + skin, color, shade, shine: 0.08 };
    }
    // El río: choricitos de agua, uno al lado del otro, que serpentean.
    const sway = 3.4 * noise(x / 34, y / 30, 901) + 0.9 * noise(x / 9, y / 9, 903);
    const v = (y + sway) / 4.6;
    const row = Math.floor(v);
    const k = v - row;
    const roll = Math.sqrt(Math.max(0, 1 - (2 * k - 1) ** 2));
    const tone = hash(row, 0, 907);
    const shadow = 1 - 0.35 * smooth(-1.8, 0.3, shore(x - 0.6, y - 0.8));
    const text = river.d(x, y);
    if (text > 0) return { h: 0.9 + 0.5 * roundEdge(text, 0.4), color: ink, shine: 0.2 };
    // Espuma: rollitos claros sobre la cresta, salteados y curvos.
    const cell = Math.floor((x + tone * 40) / 17);
    const fx = x + tone * 40 - (cell + 0.5) * 17;
    const long = range(hash(cell, row, 912), 1.6, 3.2);
    const t = clamp(fx, -long, long);
    const curl = hash(cell, row, 911) < 0.3 ? 0.5 * (1 - 0.45 * (t / long) ** 2) - Math.hypot(fx - t, (k - 0.36) * 4.6 - 0.09 * t * t) : -1;
    const dark = 1 - 0.3 * smooth(-0.35, 0.1, river.d(x - 0.4, y - 0.5));
    if (curl > 0) return { h: 0.75 + 0.3 * roundEdge(curl, 0.25), color: foam, shade: under * shadow, shine: 0.2 };
    const color = mixColor(mixColor(deep, blue, smooth(0.05, 0.6, roll)), light, (0.15 + 0.4 * tone) * smooth(0.5, 1, roll));
    return { h: 0.8 * roll + 0.3 * knead(x * 1.5, y * 1.5, 917), color, shade: under * shadow * dark, shine: 0.3 };
  });
}

// ================================================================== lo que anda por el río

/** Velerito: el casco, el palo y dos velas. */
const velero = () =>
  model(13, 14, [
    { d: poly([[7.1, 2.4], [7.1, 9.1], [11.2, 9.1]], 0.35), color: hex('#ffffff'), tall: 0.8, bevel: 0.7, skin: 0.6 },
    { d: poly([[5.9, 1.6], [5.9, 9.1], [2.2, 9.1]], 0.35), color: hex('#ff7a5c'), tall: 0.9, bevel: 0.7, skin: 0.6 },
    { d: stick(6.5, 1, 6.5, 10.6, 0.3), color: hex('#8a5a3a'), tall: 0.5, bevel: 0.3, skin: 0 },
    { d: cut(ball(6.5, 9.8, 5.6, 3.1), box(6.5, 7.6, 7, 2.6, 0)), color: (x, y) => (y < 11 ? hex('#fdf6e6') : hex('#d9503f')), tall: 1.2, bevel: 1, shine: 0.3 },
  ], { zoom: 2, seed: 960 });

/** Lancha de paseo, con techo a rayas y dos pasajeros con gorra. */
const lancha = () =>
  model(17, 11, [
    { d: box(8, 2.6, 4.4, 0.9, 0.6), color: (x) => (Math.floor(x / 1.45) % 2 ? hex('#ffffff') : hex('#f2b134')), tall: 0.9, bevel: 0.6, skin: 0.3 },
    { d: join(0, stick(4.6, 3, 4.6, 6.6, 0.28), stick(8, 3, 8, 6.6, 0.28), stick(11.4, 3, 11.4, 6.6, 0.28)), color: hex('#6b7280'), tall: 0.4, bevel: 0.3, skin: 0 },
    { d: join(0.2, cut(ball(6.3, 5.3, 1.05), box(6.3, 6.3, 2, 0.9, 0)), box(7.2, 5.25, 0.75, 0.22, 0.2)), color: hex('#d9503f'), tall: 1, bevel: 0.8, skin: 0.1 },
    { d: join(0.2, cut(ball(9.7, 5.3, 1.05), box(9.7, 6.3, 2, 0.9, 0)), box(10.6, 5.25, 0.75, 0.22, 0.2)), color: hex('#4c6fd0'), tall: 1, bevel: 0.8, skin: 0.1 },
    { d: join(0, ball(6.3, 5.7, 0.95), ball(9.7, 5.7, 0.95)), color: hex('#f0b98d'), tall: 0.8, bevel: 0.8, skin: 0.2 },
    { d: poly([[1.7, 7.1], [15.6, 6.7], [13.3, 9.3], [2.9, 9.3]], 0.6), color: (x, y) => (y < 7.8 ? hex('#fdf6e6') : hex('#2f9e8f')), tall: 1.2, bevel: 1, shine: 0.3 },
  ], { zoom: 2, seed: 962 });

await generar({
  script: import.meta.url,
  carpeta: 'mapa',
  recortar: true,
  zoom: { cosas: 2, ...Object.fromEntries(groups.map((_, i) => [`barrios-${i + 1}`, 2])) },
  pieces: { base },
  atlases: {
    ...Object.fromEntries(groups.map((g, i) => [`barrios-${i + 1}`, Object.fromEntries(g.list.map(({ b, k }) => [b.key, () => barrio(b, k)]))])),
    cosas: { velero, lancha },
  },
});
