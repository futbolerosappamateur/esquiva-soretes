// El cuerpo de los vecinos: un esqueleto con sus poses, la ropa y las manos. Un adulto mide
// unas 52 u (1,7 m, con el pibe de 42 u); todo se piensa en esa medida y `k` lo agranda o lo achica.
import { lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { add, at, ball, bend, block, boneFrame, dot, drum, FLOOR, into, joint, lathe, len, mix3, noise3, piece, profile, ring, roll, sub, unit } from '../plastilina/escultura.mjs';
import { darker, lighter, rgb } from '../fachadas/piezas.mjs';
import { cabeza } from './cabeza.mjs';

/** Medidas del esqueleto (u). `waist` es la cintura, donde se dobla la espalda; de ahí para arriba se mide desde la cadera. */
const BONES = { hip: 2.35, thigh: 8.7, shin: 8.5, ankle: 2.9, waist: 4.6, shoulder: 5.1, chest: 12.8, neck: 14.4, upper: 6.6, fore: 6.1 };
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// Poses
// ---------------------------------------------------------------------------

/**
 * Una pose:
 *   hip     cadera: { x, y (cuánto baja o sube), yaw, lean, roll }. La altura sale sola de dónde están los
 *           pies, salvo que se diga con `high` (en el aire, por ejemplo).
 *   chest   tronco, respecto de la cadera: { yaw, lean, roll }
 *   head    cabeza, respecto del piso: { yaw, lean, roll, x, y }
 *   feet    [el de este lado, el del otro]: { x, y, z, pitch (levanta el talón si es positivo), yaw,
 *           roll (lo da vuelta hacia quien mira), pole (para dónde va la rodilla) }
 *   arms    [el de este lado, el del otro]: { swing, bend, out } (colgando) o { hand: [x, y, z], pole }
 *           en las medidas del cuerpo (la altura, desde la cadera)
 *   grips   qué manos agarran algo
 *   face    la expresión (ver cabeza.mjs)
 *   stuck   lleva un sorete pegado en la suela de este lado
 */
export const PARADO = {
  hip: { yaw: 0.5 },
  chest: { yaw: 0.06, lean: 0.02 },
  head: { yaw: 0.86 },
  feet: [{ x: 0.9, z: 2.5, yaw: 0.45 }, { x: -0.9, z: -2.3, yaw: 0.25 }],
  arms: [{ swing: 0.02, out: 0.2, bend: 0.2 }, { swing: 0.12, out: 0.16, bend: 0.2 }],
};

/** Dónde está el pie y cuánto se inclina en un momento del paso (0 a 1), si la vuelta avanza `distance`. */
function footAt(t, distance, lift) {
  const STANCE = 0.6;
  const reach = (distance * STANCE) / 2;
  const u = ((t % 1) + 1) % 1;
  if (u < STANCE) {
    // Apoyado: va hacia atrás con el piso. Llega de talón y sale de punta.
    const k = u / STANCE;
    return { x: lerp(reach, -reach, k), y: 0, pitch: -0.34 * smooth(0.2, 0, k) + 0.66 * smooth(0.66, 1, k), weight: 1 };
  }
  const k = (u - STANCE) / (1 - STANCE);
  const e = k * k * (3 - 2 * k);
  return { x: lerp(-reach, reach, e), y: lift * Math.sin(Math.PI * Math.pow(k, 0.85)), pitch: lerp(0.66, -0.34, smooth(0, 0.85, k)), weight: 0 };
}

/** Un cuadro del caminar. `t`, el momento de la vuelta; `distance`, cuánto avanza en una vuelta entera. */
export function caminar(t, { distance = 24, lift = 2.4, arms = 0.5, lean = 0.05, turn = 0.45, head = 0.86, wide = 2.1, slump = 0 } = {}) {
  const near = footAt(t, distance, lift);
  const far = footAt(t + 0.5, distance, lift);
  const swing = Math.cos(TAU * t);
  const arm = (s) => ({ swing: arms * s - 0.04, bend: 0.28 + 0.4 * Math.max(0, s), out: 0.17 });
  return {
    hip: { yaw: turn - 0.13 * swing, lean: lean * 0.6 + slump * 0.4, roll: 0.03 * Math.sin(TAU * t) },
    chest: { yaw: 0.02 + 0.24 * swing, lean: lean * 0.6 + slump, roll: -0.03 * Math.sin(TAU * t) },
    head: { yaw: head, lean: lean * 0.5 + 0.02 * Math.cos(2 * TAU * t) + slump * 0.5, y: 0.08 * Math.cos(2 * TAU * (t - 0.1)) },
    feet: [{ ...near, z: wide, yaw: 0.22 }, { ...far, z: -wide, yaw: 0.12 }],
    arms: [arm(-swing), arm(swing)],
    sway: Math.sin(TAU * t * 2 + 0.6) * 0.5,
    stride: Math.abs(near.x - far.x) / Math.max(1, distance * 0.6),
  };
}

// ---------------------------------------------------------------------------
// Esqueleto
// ---------------------------------------------------------------------------

/** Ubica las articulaciones de una pose. `k` agranda el cuerpo y `big`, además, la cabeza. */
export function armar(pose, { k = 1, big = 1, wideHip = 1, shoulders = 1 } = {}) {
  const B = BONES;
  const G = { ...FLOOR, s: k };
  // Los pies van primero: el pie gira apoyado en la punta (si levanta el talón) o en el talón.
  const feet = pose.feet.map((f, i) => {
    const side = i === 0 ? 1 : -1;
    const pitch = f.pitch ?? 0;
    const yaw = f.yaw ?? 0;
    const pivot = pitch > 0 ? 3.6 : -1.7;
    const ahead = pivot - Math.cos(pitch) * pivot + Math.sin(pitch) * B.ankle;
    const ankle = at(G, (f.x ?? 0) + Math.cos(yaw) * ahead, (f.y ?? 0) + Math.cos(pitch) * B.ankle + Math.sin(pitch) * pivot, (f.z ?? side * 2.3) + Math.sin(yaw) * ahead);
    return { side, pitch, yaw, roll: f.roll ?? 0, ankle, weight: f.weight ?? 1, pole: f.pole };
  });
  // La cadera, a la altura que le dan las piernas: la que está apoyada queda casi estirada.
  const h = pose.hip ?? {};
  const legs = (B.thigh + B.shin) * (pose.soft ?? 0.975);
  const hipAt = joint(G, [h.x ?? 0, 0, h.z ?? 0], h);
  let high = Infinity;
  for (const f of feet) {
    if (!f.weight) continue;
    const top = at(hipAt, 0, 0, f.side * B.hip * wideHip);
    const d2 = ((top[0] - f.ankle[0]) ** 2 + (top[2] - f.ankle[2]) ** 2) / (k * k);
    high = Math.min(high, f.ankle[1] / k + Math.sqrt(Math.max(4, legs * legs - d2)));
  }
  const pelvis = joint(G, [h.x ?? 0, (h.high ?? (high === Infinity ? B.ankle + legs : high) + 0.4) + (h.y ?? 0), h.z ?? 0], h);
  const c = pose.chest ?? {};
  // Lo de la cintura para arriba se mide igual que lo de abajo: desde la cadera.
  const spine = joint(FLOOR, [0, B.waist, 0], c);
  const waist = joint(pelvis, [0, B.waist, 0], c);
  const chest = { ...waist, o: at(waist, 0, -B.waist, 0) };

  const head = pose.head ?? {};
  const base = at(chest, 0.35, B.neck, 0);
  const tilt = joint(G, [0, 0, 0], { ...head, scale: big });
  const headFrame = { ...tilt, o: add(add(base, tilt.y, 7.3 * tilt.s), [(head.x ?? 0) * k, (head.y ?? 0) * k, 0]) };

  const legsOut = feet.map((f) => {
    const top = at(pelvis, 0, -0.4, f.side * B.hip * wideHip);
    const { mid, end } = bend(top, f.ankle, B.thigh * k, B.shin * k, f.pole ?? [1, 0.1, f.side * 0.12 + Math.sin(f.yaw) * 0.6]);
    return { side: f.side, top, knee: mid, ankle: end, foot: joint({ ...G, o: end }, [0, 0, 0], { yaw: f.yaw, lean: f.pitch, roll: f.roll }) };
  });

  const arms = pose.arms.map((a, i) => {
    const side = i === 0 ? 1 : -1;
    const w = B.shoulder * shoulders;
    const top = at(chest, 0.1, B.chest, side * w);
    let elbow;
    let wrist;
    if (a.hand) {
      const pole = a.pole ?? [-0.6, -1, side * 0.5];
      const toward = add(add([0, 0, 0], chest.x, pole[0]), add([0, 0, 0], chest.z, pole[2])).map((v, n) => v + chest.y[n] * pole[1]);
      ({ mid: elbow, end: wrist } = bend(top, at(chest, ...a.hand), B.upper * k, B.fore * k, toward));
    } else {
      // Colgando: el hombro lo hamaca y el codo se dobla hacia adelante.
      const s = a.swing ?? 0;
      const e = s + (a.bend ?? 0.25);
      const o = a.out ?? 0.15;
      const down = (angle, out) => [Math.sin(angle), -Math.cos(angle) * Math.cos(out), side * Math.sin(out)];
      const u = down(s, o);
      const v = down(e, o * 0.35);
      const mid = [0.1 + u[0] * B.upper, B.chest + u[1] * B.upper, side * w + u[2] * B.upper];
      elbow = at(chest, ...mid);
      wrist = at(chest, mid[0] + v[0] * B.fore, mid[1] + v[1] * B.fore, mid[2] + v[2] * B.fore);
    }
    return { side, top, elbow, wrist, frame: boneFrame(wrist, add(wrist, sub(wrist, elbow)), chest.x, k) };
  });

  // La espalda se dobla de a poco entre la cadera y el pecho.
  const { o: so, x: sx, y: sy, z: sz } = spine;
  const warp = (fn) => (x, y, z) => {
    const t = smooth(1.5, 8, y);
    if (t <= 0) return fn(x, y, z);
    const px = x - so[0];
    const py = y - so[1];
    const pz = z - so[2];
    return fn(lerp(x, px * sx[0] + py * sx[1] + pz * sx[2], t), lerp(y, px * sy[0] + py * sy[1] + pz * sy[2] + B.waist, t), lerp(z, px * sz[0] + py * sz[1] + pz * sz[2], t));
  };
  /** Un marco en el eje del cuerpo, a esa altura (desde la cadera). */
  const slice = (y) => {
    const t = smooth(1.5, 8, y);
    return { o: mix3(at(pelvis, 0, y, 0), at(chest, 0, y, 0), t), x: unit(mix3(pelvis.x, chest.x, t)), y: unit(mix3(pelvis.y, chest.y, t)), z: unit(mix3(pelvis.z, chest.z, t)), s: k };
  };
  return { B, k, ground: G, pelvis, chest, base, head: headFrame, legs: legsOut, arms, warp, slice };
}

// ---------------------------------------------------------------------------
// Partes del cuerpo
// ---------------------------------------------------------------------------

/** Pliegues de la tela: apretados cerca de donde se dobla (`at`) y apenas insinuados en el resto. */
const folds = (at, k = 1) => (x, y, z) => k * (0.17 * Math.sin(y * 3.1 + x * 0.9) * Math.exp(-(((y - at) / 1.7) ** 2)) + 0.16 * noise3(x * 0.22, y * 0.62, z * 0.22, 8));

/** Una mano: la palma, los dedos marcados y el pulgar. `grip` la cierra alrededor de algo. */
export function mano(arm, look, { grip = false } = {}) {
  const { frame: F, side } = arm;
  const color = look.gloves ?? look.skin;
  const opts = { color, warm: look.gloves ? 0 : 1, g: `mano${side}`, k: 0.9, skin: 0.6 };
  const fingers = (x, y, z) => -0.17 * smooth(0.6, 1, Math.cos((grip ? y : z) * 3.9 + 0.6)) * smooth(0.1, 1.1, grip ? x : y - 1.2);
  return [
    ball(F, grip ? [0.35, 1.5, 0] : [0.15, 1.75, 0], grip ? [2.05, 1.95, 1.85] : [1.85, 2.25, 1.6], { ...opts, bump: fingers }),
    roll(F, [0.9, 0.9, side * 0.3], grip ? [2.1, 1.9, side * 1.1] : [2.05, 2.1, side * 0.35], 0.85, 0.62, opts),
  ];
}

/** Un brazo con su manga (`corta`, `larga` o `nada`). */
function brazo(arm, look, girth, k) {
  const { top, elbow, wrist, side } = arm;
  const { sleeve = 'larga', color, sleevePaint } = look.top;
  const paint = sleevePaint ?? look.top.paint;
  const cloth = look.top.sleeveColor ?? color;
  const skin = { color: look.skin, warm: 1, g: `brazo${side}`, k: 1, skin: 0.6 };
  const r = [2.25 * girth, 1.95 * girth, 1.62 * girth];
  const F = boneFrame(top, elbow, [1, 0, 0], k);
  const G = boneFrame(elbow, wrist, [1, 0, 0], k);
  const l1 = len(sub(elbow, top)) / k;
  const l2 = len(sub(wrist, elbow)) / k;
  const wear = { color: paint && (sleevePaint || !look.top.sleeveColor) ? (x, y, z) => paint(x, y + side * 3, z) : cloth, g: `manga${side}`, k: 1.2 };
  const cuff = look.top.cuff ?? darker(cloth, 0.18);
  if (sleeve === 'larga') {
    return [
      roll(F, [0, 0, 0], [0, l1, 0], r[0] + 0.2, r[1] + 0.2, { ...wear, bump: folds(l1) }),
      roll(G, [0, 0, 0], [0, l2 - 0.5, 0], r[1] + 0.2, r[2] + 0.28, { ...wear, bump: folds(0) }),
      ring(G, [0, l2 - 0.25, 0], r[2] + 0.02, 0.5, { color: cuff, skin: 0.5 }),
    ];
  }
  const bare = [roll(F, [0, l1 * 0.3, 0], [0, l1, 0], r[1], r[1] - 0.15, skin), roll(G, [0, 0, 0], [0, l2, 0], r[1] - 0.15, r[2] - 0.2, skin)];
  if (sleeve === 'nada') return [roll(F, [0, 0, 0], [0, l1, 0], r[0] - 0.15, r[1] - 0.05, skin), bare[1]];
  const end = l1 * (look.top.sleeveLong ?? 0.66);
  return [...bare, roll(F, [0, 0, 0], [0, end, 0], r[0] + 0.3, r[1] + 0.65, { ...wear, cut: (x, y) => end + 0.15 - y, bump: folds(end, 0.6) }), ring(F, [0, end - 0.3, 0], r[1] + 0.38, 0.4, { color: cuff, skin: 0.4 })];
}

const MUD = '#6f4322';
/** Lo que queda en un zapato después de pisar un sorete: grumos en el borde y, si está `stuck`, el pegote en la suela. */
function barro(F, base, long, g, { mud, stuck }) {
  const opts = { color: MUD, g, k: 0.9, shine: 0.42, skin: 1.2 };
  const out = [];
  if (mud) for (const [x, z, r] of [[long + 1.9, 0.7, 0.85], [long + 0.2, 2.2, 0.95], [1.2, 2.25, 0.8], [-1.7, 1.5, 0.95], [long + 0.9, -1.7, 0.8]]) out.push(ball(F, [x, base + 0.72, z], [r * 1.25, r * 0.8, r], opts));
  if (stuck) {
    const goo = { ...opts, g: `pegote${g}`, k: 1.1 };
    out.push(ball(F, [2.6, base - 0.1, 0.1], [3, 0.95, 1.95], goo), ball(F, [0.2, base - 0.1, -0.2], [2, 0.85, 1.6], goo), ball(F, [3.4, base - 0.95, 0.3], [1.5, 1, 1.15], goo));
  }
  return out;
}

/** Zapatos: la capellada, la suela y sus detalles. `mud` los embarra. */
function zapato(leg, look, dirt = {}) {
  const { foot: F, side } = leg;
  const { kind = 'zapatilla', color, sole = '#efe9dc', accent = null, toe = null } = look.shoes;
  const base = -BONES.ankle;
  const g = `zapato${side}`;
  const long = kind === 'pantufla' ? 3.4 : 3.9;
  const thick = { zapato: 0.5, pantufla: 0.45, sandalia: 0.45 }[kind] ?? 0.72;
  const plate = (y0, half, grow) => (x, y, z) => {
    const t = Math.min(long, Math.max(-1.6, x));
    const w = lerp(1.95, 2.3, smooth(-1.6, long, t)) + grow;
    const e = Math.hypot(x - t, z) - w + 0.3;
    const v = Math.abs(y - y0) - half + 0.3;
    return Math.hypot(Math.max(e, 0), Math.max(v, 0)) + Math.min(Math.max(e, v), 0) - 0.3;
  };
  // Embarrado: marrón de la mitad para abajo, con el borde irregular.
  const line = (x, z) => base + 2.5 + 0.55 * Math.sin(x * 1.7 + 0.6) + 0.4 * Math.sin(z * 2.3 + x * 0.8);
  const soiled = (c) => {
    if (!dirt.mud) return c;
    const fn = typeof c === 'function' ? c : () => rgb(c);
    return (x, y, z) => (y < line(x, z) ? rgb(MUD) : fn(x, y, z));
  };
  const lumps = dirt.mud ? (x, y, z) => 0.24 * smooth(0.25, -0.25, y - line(x, z)) : null;
  const upper = { color: soiled(color), g, k: 1.6, cut: (x, y) => y - base - thick * 1.2, skin: 0.8, shine: kind === 'zapato' ? 0.45 : 0.14, bump: lumps };
  const out = [piece(F, plate(base + thick, thick, 0.22), 7, { mid: [1.2, base + thick, 0], color: dirt.mud ? MUD : sole, skin: 0.6 }), barro(F, base, long, g, dirt)];
  if (kind === 'sandalia') {
    // El pie (o la media) y dos tiras.
    const sock = { color: look.socks?.color ?? look.skin, warm: look.socks ? 0 : 1, g, k: 1.6, skin: 0.7 };
    out.push(ball(F, [long - 0.9, base + 1.4, 0], [2.7, 1.55, 2], sock), ball(F, [0.4, base + 1.9, 0], [2.6, 2.1, 1.85], sock));
    for (const x of [2.5, 0.4]) out.push(ring(joint(F, [x, base + 1.35, 0], { lean: Math.PI / 2 }), [0, 0, 0], [x > 1 ? 1.75 : 2.15, 2.1], 0.42, { color, skin: 0.4 }));
    return out;
  }
  out.push(ball(F, [long - 0.6, base + 1.5, 0], [3.1, 1.95, 2.35], toe ? { ...upper, color: soiled((x) => (x > long + 0.4 ? rgb(toe) : rgb(color))) } : upper));
  out.push(ball(F, [0.9, base + 1.9, 0], [3.3, 2.2, 2.15], upper));
  if (kind !== 'pantufla') out.push(ball(F, [-0.7, base + 2.3, 0], [2.15, 2.3, 2.05], upper));
  if (kind === 'zapatilla') {
    // Cordones y el cuello de la zapatilla.
    for (let i = 0; i < 3; i++) out.push(roll(F, [1.5 + i * 1.05, base + 3.62 - i * 0.36, -0.95], [1.5 + i * 1.05, base + 3.62 - i * 0.36, 0.95], 0.26, 0.26, { color: accent ?? sole, skin: 0.2 }));
    out.push(ring(F, [-0.5, base + 3.75, 0], [1.85, 1.75], 0.5, { color: accent ?? darker(color, 0.15), skin: 0.5 }));
  }
  if (kind === 'pantufla') out.push(ball(F, [2.4, base + 3.2, 0], 1.05, { color: accent ?? '#ffffff', bump: (x, y, z) => 0.18 * Math.sin(x * 4.4) * Math.sin(z * 4.4) }));
  return out;
}

/** Piernas: pantalón largo, corto o desnudas (con medias). */
function pierna(leg, look, girth, k) {
  const { top, knee, ankle, side } = leg;
  const { kind = 'largo', color = '#3a4a7a' } = look.bottom ?? { kind: 'nada' };
  const F = boneFrame(top, knee, [1, 0, 0], k);
  const G = boneFrame(knee, ankle, [1, 0, 0], k);
  const l1 = len(sub(knee, top)) / k;
  const l2 = len(sub(ankle, knee)) / k;
  // La pierna del otro lado va un poquito más oscura: se distinguen al cruzarse.
  const tone = side > 0 ? color : darker(color, 0.12);
  const cloth = { color: tone, g: `pantalon${side}`, k: 1.5 };
  const skin = { color: look.skin, warm: 1, g: `pierna${side}`, k: 1, skin: 0.6 };
  if (kind === 'largo') {
    return [
      roll(F, [0, 0.4, 0], [0, l1, 0], 3.05 * girth, 2.5 * girth, { ...cloth, bump: folds(l1) }),
      roll(G, [0, 0, 0], [0, l2 - 0.5, 0], 2.5 * girth, 2.3 * girth, { ...cloth, bump: folds(l2 - 1.2, 0.9), cut: (x, y) => l2 - 0.65 - y }),
      ring(G, [0, l2 - 1, 0], 2.05 * girth, 0.52, { color: darker(tone, 0.14), skin: 0.5 }),
    ];
  }
  if (kind === 'calza') {
    // Ajustada, hasta la mitad de la pantorrilla, con una franja al costado.
    const end = l2 * (look.bottom.long ?? 0.5);
    const { stripe } = look.bottom;
    const tight = { ...cloth, color: stripe ? (x, y, z) => (z * side > 1.2 && Math.abs(x + 0.2) < 0.62 ? rgb(stripe) : rgb(tone)) : tone };
    return [
      roll(G, [0, end - 1, 0], [0, l2, 0], 1.9 * girth, 1.5 * girth, skin),
      roll(F, [0, 0.4, 0], [0, l1, 0], 2.75 * girth, 2.2 * girth, { ...tight, bump: folds(l1, 0.5) }),
      roll(G, [0, 0, 0], [0, end + 1, 0], 2.2 * girth, 1.98 * girth, { ...tight, bump: folds(0, 0.5), cut: (x, y) => end - y }),
      ring(G, [0, end - 0.2, 0], 1.8 * girth, 0.36, { color: stripe ?? darker(tone, 0.14), skin: 0.4 }),
      look.socks ? roll(G, [0, l2 - (look.socks.tall ?? 2.8), 0], [0, l2, 0], 1.8 * girth, 1.62 * girth, { color: look.socks.color, bump: (x, y) => 0.09 * Math.sin(y * 7) }) : null,
    ];
  }
  const tall = look.socks?.tall ?? 2.8;
  const bare = [
    roll(F, [0, 1, 0], [0, l1, 0], 2.5 * girth, 2.05 * girth, skin),
    roll(G, [0, 0, 0], [0, l2, 0], 2.05 * girth, 1.5 * girth, skin),
    look.socks ? roll(G, [0, l2 - tall, 0], [0, l2, 0], 1.8 * girth, 1.62 * girth, { color: look.socks.color, bump: (x, y) => 0.09 * Math.sin(y * 7) }) : null,
  ];
  if (kind === 'corto') {
    const end = l1 * (look.bottom.long ?? 0.78);
    return [...bare, roll(F, [0, 0.4, 0], [0, end + 1, 0], 3.1 * girth, 3 * girth, { ...cloth, bump: folds(end, 0.5), cut: (x, y) => end - y }), ring(F, [0, end - 0.3, 0], 2.66 * girth, 0.45, { color: darker(tone, 0.14), skin: 0.5 })];
  }
  return bare;
}

/** El tronco con la ropa de arriba (y la pollera, si es un vestido). */
function tronco(S, look, pose) {
  const { belly = 0, bust = 0, wide = 1 } = look.body ?? {};
  const t = look.top;
  const w = wide;
  const s = pose.stride ?? 0;
  const dress = t.kind === 'vestido';
  const hem = -(t.long ?? (dress ? 10.5 : 0.8));
  const rings = [
    ...(dress
      ? [[hem, (5.5 + s * 1.5) * w, 6 * w, 0.3], [hem * 0.5, (5 + s * 0.8) * w, 5.6 * w, 0.2], [0.4, 4.5 * w + belly * 0.9, 5.1 * w + belly * 0.4, belly * 0.4]]
      : [[hem, 3.95 * w + belly * 0.8, 4.75 * w + belly * 0.4, belly * 0.4]]),
    [3, 3.9 * w + belly * 1.2, 4.65 * w + belly * 0.5, belly * 0.7],
    [5.8, 3.7 * w + belly * 0.9, 4.4 * w + belly * 0.4, belly * 0.6],
    [9.4, 3.95 * w + bust * 0.35, 4.85 * w, 0.1 + bust * 0.45],
    [12.3, 3.4 * w, 4.8 * w, 0],
    [14.3, 2 * w, 2.8 * w, 0.1],
  ];
  const at0 = profile(rings);
  /** Un punto apoyado sobre la ropa: a esa altura y ese costado, con el marco para poner algo ahí. */
  S.over = (y, z = 0, lift = 0) => {
    const [rx, rz, shift] = at0(y);
    const q = Math.sqrt(Math.max(0.04, 1 - (z / rz) ** 2));
    // Hacia dónde mira la superficie en ese punto.
    const yaw = Math.atan2(z / (rz * rz), q / rx);
    return joint(S.slice(y), [shift + rx * q + lift * Math.cos(yaw), 0, z + lift * Math.sin(yaw)], { yaw });
  };
  S.wide = at0;
  const ruffle = (x, y, z) => (dress ? 0.36 * Math.cos(Math.atan2(z, x) * 8 + s) * smooth(-1, hem, y) : 0) + 0.2 * noise3(x * 0.3, y * 0.5, z * 0.3, 4);
  const [bx, bz, bs] = at0(hem + 0.3);
  // La tela cae sobre las piernas en vez de que la atraviesen: se modela también lo que hay
  // arriba de cada muslo (y de la pantorrilla, en un vestido), hasta el ruedo.
  const trim = t.trim ?? darker(t.color, 0.16);
  const over = (a, b, r0, r1) => {
    const F = boneFrame(a, b, [1, 0, 0], S.k);
    const l = len(sub(b, a)) / S.k;
    // El plano del ruedo, visto desde la pierna.
    const n = [dot(S.pelvis.y, F.x), dot(S.pelvis.y, F.y), dot(S.pelvis.y, F.z)];
    const h0 = into(S.pelvis, a)[1] - hem;
    const above = (x, y, z) => h0 + n[0] * x + n[1] * y + n[2] * z;
    const paint = t.paint ? (x, y, z) => t.paint(...into(S.pelvis, at(F, x, y, z))) : null;
    return roll(F, [0, 0, 0], [0, l, 0], r0, r1, { color: (x, y, z) => (above(x, y, z) < 0.8 ? rgb(trim) : paint ? paint(x, y, z) : rgb(t.color)), g: 'ropa', k: dress ? 2.6 : 1.4, cut: dress ? (x, y, z) => above(x, y, z) : (x, y, z) => Math.min(above(x, y, z), 3.4 - y), bump: (x, y, z) => 0.14 * noise3(x * 0.3, y * 0.5, z * 0.3, 4) });
  };
  const thigh = (look.bottom?.kind ?? 'largo') === 'nada' ? 2.5 : 3.05;
  const drape = S.legs.flatMap((l) => [over(l.top, l.knee, thigh * (look.body?.girth ?? 1) + 0.35, (dress ? 2.9 : 2.75) * (look.body?.girth ?? 1) + 0.35), dress ? over(l.knee, l.ankle, 3.2, 2.9) : null]);
  return [
    lathe(S.pelvis, rings, 0.7, { color: t.paint ?? t.color, bump: ruffle, warp: S.warp, g: 'ropa', k: dress ? 2.6 : 1.4 }),
    drape,
    ring(S.pelvis, [bs, hem + 0.35, 0], [bx - 0.1, bz - 0.1], 0.5, { color: trim, skin: 0.5, bump: dress ? ruffle : null }),
    // La cadera, con el color del pantalón.
    look.bottom ? lathe(S.pelvis, [[-3.4, 3 * w, 4 * w], [-0.5, 3.5 * w, 4.45 * w], [2, 3.4 * w, 4.3 * w]], 1.4, { color: look.bottom.color, skin: 0.8 }) : null,
    // El cuello.
    roll(S.chest, [0.1, 12.6, 0], [0.5, 16.2, 0], 2.15, 2, { color: look.skin, warm: 1, skin: 0.5 }),
    look.details ? look.details(S) : null,
  ];
}

/** Detalles de la ropa. La altura se mide desde la cadera: 0 la cintura del pantalón, 9 el pecho, 14 el cuello. */
export const ROPA = {
  /** Una tira que sigue el pecho entre dos alturas (`z`, a qué costado). */
  tira: (S, y0, y1, z = 0, r = 0.42, opts = {}) => {
    const n = 7;
    const spots = Array.from({ length: n + 1 }, (_, i) => S.over(lerp(y0, y1, i / n), z, 0.02).o);
    return spots.slice(1).map((p, i) => roll({ ...FLOOR }, spots[i], p, r * S.k, r * S.k, { g: opts.g ?? `tira${z}`, k: 0.2, skin: 0.3, ...opts }));
  },
  cierre: (S, color = '#ece7db', y0 = 0, y1 = 13) => [ROPA.tira(S, y0, y1, 0, 0.36, { color }), ball(S.over(y1 - 0.9, 0, 0.5), [0, 0, 0], [0.4, 0.85, 0.5], { color, shine: 0.6, skin: 0.2 })],
  botones: (S, color = '#f4ead6', n = 4, y0 = 1.4, y1 = 11.6, z = 0) => Array.from({ length: n }, (_, i) => ball(S.over(lerp(y1, y0, i / Math.max(1, n - 1)), z, 0.12), [0, 0, 0], [0.4, 0.66, 0.66], { color, skin: 0.2, shine: 0.4 })),
  cuello: (S, color) => [
    ring(joint(S.chest, [0.35, 14, 0], { lean: 0.22 }), [0, 0, 0], [2.7, 2.9], 0.85, { color, skin: 0.7 }),
    ...[1, -1].map((s) => {
      const a = S.over(13.2, s * 1.2, 0.35).o;
      const b = S.over(11.3, s * 2.3, 0.3).o;
      return roll({ ...FLOOR }, a, b, 0.85 * S.k, 0.5 * S.k, { color, skin: 0.6 });
    }),
  ],
  bolsillo: (S, y, z, color, [hy, hz] = [1.5, 1.45]) => {
    const F = S.over(y, z, -0.05);
    return [block(F, [0, 0, 0], [0.42, hy, hz], 0.35, { color, skin: 0.6 }), block(F, [0.16, hy * 0.72, 0], [0.42, 0.42, hz + 0.08], 0.3, { color: darker(color, 0.12), skin: 0.5 })];
  },
  cinto: (S, y = 1, color = '#3a2a22', buckle = '#d9b04a') => {
    const [rx, rz, shift] = S.wide(y);
    return [ring(S.slice(y), [shift, 0, 0], [rx, rz], 0.62, { color, skin: 0.4 }), block(S.over(y, 0, 0.4), [0, 0, 0], [0.4, 0.85, 1.05], 0.3, { color: buckle, shine: 0.6, skin: 0.2 })];
  },
  corbata: (S, color) => {
    const spots = [[12.8, 0.45, 0.6], [9.4, 0.35, 0.85], [5.6, 0.35, 1.15], [4.6, 0.35, 0.5]].map(([y, lift, r]) => [S.over(y, 0, lift).o, r * S.k]);
    return [ball(S.over(13.1, 0, 0.45), [0, 0, 0], [0.75, 0.8, 0.9], { color }), ...spots.slice(1).map(([p, r], i) => roll({ ...FLOOR }, spots[i][0], p, spots[i][1], r, { color, g: 'corbata', k: 0.5 }))];
  },
};

/**
 * El muñeco entero en una pose. `cosas(S)` agrega lo que lleva (una escoba, un changuito) con
 * las articulaciones ya ubicadas. `mud`: qué zapatos están embarrados (el de este lado, el del otro).
 */
export function muneco(look, pose, cosas = null, { mud = [] } = {}) {
  const k = look.k ?? 1;
  const S = armar(pose, { k, big: look.big ?? 1, wideHip: look.body?.hips ?? 1, shoulders: look.body?.shoulders ?? 1 });
  const girth = look.body?.girth ?? 1;
  S.look = look;
  S.pose = pose;
  const grips = pose.grips ?? [];
  return [
    cabeza(S.head, look, pose.face ?? {}, { sway: pose.sway ?? 0 }),
    tronco(S, look, pose),
    S.legs.map((l, i) => [pierna(l, look, girth, k), zapato(l, look, { mud: mud[i], stuck: i === 0 && pose.stuck })]),
    S.arms.map((a, i) => [brazo(a, look, girth, k), mano(a, look, { grip: grips[i] })]),
    look.wears ? look.wears(S) : null,
    cosas ? cosas(S) : null,
  ];
}

export { add, at, ball, block, boneFrame, darker, drum, FLOOR, into, joint, lathe, len, lighter, mix3, mixColor, noise3, piece, rgb, ring, roll, sub, unit };
