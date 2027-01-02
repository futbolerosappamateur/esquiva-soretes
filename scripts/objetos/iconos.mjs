// Los íconos del marcador, los menús y los poderes: cada función devuelve sus partes, de adelante
// hacia atrás, para model o place (scripts/plastilina/formas.mjs). Miden lo mismo que los
// provisionales del mismo nombre (src/graphics/textures/hudTextures.ts).
//
// Se ven chiquitos y sobre cualquier fondo: formas gordas, pocos detalles y un borde oscuro atrás.
import { ball, both, box, cut, grown, join, place, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor, roundEdge, smooth } from '../plastilina/plastilina.mjs';
import { copa, paw, toby, zapatilla } from './piezas.mjs';

const pieza = (w, h, parts, { seed }) => ({ w, h, parts, seed });
/** El borde oscuro de una figura: la misma, apenas más grande, atrás. */
const borde = (d, color = '#3a2436', r = 0.45) => ({ d: grown(d, r), color: hex(color), tall: 0.5, bevel: 0.4, skin: 0.2 });
/** De un color a otro, de arriba abajo. */
const baja = (light, dark, y0, y1) => (x, y) => mixColor(hex(light), hex(dark), smooth(y0, y1, y));

// ================================================================== los menús

/** Estrella gordita, de `size` unidades; vacía, es un hueco del mismo tamaño. */
export function estrella(size, llena = true) {
  const c = size / 2;
  const r = size * 0.075;
  const R = c - r - 0.5;
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? R * 0.56 : R;
    return [c + Math.cos(a) * k, c + 0.35 + Math.sin(a) * k];
  });
  const star = poly(pts, r);
  if (!llena) {
    return pieza(size, size, [
      { d: grown(star, -size * 0.07), color: hex('#3d2c4a'), h: (x, y, d) => -0.7 * roundEdge(d, 0.8), sunk: 1, skin: 0.4 },
      { d: star, color: hex('#75618a'), tall: 0.9, bevel: 0.7, skin: 0.5 },
    ], { seed: 510 });
  }
  return pieza(size, size, [
    { d: star, color: baja('#ffdc57', '#f3a724', size * 0.2, size * 0.9), h: (x, y, d) => 0.16 * size * roundEdge(d, size * 0.26), shine: 0.55, skin: 0.6 },
    borde(star, '#9a5a16', 0.4),
  ], { seed: 500 });
}

export function candado() {
  const arc = cut(both(box(4.5, 3.9, 3.05, 3.5, 3), (x, y) => 5.6 - y), box(4.5, 4.3, 1.55, 2.6, 1.5));
  const body = box(4.5, 7.5, 4.05, 3.1, 1.2);
  return pieza(9, 11, [
    { d: join(0.2, ball(4.5, 6.9, 0.95), stick(4.5, 7.2, 4.5, 8.7, 0.45)), color: hex('#5b3516'), h: (x, y, d) => 1.6 - 0.5 * roundEdge(d, 0.4), skin: 0, flat: true },
    { d: body, color: baja('#ffd458', '#e09a24', 4.5, 10.6), tall: 1.7, bevel: 1.4, shine: 0.5 },
    { d: arc, color: hex('#c9cfda'), tall: 1.1, bevel: 0.75, shine: 0.6, skin: 0.3 },
  ], { seed: 520 });
}

export function tilde() {
  const v = join(0.2, stick(1.75, 4.2, 3.9, 6.2, 1.15), stick(3.9, 6.2, 8.25, 1.75, 1.15));
  return pieza(10, 8, [{ d: v, color: baja('#7fe07f', '#46b257', 1, 7), tall: 1.2, bevel: 1.1, shine: 0.45, skin: 0.5 }, borde(v, '#1f5a34', 0.4)], { seed: 530 });
}

