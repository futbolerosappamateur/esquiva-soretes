// Herramientas de imagen para los conversores de vehículos y objetos urbanos
// (sin dependencias: pngjs para leer y escribir). Las imágenes son
// { w, h, data: Uint8ClampedArray RGBA } con alfa sin premultiplicar.
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

export const blank = (w, h) => ({ w, h, data: new Uint8ClampedArray(w * h * 4) });

export function load(file) {
  const png = PNG.sync.read(fs.readFileSync(file));
  return { w: png.width, h: png.height, data: new Uint8ClampedArray(png.data), hasAlpha: png.alpha };
}

export function save(img, file) {
  const png = new PNG({ width: img.w, height: img.h });
  png.data = Buffer.from(img.data.buffer, img.data.byteOffset, img.data.byteLength);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, PNG.sync.write(png, { deflateLevel: 9 }));
}

export function crop(img, x, y, w, h) {
  const out = blank(w, h);
  for (let yy = 0; yy < h; yy++) {
    const sy = y + yy;
    if (sy < 0 || sy >= img.h) continue;
    for (let xx = 0; xx < w; xx++) {
      const sx = x + xx;
      if (sx < 0 || sx >= img.w) continue;
      const s = (sy * img.w + sx) * 4;
      const d = (yy * w + xx) * 4;
      out.data[d] = img.data[s];
      out.data[d + 1] = img.data[s + 1];
      out.data[d + 2] = img.data[s + 2];
      out.data[d + 3] = img.data[s + 3];
    }
  }
  return out;
}

export function flipX(img) {
  const out = blank(img.w, img.h);
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      const s = (y * img.w + x) * 4;
      const d = (y * img.w + (img.w - 1 - x)) * 4;
      for (let k = 0; k < 4; k++) out.data[d + k] = img.data[s + k];
    }
  }
  return out;
}

/** Copia `src` sobre `dst` en (x, y), reemplazando (sin mezclar). */
export function blit(dst, src, x, y) {
  for (let yy = 0; yy < src.h; yy++) {
    const dy = y + yy;
    if (dy < 0 || dy >= dst.h) continue;
    for (let xx = 0; xx < src.w; xx++) {
      const dx = x + xx;
      if (dx < 0 || dx >= dst.w) continue;
      const s = (yy * src.w + xx) * 4;
      const d = (dy * dst.w + dx) * 4;
      for (let k = 0; k < 4; k++) dst.data[d + k] = src.data[s + k];
    }
  }
}

/** Dibuja `src` sobre `dst` mezclando por alfa (para las imágenes de control). */
export function over(dst, src, x, y) {
  for (let yy = 0; yy < src.h; yy++) {
    const dy = y + yy;
    if (dy < 0 || dy >= dst.h) continue;
    for (let xx = 0; xx < src.w; xx++) {
      const dx = x + xx;
      if (dx < 0 || dx >= dst.w) continue;
      const s = (yy * src.w + xx) * 4;
      const d = (dy * dst.w + dx) * 4;
      const a = src.data[s + 3] / 255;
      if (a <= 0) continue;
      const da = dst.data[d + 3] / 255;
      const oa = a + da * (1 - a);
      for (let k = 0; k < 3; k++) dst.data[d + k] = (src.data[s + k] * a + dst.data[d + k] * da * (1 - a)) / Math.max(oa, 1e-6);
      dst.data[d + 3] = oa * 255;
    }
  }
}

export function fill(img, rgba) {
  for (let i = 0; i < img.data.length; i += 4) for (let k = 0; k < 4; k++) img.data[i + k] = rgba[k];
  return img;
}

export const alphaAt = (img, x, y) => (x < 0 || y < 0 || x >= img.w || y >= img.h ? 0 : img.data[(y * img.w + x) * 4 + 3]);

/** Caja de lo visible (alfa >= min). */
export function bbox(img, min = 1) {
  let x0 = img.w;
  let y0 = img.h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      if (img.data[(y * img.w + x) * 4 + 3] < min) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// ------------------------------------------------------------------ limpieza

/**
 * Los "quitar fondo" dejan una bruma casi invisible (alfa 1 a 3) llena de
 * colores y, en los bordes, píxeles a medias teñidos del fondo original (rojo,
 * amarillo, celeste, blanco). Se borra lo que tiene menos de `minAlpha` y los
 * bordes toman el color de los píxeles sólidos de al lado.
 */
export function cleanAlpha(img, { minAlpha = 40, solid = 235, radius = 2 } = {}) {
  const { w, h, data } = img;
  for (let i = 3; i < data.length; i += 4) if (data[i] < minAlpha) data[i - 3] = data[i - 2] = data[i - 1] = data[i] = 0;
  const src = new Uint8ClampedArray(data);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = src[i + 3];
      if (a === 0 || a >= solid) continue;
      let r = 0;
      let g = 0;
      let b = 0;
      let wt = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w || (dx === 0 && dy === 0)) continue;
          const j = (ny * w + nx) * 4;
          if (src[j + 3] < solid) continue;
          const k = 1 / (dx * dx + dy * dy);
          r += src[j] * k;
          g += src[j + 1] * k;
          b += src[j + 2] * k;
          wt += k;
        }
      }
      if (wt > 0) {
        data[i] = r / wt;
        data[i + 1] = g / wt;
        data[i + 2] = b / wt;
      } else if (a < 140) {
        // Píxel a medias suelto, sin nada sólido cerca: es resto del fondo.
        data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0;
      }
    }
  }
  return img;
}

