// Los dibujos del invierno, de plastilina → public/assets/invierno (npm run invierno).
//
//   npm run invierno               todo (es un solo atlas: cosas)
//   npm run invierno -- --rapido   una pasada de prueba, con menos detalle
//
// El .json trae además `cuellos`: dónde tiene el cuello cada vecino en cada cuadro, para ponerle la
// bufanda encima. Sale del mismo esqueleto de `npm run gente`: si cambia una pose, hay que volver a correr esto.
// Los árboles pelados son los mellizos de los de la vereda: mismo pie, y la copa no se sale de la de ellos.
import fs from 'node:fs';
import { at } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, both, box, cut, grown, join, model as modelo, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor, roundEdge } from '../plastilina/plastilina.mjs';
import { armar } from '../gente/muneco.mjs';
import { GENTE } from '../gente/todos.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const azar = (s) => { let a = s; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };

// ---------------------------------------------------------------- los árboles pelados

const URBANOS = JSON.parse(fs.readFileSync(new URL('../../src/data/urbanArt.json', import.meta.url), 'utf8')).items;
const corteza = (x, y) => mixColor(hex('#7c5a40'), hex('#b08a66'), clamp(0.5 + 0.9 * (fbm(x * 1.6, y * 0.35, 5, 3, 81) - 0.5) + 0.25 * Math.sin(x * 2.4 + y * 0.3)));
/** Un árbol pelado del tamaño de su mellizo con hojas: [cuadro, { w, h, pie }]. */
const pelado = (id, semilla) => () => {
  const art = URBANOS.find((i) => i.id === id);
  const k = 1 / art.ppu;
  const [w, h] = [Math.ceil(art.w * k), Math.ceil(art.h * k)];
  const [px, py] = [art.foot.x * k, art.foot.y * k];
  const r = azar(semilla);
  // Lo ancho que es el árbol con hojas a cada altura: las ramas no pasan de ahí.
  const fila = (y) => art.rows.reduce((b, f) => (Math.abs(f[0] * k - y) < Math.abs(b[0] * k - y) ? f : b));
  const cabe = (x, y) => y > 3 && x > fila(y)[1] * k + 1.5 && x < fila(y)[2] * k - 1.5;
  const copa = art.rows.find((f) => f[2] - f[1] > art.w * 0.9) ?? art.rows[0];
  const centro = ((copa[1] + copa[2]) / 2) * k;
  const horqueta = [px + (centro - px) * 0.45, h * 0.56];
  const medio = [px + (horqueta[0] - px) * 0.3 + (r() - 0.5) * 4, h * 0.78];
  const ramas = [];
  const crecer = (x, y, ang, largo, gordo, nivel) => {
    let [a, b, g] = [x, y, ang];
    for (let i = 0; i < 2; i++) {
      const [c, d] = [a + Math.cos(g) * largo * 0.5, b + Math.sin(g) * largo * 0.5];
      if (!cabe(c, d)) return;
      ramas.push({ d: stick(a, b, c, d, gordo * (1 - i * 0.16)), nivel });
      [a, b, g] = [c, d, g + (r() - 0.5) * 0.35];
    }
    if (nivel >= 4) return;
    const n = nivel === 0 ? 3 : 2;
    for (let i = 0; i < n; i++) crecer(a, b, g + (i - (n - 1) / 2) * (0.75 + r() * 0.25) + (r() - 0.5) * 0.25, largo * (0.72 + r() * 0.16), gordo * 0.66, nivel + 1);
  };
  const largo = h * 0.21;
  [-2.55, -2.05, -1.5, -1.0, -0.55].forEach((g) => crecer(horqueta[0], horqueta[1], g + (r() - 0.5) * 0.15, largo, 2.1, 1));
  const capa = (n) => ramas.filter((q) => q.nivel === n).map((q) => q.d);
  const pasto = Array.from({ length: 15 }, (_, i) => { const x = px + (i - 7) * 1.25; const a = 2 + r() * 2; return stick(x, py - 0.9, x + (r() - 0.5) * 2, py - a * (1 - Math.abs(i - 7) / 11), 0.55); });
  return model(w, h, [
    { d: join(0, ...pasto), color: (x, y) => mixColor(hex('#8a8a4c'), hex('#b0a468'), clamp(fbm(x, y, 2, 2, 7))), tall: 2, bevel: 0.6 },
    { d: join(1.4, stick(px, py - 1.5, medio[0], medio[1], 3.3), stick(medio[0], medio[1], ...horqueta, 2.8), stick(px - 3.4, py - 1.2, px, py - 6, 1.7), stick(px + 3.4, py - 1.2, px, py - 6, 1.7), ...capa(1)), color: corteza, tall: 4, bevel: 2, skin: 0.6, shine: 0.15 },
    { d: join(0.5, ...capa(2)), color: corteza, tall: 2.6, bevel: 1.2, skin: 0.4 },
    { d: join(0.3, ...capa(3)), color: corteza, tall: 1.8, bevel: 0.8 },
    capa(4).length ? { d: join(0.2, ...capa(4)), color: corteza, tall: 1.2, bevel: 0.6 } : [],
  ], { seed: 800 + semilla });
};
const PELADOS = { 'arbol-amarillo': 11, 'arbol-verde': 23, 'arbol-rosa': 37, 'arbol-jacaranda': 52 };

