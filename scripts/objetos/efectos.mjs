// Los efectos del juego: polvo, gotas, pedacitos, chispas, papel picado, el globito de «!», el olor,
// las moscas y el «¡PLAF!». Cada función devuelve el dibujo listo (los nombres de cuadro, en
// src/graphics/keys.ts). Son chiquitos y duran un instante: una forma clara y nada más.
import { ball, box, cut, grown, join, model, poly, stick, within } from '../plastilina/formas.mjs';
import { letters } from '../plastilina/letras.mjs';
import { clamp, fbm, hex, mixColor, roundEdge, smooth } from '../plastilina/plastilina.mjs';

const baja = (light, dark, y0, y1) => (x, y) => mixColor(hex(light), hex(dark), smooth(y0, y1, y));

/** Bolita de polvo, del color de la vereda. */
export function polvo(size) {
  const k = size / 6;
  const d = join(0.5 * k, ball(2.3 * k, 3.4 * k, 1.9 * k), ball(3.9 * k, 3.6 * k, 1.8 * k, 1.7 * k), ball(3.1 * k, 2.2 * k, 1.7 * k, 1.6 * k));
  return model(size, size, [{ d, color: baja('#f6ecd8', '#d5c5a4', 0.5 * k, 5.5 * k), tall: 1.3 * k, bevel: 1.5 * k, shine: 0.05, skin: 0.5 }], { seed: 700 });
}

/** Gota de agua: clarita, para poder teñirla. */
export const gota = () => model(2, 2, [{ d: ball(1, 1, 0.92), color: hex('#b9dcec'), tall: 0.8, bevel: 0.8, shine: 1, skin: 0 }], { seed: 702 });

/** Pedacito de lo que se pisó. */
export const pedacito = () =>
  model(3, 3, [{ d: join(0.3, ball(1.35, 1.6, 1.15, 1), ball(1.9, 1.25, 0.85, 0.8)), color: baja('#a86a38', '#6b3d1c', 0.4, 2.7), tall: 0.9, bevel: 0.9, shine: 0.45, skin: 0.3 }], { seed: 704 });

/** Chispa de cuatro puntas. */
export function chispa() {
  const c = 2.5;
  const pts = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const r = i % 2 ? 0.75 : 2.15;
    return [c + Math.cos(a) * r, c + Math.sin(a) * r];
  });
  return model(5, 5, [{ d: poly(pts, 0.28), color: (x, y) => mixColor(hex('#fffbe0'), hex('#ffcb36'), smooth(0.3, 1.7, Math.hypot(x - c, y - c))), tall: 0.8, bevel: 0.7, shine: 0.6, glow: 0.35, skin: 0.1 }], { seed: 706 });
}

/** Papelito blanco: el juego lo tiñe de cada color. */
export const papelito = () => model(3, 2, [{ d: box(1.5, 1, 1.35, 0.85, 0.3), color: hex('#ffffff'), tall: 0.35, bevel: 0.3, skin: 0.1 }], { seed: 708 });

/** Hojita seca que vuela al pisar un montón. */
export function hojita() {
  const d = join(0, ball(2.1, 1.5, 1.6, 0.95), stick(3.4, 1.5, 3.8, 1.3, 0.16));
  return model(4, 3, [{ d, color: (x, y) => mixColor(hex('#d98a35'), hex('#a3551f'), 0.8 * smooth(0.3, 0.05, Math.abs(y - 1.5))), tall: 0.5, bevel: 0.5, skin: 0.2 }], { seed: 710 });
}

/** Globito de historieta con un «!». */
export function exclamacion() {
  const bubble = join(0.4, box(5.5, 5.9, 4.9, 5.4, 4.6), poly([[2.9, 10], [5.2, 10.6], [1.5, 13.9]], 0.35));
  return model(
    11,
    15,
    [
      { d: join(0, poly([[4.7, 2.7], [6.3, 2.7], [5.9, 6.4], [5.1, 6.4]], 0.5), ball(5.5, 8.8, 0.95)), color: baja('#f2574a', '#cf332b', 2, 10), h: (x, y, d) => 1.5 + 0.9 * roundEdge(d, 0.8), shine: 0.45, skin: 0.2 },
      { d: grown(bubble, -0.55), color: hex('#fffdf6'), tall: 1.4, bevel: 1.2, shine: 0.2, skin: 0.6 },
      { d: bubble, color: hex('#3a2436'), tall: 0.6, bevel: 0.5, skin: 0.2 },
    ],
    { seed: 712 },
  );
}

