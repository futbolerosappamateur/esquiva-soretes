import { lapRun, MAX_COINS as EXPO_COINS, MAX_NOTE } from '../../exposicion/ExposicionRun';
import { EXPO } from '../../exposicion/exposicionTuning';
import { BUTTONS, MANIQUIES, MAX_COINS as MANIQUIES_COINS, MAX_DRESS, MIN_TIME as MANIQUIES_MIN } from '../../maniquies/maniquiesTuning';
import { MAX_COINS as TORTILLAS_COINS, MAX_TORTILLAS, MIN_TIME as TORTILLAS_MIN, PEOPLE, TORTILLAS } from '../../tortillas/tortillasTuning';
import { GALLETITAS, MAX_COINS as GALLETITAS_COINS, MIN_TIME as GALLETITAS_MIN, PIGEONS, TINS } from '../../galletitas/galletitasTuning';
import { MAX_COINS as MILONGA_COINS, MAX_SONG_POINTS, MILONGA, MIN_TIME as MILONGA_MIN } from '../../milonga/milongaTuning';
import { MAX_COINS as HELADO_COINS, MAX_POINTS as HELADO_POINTS, MIN_TIME as HELADO_MIN } from '../../helado/heladoTuning';
import { MAX_COINS as SUPERVECINA_COINS, MAX_POINTS as SUPERVECINA_POINTS, MIN_TIME as SUPERVECINA_MIN } from '../../supervecina/supervecinaTuning';
import { MAX_COINS as RECITAL_COINS, MAX_POINTS as RECITAL_POINTS, MIN_TIME as RECITAL_MIN } from '../../recital/recitalTuning';
import { MAX_COINS as CLAVADOS_COINS, MAX_POINTS as CLAVADOS_POINTS, MIN_TIME as CLAVADOS_MIN } from '../../clavados/clavadosTuning';
import { MAX_COINS as CANTERO_COINS, MAX_POINTS as CANTERO_POINTS, MIN_TIME as CANTERO_MIN } from '../../cantero/canteroTuning';
import { MAX_COINS as CABLES_COINS, MAX_POINTS as CABLES_POINTS, MIN_TIME as CABLES_MIN } from '../../cables/cablesTuning';
import { MAX_COINS as PISTA_COINS, MAX_POINTS as PISTA_POINTS, MIN_TIME as PISTA_MIN } from '../../pista/pistaTuning';
import { MAX_COINS as TAZAS_COINS, MAX_POINTS as TAZAS_POINTS, MIN_TIME as TAZAS_MIN } from '../../tazas/tazasTuning';
import { MAX_COINS as CAJON_COINS, MAX_POINTS as CAJON_POINTS, MIN_TIME as CAJON_MIN } from '../../cajon/cajonTuning';
import { ESPEJOS, MAX_COINS as ESPEJOS_COINS, MAX_POINTS as ESPEJOS_POINTS, MIN_TIME as ESPEJOS_MIN } from '../../espejos/espejosTuning';
import { MAX_COINS as PICHONES_COINS, MAX_POINTS as PICHONES_POINTS, MIN_TIME as PICHONES_MIN } from '../../pichones/pichonesTuning';
import { MAX_COINS as PINGUINO_COINS, MIN_TIME as PINGUINO_MIN, PINGUINO, PISTAS } from '../../pinguino/pinguinoTuning';
import { JARDINES, MAX_COINS as PELOTERO_COINS, MIN_TIME as PELOTERO_MIN, PELOTERO } from '../../pelotero/peloteroTuning';
import { MAX_COINS as COLADOS_COINS, MAX_POINTS as COLADOS_POINTS, MIN_TIME as COLADOS_MIN } from '../../colados/coladosTuning';
import { MAX_COINS as ALUNIZAJE_COINS, MAX_POINTS as ALUNIZAJE_POINTS, MIN_TIME as ALUNIZAJE_MIN } from '../../alunizaje/alunizajeTuning';
import { MAX_COINS as POCIMA_COINS, MAX_POINTS as POCIMA_POINTS, MIN_TIME as POCIMA_MIN } from '../../pocima/pocimaTuning';
import { MAX_COINS as CASTILLO_COINS, MAX_POINTS as CASTILLO_POINTS, MIN_TIME as CASTILLO_MIN } from '../../castillo/castilloTuning';
import { MAX_COINS as TESORO_COINS, MAX_POINTS as TESORO_POINTS, MIN_TIME as TESORO_MIN } from '../../tesoro/tesoroTuning';
import { MAX_COINS as BARREDORA_COINS, MAX_POINTS as BARREDORA_POINTS, MIN_TIME as BARREDORA_MIN } from '../../barredora/barredoraTuning';
import { MAX_COINS as ARREO_COINS, MAX_POINTS as ARREO_POINTS, MIN_TIME as ARREO_MIN } from '../../arreo/arreoTuning';
import { MAX_COINS as METEGOL_COINS, MAX_POINTS as METEGOL_POINTS, MIN_TIME as METEGOL_MIN } from '../../metegol/metegolTuning';
import { MAX_COINS as FLIPPER_COINS, MAX_POINTS as FLIPPER_POINTS, MIN_TIME as FLIPPER_MIN } from '../../flipper/flipperTuning';
import { MAX_COINS as PELOTAS_COINS, MAX_POINTS as PELOTAS_POINTS, MIN_TIME as PELOTAS_MIN } from '../../pelotas/pelotasTuning';
import { MAX_COINS as IMAN_COINS, MAX_POINTS as IMAN_POINTS, MIN_TIME as IMAN_MIN } from '../../iman/imanTuning';
import { MAX_POINTS as PULGAS_POINTS } from '../../pulgas/PulgasRun';
import { MAX_COINS as PULGAS_COINS, MIN_TIME as PULGAS_MIN, PULGAS } from '../../pulgas/pulgasTuning';
import { ATASCO, BOARDS as ATASCOS, MAX_COINS as ATASCO_COINS, MIN_TIME as ATASCO_MIN } from '../../atasco/atascoTuning';
import { FRONTON, MAX_COINS as FRONTON_COINS, MIN_TIME as FRONTON_MIN, PIECES } from '../../fronton/frontonTuning';
import { MAX_COINS as TRAM_COINS, MAX_STOP_POINTS, MIN_TIME as TRAM_MIN, TRAM } from '../../tranvia/tranviaTuning';
import { GOLF, MAX_COINS as GOLF_COINS, MAX_HOLE_POINTS, MIN_TIME as GOLF_MIN } from '../../minigolf/minigolfTuning';
import { ESPUMA, MAX_COINS as ESPUMA_COINS, MAX_WAVE_POINTS, MIN_TIME as ESPUMA_MIN } from '../../espuma/espumaTuning';
import { INUNDACION, MAX_COINS as INUNDACION_COINS, MAX_RAIN_POINTS, MIN_TIME as INUNDACION_MIN } from '../../inundacion/inundacionTuning';
import { FRAGILES, MAX_COINS as MUDANZA_COINS, MIN_TIME as MUDANZA_MIN, MUDANZA, TOTAL as MUDANZA_TOTAL } from '../../mudanza/mudanzaTuning';
import { MAX_COINS as SENALES_COINS, MIN_TIME as SENALES_MIN, SENALES } from '../../senales/senalesTuning';
import { GRUA, MAX_COINS as GRUA_COINS, MIN_TIME as GRUA_MIN } from '../../grua/gruaTuning';
import { ESTATUA, MAX_COINS as ESTATUA_COINS, SHOW as ESTATUA_SHOW } from '../../estatua/estatuaTuning';
import { LENGTH as SORTIJA_LENGTH, MAX_COINS as SORTIJA_COINS, SORTIJA } from '../../sortija/sortijaTuning';
import { MAX_COINS as SAPO_COINS, SAPO, THROWS as SAPO_THROWS } from '../../sapo/sapoTuning';
import { CORREO } from '../../correo/correoTuning';
import { RULE } from '../../rulemanes/rulemanesTuning';
import { GOAL, MAX_COINS as SUBTE_COINS, SUBTE } from '../../subte/subteTuning';
import { BOTE } from '../../bote/boteTuning';
import { CARRERA } from '../../carrera/carreraTuning';
import { buildPista } from '../../carrera/pista';
import { ESPECIALES, type EspecialDef } from '../../data/especiales';
import { limpiaLevel } from '../../limpiavidrios/facade';
import { LIMPIA } from '../../limpiavidrios/limpiaTuning';
import { motoLevel } from '../../moto/motoLevel';
import { MOTO } from '../../moto/motoTuning';
import { PASEO } from '../../paseaperros/paseoTuning';
import { PICADO } from '../../picado/picadoTuning';
import { GATO } from '../../gato/gatoTuning';
import { COMPARSA, SONG_SECS } from '../../comparsa/comparsaTuning';
import { CAMINITO, MAX_COINS, NEED } from '../../caminito/caminitoTuning';
import { BOCHAS, MAX_HANDS } from '../../bochas/bochasTuning';
import { BARRILETE } from '../../barrilete/barrileteTuning';
import { DRAGON, MAX_LIGHTS } from '../../dragon/dragonTuning';
import { MAX_COINS as MOZO_COINS } from '../../mozo/MozoRun';
import { ALL_ITEMS, MOZO } from '../../mozo/mozoTuning';
import { REINA } from '../../reina/reinaTuning';

