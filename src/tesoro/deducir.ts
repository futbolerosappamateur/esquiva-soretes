/** Lo que se puede saber del terreno mirando los números, sin adivinar. */

/** Las casillas de alrededor de `i`, en un terreno de `cols` × `rows`. */
export function vecinas(i: number, cols: number, rows: number): number[] {
  const [x, y] = [i % cols, Math.floor(i / cols)];
  const out: number[] = [];
  for (let b = Math.max(0, y - 1); b <= Math.min(rows - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(cols - 1, x + 1); a++) if (a !== x || b !== y) out.push(b * cols + a);
  return out;
}

export interface Pistas {
  limpias: Set<number>;
  sucias: Set<number>;
}

/**
 * Las casillas tapadas que seguro están limpias, y las que seguro tienen un sorete.
 * `numero(i)`: el número a la vista, o null si está tapada; `sorete(i)`: ya se sabe que ahí hay uno.
 */
export function deducir(cols: number, rows: number, numero: (i: number) => number | null, sorete: (i: number) => boolean): Pistas {
  const limpias = new Set<number>();
  const sucias = new Set<number>();
  type Regla = { en: number[]; hay: number };
  const reglas = (): Regla[] => {
    const all: Regla[] = [];
    for (let i = 0; i < cols * rows; i++) {
      const n = numero(i);
      if (n === null) continue;
      let hay = n;
      const en: number[] = [];
      for (const v of vecinas(i, cols, rows)) {
        if (sorete(v) || sucias.has(v)) hay -= 1;
        else if (numero(v) === null && !limpias.has(v)) en.push(v);
      }
      if (en.length) all.push({ en, hay });
    }
    return all;
  };
  for (let again = true; again; ) {
    again = false;
    const all = reglas();
    const anotar = ({ en, hay }: Regla) => {
      const a = hay === 0 ? limpias : hay === en.length ? sucias : null;
      if (!a) return;
      for (const i of en) if (!a.has(i)) {
        a.add(i);
        again = true;
      }
    };
    all.forEach(anotar);
    if (again) continue;
    // Un número que mira las mismas casillas que otro, y algunas más.
    for (const a of all) for (const b of all) {
      if (a === b || a.en.length >= b.en.length || !a.en.every((i) => b.en.includes(i))) continue;
      anotar({ en: b.en.filter((i) => !a.en.includes(i)), hay: b.hay - a.hay });
    }
  }
  return { limpias, sucias };
}
