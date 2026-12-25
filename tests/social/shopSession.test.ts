import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { consumeItem, itemCount } from '../../src/core/progress';
import { newRunId } from '../../src/core/RunState';
import { saveStore } from '../../src/core/save';
import { getItem, type ItemId } from '../../src/data/shop';
import { SocialError, type AuthUser, type SocialBackend } from '../../src/social/backend';
import { OnlineSession } from '../../src/social/onlineSession';
import type { RunReportSource } from '../../src/social/runReport';
import type { ProfileState } from '../../src/social/types';
import { SupabaseTestDb } from './pgliteSupabase';

/**
 * La tienda con un perfil online: la sesión del juego de verdad contra la
 * base de datos de verdad (PGlite), con cortes de conexión a pedido.
 */

let db: SupabaseTestDb;
let nick = 0;

class TestBackend implements SocialBackend {
  /** 'before' = el pedido no llega; 'after' = llega y se hace, pero la respuesta se pierde. */
  cut: 'before' | 'after' | null = null;
  /** Si está, sólo se corta esta función. */
  cutOnly: string | null = null;
  readonly calls: string[] = [];
  constructor(private readonly uid: string) {}

  currentUser = (): Promise<AuthUser | null> => Promise.resolve({ id: this.uid, email: null });
  onAuthChange = () => () => undefined;
  signUp = () => Promise.resolve({ needsConfirmation: false });
  signIn = () => Promise.resolve();
  signOut = () => Promise.resolve();
  requestPasswordReset = () => Promise.resolve();
  updatePassword = () => Promise.resolve();

  async rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
    this.calls.push(fn);
    const cut = this.cutOnly && this.cutOnly !== fn ? null : this.cut;
    if (cut === 'before') throw new SocialError('network', 'sin conexión', true);
    const result = await db.rpc<T>(this.uid, fn, args);
    if (cut === 'after') throw new SocialError('network', 'se perdió la respuesta', true);
    return result;
  }
}

/** Una partida perdida en la primera cuadra, con los objetos que se gastaron. */
const lostRun = (itemsUsed: ItemId[], coinsBanked = 12): RunReportSource => ({
  run: { runId: newRunId(), parentRunId: null, continues: 0, startElapsedMs: 0, splits: [40000], crossingsDone: 1, carHits: 0, missionsDone: 0 },
  levelId: 'san-telmo-1',
  mode: 'normal',
  characterId: 'player_default',
  completed: false,
  timeMs: 60000,
  score: 1500,
  assisted: false,
  assistReasons: [],
  startBlock: 0,
  blocksCompleted: 1,
  shoesLeft: 0,
  itemsUsed,
  distancePoints: 1000,
  dodgePoints: 500,
  bonusPoints: 0,
  penaltyPoints: 0,
  crossingBonus: 0,
  speedBonus: 0,
  dodged: 10,
  bestStreak: 5,
  closeCalls: 0,
  attempt: { dodged: 10, crossings: 1, carHits: 0, missions: 0, coinsBanked, achievements: { poopsDodged: 10, safeCrossings: 1 } },
});

const price = (id: ItemId) => getItem(id)!.price;
const have = (id: ItemId) => itemCount(saveStore.get(), id);

let backend: TestBackend;
let session: OnlineSession;
let profileId: string;

/** Lo que dice el servidor, sin pasar por la sesión. */
const server = async () => {
  const [row] = await db.sql<{ s: ProfileState }>(`select private.profile_state($1) as s`, [profileId]);
  return { coins: row.s.stats.coins, earned: row.s.stats.coinsEarned, items: row.s.items };
};

beforeAll(async () => {
  db = await SupabaseTestDb.create();
}, 60000);

afterAll(async () => {
  await db?.close();
});

beforeEach(async () => {
  // Cuenta nueva con 100 monedas, y su perfil como perfil activo de este dispositivo.
  const uid = await db.createUser();
  await db.rpc(uid, 'accept_terms', { p_adult: true, p_terms_version: '1' });
  const state = await db.rpc<ProfileState>(uid, 'create_profile', { p_nickname: `TIENDA ${++nick}`, p_avatar: 'pibe' });
  profileId = state.profile.id;
  await db.sql(`update public.profile_stats set coins = 100, coins_earned = 100 where profile_id = $1`, [profileId]);
  for (const p of saveStore.profiles()) if (p.online) saveStore.deleteProfile(p.id);
  backend = new TestBackend(uid);
  session = new OnlineSession(() => Promise.resolve(backend));
  // Sin servidor configurado la sesión nace apagada: acá se prende a mano.
  session.status = 'starting';
  await session.init();
  expect([session.status, session.playAs(profileId)]).toEqual(['signedIn', 'ok']);
});