/** Dos hilitos de olor que ondulan: `f` va de 0 a 2. Clarito y sin borde oscuro: uno solo, bien marcado, parecía una viborita. */
export function olor(f) {
  const hilo = (x0, y0, y1, amp, r, fase) => {
    const t = (y) => (y + f * 2.8) * 0.75 + fase;
    // Más finito en las dos puntas.
    const gordo = (y) => r * Math.min(1, smooth(y0 - 0.6, y0 + 3.2, y) * smooth(y1 + 0.6, y1 - 4, y) + 0.12);
    const slope = (y) => Math.hypot(1, Math.cos(t(y)) * amp * 0.75);
    const [mid, half] = [(y0 + y1) / 2, (y1 - y0) / 2];
    return within((x, y) => gordo(y) - Math.abs(x - x0 - Math.sin(t(y)) * amp) / slope(y) - Math.max(0, Math.abs(y - mid) - half), [x0 - amp - r, y0, x0 + amp + r, y1], 1.6);
  };
  const d = join(0, hilo(2.7, 0.7, 13.3, 1.25, 0.72, 0), hilo(6.6, 4.2, 13.3, 1.1, 0.64, 0.45));
  return model(
    9,
    14,
    [
      { d, color: baja('#e2f7a0', '#a9d65a', 0, 13), tall: 0.8, bevel: 0.7, shine: 0.3, skin: 0.1 },
      { d: grown(d, 0.36), color: hex('#7fa53a'), tall: 0.3, bevel: 0.3, skin: 0, a: 0.75 },
    ],
    { seed: 720 },
  );
}

/** Mosca: `f` 0, las alas arriba; 1, abiertas. */
export function mosca(f) {
  const ala = (s) => (f === 0 ? stick(3.5 + s * 0.5, 2.7, 3.5 + s * 1.5, 0.95, 0.72) : stick(3.5 + s * 0.8, 2.8, 3.5 + s * 2.5, 2.2, 0.72));
  return model(
    7,
    6,
    [
      { d: join(0, ball(5.05, 3.45, 0.42), ball(5.2, 4.15, 0.36)), color: hex('#d8463a'), h: (x, y, d) => 1.5 + 0.3 * roundEdge(d, 0.3), shine: 0.6, skin: 0 },
      { d: join(0.25, ball(3, 3.75, 1.75, 1.25), ball(4.7, 3.7, 1.05, 0.98)), color: (x) => mixColor(hex('#4a4060'), hex('#2a2338'), clamp(0.5 + 0.5 * Math.sin(x * 4.2))), tall: 1.2, bevel: 1.1, shine: 0.8, skin: 0.1 },
      { d: join(0, ala(-1), ala(1)), color: hex('#e6f1fa'), tall: 0.4, bevel: 0.4, shine: 0.7, skin: 0, a: 0.85 },
    ],
    { seed: 730 },
  );
}

/** El «¡PLAF!» de historieta. */
export function plaf() {
  const W = 46;
  const H = 28;
  const [cx, cy] = [W / 2, H / 2];
  // Puntas largas y cortas, sin que se note la cuenta.
  const largo = [1, 0.86, 1, 0.9, 1, 0.84, 1, 0.92, 0.98, 0.88, 1];
  const n = largo.length;
  const star = (rx, ry, inner) =>
    Array.from({ length: n * 2 }, (_, i) => {
      const a = ((i + 0.4) / (n * 2)) * Math.PI * 2 - Math.PI / 2;
      const k = i % 2 ? inner : largo[i / 2];
      return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
    });
  const burst = poly(star(21.2, 12.2, 0.7), 0.9);
  const claro = poly(star(17.2, 9.4, 0.78), 0.8);
  const texto = letters('¡PLAF!', 6.8, cx, cy - 3.5);
  return model(
    W,
    H,
    [
      { d: texto, color: baja('#f7604f', '#d2352c', cy - 4, cy + 4), h: (x, y, d) => 2.1 + 1.1 * roundEdge(d, 0.8), shine: 0.5, skin: 0.4 },
      { d: grown(texto, 0.75), color: hex('#6b1f18'), h: (x, y, d) => 1.7 + 0.4 * roundEdge(d, 0.4), skin: 0.1 },
      { d: claro, color: hex('#fff2ad'), h: (x, y, d) => 1 + 0.5 * roundEdge(d, 0.8), shine: 0.2, skin: 0.8 },
      { d: burst, color: (x, y) => mixColor(hex('#ffd746'), hex('#f3a323'), smooth(3, 25, y)), tall: 1.4, bevel: 1.1, shine: 0.35, skin: 0.9 },
      { d: grown(burst, 0.55), color: hex('#7a2a10'), tall: 0.6, bevel: 0.5, skin: 0.2 },
    ],
    { seed: 740 },
  );
}

