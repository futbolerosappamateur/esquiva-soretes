// Dibuja el piso de plastilina del juego (no sale de ningún dibujo: es todo por cuentas).
//
//   npm run suelo              → public/assets/suelo/*.webp (cada pieza en su proceso)
//   npm run suelo -- vereda    → sólo esa pieza (vereda, calle, cruce, final, detalles, floja, hojas, hojas-tapa, pisados)
//   npm run suelo -- --rapido  → una pasada rápida, sólo en ×4 y con los bordes sin suavizar (para probar)
//
// Las baldosas respetan la grilla del juego (LAYOUT.tileW × LAYOUT.tileH = 16 × 8 u), así
// las flojas coinciden con el dibujo. Cada pieza sale en dos detalles, ×4 y ×6 píxeles
// por unidad: el juego baja el que necesita la pantalla.
//
// Hace falta Python con Pillow para escribir los .webp (como en npm run logo).
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import pngjs from 'pngjs';
import { Clay, clamp, fbm, hash, hex, insideBox, lerp, mixColor, noise, range, roundEdge, smooth } from './plastilina.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'public', 'assets', 'suelo');
const FAST = process.argv.includes('--rapido');
const SCALES = FAST ? [4] : [4, 6];
/** Muestras por unidad: 12 se dividen justo en ×4 y ×6. */
const SAMPLES = FAST ? 4 : 12;
const clayOf = (w, h, opts = {}) => new Clay(w, h, { samples: SAMPLES, ...opts });

// Medidas del juego (config/constants.ts y config/balance.ts).
const TILE = 16; // en el piso son cuadradas; en la pantalla, 16 × 8
const SIDEWALK = { top: 128, bottom: 214 };
const CURB_H = 6;
const STREET_TOP = 220;
/** La calle empieza un poco antes, tapada por el cordón, para que no quede una línea entre los dos. */
const STREET_LAP = 2;
const PERIOD = 320; // ancho repetible: 20 baldosas
/** Columnas de más a la derecha (repiten las primeras): cada tramo se mete debajo del siguiente. */
const LAP = 2;
/** Las calles que cruzan empiezan en y = 56 (de ahí salen los autos); más arriba, lo que se ve allá lejos. */
const ROAD_TOP = 56;
const FAR = 16;
const CROSSING = { w: 140, top: ROAD_TOP - FAR, inset: 18, walk0: 142, walk1: 206 };
const FINAL = { w: 112, top: ROAD_TOP - FAR, inset: 18, walk0: 144, walk1: 206 };

const C = {
  tiles: ['#c9bca2', '#cfc3ab', '#c2b498', '#cbbb9c', '#c5b9a6', '#c8b89d'].map(hex),
  grout: hex('#978a72'),
  concrete: hex('#b9b3a7'),
  tactile: hex('#c99f48'),
  curb: ['#bdb6a9', '#b2aba0', '#c3bbac', '#b7aea1'].map(hex),
  cobbles: ['#7f7870', '#736d68', '#8a8178', '#786f66', '#706d6e'].map(hex),
  cobbleGap: hex('#4b433d'),
  paint: hex('#d8d2c4'),
  iron: hex('#6f6d70'),
  // Gris y no marrón: en el piso, marrón es sólo un sorete.
  dirt: hex('#6e6a66'),
  // El aire de la distancia.
  haze: hex('#a9b8c4'),
};

// ================================================================== el material

/** Superficie amasada: ondas grandes, abolladuras de dedos y granito fino. */
function knead(x, z, seed, amount = 1, width = 0) {
  return amount * (0.3 * fbm(x, z, 9, 2, seed, width) + 0.11 * fbm(x, z, 2.1, 2, seed + 7, width));
}

