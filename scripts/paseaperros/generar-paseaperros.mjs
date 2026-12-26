// Los dibujos del nivel del paseaperros, de plastilina → public/assets/paseaperros (npm run paseaperros).
//
//   npm run paseaperros                    todo
//   npm run paseaperros -- cosas           sólo ese atlas, o el piso
//   npm run paseaperros -- --rapido        una pasada de prueba, con menos detalle
import { clayOf, generar } from '../plastilina/exportar.mjs';
import { ball, both, box, cut, join, model, poly, stick, within } from '../plastilina/formas.mjs';
import { clamp, fbm, hash, hex, knead, lerp, mixColor, noise, smooth } from '../plastilina/plastilina.mjs';

// ================================================================== el piso

const LARGO = 320;
const LAP = 2;
const ALTO = 200;
/** Hasta acá, la vereda de las casas; después el cordoncito y la plaza (u desde arriba). */
const VEREDA = 25;

/** Adoquines de la plaza, clarito y parejo para que se vea lo que hay que esquivar. Se repite cada 320 u. */
const piso = () =>
  clayOf(LARGO + LAP, ALTO).render((px, y) => {
    const x = px % LARGO;
    const mud = 0.3 * knead(x, y * 2, 8103, 1, LARGO);
    if (y < VEREDA) {
      // Baldosas grandes de la vereda.
      const [ex, ey] = [Math.min(x % 20, 20 - (x % 20)), Math.min(y % 9, 9 - (y % 9)) * 1.6];
      const joint = smooth(0.9, 0.1, Math.min(ex, ey));
      const tone = hash(Math.floor(x / 20), Math.floor(y / 9), 8105) - 0.5;
      return { h: mud - 0.7 * joint, color: mixColor(mixColor(hex('#cfc8c0'), hex('#b9b1ab'), 0.5 + tone * 0.7), hex('#8d8488'), 0.55 * joint), shade: lerp(0.66, 1, smooth(0, 12, y)), shine: 0.05 };
    }
    if (y < VEREDA + 5) {
      const seam = smooth(0.8, 0.1, Math.min(x % 32, 32 - (x % 32)));
      const top = smooth(2.8, 2, y - VEREDA);
      return { h: 1.6 * top + mud - 0.6 * seam, color: mixColor(hex('#a59da0'), hex('#dcd6cd'), top * (1 - 0.4 * seam)), shine: 0.08 };
    }
    // Adoquines: hileras corridas, cada uno con su tono.
    const row = Math.floor((y - VEREDA) / 8);
    const u = (x + (row % 2) * 8 + 1.2 * noise(y / 9, 3, 8107)) % 16;
    const v = (y - VEREDA) % 8;
    const id = Math.floor(((x + (row % 2) * 8) % LARGO) / 16);
    const e = Math.min(u, 16 - u, Math.min(v, 8 - v) * 1.5) + 0.35 * noise(x / 2.2, y / 2.2, 8109, LARGO / 2.2);
    const tone = hash(id, row, 8111);
    const base = tone < 0.2 ? hex('#a7a9bd') : tone < 0.45 ? hex('#c4b7b4') : tone < 0.75 ? hex('#b6aeb6') : hex('#cbbfae');
    const stain = clamp(0.5 + fbm(x, y * 2, 60, 3, 8113, LARGO));
    return { h: 0.95 * smooth(0.2, 2.4, e) + mud, color: mixColor(mixColor(hex('#968d9b'), base, smooth(0.3, 1.5, e)), hex('#968e9c'), 0.28 * stain), shade: lerp(0.8, 1, smooth(VEREDA + 4, VEREDA + 14, y)), shine: 0.08 };
  });

// ================================================================== los puestos

const flor = (x, y, color) => [
  { d: ball(x, y, 0.9), color: hex('#ffd84a'), tall: 3.2, bevel: 0.8, skin: 0.2 },
  { d: join(0.2, ...Array.from({ length: 5 }, (_, i) => ball(x + 1.7 * Math.cos(i * 1.257), y + 1.7 * Math.sin(i * 1.257), 1.2))), color: hex(color), tall: 2.8, bevel: 1, skin: 0.3 },
];

