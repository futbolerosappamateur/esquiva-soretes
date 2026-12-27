// Los dibujos de la exposición canina, de plastilina → public/assets/exposicion (npm run exposicion).
//
//   npm run exposicion                 todo
//   npm run exposicion -- cosas        sólo ese atlas (yo, caniche, cosas) o la pista
//   npm run exposicion -- --rapido     una pasada de prueba, con menos detalle
import { gato } from '../gato/figuras.mjs';
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { ball, box, join, model, poly, stick, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, knead, lerp, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { CANICHE, enganches, PRESENTA } from './figuras.mjs';

const BLANCO = hex('#fbf6ea');
const ROSA = hex('#e2458f');
const ORO = hex('#ffd23f');

// ================================================================== la pista

const ANCHO = 256;
/** Desde la línea de las casas: vereda, el borde blanco, la alfombra y el pasto (igual que en exposicionTuning.ts). */
const ALFOMBRA = [26, 124];
const ALTO = 172;
const pista = () =>
  clayOf(ANCHO, ALTO, { wrap: true }).render((x, y) => {
    const mud = 0.3 * knead(x, y * 2, 9303, 1, ANCHO);
    if (y < ALFOMBRA[0] - 4) {
      const [ex, ey] = [Math.min(x % 32, 32 - (x % 32)), Math.min(y % 11, 11 - (y % 11)) * 1.5];
      const joint = smooth(0.8, 0.1, Math.min(ex, ey));
      const tone = hash(Math.floor(x / 32), Math.floor(y / 11), 9305) - 0.5;
      return { h: mud - 0.7 * joint, color: mixColor(mixColor(hex('#e4dccd'), hex('#cfc5b6'), 0.5 + tone * 0.7), hex('#938a8c'), 0.5 * joint), shade: lerp(0.66, 1, smooth(0, 12, y)), shine: 0.08 };
    }
    const [a, b] = ALFOMBRA;
    if (y > b + 4) {
      // Pasto cortito, del lado de acá.
      const mata = noise(x / 2.4, y / 1.6, 9311);
      return { h: mud + 0.8 * mata, color: mixColor(hex('#7cc25a'), hex('#5aa548'), clamp(0.5 + 0.5 * mata + 0.5 * fbm(x, y * 2, 40, 3, 9313, ANCHO))), shine: 0.06 };
    }
    if (y < a || y > b) {
      const v = y < a ? y - a + 4 : y - b;
      return { h: 1.6 * smooth(0, 0.8, v) * smooth(4, 2.8, v) + mud, color: mixColor(BLANCO, hex('#d9d0c6'), 0.3 * smooth(0.8, 0.1, Math.min(x % 64, 64 - (x % 64)))), shine: 0.2 };
    }
    // La alfombra: verde agua con guarda clara y huellitas cada tanto.
    const pelo = 0.3 * noise(x * 1.1, y * 1.3, 9317);
    const guarda = smooth(0, 0.6, 1.4 - Math.abs(Math.min(y - a, b - y) - 7));
    const huella = (cx, cy) => {
      const [u, v] = [x - cx, (y - cy) * 1.6];
      return Math.max(3 - Math.hypot(u, v - 1.6), ...[[-3.6, -1.6], [-1.3, -4], [1.7, -4], [4, -1.4]].map(([p, q]) => 1.5 - Math.hypot(u - p, v - q)));
    };
    const h = smooth(0, 0.6, Math.max(huella(40, 34 + a), huella(104, 66 + a), huella(168, 34 + a), huella(232, 66 + a)));
    const base = mixColor(hex('#3fa59c'), hex('#368f8a'), clamp(0.5 + fbm(x, y * 2, 46, 3, 9319, ANCHO)));
    return { h: mud + pelo + 0.4 * guarda + 0.25 * h, color: mixColor(mixColor(base, hex('#a5ded2'), guarda * 0.9), hex('#5fbcb0'), h * 0.8), shade: lerp(0.86, 1, smooth(a, a + 6, y)), shine: 0.05 };
  });

// ================================================================== las pruebas

const rayas = (px, k) => mixColor(BLANCO, ROSA, smooth(-0.15, 0.15, Math.sin(px * k)));
/** La valla cruza toda la alfombra, un poco sesgada: atrás a la derecha, adelante a la izquierda. */
const VALLA = { w: 36, h: 100, x: 18, sesgo: 9, alto: 13, pasto: 96, fondo: 22 };
const valla = () => {
  const { x, sesgo, alto, pasto, fondo } = VALLA;
  const [xa, xb] = [x + sesgo, x - sesgo];
  const palo = (px, py, tall) => ({ d: stick(px, py, px, py - alto - 4, 1.9), color: ORO, tall, bevel: 1.6, shine: 0.4, cast: 2 });
  const barra = (up, tall) => ({ d: stick(xa, fondo - up, xb, pasto - up, 1.7), color: (px, y) => rayas(y, 0.42), tall, bevel: 1.5, shine: 0.4, cast: 2 });
  return model(VALLA.w, VALLA.h, [palo(xb, pasto, 7), barra(alto, 6), barra(alto - 7, 5), palo(xa, fondo, 4)], { seed: 9401 });
};
const vallaCaida = () => {
  const { x, sesgo, pasto, fondo } = VALLA;
  const [xa, xb] = [x + sesgo, x - sesgo];
  return model(VALLA.w, VALLA.h, [
    { d: stick(xa - 4, fondo + 6, xb + 9, pasto - 6, 1.7), color: (px, y) => rayas(y, 0.42), tall: 4, bevel: 1.5, shine: 0.4, cast: 1 },
    { d: stick(xa + 3, fondo + 12, xb - 1, pasto - 9, 1.7), color: (px, y) => rayas(y, 0.42), tall: 3, bevel: 1.5, shine: 0.4, cast: 1 },
  ], { seed: 9402 });
};
/** El aro, en dos mitades: el caniche pasa por el medio. */
const aro = (lado) => () => {
  const [cx, cy, rx, ry] = [15, 22, 8, 17];
  const anillo = (px, py) => {
    const a = Math.atan2((py - cy) / ry, (px - cx) / rx);
    const d = 2.1 - Math.hypot(px - cx - rx * Math.cos(a), py - cy - ry * Math.sin(a));
    return Math.min(d, lado * (px - cx) + 1.4);
  };
  const base = lado > 0 ? [cx + 5, 38] : [cx - 5, 47];
  return model(30, 52, [
    { d: within(anillo, [cx - rx - 3, cy - ry - 3, cx + rx + 3, cy + ry + 3]), color: (px, py) => rayas(Math.atan2((py - cy) / ry, (px - cx) / rx) * 6, 1), tall: 5, bevel: 1.7, shine: 0.5, cast: 1.5 },
    { d: join(0.6, stick(base[0], base[1], base[0], cy + 12, 1.3), box(base[0], base[1], 4, 1.4, 1)), color: ORO, tall: 3, bevel: 1.3, shine: 0.4 },
  ], { seed: 9410 + lado });
};
const charco = () => model(34, 20, [
  { d: join(0, ball(12, 7.6, 3.6, 1), ball(20, 11, 2.4, 0.7)), color: hex('#e4f6ff'), tall: 1.6, bevel: 0.6, shine: 0.9, skin: 0.1 },
  { d: join(3, ball(12, 10, 10, 6), ball(22, 11, 9.6, 5.6), ball(17, 8, 8, 5)), color: (x, y) => mixColor(hex('#7fb4d8'), hex('#5a8fc0'), clamp(0.5 + 0.6 * Math.sin(x * 0.5 + y * 0.8))), tall: 1.2, bevel: 1.6, shine: 0.95, skin: 0.1 },
], { seed: 9420 });

// ================================================================== alrededor

/** Un poste del vallado, con su tramo de soga de 32 de ancho. */
const vallado = () => {
  const soga = (px, py) => 1.3 - Math.abs(py - 6 - 4 * Math.sin((Math.PI * (px - 4)) / 32));
  return model(40, 22, [
    { d: ball(4, 3, 2.4), color: ORO, tall: 6, bevel: 1.6, shine: 0.7 },
    { d: join(0.4, stick(4, 4, 4, 19, 1.3), box(4, 19.6, 3.4, 1.2, 0.8)), color: hex('#e8b830'), tall: 5, bevel: 1.2, shine: 0.6 },
    { d: within((px, py) => Math.min(soga(px, py), px - 4, 36.4 - px), [2, 3, 38, 14]), color: (px) => mixColor(ROSA, hex('#c23478'), 0.5 + 0.5 * Math.sin(px * 1.9)), tall: 3.4, bevel: 1.1, shine: 0.2 },
  ], { seed: 9430 });
};
/** La mesa de los jueces, con su paño, la copa y los papeles. */
const mesa = () => {
  const [w, h] = [124, 52];
  /** La copa, entre dos jueces: que no le tape la cara a nadie. */
  const CX = 82;
  const festones = join(0, ...Array.from({ length: 7 }, (_, i) => ball(14 + i * 16, 27, 8.4, 5)));
  return model(w, h, [
    { d: join(0.6, poly([[CX - 7, 3], [CX + 7, 3], [CX + 4, 12], [CX - 4, 12]], 1.6), stick(CX, 11, CX, 16, 1.2), box(CX, 17.4, 4.4, 1.4, 0.8)), color: ORO, tall: 7, bevel: 2, shine: 0.9 },
    { d: join(0, ...[-7.6, 7.6].map((dx) => within((x, y) => 1.1 - Math.abs(Math.hypot(x - CX - dx, y - 6.6) - 2.8), [CX + dx - 5, 1, CX + dx + 5, 12]))), color: hex('#e8b830'), tall: 5, bevel: 0.9, shine: 0.9 },
    ...[[24, 0.1], [103, -0.12]].map(([x, a]) => ({ d: box(x, 17.6, 6, 1.1, 0.4, a), color: BLANCO, tall: 6, bevel: 0.5 })),
    { d: box(62, 20.4, 58, 3, 1.6), color: BLANCO, tall: 6, bevel: 1.6, shine: 0.2, cast: 2 },
    { d: join(0, ball(62, 38, 5, 4), ball(55.6, 33.4, 2, 2.4), ball(59.6, 31, 2, 2.6), ball(64.4, 31, 2, 2.6), ball(68.4, 33.4, 2, 2.4)), color: ORO, tall: 5.4, bevel: 1.6, shine: 0.4 },
    { d: festones, color: hex('#f7a7c8'), tall: 4.8, bevel: 1.6, shine: 0.15 },
    { d: poly([[6, 21], [118, 21], [115, 49], [9, 49]], 1.5), color: (x) => mixColor(ROSA, hex('#b92f72'), 0.5 + 0.5 * Math.sin(x * 0.5)), h: (x) => 0.5 * Math.sin(x * 0.5), tall: 3.4, bevel: 2, shine: 0.12 },
  ], { seed: 9440 });
};
/** La paleta donde cada juez levanta su nota. */
const paleta = () => model(24, 32, [
  { d: ball(12, 11.4, 8.4), color: BLANCO, tall: 5.6, bevel: 1.4, shine: 0.2 },
  { d: ball(12, 11.4, 10.6), color: ROSA, tall: 4.6, bevel: 1.8, shine: 0.4 },
  { d: stick(12, 20, 12, 30, 1.6), color: hex('#e8b830'), tall: 3, bevel: 1.4, shine: 0.4 },
], { seed: 9450 });
/** El globo donde los jueces muestran la pose. */
const globo = () => model(78, 62, [
  { d: join(1.6, box(39, 27, 36, 24, 9), poly([[32, 48], [46, 48], [39, 59]], 0.8)), color: hex('#a9dfe6'), tall: 3, bevel: 2.4, shine: 0.2 },
], { seed: 9460 });
const flecha = () => model(20, 20, [{ d: join(0.8, poly([[3, 9.6], [17, 9.6], [10, 2]], 1.2), box(10, 13.6, 3, 5, 1.2)), color: ORO, tall: 4, bevel: 2.4, shine: 0.5, glow: 0.3 }], { seed: 9470 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? 2.43 : 5.4; return [6 + k * Math.cos(a), 6.3 + k * Math.sin(a)]; }), 0.3), color: ORO, tall: 4, bevel: 1.6, shine: 0.6 }], { seed: 9480 });
const gota = () => model(8, 8, [{ d: ball(4, 4, 2.6), color: hex('#8fc6e8'), tall: 3, bevel: 1.6, shine: 0.9, skin: 0.1 }], { seed: 9490 });