/** Huellas: algún dedo apoyado, con sus rayitas. `cells` = tamaño de la zona donde cae cada uno. */
function thumb(x, z, seed, cell = 13, chance = 0.4, width = 0) {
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
function pits(x, z, seed, cell = 3.4, chance = 0.5, width = 0) {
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

/** Piedritas redondas sueltas: distancia al borde de la más cercana (positiva adentro), en unidades. */
function pebbles(x, z, seed, cell = 2.6, chance = 0.55) {
  const cx = Math.floor(x / cell);
  const cz = Math.floor(z / cell);
  let best = -9;
  for (let j = cz - 1; j <= cz + 1; j++) {
    for (let i = cx - 1; i <= cx + 1; i++) {
      if (hash(i, j, seed) > chance) continue;
      const px = (i + range(hash(i, j, seed + 1), 0.15, 0.85)) * cell;
      const pz = (j + range(hash(i, j, seed + 2), 0.15, 0.85)) * cell;
      const r = range(hash(i, j, seed + 3), 0.45, 1.05);
      const wob = 1 + 0.2 * noise((x - px) / r + i, (z - pz) / r + j, seed + 4);
      best = Math.max(best, r * wob - Math.hypot(x - px, (z - pz) * range(hash(i, j, seed + 5), 0.8, 1.2)));
    }
  }
  return best;
}

/** Una baldosa lisa, un poco despareja: canto redondeado, apenas inclinada, tono propio. */
function tileAt(x, z, seed, { cols = 0, width = 0, dirt = 1 } = {}) {
  const i = Math.floor(x / TILE);
  const j = Math.floor(z / TILE);
  const k = cols ? ((i % cols) + cols) % cols : i;
  const rnd = (n) => hash(k, j, seed + n);
  // El borde no es recto: se corre un poquito, distinto en cada lugar.
  const wx = 0.42 * fbm(x, z, 5, 2, seed + 31, width);
  const wz = 0.42 * fbm(x, z, 5, 2, seed + 37, width);
  const a = range(rnd(1), -0.022, 0.022);
  const lx0 = x + wx - (i + 0.5) * TILE - range(rnd(2), -0.22, 0.22);
  const lz0 = z + wz - (j + 0.5) * TILE - range(rnd(3), -0.22, 0.22);
  const lx = lx0 * Math.cos(a) + lz0 * Math.sin(a);
  const lz = -lx0 * Math.sin(a) + lz0 * Math.cos(a);
  const half = range(rnd(4), 7.42, 7.62);
  const d = insideBox(lx, lz, half, half, 1.7);
  const edge = roundEdge(d, 1.5);
  const surface = knead(x, z, seed + 50, 1.5, width) + 1.35 * thumb(x, z, seed + 60, 16, 0.36, width) + pits(x, z, seed + 70, 3.4, 0.4, width);
  const tilt = lx * range(rnd(5), -0.022, 0.022) + lz * range(rnd(6), -0.022, 0.022);
  const h = 0.95 * edge + range(rnd(7), -0.16, 0.16) + tilt + surface * edge;
  const base = C.tiles[Math.floor(rnd(8) * C.tiles.length)];
  // Manchado suave y algo de tierra hacia las juntas.
  const mottled = 0.075 * fbm(x, z, 11, 3, seed + 80, width);
  const tone = 1 + mottled + range(rnd(9), -0.045, 0.035);
  const grime = dirt * 0.22 * Math.exp(-Math.max(0, d) / 0.8);
  let color = mixColor(base, C.grout, grime).map((c) => clamp(c * tone));
  let shade = lerp(0.74, 1, smooth(-0.5, 0.9, d));
  if (d < 0) color = mixColor(color, C.grout, smooth(0, -0.22, d));
  return { h, color, shade, shine: 0.05 * edge, d };
}

/** Adoquines: filas de piedras redondeadas de distinto largo, corridas entre sí. */
function cobbleRows({ seed, width, rowH, minW = 9.5, maxW = 15.5 }) {
  const rows = new Map();
  const row = (j) => {
    if (rows.has(j)) return rows.get(j);
    const cuts = [];
    let x = hash(j, 1, seed) * 10;
    const first = x;
    while (x < first + width - minW) {
      cuts.push(x);
      x += range(hash(cuts.length, j, seed + 5), minW, maxW);
    }
    // La última se ajusta para cerrar justo con la primera.
    const last = cuts.at(-1);
    if (first + width - last < minW * 0.8) cuts.pop();
    rows.set(j, cuts);
    return cuts;
  };
  return (x, z) => {
    const j = Math.floor(z / rowH);
    const cuts = row(j);
    const px = cuts[0] + ((((x - cuts[0]) % width) + width) % width);
    let k = cuts.length - 1;
    while (k > 0 && cuts[k] > px) k--;
    const x0 = cuts[k];
    const x1 = k + 1 < cuts.length ? cuts[k + 1] : cuts[0] + width;
    return { j, k, lx: px - (x0 + x1) / 2, lz: z - (j + 0.5) * rowH, halfW: (x1 - x0) / 2, halfH: rowH / 2 };
  };
}

function cobbleAt(x, z, layout, seed, width = 0) {
  const wx = 0.8 * fbm(x, z, 6, 2, seed + 11, width);
  const wz = 0.8 * fbm(x, z, 6, 2, seed + 17, width);
  const s = layout(x + wx, z + wz);
  const rnd = (n) => hash(s.k + 1, s.j, seed + n);
  const d = insideBox(s.lx, s.lz, s.halfW - range(rnd(1), 0.55, 0.95), s.halfH - range(rnd(2), 0.55, 0.95), range(rnd(3), 2.6, 4));
  const edge = roundEdge(d, 3.4);
  const tilt = s.lx * range(rnd(4), -0.045, 0.045) + s.lz * range(rnd(5), -0.045, 0.045);
  const h = 2.1 * edge + range(rnd(6), -0.3, 0.3) + tilt * edge + knead(x, z, seed + 40, 1.15, width) * edge + thumb(x, z, seed + 60, 13, 0.3, width) * edge;
  const base = C.cobbles[Math.floor(rnd(7) * C.cobbles.length)];
  const tone = range(rnd(8), 0.9, 1.08) + 0.07 * fbm(x, z, 5, 2, seed + 90, width);
  let color = base.map((c) => clamp(c * tone));
  let shade = lerp(0.5, 1, smooth(-0.6, 1.8, d));
  if (d < 0) color = mixColor(color, C.cobbleGap, smooth(0.05, -0.35, d));
  if (d < 0) shade *= 0.9;
  return { h, color, shade, shine: 0.24 * smooth(0.3, 2.4, d), d };
}

/** Cemento alisado con la llana (las rampas de las esquinas, los remiendos). */
function concreteAt(x, z, seed, base = C.concrete) {
  const sweep = 0.05 * noise(x / 1.1 + z / 7, z / 9, seed + 3);
  const h = knead(x, z, seed, 0.75) + sweep + thumb(x, z, seed + 9, 15, 0.35);
  const tone = 1 + 0.06 * fbm(x, z, 8, 3, seed + 21);
  return { h, color: base.map((c) => clamp(c * tone)), shade: 1, shine: 0.05 };
}

/** Piedras del cordón: la cara de arriba, el canto redondeado y el frente en sombra. */
function curbStones(seed, width) {
  const cuts = [];
  let x = 0;
  while (x < width - 22) {
    cuts.push(x);
    x += range(hash(cuts.length, 3, seed), 26, 38);
  }
  return cuts;
}
function curbAt(x, y, cuts, seed, width) {
  const px = ((x % width) + width) % width;
  let k = cuts.length - 1;
  while (k > 0 && cuts[k] > px) k--;
  const x0 = cuts[k];
  const x1 = k + 1 < cuts.length ? cuts[k + 1] : width;
  const wob = 0.35 * fbm(x, y * 3, 4, 2, seed + 5, width);
  const dEnd = Math.min(px - x0, x1 - px) - 0.35 + wob * 0.5;
  // 0 = mira para arriba; 1 = mira a la calle.
  const turn = smooth(2, 3.4, y + wob * 0.6);
  const back = smooth(0, 0.7, y + wob * 0.3);
  const end = roundEdge(dEnd, 1.5);
  const side = px - x0 < x1 - px ? -1 : 1;
  const nx = side * (1 - end) * 0.9;
  const normal = [nx, turn * 1.5 - (1 - back) * 0.5, lerp(1, 0.32, turn)];
  const h = knead(x, y * 2, seed + 20, 1, width) * 0.8 + thumb(x, y * 2, seed + 30, 16, 0.4, width);
  const rnd = hash(k, 9, seed);
  const base = C.curb[Math.floor(rnd * C.curb.length)];
  const tone = range(hash(k, 10, seed), 0.95, 1.04) + 0.06 * fbm(x, y * 2, 6, 2, seed + 41, width);
  const foot = smooth(CURB_H, CURB_H - 1.7, y);
  const gap = smooth(-0.05, 0.75, dEnd);
  return {
    h,
    normal,
    color: mixColor(C.grout, base, gap).map((c) => clamp(c * tone)),
    shade: lerp(0.5, 1, gap) * lerp(0.62, 1, foot) * lerp(0.75, 1, back),
    shine: 0.12 * gap * (1 - turn),
  };
}

// ================================================================== las piezas

const curbCuts = curbStones(500, PERIOD);
const streetRows = cobbleRows({ seed: 700, width: PERIOD, rowH: 12.5 });

const pieces = {
  /** Vereda y cordón: se repite cada 320 u desde el comienzo de cada cuadra. */
  vereda() {
    const h = SIDEWALK.bottom + CURB_H - SIDEWALK.top;
    return clayOf(PERIOD + LAP, h).render((x, y) => {
      if (y >= SIDEWALK.bottom - SIDEWALK.top) return curbAt(x, y - (SIDEWALK.bottom - SIDEWALK.top), curbCuts, 510, PERIOD);
      const p = tileAt(x, y * 2, 100, { cols: PERIOD / TILE, width: PERIOD });
      // La sombra de las casas al pie de la pared, y la junta con el cordón.
      const wall = lerp(0.62, 1, smooth(-1, 5.5, y + 0.5 * noise(x / 9, 0, 77, Math.round(PERIOD / 9))));
      const curb = lerp(0.72, 1, smooth(0, 1, SIDEWALK.bottom - SIDEWALK.top - y));
      return { ...p, shade: p.shade * wall * curb };
    });
  },

  /** Calle de adoquines: corrida por todo el nivel, sin cortes en las esquinas. */
  calle() {
    return clayOf(PERIOD + LAP, 270 - STREET_TOP + STREET_LAP).render((x, py) => {
      const y = py - STREET_LAP;
      const p = cobbleAt(x, y * 2 + 3, streetRows, 720, PERIOD);
      // La sombra que tira el cordón.
      return { ...p, shade: p.shade * lerp(0.5, 1, smooth(-0.5, 3.6, y)) };
    });
  },

  /** Esquina con semáforo: la calle que cruza, sus veredas con rampa y la senda peatonal. */
  cruce: () => crossing(CROSSING, 40, true),
  /** Última esquina del nivel (sin tránsito). */
  final: () => crossing(FINAL, 41, false),
};

/** Adonde se pierde la calle: las copas de la cuadra siguiente y, atrás, algún edificio, lavados por la distancia. */
function farEnd(width, seed) {
  // Dos hileras de copas pegadas: la de atrás, más alta y más lavada.
  const row = (n, up, haze, salt) =>
    Array.from({ length: n }, (_, k) => ({
      x: ((k + range(hash(k, 1, seed + salt), 0.15, 0.85)) / n) * width,
      y: FAR - up - range(hash(k, 2, seed + salt), 0, 2.4),
      r: range(hash(k, 3, seed + salt), 4.4, 6.6),
      tone: range(hash(k, 4, seed + salt), -0.035, 0.04),
      haze,
    })).sort((a, b) => a.y - b.y);
  const trees = [...row(Math.round(width / 6), 5, 0.62, 0), ...row(Math.round(width / 5), 1.4, 0.42, 20)];
  const towers = Array.from({ length: 5 }, (_, k) => ({ x: ((k + range(hash(k, 5, seed), 0.2, 0.8)) / 5) * width, half: range(hash(k, 6, seed), 5, 9), top: range(hash(k, 7, seed), 1.5, 6), tone: range(hash(k, 8, seed), -0.03, 0.04) }));
  return (x, y) => {
    for (let k = trees.length - 1; k >= 0; k--) {
      const t = trees[k];
      const r = t.r * (1 + 0.16 * noise(x / 2.3, y / 2.3, seed + k));
      const d = r - Math.hypot(x - t.x, (y - t.y) * 1.15);
      if (d <= 0) continue;
      const color = mixColor(hex('#6a8060'), C.haze, t.haze).map((c) => clamp(c + t.tone));
      // Cada copa hace un poco de sombra sobre la de al lado.
      return { h: Math.sqrt(Math.max(0, r * r - (r - d) ** 2)) * 0.5 + 0.55 * noise(x / 1.4, y / 1.1, seed + 50), color, a: smooth(0, 0.3, d), shade: lerp(0.8, 0.95, smooth(0, 1.6, d)), shine: 0.02 };
    }
    for (const b of y < FAR ? towers : []) {
      const d = Math.min(b.half - Math.abs(x - b.x), y - b.top);
      if (d > 0) return { h: 0.6 * roundEdge(d, 0.8), color: mixColor(hex('#9a9aa0'), C.haze, 0.6).map((c) => clamp(c + b.tone)), a: 1, shade: 0.95 };
    }
    return null;
  };
}

function crossing(def, seed, lanes) {
  const H = STREET_TOP - def.top;
  const L = def.inset;
  const R = def.w - def.inset;
  const rows = cobbleRows({ seed: seed * 7, width: 400, rowH: 12.5 });
  const wy = (worldY) => worldY - def.top;
  const walk0 = wy(def.walk0);
  const walk1 = wy(def.walk1);
  const facade = wy(SIDEWALK.top);
  const curbTop = wy(SIDEWALK.bottom);
  const far = farEnd(def.w, seed * 11);
  const road = (x, y) => {
    const z = y * 2;
    // Entre los edificios hay más sombra; al fondo se le suma la de los árboles de allá.
    const deep = lerp(0.8, 1, smooth(facade - 30, facade + 7, y)) * lerp(0.62, 1, smooth(FAR, FAR + 5, y));
    const left = x < L;
    const fromRoad = left ? L - x : x - R;
    const onWalk = smooth(walk0 + 3, walk0 + 9, y) * smooth(walk1 - 3, walk1 - 9, y);

    // Distancia a la calzada contando la punta redondeada de la esquina.
    const corner = y > curbTop ? 4 - Math.hypot(Math.max(0, 4 - fromRoad), Math.max(0, y - (STREET_TOP - def.top) + 4)) : fromRoad;
    if (fromRoad > 0 && corner > 0) {
      // Frente del cordón principal, que dobla en la esquina.
      if (y >= curbTop) {
        const c = curbAt(left ? x : x + 160, y - curbTop, curbCuts, 510, PERIOD);
        const turn = smooth(3.4, 0.4, corner) * smooth(6, 1, fromRoad);
        return { ...c, shade: c.shade * lerp(1, left ? 0.72 : 0.95, turn) };
      }
      if (fromRoad < 3) {
        // Cordón de la calle que cruza: la cara de arriba y el frente que da a la calzada. En la senda baja y hace de rampa.
        const stone = Math.floor((y + 4) / 22);
        const dEnd = Math.min((y + 4) % 22, 22 - ((y + 4) % 22));
        const base = C.curb[Math.floor(hash(stone, left ? 1 : 2, seed) * C.curb.length)];
        const p = concreteAt(x, z, seed + 60, mixColor(base, C.concrete, onWalk));
        const gap = lerp(smooth(0, 0.5, dEnd), 1, onWalk);
        const wall = smooth(1.5, 0.7, fromRoad) * lerp(1, 0.25, onWalk);
        const back = smooth(3.1, 2.5, fromRoad);
        // A la izquierda de la calzada el frente mira a la derecha (en sombra); a la derecha, al sol.
        const normal = [(left ? 1.5 : -1.1) * wall, 0, lerp(1, 0.35, wall)];
        return { ...p, normal, shade: deep * lerp(0.6, 1, gap) * lerp(0.72, 1, back) * lerp(1, left ? 0.78 : 1, wall), shine: 0.1 * (1 - wall) };
      }
      // Vereda de la esquina: cemento alisado en paños, con las baldosas de puntitos junto a la rampa.
      const p = concreteAt(x, z, seed + (left ? 70 : 80));
      const panel = 21;
      const dJoint = Math.min(y % panel, panel - (y % panel));
      const joint = smooth(0.15, 0.6, dJoint);
      const outer = left ? x : def.w - x;
      const seam = smooth(0.1, 0.7, outer);
      let h = p.h + 0.9 * roundEdge(Math.min(dJoint * 2, outer, fromRoad - 3 + 0.8), 1.2);
      let color = p.color;
      let shade = deep * lerp(0.62, 1, joint) * lerp(0.62, 1, seam);
      // Podotáctil: una franja amarilla con botones, delante de la rampa.
      const strip = insideBox(fromRoad - 7, (y - (walk0 + walk1) / 2) * 2, 3.1, walk1 - walk0 - 12, 0.8);
      if (strip > -0.6) {
        const t = smooth(-0.1, 0.15, strip);
        const bx = ((fromRoad - 3.9) % 2.07) - 1.03;
        const bz = ((z % 2.9) + 2.9) % 2.9 - 1.45;
        const dot = Math.max(0, 1 - (bx * bx + bz * bz) / 0.62);
        color = mixColor(color, C.tactile.map((c) => c * (1 + 0.06 * noise(x / 3, z / 3, seed + 5))), t);
        h += t * (0.35 * roundEdge(strip, 0.7) + 0.5 * Math.sqrt(dot));
        shade *= lerp(1, lerp(0.7, 1, smooth(-0.6, 0.5, Math.abs(strip))), 1);
      }
      return { h, color, shade: shade * lerp(0.72, 1, smooth(0, 1, curbTop - y)), shine: 0.05 };
    }

    // La calzada. Al pie, el badén de cemento que sigue la línea del cordón.
    if (y > curbTop - 0.6) {
      const t = (y - curbTop + 0.6) / (CURB_H + 0.6);
      const p = concreteAt(x, z, seed + 90, C.concrete.map((c) => c * 0.84));
      const dip = -1.5 * Math.sin(clamp(t) * Math.PI);
      const ends = lerp(0.72, 1, smooth(-3, 1, Math.min(x - L, R - x)));
      // Juntas cada tanto y una línea de humedad en el fondo.
      const dJoint = Math.abs((((x - L) % 26) + 26) % 26 - 13);
      const damp = 1 - 0.16 * smooth(0.28, 0, Math.abs(t - 0.52 + 0.06 * noise(x / 9, 0, seed + 95)));
      return { ...p, h: p.h + dip, shade: damp * ends * lerp(0.66, 1, smooth(0, 0.35, dJoint)) * lerp(0.72, 1, smooth(0, 0.12, t)) * lerp(0.66, 1, smooth(1, 0.84, t)) };
    }
    const p = cobbleAt(x, z, rows, seed + 100);
    const gutter = lerp(0.6, 1, smooth(-0.3, 2.6, Math.min(x - L, R - x)));
    let out = { ...p, shade: p.shade * deep * gutter };
    // Pintura: tiras de plastilina blanca apoyadas sobre los adoquines (se les nota lo de abajo).
    const paint = (d, strength = 1) => {
      if (d <= -0.5) return;
      const wear = smooth(0.62, 0.3, fbm(x, z, 5, 3, seed + 130));
      const t = smooth(-0.05, 0.2, d) * strength * lerp(0.86, 1, wear);
      const tone = 1 + 0.05 * fbm(x, z, 6, 2, seed + 140);
      // Entre piedra y piedra la tira se hunde apenas, sin marcar el borde.
      const sag = smooth(-0.4, 3.6, p.d);
      out = {
        h: lerp(out.h, 0.75 * sag + 0.9 * roundEdge(d, 0.8) + knead(x, z, seed + 150, 1.1) + thumb(x, z, seed + 155, 12, 0.35), t),
        color: mixColor(out.color, C.paint.map((c) => clamp(c * tone * lerp(0.94, 1, sag))), t),
        shade: lerp(out.shade, deep * gutter * lerp(0.78, 1, smooth(0, 0.7, d)), t),
        shine: lerp(out.shine, 0.08, t),
      };
    };
    for (let sx = L + 4; sx < R - 4; sx += 9) {
      if (Math.abs(x - sx - 2.5) > 3.4) continue;
      const wob = 0.3 * noise(z / 7, sx, seed + 160);
      paint(insideBox(x - sx - 2.5 + wob, (y - (walk0 + walk1) / 2) * 2, 2.5, walk1 - walk0, 1));
    }
    if (lanes && Math.abs(x - (L + R) / 2) < 2) {
      for (let ly = FAR + 2; ly < curbTop - 10; ly += 16) {
        if (ly + 8 > walk0 - 6 && ly < walk1 + 6) continue;
        paint(insideBox(x - (L + R) / 2, (y - ly - 4) * 2, 1, 8, 0.7), 0.9);
      }
    }
    return out;
  };
  return clayOf(def.w, H).render((x, y) => {
    const back = y < FAR + 4 ? far(x, y) : null;
    if (back && (y < FAR || back.a >= 1)) return back;
    if (y < FAR) return null;
    // Cuanto más lejos, más lavado por el aire.
    const p = road(x, y);
    const haze = 0.42 * smooth(facade - 4, FAR, y);
    return p && haze > 0 ? { ...p, color: mixColor(p.color, C.haze, haze), shine: (p.shine ?? 0) * (1 - haze) } : p;
  });
}

// ================================================================== detalles sueltos

/** Distancia a una línea quebrada (en el piso). */
function toLine(x, z, pts) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1];
    const [bx, bz] = pts[i];
    const t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
    best = Math.min(best, Math.hypot(x - lerp(ax, bx, t), z - lerp(az, bz, t)));
  }
  return best;
}

