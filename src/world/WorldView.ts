import Phaser from 'phaser';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, LAYOUT } from '../config/constants';
import type { BackdropDef } from '../data/backdrops';
import { ENVIRONMENTS, type EnvironmentDef } from '../data/environments';
import type { SfxName } from '../audio/sfx';
import { ANIMATED_TREES, TREE_TUNING, treeArtUrl, treeCycle, treeFrameAt, type AnimatedTreeArt } from '../data/trees';
import { CLAY_BINS, CLAY_CANOPIES, CLAY_LAMPS, fallenTints, FOREGROUND_TREES, spotHash, URBAN_ART, URBAN_KEYS } from '../data/urban';
import { RNG } from '../core/rng';
import { chooseClayTree, coveredByBoxes, coveredByTrees, lampAt, lampBoxes, planLevelTrees, plannedTree, visibleBoxes, type Box, type DrawnTree, type LevelTreePlan } from './clayTrees';
import { sidewalkLooks } from './crowdLooks';
import { Npc } from '../entities/Npc';
import { Pigeon } from '../entities/Pigeon';
import { multiplyColor } from '../graphics/color';
import { CLAY_PROPS, FX_FRAMES, PETAL_FRAME, TEX } from '../graphics/keys';
import { displayScaleOf, fitToTexture } from '../graphics/renderScale';
import { ensureCornerSign } from '../graphics/textures/propTextures';
import { canopySwayAngle, swayAmplitudeFor, type BackdropSegment } from './backdrop/backdropMath';
import { BackdropView, type BackdropTree } from './backdrop/BackdropView';
import { decalX, sidewalkSpans } from './ground/groundMath';
import { addClayGround, addCornerStreet } from './ground/groundView';
import type { PlacedHouse } from './houses/housePlan';
import { HouseRow } from './houses/HouseRow';
import { addClaySky, type ClaySky } from './sky/skyView';
import { CROSS_STREET_WIDTH, PETAL_TINTS } from './LevelGenerator';
import { PROP_DEFS, type DecalPlacement, type LevelLayout, type PropPlacement } from './LevelLayout';

interface Cullable {
  obj: Phaser.GameObjects.Image;
  x0: number;
  x1: number;
}

/** Un árbol animado del nivel (data/trees). Hasta que llega su dibujo, en su lugar está el quieto. */
interface AnimatedTree {
  /** Su lugar en la lista de lo que se esconde fuera de cámara (primero tiene al quieto). */
  entry: Cullable;
  art: AnimatedTreeArt;
  x: number;
  y: number;
  scale: number;
  flip: boolean;
  tint: number;
  sprite: Phaser.GameObjects.Image | null;
  /** Desfase (s), así no se mecen todos a la vez. */
  phase: number;
  frame: number;
  /** Eventos: cuándo arrancó la última vez (reloj del mundo). */
  started: number | null;
}

interface LampLight {
  head: Phaser.GameObjects.Image;
  pool: Phaser.GameObjects.Image;
  x: number;
  flicker: boolean;
  phase: number;
  base: number;
}

/** Dónde está la luz de cada farol (para prenderlos o apagarlos). */
interface LampSpot {
  x: number;
  y: number;
  headX: number;
  headY: number;
}

/** Árbol de primer plano (entre la cámara y la calle). */
interface ForegroundTree {
  img: Phaser.GameObjects.Image;
  halfW: number;
  /** Desfase y amplitud (grados) del vaivén: cuelga de arriba y se mece apenas. */
  phase: number;
  sway: number;
}

/** Cartel con el nombre de la calle, en la esquina. */
interface CornerSign {
  img: Phaser.GameObjects.Image;
  x: number;
  halfW: number;
  alpha: number;
}

/**
 * Los carteles de esquina están junto al cordón, por delante del pibe, y la chapa queda a la altura
 * de su cabeza justo donde se espera el semáforo: mientras pasa por detrás se aclaran. Cuánto,
 * con qué margen a los costados (unidades) y qué tan rápido (por segundo).
 */
const CORNER_SIGN_FADE = { alpha: 0.35, margin: 10, speed: 5 };

interface FallingLeaf {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  sway: number;
  phase: number;
}

export interface WorldViewOptions {
  env?: EnvironmentDef;
  /** Las casas de plastilina, ya ubicadas (world/houses). Sin esto, las provisionales del nivel. */
  houses?: readonly PlacedHouse[] | null;
  /** Con cuánta anticipación se baja el dibujo de cada casa (unidades), si no es la de jugar. */
  housesAhead?: number;
  /**
   * Fondo por capas para algunas cuadras (ver world/backdrop/): reemplaza el
   * dibujo de las fachadas entre las esquinas, el de la vereda y la calle, y
   * el de los árboles del nivel (que conservan su lugar y sus colisiones).
   * Sólo cambia el dibujo: el nivel es el mismo.
   */
  backdrop?: { def: BackdropDef; scale: number; segments: BackdropSegment[] };
  /** Barrio (para los árboles de primer plano, que sólo están en los arbolados). */
  barrioId?: string;
  /** Palomas provisorias (false: las del nivel las dibuja el sistema de animales, en plastilina). */
  pigeons?: boolean;
  /** Los que pasean por atrás (false: todavía no llegó su dibujo; salen con addWalkers). */
  walkers?: boolean;
  /**
   * Árboles animados: la semilla del nivel (siempre los mismos en el mismo
   * nivel) y lo que fuerza ?arbol= para probar. Sin esto, todos quietos.
   */
  trees?: { seed: number; forced?: string | null };
}

