// Los pibes del picado, de plastilina y con esqueleto (ver scripts/gente/muneco.mjs): el que se
// maneja, los tres del otro equipo y el que ataja. Las camisetas son inventadas. Miran a la derecha.
import { ball, FLOOR, joint, muneco, PARADO, rgb } from '../gente/muneco.mjs';
import { con, correr, cuadros } from '../gente/poses.mjs';
import { mixColor } from '../plastilina/plastilina.mjs';
import { PIBE } from '../moto/repartidor.mjs';

const lisa = (c) => () => rgb(c);
const corto = (color) => ({ kind: 'corto', color, long: 0.8 });
const botines = (color, accent = '#ffffff') => ({ kind: 'zapatilla', color, sole: '#ffffff', accent });

/** De este lado: amarilla con una banda violeta cruzada. */
const banda = (a, b) => (x, y, z) => (Math.abs(y - 7 - z * 0.9) < 2.1 ? rgb(b) : rgb(a));
/** Del otro: turquesa con franjas blancas anchas. */
const franjas = (a, b) => (x, y) => ((((y + 1) % 5) + 5) % 5 < 2.2 ? rgb(b) : rgb(a));
const deEllos = { kind: 'remera', color: '#19a7a0', sleeve: 'corta', long: 1, paint: franjas('#19a7a0', '#f4fbf6'), sleevePaint: lisa('#19a7a0') };
const base = { brows: { y: 3.4 }, cheeks: 0.55, nose: { r: 1.15 }, body: { wide: 0.92, girth: 0.92 } };

const YO = {
  ...PIBE,
  ...base,
  hat: null,
  gloves: null,
  wears: null,
  details: null,
  top: { kind: 'remera', color: '#ffcf2e', sleeve: 'corta', long: 1, paint: banda('#ffcf2e', '#7a3fb0'), sleevePaint: lisa('#ffcf2e') },
  bottom: corto('#7a3fb0'),
  socks: { color: '#ffffff', tall: 4.4 },
  shoes: botines('#e8443a'),
};
const ELLOS = [
  { ...base, k: 0.8, big: 1.12, skin: '#8f5a3c', hair: { style: 'rulos', color: '#241a1c', r: 1.5, count: 90 }, top: deEllos, bottom: corto('#23405e'), socks: { color: '#19a7a0', tall: 4.4 }, shoes: botines('#ffffff', '#19a7a0') },
  { ...base, k: 0.77, big: 1.13, skin: '#f2c4a2', lashes: true, hair: { style: 'colita', color: '#d9782c', tie: '#ffffff' }, top: deEllos, bottom: corto('#23405e'), socks: { color: '#19a7a0', tall: 4.4 }, shoes: botines('#f08fb0') },
  { ...base, k: 0.86, big: 1.06, skin: '#d99a6c', hair: { style: 'corto', color: '#2c2430' }, hat: { style: 'vincha', color: '#ffffff' }, top: deEllos, bottom: corto('#23405e'), socks: { color: '#19a7a0', tall: 4.4 }, shoes: botines('#3a3f8f') },
];
const ARQUERO = { ...base, k: 0.82, big: 1.1, skin: '#e8b088', gloves: '#6fe07a', hair: { style: 'corto', color: '#e0b23c' }, hat: { style: 'gorra', color: '#f2622e', back: true }, top: { kind: 'remera', color: '#f2622e', sleeve: 'larga', long: 1 }, bottom: corto('#2b2f3f'), socks: { color: '#f2622e', tall: 4.4 }, shoes: botines('#2b2f3f') };

const brazo = (x, y, z, s) => ({ hand: [x, y, z], pole: [-0.3, -1, 0.5 * s] });
const sentado = {
  hip: { high: 4.4, lean: -0.2, yaw: 0.5 },
  chest: { lean: 0.26 },
  head: { yaw: 0.82, roll: 0.16, lean: 0.08 },
  feet: [{ x: 14, y: 0, z: 6, pitch: -0.7, weight: 0, pole: [0.2, 1, 0.5] }, { x: 13, y: 0, z: -5, pitch: -0.6, weight: 0, pole: [0.2, 1, -0.4] }],
  arms: [brazo(-6, 1.6, 7.6, 1), brazo(-5, 1.8, -7.4, -1)],
};
/** Se tira a barrer: echado para atrás, con una pierna estirada. */
const barrida = {
  hip: { high: 4.8, lean: -0.62, yaw: 0.4, x: -4 },
  chest: { lean: 0.22 },
  head: { yaw: 0.86, lean: 0.12 },
  feet: [{ x: 16, y: 1.6, z: 3, pitch: -0.9, weight: 0, pole: [0.1, 1, 0.2] }, { x: 3, y: 0.4, z: -4, pitch: 0.7, weight: 0, pole: [0.8, 1, -0.4] }],
  arms: [brazo(-8, 6, 8, 1), brazo(3, 15, -8, -1)],
  face: { mouth: 'grito', brows: 0.8 },
};
const patea = {
  hip: { yaw: 0.36, lean: -0.12, high: 17.6 },
  chest: { yaw: -0.26, lean: 0.22 },
  head: { yaw: 0.84, lean: 0.14 },
  feet: [{ x: 13.4, y: 7, z: 2.4, pitch: -0.3, yaw: 0.1, weight: 0 }, { x: -2, y: 0, z: -2, pitch: 0.3, yaw: 0.2 }],
  arms: [brazo(-8, 11, 8.4, 1), brazo(9, 14, -7, -1)],
  face: { mouth: 'recta', brows: 0.7 },
};
const avisa = {
  hip: { yaw: 0.5, lean: 0.3, high: 13 },
  chest: { yaw: 0.05, lean: 0.24 },
  head: { yaw: 0.86, lean: 0 },
  feet: [{ x: 5, z: 3.4, yaw: 0.3 }, { x: -5, z: -3, yaw: 0.2, pitch: 0.4 }],
  arms: [brazo(-7, 9, 8.6, 1), brazo(6, 11, -8.4, -1)],
  face: { mouth: 'abierta', brows: 0.9 },
};
/** Resbala: los pies para adelante y los brazos al aire. */
const resbala = {
  hip: { yaw: 0.46, lean: -0.5, high: 13 },
  chest: { yaw: 0.04, lean: 0.1 },
  head: { yaw: 0.84, lean: 0.1 },
  feet: [{ x: 13, y: 5, z: 3, pitch: -0.6, weight: 0 }, { x: 8, y: 1, z: -2, pitch: -0.4, weight: 0 }],
  arms: [brazo(-7, 18, 8, 1), brazo(9, 18, -7, -1)],
  face: { mouth: 'grito', browUp: 1, wide: 1.1 },
};

