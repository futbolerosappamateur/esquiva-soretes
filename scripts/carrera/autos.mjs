// Las cupecitas de la carrera, de plastilina y en volumen: se ven de atrás, y también de costado y
// de frente cuando hacen un trompo. Inventadas: ni marca, ni modelo, ni colores de nadie.
import { mixColor, smooth } from '../plastilina/plastilina.mjs';
import { ball, block, darker, drum, FLOOR, joint, lighter, rgb, ring, roll } from '../gente/muneco.mjs';

const CROMO = { color: '#cfd5de', shine: 0.85, skin: 0.15 };
const VIDRIO = { color: '#3d5a6b', shine: 0.9, skin: 0 };

/** El auto mirando para adelante (hacia el fondo), girado `giro` radianes; `inclina` lo vuelca un poquito en la curva. */
export function cupecita({ color, raya, techo = color }, giro = 0, inclina = 0) {
  const F = joint(FLOOR, [0, 0, 0], { yaw: -Math.PI / 2 + giro });
  const C = joint(F, [0, 3, 0], { roll: inclina });
  const base = rgb(color);
  // La raya de punta a punta.
  const paint = (x, y, z) => mixColor(base, rgb(raya), smooth(4.6, 4.1, Math.abs(z)) * smooth(-1, 0.5, y));
  const chapa = { g: 'chapa', k: 4, shine: 0.55, skin: 0.35 };
  const rueda = (x, z) => {
    const W = joint(F, [x, 8.6, z], { roll: Math.PI / 2 });
    return [
      ring(W, [0, 0, 0], 6, 2.7, { color: '#2d2931', skin: 0.5, bump: (a, b, c) => 0.2 * Math.sin(Math.atan2(c, a) * 22) }),
      drum(W, [0, 0, 0], 5.6, 2.4, 0.5, { color: '#2d2931', skin: 0.4 }),
      drum(W, [0, Math.sign(z) * -2.4, 0], 4, 0.8, 0.4, CROMO),
      drum(W, [0, Math.sign(z) * 2.4, 0], 4, 0.8, 0.4, CROMO),
    ];
  };
  return [
    ...[24, -24].flatMap((x) => [18, -18].map((z) => rueda(x, z))),
    block(C, [0, 11, 0], [35, 5.4, 16], 4.6, { ...chapa, color: base }),
    roll(C, [6, 15, 0], [31, 12.6, 0], 10.6, 8.4, { ...chapa, color: paint }),
    ball(C, [-25, 14.4, 0], [17, 10.4, 16.4], { ...chapa, color: paint }),
    ball(C, [-4, 21, 0], [19, 13.4, 14.6], { ...chapa, color: (x, y, z) => (y > 6.4 ? mixColor(rgb(techo), rgb(raya), smooth(4.6, 4.1, Math.abs(z))) : paint(x, y, z)) }),
    // Los guardabarros, bien gorditos.
    ...[24, -24].flatMap((x) => [18, -18].map((z) => ball(C, [x, x > 0 ? 9.4 : 11.4, z * (x > 0 ? 0.92 : 1)], [13, x > 0 ? 7.4 : 9.4, 6.4], { ...chapa, color: darker(color, 0.06) }))),
    // Luneta, parabrisas y ventanillas.
    ball(C, [-17.6, 25, 0], [5, 5.2, 9], VIDRIO),
    ball(C, [9.4, 24.4, 0], [5.6, 6, 11], VIDRIO),
    ...[1, -1].flatMap((s) => [ball(C, [-9.4, 24.6, s * 11.4], [5.4, 4.6, 3], VIDRIO), ball(C, [2.2, 24.6, s * 11.4], [5, 4.6, 3], VIDRIO)]),
    // Paragolpes, luces y escape.
    ...[-42.4, 40.6].map((x) => roll(C, [x, 7.4, -15], [x, 7.4, 15], 1.7, 1.7, CROMO)),
    ...[1, -1].flatMap((s) => [
      ball(C, [-40, 14.6, s * 12.4], [2.4, 2.9, 2.9], { color: '#ff3b30', shine: 0.8, glow: 0.4, skin: 0 }),
      ball(C, [37.4, 13, s * 12.6], [3, 3.6, 3.6], { color: '#fff3b8', shine: 0.8, glow: 0.3, skin: 0 }),
      roll(C, [-37, 4.4, s * 8], [-45, 4.4, s * 8], 1.6, 1.8, { color: '#8f939c', shine: 0.7, skin: 0.2 }),
    ]),
    block(C, [38.4, 11, 0], [1.6, 4, 7.4], 1, { color: (x, y, z) => (Math.sin(z * 3) > 0 ? rgb('#cfd5de') : rgb('#4a4853')), shine: 0.7 }),
    // La patente en blanco.
    block(C, [-42.6, 9.4, 0], [0.8, 1.9, 5], 0.4, { color: lighter('#f4f1e8', 0.2), skin: 0.2 }),
  ];
}

export const COLORES = {
  jugador: { color: '#e23c34', raya: '#ffffff' },
  celeste: { color: '#4fa8d8', raya: '#ffffff' },
  verde: { color: '#3f9a5a', raya: '#f7e84a' },
  naranja: { color: '#f2812e', raya: '#2b2830' },
  violeta: { color: '#8a5ab8', raya: '#f7c8e0' },
  amarillo: { color: '#f2c53a', raya: '#2f5fa8' },
};
