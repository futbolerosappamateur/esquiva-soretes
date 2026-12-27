// El avioncito del correo con quien lo pilotea, de plastilina (ver scripts/gente/muneco.mjs).
// El avión es inventado: un biplano gordito como los de los primeros vuelos de Lugano. Mira a la derecha.
import { ball, block, drum, FLOOR, joint, muneco, PARADO, rgb, ring, roll } from '../gente/muneco.mjs';
import { con } from '../gente/poses.mjs';

const G = FLOOR;
const ROJO = '#e8443a';
const CREMA = '#fff1d2';
const AZUL = '#2f6fb8';
const metal = { color: '#b9bfc9', shine: 0.75, skin: 0.2 };
/** Dónde va la hélice (el juego la dibuja aparte, girando). */
export const NARIZ = { x: 24.6, y: 16 };

const avion = () => {
  const ala = (y, x) => [
    block(joint(G, [x, y, 0], { lean: 0.05 }), [0, 0, 0], [6, 0.9, 17], 0.8, { color: (px, py, pz) => (Math.abs(Math.abs(pz) - 12) < 1.6 ? rgb(CREMA) : rgb(ROJO)), shine: 0.4, skin: 0.6 }),
  ];
  return [
    // El fuselaje: gordo adelante y finito en la cola, con su franja y una carta pintada.
    roll(G, [12, 16, 0], [-22, 19, 0], 7.4, 2.4, { color: (x, y, z) => (Math.abs(y - 16.4 + 0.08 * (x - 12)) < 1.1 ? rgb(CREMA) : rgb(AZUL)), shine: 0.45, skin: 0.6 }),
    roll(G, [13, 16, 0], [20, 16, 0], 7.2, 5.8, { color: ROJO, shine: 0.55, skin: 0.4 }),
    ring(joint(G, [20.6, 16, 0], { lean: -Math.PI / 2 }), [0, 0, 0], 4.8, 0.9, metal),
    block(joint(G, [-8, 17.2, 4.3], { roll: 0.06 }), [0, 0, 0], [3.4, 2.3, 0.5], 0.4, { color: '#ffffff', skin: 0.3 }),
    roll(G, [-11, 19, 4.9], [-8, 17, 5], 0.4, 0.4, { color: ROJO, skin: 0.1 }),
    roll(G, [-5, 19, 4.9], [-8, 17, 5], 0.4, 0.4, { color: ROJO, skin: 0.1 }),
    // Las dos alas y sus parantes.
    ...ala(10.4, 7), ...ala(31, 9.4),
    ...[13.4, -13.4].flatMap((z) => [roll(G, [4.4, 11, z], [6.6, 30.6, z], 0.55, 0.55, metal), roll(G, [10, 11, z], [12.4, 30.6, z], 0.55, 0.55, metal)]),
    // La cola.
    block(joint(G, [-22, 23.6, 0], { lean: 0.24 }), [0, 0, 0], [3.6, 5, 0.8], 0.8, { color: ROJO, shine: 0.4, skin: 0.6 }),
    block(G, [-22, 19.6, 0], [3.2, 0.7, 8], 0.6, { color: CREMA, shine: 0.3, skin: 0.6 }),
    // Las ruedas.
    ...[5, -5].flatMap((z) => [
      roll(G, [7, 10, z * 0.7], [10, 3.4, z], 0.7, 0.7, metal),
      ring(joint(G, [10, 3.2, z], { roll: Math.PI / 2 }), [0, 0, 0], 2.1, 1.1, { color: '#2f2b33', skin: 0.4 }),
      drum(joint(G, [10, 3.2, z], { roll: Math.PI / 2 }), [0, 0, 0], 1.4, 0.7, 0.3, { color: '#ffd23f', skin: 0.2 }),
    ]),
    // El borde de la cabina y el parabrisas.
    ring(joint(G, [-1.6, 22, 0], { lean: 0.06 }), [0, 0, 0], [5, 4.2], 0.9, { color: '#8a4b3a', skin: 0.5 }),
    block(joint(G, [4.4, 24.6, 0], { lean: 0.5 }), [0, 0, 0], [0.4, 2.2, 3], 0.4, { color: '#cfeaf6', shine: 0.9, skin: 0 }),
  ];
};