/**
 * Lo más que se puede lograr en cada nivel especial, para que el servidor
 * descarte lo imposible. Todos los puntajes tienen la misma forma:
 *
 *   base + (parMs − tiempo) × puntos por segundo + monedas × puntos por moneda
 *
 * donde la base supone que salió todo perfecto (sin golpes ni caídas). Las
 * pruebas comparan esto con vueltas jugadas de verdad por los robots.
 */
export interface EspecialRules {
  id: EspecialDef['id'];
  barrioId: string;
  name: string;
  basePoints: number;
  parMs: number;
  pointsPerSecond: number;
  coinPoints: number;
  maxCoins: number;
  /** Ganando, no se puede terminar antes. */
  minTimeMs: number;
}

type Limits = Omit<EspecialRules, 'id' | 'barrioId' | 'name' | 'coinPoints'>;
const COIN_POINTS = 25;
/** Atar a los dieciocho y salir en menos no lo hace nadie (el robot, que no duda, tarda más del doble). */
const PASEO_MIN_MS = 15_000;

/** Dos manos (con tres puntos la más grande no alcanza con una): doce tiros, con su brazo y su rato quieto. */
const BOCHAS_MIN_MS = Math.floor(2 * BOCHAS.each * 2 * (BOCHAS.windup + BOCHAS.rest) * 1000);

