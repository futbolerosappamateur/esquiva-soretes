import { describe, expect, it } from 'vitest';
import { COIN_TUNING, ITEM_TUNING, PLAYER_TUNING } from '../src/config/balance';
import { checkCharacterUnlocks, coinUnlockProgress, unlockProgress } from '../src/core/achievementsLogic';
import {
  buyItem,
  canBuy,
  carriedItems,
  consumeItem,
  createDefaultSave,
  creditCoins,
  itemCount,
  migrateSave,
  setItemAtHome,
  type SaveData,
} from '../src/core/progress';
import { createRun, equipItems, runFromCheckpoint, shoesLeft, spendRunItem } from '../src/core/RunState';
import { CHARACTERS, getCharacter } from '../src/data/characters';
import { getItem, ITEM_IDS, ITEMS } from '../src/data/shop';
import { ICON_FRAMES } from '../src/graphics/keys';
import { computeLevelRules } from '../src/social/rules/gameRules';
import { ScoreSystem } from '../src/systems/ScoreSystem';

const REF = { barrioId: 'san-telmo', levelIndex: 0 };

/** Un perfil que juntó `coins` monedas jugando. */
function saveWith(coins: number): SaveData {
  const save = createDefaultSave();
  creditCoins(save, coins);
  return save;
}

