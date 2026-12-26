// Los dibujos del nivel del bote, de plastilina → public/assets/bote (npm run bote).
//
//   npm run bote                    todo
//   npm run bote -- cosas           sólo ese atlas (bote, cosas), o el agua, la ribera o la orilla
//   npm run bote -- --rapido        una pasada de prueba, con menos detalle
import { sculpt } from '../plastilina/escultura.mjs';
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { ball, both, box, cut, join, model, poly, stick, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, knead, lerp, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';
import { CUADROS } from './bote.mjs';

const LARGO = 320;
const LAP = 2;

// ================================================================== el río y las orillas (se repiten cada 320 u)

/** El agua, de tiritas de plastilina amasadas: verde azulada, más clara contra el fondo. */
const agua = () =>
  clayOf(LARGO + LAP, 146).render((px, y) => {
    const x = px % LARGO;
    const bend = 5 * Math.sin((x / LARGO) * Math.PI * 6 + y * 0.09) + 3 * Math.sin((x / LARGO) * Math.PI * 10 - y * 0.05);
    const gap = lerp(7, 12, y / 146);
    const w = Math.sin(((y + bend) / gap) * Math.PI * 2);
    const crest = smooth(0.35, 1, w) * smooth(0.05, 0.5, fbm(x, y * 3, 40, 2, 9403, LARGO) + 0.3);
    const tone = fbm(x, y * 2, 46, 3, 9401, LARGO);
    const base = mixColor(hex('#57b3ae'), hex('#2f8494'), smooth(0, 130, y));
    const color = mixColor(mixColor(base, tone > 0 ? hex('#74c8ba') : hex('#25707f'), clamp(Math.abs(tone) * 0.8)), hex('#c4efe2'), 0.55 * crest);
    return { h: 1.3 * crest + 0.5 * w + 0.35 * knead(x, y * 2, 9405, 1, LARGO), color, shade: lerp(0.72, 1, smooth(0, 9, y)), shine: 0.35 };
  });

/** La ribera de La Boca: adoquín, el borde de piedra y las gomas colgadas para los barcos. */
const ribera = () =>
  clayOf(LARGO + LAP, 40).render((px, y) => {
    const x = px % LARGO;
    const mud = 0.3 * knead(x, y, 9411, 1, LARGO);
    if (y < 18) {
      const row = Math.floor(y / 6);
      const u = (x + (row % 2) * 5) % 10;
      const seam = smooth(1, 0.2, Math.min(u, 10 - u, y % 6, 6 - (y % 6)));
      const tone = hash(Math.floor(((x + (row % 2) * 5) % LARGO) / 10), row, 9413) - 0.5;
      return { h: mud - 0.8 * seam, color: mixColor(mixColor(hex('#c4bdc4'), hex('#a39cab'), 0.5 + tone * 0.8), hex('#7d7484'), 0.6 * seam), shade: lerp(0.7, 1, smooth(0, 8, y)), shine: 0.06 };
    }
    if (y < 23) {
      const seam = smooth(0.8, 0.1, Math.min(x % 32, 32 - (x % 32)));
      return { h: 1.8 + mud - 0.8 * seam, color: mixColor(hex('#f0e4c8'), hex('#a89a8a'), 0.7 * seam), shine: 0.1 };
    }
    // Las gomas, cada tanto.
    const g = Math.hypot((x % 64) - 32, y - 31);
    if (g < 6.4 && g > 2.6) return { h: 2.4 * Math.sqrt(Math.max(0, 1 - ((g - 4.5) / 2) ** 2)) + 1, color: mixColor(hex('#3a3640'), hex('#55505e'), 0.5 + 0.5 * Math.sin(Math.atan2(y - 31, (x % 64) - 32) * 14)), shine: 0.2 };
    const seam = smooth(0.9, 0.1, Math.min((x + (y > 31 ? 11 : 0)) % 22, 22 - ((x + (y > 31 ? 11 : 0)) % 22), Math.abs(y - 31)));
    const moss = smooth(32, 40, y + 4 * noise(x / 9, y / 5, 9417, Math.round(LARGO / 9)));
    return { h: mud - 0.8 * seam, color: mixColor(mixColor(hex('#9d96a4'), hex('#6d6577'), 0.6 * seam), hex('#4f8f62'), 0.75 * moss), shade: lerp(0.95, 0.7, smooth(23, 40, y)), shine: 0.08 };
  });

/** La otra orilla, la de este lado: pasto con flores y juncos que asoman contra el agua. */
const orilla = () =>
  clayOf(LARGO + LAP, 56).render((px, y) => {
    const x = px % LARGO;
    let juncos = 0;
    for (let i = 0; i < 70; i++) {
      const jx = (i / 70) * LARGO + 5 * hash(i, 1, 9421);
      if (hash(i, 2, 9421) < 0.25) continue;
      const top = 2 + 9 * hash(i, 3, 9421);
      const dx = Math.abs(x - jx - (y - 16) * 0.12 * (hash(i, 4, 9421) - 0.5));
      if (y > top && y < 20) juncos = Math.max(juncos, smooth(1.2, 0.5, dx));
    }
    const borde = 13 + 2 * Math.sin((x / LARGO) * Math.PI * 8) + 1.4 * Math.sin((x / LARGO) * Math.PI * 22);
    if (y < borde) return { h: 1.2 * juncos, color: hex('#5fae52'), a: juncos, shine: 0.15 };
    const tone = fbm(x, y, 18, 3, 9423, LARGO);
    const color = mixColor(hex('#7cc257'), tone > 0 ? hex('#9ad668') : hex('#579c46'), clamp(Math.abs(tone) * 1.2));
    const barro = smooth(borde + 4, borde, y);
    return { h: 1.8 * smooth(borde, borde + 3, y) + 0.9 * noise(x / 2, y / 2, 9425, LARGO / 2), color: mixColor(color, hex('#c9c08a'), barro), shine: 0.06 };
  });

// ================================================================== los muelles y sus carteles

const tablas = (w, y0, y1, seed) => ({
  d: box(w / 2, (y0 + y1) / 2, w / 2 - 3, (y1 - y0) / 2, 0.6),
  color: (x, y) => mixColor(mixColor(hex('#e6bb7a'), hex('#c9955a'), hash(Math.floor((x - 3) / 7), 1, seed)), hex('#7a5236'), 0.6 * smooth(0.9, 0.2, Math.min((x - 3) % 7, 7 - ((x - 3) % 7)))),
  h: (x) => 1.2 - 0.7 * smooth(0.9, 0.2, Math.min((x - 3) % 7, 7 - ((x - 3) % 7))),
  tall: 2, bevel: 1, skin: 0.6, cast: 3,
});
const poste = (x, y0, y1) => [
  { d: box(x, y0 + 1, 3, 1.6, 1), color: hex('#fff4e2'), tall: 3.4, bevel: 1, skin: 0.3 },
  { d: box(x, (y0 + y1) / 2, 2.4, (y1 - y0) / 2, 1), color: hex('#a87848'), tall: 3, bevel: 1.8, skin: 0.6, cast: 2 },
];
/** El de allá baja hasta el agua; el de este lado sube desde el pasto. */
const muelleNorte = () => model(74, 38, [...poste(6, 14, 37), ...poste(68, 14, 37), tablas(74, 2, 29, 9431), { d: box(37, 31, 33, 2.4, 0.8), color: hex('#a87848'), tall: 1.6, bevel: 1, skin: 0.6 }], { seed: 9430 });
const muelleSur = () => model(74, 40, [...poste(6, 1, 18), ...poste(68, 1, 18), tablas(74, 7, 39, 9435)], { seed: 9434 });

const SIGNOS = [
  // Sol, pez, ancla, corazón, luna y flor: cada muelle con su color.
  ['#f2a02e', () => [ball(13, 13, 4.4), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return stick(13 + 6.2 * Math.cos(a), 13 + 6.2 * Math.sin(a), 13 + 7.8 * Math.cos(a), 13 + 7.8 * Math.sin(a), 0.9); })]],
  ['#2f8fc4', () => [join(0.6, ball(11.4, 13, 6, 4), poly([[15.6, 13], [20.6, 8.6], [20.6, 17.4]], 0.6))]],
  ['#8a5ab8', () => [cut(ball(13, 7, 2.4), ball(13, 7, 1)), stick(13, 9, 13, 20, 1.1), stick(9.6, 11.4, 16.4, 11.4, 1), cut(both(ball(13, 13.4, 7.4), box(13, 18, 8, 3.6, 0.2)), ball(13, 12.4, 6))]],
  ['#e23c5a', () => [join(0.4, ball(9.9, 10.6, 3.9), ball(16.1, 10.6, 3.9), poly([[6.4, 12], [19.6, 12], [13, 20]], 0.8))]],
  ['#3a4f9a', () => [cut(ball(12.4, 13, 7.2), ball(16.2, 11, 6.2))]],
  ['#3f9a5a', () => [...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; return ball(13 + 4.6 * Math.cos(a), 13 + 4.6 * Math.sin(a), 3); }), ball(13, 13, 2)]],
];
/** El cartelito redondo del destino: para la pancarta del muelle y para el globito del que espera. */
const signo = ([color, shape]) => () =>
  model(26, 26, [
    { d: join(0, ...shape()), color: hex('#fffaf0'), tall: 2, bevel: 1.4, shine: 0.3, skin: 0.2 },
    { d: ball(13, 13, 11), color: hex(color), tall: 2, bevel: 2, shine: 0.35, skin: 0.4 },
    { d: ball(13, 13, 12.4), color: hex('#fffaf0'), tall: 1.4, bevel: 1.4, skin: 0.3, cast: 1.4 },
  ], { seed: 9440 });
