// Las vacas del tambo (la overa, la marrón mañera y el ternero), la perra ovejera y la arriera que mira desde el corral.
import { ARRIERA, cencerro } from '../gente/agronomia.mjs';
import { darker, muneco, PARADO, rgb } from '../gente/muneco.mjs';
import { perro } from '../gente/perros.mjs';
import { con, cuadros } from '../gente/poses.mjs';
import { add, at, ball, bend, FLOOR, joint, noise3, ring, roll } from '../plastilina/escultura.mjs';
import { lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';

const TAU = Math.PI * 2;

/** `body` [largo, radio], `legs` largo de las patas, `head` tamaño de la cabeza. */
const VACAS = {
  overa: { body: [21, 8.6], legs: 10, head: 5.2, fur: '#fffaf2', spot: '#3a3440', horns: true, udder: true, bell: '#e8432f' },
  marron: { body: [22, 9.2], legs: 10, head: 5.5, fur: '#c0763e', spot: '#f8e4c4', horns: true, udder: true, bell: '#3f8fc0' },
  ternero: { body: [13, 5.6], legs: 8, head: 4.6, fur: '#fffaf2', spot: '#c0763e', horns: false, udder: false, bell: '#ffcf3a' },
};
const paso = (t, reach, lift) => {
  const u = ((t % 1) + 1) % 1;
  if (u < 0.6) return [lerp(reach, -reach, u / 0.6), 0];
  const k = (u - 0.6) / 0.4;
  return [lerp(-reach, reach, k * k * (3 - 2 * k)), lift * Math.sin(Math.PI * k)];
};

/** `t`, el momento del paso (null: parada); `come`, con la cabeza en el pasto; `susto`, con los ojos bien abiertos. */
function vaca(d, { t = null, come = false, susto = false } = {}) {
  const [long, R] = d.body;
  const va = t !== null;
  const bob = va ? 0.4 * Math.cos(2 * TAU * t) : 0;
  const B = joint(FLOOR, [0, d.legs + R * 0.72 + bob, 0], { yaw: 0.26 });
  const [fur, spot] = [rgb(d.fur), rgb(d.spot)];
  const manchas = (x, y, z) => mixColor(fur, spot, smooth(0.14, 0.2, noise3(x * 0.13 + 3.1, y * 0.13, z * 0.13 + 1.4, 41)));
  const piel = { g: 'cuerpo', k: 4, color: manchas };
  const patas = [];
  for (const [end, side, phase] of [[1, 1, 0], [1, -1, 0.5], [-1, 1, 0.75], [-1, -1, 0.25]]) {
    const top = at(B, end * long * 0.38, -R * 0.4, side * R * 0.56);
    const [px, py] = va ? paso(t + phase, d.legs * 0.42, d.legs * 0.3) : [0, 0];
    const foot = [top[0] + px, 1.7 + py, top[2]];
    const l = Math.hypot(...top.map((v, i) => v - foot[i]));
    const bone = Math.max(l * 0.5 + 0.03, (d.legs + R * 0.32) * 0.52);
    const { mid, end: tip } = bend(top, foot, bone, bone, [end > 0 ? 1 : -1, 0, 0]);
    const tono = side > 0 ? fur : darker(fur, 0.16);
    const r = R * 0.27;
    patas.push(roll(FLOOR, top, mid, r * 1.7, r, { g: `p${end}${side}`, k: 1, color: tono }), roll(FLOOR, mid, tip, r, r * 0.92, { g: `p${end}${side}`, k: 1, color: tono }), roll(FLOOR, tip, add(tip, [0.4, -1.3, 0]), r * 1.05, r * 1.2, { color: '#4a4048', shine: 0.4, skin: 0.2 }));
  }
  const h = d.head;
  const nuca = at(B, long * 0.45, R * 0.35, 0);
  const cab = add(nuca, come ? [h * 1.1, -h * 1.9, 1] : [h * 1.15, h * (susto ? 1.25 : 0.95) + (va ? 0.4 * Math.cos(2 * TAU * t + 1) : 0), 1]);
  const H = joint({ ...FLOOR, o: cab }, [0, 0, 0], { yaw: 0.55, lean: come ? 0.75 : susto ? -0.06 : 0.2 });
  const cara = { g: 'cabeza', k: 2, color: (x, y, z) => mixColor(fur, spot, z > 0 ? smooth(h * 0.2, h * 0.34, z + 0.25 * y) * smooth(h * 1.05, h * 0.8, x) : 0) };
  const cola0 = at(B, -long * 0.5, R * 0.6, 0);
  const w = va ? Math.sin(TAU * t) : 0.3;
  const cola = add(cola0, [-3.4, susto ? 4 : -R * 1.1, w * 2]);
  return [
    ball(B, [-long * 0.26, 0.2, 0], [R * 1.16, R, R * 0.96], piel), ball(B, [0, -R * 0.08, 0], [long * 0.42, R, R], piel), ball(B, [long * 0.27, R * 0.08, 0], [R * 1.1, R * 1.02, R * 0.94], piel),
    roll(FLOOR, nuca, at(H, -h * 0.4, -h * 0.2, 0), R * 0.66, h * 0.7, { ...piel, k: 3 }), patas,
    ...(d.udder ? [ball(B, [-long * 0.22, -R * 0.92, R * 0.2], [R * 0.4, R * 0.34, R * 0.36], { color: '#ffb0bc', skin: 0.2, shine: 0.3 })] : []),
    roll(FLOOR, cola0, cola, 0.9, 0.6, { color: d.fur, g: 'cola', k: 0.6 }), ball(FLOOR, cola, [1.5, 2, 1.5], { color: d.spot, skin: 0.5 }),
    // El collar con su cencerro.
    ring(joint({ ...FLOOR, o: add(nuca, [h * 0.45, come ? -h * 0.7 : h * 0.3, 0.4]) }, [0, 0, 0], { yaw: 0.4, lean: come ? 2.2 : 0.75 }), [0, 0, 0], h * 0.82, 0.8, { color: d.bell, skin: 0.3 }), ...(come ? [] : [roll(FLOOR, add(nuca, [h * 0.75, -h * 0.75, 2.6]), add(nuca, [h * 0.75, -h * 0.25, 2.4]), 1.7, 1, { color: '#e8b84a', skin: 0, shine: 0.9 })]),
    // La cabeza, con el hocico rosado.
    ball(H, [0, 0, 0], [h, h * 0.95, h * 0.88], cara), roll(H, [h * 0.4, -h * 0.2, 0], [h * 1.05, -h * 0.36, 0], h * 0.68, h * 0.6, cara), ball(H, [h * 1.36, -h * 0.4, 0], [h * 0.52, h * 0.56, h * 0.7], { color: '#ffb0bc', skin: 0.1, shine: 0.3 }),
    ...[1, -1].flatMap((s) => [
      ball(H, [h * 0.66, h * 0.32, s * h * 0.5], [h * 0.26, h * (susto ? 0.42 : 0.34), h * 0.24], { color: '#ffffff', shine: 0.8, skin: 0 }), ball(H, [h * 0.8, h * 0.3, s * h * 0.58], [h * 0.16, h * (susto ? 0.16 : 0.24), h * 0.14], { color: '#2a2024', shine: 1, skin: 0 }),
      ball(H, [h * 1.8, -h * 0.28, s * h * 0.28], [h * 0.1, h * 0.14, h * 0.11], { color: '#a84a6a', skin: 0 }),
      roll(H, [-h * 0.2, h * 0.5, s * h * 0.7], [-h * 0.5, h * (susto ? 0.8 : 0.36), s * h * 1.5], h * 0.24, h * 0.34, { color: s > 0 ? d.spot : d.fur, g: `o${s}`, k: 0.6 }),
      ...(d.horns ? [roll(H, [-h * 0.1, h * 0.78, s * h * 0.46], [h * 0.06, h * 1.45, s * h * 0.7], h * 0.17, h * 0.08, { color: '#f0dca8', skin: 0.1 })] : [ball(H, [0, h * 0.95, 0], [h * 0.4, h * 0.28, h * 0.4], { color: d.spot, skin: 0.6 })]),
    ]),
  ];
}
export const RODEO = Object.fromEntries(Object.entries(VACAS).flatMap(([n, d]) => [
  ...Array.from({ length: 6 }, (_, i) => [`${n}-va${i}`, () => vaca(d, { t: i / 6 })]), ...Array.from({ length: 6 }, (_, i) => [`${n}-corre${i}`, () => vaca(d, { t: i / 6, susto: true })]),
  [`${n}-mira`, () => vaca(d)], [`${n}-come`, () => vaca(d, { come: true })],
]));

/** La perra ovejera: negra y blanca, con una oreja para cada lado. */
const PERRA = { body: [11.5, 3.9], legs: 7.6, head: 4.3, snout: 3.5, ears: 'una', tail: 'curva', fur: '#38323a', patch: '#fffaf0', collar: '#e8432f', fluffy: 0.22, brow: true };
export const OVEJERA = {
  ...Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`corre${i}`, () => perro(PERRA, { t: i / 6, wag: Math.sin((i * TAU) / 6) })])),
  mira: () => perro(PERRA, { open: false }), jadea: () => perro(PERRA, { wag: 1 }), ladra: () => perro(PERRA, { nod: -0.45, wag: 0.6 }), patina: () => perro(PERRA, { sit: true, nod: -0.3, wag: -1, open: false }), contenta0: () => perro(PERRA, { sit: true, wag: 1 }), contenta1: () => perro(PERRA, { sit: true, wag: -1, nod: -0.12 }),
};

const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const { win0, win1 } = cuadros();
export const JEFA = {
  mira: () => muneco(ARRIERA, con(PARADO, { arms: [mano(11, 14, 7), mano(2, 3, -8)], grips: [true, false], head: { yaw: 0.5 }, face: { mouth: 'sonrisa', browUp: 0.4 } }), (S) => cencerro(S, 0)),
  bien: () => muneco(ARRIERA, con(PARADO, { arms: [mano(2, 25, 11), mano(2, 25, -11)], grips: [true, true], head: { yaw: 0.4, lean: -0.12 }, face: { mouth: 'abierta', browUp: 0.9 } })),
  uy: () => muneco(ARRIERA, con(PARADO, { arms: [mano(5, 17, 9), mano(5, 17, -9)], grips: [false, false], head: { yaw: 0.6, lean: 0.1 }, face: { mouth: 'o', browUp: 0.9 } })),
  gana0: () => muneco(ARRIERA, win0), gana1: () => muneco(ARRIERA, win1),
  triste: () => muneco(ARRIERA, con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } })),
};
export const RETRATO = () => vaca(VACAS.overa);