const YO = { w: 48, h: 60, suelo: 56, cx: 20 };
const PERRO = { w: 58, h: 52, suelo: 48, cx: 26 };
const cuadros = (C, list) => Object.fromEntries(Object.entries(list).map(([n, make]) => [n, () => sculpt(C.w, C.h, make(), { ground: C.suelo, cx: C.cx })]));
if (process.argv.includes('--enganches')) console.log(JSON.stringify(enganches()));
await generar({
  script: import.meta.url,
  carpeta: 'exposicion',
  recortar: true,
  pieces: { pista },
  atlases: {
    yo: cuadros(YO, PRESENTA),
    caniche: cuadros(PERRO, CANICHE),
    cosas: {
      valla, vallaCaida, aroAtras: aro(1), aroAdelante: aro(-1), charco, vallado, mesa, paleta, globo, flecha, estrella, gota,
      gato0: () => sculpt(36, 36, gato(), { ground: 32, cx: 20 }),
      gato1: () => sculpt(36, 36, gato({ cola: 2, maulla: true }), { ground: 32, cx: 20 }),
    },
  },
  meta: { yo: { origin: { x: YO.cx / YO.w, y: YO.suelo / YO.h } }, caniche: { origin: { x: PERRO.cx / PERRO.w, y: PERRO.suelo / PERRO.h } } },
});