const palo = () => model(8, 44, [{ d: stick(4, 3, 4, 42, 1.4), color: hex('#e8e2d4'), tall: 2.2, bevel: 1.2, shine: 0.3, skin: 0.4 }], { seed: 9445 });
const globo = () => model(30, 34, [{ d: join(1, ball(15, 14, 13.4, 12.6), poly([[10, 23], [20, 23], [13, 32]], 0.6)), color: hex('#fffdf6'), tall: 2, bevel: 2.4, shine: 0.3, skin: 0.3, cast: 1.4 }], { seed: 9446 });

// ================================================================== lo que flota

/** Lo que está en el agua se corta en la línea del agua, con su anillo de espuma. */
const espumita = (w, y, rx) => ({ d: cut(ball(w / 2, y, rx, 2.6), ball(w / 2, y - 0.9, rx - 2, 1.6)), color: hex('#e4fbf4'), tall: 1.2, bevel: 0.9, skin: 0.3 });
const boya = () =>
  model(28, 38, [
    espumita(28, 33, 11.4),
    { d: ball(14, 4, 2.6), color: hex('#ffd23f'), tall: 3, bevel: 2, shine: 0.7, glow: 0.3 },
    { d: join(0, stick(14, 6, 14, 14, 1), stick(10, 20, 13, 10, 0.8), stick(18, 20, 15, 10, 0.8)), color: hex('#4a4853'), tall: 2, bevel: 0.9, shine: 0.4 },
    { d: both(poly([[8, 17], [20, 17], [23, 33], [5, 33]], 1.6), box(14, 25, 12, 8.4, 0.2)), color: (x, y) => (y > 22 && y < 27 ? hex('#fffaf0') : hex('#e23c34')), tall: 3.4, bevel: 4, shine: 0.45, skin: 0.5, cast: 2 },
  ], { seed: 9450 });