function crack(w, h, lines, seed, width = 0.3) {
  return clayOf(w, h).render((x, y) => {
    const z = y * 2;
    const wx = x + 0.45 * noise(x / 1.7, z / 1.7, seed);
    const wz = z + 0.45 * noise(x / 1.7, z / 1.7, seed + 1);
    const d = Math.min(...lines.map((l) => toLine(wx, wz, l.map(([px, py]) => [px, py * 2]))));
    // Se afina hacia las puntas.
    const taper = smooth(0, 2.4, x) * smooth(0, 2.4, w - x);
    const r = width * lerp(0.45, 1, taper) * (1 + 0.35 * noise(x / 2.2, z / 2.2, seed + 2));
    const core = smooth(r + 0.22, r - 0.12, d);
    // El labio de abajo a la derecha agarra la luz.
    const d2 = Math.min(...lines.map((l) => toLine(wx - 0.55, wz - 0.75, l.map(([px, py]) => [px, py * 2]))));
    const lip = smooth(r + 0.35, r, d2) * (1 - core);
    const a = Math.max(core * 0.62, lip * 0.35);
    if (a <= 0.01) return null;
    return { h: 0, color: mixColor(hex('#efe4c9'), hex('#6b5b43'), core > 0 ? core / Math.max(core, lip) : 0), a };
  });
}

