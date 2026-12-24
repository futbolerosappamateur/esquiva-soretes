import { RNG } from '../../core/rng';
import {
  ANIMAL_TUNING,
  ANIMAL_VARIANTS,
  animalMixFor,
  type AnimalMix,
  type AnimalRole,
  type AnimalSpecies,
  type AnimalTemper,
} from '../../data/animals';
import { LAYOUT } from '../../config/constants';
import { footprintsOverlap } from '../../systems/Collision';
import type { AnimalSolid, Hideout, WallSpan } from './animalCore';

/**
 * Dónde está cada animal del nivel (sin gráficos: se prueba). Usa su propio
 * sorteo (la semilla del nivel mezclada con otra), así el nivel en sí no
 * cambia: los soretes, las monedas y las palomas quedan donde estaban, y los
 * récords siguen valiendo.
 */

export interface AnimalSpot {
  variant: string;
  x: number;
  y: number;
  dir: 1 | -1;
  temper: AnimalTemper;
  /** Perro que persigue al pibe. */
  chaser?: boolean;
  hideout?: Hideout;
  /** Lagartija que empieza en la pared, a esta altura. */
  onWall?: boolean;
  z?: number;
  /** Bandada o grupo (comparten número). */
  group?: number;
}

export interface AnimalPlanInput {
  seed: number;
  barrioId: string;
  night: boolean;
  /** Tramos de vereda (entre esquinas). */
  blocks: readonly { startX: number; endX: number }[];
  /** Donde arranca el pibe (no aparece nada encima). */
  start: { x: number; y: number };
  /** Comienzo y largo del recorrido (para ubicar al perro que persigue). */
  levelStartX: number;
  levelLength: number;
  /** Soretes, baldosas flojas, monedas y cosas de la misión: nadie aparece encima. */
  avoid: readonly { x: number; y: number; w: number; h: number }[];
  solids: readonly AnimalSolid[];
  hideouts: readonly Hideout[];
  walls: readonly WallSpan[];
  /** Palomas que ya trae el nivel. */
  pigeons: readonly { x: number; y: number }[];
  /** Para probar otras mezclas. */
  mix?: AnimalMix;
}

/** Lugar del piso según lo que hace cada uno. */
const BANDS: Partial<Record<AnimalRole, [number, number]>> = {
  paseador: [146, 204],
  dormilon: ANIMAL_TUNING.wallBand,
  miron: ANIMAL_TUNING.wallBand,
  ladrador: ANIMAL_TUNING.wallBand,
  jugueton: [132, 150],
  guardian: ANIMAL_TUNING.wallBand,
  saltarin: [150, 204],
};

/** Como mucho, estos de cada especie por cuadra. */
const PER_BLOCK: Record<AnimalSpecies, number> = { gato: 4, perro: 2, paloma: 1, gorrion: 2, rata: 1, lagartija: 2 };