/** La medalla del barrio completo, con sus cintas. */
export function medalla() {
  const c = 6;
  const cinta = (s) => poly([[c + s * 0.9, 8.6], [c + s * 4, 7.4], [c + s * 4.6, 12.9], [c + s * 3.1, 11.9], [c + s * 1.8, 13.3]], 0.35);
  const star = poly(Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? 1.25 : 2.25;
    return [c + Math.cos(a) * k, 5.35 + Math.sin(a) * k];
  }), 0.3);
  return pieza(12, 14, [
    { d: star, color: hex('#fff0b0'), h: (x, y, d) => 1.5 + 0.8 * roundEdge(d, 0.7), shine: 0.5, skin: 0.3 },
    { d: ball(c, 5.25, 3.9), color: baja('#f7b733', '#e39422', 1.5, 9), h: (x, y, d) => 0.9 - 0.3 * roundEdge(d, 0.5), sunk: 0.6, skin: 0.5, shine: 0.4 },
    { d: ball(c, 5.25, 5), color: baja('#ffe06a', '#f0a92c', 0.5, 10), tall: 1.6, bevel: 1, shine: 0.6, skin: 0.5 },
    { d: cinta(-1), color: hex('#e4483c'), tall: 0.8, bevel: 0.6, shine: 0.2 },
    { d: cinta(1), color: hex('#4f9fe0'), tall: 0.8, bevel: 0.6, shine: 0.2 },
  ], { seed: 540 });
}

/** El tacho de la misión de la basura. */
export function tacho() {
  const body = poly([[1.9, 4.6], [8.1, 4.6], [7.5, 11], [2.5, 11]], 0.7);
  return pieza(10, 12, [
    { d: join(0, stick(3.9, 1.3, 6.1, 1.3, 0.6), stick(3.7, 1.4, 3.6, 2.4, 0.5), stick(6.3, 1.4, 6.4, 2.4, 0.5)), color: hex('#5da36b'), tall: 0.8, bevel: 0.5, skin: 0.2 },
    { d: box(5, 2.95, 4.75, 1.05, 0.8), color: hex('#74c281'), tall: 1.7, bevel: 0.9, shine: 0.3 },
    { d: body, color: baja('#5da36b', '#3f7d4e', 4, 12), h: (x, y, d) => 1.5 * roundEdge(d, 1.4) - 0.42 * smooth(0.35, 0.85, Math.abs(Math.sin((x - 5) * 1.5 + Math.PI / 2))) * smooth(0.4, 1.4, d), shine: 0.2 },
  ], { seed: 550 });
}

/** La flecha que marca adónde ir. */
export function flecha() {
  const shape = join(0.2, box(4.5, 2.35, 1.35, 1.7, 0.6), poly([[1.35, 4], [7.65, 4], [4.5, 6.7]], 0.75));
  return pieza(9, 8, [{ d: shape, color: baja('#ffe262', '#f6ae2b', 0.5, 7.5), tall: 1.3, bevel: 1.1, shine: 0.5, skin: 0.5 }, borde(shape, '#7a4310', 0.5)], { seed: 560 });
}

export function sol() {
  const c = 5.5;
  const rays = join(0, ...Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    return stick(c + Math.cos(a) * 3.8, c + Math.sin(a) * 3.8, c + Math.cos(a) * 4.75, c + Math.sin(a) * 4.75, i % 2 ? 0.55 : 0.65);
  }));
  return pieza(11, 11, [
    { d: ball(c, c, 2.95), color: baja('#ffe06a', '#f8b530', 3, 8.4), tall: 2, bevel: 2.4, shine: 0.45 },
    { d: rays, color: hex('#ff9d2e'), tall: 1, bevel: 0.6, shine: 0.3, skin: 0.3 },
  ], { seed: 570 });
}

