// Las pruebas corren en Node, pero el proyecto no trae sus tipos (el juego es del
// navegador) y pngjs tampoco trae los suyos. Acá va lo poco que usa
// tests/sprites.test.ts para leer los PNG de los personajes.
declare module 'node:fs' {
  export function readFileSync(path: string): Uint8Array;
}

declare module 'pngjs' {
  export const PNG: {
    sync: { read(data: Uint8Array): { width: number; height: number; data: Uint8Array } };
  };
}
