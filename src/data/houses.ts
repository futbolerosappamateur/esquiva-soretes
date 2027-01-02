import art from './houses.json';

/**
 * Las casas de plastilina del fondo. El dibujo y las medidas salen de
 * scripts/fachadas (npm run fachadas), que escribe houses.json; acá se decide
 * qué casas tiene cada barrio.
 */
export interface HouseArt {
  /** Ancho (unidades del juego). */
  w: number;
  /** Alto de la pared, sin lo que asoma por arriba (plantas, tanques, antenas). */
  top: number;
  /** Color de la pared: es lo que se ve hasta que llega el dibujo. */
  wall: string;
  /** Tramos de pared lisa, sin puertas, ventanas ni macetas: ahí entra una cartelera de pie. */
  free: [number, number][];
  /** Paredones: centro del lugar para una cartelera apaisada. */
  panel?: number;
}

export const HOUSES = art as unknown as Record<string, HouseArt>;

/** El archivo de una casa, en el detalle pedido (píxeles por unidad). De noche es otro dibujo, con las luces prendidas. */
export const houseFile = (id: string, night: boolean, scale: number): string => `assets/fachadas/${id}${night ? '-noche' : ''}@${scale}.webp`;

/** Las que se ven al abrir el menú, para pedirlas antes de que llegue el juego (cuáles son lo decide la calle del menú: hay una prueba). */
export const MENU_HOUSES: readonly string[] = ['esquina-cafe', 'panaderia', 'kiosco'];

/** Alto de todos los dibujos: lo que se ve arriba de la vereda, más un margen por el temblor de la cámara. */
export const HOUSE_HEIGHT = 132;

/** Paredones, medianeras y cercos: nunca dos juntos. */
export const WALLS: readonly string[] = ['paredon', 'paredon-pelota', 'paredon-fortinero', 'paredon-ladrillo', 'ligustro', 'paredon-puerto', 'paredon-azul-oro', 'paredon-chapas', 'paredon-salchicha', 'paredon-colibri', 'paredon-hormigon', 'paredon-carrera', 'paredon-avion', 'paredon-bloques', 'paredon-dragon', 'paredon-panda', 'paredon-tejas', 'paredon-mascaras', 'paredon-bandoneon', 'paredon-obra', 'paredon-gatos', 'paredon-correas', 'paredon-piedra', 'paredon-galope', 'paredon-zamba', 'paredon-cal', 'paredon-ballena', 'paredon-faro', 'paredon-contenedores', 'paredon-tren', 'paredon-valijas', 'paredon-durmientes', 'paredon-guitarra', 'paredon-retazos', 'paredon-persianas', 'paredon-abrazo', 'paredon-engranajes', 'paredon-fabrica', 'paredon-palmeras', 'paredon-olas', 'paredon-azulejos', 'paredon-tambores', 'paredon-galletitas', 'paredon-deposito', 'paredon-globos', 'paredon-pasos', 'paredon-parque', 'paredon-pajaros', 'paredon-farol', 'paredon-corralon', 'paredon-murga', 'paredon-libros', 'paredon-ensayo', 'paredon-hornero', 'paredon-picnic', 'paredon-vivero', 'paredon-tranvia', 'paredon-calesita', 'paredon-yedra', 'paredon-vaca', 'paredon-paleta', 'paredon-jazmin', 'paredon-autos', 'paredon-clavel', 'paredon-glicina', 'paredon-cinta', 'paredon-pulga', 'paredon-flores', 'paredon-nadadora', 'paredon-peces', 'paredon-juncos', 'paredon-topos', 'paredon-hinchada', 'paredon-glorieta', 'paredon-zorros', 'paredon-vagones', 'paredon-rosal', 'paredon-helados', 'paredon-bailarines', 'paredon-santa-rita', 'paredon-siesta', 'paredon-ovejas', 'paredon-madreselva', 'paredon-tractor', 'paredon-cosecha', 'paredon-campanillas', 'paredon-ciudades', 'paredon-espiral', 'paredon-lavanda', 'paredon-kraken', 'paredon-abordaje', 'paredon-ceibo', 'paredon-justa', 'paredon-pompas', 'paredon-malvon', 'paredon-vuelo', 'paredon-monstruos', 'paredon-violetas', 'paredon-planetas', 'paredon-caminata', 'paredon-retamas', 'paredon-cumple', 'paredon-animales-globo', 'paredon-buganvillas', 'paredon-concierto-grillos', 'paredon-carrera-caracoles', 'paredon-verbenas', 'paredon-hockey', 'paredon-aurora', 'paredon-nevado', 'paredon-rupestre', 'paredon-estampida', 'paredon-helechos', 'paredon-ilusion', 'paredon-cielo', 'paredon-azahares', 'paredon-orquesta', 'paredon-hormigas', 'paredon-dalias', 'paredon-bajada', 'paredon-fuegos', 'paredon-hortensias', 'paredon-largada', 'paredon-tortuga', 'paredon-petunias', 'paredon-robots', 'paredon-lavado', 'paredon-gazanias', 'paredon-girasoles', 'paredon-mariposas', 'paredon-geranios', 'paredon-pileta', 'paredon-relevos', 'paredon-lavandas', 'paredon-banda', 'paredon-publico', 'paredon-primulas', 'paredon-historieta', 'paredon-vinetas', 'paredon-begonias'];

export interface HouseSet {
  /** Edificios de esquina con los que empieza y termina una cuadra: se van turnando. */
  start: readonly string[];
  end: readonly string[];
  homes: readonly string[];
  shops: readonly string[];
  /** Cuántos negocios hay por cada casa particular (1 = salen parejo). */
  shopRatio: number;
  /** Paredones pintados y cercos. */
  walls: readonly string[];
  /** El paredón para la cartelera apaisada: uno por cuadra. */
  billboardWall: string;
  /** Las casas de la postal en la pantalla del barrio. */
  postcard: readonly string[];
}

