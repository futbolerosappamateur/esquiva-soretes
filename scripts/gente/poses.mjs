// Las poses de los personajes que se juegan, con los nombres de cuadro del juego: esperar, caminar,
// correr, saltar, pisar un sorete, marearse y festejar. Cada uno las hace a su manera con lo que
// traiga en `estilo` (ver jugables.mjs).
import { armar, caminar, into, PARADO } from './muneco.mjs';

const TAU = Math.PI * 2;

/** Junta una pose con sus cambios: la cadera, el tronco, la cabeza y la cara se mezclan; lo demás se reemplaza. */
export const con = (base, over = {}) => {
  const out = { ...base, ...over };
  for (const part of ['hip', 'chest', 'head', 'face']) out[part] = { ...base[part], ...over[part] };
  return out;
};

/**
 * Un pie en los 8 momentos de la corrida: aterriza, apoya, empuja, queda atrás, sube el talón, pasa
 * por debajo, levanta la rodilla y se estira para aterrizar. `d` es cuánto avanza el cuerpo por
 * cuadro: mientras el pie está en el piso retrocede justo eso, y así no patina.
 */
const pieQueCorre = (n, d, lift) => {
  const a = d * 0.95;
  return [
    { x: a, y: 0, pitch: -0.12 },
    { x: a - d, y: 0, pitch: 0 },
    { x: a - 2 * d, y: 0, pitch: 0.95 },
    { x: a - 2 * d - 2.4, y: 4.4 * lift, pitch: 1.3 },
    { x: -6.6, y: 9 * lift, pitch: 1.5 },
    { x: 0.4, y: 8.4 * lift, pitch: 1 },
    { x: 7, y: 6.8 * lift, pitch: 0.3 },
    { x: a + 2.2, y: 3 * lift, pitch: -0.22 },
  ][((n % 8) + 8) % 8];
};

/** Un cuadro de la corrida (0 a 7). `distance`: cuánto avanza en la vuelta entera, dos pasos. */
export function correr(i, { distance = 68, lean = 0.26, arms = 0.95, turn = 0.42, head = 0.86, wide = 1.7, lift = 1, low = 0 } = {}) {
  const d = distance / 8;
  const near = pieQueCorre(i, d, lift);
  const far = pieQueCorre(i + 4, d, lift);
  // 1 cuando la pierna de este lado va adelante: su brazo va atrás.
  const swing = Math.cos((TAU * (i - 0.4)) / 8);
  const arm = (s) => ({ swing: arms * s - 0.06, bend: 1.5 + 0.35 * s, out: 0.17 });
  return {
    // Baja al apoyar y está más alto en el aire.
    hip: { yaw: turn - 0.2 * swing, lean: lean * 0.45, roll: 0.04 * Math.sin((TAU * i) / 8), high: [18, 17.4, 19.1, 20.1][i % 4] - low },
    chest: { yaw: 0.04 + 0.42 * swing, lean: lean * 0.6 },
    head: { yaw: head, lean: lean * 0.3 },
    feet: [{ ...near, z: wide, yaw: 0.14 }, { ...far, z: -wide, yaw: 0.06 }],
    arms: [arm(-swing), arm(swing)],
    grips: [true, true],
    sway: 1.9 + 0.55 * Math.sin((TAU * i) / 4),
    stride: Math.abs(near.x - far.x) / 20,
  };
}

/** Agachado para saltar (o recién caído). */
const agachado = {
  hip: { yaw: 0.5, lean: 0.34, high: 13.2, x: -1.8 },
  chest: { yaw: 0.05, lean: 0.3 },
  head: { yaw: 0.86, lean: 0.06 },
  feet: [{ x: 1.4, z: 2.7, yaw: 0.4 }, { x: -1.4, z: -2.4, yaw: 0.25 }],
  arms: [{ swing: -0.75, bend: 0.55, out: 0.22 }, { swing: -0.6, bend: 0.55, out: 0.2 }],
  grips: [true, true],
  face: { mouth: 'recta', brows: 0.5 },
  sway: -0.8,
};

/** En el aire, subiendo: una rodilla arriba y los puños en alto. */
const arriba = {
  hip: { yaw: 0.46, lean: 0.06, high: 17.2 },
  chest: { yaw: 0.02, lean: -0.02 },
  head: { yaw: 0.86, lean: -0.1 },
  feet: [{ x: 4.6, y: 5.2, z: 2.2, pitch: 0.4, yaw: 0.2 }, { x: -5, y: 0.2, z: -2, pitch: 1.05, yaw: 0.1 }],
  arms: [{ hand: [-6.6, 19, 7.4], pole: [-0.8, -0.6, 0.6] }, { hand: [9.6, 18.6, -5.6], pole: [0.4, -1, -0.4] }],
  grips: [true, true],
  face: { mouth: 'abierta', browUp: 0.5 },
  sway: -1,
};