/** Componentes conexas (alfa > 0, 8 vecinos). Devuelve etiquetas y cajas. */
export function components(img) {
  const { w, h, data } = img;
  const label = new Int32Array(w * h);
  const comps = [];
  const stack = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const start = y * w + x;
      if (label[start] || data[start * 4 + 3] === 0) continue;
      const c = { id: comps.length + 1, x0: x, y0: y, x1: x, y1: y, area: 0 };
      label[start] = c.id;
      stack.push(start);
      while (stack.length) {
        const j = stack.pop();
        const jx = j % w;
        const jy = (j - jx) / w;
        c.area++;
        if (jx < c.x0) c.x0 = jx;
        if (jx > c.x1) c.x1 = jx;
        if (jy < c.y0) c.y0 = jy;
        if (jy > c.y1) c.y1 = jy;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = jy + dy;
          if (ny < 0 || ny >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = jx + dx;
            if (nx < 0 || nx >= w) continue;
            const k = ny * w + nx;
            if (label[k] || data[k * 4 + 3] === 0) continue;
            label[k] = c.id;
            stack.push(k);
          }
        }
      }
      comps.push(c);
    }
  }
  return { label, comps };
}

/**
 * Se queda con el dibujo principal (la componente más grande) y las partes
 * sueltas que están cerca y no son motitas: chispas, marcas de movimiento, una
 * mano que asoma. Lo demás (polvo lejano, restos) se borra.
 */
export function keepMain(img, { minArea = 40, gap = 0.06, keepFar = false } = {}) {
  const { label, comps } = components(img);
  if (!comps.length) return img;
  const main = comps.reduce((a, b) => (b.area > a.area ? b : a));
  const gx = Math.round((main.x1 - main.x0) * gap);
  const keep = new Set([main.id]);
  for (const c of comps) {
    if (c === main || c.area < minArea) continue;
    const near = c.x1 >= main.x0 - gx && c.x0 <= main.x1 + gx && c.y1 >= main.y0 - gx && c.y0 <= main.y1 + gx;
    if (near || keepFar) keep.add(c.id);
  }
  for (let i = 0; i < label.length; i++) {
    if (label[i] && !keep.has(label[i])) img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = img.data[i * 4 + 3] = 0;
  }
  return img;
}

/** Borra rectángulos [x0, y0, x1, y1] (humo de escape pegado, sombras, polvo). */
export function erase(img, rects = []) {
  for (const [x0, y0, x1, y1] of rects) {
    for (let y = Math.max(0, y0); y < Math.min(img.h, y1); y++) {
      for (let x = Math.max(0, x0); x < Math.min(img.w, x1); x++) img.data[(y * img.w + x) * 4 + 3] = 0;
    }
  }
  return img;
}

// ------------------------------------------------------------------ escala

/** Achica (o agranda) promediando con alfa premultiplicado; devuelve una imagen nueva. */
export function resample(img, scale) {
  const ow = Math.max(1, Math.round(img.w * scale));
  const oh = Math.max(1, Math.round(img.h * scale));
  if (scale >= 1) return resampleBilinear(img, ow, oh);
  const out = blank(ow, oh);
  const inv = img.w / ow;
  const invY = img.h / oh;
  for (let oy = 0; oy < oh; oy++) {
    const fy0 = oy * invY;
    const fy1 = fy0 + invY;
    for (let ox = 0; ox < ow; ox++) {
      const fx0 = ox * inv;
      const fx1 = fx0 + inv;
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let area = 0;
      for (let y = Math.floor(fy0); y < Math.ceil(fy1); y++) {
        const wy = Math.min(fy1, y + 1) - Math.max(fy0, y);
        if (wy <= 0 || y >= img.h) continue;
        for (let x = Math.floor(fx0); x < Math.ceil(fx1); x++) {
          const wx = Math.min(fx1, x + 1) - Math.max(fx0, x);
          if (wx <= 0 || x >= img.w) continue;
          const wgt = wx * wy;
          area += wgt;
          const i = (y * img.w + x) * 4;
          const al = img.data[i + 3] / 255;
          r += img.data[i] * al * wgt;
          g += img.data[i + 1] * al * wgt;
          b += img.data[i + 2] * al * wgt;
          a += al * wgt;
        }
      }
      const k = (oy * ow + ox) * 4;
      if (a > 0) {
        out.data[k] = r / a;
        out.data[k + 1] = g / a;
        out.data[k + 2] = b / a;
      }
      out.data[k + 3] = area > 0 ? (a / area) * 255 : 0;
    }
  }
  return out;
}

