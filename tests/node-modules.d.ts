// Las pruebas corren en Node, pero el proyecto no trae sus tipos (el juego es del
// navegador) y pngjs tampoco trae los suyos. Acá va lo poco que usa
// tests/sprites.test.ts para leer los PNG de los personajes y tests/artFiles.test.ts para revisar los archivos.
declare module 'node:fs' {
  export function readFileSync(path: string): Uint8Array;
  export function readFileSync(path: string, encoding: 'utf8'): string;
  export function readdirSync(path: string, options: { recursive: true }): string[];
  export function statSync(path: string): { size: number; isFile(): boolean };
}

declare module 'pngjs' {
  export const PNG: {
    sync: { read(data: Uint8Array): { width: number; height: number; data: Uint8Array } };
  };
}