function stain(w, h, color, seed, strength) {
  return clayOf(w, h).render((x, y) => {
    const dx = (x - w / 2) / (w / 2);
    const dy = (y - h / 2) / (h / 2);
    const d = Math.hypot(dx, dy) + 0.28 * fbm(x, y * 2, 4, 2, seed);
    const a = strength * smooth(0.95, 0.35, d);
    return a > 0.005 ? { h: 0, color, a } : null;
  });
}

/** Bollitos sueltos: chicles, cascotes, un papel. Cada uno, [x, y, radio, color, altura]. */
function lumps(w, h, items, seed, squash = 0.7) {
  return clayOf(w, h).render((x, y) => {
    const z = y * 2;
    let best = null;
    items.forEach(([cx, cy, r, color, tall = 1], k) => {
      const wob = 1 + 0.22 * noise(x / (r * 0.9) + k * 7, z / (r * 0.9), seed + k);
      const d = (r * wob - Math.hypot(x - cx, z - cy * 2)) / r;
      if (d <= -0.12) {
        // Sombrita de apoyo, corrida hacia abajo a la derecha.
        const s = smooth(0.1, -0.35, Math.hypot(x - cx - r * 0.35, z - cy * 2 - r * 0.6) / r - 1);
        const a = 0.34 * smooth(0, 1, s);
        if (a > 0.01 && (!best || best.a < a)) best = { h: 0, color: hex('#4a3c2a'), a };
        return;
      }
      const a = smooth(-0.12, 0.06, d);
      if (!best || best.a <= a) best = { h: tall * r * squash * roundEdge(d, 1), color: hex(color), a, shine: 0.1 };
    });
    return best && best.a > 0.01 ? best : null;
  });
}

const slab = (w, h, fn) => clayOf(w, h).render(fn);