function resampleBilinear(img, ow, oh) {
  const out = blank(ow, oh);
  const sx = img.w / ow;
  const sy = img.h / oh;
  for (let y = 0; y < oh; y++) {
    for (let x = 0; x < ow; x++) {
      const p = sampleBilinear(img, (x + 0.5) * sx - 0.5, (y + 0.5) * sy - 0.5);
      const k = (y * ow + x) * 4;
      out.data[k] = p[0];
      out.data[k + 1] = p[1];
      out.data[k + 2] = p[2];
      out.data[k + 3] = p[3];
    }
  }
  return out;
}

/** Muestra bilineal con alfa premultiplicado (fuera de la imagen: transparente). */
export function sampleBilinear(img, fx, fy) {
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  let r = 0;
  let g = 0;
  let b = 0;
  let a = 0;
  for (let j = 0; j < 2; j++) {
    const y = y0 + j;
    const wy = j ? ty : 1 - ty;
    if (y < 0 || y >= img.h || wy === 0) continue;
    for (let i = 0; i < 2; i++) {
      const x = x0 + i;
      const wx = i ? tx : 1 - tx;
      if (x < 0 || x >= img.w || wx === 0) continue;
      const k = (y * img.w + x) * 4;
      const al = (img.data[k + 3] / 255) * wx * wy;
      r += img.data[k] * al;
      g += img.data[k + 1] * al;
      b += img.data[k + 2] * al;
      a += al;
    }
  }
  return a > 0 ? [r / a, g / a, b / a, a * 255] : [0, 0, 0, 0];
}

/**
 * Lleva `img` a las coordenadas de otra imagen con una semejanza
 * (escala s, giro rot, traslación): destino = s·R·origen + t.
 */
export function warpSimilarity(img, outW, outH, { s, rot, tx, ty }) {
  const out = blank(outW, outH);
  const c = Math.cos(rot);
  const sn = Math.sin(rot);
  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      // Inversa: origen = R⁻¹·(destino − t) / s.
      const dx = x - tx;
      const dy = y - ty;
      const ox = (c * dx + sn * dy) / s;
      const oy = (-sn * dx + c * dy) / s;
      const p = sampleBilinear(img, ox, oy);
      const k = (y * outW + x) * 4;
      out.data[k] = p[0];
      out.data[k + 1] = p[1];
      out.data[k + 2] = p[2];
      out.data[k + 3] = p[3];
    }
  }
  return out;
}

/** Desenfoque de caja (sobre el color premultiplicado) para comparar cuadros. */
export function boxBlurPremul(img, r) {
  const { w, h, data } = img;
  const src = new Float32Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const a = data[i * 4 + 3] / 255;
    src[i * 4] = data[i * 4] * a;
    src[i * 4 + 1] = data[i * 4 + 1] * a;
    src[i * 4 + 2] = data[i * 4 + 2] * a;
    src[i * 4 + 3] = data[i * 4 + 3];
  }
  const tmp = new Float32Array(w * h * 4);
  const out = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const acc = [0, 0, 0, 0];
      let n = 0;
      for (let k = -r; k <= r; k++) {
        const xx = x + k;
        if (xx < 0 || xx >= w) continue;
        const i = (y * w + xx) * 4;
        acc[0] += src[i];
        acc[1] += src[i + 1];
        acc[2] += src[i + 2];
        acc[3] += src[i + 3];
        n++;
      }
      const o = (y * w + x) * 4;
      for (let c = 0; c < 4; c++) tmp[o + c] = acc[c] / n;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const acc = [0, 0, 0, 0];
      let n = 0;
      for (let k = -r; k <= r; k++) {
        const yy = y + k;
        if (yy < 0 || yy >= h) continue;
        const i = (yy * w + x) * 4;
        acc[0] += tmp[i];
        acc[1] += tmp[i + 1];
        acc[2] += tmp[i + 2];
        acc[3] += tmp[i + 3];
        n++;
      }
      const o = (y * w + x) * 4;
      for (let c = 0; c < 4; c++) out[o + c] = acc[c] / n;
    }
  }
  return out;
}

