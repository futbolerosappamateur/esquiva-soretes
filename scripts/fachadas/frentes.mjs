// Lo grande de cada frente: vidrieras con su toldo y su cartel, portones, techos de tejas, balcones,
// rejas con jardín, enredaderas, afiches y murales. De adelante hacia atrás, como piezas.mjs.
import { ball, both, box, cut, join, within } from '../plastilina/formas.mjs';
import { letters, textWidth } from '../plastilina/letras.mjs';
import { clamp, fbm, hash, hex, lerp, mixColor, noise, range, roundEdge, smooth } from '../plastilina/plastilina.mjs';
import { arch, bars, blob, bricks, bush, darker, foliage, glass, grain, grow, H, hollow, knob, leaf, lighter, painted, rect, rgb, ring, rod, shimmer, trowel, wood, Y } from './piezas.mjs';

// ================================================================== negocios

/** Toldo a rayas con ondas: de x0 a x1, colgado a la altura u1 y con el doblez en u0. */
export function awning(x0, x1, u0, u1, [a, b], { stripe = 8.5, seed = 1, drop = 4.6, out = 9 } = {}) {
  const cx = (x0 + x1) / 2;
  const n = Math.max(3, Math.round((x1 - x0) / stripe) | 1);
  const [ca, cb] = [rgb(a), rgb(b)];
  // Arriba, contra la pared, es apenas más angosto.
  const half = (up) => ((x1 - x0) / 2) * (1 - 0.035 * clamp((up - u0) / (u1 - u0)));
  const at = (x, up) => ((x - cx) / half(up) + 1) * 0.5 * n;
  const tone = (x, y) => {
    const k = Math.floor(clamp(at(x, H - y), 0, n - 0.001));
    const c = k % 2 ? cb : ca;
    return mixColor(c, darker(c, 0.35), 0.35 * clamp(fbm(x, y, 9, 2, seed)));
  };
  const soft = (x, up) => 0.45 * Math.cos((at(x, up) % 1) * Math.PI * 2 + Math.PI);
  const valance = within((x, y) => {
    const up = H - y;
    const t = ((at(x, u0) % 1) + 1) % 1;
    const hem = u0 - drop + (drop * 0.72) * (1 - Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)));
    return Math.min(half(u0) - Math.abs(x - cx), u0 + 0.6 - up, up - hem);
  }, [x0, Y(u0 + 0.6), x1, Y(u0 - drop)]);
  const cloth = within((x, y) => {
    const up = H - y;
    return Math.min(half(up) - Math.abs(x - cx), up - u0, u1 - up);
  }, [x0, Y(u1), x1, Y(u0)]);
  return [
    { d: valance, color: tone, h: (x, y, d) => out + 0.9 * roundEdge(d, 0.9) + soft(x, u0), skin: 0.5, shine: 0.05, cast: 6 },
    { d: cloth, color: tone, h: (x, y, d) => out * clamp((u1 - (H - y)) / (u1 - u0)) + 0.8 * roundEdge(d, 0.8) + soft(x, H - y), skin: 0.6, shine: 0.05, cast: 10 },
  ];
}

/** Firulete de filete porteño, a un costado del cartel. */
function filete(cx, u, dir, s = 1) {
  const curl = (dx, du, r, from, to, thick, color) => {
    const pts = Array.from({ length: 9 }, (_, i) => {
      const a = lerp(from, to, i / 8);
      return blob(cx + dir * s * (dx + Math.cos(a) * r), u + s * (du + Math.sin(a) * r), s * lerp(thick, thick * 0.35, i / 8));
    });
    return { d: join(0.4, ...pts), color: hex(color), tall: 0.8, bevel: 0.7, skin: 0.1, shine: 0.25, flat: true };
  };
  return [
    { d: blob(cx, u, 1.25 * s), color: hex('#e8433a'), tall: 1, bevel: 1, skin: 0, shine: 0.3 },
    curl(3.4, 2, 2.4, Math.PI * 1.1, -0.5, 0.95, '#ffd23f'),
    curl(3.4, -2, 2.4, -Math.PI * 1.1, 0.5, 0.95, '#5fbf6a'),
    curl(6.6, 0.4, 1.8, Math.PI, -0.9, 0.75, '#6fb7e8'),
  ];
}

/** Cartel de madera pintada con las letras en relieve. */
export function sign(x0, x1, u0, u1, text, { bg = '#c9402f', fg = '#fff1cf', edge = null, cap = 9, seed = 1, curls = false, lit = null, out = 1.8, dx = 0 } = {}) {
  const cx = (x0 + x1) / 2 + dx;
  const mid = (u0 + u1) / 2;
  const room = x1 - x0 - (curls ? 34 : 9);
  const size = Math.min(cap, (cap * room) / textWidth(text, cap));
  const paint = wood(bg, seed, { across: true, wear: 0.3 });
  const shine = lit ? { lit: rgb(lit) } : {};
  return [
    { d: letters(text, size, cx, Y(mid) - size / 2), color: rgb(fg), h: (x, y, d) => out + 0.4 + 1.1 * roundEdge(d, 0.7), skin: 0.3, shine: 0.2, ...shine },
    ...(curls ? [...filete(x0 + 7, mid, 1), ...filete(x1 - 7, mid, -1)] : []),
    ...(edge ? [{ d: cut(rect(x0 + 1.5, u0 + 1.5, x1 - 1.5, u1 - 1.5, 0.8), rect(x0 + 2.4, u0 + 2.4, x1 - 2.4, u1 - 2.4, 0.5)), color: rgb(edge), h: () => out + 0.5, skin: 0.1, flat: true }] : []),
    { d: rect(x0, u0, x1, u1, 1), color: paint, tall: out, bevel: 1.3, skin: 0.6, shine: 0.12, cast: 3.4 },
  ];
}

/** Vidriera: marco de madera, vidrio con reflejo y lo que se ve adentro. */
export function display(x0, x1, u0, u1, goods, { frame = '#5a3a22', back = '#e9c98a', panes = 1, seed = 1, border = 2.4, rise = 0, lit = '#ffd992' } = {}) {
  const outer = arch(x0, u0, x1, u1, rise);
  const inner = arch(x0 + border, u0 + border, x1 - border, u1 - (rise ? 0 : border), rise ? rise - border * 0.4 : 0);
  const posts = Array.from({ length: panes - 1 }, (_, i) => lerp(x0, x1, (i + 1) / panes)).map((x) => rect(x - 1, u0 + 1, x + 1, u1 + rise, 0.4));
  const c = rgb(back);
  const wide = join(0, cut(outer, inner), ...posts.map((p) => both(p, outer)));
  return [
    { d: wide, color: wood(frame, seed), tall: 1.4, bevel: 1.1, skin: 0.4, shine: 0.16, cast: 3 },
    shimmer(inner, { k: 0.24 }),
    ...goods,
    {
      d: inner,
      color: (x, y) => mixColor(c, darker(c, 0.6), 0.55 * smooth(u0 + (u1 - u0) * 0.35, u1, H - y)),
      h: () => -3,
      skin: 0.2,
      shine: 0,
      flat: true,
      ...(lit ? { lit: (x, y) => mixColor(rgb(lit), hex('#e08a35'), 0.5 * smooth(u0 + (u1 - u0) * 0.4, u1, H - y)) } : {}),
    },
  ];
}

