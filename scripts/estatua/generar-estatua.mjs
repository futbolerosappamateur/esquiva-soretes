// Los dibujos de la estatua viviente, de plastilina → public/assets/estatua (npm run estatua).
//
//   npm run estatua                 todo
//   npm run estatua -- cosas        sólo ese atlas (yo, cosas) o el fondo
//   npm run estatua -- --rapido     una pasada de prueba, con menos detalle
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, cut, join, model, poly, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { letters } from '../plastilina/letras.mjs';
import { ESTATUAS } from './figuras.mjs';

const W = 480;
const copa = (x, y, r, tonos, seed, tall = 5) => Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2 + hash(seed, i); return { d: ball(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.36, r * (0.52 + 0.16 * hash(i, seed, 3)), r * 0.42), color: hex(tonos[i % tonos.length]), tall: tall + (i % 3), bevel: 9, skin: 1.6, cast: 2 }; });

/** La plaza: el gomero enorme, los puestos de la feria, la barranca de pasto y el camino de baldosas. */
const fondo = () => {
  const puesto = (x, c, seed) => [
    ...[0, 1, 2, 3, 4].flatMap((i) => [{ d: join(0.2, box(x - 28 + i * 14, 124, 7, 7, 0.4), ball(x - 28 + i * 14, 131, 7, 4.4)), color: hex(i % 2 ? '#fff6e8' : c), tall: 9, bevel: 1.8, cast: 2.4 }]),
    ...Array.from({ length: 7 }, (_, i) => { const px = x - 24 + i * 8; const k = Math.floor(hash(i, seed) * 3); const cc = hex(['#ffd23f', '#ff7a9a', '#5fc3e0', '#8fd07a', '#c48ae8', '#ff9a5a'][Math.floor(hash(seed, i) * 6)]); return { d: k === 0 ? ball(px, 155, 3.2) : k === 1 ? box(px, 154.6, 2.6, 4, 0.8) : cut(ball(px, 155, 3.6), ball(px, 155, 1.6)), color: cc, tall: 7, bevel: 1.6, shine: 0.4, cast: 1.2 }; }),
    { d: box(x, 161.6, 32, 3, 1), color: hex('#f0c890'), tall: 7, bevel: 1.6, cast: 2 },
    { d: box(x, 175, 30, 12, 0.8), color: hex(c), tall: 5, bevel: 1.4, cast: 2 },
    ...[-30, 30].map((dx) => ({ d: box(x + dx, 152, 1.5, 34, 0.6), color: hex('#ffffff'), tall: 6, bevel: 1.2, cast: 1.4 })),
    { d: box(x, 146, 29, 16, 0.4), color: hex('#a58fb0'), tall: 1, bevel: 0.5 },
  ];
  const tronco = (x, y) => mixColor(hex('#a99ab8'), hex('#8478a0'), clamp(0.5 + noise(x / 3, y / 16, 9705)));
  const farol = (x) => [
    { d: ball(x, 92, 6.6, 7.4), color: hex('#fff3c4'), tall: 7, bevel: 5, shine: 0.7, glow: 0.25, skin: 0.2 },
    { d: join(1, box(x, 101, 4.6, 1.8, 0.8), box(x, 144, 1.7, 44, 0.6), box(x, 186, 5, 4.4, 1.4)), color: hex('#2f7f6a'), tall: 7, bevel: 1.6, shine: 0.4, cast: 2 },
  ];
  return model(W, 270, [
    // El gomero, con sus raíces y las ramas que cruzan la plaza.
    ...copa(20, 66, 44, ['#4aa556', '#3f9650', '#5cb860'], 9710, 9), ...copa(78, 52, 40, ['#5cb860', '#4aa556', '#6cc468'], 9712, 8), ...copa(128, 78, 28, ['#4aa556', '#6cc468'], 9714, 7),
    { d: join(5, stick(52, 80, 48, 186, 13), stick(48, 120, 104, 80, 6), stick(48, 110, 8, 76, 7), stick(44, 180, 12, 192, 6), stick(54, 180, 92, 192, 6), stick(50, 182, 52, 194, 7)), color: tronco, h: (x, y) => 1.4 * noise(x / 4, y / 20, 9707), tall: 6, bevel: 9, skin: 1.4, cast: 4 },
    ...farol(166), ...farol(330),
    ...puesto(378, '#e8566a', 3), ...puesto(446, '#4f9fd8', 5),
    ...copa(446, 74, 34, ['#ff9ac0', '#f0709e', '#fa86b0'], 9716, 5), ...copa(388, 88, 24, ['#a98ae6', '#8a68d0'], 9718, 4),
    { d: join(2, stick(446, 90, 446, 160, 5), stick(388, 96, 390, 160, 4)), color: tronco, tall: 3, bevel: 4 },
    // Los canteros de atrás y la barranca.
    ...Array.from({ length: 30 }, (_, i) => ({ d: ball(8 + i * 16, 186 + 2 * hash(i, 4, 97), 2.6), color: hex(['#ffd23f', '#ff7a9a', '#ffffff', '#c48ae8'][i % 4]), tall: 5, bevel: 1.8, cast: 1 })),
    { d: box(W / 2, 193.6, W, 3, 0.8), color: hex('#f3e2c4'), tall: 5, bevel: 1.8, skin: 0.5, cast: 3 },
    { d: join(6, box(W / 2, 178, W, 16, 0.4), ball(210, 164, 130, 18)), color: (x, y) => mixColor(hex('#86cc58'), hex('#62b250'), clamp(0.5 + 0.6 * noise(x / 3, y / 4, 9720))), h: (x, y) => 0.9 * noise(x / 2, y / 3, 9722), tall: 2, bevel: 2, skin: 0.8 },
    // La arboleda del fondo.
    ...Array.from({ length: 13 }, (_, i) => copa(6 + i * 40, 150 - 10 * hash(i, 5, 98), 26 + 5 * hash(i, 6, 98), ['#a2d3a2', '#8ccb98', '#b4d99a'], 9770 + i, 2)).flat(),
    { d: box(W / 2, 170, W, 20), color: hex('#8ccb98'), tall: 0.4, bevel: 0.2 },
    // Las baldosas, que se agrandan hacia acá.
    { d: box(W / 2, 236, W, 42, 0.2), color: (x, y) => { const v = Math.log((y - 176) / 16) * 5.2; const u = ((x - 240) / (y - 130)) * 7; const j = Math.min(Math.abs(u - Math.round(u)) * ((y - 130) / 7), Math.abs(v - Math.round(v)) * ((y - 176) / 5.2)); const c = hash(Math.floor(u), Math.floor(v), 9724); return mixColor(mixColor(hex('#f6dfc0'), hex('#eccba4'), c), hex('#c9a682'), 0.7 * smooth(1, 0.2, j)); }, tall: 1, skin: 0.6, shine: 0.12, h: (x, y) => 0.4 * fbm(x, y, 9, 2, 9726) },
  ], { seed: 9700 });
};

