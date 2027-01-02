// Los dibujos de la lluvia, de plastilina → public/assets/lluvia (npm run lluvia).
//
//   npm run lluvia               todo (es un solo atlas: cosas)
//   npm run lluvia -- --rapido   una pasada de prueba, con menos detalle
//
// Los charcos tienen el tamaño de RAIN.sizes (src/world/rain.ts), que es donde hacen patinar.
import { generar } from '../plastilina/exportar.mjs';
import { ball, both, box, cut, grown, join, model as modelo, stick } from '../plastilina/formas.mjs';
import { clamp, fbm, hex, mixColor, roundEdge, smooth } from '../plastilina/plastilina.mjs';

const model = (w, h, partes, more) => modelo(w, h, partes.flat(9), more);
const AGUA = { shine: 0.8, skin: 0, flat: true };

// ---------------------------------------------------------------- los charcos

/** Medio ancho, medio alto y los bultos del borde: [x, y, rx, ry] en fracciones. */
const CHARCOS = [
  [14, 4.5, [[-0.1, 0, 0.8, 0.9], [0.5, 0.2, 0.5, 0.6], [-0.62, -0.15, 0.38, 0.55]]],
  [20, 5.5, [[0, 0.05, 0.78, 0.92], [0.6, -0.2, 0.4, 0.6], [-0.6, 0.2, 0.4, 0.6], [0.2, -0.4, 0.5, 0.56]]],
  [27, 7, [[-0.25, 0, 0.66, 0.94], [0.42, 0.14, 0.56, 0.74], [-0.72, -0.2, 0.28, 0.5], [0.22, -0.42, 0.44, 0.55]]],
];
const charco = (i) => () => {
  const [rx, ry, bultos] = CHARCOS[i];
  const [w, h] = [rx * 2 + 4, ry * 2 + 4];
  const [cx, cy] = [w / 2, h / 2];
  const d = join(1, ...bultos.map(([x, y, a, b]) => ball(cx + x * rx, cy + y * ry, a * rx, b * ry)));
  // Agua oscura con el cielo nublado reflejado: más clara al fondo. Si es muy clara, parece hielo.
  const reflejo = (x, y) => mixColor(hex('#7fa3cc'), hex('#2f4a72'), clamp((y - 2) / (h - 4) + 0.5 * (fbm(x * 0.5, y * 2, 6, 3, 90 + i) - 0.5)));
  const brillo = (x, y, r) => both(ball(x, y, r, r * 0.16), grown(d, -0.8));
  return model(w, h, [
    { d: join(0, brillo(cx - rx * 0.3, cy - ry * 0.42, rx * 0.34), brillo(cx + rx * 0.34, cy + ry * 0.3, rx * 0.2)), color: hex('#d6e8fa'), glow: 0.3, skin: 0, flat: true, a: 0.7 },
    { d, color: reflejo, h: (x, y, k) => 0.35 * roundEdge(k, 0.6), shine: 0.35, skin: 0, a: 0.8 },
    // La vereda mojada alrededor.
    { d: grown(d, 1.2), color: hex('#39405a'), flat: true, skin: 0, a: 0.32 },
  ], { seed: 700 + i });
};

// ---------------------------------------------------------------- las gotas

const gota = () => model(3, 13, [{ d: join(0.4, stick(1.5, 1.2, 1.5, 9.5, 0.38), ball(1.5, 10.2, 0.7, 1.7)), color: hex('#e4f1ff'), glow: 0.7, ...AGUA }], { seed: 710 });

