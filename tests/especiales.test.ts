import { describe, expect, it } from 'vitest';
import { COIN_TUNING, ESPECIAL_TUNING } from '../src/config/balance';
import { applyEspecialResult, especialProgress, especialRanking, isEspecialUnlocked } from '../src/core/especiales';
import { applyLevelResult, createDefaultSave, ensureBarrio, isBarrioCompleted, isBarrioUnlocked, migrateSave, type SaveData } from '../src/core/progress';
import { BARRIOS, getBarrio, nextBarrio } from '../src/data/campaign';
import { ESPECIALES, especialesOf } from '../src/data/especiales';

/** Un guardado con ese barrio recién completado. */
function finished(barrioId: string): SaveData {
  const save = createDefaultSave();
  ensureBarrio(save, barrioId).unlocked = true;
  getBarrio(barrioId)!.levels.forEach((_, levelIndex) => applyLevelResult(save, { barrioId, levelIndex }, { stars: 1, score: 10, coins: 0 } as never));
  return save;
}
const RUN = { won: true, stars: 2, score: 3000, coins: 30 };

describe('los niveles especiales', () => {
  it('hay al menos uno por barrio de los que se juegan, y la pelea final va en el último', () => {
    const playable = BARRIOS.filter((b) => b.levels.length > 0);
    for (const b of playable) expect(especialesOf(b.id).length, b.id).toBeGreaterThan(0);
    // La pantalla del barrio y el mapa muestran hasta tres.
    for (const b of playable) expect(especialesOf(b.id).length, b.id).toBeLessThan(4);
    expect(especialesOf(playable[playable.length - 1].id).slice(-1)[0]?.id).toBe('reina');
    for (const e of ESPECIALES) expect(getBarrio(e.barrioId)?.levels.length, e.id).toBeGreaterThan(0);
    expect(especialesOf('san-telmo').map((e) => e.id)).toEqual(['paseaperros', 'gato']);
    expect(especialesOf('la-boca').map((e) => e.id)).toEqual(['bote', 'caminito']);
    expect(especialesOf('villa-lugano').map((e) => e.id)).toEqual(['carrera', 'correo']);
    expect(especialesOf('belgrano').map((e) => e.id)).toEqual(['dragon', 'rulemanes']);
    expect(especialesOf('san-nicolas').map((e) => e.id)).toEqual(['mozo', 'subte']);
    expect(especialesOf('recoleta').map((e) => e.id)).toEqual(['exposicion', 'estatua']);
    expect(especialesOf('mataderos').map((e) => e.id)).toEqual(['sapo', 'sortija']);
    expect(especialesOf('puerto-madero').map((e) => e.id)).toEqual(['grua']);
    expect(especialesOf('retiro').map((e) => e.id)).toEqual(['senales']);
    expect(especialesOf('balvanera').map((e) => e.id)).toEqual(['maniquies']);
    expect(especialesOf('san-cristobal').map((e) => e.id)).toEqual(['mudanza']);
    expect(especialesOf('constitucion').map((e) => e.id)).toEqual(['tortillas']);
    expect(especialesOf('barracas').map((e) => e.id)).toEqual(['galletitas']);
    expect(especialesOf('parque-patricios').map((e) => e.id)).toEqual(['milonga']);
    expect(especialesOf('nueva-pompeya').map((e) => e.id)).toEqual(['inundacion']);
    expect(especialesOf('boedo').map((e) => e.id)).toEqual(['espuma']);
    expect(especialesOf('parque-chacabuco').map((e) => e.id)).toEqual(['minigolf']);
    expect(especialesOf('caballito').map((e) => e.id)).toEqual(['tranvia']);
    expect(especialesOf('almagro').map((e) => e.id)).toEqual(['fronton']);
    expect(especialesOf('villa-crespo').map((e) => e.id)).toEqual(['atasco']);
    expect(especialesOf('colegiales').map((e) => e.id)).toEqual(['pulgas']);
    expect(especialesOf('nunez').map((e) => e.id)).toEqual(['iman']);
    expect(especialesOf('saavedra').map((e) => e.id)).toEqual(['pelotas']);
    expect(especialesOf('coghlan').map((e) => e.id)).toEqual(['flipper']);
    expect(especialesOf('villa-urquiza').map((e) => e.id)).toEqual(['helado']);
    expect(especialesOf('villa-pueyrredon').map((e) => e.id)).toEqual(['metegol']);
    expect(especialesOf('agronomia').map((e) => e.id)).toEqual(['arreo']);
    expect(especialesOf('parque-chas').map((e) => e.id)).toEqual(['barredora']);
    expect(especialesOf('villa-ortuzar').map((e) => e.id)).toEqual(['tesoro']);
    expect(especialesOf('chacarita').map((e) => e.id)).toEqual(['castillo']);
    expect(especialesOf('la-paternal').map((e) => e.id)).toEqual(['pocima']);
    expect(especialesOf('villa-gral-mitre').map((e) => e.id)).toEqual(['alunizaje']);
    expect(especialesOf('villa-santa-rita').map((e) => e.id)).toEqual(['colados']);
    expect(especialesOf('villa-del-parque').map((e) => e.id)).toEqual(['pelotero']);
    expect(especialesOf('villa-devoto').map((e) => e.id)).toEqual(['pinguino']);
    expect(especialesOf('monte-castro').map((e) => e.id)).toEqual(['pichones']);
    expect(especialesOf('villa-real').map((e) => e.id)).toEqual(['espejos']);
    expect(especialesOf('liniers').map((e) => e.id)).toEqual(['cajon']);
    expect(especialesOf('parque-avellaneda').map((e) => e.id)).toEqual(['tazas']);
    expect(especialesOf('villa-riachuelo').map((e) => e.id)).toEqual(['pista']);
    expect(especialesOf('villa-soldati').map((e) => e.id)).toEqual(['cables']);
    expect(especialesOf('flores').map((e) => e.id)).toEqual(['cantero']);
    expect(especialesOf('floresta').map((e) => e.id)).toEqual(['clavados']);
    expect(especialesOf('velez-sarsfield').map((e) => e.id)).toEqual(['recital']);
    expect(especialesOf('villa-luro').map((e) => e.id)).toEqual(['supervecina', 'reina']);
    expect(especialesOf('palermo').map((e) => e.id)).toEqual(['moto', 'barrilete']);
    expect(especialesOf('monserrat').map((e) => e.id)).toEqual(['limpiavidrios', 'comparsa']);
    expect(especialesOf('versalles').map((e) => e.id)).toEqual(['picado', 'bochas']);
  });

  it('se abren al completar su barrio, y no antes', () => {
    for (const { id, barrioId } of ESPECIALES) {
      expect(isEspecialUnlocked(createDefaultSave(), id)).toBe(false);
      const save = finished(barrioId);
      expect(isBarrioCompleted(save, barrioId)).toBe(true);
      expect(isEspecialUnlocked(save, id)).toBe(true);
    }
  });

  it('nunca frenan la campaña: el barrio que sigue se abre sin jugarlos', () => {
    const next = nextBarrio('monserrat')!.id;
    const save = finished('monserrat');
    expect(isBarrioUnlocked(save, next)).toBe(true);
    applyEspecialResult(save, 'limpiavidrios', { won: false, stars: 0, score: 0, coins: 0 });
    expect(isBarrioUnlocked(save, next)).toBe(true);
  });

  it('pagan las estrellas nuevas una sola vez, y una parte de lo juntado', () => {
    const save = createDefaultSave();
    const star = COIN_TUNING.newStarCoins * ESPECIAL_TUNING.starWorth;
    expect(applyEspecialResult(save, 'moto', RUN)).toEqual({ newStars: 2, newRecord: true, coins: 2 * star + 10 });
    expect(applyEspecialResult(save, 'moto', RUN)).toEqual({ newStars: 0, newRecord: false, coins: 10 });
    expect(applyEspecialResult(save, 'moto', { ...RUN, stars: 3, score: 3500 })).toEqual({ newStars: 1, newRecord: true, coins: star + 10 });
  });

  it('una vuelta mala no baja nada, y perder no da récord', () => {
    const save = createDefaultSave();
    applyEspecialResult(save, 'moto', RUN);
    applyEspecialResult(save, 'moto', { won: false, stars: 3, score: 9999, coins: 5 });
    expect(especialProgress(save, 'moto')).toEqual({ won: true, stars: 2, bestScore: 3000, plays: 2 });
  });

  it('se guardan, y lo roto o desconocido se descarta', () => {
    const save = createDefaultSave();
    applyEspecialResult(save, 'moto', RUN);
    expect(migrateSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
    const broken = { ...save, especiales: { moto: { won: 'sí', stars: 40, bestScore: -3, plays: 'x' }, otro: { stars: 3 } } };
    expect(migrateSave(broken).especiales).toEqual({ moto: { won: false, stars: 3, bestScore: 0, plays: 0 } });
    const { especiales: _, ...old } = save;
    expect(migrateSave(old).especiales).toEqual({});
  });

  it('tienen su propio ranking, y no tocan los puntajes de los niveles', () => {
    const [a, b, c] = [createDefaultSave(), createDefaultSave(), createDefaultSave()];
    const before = JSON.stringify(a.barrios);
    applyEspecialResult(a, 'moto', RUN);
    applyEspecialResult(b, 'moto', { ...RUN, score: 4200 });
    expect(JSON.stringify(a.barrios)).toBe(before);
    const rows = especialRanking([{ id: 'a', nickname: 'ANA', data: a }, { id: 'b', nickname: 'BETO', data: b }, { id: 'c', nickname: 'CATA', data: c }], 'moto');
    expect(rows.map((r) => [r.nickname, r.score])).toEqual([['BETO', 4200], ['ANA', 3000]]);
    expect(especialRanking([{ id: 'a', nickname: 'ANA', data: a }], 'limpiavidrios')).toEqual([]);
  });
});
