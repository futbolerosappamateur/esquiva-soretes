import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import page from '../index.html?raw';
import { atlasData, fetchPeopleData } from '../src/assets/atlasData';
import { ART_GROUPS, ASSET_MANIFEST } from '../src/assets/manifest';
import { menuFiles } from '../src/assets/menuFiles';
import { Prefetcher } from '../src/assets/prefetch';
import { versioned } from '../src/assets/versions';
import { saveStore } from '../src/core/save';
import { ANIMAL_ART, animalArtUrl } from '../src/data/animals';
import { CHARACTERS } from '../src/data/characters';
import { CITY_ATLASES, cityFiles } from '../src/data/cityFiles';
import { MENU_HOUSES } from '../src/data/houses';
import { urbanAtlasUrl } from '../src/data/urban';
import { housesNear } from '../src/world/houses/housePlan';
import { menuStreet } from '../src/world/houses/levelHouses';

const PUBLIC = new Set(Object.keys(import.meta.glob('../public/assets/**/*', { query: '?url' })).map((f) => f.replace('../public/', '')));
/** Un equipo con placa integrada o un celular (4), y uno con placa aparte (6). */
const DETAILS = [4, 6];

/** Lo que pide al abrir un equipo de cada detalle (el manifiesto lo elige una sola vez: se carga de nuevo). */
async function openedAt(scale: number): Promise<string[]> {
  vi.stubGlobal('location', { search: `?scale=${scale}` });
  vi.resetModules();
  return (await import('../src/assets/menuFiles')).menuFiles();
}

afterEach(() => {
  vi.unstubAllGlobals();
  saveStore.resetProgress();
});

describe('lo que se baja para abrir el menú', () => {
  it('son archivos que existen, sin repetir, en los dos detalles', async () => {
    for (const scale of DETAILS) {
      const files = await openedAt(scale);
      expect(files.filter((f) => f.includes('@')).every((f) => f.includes(`@${scale}.`))).toBe(true);
      expect(new Set(files).size).toBe(files.length);
      for (const file of files) expect(PUBLIC.has(file), file).toBe(true);
    }
  });

  it('es poco: cada archivo de más es demora', async () => {
    // Al 25/12/2026 son 23 archivos: 1,09 MB con detalle 4 y 1,56 MB con detalle 6. Si algo de esto
    // no se ve en el menú, va en otro grupo del manifiesto (assets/manifest.ts).
    for (const [scale, limit] of [[4, 1.2e6], [6, 1.7e6]]) {
      const files = await openedAt(scale);
      expect(files.length).toBeLessThanOrEqual(26);
      expect(files.reduce((sum, f) => sum + readFileSync(`public/${f}`).length, 0)).toBeLessThan(limit);
    }
  });

  it('trae las casas que se ven al abrir', () => {
    expect(MENU_HOUSES).toEqual(housesNear(menuStreet().houses, 0, 0));
  });

  it('trae al personaje elegido, limpio', () => {
    vi.stubGlobal('location', { search: '?scale=4' });
    for (const { id, lookId } of CHARACTERS.filter((c) => PUBLIC.has(`assets/characters/${c.lookId}-0@4.webp`))) {
      saveStore.update((s) => (s.selectedCharacter = id));
      expect(menuFiles().filter((f) => f.startsWith('assets/characters/'))).toEqual([`assets/characters/${lookId}-0@4.webp`, `assets/characters/${lookId}-0@4.json`]);
    }
  });

  it('lo que la página pide por adelantado es parte de eso (si no, se bajaría de más)', async () => {
    const early = [...page.matchAll(/<link rel="preload"[^>]*href="\/([^"]+)"/g)].map((m) => m[1]);
    expect(early.length).toBeGreaterThan(0);
    for (const scale of DETAILS) expect(await openedAt(scale)).toEqual(expect.arrayContaining(early));
  });
});

describe('los dibujos definitivos', () => {
  it('cada uno dice cuándo hace falta y no hay dos con la misma clave', () => {
    for (const e of ASSET_MANIFEST) expect(ART_GROUPS, e.key).toContain(e.group);
    expect(new Set(ASSET_MANIFEST.map((e) => e.key)).size).toBe(ASSET_MANIFEST.length);
  });

  it('las láminas traen sus medidas adentro del código: no se piden aparte', async () => {
    const atlases = [
      ...ASSET_MANIFEST.flatMap((e) => (e.kind === 'atlas' ? [e.atlasUrl] : [])),
      ...CITY_ATLASES.map((key) => cityFiles(key, 4).atlas!),
      ...Object.values(ANIMAL_ART).map((art) => animalArtUrl(art).json),
      ...(['urbanos', 'frente'] as const).map((name) => urbanAtlasUrl(name).atlas),
    ];
    // Las de la gente llegan después, mientras se mira el menú; hasta entonces, cada lámina pediría la suya.
    expect(atlasData('assets/gente/vecina@4.json')).toBe('assets/gente/vecina@4.json');
    await fetchPeopleData();
    for (const url of atlases) expect(atlasData(url), url).toHaveProperty('frames');
    // La que no está se baja por su cuenta.
    expect(atlasData('assets/otra.json')).toBe('assets/otra.json');
  });
});

