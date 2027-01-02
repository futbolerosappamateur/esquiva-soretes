import data from 'virtual:atlas-data';

/**
 * Dónde está cada dibujo dentro de su lámina (el .json que acompaña a cada
 * atlas). Viaja adentro del código (lo junta scripts/vite/plugins.mjs): son unos cientos
 * de bytes por lámina, y pedirlos de a uno cuesta un viaje de ida y vuelta al
 * servidor por cada una. Si uno no está, se devuelve su dirección y se baja.
 */
export const atlasData = (url: string): object | string => data[url] ?? url;

let gente: Promise<void> | null = null;

/**
 * Trae los de la gente, que son cientos y en el menú no hacen falta (los pide MenuScene). Si un nivel
 * empieza antes de que lleguen, o no se pueden bajar, cada lámina pide el suyo.
 */
export const fetchPeopleData = (): Promise<void> =>
  (gente ??= import('virtual:atlas-gente').then(
    (m) => void Object.assign(data, m.default),
    () => void (gente = null),
  ));