const details = {
  crack1: () => crack(12, 5, [[[0.6, 1], [3, 2.3], [6, 1.4], [8, 3.2], [11.4, 4]]], 11),
  crack2: () => crack(10, 6, [[[0.6, 0.6], [4, 3], [9.4, 2.2]], [[4, 3], [5.2, 5.4]]], 12),
  bigCrack: () => crack(28, 9, [[[0.6, 2], [6, 4], [12, 3], [17, 6], [23, 5], [27.4, 8]], [[12, 3], [14, 0.6]], [[17, 6], [18.4, 8.4]]], 13, 0.44),
  stain1: () => stain(12, 5, hex('#6f6250'), 21, 0.3),
  stain2: () => stain(8, 4, hex('#5f6470'), 22, 0.26),
  gum: () => lumps(9, 4, [[1.5, 1.1, 0.95, '#a89a8c', 0.3], [6.2, 2.5, 1.05, '#b59c94', 0.3], [8, 0.9, 0.5, '#a89a8c', 0.3]], 23, 0.4),
  paper: () =>
    slab(6, 4, (x, y) => {
      const z = y * 2;
      const d = insideBox(x - 2.9 + 0.3 * noise(z / 2, 0, 31), z - 4 + 0.4 * noise(x / 2, 1, 32), 2.3, 2.7, 0.5);
      const a = smooth(-0.1, 0.12, d);
      const s = 0.3 * smooth(-1.1, 0, insideBox(x - 3.4, z - 5, 2.3, 2.7, 0.8));
      if (a <= 0.01) return s > 0.01 ? { h: 0, color: hex('#4a3c2a'), a: s } : null;
      return { h: 0.7 * Math.abs(noise(x / 1.6, z / 1.9, 33)) + 0.4 * roundEdge(d, 0.5), color: hex('#efece2'), a: Math.max(a, s) };
    }),
  butt: () =>
    slab(4, 2, (x, y) => {
      const d = insideBox(x - 2, y * 2 - 2, 1.7, 0.62, 0.45);
      const a = smooth(-0.08, 0.1, d);
      if (a <= 0.01) return null;
      return { h: 0.6 * roundEdge(d, 0.6), color: x > 2.7 ? hex('#d98a45') : hex('#efe9db'), a };
    }),
  /** Tapa de la llave del agua: hierro con rombos en relieve y su marco. */
  cover: () =>
    slab(16, 8, (x, y) => {
      const z = y * 2;
      const outer = insideBox(x - 8, z - 8, 7.6, 7.6, 1.1);
      const a = smooth(-0.05, 0.15, outer);
      if (a <= 0.01) return null;
      const lid = insideBox(x - 8, z - 8, 6.35, 6.35, 0.8);
      const gap = smooth(-0.28, -0.02, lid) * smooth(0.32, 0.06, lid);
      const u = (x + z) / 2.5;
      const v = (x - z) / 2.5;
      const rib = Math.max(smooth(0.3, 0.12, Math.abs(u - Math.round(u))), smooth(0.3, 0.12, Math.abs(v - Math.round(v))));
      const inLid = smooth(0.7, 1.1, lid);
      const h = 0.8 * roundEdge(outer, 0.9) - 0.6 * gap + 0.42 * rib * inLid + knead(x, z, 91, 0.5);
      const tone = 1 + 0.1 * fbm(x, z, 5, 2, 92);
      return { h, color: C.iron.map((c) => clamp(c * tone * (lid > 0 ? 1 : 1.14))), a, shade: lerp(1, 0.45, gap), shine: 0.35 };
    }),
  /** Remiendo de cemento donde faltaba una baldosa. */
  patch: () =>
    slab(16, 8, (x, y) => {
      const z = y * 2;
      const d = insideBox(x - 8 + 0.5 * noise(z / 4, 3, 41), z - 8 + 0.5 * noise(x / 4, 5, 42), 7.5, 7.5, 1.5);
      const a = smooth(-0.05, 0.25, d);
      if (a <= 0.01) return null;
      const p = concreteAt(x, z, 43, hex('#b9b3a6'));
      const sweep = 0.16 * Math.sin(Math.hypot(x - 2, z - 22) * 1.35) * smooth(0, 2, d);
      return { ...p, h: p.h + 0.75 * roundEdge(d, 1.4) + sweep, a, shade: lerp(0.68, 1, smooth(0, 0.8, d)) };
    }),
  /** Rejilla del desagüe, contra el cordón. */
  drain: () =>
    slab(14, 6, (x, y) => {
      const z = y * 2;
      const d = insideBox(x - 7, z - 6, 6.8, 5.8, 1);
      const a = smooth(-0.05, 0.15, d);
      if (a <= 0.01) return null;
      const inner = insideBox(x - 7, z - 6, 5.7, 4.6, 0.4);
      const bar = Math.abs(((x - 1.3) % 1.9) - 0.95);
      const slot = smooth(0.1, 0.3, inner) * smooth(0.62, 0.42, bar);
      return { h: 0.8 * roundEdge(d, 0.8) - 1.3 * slot, color: mixColor(C.iron.map((c) => c * 0.92), hex('#17120f'), slot), a, shade: lerp(1, 0.55, slot), shine: 0.3 * (1 - slot) };
    }),
  /** Baldosa que falta: se ve la tierra, con cascotes. */
  hole: () =>
    slab(16, 8, (x, y) => {
      const z = y * 2;
      const d = insideBox(x - 8 + 0.8 * noise(z / 3, 3, 51), z - 8 + 0.8 * noise(x / 3, 5, 52), 7.5, 7.5, 1.8);
      const a = smooth(-0.05, 0.3, d);
      if (a <= 0.01) return null;
      const stone = pebbles(x, z, 53);
      // Hundida: la pared de arriba y la de la izquierda quedan en sombra.
      const wall = smooth(0, 2.6, Math.min(z - 0.8, x - 0.6 + 1));
      const h = -1.6 * roundEdge(d, 1.6) + (stone > 0 ? 0.9 * roundEdge(stone, 0.7) : 0) + 0.6 * fbm(x, z, 2.6, 3, 54);
      return { h, color: mixColor(C.dirt, hex('#a5a099'), smooth(-0.05, 0.1, stone)), a, shade: lerp(0.42, 0.92, wall) * lerp(0.75, 1, Math.max(smooth(0, 0.1, stone), smooth(0, -0.5, stone))) };
    }),
  rubble: () => lumps(10, 4, [[1.3, 2.7, 1.05, '#c9bb99'], [4.8, 1.8, 0.95, '#b5a98f'], [7.3, 3, 0.62, '#c9bb99'], [9, 2.2, 0.5, '#a89c85'], [3.1, 3.4, 0.5, '#b5a98f']], 61),
  /** Línea donde frenan los autos en la esquina. */
  freno: () =>
    slab(100, 2, (x, y) => {
      const z = y * 2;
      const d = insideBox(x - 50, z - 2 + 0.3 * noise(x / 5, 0, 71), 49.7, 1.55, 0.7);
      const a = smooth(-0.05, 0.2, d) * lerp(0.86, 1, smooth(0.5, 0.1, fbm(x, z, 4, 2, 72)));
      return a > 0.01 ? { h: 0.7 * roundEdge(d, 0.7) + knead(x, z, 73, 1.1), color: C.paint, a: a * 0.95, shine: 0.08 } : null;
    }),
};

const loose = {
  /** Baldosa floja: levantada y torcida, con el hueco oscuro y el agua que espera abajo. */
  idle: () => looseTile(16, 10, { cx: 7.7, cy: 3.85, turn: -0.09, tilt: 0.1, lift: 1.3, water: 0.7 }),
  /** Ya pisada: hundida, y el agua sucia desparramada alrededor. */
  triggered: () => looseTile(20, 12, { cx: 10, cy: 5.4, turn: 0.06, tilt: -0.05, lift: 0.4, water: 1, splash: true }),
};

