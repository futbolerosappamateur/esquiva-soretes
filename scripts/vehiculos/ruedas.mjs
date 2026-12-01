// Ruedas de un auto dibujado de perfil: dónde están y de qué tamaño.
//
// Se miran los bordes de abajo del dibujo: los neumáticos son lo más bajo y,
// debajo de la carrocería, se ve el arco inferior de cada uno. A ese arco se le
// ajusta un círculo (mínimos cuadrados) y se repite usando sólo la parte de
// abajo del círculo encontrado, donde nada de la carrocería se mete.
import { alphaAt, bbox } from './imagen.mjs';

/** Círculo por mínimos cuadrados (método de Kåsa): puntos [[x, y], ...] → { cx, cy, r }. */
export function fitCircle(points) {
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  let sxz = 0;
  let syz = 0;
  let sz = 0;
  const n = points.length;
  for (const [x, y] of points) {
    const z = x * x + y * y;
    sx += x;
    sy += y;
    sxx += x * x;
    syy += y * y;
    sxy += x * y;
    sxz += x * z;
    syz += y * z;
    sz += z;
  }
  // [sxx sxy sx][D]   [-sxz]
  // [sxy syy sy][E] = [-syz]
  // [sx  sy  n ][F]   [-sz ]
  const A = [
    [sxx, sxy, sx],
    [sxy, syy, sy],
    [sx, sy, n],
  ];
  const B = [-sxz, -syz, -sz];
  const sol = solve3(A, B);
  if (!sol) return null;
  const [D, E, F] = sol;
  const cx = -D / 2;
  const cy = -E / 2;
  const r2 = cx * cx + cy * cy - F;
  return r2 > 0 ? { cx, cy, r: Math.sqrt(r2) } : null;
}

