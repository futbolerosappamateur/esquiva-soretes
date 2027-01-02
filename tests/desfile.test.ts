import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { campaignDone, finalStats } from '../src/core/especiales';
import { createDefaultSave, ensureBarrio } from '../src/core/progress';
import { BARRIOS } from '../src/data/campaign';
import { DESFILE, PASOS } from '../src/data/desfile';
import { ESPECIALES } from '../src/data/especiales';

const completa = () => {
  const save = createDefaultSave();
  for (const b of BARRIOS) {
    const bp = ensureBarrio(save, b.id);
    Object.assign(bp, { unlocked: true, completed: true });
    for (const l of b.levels) bp.levels[l.id] = { completed: true, stars: 3, bestScore: 100, bestTimeMs: 1000 } as never;
  }
  return save;
};

describe('el desfile del final', () => {
  it('desfila alguien de cada barrio y nadie se repite', () => {
    expect(DESFILE.map((d) => d.id)).toEqual(BARRIOS.map((b) => b.id));
    expect(new Set(DESFILE.map((d) => d.look)).size).toBe(48);
    for (const d of DESFILE) expect(() => readFileSync(`public/assets/gente/${d.look}@4.json`, 'utf8'), d.look).not.toThrow();
  });

  it('la lámina tiene los pasos de todos (npm run desfile:gente)', () => {
    for (const escala of [4, 6]) {
      const { frames, meta } = JSON.parse(readFileSync(`public/assets/desfile/gente@${escala}.json`, 'utf8'));
      for (const d of DESFILE) for (let i = 0; i < PASOS.length; i++) expect(frames[`${d.id}${i}`], d.id + i).toBeDefined();
      expect(Math.max(meta.size.w, meta.size.h)).toBeLessThanOrEqual(4096);
    }
  });

  it('la campaña está completa sólo con los 48 barrios', () => {
    expect(campaignDone(createDefaultSave())).toBe(false);
    const save = completa();
    expect(campaignDone(save)).toBe(true);
    save.barrios[BARRIOS[30].id].completed = false;
    expect(campaignDone(save)).toBe(false);
  });

  it('cuenta lo logrado', () => {
    const save = completa();
    save.especiales[ESPECIALES[0].id] = { won: true, stars: 2, bestScore: 10, plays: 1 };
    save.wallet.totalEarned = 321;
    expect(finalStats(save)).toEqual({ barrios: 48, niveles: 144, estrellas: 432, maxEstrellas: 432, especiales: 1, maxEspeciales: ESPECIALES.length, monedas: 321 });
  });
});