/**
 * Desenfoque suave (tres pasadas de caja de radio `r`, casi una campana) sobre
 * el color premultiplicado; devuelve una imagen nueva. Lo que cae fuera de la
 * imagen cuenta como transparente: conviene dejarle 3·r píxeles de margen.
 */
export function softBlur(img, r) {
  const { w, h, data } = img;
  let cur = new Float32Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const a = data[i * 4 + 3] / 255;
    cur[i * 4] = data[i * 4] * a;
    cur[i * 4 + 1] = data[i * 4 + 1] * a;
    cur[i * 4 + 2] = data[i * 4 + 2] * a;
    cur[i * 4 + 3] = data[i * 4 + 3];
  }
  const pass = (src, dx, dy) => {
    const dst = new Float32Array(w * h * 4);
    const n = 2 * r + 1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let c0 = 0;
        let c1 = 0;
        let c2 = 0;
        let c3 = 0;
        for (let k = -r; k <= r; k++) {
          const xx = x + k * dx;
          const yy = y + k * dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const i = (yy * w + xx) * 4;
          c0 += src[i];
          c1 += src[i + 1];
          c2 += src[i + 2];
          c3 += src[i + 3];
        }
        const o = (y * w + x) * 4;
        dst[o] = c0 / n;
        dst[o + 1] = c1 / n;
        dst[o + 2] = c2 / n;
        dst[o + 3] = c3 / n;
      }
    }
    return dst;
  };
  for (let k = 0; k < 3; k++) cur = pass(pass(cur, 1, 0), 0, 1);
  const out = blank(w, h);
  for (let i = 0; i < w * h; i++) {
    const a = cur[i * 4 + 3] / 255;
    if (a > 0.004) {
      out.data[i * 4] = cur[i * 4] / a;
      out.data[i * 4 + 1] = cur[i * 4 + 1] / a;
      out.data[i * 4 + 2] = cur[i * 4 + 2] / a;
    }
    out.data[i * 4 + 3] = cur[i * 4 + 3];
  }
  return out;
}

// ------------------------------------------------------------- máscaras

export function erode(mask, w, h, r) {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let ok = 1;
      for (let dy = -r; dy <= r && ok; dy++) {
        for (let dx = -r; dx <= r && ok; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h || !mask[yy * w + xx]) ok = 0;
        }
      }
      out[y * w + x] = ok;
    }
  }
  return out;
}

export function dilate(mask, w, h, r) {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy > r * r + r) continue;
          const xx = x + dx;
          const yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < w && yy < h) out[yy * w + xx] = 1;
        }
      }
    }
  }
  return out;
}

/** Borde suave: distancia (aprox.) al exterior de la máscara, de 0 a 1 en `r` píxeles. */
export function feather(mask, w, h, r) {
  const out = new Float32Array(w * h);
  let cur = mask;
  for (let i = 0; i < w * h; i++) out[i] = mask[i] ? 1 / (r + 1) : 0;
  for (let k = 1; k <= r; k++) {
    cur = erode(cur, w, h, 1);
    for (let i = 0; i < w * h; i++) if (cur[i]) out[i] = (k + 1) / (r + 1);
  }
  return out;
}

// ------------------------------------------------------------------ atlas

/** Empaquetado en estantes: frames [{ name, img }] → { atlas, rects }. */
export function pack(frames, maxW = 2048, pad = 2) {
  const sorted = [...frames].sort((a, b) => b.img.h - a.img.h);
  const rects = {};
  let x = pad;
  let y = pad;
  let shelf = 0;
  let width = 0;
  for (const f of sorted) {
    if (x + f.img.w + pad > maxW) {
      x = pad;
      y += shelf + pad;
      shelf = 0;
    }
    rects[f.name] = { x, y, w: f.img.w, h: f.img.h };
    x += f.img.w + pad;
    shelf = Math.max(shelf, f.img.h);
    width = Math.max(width, x);
  }
  const height = y + shelf + pad;
  const atlas = blank(width, height);
  for (const f of frames) blit(atlas, f.img, rects[f.name].x, rects[f.name].y);
  return { atlas, rects };
}

/**
 * Atlas de Phaser (JSON hash) con la escala de dibujo en meta.displayScale.
 * meta.smooth: son dibujos con sombreado (plastilina), así que el juego los
 * filtra suave en vez de por píxeles (ver applySmoothFilter en AssetLoader.ts).
 */
export function phaserAtlas(imageName, atlas, rects, displayScale) {
  const frames = {};
  for (const [name, r] of Object.entries(rects)) {
    frames[name] = {
      frame: { x: r.x, y: r.y, w: r.w, h: r.h },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: r.w, h: r.h },
      sourceSize: { w: r.w, h: r.h },
    };
  }
  return { frames, meta: { image: imageName, size: { w: atlas.w, h: atlas.h }, scale: '1', displayScale, smooth: true } };
}
