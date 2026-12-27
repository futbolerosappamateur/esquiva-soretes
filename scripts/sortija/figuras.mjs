// El palomino al galope y quien lo monta, de plastilina (ver scripts/gente/muneco.mjs). El caballo y el
// jinete van en dibujos aparte: el juego sienta a uno en la montura del otro, y el palillo va solo.
import { add, at, ball, bend, joint, noise3, ring, roll } from '../plastilina/escultura.mjs';
import { lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { darker, FLOOR, lighter, muneco, PARADO, rgb } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';
import { palma } from '../gente/cosas.mjs';
import { PIBE } from '../sapo/figuras.mjs';

const TAU = Math.PI * 2;
const [PELO, CREMA, CUERO] = ['#eeb04e', '#fff3d6', '#8f3f4a'];
/** Una pata al galope: poco tiempo apoyada y un paso largo. */
const casco = (t, reach, lift) => {
  const u = ((t % 1) + 1) % 1;
  if (u < 0.4) return [lerp(reach, -reach, u / 0.4), 0];
  const k = (u - 0.4) / 0.6;
  return [lerp(-reach, reach, k * k * (3 - 2 * k)), lift * Math.sin(Math.PI * k)];
};
/** Dónde va la montura (desde los cascos). */
export const MONTURA = [-1, 46];

/** `t`, el momento del galope (null: parado); `vuela`, en pleno salto; `susto`, el tropezón. */
export function caballo({ t = null, vuela = false, susto = false } = {}) {
  const corre = t !== null;
  const bob = corre ? 1.5 * Math.sin(TAU * t) : 0;
  const pitch = vuela ? 0.13 : susto ? -0.16 : corre ? 0.07 * Math.cos(TAU * t) : 0;
  const B = joint(FLOOR, [0, 35 + bob, 0], { yaw: 0.2, lean: -pitch });
  const pelo = rgb(PELO);
  const piel = { g: 'cuerpo', k: 5, shine: 0.25, color: (x, y, z) => mixColor(pelo, rgb('#f8cf86'), smooth(-3, -9, y + noise3(x * 0.2, 0, z * 0.2, 5))) };
  const crin = (x, y, z) => mixColor(rgb(CREMA), rgb('#ecd29c'), 0.5 + 0.5 * Math.sin(x * 1.7 + y * 0.9 + z));
  const patas = [];
  for (const [end, side, phase] of [[1, 1, 0.5], [1, -1, 0.62], [-1, 1, 0], [-1, -1, 0.12]]) {
    const top = at(B, end * 14.5, -3, side * 5.4);
    let [px, py] = corre ? casco(t + phase, 15, 10) : [0, 0];
    if (vuela) [px, py] = end > 0 ? [9, 15 - side] : [-15, 7 + side];
    if (susto) [px, py] = end > 0 ? [10 + side, 0] : [7, 0];
    const foot = [top[0] + px, 3.4 + py, top[2] * 0.85];
    const l = Math.hypot(...top.map((v, i) => v - foot[i]));
    const bone = Math.max(l * 0.5 + 0.05, 15.6);
    const { mid, end: tip } = bend(top, foot, bone, bone, [end > 0 ? 1 : -1, 0, 0]);
    const tono = side > 0 ? pelo : darker(pelo, 0.14);
    const opts = { g: `pata${end}${side}`, k: 1.6, shine: 0.25, color: tono };
    const media = side > 0 ? rgb(CREMA) : darker(rgb(CREMA), 0.1);
    const lift = Math.min(1, py / 8);
    patas.push(
      roll(FLOOR, top, mid, end < 0 ? 6.4 : 5.2, 3.1, opts),
      roll(FLOOR, mid, tip, 2.9, 2.4, { ...opts, color: (x, y, z) => mixColor(tono, media, smooth(10, 7.6, Math.hypot(x - tip[0], y - tip[1], z - tip[2]))) }),
      roll(joint({ ...FLOOR, o: tip }, [0, 0, 0], { lean: 0.5 * lift }), [0, 0.4, 0], [0.8, -3, 0], 2.7, 3.4, { color: '#4a4656', shine: 0.5, skin: 0.3 }),
    );
  }
  // El cuello estirado al galope, y la cabeza grandota.
  const nuca = at(B, 17, 5, 0);
  const largo = corre || vuela ? [13, 15] : [9, 18];
  const cab = add(nuca, [largo[0] - (susto ? 3 : 0), largo[1] + (corre ? 1.4 * Math.sin(TAU * t + 0.9) : 0), 1.4]);
  const H = joint({ ...FLOOR, o: cab }, [0, 0, 0], { yaw: 0.5, lean: susto ? 0.05 : corre || vuela ? 0.3 : 0.52 });
  const cara = { g: 'cabeza', k: 3, shine: 0.25, color: (x, y, z) => mixColor(pelo, rgb(CREMA), Math.max(smooth(2, 1, Math.abs(z) + 0.25 * Math.sin(x)) * smooth(2, 3.4, y) * smooth(-1, 2, x), smooth(12.5, 14.5, x))) };
  const ondea = corre ? Math.sin(TAU * t + 1) : vuela ? 1 : 0;
  const anca = at(B, -20, 4, 0);
  const viento = corre || vuela ? 1 : 0;
  const cola = [anca, add(anca, [-6, 2 + ondea, 0]), add(anca, [lerp(-8, -14, viento), lerp(-9, -1 + 2 * ondea, viento), 0]), add(anca, [lerp(-8, -21, viento), lerp(-20, -7 + 3 * ondea, viento), 0])];
  return [
    // Las riendas y el bozal.
    ring(joint(H, [9.4, -0.4, 0], { lean: Math.PI / 2 }), [0, 0, 0], [4.7, 4.2], 0.75, { color: CUERO, skin: 0.4 }),
    ring(joint(H, [1.2, 0.2, 0], { lean: Math.PI / 2 }), [0, 0, 0], [6.3, 5.7], 0.7, { color: CUERO, skin: 0.4 }),
    roll(FLOOR, at(H, 9, -2.4, 4), at(B, 6, 12, 6), 0.6, 0.6, { color: CUERO, skin: 0.3 }),
    // La montura: cojinillo celeste, cincha y estribo (que va con la pierna del jinete).
    ball(B, [-1, 8.6, 0], [10.5, 3.6, 9], { color: '#7fd0e8', bump: (x, y, z) => 0.5 * noise3(x, y, z, 31), g: 'montura', k: 1.4 }),
    ball(B, [-9, 11, 0], [2.6, 3, 5.6], { color: CUERO, shine: 0.5, g: 'silla', k: 1.4 }),
    ball(B, [7, 11, 0], [2.4, 3.2, 4.4], { color: CUERO, shine: 0.5, g: 'silla', k: 1.4 }),
    ring(joint(B, [1.6, -0.4, 0], { lean: Math.PI / 2 }), [0, 0, 0], [10.4, 9.4], 1, { color: '#e8486a', skin: 0.4 }),
    ball(B, [-13, 0.6, 0], [11.4, 10.4, 9], piel),
    ball(B, [0, -0.6, 0], [15, 9.4, 8.6], piel),
    ball(B, [13, 0.8, 0], [10.4, 10.6, 8.8], piel),
    roll(FLOOR, nuca, at(H, -2.4, -0.8, 0), 8.2, 5.4, { ...piel, color: pelo }),
    patas,
    // La cola y las crines, al viento.
    ...[0, 1, 2].map((i) => roll(FLOOR, cola[i], cola[i + 1], [2, 3.4, 3.2][i], [3.4, 3.2, 1][i], { g: 'cola', k: 2, color: crin })),
    ...Array.from({ length: 7 }, (_, i) => { const k = i / 6; const p = add(at(H, -4.4, 4.4, 0), nuca.map((v, n) => (v + [-7, 6, 0][n] - at(H, -4.4, 4.4, 0)[n]) * k)); return roll(FLOOR, p, add(p, [-4.6 * viento - 1.6, (viento ? 0.6 + 1.6 * Math.sin((corre ? TAU * t : 0) + i) : -4), 1.8]), 2.7, 1.5, { g: 'crin', k: 1.6, color: crin }); }),
    roll(H, [-2, 5.4, 0], [3.4, 5, 0.6], 2.2, 1.1, { g: 'crin', k: 1.6, color: crin }),
    // La cabeza.
    ball(H, [0, 0, 0], [6.6, 6.2, 5.6], cara),
    roll(H, [3, -0.6, 0], [12.4, -1.8, 0], 4.8, 3.9, cara),
    ball(H, [13.4, -1.8, 0], [3.4, 3.7, 3.9], cara),
    ...[1, -1].flatMap((s) => [
      ball(H, [4, 2.2, 4.5 * s], [2, susto ? 3 : 2.5, 1.5], { color: '#ffffff', shine: 0.8, skin: 0 }),
      ball(H, [4.7, 2.1, 5.4 * s], [1.15, susto ? 1.2 : 1.7, 0.8], { color: '#2a2024', shine: 1, skin: 0 }),
      ball(H, [15.6, -0.6, 1.9 * s], [0.7, 0.9, 0.8], { color: '#a86a5a', skin: 0 }),
      roll(H, [-1.4, 5.4, 2.8 * s], [-2.4 - viento, 11, 3.4 * s], 1.9, 0.5, { ...cara, color: lighter(PELO, 0.06), g: `oreja${s}` }),
    ]),
    roll(H, [10.6, -4.6, 2.4], [14.6, -3.9, 2.6], 0.5, 0.5, { color: '#a86a5a', skin: 0 }),
  ];
}

// ---------------------------------------------------------------------------
// El jinete
// ---------------------------------------------------------------------------

const JINETE = { ...PIBE, k: 1.08 };
/** Cuántas alturas tiene el brazo. */
export const ALTURAS = 7;
const pie = { x: 6, y: 0, yaw: 0.1, pitch: -0.12, weight: 0, pole: [1, 0.35, 0.5] };
const monta = {
  ...PARADO,
  hip: { yaw: 0.2, lean: 0.12, high: 12.6 },
  chest: { yaw: 0.1, lean: 0.16 },
  head: { yaw: 0.6, lean: -0.04 },
  // La otra pierna queda del otro lado del caballo: se esconde detrás de ésta.
  feet: [{ ...pie, z: 3.4 }, { ...pie, z: -1.6 }],
  arms: [{ hand: [10, 8, 5], pole: [-0.4, -1, 0.7] }, { hand: [8.6, 3, -2.6], pole: [-0.4, -1, -0.5] }],
  grips: [true, true],
  face: { mouth: 'recta', brows: 0.4 },
};
const apunta = (k) => con(monta, { arms: [{ hand: [lerp(9.6, 7, k), lerp(1, 25, k), 5], pole: [-0.4, -1, 0.7] }, monta.arms[1]] });
const { win0 } = cuadros();
const festeja = con(monta, { chest: { lean: -0.06 }, arms: [win0.arms[0], monta.arms[1]], face: { mouth: 'abierta', brows: 0, browUp: 0.6, eyes: 'contentos' } });
const ay = con(monta, { chest: { lean: 0.42 }, head: { yaw: 0.7, lean: 0.12 }, arms: [{ hand: [10, 1.4, 4], pole: [-0.4, -1, 0.7] }, monta.arms[1]], face: { mouth: 'mueca', brows: 0.9 } });
const triste = con(monta, { head: { yaw: 0.7, lean: 0.34 }, chest: { lean: 0.24 }, arms: [{ hand: [8, 2.4, 5], pole: [-0.4, -1, 0.7] }, monta.arms[1]], face: { mouth: 'triste', brows: -0.7 } });
/** Dónde queda la mano del palillo en cada altura (desde el apoyo del dibujo, para arriba). */
export const MANOS = {};
export const JINETES = {
  ...Object.fromEntries(Array.from({ length: ALTURAS }, (_, i) => [`apunta${i}`, () => muneco(JINETE, apunta(i / (ALTURAS - 1)), (S) => { const p = palma(S.arms[0]); MANOS[i] = [p[0], p[1]]; return []; })])),
  festeja: () => muneco(JINETE, festeja), ay: () => muneco(JINETE, ay), triste: () => muneco(JINETE, triste),
};
export const CABALLOS = {
  ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`galope${i}`, () => caballo({ t: i / 8 })])),
  salta: () => caballo({ vuela: true }), tropieza: () => caballo({ susto: true }), parado: () => caballo(),
};
/** Para el mapa y la llamada: la cabeza del palomino no alcanza, va entero y parado. */
export const RETRATO = () => caballo();
