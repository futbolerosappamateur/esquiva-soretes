import { describe, expect, it } from 'vitest';
import { ASSET_MANIFEST } from '../src/assets/manifest';
import { CROWD_TUNING } from '../src/config/balance';
import { GAME_WIDTH } from '../src/config/constants';
import { BARRIOS } from '../src/data/campaign';
import { CHARACTERS, npcLookFor } from '../src/data/characters';
import { NPC_DEFS } from '../src/data/npcs';
import { DOG_FILES, LOCAL_WALKERS, PEOPLE_ATLASES, WALK_FRAMES, WALK_RATE, WALKERS } from '../src/data/people';
import { DOG_KINDS, NPC_ANIM, TEX } from '../src/graphics/keys';
import { crowdLooks, PHONE_LOOKS, sidewalkLooks } from '../src/world/crowdLooks';
import { buildLevel } from '../src/world/levelBuilder';

interface Point {
  x: number;
  y: number;
}
interface Size {
  w: number;
  h: number;
}
interface Atlas {
  frames: Record<string, { frame: Point & Size; sourceSize: Size; pivot: Point }>;
  meta: { size: { w: number; h: number }; displayScale: number; smooth: boolean; origin: Point; cycles?: { walk?: { distance: number } }; hand?: Point; nozzle?: Point; collar?: Point };
}
const ATLASES = import.meta.glob('../public/assets/gente/*.json', { eager: true, import: 'default' }) as Record<string, Atlas>;
const FILES = Object.keys(import.meta.glob('../public/assets/gente/*', { query: '?url' })).map((f) => f.split('/').pop()!);
const atlas = (file: string, scale = 6): Atlas => ATLASES[`../public/assets/gente/${file}@${scale}.json`];
const LAYOUTS = BARRIOS.flatMap((b) => b.levels.map((_, levelIndex) => ({ barrio: b.id, layout: buildLevel({ barrioId: b.id, levelIndex }).layout })));
const CROWDS = LAYOUTS.map(({ barrio, layout }) => ({ barrio, crowd: layout.crowd })).filter((c) => c.crowd.length > 0);
const LOCALS = Object.values(LOCAL_WALKERS).flat();

/** La mayor cantidad de veces que se repite un dibujo en una pantalla, y en cuántas pantallas aparece repetido. */
function repeats(list: { x: number }[], looks: string[]): { worst: number; share: number } {
  const spots = list.map((p, i) => ({ x: p.x, look: looks[i] })).sort((a, b) => a.x - b.x);
  let worst = 0;
  let screens = 0;
  let twice = 0;
  for (let x = spots[0].x; x < spots[spots.length - 1].x; x += 60) {
    const count = new Map<string, number>();
    for (const s of spots) if (s.x >= x && s.x < x + GAME_WIDTH) count.set(s.look, (count.get(s.look) ?? 0) + 1);
    const most = Math.max(0, ...count.values());
    worst = Math.max(worst, most);
    screens++;
    if (most > 1) twice++;
  }
  return { worst, share: twice / screens };
}