describe('la versión de cada dibujo', () => {
  const versions = { 'assets/gente': 'a1', 'assets/fondos/aguaribay-01': 'b2' };

  it('es la de su carpeta, así al publicar uno nuevo no se usa el guardado', () => {
    expect(versioned('assets/gente/perros@4.webp', versions)).toBe('assets/gente/perros@4.webp?v=a1');
    expect(versioned('assets/fondos/aguaribay-01/casas.webp', versions)).toBe('assets/fondos/aguaribay-01/casas.webp?v=b2');
  });

  it('se pone una sola vez, y no a lo que viene de otro lado', () => {
    const once = versioned('assets/gente/perros@4.webp', versions);
    expect(versioned(once, versions)).toBe(once);
    for (const url of ['https://ejemplo.supabase.co/storage/avisos/uno.webp', 'data:image/png;base64,AAAA', 'data/caba-barrios.geojson']) expect(versioned(url, versions)).toBe(url);
  });
});

describe('lo que se adelanta mientras se mira el menú', () => {
  /** Un servidor de mentira: anota qué le piden, y cada archivo llega (o falla) cuando se lo dice. */
  function server() {
    const asked: string[] = [];
    const pending = new Map<string, { resolve: () => void; reject: () => void }>();
    const prefetcher = new Prefetcher((url) => {
      asked.push(url);
      return new Promise<void>((resolve, reject) => pending.set(url, { resolve, reject: () => reject(new Error(url)) }));
    });
    const settle = async (how: 'resolve' | 'reject', ...urls: string[]) => {
      for (const url of urls) pending.get(url)![how]();
      await new Promise((done) => setTimeout(done));
    };
    return { asked, prefetcher, arrive: (...urls: string[]) => settle('resolve', ...urls), fail: (...urls: string[]) => settle('reject', ...urls) };
  }

  it('lo urgente se pide todo junto; el resto, en orden y de a cuatro', async () => {
    const { asked, prefetcher, arrive } = server();
    void prefetcher.now(['a', 'b', 'c', 'd', 'e']);
    expect(asked).toEqual(['a', 'b', 'c', 'd', 'e']);
    void prefetcher.add(['1', '2', '3', '4', '5', '6']);
    expect(asked).toHaveLength(5);
    await arrive('a', 'b');
    expect(asked.slice(5)).toEqual(['1']);
    await arrive('c', 'd', 'e');
    expect(asked.slice(5)).toEqual(['1', '2', '3', '4']);
    await arrive('3');
    expect(asked.slice(5)).toEqual(['1', '2', '3', '4', '5']);
  });

  it('avisa cuando terminaron todos, también los que ya venían en camino', async () => {
    const { asked, prefetcher, arrive, fail } = server();
    let done = false;
    void prefetcher.add(['a', 'b']);
    void prefetcher.add(['b', 'c', 'c']).then(() => (done = true));
    expect(asked).toEqual(['a', 'b', 'c']);
    await arrive('a', 'c');
    expect(done).toBe(false);
    // Uno que no llega no deja a nadie esperando.
    await fail('b');
    expect(done).toBe(true);
  });

  it('no repite lo que ya llegó, y vuelve a intentar lo que falló', async () => {
    const { asked, prefetcher, arrive, fail } = server();
    void prefetcher.add(['a', 'b']);
    await arrive('a');
    await fail('b');
    void prefetcher.add(['a', 'b']);
    expect(asked).toEqual(['a', 'b', 'b']);
  });

  it('espera mientras una pantalla baja lo suyo', async () => {
    const { asked, prefetcher, arrive } = server();
    void prefetcher.add(['1', '2', '3', '4', '5', '6']);
    const map = prefetcher.hold();
    const level = prefetcher.hold();
    await arrive('1', '2', '3');
    expect(asked).toHaveLength(4);
    // Soltarla dos veces es lo mismo que una: todavía la frena la otra.
    map();
    map();
    expect(asked).toHaveLength(4);
    level();
    expect(asked).toHaveLength(6);
  });
});