/** Puerta de local, con vidrio y el cartelito de ABIERTO. */
export function shopDoor(x0, x1, u1, color, { seed = 1, plate = 'ABIERTO', knobAt = 'left', back = '#c79a5a', lit = '#ffcf80', solid = 0.3 } = {}) {
  const cx = (x0 + x1) / 2;
  const u0 = 1.6;
  const h = u1 - u0;
  const pane = rect(x0 + 4, u0 + h * solid + 2, x1 - 4, u1 - 4.4, 1);
  const kx = knobAt === 'left' ? x0 + 2.2 : x1 - 2.2;
  const c = rgb(back);
  const low = leaf(x0, u0, x1, u1, color, { rows: [[0.06, solid - 0.03, 1]], seed });
  return [
    { d: rect(kx - 0.75, u0 + h * 0.36, kx + 0.75, u0 + h * 0.6, 0.7), color: hex('#d9a441'), tall: 1.3, bevel: 0.7, skin: 0, shine: 0.7, cast: 1.6 },
    ...(plate
      ? [
          { d: letters(plate, 2.1, cx, Y(u0 + h * 0.62) - 1.05), color: hex('#fff6e0'), h: () => 0.7, skin: 0, flat: true, lit: hex('#fff6e0') },
          { d: rect(cx - 7.2, u0 + h * 0.62 - 2.3, cx + 7.2, u0 + h * 0.62 + 2.3, 0.7), color: hex('#c9402f'), tall: 0.6, bevel: 0.5, skin: 0.1, lit: hex('#c9402f'), cast: 1.2 },
        ]
      : []),
    { ...low, d: cut(low.d, pane), cast: 2.2 },
    shimmer(pane, { k: 0.3 }),
    { d: pane, color: (x, y) => mixColor(c, darker(c, 0.7), 0.35 + 0.5 * smooth(u0 + h * 0.3, u1, H - y)), h: () => -2, skin: 0.1, shine: 0, flat: true, ...(lit ? { lit: rgb(lit) } : {}) },
    { d: rect(x0 - 1, 0, x1 + 1, u1 + 1, 0.4), color: darker(color, 0.62), h: () => -1.4, skin: 0, flat: true },
    { d: rect(x0 - 3, -2, x1 + 3, 1.8, 0.7), color: painted('#d6d0c4', seed + 70, { damp: 0.1 }), tall: 1.5, bevel: 1, skin: 0.5, cast: 1.3 },
  ];
}

/**
 * Un local entero, de x0 a x1: cartel, toldo, vidriera y puerta, sobre un frente de madera.
 *   goods(x0, x1, u0, u1)   la mercadería, dentro de esos límites
 *   side    de qué lado va la puerta ('right', 'left' o null: sin puerta)
 *   base    alto de la parte de abajo, sin vidrio
 */
export function shop(x0, x1, { name, board = {}, stripes, front = '#5a3a22', side = 'right', base = 15, goods = () => [], back, lit, panes = 1, doorW = 27, seed = 1, plate, outside = [], top = 84, awn = {}, tiles = null } = {}) {
  const gap = 3.4;
  const dw = side ? doorW : 0;
  const wx0 = side === 'left' ? x0 + dw + gap * 2 : x0 + gap;
  const wx1 = side === 'right' ? x1 - dw - gap * 2 : x1 - gap;
  const panel = Math.max(1, Math.round((wx1 - wx0) / 26));
  const signAt = top + 15;
  const inner = [wx0 + 2.4, wx1 - 2.4, base + 2.4, top - 2.4];
  return [
    ...outside,
    ...(name ? sign(x0 - 1, x1 + 1, signAt, signAt + 16, name, { seed: seed + 1, ...board }) : []),
    ...(stripes ? awning(x0 - 3, x1 + 3, top - 5, signAt - 1.4, stripes, { seed: seed + 2, ...awn }) : []),
    ...(side ? shopDoor(side === 'right' ? x1 - gap - dw : x0 + gap, side === 'right' ? x1 - gap : x0 + gap + dw, top - 2, front, { seed: seed + 3, knobAt: side === 'right' ? 'left' : 'right', plate, back }) : []),
    ...display(wx0, wx1, base, top, goods(...inner), { frame: front, back, panes, seed: seed + 4, lit }),
    tiles
      ? { d: rect(wx0, 0, wx1, base + 0.5, 0.6), ...tiles, cast: 1.4 }
      : { ...leaf(wx0, 0.4, wx1, base + 0.5, front, { rows: [[0.16, 0.86, panel]], seed: seed + 5 }), cast: 1.4 },
    { d: rect(x0, -1, x1, signAt + 1, 0.8), color: wood(front, seed + 6), tall: 1, bevel: 1, skin: 0.5, shine: 0.12, cast: 2 },
  ];
}

/** Azulejos cuadrados. */
export function tiles(color, { size = 5, seed = 1, second = null, joint = 0.5 } = {}) {
  const a = rgb(color);
  const b = second ? rgb(second) : a;
  const at = (x, y) => {
    const i = Math.floor(x / size);
    const j = Math.floor((H - y) / size);
    const fx = x - (i + 0.5) * size;
    const fy = H - y - (j + 0.5) * size;
    return { d: size / 2 - joint / 2 - Math.max(Math.abs(fx), Math.abs(fy)), i, j };
  };
  return {
    color: (x, y) => {
      const t = at(x, y);
      if (t.d <= 0) return hex('#e9e2d2');
      const c = (t.i + t.j) % 2 ? b : a;
      return mixColor(c, hash(t.i, t.j, seed) > 0.5 ? [1, 1, 1] : darker(c, 0.5), 0.1);
    },
    h: (x, y) => 0.7 * roundEdge(Math.max(0, at(x, y).d), 0.7),
    skin: 0.3,
    shine: 0.45,
  };
}

// ================================================================== portones