/** La mesa con su mantel, que cae en pliegues. */
const mantel = (w, top, h, a, b, seed) => {
  const cloth = within((x, y) => Math.min(x - 3, w - 3 - x, y - top, h - 3.4 + 1.3 * Math.sin(x * 0.55) - y), [0, top - 1, w, h]);
  const plano = box(w / 2, top + 2.6, w / 2 - 1.6, 4, 2);
  return [
    { d: plano, color: (x) => (Math.floor((x + 1) / 7) % 2 ? hex(a) : hex(b)), tall: 2.6, bevel: 1.6, skin: 0.4, cast: 2 },
    { d: cloth, color: (x, y) => mixColor(Math.floor((x + 1) / 7) % 2 ? hex(a) : hex(b), hex('#3a2a44'), 0.1 + 0.14 * smooth(0, 1, Math.sin(x * 0.55))), h: (x, y) => 1.6 + 1.1 * Math.sin(x * 0.55) * smooth(top + 4, h, y), skin: 0.4, seed },
  ];
};

/** El puesto de antigüedades: el gramófono, los sifones y la lámpara. */
const puesto0 = () => {
  const [w, h, t] = [66, 50, 25];
  const sifon = (x, color) => [
    { d: join(0.3, box(x, t - 15.4, 1.5, 2, 0.4), stick(x, t - 15, x + 4, t - 14, 0.8)), color: hex('#c9d0da'), tall: 2.6, bevel: 1, shine: 0.8, skin: 0.1 },
    { d: join(1, box(x, t - 5, 3.4, 6.4, 1.6), box(x, t - 11.6, 1.7, 2, 0.6)), color: (px) => mixColor(hex(color), hex('#ffffff'), 0.5 * smooth(1.2, 0, Math.abs(px - x + 1.4))), tall: 2.6, bevel: 2.4, shine: 0.8, skin: 0.1, cast: 2 },
  ];
  const [gx, gy] = [16, t - 5];
  return model(w, h, [
    // La bocina del gramófono.
    { d: ball(gx + 1.4, gy - 11.4, 3, 3.6), color: hex('#7a4a1c'), tall: 2.2, bevel: 1.4, skin: 0.2 },
    { d: join(0, ball(gx + 1, gy - 11.6, 8, 8.4)), color: (x, y) => mixColor(hex('#f4cb52'), hex('#c88a24'), 0.5 + 0.5 * Math.cos(Math.atan2(y - gy + 11.6, x - gx - 1) * 8)), h: (x, y) => 3.4 - 0.32 * (8 - Math.hypot(x - gx - 1, y - gy + 11.6)), shine: 0.7, skin: 0.2, cast: 3 },
    { d: stick(gx + 4, gy - 6, gx + 6, gy, 1.2), color: hex('#d9a63c'), tall: 1.6, bevel: 1, shine: 0.7 },
    { d: box(gx + 2, gy + 2, 8, 3, 0.8), color: (x, y) => mixColor(hex('#b0503a'), hex('#8a3a2c'), clamp(0.5 + noise(x / 4, y, 8203))), tall: 2.4, bevel: 1.4, skin: 0.4, shine: 0.3, cast: 2 },
    ...sifon(34, '#3f9fc4'), ...sifon(43.6, '#57b06a'),
    // La lámpara de vidrios de colores.
    { d: both(poly([[50, 13], [61, 13], [64.4, 21], [47, 21]], 1.4), ball(55.6, 21, 9, 9)), color: (x, y) => hex(['#e8554a', '#f2c53a', '#3f9a94', '#f08fb0'][(Math.floor((x - 46) / 3.2) + Math.floor(y / 3)) % 4]), tall: 2.6, bevel: 1.8, shine: 0.6, glow: 0.12, skin: 0.2, cast: 2 },
    { d: join(0.4, stick(55.6, 20, 55.6, t, 1), box(55.6, t - 0.4, 4, 1.4, 0.6)), color: hex('#c98d34'), tall: 1.6, bevel: 1, shine: 0.6 },
    ...mantel(w, t - 1, h, '#d9455f', '#fbeedd', 8210),
  ], { seed: 8200 });
};