const camalote = () => {
  const [w, h] = [66, 28];
  const hojas = Array.from({ length: 40 }, (_, i) => {
    const a = hash(i, 1, 9461) * Math.PI * 2;
    const r = Math.sqrt(hash(i, 2, 9461));
    const [x, y] = [w / 2 + 26 * r * Math.cos(a), 17 + 7.4 * r * Math.sin(a)];
    return { y, p: { d: ball(x, y, 4.2, 2.6), color: hex(['#5cb04e', '#7cc65a', '#3f8f48'][i % 3]), tall: 2.2, bevel: 1.8, skin: 0.4, shine: 0.35, cast: 1.4 } };
  }).sort((a, b) => b.y - a.y).map(({ p }) => p);
  const flor = (x, y) => [{ d: ball(x, y, 1.1), color: hex('#ffd23f'), tall: 3.4, bevel: 0.8 }, { d: join(0.2, ...[0, 1, 2, 3, 4].map((i) => ball(x + 2.2 * Math.cos(i * 1.257), y + 1.9 * Math.sin(i * 1.257), 1.7))), color: hex('#b48ae8'), tall: 3, bevel: 1.2, skin: 0.2, cast: 1 }];
  return model(w, h, [...flor(20, 9), ...flor(36, 7), ...flor(48, 12), ...hojas, { d: ball(w / 2, 19, 30, 7.4), color: hex('#d5f5ea'), tall: 0.8, bevel: 1, skin: 0.3 }], { seed: 9460 });
};
const botella = () => model(30, 16, [espumita(30, 11.4, 13), { d: both(join(1.4, box(13, 8.6, 8, 3.8, 2.6), box(22.6, 7.4, 3.4, 1.7, 0.8)), box(15, 5.4, 16, 6, 0.1)), color: hex('#5fc27a'), tall: 3, bevel: 3, shine: 0.9, skin: 0.1, cast: 1.4 }], { seed: 9470 });
const bolsa = () => model(28, 24, [espumita(28, 19, 12), { d: both(join(2, ball(14, 14, 9.4, 8), stick(11, 6, 8, 2, 1.4), stick(17, 6, 20, 2, 1.4)), box(14, 9.4, 14, 10, 0.1)), color: (x, y) => mixColor(hex('#4a4658'), hex('#6d687e'), clamp(0.5 + noise(x / 3, y / 3, 9473))), tall: 3, bevel: 4, shine: 0.7, skin: 0.8, cast: 1.6 }], { seed: 9472 });
const goma = () => model(34, 18, [espumita(34, 12, 15.4), { d: both(cut(ball(17, 9.6, 13, 6), ball(17, 8.4, 6.6, 2.4)), box(17, 6, 17, 7.4, 0.1)), color: (x) => mixColor(hex('#34303a'), hex('#5a5563'), 0.5 + 0.5 * Math.sin(x * 2)), tall: 3.4, bevel: 3, skin: 0.4, shine: 0.25, cast: 1.6 }], { seed: 9474 });

