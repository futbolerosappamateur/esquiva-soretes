// La cabeza de los vecinos: cráneo, cara, pelo y sombreros. Todo se piensa en las medidas de
// la cabeza: el centro en (0, 0, 0), la cara mirando hacia adelante (x) y las orejas a los
// costados (z).
import { clamp, hash, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { ball, block, drum, joint, lathe, noise3, piece, ring, roll, unit } from '../plastilina/escultura.mjs';
import { darker, lighter, rgb } from '../fachadas/piezas.mjs';

const ell = (x, y, z, [cx, cy, cz], [rx, ry, rz]) => {
  const ax = (x - cx) / rx;
  const ay = (y - cy) / ry;
  const az = (z - cz) / rz;
  const k = Math.hypot(ax, ay, az);
  return k < 1e-3 ? -Math.min(rx, ry, rz) : (k * (k - 1)) / Math.hypot(ax / rx, ay / ry, az / rz);
};
const melt = (a, b, k) => {
  const t = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - t * t * k * 0.25;
};

/** Forma de la cara: `jaw` ensancha los cachetes, `chin` alarga la pera y `slim` afina todo. */
const skullOf = ({ jaw = 1, chin = 0, slim = 1 } = {}) => (x, y, z) => {
  const top = ell(x, y, z, [-0.2, 0.9, 0], [6.9, 6.8, 6.5 * slim]);
  const low = ell(x, y, z, [1.3, -3 - chin * 0.4, 0], [5.3, 4.5 + chin * 0.5, 5.3 * slim * jaw]);
  return melt(top, low, 2.6);
};

/** Dónde está la superficie de la cara a esa altura y ese costado (mirando de frente). */
function surface(skull, y, z) {
  let a = 0;
  let b = 10;
  for (let i = 0; i < 24; i++) {
    const m = (a + b) / 2;
    if (skull(m, y, z) < 0) a = m;
    else b = m;
  }
  return a;
}

/** Una línea modelada sobre la cara: pasa por los puntos (costado, alto). */
function crease(H, skull, points, r, opts, lift = 0) {
  const spots = points.map(([z, y]) => [surface(skull, y, z) + lift, y, z]);
  return spots.slice(1).map((p, i) => roll(H, spots[i], p, r, r, { skin: 0.2, shine: 0.1, ...opts }));
}

const curve = (z0, z1, fn, n = 7) => Array.from({ length: n }, (_, i) => {
  const z = lerp(z0, z1, i / (n - 1));
  return [z, fn(z)];
});

/** Los ojos: el blanco, la pupila con su brillito y, si hace falta, el párpado. */
function eyes(H, skull, look, face) {
  const { size: usual = 1, gap = 2.65, y: ey = 0.7 } = look.eyes ?? {};
  // `wide`: bien abiertos, del susto.
  const size = usual * (face.wide ?? 1);
  const [gz, gy] = face.gaze ?? [0, 0];
  const out = [];
  for (const side of [1, -1]) {
    const z = side * gap;
    const x = surface(skull, ey, z) - 0.95;
    const r = [1.75, 2.45 * size, 1.95 * size];
    const lid = { color: look.skin, warm: 1, skin: 0.3, g: `parpado${side}` };
    if (face.eyes === 'cerrados' || face.eyes === 'contentos') {
      // Cerrados: una rayita (hacia arriba cuando se ríe).
      const c = face.eyes === 'contentos' ? -1 : 1;
      out.push(crease(H, skull, curve(z - 1.5, z + 1.5, (q) => ey - 0.2 * c + c * 0.42 * ((q - z) ** 2) - (c < 0 ? 0.1 : 0.4), 6), 0.34, { color: '#3a2320', g: `raya${side}` }, 0.05));
      continue;
    }
    if (face.eyes === 'apretados') {
      // Cerrados con fuerza: > <
      out.push(crease(H, skull, [[z + side * 1.5, ey + 1.25], [z - side * 1.05, ey], [z + side * 1.5, ey - 1.25]], 0.36, { color: '#3a2320', g: `raya${side}`, k: 0.3 }, 0.05));
      continue;
    }
    const pupil = (px, py, pz) => {
      const a = (py - ey) / r[1] - (0.02 + gy * 0.34);
      // Las pupilas se juntan apenas: mira hacia adelante.
      const b = (pz - z) / r[2] + side * 0.16 - gz * 0.34;
      const d = Math.hypot(a / 0.52, b / 0.52);
      if (face.eyes === 'mareados') {
        // Un caracol: todo le da vueltas.
        const v = (py - ey) / r[1];
        const w = (pz - z) / r[2] + side * 0.1;
        const turn = Math.atan2(v, w * side) / (Math.PI * 2) + Math.hypot(v, w) * 2.1;
        return mixColor([0.97, 0.96, 0.93], [0.22, 0.16, 0.2], smooth(0.12, 0.2, 0.5 - Math.abs((((turn % 1) + 1) % 1) - 0.5)) * smooth(0.92, 0.84, Math.hypot(v, w)));
      }
      if (Math.hypot((a - 0.17) / 0.17, (b - 0.15) / 0.17) < 1) return [1, 1, 1];
      return mixColor([0.1, 0.08, 0.1], [0.97, 0.96, 0.93], smooth(0.93, 1.07, d));
    };
    out.push(ball(H, [x, ey, z], r, { color: (px, py, pz) => pupil(px, py, pz), skin: 0, shine: 0.75 }));
    // Reborde alrededor del ojo, como apoyado en un hueco.
    out.push(ball(H, [x - 0.5, ey, z], [1.75, 2.62 * size, 2.12 * size], { color: darker(look.skin, 0.14), warm: 1, skin: 0.2 }));
    const droop = face.lids ?? look.lids ?? 0;
    if (droop > 0) {
      const edge = ey + r[1] * (1 - 2 * droop);
      out.push(ball(H, [x + 0.12, ey, z], [r[0] + 0.12, r[1] + 0.22, r[2] + 0.22], { ...lid, color: darker(look.skin, 0.07), cut: (px, py) => py - edge }));
    }
    if (look.lashes) {
      // Una línea sobre el párpado, de adentro hacia afuera, que termina levantada.
      const top = ey + r[1] * (1 - 2 * droop) + 0.15;
      const spots = [1.9, 1.5, 1.1, 0.7, 0.36].map((a) => [x + 0.62, Math.min(top, ey + Math.sin(a) * r[1] * 1.04), z + side * Math.cos(a) * r[2] * 1.06]);
      spots.push([x + 0.3, spots[4][1] + 0.35, z + side * (r[2] * 1.06 + 0.75)]);
      spots.slice(1).forEach((q, i) => out.push(roll(H, spots[i], q, 0.17 + i * 0.035, 0.2 + i * 0.035 - (i === 4 ? 0.2 : 0), { color: '#2a1c1c', g: `pestana${side}`, k: 0.2, skin: 0.1 })));
    }
  }
  return out;
}

/** Cejas: dos choricitos. `tilt` positivo, enojado; negativo, preocupado. */
function brows(H, skull, look, face) {
  const { color = darker(look.hair?.color ?? '#3a2a20', 0.2), r = 0.58, y = 3.8, len = 1.7 } = look.brows ?? {};
  const tilt = (face.brows ?? 0) * 0.42;
  const up = face.browUp ?? 0;
  return [1, -1].map((side) => {
    const z = side * 2.75;
    return crease(H, skull, curve(z - len, z + len, (q) => {
      const t = (q - z) * side;
      return y + up + (tilt - 0.1) * t - 0.07 * t * t;
    }, 5), r, { color, g: `ceja${side}`, k: 0.4, skin: 0.8 }, 0.12);
  });
}

/** La boca, cerrada o abierta. */
function mouthOf(look, face) {
  const y = look.mouthY ?? -4.3;
  const kind = face.mouth ?? 'sonrisa';
  // `top`: hasta dónde llega el hueco por arriba (una risa es plana arriba y redonda abajo).
  const hole = {
    abierta: { c: [6.2, y + 0.3, 0], r: [2.6, 2.1, 2.5], top: y + 0.55 },
    grito: { c: [6.1, y - 0.5, 0], r: [2.6, 2.1, 1.9] },
    o: { c: [6.3, y - 0.2, 0], r: [2, 1.05, 0.95] },
    asco: { c: [6.2, y - 0.4, 0], r: [2.3, 1.5, 2.2], bottom: y - 0.7 },
  }[kind];
  return { kind, y, hole };
}

function mouth(H, skull, look, { kind, y, hole }) {
  const dark = { color: '#4a1f1f', g: 'boca', k: 0.3 };
  if (hole) {
    const { c, r, top = c[1] + r[1], bottom = -99 } = hole;
    const inside = (x, py) => Math.min(top - py, py - bottom);
    return [
      ball(H, [c[0] - 0.9, c[1], 0], [r[0] - 0.2, r[1] + 0.05, r[2] + 0.05], { color: '#47141c', skin: 0, shine: 0, cut: inside }),
      kind === 'asco' ? ball(H, [c[0] + 0.5, c[1] - 0.9, 0], [r[0] - 0.5, 1, 1.25], { color: '#dd6a72', skin: 0.3, shine: 0.3 }) : ball(H, [c[0] - 0.35, c[1] - r[1] * 0.62, 0], [r[0] - 0.7, r[1] * 0.5, r[2] * 0.66], { color: '#dd6a72', skin: 0.3, shine: 0.3 }),
      kind === 'o' ? null : block(H, [c[0] - 0.8, top - r[1] * 0.26, 0], [1.1, 0.36, r[2] * 0.6], 0.25, { color: '#f7f1e6', skin: 0.1, shine: 0.4 }),
    ];
  }
  if (kind === 'recta') return crease(H, skull, curve(-1.7, 1.7, () => y, 5), 0.27, dark);
  if (kind === 'triste') return crease(H, skull, curve(-1.8, 1.8, (z) => y + 0.35 - 0.24 * z * z, 7), 0.27, dark);
  if (kind === 'mueca') return crease(H, skull, curve(-1.9, 1.9, (z) => y + 0.32 * Math.sin(z * 2.6), 11), 0.27, dark);
  const w = look.smile ?? (look.lips ? 1.7 : 2.4);
  return crease(H, skull, curve(-w, w, (z) => y - 0.55 + 0.2 * z * z, 9), look.lips ? 0.19 : 0.27, dark);
}

/** Labios pintados, por debajo de la rayita de la boca. */
const lips = (H, skull, look, { y, hole }) =>
  !look.lips || hole ? null : [
    crease(H, skull, curve(-1.35, 1.35, (z) => y - 0.95 + 0.24 * z * z, 7), 0.46, { color: look.lips, g: 'labios', k: 0.4, shine: 0.5 }, -0.06),
    crease(H, skull, curve(-1.45, 1.45, (z) => y - 0.2 + 0.1 * z * z, 7), 0.4, { color: look.lips, g: 'labios', k: 0.4, shine: 0.5 }, -0.1),
  ];

/** Oreja, con su huequito. */
const ear = (H, look, side) => {
  const z = side * 6.3 * (look.face?.slim ?? 1);
  return [
    ball(H, [-0.7, -0.4, z], [1.75, 2.15, 1.15], { color: look.skin, warm: 1, skin: 0.5, bump: (x, y, zz) => -0.55 * smooth(1, 0.35, Math.hypot((x + 0.5) / 1.05, (y + 0.3) / 1.4)) * smooth(0, 0.5, (zz - z) * side) }),
    look.earring ? ball(H, [-0.5, -2.9, z + side * 0.25], 0.62, { color: look.earring, skin: 0, shine: 0.9 }) : null,
  ];
};

/** Nariz: una bolita (o una más larga). */
function nose(H, skull, look) {
  const { r = 1.45, y = -1.35, long = 0, color = mixColor(rgb(look.skin), [0.86, 0.36, 0.24], 0.42) } = look.nose ?? {};
  const x = surface(skull, y, 0);
  const opts = { color, warm: 1, skin: 0.4, shine: 0.3, g: 'nariz', k: 1.2 };
  return [ball(H, [x + r * 0.55 + long * 0.5, y, 0], [r * (1.02 + long * 0.3), r * 0.95, r], opts), long ? ball(H, [x + 0.1, y + 1.3, 0], [0.9, 1.7, 0.85], opts) : null];
}

function facialHair(H, skull, look) {
  const out = [];
  if (look.mustache) {
    const { color = look.hair.color, w = 3.1, r = 0.95, droop = 0.9 } = look.mustache;
    for (const side of [1, -1]) {
      const pts = [[0.35, -2.95], [w * 0.5, -3.05 - droop * 0.2], [w, -3.1 - droop]].map(([z, y]) => [side * z, y]);
      const spots = pts.map(([z, y]) => [surface(skull, y, z) + 0.25, y, z]);
      out.push(roll(H, spots[0], spots[1], r, r * 0.98, { color, g: 'bigote', k: 0.7, bump: (x, y, z) => 0.13 * Math.sin(z * 6 + y * 2) }));
      out.push(roll(H, spots[1], spots[2], r * 0.98, r * 0.45, { color, g: 'bigote', k: 0.7, bump: (x, y, z) => 0.13 * Math.sin(z * 6 + y * 2) }));
    }
  }
  if (look.beard) {
    const { color = look.hair.color, long = 0 } = look.beard;
    out.push(
      piece(H, (x, y, z) => skull(x * 0.94, (y + 0.4) * (0.95 - long * 0.05), z * 0.95) - 0.25, 9, {
        color,
        // La barba baja desde las patillas y deja libre la boca.
        cut: (x, y, z) => -Math.max(y + 1.9 + 0.12 * z * z * smooth(3, 0, x), -Math.hypot((y + 4.2) / 1.35, z / 2.5) + 1),
        bump: (x, y, z) => 0.2 * noise3(x * 1.1, y * 1.1, z * 1.1, 5),
      }),
    );
  }
  return out;
}

// ---------------------------------------------------------------------------
// Pelo
// ---------------------------------------------------------------------------

/** Peinado con el peine: rayitas que bajan desde la coronilla. */
const combed = (depth, n, [cx, cz] = [-1.5, 0]) => (x, y, z) => depth * Math.sin(Math.atan2(z - cz, x - cx) * n + 0.5 * noise3(x * 0.6, y * 0.6, z * 0.6, 3));

/**
 * Cáscara de pelo: el cráneo un poco más grande, sin la parte de la cara (`front` es el
 * nacimiento del pelo y `side`, dónde empiezan las patillas) ni lo de abajo (`low` a los
 * costados y `nape` en la nuca). `bald`: desde qué altura no queda pelo.
 */
function shell(H, look, { thick = 0.75, front = 5, low = -0.8, side = 1.1, nape = -4.6, strands = 0.16, n = 26, bald = null } = {}) {
  const slim = look.face?.slim ?? 1;
  return piece(H, (x, y, z) => ell(x, y, z, [-0.45, 0.95, 0], [6.95 + thick, 6.85 + thick, 6.5 * slim + thick]), 9, {
    color: look.hair.color,
    cut: (x, y, z) => {
      const face = Math.max(side - x, y - front + 0.05 * z * z);
      const below = y - lerp(low, nape, smooth(0.5, -3.5, x));
      const top = bald === null ? 9 : bald + 0.25 * x - y;
      return Math.min(face, below, top);
    },
    bump: combed(strands, n),
    skin: 0.8,
    g: 'pelo',
    k: 0.8,
  });
}

/** Rulos: bolitas repartidas por donde hay pelo. */
function curls(H, look, { r = 1.75, count = 90, front = 5, nape = -4.8, side = 1.1, thick = 0.5, seed = 3 } = {}) {
  const { color } = look.hair;
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const y = 1 - 2 * t;
    const a = i * 2.39996;
    const s = Math.sqrt(1 - y * y);
    const p = [s * Math.cos(a), y, s * Math.sin(a)];
    const at = [p[0] * (6.6 + thick) - 0.4, p[1] * (6.6 + thick) + 1, p[2] * (6.3 + thick)];
    const line = front - 0.06 * at[2] * at[2];
    if (at[0] > side && at[1] < line) continue;
    if (at[1] < lerp(-1.6, nape, smooth(0.5, -3, at[0]))) continue;
    const j = hash(i, 4, seed);
    out.push(ball(H, at, r * lerp(0.85, 1.15, j), { color: mixColor(rgb(color), lighter(color, 0.25), hash(i, 9, seed) * 0.6), g: 'pelo', k: 0.35, skin: 0.7, bump: (x, y, z) => 0.12 * Math.sin((x - at[0]) * 4 + (y - at[1]) * 3 + j * 6) }));
  }
  return out;
}

