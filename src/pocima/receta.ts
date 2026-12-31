/** Un frasco: sus capas, de abajo para arriba. */
export type Frasco = readonly number[];
export interface Movida {
  from: number;
  to: number;
}

/** ¿Está lleno, y de una sola pócima? */
export const listo = (f: Frasco, alto: number) => f.length === alto && f.every((c) => c === f[0]);

/** Cuántas capas pasan de un frasco al otro (0: no se puede). */
export function pasan(a: Frasco, b: Frasco, alto: number): number {
  if (!a.length || b.length >= alto || listo(a, alto)) return 0;
  const color = a[a.length - 1];
  if (b.length && b[b.length - 1] !== color) return 0;
  let n = 0;
  while (n < a.length && a[a.length - 1 - n] === color) n += 1;
  return Math.min(n, alto - b.length);
}

export function volcar(frascos: readonly Frasco[], { from, to }: Movida, alto: number): Frasco[] {
  const n = pasan(frascos[from], frascos[to], alto);
  const out = [...frascos];
  out[from] = frascos[from].slice(0, frascos[from].length - n);
  out[to] = [...frascos[to], ...frascos[from].slice(frascos[from].length - n)];
  return out;
}

/** Las movidas que sirven para algo: pasar un frasco entero a uno vacío no cambia nada, y dos vacíos dan lo mismo. */
export function movidas(frascos: readonly Frasco[], alto: number): Movida[] {
  const out: Movida[] = [];
  frascos.forEach((a, from) => {
    let vacio = false;
    frascos.forEach((b, to) => {
      if (from === to || !pasan(a, b, alto)) return;
      if (!b.length) {
        if (vacio || a.every((c) => c === a[0])) return;
        vacio = true;
      }
      out.push({ from, to });
    });
  });
  return out;
}

const tramos = (frascos: readonly Frasco[]) => frascos.reduce((n, f) => n + f.reduce((k, c, i) => k + (i === 0 || f[i - 1] !== c ? 1 : 0), 0), 0);
const clave = (frascos: readonly Frasco[]) => frascos.map((f) => f.join('')).sort().join('|');

/**
 * La receta: las movidas para dejar cada pócima en su frasco, o `null` si no
 * sale (o si hay que pensar más que `tope`). Cada volcada junta, como mucho, un
 * tramo con otro: con eso se sabe qué camino conviene mirar primero.
 */
export function receta(inicio: readonly Frasco[], alto: number, tope = 6000): Movida[] | null {
  const r = buscar(inicio, alto, tope);
  return typeof r === 'string' ? null : r;
}

/** ¿Ya no hay salida? Dice que sí sólo cuando es evidente: lo que queda es llevar y traer lo mismo. */
export const sinSalida = (frascos: readonly Frasco[], alto: number) => buscar(frascos, alto, 24) === 'agotado';

function buscar(inicio: readonly Frasco[], alto: number, tope: number): Movida[] | 'agotado' | 'tope' {
  const colores = new Set(inicio.flat()).size;
  interface Nodo {
    frascos: readonly Frasco[];
    g: number;
    padre: Nodo | null;
    por: Movida | null;
  }
  // Una pila por cada costo: siempre se sigue por lo último que se vio del más barato.
  const pilas: Nodo[][] = [];
  const poner = (n: Nodo) => {
    const f = n.g + 2 * (tramos(n.frascos) - colores);
    (pilas[f] ??= []).push(n);
  };
  const vistos = new Set([clave(inicio)]);
  poner({ frascos: inicio, g: 0, padre: null, por: null });
  for (let k = 0; k < tope; k++) {
    const pila = pilas.find((p) => p?.length);
    if (!pila) return 'agotado';
    const nodo = pila.pop()!;
    if (nodo.frascos.every((f) => !f.length || listo(f, alto))) {
      const out: Movida[] = [];
      for (let n: Nodo | null = nodo; n?.por; n = n.padre) out.push(n.por);
      return out.reverse();
    }
    for (const por of movidas(nodo.frascos, alto)) {
      const frascos = volcar(nodo.frascos, por, alto);
      const id = clave(frascos);
      if (vistos.has(id)) continue;
      vistos.add(id);
      poner({ frascos, g: nodo.g + 1, padre: nodo, por });
    }
  }
  return 'tope';
}