/**
 * Construye y actualiza la parte visual de un nivel: capas de parallax,
 * fachadas, vereda, calle, esquinas, decoración y ambientación (día, noche,
 * otoño...). No tiene lógica de juego: sólo dibuja lo que describe el LevelLayout.
 */
export class WorldView {
  readonly env: EnvironmentDef;
  /** Cielo y ciudad lejana de plastilina; si faltan los dibujos quedan los provisionales. */
  private readonly claySky: ClaySky | null;
  private clouds?: Phaser.GameObjects.TileSprite;
  private skyline?: Phaser.GameObjects.TileSprite;
  private readonly groundLayers: Phaser.GameObjects.TileSprite[] = [];
  private readonly cullables: Cullable[] = [];
  private readonly pigeons: Pigeon[] = [];
  private readonly npcs: Npc[] = [];
  private readonly lamps: LampLight[] = [];
  private readonly lampSpots: LampSpot[] = [];
  private readonly cornerSigns: CornerSign[] = [];
  private lampsLit = false;
  private readonly fgTrees: ForegroundTree[] = [];
  /** Los árboles de primer plano se arman cuando llega su dibujo (se baja después de empezar). */
  private fgPending: [number, number] | null = null;
  private readonly layout: LevelLayout;
  private readonly barrioId?: string;
  /** Lo que los árboles de plastilina no pueden tapar (soretes, monedas, la misión). */
  private visible?: Box[];
  private readonly leaves: FallingLeaf[] = [];
  /** Montones de hojas (para que la escoba y la manguera los puedan correr). */
  private readonly leafPiles: { img: Phaser.GameObjects.Image; x: number; y: number; cleared: boolean }[] = [];
  private clock = 0;
  private readonly backdrop?: BackdropView;
  /** Árboles del nivel que se dibujan con el árbol del fondo por capas. */
  private readonly backdropTrees: BackdropTree[] = [];
  /** Se llama cuando una paloma se espanta (para el sonido). */
  onPigeonScared?: () => void;
  /** Los árboles animados del nivel (se cambian por el quieto cuando llega su dibujo). */
  private readonly animatedTrees: AnimatedTree[] = [];
  private treePlan: LevelTreePlan | null = null;
  /** Los árboles de plastilina con su tamaño (para saber qué tapan). */
  private readonly drawnTrees: DrawnTree[] = [];
  /** Los faroles de plastilina: el poste y la luz de cada uno (también para saber qué tapan). */
  private readonly lampBoxes: Box[] = [];
  private readonly houses?: HouseRow;
  /** Tramos con fondo por capas: ahí no se dibujan las casas del juego. */
  private readonly backdropSpans: { x0: number; x1: number }[];
  /** Los árboles de plastilina y de qué color son las flores que caen a su pie (null: hojas secas). */
  private readonly fallen: { x: number; y: number; tints: readonly number[] | null }[] = [];
  /** Un sonido de un árbol con evento (el pájaro, el gato), con el volumen según la distancia al pibe. */
  onTreeSound?: (sound: SfxName, volume: number) => void;

