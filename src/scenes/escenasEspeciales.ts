import type Phaser from 'phaser';
import { SCENES } from '../config/constants';

type Escena = new () => Phaser.Scene;

/**
 * Las escenas de los niveles especiales. Son casi la mitad del código del juego y se juega una
 * por vez, así que cada una viaja en su propio archivo y se baja recién cuando alguien llama.
 */
const ESCENAS: Readonly<Record<string, () => Promise<Escena>>> = {
  [SCENES.PICADO]: () => import('./PicadoScene').then((m) => m.PicadoScene),
  [SCENES.BOTE]: () => import('./BoteScene').then((m) => m.BoteScene),
  [SCENES.PASEAPERROS]: () => import('./PaseaperrosScene').then((m) => m.PaseaperrosScene),
  [SCENES.LIMPIAVIDRIOS]: () => import('./LimpiavidriosScene').then((m) => m.LimpiavidriosScene),
  [SCENES.MOTO]: () => import('./MotoScene').then((m) => m.MotoScene),
  [SCENES.CARRERA]: () => import('./CarreraScene').then((m) => m.CarreraScene),
  [SCENES.GATO]: () => import('./GatoScene').then((m) => m.GatoScene),
  [SCENES.BARRILETE]: () => import('./BarrileteScene').then((m) => m.BarrileteScene),
  [SCENES.COMPARSA]: () => import('./ComparsaScene').then((m) => m.ComparsaScene),
  [SCENES.CAMINITO]: () => import('./CaminitoScene').then((m) => m.CaminitoScene),
  [SCENES.BOCHAS]: () => import('./BochasScene').then((m) => m.BochasScene),
  [SCENES.DRAGON]: () => import('./DragonScene').then((m) => m.DragonScene),
  [SCENES.CORREO]: () => import('./CorreoScene').then((m) => m.CorreoScene),
  [SCENES.RULEMANES]: () => import('./RulemanesScene').then((m) => m.RulemanesScene),
  [SCENES.MOZO]: () => import('./MozoScene').then((m) => m.MozoScene),
  [SCENES.SUBTE]: () => import('./SubteScene').then((m) => m.SubteScene),
  [SCENES.EXPOSICION]: () => import('./ExposicionScene').then((m) => m.ExposicionScene),
  [SCENES.ESTATUA]: () => import('./EstatuaScene').then((m) => m.EstatuaScene),
  [SCENES.SAPO]: () => import('./SapoScene').then((m) => m.SapoScene),
  [SCENES.SORTIJA]: () => import('./SortijaScene').then((m) => m.SortijaScene),
  [SCENES.GRUA]: () => import('./GruaScene').then((m) => m.GruaScene),
  [SCENES.SENALES]: () => import('./SenalesScene').then((m) => m.SenalesScene),
  [SCENES.MANIQUIES]: () => import('./ManiquiesScene').then((m) => m.ManiquiesScene),
  [SCENES.MUDANZA]: () => import('./MudanzaScene').then((m) => m.MudanzaScene),
  [SCENES.TORTILLAS]: () => import('./TortillasScene').then((m) => m.TortillasScene),
  [SCENES.GALLETITAS]: () => import('./GalletitasScene').then((m) => m.GalletitasScene),
  [SCENES.MILONGA]: () => import('./MilongaScene').then((m) => m.MilongaScene),
  [SCENES.INUNDACION]: () => import('./InundacionScene').then((m) => m.InundacionScene),
  [SCENES.ESPUMA]: () => import('./EspumaScene').then((m) => m.EspumaScene),
  [SCENES.MINIGOLF]: () => import('./MinigolfScene').then((m) => m.MinigolfScene),
  [SCENES.PULGAS]: () => import('./PulgasScene').then((m) => m.PulgasScene),
  [SCENES.IMAN]: () => import('./ImanScene').then((m) => m.ImanScene),
  [SCENES.PELOTAS]: () => import('./PelotasScene').then((m) => m.PelotasScene),
  [SCENES.FLIPPER]: () => import('./FlipperScene').then((m) => m.FlipperScene),
  [SCENES.HELADO]: () => import('./HeladoScene').then((m) => m.HeladoScene),
  [SCENES.SUPERVECINA]: () => import('./SupervecinaScene').then((m) => m.SupervecinaScene),
  [SCENES.RECITAL]: () => import('./RecitalScene').then((m) => m.RecitalScene),
  [SCENES.CLAVADOS]: () => import('./ClavadosScene').then((m) => m.ClavadosScene),
  [SCENES.CANTERO]: () => import('./CanteroScene').then((m) => m.CanteroScene),
  [SCENES.CABLES]: () => import('./CablesScene').then((m) => m.CablesScene),
  [SCENES.PISTA]: () => import('./PistaScene').then((m) => m.PistaScene),
  [SCENES.TAZAS]: () => import('./TazasScene').then((m) => m.TazasScene),
  [SCENES.CAJON]: () => import('./CajonScene').then((m) => m.CajonScene),
  [SCENES.ESPEJOS]: () => import('./EspejosScene').then((m) => m.EspejosScene),
  [SCENES.PICHONES]: () => import('./PichonesScene').then((m) => m.PichonesScene),
  [SCENES.PINGUINO]: () => import('./PinguinoScene').then((m) => m.PinguinoScene),
  [SCENES.PELOTERO]: () => import('./PeloteroScene').then((m) => m.PeloteroScene),
  [SCENES.COLADOS]: () => import('./ColadosScene').then((m) => m.ColadosScene),
  [SCENES.ALUNIZAJE]: () => import('./AlunizajeScene').then((m) => m.AlunizajeScene),
  [SCENES.POCIMA]: () => import('./PocimaScene').then((m) => m.PocimaScene),
  [SCENES.CASTILLO]: () => import('./CastilloScene').then((m) => m.CastilloScene),
  [SCENES.TESORO]: () => import('./TesoroScene').then((m) => m.TesoroScene),
  [SCENES.BARREDORA]: () => import('./BarredoraScene').then((m) => m.BarredoraScene),
  [SCENES.ARREO]: () => import('./ArreoScene').then((m) => m.ArreoScene),
  [SCENES.METEGOL]: () => import('./MetegolScene').then((m) => m.MetegolScene),
  [SCENES.ATASCO]: () => import('./AtascoScene').then((m) => m.AtascoScene),
  [SCENES.FRONTON]: () => import('./FrontonScene').then((m) => m.FrontonScene),
  [SCENES.TRANVIA]: () => import('./TranviaScene').then((m) => m.TranviaScene),
  [SCENES.REINA]: () => import('./ReinaScene').then((m) => m.ReinaScene),
};

export const ESCENAS_APARTE: readonly string[] = Object.keys(ESCENAS);

/**
 * Deja lista la escena para poder abrirla. Si ya está (o no es de un especial), no hace nada. Si no
 * se pudo bajar, falla: quien la pide avisa y deja volver a probar.
 */
export async function traerEscena(from: Phaser.Scene, key: string): Promise<void> {
  const traer = ESCENAS[key];
  const { manager } = from.scene;
  if (!traer || manager.keys[key]) return;
  const escena = await traer();
  // Puede haberla pedido otra pantalla mientras tanto.
  if (!manager.keys[key]) manager.add(key, escena, false);
}