function looseTile(w, h, o) {
  return clayOf(w, h).render((x, y) => {
    const z = y * 2;
    const cx = o.cx;
    const cz = o.cy * 2;
    const ca = Math.cos(o.turn);
    const sa = Math.sin(o.turn);
    const lx = (x - cx) * ca + (z - cz) * sa;
    const lz = -(x - cx) * sa + (z - cz) * ca;
    const d = insideBox(lx + 0.25 * noise(z / 3, 1, 81), lz + 0.25 * noise(x / 3, 2, 82), 6.9, 6.75, 1.5);
    // Charco: alrededor de la baldosa pisada; en la quieta, el hueco entero, que asoma abajo y a la derecha.
    const pool = o.splash
      ? 1 - Math.hypot((x - w / 2) / (w / 2 - 0.4), (y - h / 2 - 0.4) / (h / 2 - 0.3)) + 0.16 * fbm(x, z, 4, 2, 83)
      : insideBox(x - 8, z - 9.6, 7.85, 9.2, 1.6) * 0.5 - 0.05;
    if (d > -0.1) {
      const t = smooth(-0.1, 0.12, d);
      const edge = roundEdge(d, 1.5);
      const p = knead(x, z, 84, 0.8) + thumb(x, z, 85, 11, 0.5);
      // Una rajadura la cruza: por algo está floja.
      const line = Math.abs(lx * 0.42 + lz * 0.62 - 1.2 + 0.9 * noise(x / 3.4, z / 3.4, 86));
      const split = smooth(0.42, 0.12, line) * smooth(0, 1, d);
      const wet = smooth(3.2, -0.5, d) * (o.splash ? 0.6 : 0.42);
      const color = mixColor(mixColor(hex(o.splash ? '#ab9d80' : '#d9cba6'), hex('#83735a'), wet), hex('#54452f'), split * 0.9);
      const top = { h: 1.2 * edge + (lx * -0.35 + lz * -1) * o.tilt + p * edge, color, shade: lerp(0.7, 1, smooth(0, 0.7, d)), a: 1, shine: o.splash ? 0.3 : 0.08 };
      if (t >= 1) return top;
      return { ...top, a: Math.max(t, pool > 0 ? 1 : 0) };
    }
    if (pool <= -0.05) return null;
    const a = smooth(-0.05, 0.05, pool);
    // El hueco: oscuro pegado a la baldosa, con agua que refleja el cielo más afuera.
    const near = smooth(o.lift + 0.9, 0, -d);
    const glint = smooth(0.18, 0.42, noise(x / 2.3, z / 1.5, 87)) * o.water;
    const water = mixColor(hex('#5f6f78'), hex('#a9cfe0'), glint);
    return { h: 0.12 * noise(x / 2, z / 2, 88), color: mixColor(water, hex('#352b20'), near * (o.splash ? 0.6 : 0.85)), a, shine: 0.6 * o.water, shade: 1 };
  });
}

// ================================================================== al pie de los árboles

/** Cazuela: marco de cemento y tierra adentro, con alguna piedrita. */
details['tree-pit'] = () =>
  slab(26, 10, (x, y) => {
    const z = y * 2;
    const outer = insideBox(x - 13 + 0.25 * noise(z / 4, 1, 201), z - 10 + 0.25 * noise(x / 4, 2, 202), 12.7, 9.7, 1.4);
    const a = smooth(-0.05, 0.2, outer);
    if (a <= 0.01) return null;
    const inner = insideBox(x - 13, z - 10, 10.7, 7.5, 1.2) + 0.4 * noise(x / 3, z / 3, 203);
    const t = smooth(-0.15, 0.25, inner);
    const p = concreteAt(x, z, 204, hex('#aca69a'));
    const rim = p.h + 0.9 * roundEdge(Math.min(outer, -inner + 0.4), 0.9);
    const stone = pebbles(x, z, 205, 2.4, 0.3);
    const earth = -1.2 + 0.9 * fbm(x, z, 2.4, 3, 206) + (stone > 0 ? 0.8 * roundEdge(stone, 0.6) : 0);
    const wall = lerp(0.5, 1, smooth(0, 2.4, Math.min(z - 2.6, x - 1.6)));
    return {
      h: lerp(rim, earth, t),
      color: mixColor(p.color, mixColor(hex('#4d4239').map((c) => c * (1 + 0.16 * fbm(x, z, 3, 2, 207))), hex('#8d867c'), smooth(-0.05, 0.1, stone)), t),
      a,
      shade: lerp(lerp(0.75, 1, smooth(0, 0.8, outer)), wall, t),
      shine: 0.04,
    };
  });

/** Baldosas levantadas por las raíces: partidas, cada una inclinada para su lado. */
details['root-tiles'] = () => {
  const pieces = [
    { x: 4.8, y: 6.3, w: 4.1, d: 5.2, turn: -0.2, tilt: [0.1, -0.05], lift: 1.5, tone: 0 },
    { x: 12.6, y: 4.2, w: 4.4, d: 5.6, turn: 0.1, tilt: [-0.05, 0.1], lift: 2.2, tone: 1 },
    { x: 21.6, y: 4.9, w: 4.3, d: 5.2, turn: -0.13, tilt: [0.08, 0.06], lift: 1.9, tone: 2 },
    { x: 29.2, y: 6.8, w: 3.9, d: 5, turn: 0.22, tilt: [-0.1, -0.03], lift: 1.3, tone: 3 },
  ].map((p) => ({ ...p, cos: Math.cos(p.turn), sin: Math.sin(p.turn) }));
  const box = (p, x, z, seed) => {
    const dx = x - p.x;
    const dz = z - p.y * 2;
    const lx = dx * p.cos + dz * p.sin;
    const lz = -dx * p.sin + dz * p.cos;
    // Un borde está quebrado en diagonal.
    const broken = p.tone % 2 ? p.w * 1.25 - lx - lz * 0.35 : p.w * 1.2 + lx - lz * 0.4;
    const d = Math.min(insideBox(lx + 0.3 * noise(lz / 2.5, 1, seed), lz + 0.3 * noise(lx / 2.5, 2, seed), p.w, p.d, 1), broken + 0.4 * noise(lz / 1.3, 3, seed));
    return { d, lx, lz };
  };
  return slab(34, 11, (x, y) => {
    const z = y * 2;
    let shadow = 0;
    // De adelante hacia atrás: la primera que toca es la que se ve.
    for (const [k, p] of [...pieces.entries()].sort((a, b) => b[1].y - a[1].y)) {
      const seed = 230 + k * 10;
      const top = box(p, x, z + p.lift, seed);
      if (top.d > 0) {
        const edge = roundEdge(top.d, 1.2);
        const base = C.tiles[p.tone];
        return {
          h: 0.9 * edge + top.lx * p.tilt[0] + top.lz * p.tilt[1] + (knead(x, z, seed + 3, 1.3) + thumb(x, z, seed + 4, 8, 0.5)) * edge,
          color: mixColor(base, C.grout, 0.25 * Math.exp(-top.d / 0.7)),
          shade: lerp(0.72, 1, smooth(0, 0.6, top.d)),
          shine: 0.05,
        };
      }
      // El canto de la baldosa, en sombra.
      if (box(p, x, z - p.lift * 0.35, seed).d > 0) return { h: 0, normal: [0, 1.2, 0.4], color: mixColor(C.tiles[p.tone], C.grout, 0.6), shade: 0.72 };
      shadow = Math.max(shadow, smooth(-1.6, 0.2, box(p, x - 0.7, z - p.lift - 0.5, seed).d));
    }
    // La raíz que las levantó.
    const spine = 7.4 + 1.1 * Math.sin(x / 5.2 + 0.6);
    const r = 1.9 * Math.sin(clamp((x - 6) / 22) * Math.PI) ** 0.5;
    const d = r - Math.abs(z - spine * 2) + 0.35 * noise(x / 2, z / 2, 290);
    if (x > 6 && x < 28 && d > 0) return { h: 2 * roundEdge(d, 1.9) + 0.3 * noise(x / 3.5, z / 0.7, 291), color: hex('#7c6a55'), shade: lerp(0.62, 1, smooth(0, 1, d)), shine: 0.05 };
    return shadow > 0.02 ? { h: 0, color: hex('#4a4030'), a: 0.45 * shadow } : null;
  });
};