export function luna() {
  const d = cut(ball(5, 5, 4.5), ball(7.4, 3.9, 3.7));
  const hoyo = (x, y, cx, cy, r) => -0.5 * smooth(r, r * 0.3, Math.hypot(x - cx, y - cy));
  return pieza(10, 10, [
    { d, color: baja('#fff2bd', '#e9cf83', 1, 9), h: (x, y, k) => 1.5 * roundEdge(k, 1.5) + hoyo(x, y, 2.4, 5.2, 0.8) + hoyo(x, y, 4.1, 7.8, 0.65), shine: 0.25 },
  ], { seed: 580 });
}

/** Una nube gris con tres gotas: los niveles con lluvia. */
export function lluvia() {
  const nube = join(0.6, ball(3.1, 4.3, 2.5, 2.1), ball(5.6, 3.2, 2.7, 2.5), ball(7.5, 4.6, 2, 1.8));
  const gota = (x, y) => stick(x, y, x - 0.7, y + 1.6, 0.55);
  return pieza(10, 10, [
    { d: nube, color: baja('#f2f5fc', '#a9b4cb', 1, 6.5), tall: 1.6, bevel: 1.5, shine: 0.3, skin: 0.4 },
    { d: join(0, gota(3.1, 7.4), gota(5.7, 7.6), gota(8, 7.2)), color: hex('#4fa4f0'), tall: 1, bevel: 0.5, shine: 0.7, skin: 0 },
  ], { seed: 585 });
}

/** Un copo de seis puntas: los niveles de invierno. */
export function copo() {
  const r = (a, q) => [5 + q * Math.cos(a), 5 + q * Math.sin(a)];
  const brazo = (i) => {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    return [stick(5, 5, ...r(a, 4), 0.55), ...[-0.62, 0.62].map((d) => { const [x, y] = r(a, 2.5); return stick(x, y, x + 1.5 * Math.cos(a + d), y + 1.5 * Math.sin(a + d), 0.42); })];
  };
  return pieza(10, 10, [{ d: join(0.2, ball(5, 5, 1), ...[0, 1, 2, 3, 4, 5].flatMap(brazo)), color: baja('#ffffff', '#8fd0ff', 1, 9), tall: 1.4, bevel: 0.6, shine: 0.6, skin: 0.1 }], { seed: 586 });
}

/** Una hoja de otoño, en diagonal. */
export function hoja() {
  const c = Math.cos(-0.72);
  const s = Math.sin(-0.72);
  const along = (x, y) => (x - 5.2) * c + (y - 4.8) * s;
  const across = (x, y) => -(x - 5.2) * s + (y - 4.8) * c;
  const lente = both(ball(0, 2.3, 4.9), ball(0, -2.3, 4.9));
  const d = Object.assign((x, y) => lente(along(x, y), across(x, y)), { in: [0, 0, 10, 10], far: 1.6 });
  return pieza(10, 10, [
    { d: stick(1.1, 9.1, 2.6, 7.6, 0.45), color: hex('#9b4f22'), tall: 0.9, bevel: 0.4, skin: 0.1 },
    {
      d,
      color: (x, y) => mixColor(mixColor(hex('#f3a83a'), hex('#d9702a'), smooth(-3, 4, along(x, y))), hex('#a5531f'), 0.8 * smooth(0.34, 0.1, Math.abs(across(x, y)))),
      h: (x, y, k) => 1 * roundEdge(k, 0.9) - 0.4 * smooth(0.4, 0, Math.abs(across(x, y))) + 0.13 * Math.sin((along(x, y) - Math.abs(across(x, y))) * 4.4),
      skin: 0.4,
    },
  ], { seed: 590 });
}