export function planAnimals(input: AnimalPlanInput): AnimalSpot[] {
  const rng = new RNG((input.seed ^ 0xa11a1) >>> 0);
  const mix = input.mix ?? animalMixFor(input.barrioId);
  const spots: AnimalSpot[] = [];
  let group = 1;

  const free = (x: number, y: number, w: number, h: number): boolean => {
    if (Math.abs(x - input.start.x) < 140 && Math.abs(y - input.start.y) < 60) return false;
    const fp = { shape: 'ellipse' as const, w: w + 6, h: h + 4 };
    for (const s of input.solids) if (Math.abs(s.x - x) < 50 && footprintsOverlap(x, y, fp, s.x, s.y, s.fp)) return false;
    for (const o of input.avoid) if (Math.abs(o.x - x) < (o.w + w) / 2 + 4 && Math.abs(o.y - y) < (o.h + h) / 2 + 3) return false;
    for (const s of spots) if (Math.abs(s.x - x) < 16 && Math.abs(s.y - y) < 8) return false;
    return true;
  };
  const tempers = (variant: string): AnimalTemper => {
    const t = ANIMAL_VARIANTS.find((v) => v.id === variant)?.temper;
    if (!t) return 'indiferente';
    const r = rng.next();
    return r < t.amistoso ? 'amistoso' : r < t.amistoso + t.timido ? 'timido' : 'indiferente';
  };
  const pickVariant = (species: AnimalSpecies, exclude: AnimalRole[] = []): string | null => {
    const list = ANIMAL_VARIANTS.filter((v) => v.species === species && !exclude.includes(v.role)).map((v) => ({ item: v.id, weight: mix.variants?.[v.id] ?? v.weight }));
    return rng.weighted(list.filter((i) => i.weight > 0)) ?? null;
  };

  // El perro que persigue (si toca en este nivel): en el medio del recorrido, junto a la vereda.
  const chaseX = rng.chance(mix.chaseChance) ? input.levelStartX + input.levelLength * rng.range(0.2, 0.8) : null;
  if (chaseX !== null) {
    const block = input.blocks.find((b) => chaseX > b.startX + 60 && chaseX < b.endX - 60) ?? input.blocks.find((b) => b.endX - b.startX > 200);
    if (block) {
      for (let k = 0; k < 12; k++) {
        const x = k === 0 ? Math.max(block.startX + 60, Math.min(block.endX - 60, chaseX)) : rng.range(block.startX + 60, block.endX - 60);
        const y = rng.range(LAYOUT.walkMinY + 1, LAYOUT.walkMinY + 6);
        if (!free(x, y, 16, 5)) continue;
        spots.push({ variant: 'perro-grande', x, y, dir: -1, temper: 'indiferente', chaser: true });
        break;
      }
    }
  }

  for (const block of input.blocks) {
    const len = block.endX - block.startX;
    if (len < 120) continue;
    for (const species of Object.keys(mix.per1000) as AnimalSpecies[]) {
      if (species === 'paloma') continue; // las del nivel (y las que llegan volando, durante el juego)
      const night = input.night ? (mix.night[species] ?? 1) : 1;
      const expected = (mix.per1000[species] ?? 0) * (len / 1000) * night;
      let n = Math.floor(expected) + (rng.next() < expected - Math.floor(expected) ? 1 : 0);
      n = Math.min(n, PER_BLOCK[species]);
      for (let i = 0; i < n; i++) placeOne(species, block);
    }
  }

  // Las palomas del nivel, en sus lugares (las que están cerca forman una bandada).
  const sorted = [...input.pigeons].sort((a, b) => a.x - b.x);
  let last: { x: number; g: number } | null = null;
  for (const p of sorted) {
    const g: number = last && p.x - last.x < 34 ? last.g : group++;
    spots.push({ variant: 'paloma', x: p.x, y: p.y, dir: rng.chance(0.5) ? 1 : -1, temper: 'indiferente', group: g });
    last = { x: p.x, g };
  }

  return spots.sort((a, b) => a.x - b.x);

  function placeOne(species: AnimalSpecies, block: { startX: number; endX: number }): void {
    // En un barrio donde ya hay perro perseguidor, los grandes de guardia son otros (no persiguen).
    const variant = pickVariant(species);
    if (!variant) return;
    const role = ANIMAL_VARIANTS.find((v) => v.id === variant)!.role;
    const x0 = block.startX + 40;
    const x1 = block.endX - 40;
    const dir: 1 | -1 = rng.chance(0.5) ? 1 : -1;
    if (role === 'escapista' || role === 'escurridiza') {
      // En un escondite de la cuadra (los gatos detrás de un árbol o un tacho; las ratas, también en las hojas).
      const kinds: Hideout['kind'][] = role === 'escapista' ? ['arbol', 'tacho', 'bolsas'] : ['tacho', 'bolsas', 'hojas', 'pared'];
      const options = input.hideouts.filter((h) => kinds.includes(h.kind) && h.x > x0 && h.x < x1 && Math.abs(h.x - input.start.x) > 160);
      const used = new Set(spots.map((s) => s.hideout));
      const free2 = options.filter((h) => !used.has(h));
      if (!free2.length) return;
      const h = free2[rng.int(0, free2.length - 1)];
      spots.push({ variant, x: h.x + (rng.next() - 0.5) * 6, y: h.y - 3, dir, temper: 'timido', hideout: h });
      return;
    }
    if (role === 'trepadora') {
      const walls = input.walls.filter((s) => s.x1 > x0 && s.x0 < x1 && s.x1 - s.x0 > 20);
      if (!walls.length) return;
      const s = walls[rng.int(0, walls.length - 1)];
      const x = rng.range(Math.max(s.x0, x0) + 4, Math.min(s.x1, x1) - 4);
      if (spots.some((o) => o.variant === variant && Math.abs(o.x - x) < 80)) return;
      const onWall = rng.chance(0.65);
      const [h0, h1] = ANIMAL_TUNING.wallHeight;
      spots.push({ variant, x, y: LAYOUT.facadeBaseY + 2, dir, temper: 'timido', onWall, z: onWall ? rng.range(h0 + 4, h1) : 0 });
      return;
    }
    const band = BANDS[role] ?? [146, 204];
    if (role === 'saltarin') {
      // Un grupito de gorriones (de 2 a 5).
      const cx = rng.range(x0, x1);
      const cy = rng.range(band[0] + 6, band[1] - 6);
      const count = rng.int(2, 5);
      const g = group++;
      for (let k = 0; k < count; k++) {
        const x = cx + rng.range(-14, 14);
        const y = Math.max(band[0], Math.min(band[1], cy + rng.range(-6, 6)));
        if (free(x, y, 4, 2)) spots.push({ variant, x, y, dir: rng.chance(0.5) ? 1 : -1, temper: 'timido', group: g });
      }
      return;
    }
    for (let k = 0; k < 10; k++) {
      const x = rng.range(x0, x1);
      const y = rng.range(band[0], band[1]);
      if (!free(x, y, 12, 4)) continue;
      // Uno de guardia o de la puerta mira hacia la vereda (hacia donde viene el pibe).
      const d: 1 | -1 = role === 'guardian' || role === 'ladrador' || role === 'miron' ? -1 : dir;
      spots.push({ variant, x, y, dir: d, temper: tempers(variant), group: undefined });
      return;
    }
  }
}