function solve3(A, B) {
  const m = A.map((row, i) => [...row, B[i]]);
  for (let c = 0; c < 3; c++) {
    let p = c;
    for (let r = c + 1; r < 3; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    if (Math.abs(m[p][c]) < 1e-9) return null;
    [m[c], m[p]] = [m[p], m[c]];
    for (let r = 0; r < 3; r++) {
      if (r === c) continue;
      const f = m[r][c] / m[c][c];
      for (let k = c; k < 4; k++) m[r][k] -= f * m[c][k];
    }
  }
  return [m[0][3] / m[0][0], m[1][3] / m[1][1], m[2][3] / m[2][2]];
}

/**
 * Sombra pintada en el piso: gris claro, sin color. Los neumáticos son
 * oscuros, así que nunca se confunden (las tazas claras quedan más arriba).
 */
export function isFloorShadow(img, x, y) {
  const i = (y * img.w + x) * 4;
  const r = img.data[i];
  const g = img.data[i + 1];
  const b = img.data[i + 2];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max - min < 34 && (r + g + b) / 3 > 125;
}

/** Fila más baja con dibujo sólido de cada columna (-1 si no hay), sin contar la sombra del piso. */
export function bottomProfile(img, minAlpha = 240, shadow = true) {
  const b = new Int32Array(img.w).fill(-1);
  const bb = bbox(img, minAlpha);
  const floorZone = bb && shadow ? bb.y + bb.h * 0.72 : img.h;
  for (let x = 0; x < img.w; x++) {
    for (let y = img.h - 1; y >= 0; y--) {
      if (alphaAt(img, x, y) >= minAlpha && !(y > floorZone && isFloorShadow(img, x, y))) {
        b[x] = y;
        break;
      }
    }
  }
  return b;
}

/**
 * Busca las dos ruedas. Devuelve [{ cx, cy, r }] ordenadas de izquierda a
 * derecha, o null si no las encuentra (entonces van a mano en la configuración).
 */
export function findWheels(img) {
  let best = null;
  for (const variant of VARIANTS) {
    const w = findWheelsWith(img, variant);
    if (w && (!best || w.score < best.score)) best = w;
  }
  return best && best.score < 0.6 ? best.wheels : null;
}

/** Variantes de la búsqueda: umbral de alfa, sombra del piso y apoyo plano. */
export const VARIANTS = [
  { minAlpha: 128, shadow: false, flat: false },
  { minAlpha: 240, shadow: true, flat: false },
  { minAlpha: 240, shadow: true, flat: true },
  { minAlpha: 128, shadow: true, flat: true },
];

export function findWheelsWith(img, { minAlpha, shadow, flat }) {
  const bb = bbox(img, minAlpha);
  if (!bb) return null;
  const b = bottomProfile(img, minAlpha, shadow);
  let yb = -1;
  for (let x = bb.x; x < bb.x + bb.w; x++) yb = Math.max(yb, b[x]);
  // Alto del auto sin la sombra (para las proporciones de abajo).
  bb.h = yb - bb.y + 1;
  // Columnas apoyadas en el piso (con tolerancia creciente si el dibujo tiene los neumáticos un poco desparejos).
  let runs = [];
  for (const frac of [0.03, 0.05, 0.08]) {
    const tol = Math.max(2, Math.round(bb.h * frac));
    runs = [];
    let cur = null;
    for (let x = bb.x; x < bb.x + bb.w; x++) {
      if (b[x] >= yb - tol) {
        if (cur && x - cur.x1 <= 3) cur.x1 = x;
        else {
          cur = { x0: x, x1: x };
          runs.push(cur);
        }
      }
    }
    // Dos apoyos bien separados.
    const far = runs.filter((r) => r.x1 - r.x0 >= 2);
    if (far.length >= 2 && far[far.length - 1].x0 - far[0].x1 > bb.w * 0.25) {
      runs = far;
      break;
    }
  }
  if (runs.length < 2) return null;
  // El de más a la izquierda y el de más a la derecha (los del medio serían el piso de la carrocería).
  const chosen = [runs[0], runs[runs.length - 1]];
  const wheels = [];
  for (const run of chosen) {
    let cx = (run.x0 + run.x1) / 2;
    let r = bb.h * 0.17;
    let cy = yb - r;
    let fit = null;
    for (let it = 0; it < 6; it++) {
      const pts = [];
      for (let x = Math.floor(cx - r * 1.1); x <= Math.ceil(cx + r * 1.1); x++) {
        if (x < 0 || x >= img.w || b[x] < 0) continue;
        // Sólo la parte baja del arco (±56° desde abajo): ahí no se mete la carrocería.
        // Sin la parte plana de apoyo (los neumáticos de plastilina vienen aplastados contra el piso).
        if (b[x] > cy + r * 0.55 && (!flat || b[x] < yb - 1)) pts.push([x, b[x] + 0.5]);
      }
      if (pts.length < 6) break;
      const f = fitCircle(pts);
      if (!f || f.r < bb.h * 0.06 || f.r > bb.h * 0.4) break;
      fit = f;
      cx = f.cx;
      cy = f.cy;
      r = f.r;
    }
    if (!fit) return null;
    // Error medio del ajuste (en fracciones del radio) con los puntos de la parte baja.
    let err = 0;
    let n = 0;
    for (let x = Math.floor(fit.cx - fit.r * 0.8); x <= Math.ceil(fit.cx + fit.r * 0.8); x++) {
      if (x < 0 || x >= img.w || b[x] < 0 || b[x] <= fit.cy + fit.r * 0.55) continue;
      err += Math.abs(Math.hypot(x - fit.cx, b[x] + 0.5 - fit.cy) - fit.r);
      n++;
    }
    wheels.push({ cx: fit.cx, cy: fit.cy, r: fit.r, err: n ? err / n / fit.r : 1 });
  }
  wheels.sort((a, b) => a.cx - b.cx);
  const [a, c] = wheels;
  // Coherencia: dos ruedas parecidas, a la misma altura, de un tamaño razonable y bien ajustadas.
  const h = bb.h;
  const sizeOk = wheels.every((w) => w.r > h * 0.1 && w.r < h * 0.32);
  const score = Math.abs(Math.log(a.r / c.r)) + (Math.abs(a.cy - c.cy) / h) * 2 + (a.err + c.err) * 4 + (sizeOk ? 0 : 1);
  return { wheels: wheels.map(({ cx, cy, r }) => ({ cx, cy, r })), score };
}

/**
 * Semejanza que lleva las ruedas de un cuadro a las del cuadro base:
 * destino = s·R(rot)·origen + t.
 */
export function similarityFrom(from, to) {
  const [p1, p2] = from;
  const [q1, q2] = to;
  const vx = p2.cx - p1.cx;
  const vy = p2.cy - p1.cy;
  const ux = q2.cx - q1.cx;
  const uy = q2.cy - q1.cy;
  const s = Math.hypot(ux, uy) / Math.hypot(vx, vy);
  const rot = Math.atan2(uy, ux) - Math.atan2(vy, vx);
  const c = Math.cos(rot);
  const sn = Math.sin(rot);
  const tx = q1.cx - s * (c * p1.cx - sn * p1.cy);
  const ty = q1.cy - s * (sn * p1.cx + c * p1.cy);
  return { s, rot, tx, ty };
}

/**
 * Centro exacto de una rueda: llanta, taza y neumático son anillos
 * concéntricos, así que alrededor del centro verdadero cada círculo tiene un
 * color parejo. Se busca cerca del centro aproximado el punto con menos
 * variación a lo largo de los círculos (sólo los de adentro, que la
 * carrocería no tapa). Después se mide el radio desde ahí: hasta dónde llega
 * el neumático hacia abajo y a los costados.
 */
export function refineWheel(img, w, { inner = 0.62, search = 0.1, useDark = false } = {}) {
  const lum = (x, y) => {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= img.w || yi >= img.h) return null;
    const i = (yi * img.w + xi) * 4;
    if (img.data[i + 3] < 128) return null;
    return [img.data[i], img.data[i + 1], img.data[i + 2]];
  };
  const N = 40;
  const radii = [];
  for (let r = Math.max(2, w.r * 0.12); r <= w.r * inner; r += Math.max(1, w.r * 0.04)) radii.push(r);
  const cost = (cx, cy) => {
    let total = 0;
    for (const r of radii) {
      let s = [0, 0, 0];
      let s2 = 0;
      let n = 0;
      const vals = [];
      for (let k = 0; k < N; k++) {
        const a = (k / N) * Math.PI * 2;
        const p = lum(cx + r * Math.cos(a), cy + r * Math.sin(a));
        if (!p) {
          total += 2000;
          continue;
        }
        vals.push(p);
        s = [s[0] + p[0], s[1] + p[1], s[2] + p[2]];
        n++;
      }
      if (!n) continue;
      const m = [s[0] / n, s[1] / n, s[2] / n];
      for (const p of vals) s2 += (p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2 + (p[2] - m[2]) ** 2;
      total += s2 / n;
    }
    // El neumático (oscuro) rodea la llanta: abajo, cerca del borde, tiene que haber goma.
    let dark = 0;
    let nd = 0;
    for (let k = 0; k < 12; k++) {
      const a = Math.PI * (0.18 + (0.64 * k) / 11);
      const p = lum(cx + w.r * 0.86 * Math.cos(a), cy + w.r * 0.86 * Math.sin(a));
      dark += p ? (p[0] + p[1] + p[2]) / 3 : 255;
      nd++;
    }
    return total / radii.length + (useDark ? Math.max(0, dark / nd - 70) * 40 : 0);
  };
  let best = { cx: w.cx, cy: w.cy, c: cost(w.cx, w.cy) };
  const span = Math.round(w.r * search);
  // Grueso (cada 2 píxeles) y después fino alrededor del mejor.
  for (let dy = -span; dy <= span; dy += 2) {
    for (let dx = -span; dx <= span; dx += 2) {
      const c = cost(w.cx + dx, w.cy + dy);
      if (c < best.c) best = { cx: w.cx + dx, cy: w.cy + dy, c };
    }
  }
  const coarse = { ...best };
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const c = cost(coarse.cx + dx, coarse.cy + dy);
      if (c < best.c) best = { cx: coarse.cx + dx, cy: coarse.cy + dy, c };
    }
  }
  // Medio píxel más fino.
  for (let dy = -1; dy <= 1; dy += 0.5) {
    for (let dx = -1; dx <= 1; dx += 0.5) {
      const c = cost(best.cx + dx, best.cy + dy);
      if (c < best.c) best = { cx: best.cx + dx, cy: best.cy + dy, c };
    }
  }
  // Radio: hasta dónde llega lo sólido hacia abajo y en diagonal (sin la sombra del piso).
  const reach = (angle) => {
    for (let d = w.r * 0.5; d < w.r * 1.6; d += 0.5) {
      const x = Math.round(best.cx + d * Math.cos(angle));
      const y = Math.round(best.cy + d * Math.sin(angle));
      if (x < 0 || y < 0 || x >= img.w || y >= img.h) return d;
      const i = (y * img.w + x) * 4;
      if (img.data[i + 3] < 128 || isFloorShadow(img, x, y)) return d;
    }
    return null;
  };
  const ds = [Math.PI / 2, Math.PI / 2 - 0.35, Math.PI / 2 + 0.35, Math.PI / 2 - 0.7, Math.PI / 2 + 0.7].map(reach).filter((d) => d !== null);
  ds.sort((a, b) => a - b);
  const r = ds.length ? ds[Math.floor(ds.length / 2)] : w.r;
  return { cx: best.cx, cy: best.cy, r, bottom: best.cy + (reach(Math.PI / 2) ?? r) };
}

