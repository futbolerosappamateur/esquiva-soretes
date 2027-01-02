import { BARRIOS } from './campaign';
import { LOCAL_WALKERS } from './people';

/** Los barrios que no tienen gente propia desfilan con alguien de siempre. */
const DE_SIEMPRE: Record<string, string> = { 'san-telmo': 'musico', monserrat: 'mate', versalles: 'vecina' };

/** El desfile del final: alguien de cada barrio, en el orden de la campaña. */
export const DESFILE = BARRIOS.map((b) => ({ id: b.id, name: b.name, look: (LOCAL_WALKERS as Record<string, readonly string[]>)[b.id]?.[0] ?? DE_SIEMPRE[b.id] }));
/** Los cuadros de caminar que lleva cada uno en su lámina (npm run desfile). */
export const PASOS = [0, 2, 4, 6] as const;
