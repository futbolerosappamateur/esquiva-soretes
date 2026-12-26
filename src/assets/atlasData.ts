import data from 'virtual:atlas-data';

/**
 * Dónde está cada dibujo dentro de su lámina (el .json que acompaña a cada
 * atlas). Viaja adentro del código (lo junta scripts/vite/plugins.mjs): son unos cientos
 * de bytes por lámina, y pedirlos de a uno cuesta un viaje de ida y vuelta al
 * servidor por cada una. Si uno no está, se devuelve su dirección y se baja.
 */
export const atlasData = (url: string): object | string => data[url] ?? url;
