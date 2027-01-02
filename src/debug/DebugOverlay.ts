import Phaser from 'phaser';
import { GAME_WIDTH } from '../config/constants';
import type { GameScene } from '../scenes/GameScene';
import { addText } from '../ui/text';
import { PROP_DEFS } from '../world/LevelLayout';
import { uniqueKeyEvents } from '../input/keyEvents';

/**
 * Herramientas de desarrollo, activables desde la URL:
 *   ?debug              muestra huellas de colisión y datos (F2 lo oculta/muestra)
 *   ?seed=1234          fija la semilla del nivel
 *   ?level=san-telmo-2  arranca directo en ese nivel (sin pasar por el mapa)
 *   ?personaje=skater   con ?level=, juega con ese personaje (su look o su id: pibe, piba, skater...; en desarrollo o con ?debug)
 *   ?block=3            empieza en la esquina anterior a la cuadra 3
 *   ?env=night          fuerza una ambientación (day, night, autumn, rain...)
 *   ?rasgos=villa-lugano  arma el nivel con los rasgos de otro barrio (gente, árboles, vereda rota...)
 *   ?hora=19:30 / ?hora=real  prototipo de luz según la hora (de noche usa la ambientación de noche)
 *   ?unlockall          desbloquea todos los barrios con niveles y todos los personajes (sólo para probar)
 *   ?prueba=fondo       escena de prueba de los fondos por capas (cámara, escala, profundidad y empalmes)
 *   ?fondo=aguaribay    en un nivel, dibuja sus cuadras con ese fondo por capas (sólo cambia el dibujo)
 *   ?transito=prueba    sólo dos autos, uno por carril (para revisar alturas, tamaño y perspectiva); ?transito=no, sin autos
 *   ?evento=mach5       fuerza un acontecimiento especial (mach5, delorean, kombi o jurassic) y lo repite
 *   (estos dos últimos, sólo en desarrollo o con ?debug)
 *   ?objetos=todos      en un nivel, da los objetos de la tienda sin comprarlos (o =espinaca,botas); la partida no
 *                       cuenta para los récords (en desarrollo o con ?debug)
 *   ?prueba=moto        la entrega contra reloj en moto, para probarla (en desarrollo o con ?debug)
 *   ?prueba=limpiavidrios  bajar un edificio con sogas, limpiando los vidrios (en desarrollo o con ?debug)
 *   ?prueba=bote       cruzar gente en bote por el Riachuelo (en desarrollo o con ?debug)
 *   ?prueba=picado     el picado en el pasaje Aguaribay (en desarrollo o con ?debug)
 *   ?prueba=gato       el rescate del gato de la azotea (en desarrollo o con ?debug)
 *   ?prueba=barrilete  llevar volando un barrilete por los Bosques de Palermo (en desarrollo o con ?debug)
 *   ?prueba=comparsa   tocar el tambor en la comparsa de Monserrat (en desarrollo o con ?debug)
 *   ?prueba=caminito   pintar las chapas de Caminito (en desarrollo o con ?debug)
 *   ?prueba=bochas     el partido de bochas en el club de Versalles (en desarrollo o con ?debug)
 *   ?prueba=dragon     la danza del dragón por Arribeños (en desarrollo o con ?debug)
 *   ?prueba=exposicion presentar al caniche en la exposición canina (en desarrollo o con ?debug)
 *   ?prueba=estatua    la estatua viviente de la feria de Recoleta (en desarrollo o con ?debug)
 *   ?prueba=grua       la grúa del puerto, de Puerto Madero (en desarrollo o con ?debug)
 *   ?prueba=senales    los cambios de vía de Retiro (en desarrollo o con ?debug)
 *   ?prueba=maniquies  los maniquíes de la galería del Once (en desarrollo o con ?debug)
 *   ?prueba=tortillas  las tortillas a la parrilla de Constitución (en desarrollo o con ?debug)
 *   ?prueba=atasco     el atasco de Villa Crespo (en desarrollo o con ?debug)
 *   ?prueba=pulgas     el mercado de pulgas de Colegiales (en desarrollo o con ?debug)
 *   ?prueba=iman       la pesca con imán de Núñez (en desarrollo o con ?debug)
 *   ?prueba=pelotas    el árbol de las pelotas de Saavedra (en desarrollo o con ?debug)
 *   ?prueba=flipper    el flipper de la estación de Coghlan (en desarrollo o con ?debug)
 *   ?prueba=helado     la torre de helado de Villa Urquiza (en desarrollo o con ?debug)
 *   ?prueba=desfile    el desfile del final de la campaña (en desarrollo o con ?debug)
 *   ?prueba=supervecina la supervecina de Villa Luro (en desarrollo o con ?debug)
 *   ?prueba=recital    la prueba de sonido de Vélez Sarsfield (en desarrollo o con ?debug)
 *   ?prueba=clavados   los clavados de la abuela de Floresta (en desarrollo o con ?debug)
 *   ?prueba=cantero    el cantero mágico de Flores (en desarrollo o con ?debug)
 *   ?prueba=cables     el enredo de cables de Villa Soldati (en desarrollo o con ?debug)
 *   ?prueba=pista      la pista de autitos de Villa Riachuelo (en desarrollo o con ?debug)
 *   ?prueba=tazas      las tazas locas de Parque Avellaneda (en desarrollo o con ?debug)
 *   ?prueba=cajon      el cajón de la ferretera de Liniers (en desarrollo o con ?debug)
 *   ?prueba=espejos    los espejos de Villa Real (en desarrollo o con ?debug)
 *   ?prueba=pichones   la cama elástica de Monte Castro (en desarrollo o con ?debug)
 *   ?prueba=pinguino   el pingüino escapista de Villa Devoto (en desarrollo o con ?debug)
 *   ?prueba=pelotero   el escarabajo pelotero de Villa del Parque (en desarrollo o con ?debug)
 *   ?prueba=colados    los colados del cumple de Villa Santa Rita (en desarrollo o con ?debug)
 *   ?prueba=alunizaje  el alunizaje de Villa General Mitre (en desarrollo o con ?debug)
 *   ?prueba=pocima     la pócima de la bruja de La Paternal (en desarrollo o con ?debug)
 *   ?prueba=castillo   la defensa del castillo de Chacarita (en desarrollo o con ?debug)
 *   ?prueba=tesoro     el tesoro del baldío de Villa Ortúzar (en desarrollo o con ?debug)
 *   ?prueba=barredora  la barredora redonda de Parque Chas (en desarrollo o con ?debug)
 *   ?prueba=arreo      el arreo de la facultad de Agronomía (en desarrollo o con ?debug)
 *   ?prueba=metegol    el metegol del club de Villa Pueyrredón (en desarrollo o con ?debug)
 *   ?prueba=fronton    el frontón de Almagro (en desarrollo o con ?debug)
 *   ?prueba=tranvia    el tranvía de Caballito (en desarrollo o con ?debug)
 *   ?prueba=minigolf   el minigolf de Parque Chacabuco (en desarrollo o con ?debug)
 *   ?prueba=espuma     la guerra de espuma de Boedo (en desarrollo o con ?debug)
 *   ?prueba=inundacion los caños de Nueva Pompeya (en desarrollo o con ?debug)
 *   ?prueba=milonga    la milonga a oscuras de Parque Patricios (en desarrollo o con ?debug)
 *   ?prueba=galletitas la fábrica de galletitas de Barracas (en desarrollo o con ?debug)
 *   ?prueba=mudanza    la mudanza de la milonga de San Cristóbal (en desarrollo o con ?debug)
 *   ?prueba=sortija    la carrera de sortija a caballo en Mataderos (en desarrollo o con ?debug)
 *   ?prueba=sapo       el juego del sapo en la pulpería de Mataderos (en desarrollo o con ?debug)
 *   ?prueba=correo     tirar encomiendas en paracaídas desde el avión (en desarrollo o con ?debug)
 *   ?prueba=rulemanes  la carrera de carritos de rulemanes (en desarrollo o con ?debug)
 *   ?prueba=subte      llegar a la cabina del último subte por los techos (en desarrollo o con ?debug)
 *   ?prueba=mozo       cruzar Corrientes con la bandeja llena (en desarrollo o con ?debug)
 *   ?prueba=reina      la pelea final contra la Paloma Reina (en desarrollo o con ?debug)
 *   ?prueba=carrera    la carrera de autos de Villa Lugano (en desarrollo o con ?debug)
 *   ?prueba=paseaperros juntar a los perros que se soltaron en la plaza (en desarrollo o con ?debug)
 *   ?prueba=arboles     todos los árboles animados, junto a los quietos de siempre (en desarrollo o con ?debug)
 *   ?arbol=todos        en un nivel, todos los dibujos con brisa; ?arbol=naranjo-gato (o el id de otro) hace que todos
 *                       los eventos del nivel sean ese; ?arbol=no, todos quietos (en desarrollo o con ?debug)
 *   ?avisos=casa-toby   en un nivel, todas las carteleras con ese aviso (no se cuentan las vistas); ?avisos=no, sin
 *                       carteleras (en desarrollo o con ?debug)
 *   ?casas=pixel        en un nivel, las casas provisionales de antes (y sin carteleras), para comparar (en desarrollo
 *                       o con ?debug)
 *   ?prueba=musica      el tema del juego en todos los géneros, para escucharlos uno por uno (en desarrollo o con ?debug)
 *   ?musica=tango       en un nivel, suena ese género en vez del de su barrio; ?musica=villa-crespo, la música de
 *                       ese otro barrio (en desarrollo o con ?debug)
 */