/** Cortina metálica: `u0` = hasta dónde está bajada. */
export function rollShutter(x0, x1, u0, u1, color = '#a9adb5', { seed = 1, step = 3.6, marks = [] } = {}) {
  const c = rgb(color);
  const box2 = { color: painted(darker(color, 0.12), seed, { damp: 0 }), skin: 0.4, shine: 0.25 };
  return [
    ...marks,
    { d: rect(x0 - 1, u0 - 0.4, x1 + 1, u0 + 2.6, 0.7), ...box2, tall: 1.5, bevel: 0.9, cast: 2 },
    { d: rect(x0 - 2, u1 - 5, x1 + 2, u1 + 2, 1.2), ...box2, tall: 2.6, bevel: 2.6, cast: 5 },
    {
      d: rect(x0, u0, x1, u1, 0.4),
      color: (x, y) => mixColor(mixColor(c, darker(c, 0.45), 0.28 * clamp(0.5 + 1.4 * fbm(x * 0.6, y, 16, 3, seed))), hex('#8a5a36'), 0.5 * smooth(0.22, 0.5, fbm(x, y, 11, 3, seed + 4)) * smooth(40, 0, H - y)),
      h: (x, y) => 0.95 * Math.abs(Math.sin(((H - y) / step) * Math.PI)) ** 0.7,
      skin: 0.35,
      shine: 0.3,
      flat: true,
    },
    { d: rect(x0 - 2.4, -1, x1 + 2.4, u1, 0.5), color: hex('#57565e'), tall: 0.6, bevel: 0.7, skin: 0.3, cast: 1.8 },
  ];
}

/** Portón de garage de madera, en hojas: `top` = 'arco' (tableros en arco) o 'vidrio' (vidriecitos arriba). */
export function garageDoor(x0, x1, u1, color, { leaves = 4, seed = 1, top = 'arco' } = {}) {
  const w = (x1 - x0) / leaves;
  const out = [knob((x0 + x1) / 2 - 2.6, u1 * 0.45, 1.1), knob((x0 + x1) / 2 + 2.6, u1 * 0.45, 1.1)];
  const paint = wood(color, seed);
  const g = grain(seed);
  for (let i = 0; i < leaves; i++) {
    const a = x0 + i * w;
    const low = rect(a + 3, 5, a + w - 3, u1 * 0.4, 0.8);
    const high = top === 'arco' ? arch(a + 3, u1 * 0.47, a + w - 3, u1 - 9, 5) : rect(a + 3, u1 * 0.47, a + w - 3, u1 * 0.7, 0.8);
    const depth = (x, y) => Math.max(low(x, y), high(x, y));
    if (top === 'vidrio') {
      const pane = rect(a + 3.4, u1 * 0.75, a + w - 3.4, u1 - 4, 0.6);
      const cross = [rect(a + w / 2 - 0.6, u1 * 0.74, a + w / 2 + 0.6, u1 - 3, 0.3), rect(a + 3, u1 * 0.86 - 0.6, a + w - 3, u1 * 0.86 + 0.6, 0.3)];
      out.push({ d: join(0, ...cross), color: paint, tall: 0.7, bevel: 0.5, skin: 0.2 }, { ...glass(pane, { color: '#3e5260', seed: seed + i }), h: () => -0.6, sunk: 1.2 });
    }
    out.push({
      d: rect(a + 0.2, 1, a + w - 0.2, u1, 0.7),
      color: (x, y) => {
        const d = depth(x, y);
        return d > 0 && d < 1.1 ? darker(paint(x, y), 0.34 * Math.sin((d / 1.1) * Math.PI)) : paint(x, y);
      },
      h: (x, y, e) => {
        const d = depth(x, y);
        return 1 * roundEdge(e, 1) + (d <= 0 ? 0 : d < 1.1 ? -Math.sin((d / 1.1) * Math.PI) : 0.9 * smooth(1.1, 3, d)) + g(x, y);
      },
      skin: 0.45,
      shine: 0.16,
    });
  }
  out.push({ d: rect(x0 - 1.4, -1, x1 + 1.4, u1 + 1.4, 0.5), color: hex('#241b1e'), h: () => -1.2, skin: 0, flat: true });
  return out;
}

/** Marco alrededor de un portón. */
export const frameAround = (x0, x1, u1, color, { border = 4, seed = 1, cast = 3 } = {}) => ({ d: cut(rect(x0 - border, -2, x1 + border, u1 + border, 1), rect(x0, -4, x1, u1, 0.6)), color: painted(color, seed, { damp: 0.25 }), tall: 1.5, bevel: 1.3, skin: 0.7, cast, shine: 0.05 });

/** Reja con portoncito y, detrás, el jardín o el pasillo que se ve. */
export function gate(x0, x1, u1, behind, { color = '#2c3a35', low = 0.32, step = 5.2, seed = 1, tips = true, lit = null, sky = '#5a6f5c', over = 0 } = {}) {
  const sheet = u1 * low;
  const c = rgb(sky);
  return [
    { d: rect(x0 - 0.6, -2, x1 + 0.6, 1.5, 0.6), color: painted('#cdc6b8', seed + 70, { damp: 0.1 }), tall: 1.5, bevel: 0.9, skin: 0.5, cast: 1.2 },
    knob(x0 + (x1 - x0) * 0.5 + 3, u1 * 0.46, 1),
    ...bars(x0 + 1.4, sheet, x1 - 1.4, u1 - 2, { step, color, rails: [sheet + 1, u1 * 0.66, u1 - 4], tips, cast: 3, r: 0.85 }),
    { d: join(0, rect(x0, 0.6, x0 + 2.4, u1, 0.8), rect(x1 - 2.4, 0.6, x1, u1, 0.8), rect((x0 + x1) / 2 - 1, 0.6, (x0 + x1) / 2 + 1, u1 - 2, 0.6)), color: rgb(color), tall: 1.4, bevel: 1.1, skin: 0.4, shine: 0.25, cast: 3 },
    { ...leaf(x0 + 1, 1, x1 - 1, sheet + 1.6, color, { rows: [[0.14, 0.86, 2]], seed }), shine: 0.2, cast: 2.4 },
    ...behind,
    { d: rect(x0, -1, x1, u1 + over, 0.4), color: (x, y) => mixColor(c, darker(c, 0.6), 0.6 * smooth(0, u1, H - y)), h: () => -4, skin: 0.4, shine: 0, flat: true, ...(lit ? { lit: (x, y) => mixColor(rgb(lit), hex('#c0752c'), 0.7 * smooth(20, u1, H - y)) } : {}) },
  ];
}

// ================================================================== arriba