/** El puesto de los discos y las teteras. */
const puesto1 = () => {
  const [w, h, t] = [66, 50, 25];
  const tetera = (x, color) => [
    { d: ball(x, t - 9.6, 1.1), color: hex('#ffffff'), tall: 3, bevel: 1, skin: 0.1 },
    ...flor(x, t - 4, '#ffffff'),
    { d: join(0.8, ball(x, t - 4, 5.2, 4.6), box(x, t - 8, 3, 1, 0.6), stick(x + 4, t - 3, x + 8, t - 7.4, 1.1), cut(ball(x - 5.4, t - 4.4, 3), ball(x - 5.4, t - 4.4, 1.7))), color: hex(color), tall: 2.8, bevel: 2.6, shine: 0.6, skin: 0.2, cast: 2 },
  ];
  const disco = (x, y, color) => [
    { d: ball(x, y, 2.1), color: hex(color), tall: 1.8, bevel: 0.6, skin: 0.1 },
    { d: ball(x, y, 6.6), color: (px, py) => mixColor(hex('#2b2830'), hex('#6f6c78'), 0.4 * smooth(0.4, 1, Math.sin(Math.hypot(px - x, py - y) * 4))), tall: 1.6, bevel: 0.7, shine: 0.5, skin: 0, cast: 2 },
  ];
  return model(w, h, [
    ...disco(12, t - 6, '#f2c53a'),
    ...disco(22, t - 7.4, '#e8554a'),
    ...tetera(38, '#3f8fc4'),
    // El reloj de péndulo.
    { d: join(0, stick(55, t - 13, 55, t - 16, 0.5), stick(55, t - 13, 57, t - 12.4, 0.5)), color: hex('#2b2830'), tall: 3.2, bevel: 0.4, skin: 0 },
    { d: ball(55, t - 13, 4.2), color: hex('#fff8ea'), tall: 2.6, bevel: 0.8, shine: 0.4, skin: 0.1 },
    { d: ball(55, t - 3.4, 1.6), color: hex('#f2c53a'), tall: 2.6, bevel: 1.2, shine: 0.8 },
    { d: join(0.6, box(55, t - 7.6, 5.8, 9, 1), poly([[48.6, t - 16], [61.4, t - 16], [55, t - 21.6]], 0.8)), color: (x, y) => mixColor(hex('#c0563a'), hex('#8f3c2a'), clamp(0.5 + noise(x, y / 5, 8223))), tall: 2.2, bevel: 1.6, shine: 0.3, skin: 0.4, cast: 2.4 },
    ...mantel(w, t - 1, h, '#3f7fb4', '#fbeedd', 8230),
  ], { seed: 8220 });
};

/** Mesita de café con dos sillas. */
const mesa = () => {
  const [w, h] = [46, 34];
  const silla = (x, s) => [
    { d: join(0.4, stick(x, 18, x, 32, 1), stick(x + s * 8, 19, x + s * 8.6, 32, 1), box(x + s * 4, 18.4, 5, 1.6, 0.8), stick(x, 18, x - s * 1.6, 4, 1.1), cut(box(x - s * 1.4, 7, 1.7, 5.4, 1.2), box(x - s * 1.4, 7, 0.4, 3, 0.2))), color: hex('#2f8f7a'), tall: 2.2, bevel: 1.3, shine: 0.4, skin: 0.3, cast: 2 },
  ];
  return model(w, h, [
    // Dos cafecitos.
    ...[18.6, 27].flatMap((x) => [{ d: join(0.3, box(x, 9.4, 1.8, 1.8, 0.6), cut(ball(x + 2.2, 9.4, 1.3), ball(x + 2.2, 9.4, 0.6))), color: hex('#ffffff'), tall: 3, bevel: 1, shine: 0.5, skin: 0.1 }]),
    { d: box(23, 13, 10.6, 2.2, 1.8), color: hex('#fff4e2'), tall: 3, bevel: 1.6, shine: 0.4, skin: 0.3, cast: 3 },
    { d: join(0.5, stick(23, 14, 23, 30, 1.3), stick(23, 28, 16.6, 32, 1), stick(23, 28, 29.4, 32, 1)), color: hex('#3a3544'), tall: 2, bevel: 1.2, shine: 0.4 },
    ...silla(6, 1), ...silla(40, -1),
  ], { seed: 8240 });
};

/** Banco de plaza, verde. */
const banco = () => {
  const [w, h] = [46, 28];
  const tabla = (y, k) => ({ d: box(w / 2, y, 21, 1.7, 0.9), color: (x, yy) => mixColor(hex('#4fa05a'), hex('#35784a'), clamp(0.4 + k + 0.6 * noise(x / 8, yy, 8261))), tall: 2.4, bevel: 1.2, shine: 0.25, skin: 0.4, cast: 1.6 });
  return model(w, h, [
    tabla(16.8, 0), tabla(13.6, 0.1), tabla(8, 0), tabla(3.6, 0.1),
    { d: join(0.5, ...[6, w - 6].flatMap((x) => [stick(x, 2, x, 18, 1.4), stick(x, 17, x - 1.6, 26, 1.5), stick(x, 17, x + 2.6, 26, 1.5)])), color: hex('#3a3544'), tall: 1.8, bevel: 1.2, shine: 0.4, cast: 2 },
  ], { seed: 8260 });
};