// ================================================================== los controles táctiles

/** Aro de plastilina: por afuera `R`, y `ancho` de grueso. */
const aro = (c, R, ancho) => cut(ball(c, c, R), ball(c, c, R - ancho));

/** Donde se apoya el pulgar: el aro y un fondo que apenas se nota. */
export const palancaBase = () =>
  model(
    64,
    64,
    [
      { d: aro(32, 31, 4.2), color: hex('#fff6e2'), tall: 2, bevel: 1.9, shine: 0.3, a: 0.95 },
      { d: ball(32, 32, 28), color: hex('#ffffff'), h: () => 0, skin: 0.3, a: 0.13 },
    ],
    { seed: 750 },
  );

/** La palanca, con la huella del pulgar. */
export const palanca = () =>
  model(28, 28, [{ d: ball(14, 14, 13.2), color: baja('#ff7a62', '#d63f35', 2, 27), h: (x, y, d) => 3.6 * roundEdge(d, 5.5) - 1.7 * smooth(8, 2.5, Math.hypot(x - 14, y - 14)), shine: 0.5 }], { seed: 752 });

/** El botón de saltar: suelto o apretado. Es medio transparente, para que se vea la calle. */
export function saltar(apretado = false) {
  const y0 = apretado ? 1 : 0;
  const up = join(0.6, poly([[14.6, 21.6 + y0], [24, 12.4 + y0], [33.4, 21.6 + y0]], 2.1), box(24, 28 + y0, 4.1, 6.6, 1.6));
  return model(
    48,
    48,
    [
      { d: up, color: hex('#fffaf0'), h: (x, y, d) => 1.6 + 1.6 * roundEdge(d, 1.9), shine: 0.35 },
      { d: aro(24, 23.2, 3.4), color: hex('#ffdf6e'), tall: apretado ? 1.1 : 1.9, bevel: 1.6, shine: 0.45, a: 0.97 },
      { d: ball(24, 24, 21), color: hex(apretado ? '#ffb02e' : '#ffc93f'), h: (x, y, d) => (apretado ? -0.4 : 1.1) * roundEdge(d, 5), shine: 0.2, a: apretado ? 0.75 : 0.42 },
    ],
    { seed: 754 },
  );
}

/** Botoncito cuadrado de `size` unidades con su dibujo encima. */
export function botoncito(size, glyph, seed) {
  const c = size / 2;
  const base = box(c, c, c - 0.7, c - 0.7, size * 0.17);
  return model(
    size,
    size,
    [
      { d: glyph(c), color: hex('#fff6e2'), h: (x, y, d) => 1.7 + 0.9 * roundEdge(d, 0.8), shine: 0.35, skin: 0.4 },
      { d: base, color: baja('#7a5a92', '#54396c', 1, size - 1), tall: 1.7, bevel: 1.6, shine: 0.35 },
      { d: grown(base, 0.4), color: hex('#241530'), tall: 0.5, bevel: 0.4, skin: 0.2 },
    ],
    { seed },
  );
}
export const pausa = () => botoncito(22, (c) => join(0, box(c - 3, c, 1.6, 5, 1), box(c + 3, c, 1.6, 5, 1)), 756);
export const pantallaCompleta = () =>
  botoncito(16, (c) => join(0, ...[-1, 1].flatMap((sx) => [-1, 1].flatMap((sy) => [stick(c + sx * 4.4, c + sy * 4.4, c + sx * 1.9, c + sy * 4.4, 0.75), stick(c + sx * 4.4, c + sy * 4.4, c + sx * 4.4, c + sy * 1.9, 0.75)]))), 758);