  constructor(
    private readonly scene: Phaser.Scene,
    layout: LevelLayout,
    opts: WorldViewOptions = {},
  ) {
    const env = (this.env = opts.env ?? ENVIRONMENTS.day);
    this.layout = layout;
    this.barrioId = opts.barrioId;
    const worldTint = env.worldTint;
    this.claySky = addClaySky(scene, env);
    if (!this.claySky) this.createPixelSky(env);

    const sidewalk = sidewalkSpans(layout);
    const clay = addClayGround(scene, sidewalk, { anchor: 0, x0: 0, x1: layout.worldWidth }, worldTint);
    if (clay) for (const p of clay) this.track(p.img, p.x0, p.x1);
    else {
      // Provisional: capas que cubren la pantalla y corren con la cámara.
      const ground = (y: number, h: number, key: string, depth: number) => {
        const ts = scene.add.tileSprite(0, y, GAME_WIDTH, h, key).setOrigin(0).setScrollFactor(0).setDepth(depth).setTint(worldTint);
        this.groundLayers.push(ts);
      };
      ground(LAYOUT.sidewalkTop, LAYOUT.sidewalkBottom - LAYOUT.sidewalkTop, TEX.sidewalk, DEPTH.ground);
      ground(LAYOUT.sidewalkTop, 8, TEX.wallShadow, DEPTH.groundOverlay);
      ground(LAYOUT.curbTop, LAYOUT.curbHeight, TEX.curb, DEPTH.ground);
      ground(LAYOUT.streetTop, GAME_HEIGHT - LAYOUT.streetTop, TEX.street, DEPTH.ground);
      ground(LAYOUT.streetTop, 6, TEX.wallShadow, DEPTH.groundOverlay);
    }

    const bd = opts.backdrop;
    const segments = bd?.segments ?? [];
    this.backdropSpans = segments.map((s) => ({ x0: s.facadeX0, x1: s.facadeX1 }));
    // Las casas de las cuadras con fondo por capas no se dibujan (las esquinas, sí).
    const hidden = (f: { x: number; width: number }) => segments.some((s) => f.x + f.width / 2 > s.facadeX0 && f.x + f.width / 2 < s.facadeX1);
    if (opts.houses) {
      this.houses = new HouseRow(scene, opts.houses.filter((h) => !hidden(h)), {
        night: env.nightFacades,
        tint: worldTint,
        track: (img, x0, x1) => this.track(img, x0, x1),
        ahead: opts.housesAhead,
      });
    }
    for (const f of opts.houses ? [] : layout.facades) {
      if (hidden(f)) continue;
      const nightKey = TEX.facadeNight(f.id);
      const useNight = env.nightFacades && scene.textures.exists(nightKey);
      const img = scene.add.image(f.x, LAYOUT.facadeBaseY, useNight ? nightKey : TEX.facade(f.id)).setOrigin(0, 1).setDepth(DEPTH.facades);
      if (!useNight) img.setTint(worldTint);
      this.track(img, f.x, f.x + f.width);
    }

    // Esquina final: calle transversal decorativa (sin tránsito) y la cuadra siguiente.
    const cross = addCornerStreet(scene, TEX.crossStreet, layout.crossStreetX, LAYOUT.facadeBaseY - 28).setTint(worldTint);
    this.track(cross, layout.crossStreetX, layout.crossStreetX + CROSS_STREET_WIDTH);
    if (layout.finalStreet) this.addCornerSign(layout.crossStreetX - 8, layout.finalStreet);
    for (const c of layout.crossings) if (c.street) this.addCornerSign(c.x0 - 8, c.street);
    const kioskX = layout.crossStreetX + CROSS_STREET_WIDTH + 70;
    const [kioskTex, kioskFrame] = scene.textures.exists(TEX.clayProps) ? [TEX.clayProps, CLAY_PROPS.kiosk] : [TEX.newsKiosk];
    const kiosk = fitToTexture(scene.add.image(kioskX, LAYOUT.propFrontY, kioskTex, kioskFrame)).setOrigin(0.5, 1).setDepth(LAYOUT.propFrontY).setTint(worldTint);
    this.track(kiosk, kioskX - 24, kioskX + 24);

    // Con fondo por capas, los árboles de esas cuadras usan el árbol del fondo (sin hojas en invierno quedan los de siempre).
    const clayTrees = segments.length > 0 && env.foliage !== 'bare';
    const inBackdrop = (p: PropPlacement) => clayTrees && segments.some((s) => p.x >= s.groundX0 && p.x < s.groundX1);
    // Árboles animados: entre los de plastilina (no los del fondo por capas ni los pelados del invierno).
    if (opts.trees && env.foliage !== 'bare') {
      const spots = layout.props.filter((p) => p.kind === 'tree' && !inBackdrop(p));
      const span = { x0: layout.startX, x1: layout.length };
      this.treePlan = planLevelTrees(opts.trees.seed, spots, (this.visible ??= visibleBoxes(layout)), span, opts.trees.forced ?? null);
    }
    for (const p of layout.props) {
      if (p.kind === 'tree' && inBackdrop(p)) {
        this.backdropTrees.push({ x: p.x, y: p.y, flip: p.variant % 2 === 1 });
      } else {
        this.addProp(p);
      }
    }
    if (bd) {
      const treeTint = worldTint !== 0xffffff ? multiplyColor(worldTint, 0xffffff, 0.8) : undefined;
      this.backdrop = new BackdropView(scene, bd.def, {
        scale: bd.scale,
        segments,
        scrollMin: 0,
        scrollMax: Math.max(0, layout.worldWidth - GAME_WIDTH),
        // De noche (o nublado) queda el cielo de la ambientación; el del dibujo es de día.
        sky: env.sky === 'day',
        ground: !clay,
        tint: worldTint,
        treeTint,
        canopyTint: env.foliage === 'autumn' ? multiplyColor(treeTint ?? 0xffffff, 0xffb46a) : undefined,
        // Los árboles propios del tramo sólo si quedan detrás de donde se camina (no agregan obstáculos).
        tramoTrees: 'behind',
        trees: this.backdropTrees,
      });
    }

    for (const d of layout.decals) {
      const fallen = this.fallenTint(d);
      const art = this.decalArt(d.texture, d.frame, fallen !== undefined);
      const x = clay ? decalX(d.frame, d.x, sidewalk) : d.x;
      const img = fitToTexture(scene.add.image(x, d.y, art.texture, art.frame)).setDepth(d.depth ?? DEPTH.groundDecal - 1);
      if (d.flip) img.setFlipX(true);
      const tint = fallen !== undefined ? multiplyColor(fallen, worldTint) : worldTint;
      if (tint !== 0xffffff) img.setTint(tint);
      if (d.texture === TEX.leafPile) this.leafPiles.push({ img, x: d.x, y: d.y, cleared: false });
      else this.track(img, x - img.displayWidth / 2, x + img.displayWidth / 2);
    }

    // En la calle no hay autos estacionados: los que circulan los maneja el tránsito (world/traffic).
    this.setLampsLit(env.lampsLit);
    // Copas de primer plano: sólo en los barrios arbolados y nunca en invierno (los árboles de la vereda están pelados).
    this.fgPending = (env.foliage !== 'bare' && opts.barrioId && FOREGROUND_TREES.barrios[opts.barrioId]) || null;

    if (opts.pigeons !== false) for (const p of layout.pigeons) this.pigeons.push(new Pigeon(scene, p.x, p.y));
    if (env.actorTint !== 0xffffff) this.pigeons.forEach((p) => p.setTint(env.actorTint));
    if (opts.walkers !== false) this.addWalkers();

    if (env.fallingLeaves) this.createFallingLeaves();

    // Ordenar por x permite cortar el recorrido del recorte temprano.
    this.cullables.sort((a, b) => a.x0 - b.x0);
  }