/**
 * Ruedas por la transformada de Hough: cada borde de la parte de abajo del
 * auto "vota" por los puntos que estarían a una distancia razonable en la
 * dirección de su gradiente. Los círculos completos (el borde entre la taza
 * clara y el neumático oscuro, que la carrocería nunca tapa) juntan muchos
 * votos en su centro. Se toman los dos picos más fuertes, bien separados, y
 * se afinan con la simetría (refineWheel). El radio del neumático es la
 * distancia del centro al piso (lo más bajo y sólido debajo del eje).
 */
export function houghWheels(img, { minAlpha = 200 } = {}) {
  const bb = bbox(img, minAlpha);
  if (!bb) return null;
  const prof = bottomProfile(img, minAlpha, true);
  let yb = -1;
  for (let x = bb.x; x < bb.x + bb.w; x++) yb = Math.max(yb, prof[x]);
  const h = yb - bb.y + 1;
  const y0 = Math.max(0, Math.round(yb - h * 0.55));
  const W = img.w;
  const H = yb + 1;
  const L = new Float32Array(W * H);
  for (let y = y0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const a = img.data[i + 3] / 255;
      // Sobre transparente cuenta como oscuro medio (el borde de afuera del neumático también vota).
      L[y * W + x] = ((img.data[i] + img.data[i + 1] + img.data[i + 2]) / 3) * a + 90 * (1 - a);
    }
  }
  const acc = new Float32Array(W * H);
  const rmin = Math.max(3, h * 0.05);
  const rmax = h * 0.2;
  const mags = [];
  const edges = [];
  for (let y = y0 + 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const gx = L[(y - 1) * W + x + 1] + 2 * L[y * W + x + 1] + L[(y + 1) * W + x + 1] - L[(y - 1) * W + x - 1] - 2 * L[y * W + x - 1] - L[(y + 1) * W + x - 1];
      const gy = L[(y + 1) * W + x - 1] + 2 * L[(y + 1) * W + x] + L[(y + 1) * W + x + 1] - L[(y - 1) * W + x - 1] - 2 * L[(y - 1) * W + x] - L[(y - 1) * W + x + 1];
      const m = Math.hypot(gx, gy);
      if (m > 60) {
        edges.push([x, y, gx / m, gy / m, m]);
        mags.push(m);
      }
    }
  }
  mags.sort((a, b) => b - a);
  const cut = mags[Math.floor(mags.length * 0.3)] ?? 0;
  for (const [x, y, nx, ny, m] of edges) {
    if (m < cut) continue;
    for (const sgn of [1, -1]) {
      for (let r = rmin; r <= rmax; r += 1) {
        const cx = Math.round(x + sgn * nx * r);
        const cy = Math.round(y + sgn * ny * r);
        if (cx < 0 || cy < y0 || cx >= W || cy >= H) continue;
        acc[cy * W + cx] += 1;
      }
    }
  }
  // Suavizado del acumulador (los votos de un mismo centro caen en 2–3 píxeles).
  const sm = new Float32Array(W * H);
  for (let y = y0 + 2; y < H - 2; y++) {
    for (let x = 2; x < W - 2; x++) {
      let s = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) s += acc[(y + dy) * W + x + dx];
      sm[y * W + x] = s;
    }
  }
  // Los centros de las ruedas: en la franja de abajo (entre el 15 % y el 45 % del alto, medido desde el piso).
  const peaks = [];
  const yLo = Math.round(yb - h * 0.45);
  const yHi = Math.round(yb - h * 0.08);
  for (let pass = 0; pass < 2; pass++) {
    let best = null;
    for (let y = Math.max(y0, yLo); y <= yHi; y++) {
      for (let x = bb.x; x < bb.x + bb.w; x++) {
        const v = sm[y * W + x];
        if (best && v <= best.v) continue;
        if (peaks.some((p) => Math.abs(p.cx - x) < bb.w * 0.25)) continue;
        best = { cx: x, cy: y, v };
      }
    }
    if (best) peaks.push(best);
  }
  if (peaks.length < 2) return null;
  const wheels = peaks
    .map((p) => {
      // Radio aproximado: del centro al piso debajo del eje.
      const ground = prof[Math.round(p.cx)] > 0 ? prof[Math.round(p.cx)] : yb;
      const r0 = Math.max(rmin * 1.5, ground - p.cy);
      const f = refineWheel(img, { cx: p.cx, cy: p.cy, r: r0 }, { search: 0.08 });
      const g = prof[Math.round(f.cx)] > 0 ? prof[Math.round(f.cx)] : yb;
      return { cx: f.cx, cy: f.cy, r: Math.max(rmin, g + 0.5 - f.cy) };
    })
    .sort((a, b) => a.cx - b.cx);
  return wheels;
}