export interface DebugFlags {
  enabled: boolean;
  seed: number | null;
  block: number | null;
  level: string | null;
  /** Personaje con el que se juega el nivel de ?level= (?personaje=: su look o su id). */
  character: string | null;
  env: string | null;
  /** Barrio cuyos rasgos se usan para armar el nivel (?rasgos=). */
  traits: string | null;
  /** Hora para el prototipo de luz (?hora=19:30 o ?hora=real). */
  hour: string | null;
  unlockAll: boolean;
  /** Escena de prueba a abrir en vez del menú (?prueba=fondo). */
  test: string | null;
  /** Fondo por capas para las cuadras del nivel (?fondo=aguaribay). */
  backdrop: string | null;
  /** Escala de ese fondo, para compararlas en un nivel (?escala=realista, intermedia o encuadre). */
  backdropScale: string | null;
  /** Tránsito de la calle: 'prueba' (un auto por carril) o 'no' (sin autos). */
  traffic: string | null;
  /** Acontecimiento especial forzado (?evento=). */
  event: string | null;
  /** Animales: una especie, una variante, 'perseguidor', 'todos' o 'no' (?animal=). */
  animal: string | null;
  /** Objetos de la tienda para probar sin comprarlos: 'todos' o una lista (?objetos=espinaca,botas). */
  items: string | null;
  /** Árboles animados: 'todos', el id de uno o 'no' (?arbol=). */
  tree: string | null;
  /** Avisos de las carteleras: el id de uno para que salga en todas, o 'no' (?avisos=). */
  ads: string | null;
  /** 'pixel': las casas provisionales de antes, para comparar (?casas=). */
  houses: string | null;
  /** Música del nivel en vez de la de su barrio: un género (?musica=tango) u otro barrio (?musica=villa-crespo). */
  music: string | null;
}