/** Bajando: las piernas buscan el piso y los brazos hacen equilibrio. */
const abajo = {
  hip: { yaw: 0.46, lean: 0.1, high: 18 },
  chest: { yaw: 0.02, lean: 0.06 },
  head: { yaw: 0.84, lean: 0.14 },
  feet: [{ x: 4.4, y: 0, z: 2.3, pitch: -0.16, yaw: 0.2 }, { x: -3.4, y: 2.2, z: -2, pitch: 0.7, yaw: 0.1 }],
  arms: [{ hand: [-9, 13.4, 7.6], pole: [-0.3, -1, 0.5] }, { hand: [11, 13.2, -6.4], pole: [0, -1, -0.5] }],
  face: { mouth: 'o', gaze: [0, -0.4], browUp: 0.4 },
  sway: 1.6,
};

/** Acaba de pisarlo: el cuerpo se va para atrás con los brazos abiertos. */
const susto = {
  hip: { yaw: 0.5, lean: -0.1, x: -0.6 },
  chest: { yaw: 0.04, lean: -0.14 },
  head: { yaw: 0.84, lean: 0.1, y: 0.5 },
  feet: [{ x: 5.6, z: 2.4, yaw: 0.3 }, { x: -4.6, z: -2.2, yaw: 0.2, pitch: 0.3 }],
  arms: [{ hand: [-7.4, 16.6, 8.6], pole: [-0.4, -1, 0.5] }, { hand: [10.2, 15.6, -7], pole: [0.2, -1, -0.5] }],
  face: { mouth: 'grito', browUp: 1, brows: -0.5, wide: 1.14, gaze: [0, -0.3] },
  sway: -1.2,
};

/** Levanta el pie y mira qué fue. */
const levanta = {
  hip: { yaw: 0.46, lean: -0.08, x: -0.6 },
  chest: { yaw: 0.06, lean: 0.16 },
  head: { yaw: 0.78, lean: 0.34, x: 0.6 },
  feet: [{ x: 8.4, y: 7.6, z: 3, pitch: -0.62, yaw: 0.35, weight: 0, pole: [0.6, 1, 0.5] }, { x: -0.8, z: -1.4, yaw: 0.25 }],
  arms: [{ hand: [-7.6, 9.4, 9.4], pole: [-0.5, -1, 0.5] }, { hand: [10.4, 11.4, -7], pole: [0, -1, -0.5] }],
  face: { mouth: 'mueca', browUp: 0.7, brows: -0.8, gaze: [0.2, -0.75] },
  stuck: true,
  sway: 0.8,
};

/** Se agarra el pie y mira la suela. */
function miraLaSuela(k) {
  const pose = {
    hip: { yaw: 0.44, lean: 0.04, x: -0.8 },
    chest: { yaw: 0.14, lean: 0.36 },
    head: { yaw: 0.8, lean: 0.4, x: 0.4 },
    feet: [{ x: 7.4, y: 13, z: 5.4, pitch: -0.5, yaw: 0.5, roll: -0.75, weight: 0, pole: [0.5, 0.4, 1] }, { x: -0.4, z: -1.2, yaw: 0.2 }],
    arms: [{ hand: [0, 0, 0] }, { hand: [0, 0, 0] }],
    grips: [true, true],
    face: { mouth: 'triste', brows: -0.7, browUp: 0.3, gaze: [0.1, -0.6] },
    stuck: true,
    sway: 1,
  };
  // Las manos van donde quedó el tobillo.
  const S = armar(pose, { k });
  const [x, y, z] = into(S.chest, S.legs[0].ankle);
  pose.arms = [{ hand: [x - 1.6, y + 2.2, z + 1.2], pole: [-0.6, -0.6, 1] }, { hand: [x + 1.6, y + 2.4, z - 3.2], pole: [-0.2, -1, -0.6] }];
  return pose;
}

/** ¡Puaj!: cierra los ojos, saca la lengua y da vuelta la cara. */
const asco = con(levanta, {
  hip: { yaw: 0.5, lean: -0.06 },
  chest: { yaw: 0.02, lean: 0 },
  head: { yaw: 1.02, lean: -0.02, x: -0.4 },
  feet: [{ x: 7, y: 5.6, z: 3, pitch: -0.5, yaw: 0.35, weight: 0, pole: [0.6, 1, 0.5] }, { x: -0.8, z: -1.4, yaw: 0.25 }],
  arms: [{ hand: [-7.4, 8.6, 8.8], pole: [-0.5, -1, 0.5] }, { hand: [10.6, 13.8, -6.6], pole: [0.1, -1, -0.5] }],
  face: { mouth: 'asco', eyes: 'apretados', browUp: 0, brows: 0.8, gaze: [0, 0] },
  sway: -0.6,
});

