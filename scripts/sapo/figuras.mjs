// Quienes juegan al sapo, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs), y el sapo
// de bronce con su boca. El pibe mira a la derecha y Doña Pancha, dada vuelta por el juego, a la izquierda.
import { YO } from '../bochas/figuras.mjs';
import { palma } from '../gente/cosas.mjs';
import { ball, darker, drum, FLOOR, joint, lighter, muneco, PARADO, rgb, ring, roll, ROPA } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const BRONCE = '#c08a3c';
/** El tejo, un disco de bronce con su borde. `F`, dónde va. */
export const tejo = (F, r, barro = false) => [
  drum(F, [0, 0, 0], [r, r], r * 0.17, r * 0.12, { color: barro ? '#6f4322' : '#e8b04a', shine: barro ? 0.3 : 0.9, skin: barro ? 1.2 : 0.1 }),
  ...(barro ? [] : [ring(F, [0, r * 0.16, 0], [r * 0.72, r * 0.72], r * 0.09, { color: '#fbdc8a', shine: 0.9, skin: 0 })]),
];

export const PIBE = {
  ...YO,
  k: 1.42,
  hat: { style: 'boina', color: '#3f6fa8' },
  top: { kind: 'camisa', color: '#ffffff', sleeve: 'larga', long: 1, trim: '#c22f3f', cuff: '#ffffff', paint: (x, y, z) => (Math.abs(z) > 2 || x < 0 ? rgb('#c9402f') : rgb('#ffffff')), sleevePaint: () => rgb('#ffffff') },
  bottom: { kind: 'largo', color: '#4f6a8c' },
  shoes: { kind: 'zapatilla', color: '#2b2830', sole: '#ecd6a4', accent: '#2b2830' },
  details: (S) => [ring(joint(S.chest, [0.35, 13.9, 0], { lean: 0.22 }), [0, 0, 0], [2.7, 2.9], 1, { color: '#ffd23f', skin: 0.7 })],
};
/** Doña Pancha: poncho con guardas, rodete, aros y ni una duda. */
const PANCHA = {
  k: 1.4,
  skin: '#c98a62',
  hair: { style: 'rodete', color: '#d9d3dc', tie: '#c22f5a' },
  brows: { color: '#a8a0ac', r: 0.6, y: 3.8 },
  lashes: true,
  lips: '#c22f4f',
  earring: '#ffd23f',
  cheeks: 1,
  nose: { r: 1.6 },
  glasses: { color: '#7a3fa0' },
  body: { bust: 1.1, belly: 1.3, wide: 1.12 },
  top: { kind: 'vestido', color: '#7a4fa8', sleeve: 'larga', long: 10.5, trim: '#ffd76a', cuff: '#ffd76a', paint: (x, y, z) => { if (y < 1) return rgb('#4a3a7a'); const k = Math.floor((y + 20) / 2.4) % 4; const a = Math.sin(Math.atan2(z, x) * 7) > 0; return k === 0 ? rgb('#ffd76a') : k === 2 ? rgb(a ? '#e8567a' : '#ffffff') : rgb('#7a4fa8'); }, sleevePaint: () => rgb('#7a4fa8') },
  bottom: { kind: 'nada' },
  shoes: { kind: 'sandalia', color: '#c9402f', sole: '#e0bd84' },
  socks: { color: '#ffffff', tall: 4 },
  details: (S) => ROPA.cuello(S, '#ffd76a'),
};

const brazo = (x, y, z, s) => ({ hand: [x, y, z], pole: [-0.4, -1, 0.6 * s] });
/** El tejo a la altura de los ojos, midiendo. */
const apunta = {
  ...PARADO,
  hip: { yaw: 0.45, lean: 0.08 },
  chest: { yaw: 0.05, lean: 0.06 },
  head: { yaw: 0.8, lean: 0 },
  feet: [{ x: 3.6, z: 2.8, yaw: 0.35 }, { x: -3.6, z: -2.8, yaw: 0.2, pitch: 0.15 }],
  arms: [brazo(9.6, 12.4, 4, 1), brazo(-1, 1, -7.4, -1)],
  grips: [true, false],
  face: { mouth: 'recta', brows: 0.5 },
};
/** El brazo atrás. */
const tira0 = con(apunta, { chest: { lean: 0.14 }, arms: [brazo(-7, 2, 7.4, 1), brazo(6, 6, -7, -1)], face: { mouth: 'mueca', brows: 0.8 } });
/** Lo soltó: la mano queda abierta. */
const tira1 = con(apunta, { chest: { lean: 0.2 }, arms: [brazo(11.6, 12, 4, 1), brazo(-5, 2, -8, -1)], grips: [false, false], face: { mouth: 'abierta', browUp: 0.5 } });
const { win0, win1 } = cuadros();
const triste = con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } });
const quieto = con(PARADO, { face: { mouth: 'sonrisa' } });

