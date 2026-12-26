import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { COIN_TUNING, ESPECIAL_TUNING } from '../../src/config/balance';
import { applyEspecialResult, especialProgress, type EspecialRunSource } from '../../src/core/especiales';
import { creditCoins } from '../../src/core/progress';
import { saveStore } from '../../src/core/save';
import { getBarrio } from '../../src/data/campaign';
import { ESPECIALES, especialById } from '../../src/data/especiales';
import { SocialError, type AuthUser, type SocialBackend } from '../../src/social/backend';
import { OnlineSession } from '../../src/social/onlineSession';
import { computeEspecialRules, maxEspecialScore } from '../../src/social/rules/especialRules';
import type { EspecialLeaderboard, EspecialRunResult, HistoryEntry, ProfileState } from '../../src/social/types';
import { errorOf, SupabaseTestDb } from './pgliteSupabase';

/**
 * Los niveles especiales online, contra la base de datos de verdad (PGlite):
 * qué acepta el servidor, cuánto paga, el ranking de cada uno y la sesión del
 * juego mandando las vueltas (también sin conexión).
 */

const RULES = computeEspecialRules();
const BOTE = RULES.find((r) => r.id === 'bote')!;
const STAR = COIN_TUNING.newStarCoins * ESPECIAL_TUNING.starWorth;

let db: SupabaseTestDb;
let ids = 0;
type Player = { uid: string; id: string; nick: string };

/** Un jugador nuevo, con esos barrios completos en el servidor. */
async function newPlayer(...barrios: string[]): Promise<Player> {
  const uid = await db.createUser();
  const nick = `REMO ${++ids}`;
  await db.rpc(uid, 'accept_terms', { p_adult: true, p_terms_version: '1' });
  const { profile } = await db.rpc<ProfileState>(uid, 'create_profile', { p_nickname: nick, p_avatar: 'pibe' });
  await complete(profile.id, ...barrios);
  return { uid, id: profile.id, nick };
}
const complete = async (profileId: string, ...barrios: string[]) => {
  for (const b of barrios) for (const l of getBarrio(b)!.levels) await db.sql(`insert into public.profile_levels (profile_id, level_id, completed, stars, best_score, plays) values ($1, $2, true, 1, 100, 1)`, [profileId, l.id]);
};

const report = (over: Record<string, unknown> = {}) => ({ clientRunId: `e-test-${++ids}`, especialId: 'bote', won: true, stars: 2, score: 3000, coins: 10, timeMs: 60_000, playedAt: new Date().toISOString(), clientVersion: 'test', ...over });
const submit = (p: Player, run: object) => db.rpc<EspecialRunResult>(p.uid, 'submit_especial_run', { p_profile: p.id, p_run: run });
const board = (especial: string, viewer: Player | null = null, limit = 50) => db.rpc<EspecialLeaderboard>(viewer?.uid ?? null, 'get_especial_leaderboard', { p_especial: especial, p_viewer: viewer?.id ?? null, p_limit: limit });

beforeAll(async () => {
  db = await SupabaseTestDb.create();
}, 60000);
afterAll(async () => {
  await db?.close();
});

