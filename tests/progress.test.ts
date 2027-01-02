import { describe, expect, it } from 'vitest';
import {
  applyLevelResult,
  barrioProgressPercent,
  createDefaultSave,
  creditCoins,
  isBarrioUnlocked,
  isLevelUnlocked,
  levelProgress,
  migrateSave,
  pendingUnlocks,
  spendCoins,
} from '../src/core/progress';
import { createRun, runFromCheckpoint, takeUnbankedCoins } from '../src/core/RunState';
import { BARRIOS, getBarrio } from '../src/data/campaign';
import { STARTER_CHARACTERS } from '../src/data/characters';
import { ScoreSystem } from '../src/systems/ScoreSystem';

const ST = { barrioId: 'san-telmo', levelIndex: 0 };

describe('Progreso de la campaña', () => {
  it('arranca con San Telmo desbloqueado y Monserrat bloqueado', () => {
    const s = createDefaultSave();
    expect(isBarrioUnlocked(s, 'san-telmo')).toBe(true);
    expect(isBarrioUnlocked(s, 'monserrat')).toBe(false);
    expect(isLevelUnlocked(s, ST)).toBe(true);
    expect(isLevelUnlocked(s, { barrioId: 'san-telmo', levelIndex: 1 })).toBe(false);
    expect(s.unlocks.characters).toEqual(STARTER_CHARACTERS);
  });

  it('completar los tres niveles de San Telmo desbloquea Monserrat (con una estrella alcanza)', () => {
    const s = createDefaultSave();
    const r1 = applyLevelResult(s, ST, { score: 1000, stars: 1 });
    expect(r1.firstCompletion).toBe(true);
    expect(isLevelUnlocked(s, { barrioId: 'san-telmo', levelIndex: 1 })).toBe(true);
    applyLevelResult(s, { barrioId: 'san-telmo', levelIndex: 1 }, { score: 1000, stars: 1 });
    expect(isBarrioUnlocked(s, 'monserrat')).toBe(false);
    const r3 = applyLevelResult(s, { barrioId: 'san-telmo', levelIndex: 2 }, { score: 1000, stars: 1 });
    expect(r3.barrioCompleted).toBe(true);
    expect(r3.unlockedBarrio).toBe('monserrat');
    expect(isBarrioUnlocked(s, 'monserrat')).toBe(true);
    expect(pendingUnlocks(s)).toEqual(['monserrat']);
    // Repetir un nivel no vuelve a "desbloquear" ni baja las estrellas.
    const again = applyLevelResult(s, ST, { score: 500, stars: 1 });
    expect(again.unlockedBarrio).toBeNull();
    expect(again.barrioCompleted).toBe(false);
  });

  it('las estrellas y el récord del nivel nunca bajan', () => {
    const s = createDefaultSave();
    applyLevelResult(s, ST, { score: 9000, stars: 3 });
    const r = applyLevelResult(s, ST, { score: 4000, stars: 1 });
    expect(r.newStars).toBe(0);
    expect(r.newRecord).toBe(false);
    const lp = levelProgress(s, 'san-telmo-1');
    expect(lp.stars).toBe(3);
    expect(lp.bestScore).toBe(9000);
    expect(lp.plays).toBe(2);
    expect(barrioProgressPercent(s, getBarrio('san-telmo')!)).toBe(33);
  });

  it('monedas: se acreditan y se gastan sin quedar en negativo', () => {
    const s = createDefaultSave();
    creditCoins(s, 30);
    expect(spendCoins(s, 50)).toBe(false);
    expect(spendCoins(s, 20)).toBe(true);
    expect(s.wallet).toEqual({ coins: 10, totalEarned: 30 });
  });
});

