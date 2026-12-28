import { SCENES } from '../config/constants';
import type { BarrioDef } from './campaign';

/**
 * Los niveles especiales: otra jugabilidad, como cierre de un barrio. Se
 * destraban al completarlo (alguien llama por teléfono), son optativos y se
 * repiten cuando se quiera desde la pantalla del barrio. Un barrio puede tener
 * más de uno: llaman en el orden de esta lista. El último de los suyos, en el
 * último barrio de la campaña, es la pelea final.
 */
export interface EspecialDef {
  id: 'moto' | 'espuma' | 'inundacion' | 'milonga' | 'galletitas' | 'tortillas' | 'limpiavidrios' | 'paseaperros' | 'carrera' | 'bote' | 'picado' | 'reina' | 'gato' | 'barrilete' | 'comparsa' | 'caminito' | 'bochas' | 'dragon' | 'mozo' | 'exposicion' | 'subte' | 'rulemanes' | 'correo' | 'sapo' | 'sortija' | 'estatua' | 'grua' | 'senales' | 'maniquies' | 'mudanza';
  barrioId: BarrioDef['id'];
  scene: string;
  name: string;
  /** El cuadro del atlas de dibujos (npm run especiales). */
  art: string;
  /** Quién llama y qué pide. */
  caller: string;
  call: string;
}