/** Balcón que asoma arriba de todo: losa con ménsulas y baranda (cortada por la pantalla). */
export function balcony(x0, x1, u, { color = '#efe2c8', seed = 1, iron = '#2e2b33', brackets = null, plants = null } = {}) {
  const paint = painted(color, seed, { damp: 0 });
  const n = brackets ?? Math.max(2, Math.round((x1 - x0) / 26));
  const out = [];
  if (plants) out.push(...bush((x0 + x1) / 2 + plants.dx, u + 8, plants.w ?? 9, 4, seed + 9, { leaves: 34, size: 2.6, flowers: plants.flowers ?? [], blooms: 6, drop: 14 }));
  out.push(...bars(x0 + 2, u + 2, x1 - 2, H, { step: 4.6, rails: [u + 4.4], color: iron, cast: 2, r: 0.7 }));
  out.push({ d: rect(x0, u - 1.2, x1, u + 3, 1), color: paint, tall: 2.6, bevel: 1.5, skin: 0.6, shine: 0.05, cast: 9 });
  out.push({ d: rect(x0 + 1.6, u - 3.2, x1 - 1.6, u - 0.6, 0.8), color: (x, y) => darker(paint(x, y), 0.08), tall: 1.8, bevel: 1.2, skin: 0.5, shine: 0.05, cast: 7 });
  for (let i = 0; i < n; i++) {
    const cx = lerp(x0 + 6, x1 - 6, n === 1 ? 0.5 : i / (n - 1));
    out.push({ d: join(1, rect(cx - 2.6, u - 9, cx + 2.6, u - 2, 1), blob(cx, u - 10, 2.2, 2.4)), color: paint, tall: 2.4, bevel: 2, skin: 0.6, shine: 0.05, cast: 3.4 });
  }
  return out;
}

/** Cornisa con dentículos, de costado a costado. */
export function cornice(x0, x1, u, color, { seed = 1, step = 7, big = 1 } = {}) {
  const paint = painted(color, seed, { damp: 0 });
  const teeth = within((x, y) => {
    const fx = (((x - x0) / step) % 1) * step - step / 2;
    return Math.min(step * 0.3 - Math.abs(fx), H - y - (u - 4.4), u - 0.4 - (H - y));
  }, [x0, Y(u - 0.4), x1, Y(u - 4.4)]);
  return [
    { d: rect(x0, u + 3, x1, u + 3 + 4 * big, 1.2), color: paint, tall: 2.8, bevel: 1.8, skin: 0.6, shine: 0.05, cast: 6 },
    { d: rect(x0, u - 0.4, x1, u + 3.4, 0.9), color: paint, tall: 1.9, bevel: 1.3, skin: 0.5, shine: 0.05, cast: 4 },
    { d: teeth, color: paint, tall: 1.4, bevel: 0.7, skin: 0.3, shine: 0.05, cast: 1.6 },
    { d: rect(x0, u - 6.4, x1, u, 0.6), color: (x, y) => darker(paint(x, y), 0.1), tall: 0.6, bevel: 0.7, skin: 0.4, shine: 0.05, cast: 2 },
  ];
}

/** Techo de tejas, de frente: hileras de caños de barro. `slope`: cuánto se angosta hacia arriba. */
export function roofTiles(x0, x1, u0, u1, { colors = ['#b5532f', '#c96a40', '#9c4226'], seed = 1, size = [7.6, 7], slope = 0, cast = 8 } = {}) {
  const [w, h] = size;
  const [mid, light, dark] = colors.map(rgb);
  const cx = (x0 + x1) / 2;
  const at = (x, y) => {
    const up = H - y;
    const row = Math.floor((up - u0) / h);
    const i = Math.floor((x - x0) / w);
    // El borde de abajo de cada teja es redondo.
    const fx = ((x - x0) / w - i) * 2 - 1;
    const low = (up - u0) / h - row + 0.2 * fx * fx;
    return { row: low < 0.2 ? row - 1 : row, i, fx, t: (((up - u0) / h - 0.2 + 0.2 * fx * fx) % 1 + 1) % 1 };
  };
  const shape = within((x, y) => {
    const up = H - y;
    const fx = ((((x - x0) / w) % 1) + 1) % 1 * 2 - 1;
    const half = (x1 - x0) / 2 - slope * clamp((up - u0) / (u1 - u0));
    return Math.min(half - Math.abs(x - cx), up - u0 + 1.1 * (1 - fx * fx) - 0.4, u1 - up);
  }, [x0, Y(u1), x1, Y(u0 - 1.2)]);
  return {
    d: shape,
    color: (x, y) => {
      const t = at(x, y);
      const r = hash(t.i, t.row, seed);
      const c = r < 0.5 ? mixColor(dark, mid, r * 2) : mixColor(mid, light, r * 2 - 1);
      return mixColor(mixColor(c, dark, 0.7 * smooth(0.45, 1, Math.abs(t.fx))), darker(c, 0.5), 0.6 * smooth(0.8, 1, t.t) + 0.15 * clamp(0.5 + fbm(x, y, 8, 2, seed)));
    },
    h: (x, y) => {
      const t = at(x, y);
      return 2.2 * Math.sqrt(Math.max(0, 1 - t.fx * t.fx)) + 1.7 * (1 - t.t) + 0.4 * hash(t.i, t.row, seed + 3);
    },
    skin: 0.4,
    shine: 0.08,
    cast,
  };
}

/** Baranda de material: balaustres entre pilarcitos. */
export function balustrade(x0, x1, u0, color, { seed = 1, h = 17, posts = 2 } = {}) {
  const paint = painted(color, seed, { damp: 0 });
  const out = [];
  const n = Math.max(1, posts - 1);
  const xs = Array.from({ length: posts }, (_, i) => lerp(x0 + 4, x1 - 4, i / n));
  for (const x of xs) out.push({ d: rect(x - 4, u0, x + 4, u0 + h + 1.4, 0.9), color: paint, tall: 2, bevel: 1.4, skin: 0.6, cast: 2.6, shine: 0.05 });
  out.push({ d: rect(x0, u0 + h - 3.4, x1, u0 + h, 0.9), color: paint, tall: 1.7, bevel: 1.2, skin: 0.6, cast: 2.6, shine: 0.05 });
  const fat = [];
  const count = Math.round((x1 - x0) / 6.4);
  for (let i = 0; i < count; i++) {
    const x = lerp(x0 + 3, x1 - 3, i / (count - 1));
    if (xs.some((p) => Math.abs(p - x) < 5.6)) continue;
    fat.push(join(0.8, blob(x, u0 + h * 0.36, 1.9, 3.4), rect(x - 0.95, u0 + 1, x + 0.95, u0 + h - 3, 0.6)));
  }
  out.push({ d: join(0, ...fat), color: paint, tall: 1.6, bevel: 1.7, skin: 0.4, cast: 1.8, shine: 0.05 });
  out.push({ d: rect(x0, u0 - 0.4, x1, u0 + 2.4, 0.8), color: paint, tall: 1.6, bevel: 1.1, skin: 0.6, cast: 2.4, shine: 0.05 });
  return out;
}