// ---------------------------------------------------------------- los charcos congelados

/** Como los de la lluvia (RAIN.sizes), pero de hielo: claros, con rajaduras y borde de escarcha. */
const HIELOS = [
  [14, 4.5, [[0.1, 0, 0.8, 0.9], [-0.5, 0.2, 0.5, 0.6], [0.62, -0.15, 0.38, 0.55]], [[-0.5, -0.3], [-0.1, 0.1], [0.35, -0.1], [0.6, 0.35]]],
  [20, 5.5, [[0, -0.05, 0.78, 0.92], [0.6, 0.2, 0.4, 0.6], [-0.6, -0.2, 0.4, 0.6]], [[-0.7, 0], [-0.25, 0.3], [0.1, -0.15], [0.6, 0.2]]],
  [27, 7, [[0.25, 0, 0.66, 0.94], [-0.42, 0.14, 0.56, 0.74], [0.72, -0.2, 0.28, 0.5]], [[-0.75, 0.3], [-0.3, -0.1], [0.1, 0.35], [0.5, -0.3], [0.8, -0.1]]],
];
const hielo = (i) => () => {
  const [rx, ry, bultos, raja] = HIELOS[i];
  const [w, h] = [rx * 2 + 4, ry * 2 + 4];
  const [cx, cy] = [w / 2, h / 2];
  const d = join(1, ...bultos.map(([x, y, a, b]) => ball(cx + x * rx, cy + y * ry, a * rx, b * ry)));
  const p = raja.map(([x, y]) => [cx + x * rx, cy + y * ry]);
  const rajas = join(0, ...p.slice(1).map((q, n) => stick(...p[n], ...q, 0.22)), stick(...p[1], p[1][0] + rx * 0.2, p[1][1] - ry * 0.5, 0.18), stick(...p[2], p[2][0] - rx * 0.12, p[2][1] + ry * 0.5, 0.18));
  const brillo = (x, y, r) => both(ball(x, y, r, r * 0.15), grown(d, -1.4));
  return model(w, h, [
    { d: join(0, brillo(cx - rx * 0.25, cy - ry * 0.5, rx * 0.3), brillo(cx + rx * 0.4, cy + ry * 0.45, rx * 0.16)), color: hex('#ffffff'), glow: 0.5, skin: 0, flat: true, a: 0.95 },
    { d: both(rajas, grown(d, -0.8)), color: hex('#ffffff'), skin: 0, flat: true, a: 0.85 },
    { d: grown(d, -0.7), color: (x, y) => mixColor(hex('#a9dcf6'), hex('#5aa6d8'), clamp((y - 2) / (h - 4) + 0.6 * (fbm(x * 0.5, y * 1.6, 5, 3, 60 + i) - 0.5))), h: (x, y, k) => 0.4 * roundEdge(k, 0.6), shine: 0.9, skin: 0, a: 0.94 },
    { d, color: hex('#dff2fc'), h: (x, y, k) => 0.5 * roundEdge(k, 0.6) + 0.3 * fbm(x, y, 1.2, 2, 5), skin: 0.4, a: 0.95 },
  ], { seed: 830 + i });
};

// ---------------------------------------------------------------- bufandas, vaho y copos