const HAIR = {
  corto: (H, look) => [shell(H, look, look.hair)],
  rulos: (H, look) => curls(H, look, look.hair),
  /** Pelado arriba, con pelo a los costados y atrás. */
  pelado: (H, look) => [shell(H, look, { thick: 0.75, front: 99, low: -2.8, side: 0.7, nape: -4.6, strands: 0.18, bald: 2.8, ...look.hair })],
  /** Rodete arriba, de señora. */
  rodete: (H, look) => [
    shell(H, look, { thick: 0.7, front: 5.1, low: -0.8, nape: -4.4, strands: 0.2, n: 22, ...look.hair }),
    ball(H, [-3.4, 8.3, 0], [2.9, 2.5, 2.9], { color: look.hair.color, bump: (x, y, z) => 0.2 * Math.sin(Math.hypot(x + 3.4, z) * 4.2 + Math.atan2(z, x + 3.4) * 1.5) }),
    ring(H, [-3, 6.6, 0], 2.1, 0.55, { color: look.hair.tie ?? darker(look.hair.color, 0.3) }),
  ],
  /** Melena hasta los hombros. */
  melena: (H, look) => [
    shell(H, look, { thick: 0.9, front: 4.9, low: -3.4, side: 0.9, nape: -6, strands: 0.18, n: 24, ...look.hair }),
    ...[1, -1].map((s) => roll(H, [-2.4, -0.5, s * 6.1], [-2.7, -6.6, s * 5.3], 2.4, 1.9, { color: look.hair.color, g: 'pelo', k: 1.8, bump: (x, y, z) => 0.16 * Math.sin(x * 3.4 + z * 2) })),
    ball(H, [-4.4, -3.6, 0], [3.4, 5, 5.6], { color: look.hair.color, g: 'pelo', k: 1.8, bump: (x, y, z) => 0.16 * Math.sin(z * 3.2) }),
  ],
  /** Colita de caballo; `sway` la hamaca al caminar. */
  colita: (H, look, sway = 0) => {
    const c = look.hair.color;
    const wave = (x, y, z) => 0.17 * Math.sin(z * 3.6 + x * 1.4 + y * 0.4);
    // Nace alta, atrás, y cae hacia el lado de quien mira para que se vea.
    const a = [-6.3, 5.4, 0.8];
    const b = [-10.6 - sway * 0.6, 5.8 + sway * 0.7, 2];
    const m = [-13 - sway * 1.2, 1.6 + sway * 0.4, 2.8];
    const d = [-13.2 - sway * 2.4, -4.2 + Math.abs(sway) * 0.8, 2.6];
    return [
      shell(H, look, { thick: 0.72, front: 5.3, low: -1, nape: -4.4, strands: 0.17, n: 24, ...look.hair }),
      ring(joint(H, [-7.3, 5.5, 0.9], { lean: -1.5, yaw: -0.25 }), [0, 0, 0], 1.5, 0.66, { color: look.hair.tie ?? '#ffd23f' }),
      roll(H, a, b, 1.5, 2.5, { color: c, g: 'cola', k: 1.8, bump: wave }),
      roll(H, b, m, 2.5, 2.5, { color: c, g: 'cola', k: 1.8, bump: wave }),
      roll(H, m, d, 2.5, 0.7, { color: c, g: 'cola', k: 1.8, bump: wave }),
    ];
  },
  /** Ruleros: rollitos de colores sobre la cabeza peinada, de señora que recién se levanta. */
  ruleros: (H, look) => {
    const { rollers = ['#f08fb0', '#8fd0e8', '#f3d36a'] } = look.hair;
    const out = [shell(H, look, { thick: 0.6, front: 5.3, low: -0.8, nape: -4.4, strands: 0.2, n: 20, ...look.hair })];
    let n = 0;
    // Tres filas, de la frente a la nuca, y uno a cada costado.
    for (const [a, zs] of [[0.98, [-3.3, 0, 3.3]], [1.62, [-3.5, 0, 3.5]], [2.3, [-3.2, 0, 3.2]], [2.95, [-2, 2]]]) {
      for (const z of zs) {
        const R = 8.1 * Math.sqrt(1 - (z / 9.6) ** 2);
        const c = [-0.45 + Math.cos(a) * R, 0.95 + Math.sin(a) * R, z];
        // Cada rulero va acostado, a lo ancho de la cabeza.
        const F = joint(H, c, { roll: Math.PI / 2 + z * 0.045 });
        const color = rollers[n++ % rollers.length];
        out.push(drum(F, [0, 0, 0], 1.55, 1.5, 0.3, { color: look.hair.color, bump: (x, y, zz) => 0.12 * Math.sin(Math.atan2(zz, x) * 9) }));
        for (const y of [-1.35, 1.35]) out.push(ring(F, [0, y, 0], 1.32, 0.42, { color, skin: 0.4 }));
      }
    }
    return out;
  },
  nada: () => [],
};

