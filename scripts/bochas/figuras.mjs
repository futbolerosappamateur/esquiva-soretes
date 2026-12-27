// Quienes juegan a las bochas, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs): el
// pibe del barrio y Don Roque. Miran a la derecha, que es para donde se tira.
import { palma } from '../gente/cosas.mjs';
import { ball, FLOOR, joint, muneco, PARADO, rgb } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';
import { ABUELO } from '../gente/vecinos.mjs';
import { PIBE } from '../moto/repartidor.mjs';

/** Los colores de cada uno: se distinguen también por lo claro y lo oscuro. */
export const COLORES = { yo: ['#ffd23f', '#fff6d0'], el: ['#2f62c8', '#a9d0ff'] };

/** Una bocha con sus dos surcos, girada `i` sextos de vuelta. */
export const bocha = (r, [base, raya], i = 0, barro = false) => {
  const F = joint(FLOOR, [0, r, 0], { lean: (i / 6) * Math.PI * 2, roll: 0.5 });
  const paint = (x, y, z) => {
    if (barro && Math.sin(x * 0.9 + 1) + Math.sin(y * 1.1 + 2) + Math.sin(z) > -0.4) return rgb('#6f4322');
    return Math.abs(Math.abs(y / r) - 0.42) < 0.11 || Math.abs(x / r) < 0.09 ? rgb(raya) : rgb(base);
  };
  return ball(F, [0, 0, 0], r, { color: paint, shine: barro ? 0.35 : 0.7, skin: barro ? 1.2 : 0.2 });
};

const franja = (x, y, z) => (Math.abs((((z + 20) % 4.4) + 4.4) % 4.4 - 2.2) < 1.1 ? rgb('#ffffff') : rgb('#2fa866'));
export const YO = {
  ...PIBE,
  brows: { y: 3.4 },
  cheeks: 0.6,
  nose: { r: 1.15 },
  hair: { style: 'rulos', color: '#b8502a', r: 1.5, count: 90 },
  hat: { style: 'vincha', color: '#ffffff' },
  gloves: null,
  wears: null,
  details: null,
  top: { kind: 'remera', color: '#2fa866', sleeve: 'corta', long: 1, paint: franja, sleevePaint: () => rgb('#2fa866') },
  bottom: { kind: 'corto', color: '#ffffff', long: 0.8 },
  socks: { color: '#2fa866', tall: 4.4 },
  shoes: { kind: 'zapatilla', color: '#e8443a', sole: '#ffffff', accent: '#ffffff' },
};
const ROQUE = {
  ...ABUELO,
  k: 0.92,
  hat: { style: 'boina', color: '#c8344a' },
  top: { kind: 'camisa', color: '#cfe6f7', sleeve: 'larga', long: 0.4, trim: '#2f4a86' },
  bottom: { kind: 'largo', color: '#4a5478' },
};

const brazo = (x, y, z, s) => ({ hand: [x, y, z], pole: [-0.4, -1, 0.6 * s] });
/** Con una rodilla flexionada, la bocha adelante, midiendo. */
export const apunta = {
  hip: { yaw: 0.5, lean: 0.3, high: 14 },
  chest: { yaw: 0.04, lean: 0.26 },
  head: { yaw: 0.86, lean: 0 },
  feet: [{ x: 5, z: 3.2, yaw: 0.3 }, { x: -5, z: -3, yaw: 0.2, pitch: 0.35 }],
  arms: [brazo(11, 11, 5, 1), brazo(-1, 8, -8.4, -1)],
  grips: [true, false],
  face: { mouth: 'recta', brows: 0.5 },
};
/** El brazo bien atrás. */
const tira0 = con(apunta, {
  hip: { lean: 0.36, high: 13.4 },
  arms: [brazo(-10, 8, 7, 1), brazo(8, 12, -7, -1)],
  face: { mouth: 'mueca', brows: 0.8 },
});
/** La soltó: el brazo sigue de largo. */
const tira1 = con(apunta, {
  hip: { lean: 0.2, high: 15 },
  arms: [brazo(11, 17, 5, 1), brazo(-5, 8, -8, -1)],
  grips: [false, false],
  face: { mouth: 'abierta', browUp: 0.5 },
});
const { win0, win1 } = cuadros();
const triste = con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } });
const quieto = con(PARADO, { face: { mouth: 'sonrisa' } });

const CON_BOCHA = ['apunta', 'tira0'];
const POSES = { quieto, apunta, tira0, tira1, triste, gana0: win0, gana1: win1 };
const enMano = (colores) => (S) => {
  const [x, y, z] = palma(S.arms[0]);
  const F = joint(FLOOR, [x + 1, y + 1.4, z + 1.4], { roll: 0.5 });
  return [ball(F, [0, 0, 0], 5, { color: (a, b) => (Math.abs(Math.abs(b / 5) - 0.42) < 0.11 ? rgb(colores[1]) : rgb(colores[0])), shine: 0.7, skin: 0.2 })];
};
export const CUADRO = { w: 60, h: 62, cx: 28, suelo: 57 };
const cuadrosDe = (look, colores) => Object.fromEntries(Object.entries(POSES).map(([n, pose]) => [n, () => (CON_BOCHA.includes(n) ? muneco(look, pose, enMano(colores)) : muneco(look, pose))]));
export const GENTE = { yo: cuadrosDe(YO, COLORES.yo), roque: cuadrosDe(ROQUE, COLORES.el) };
/** Para el mapa y la llamada. */
export const RETRATO = () => muneco(ROQUE, con(PARADO, { arms: [brazo(9, 10, 6, 1), PARADO.arms[1]], grips: [true, false], face: { mouth: 'recta', brows: 0.8 } }), enMano(COLORES.el));