const BUFANDAS = [['#e4483c', '#fff0d8'], ['#3f78d8', '#a8d0ff'], ['#ffcf3a', '#f08a3a'], ['#3fa87a', '#e8f4c8'], ['#8a54c4', '#f0a8d0'], ['#d84a8a', '#ffe08a']];
/** Mirando a la derecha: la vuelta del cuello (centro en 12, 6) y las dos puntas, con flecos. */
const bufanda = ([a, b], i) => () => {
  const rayas = (x, y) => (Math.floor((y * 0.9 + 20) / 2.2) % 2 ? a : b);
  const punta = (x0, y0, x1, y1, r) => box((x0 + x1) / 2, (y0 + y1) / 2, r, Math.hypot(x1 - x0, y1 - y0) / 2, 0.8, Math.atan2(x0 - x1, y1 - y0));
  const flecos = (x, y) => join(0, ...[-1.3, 0, 1.3].map((k) => stick(x + k, y, x + k * 1.1, y + 1.7, 0.42)));
  const lana = { tall: 2, bevel: 1.2, skin: 0.8, cast: 1.2 };
  const vuelta = cut(ball(12, 6, 7.4, 3.9), ball(12, 1.6, 6.4, 2.5));
  return model(24, 22, [
    { d: ball(14.6, 8, 2.3, 2.1), color: hex(a), ...lana, tall: 3 },
    { d: vuelta, color: (x) => hex(Math.floor((x + 20) / 2.3) % 2 ? a : b), ...lana, h: (x, y, k) => 1.6 * roundEdge(k, 1.6) + 0.2 * Math.sin(x * 3 + y * 2) },
    { d: punta(14.8, 8, 16, 16.5, 2.1), color: (x, y) => hex(rayas(x, y)), ...lana, tall: 1.6 },
    { d: flecos(16, 16.6), color: hex(a), tall: 1, bevel: 0.4 },
    { d: punta(13.6, 8, 12, 13.6, 2), color: (x, y) => hex(rayas(x, y + 1)), ...lana, tall: 1.2 },
    { d: flecos(12, 13.7), color: hex(b), tall: 0.8, bevel: 0.4 },
  ], { seed: 840 + i });
};
/** El aire que se hace nube al respirar: crece y se deshace. */
const vaho = (k) => () => {
  const s = 0.5 + k * 0.17;
  const d = join(1, ball(8, 7, 4.2 * s, 3.4 * s), ball(8 + 4 * s, 6.4, 3.2 * s, 2.8 * s), ball(8 - 2.6 * s, 7.8, 2.8 * s, 2.3 * s));
  return model(18, 14, [{ d, color: hex('#ffffff'), glow: 0.6, h: (x, y, q) => 1.2 * roundEdge(q, 2), skin: 0, flat: true, a: [0.6, 0.55, 0.38, 0.18][k] }], { seed: 850 + k });
};
const copo = () => model(4, 4, [{ d: ball(2, 2, 1.25), color: hex('#ffffff'), glow: 0.6, tall: 1, skin: 0 }], { seed: 860 });

// ---------------------------------------------------------------- dónde va la bufanda de cada uno

const CUADROS = [...Array.from({ length: 8 }, (_, i) => `walk${i}`), 'quieto', 'queja'];
const r1 = (n) => Math.round(n * 10) / 10;
const cuellos = Object.fromEntries(
  Object.entries(GENTE)
    .filter(([, p]) => CUADROS.every((c) => p.frames[c]))
    .map(([name, { look, frames }]) => [name, [look.k ?? 1, ...CUADROS.flatMap((c) => { const [x, y] = at(armar(frames[c].pose, look).chest, 0.6, 13.4, 0); return [r1(x), r1(y)]; })]]),
);

await generar({
  script: import.meta.url,
  carpeta: 'invierno',
  meta: { cosas: { cuellos } },
  atlases: {
    cosas: {
      ...Object.fromEntries(Object.entries(PELADOS).map(([id, s]) => [id, pelado(id, s)])),
      ...Object.fromEntries([0, 1, 2].map((i) => [`charco${i}`, hielo(i)])),
      ...Object.fromEntries(BUFANDAS.map((c, i) => [`bufanda${i}`, bufanda(c, i)])),
      ...Object.fromEntries([0, 1, 2, 3].map((k) => [`vaho${k}`, vaho(k)])),
      copo,
    },
  },
});
