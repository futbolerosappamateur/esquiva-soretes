// Los perros que pasean por el barrio y Toby, el que se pierde: el mismo esqueleto con distintas medidas.
import { lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { darker, rgb } from '../fachadas/piezas.mjs';
import { add, at, ball, bend, FLOOR, joint, noise3, ring, roll } from '../plastilina/escultura.mjs';

const TAU = Math.PI * 2;

/**
 * Cómo es cada uno: `body` [largo, radio], `legs` largo de las patas, `head` radio, `snout`
 * largo del hocico, `ears` ('caidas', 'paradas' o 'una'), `fluffy` cuánto pelo suelto tiene.
 */
export const PERROS = {
  // Un caniche mezcla, blanco y con el pelo revuelto.
  chico: { body: [7.2, 3.3], legs: 4.6, head: 3.5, snout: 2.2, ears: 'caidas', tail: 'pompon', fur: '#f4ece0', patch: '#e7d8c4', collar: '#e2688c', fluffy: 0.4 },
  // Uno marrón con el hocico y el pecho claros, y una oreja para cada lado.
  mediano: { body: [10.5, 3.5], legs: 7.6, head: 3.9, snout: 3.4, ears: 'una', tail: 'curva', fur: '#b9783f', patch: '#f3dcb8', collar: '#d8413a', fluffy: 0.12 },
  // Uno grandote, negro con las cejas y el hocico color canela.
  grande: { body: [13.5, 4.5], legs: 10.4, head: 4.7, snout: 4.4, ears: 'caidas', tail: 'recta', fur: '#38323a', patch: '#b5713a', collar: '#3f86c9', fluffy: 0.1, brow: true },
  // Toby, el salchicha.
  salchicha: { body: [15, 3], legs: 3.5, head: 3.5, snout: 4.2, ears: 'caidas', tail: 'recta', fur: '#9c5230', patch: '#d8935a', collar: '#4fa35c', fluffy: 0.06 },
};

/** Una pata en un momento del trote: apoya la mitad del tiempo. */
const paw = (t, reach, lift) => {
  const u = ((t % 1) + 1) % 1;
  if (u < 0.56) return [lerp(reach, -reach, u / 0.56), 0];
  const k = (u - 0.56) / 0.44;
  return [lerp(-reach, reach, k * k * (3 - 2 * k)), lift * Math.sin(Math.PI * k)];
};

/**
 * El perro en una pose: `t`, el momento del trote (null: parado), `wag`, para dónde va la cola,
 * `open`, si va con la lengua afuera, y `sit`, sentado.
 */
export function perro(d, { t = null, wag = 0, open = true, nod = 0, sit = false, look = 0.62 } = {}, spots = {}) {
  const [long, R] = d.body;
  const walking = t !== null;
  const reach = walking ? d.legs * 0.42 + 0.6 : 0;
  const bob = walking ? 0.3 * Math.cos(2 * TAU * t) : 0;
  const pitch = sit ? 0.62 : 0;
  const high = d.legs + R * 0.72 + bob;
  const B = joint(FLOOR, [0, sit ? high - long * 0.16 : high, 0], { yaw: 0.3, lean: -pitch });
  const fur = rgb(d.fur);
  const patch = rgb(d.patch);
  const messy = (seed) => (x, y, z) => d.fluffy * (0.55 * Math.sin(x * 2.3 + 1.7 * Math.sin(y * 2.1 + seed)) * Math.sin(y * 2.7 + z * 1.9) + 0.5 * noise3(x * 0.9, y * 0.9, z * 0.9, seed));
  const coat = { g: 'cuerpo', k: 2.4, bump: messy(3), color: (x, y, z) => mixColor(fur, patch, smooth(-R * 0.35, -R * 0.75, y + 0.5 * noise3(x * 0.5, 0, z * 0.5, 7)) + 0) };

  const legs = [];
  // Van en cruz: la de adelante de este lado con la de atrás del otro.
  for (const [end, side, phase] of [[1, 1, 0], [1, -1, 0.5], [-1, 1, 0.5], [-1, -1, 0]]) {
    const top = at(B, end * long * 0.4, -R * 0.35, side * R * 0.58);
    let [px, py] = walking ? paw(t + phase, reach, d.legs * 0.3) : [0, 0];
    if (sit && end < 0) px = 3.2;
    const foot = [top[0] + px + (end < 0 && !sit ? -0.7 : 0), 1.15 + py, top[2] + side * 0.1];
    const l = Math.hypot(top[0] - foot[0], top[1] - foot[1], top[2] - foot[2]);
    const bone = Math.max(l * 0.5 + 0.02, (d.legs + R * 0.35) * 0.53);
    const { mid, end: tip } = bend(top, foot, bone, bone, [end > 0 ? -1 : -1, 0, side * 0.2]);
    const r = lerp(1.05, 1.5, smooth(4, 10, d.legs)) * (d.fluffy > 0.3 ? 1.15 : 1);
    const tone = side > 0 ? fur : darker(fur, 0.14);
    const low = d.brow || d.fur === '#b9783f' ? (side > 0 ? patch : darker(patch, 0.12)) : tone;
    const opts = { g: `pata${end}${side}`, k: 1, bump: messy(side + end * 2) };
    legs.push(
      roll(FLOOR, top, mid, end < 0 ? r * 1.75 : r * 1.35, r, { ...opts, color: tone }),
      roll(FLOOR, add(mid, [0, -0.35, 0]), tip, r * 0.93, r * 0.86, { ...opts, color: low }),
      ball(joint({ ...FLOOR, o: tip }, [0, 0, 0], { yaw: 0.25 }), [0.6, -0.15, 0], [r * 1.5, r * 0.95, r * 1.2], { ...opts, color: low, bump: (x, y, z) => -0.12 * smooth(0.5, 1, Math.cos(z * 3.4)) * smooth(0.6, 1.4, x) }),
    );
  }

  // Cuello y cabeza, que mira un poco hacia acá.
  const neckAt = at(B, long * 0.43, R * 0.35, 0);
  const lift = lerp(3.4, 6, smooth(4, 10, d.legs)) + d.head * 0.35;
  const headAt = add(neckAt, [lerp(1.6, 3.4, smooth(3, 10, d.legs)) + (sit ? -0.6 : 0), lift + (walking ? 0.25 * Math.cos(2 * TAU * t + 0.8) : 0), 0.7]);
  const H = joint({ ...FLOOR, o: headAt }, [0, 0, 0], { yaw: look, lean: 0.06 + nod });
  const h = d.head;
  const S = d.snout;
  const face = (x, y, z) => mixColor(fur, patch, Math.max(smooth(h * 0.55, h * 0.95, x) * smooth(h * 0.45, -h * 0.05, y), d.brow ? smooth(0.95, 0.7, Math.hypot((y - h * 0.62) / 0.7, (Math.abs(z) - h * 0.34) / 0.9)) * smooth(0, 1, x) : 0));
  const head = { g: 'cabeza', k: 1.6, color: face, bump: messy(11) };
  const eyeX = h * 0.74;
  const eyes = [1, -1].map((s) => {
    const c = [eyeX, h * 0.26, s * h * 0.4];
    const r = [h * 0.26, h * 0.34, h * 0.28];
    return ball(H, c, r, {
      skin: 0,
      shine: 0.8,
      color: (x, y, z) => {
        const a = (y - c[1]) / r[1];
        const b = (z - c[2]) / r[2] + s * 0.1;
        if (Math.hypot((a - 0.22) / 0.2, (b - 0.16) / 0.2) < 1) return [1, 1, 1];
        return mixColor([0.12, 0.08, 0.08], [0.97, 0.95, 0.9], smooth(0.62, 0.74, Math.hypot(a, b)));
      },
    });
  });
  const ears = [1, -1].map((s) => {
    const up = d.ears === 'paradas' || (d.ears === 'una' && s > 0);
    const base = [-h * 0.15, h * 0.72, s * h * 0.62];
    const flap = walking ? 0.5 * Math.sin(2 * TAU * t + 0.5) : 0;
    const color = darker(fur, d.fluffy > 0.3 ? 0.1 : 0.25);
    const tip = up ? [-h * 0.3, h * 1.75, s * h * 0.75] : [-h * 0.05 - flap * 0.4, -h * 0.55 + flap, s * (h * 1.12 + Math.abs(flap) * 0.3)];
    const mid = up ? [-h * 0.2, h * 1.25, s * h * 0.72] : [-h * 0.2, h * 0.45, s * h * 1.08];
    const opts = { color, g: `oreja${s}`, k: 1, bump: messy(17 + s) };
    return up ? [roll(H, base, mid, h * 0.36, h * 0.3, opts), roll(H, mid, tip, h * 0.3, h * 0.1, opts)] : [roll(H, base, mid, h * 0.3, h * 0.36, opts), roll(H, mid, tip, h * 0.36, h * 0.3, opts)];
  });
  const mouthY = -h * 0.42;
  const jaw = open ? 0.55 : 0.12;

  const tail0 = at(B, -long * 0.5, R * 0.45, 0);
  const w = wag;
  const tail = {
    pompon: [roll(FLOOR, tail0, add(tail0, [-1.6, 3, w * 1.4]), 0.8, 0.7, { color: d.fur, g: 'cola', k: 0.6 }), ball(FLOOR, add(tail0, [-2, 4.2, w * 1.8]), 1.75, { color: d.fur, g: 'cola', k: 0.6, bump: messy(23) })],
    curva: [
      roll(FLOOR, tail0, add(tail0, [-2.8, 2.4, w]), 1.1, 1, { color: d.fur, g: 'cola', k: 1 }),
      roll(FLOOR, add(tail0, [-2.8, 2.4, w]), add(tail0, [-3, 5.2, w * 2]), 1, 0.8, { color: d.fur, g: 'cola', k: 1 }),
      roll(FLOOR, add(tail0, [-3, 5.2, w * 2]), add(tail0, [-1.2, 7, w * 2.6]), 0.8, 0.45, { color: d.patch, g: 'cola', k: 1 }),
    ],
    recta: [
      roll(FLOOR, tail0, add(tail0, [-3.4, 1.6, w * 1.3]), R * 0.27, R * 0.23, { color: d.fur, g: 'cola', k: 1 }),
      roll(FLOOR, add(tail0, [-3.4, 1.6, w * 1.3]), add(tail0, [-6.4, 4, w * 2.8]), R * 0.23, R * 0.1, { color: d.fur, g: 'cola', k: 1 }),
    ],
  }[d.tail];

  const neckTo = at(H, -h * 0.3, -h * 0.45, 0);
  const collarF = joint({ ...FLOOR, o: add(neckAt, [(neckTo[0] - neckAt[0]) * 0.5, (neckTo[1] - neckAt[1]) * 0.5, (neckTo[2] - neckAt[2]) * 0.5]) }, [0, 0, 0], { yaw: 0.45, lean: Math.atan2(neckTo[0] - neckAt[0], neckTo[1] - neckAt[1]) });
  const neckR = Math.min(R * 0.74, h * 0.78);
  // Dónde se engancha la correa.
  spots.collar = at(collarF, -neckR * 0.2, 0.9, 0);
  return [
    // Lomo, pecho y cuello.
    ball(B, [-long * 0.27, 0, 0], [R * 1.12, R * 0.98, R * 0.95], coat),
    ball(B, [0, -R * 0.02, 0], [long * 0.42, R * 0.9, R * 0.9], coat),
    ball(B, [long * 0.3, 0.05 * R, 0], [R * 1.15, R * 1.1, R], coat),
    roll(FLOOR, neckAt, neckTo, neckR * 1.05, neckR * 0.9, { ...coat, color: fur }),
    legs,
    tail,
    // Collar con chapita.
    ring(collarF, [0, 0, 0], neckR * 1.02, 0.62, { color: d.collar, skin: 0.4 }),
    ball(collarF, [neckR * 0.95, -1.05, neckR * 0.5], [0.45, 0.85, 0.85], { color: '#e8c04a', shine: 0.8, skin: 0.2 }),
    // Cabeza, hocico y mandíbula.
    ball(H, [0, 0, 0], [h * 0.98, h * 0.95, h * 0.92], head),
    roll(H, [h * 0.45, -h * 0.12, 0], [h * 0.72 + S * 0.72, -h * 0.16, 0], h * 0.52, h * 0.4, head),
    roll(H, [h * 0.35, mouthY - jaw * 0.6, 0], [h * 0.6 + S * 0.6, mouthY - 0.18 - jaw * 1.2, 0], h * 0.34, h * 0.25, { ...head, g: 'mandibula', color: mixColor(patch, fur, 0.15) }),
    open ? roll(H, [h * 0.6, mouthY - 0.2, 0], [h * 0.74 + S * 0.62, mouthY - 0.55, 0.12], h * 0.24, h * 0.26, { color: '#e87f8a', g: 'lengua', k: 0.5, shine: 0.4 }) : null,
    open ? roll(H, [h * 0.74 + S * 0.62, mouthY - 0.55, 0.12], [h * 0.8 + S * 0.7, mouthY - 1.9, 0.3], h * 0.26, h * 0.22, { color: '#e87f8a', g: 'lengua', k: 0.5, shine: 0.4 }) : null,
    ball(H, [h * 0.86 + S * 0.88, h * 0.08, 0], [h * 0.2, h * 0.19, h * 0.25], { color: '#2a2024', shine: 0.8, skin: 0.1 }),
    eyes,
    ears,
  ];
}

/** Cuánto avanza cada uno en una vuelta del trote. */
export const zancada = (d) => ((d.legs * 0.42 + 0.6) * 2) / 0.56;