// ---------------------------------------------------------------------------
// Sombreros y anteojos
// ---------------------------------------------------------------------------

const visor = (F, R, color, { y = 0, long = 4.6, drop = 0.35, thick = 0.42, x = 0 } = {}) =>
  // La visera sigue el redondo de la gorra y baja apenas hacia la punta.
  piece(F, (px, py, pz) => {
    const qx = px - x;
    const e = Math.hypot(qx / (R + long), pz / (R * 0.98)) - 1;
    const dy = py - y + drop * smooth(R * 0.4, R + long, qx) * 2.4 + 0.03 * pz * pz;
    const flat = Math.abs(dy) - thick;
    const edge = e * R * 0.85;
    return Math.max(Math.max(edge, flat), Math.min(Math.max(edge, flat), 0)) * 0.72 + (Math.max(edge, 0) > 0 && Math.max(flat, 0) > 0 ? (Math.hypot(Math.max(edge, 0), Math.max(flat, 0)) - Math.max(edge, flat)) * 0.72 : 0);
  }, R + long, { color, cut: (px) => px - x - R * 0.45, shine: 0.2 });

export const HATS = {
  /** Gorra con visera, de tela. */
  gorra: (H, { color, visor: brim = color, badge = null, back = false }) => {
    const F = joint(H, [-0.35, 3.9, 0], { lean: back ? 0 : -0.08 });
    const c = rgb(color);
    const seams = (x, y, z) => {
      const a = Math.atan2(z, x);
      // Costuras de los gajos y la tira de abajo.
      return -0.16 * smooth(0.93, 1, Math.abs(Math.cos(a * 3))) + (y < 1.4 ? 0.14 : 0);
    };
    return [
      piece(F, (x, y, z) => ell(x, y, z, [0, 0, 0], [7.95, 7.1, 7.55]), 8.4, { color: (x, y, z) => mixColor(c, darker(c, 0.35), smooth(0.95, 1, Math.abs(Math.cos(Math.atan2(z, x) * 3))) * 0.6), cut: (x, y) => y, bump: seams, skin: 1.1 }),
      visor(F, 7.4, brim, { y: 0.7, x: back ? -0.4 : 0.2 }),
      ball(F, [0, 7.1, 0], [0.9, 0.5, 0.9], { color: darker(c, 0.2) }),
      badge ? badge(F) : null,
    ];
  },
  /** Gorra de plato, de uniforme. */
  plato: (H, { color, band = darker(color, 0.45), visor: brim = '#17161c', badge = '#e8c04a' }) => {
    const F = joint(H, [-0.4, 4.3, 0], { lean: -0.16 });
    return [
      drum(F, [0, 1.1, 0], [7.55, 7.2], 1.35, 0.3, { color: band, skin: 0.6 }),
      lathe(F, [[2.2, 7.5, 7.2], [3.6, 9.2, 8.9, 0.3], [4.9, 9.4, 9.1, 0.3], [5.6, 7.6, 7.4, 0.2]], 0.7, { color, skin: 1.1 }),
      visor(F, 7.1, brim, { y: 0.1, long: 3.4, drop: 0.9, thick: 0.34 }),
      roll(F, [7.5, 0.5, 3.2], [7.5, 0.5, -3.2], 0.36, 0.36, { color: badge, shine: 0.6 }),
      ball(F, [7.7, 2.2, 0], [0.6, 1.15, 1.05], { color: badge, shine: 0.8, skin: 0.4 }),
    ];
  },
  /** Sombrero de ala, de paja o de tela. */
  ala: (H, { color, band = '#a2432f', brim = 5.2, tall = 5.6, weave = true }) => {
    const F = joint(H, [-0.3, 4.3, 0], { lean: -0.12 });
    const c = rgb(color);
    const straw = weave ? (x, y, z) => 0.13 * Math.sin(Math.hypot(x, z) * 5.4 + y * 5.4) + 0.05 * Math.sin(Math.atan2(z, x) * 60) : null;
    return [
      lathe(F, [[0, 7.7, 7.35], [tall * 0.55, 7.2, 6.9], [tall * 0.9, 6.1, 5.8], [tall, 4.6, 4.4]], 1, { color, bump: straw, skin: 0.8 }),
      piece(F, (x, y, z) => {
        const e = Math.hypot(x, z) - 7.3 - brim;
        const v = Math.abs(y - 0.35 + 0.018 * (Math.hypot(x, z) - 7) ** 2 * 1.6) - 0.42;
        return (Math.hypot(Math.max(e, 0), Math.max(v, 0)) + Math.min(Math.max(e, v), 0)) * 0.85;
      }, 8 + brim, { color: c, bump: straw, skin: 0.8 }),
      drum(F, [0, 1.35, 0], [7.85, 7.5], 0.95, 0.3, { color: band, skin: 0.6 }),
    ];
  },
  /** Boina o gorra chata. */
  boina: (H, { color }) => {
    const F = joint(H, [-0.6, 5.1, 0], { lean: 0.06 });
    return [
      piece(F, (x, y, z) => ell(x, y, z, [0.6, 1.4, 0], [8.7, 3.6, 8.1]), 9, { color, cut: (x, y) => y + 0.4, skin: 1.4 }),
      visor(F, 7.2, darker(color, 0.12), { y: 0.1, long: 2.8, drop: 0.7, thick: 0.4, x: 0.6 }),
      ball(F, [0.4, 5, 0], 0.62, { color: darker(color, 0.2) }),
    ];
  },
  /** Boina de pintor: sin visera y caída para el lado de quien mira. */
  pintor: (H, { color }) => {
    const F = joint(H, [-1, 5.2, 0.4], { lean: 0.16, roll: 0.16 });
    return [
      piece(F, (x, y, z) => ell(x, y, z, [-0.6, 1.7, 0.9], [9.2, 3.3, 8.9]), 10.5, { color, cut: (x, y) => y + 0.4, bump: (x, y, z) => 0.12 * noise3(x * 0.6, y * 0.6, z * 0.6, 8), skin: 1.3 }),
      ring(F, [0.3, 0.2, 0], [7.4, 7], 0.55, { color: darker(color, 0.2), skin: 0.6 }),
      roll(F, [-0.5, 4.8, 0.9], [-0.9, 6.3, 1.1], 0.42, 0.3, { color: darker(color, 0.2) }),
    ];
  },
  /** Gorro de lana, con su vuelta tejida. */
  lana: (H, { color }) => {
    const F = joint(H, [-0.7, 3.7, 0], { lean: 0.06 });
    const knit = (n) => (x, y, z) => 0.2 * Math.sin(Math.atan2(z, x) * n);
    return [
      piece(F, (x, y, z) => ell(x, y, z, [-0.2, 0.6, 0], [7.7, 7.6, 7.4]), 9, { color, cut: (x, y) => y, bump: knit(26), skin: 0.9 }),
      drum(F, [0, 1.2, 0], [8, 7.7], 1.5, 0.6, { color: lighter(color, 0.12), bump: knit(30), skin: 0.9 }),
    ];
  },
  /** Vincha de tela. */
  vincha: (H, { color }) => [ring(joint(H, [-0.4, 3.6, 0], { lean: -0.12 }), [0, 0, 0], [7.3, 6.95], 0.85, { color, skin: 0.6 })],
};