/** Remate curvo de una casa baja (como el del pasaje): sube en el medio. */
export const crest = (x0, x1, u, rise) => within((x, y) => {
  const t = clamp((x - x0) / (x1 - x0));
  const wave = smooth(0.12, 0.36, t) * smooth(0.88, 0.64, t);
  return Math.min(x - x0, x1 - x, u + rise * wave - (H - y), H - y - u + 30);
}, [x0, Y(u + rise), x1, Y(u - 30)]);

/** Tanque de agua en la terraza. */
export const tank = (cx, u) => [
  { d: blob(cx, u + 17.6, 9.4, 2.4), color: hex('#c3c0b8'), tall: 1.2, bevel: 2, skin: 0.6, cast: 1.6 },
  { d: rect(cx - 8.6, u + 5, cx + 8.6, u + 17.4, 1.6), color: painted('#aeaaa1', cx | 0, { damp: 0 }), h: (x) => 3 * Math.sqrt(Math.max(0, 1 - ((x - cx) / 9.2) ** 2)), skin: 0.7, cast: 2 },
  { d: join(0, rect(cx - 7, u - 1, cx - 4.8, u + 6, 0.5), rect(cx + 4.8, u - 1, cx + 7, u + 6, 0.5)), color: hex('#7f7b74'), tall: 0.9, bevel: 0.7, skin: 0.3 },
];

/** Antena de techo. */
export const antenna = (x, u, h = 16) => ({ d: join(0, rod(x, u, x, u + h, 0.5), rod(x - 6, u + h - 2, x + 6, u + h - 2, 0.36), ...[-5, -2.4, 0.4, 3, 5.4].map((k) => rod(x + k, u + h - 4.6, x + k, u + h + 0.4, 0.3))), color: hex('#55525a'), tall: 0.6, bevel: 0.5, skin: 0, shine: 0.3 });

/** Aire acondicionado colgado de la pared. */
export function airCon(x, u) {
  const c = hex('#e4e2da');
  return [
    { d: join(0, ...Array.from({ length: 6 }, (_, i) => rect(x + 1.8, u + 2.2 + i * 1.7, x + 12.4, u + 2.9 + i * 1.7, 0.3))), color: hex('#8f8d88'), h: () => 1.7, skin: 0, flat: true },
    { d: rect(x, u, x + 20, u + 13.6, 1.2), color: c, tall: 2, bevel: 1.3, skin: 0.4, shine: 0.2, cast: 4.4 },
    { d: join(0, rect(x + 2, u - 2.4, x + 4, u + 1, 0.4), rect(x + 16, u - 2.4, x + 18, u + 1, 0.4)), color: hex('#6e6c70'), tall: 1, bevel: 0.7, skin: 0.1, cast: 2 },
  ];
}

/** Bandera colgada de un mástil inclinado: franjas de arriba hacia abajo. */
export function flag(x, u, bands, { w = 25, h = 17, sun = null, seed = 1 } = {}) {
  const top = u + 9;
  const wave = (px) => 1.1 * Math.sin((px - x) / 4.6 + seed);
  const cloth = within((px, py) => {
    const up = H - py - wave(px);
    return Math.min(px - x - 4, x + 4 + w - px, top - up, up - (top - h));
  }, [x + 3, Y(top + 2), x + 5 + w, Y(top - h - 2)]);
  const cols = bands.map(rgb);
  return [
    ...(sun ? [{ d: blob(x + 4 + w / 2, top - h / 2 + wave(x + 4 + w / 2), 2.1), color: rgb(sun), h: () => 1.4, skin: 0.2, flat: true }] : []),
    { d: cloth, color: (px, py) => cols[Math.min(cols.length - 1, Math.max(0, Math.floor(((top - (H - py - wave(px))) / h) * cols.length)))], h: (px) => 1.2 * Math.sin((px - x) / 4.6 + seed + 1.2), skin: 0.4, shine: 0.06, cast: 3.4 },
    { d: rod(x - 3, u - 3, x + 5, top + 1.4, 0.8), color: hex('#7a5233'), tall: 0.9, bevel: 0.8, skin: 0.2, cast: 2 },
  ];
}

// ================================================================== verde

/** Ligustro o copa que asoma: con el borde de arriba desparejo. */
export function hedge(x0, x1, u0, u1, { seed = 1, bumps = 5, ...opts } = {}) {
  const top = (x) => u1 - bumps * (0.5 + 0.9 * fbm(x, 0, 19, 2, seed + 5)) - 5 * (smooth(5, 0, x - x0) + smooth(5, 0, x1 - x));
  return foliage(within((x, y) => Math.min(x - x0, x1 - x, H - y - u0, top(x) - (H - y)), [x0, Y(u1), x1, Y(u0)]), seed, opts);
}

/** Enredadera que trepa por la pared: una mancha irregular de hojas. `spots`: [x, altura, radio, radio]. */
export function ivy(spots, seed, opts = {}) {
  const body = join(3, ...spots.map(([x, u, rx, ry]) => blob(x, u, rx, ry ?? rx)));
  return foliage(within((x, y) => body(x, y) + 3 * noise(x / 6, y / 6, seed + 4) - 1, body.in, body.far), seed, { greens: ['#5c9a3c', '#7cb850', '#3f7a33', '#8fc75c'], ...opts });
}

// ================================================================== papeles y pintura

/** Afiche pegado, con las puntas levantadas. `lines`: [texto, alto, color]; `art`: partes propias. */
export function poster(cx, u, w, h, bg, lines = [], art = [], { turn = 0, seed = 1 } = {}) {
  const paper = box(cx, Y(u + h / 2), w / 2, h / 2, 0.4, turn);
  const c = rgb(bg);
  let at = u + h - 3;
  const text = lines.map(([t, cap, color]) => {
    const size = Math.min(cap, (cap * (w - 3)) / textWidth(t, cap));
    at -= size;
    const part = { d: letters(t, size, cx, Y(at + size)), color: rgb(color), h: () => 0.75, skin: 0.1, flat: true, shine: 0.04 };
    at -= 1.7;
    return part;
  });
  return [
    ...text,
    ...art,
    {
      d: (() => {
        // Una puntita arrancada, siempre distinta.
        const tear = ball(cx + (hash(seed, 1) > 0.5 ? 1 : -1) * (w / 2), Y(u + (hash(seed, 2) > 0.4 ? h : 0)), 3.4 + 3 * hash(seed, 3), 3 + 2 * hash(seed, 4));
        return within((x, y) => Math.min(paper(x, y), -tear(x, y) + 0.7 * noise(x, y, seed)), paper.in);
      })(),
      color: (x, y) => mixColor(c, darker(c, 0.4), 0.25 * clamp(0.4 + fbm(x, y, 7, 3, seed))),
      h: (x, y, d) => 0.4 * roundEdge(d, 0.4) + 0.55 * fbm(x, y, 8, 2, seed + 1),
      skin: 0.2,
      shine: 0.05,
      cast: 0.9,
    },
  ];
}