/** Los barcos que cruzan: un remolcador y una chata cargada. Miran a la derecha. */
const proa = (w, top, bottom, back = 5) => poly([[back, top + 3], [w - 24, top + 3], [w - 5, top - 3], [w - 14, bottom], [back + 6, bottom]], 2);
const estela = (w, y) => [{ d: join(0.8, ball(w - 13, y, 11, 3), ball(w / 2, y + 0.6, w / 2 - 10, 2.2), ball(13, y, 11, 2.8)), color: hex('#e4fbf4'), tall: 1.6, bevel: 1.4, skin: 0.4 }];
const ojos = (list) => list.map(([x, y]) => ({ d: ball(x, y, 2.5), color: hex('#cdeaf5'), tall: 3.2, bevel: 1.2, shine: 0.8, skin: 0 }));
const remolcador = () =>
  model(116, 78, [
    ...estela(116, 72),
    ...ojos([[32, 60], [46, 60], [60, 60]]),
    ...[70, 82, 94].map((x) => ({ d: cut(ball(x, 55, 5), ball(x, 55, 2.2)), color: hex('#34303a'), tall: 3.4, bevel: 1.8, skin: 0.4 })),
    { d: both(proa(116, 48, 73), box(58, 58, 58, 14, 0.1)), color: (x, y) => (y < 54 ? hex('#fffaf0') : hex('#e2603a')), tall: 3.6, bevel: 4, shine: 0.35, skin: 0.6, cast: 3 },
    // La cabina, la chimenea y su bandera.
    ...[50, 61].map((x) => ({ d: box(x, 27, 4, 4, 1), color: hex('#8fd0e8'), tall: 2.6, bevel: 0.8, shine: 0.9, skin: 0 })),
    { d: box(55, 18, 16, 2.4, 1.2), color: hex('#e23c34'), tall: 3, bevel: 1.4, cast: 2 },
    { d: box(55, 33, 13.4, 15, 1.4), color: hex('#fff4dc'), tall: 2.6, bevel: 2, skin: 0.6, cast: 2 },
    { d: box(30, 40, 11, 11, 1.4), color: hex('#3f9a94'), tall: 2.4, bevel: 2, skin: 0.6 },
    { d: box(30, 20, 5.4, 13, 1), color: (x, y) => (y < 11 ? hex('#34303a') : y < 18 ? hex('#fffaf0') : hex('#f2c53a')), tall: 2.6, bevel: 2.6, shine: 0.3, cast: 2 },
    { d: stick(90, 26, 90, 46, 0.9), color: hex('#e8e2d4'), tall: 1.8, bevel: 0.8 },
  ], { seed: 9480 });