/** El pedestal, con su placa, y el sombrero para las monedas. */
const pedestal = () => {
  const [w, h] = [176, 70];
  const piedra = (s) => (x, y) => mixColor(hex('#e9e4f0'), hex('#c5bed4'), clamp(0.45 + fbm(x, y, 18, 3, s)));
  return model(w, h, [
    { d: letters('NO SE MUEVE', 8, w / 2, 32.4), color: hex('#7a5a2a'), tall: 9, bevel: 0.8 },
    { d: box(w / 2, 36.4, 46, 9, 2), color: hex('#ffd23f'), tall: 7, bevel: 1.8, shine: 0.7, skin: 0.3, cast: 2 },
    { d: box(w / 2, 9, 84, 6.4, 2.4), color: piedra(9731), tall: 8, bevel: 3, skin: 0.8, cast: 4 },
    { d: box(w / 2, 61, 82, 6.4, 2.4), color: piedra(9733), tall: 7, bevel: 3, skin: 0.8, cast: 3 },
    { d: box(w / 2, 36, 74, 26, 1.4), color: piedra(9735), tall: 4, bevel: 2, skin: 0.8, cast: 3 },
  ], { seed: 9730 });
};
const sombrero = () => model(40, 24, [
  { d: ball(20, 8, 10, 3.6), color: hex('#3a3448'), tall: 7, bevel: 1, flat: true, skin: 0 },
  { d: cut(ball(20, 8.6, 18, 6.6), ball(20, 8, 10, 3.6)), color: hex('#8a6ae0'), tall: 6, bevel: 2, skin: 0.6, cast: 2 },
  { d: join(2, box(20, 14, 10, 5, 3), ball(20, 18.4, 9.4, 4)), color: hex('#6a4ec0'), tall: 4, bevel: 3, skin: 0.6 },
], { seed: 9740 });