describe('comprar con un perfil online', () => {
  it('cobra y entrega el servidor, y la copia de este dispositivo queda igual', async () => {
    expect(saveStore.get().wallet).toEqual({ coins: 100, totalEarned: 100 });
    expect(await session.buyItem('alfajor')).toBe('ok');
    expect(saveStore.get().wallet).toEqual({ coins: 100 - price('alfajor'), totalEarned: 100 });
    expect(have('alfajor')).toBe(1);
    expect(await server()).toEqual({ coins: 40, earned: 100, items: { alfajor: 1 } });
    expect(await session.buyItem('alfajor')).toBe('coins');
    expect(await server()).toEqual({ coins: 40, earned: 100, items: { alfajor: 1 } });
  });

  it('con el máximo de un objeto avisa y no cobra', async () => {
    await db.sql(`insert into public.profile_items (profile_id, item_id, count) values ($1, 'broche', 99)`, [profileId]);
    expect(await session.buyItem('broche')).toBe('full');
    expect((await server()).coins).toBe(100);
  });

  it('sin conexión no se compra; al volver, el mismo botón alcanza (sin esperar el reintento automático)', async () => {
    backend.cut = 'before';
    expect(await session.buyItem('botas')).toBe('offline');
    expect(session.status).toBe('offline');
    expect(await session.buyItem('botas')).toBe('offline');
    expect(await server()).toEqual({ coins: 100, earned: 100, items: {} });
    backend.cut = null;
    expect(await session.buyItem('botas')).toBe('ok');
    expect(await server()).toEqual({ coins: 50, earned: 100, items: { botas: 1 } });
  });

  it('si se corta después de cobrar, apretar de nuevo no cobra otra vez; la compra siguiente es otra', async () => {
    backend.cut = 'after';
    expect(await session.buyItem('broche')).toBe('offline');
    backend.cut = null;
    expect(await server()).toEqual({ coins: 70, earned: 100, items: { broche: 1 } });
    expect(await session.buyItem('broche')).toBe('ok');
    expect(await server()).toEqual({ coins: 70, earned: 100, items: { broche: 1 } });
    expect([saveStore.get().wallet.coins, have('broche')]).toEqual([70, 1]);
    expect(await session.buyItem('broche')).toBe('ok');
    expect(await server()).toEqual({ coins: 40, earned: 100, items: { broche: 2 } });
  });

  it('si después del corte ya se vio el estado nuevo, comprar otra vez es comprar otro', async () => {
    backend.cut = 'after';
    expect(await session.buyItem('broche')).toBe('offline');
    backend.cut = null;
    await session.refresh();
    expect(have('broche')).toBe(1);
    expect(await session.buyItem('broche')).toBe('ok');
    expect(await server()).toEqual({ coins: 40, earned: 100, items: { broche: 2 } });
  });

  it('un objeto distinto después del corte es otra compra', async () => {
    backend.cut = 'after';
    await session.buyItem('broche');
    backend.cut = null;
    expect(await session.buyItem('espinaca')).toBe('ok');
    expect(await server()).toEqual({ coins: 30, earned: 100, items: { broche: 1, espinaca: 1 } });
  });

  it('con la sesión cerrada, o con el perfil de otra cuenta, pide entrar; un perfil local no pasa por acá', async () => {
    await session.signOut();
    expect(await session.buyItem('broche')).toBe('session');
    const local = saveStore.profiles().find((p) => !p.online)!;
    saveStore.selectProfile(local.id);
    expect(await session.buyItem('broche')).toBe('error');
  });
});

describe('objetos usados en partidas que todavía no se mandaron', () => {
  /** Como hace la escena de juego: se descuenta en el dispositivo y se informa al terminar. */
  const play = (itemsUsed: ItemId[], coinsBanked?: number) => {
    saveStore.update((s) => itemsUsed.forEach((id) => consumeItem(s, id)));
    return session.reportRun(lostRun(itemsUsed, coinsBanked))!;
  };
  const settled = async (id: string) => {
    for (let i = 0; i < 200 && session.submission(id)?.state === 'sending'; i++) await new Promise((r) => setTimeout(r, 5));
    return session.submission(id);
  };

  it('la partida llega con sus objetos y el servidor los descuenta', async () => {
    await session.buyItem('botas');
    const sent = await settled(play(['botas']));
    expect(sent).toMatchObject({ state: 'done', result: { status: 'valid', reasons: [] } });
    expect((await server()).items).toEqual({});
    expect(have('botas')).toBe(0);
  });

  it('mientras está en la cola, el objeto gastado no reaparece aunque el servidor todavía lo cuente', async () => {
    await session.buyItem('botas');
    await session.buyItem('broche');
    backend.cut = 'before';
    backend.cutOnly = 'submit_run';
    const id = play(['botas']);
    expect((await settled(id))?.state).toBe('queued');
    // El estado de la cuenta sí llega, y dice que las botas siguen ahí.
    await session.refresh();
    expect((await server()).items).toEqual({ botas: 1, broche: 1 });
    expect([have('botas'), have('broche')]).toEqual([0, 1]);
    backend.cut = null;
    await session.refresh();
    expect(session.submission(id)).toMatchObject({ state: 'done', result: { status: 'valid' } });
    expect((await server()).items).toEqual({ broche: 1 });
    expect([have('botas'), have('broche')]).toEqual([0, 1]);
  });

  it('antes de comprar se mandan las partidas pendientes: traen las monedas que faltan', async () => {
    expect(await session.buyItem('botas')).toBe('ok');
    backend.cut = 'before';
    const id = play([], 12);
    await settled(id);
    backend.cut = null;
    // Quedaban 50 y las botas cuestan eso; con las 12 de la partida alcanza para el alfajor (60).
    expect(await session.buyItem('alfajor')).toBe('ok');
    expect(session.submission(id)?.state).toBe('done');
    expect(await server()).toEqual({ coins: 2, earned: 112, items: { botas: 1, alfajor: 1 } });
  });
});