/** Botoncito cuadrado del mapa: más, menos o volver. */
export function boton(signo) {
  const c = 8;
  const glyph = signo === 'volver'
    ? join(0.1, stick(4.8, c, 11.4, c, 0.95), stick(4.8, c, 7.5, 5.3, 0.95), stick(4.8, c, 7.5, 10.7, 0.95))
    : join(0, box(c, c, 3.7, 0.98, 0.9), ...(signo === 'mas' ? [box(c, c, 0.98, 3.7, 0.9)] : []));
  const base = box(c, c, 7.3, 7.3, 2.6);
  return pieza(16, 16, [
    { d: glyph, color: hex('#fff6e2'), h: (x, y, d) => 1.7 + 0.9 * roundEdge(d, 0.8), shine: 0.35, skin: 0.4 },
    { d: base, color: baja('#7a5a92', '#54396c', 1, 15), tall: 1.7, bevel: 1.6, shine: 0.35 },
    borde(base, '#241530', 0.4),
  ], { seed: 600 });
}

/** La bandera a cuadros de la llegada. */
export function bandera() {
  const wave = (x) => 0.35 * Math.sin((x - 2) * 0.75);
  const cloth = box(7.6, 4.6, 5, 3.4, 0.6);
  const d = Object.assign((x, y) => cloth(x, y - wave(x)), { in: [2, 0.2, 13.2, 9], far: 1 });
  const cuadro = (x, y) => (Math.floor((x - 2.6) / 2.5) + Math.floor((y - wave(x) - 1.2) / 2.27)) % 2 !== 0;
  return pieza(14, 16, [
    { d, color: (x, y) => hex(cuadro(x, y) ? '#2b2433' : '#f7f3ea'), h: (x, y, k) => 0.9 * roundEdge(k, 0.7) + 0.5 * Math.sin((x - 2) * 0.75), shine: 0.15, skin: 0.6 },
    { d: ball(2.1, 1.15, 0.95), color: hex('#ffd23f'), tall: 1.3, bevel: 0.8, shine: 0.6, skin: 0.1 },
    { d: stick(2.1, 1.6, 2.1, 15.2, 0.62), color: hex('#c78f4e'), tall: 0.9, bevel: 0.6, skin: 0.3 },
  ], { seed: 610 });
}

/** La huella naranja que marca los soretes que olfatearon los perros. */
export function huella() {
  const s = 2.05;
  const d = Object.assign((x, y) => paw((x - 5.5) / s + 4.5, (y - 5.5) / s + 4.5) * s, { in: [0, 0, 11, 11], far: 1.3 });
  return pieza(11, 11, [{ d, color: baja('#ffa23c', '#ee7420', 1, 10), tall: 1.4, bevel: 1.1, shine: 0.45 }, borde(d, '#7a3410', 0.45)], { seed: 620 });
}

/** El charco que deja la manguera, visto en ángulo como el piso. */
export function charco() {
  const d = join(0.8, ball(9, 3.6, 7.6, 2.7), ball(14.6, 3.9, 4.6, 2), ball(4.6, 4.2, 3.9, 1.8), ball(11, 2.4, 4, 1.7));
  return pieza(20, 7, [
    { d: join(0, stick(5.2, 2.7, 8.6, 2, 0.32), stick(12.8, 2.9, 14, 3, 0.26)), color: hex('#eaf7ff'), h: () => 0.9, glow: 0.35, skin: 0, flat: true, a: 0.95 },
    { d, color: (x, y, k) => mixColor(hex('#8fcbf2'), hex('#5fa8e0'), smooth(0.2, 1.7, k)), h: (x, y, k) => 0.55 * roundEdge(k, 0.6), shine: 0.9, skin: 0.25, a: 0.9 },
  ], { seed: 630 });
}