  /** Salen a pasear los que caminan por detrás de la vereda. */
  addWalkers(): void {
    if (this.npcs.length > 0) return;
    const looks = sidewalkLooks(this.layout.npcs, this.barrioId);
    this.layout.npcs.forEach((n, i) => this.npcs.push(new Npc(this.scene, n, looks[i])));
    const { actorTint } = this.env;
    if (actorTint !== 0xffffff) this.npcs.forEach((n) => n.setTint(multiplyColor(actorTint, 0xc8ccdc)));
  }

  /**
   * Cazuelas, baldosas levantadas y hojas sueltas están en hojas provisionales
   * compartidas (TEX.props, TEX.fx): si los detalles del piso ya son de
   * plastilina, se usa el de ahí. Las hojas que se tiñen parten de una casi blanca.
   */
  private decalArt(texture: string, frame: string | undefined, tinted: boolean): { texture: string; frame?: string } {
    if (texture !== TEX.props && texture !== TEX.fx) return { texture, frame };
    const clay = texture === TEX.fx && frame === FX_FRAMES.leaf && tinted ? PETAL_FRAME : frame;
    return clay && this.scene.textures.get(TEX.decals).has(clay) ? { texture: TEX.decals, frame: clay } : { texture, frame };
  }

  /**
   * De qué color es una hoja o un pétalo caído: el nivel los sortea para el
   * árbol provisional, y el de plastilina que quedó en ese lugar puede dar
   * flores de otro color. Las hojas del otoño quedan como están.
   */
  private fallenTint(d: DecalPlacement): number | undefined {
    if (d.frame !== FX_FRAMES.leaf || (d.tint !== undefined && !PETAL_TINTS.includes(d.tint))) return d.tint;
    const tree = this.fallen.find((t) => Math.abs(t.x - d.x) <= 34 && d.y < t.y && d.y >= t.y - 50);
    if (!tree) return d.tint;
    return tree.tints?.[spotHash(d.x, d.y) % tree.tints.length];
  }

  private addCornerSign(x: number, street: string): void {
    const key = ensureCornerSign(this.scene.textures, street);
    const sign = fitToTexture(this.scene.add.image(x, LAYOUT.propFrontY + 1, key)).setOrigin(0.5, 1).setDepth(LAYOUT.propFrontY + 1);
    if (this.env.worldTint !== 0xffffff) sign.setTint(multiplyColor(this.env.worldTint, 0xdde0f0));
    const halfW = sign.displayWidth / 2;
    this.track(sign, x - halfW, x + halfW);
    this.cornerSigns.push({ img: sign, x, halfW, alpha: 1 });
  }

  private treeTexture(variant: number): string {
    const foliage = this.env.foliage;
    const key = foliage === 'autumn' ? TEX.treeAutumn(variant) : foliage === 'bare' ? TEX.treeBare(variant) : TEX.tree(variant);
    return this.scene.textures.exists(key) ? key : TEX.tree(variant);
  }

  private addProp(p: PropPlacement): void {
    if (this.addClayProp(p) || this.addClayStreetProp(p)) return;
    const def = PROP_DEFS[p.kind];
    const texture = p.kind === 'tree' ? this.treeTexture(p.variant) : def.texture(p.variant);
    const img = this.scene.add.image(p.x, p.y, texture, def.frame).setOrigin(0.5, def.originY).setDepth(p.y);
    // Los props se tiñen menos que el fondo: son obstáculos y se tienen que ver bien.
    if (this.env.worldTint !== 0xffffff) img.setTint(multiplyColor(this.env.worldTint, 0xffffff, p.kind === 'tree' ? 0.8 : 0.55));
    this.track(img, p.x - img.width / 2, p.x + img.width / 2);
    if (p.kind === 'lamp') this.lampSpots.push({ x: p.x, y: p.y, headX: p.x, headY: p.y - 68 });
  }