function readFlags(): DebugFlags {
  const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const seed = params.get('seed');
  const block = params.get('block');
  const parsedSeed = seed !== null && seed !== '' && Number.isFinite(Number(seed)) ? Number(seed) >>> 0 : null;
  const parsedBlock = block !== null && Number.isFinite(Number(block)) ? Math.max(0, Math.floor(Number(block)) - 1) : null;
  return {
    enabled: params.has('debug'),
    seed: parsedSeed,
    block: parsedBlock,
    level: params.get('level'),
    character: params.get('personaje'),
    env: params.get('env'),
    traits: params.get('rasgos'),
    hour: params.get('hora'),
    unlockAll: params.has('unlockall'),
    test: params.get('prueba'),
    backdrop: params.get('fondo'),
    backdropScale: params.get('escala'),
    traffic: params.get('transito'),
    event: params.get('evento'),
    animal: params.get('animal'),
    items: params.get('objetos'),
    tree: params.get('arbol'),
    ads: params.get('avisos'),
    houses: params.get('casas'),
    music: params.get('musica'),
  };
}

export const debugFlags = readFlags();

/** ?casas=pixel: se piden las casas provisionales (en desarrollo o con ?debug). */
export const pixelHouses = (): boolean => debugFlags.houses === 'pixel' && (import.meta.env.DEV || debugFlags.enabled);