describe('gente de plastilina: los dibujos', () => {
  it('están todos los archivos, en los dos detalles, y no sobra ninguno', () => {
    const wanted = PEOPLE_ATLASES.flatMap(({ file }) => [4, 6].flatMap((s) => ['webp', 'json'].map((ext) => `${file}@${s}.${ext}`)));
    expect([...FILES].sort()).toEqual(wanted.sort());
    const used = ASSET_MANIFEST.filter((e) => e.url.startsWith('assets/gente/'));
    expect(used.map((e) => e.key)).toEqual(PEOPLE_ATLASES.map((a) => a.key));
  });

  it('miden lo mismo en los dos detalles y entran en la placa de cualquier celular', () => {
    for (const { file } of PEOPLE_ATLASES) {
      const [low, high] = [atlas(file, 4), atlas(file, 6)];
      expect(Object.keys(low.frames), file).toEqual(Object.keys(high.frames));
      for (const [k, f] of Object.entries(low.frames)) {
        const other = high.frames[k];
        for (const side of ['w', 'h'] as const) {
          expect(f.sourceSize[side] * low.meta.displayScale, `${file}/${k}`).toBeCloseTo(other.sourceSize[side] * high.meta.displayScale, 6);
          // Lo dibujado va recortado: puede cambiar en menos de una unidad, por el redondeo de los píxeles.
          expect(Math.abs(f.frame[side] * low.meta.displayScale - other.frame[side] * high.meta.displayScale), `${file}/${k}`).toBeLessThan(1);
        }
      }
      expect({ ...low.meta, image: 0, size: 0, displayScale: 0 }, file).toEqual({ ...high.meta, image: 0, size: 0, displayScale: 0 });
      expect(Math.max(high.meta.size.w, high.meta.size.h), file).toBeLessThanOrEqual(4096);
    }
  });

  it('se dan vuelta sin correrse de lugar: cada cuadro trae su punto de apoyo', () => {
    for (const { file } of PEOPLE_ATLASES) {
      for (const scale of [4, 6]) {
        const { frames, meta } = atlas(file, scale);
        for (const [k, f] of Object.entries(frames)) expect(f.pivot, `${file}@${scale}/${k}`).toEqual(meta.origin);
      }
    }
  });

  it('cada animación usa cuadros que existen, y todos se apoyan en el piso', () => {
    for (const { file, anims } of PEOPLE_ATLASES) {
      const { frames, meta } = atlas(file);
      for (const a of anims) for (const f of a.frames) expect(frames[f], `${file}: ${a.key} pide ${f}`).toBeDefined();
      expect(meta.smooth, file).toBe(true);
      expect(meta.origin.y, file).toBeGreaterThan(0.9);
      expect(meta.origin.y, file).toBeLessThan(1);
      expect(meta.origin.x, file).toBeGreaterThan(0.25);
      expect(meta.origin.x, file).toBeLessThan(0.75);
    }
  });

  it('los que caminan dicen cuánto avanzan, y saben esperar y quejarse', () => {
    expect(WALK_FRAMES.length / WALK_RATE).toBe(1); // una vuelta por segundo: paceWalk cuenta con eso
    for (const look of [...WALKERS, ...LOCALS]) {
      const { frames, meta } = atlas(look);
      expect(meta.cycles?.walk?.distance, look).toBeGreaterThan(10);
      if (look !== 'walker') for (const f of ['quieto', 'queja']) expect(frames[f], `${look}/${f}`).toBeDefined();
      // Nadie tiene que revolear las piernas para llegar a la velocidad a la que camina la gente.
      expect(CROWD_TUNING.speed[1] / meta.cycles!.walk!.distance, look).toBeLessThan(2.2);
    }
  });

  it('las correas, la manguera y los collares tienen de dónde engancharse', () => {
    expect(DOG_FILES.length).toBe(DOG_KINDS.length);
    for (const file of DOG_FILES) {
      const { meta } = atlas(file);
      expect(meta.collar!.y, file).toBeGreaterThan(5);
      expect(meta.cycles!.walk!.distance, file).toBeGreaterThan(5);
    }
    expect(atlas('walker').meta.hand!.y).toBeGreaterThan(15);
    // La punta de la manguera, adelante de la vecina y a la altura de la cintura.
    const nozzle = atlas('senora').meta.nozzle!;
    expect(nozzle.x).toBeGreaterThan(5);
    expect(nozzle.y).toBeGreaterThan(12);
    expect(nozzle.y).toBeLessThan(40);
  });

  it('los vecinos con comportamiento tienen su dibujo, elija el personaje que elija el jugador', () => {
    const keys = new Set(PEOPLE_ATLASES.map((a) => a.key));
    const anims = new Set(PEOPLE_ATLASES.flatMap((a) => a.anims.map((d) => d.key)));
    for (const def of Object.values(NPC_DEFS)) {
      if (!def.ready || def.kind !== 'person') continue;
      for (const c of CHARACTERS) {
        const look = npcLookFor(def.look, c.id);
        expect(keys.has(TEX.npc(look)), `${def.id} con ${c.id}: ${look}`).toBe(true);
        expect(anims.has(NPC_ANIM.idle(look)), look).toBe(true);
      }
    }
  });
});

describe('gente de plastilina: quién camina por la vereda', () => {
  it('el que va con el celular se reconoce: lo lleva en la mano, y nadie más lo lleva', () => {
    for (const { barrio, crowd } of CROWDS) {
      const looks = crowdLooks(crowd, barrio);
      expect(looks.length).toBe(crowd.length);
      crowd.forEach((p, i) => expect(PHONE_LOOKS.includes(looks[i]), `x ${p.x}`).toBe(p.distracted));
      expect(looks).toEqual(crowdLooks(crowd, barrio)); // siempre igual: sin sorteo
    }
  });

  it('aparecen todos, y los de pasos cortos nunca van apurados', () => {
    const seen = new Set<string>();
    for (const { barrio, crowd } of CROWDS) {
      const own: readonly string[] = LOCAL_WALKERS[barrio as keyof typeof LOCAL_WALKERS] ?? [];
      crowdLooks(crowd, barrio).forEach((look, i) => {
        seen.add(look);
        // Los de un barrio no aparecen en otro.
        if ((LOCALS as string[]).includes(look)) expect(own, barrio).toContain(look);
        if (look === 'lady' || look === 'abuelo') expect(crowd[i].speed).toBeLessThanOrEqual(21);
      });
    }
    expect([...seen].sort()).toEqual([...WALKERS.filter((w) => w !== 'walker'), ...LOCALS].sort());
  });

  it('en una pantalla casi nunca se ve dos veces a la misma persona', () => {
    for (const { barrio, crowd } of CROWDS) {
      const { worst, share } = repeats(crowd, crowdLooks(crowd, barrio));
      expect(worst).toBeLessThanOrEqual(2);
      expect(share).toBeLessThan(0.2);
    }
  });

  it('por atrás, contra las casas, el paseador lleva los perros y los demás se turnan', () => {
    for (const { barrio, layout: { npcs } } of LAYOUTS) {
      const looks = sidewalkLooks(npcs, barrio);
      npcs.forEach((p, i) => expect(looks[i] === 'walker').toBe(p.kind === 'walker'));
      const others = npcs.map((p, i) => ({ x: p.x, look: looks[i] })).filter((p) => p.look !== 'walker');
      if (others.length > 1) expect(repeats(others, others.map((p) => p.look)).worst).toBe(1);
      for (const look of looks) expect(PHONE_LOOKS.includes(look)).toBe(false);
    }
  });
});