const POSES = { quieto, apunta, tira0, tira1, triste, gana0: win0, gana1: win1 };
const enMano = (S) => {
  const [x, y, z] = palma(S.arms[0]);
  return tejo(joint(FLOOR, [x + 2, y + 1.6, z + 1.6], { roll: 1.1, lean: 0.2 }), 5.6);
};
export const CUADRO = { w: 84, h: 90, cx: 38, suelo: 84 };
const cuadrosDe = (look) => Object.fromEntries(Object.entries(POSES).map(([n, pose]) => [n, () => muneco(look, pose, n === 'apunta' || n === 'tira0' ? enMano : null)]));
export const GENTE = { yo: cuadrosDe(PIBE), pancha: cuadrosDe(PANCHA) };

/**
 * El sapo de bronce, de frente. `boca`: 'abierta', 'cerrada' o 'traga' (se lo está comiendo, con los
 * cachetes inflados y los ojos cerrados de contento). `ojos`: 'avisa' los entrecierra.
 */
export function sapo({ boca = 'abierta', avisa = false } = {}) {
  const traga = boca === 'traga';
  const verdin = (x, y, z) => { const k = Math.sin(x * 0.42 + 1) + Math.sin(y * 0.5) + Math.sin(z * 0.6 + x * 0.2); return k > 1.5 ? rgb('#7fa06a') : k > 1.1 ? rgb('#a8924e') : rgb(BRONCE); };
  const piel = { color: verdin, shine: 0.65, skin: 0.8, g: 'sapo', k: 4 };
  const gordo = traga ? 1.14 : 1;
  const cara = joint(FLOOR, [0, 20, 11.4], { roll: Math.PI / 2 });
  return [
    ball(FLOOR, [0, 11, 0], [20, 12, 13], piel),
    ball(FLOOR, [0, 22, 3], [17.4 * gordo, 11.4, 11], piel),
    ...(traga ? [1, -1].map((s) => ball(FLOOR, [12.6 * s, 18, 8], [7.4, 6.6, 6], piel)) : []),
    ball(FLOOR, [0, 7.4, 8], [13, 7, 7], { color: '#e0b468', shine: 0.5, skin: 0.6, g: 'sapo', k: 4 }),
    // Los ojos, saltones.
    ...[1, -1].flatMap((s) => {
      const parpado = ball(FLOOR, [9.6 * s, 32, 2.6], [6.2, 5.8, 5.4], piel);
      if (traga) return [parpado, ring(joint(FLOOR, [9.6 * s, 31.4, 7.6], { roll: Math.PI / 2 }), [0, 0, 0], [3.2, 1.6], 0.75, { color: '#4a2f1a', skin: 0 })];
      return [
        parpado,
        ball(FLOOR, [9.8 * s, 32.4, 5.2], [4.6, avisa ? 2.2 : 4.6, 3.8], { color: '#fff6dc', shine: 0.8, skin: 0.1 }),
        ball(FLOOR, [9.2 * s, 32.2, 8.4], [2, avisa ? 1.5 : 2.6, 1.2], { color: '#1f1a1c', shine: 1, skin: 0 }),
      ];
    }),
    ...[1, -1].map((s) => ball(FLOOR, [2.2 * s, 28.6, 13], [0.8, 0.7, 0.6], { color: '#5a3a1c', skin: 0 })),
    // La boca.
    ...(boca === 'abierta'
      ? [
          ball(FLOOR, [0, 20, 11.4], [10.6, 5.8, 4.4], { color: '#33141a', skin: 0, shine: 0.1 }),
          ball(FLOOR, [0, 16.6, 13.6], [6.4, 1.8, 2.6], { color: '#d8566a', skin: 0.3, shine: 0.5 }),
          ring(cara, [0, 2.2, 0], [11.2, 6.4], 1.7, { color: '#dba850', shine: 0.8, skin: 0.4 }),
        ]
      : [-3, -2, -1, 0, 1, 2].map((i) => { const at = (k) => [k * 3.9 * (traga ? 0.6 : 1), 18.2 + 0.32 * k * k, 14.6 - 0.36 * k * k]; return roll(FLOOR, at(i), at(i + 1), 0.95, 0.95, { color: '#5a3018', skin: 0, g: 'boca', k: 0.2 }); })),
    // Las patas y sus dedos.
    ...[1, -1].flatMap((s) => [
      ball(FLOOR, [19 * s, 9, -1], [7, 8.6, 9], piel),
      roll(FLOOR, [14 * s, 14, 8], [15.6 * s, 3.4, 13], 3.8, 3, piel),
      ...[-1, 0, 1].map((i) => roll(FLOOR, [15.6 * s, 2, 13], [(15.6 + 4.6 * i) * s, 1.5, 17.4 - Math.abs(i)], 1.7, 1.5, { ...piel, color: lighter(BRONCE, 0.12) })),
      ...[[5, 30, 6], [15, 24, 6], [21, 15, 5], [13, 27, 2]].map(([x, y, z], i) => ball(FLOOR, [x * s, y, z], 1.5 - 0.12 * i, { color: darker(BRONCE, 0.12), shine: 0.6, skin: 0.3 })),
    ]),
  ];
}
/** Para el mapa y la llamada: el sapo comiéndose un tejo. */
export const RETRATO = () => [...sapo(), ...tejo(joint(FLOOR, [0, 20.4, 18], { roll: 1.15, lean: 0.2 }), 5)];
