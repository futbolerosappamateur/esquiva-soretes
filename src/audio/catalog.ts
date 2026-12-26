import { barrioMusic } from '../data/barrioMusic';
import { TRACKS, type Track, type TrackName } from './music';
import { buildStyle, isStyleId, type StyleId } from './styles';

/**
 * Qué se le puede pedir a audio.playMusic:
 *   'menu', 'game'       los dos temas originales
 *   'barrio:san-telmo'   el tema en el género de ese barrio (data/barrioMusic.ts)
 *   'comparsa'           el candombe de Monserrat sin el repique, que lo toca el jugador
 *   'estilo:tango'       el tema en ese género, sin variaciones (para la prueba de música)
 */
export type MusicKey = TrackName | 'comparsa' | `barrio:${string}` | `estilo:${StyleId}`;

export const barrioMusicKey = (barrioId: string): MusicKey => `barrio:${barrioId}`;
export const styleMusicKey = (style: StyleId): MusicKey => `estilo:${style}`;

/** Los temas se arman la primera vez que se piden (es rápido: son listas de notas). */
const built = new Map<string, Track>();

function build(key: MusicKey): Track {
  if (key === 'menu' || key === 'game') return TRACKS[key];
  if (key === 'comparsa') {
    const full = trackFor(barrioMusicKey('monserrat'));
    return { ...full, channels: full.channels.filter((c) => c.inst !== 'repique') };
  }
  const split = key.indexOf(':');
  const kind = key.slice(0, split);
  const id = key.slice(split + 1);
  if (kind === 'estilo' && isStyleId(id)) return buildStyle(id);
  if (kind === 'barrio') {
    const music = barrioMusic(id);
    return buildStyle(music.style, music);
  }
  return TRACKS.game;
}

export function trackFor(key: MusicKey): Track {
  let track = built.get(key);
  if (!track) {
    track = build(key);
    built.set(key, track);
  }
  return track;
}