/** Una coronita de gotas que salta y se abre. `n` gotas, `r` de ancho, `alto` lo que suben. */
const salto = (w, h, n, r, alto, gordo) => (k) => () => {
  const t = (k + 0.6) / 4;
  const piso = h - 2.2;
  return model(w, h, [
    Array.from({ length: n }, (_, i) => {
      const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
      const y = piso - 4 * alto * (1 - 0.35 * u * u) * t * (1 - t) - 0.4;
      return { d: ball(w / 2 + u * r * (0.35 + 0.65 * t), y, gordo * (1 - 0.45 * t), gordo * (1.25 - 0.6 * t)), color: hex('#eef7ff'), glow: 0.5, ...AGUA, a: 0.95 };
    }),
    aro(w / 2, piso, r * (0.35 + 0.65 * t), 0.5, 0.75 * (1 - t) + 0.1),
  ], { seed: 720 + k });
};
/** La gota que pega en la vereda: dos hilitos que saltan para los costados (con puntitos parecía una huella). */
const salpica = (k) => () => {
  const t = (k + 0.6) / 4;
  const hilo = (s) => { const [x, y] = [7 + s * (0.8 + 3.6 * t), 6.6 - 14 * t * (1 - t)]; return stick(x - s * 0.9, y + 1.5 * (1 - t), x + s * 0.5, y - 0.9 * (1 - 1.6 * t), 0.42 - 0.12 * t); };
  return model(14, 9, [{ d: join(0, hilo(-1), hilo(1)), color: hex('#eef7ff'), glow: 0.5, ...AGUA, a: 0.9 - 0.4 * t }], { seed: 715 + k });
};
/** Una onda en el piso, vista en ángulo. */
const aro = (x, y, r, grueso, a) => ({ d: cut(ball(x, y, r, Math.max(0.8, r * 0.3)), ball(x, y, Math.max(0.1, r - grueso * 2), Math.max(0.1, r * 0.3 - grueso))), color: hex('#f0f8ff'), glow: 0.5, ...AGUA, a });
const onda = (k) => () => model(16, 7, [aro(8, 3.5, 2.2 + k * 1.6, 0.55, 0.9 - k * 0.2), k > 1 ? aro(8, 3.5, 0.8 + k * 0.8, 0.45, 0.7 - k * 0.15) : []], { seed: 730 + k });
const cuatro = (nombre, hacer) => Object.fromEntries([0, 1, 2, 3].map((k) => [`${nombre}${k}`, hacer(k)]));

// ---------------------------------------------------------------- los paraguas

const PARAGUAS = [['#e4483c', '#f07a62'], ['#ffcf3a', '#ffe38a'], ['#3f78d8', '#78a8f0'], ['#3fa87a', '#7ad0a4'], ['#8a54c4', '#b88ae4'], ['#2f3346', '#565d78']];
/** De frente: la copa de gajos, la punta y el bastón con su manija. El mango queda en x = 18. */
const paraguas = ([a, b], i) => () => {
  const [cx, base] = [18, 17];
  // La copa: media bola, con el borde de abajo en festones.
  const copa = cut(both(ball(cx, base, 16.4, 13.4), box(cx, 8.5, 18, 8.5, 0)), join(0, ...[-12.3, -4.1, 4.1, 12.3].map((x) => ball(cx + x, base + 0.9, 4, 2.8))));
  const gajo = (x, y) => {
    const alto = Math.sqrt(Math.max(0.02, 1 - ((y - base) / 13.4) ** 2));
    return Math.floor((((x - cx) / (16.4 * alto) + 1) / 2) * 4);
  };
  const costura = (x, y) => {
    const alto = Math.sqrt(Math.max(0.02, 1 - ((y - base) / 13.4) ** 2));
    const u = (((x - cx) / (16.4 * alto) + 1) / 2) * 4;
    return smooth(0.14, 0, Math.abs(u - Math.round(u)));
  };
  return model(36, 46, [
    { d: stick(cx, 1.6, cx, 4.4, 0.8), color: hex('#c8d0dc'), tall: 4, bevel: 0.7, shine: 0.9 },
    { d: copa, color: (x, y) => mixColor(hex(gajo(x, y) % 2 ? a : b), hex(a), 0.15 + 0.4 * costura(x, y)), h: (x, y, d) => 3.2 * roundEdge(d, 6) - 0.5 * costura(x, y), tall: 3, bevel: 3, shine: 0.55, skin: 0.4, cast: 2 },
    { d: join(0, stick(cx, 41, cx, 42, 1.3), stick(cx, 42, cx + 1.6, 43.6, 1.3), stick(cx + 1.6, 43.6, cx + 3.8, 42.4, 1.3)), color: hex('#9a5a2c'), tall: 2.4, bevel: 1.1, shine: 0.5 },
    { d: stick(cx, 14, cx, 41, 0.75), color: hex('#aab2c4'), tall: 1.4, bevel: 0.7, shine: 0.9 },
  ], { seed: 740 + i });
};

await generar({
  script: import.meta.url,
  carpeta: 'lluvia',
  atlases: {
    cosas: {
      ...Object.fromEntries([0, 1, 2].map((i) => [`charco${i}`, charco(i)])),
      gota,
      ...cuatro('salpica', salpica),
      ...cuatro('onda', onda),
      ...cuatro('chapuzon', salto(34, 18, 7, 13, 10, 1.5)),
      ...Object.fromEntries(PARAGUAS.map((c, i) => [`paraguas${i}`, paraguas(c, i)])),
    },
  },
});