const count = (list: readonly { kind: string }[], kind: string): number => list.filter((t) => t.kind === kind).length;

/** La pista cambia en cada carrera: vale la que más monedas tenga, y un grupo más de margen. */
function carreraCoins(): number {
  let most = 0;
  for (let seed = 0; seed < 200; seed++) most = Math.max(most, count(buildPista(seed).things, 'moneda'));
  return (most + 3) * CARRERA.laps;
}

const LIMITS: Record<EspecialDef['id'], () => Limits> = {
  moto: () => {
    const { length, hazards } = motoLevel().course;
    return {
      basePoints: 1000 + count(hazards, 'fuego') * MOTO.heat.flame * 100,
      parMs: MOTO.heat.total * 1000,
      pointsPerSecond: 100,
      maxCoins: count(hazards, 'moneda'),
      minTimeMs: Math.floor((length / (MOTO.cruise[1] * MOTO.gas)) * 1000),
    };
  },
  limpiavidrios: () => {
    const { length, things, dirty } = limpiaLevel();
    return {
      basePoints: 1000 + dirty.length * 150,
      parMs: 0,
      pointsPerSecond: 0,
      maxCoins: count(things, 'moneda'),
      minTimeMs: Math.floor((length / (LIMPIA.cruise[1] * LIMPIA.drop + LIMPIA.kick.drop)) * 1000),
    };
  },
  paseaperros: () => ({
    basePoints: 1000 + PASEO.dogs * 100,
    parMs: PASEO.time * 1000,
    pointsPerSecond: 60,
    maxCoins: PASEO.coins,
    minTimeMs: PASEO_MIN_MS,
  }),
  carrera: () => ({
    basePoints: 7 * 500,
    parMs: CARRERA.par * 1000,
    pointsPerSecond: 60,
    maxCoins: carreraCoins(),
    minTimeMs: Math.floor(((buildPista(0).length * CARRERA.laps) / (CARRERA.speed * CARRERA.turbo.boost)) * 1000),
  }),
  bote: () => ({
    basePoints: 600 + BOTE.passengers * 150,
    parMs: BOTE.time * 1000,
    pointsPerSecond: 30,
    maxCoins: BOTE.coins,
    // Cada uno que sube y cada uno que baja lleva su ratito, aunque el muelle estuviera al lado.
    minTimeMs: Math.floor((BOTE.passengers * 2 - 1) * BOTE.dock.every * 1000),
  }),
  picado: () => ({
    basePoints: 600 + PICADO.goals * 300,
    parMs: PICADO.time * 1000,
    pointsPerSecond: 25,
    maxCoins: PICADO.coins,
    // Después de cada gol se saca de atrás: la pelota tiene que cruzar la calle entera.
    minTimeMs: Math.floor(((PICADO.goals * (PICADO.goal.x - PICADO.start.x - PICADO.ball.lead)) / PICADO.shot.speed) * 1000),
  }),
  gato: () => ({
    basePoints: 2000,
    parMs: GATO.time * 1000,
    pointsPerSecond: 25,
    // Un camino de a lo sumo 1350/38 apoyos: una moneda cada dos, y dos más cada seis.
    maxCoins: Math.ceil(GATO.top / GATO.step.up[0] / 2) + 2 * Math.ceil(GATO.top / GATO.step.up[0] / 6),
    // Subiendo sin parar a la velocidad del rebote.
    minTimeMs: Math.floor((GATO.top / GATO.bounce) * 1000),
  }),
  barrilete: () => ({
    // Llegar, el camino entero y la cola más larga. El paso lo marca el nivel: no hay puntos por apurarse.
    basePoints: 2000 + BARRILETE.bows.max * BARRILETE.bows.points,
    parMs: 60_000,
    pointsPerSecond: 0,
    // Una por tramo, y otra cada dos.
    maxCoins: Math.ceil(BARRILETE.legs * 1.5),
    // El camino más corto posible, siempre a la velocidad de la llegada.
    minTimeMs: Math.floor(((BARRILETE.legs * Math.min(...Object.values(BARRILETE.leg)) + BARRILETE.tail) / BARRILETE.speed[1]) * 1000),
  }),
  comparsa: () => ({
    // Llegar y tocar todo justo. El tema dura siempre lo mismo.
    basePoints: COMPARSA.points.arrive + COMPARSA.points.rhythm,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: COMPARSA.coins,
    minTimeMs: Math.floor(SONG_SECS * 1000) - 1,
  }),
  caminito: () => ({
    basePoints: CAMINITO.points.arrive + NEED * CAMINITO.points.chapa,
    parMs: CAMINITO.time * 1000,
    pointsPerSecond: CAMINITO.points.second,
    maxCoins: MAX_COINS,
    // Cada chapa lleva su mano de pintura, aunque estuvieran todas al lado.
    minTimeMs: Math.floor(NEED * CAMINITO.roller.secs * 1000) - 1,
  }),
  bochas: () => ({
    // Ganar sin que el rival sume. Es por turnos: no hay puntos por apurarse.
    basePoints: BOCHAS.points.win + BOCHAS.goal * BOCHAS.points.apart,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: MAX_HANDS * BOCHAS.coins.perHand,
    minTimeMs: BOCHAS_MIN_MS,
  }),
  dragon: () => ({
    // Llegar con el dragón entero y todas las lucecitas. El paso lo marca el desfile.
    basePoints: DRAGON.points.arrive + DRAGON.carriers.max * DRAGON.points.carrier + MAX_LIGHTS * DRAGON.lights.points,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: DRAGON.coins,
    // Todo el camino a la velocidad del final, y adelantándose lo que deja la pantalla.
    minTimeMs: Math.floor(((DRAGON.length - DRAGON.head.maxX) / DRAGON.speed[1]) * 1000),
  }),
  mozo: () => ({
    basePoints: MOZO.points.arrive + ALL_ITEMS * MOZO.points.item,
    parMs: MOZO.time * 1000,
    pointsPerSecond: MOZO.points.second,
    maxCoins: MOZO_COINS,
    // Cruzar cargado cinco veces y volver cuatro, sin frenar nunca.
    minTimeMs: Math.floor(((MOZO.bar.y - MOZO.doors.y) / MOZO.walker.vy) * (MOZO.orders.length + (MOZO.orders.length - 1) / MOZO.walker.empty) * 1000) - 100,
  }),
  sortija: () => ({
    // Todas las argollas, y lo que sobra del reloj.
    basePoints: SORTIJA.points.ring * (SORTIJA.rings - 1) + SORTIJA.points.gold,
    parMs: SORTIJA.limit * 1000,
    pointsPerSecond: SORTIJA.points.second,
    maxCoins: SORTIJA_COINS,
    minTimeMs: Math.floor((SORTIJA_LENGTH / SORTIJA.speed.fast) * 1000) - 100,
  }),
  grua: () => ({
    // Todos perfectos, y lo que sobre de tiempo.
    basePoints: GRUA.points.win + GRUA.goal * GRUA.points.perfect,
    parMs: GRUA.time * 1000,
    pointsPerSecond: GRUA.points.second,
    maxCoins: GRUA_COINS,
    minTimeMs: Math.floor(GRUA_MIN * 1000),
  }),
  senales: () => ({
    // Todos los trenes en su andén. El horario lo ponen ellos: no hay puntos por apurarse.
    basePoints: SENALES.score.win + SENALES.trains * SENALES.score.train + SENALES.lives * SENALES.score.life,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: SENALES_COINS,
    minTimeMs: Math.floor(SENALES_MIN * 1000),
  }),
  maniquies: () => ({
    // Todos los botones, sin un susto, y vistiendo a los cuatro con cada percha.
    basePoints: MANIQUIES.score.win + BUTTONS.length * MANIQUIES.score.button + MAX_DRESS + MANIQUIES.lives * MANIQUIES.score.life,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: MANIQUIES_COINS,
    minTimeMs: Math.floor(MANIQUIES_MIN * 1000),
  }),
  tortillas: () => ({
    // Todos atendidos, y todas a punto.
    basePoints: TORTILLAS.score.win + MAX_TORTILLAS * (TORTILLAS.score.tortilla + TORTILLAS.score.perfect) + PEOPLE * TORTILLAS.score.person + TORTILLAS.lives * TORTILLAS.score.life,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: TORTILLAS_COINS,
    minTimeMs: Math.floor(TORTILLAS_MIN * 1000) - 100,
  }),
  galletitas: () => ({
    // Todas las latas al camión, sin que tambaleen, y todas las palomas afuera.
    basePoints: GALLETITAS.score.win + TINS * (GALLETITAS.score.tin + GALLETITAS.score.neat) + PIGEONS * GALLETITAS.score.shoo + GALLETITAS.lives * GALLETITAS.score.life,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: GALLETITAS_COINS,
    minTimeMs: Math.floor(GALLETITAS_MIN * 1000) - 100,
  }),
  milonga: () => ({
    // Todos los temas limpios y al toque, con todas las vidas y las luces.
    basePoints: MILONGA.score.win + MAX_SONG_POINTS + MILONGA.lives * MILONGA.score.life + MILONGA.lights * MILONGA.score.light,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: MILONGA_COINS,
    minTimeMs: Math.floor(MILONGA_MIN * 1000) - 100,
  }),
  helado: () => ({
    // Los tres pedidos con todas sus bochas perfectas, los soretes esquivados y las vidas que sobraron.
    basePoints: HELADO_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: HELADO_COINS,
    minTimeMs: Math.floor(HELADO_MIN * 1000) - 100,
  }),
  supervecina: () => ({
    // Los tres grupos enteros y el Doctor Puaj, con todos los gatos y todos los corazones.
    basePoints: SUPERVECINA_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: SUPERVECINA_COINS,
    minTimeMs: Math.floor(SUPERVECINA_MIN * 1000) - 100,
  }),
  recital: () => ({
    // Las tres pilas rotas, con todas las monedas y sin perder una púa.
    basePoints: RECITAL_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: RECITAL_COINS,
    minTimeMs: Math.floor(RECITAL_MIN * 1000) - 100,
  }),
  clavados: () => ({
    // Los ocho clavados perfectos, con una vuelta de más cada uno y sin gastar una gorra.
    basePoints: CLAVADOS_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: CLAVADOS_COINS,
    minTimeMs: Math.floor(CLAVADOS_MIN * 1000) - 100,
  }),
  cantero: () => ({
    // Los cuatro canteros sin gastar una regadera y con todos los soretes hechos abono.
    basePoints: CANTERO_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: CANTERO_COINS,
    minTimeMs: Math.floor(CANTERO_MIN * 1000) - 100,
  }),
  cables: () => ({
    // Los siete tableros sin quemar un fusible. El apuro ya lo premian las monedas.
    basePoints: CABLES_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: CABLES_COINS,
    minTimeMs: Math.floor(CABLES_MIN * 1000) - 100,
  }),
  pista: () => ({
    // Los tres circuitos sin caerse y con todas las vueltas rápidas. El apuro ya lo premian esas vueltas.
    basePoints: PISTA_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: PISTA_COINS,
    minTimeMs: Math.floor(PISTA_MIN * 1000) - 100,
  }),
  tazas: () => ({
    // Las ocho rondas sin errar. El paso lo marcan las tazas: no hay puntos por apurarse.
    basePoints: TAZAS_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: TAZAS_COINS,
    minTimeMs: Math.floor(TAZAS_MIN * 1000) - 100,
  }),
  cajon: () => ({
    // Los cuatro pedidos, con todos los movimientos de sobra. No hay puntos por apurarse.
    basePoints: CAJON_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: CAJON_COINS,
    minTimeMs: Math.floor(CAJON_MIN * 1000) - 100,
  }),
  espejos: () => ({
    // Todo prendido con los giros justos; el resto, lo que falte para que se ponga el sol.
    basePoints: ESPEJOS_POINTS,
    parMs: ESPEJOS.time * 1000,
    pointsPerSecond: ESPEJOS.score.second,
    maxCoins: ESPEJOS_COINS,
    minTimeMs: Math.floor(ESPEJOS_MIN * 1000) - 100,
  }),
  pichones: () => ({
    // Todos al nido, con cada rebote justo en el medio, y ni un tropiezo.
    basePoints: PICHONES_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: PICHONES_COINS,
    minTimeMs: Math.floor(PICHONES_MIN * 1000) - 100,
  }),
  pinguino: () => ({
    // Las cuatro pistas, sin gastar nieve; lo que falta para la noche, aparte.
    basePoints: PINGUINO.score.win + PISTAS.length * (PINGUINO.score.board + PINGUINO.score.neat),
    parMs: PINGUINO.time * 1000,
    pointsPerSecond: PINGUINO.score.second,
    maxCoins: PINGUINO_COINS,
    minTimeMs: Math.floor(PINGUINO_MIN * 1000) - 100,
  }),
  pelotero: () => ({
    // Los cuatro jardines, sin un empujón de más; lo que falta para la noche, aparte.
    basePoints: PELOTERO.score.win + JARDINES.length * (PELOTERO.score.garden + PELOTERO.score.neat),
    parMs: PELOTERO.time * 1000,
    pointsPerSecond: PELOTERO.score.second,
    maxCoins: PELOTERO_COINS,
    minTimeMs: Math.floor(PELOTERO_MIN * 1000) - 100,
  }),
  colados: () => ({
    // Todos afuera a la primera, y la torta entera.
    basePoints: COLADOS_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: COLADOS_COINS,
    minTimeMs: Math.floor(COLADOS_MIN * 1000) - 100,
  }),
  alunizaje: () => ({
    // Los tres viajes sin un golpe y posándose siempre suavecito.
    basePoints: ALUNIZAJE_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: ALUNIZAJE_COINS,
    minTimeMs: Math.floor(ALUNIZAJE_MIN * 1000) - 100,
  }),
  pocima: () => ({
    // Las tres mesadas ordenadas sin una movida de más.
    basePoints: POCIMA_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: POCIMA_COINS,
    minTimeMs: Math.floor(POCIMA_MIN * 1000) - 100,
  }),
  castillo: () => ({
    // Las tres oleadas enteras, con todas las monedas y la puerta sin un rasguño.
    basePoints: CASTILLO_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: CASTILLO_COINS,
    minTimeMs: Math.floor(CASTILLO_MIN * 1000) - 100,
  }),
  tesoro: () => ({
    // Los tres terrenos destapados, con todas las monedas y sin un solo sorete.
    basePoints: TESORO_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: TESORO_COINS,
    minTimeMs: Math.floor(TESORO_MIN * 1000) - 100,
  }),
  barredora: () => ({
    // Las tres vueltas limpias, con todas las monedas y sin un solo choque.
    basePoints: BARREDORA_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: BARREDORA_COINS,
    minTimeMs: Math.floor(BARREDORA_MIN * 1000) - 100,
  }),
  arreo: () => ({
    // Todas las vacas al corral, con sus monedas y sin pisar ni un sorete.
    basePoints: ARREO_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: ARREO_COINS,
    minTimeMs: Math.floor(ARREO_MIN * 1000) - 100,
  }),
  metegol: () => ({
    // Los cuatro goles sin que te hagan ninguno, con todas las monedas de la mesa.
    basePoints: METEGOL_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: METEGOL_COINS,
    minTimeMs: Math.floor(METEGOL_MIN * 1000) - 100,
  }),
  flipper: () => ({
    // Los tres trenes con todas sus letras, los soretes, las campanadas que suman y las bolitas que sobraron.
    basePoints: FLIPPER_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: FLIPPER_COINS,
    minTimeMs: Math.floor(FLIPPER_MIN * 1000) - 100,
  }),
  pelotas: () => ({
    // Todas las pelotas y los soretes de las tres copas, caídos de colgados. El tiempo no suma.
    basePoints: PELOTAS_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: PELOTAS_COINS,
    minTimeMs: Math.floor(PELOTAS_MIN * 1000) - 100,
  }),
  iman: () => ({
    // El imán lleno las tres veces, con lo grande de cada lecho. El tiempo no suma.
    basePoints: IMAN_POINTS,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: IMAN_COINS,
    minTimeMs: Math.floor(IMAN_MIN * 1000) - 100,
  }),
  pulgas: () => ({
    // Todo encontrado al toque y las pulgas que pagan; lo que sobra del turno, aparte.
    basePoints: PULGAS_POINTS,
    parMs: PULGAS.time * 1000,
    pointsPerSecond: PULGAS.score.second,
    maxCoins: PULGAS_COINS,
    minTimeMs: Math.floor(PULGAS_MIN * 1000) - 100,
  }),
  atasco: () => ({
    // Los tres atascos, sin una corrida de más; lo que sobra del turno, aparte.
    basePoints: ATASCO.score.win + ATASCOS.length * (ATASCO.score.board + ATASCO.score.neat),
    parMs: ATASCO.time * 1000,
    pointsPerSecond: ATASCO.score.second,
    maxCoins: ATASCO_COINS,
    minTimeMs: Math.floor(ATASCO_MIN * 1000) - 100,
  }),
  fronton: () => ({
    // Todas las paredes limpias y con todas las vidas; lo que sobra del turno, aparte.
    basePoints: FRONTON.score.win + PIECES * FRONTON.score.piece + FRONTON.lives * FRONTON.score.life,
    parMs: FRONTON.time * 1000,
    pointsPerSecond: FRONTON.score.second,
    maxCoins: FRONTON_COINS,
    minTimeMs: Math.floor(FRONTON_MIN * 1000) - 100,
  }),
  tranvia: () => ({
    // Las ocho paradas clavadas y con todas las vidas; lo que sobra del horario, aparte.
    basePoints: TRAM.score.win + MAX_STOP_POINTS + TRAM.lives * TRAM.score.life,
    parMs: TRAM.time * 1000,
    pointsPerSecond: TRAM.score.second,
    maxCoins: TRAM_COINS,
    minTimeMs: Math.floor(TRAM_MIN * 1000) - 100,
  }),
  minigolf: () => ({
    // Los nueve hoyos de un golpe y con todas las vidas.
    basePoints: GOLF.score.win + MAX_HOLE_POINTS + GOLF.lives * GOLF.score.life,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: GOLF_COINS,
    minTimeMs: Math.floor(GOLF_MIN * 1000) - 100,
  }),
  espuma: () => ({
    // Todos los soretes y las carrozas, sin una salpicadura y con todas las vidas.
    basePoints: ESPUMA.score.win + MAX_WAVE_POINTS + ESPUMA.lives * ESPUMA.score.life,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: ESPUMA_COINS,
    minTimeMs: Math.floor(ESPUMA_MIN * 1000) - 100,
  }),
  inundacion: () => ({
    // Todos los aguaceros secos y con ventaja, con el agua por toda la grilla y todas las vidas.
    basePoints: INUNDACION.score.win + MAX_RAIN_POINTS + INUNDACION.lives * INUNDACION.score.life,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: INUNDACION_COINS,
    minTimeMs: Math.floor(INUNDACION_MIN * 1000) - 100,
  }),
  mudanza: () => ({
    // Todo cargado, sin romper nada.
    basePoints: MUDANZA.score.win + MUDANZA_TOTAL * MUDANZA.score.thing + FRAGILES * MUDANZA.score.fragile + MUDANZA.lives * MUDANZA.score.life,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: MUDANZA_COINS,
    minTimeMs: Math.floor(MUDANZA_MIN * 1000),
  }),
  estatua: () => ({
    // Todos los aplausos y sin perder ninguna vida. La función dura siempre lo mismo.
    basePoints: ESTATUA.points.win + ESTATUA.rounds * ESTATUA.points.clap + ESTATUA.gift.count * ESTATUA.points.thanks + ESTATUA.lives * ESTATUA.points.life,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: ESTATUA_COINS,
    minTimeMs: Math.floor(ESTATUA_SHOW * 1000) - 100,
  }),
  sapo: () => ({
    // Todos los tejos en la boca del sapo. Es por turnos: no hay puntos por apurarse.
    basePoints: SAPO.points.win + SAPO_THROWS * 100 * SAPO.points.each,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: SAPO_COINS,
    // Los tejos de los dos, con su brazo, su vuelo y su rato quieto.
    minTimeMs: Math.floor(SAPO_THROWS * 2 * (SAPO.swing + SAPO.fly + SAPO.rest) * 1000),
  }),
  correo: () => ({
    // Todas las entregas, y todas en el medio. El recorrido es siempre el mismo: no hay puntos por apurarse.
    basePoints: CORREO.points.arrive + CORREO.targets.count * (CORREO.points.parcel + CORREO.points.bullseye),
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: CORREO.coins,
    minTimeMs: Math.floor(((CORREO.length - CORREO.start) / CORREO.speed.fast) * 1000) - 100,
  }),
  rulemanes: () => ({
    basePoints: RULE.points.arrive,
    // Llega quien cruza antes que el último.
    parMs: RULE.rivals[RULE.rivals.length - 1] * 1000,
    pointsPerSecond: RULE.points.second,
    maxCoins: RULE.coins,
    // Toda la barranca a lo más que anda el carrito.
    minTimeMs: Math.floor(((RULE.length - RULE.start) / RULE.speed.max) * 1000) - 100,
  }),
  subte: () => ({
    basePoints: SUBTE.points.arrive,
    parMs: SUBTE.time * 1000,
    pointsPerSecond: SUBTE.points.second,
    maxCoins: SUBTE_COINS,
    // De la cola a la cabina, corriendo sin frenar nunca.
    minTimeMs: Math.floor(((GOAL - SUBTE.start) / SUBTE.run) * 1000) - 100,
  }),
  exposicion: () => ({
    // Tres notas de diez. El paso lo marca el caniche.
    basePoints: EXPO.points.arrive + MAX_NOTE * EXPO.points.note,
    parMs: 0,
    pointsPerSecond: 0,
    maxCoins: EXPO_COINS,
    // Las tres vueltas sin frenar, y mirar todas las poses.
    minTimeMs: Math.floor(EXPO.speed.reduce((t, v, lap) => t + lapRun(lap) / v + EXPO.poses[lap] * EXPO.show, 0) * 1000) - 100,
  }),
  reina: () => ({
    basePoints: 800 + REINA.hp * 100,
    parMs: REINA.par * 1000,
    pointsPerSecond: 25,
    // Suelta una con cada bombuchazo (la del último queda en el piso).
    maxCoins: REINA.hp,
    // Mientras se sacude el agua no le entra otra.
    minTimeMs: Math.floor((REINA.hp - 1) * REINA.queen.flinch * 1000),
  }),
};

export function computeEspecialRules(): EspecialRules[] {
  return ESPECIALES.map(({ id, barrioId, name }) => ({ id, barrioId, name, coinPoints: COIN_POINTS, ...LIMITS[id]() }));
}

/** El puntaje más alto posible con ese tiempo y esas monedas (la misma cuenta que hace el servidor). */
export const maxEspecialScore = (r: EspecialRules, timeMs: number, coins: number): number =>
  r.basePoints + Math.ceil((Math.max(0, r.parMs - timeMs) / 1000) * r.pointsPerSecond) + Math.min(coins, r.maxCoins) * r.coinPoints + 1;