describe('el servidor y las vueltas de los especiales', () => {
  it('conoce los mismos especiales que el juego, y calcula el mismo tope de puntaje', async () => {
    const rows = await db.sql<{ id: string; barrio_id: string }>(`select id, barrio_id from public.game_especiales where active order by id`);
    expect(rows).toEqual(ESPECIALES.map((e) => ({ id: e.id, barrio_id: e.barrioId })).sort((a, b) => (a.id < b.id ? -1 : 1)));
    for (const r of RULES) {
      for (const [ms, coins] of [[r.minTimeMs, r.maxCoins], [61_234, 7], [200_000, 0]]) {
        const [row] = await db.sql<{ top: number }>(`select private.especial_max_score(e, $2, $3) as top from public.game_especiales e where id = $1`, [r.id, ms, coins]);
        expect(row.top, `${r.id} ${ms}`).toBe(maxEspecialScore(r, ms, coins));
      }
    }
  });

  it('paga exactamente lo mismo que el juego: estrellas nuevas una sola vez y parte de lo juntado', async () => {
    const p = await newPlayer('la-boca');
    const save = saveStore.profiles()[0].data;
    const local = { ...save, especiales: {} };
    let earned = 0;
    for (const over of [{ stars: 2, coins: 10 }, { stars: 1, coins: 16 }, { stars: 3, coins: 3, score: 3050 }, { won: false, stars: 0, score: 0, coins: 15 }]) {
      const run = report(over);
      const expected = applyEspecialResult(local, 'bote', run);
      earned += expected.coins;
      const res = await submit(p, run);
      expect(res).toMatchObject({ status: 'valid', reasons: [], official: run.won });
      expect(res.rewards.coins + res.rewards.starCoins).toBe(expected.coins);
      expect(res.state.stats).toMatchObject({ coins: earned, coinsEarned: earned });
      expect(res.state.especiales).toEqual(local.especiales);
    }
    // Para cualquier cantidad de monedas, la misma cuenta de los dos lados.
    const share = await db.sql<{ n: number; pay: number }>(`select n, floor(n * r.especial_coin_share)::int as pay from generate_series(0, 200) n, public.game_rules r`);
    for (const { n, pay } of share) expect(pay, String(n)).toBe(Math.floor(n * ESPECIAL_TUNING.coinShare));
  });

  it('la misma vuelta dos veces cuenta una', async () => {
    const p = await newPlayer('la-boca');
    const run = report();
    const first = await submit(p, run);
    const again = await submit(p, run);
    expect([first.duplicate, again.duplicate]).toEqual([false, true]);
    expect(again.state.stats.coins).toBe(first.state.stats.coins);
    expect(again.state.especiales!.bote.plays).toBe(1);
  });

  it('sin completar el barrio, o con números imposibles, no acredita nada', async () => {
    const none = await newPlayer();
    expect(await submit(none, report())).toMatchObject({ status: 'rejected', reasons: ['especial_locked'], state: { stats: { coins: 0 }, especiales: {} } });
    const p = await newPlayer('la-boca');
    const top = maxEspecialScore(BOTE, 60_000, 10);
    for (const [over, reason] of [
      [{ score: top + 1 }, 'score_impossible'],
      [{ score: -5 }, 'score_impossible'],
      [{ timeMs: BOTE.minTimeMs - 1 }, 'time_impossible'],
      [{ timeMs: null }, 'time_missing'],
    ] as const) {
      const res = await submit(p, report(over));
      expect(res, reason).toMatchObject({ status: 'rejected', official: false, rank: null });
      expect(res.reasons).toEqual([reason]);
      expect(res.state.stats.coins).toBe(0);
    }
    expect((await submit(p, report({ score: top }))).status).toBe('valid');
    expect(await errorOf(submit(p, report({ especialId: 'submarino' })))).toBe('invalid_payload');
    expect(await errorOf(submit(p, report({ won: 'sí' })))).toBe('invalid_payload');
  });

  it('con monedas o estrellas de más queda en revisión: paga lo razonable y no entra al ranking hasta que se apruebe', async () => {
    const p = await newPlayer('la-boca');
    const res = await submit(p, report({ coins: 5000, stars: 9 }));
    expect(res).toMatchObject({ status: 'suspicious', reasons: ['coins_high', 'stars_incoherent'], official: false });
    expect(res.state.stats.coins).toBe(3 * STAR + Math.floor(BOTE.maxCoins / 3));
    const seen = async () => (await board('bote')).rows.some((r) => r.profileId === p.id);
    expect(await seen()).toBe(false);
    await db.rpc(null, 'set_especial_run_status', { p_run: res.runId, p_status: 'valid' }, 'service_role');
    expect(await seen()).toBe(true);
  });

  it('nadie escribe las tablas, usa perfiles ajenos ni aprueba sus propias vueltas', async () => {
    const [a, b] = [await newPlayer('la-boca'), await newPlayer('la-boca')];
    const res = await submit(b, report());
    for (const sql of [`update public.profile_especiales set stars = 3`, `insert into public.especial_runs (id) values (gen_random_uuid())`, `delete from public.game_especiales`]) {
      expect(await errorOf(db.as('authenticated', a.uid, sql))).toMatch(/permission denied/);
    }
    expect(await errorOf(db.rpc(a.uid, 'submit_especial_run', { p_profile: b.id, p_run: report() }))).toBe('profile_not_found');
    expect(await errorOf(db.rpc(null, 'submit_especial_run', { p_profile: b.id, p_run: report() }))).toMatch(/permission denied/);
    expect(await errorOf(db.rpc(b.uid, 'set_especial_run_status', { p_run: res.runId, p_status: 'valid' }))).toMatch(/permission denied/);
    expect(await db.as('authenticated', a.uid, 'select * from public.especial_runs')).toEqual([]);
    expect(await db.as('authenticated', a.uid, 'select * from public.profile_especiales')).toEqual([]);
    expect(await errorOf(db.as('anon', null, 'select * from public.especial_runs'))).toMatch(/permission denied/);
  });

  it('el ranking: la mejor de cada uno, sin ocultos, suspendidos ni bloqueados, y sin mezclar especiales', async () => {
    const [ana, beto, cata, dani] = [await newPlayer('villa-lugano'), await newPlayer('villa-lugano'), await newPlayer('villa-lugano'), await newPlayer('villa-lugano')];
    const race = (p: Player, score: number, over = {}) => submit(p, report({ especialId: 'carrera', score, timeMs: 70_000, ...over }));
    expect((await race(ana, 3000)).rank).toBe(1);
    expect((await race(beto, 4000)).rank).toBe(1);
    expect((await race(ana, 3500)).rank).toBe(2);
    await race(ana, 1000);
    await race(cata, 4500);
    await race(dani, 3500);
    const list = async (viewer: Player | null = null) => (await board('carrera', viewer)).rows.map((r) => [r.rank, r.nickname, r.score]);
    // Con el mismo puntaje, primero quien lo hizo antes.
    expect(await list()).toEqual([[1, cata.nick, 4500], [2, beto.nick, 4000], [3, ana.nick, 3500], [4, dani.nick, 3500]]);
    const short = await board('carrera', dani, 2);
    expect(short.rows).toHaveLength(2);
    expect(short.me).toMatchObject({ rank: 4, score: 3500, isMe: true });
    expect((await board('moto')).rows).toEqual([]);

    await db.rpc(cata.uid, 'update_profile', { p_profile: cata.id, p_changes: { showInRankings: false } });
    await db.rpc(ana.uid, 'block_profile', { p_me: ana.id, p_other: beto.id });
    expect(await list(ana)).toEqual([[1, ana.nick, 3500], [2, dani.nick, 3500]]);
    expect(await list()).toEqual([[1, beto.nick, 4000], [2, ana.nick, 3500], [3, dani.nick, 3500]]);
    await db.rpc(null, 'set_account_ban', { p_account: beto.uid, p_banned: true }, 'service_role');
    expect(await list()).toEqual([[1, ana.nick, 3500], [2, dani.nick, 3500]]);
    expect((await race(cata, 4600)).rank).toBeNull();
  });

  it('salen en el historial, mezcladas por fecha con las partidas comunes, y sólo las propias', async () => {
    const p = await newPlayer('la-boca');
    const other = await newPlayer('la-boca');
    await submit(other, report());
    const history = (limit = 30) => db.rpc<HistoryEntry[]>(p.uid, 'get_my_runs', { p_profile: p.id, p_limit: limit });
    expect(await history()).toEqual([]);
    await submit(p, report({ stars: 3, score: 3050, coins: 4 }));
    // Una partida común, con lo justo para la base, entre las dos vueltas.
    await db.sql(
      `insert into public.runs (profile_id, account_id, client_run_id, nickname, level_id, barrio_id, mode, character_id, completed, time_ms, score, assisted, source, status, official, played_at)
       values ($1, $2, 'comun-0001', $3, 'la-boca-1', 'la-boca', 'normal', 'player_default', true, 60000, 900, false, 'game', 'valid', true, now())`,
      [p.id, p.uid, p.nick],
    );
    await submit(p, report({ won: false, stars: 0, score: 0 }));
    const all = await history();
    expect(all.map((r) => ('especialId' in r ? r.especialId : r.levelId))).toEqual(['bote', 'la-boca-1', 'bote']);
    expect(all[0]).toMatchObject({ completed: false, score: 0, official: false, status: 'valid' });
    expect(all[2]).toMatchObject({ especialId: 'bote', completed: true, stars: 3, coins: 4, score: 3050, timeMs: 60_000, official: true, source: 'game' });
    expect((await history(2)).map((r) => r.runId)).toEqual(all.slice(0, 2).map((r) => r.runId));
    expect(await errorOf(db.rpc(other.uid, 'get_my_runs', { p_profile: p.id }))).toBe('profile_not_found');
    expect(await errorOf(db.rpc(null, 'get_my_runs', { p_profile: p.id }))).toMatch(/permission denied/);
  });

  it('al importar un perfil local vienen sus especiales, recortados a lo posible y sin entrar al ranking', async () => {
    const p = await newPlayer();
    const levels = Object.fromEntries(getBarrio('san-telmo')!.levels.map((l) => [l.id, { completed: true, stars: 1, bestScore: 100, plays: 1 }]));
    const especiales = { paseaperros: { won: true, stars: 7, bestScore: 999_999, plays: 2 }, moto: { won: true, stars: 3, bestScore: 5000, plays: 1 }, otro: { won: true, plays: 1 } };
    const st = await db.rpc<ProfileState>(p.uid, 'import_local_progress', { p_profile: p.id, p_payload: { levels, especiales, coins: 0, coinsEarned: 1_000_000 } });
    const rules = RULES.find((r) => r.id === 'paseaperros')!;
    // La moto es de Palermo, que ese perfil no completó.
    expect(st.especiales).toEqual({ paseaperros: { won: true, stars: 3, bestScore: maxEspecialScore(rules, rules.minTimeMs, rules.maxCoins), plays: 2 } });
    expect((await board('paseaperros')).rows).toEqual([]);
    // Lo ganado en los especiales también cuenta para el tope de monedas.
    const q = await newPlayer();
    const plain = await db.rpc<ProfileState>(q.uid, 'import_local_progress', { p_profile: q.id, p_payload: { levels, coins: 0, coinsEarned: 1_000_000 } });
    expect(st.stats.coinsEarned - plain.stats.coinsEarned).toBe(3 * STAR + 2 * Math.floor(rules.maxCoins / 3));
  });
});

