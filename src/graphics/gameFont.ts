import fontUrl from '../assets/fonts/geologica-semibold.ttf';

/** La letra del juego (Geologica SemiBold). Viene en un archivo aparte: hay que esperarla antes de escribir. */
const FAMILY = 'Esquiva Geologica';
const WEIGHT = 600;

let fontLoad: Promise<boolean> | null = null;

/** Carga la letra (una sola vez; si falla, se usa una del sistema). */
export function loadGameFont(): Promise<boolean> {
  if (!fontLoad) {
    fontLoad = (async () => {
      try {
        if (typeof FontFace === 'undefined' || !document.fonts) return false;
        const face = new FontFace(FAMILY, `url(${fontUrl})`, { weight: String(WEIGHT) });
        await face.load();
        document.fonts.add(face);
        return true;
      } catch (err) {
        console.warn('No se pudo cargar la letra del juego: se usa una del sistema.', err);
        return false;
      }
    })();
  }
  return fontLoad;
}

/** La letra como fuente CSS de canvas (también para dibujar textos dentro de texturas, como el logo). */
export const gameFont = (px: number): string => `${WEIGHT} ${px}px "${FAMILY}", "Segoe UI", Roboto, Arial, sans-serif`;