/** El que ataja mira para la izquierda: de acá sale mirando a la derecha y el juego lo da vuelta. */
const ataja = (t) => ({
  hip: { yaw: 0.62, lean: 0.24, high: 14.4 - t * 0.6 },
  chest: { yaw: 0.02, lean: 0.14 },
  head: { yaw: 0.86, lean: 0 },
  feet: [{ x: 1 + t, z: 6 - t * 1.6, yaw: 0.5 }, { x: -1 - t, z: -5 + t * 1.6, yaw: 0.2 }],
  arms: [brazo(6, 9 + t, 11, 1), brazo(8, 11 - t, -10, -1)],
  face: { mouth: 'recta', brows: 0.6 },
});
const vuela = {
  hip: { yaw: 0.6, lean: 0.1, high: 18, roll: 0.2 },
  chest: { yaw: 0, lean: 0.1 },
  head: { yaw: 0.86, lean: -0.1 },
  feet: [{ x: -4, y: 4, z: 6, pitch: 0.9, weight: 0 }, { x: -2, y: 0, z: -3, pitch: 0.5, weight: 0 }],
  arms: [brazo(8, 19, 6, 1), brazo(9, 18, -4, -1)],
  face: { mouth: 'grito', brows: 0.7 },
};

const corre = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`corre${i}`, con(correr(i, { distance: 62, lean: 0.24 }), { face: { brows: 0.3, mouth: 'abierta' } })]));
const { win0, win1 } = cuadros();
const quieto = con(PARADO, { face: { mouth: 'sonrisa' } });

const POSES_YO = { ...corre, quieto, patea, resbala, sentado: { ...sentado, face: { eyes: 'mareados', mouth: 'mueca', browUp: 0.6 } }, triste: con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } }), gana0: win0, gana1: win1 };
const POSES_ELLOS = { ...corre, quieto, avisa, barrida, sentado: { ...sentado, face: { mouth: 'mueca', brows: -0.6 } }, gana0: win0 };
const POSES_ARQUERO = { ataja0: ataja(0), ataja1: ataja(1), vuela, triste: POSES_YO.triste };

const cuadrosDe = (look, poses) => Object.fromEntries(Object.entries(poses).map(([name, pose]) => [name, () => muneco(look, pose)]));
/** Quién → cuadro → piezas. */
export const PIBES = {
  yo: cuadrosDe(YO, POSES_YO),
  rival0: cuadrosDe(ELLOS[0], POSES_ELLOS),
  rival1: cuadrosDe(ELLOS[1], POSES_ELLOS),
  rival2: cuadrosDe(ELLOS[2], POSES_ELLOS),
  arquero: cuadrosDe(ARQUERO, POSES_ARQUERO),
};

// ================================================================== la pelota

const GAJOS = (() => {
  // Los doce pentágonos van en los vértices de un icosaedro.
  const p = (1 + Math.sqrt(5)) / 2;
  const n = Math.hypot(1, p);
  return [1, -1].flatMap((a) => [1, -1].flatMap((b) => [[0, a, b * p], [a, b * p, 0], [b * p, 0, a]])).map((v) => v.map((c) => c / n));
})();
const R = 5;
const [BLANCO, OSCURO, MARRON] = ['#ffffff', '#3a3566', '#6f4322'].map(rgb);

/** La pelota, girada `i` sextos de vuelta y apoyada en x, y. `barro` la ensucia. */
export const pelota = (i, { x = 0, y = 0, barro = false } = {}) => {
  const F = joint(FLOOR, [x, y + R, 0], { lean: (i / 6) * Math.PI * 2, roll: 0.35 });
  const paint = (px, py, pz) => {
    const m = Math.hypot(px, py, pz) || 1;
    const near = Math.max(...GAJOS.map(([a, b, c]) => (a * px + b * py + c * pz) / m));
    const base = near > 0.93 ? OSCURO : near > 0.915 ? mixColor(OSCURO, BLANCO, 0.5) : BLANCO;
    if (!barro) return base;
    return Math.sin(px * 1.1 + 1) + Math.sin(py * 1.3 + 2) + Math.sin(pz * 1.2) > -0.5 ? MARRON : base;
  };
  return ball(F, [0, 0, 0], barro ? R + 0.3 : R, { color: paint, shine: barro ? 0.35 : 0.5, skin: barro ? 1.4 : 0.3 });
};