/** Por estética del barrio (src/world/themes.ts). */
export const HOUSE_SETS: Record<string, HouseSet> = {
  // Casonas altas, balcones y muchos negocios.
  'san-telmo': {
    start: ['esquina-cafe', 'esquina-despensa'],
    end: ['esquina-bodegon', 'esquina-teatro'],
    homes: ['casona-rosa', 'casona-celeste', 'casa-ocre', 'casa-bordo', 'casa-terracota', 'pasaje', 'garage', 'casona-amarilla', 'hotel'],
    shops: ['antiguedades', 'almacen', 'kiosco', 'verduleria', 'bar', 'pizzeria', 'libreria', 'farmacia', 'panaderia', 'cerrajeria'],
    shopRatio: 1,
    walls: ['paredon-pelota'],
    billboardWall: 'paredon',
    postcard: ['casona-rosa', 'bar', 'casona-celeste', 'antiguedades'],
  },
  // El centro: edificios, hoteles y negocios.
  monserrat: {
    start: ['esquina-confiteria', 'esquina-cafe'],
    end: ['esquina-teatro', 'esquina-bodegon'],
    homes: ['casona-amarilla', 'edificio-paris', 'edificio', 'hotel', 'casona-celeste', 'casa-ocre', 'casa-terracota', 'pasaje', 'garage'],
    shops: ['farmacia', 'peluqueria', 'panaderia', 'jugueteria', 'cerrajeria', 'kiosco', 'libreria', 'pizzeria', 'bar'],
    shopRatio: 1,
    walls: [],
    billboardWall: 'paredon',
    postcard: ['edificio-paris', 'hotel', 'jugueteria', 'casona-amarilla'],
  },
  // Casas bajas con jardín, pocos negocios y vecinos hinchas de Vélez.
  versalles: {
    start: ['esquina-despensa', 'esquina-confiteria'],
    end: ['esquina-bazar', 'esquina-bodegon'],
    homes: ['chalet', 'casa-ladrillo', 'casa-blanca', 'casa-garage', 'casa-curva', 'ph', 'casa-fortinera', 'casa-verde', 'dos-plantas'],
    shops: ['ferreteria', 'heladeria', 'gomeria', 'kiosco', 'panaderia', 'peluqueria'],
    shopRatio: 0.45,
    walls: ['paredon-fortinero', 'ligustro'],
    billboardWall: 'paredon-ladrillo',
    postcard: ['chalet', 'casa-fortinera', 'casa-verde', 'casa-curva'],
  },
  // Conventillos de chapa de todos colores, cantinas, tango y cosas del puerto.
  'la-boca': {
    start: ['esquina-puerto', 'esquina-cafe'],
    end: ['esquina-milonga', 'esquina-bodegon'],
    homes: ['conventillo-amarillo', 'casa-lila', 'conventillo-escalera', 'casita-chapa', 'altos-de-chapa', 'conventillo-mitades', 'patio-conventillo', 'casa-azul-oro', 'astillero'],
    shops: ['cantina', 'recuerdos', 'atelier', 'tangueria', 'parrilla', 'nautica', 'kiosco', 'pizzeria', 'almacen'],
    shopRatio: 0.8,
    walls: ['paredon-puerto', 'paredon-azul-oro'],
    billboardWall: 'paredon-chapas',
    postcard: ['conventillo-amarillo', 'cantina', 'conventillo-escalera', 'casa-azul-oro'],
  },
  // Casas recicladas llenas de plantas, murales, cafecitos, bicis y negocios para perros.
  palermo: {
    start: ['esquina-placita', 'esquina-confiteria'],
    end: ['esquina-flores', 'esquina-teatro'],
    homes: ['casa-reciclada', 'edificio-vidrio', 'casa-chicle', 'jardin-vertical', 'loft', 'casa-bici', 'palacete', 'edificio-selva', 'casa-santa-rita'],
    shops: ['cafecito', 'perruneria', 'vivero', 'boutique', 'hamburguesas', 'bicicleteria', 'zapatillas', 'jugos', 'heladeria', 'libreria'],
    shopRatio: 1,
    walls: ['paredon-salchicha', 'paredon-colibri'],
    billboardWall: 'paredon-hormigon',
    postcard: ['casa-reciclada', 'cafecito', 'jardin-vertical', 'casa-chicle'],
  },
  // Monoblocks, casas a medio ampliar, talleres y cumbia; y lo que quedó de los primeros vuelos.
  'villa-lugano': {
    start: ['esquina-curva', 'esquina-despensa'],
    end: ['esquina-tropical', 'esquina-bazar'],
    homes: ['monoblock', 'casa-ampliada', 'casita-suiza', 'monoblock-celeste', 'casa-venecitas', 'casa-ladrillos', 'casa-helice'],
    shops: ['taller', 'chiperia', 'cumbia', 'saltenas', 'club', 'lavadero', 'choripan'],
    shopRatio: 0.8,
    walls: ['paredon-carrera', 'paredon-avion'],
    billboardWall: 'paredon-bloques',
    postcard: ['monoblock', 'taller', 'casita-suiza', 'chiperia'],
  },
  // El Barrio Chino, con su portal y sus faroles, y las casas inglesas de las Barrancas.
  belgrano: {
    start: ['esquina-loto', 'esquina-confiteria'],
    end: ['esquina-glorieta', 'esquina-bazar'],
    homes: ['portal-chino', 'casa-inglesa', 'casa-faroles', 'casona-barrancas', 'casa-tejado', 'edificio-juramento', 'casa-hiedra'],
    shops: ['dumplings', 'casa-de-te', 'fideos', 'bazar-suerte', 'mercadito', 'pescaderia', 'faroleria'],
    shopRatio: 1,
    walls: ['paredon-dragon', 'paredon-panda'],
    billboardWall: 'paredon-tejas',
    postcard: ['portal-chino', 'dumplings', 'casa-inglesa', 'casa-de-te'],
  },
  // El Obelisco, los teatros y las pizzerías de Corrientes, los bancos de la City y Tribunales.
  'san-nicolas': {
    start: ['esquina-trasnoche', 'esquina-cafe'],
    end: ['esquina-tribunales', 'esquina-teatro'],
    homes: ['plaza-obelisco', 'teatro-telon', 'banco', 'edificio-cupula', 'oficinas', 'galeria', 'boca-subte', 'tribunales'],
    shops: ['pizza-al-corte', 'libros-usados', 'casa-de-musica', 'churros', 'disqueria', 'sombrereria', 'disfraces'],
    shopRatio: 1,
    walls: ['paredon-mascaras', 'paredon-bandoneon'],
    billboardWall: 'paredon-obra',
    postcard: ['edificio-cupula', 'plaza-obelisco', 'teatro-telon', 'pizza-al-corte'],
  },
  // Los palacios de Alvear, el gomero y la feria de la plaza, y los negocios paquetos.
  recoleta: {
    start: ['esquina-gomero', 'esquina-cafe'],
    end: ['esquina-remates', 'esquina-confiteria'],
    homes: ['palacio-alvear', 'embajada-canina', 'gran-hotel', 'museo', 'plaza-gomero', 'feria-artesanos', 'edificio-marmol', 'facultad'],
    shops: ['bomboneria', 'galeria-arte', 'joyeria', 'perfumeria', 'alta-costura', 'spa-canino', 'marroquineria'],
    shopRatio: 1,
    walls: ['paredon-gatos', 'paredon-correas'],
    billboardWall: 'paredon-piedra',
    postcard: ['palacio-alvear', 'plaza-gomero', 'embajada-canina', 'feria-artesanos'],
  },
  // La recova, la feria criolla de los domingos, los caballos del corral y los negocios de campo.
  mataderos: {
    start: ['esquina-pulperia', 'esquina-cafe'],
    end: ['esquina-pena', 'esquina-confiteria'],
    homes: ['recova-mercado', 'feria-criolla', 'escenario-chacarera', 'corral-caballos', 'museo-criollo', 'club-tranquera', 'casa-parra', 'galpon-lanas'],
    shops: ['talabarteria', 'parrilla-fogon', 'empanadas-criollas', 'tejidos', 'plateria', 'alpargateria', 'dulces-campo'],
    shopRatio: 1,
    walls: ['paredon-galope', 'paredon-zamba'],
    billboardWall: 'paredon-cal',
    postcard: ['corral-caballos', 'feria-criolla', 'recova-mercado', 'parrilla-fogon'],
  },
  // Los docks, la grúa, el puente y los veleros del dique; la torre, el hotel y la reserva.
  'puerto-madero': {
    start: ['esquina-faro', 'esquina-cafe'],
    end: ['esquina-ancla', 'esquina-confiteria'],
    homes: ['docks-ladrillo', 'grua-puerto', 'puente-giratorio', 'marina-veleros', 'torre-vidrio', 'barco-museo', 'hotel-dique', 'mirador-reserva'],
    shops: ['modelismo', 'sushi', 'rollers', 'gimnasio', 'anteojos-sol', 'mapas-brujulas', 'wafles'],
    shopRatio: 1,
    walls: ['paredon-ballena', 'paredon-faro'],
    billboardWall: 'paredon-contenedores',
    postcard: ['marina-veleros', 'docks-ladrillo', 'grua-puerto', 'barco-museo'],
  },
  // La estación, el andén, la cabina de señales y la terminal; la barranca, y todo para viajar.
  retiro: {
    start: ['esquina-anden', 'esquina-cafe'],
    end: ['esquina-boleteria', 'esquina-confiteria'],
    homes: ['estacion-retiro', 'anden-locomotora', 'cabina-senales', 'terminal-micros', 'barranca-ombu', 'rascacielos', 'hotel-viajero', 'galeria-vidrio'],
    shops: ['trencitos', 'revistas', 'alfajores', 'relojeria', 'paraguas', 'sanguches', 'mochilas'],
    shopRatio: 1,
    walls: ['paredon-tren', 'paredon-valijas'],
    billboardWall: 'paredon-durmientes',
    postcard: ['estacion-retiro', 'anden-locomotora', 'cabina-senales', 'barranca-ombu'],
  },
  // El palacio de la cúpula, el mercado, la casa fileteada y la calesita; y todos los negocios del Once.
  balvanera: {
    start: ['esquina-rima', 'esquina-cafe'],
    end: ['esquina-granos', 'esquina-confiteria'],
    homes: ['palacio-cupula', 'mercado-arcos', 'casa-filete', 'deposito-telas', 'patio-abasto', 'sala-ensayo', 'calesita-plaza', 'escuela-once'],
    shops: ['telas', 'botones', 'cotillon', 'ovillos', 'cevicheria', 'pelucas', 'luces'],
    shopRatio: 1.2,
    walls: ['paredon-guitarra', 'paredon-retazos'],
    billboardWall: 'paredon-persianas',
    postcard: ['mercado-arcos', 'casa-filete', 'calesita-plaza', 'palacio-cupula'],
  },
  // El salón de la milonga, los talleres, el cine y los bomberos; y negocios de barrio.
  'san-cristobal': {
    start: ['esquina-fuelle', 'esquina-cafe'],
    end: ['esquina-soda', 'esquina-confiteria'],
    homes: ['salon-milonga', 'soderia', 'torneria', 'imprenta', 'cuartel-bomberos', 'cine-barrio', 'casa-zaguan', 'plaza-hamacas'],
    shops: ['zapatos-baile', 'muebleria', 'tintoreria', 'pastas', 'radios', 'bandoneones', 'pintureria'],
    shopRatio: 1,
    walls: ['paredon-abrazo', 'paredon-engranajes'],
    billboardWall: 'paredon-fabrica',
    postcard: ['salon-milonga', 'soderia', 'casa-zaguan', 'cine-barrio'],
  },
  // La estación que va al mar, la bailanta y el andén de los colectivos; y negocios de paso.
  constitucion: {
    start: ['esquina-trocha', 'esquina-cafe'],
    end: ['esquina-polo', 'esquina-bodegon'],
    homes: ['estacion-sur', 'bailanta', 'pension', 'parada-colectivos', 'mercado-sur', 'vagon-bar', 'casa-mosaicos', 'pasaje-macetas'],
    shops: ['tortilleria', 'todo-playa', 'percusion', 'licuados', 'camisas-fiesta', 'colchoneria', 'acuario'],
    shopRatio: 1,
    walls: ['paredon-palmeras', 'paredon-olas'],
    billboardWall: 'paredon-azulejos',
    postcard: ['bailanta', 'estacion-sur', 'casa-mosaicos', 'vagon-bar'],
  },
  // La fábrica, el viaducto y los tambores; y negocios de los de antes.
  barracas: {
    start: ['esquina-repique', 'esquina-cafe'],
    end: ['esquina-molino', 'esquina-bodegon'],
    homes: ['fabrica-galletitas', 'viaducto', 'iglesia-agujas', 'casa-leones', 'pasaje-pintado', 'mercado-flores', 'casa-tambores', 'talleres-vidrio'],
    shops: ['galletitas-sueltas', 'vitrales', 'bulonera', 'trofeos', 'fiambreria', 'barriletes', 'banaderas'],
    shopRatio: 1,
    walls: ['paredon-tambores', 'paredon-galletitas'],
    billboardWall: 'paredon-deposito',
    postcard: ['fabrica-galletitas', 'viaducto', 'pasaje-pintado', 'casa-tambores'],
  },
  // Los globos, las casitas con jardín y la milonga del parque.
  'parque-patricios': {
    start: ['esquina-globo', 'esquina-cafe'],
    end: ['esquina-chocolate', 'esquina-bodegon'],
    homes: ['taller-globos', 'escuela-palacio', 'museo-bichos', 'hospital-juguetes', 'fabrica-robots', 'gimnasio-box', 'casas-jardin', 'salon-ronda'],
    shops: ['videojuegos', 'pochoclos', 'patines', 'telescopios', 'huerta', 'tortas', 'juegos-mesa'],
    shopRatio: 1,
    walls: ['paredon-globos', 'paredon-pasos'],
    billboardWall: 'paredon-parque',
    postcard: ['taller-globos', 'escuela-palacio', 'casas-jardin', 'salon-ronda'],
  },
  // El puente, el corralón y la casa que espera la creciente; y negocios para un día de lluvia.
  'nueva-pompeya': {
    start: ['esquina-puente', 'esquina-cafe'],
    end: ['esquina-miel', 'esquina-bodegon'],
    homes: ['puente-torres', 'campanario', 'corralon-carro', 'fabrica-lapices', 'casa-pilotes', 'patio-aljibe', 'conservatorio', 'casa-pajaros'],
    shops: ['caramelos', 'mimbreria', 'artistica', 'botas-lluvia', 'queseria', 'alfombras', 'titeres'],
    shopRatio: 1,
    walls: ['paredon-pajaros', 'paredon-farol'],
    billboardWall: 'paredon-corralon',
    postcard: ['puente-torres', 'corralon-carro', 'casa-pilotes', 'casa-pajaros'],
  },
  // Cafés, libros y carnaval.
  boedo: {
    start: ['esquina-letras', 'esquina-cafe'],
    end: ['esquina-tinta', 'esquina-bodegon'],
    homes: ['taller-murga', 'radioteatro', 'casa-libro', 'patio-esculturas', 'billares', 'biblioteca', 'casa-serpentinas', 'fabrica-bombos'],
    shops: ['maquinas-escribir', 'lentejuelas', 'carnaval', 'fotografia', 'marcos', 'cactus', 'yuyos'],
    shopRatio: 1,
    walls: ['paredon-murga', 'paredon-libros'],
    billboardWall: 'paredon-ensayo',
    postcard: ['radioteatro', 'taller-murga', 'casa-libro', 'fabrica-bombos'],
  },
  // El mercado de pulgas, el estudio de cine y las casas con dinosaurio, pulpo y pico de tetera.
  colegiales: {
    start: ['esquina-budines', 'esquina-cafe'],
    end: ['esquina-limonada', 'esquina-bodegon'],
    homes: ['mercado-pulgas', 'casa-tetera', 'estudio-cine', 'casa-dinosaurio', 'silos-loft', 'casa-pulpo', 'casa-camara', 'casa-cubos'],
    shops: ['lamparas', 'sillas', 'tocadiscos', 'patitos', 'mamushkas', 'terraqueos', 'lupas'],
    shopRatio: 1,
    walls: ['paredon-cinta', 'paredon-pulga'],
    billboardWall: 'paredon-flores',
    postcard: ['casa-dinosaurio', 'mercado-pulgas', 'casa-tetera', 'casa-pulpo'],
  },
  // El club de remo, el parlante gigante y las casas con cangrejo, ola, robot y caracol.
  nunez: {
    start: ['esquina-rabas', 'esquina-cafe'],
    end: ['esquina-sandias', 'esquina-bodegon'],
    homes: ['club-remo', 'casa-cangrejo', 'casa-parlante', 'casa-ola', 'casa-sumergible', 'casa-pecera', 'casa-robot', 'casa-caracol'],
    shops: ['tablas', 'antiparras', 'baterias', 'salvavidas', 'ojotas', 'microfonos', 'veleritos'],
    shopRatio: 1,
    walls: ['paredon-nadadora', 'paredon-peces'],
    billboardWall: 'paredon-juncos',
    postcard: ['casa-cangrejo', 'club-remo', 'casa-caracol', 'casa-parlante'],
  },
  // El parque: la del tronco, la del topo, el hongo, la zapatilla, el búho y el polideportivo.
  saavedra: {
    start: ['esquina-pastelitos', 'esquina-cafe'],
    end: ['esquina-naranjada', 'esquina-bodegon'],
    homes: ['casa-tronco', 'casa-pelota', 'casa-hongo', 'casa-topo', 'casa-zapatilla', 'polideportivo', 'casa-buho', 'casa-cucu'],
    shops: ['pelotas', 'medias', 'molinetes', 'silbatos', 'chupetines', 'raquetas', 'hamacas'],
    shopRatio: 1,
    walls: ['paredon-topos', 'paredon-hinchada'],
    billboardWall: 'paredon-glorieta',
    postcard: ['casa-topo', 'casa-hongo', 'casa-zapatilla', 'casa-buho'],
  },
  // La estación y sus jardines: la locomotora, la jirafa podada, la galera, el invernadero, el erizo, el piano y la tortuga.
  coghlan: {
    start: ['esquina-crumble', 'esquina-cafe'],
    end: ['esquina-te-helado', 'esquina-bodegon'],
    homes: ['estacion-inglesa', 'casa-locomotora', 'casa-galera', 'casa-jirafa', 'casa-erizo', 'casa-piano', 'casa-invernadero', 'casa-tortuga'],
    shops: ['scones', 'postales', 'regaderas', 'flautas', 'enanitos', 'bonsais', 'campanas'],
    shopRatio: 1,
    walls: ['paredon-zorros', 'paredon-vagones'],
    billboardWall: 'paredon-rosal',
    postcard: ['casa-locomotora', 'estacion-inglesa', 'casa-galera', 'casa-erizo'],
  },
  // Heladerías, bailes y casas con forma de cualquier cosa: el bandoneón, el salchicha, el cucurucho, el zapallo y la gallina.
  'villa-urquiza': {
    start: ['esquina-granizado', 'esquina-cafe'],
    end: ['esquina-barquillos', 'esquina-bodegon'],
    homes: ['casa-cucurucho', 'casa-salchicha', 'club-pista', 'casa-zapallo', 'casa-ajedrez', 'casa-gallina', 'casa-bandoneon', 'casa-barquito'],
    shops: ['cucuruchos', 'rompecabezas', 'pantuflas', 'velas', 'jabones', 'monios', 'domino'],
    shopRatio: 1,
    walls: ['paredon-helados', 'paredon-bailarines'],
    billboardWall: 'paredon-santa-rita',
    postcard: ['casa-cucurucho', 'casa-salchicha', 'club-pista', 'casa-gallina'],
  },
  // El barrio de los superhéroes: el antifaz, el rayo, el puño, la capa, la cabina, el ¡PAF!, la guarida y el superperro.
  'villa-luro': {
    start: ['esquina-academia', 'esquina-cafe'],
    end: ['esquina-historietas', 'esquina-bodegon'],
    homes: ['casa-antifaz', 'casa-rayo', 'casa-puno', 'casa-capa', 'casa-cabina', 'casa-paf', 'casa-guarida', 'casa-superperro'],
    shops: ['antifaces', 'superbotas', 'cinturones', 'superpoderes', 'identidades', 'onomatopeyas', 'capas-voladoras'],
    shopRatio: 1,
    walls: ['paredon-historieta', 'paredon-vinetas'],
    billboardWall: 'paredon-begonias',
    postcard: ['casa-superperro', 'casa-antifaz', 'casa-rayo', 'casa-paf'],
  },
  // El barrio de la banda: la guitarra, la batería, la trompeta, el micrófono, el casete, las corcheas, el rockero y el xilofón.
  'velez-sarsfield': {
    start: ['esquina-camarines', 'esquina-cafe'],
    end: ['esquina-vinilos', 'esquina-bodegon'],
    homes: ['casa-guitarra', 'casa-bateria', 'casa-trompeta', 'casa-microfono', 'casa-casete', 'casa-corcheas', 'casa-rockero', 'casa-xilofon'],
    shops: ['guitarras', 'trompetas', 'casetes', 'puas', 'platillos', 'megafonos', 'entradas'],
    shopRatio: 1,
    walls: ['paredon-banda', 'paredon-publico'],
    billboardWall: 'paredon-primulas',
    postcard: ['casa-rockero', 'casa-guitarra', 'casa-trompeta', 'casa-xilofon'],
  },
  // El barrio de las olimpíadas: la medalla, la antorcha, el silbato, el guante, la raqueta, el cronómetro, la pesa y la pileta.
  floresta: {
    start: ['esquina-natacion', 'esquina-cafe'],
    end: ['esquina-gimnasio', 'esquina-bodegon'],
    homes: ['casa-medalla', 'casa-antorcha', 'casa-silbato', 'casa-guante', 'casa-raqueta', 'casa-cronometro', 'casa-pesa', 'casa-pileta'],
    shops: ['mallas', 'bicicletas', 'botines', 'pesas', 'remeras', 'arcos', 'colchonetas'],
    shopRatio: 1,
    walls: ['paredon-pileta', 'paredon-relevos'],
    billboardWall: 'paredon-lavandas',
    postcard: ['casa-medalla', 'casa-guante', 'casa-pileta', 'casa-antorcha'],
  },
  // El barrio donde todo florece: el girasol, la rosa, el tulipán, la margarita, la maceta, el cactus, el ramo y la campanilla.
  flores: {
    start: ['esquina-vivero', 'esquina-cafe'],
    end: ['esquina-perfumes', 'esquina-bodegon'],
    homes: ['casa-girasol', 'casa-rosa', 'casa-tulipan', 'casa-margarita', 'casa-maceta', 'casa-cactus', 'casa-ramo', 'casa-campanilla'],
    shops: ['macetas', 'ramos', 'floreros', 'rosas', 'tulipanes', 'girasoles', 'abonos'],
    shopRatio: 1,
    walls: ['paredon-girasoles', 'paredon-mariposas'],
    billboardWall: 'paredon-geranios',
    postcard: ['casa-girasol', 'casa-tulipan', 'casa-cactus', 'casa-margarita'],
  },
  // El barrio de los aparatos: el lavarropas, la tele, la tostadora, la licuadora, el ventilador, la heladera, la radio y la plancha.
  'villa-soldati': {
    start: ['esquina-arreglos', 'esquina-cafe'],
    end: ['esquina-controles', 'esquina-bodegon'],
    homes: ['casa-lavarropas', 'casa-tele', 'casa-tostadora', 'casa-licuadora', 'casa-ventilador', 'casa-heladera', 'casa-radio', 'casa-plancha'],
    shops: ['enchufes', 'ventiladores', 'tostadoras', 'pilas', 'parlantes', 'planchas', 'veladores'],
    shopRatio: 1,
    walls: ['paredon-robots', 'paredon-lavado'],
    billboardWall: 'paredon-gazanias',
    postcard: ['casa-tele', 'casa-tostadora', 'casa-heladera', 'casa-ventilador'],
  },
  // El barrio de las carreras: el bólido, la cubierta, la copa, el casco, el volante, el velocímetro, el semáforo y el podio.
  'villa-riachuelo': {
    start: ['esquina-boxes', 'esquina-cafe'],
    end: ['esquina-medallas', 'esquina-bodegon'],
    homes: ['casa-bolido', 'casa-cubierta', 'casa-copa', 'casa-piloto', 'casa-volante', 'casa-velocimetro', 'casa-semaforo', 'casa-podio'],
    shops: ['cubiertas', 'volantes', 'bocinas', 'llaveros', 'calcos', 'manoplas', 'autitos'],
    shopRatio: 1,
    walls: ['paredon-largada', 'paredon-tortuga'],
    billboardWall: 'paredon-petunias',
    postcard: ['casa-bolido', 'casa-podio', 'casa-piloto', 'casa-semaforo'],
  },
  // El parque de diversiones: la noria, la montaña rusa, el autito chocador, la taza, el tobogán, el caballito, el pochoclo y el algodón.
  'parque-avellaneda': {
    start: ['esquina-copos', 'esquina-cafe'],
    end: ['esquina-manzanitas', 'esquina-bodegon'],
    homes: ['casa-noria', 'casa-montana-rusa', 'casa-autito', 'casa-taza', 'casa-tobogan', 'casa-caballito', 'casa-pochoclo', 'casa-algodon'],
    shops: ['peluches', 'molinillos', 'fichas', 'boletos', 'matracas', 'premios', 'sonajeros'],
    shopRatio: 1,
    walls: ['paredon-bajada', 'paredon-fuegos'],
    billboardWall: 'paredon-hortensias',
    postcard: ['casa-noria', 'casa-caballito', 'casa-pochoclo', 'casa-taza'],
  },
  // El barrio de las herramientas: el martillo, la tenaza, el destornillador, el taladro, la lata, la carretilla, el casco y la cinta.
  liniers: {
    start: ['esquina-saltenas', 'esquina-cafe'],
    end: ['esquina-sanguches', 'esquina-bodegon'],
    homes: ['casa-martillo', 'casa-tenaza', 'casa-destornillador', 'casa-taladro', 'casa-lata', 'casa-carretilla', 'casa-casco', 'casa-cinta'],
    shops: ['clavos', 'tornillos', 'martillos', 'pinceles', 'candados', 'resortes', 'overoles'],
    shopRatio: 1,
    walls: ['paredon-orquesta', 'paredon-hormigas'],
    billboardWall: 'paredon-dalias',
    postcard: ['casa-martillo', 'casa-taladro', 'casa-casco', 'casa-carretilla'],
  },
  // El barrio que parece mentira: la casa al revés, el cuadro, el ojo, la mano, la manzana, las escaleras, el bigote y el paraguas.
  'villa-real': {
    start: ['esquina-omelettes', 'esquina-cafe'],
    end: ['esquina-gaseosas', 'esquina-bodegon'],
    homes: ['casa-al-reves', 'casa-cuadro', 'casa-ojo', 'casa-mano', 'casa-manzana', 'casa-escaleras', 'casa-bigote', 'casa-paraguas'],
    shops: ['espejos', 'bigotes', 'narices', 'manzanas', 'llaves', 'galeras', 'nubes'],
    shopRatio: 1,
    walls: ['paredon-ilusion', 'paredon-cielo'],
    billboardWall: 'paredon-azahares',
    postcard: ['casa-al-reves', 'casa-ojo', 'casa-manzana', 'casa-paraguas'],
  },
  // El barrio más antiguo: el brontosaurio, el triceratops, el estegosaurio, el pterodáctilo, el mamut, el cascarón, el volcán y la cueva.
  'monte-castro': {
    start: ['esquina-volcanes', 'esquina-cafe'],
    end: ['esquina-costillas', 'esquina-bodegon'],
    homes: ['casa-brontosaurio', 'casa-triceratops', 'casa-estegosaurio', 'casa-pterodactilo', 'casa-mamut', 'casa-cascaron', 'casa-volcan', 'casa-cueva'],
    shops: ['huesos', 'garrotes', 'ruedas', 'fosiles', 'piedras', 'taparrabos', 'dinos'],
    shopRatio: 1,
    walls: ['paredon-rupestre', 'paredon-estampida'],
    billboardWall: 'paredon-helechos',
    postcard: ['casa-brontosaurio', 'casa-volcan', 'casa-triceratops', 'casa-mamut'],
  },
  // El barrio donde nevó una vez: el iglú, el pingüino, el muñeco de nieve, el oso polar, la morsa, la bola de cristal, el gorro y el patín.
  'villa-devoto': {
    start: ['esquina-cacao', 'esquina-cafe'],
    end: ['esquina-fondue', 'esquina-bodegon'],
    homes: ['casa-iglu', 'casa-pinguino', 'casa-muneco-nieve', 'casa-oso-polar', 'casa-morsa', 'casa-bola-nieve', 'casa-gorro-lana', 'casa-patin'],
    shops: ['trineos', 'esquies', 'mitones', 'cubitos', 'orejeras', 'estufas', 'palas'],
    shopRatio: 1,
    walls: ['paredon-hockey', 'paredon-aurora'],
    billboardWall: 'paredon-nevado',
    postcard: ['casa-pinguino', 'casa-iglu', 'casa-muneco-nieve', 'casa-morsa'],
  },
  // El barrio de los bichos: la vaquita, la oruga, el abejorro, el bicho bolita, el hormiguero, la luciérnaga, el grillo y el escarabajo.
  'villa-del-parque': {
    start: ['esquina-nectar', 'esquina-cafe'],
    end: ['esquina-hojaldres', 'esquina-bodegon'],
    homes: ['casa-vaquita', 'casa-oruga', 'casa-abejorro', 'casa-bolita', 'casa-hormiguero', 'casa-luciernaga', 'casa-grillo', 'casa-escarabajo'],
    shops: ['frascos', 'redes', 'cien-pies', 'lunares', 'migas', 'farolitos', 'capullos'],
    shopRatio: 1,
    walls: ['paredon-concierto-grillos', 'paredon-carrera-caracoles'],
    billboardWall: 'paredon-verbenas',
    postcard: ['casa-vaquita', 'casa-oruga', 'casa-abejorro', 'casa-escarabajo'],
  },
  // El barrio de los cumpleaños: la torta, el regalo, la piñata, el bonete, el perro de globos, el oso, el muffin y la caja sorpresa.
  'villa-santa-rita': {
    start: ['esquina-pizzetas', 'esquina-cafe'],
    end: ['esquina-postres', 'esquina-bodegon'],
    homes: ['casa-torta', 'casa-regalo', 'casa-pinata', 'casa-bonete', 'casa-perro-globo', 'casa-oso', 'casa-muffin', 'casa-sorpresa'],
    shops: ['bonetes', 'pinatas', 'velitas', 'cornetas', 'guirnaldas', 'sorpresitas', 'confites'],
    shopRatio: 1,
    walls: ['paredon-cumple', 'paredon-animales-globo'],
    billboardWall: 'paredon-buganvillas',
    postcard: ['casa-torta', 'casa-oso', 'casa-perro-globo', 'casa-regalo'],
  },
  // El barrio espacial: el marciano, Saturno, el astronauta, el satélite, el observatorio, el sol, el cometa y el módulo lunar.
  'villa-gral-mitre': {
    start: ['esquina-crepes', 'esquina-cafe'],
    end: ['esquina-tacos', 'esquina-bodegon'],
    homes: ['casa-marciano', 'casa-saturno', 'casa-astronauta', 'casa-satelite', 'casa-observatorio', 'casa-sol', 'casa-cometa', 'casa-modulo'],
    shops: ['meteoritos', 'antenas', 'cascos', 'estrellas', 'marcianitos', 'cohetitos', 'planetas'],
    shopRatio: 1,
    walls: ['paredon-planetas', 'paredon-caminata'],
    billboardWall: 'paredon-retamas',
    postcard: ['casa-marciano', 'casa-astronauta', 'casa-saturno', 'casa-cometa'],
  },
  // El barrio embrujado (pero simpático): la bruja, el caldero, el fantasma, el murciélago, la mansión torcida, la araña, la momia y la bola.
  'la-paternal': {
    start: ['esquina-gelatinas', 'esquina-cafe'],
    end: ['esquina-sopas', 'esquina-bodegon'],
    homes: ['casa-bruja', 'casa-caldero', 'casa-fantasma', 'casa-murcielago', 'casa-embrujada', 'casa-arana', 'casa-momia', 'casa-bola'],
    shops: ['escobas', 'calderos', 'pocimas', 'amuletos', 'varitas', 'hechizos', 'colmillos'],
    shopRatio: 1,
    walls: ['paredon-vuelo', 'paredon-monstruos'],
    billboardWall: 'paredon-violetas',
    postcard: ['casa-bruja', 'casa-fantasma', 'casa-embrujada', 'casa-murcielago'],
  },
  // El reino más chico del mundo: el castillo, la dragona, el yelmo, la corona, el unicornio, el príncipe sapo, el escudo y la catapulta.
  chacarita: {
    start: ['esquina-banquete', 'esquina-cafe'],
    end: ['esquina-cubanitos', 'esquina-bodegon'],
    homes: ['casa-castillo', 'casa-dragona', 'casa-yelmo', 'casa-corona', 'casa-unicornio', 'casa-principe', 'casa-escudo', 'casa-catapulta'],
    shops: ['coronas', 'escudos', 'yelmos', 'capas', 'espadas', 'estandartes', 'pergaminos'],
    shopRatio: 1,
    walls: ['paredon-justa', 'paredon-pompas'],
    billboardWall: 'paredon-malvon',
    postcard: ['casa-castillo', 'casa-dragona', 'casa-corona', 'casa-unicornio'],
  },
  // Los piratas sin mar: el galeón, el cofre, el loro, la botella, la isla, el tiburón, el cañón y el timón.
  'villa-ortuzar': {
    start: ['esquina-cocos', 'esquina-cafe'],
    end: ['esquina-cornalitos', 'esquina-bodegon'],
    homes: ['casa-galeon', 'casa-cofre', 'casa-loro', 'casa-isla', 'casa-tiburon', 'casa-botella', 'casa-canon', 'casa-timon'],
    shops: ['mapas', 'parches', 'catalejos', 'garfios', 'tricornios', 'anclas', 'sogas'],
    shopRatio: 1,
    walls: ['paredon-kraken', 'paredon-abordaje'],
    billboardWall: 'paredon-ceibo',
    postcard: ['casa-galeon', 'casa-cofre', 'casa-isla', 'casa-loro'],
  },
  // El barrio donde las calles dan la vuelta: la brújula, el mundo, el molino, la rosquilla, la valija, el platillo, la torre y el laberinto.
  'parque-chas': {
    start: ['esquina-medialunas', 'esquina-cafe'],
    end: ['esquina-capuchino', 'esquina-bodegon'],
    homes: ['casa-mundo', 'casa-brujula', 'casa-molino', 'casa-laberinto', 'casa-rosquilla', 'casa-platillo', 'casa-valija', 'casa-torcida'],
    shops: ['planos', 'rosquillas', 'souvenirs', 'binoculares', 'zuecos', 'aros', 'banderines'],
    shopRatio: 1,
    walls: ['paredon-ciudades', 'paredon-espiral'],
    billboardWall: 'paredon-lavanda',
    postcard: ['casa-mundo', 'casa-molino', 'casa-laberinto', 'casa-platillo'],
  },
  // El campo adentro de la ciudad: la colmena, el tractor, el silo, el choclo, la bota, la frutilla, el espantapájaros y el tambo.
  agronomia: {
    start: ['esquina-tortas-fritas', 'esquina-cafe'],
    end: ['esquina-chocolatada', 'esquina-bodegon'],
    homes: ['casa-tractor', 'casa-colmena', 'casa-silo', 'casa-frutilla', 'tambo-facultad', 'casa-choclo', 'casa-espantapajaros', 'casa-bota'],
    shops: ['huevos', 'mieles', 'plantines', 'sombreros-paja', 'dulce-de-leche', 'veletas', 'lombrices'],
    shopRatio: 1,
    walls: ['paredon-tractor', 'paredon-cosecha'],
    billboardWall: 'paredon-campanillas',
    postcard: ['casa-tractor', 'casa-frutilla', 'tambo-facultad', 'casa-colmena'],
  },
  // Siesta, lanas y mate: el ovillo, la oveja, la cama, la luna con gorro, la máquina de coser, el pulóver y el club del metegol.
  'villa-pueyrredon': {
    start: ['esquina-mate-cocido', 'esquina-cafe'],
    end: ['esquina-bizcochitos', 'esquina-bodegon'],
    homes: ['casa-ovillo', 'club-metegol', 'casa-oveja', 'casa-maquina-coser', 'casa-luna', 'casa-mate', 'casa-cama', 'casa-pulover'],
    shops: ['metegoles', 'pijamas', 'mates', 'hilos', 'despertadores', 'panchos', 'plumeros'],
    shopRatio: 1,
    walls: ['paredon-siesta', 'paredon-ovejas'],
    billboardWall: 'paredon-madreselva',
    postcard: ['casa-ovillo', 'casa-oveja', 'club-metegol', 'casa-luna'],
  },
  // El taller, las camperas, los claveles y el cohete.
  'villa-crespo': {
    start: ['esquina-strudel', 'esquina-cafe'],
    end: ['esquina-malteadas', 'esquina-bodegon'],
    homes: ['elevador-autos', 'casa-nube', 'casa-campera', 'casa-persianas', 'casa-claveles', 'casa-girasoles', 'casa-elefante', 'casa-cohete'],
    shops: ['repuestos', 'camperas', 'guantes', 'pepinos', 'naipes', 'pinguinos', 'yoyos'],
    shopRatio: 1,
    walls: ['paredon-autos', 'paredon-clavel'],
    billboardWall: 'paredon-glicina',
    postcard: ['casa-elefante', 'casa-campera', 'elevador-autos', 'casa-cohete'],
  },
  // El frontón, el tambo, el teatrito y la escuela de circo.
  almagro: {
    start: ['esquina-flanes', 'esquina-cafe'],
    end: ['esquina-cremona', 'esquina-bodegon'],
    homes: ['fronton-paleta', 'casa-abanico', 'tambo-vaca', 'casa-damero', 'teatro-estrella', 'casa-mariposas', 'escuela-circo', 'casa-ondas'],
    shops: ['trompos', 'burbujas', 'almohadones', 'tazas', 'abanicos', 'imanes', 'turrones'],
    shopRatio: 1,
    walls: ['paredon-vaca', 'paredon-paleta'],
    billboardWall: 'paredon-jazmin',
    postcard: ['tambo-vaca', 'casa-abanico', 'escuela-circo', 'fronton-paleta'],
  },
  // El tranvía viejo, los puestos de libros y las casas con gatos.
  caballito: {
    start: ['esquina-tostados', 'esquina-cafe'],
    end: ['esquina-submarino', 'esquina-bodegon'],
    homes: ['cochera-tranvia', 'casa-vigas', 'casa-veleta', 'mercado-frutas', 'puente-trencito', 'puestos-parque', 'casa-gatos', 'casa-torreon'],
    shops: ['estampillas', 'monedas', 'cucues', 'mermeladas', 'bufandas', 'pianos', 'linternas'],
    shopRatio: 1,
    walls: ['paredon-tranvia', 'paredon-calesita'],
    billboardWall: 'paredon-yedra',
    postcard: ['cochera-tranvia', 'casa-veleta', 'puestos-parque', 'puente-trencito'],
  },
  // El parque, la autopista y las tardes al sol.
  'parque-chacabuco': {
    start: ['esquina-merendero', 'esquina-cafe'],
    end: ['esquina-copetin', 'esquina-bodegon'],
    homes: ['autopista-canchita', 'natatorio', 'fuente-pato', 'casa-regadera', 'pasaje-diagonal', 'chalet-mellizos', 'palomar', 'casa-arbol'],
    shops: ['semillas', 'bolitas', 'paletas', 'inflables', 'historietas', 'panqueques', 'gorras'],
    shopRatio: 1,
    walls: ['paredon-hornero', 'paredon-picnic'],
    billboardWall: 'paredon-vivero',
    postcard: ['fuente-pato', 'autopista-canchita', 'casa-arbol', 'palomar'],
  },
};

export const houseSetFor = (themeId: string): HouseSet => HOUSE_SETS[themeId] ?? HOUSE_SETS['san-telmo'];