describe('Tienda: los objetos', () => {
  it('cada uno tiene su precio, su ícono y su texto, y van del más barato al más caro', () => {
    expect(new Set(ITEM_IDS).size).toBe(ITEMS.length);
    expect(new Set(ITEMS.map((i) => i.icon)).size).toBe(ITEMS.length);
    for (const item of ITEMS) {
      expect(Object.values(ICON_FRAMES), item.id).toContain(item.icon);
      expect(item.name).toBe(item.name.toUpperCase());
      expect(item.effect).toBe(item.effect.toUpperCase());
      expect(getItem(item.id)).toBe(item);
    }
    const prices = ITEMS.map((i) => i.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(prices[0]).toBeGreaterThan(0);
    // Lo que promete el texto es lo que hace.
    expect(getItem('espinaca')!.effect).toContain(`${ITEM_TUNING.espinaca.duration} SEGUNDOS`);
    expect(PLAYER_TUNING.lives + ITEM_TUNING.alfajor.extraLives).toBe(4);
    // Una sola tecla (y un solo botón en el celular): un solo objeto se usa a pedido.
    expect(ITEMS.filter((i) => i.usage === 'key').map((i) => i.id)).toEqual(['espinaca']);
  });

  it('precios al alcance: repetir cualquier nivel dos veces paga el más caro, y una sola no paga todos', () => {
    const dearest = Math.max(...ITEMS.map((i) => i.price));
    const all = ITEMS.reduce((sum, i) => sum + i.price, 0);
    for (const l of computeLevelRules()) {
      // Repetido: las monedas sueltas y la misión, sin premios de primera vez ni estrellas nuevas.
      const replay = l.coins + l.missionCoins;
      expect(replay * 2, l.id).toBeGreaterThanOrEqual(dearest);
      expect(replay, l.id).toBeLessThan(all);
    }
  });
});

describe('Tienda: comprar, llevar y gastar', () => {
  it('comprar baja el saldo y nunca el total juntado', () => {
    const save = saveWith(100);
    expect(buyItem(save, 'alfajor')).toBe('ok');
    expect(save.wallet).toEqual({ coins: 40, totalEarned: 100 });
    expect(buyItem(save, 'espinaca')).toBe('ok');
    expect(save.wallet).toEqual({ coins: 0, totalEarned: 100 });
    expect(save.items.stock).toEqual({ alfajor: 1, espinaca: 1 });
  });

  it('sin monedas suficientes o con el máximo, no cobra ni entrega', () => {
    const save = saveWith(29);
    expect(canBuy(save, 'broche')).toBe('coins');
    expect(buyItem(save, 'broche')).toBe('coins');
    expect(save.wallet.coins).toBe(29);
    expect(itemCount(save, 'broche')).toBe(0);
    creditCoins(save, 1);
    expect(canBuy(save, 'broche')).toBe('ok');
    save.items.stock.broche = ITEM_TUNING.maxStock;
    expect(buyItem(save, 'broche')).toBe('full');
    expect(save.wallet.coins).toBe(30);
    expect(itemCount(save, 'broche')).toBe(ITEM_TUNING.maxStock);
  });

  it('a la partida va uno de cada uno de los que hay, menos los que se dejan en casa', () => {
    const save = saveWith(0);
    expect(carriedItems(save)).toEqual([]);
    save.items.stock = { alfajor: 3, broche: 1, botas: 2 };
    expect(carriedItems(save)).toEqual(['broche', 'botas', 'alfajor']);
    setItemAtHome(save, 'botas', true);
    setItemAtHome(save, 'botas', true);
    expect(save.items.home).toEqual(['botas']);
    expect(carriedItems(save)).toEqual(['broche', 'alfajor']);
    setItemAtHome(save, 'botas', false);
    expect(carriedItems(save)).toEqual(['broche', 'botas', 'alfajor']);
  });

  it('gastar descuenta de a uno y nunca queda en negativo', () => {
    const save = saveWith(0);
    save.items.stock = { botas: 2 };
    expect(consumeItem(save, 'botas')).toBe(true);
    expect(itemCount(save, 'botas')).toBe(1);
    expect(consumeItem(save, 'botas')).toBe(true);
    expect(consumeItem(save, 'botas')).toBe(false);
    expect(save.items.stock).toEqual({});
  });

  it('el guardado conserva los objetos y descarta lo que no sirve; uno de antes de la tienda sigue igual', () => {
    const save = saveWith(500);
    buyItem(save, 'botas');
    setItemAtHome(save, 'espinaca', true);
    expect(migrateSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
    const broken = migrateSave({ ...save, items: { stock: { botas: -3, espinaca: 2.7, alfajor: 4000, broche: 'mil', escoba: 5 }, home: ['alfajor', 'escoba', 7] } });
    expect(broken.items).toEqual({ stock: { espinaca: 2, alfajor: ITEM_TUNING.maxStock }, home: ['alfajor'] });
    const { items, ...before } = save;
    expect(items).toBeTruthy();
    const old = migrateSave(before);
    expect(old.items).toEqual({ stock: {}, home: [] });
    expect(old.wallet).toEqual({ coins: 450, totalEarned: 500 });
  });
});

describe('Personajes: con su desafío o juntando monedas, lo que pase primero', () => {
  it('se destraba al llegar al total, y gastar no lo vuelve a trabar', () => {
    const save = saveWith(299);
    const portero = getCharacter('player_portero');
    expect(coinUnlockProgress(save, portero)).toEqual({ current: 299, target: 300, done: false });
    expect(checkCharacterUnlocks(save)).toEqual([]);
    creditCoins(save, 1);
    // Aunque gaste antes de que el juego lo revise: vale lo juntado, no lo que queda.
    expect(buyItem(save, 'alfajor')).toBe('ok');
    expect(checkCharacterUnlocks(save).map((c) => c.id)).toEqual(['player_portero']);
    expect(unlockProgress(save, portero).done).toBe(false);
    while (buyItem(save, 'broche') === 'ok');
    expect(checkCharacterUnlocks(save)).toEqual([]);
    expect(save.unlocks.characters).toContain('player_portero');
  });

  it('el desafío sigue valiendo sin una sola moneda', () => {
    const save = saveWith(0);
    save.achievements.safeCrossings = 25;
    expect(checkCharacterUnlocks(save).map((c) => c.id)).toEqual(['player_police']);
  });

  it('los iniciales y los personajes futuros no se destraban con monedas', () => {
    const save = saveWith(100_000);
    expect(coinUnlockProgress(save, getCharacter('player_default'))).toBeNull();
    expect(coinUnlockProgress(save, getCharacter('player_neighbor'))).toBeNull();
    expect(checkCharacterUnlocks(save).map((c) => c.id)).toEqual(['player_portero', 'player_hose', 'player_dogwalker', 'player_police']);
  });

  it('los totales se alcanzan jugando: con la campaña completa ya hay varios, y con dos vueltas, todos', () => {
    const totals = CHARACTERS.flatMap((c) => (c.unlock.kind === 'achievement' ? [c.unlock.coins] : []));
    const levels = computeLevelRules();
    const replay = levels.reduce((sum, l) => sum + l.coins + l.missionCoins, 0);
    // La primera vez, con una sola estrella por nivel.
    const first = replay + levels.reduce((sum, l) => sum + l.missionFirstBonus + COIN_TUNING.newStarCoins, 0);
    expect(totals.filter((t) => t <= first).length).toBeGreaterThanOrEqual(2);
    expect(Math.max(...totals)).toBeLessThanOrEqual(first + replay);
    // Pero no en el primer nivel.
    const best = levels[0].coins + levels[0].missionCoins + levels[0].missionFirstBonus + 3 * COIN_TUNING.newStarCoins;
    expect(Math.min(...totals)).toBeGreaterThan(best * 2);
  });
});

describe('Los objetos en la partida', () => {
  it('lleva uno de cada uno; el alfajor suma su zapatilla y es la primera que se pierde', () => {
    const run = createRun(REF);
    equipItems(run, ['botas', 'botas']);
    expect(run.items).toEqual(['botas']);
    expect(run.lives).toBe(PLAYER_TUNING.lives);
    equipItems(run, ['alfajor']);
    expect(run.lives).toBe(PLAYER_TUNING.lives + 1);
    // En los resultados y los récords, el máximo sigue siendo tres.
    expect(shoesLeft(run)).toBe(3);
    run.lives--;
    expect(shoesLeft(run)).toBe(3);
    run.lives--;
    expect(shoesLeft(run)).toBe(2);
  });

  it('cada uno se gasta una sola vez y queda anotado para el servidor', () => {
    const run = createRun(REF);
    equipItems(run, ['espinaca', 'broche']);
    expect(spendRunItem(run, 'botas')).toBe(false);
    expect(spendRunItem(run, 'espinaca')).toBe(true);
    expect(spendRunItem(run, 'espinaca')).toBe(false);
    expect(run.items).toEqual(['broche']);
    expect(run.itemsUsed).toEqual(['espinaca']);
  });

  it('al retomar desde una esquina es otro intento: nada usado, y lleva los que queden', () => {
    const run = createRun(REF);
    equipItems(run, ['alfajor', 'botas']);
    spendRunItem(run, 'alfajor');
    run.checkpoint = {
      blocksCompleted: 1,
      x: 3000,
      y: 180,
      score: new ScoreSystem(0).toSnapshot(),
      coins: 4,
      crossingsDone: 1,
      missionDone: false,
      carHits: 0,
      elapsedMs: 30000,
      splits: [30000],
      missionsDone: 0,
    };
    const retry = runFromCheckpoint(run);
    expect([retry.items, retry.itemsUsed, retry.lives]).toEqual([[], [], PLAYER_TUNING.lives]);
    equipItems(retry, ['botas']);
    expect([retry.items, retry.lives]).toEqual([['botas'], PLAYER_TUNING.lives]);
    // El intento anterior no cambia: es el que se informa.
    expect(run.itemsUsed).toEqual(['alfajor']);
  });
});