/** Pintada con aerosol: letras gordas con su borde. */
export function graffiti(cx, u, text, cap, fill, edge, { seed = 1, max = 200, shade = null } = {}) {
  const size = Math.min(cap, (cap * max) / textWidth(text, cap));
  const border = Math.min(1.9, size * 0.19);
  const shape = letters(text, size, cx, Y(u) - size);
  const wobble = within((x, y) => shape(x + 0.7 * noise(x / 5, y / 5, seed), y + 1.1 * noise(x / 9, y / 9, seed + 1)), shape.in);
  const c = rgb(fill);
  const flat = { h: () => 0.28, skin: 0.35, shine: 0.04, flat: true };
  return [
    { d: grow(wobble, 0.5), color: (x, y) => mixColor(c, shade ? rgb(shade) : lighter(c, 0.5), smooth(u, u + size, H - y)), ...flat },
    { d: grow(wobble, border), color: rgb(edge), ...flat, h: () => 0.2 },
  ];
}

/** Mural del barrio: la pelota con sus rayos, pintada en la pared. */
export function ballMural(cx, u, r, { a = '#5f9fd0', b = '#f4ecd8', seed = 1, clip } = {}) {
  const [ca, cb] = [rgb(a), rgb(b)];
  const br = r * 0.44;
  const angle = (x, y) => Math.atan2(y - Y(u), x - cx);
  // Los gajos: un pentágono en el medio y cinco que asoman por el borde.
  const penta = (px, pu, s, turn) => within((x, y) => {
    const a2 = Math.atan2(H - y - pu, x - px) - turn;
    const m = Math.PI / 5;
    const k = ((((a2 % (2 * m)) + 2 * m) % (2 * m)) - m);
    return s - Math.hypot(x - px, H - y - pu) * Math.cos(k);
  }, [px - s * 1.3, Y(pu + s * 1.3), px + s * 1.3, Y(pu - s * 1.3)]);
  const spots = [penta(cx, u, br * 0.29, Math.PI / 2), ...Array.from({ length: 5 }, (_, i) => {
    const t = Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return penta(cx + Math.cos(t) * br * 0.86, u + Math.sin(t) * br * 0.86, br * 0.27, t + Math.PI);
  })];
  // Costuras: del pentágono del medio a cada uno de los de afuera, y de cada uno de afuera al vecino.
  const ray = (t, m) => [cx + Math.cos(t) * br * m, u + Math.sin(t) * br * m];
  const corner = (i, side) => {
    const t = Math.PI / 2 + (i * 2 * Math.PI) / 5;
    const [px, pu] = ray(t, 0.86);
    const a2 = t + Math.PI + side * ((2 * Math.PI) / 5);
    const m = (br * 0.27) / Math.cos(Math.PI / 5);
    return [px + Math.cos(a2) * m, pu + Math.sin(a2) * m];
  };
  const seams = join(0, ...[0, 1, 2, 3, 4].flatMap((i) => {
    const t = Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return [rod(...ray(t, 0.3), ...ray(t, 0.6), 0.45), rod(...corner(i, -1), ...corner(i + 1, 1), 0.45)];
  }));
  const disc = blob(cx, u, br);
  const worn = (x, y) => fbm(x, y, 7, 3, seed);
  const field = clip ? both(blob(cx, u, r), clip) : blob(cx, u, r);
  const flat = { skin: 0.4, shine: 0.04, flat: true };
  return [
    { d: both(join(0, seams, ...spots), disc), color: hex('#2b2830'), h: () => 0.35, ...flat },
    { d: disc, color: (x, y) => mixColor(hex('#f7f3e8'), hex('#c9c2b4'), 0.5 * smooth(0, br, Math.hypot(x - cx - br * 0.4, y - Y(u) - br * 0.4) - br * 0.4)), h: () => 0.3, ...flat },
    { d: within((x, y) => Math.min(field(x, y), worn(x, y) + 0.56), field.in, field.far), color: (x, y) => (Math.floor(((angle(x, y) + Math.PI) / (Math.PI * 2)) * 20) % 2 ? ca : cb), h: (x, y) => trowel(seed, 0.5)(x, y) * 0.5 + 0.15, ...flat },
  ];
}

/** La V azul de los hinchas de Vélez, pintada en la pared (sin escudo). */
export function vMural(cx, u, w, h, { color = '#2456a8', seed = 1 } = {}) {
  const t = w * 0.13;
  const v = within((x, y) => {
    const up = H - y - u;
    const k = clamp(up / h);
    const side = (dir) => t * 0.5 - Math.abs(x - cx - dir * lerp(0, w / 2 - t * 0.5, k)) * 0.93;
    return Math.min(Math.max(side(1), side(-1)), up + 0.2, h - up) + 0.35 * noise(x / 2.4, y / 2.4, seed);
  }, [cx - w / 2 - 1, Y(u + h), cx + w / 2 + 1, Y(u)]);
  return { d: v, color: (x, y) => mixColor(rgb(color), lighter(color, 0.3), 0.3 * clamp(0.5 + fbm(x, y, 8, 3, seed))), h: () => 0.22, skin: 0.45, shine: 0.05, flat: true };
}