describe('Migración del guardado', () => {
  it('sin datos (o datos de la v0.1) crea un progreso nuevo', () => {
    expect(migrateSave(null)).toEqual(createDefaultSave());
    expect(migrateSave({ bestScore: 999 })).toEqual(createDefaultSave());
  });

  it('rescata datos válidos y descarta los corruptos', () => {
    const raw = {
      version: 2,
      barrios: {
        'san-telmo': { unlocked: true, completed: true, levels: { 'san-telmo-1': { completed: true, stars: 7, bestScore: -5, plays: 'x' } } },
        inventado: { unlocked: true },
      },
      wallet: { coins: 42.7, totalEarned: 'muchas' },
      selectedCharacter: 'player_portero',
      seenUnlocks: ['san-telmo', 'barrio-falso'],
    };
    const s = migrateSave(raw);
    expect(s.barrios.inventado).toBeUndefined();
    expect(levelProgress(s, 'san-telmo-1')).toEqual({ completed: true, stars: 3, bestScore: 0, plays: 0 });
    // Un barrio completo desbloquea el siguiente aunque ese dato se haya perdido.
    expect(isBarrioUnlocked(s, 'monserrat')).toBe(true);
    expect(s.wallet.coins).toBe(42);
    expect(s.wallet.totalEarned).toBe(0);
    // No se puede elegir un personaje que no está desbloqueado.
    expect(s.selectedCharacter).toBe('player_default');
    expect(s.seenUnlocks).toEqual(['san-telmo']);
  });

  it('un barrio donde ya se completó algún nivel nunca queda bloqueado (aunque cambie el orden de la campaña)', () => {
    const s = migrateSave({ version: 2, barrios: { monserrat: { unlocked: false, completed: false, levels: { 'monserrat-1': { completed: true, stars: 2, bestScore: 5000, plays: 2 } } } } });
    expect(isBarrioUnlocked(s, 'monserrat')).toBe(true);
    expect(isLevelUnlocked(s, { barrioId: 'monserrat', levelIndex: 1 })).toBe(true);
  });

  it('después de Monserrat viene Versalles', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat']) for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    expect(isBarrioUnlocked(s, 'versalles')).toBe(true);
  });

  it('después de Versalles viene La Boca', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles']) {
      expect(isBarrioUnlocked(s, 'la-boca')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'la-boca')).toBe(true);
  });

  it('después de La Boca viene Palermo', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca']) {
      expect(isBarrioUnlocked(s, 'palermo')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'palermo')).toBe(true);
  });

  it('después de Palermo viene Villa Lugano', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo']) {
      expect(isBarrioUnlocked(s, 'villa-lugano')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'villa-lugano')).toBe(true);
  });

  it('después de Villa Lugano viene Belgrano', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano']) {
      expect(isBarrioUnlocked(s, 'belgrano')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'belgrano')).toBe(true);
  });

  it('después de Belgrano viene San Nicolás', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano']) {
      expect(isBarrioUnlocked(s, 'san-nicolas')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'san-nicolas')).toBe(true);
  });

  it('después de San Nicolás viene Recoleta', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas']) {
      expect(isBarrioUnlocked(s, 'recoleta')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'recoleta')).toBe(true);
  });

  it('después de Recoleta viene Mataderos', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta']) {
      expect(isBarrioUnlocked(s, 'mataderos')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'mataderos')).toBe(true);
  });

  it('después de Mataderos viene Puerto Madero', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos']) {
      expect(isBarrioUnlocked(s, 'puerto-madero')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'puerto-madero')).toBe(true);
  });

  it('después de Puerto Madero viene Retiro', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero']) {
      expect(isBarrioUnlocked(s, 'retiro')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'retiro')).toBe(true);
  });

  it('después de Retiro viene Balvanera', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro']) {
      expect(isBarrioUnlocked(s, 'balvanera')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'balvanera')).toBe(true);
  });

  it('después de Balvanera viene San Cristóbal', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera']) {
      expect(isBarrioUnlocked(s, 'san-cristobal')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'san-cristobal')).toBe(true);
  });

  it('después de San Cristóbal viene Constitución', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal']) {
      expect(isBarrioUnlocked(s, 'constitucion')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'constitucion')).toBe(true);
  });

  it('después de Constitución viene Barracas', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion']) {
      expect(isBarrioUnlocked(s, 'barracas')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'barracas')).toBe(true);
  });

  it('después de Barracas viene Parque Patricios', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas']) {
      expect(isBarrioUnlocked(s, 'parque-patricios')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'parque-patricios')).toBe(true);
  });

  it('después de Parque Patricios viene Nueva Pompeya', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios']) {
      expect(isBarrioUnlocked(s, 'nueva-pompeya')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'nueva-pompeya')).toBe(true);
  });

  it('después de Nueva Pompeya viene Boedo', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya']) {
      expect(isBarrioUnlocked(s, 'boedo')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'boedo')).toBe(true);
  });

  it('después de Boedo viene Parque Chacabuco', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo']) {
      expect(isBarrioUnlocked(s, 'parque-chacabuco')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'parque-chacabuco')).toBe(true);
  });

  it('después de Parque Chacabuco viene Caballito', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco']) {
      expect(isBarrioUnlocked(s, 'caballito')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'caballito')).toBe(true);
  });

  it('después de Caballito viene Almagro', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito']) {
      expect(isBarrioUnlocked(s, 'almagro')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'almagro')).toBe(true);
  });

  it('después de Almagro viene Villa Crespo', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro']) {
      expect(isBarrioUnlocked(s, 'villa-crespo')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'villa-crespo')).toBe(true);
  });

  it('después de Villa Crespo viene Colegiales', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo']) {
      expect(isBarrioUnlocked(s, 'colegiales')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'colegiales')).toBe(true);
  });

  it('después de Colegiales viene Núñez', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales']) {
      expect(isBarrioUnlocked(s, 'nunez')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'nunez')).toBe(true);
  });

  it('después de Núñez viene Saavedra', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez']) {
      expect(isBarrioUnlocked(s, 'saavedra')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'saavedra')).toBe(true);
  });

  it('después de Saavedra viene Coghlan', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra']) {
      expect(isBarrioUnlocked(s, 'coghlan')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'coghlan')).toBe(true);
  });

  it('después de Coghlan viene Villa Urquiza', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan']) {
      expect(isBarrioUnlocked(s, 'villa-urquiza')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'villa-urquiza')).toBe(true);
  });

  it('después de Villa Urquiza viene Villa Pueyrredón', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza']) {
      expect(isBarrioUnlocked(s, 'villa-pueyrredon')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'villa-pueyrredon')).toBe(true);
  });

  it('después de Villa Pueyrredón viene Agronomía', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon']) {
      expect(isBarrioUnlocked(s, 'agronomia')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'agronomia')).toBe(true);
  });

  it('después de Agronomía viene Parque Chas', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia']) {
      expect(isBarrioUnlocked(s, 'parque-chas')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'parque-chas')).toBe(true);
  });

  it('después de Parque Chas viene Villa Ortúzar', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas']) {
      expect(isBarrioUnlocked(s, 'villa-ortuzar')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'villa-ortuzar')).toBe(true);
  });

  it('después de Villa Ortúzar viene Chacarita', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar']) {
      expect(isBarrioUnlocked(s, 'chacarita')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'chacarita')).toBe(true);
  });

  it('después de Chacarita viene La Paternal', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita']) {
      expect(isBarrioUnlocked(s, 'la-paternal')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'la-paternal')).toBe(true);
  });

  it('después de La Paternal viene Villa Gral. Mitre', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal']) {
      expect(isBarrioUnlocked(s, 'villa-gral-mitre')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'villa-gral-mitre')).toBe(true);
  });

  it('después de Villa Gral. Mitre viene Villa Santa Rita', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal', 'villa-gral-mitre']) {
      expect(isBarrioUnlocked(s, 'villa-santa-rita')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'villa-santa-rita')).toBe(true);
  });

  it('después de Villa Santa Rita viene Villa del Parque', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal', 'villa-gral-mitre', 'villa-santa-rita']) {
      expect(isBarrioUnlocked(s, 'villa-del-parque')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'villa-del-parque')).toBe(true);
  });

  it('después de Villa del Parque viene Villa Devoto', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal', 'villa-gral-mitre', 'villa-santa-rita', 'villa-del-parque']) {
      expect(isBarrioUnlocked(s, 'villa-devoto')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'villa-devoto')).toBe(true);
  });

  it('después de Villa Devoto viene Monte Castro', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal', 'villa-gral-mitre', 'villa-santa-rita', 'villa-del-parque', 'villa-devoto']) {
      expect(isBarrioUnlocked(s, 'monte-castro')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'monte-castro')).toBe(true);
  });

  it('después de Monte Castro viene Villa Real', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal', 'villa-gral-mitre', 'villa-santa-rita', 'villa-del-parque', 'villa-devoto', 'monte-castro']) {
      expect(isBarrioUnlocked(s, 'villa-real')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'villa-real')).toBe(true);
  });

  it('después de Villa Real viene Liniers', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal', 'villa-gral-mitre', 'villa-santa-rita', 'villa-del-parque', 'villa-devoto', 'monte-castro', 'villa-real']) {
      expect(isBarrioUnlocked(s, 'liniers')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'liniers')).toBe(true);
  });

  it('después de Liniers viene Parque Avellaneda', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal', 'villa-gral-mitre', 'villa-santa-rita', 'villa-del-parque', 'villa-devoto', 'monte-castro', 'villa-real', 'liniers']) {
      expect(isBarrioUnlocked(s, 'parque-avellaneda')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'parque-avellaneda')).toBe(true);
  });

  it('después de Parque Avellaneda viene Villa Riachuelo', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal', 'villa-gral-mitre', 'villa-santa-rita', 'villa-del-parque', 'villa-devoto', 'monte-castro', 'villa-real', 'liniers', 'parque-avellaneda']) {
      expect(isBarrioUnlocked(s, 'villa-riachuelo')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'villa-riachuelo')).toBe(true);
  });

  it('después de Villa Riachuelo viene Villa Soldati', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal', 'villa-gral-mitre', 'villa-santa-rita', 'villa-del-parque', 'villa-devoto', 'monte-castro', 'villa-real', 'liniers', 'parque-avellaneda', 'villa-riachuelo']) {
      expect(isBarrioUnlocked(s, 'villa-soldati')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'villa-soldati')).toBe(true);
  });

  it('después de Villa Soldati viene Flores', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal', 'villa-gral-mitre', 'villa-santa-rita', 'villa-del-parque', 'villa-devoto', 'monte-castro', 'villa-real', 'liniers', 'parque-avellaneda', 'villa-riachuelo', 'villa-soldati']) {
      expect(isBarrioUnlocked(s, 'flores')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'flores')).toBe(true);
  });

  it('después de Flores viene Floresta', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal', 'villa-gral-mitre', 'villa-santa-rita', 'villa-del-parque', 'villa-devoto', 'monte-castro', 'villa-real', 'liniers', 'parque-avellaneda', 'villa-riachuelo', 'villa-soldati', 'flores']) {
      expect(isBarrioUnlocked(s, 'floresta')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'floresta')).toBe(true);
  });

  it('después de Floresta viene Vélez Sarsfield', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal', 'villa-gral-mitre', 'villa-santa-rita', 'villa-del-parque', 'villa-devoto', 'monte-castro', 'villa-real', 'liniers', 'parque-avellaneda', 'villa-riachuelo', 'villa-soldati', 'flores', 'floresta']) {
      expect(isBarrioUnlocked(s, 'velez-sarsfield')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'velez-sarsfield')).toBe(true);
  });

  it('después de Vélez Sarsfield viene Villa Luro', () => {
    const s = createDefaultSave();
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal', 'villa-gral-mitre', 'villa-santa-rita', 'villa-del-parque', 'villa-devoto', 'monte-castro', 'villa-real', 'liniers', 'parque-avellaneda', 'villa-riachuelo', 'villa-soldati', 'flores', 'floresta', 'velez-sarsfield']) {
      expect(isBarrioUnlocked(s, 'villa-luro')).toBe(false);
      for (let i = 0; i < 3; i++) applyLevelResult(s, { barrioId: id, levelIndex: i }, { score: 1000, stars: 1 });
    }
    expect(isBarrioUnlocked(s, 'villa-luro')).toBe(true);
  });

  it('la campaña tiene San Telmo, Monserrat, Versalles, La Boca, Palermo, Villa Lugano, Belgrano, San Nicolás, Recoleta, Mataderos, Puerto Madero, Retiro, Balvanera, San Cristóbal, Constitución, Barracas, Parque Patricios, Nueva Pompeya, Boedo, Parque Chacabuco, Caballito, Almagro, Villa Crespo, Colegiales, Núñez, Saavedra, Coghlan, Villa Urquiza, Villa Pueyrredón, Agronomía, Parque Chas, Villa Ortúzar, Chacarita, La Paternal, Villa Gral. Mitre, Villa Santa Rita, Villa del Parque, Villa Devoto, Monte Castro, Villa Real, Liniers, Parque Avellaneda, Villa Riachuelo, Villa Soldati, Flores, Floresta, Vélez Sarsfield y Villa Luro jugables con 3 niveles de 5 cuadras', () => {
    for (const id of ['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal', 'villa-gral-mitre', 'villa-santa-rita', 'villa-del-parque', 'villa-devoto', 'monte-castro', 'villa-real', 'liniers', 'parque-avellaneda', 'villa-riachuelo', 'villa-soldati', 'flores', 'floresta', 'velez-sarsfield', 'villa-luro']) {
      const b = getBarrio(id)!;
      expect(b.levels).toHaveLength(3);
      for (const l of b.levels) expect(l.blocks).toHaveLength(5);
    }
    expect(BARRIOS.filter((b) => b.levels.length > 0).map((b) => b.id)).toEqual(['san-telmo', 'monserrat', 'versalles', 'la-boca', 'palermo', 'villa-lugano', 'belgrano', 'san-nicolas', 'recoleta', 'mataderos', 'puerto-madero', 'retiro', 'balvanera', 'san-cristobal', 'constitucion', 'barracas', 'parque-patricios', 'nueva-pompeya', 'boedo', 'parque-chacabuco', 'caballito', 'almagro', 'villa-crespo', 'colegiales', 'nunez', 'saavedra', 'coghlan', 'villa-urquiza', 'villa-pueyrredon', 'agronomia', 'parque-chas', 'villa-ortuzar', 'chacarita', 'la-paternal', 'villa-gral-mitre', 'villa-santa-rita', 'villa-del-parque', 'villa-devoto', 'monte-castro', 'villa-real', 'liniers', 'parque-avellaneda', 'villa-riachuelo', 'villa-soldati', 'flores', 'floresta', 'velez-sarsfield', 'villa-luro']);
  });
});