/** Auriculares grandes. */
export const auriculares = (H, color = '#2d6fb8') => [
  ring(joint(H, [-0.6, 0.4, 0], { lean: Math.PI / 2 }), [0, 0, 0], [8.75, 8], 0.6, { color, cut: (x) => -0.6 - x }),
  ...[1, -1].map((s) => drum(joint(H, [-0.7, -0.3, s * 7.4], { roll: Math.PI / 2 }), [0, 0, 0], 2.5, 0.9, 0.6, { color, skin: 0.6 })),
];

/** Anteojos: dos aros, el puente y las patillas. `glass` los hace de sol; con `grueso`, es un antifaz. */
function glasses(H, skull, { color = '#2a2530', r = 2.75, glass = null, grueso = 0.34 }) {
  const y = 0.6;
  const out = [];
  for (const side of [1, -1]) {
    const z = side * 2.85;
    const x = surface(skull, y, z) + 1.15;
    // El aro mira hacia adelante: el eje de la rosca es el de la mirada.
    const F = joint(H, [x, y, z], { lean: Math.PI / 2, yaw: side * 0.16 });
    out.push(ring(F, [0, 0, 0], r, grueso, { color, g: 'anteojos', k: 0.3, skin: 0.2, shine: 0.5 }));
    if (glass) out.push(drum(F, [0, 0, 0], r, 0.16, 0.1, { color: glass, skin: 0, shine: 1 }));
    out.push(roll(H, [x, y + 0.5, z + side * r * 0.95], [-0.6, y + 0.9, side * 7], 0.32, 0.32, { color, g: 'anteojos', k: 0.3, skin: 0.2, shine: 0.5 }));
  }
  const x = surface(skull, y, 0) + 0.75;
  out.push(roll(H, [x, y + 0.5, -0.5], [x, y + 0.5, 0.5], 0.34, 0.34, { color, g: 'anteojos', k: 0.3, skin: 0.2, shine: 0.5 }));
  return out;
}