/** Un gato sentado (en una medianera, en un alféizar), con la cola colgando para el lado de `dir`. */
export function cat(cx, u, { color = '#d98a3c', dir = 1, s = 1, stripes = true } = {}) {
  const c = rgb(color);
  const dark = darker(c, 0.35);
  const cream = lighter(c, 0.62);
  const hu = u + 12.6 * s;
  const fur = (x, y) => {
    if (!stripes) return c;
    const up = H - y;
    const onHead = up > hu - 2.6 * s;
    const band = onHead ? smooth(0.5, 0.8, Math.cos((x - cx) * (2.4 / s))) * smooth(hu + 1.2 * s, hu + 2.4 * s, up) : smooth(0.35, 0.75, Math.sin((up * 1.5) / s)) * smooth(1.6 * s, 3 * s, Math.abs(x - cx));
    return mixColor(c, dark, band);
  };
  const ear = (d) => within((x, y) => {
    const t = (H - y - hu - 2.2 * s) / (4 * s);
    return Math.min(1.9 * s * (1 - t) - Math.abs(x - cx - d * (2.5 + 0.5 * t) * s), H - y - hu - 1 * s) * 0.85;
  }, [cx + d * 2.7 * s - 2.4 * s, Y(hu + 6.4 * s), cx + d * 2.7 * s + 2.4 * s, Y(hu)]);
  const black = { color: hex('#211b20'), tall: 0.5, bevel: 0.4, skin: 0, shine: 0.7, flat: true };
  return [
    { ...black, d: join(0, blob(cx - 1.6 * s, hu + 0.6 * s, 0.36 * s, 0.75 * s), blob(cx + 1.6 * s, hu + 0.6 * s, 0.36 * s, 0.75 * s)) },
    { d: join(0, blob(cx - 1.6 * s, hu + 0.6 * s, 0.95 * s), blob(cx + 1.6 * s, hu + 0.6 * s, 0.95 * s)), color: hex('#cfe06a'), tall: 0.6, bevel: 0.8, skin: 0, shine: 0.6, flat: true },
    { d: blob(cx, hu - 0.75 * s, 0.6 * s, 0.42 * s), color: hex('#d9786e'), tall: 0.6, bevel: 0.4, skin: 0, flat: true },
    { d: join(0.3, blob(cx - 0.85 * s, hu - 1.6 * s, 1.15 * s, 0.9 * s), blob(cx + 0.85 * s, hu - 1.6 * s, 1.15 * s, 0.9 * s)), color: cream, tall: 0.9, bevel: 0.9, skin: 0.2, flat: true },
    { d: join(0.7, blob(cx, hu, 4 * s, 3.4 * s), ear(-1), ear(1)), color: fur, tall: 2.2, bevel: 2.4, skin: 0.5, cast: 1.6 },
    { d: join(0, blob(cx - 1.7 * s, u + 0.9 * s, 1.5 * s, 1.1 * s), blob(cx + 1.7 * s, u + 0.9 * s, 1.5 * s, 1.1 * s)), color: cream, tall: 1.2, bevel: 1.1, skin: 0.3 },
    { d: blob(cx, u + 6.4 * s, 2.2 * s, 3.4 * s), color: cream, tall: 1.2, bevel: 2, skin: 0.5, flat: true },
    { d: join(1.2, rod(cx + dir * 3.4 * s, u + 1.6 * s, cx + dir * 6.2 * s, u + 0.6 * s, 1.05 * s), rod(cx + dir * 6.2 * s, u + 0.6 * s, cx + dir * 7 * s, u - 5 * s, 1 * s), rod(cx + dir * 7 * s, u - 5 * s, cx + dir * 5.6 * s, u - 8 * s, 0.9 * s)), color: (x, y) => mixColor(c, dark, smooth(0.4, 0.8, Math.sin(y * 1.7))), tall: 1.2, bevel: 1, skin: 0.4, cast: 1.8 },
    { d: join(1.6, blob(cx, u + 4.2 * s, 4.7 * s, 4.6 * s), blob(cx, u + 8 * s, 3.3 * s, 3.6 * s)), color: fur, tall: 2.4, bevel: 3, skin: 0.5, cast: 2 },
  ];
}

/** Estrella de cinco puntas. */
export const star = (cx, u, r, turn = 0) => within((x, y) => {
  const a = Math.atan2(x - cx, H - y - u) - turn;
  const m = Math.PI / 5;
  const k = Math.abs(((((a % (2 * m)) + 3 * m) % (2 * m))) - m);
  const d = Math.hypot(x - cx, H - y - u);
  // Distancia al lado que va de la punta (r) al hueco (0,45 r).
  const [ax, ay, bx, by] = [r, 0, r * 0.45 * Math.cos(m), r * 0.45 * Math.sin(m)];
  const px = d * Math.cos(k);
  const py = d * Math.sin(k);
  const len = Math.hypot(bx - ax, by - ay);
  return ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / len;
}, [cx - r, Y(u + r), cx + r, Y(u - r)], 1.6);

/** Una llama: panzona abajo y en punta. */
export const flame = (cx, u, r, h) => within((x, y) => {
  const t = (H - y - u) / h;
  const hw = t < 0.3 ? Math.sqrt(Math.max(0, 1 - ((0.3 - t) / 0.3) ** 2)) : Math.pow(clamp(1 - (t - 0.3) / 0.7), 0.85);
  return Math.min(r * hw - Math.abs(x - cx - 0.12 * r * Math.sin(t * 6)), H - y - u, u + h - (H - y)) * 0.8;
}, [cx - r * 1.2, Y(u + h), cx + r * 1.2, Y(u)]);

/** Nombre en azulejos blancos con letras azules. */
export function tileSign(cx, u, text, cap = 5.6, { color = '#24509a', bg = '#ece7da' } = {}) {
  const w = textWidth(text, cap) + 11;
  const h = cap + 8;
  const n = Math.round(w / h);
  const each = w / n;
  return [
    { d: letters(text, cap, cx, Y(u + h / 2) - cap / 2), color: rgb(color), h: () => 1.05, skin: 0.1, flat: true, shine: 0.5 },
    { d: cut(rect(cx - w / 2 + 1.3, u + 1.3, cx + w / 2 - 1.3, u + h - 1.3, 0.8), rect(cx - w / 2 + 2.1, u + 2.1, cx + w / 2 - 2.1, u + h - 2.1, 0.5)), color: rgb(color), h: () => 1.05, skin: 0, flat: true, shine: 0.5 },
    { d: join(0, ...Array.from({ length: n }, (_, i) => rect(cx - w / 2 + i * each + 0.2, u, cx - w / 2 + (i + 1) * each - 0.2, u + h, 0.5))), color: rgb(bg), tall: 1, bevel: 0.7, skin: 0.3, shine: 0.5, cast: 1.8 },
  ];
}