export const ESPECIALES: readonly EspecialDef[] = [
  {
    id: 'picado',
    barrioId: 'versalles',
    scene: SCENES.PICADO,
    name: 'EL PICADO',
    art: 'picado',
    caller: 'LOS PIBES DEL PASAJE AGUARIBAY',
    call: '¡HOLA! NOS FALTA UNO PARA EL PICADO Y YA ESTÁN LAS MOCHILAS PUESTAS. ¿VENÍS ANTES DE QUE NOS LLAMEN A COMER?',
  },
  {
    id: 'bote',
    barrioId: 'la-boca',
    scene: SCENES.BOTE,
    name: 'EL BOTE',
    art: 'bote',
    caller: 'EL BOTERO DEL RIACHUELO',
    call: '¡HOLA! HAY UN MONTÓN DE GENTE PARA CRUZAR Y YA SE VA EL SOL. ¿ME DAS UNA MANO CON LOS REMOS?',
  },
  {
    id: 'paseaperros',
    barrioId: 'san-telmo',
    scene: SCENES.PASEAPERROS,
    name: 'LA JAURÍA',
    art: 'paseaperros',
    caller: 'EL PASEAPERROS DE LA PLAZA',
    call: '¡AUXILIO! SE ME SOLTARON LOS DIECIOCHO PERROS EN PLENA FERIA. ¿ME AYUDÁS A ENGANCHARLOS?',
  },
  {
    id: 'limpiavidrios',
    barrioId: 'monserrat',
    scene: SCENES.LIMPIAVIDRIOS,
    name: 'EL LIMPIAVIDRIOS',
    art: 'limpiavidrios',
    caller: 'EL ENCARGADO DEL EDIFICIO BRILLO',
    call: '¡HOLA! LAS PALOMAS ME DEJARON LOS VIDRIOS HECHOS UN ASCO. ¿TE ANIMÁS A COLGARTE Y LIMPIARLOS?',
  },
  {
    id: 'moto',
    barrioId: 'palermo',
    scene: SCENES.MOTO,
    name: 'LA ENTREGA EN MOTO',
    art: 'moto',
    caller: 'LA PIZZERÍA DE LA VUELTA',
    call: '¡HOLA! TENGO UN PEDIDO QUE SE ENFRÍA Y NO VINO EL REPARTIDOR. ¿ME HACÉS UNA ENTREGA EN MOTO?',
  },
  {
    id: 'carrera',
    barrioId: 'villa-lugano',
    scene: SCENES.CARRERA,
    name: 'LA CARRERA',
    art: 'carrera',
    caller: 'EL TALLER EL PISTÓN',
    call: '¡HOLA! SE NOS ENFERMÓ EL PILOTO Y LA CARRERA LARGA EN CINCO MINUTOS. ¿TE SUBÍS AL AUTO?',
  },
  {
    id: 'gato',
    barrioId: 'san-telmo',
    scene: SCENES.GATO,
    name: 'EL GATO DE LA AZOTEA',
    art: 'gato',
    caller: 'LA VECINA DEL CONVENTILLO',
    call: '¡MI GATO MICHIFUZ SE SUBIÓ A LA AZOTEA Y NO SABE BAJAR! SE VIENE LA TORMENTA. ¿TE TREPÁS POR LOS BALCONES?',
  },
  {
    id: 'barrilete',
    barrioId: 'palermo',
    scene: SCENES.BARRILETE,
    name: 'EL BARRILETE',
    art: 'barrilete',
    caller: 'EL CLUB DE BARRILETES DE LOS BOSQUES',
    call: '¡HOLA! HOY ES LA GRAN BARRILETEADA DEL PLANETARIO Y NOS FALTA EL MÁS LINDO. ¿NOS LO TRAÉS VOLANDO?',
  },
  {
    id: 'comparsa',
    barrioId: 'monserrat',
    scene: SCENES.COMPARSA,
    name: 'LA COMPARSA',
    art: 'comparsa',
    caller: 'EL JEFE DE LA CUERDA DE TAMBORES',
    call: '¡HOLA! SALIMOS A TOCAR CANDOMBE POR EL BARRIO DEL TAMBOR Y NOS FALTA UN REPIQUE. ¿TE COLGÁS EL TAMBOR Y VENÍS?',
  },
  {
    id: 'caminito',
    barrioId: 'la-boca',
    scene: SCENES.CAMINITO,
    name: 'PINTAR CAMINITO',
    art: 'caminito',
    caller: 'LA DUEÑA DEL CONVENTILLO DE CAMINITO',
    call: '¡HOLA! SE ME DESPINTARON LAS CHAPAS Y YA VIENE EL MICRO DE LOS TURISTAS. ¿AGARRÁS EL RODILLO Y ME LAS PINTÁS?',
  },
  {
    id: 'bochas',
    barrioId: 'versalles',
    scene: SCENES.BOCHAS,
    name: 'LAS BOCHAS',
    art: 'bochas',
    caller: 'LA BUFETERA DEL CLUB',
    call: '¡HOLA! DON ROQUE HACE VEINTE AÑOS QUE NO PIERDE A LAS BOCHAS Y ESTÁ INSOPORTABLE. ¿VENÍS A BAJARLE EL COPETE?',
  },
  {
    id: 'dragon',
    barrioId: 'belgrano',
    scene: SCENES.DRAGON,
    name: 'LA DANZA DEL DRAGÓN',
    art: 'dragon',
    caller: 'LA MAESTRA DE LA DANZA DEL DRAGÓN',
    call: '¡HOLA! ESTA NOCHE SALE EL DRAGÓN POR ARRIBEÑOS Y NOS FALTA QUIEN LLEVE LA CABEZA. ¿TE ANIMÁS A HACERLO BAILAR?',
  },
  {
    id: 'correo',
    barrioId: 'villa-lugano',
    scene: SCENES.CORREO,
    name: 'EL CORREO AÉREO',
    art: 'correo',
    caller: 'LA AVIADORA DE LUGANO',
    call: '¡HOLA! TENGO EL AVIÓN CARGADO DE ENCOMIENDAS Y MEDIO BARRIO ESPERANDO EN LOS TECHOS. ¿VOLÁS VOS Y SE LAS TIRÁS EN PARACAÍDAS?',
  },
  {
    id: 'rulemanes',
    barrioId: 'belgrano',
    scene: SCENES.RULEMANES,
    name: 'CARRERA DE RULEMANES',
    art: 'rulemanes',
    caller: 'LA ABUELA QUE ARMA LOS CARRITOS',
    call: '¡HOLA! HOY SE CORRE LA DE RULEMANES POR LA BARRANCA Y ME FALTA QUIEN MANEJE EL CARRITO ROJO. ¿TE PONÉS EL CASCO?',
  },
  {
    id: 'mozo',
    barrioId: 'san-nicolas',
    scene: SCENES.MOZO,
    name: 'EL MOZO',
    art: 'mozo',
    caller: 'LA DUEÑA DEL BAR DE CORRIENTES',
    call: '¡HOLA! LOS DEL TEATRO DE ENFRENTE PIDIERON VEINTICINCO COSAS Y YA CASI SE LEVANTA EL TELÓN. ¿ME CRUZÁS LA BANDEJA?',
  },
  {
    id: 'subte',
    barrioId: 'san-nicolas',
    scene: SCENES.SUBTE,
    name: 'EL ÚLTIMO SUBTE',
    art: 'subte',
    caller: 'LA GUARDA DEL SUBTE',
    call: '¡HOLA! AL MAQUINISTA DEL ÚLTIMO SUBTE LO AGARRÓ EL SUEÑO Y NADIE PUEDE ENTRAR A LA CABINA. ¿LLEGÁS POR ARRIBA ANTES DE LA TERMINAL?',
  },
  {
    id: 'exposicion',
    barrioId: 'recoleta',
    scene: SCENES.EXPOSICION,
    name: 'LA EXPOSICIÓN CANINA',
    art: 'exposicion',
    caller: 'LA SECRETARIA DE LA EMBAJADA CANINA',
    call: '¡HOLA! HOY ES LA GRAN EXPOSICIÓN Y EL CANICHE DE LA EMBAJADA SE QUEDÓ SIN QUIEN LO PRESENTE. ¿LO LLEVÁS A LA PISTA?',
  },
  {
    id: 'estatua',
    barrioId: 'recoleta',
    scene: SCENES.ESTATUA,
    name: 'LA ESTATUA VIVIENTE',
    art: 'estatua',
    caller: 'LA ARTESANA DE LA FERIA',
    call: '¡HOLA! SE ENFERMÓ LA ESTATUA VIVIENTE Y LA PLAZA ESTÁ LLENA. ¿TE PINTÁS DE PLATEADO Y TE QUEDÁS BIEN QUIETO? ¡OJO CON LAS PALOMAS!',
  },
  {
    id: 'sapo',
    barrioId: 'mataderos',
    scene: SCENES.SAPO,
    name: 'EL SAPO',
    art: 'sapo',
    caller: 'EL PULPERO DE MATADEROS',
    call: '¡HOLA! DOÑA PANCHA LE GANA A TODO EL MUNDO AL SAPO Y YA NADIE LE QUIERE JUGAR. ¿TENÉS PUNTERÍA? ¡VENÍ, QUE LOS TEJOS LOS PONGO YO!',
  },
  {
    id: 'sortija',
    barrioId: 'mataderos',
    scene: SCENES.SORTIJA,
    name: 'LA SORTIJA',
    art: 'sortija',
    caller: 'LA CAPATAZA DE LA FERIA',
    call: '¡HOLA! ARRANCA LA CARRERA DE SORTIJA Y EL PALOMINO NO TIENE JINETE. ¿TE ANIMÁS A ENSARTAR LAS ARGOLLAS AL GALOPE?',
  },
  {
    id: 'grua',
    barrioId: 'puerto-madero',
    scene: SCENES.GRUA,
    name: 'LA GRÚA DEL PUERTO',
    art: 'grua',
    caller: 'EL CAPITÁN DE LA BARCAZA',
    call: '¡AHOY! ZARPAMOS EN UN RATO Y LA GRÚA SE QUEDÓ SIN GRUISTA. ¿TENÉS BUEN PULSO? ¡REPARTÍ BIEN EL PESO, QUE ME HUNDO!',
  },
  {
    id: 'senales',
    barrioId: 'retiro',
    scene: SCENES.SENALES,
    name: 'LA CABINA DE SEÑALES',
    art: 'senales',
    caller: 'LA JEFA DE LA ESTACIÓN',
    call: '¡HOLA! VIENEN TODOS LOS TRENES JUNTOS Y EL SEÑALERO SE QUEDÓ DORMIDO. ¿MOVÉS LOS CAMBIOS PARA QUE CADA UNO LLEGUE A SU ANDÉN?',
  },
  {
    id: 'maniquies',
    barrioId: 'balvanera',
    scene: SCENES.MANIQUIES,
    name: 'LOS MANIQUÍES DEL ONCE',
    art: 'maniquies',
    caller: 'LA DUEÑA DE LA MERCERÍA',
    call: '¡SOCORRO! SE CORTÓ LA LUZ EN LA GALERÍA, SE ME CAYERON TODOS LOS BOTONES Y LOS MANIQUÍES ANDAN SUELTOS. ¿ME LOS JUNTÁS?',
  },
  {
    id: 'mudanza',
    barrioId: 'san-cristobal',
    scene: SCENES.MUDANZA,
    name: 'LA MUDANZA DE LA MILONGA',
    art: 'mudanza',
    caller: 'EL DUEÑO DEL SALÓN',
    call: '¡TE NECESITO! ESTA NOCHE SE MUDA LA MILONGA Y EL FLETE ES CHIQUITO. ¿ME ACOMODÁS TODO PARA QUE ENTRE? ¡OJO CON LO FRÁGIL!',
  },
  {
    id: 'tortillas',
    barrioId: 'constitucion',
    scene: SCENES.TORTILLAS,
    name: 'TORTILLAS A LA PARRILLA',
    art: 'tortillas',
    caller: 'LA TORTILLERA',
    call: '¡HOLA! SALEN TODOS LOS TRENES JUNTOS Y TENGO MEDIA ESTACIÓN CON HAMBRE. ¿TE PONÉS EL DELANTAL? ¡OJO, QUE SE QUEMAN!',
  },
  {
    id: 'galletitas',
    barrioId: 'barracas',
    scene: SCENES.GALLETITAS,
    name: 'LA FÁBRICA DE GALLETITAS',
    art: 'galletitas',
    caller: 'LA CAPATAZA DE LA FÁBRICA',
    call: '¡HOLA! LAS CINTAS SE VOLVIERON LOCAS Y ME FALTAN MANOS PARA CARGAR EL CAMIÓN. ¿ATAJÁS LAS LATAS? ¡OJO, QUE ENTRARON PALOMAS!',
  },
  {
    id: 'milonga',
    barrioId: 'parque-patricios',
    scene: SCENES.MILONGA,
    name: 'LA MILONGA A OSCURAS',
    art: 'milonga',
    caller: 'EL MAESTRO DE LA MILONGA',
    call: '¡HOLA! SE CORTA LA LUZ A CADA RATO Y LA PISTA ESTÁ LLENA DE SORETES. MIRÁ BIEN NUESTROS PASOS Y REPETILOS. ¿TE ANIMÁS?',
  },
  {
    id: 'inundacion',
    barrioId: 'nueva-pompeya',
    scene: SCENES.INUNDACION,
    name: 'SE VIENE EL AGUA',
    art: 'inundacion',
    caller: 'LA PLOMERA DEL BARRIO',
    call: '¡HOLA! SE LARGA A LLOVER Y LOS CAÑOS QUEDARON TODOS TORCIDOS. ¿ME AYUDÁS A LLEVAR EL AGUA AL RIACHUELO? ¡TRAÉ BOTAS!',
  },
  {
    id: 'espuma',
    barrioId: 'boedo',
    scene: SCENES.ESPUMA,
    name: 'GUERRA DE ESPUMA',
    art: 'espuma',
    caller: 'EL DIRECTOR DE LA MURGA',
    call: '¡HOLA! ¡LOS SORETES SE METIERON EN EL CORSO Y VIENEN MARCHANDO! AGARRÁ EL POMO DE ESPUMA Y CORRÉ PARA BOEDO. ¡QUE NO LLEGUEN AL CORDÓN!',
  },
  {
    id: 'reina',
    barrioId: 'boedo',
    scene: SCENES.REINA,
    name: 'LA PALOMA REINA',
    art: 'reina',
    caller: 'EL BARRENDERO DEL OBELISCO',
    call: '¡SOCORRO! UNA PALOMA GIGANTE CON CORONA COPÓ LA PLAZA Y NO DEJA PASAR A NADIE. ¡TRAÉ BOMBUCHAS, QUE ODIA BAÑARSE!',
  },
];

export const ESPECIAL_IDS = ESPECIALES.map((e) => e.id);
export const especialById = (id: string | null | undefined): EspecialDef | null => ESPECIALES.find((e) => e.id === id) ?? null;
/** Los especiales de un barrio, en el orden en que llaman (ninguno, si no tiene). */
export const especialesOf = (barrioId: string): readonly EspecialDef[] => ESPECIALES.filter((e) => e.barrioId === barrioId);
