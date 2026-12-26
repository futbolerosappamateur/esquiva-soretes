import Phaser from 'phaser';
import { CARRERA } from './carreraTuning';
import { heightAt, type Pista } from './pista';

/** La cámara: atrás y arriba del auto. A la altura del auto, una unidad es una de la pantalla. */
export const VISTA = {
  back: 190,
  up: 116,
  horizon: 100,
  /** Cuántos tramitos se dibujan, y desde qué distancia de la cámara. */
  draw: 120,
  near: 62,
  /** Lo que se corre el piso por tramito en la curva más cerrada. */
  bend: 2.5,
  /** Cuánto acompaña la cámara al auto cuando va de un lado al otro. */
  follow: 0.8,
} as const;

const SEG = CARRERA.segment;
/** Lo que se repite de los dibujos del piso, y el ancho del de la pista. */
const TILE = 120;
const ROAD_W = 232;
/** El dibujo de la pista tiene 95 de medio ancho: se estira hasta el de verdad. */
const ROAD_K = CARRERA.half / 95;

/** Las franjas a lo ancho del dibujo de la pista: el piano, el asfalto y la raya del medio. */
const COLUMNS = [0, 0.045, 0.092, 0.115, 0.3, 0.49, 0.51, 0.7, 0.885, 0.908, 0.955, 1];

/** Dónde cae en la pantalla un punto de la pista, y de qué tamaño se ve. */
export interface Punto {
  x: number;
  y: number;
  s: number;
}

/** Lo que ve la cámara en este momento. `mira` la acomoda; después se le pregunta dónde va cada cosa. */
export class Vista {
  camZ = 0;
  private camX = 0;
  private camY = 0;
  /** El primer tramito, y cuánto se corrió el centro de la pista al empezar cada uno. */
  first = 0;
  readonly bends = new Float64Array(VISTA.draw + 2);

  constructor(private readonly pista: Pista) {}

  mira(z: number, x: number): void {
    this.camZ = z - VISTA.back;
    this.camY = heightAt(this.pista, z) + VISTA.up;
    this.first = Math.floor(this.camZ / SEG);
    const { curve } = this.pista;
    const n = curve.length;
    const at = (i: number) => curve[(((this.first + i) % n) + n) % n];
    let dx = -at(0) * VISTA.bend * (this.camZ / SEG - this.first);
    let sum = 0;
    for (let i = 0; i < this.bends.length; i++) {
      this.bends[i] = sum;
      sum += dx;
      dx += at(i) * VISTA.bend;
    }
    this.camX = this.centerAt(z) + x * CARRERA.half * VISTA.follow;
  }

  /** El centro de la pista en ese lugar (contando lo que dobló desde la cámara). */
  centerAt(z: number): number {
    const p = Phaser.Math.Clamp(z / SEG - this.first, 0, VISTA.draw);
    const i = Math.floor(p);
    return this.bends[i] + (this.bends[i + 1] - this.bends[i]) * (p - i);
  }

  /** `z` es lo andado desde la largada; `x`, en unidades desde el centro; `up`, sobre el piso. */
  punto(z: number, x: number, up = 0): Punto {
    const s = VISTA.back / Math.max(1, z - this.camZ);
    return {
      s,
      x: 240 + (this.centerAt(z) + x - this.camX) * s,
      y: VISTA.horizon + (this.camY - heightAt(this.pista, z) - up) * s,
    };
  }

  /** La profundidad de algo parado ahí: adelante de su pedazo de pista y atrás de la lomada que lo tapa. */
  depth(z: number, bias = 46): number {
    return 400 - (z - bias - this.camZ) / SEG;
  }
}

/** El mismo dibujo cada vez más chico: lo lejano se dibuja con el que corresponde y no titila. */
export interface Suelo {
  keys: string[];
}

export function suelo(scene: Phaser.Scene, key: string): Suelo {
  const source = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const keys: string[] = [];
  let from: HTMLImageElement | HTMLCanvasElement = source;
  let [w, h] = [source.width, source.height];
  for (let i = 0; h >= 1; i++) {
    const name = `${key}-${i}`;
    if (scene.textures.exists(name)) scene.textures.remove(name);
    const canvas = scene.textures.createCanvas(name, w, h)!;
    const c = canvas.getContext();
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(from, 0, 0, from.width, from.height, 0, 0, w, h);
    canvas.refresh();
    canvas.setFilter(Phaser.Textures.FilterMode.LINEAR);
    keys.push(name);
    from = canvas.getSourceImage() as HTMLCanvasElement;
    if (h === 1) break;
    // Se achica más a lo alto que a lo ancho: así se aplasta el piso con la distancia.
    h = Math.max(1, Math.round(h / 2));
    if (i % 2) w = Math.max(16, Math.round(w / 2));
  }
  return { keys };
}

type Webgl = Phaser.Renderer.WebGL.WebGLRenderer;
interface Pipe {
  setTexture2D(t: Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper): number;
  batchQuad(...args: unknown[]): boolean;
}

/** Un tramito de pasto y de pista, en perspectiva. Es una imagen sólo para que Phaser lo ordene con las demás. */
export class Tramo extends Phaser.GameObjects.Image {
  z = 0;
  /** El que tiene los cuadros de la largada. */
  largada = false;
  private readonly textures: { pasto: Phaser.Textures.Frame[]; pista: Phaser.Textures.Frame[] };
  constructor(scene: Phaser.Scene, private readonly vista: Vista, pasto: Suelo, pista: Suelo) {
    super(scene, 0, 0, pista.keys[0]);
    const frames = (s: Suelo) => s.keys.map((k) => scene.textures.getFrame(k));
    this.textures = { pasto: frames(pasto), pista: frames(pista) };
    this.setOrigin(0);
    scene.add.existing(this);
  }

