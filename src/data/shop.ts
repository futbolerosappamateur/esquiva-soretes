/**
 * Tienda del barrio: objetos que ayudan en la partida. Se compran con las
 * monedas que se juntan jugando (nunca con dinero real).
 *
 * Reglas (decididas en docs/PLAN.md):
 *  - Las partidas con objetos cuentan para los rankings: cuanto más se juega,
 *    más facilidades se consiguen. El servidor sabe qué objetos se usaron en
 *    cada partida y comprueba que el perfil los tenga (docs/ONLINE.md).
 *  - A cada partida se lleva uno de cada uno de los que se tengan; los que el
 *    jugador prefiere guardar quedan en casa.
 *  - Un objeto se gasta recién cuando hace efecto: si no hizo falta, sigue ahí.
 *  - Gastar monedas no vuelve a trabar a nadie: los personajes miran el total
 *    juntado (CharacterUnlock.coins), no el saldo.
 *
 * El servidor usa estos mismos precios: si cambian, correr
 * `npm run online:rules`. Lo que hace cada objeto está en ITEM_TUNING.
 */
export type ItemId = 'broche' | 'espinaca' | 'botas' | 'alfajor';

export interface ItemDef {
  id: ItemId;
  name: string;
  /** Qué hace, en pocas palabras (entra en su tarjeta de la tienda). */
  effect: string;
  /** Precio en monedas del juego. */
  price: number;
  /** Cuadro del ícono (graphics/keys.ts). */
  icon: string;
  /** Cómo se usa: a pedido (tecla Q o su botón) o solo, cuando hace falta. */
  usage: 'key' | 'auto';
}

/** De la más barata a la más cara: repetir un nivel da unas 50 monedas. */
export const ITEMS: ItemDef[] = [
  {
    id: 'broche',
    name: 'BROCHE DE ROPA',
    effect: 'SI PISÁS UNO, EL OLOR NO TE MAREA: SEGUÍS AL TOQUE.',
    price: 30,
    icon: 'item-broche',
    usage: 'auto',
  },
  {
    id: 'espinaca',
    name: 'LATA DE ESPINACA',
    effect: 'TURBO POR 5 SEGUNDOS, CUANDO VOS QUERÉS.',
    price: 40,
    icon: 'item-espinaca',
    usage: 'key',
  },
  {
    id: 'botas',
    name: 'BOTAS DE LLUVIA',
    effect: 'EL PRIMER SORETE QUE PISÁS NO TE ENSUCIA NI TE FRENA.',
    price: 50,
    icon: 'item-botas',
    usage: 'auto',
  },
  {
    id: 'alfajor',
    name: 'ALFAJOR',
    effect: 'UNA ZAPATILLA DE MÁS: SALÍS CON CUATRO.',
    price: 60,
    icon: 'item-alfajor',
    usage: 'auto',
  },
];

export const ITEM_IDS: ItemId[] = ITEMS.map((i) => i.id);

/** Cuántos hay de cada objeto (los que faltan, cero). */
export type ItemStock = Partial<Record<ItemId, number>>;

export function getItem(id: string): ItemDef | undefined {
  return ITEMS.find((i) => i.id === id);
}
