import { describe, expect, it } from 'vitest';
import { PLAYER_TUNING } from '../src/config/balance';
import { ASSET_MANIFEST, portraitKey } from '../src/assets/manifest';
import { ANIMATION_FRAMES, CHARACTERS } from '../src/data/characters';
import pibe from '../scripts/sprites/pibe.json';
import piba from '../scripts/sprites/piba.json';
import skater from '../scripts/sprites/skater.json';

interface CycleConfig {
  frames: string[];
  distance?: number;
  seconds?: number;
  sequence?: string[];
}
interface SpriteConfig {
  look: string;
  renderScales: number[];
  frames: Record<string, unknown>;
  cycles: Record<string, CycleConfig>;
  shoes?: unknown;
  anchor?: unknown;
}
interface Atlas {
  frames: Record<string, unknown>;
  meta: { smooth?: boolean; cycles?: Record<string, { distance?: number; seconds?: number; order?: string[] }> };
}

// Los personajes de plastilina: cada uno sale de `npm run sprites -- scripts/sprites/<look>.json`
// (limpio, sucio y muy sucio, en dos tamaños).
const CONFIGS = [pibe, piba, skater] as unknown as SpriteConfig[];
const ALL = import.meta.glob('../public/assets/characters/*.json', { eager: true, import: 'default' }) as Record<string, Atlas>;
const atlasesOf = (look: string): [string, Atlas][] => Object.entries(ALL).filter(([file]) => new RegExp(`/${look}-\\d@\\d\\.json$`).test(file));

describe.each(CONFIGS)('Hojas de plastilina de $look', (config) => {
  const atlases = atlasesOf(config.look);

  it('están las tres suciedades en los dos tamaños, con el filtro suave', () => {
    expect(atlases.length).toBe(3 * config.renderScales.length);
    for (const [file, atlas] of atlases) expect(atlas.meta.smooth, file).toBe(true);
  });

  it('trae todos los cuadros que el juego le pide a un personaje', () => {
    // Si falta uno, el juego muestra el de espera en su lugar: no se rompe, pero se ve mal.
    const needed = new Set(Object.values(ANIMATION_FRAMES).flat());
    for (const [file, atlas] of atlases) {
      for (const frame of needed) {
        // De caminar y correr alcanza con el primero: cada personaje trae los cuadros que tenga.
        if (/^(walk|run)[1-9]$/.test(frame)) continue;
        expect(atlas.frames[frame], `${file} ${frame}`).toBeDefined();
      }
      expect(Object.keys(atlas.frames).sort(), file).toEqual(Object.keys(config.frames).sort());
    }
  });

  it('cada ciclo tiene justo los cuadros que nombra la configuración', () => {
    // El juego arma el ciclo con run0, run1... hasta el primero que falte: un cuadro de más
    // (de una versión anterior de la hoja) se colaría en la corrida.
    for (const [file, atlas] of atlases) {
      for (const [name, cycle] of Object.entries(config.cycles)) {
        cycle.frames.forEach((frame, i) => {
          expect(frame, file).toBe(`${name}${i}`);
          expect(atlas.frames[frame], `${file} ${frame}`).toBeDefined();
        });
        expect(atlas.frames[`${name}${cycle.frames.length}`], `${file} ${name}`).toBeUndefined();
      }
    }
  });

  it('cada ciclo dice su ritmo: cuánto avanza por vuelta o cuánto dura', () => {
    for (const [file, atlas] of atlases) {
      for (const [name, cycle] of Object.entries(config.cycles)) {
        const meta = atlas.meta.cycles?.[name];
        expect(meta?.distance, `${file} ${name}`).toBe(cycle.distance);
        expect(meta?.seconds, `${file} ${name}`).toBe(cycle.seconds);
        expect(meta?.order, `${file} ${name}`).toEqual(cycle.sequence);
        expect(cycle.distance ?? cycle.seconds, `${file} ${name}`).toBeGreaterThan(0);
        // El orden sólo nombra cuadros del propio ciclo, y los usa todos.
        if (cycle.sequence) expect([...new Set(cycle.sequence)].sort(), `${file} ${name}`).toEqual([...cycle.frames].sort());
      }
    }
    const { run, walk } = config.cycles;
    if (run.distance) {
      // A pie: cuadros por segundo a la velocidad de correr (salen de la distancia: los pies no patinan).
      const fps = (run.frames.length * PLAYER_TUNING.runSpeed) / run.distance;
      expect(fps).toBeGreaterThan(10);
      expect(fps).toBeLessThan(20);
      // Corriendo se dan pasos más largos que caminando.
      expect(run.distance).toBeGreaterThan(walk.distance! / 2);
    } else {
      // Sobre ruedas: se impulsa más seguido cuando va rápido, y ningún cuadro dura un suspiro.
      expect(run.seconds!).toBeLessThan(walk.seconds!);
      for (const cycle of [run, walk]) {
        const perFrame = cycle.seconds! / (cycle.sequence ?? cycle.frames).length;
        expect(perFrame).toBeGreaterThan(0.08);
        expect(perFrame).toBeLessThan(0.2);
      }
    }
  });

  it('las versiones sucias cambian sólo un poco del dibujo', async () => {
    // El barro va en las zapatillas (o en las ruedas): si una hoja sucia difiere mucho de la limpia,
    // se embarró otra cosa (una remera rayada, la raya de un pantalón).
    const { PNG } = await import('pngjs');
    const fs = await import('node:fs');
    const read = (d: number) => PNG.sync.read(fs.readFileSync(`public/assets/characters/${config.look}-${d}@${config.renderScales[0]}.png`));
    const clean = read(0);
    let opaque = 0;
    for (let i = 3; i < clean.data.length; i += 4) if (clean.data[i] > 128) opaque++;
    const changed = [1, 2].map((d) => {
      const dirty = read(d);
      expect(dirty.width).toBe(clean.width);
      let n = 0;
      let silhouette = 0;
      for (let i = 0; i < clean.data.length; i += 4) {
        if (dirty.data[i + 3] !== clean.data[i + 3]) silhouette++;
        if (Math.abs(dirty.data[i] - clean.data[i]) + Math.abs(dirty.data[i + 1] - clean.data[i + 1]) + Math.abs(dirty.data[i + 2] - clean.data[i + 2]) > 24) n++;
      }
      // El barro no cambia la silueta.
      expect(silhouette).toBe(0);
      return n / opaque;
    });
    expect(changed[0]).toBeGreaterThan(0.002);
    expect(changed[1]).toBeGreaterThan(changed[0] * 1.3);
    expect(changed[1]).toBeLessThan(0.08);
  });

  it('está en el manifiesto, con su retrato, y es de un personaje que se puede elegir', () => {
    for (const d of [0, 1, 2]) expect(ASSET_MANIFEST.some((e) => e.key === `char-${config.look}-${d}`), `char-${config.look}-${d}`).toBe(true);
    expect(ASSET_MANIFEST.some((e) => e.key === portraitKey(config.look))).toBe(true);
    expect(CHARACTERS.some((c) => c.lookId === config.look && c.unlock.kind === 'starter')).toBe(true);
  });
});
