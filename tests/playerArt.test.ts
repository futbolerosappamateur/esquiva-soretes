import { describe, expect, it } from 'vitest';
import { ASSET_MANIFEST } from '../src/assets/manifest';
import { PLAYER_TUNING } from '../src/config/balance';
import { ANIMATION_FRAMES, CHARACTERS, isPlayable } from '../src/data/characters';
import { DIRT_LEVELS, MODELED_LOOKS, PLAYER_LOOKS, playerSheetFiles, PORTRAIT_LOOKS, portraitKey } from '../src/data/playerArt';

interface Point {
  x: number;
  y: number;
}
interface Frame {
  frame: { x: number; y: number; w: number; h: number };
  trimmed: boolean;
  spriteSourceSize: { x: number; y: number; w: number; h: number };
  sourceSize: { w: number; h: number };
  pivot?: Point;
}
interface Atlas {
  frames: Record<string, Frame>;
  meta: {
    size: { w: number; h: number };
    displayScale: number;
    smooth: boolean;
    origin: Point;
    cycles: { walk: { distance: number }; run: { distance: number } };
    spots?: Record<string, Record<string, Point>>;
  };
}

const ATLASES = import.meta.glob('../public/assets/characters/*.json', { eager: true, import: 'default' }) as Record<string, Atlas>;
const FILES = Object.keys(import.meta.glob('../public/assets/characters/*', { query: '?url' })).map((f) => f.split('/').pop()!);
const atlas = (look: string, dirt = 0, scale = 6): Atlas => ATLASES[`../public/assets/characters/${look}-${dirt}@${scale}.json`];
const base = (url: string) => url.split('/').pop()!;
/** Alto (u) del dibujo de un cuadro, de los pies para arriba. */
const height = ({ frames, meta }: Atlas, name: string): number => (meta.origin.y * frames[name].sourceSize.h - frames[name].spriteSourceSize.y) * meta.displayScale;

describe('personajes de plastilina: los archivos', () => {
  it('están las hojas de todos, en los dos detalles, y sus retratos, y no sobra ninguno', () => {
    const sheets = PLAYER_LOOKS.flatMap((look) => DIRT_LEVELS.flatMap((d) => [4, 6].flatMap((s) => Object.values(playerSheetFiles(look, d, s)).map(base))));
    const portraits = PORTRAIT_LOOKS.map((look) => base(ASSET_MANIFEST.find((e) => e.key === portraitKey(look))!.url));
    expect([...FILES].sort()).toEqual([...sheets, ...portraits].sort());
  });

  it('todos los personajes tienen su retrato, y los que se pueden jugar, sus hojas', () => {
    for (const c of CHARACTERS) {
      expect(PORTRAIT_LOOKS, c.id).toContain(c.lookId);
      if (isPlayable(c)) expect(PLAYER_LOOKS, c.id).toContain(c.lookId);
    }
  });

  it('en el manifiesto van sólo los retratos: las hojas se bajan de a un personaje', () => {
    const urls = ASSET_MANIFEST.map((e) => e.url).filter((url) => url.startsWith('assets/characters/'));
    expect(urls).toHaveLength(PORTRAIT_LOOKS.length);
    for (const url of urls) expect(url).toContain('-portrait.');
  });
});

describe.each(MODELED_LOOKS)('hojas modeladas de %s', (look) => {
  it('traen todos los cuadros que pide el juego, con la caminata y la corrida enteras', () => {
    const needed = [...new Set(Object.values(ANIMATION_FRAMES).flat()), ...[4, 5, 6, 7].flatMap((i) => [`walk${i}`, `run${i}`])];
    for (const d of DIRT_LEVELS) for (const s of [4, 6]) for (const frame of needed) expect(atlas(look, d, s).frames[frame], `${look}-${d}@${s} ${frame}`).toBeDefined();
    // La cabecita de la barra de progreso viene en la limpia.
    expect(atlas(look).frames.head).toBeDefined();
  });

  it('se paran y se dan vuelta sobre los pies', () => {
    for (const d of DIRT_LEVELS) {
      const { frames, meta } = atlas(look, d);
      expect(meta.smooth).toBe(true);
      // Phaser da vuelta el dibujo sobre "pivot": si no fuera el apoyo, al mirar para atrás se correría de lugar.
      for (const [name, f] of Object.entries(frames)) expect(f.pivot, name).toEqual(meta.origin);
    }
  });

  it('miden lo que mide una persona al lado del pibe', () => {
    const [idle, win] = [height(atlas(look), 'idle0'), height(atlas(look), 'win1')];
    const [low, high] = look === 'runner' ? [40, 45] : [48, 56];
    expect(idle).toBeGreaterThan(low);
    expect(idle).toBeLessThan(high);
    // Con los brazos en alto no se sale de lo que entra en la pantalla de festejo.
    expect(win).toBeLessThan(high + 6);
  });

  it('corren sin patinar, a un ritmo que se ve bien', () => {
    const { walk, run } = atlas(look).meta.cycles;
    expect(run.distance).toBeGreaterThan(walk.distance * 1.4);
    const fps = (8 * PLAYER_TUNING.runSpeed) / run.distance;
    expect(fps).toBeGreaterThan(10);
    expect(fps).toBeLessThan(20);
  });

  it('las tres suciedades son el mismo dibujo, y entran en la placa de cualquier celular', () => {
    for (const s of [4, 6]) {
      const [clean, ...dirty] = DIRT_LEVELS.map((d) => atlas(look, d, s));
      for (const other of dirty) {
        for (const [name, f] of Object.entries(other.frames)) {
          // El barro suma un poquito en los zapatos: el resto queda en su lugar.
          expect(Math.abs(f.spriteSourceSize.y - clean.frames[name].spriteSourceSize.y), name).toBeLessThanOrEqual(1);
          expect(f.sourceSize, name).toEqual(clean.frames[name].sourceSize);
        }
        expect({ ...other.meta, image: 0, size: 0 }).toEqual({ ...clean.meta, image: 0, size: 0 });
      }
      for (const { meta } of [clean, ...dirty]) expect(Math.max(meta.size.w, meta.size.h)).toBeLessThanOrEqual(4096);
    }
  });
});

describe('los puntos del dibujo que usa el juego', () => {
  const spots = (look: string, name: string): Point[] => {
    const { frames, meta } = atlas(look);
    return Object.keys(frames)
      .filter((f) => f !== 'head')
      .map((f) => {
        expect(meta.spots?.[f]?.[name], `${look} ${f}`).toBeDefined();
        return meta.spots![f][name];
      });
  };

  it('el paseador lleva las correas de la mano en todos los cuadros', () => {
    for (const { x, y } of spots('paseador', 'hand')) {
      expect(Math.abs(x)).toBeLessThan(16);
      expect(y).toBeGreaterThan(8);
      expect(y).toBeLessThan(60);
    }
  });

  it('la manguera moja para adelante cuando se usa', () => {
    spots('vieja', 'nozzle');
    const { x, y } = atlas('vieja').meta.spots!.special0.nozzle;
    expect(x).toBeGreaterThan(8);
    expect(y).toBeGreaterThan(15);
    expect(y).toBeLessThan(35);
  });

  it('el silbatazo sale de la boca del policía', () => {
    for (const { y } of spots('policia', 'mouth')) {
      expect(y).toBeGreaterThan(22);
      expect(y).toBeLessThan(48);
    }
  });
});