/** El gorro de cuero con las antiparras, y la bufanda al viento. */
const gorro = (S) => {
  const H = S.head;
  return [
    ball(H, [-0.8, 0.9, 0], [8.8, 9, 8.7], { color: '#a8653c', cut: (x, y, z) => -(x - 2.2 + 0.2 * Math.abs(y - 1)) , shine: 0.3, skin: 0.8 }),
    ...[1, -1].map((s) => ring(joint(H, [7.4, 5.2, s * 3], { lean: Math.PI / 2 - 0.3, yaw: s * -0.35 }), [0, 0, 0], 2, 0.7, { color: '#ffd23f', shine: 0.6, skin: 0.2 })),
    ...[1, -1].map((s) => ball(H, [7.4, 5.2, s * 3], [0.9, 1.8, 1.8], { color: '#8fd0ea', shine: 0.9, skin: 0 })),
    roll(H, [-5, -7.6, 3], [-14, -5.4, 4], 1.7, 1.3, { color: CREMA, g: 'bufanda', k: 0.8, skin: 0.8 }),
    roll(H, [-14, -5.4, 4], [-21, -7.6, 3], 1.4, 1.7, { color: CREMA, g: 'bufanda', k: 0.8, skin: 0.8 }),
  ];
};
const PILOTO = {
  k: 0.52, big: 1.24, skin: '#d99a6c', lashes: true, cheeks: 1, nose: { r: 1.15 }, brows: { r: 0.5, y: 3.4 },
  hair: { style: 'corto', color: '#4a2f22' },
  top: { kind: 'campera', color: '#a8653c', sleeve: 'larga', long: 1, trim: '#f3dcb4', cuff: '#f3dcb4' },
  bottom: { kind: 'largo', color: '#4a4f78' }, shoes: { kind: 'zapatilla', color: '#4a3446', sole: '#2b2430', accent: '#4a3446' },
  wears: gorro,
};
// Sentado adentro: lo de la cintura para abajo queda tapado por el fuselaje.
const base = { hip: { high: 27, x: -4, yaw: 0.3 }, feet: [{ x: 8, y: 26, z: 2, weight: 0 }, { x: 8, y: 26, z: -2, weight: 0 }] };
const mano = (x, y, z, s) => ({ hand: [x, y, z], pole: [-0.5, -1, 0.6 * s] });
const pose = (over) => con(PARADO, { ...base, head: { yaw: 0.8 }, arms: [mano(9, 9, 4, 1), mano(9, 9, -4, -1)], face: { mouth: 'sonrisa', brows: 0.3 }, ...over });
const POSES = {
  va: pose({}),
  tira: pose({ head: { yaw: 0.9, lean: 0.3 }, arms: [mano(3, 6, 14, 1), mano(9, 9, -4, -1)], face: { mouth: 'abierta', browUp: 0.4 } }),
  golpe: pose({ head: { yaw: 0.8, lean: -0.16 }, arms: [mano(5, 19, 8, 1), mano(-3, 19, -8, -1)], face: { mouth: 'grito', eyes: 'mareados' } }),
  festeja: pose({ head: { yaw: 0.8, lean: -0.14 }, arms: [mano(6, 23, 8, 1), mano(9, 9, -4, -1)], face: { mouth: 'abierta', browUp: 0.7 } }),
};
const todo = (name) => [...avion(), ...muneco(PILOTO, POSES[name])];
export const AVION_CUADROS = Object.fromEntries(Object.keys(POSES).map((n) => [n, () => todo(n)]));

/** La hélice, sola y parada. */
export const helice = () => {
  const F = joint(G, [0, 12, 0], {});
  return [
    ...[1, -1].map((s) => ball(F, [0, s * 5.6, 0], [1, 5.4, 1.6], { color: '#d99a4a', shine: 0.4, skin: 0.5 })),
    ball(F, [0.8, 0, 0], [2, 2, 2], { color: '#ffd23f', shine: 0.7, skin: 0.2 }),
  ];
};
/** Para el mapa, el barrio y la llamada: el avión, con la hélice puesta. */
export const RETRATO = () => [...todo('festeja'), ...[1, -1].map((s) => ball(joint(G, [NARIZ.x, NARIZ.y, 0], {}), [0, s * 5.6, 0], [1, 5.4, 1.6], { color: '#d99a4a', shine: 0.4, skin: 0.5 })), ball(G, [NARIZ.x + 0.8, NARIZ.y, 0], [2, 2, 2], { color: '#ffd23f', shine: 0.7, skin: 0.2 })];