// ================================================================== hojas secas

const LEAVES = ['#b06c2e', '#c78e3c', '#8d4b28', '#bd9a48', '#a15c2b'].map(hex);

/** Una hoja acostada, con la nervadura marcada: distancia al borde (positiva adentro) y relieve. */
function leafShape(u, v, len, wid) {
  const t = clamp(Math.abs(u) / len);
  const d = Math.min(wid * (1 - t ** 1.7) ** 0.9 - Math.abs(v), (len - Math.abs(u)) * 0.8);
  return { d, h: 0.5 * roundEdge(d, 0.55) - 0.24 * Math.exp(-((v / 0.17) ** 2)) + 0.06 * Math.cos((Math.abs(v) * 1.5 - u) * 5) + 0.3 * t * t };
}

/** Hojas tiradas unas sobre otras: las últimas quedan arriba y hacen sombra. */
function leafHeap(w, h, leaves, seed) {
  const list = leaves.map((l, k) => ({ ...l, cos: Math.cos(l.turn), sin: Math.sin(l.turn), k }));
  const shape = (l, x, z) => {
    const dx = x - l.x;
    const dz = z - l.z;
    return leafShape(dx * l.cos + dz * l.sin, -dx * l.sin + dz * l.cos, l.len, l.wid);
  };
  return slab(w, h, (x, y) => {
    const z = y * 2;
    let shadow = 0;
    for (let k = list.length - 1; k >= 0; k--) {
      const l = list[k];
      if (Math.abs(x - l.x) > l.len + 1 || Math.abs(z - l.z) > l.len + 1.5) continue;
      const s = shape(l, x, z);
      if (s.d > 0) {
        const tone = 1 + 0.12 * noise(x / 1.6, z / 1.6, seed + k) + range(hash(k, 8, seed), -0.1, 0.08);
        return { h: (l.up ?? 0) + s.h, color: l.color.map((c) => clamp(c * tone)), shade: lerp(1, 0.58, shadow) * lerp(0.8, 1, smooth(0, 0.35, s.d)), shine: 0.12 };
      }
      shadow = Math.max(shadow, smooth(-0.15, 0.35, shape(l, x - 0.35, z - 0.8).d));
    }
    return shadow > 0.02 ? { h: 0, color: hex('#4a3c2a'), a: 0.4 * shadow } : null;
  });
}

const randomLeaf = (k, seed) => ({
  turn: hash(k, 3, seed) * Math.PI * 2,
  len: range(hash(k, 4, seed), 1.9, 2.8),
  wid: range(hash(k, 5, seed), 0.9, 1.3),
  color: LEAVES[Math.floor(hash(k, 6, seed) * LEAVES.length)],
});

/** Montón: más hojas (y más altas) en el centro, algunas sueltas en la orilla. */
const leafPile = (seed) => () =>
  leafHeap(
    40,
    14,
    Array.from({ length: 240 }, (_, k) => {
      const a = hash(k, 1, seed) * Math.PI * 2;
      const r = Math.sqrt(hash(k, 2, seed));
      return { ...randomLeaf(k, seed), x: 20 + Math.cos(a) * r * 17, z: 14 + Math.sin(a) * r * 10.6, up: 2.6 * (1 - r * r) };
    }),
    seed,
  );
const heaps = { pile0: leafPile(311), pile1: leafPile(323) };

/** Las que tapan a medias al sorete camuflado: dejan ver marrón entre medio. */
pieces['hojas-tapa'] = () =>
  leafHeap(
    16,
    7,
    Array.from({ length: 17 }, (_, k) => ({ ...randomLeaf(k, 341), x: 2.6 + (k / 16) * 10.8 + range(hash(k, 1, 341), -0.8, 0.8), z: range(hash(k, 2, 341), 5.2, 11.4), up: 0.4 })),
    341,
  );

/** Una hoja suelta, y otra casi blanca para teñir (las del otoño y las flores del jacarandá). */
const oneLeaf = (color, turn) => () => leafHeap(6, 4, [{ x: 2.9, z: 3.8, turn, len: 2.35, wid: 1.2, color: hex(color) }], 351);
details.leaf = oneLeaf('#b9742f', 0.35);
details.petal = oneLeaf('#e9e4da', -0.3);

// ================================================================== el sorete pisado

const POOP = { deep: hex('#4a2a15'), base: hex('#744628'), light: hex('#8c5a38'), corn: hex('#d2a93c') };

/** Aplastado contra la baldosa, con la suela marcada. `blobs`: [x, y, ancho, alto] de cada bollo (medios anchos). */
function squashed(w, h, { seed, blobs, sole, thick = 1.9, corn = [] }) {
  const cos = Math.cos(sole.turn);
  const sin = Math.sin(sole.turn);
  const body = (x, z) => {
    let best = -9;
    for (const [bx, by, rx, ry] of blobs) {
      const dx = x - bx;
      const dz = z - by * 2;
      const rz = ry * 2;
      const len = Math.hypot(dx / rx, dz / rz) || 1e-6;
      const ux = dx / rx / len;
      const uz = dz / rz / len;
      // Se desparramó para todos lados: el borde hace panzas.
      const lobes = 1 + 0.2 * noise(ux * 1.5 + bx, uz * 1.5, seed) + 0.12 * noise(ux * 3.6, uz * 3.6 + bx, seed + 1);
      best = Math.max(best, (lobes - len) * Math.min(rx, rz));
    }
    return best;
  };
  return slab(w, h, (x, y) => {
    const z = y * 2;
    const d = body(x, z);
    if (d <= 0) {
      const s = smooth(-0.9, 0.3, body(x - 0.5, z - 0.9));
      return s > 0.02 ? { h: 0, color: hex('#4a3a28'), a: 0.42 * s } : null;
    }
    const dx = x - sole.x;
    const dz = z - sole.y * 2;
    const sx = dx * cos + dz * sin;
    const sz = -dx * sin + dz * cos;
    // La suela: más angosta en el arco, con dibujo en zigzag.
    const waist = 1 - 0.2 * Math.exp(-(((sx + 1.2) / 2.2) ** 2));
    const print = insideBox(sx, sz / waist, sole.len, sole.wid, sole.wid * 0.9);
    const inside = smooth(-0.1, 0.55, print);
    const zig = Math.abs((((sx + 1.1 * Math.abs((((sz / 1.5) % 2) + 2) % 2 - 1)) / 1.55) % 1 + 1) % 1 - 0.5) * 2;
    const tread = smooth(0.35, 0.65, zig);
    const rim = Math.exp(-(((print + 0.7) / 0.65) ** 2));
    const edge = roundEdge(d, 2.1);
    const lumps = knead(x, z, seed + 5, 1.7) + thumb(x, z, seed + 6, 9, 0.35);
    let color = mixColor(POOP.base, POOP.light, clamp(0.35 + 0.8 * fbm(x, z, 5, 3, seed + 7)));
    color = mixColor(color, POOP.deep, 0.5 * inside * (1 - tread) + 0.35 * smooth(1, 0, d));
    let out = { h: thick * edge * lerp(1, 0.42, inside) + 0.55 * rim * edge + 0.42 * tread * inside + lumps * edge * lerp(1, 0.3, inside), color, shade: lerp(0.72, 1, smooth(0, 0.8, d)) * lerp(1, 0.88, inside), shine: 0.26 };
    for (const [cx, cy] of corn) {
      const c = 0.62 - Math.hypot(x - cx, z - cy * 2);
      if (c > 0) out = { ...out, h: out.h + 0.9 * roundEdge(c, 0.6), color: POOP.corn, shine: 0.3 };
    }
    return out;
  });
}