  /**
   * Árboles, faroles y tachos de plastilina (si su atlas está cargado). El
   * lugar y la huella son los de siempre; el dibujo se elige por la posición,
   * así varía sin cambiar el nivel. En invierno quedan los árboles pelados.
   */
  private addClayProp(p: PropPlacement): boolean {
    if (!this.scene.textures.exists(URBAN_KEYS.urbanos)) return false;
    const h = spotHash(p.x, p.y);
    let id: string | undefined;
    let size = 1;
    let flip = p.kind !== 'bin' && (h >>> 3) % 2 === 1;
    // Pelado: el mellizo sin hojas del que le tocaría (mismo pie y mismo tamaño; su copa no se sale de la de él).
    const bare = p.kind === 'tree' && this.env.foliage === 'bare';
    if (bare && !this.scene.textures.exists(TEX.winter)) return false;
    if (p.kind === 'tree') {
      // El modelo y el tamaño que no tapen soretes, monedas ni la misión.
      const choice = chooseClayTree(p, (this.visible ??= visibleBoxes(this.layout)));
      id = choice.id;
      size = choice.scale;
      flip = choice.flip;
    } else if (p.kind === 'lamp') id = CLAY_LAMPS[h % CLAY_LAMPS.length];
    else if (p.kind === 'bin') id = CLAY_BINS[h % CLAY_BINS.length];
    const art = id ? URBAN_ART[id] : undefined;
    if (!art) return false;
    // flipX espeja dentro de la misma caja: con el apoyo corrido del centro, el origen va del otro lado.
    const img = this.scene.add
      .image(p.x, p.y, bare ? TEX.winter : URBAN_KEYS.urbanos, bare ? id : art.frame)
      .setFlipX(flip)
      .setDepth(p.y);
    const unit = bare ? displayScaleOf(img.texture) : 1 / art.ppu;
    // El pie, en píxeles del dibujo que se usa (los dos miden lo mismo en unidades).
    const [fx, fy] = [art.foot.x / art.ppu / unit / img.width, art.foot.y / art.ppu / unit / img.height];
    img.setOrigin(flip ? 1 - fx : fx, fy).setScale(size * unit);
    let tint = this.env.worldTint !== 0xffffff ? multiplyColor(this.env.worldTint, 0xffffff, p.kind === 'tree' ? 0.8 : 0.55) : 0xffffff;
    if (p.kind === 'tree' && this.env.foliage === 'autumn') tint = multiplyColor(tint, 0xffc488);
    if (tint !== 0xffffff) img.setTint(tint);
    const halfW = (art.w * size) / art.ppu / 2;
    const entry = this.track(img, p.x - halfW, p.x + halfW);
    if (p.kind === 'tree') {
      const drawn = this.treePlan ? this.planAnimatedTree(p, entry, tint, this.treePlan) : { id: id!, scale: size, flip };
      this.drawnTrees.push({ id: drawn.id, scale: drawn.scale, flip: drawn.flip, x: p.x, y: p.y });
      this.fallen.push({ x: p.x, y: p.y, tints: bare ? null : fallenTints(drawn.id) });
    }
    const lamp = p.kind === 'lamp' ? lampAt(p) : null;
    if (lamp) {
      this.lampSpots.push({ x: p.x, y: p.y, headX: lamp.headX, headY: lamp.headY });
      this.lampBoxes.push(...lampBoxes(p));
    }
    return true;
  }

  /** La parada y las bolsas de plastilina (las bolsas, al pie de un tacho como los demás). */
  private addClayStreetProp(p: PropPlacement): boolean {
    if ((p.kind !== 'busStop' && p.kind !== 'binBags') || !this.scene.textures.exists(TEX.clayProps)) return false;
    const bags = p.kind === 'binBags';
    if (bags && !this.addClayProp({ ...p, kind: 'bin', x: p.x - 5 })) return false;
    const img = fitToTexture(this.scene.add.image(p.x + (bags ? 4 : 0), p.y, TEX.clayProps, bags ? CLAY_PROPS.bags : CLAY_PROPS.busStop))
      .setOrigin(0.5, 1)
      .setDepth(p.y + (bags ? 0.1 : 0));
    if (this.env.worldTint !== 0xffffff) img.setTint(multiplyColor(this.env.worldTint, 0xffffff, 0.55));
    this.track(img, img.x - img.displayWidth / 2, img.x + img.displayWidth / 2);
    return true;
  }

  /** Prende o apaga los faroles (de noche están prendidos; sirve para los niveles que anochecen). */
  setLampsLit(on: boolean): void {
    if (on === this.lampsLit) return;
    this.lampsLit = on;
    if (on) {
      for (const spot of this.lampSpots) this.addLampLight(spot);
      return;
    }
    for (const l of this.lamps) {
      for (const obj of [l.head, l.pool]) {
        const i = this.cullables.findIndex((c) => c.obj === obj);
        if (i >= 0) this.cullables.splice(i, 1);
        obj.destroy();
      }
    }
    this.lamps.length = 0;
  }

  get lampsOn(): boolean {
    return this.lampsLit;
  }

  /** Farol encendido: halo en la farola y charco de luz en la vereda (efectos simples, sin luces costosas). */
  private addLampLight(spot: LampSpot): void {
    const head = this.scene.add.image(spot.headX, spot.headY, TEX.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd98a).setScale(1.6).setDepth(spot.y + 0.4);
    const pool = this.scene.add.image(spot.x, spot.y - 22, TEX.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffcf7a).setScale(3.4, 1.5).setAlpha(0.5).setDepth(DEPTH.groundDecal);
    const flicker = ((spot.x * 7919) % 100) / 100 < this.env.flickerRatio;
    this.lamps.push({ head, pool, x: spot.x, flicker, phase: (spot.x % 97) / 15, base: 0.9 });
    this.track(head, Math.min(spot.x, spot.headX) - 30, Math.max(spot.x, spot.headX) + 30);
    this.track(pool, spot.x - 60, spot.x + 60);
    this.cullables.sort((a, b) => a.x0 - b.x0);
  }