/** Mareado por el olor: todo le da vueltas. */
const mareado = {
  hip: { yaw: 0.52, lean: -0.05, roll: -0.05 },
  chest: { yaw: 0.05, lean: 0.14, roll: 0.08 },
  head: { yaw: 0.92, lean: 0.12, roll: 0.24 },
  soft: 0.94,
  feet: [{ x: 2.2, z: 2.9, yaw: 0.5 }, { x: -1.8, z: -2.5, yaw: 0.05 }],
  arms: [{ swing: 0.34, bend: 0.3, out: 0.24 }, { swing: 0.16, bend: 0.2, out: 0.3 }],
  face: { eyes: 'mareados', mouth: 'mueca', browUp: 0.6, brows: -1, sick: true },
  sway: 0.4,
};

/** Festeja: los dos brazos arriba, y en el otro cuadro, con una rodilla levantada. */
const festeja = [
  {
    hip: { yaw: 0.52 },
    chest: { yaw: 0.05, lean: -0.05 },
    head: { yaw: 0.9, lean: -0.08 },
    feet: [{ x: 1.4, z: 2.8, yaw: 0.45 }, { x: -1.4, z: -2.5, yaw: 0.2 }],
    arms: [{ hand: [-6.4, 21.6, 7.8], pole: [-0.8, -0.5, 0.6] }, { hand: [9.4, 20.6, -6.4], pole: [0.5, -1, -0.4] }],
    grips: [true, true],
    face: { mouth: 'abierta', eyes: 'contentos', browUp: 0.6 },
    sway: 0.4,
  },
  {
    hip: { yaw: 0.52, high: 20.4 },
    chest: { yaw: 0.05, lean: -0.08 },
    head: { yaw: 0.9, lean: -0.12 },
    feet: [{ x: 3.6, y: 6, z: 2.6, pitch: 0.35, yaw: 0.3 }, { x: -0.8, y: 0, z: -2, pitch: 0.5, yaw: 0.2 }],
    arms: [{ hand: [-5.2, 23, 7.8], pole: [-0.8, -0.4, 0.6] }, { hand: [8, 22.4, -6.6], pole: [0.5, -1, -0.4] }],
    grips: [true, true],
    face: { mouth: 'abierta', eyes: 'contentos', browUp: 0.8 },
    sway: -1.2,
  },
];

export const CAMINA = 8;
export const CORRE = 8;

/**
 * Todos los cuadros de un personaje: nombre → pose. `estilo`:
 *   k            su tamaño (el del muñeco)
 *   walk, run    ajustes de caminar() y de correr()
 *   todo         pose → pose, para lo que hace siempre (una mano en la correa)
 *   espera, poder, camina, corre, festeja   lo propio de cada momento
 *   cara         la expresión de siempre
 */
export function cuadros({ k = 1, walk = {}, run = {}, cara = {}, espera = {}, camina = {}, corre = {}, poder, gana = {}, todo = (p) => p } = {}) {
  const rest = con({ ...PARADO, face: cara, sway: 0 }, espera);
  const breath = (t, over = {}) => con(rest, { hip: { y: (rest.hip?.y ?? 0) - 0.14 * t }, chest: { lean: (rest.chest?.lean ?? 0) + 0.02 * t }, head: { y: (rest.head?.y ?? 0) - 0.2 * t }, ...over });
  const frames = {
    idle0: breath(0),
    idle1: breath(1),
    blink: breath(0.5, { face: { ...rest.face, eyes: 'cerrados' } }),
    ...Object.fromEntries(Array.from({ length: CAMINA }, (_, i) => [`walk${i}`, con({ grips: [true, true], ...caminar(i / CAMINA, { arms: 0.62, lean: 0.07, lift: 2.8, ...walk }), face: cara }, camina)])),
    ...Object.fromEntries(Array.from({ length: CORRE }, (_, i) => [`run${i}`, con({ ...correr(i, run), face: { ...cara, brows: 0.45, mouth: 'recta' } }, corre)])),
    jumpPrep: agachado,
    jumpUp: arriba,
    jumpDown: abajo,
    special0: con(rest, poder),
    stepShock: susto,
    stepLift: levanta,
    stepLook: miraLaSuela(k),
    stepDisgust: asco,
    dizzy: mareado,
    win0: con(festeja[0], gana),
    win1: con(festeja[1], gana),
  };
  return Object.fromEntries(Object.entries(frames).map(([name, pose]) => [name, todo(pose, name)]));
}