export class DebugOverlay {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly info: Phaser.GameObjects.BitmapText;
  private visible = true;

  constructor(private readonly scene: GameScene) {
    this.g = scene.add.graphics().setDepth(5000);
    this.info = addText(scene, 4, 46, '', { outline: true, color: 0x9be04f, scrollFactor: 0, depth: 5001 });
    scene.input.keyboard?.on('keydown-F2', uniqueKeyEvents(() => this.toggle()));
  }

  private toggle(): void {
    this.visible = !this.visible;
    this.g.setVisible(this.visible);
    this.info.setVisible(this.visible);
  }

  update(): void {
    if (!this.visible) return;
    const s = this.scene;
    const p = s.player;
    const left = s.cameras.main.scrollX - 20;
    const right = left + GAME_WIDTH + 40;
    const g = this.g;
    g.clear();

    for (const prop of s.layout.props) {
      if (prop.x < left || prop.x > right) continue;
      const fp = PROP_DEFS[prop.kind].solid;
      g.lineStyle(1, 0x4fb3ff, 1).strokeRect(prop.x - fp.w / 2, prop.y - fp.h / 2, fp.w, fp.h);
    }
    for (const o of s.obstacles.list) {
      if (o.x < left || o.x > right) continue;
      const fp = o.footprint;
      const color = o.state === 'active' ? (o.def.effect === 'life' ? 0xff3355 : 0xffd23f) : 0x888888;
      g.lineStyle(1, color, 1);
      if (fp.shape === 'ellipse') g.strokeEllipse(o.x, o.y, fp.w, fp.h);
      else g.strokeRect(o.x - fp.w / 2, o.y - fp.h / 2, fp.w, fp.h);
    }
    for (const c of s.crossings.controllers) {
      if (c.geo.x1 < left || c.geo.x0 > right) continue;
      for (const v of c.traffic.vehicles) {
        const r = c.traffic.bodyRect(v);
        g.lineStyle(1, 0xff8a1f, 1).strokeRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
      }
    }
    const pf = p.footprint;
    g.lineStyle(1, p.canBeHit ? 0x33ff66 : 0xffffff, 1).strokeRect(p.x - pf.w / 2, p.y - pf.h / 2, pf.w, pf.h);
    if (p.z > 0) g.lineStyle(1, 0x33ff66, 0.5).lineBetween(p.x, p.y, p.x, p.y - p.z);

    const fps = Math.round(s.game.loop.actualFps);
    // Teclas que informa el navegador: si al apretar Espacio no aparece, es ghosting del teclado.
    const keys = s.inputKeys().join(' ') || '-';
    this.info.setText(
      `X ${Math.round(p.x)}  Y ${Math.round(p.y)}  Z ${Math.round(p.z)}  CUADRA ${s.currentBlockNumber}\n` +
        `VIDAS ${s.run.lives}  FPS ${fps}  OBST ${s.obstacles.list.length}\nTECLAS ${keys.toUpperCase()}`,
    );
  }

  destroy(): void {
    this.scene.input.keyboard?.off('keydown-F2', this.toggle, this);
  }
}