  /**
   * Árboles de primer plano (sólo la copa, colgando desde arriba y fuera de
   * foco): se mueven más rápido que la calle (están más cerca) y no chocan con
   * nada. Lejos de las esquinas, para no tapar los semáforos.
   */
  private createForegroundTrees(every: [number, number]): void {
    const f = FOREGROUND_TREES;
    const layout = this.layout;
    const rng = new RNG((layout.worldWidth * 7919) ^ 0xf0e7);
    // Como los árboles de la vereda: en otoño, las hojas doradas (en invierno no hay copas).
    let tint = multiplyColor(f.shade, this.env.worldTint);
    if (this.env.foliage === 'autumn') tint = multiplyColor(tint, 0xffc488);
    let spot = 600 + rng.range(0, every[0]);
    while (spot < layout.length - 300) {
      const nearCorner = layout.crossings.some((c) => Math.abs((c.x0 + c.x1) / 2 - spot) < f.avoidCrossing);
      const id = CLAY_CANOPIES[rng.int(0, CLAY_CANOPIES.length - 1)];
      const flip = rng.chance(0.5);
      const art = URBAN_ART[id];
      if (!nearCorner && art) {
        // Más grande que en la vereda: está más cerca de la cámara.
        const s = f.scale / art.ppu;
        const height = art.h * s;
        // Con parallax, x es tal que la copa queda en el centro de la pantalla cuando la cámara pasa por "spot".
        const x = GAME_WIDTH / 2 + f.parallax * (spot - GAME_WIDTH / 2);
        // Cuelga de su borde de arriba (fuera de la pantalla): al mecerse se mueven las hojas de abajo, que son las que se ven.
        const img = this.scene.add
          .image(x, f.bottomY - height, URBAN_KEYS.frente, art.frame)
          .setOrigin(0.5, 0)
          .setScale(s)
          .setFlipX(flip)
          .setScrollFactor(f.parallax, 1)
          .setDepth(DEPTH.foreground)
          .setTint(tint);
        this.fgTrees.push({ img, halfW: (art.w * s) / 2 + f.sway, phase: (spot * 0.37) % (Math.PI * 2), sway: swayAmplitudeFor(height, f.sway) });
      }
      spot += rng.range(every[0], every[1]);
    }
  }

  /** Espanta las palomas de un tramo (cuando pasa algo raro por la calle). Devuelve cuántas. */
  scarePigeons(x0: number, x1: number, fromX: number): number {
    let n = 0;
    for (const p of this.pigeons) if (p.alive && p.posX > x0 && p.posX < x1 && p.scare(fromX)) n++;
    return n;
  }

  /** ¿Hay alguien paseando perros en ese tramo? */
  dogsNear(x0: number, x1: number): boolean {
    return this.npcs.some((n) => n.hasDogs && n.posX > x0 && n.posX < x1);
  }

  private createFallingLeaves(): void {
    const tints = [0xd9822b, 0xe3a13a, 0xb35a24, 0xd9b14a];
    for (let i = 0; i < 14; i++) {
      const art = this.decalArt(TEX.fx, FX_FRAMES.leaf, true);
      const sprite = fitToTexture(this.scene.add.image(Math.random() * GAME_WIDTH, Math.random() * GAME_HEIGHT, art.texture, art.frame))
        .setScrollFactor(0)
        .setDepth(DEPTH.effects - 5)
        .setTint(tints[i % tints.length])
        .setAlpha(0.9);
      this.leaves.push({ sprite, vx: -6 - Math.random() * 10, vy: 9 + Math.random() * 10, sway: 6 + Math.random() * 8, phase: Math.random() * 6 });
    }
  }

  /** Corre (hace desaparecer) los montones de hojas dentro del rectángulo. Devuelve sus posiciones. */
  clearLeavesIn(x0: number, x1: number, y0: number, y1: number): { x: number; y: number }[] {
    const out: { x: number; y: number }[] = [];
    for (const p of this.leafPiles) {
      if (p.cleared || p.x < x0 || p.x > x1 || p.y < y0 - 6 || p.y > y1 + 6) continue;
      p.cleared = true;
      out.push({ x: p.x, y: p.y });
      this.scene.tweens.add({ targets: p.img, alpha: 0, scaleX: p.img.scaleX * 1.4, duration: 260, onComplete: () => p.img.setVisible(false) });
    }
    return out;
  }

  private track(obj: Phaser.GameObjects.Image, x0: number, x1: number): Cullable {
    const entry = { obj, x0, x1 };
    this.cullables.push(entry);
    return entry;
  }