export function reloj() {
  const c = 5.5;
  const marcas = join(0, ...Array.from({ length: 4 }, (_, i) => ball(c + Math.cos((i * Math.PI) / 2) * 2.95, c + Math.sin((i * Math.PI) / 2) * 2.95, 0.36)));
  return pieza(11, 11, [
    { d: ball(c, c, 0.72), color: hex('#e4483c'), h: () => 1.7, skin: 0 },
    { d: join(0, stick(c, c, c, 3.1, 0.42), stick(c, c, 7.2, 6.2, 0.42)), color: hex('#33263c'), h: () => 1.3, skin: 0 },
    { d: marcas, color: hex('#8a7a92'), h: () => 0.8, skin: 0, flat: true },
    { d: ball(c, c, 3.95), color: hex('#fbf5e4'), h: (x, y, d) => 0.5 - 0.3 * roundEdge(d, 0.4), sunk: 0.7, skin: 0.4 },
    { d: ball(c, c, 5.05), color: baja('#f0685a', '#cf3b31', 1, 10), tall: 1.5, bevel: 1, shine: 0.45, skin: 0.5 },
  ], { seed: 640 });
}

export function trofeo() {
  return pieza(12, 12, place(copa(), 0.65, 0, 0.667), { seed: 650 });
}

// ================================================================== los poderes (14 × 14)

/** Rayitas de velocidad, de más larga a más corta. */
const rayas = (color, ...list) => list.map(([x0, x1, y]) => ({ d: stick(x0, y, x1, y, 0.55), color: hex(color), tall: 0.9, bevel: 0.5, shine: 0.3, skin: 0.2 }));

/** Esquive: una flecha gorda que sale disparada. */
function esquive() {
  const f = join(0.2, box(8, 7, 2.2, 1.55, 0.6), poly([[9.1, 3.6], [12.3, 7], [9.1, 10.4]], 0.85));
  return [...rayas('#7fd0ff', [0.9, 4.4, 4.2], [0.8, 3.6, 7], [0.9, 4.4, 9.8]), { d: f, color: baja('#ffffff', '#d9dfec', 3, 11), tall: 1.4, bevel: 1.2, shine: 0.4 }];
}

/** Salto doble: una flecha para arriba y, abajo, los dos impulsos. */
function saltoDoble() {
  const f = join(0.2, poly([[3.9, 4.7], [7, 1.6], [10.1, 4.7]], 0.85), box(7, 6.2, 1.4, 1.7, 0.6));
  const impulso = (y, w) => join(0.1, stick(7 - w, y + w * 0.62, 7, y, 0.72), stick(7, y, 7 + w, y + w * 0.62, 0.72));
  return [
    { d: f, color: baja('#ffffff', '#dde3ef', 0.5, 8), tall: 1.5, bevel: 1.1, shine: 0.4 },
    { d: impulso(9, 3), color: hex('#8fd8ff'), tall: 1.1, bevel: 0.7, shine: 0.4, skin: 0.3 },
    { d: impulso(11.3, 2.6), color: hex('#4fa8e8'), tall: 1.1, bevel: 0.7, shine: 0.4, skin: 0.3 },
  ];
}

/** Turbo: un rayo. */
function turbo() {
  const r = poly([[8.6, 1.3], [4.3, 7.5], [6.9, 7.5], [5.5, 12.6], [10.4, 5.9], [7.7, 5.9]], 0.6);
  return [{ d: r, color: baja('#ffe769', '#f7a928', 1, 13), tall: 1.5, bevel: 1, shine: 0.55 }, borde(r, '#7a4310', 0.35), ...rayas('#ff86cc', [0.9, 3.3, 4.4], [0.8, 2.8, 9.4])];
}

/** Sprint: la zapatilla a toda velocidad. */
function sprint() {
  return [...place(zapatilla('limpia'), 2.2, 3.9, 0.58), ...rayas('#ffd23f', [0.8, 4, 3], [0.7, 2.3, 6])];
}