/** Puerta de hierro y vidrio de dos hojas (un edificio de departamentos o un hotel). */
export function ironDoor(cx, w, h, { rise = 0, color = '#26352f', seed = 1, trim = '#d9cdb2', border = 6, lit = '#ffd58a', step = 3, keystone = false, curls = true } = {}) {
  const [x0, x1] = [cx - w / 2, cx + w / 2];
  const hole = arch(x0, step, x1, step + h, rise);
  const iron = { color: rgb(color), tall: 1, bevel: 0.9, skin: 0.3, shine: 0.35, cast: 2 };
  const each = w / 2;
  const low = step + h * 0.24;
  const out = [
    { d: join(0, rect(cx - 3.4, step + h * 0.36, cx - 2, step + h * 0.6, 0.6), rect(cx + 2, step + h * 0.36, cx + 3.4, step + h * 0.6, 0.6)), color: hex('#d9a441'), tall: 1.3, bevel: 0.7, skin: 0, shine: 0.7, cast: 2 },
    { d: rect(x0 - 6, -2, x1 + 6, step, 0.9), color: painted('#cfc9bb', seed + 1, { damp: 0.1 }), tall: 1.6, bevel: 1.1, skin: 0.5, cast: 1.5, shine: 0.16 },
  ];
  if (keystone) out.push({ d: box(cx, Y(step + h + rise + border * 0.5), border * 0.8, border * 1.1, 0.8), color: painted(trim, seed + 2, { damp: 0 }), tall: 2.2, bevel: 1.4, skin: 0.6, cast: 2, shine: 0.05 });
  if (trim) out.push({ d: ring(arch(x0 - border, -2, x1 + border, step + h + (rise ? 0 : border), rise ? rise + border * 0.9 : 0), hole), color: painted(trim, seed + 3, { damp: 0.25 }), h: (x, y, d) => 1.9 * roundEdge(d, 1.4) + 0.5 * Math.cos(d * 2.2), skin: 0.6, cast: 4, shine: 0.05 });
  for (const dir of [-1, 1]) {
    const mid = cx + dir * each * 0.5;
    if (curls) {
      // Firuletes de hierro: aros y volutas en el medio de cada hoja.
      const rings = [0, 1, 2].map((i) => ring(blob(mid, low + 13 + i * 13.4, 4.6, 5.2), blob(mid, low + 13 + i * 13.4, 3.4, 4)));
      out.push({ ...iron, d: join(0, ...rings, rod(mid, low + 4, mid, step + h - 3, 0.55)) });
    }
    out.push({ ...iron, d: join(0, rod(mid - each * 0.24, low + 2, mid - each * 0.24, step + h, 0.6), rod(mid + each * 0.24, low + 2, mid + each * 0.24, step + h, 0.6)) });
    out.push({ ...leaf(mid - each / 2 + 0.4, step, mid + each / 2 - 0.4, low + 1, color, { rows: [[0.14, 0.86, 1]], seed: seed + dir }), shine: 0.3, cast: 1.6 });
  }
  const frame = join(0, cut(hole, grow(hole, -2.4)), rect(cx - 1.4, step, cx + 1.4, step + h + rise, 0.4), rect(x0, low, x1, low + 2, 0.4), both(rect(x0, step + h * 0.86, x1, step + h * 0.86 + 1.8, 0.4), hole));
  out.push({ ...iron, d: frame, tall: 1.3 });
  out.push(glass(hole, { color: '#5d7480', lit, seed }));
  return out;
}

/** Marquesina de hotel: alero con el nombre y lamparitas abajo. */
export function marquee(x0, x1, u, text, { bg = '#7a2430', fg = '#ffe7a8', seed = 1 } = {}) {
  const n = Math.round((x1 - x0) / 9);
  const bulbs = Array.from({ length: n }, (_, i) => blob(lerp(x0 + 5, x1 - 5, i / (n - 1)), u - 0.6, 1.5));
  return [
    { d: join(0, ...bulbs), color: hex('#ffefc0'), tall: 1.3, bevel: 1.4, skin: 0, shine: 0.6, glow: 0.35, lit: hex('#fff3cc') },
    ...sign(x0 + 5, x1 - 5, u + 2.6, u + 17.4, text, { bg, fg, edge: '#cf9b3c', cap: 9.4, seed, lit: fg, out: 3 }),
    { d: rect(x0, u, x1, u + 20, 1.6), color: painted('#cf9b3c', seed + 4, { damp: 0 }), tall: 3.4, bevel: 1.6, skin: 0.5, shine: 0.4, cast: 12 },
  ];
}

/** Murito con baranda, delante de un jardín. */
export function fence(x0, x1, { low = 17, top = 34, color = '#c46a3c', iron = '#2e2b33', seed = 1, posts = 2, material = null } = {}) {
  const paint = painted(color, seed, { damp: 0.35 });
  const n = Math.max(1, posts - 1);
  const xs = Array.from({ length: posts }, (_, i) => lerp(x0 + 5, x1 - 5, i / n));
  const t = trowel(seed + 4, 0.7);
  const body = material ?? { color: paint, h: (x, y) => t(x, y), skin: 0.5, shine: 0.05 };
  return [
    ...xs.flatMap((x) => [
      { d: rect(x - 6, top + 1, x + 6, top + 4.4, 1), color: material ? painted('#d9cbb0', seed + 1, { damp: 0 }) : (px, y) => lighter(paint(px, y), 0.12), tall: 1.8, bevel: 1.2, skin: 0.6, cast: 3, shine: 0.05 },
      { d: rect(x - 5, -2, x + 5, top + 2, 0.9), ...body, h: (px, y, d) => 2.2 * roundEdge(d, 1.4) + body.h(px, y, d), cast: 4 },
    ]),
    ...[0.42, 0.72, 0.98].map((k) => ({ d: rect(x0 + 4, lerp(low, top, k) - 1.5, x1 - 4, lerp(low, top, k), 0.6), color: rgb(iron), tall: 1, bevel: 0.7, skin: 0.3, shine: 0.3, cast: 3 })),
    { d: rect(x0, -2, x1, low, 0.9), ...body, h: (px, y, d) => 1.6 * roundEdge(d, 1.4) + body.h(px, y, d), cast: 4 },
  ];
}

/** Chimenea de ladrillo. */
export const chimney = (cx, u, h = 18) => [
  { d: rect(cx - 7, u + h - 3.6, cx + 7, u + h, 0.9), color: painted('#cbb99c', cx | 0, { damp: 0 }), tall: 1.9, bevel: 1.2, skin: 0.5, cast: 2.4 },
  { d: rect(cx - 5.4, u - 6, cx + 5.4, u + h - 2, 0.6), ...bricks({ seed: cx | 0, size: [7.4, 4] }), cast: 2 },
];

/** Losa que sobresale (el alerito de una casa baja). */
export const slab = (x0, x1, u, color = '#a9522c', { seed = 1, thick = 4.6, cast = 8 } = {}) => ({ d: rect(x0, u, x1, u + thick, 1.1), color: painted(color, seed, { damp: 0 }), tall: 2.6, bevel: 1.6, skin: 0.7, shine: 0.05, cast });

/** Canteros y macetitas colgadas de una baranda. */
export const hangingPots = (xs, u, seed) => xs.flatMap((x, i) => [
  ...bush(x, u + 6.4, 5.6, 3.6, seed + i * 3, { leaves: 16, size: 2.3, flowers: [['#e8527a'], ['#f4c93a'], ['#ffffff', '#f2c5d6']][i % 3], blooms: 4, drop: 5 }),
  { d: within((px, y) => { const up = H - y - u; return Math.min(lerp(3.2, 4.4, clamp(up / 6)) - Math.abs(px - x), up, 6 - up); }, [x - 4.5, Y(u + 6), x + 4.5, Y(u)]), color: painted('#bb5a36', seed + i, { damp: 0 }), tall: 1.7, bevel: 1.6, skin: 0.5, cast: 2 },
]);