/** La cabeza entera, con una expresión (`face`). `sway` mueve lo que cuelga. */
export function cabeza(H, look, face = {}, { sway = 0 } = {}) {
  const skull = skullOf(look.face);
  const m = mouthOf(look, face);
  const skin = rgb(look.skin);
  const cheek = look.cheeks ?? 0.3;
  const blush = mixColor(skin, [0.9, 0.35, 0.3], 0.55);
  const tone = (x, y, z) => {
    // Cachetes y punta de la pera, un poco más rosados.
    const c = Math.max(smooth(2.6, 0.4, Math.hypot(y + 2.6, z - 3.9)), smooth(2.6, 0.4, Math.hypot(y + 2.6, z + 3.9))) * smooth(1, 4, x);
    let t = mixColor(skin, blush, c * cheek);
    if (look.stubble) t = mixColor(t, [0.35, 0.33, 0.36], look.stubble * smooth(-2.2, -3.6, y) * smooth(-1, 2, x));
    return face.sick ? mixColor(t, [0.62, 0.74, 0.36], 0.55) : t;
  };
  return [
    piece(H, skull, 9.5, {
      color: tone,
      warm: 1,
      skin: 0.7,
      cut: m.hole ? (x, y, z) => Math.max(ell(x, y, z, m.hole.c, m.hole.r), y - (m.hole.top ?? 99), (m.hole.bottom ?? -99) - y) : null,
    }),
    ear(H, look, 1),
    ear(H, look, -1),
    eyes(H, skull, look, face),
    brows(H, skull, look, face),
    nose(H, skull, look),
    mouth(H, skull, look, m),
    lips(H, skull, look, m),
    facialHair(H, skull, look),
    HAIR[look.hair?.style ?? 'corto'](H, look, sway),
    look.hat ? HATS[look.hat.style](H, look.hat) : null,
    look.glasses ? glasses(H, skull, look.glasses) : null,
  ];
}

export { clamp, unit };