const chata = () =>
  model(124, 66, [
    ...estela(124, 60),
    { d: both(proa(124, 40, 62), box(62, 48, 62, 12, 0.1)), color: (x, y) => (y < 45 ? hex('#f2c53a') : hex('#3a5a8c')), tall: 3.6, bevel: 4, shine: 0.35, skin: 0.6, cast: 3 },
    // La carga: contenedores de colores.
    ...[[44, 34, '#e8554a'], [70, 34, '#3f9a94'], [57, 20, '#f08fb0']].map(([x, y, c]) => ({ d: box(x, y, 12.4, 6.6, 0.8), color: hex(c), h: (px) => 0.6 * Math.sin(px * 1.8), tall: 2.6, bevel: 1.2, skin: 0.4, cast: 2 })),
    { d: box(18, 26, 4, 4, 1), color: hex('#8fd0e8'), tall: 2.6, bevel: 0.8, shine: 0.9, skin: 0 },
    { d: box(19, 15, 12, 2.2, 1), color: hex('#2f8f7a'), tall: 3, bevel: 1.2, cast: 2 },
    { d: box(19, 29, 10, 13, 1.2), color: hex('#fff4dc'), tall: 2.6, bevel: 2, skin: 0.6, cast: 2 },
  ], { seed: 9490 });

const flecha = () => model(30, 36, [{ d: join(0.4, box(15, 11, 5.4, 9.4, 1.4), poly([[2, 18], [28, 18], [15, 34]], 1.2)), color: hex('#57c765'), tall: 2.6, bevel: 2, shine: 0.45 }, { d: join(0.4, box(15, 11, 6.8, 10.4, 1.8), poly([[0.6, 16.6], [29.4, 16.6], [15, 35.6]], 1)), color: hex('#ffffff'), tall: 1, bevel: 1, skin: 0.3 }], { seed: 9500 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 2.4 : 5.4; return [6 + r * Math.cos(a), 6 + r * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 1.6, bevel: 1.2, shine: 0.5, glow: 0.2 }], { seed: 9510 });
const sol = () => model(24, 24, [{ d: ball(12, 12, 6.4), color: hex('#ffb52e'), tall: 3, bevel: 4, shine: 0.4, glow: 0.3 }, { d: join(0, ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return stick(12 + 8 * Math.cos(a), 12 + 8 * Math.sin(a), 12 + 10.4 * Math.cos(a), 12 + 10.4 * Math.sin(a), 1.2); })), color: hex('#ffd23f'), tall: 1.8, bevel: 1.2, glow: 0.3 }], { seed: 9520 });
const espuma = (k) => () => model(100, 14, [{ d: join(1.2, ...Array.from({ length: 13 }, (_, i) => { const u = (i / 12) * 2 - 1; return ball(50 + u * 44, 7 + (k ? 1 : -0.6) * Math.sin(i * 2.1), 5.4 - 2 * Math.abs(u), 2.6 + Math.sin(i * 1.7 + k * 2) * 0.7); })), color: hex('#e4fbf4'), tall: 1.8, bevel: 1.8, skin: 0.4, shine: 0.3 }], { seed: 9530 + k });
const salpicon = () => model(10, 12, [{ d: join(1.4, ball(5, 7.4, 3.2), poly([[3, 6], [7, 6], [5, 1]], 0.6)), color: hex('#a9e4e0'), tall: 2.4, bevel: 2, shine: 0.8, skin: 0.1 }], { seed: 9540 });

const [W, H] = [118, 78];
await generar({
  script: import.meta.url,
  carpeta: 'bote',
  pieces: { agua, ribera, orilla },
  atlases: {
    bote: Object.fromEntries(Object.entries(CUADROS).map(([n, make]) => [n, () => sculpt(W, H, make(), { ground: H - 18, cx: W / 2, tilt: 0.3 })])),
    cosas: {
      muelleNorte, muelleSur, palo, globo, boya, camalote, basura0: botella, basura1: bolsa, basura2: goma, barco0: remolcador, barco1: chata,
      ...Object.fromEntries(SIGNOS.map((s, i) => [`signo${i}`, signo(s)])),
      flecha, estrella, sol, espuma0: espuma(0), espuma1: espuma(1), salpicon,
    },
  },
});