  /**
   * Si al árbol le toca un dibujo animado en este nivel, lo anota: el quieto
   * queda hasta que llega el animado (se baja en segundo plano). Devuelve qué
   * dibujo es el del lugar.
   */
  private planAnimatedTree(p: PropPlacement, entry: Cullable, tint: number, plan: LevelTreePlan): { id: string; scale: number; flip: boolean } {
    const choice = plannedTree(p, (this.visible ??= visibleBoxes(this.layout)), plan);
    const art = ANIMATED_TREES[choice.id];
    if (!art) return choice;
    const phase = (((spotHash(p.x, p.y) >>> 7) % 1000) / 1000) * treeCycle(art);
    const tree: AnimatedTree = { entry, art, x: p.x, y: p.y, scale: choice.scale, flip: choice.flip, tint, sprite: null, phase, frame: -1, started: null };
    this.animatedTrees.push(tree);
    // Si su dibujo ya está (otro intento del nivel), va directo: todavía no se dibujó nada.
    if (this.scene.textures.exists(art.key)) this.swapInAnimatedTree(tree);
    return choice;
  }

  /** Qué parte de una caja (0 a 1) tapan los árboles y los faroles. */
  coverOf(box: Box): number {
    return Math.min(1, coveredByTrees(this.drawnTrees, box) + coveredByBoxes(this.lampBoxes, box));
  }

  /** ¿Este tramo de vereda tiene un fondo por capas en lugar de las casas del juego? */
  hasBackdrop(x0: number, x1: number): boolean {
    return this.backdropSpans.some((s) => x1 > s.x0 && x0 < s.x1);
  }

  /** Cuántas casas esperan su dibujo (para pruebas). */
  get pendingHouses(): number {
    return this.houses?.pending ?? 0;
  }

  /** Pone a bajar (en segundo plano) los dibujos de los árboles animados del nivel. Devuelve cuántos faltaban. */
  queueAnimatedTreeArt(): number {
    let n = 0;
    for (const art of new Set(this.animatedTrees.map((t) => t.art))) {
      if (this.scene.textures.exists(art.key)) continue;
      const url = treeArtUrl(art);
      this.scene.load.atlas(art.key, url.png, url.json);
      n++;
    }
    return n;
  }

  /** Los árboles animados del nivel: cuáles, dónde, si ya llegó su dibujo y en qué cuadro van (para pruebas). */
  get animatedTreeInfo(): { id: string; x: number; ready: boolean; frame: number; started: boolean }[] {
    return this.animatedTrees.map((t) => ({ id: t.art.id, x: t.x, ready: t.sprite !== null, frame: t.frame, started: t.started !== null }));
  }

  /**
   * Cambia el árbol quieto por el animado, cuando ya llegó su dibujo y el árbol
   * no se ve (así el cambio no se nota). Mece los que se ven y, si un árbol con
   * evento entró en la pantalla, lo arranca (y lo repite cada tanto, si su dibujo lo pide).
   */
  private updateAnimatedTrees(scrollX: number, listenerX: number): void {
    for (const t of this.animatedTrees) {
      if (!t.sprite) {
        if (!t.entry.obj.visible && this.scene.textures.exists(t.art.key)) this.swapInAnimatedTree(t);
        continue;
      }
      // Fuera de cámara no se anima.
      if (!t.sprite.visible) continue;
      let time: number;
      if (t.art.loop) time = this.clock + t.phase;
      else {
        // Los que se repiten vuelven a empezar después de un rato quietos en el último cuadro.
        const again = t.started !== null && t.art.repite !== undefined && this.clock - t.started >= treeCycle(t.art) + t.art.repite;
        if (t.started === null || again) {
          // Arranca cuando casi toda la copa ya entró en la pantalla (el pájaro asoma arriba, a un costado).
          const margin = Math.max(TREE_TUNING.eventTriggerMargin, ((t.art.w * t.scale) / t.art.ppu / 2) * 0.8);
          const sx = t.x - scrollX;
          if (sx > GAME_WIDTH - margin || (again && sx < margin)) continue;
          t.started = this.clock;
        }
        time = this.clock - t.started;
      }
      const frame = treeFrameAt(t.art, time);
      if (frame === t.frame) continue;
      if (!t.art.loop && t.art.sonidos) {
        const volume = TREE_TUNING.eventVolume * Math.max(0, 1 - Math.abs(t.x - listenerX) / TREE_TUNING.eventHearing);
        for (let k = t.frame + 1; k <= frame; k++) {
          const sound = t.art.sonidos[String(k)];
          if (sound && volume > 0.05) this.onTreeSound?.(sound, volume);
        }
      }
      t.frame = frame;
      t.sprite.setFrame(t.art.frames[frame]);
    }
  }

  private swapInAnimatedTree(t: AnimatedTree): void {
    const art = t.art;
    // El pie está en el centro del lienzo: se da vuelta sin correrse.
    const img = this.scene.add
      .image(t.x, t.y, art.key, art.frames[0])
      .setOrigin(0.5, art.foot.y / art.h)
      .setScale(t.scale / art.ppu)
      .setFlipX(t.flip)
      .setDepth(t.y)
      .setVisible(false);
    if (t.tint !== 0xffffff) img.setTint(t.tint);
    t.entry.obj.destroy();
    t.entry.obj = img;
    const halfW = (art.w * t.scale) / art.ppu / 2;
    t.entry.x0 = t.x - halfW;
    t.entry.x1 = t.x + halfW;
    t.sprite = img;
    t.frame = 0;
  }