describe('la sesión del juego con los especiales', () => {
  let cut = false;
  let session: OnlineSession;
  let player: Player;
  const never = () => Promise.resolve();
  const backend = (): SocialBackend => ({
    currentUser: (): Promise<AuthUser | null> => Promise.resolve({ id: player.uid, email: null }),
    onAuthChange: () => () => undefined,
    signUp: () => Promise.resolve({ needsConfirmation: false }),
    signIn: never,
    signOut: never,
    requestPasswordReset: never,
    updatePassword: never,
    rpc: <T>(fn: string, args: Record<string, unknown> = {}) => (cut && fn === 'submit_especial_run' ? Promise.reject(new SocialError('network', 'sin conexión', true)) : db.rpc<T>(player.uid, fn, args)),
  });

  beforeEach(async () => {
    cut = false;
    player = await newPlayer('palermo');
    for (const p of saveStore.profiles()) if (p.online) saveStore.deleteProfile(p.id);
    session = new OnlineSession(() => Promise.resolve(backend()));
    session.status = 'starting';
    await session.init();
    expect(session.playAs(player.id)).toBe('ok');
  });

  /** Como hace la escena: anota y paga en el dispositivo, y manda la vuelta. */
  const play = (r: EspecialRunSource) => {
    saveStore.update((s) => creditCoins(s, applyEspecialResult(s, 'moto', r).coins));
    return session.reportEspecial('moto', r)!;
  };
  const settled = async (id: string) => {
    for (let i = 0; i < 400 && session.submission(id)?.state === 'sending'; i++) await new Promise((r) => setTimeout(r, 5));
    return session.submission(id);
  };
  const RIDE: EspecialRunSource = { won: true, stars: 2, score: 3456.7, coins: 31, time: 65.4321 };

  it('la vuelta llega, paga lo mismo que mostró la pantalla y aparece en el ranking', async () => {
    const id = play(RIDE);
    const shown = saveStore.get().wallet;
    expect(await settled(id)).toMatchObject({ state: 'done', result: { status: 'valid', official: true, rank: 1 } });
    expect(saveStore.get().wallet).toEqual(shown);
    expect(shown.coins).toBe(2 * STAR + 10);
    const { rows, me } = await session.especialLeaderboard('moto');
    expect(rows[0]).toMatchObject({ nickname: player.nick, score: 3456, stars: 2, isMe: true });
    expect(me?.rank).toBe(1);
    expect(especialById('moto')?.barrioId).toBe('palermo');
  });

  it('sin conexión queda en la cola: lo logrado no se borra al sincronizar, y se manda solo al volver', async () => {
    cut = true;
    const id = play(RIDE);
    expect((await settled(id))?.state).toBe('queued');
    await session.refresh();
    expect(especialProgress(saveStore.get(), 'moto')).toEqual({ won: true, stars: 2, bestScore: 3456, plays: 1 });
    cut = false;
    await session.refresh();
    expect(session.submission(id)).toMatchObject({ state: 'done', result: { status: 'valid' } });
    expect(especialProgress(saveStore.get(), 'moto')).toEqual({ won: true, stars: 2, bestScore: 3456, plays: 1 });
    expect(saveStore.get().wallet.coins).toBe(2 * STAR + 10);
  });

  it('un perfil local no manda nada', () => {
    saveStore.selectProfile(saveStore.profiles().find((p) => !p.online)!.id);
    expect(session.reportEspecial('moto', RIDE)).toBeNull();
  });
});
