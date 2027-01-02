/** Versión del juego (package.json), definida por Vite al compilar. */
declare const __APP_VERSION__: string;

/** Los .json de los atlas, por dirección (los junta scripts/vite/plugins.mjs). */
declare module 'virtual:atlas-data' {
  const data: Record<string, object | undefined>;
  export default data;
}

/** Los de la gente, que viajan aparte (ídem). */
declare module 'virtual:atlas-gente' {
  const data: Record<string, object | undefined>;
  export default data;
}

/** La versión de cada carpeta de public/ (ídem). En desarrollo no hay ninguna. */
declare module 'virtual:asset-versions' {
  const versions: Record<string, string | undefined>;
  export default versions;
}