  /** El cielo, las nubes y la ciudad provisionales, en pixel art. */
  private createPixelSky(env: EnvironmentDef): void {
    const scene = this.scene;
    const skyKey = env.sky === 'night' ? TEX.skyNight : env.sky === 'dusk' ? TEX.skyDusk : env.sky === 'overcast' ? TEX.skyOvercast : TEX.sky;
    scene.add.image(0, 0, scene.textures.exists(skyKey) ? skyKey : TEX.sky).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.sky);
    this.clouds = scene.add.tileSprite(0, 4, GAME_WIDTH, 64, TEX.clouds).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.clouds);
    this.clouds.setAlpha(env.cloudAlpha);
    if (env.sky === 'night') this.clouds.setTint(0x50557a);
    else if (env.sky === 'overcast') this.clouds.setTint(0xb8bec8);
    const skylineKey = env.nightFacades && scene.textures.exists(TEX.skylineNight) ? TEX.skylineNight : TEX.skyline;
    this.skyline = scene.add
      .tileSprite(0, LAYOUT.facadeBaseY + 6 - 128, GAME_WIDTH, 128, skylineKey)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.skyline);
    if (env.sky === 'dusk') this.skyline.setTint(0xe8d2c8);
  }

  update(dt: number, scrollX: number, threatX: number, threatY: number): void {
    this.clock += dt;
    this.claySky?.update(dt, scrollX);
    if (this.clouds) this.clouds.tilePositionX = scrollX * 0.08 + this.clock * 4;
    if (this.skyline) this.skyline.tilePositionX = scrollX * 0.3;
    for (const layer of this.groundLayers) layer.tilePositionX = scrollX;
    this.backdrop?.update(dt, scrollX);
    this.houses?.update(scrollX);
    if (this.fgPending && this.scene.textures.exists(URBAN_KEYS.frente)) {
      this.createForegroundTrees(this.fgPending);
      this.fgPending = null;
    }
    for (const t of this.fgTrees) {
      // Posición en la pantalla (se mueve más rápido que la calle).
      const sx = t.img.x - scrollX * FOREGROUND_TREES.parallax;
      t.img.setVisible(sx + t.halfW > -20 && sx - t.halfW < GAME_WIDTH + 20);
      if (t.img.visible) t.img.setAngle(canopySwayAngle(this.clock * 0.6, t.phase, t.sway));
    }

    const left = scrollX - 40;
    const right = scrollX + GAME_WIDTH + 40;
    for (const c of this.cullables) c.obj.setVisible(c.x1 > left && c.x0 < right);
    for (const p of this.leafPiles) if (!p.cleared) p.img.setVisible(p.x > left - 20 && p.x < right + 20);
    if (this.animatedTrees.length) this.updateAnimatedTrees(scrollX, threatX);

    for (const s of this.cornerSigns) {
      if (!s.img.visible) continue;
      const behind = threatY < s.img.y && Math.abs(threatX - s.x) < s.halfW + CORNER_SIGN_FADE.margin;
      const target = behind ? CORNER_SIGN_FADE.alpha : 1;
      if (s.alpha === target) continue;
      const step = dt * CORNER_SIGN_FADE.speed;
      s.alpha = target > s.alpha ? Math.min(target, s.alpha + step) : Math.max(target, s.alpha - step);
      s.img.setAlpha(s.alpha);
    }

    for (const p of this.pigeons) {
      if (!p.alive) continue;
      p.setVisible(p.posX > left && p.posX < right);
      if (p.update(dt, threatX, threatY)) this.onPigeonScared?.();
    }
    for (const n of this.npcs) {
      n.update(dt);
      // Los perros del paseador van bastante más adelante que él.
      n.setVisible(n.posX > left - 120 && n.posX < right + 120);
    }

    // Faroles: los que titilan lo hacen despacio y sin apagarse del todo (nada de destellos).
    for (const l of this.lamps) {
      if (!l.flicker || !l.head.visible) continue;
      const wobble = Math.sin(this.clock * 1.7 + l.phase) * 0.5 + Math.sin(this.clock * 3.1 + l.phase * 2) * 0.5;
      const a = l.base * (0.78 + 0.22 * (wobble * 0.5 + 0.5));
      l.head.setAlpha(a);
      l.pool.setAlpha(a * 0.55);
    }

    for (const leaf of this.leaves) {
      leaf.phase += dt * 2;
      const s = leaf.sprite;
      s.x += (leaf.vx + Math.sin(leaf.phase) * leaf.sway) * dt;
      s.y += leaf.vy * dt;
      s.setAngle(Math.sin(leaf.phase) * 30);
      if (s.y > GAME_HEIGHT + 6) {
        s.y = -6;
        s.x = Math.random() * (GAME_WIDTH + 60);
      }
      if (s.x < -10) s.x = GAME_WIDTH + 10;
    }
  }

  destroy(): void {
    this.pigeons.forEach((p) => p.destroy());
    this.fgTrees.forEach((t) => t.img.destroy());
    this.npcs.forEach((n) => n.destroy());
    this.backdrop?.destroy();
  }
}