const squashes = {
  squash: () => squashed(20, 10, { seed: 401, blobs: [[9.8, 5, 8.2, 3.9], [2.3, 7.7, 0.9, 0.6], [17.6, 2.6, 0.8, 0.5]], sole: { x: 10.4, y: 4.9, turn: -0.16, len: 6.3, wid: 2.7 } }),
  'squash-2': () => squashed(20, 10, { seed: 417, blobs: [[10, 5.1, 8.8, 3.2], [16.6, 7.8, 0.9, 0.6]], sole: { x: 9.6, y: 5.1, turn: 0.12, len: 6.2, wid: 2.6 } }),
  'squash-3': () => squashed(20, 10, { seed: 433, blobs: [[6.8, 5.3, 5.4, 3.5], [13.6, 4.9, 5, 3.1], [18.4, 7.6, 0.8, 0.5]], sole: { x: 10.2, y: 5, turn: -0.08, len: 6.2, wid: 2.6 } }),
  'giant-squash': () =>
    squashed(34, 15, {
      seed: 449,
      blobs: [[17, 7.7, 14, 5.9], [8.4, 9, 6.6, 3.9], [25.8, 8.6, 6.6, 4], [3, 12.8, 1.1, 0.7], [31.6, 4.2, 1, 0.6]],
      sole: { x: 17.4, y: 7.3, turn: -0.12, len: 6.8, wid: 3 },
      thick: 3.6,
      corn: [[7.4, 8.4], [12.2, 11.2], [25.6, 7], [28.2, 9.6], [21.8, 11.4]],
    }),
};

// ================================================================== salida

/** Dibujos sueltos que van juntos en un atlas, con los nombres de cuadro que usa el juego (graphics/keys.ts). */
const atlases = { detalles: details, floja: loose, hojas: heaps, pisados: squashes };

const python = ['python', 'python3', 'py'].find((cmd) => spawnSync(cmd, ['-c', 'import PIL'], { stdio: 'ignore' }).status === 0);
if (!python) throw new Error('Hace falta Python con Pillow para escribir los .webp (pip install pillow).');

const names = [...Object.keys(pieces), ...Object.keys(atlases)];
const wanted = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const unknown = wanted.filter((n) => !names.includes(n));
if (unknown.length) throw new Error(`No existe: ${unknown.join(', ')} (hay ${names.join(', ')})`);
if (wanted.length !== 1) {
  // Cada pieza en su proceso: tarda lo que la más lenta.
  const flags = process.argv.slice(2).filter((a) => a.startsWith('-'));
  const run = (n) => new Promise((done) => spawn(process.execPath, [fileURLToPath(import.meta.url), n, ...flags], { stdio: 'inherit' }).on('exit', done));
  const codes = await Promise.all((wanted.length ? wanted : names).map(run));
  process.exit(codes.some((c) => c !== 0) ? 1 : 0);
}
fs.mkdirSync(OUT, { recursive: true });

const jobs = [];
function save(name, img, quality) {
  const png = new pngjs.PNG({ width: img.w, height: img.h });
  img.data.copy(png.data);
  const tmp = path.join(OUT, `${name}.tmp.png`);
  fs.writeFileSync(tmp, pngjs.PNG.sync.write(png, { deflateLevel: 1 }));
  jobs.push([tmp, path.join(OUT, `${name}.webp`), quality]);
}
function flush() {
  const code = ['import sys, json', 'from PIL import Image', 'for a, b, q in json.loads(sys.stdin.read()):', "    Image.open(a).save(b, 'WEBP', quality=q, method=4, alpha_quality=95)"].join('\n');
  const r = spawnSync(python, ['-c', code], { input: JSON.stringify(jobs), encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`No se pudieron escribir los .webp: ${r.stderr}`);
  for (const [tmp, out] of jobs) {
    fs.rmSync(tmp);
    console.log(`  ${path.relative(ROOT, out)}: ${Math.round(fs.statSync(out).size / 1024)} KB`);
  }
}

/** Junta los dibujos sueltos en una sola imagen, en renglones, con aire alrededor de cada uno. */
function atlas(file, rendered, scale) {
  const pad = 2;
  const sheetW = Math.max(...Object.values(rendered).map((c) => c.w), 40) * scale + pad * 2;
  let x = pad;
  let y = pad;
  let rowH = 0;
  const frames = {};
  const placed = [];
  for (const [name, clay] of Object.entries(rendered)) {
    const img = clay.pixels(scale);
    if (x + img.w + pad > sheetW) {
      x = pad;
      y += rowH + pad * 2;
      rowH = 0;
    }
    frames[name] = { frame: { x, y, w: img.w, h: img.h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: img.w, h: img.h }, sourceSize: { w: img.w, h: img.h } };
    placed.push([img, x, y]);
    x += img.w + pad * 2;
    rowH = Math.max(rowH, img.h);
  }
  const sheet = { w: sheetW, h: y + rowH + pad, data: Buffer.alloc(sheetW * (y + rowH + pad) * 4) };
  for (const [img, ox, oy] of placed) for (let j = 0; j < img.h; j++) img.data.copy(sheet.data, ((oy + j) * sheetW + ox) * 4, j * img.w * 4, (j + 1) * img.w * 4);
  save(`${file}@${scale}`, sheet, 90);
  const meta = { image: `${file}@${scale}.webp`, format: 'RGBA8888', size: { w: sheet.w, h: sheet.h }, scale: '1', displayScale: 1 / scale, smooth: true };
  fs.writeFileSync(path.join(OUT, `${file}@${scale}.json`), JSON.stringify({ frames, meta }));
}

const [name] = wanted;
if (pieces[name]) {
  const clay = pieces[name]();
  for (const scale of SCALES) save(`${name}@${scale}`, clay.pixels(scale), 84);
} else {
  const rendered = Object.fromEntries(Object.entries(atlases[name]).map(([frame, draw]) => [frame, draw()]));
  for (const scale of SCALES) atlas(name, rendered, scale);
}
flush();