  renderWebGL(renderer: Webgl, _src: unknown, camera: Phaser.Cameras.Scene2D.Camera): void {
    const { vista, z } = this;
    const near = vista.camZ + VISTA.near;
    const from = Math.max(z, near);
    const to = z + SEG;
    if (to <= near) return;
    const a = vista.punto(from, 0);
    const b = vista.punto(to - 0.01, 0);
    // La bajada que no se ve desde acá.
    if (a.y <= b.y) return;
    camera.addToRenderList(this);
    const pipe = renderer.pipelines.set(this.pipeline as Phaser.Renderer.WebGL.WebGLPipeline) as unknown as Pipe;
    const m = (camera as unknown as { matrix: Phaser.GameObjects.Components.TransformMatrix }).matrix;
    const white = Phaser.Renderer.WebGL.Utils.getTintAppendFloatAlpha(0xffffff, 1);
    const quad = (frame: Phaser.Textures.Frame, y0: number, y1: number, x: readonly [number, number, number, number], uv: readonly [number, number, number, number], tint = white, solid = 0) => {
      const unit = pipe.setTexture2D(frame.glTexture);
      const X = (px: number, py: number) => m.getX(px, py);
      const Y = (px: number, py: number) => m.getY(px, py);
      pipe.batchQuad(this, X(x[0], y0), Y(x[0], y0), X(x[2], y1), Y(x[2], y1), X(x[3], y1), Y(x[3], y1), X(x[1], y0), Y(x[1], y0), uv[0], uv[1], uv[2], uv[3], tint, tint, tint, tint, solid, frame.glTexture, unit);
    };

    const slices = Phaser.Math.Clamp(Math.ceil((a.y - b.y) / 2.5), 1, 24);
    // De lejos a cerca, cada tirita con la perspectiva bien hecha.
    let far = b;
    let zFar = to - 0.01;
    const wide = (ROAD_W / 2) * ROAD_K;
    for (let i = 1; i <= slices; i++) {
      const y = b.y + ((a.y - b.y) * i) / slices;
      // Repartidas parejo en la pantalla: la distancia va con la inversa.
      const inv = 1 / (to - vista.camZ) + ((1 / (from - vista.camZ) - 1 / (to - vista.camZ)) * i) / slices;
      const zNear = i === slices ? from : vista.camZ + 1 / inv;
      const p = i === slices ? a : { ...vista.punto(zNear, 0), y };
      const v = (w: number) => 1 - (((w % TILE) + TILE) % TILE) / TILE;
      const top = v(zFar);
      const bottom = top + (zFar - zNear) / TILE;
      const blur = Phaser.Math.Clamp(Math.round(Math.log2(VISTA.back / (VISTA.up * p.s * p.s)) - 0.3), 0, 9);
      // Un pelito de más para abajo: que no se vea la unión.
      const y1 = p.y + 0.3;
      const pasto = this.textures.pasto[Math.min(blur, this.textures.pasto.length - 1)];
      const pista = this.textures.pista[Math.min(blur, this.textures.pista.length - 1)];
      // El pasto va agarrado a la pista, en paños cada vez más anchos hacia el fondo.
      const cloth = 320 * 2 ** Math.max(0, Math.ceil(Math.log2(0.5 / p.s)));
      const first = Math.floor((0 - Math.max(far.x, p.x)) / (cloth * far.s)) - 1;
      const last = Math.ceil((480 - Math.min(far.x, p.x)) / (cloth * far.s)) + 1;
      for (let k = first; k < last; k++) {
        const [l, r] = [k * cloth, (k + 1) * cloth];
        if (Math.max(far.x + r * far.s, p.x + r * p.s) < 0 || Math.min(far.x + l * far.s, p.x + l * p.s) > 480) continue;
        quad(pasto, far.y, y1, [far.x + l * far.s, far.x + r * far.s, p.x + l * p.s, p.x + r * p.s], [0, top, 1, bottom]);
      }
      // En franjas: así las rayas y el piano salen derechitos y no como un serrucho.
      for (let k = 1; k < COLUMNS.length; k++) {
        const [u0, u1] = [COLUMNS[k - 1], COLUMNS[k]];
        const [l, r] = [(u0 * 2 - 1) * wide, (u1 * 2 - 1) * wide];
        quad(pista, far.y, y1, [far.x + l * far.s, far.x + r * far.s, p.x + l * p.s, p.x + r * p.s], [u0, top, u1, bottom]);
      }
      if (this.largada) {
        const row = Math.floor((zNear - z) / (SEG / 2));
        const half = CARRERA.half * 0.96;
        for (let c = 0; c < 16; c++) {
          const [l, r] = [-half + (c * half) / 8, -half + ((c + 1) * half) / 8];
          const dark = (c + row) % 2 === 0;
          quad(pista, far.y, y1, [far.x + l * far.s, far.x + r * far.s, p.x + l * p.s, p.x + r * p.s], [0.5, 0, 0.5, 0], Phaser.Renderer.WebGL.Utils.getTintAppendFloatAlpha(dark ? 0x30282b : 0xeaf6fb, 1), 1);
        }
      }
      far = p;
      zFar = zNear;
    }
  }
}