/** Cantero redondo, con flores. */
const cantero = () => {
  const [w, h] = [40, 32];
  const hojas = Array.from({ length: 34 }, (_, i) => {
    const a = hash(i, 1, 8281) * Math.PI;
    const r = Math.sqrt(hash(i, 2, 8281));
    const [x, y] = [w / 2 + 14.6 * r * Math.cos(a), 16 - 11 * r * Math.sin(a)];
    return { d: ball(x, y, 3.2, 2.2), color: hex(['#5aa850', '#7ac05a', '#3f8a48'][i % 3]), tall: 2 + hash(i, 3, 8281), bevel: 1.5, skin: 0.3, shine: 0.25, cast: 1.4 };
  });
  const flores = Array.from({ length: 9 }, (_, i) => flor(8 + 24 * hash(i, 5, 8283), 6 + 9 * hash(i, 6, 8283), ['#f0556a', '#ffffff', '#f7a03a', '#c07ae0'][i % 4])).flat();
  return model(w, h, [
    ...flores,
    { d: join(1.2, box(w / 2, 18, 18, 2.8, 2.4)), color: hex('#e9e2d6'), tall: 3.4, bevel: 2, skin: 0.5, cast: 3 },
    { d: poly([[4, 18], [36, 18], [32, 30], [8, 30]], 2), color: (x, y) => mixColor(hex('#d6cdc0'), hex('#aba294'), smooth(20, 30, y)), tall: 3, bevel: 2.6, skin: 0.7 },
    ...hojas,
  ], { seed: 8280 });
};

// ================================================================== carteles

/** La huella que cuenta los perros. */
const huella = () => {
  const pad = join(1, ball(11, 14.4, 5, 4), ball(8, 16, 3), ball(14, 16, 3));
  const toes = [[4, 9], [8.4, 5], [13.6, 5], [18, 9]].map(([x, y]) => ball(x, y, 2.1, 2.7));
  return model(22, 22, [{ d: join(0, pad, ...toes), color: hex('#ffd9a0'), tall: 2.4, bevel: 1.8, shine: 0.3, skin: 0.4, cast: 1 }], { seed: 8300 });
};
const flecha = () => model(30, 36, [{ d: join(0.4, box(15, 11, 5.4, 9.4, 1.4), poly([[2, 18], [28, 18], [15, 34]], 1.2)), color: hex('#57c765'), tall: 2.6, bevel: 2, shine: 0.45 }, { d: join(0.4, box(15, 11, 6.8, 10.4, 1.8), poly([[0.6, 16.6], [29.4, 16.6], [15, 35.6]], 1)), color: hex('#ffffff'), tall: 1, bevel: 1, skin: 0.3 }], { seed: 8310 });
const estrella = () => model(12, 12, [{ d: poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 2.4 : 5.4; return [6 + r * Math.cos(a), 6 + r * Math.sin(a)]; }), 0.3), color: hex('#ffd23f'), tall: 1.6, bevel: 1.2, shine: 0.5, glow: 0.2 }], { seed: 8320 });

/** Banderines de la feria, de farol a farol. */
const banderines = () => {
  const [w, h] = [160, 30];
  const sag = (x) => 3 + 13 * (1 - ((x - w / 2) / (w / 2)) ** 2);
  return model(w, h, [
    { d: join(0, ...Array.from({ length: 16 }, (_, i) => stick(i * 10, sag(i * 10), i * 10 + 10, sag(i * 10 + 10), 0.6))), color: hex('#fff4e2'), tall: 1.4, bevel: 0.6, skin: 0.2 },
    ...Array.from({ length: 13 }, (_, i) => { const x = 11 + i * 11.5; const y = sag(x); return { d: poly([[x - 4, y], [x + 4, y], [x + 0.4, y + 10]], 0.5), color: hex(['#e8554a', '#f2c53a', '#3f9a94', '#5f8fd0', '#f08fb0'][i % 5]), tall: 1.2, bevel: 0.8, skin: 0.4, cast: 1 }; }),
  ], { seed: 8330 });
};

await generar({
  script: import.meta.url,
  carpeta: 'paseaperros',
  pieces: { piso },
  atlases: { cosas: { puesto0, puesto1, mesa, banco, cantero, huella, flecha, estrella, banderines } },
});