/** El ojo del público: cerrado, avisando y abierto. */
const ojo = (abre) => () => {
  const [w, h, cx, cy] = [54, 34, 27, 18];
  const alto = [0, 6, 12][abre];
  const parp = '#ffb98a';
  return model(w, h, [
    ...(abre ? [
      { d: ball(cx + 2, cy - Math.min(3, alto * 0.3), 1.7), color: hex('#ffffff'), tall: 11, bevel: 0.8, shine: 1 },
      { d: ball(cx, cy, Math.min(4, alto * 0.7), Math.min(4.4, alto * 0.75)), color: hex('#241c28'), tall: 9, bevel: 1.4, shine: 0.9, skin: 0 },
      { d: ball(cx, cy, Math.min(8, alto * 1.1), Math.min(8, alto * 0.92)), color: hex(abre === 2 ? '#e8443a' : '#ffb52e'), tall: 7, bevel: 1.6, shine: 0.7, skin: 0.1 },
      { d: ball(cx, cy, 20, alto), color: hex('#ffffff'), tall: 5, bevel: 3, shine: 0.6, skin: 0.1 },
    ] : [{ d: join(0.4, ...[-3, -2, -1, 0, 1, 2].map((i) => stick(cx + i * 6, cy + 5 - 0.55 * i * i, cx + (i + 1) * 6, cy + 5 - 0.55 * (i + 1) ** 2, 1.4)), ...[-2, 0, 2].map((i) => stick(cx + i * 6.4, cy + 5 - 0.6 * i * i, cx + i * 8, cy + 10 - 0.6 * i * i, 1.1))), color: hex('#6a3f3a'), tall: 8, bevel: 1.2, skin: 0.1 }]),
    { d: ball(cx, cy, 24.4, 14.6), color: hex(parp), tall: 3, bevel: 4, skin: 0.7, cast: 2 },
  ], { seed: 9750 });
};
const vida = () => model(16, 16, [{ d: join(1.6, ball(5.2, 5.8, 3.7), ball(10.8, 5.8, 3.7), poly([[2.2, 7.6], [13.8, 7.6], [8, 14]], 0.8)), color: hex('#ff5a7a'), tall: 5, bevel: 2.6, shine: 0.7 }], { seed: 9760 });
const mancha = () => model(26, 18, [{ d: join(1.6, ball(13, 8, 8, 4.4), ball(6, 10, 3.6, 2.8), ball(20, 10, 3.6, 2.6), stick(9, 10, 8.6, 15, 1.4), stick(16, 10, 16.4, 16, 1.5)), color: hex('#7a4a28'), tall: 4, bevel: 3, shine: 0.5, skin: 0.5 }], { seed: 9764 });
const blanco = () => model(48, 14, [{ d: cut(ball(24, 7, 22, 5.8), ball(24, 7, 18.4, 3.9)), color: hex('#ff5a4a'), tall: 2, bevel: 1.2, skin: 0.2, cast: 0 }], { seed: 9766 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9768 });

const C = { w: 80, h: 112, suelo: 100, cx: 37 };
await generar({
  script: import.meta.url,
  carpeta: 'estatua',
  recortar: true,
  pieces: { fondo },
  atlases: {
    yo: Object.fromEntries(Object.entries(ESTATUAS).map(([n, make]) => [n, () => sculpt(C.w, C.h, make(), { ground: C.suelo, cx: C.cx })])),
    cosas: { pedestal, sombrero, ojo0: ojo(0), ojo1: ojo(1), ojo2: ojo(2), vida, mancha, blanco, estrella },
  },
  meta: { yo: { origin: { x: C.cx / C.w, y: C.suelo / C.h } } },
});