/**
 * Forma de la llanta alrededor de un centro aproximado: desde el centro se
 * camina hacia los cuatro lados hasta el último píxel claro antes del
 * neumático (la llanta es clara y el neumático oscuro; con rayos, se
 * atraviesan los huecos). Devuelve el centro de la elipse de la llanta y sus
 * semiejes: en los autos dibujados de tres cuartos la llanta es una elipse más
 * angosta que alta (aspect = a / b < 1).
 */
export function rimShape(img, w) {
  const lum = (x, y) => {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= img.w || yi >= img.h) return null;
    const i = (yi * img.w + xi) * 4;
    if (img.data[i + 3] < 128) return null;
    return (img.data[i] + img.data[i + 1] + img.data[i + 2]) / 3;
  };
  let c = { cx: w.cx, cy: w.cy };
  let shape = null;
  for (let it = 0; it < 3; it++) {
    const ray = (dx, dy) => {
      const vals = [];
      for (let d = 0; d < w.r * 0.98; d += 0.5) vals.push([d, lum(c.cx + dx * d, c.cy + dy * d)]);
      const ls = vals.map((v) => v[1]).filter((v) => v !== null).sort((a, b) => a - b);
      if (ls.length < 6) return w.r * 0.6;
      const dark = ls[Math.floor(ls.length * 0.15)];
      const light = ls[Math.floor(ls.length * 0.85)];
      const t = (dark + light) / 2;
      let far = 0;
      for (const [d, l] of vals) if (l !== null && l > t) far = d;
      return Math.max(far, 2);
    };
    const left = ray(-1, 0);
    const right = ray(1, 0);
    const up = ray(0, -1);
    const down = ray(0, 1);
    const cx = c.cx + (right - left) / 2;
    const cy = c.cy + (down - up) / 2;
    shape = { cx, cy, a: (left + right) / 2, b: (up + down) / 2 };
    if (Math.hypot(cx - c.cx, cy - c.cy) < 0.6) break;
    c = { cx, cy };
  }
  return { ...shape, aspect: shape.a / shape.b };
}