describe('Checkpoints y monedas', () => {
  it('reintentar desde el checkpoint restaura puntaje y monedas sin duplicar nada', () => {
    const run = createRun(ST);
    const score = new ScoreSystem(0);
    score.updateDistance(4000);
    score.addBonus(1000);
    run.coins = 12;
    expect(takeUnbankedCoins(run)).toBe(12); // se acreditan al llegar a la esquina
    run.checkpoint = { blocksCompleted: 1, x: 3700, y: 180, score: score.toSnapshot(), coins: run.coins, crossingsDone: 0, missionDone: false, carHits: 0, elapsedMs: 0, splits: [], missionsDone: 0 };
    // Después del checkpoint juega un poco más y pierde.
    run.coins = 20;
    run.lives = 0;
    run.lifeMarks = ['poop', 'car', 'poop'];
    const retry = runFromCheckpoint(run);
    expect(retry.lives).toBe(3);
    expect(retry.lifeMarks).toEqual([]);
    expect(retry.coins).toBe(12);
    // Las monedas perdidas después del checkpoint no se acreditan; las de antes ya estaban acreditadas.
    expect(takeUnbankedCoins(retry)).toBe(0);
    expect(retry.continues).toBe(1);
    // El puntaje retoma exactamente desde la esquina (con los metros ya cobrados).
    const restored = new ScoreSystem(retry.checkpoint!.score);
    expect(restored.score).toBe(score.score);
    expect(restored.updateDistance(4000)).toBe(0);
  });

  it('repetir una misión desde el checkpoint no da monedas infinitas', () => {
    const run = createRun(ST);
    run.checkpoint = { blocksCompleted: 1, x: 3700, y: 180, score: new ScoreSystem(0).toSnapshot(), coins: 0, crossingsDone: 0, missionDone: false, carHits: 0, elapsedMs: 0, splits: [], missionsDone: 0 };
    let wallet = 0;
    // Tres intentos: en cada uno completa la misión (+21 monedas) y pierde antes de la siguiente esquina.
    let current = run;
    for (let attempt = 0; attempt < 3; attempt++) {
      current = runFromCheckpoint(current);
      current.coins += 21;
      current.lives = 0;
    }
    // Sólo se acredita al llegar a una esquina: el intento final que sí llega acredita una vez.
    current = runFromCheckpoint(current);
    current.coins += 21;
    wallet += takeUnbankedCoins(current);
    expect(wallet).toBe(21);
  });
});