/** Escobazo. */
function escoba() {
  const paja = poly([[2.2, 8.4], [6.3, 7], [8.3, 11.7], [3, 13]], 0.45);
  return [
    { d: stick(3.3, 9.2, 7, 7.9, 0.62), color: hex('#d8412f'), tall: 1.7, bevel: 0.6, shine: 0.3, skin: 0.2 },
    { d: paja, color: (x, y) => mixColor(hex('#f0cf6a'), hex('#c4953a'), clamp(0.25 + 0.75 * Math.abs(Math.sin((x * 0.94 - y * 0.3) * 2.6)))), h: (x, y, d) => 1.1 * roundEdge(d, 0.9) + 0.35 * Math.sin((x * 0.94 - y * 0.3) * 5.2), skin: 0.3 },
    { d: stick(5.6, 7.8, 11.4, 1.3, 0.75), color: hex('#b87b3f'), tall: 1.2, bevel: 0.75, shine: 0.2, skin: 0.4 },
  ];
}

/** Manguerazo: la punta de la manguera y el chorro. */
function manguera() {
  const gota = (x, y, r) => ball(x, y, r);
  return [
    { d: join(0, gota(9.9, 4.9, 0.8), gota(12.2, 3.2, 0.95), gota(12.4, 6.4, 0.75), gota(10.7, 1.9, 0.7), gota(12.9, 9, 0.6)), color: hex('#7ccbff'), tall: 1.2, bevel: 0.7, shine: 0.9, skin: 0.1 },
    { d: poly([[6, 6.1], [8.4, 4.6], [9.1, 6.4], [6.8, 7.8]], 0.4), color: hex('#ffd23f'), tall: 1.6, bevel: 0.7, shine: 0.5, skin: 0.2 },
    { d: join(0.5, stick(6.3, 7, 3.2, 8.9, 1.2), stick(3.2, 8.9, 2.2, 11.2, 1.15), stick(2.2, 11.2, 4.6, 12.5, 1.1), stick(4.6, 12.5, 9.6, 12.3, 1.05)), color: baja('#62cc74', '#36975a', 6, 13), tall: 1.4, bevel: 1.05, shine: 0.45 },
  ];
}

/** Olfato: la cara de Toby. */
function olfato() {
  return place(toby(), 0, 0.3, 0.583);
}

/** Silbatazo: el silbato, soplado. */
function silbato() {
  const cuerpo = join(0.4, ball(5.4, 8.8, 3.7), box(9.1, 6.6, 3.7, 1.5, 0.5));
  return [
    { d: ball(5.4, 8.9, 1.35), color: hex('#6f2620'), h: (x, y, d) => 1.2 - 0.6 * roundEdge(d, 0.6), sunk: 0.6, skin: 0.1 },
    { d: box(8.6, 5.6, 0.95, 0.5, 0.2), color: hex('#6f2620'), h: () => 0.9, skin: 0, flat: true },
    { d: cuerpo, color: baja('#ff6a58', '#cf392f', 5, 12.5), tall: 1.9, bevel: 1.6, shine: 0.6 },
    { d: join(0, stick(7.2, 1.2, 7.7, 3, 0.45), stick(10.3, 1.4, 9.8, 3, 0.45), stick(4.2, 1.9, 5.3, 3.3, 0.45)), color: hex('#ffffff'), tall: 0.8, bevel: 0.4, skin: 0.1 },
    { d: cut(ball(1.9, 7.2, 1.5), ball(1.9, 7.2, 0.8)), color: hex('#d5dae4'), tall: 0.8, bevel: 0.4, shine: 0.6, skin: 0.1 },
  ];
}

export const PODERES = {
  'ab-dash': esquive,
  'ab-double-jump': saltoDoble,
  'ab-turbo': turbo,
  'ab-sprint': sprint,
  'ab-broom': escoba,
  'ab-hose': manguera,
  'ab-sniff': olfato,
  'ab-whistle': silbato,
};
export const poder = (name) => pieza(14, 14, PODERES[name](), { seed: 660 });

/** Una pieza, `k` veces más grande (para mostrarla en grande sin que se vea borrosa). */
export const grande = (p, k) => pieza(Math.round(p.w * k), Math.round(p.h * k), place(p, 0, 0, k), { seed: p.seed });
