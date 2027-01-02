import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BARRIOS } from '../src/data/campaign';
import { ESPECIALES } from '../src/data/especiales';

const leer = (file: string) => readFileSync(`src/${file}`, 'utf8');

describe('las escenas de los especiales viajan aparte', () => {
  const lista = leer('scenes/escenasEspeciales.ts');

  it('están todas las que puede abrir una llamada', () => {
    const claves = [...lista.matchAll(/\[SCENES\.([A-Z_]+)\]/g)].map((m) => m[1]);
    const nombres = new Map([...leer('config/constants.ts').matchAll(/^  ([A-Z_]+): '([A-Za-z]+)'/gm)].map((m) => [m[1], m[2]]));
    expect(claves.map((k) => nombres.get(k)).sort()).toEqual(ESPECIALES.map((e) => e.scene).sort());
  });

  it('nadie las importa directo: volverían a pesar al abrir el juego', () => {
    const escenas = readdirSync('src/scenes', { recursive: true }).filter((f) => /extends EspecialScene/.test(leer(`scenes/${f}`)));
    expect(escenas).toHaveLength(ESPECIALES.length);
    const juntas = ['main.ts', ...readdirSync('src/scenes', { recursive: true }).map((f) => `scenes/${f}`)].map(leer).join('\n');
    for (const f of escenas) expect(juntas).not.toMatch(new RegExp(`from '\\./(scenes/)?${f.slice(0, -3)}'`));
  });
});

describe('los nombres no se repiten', () => {
  it('ni los de los 144 niveles ni los de los especiales', () => {
    const niveles = BARRIOS.flatMap((b) => b.levels.map((l) => l.name));
    const especiales = ESPECIALES.map((e) => e.name);
    expect(niveles).toHaveLength(144);
    for (const nombres of [niveles, especiales]) expect(nombres.filter((n, i) => nombres.indexOf(n) !== i)).toEqual([]);
  });
});
