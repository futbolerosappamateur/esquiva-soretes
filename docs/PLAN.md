# Plan de ESQUIVA SORETES

Rumbo acordado el 22 de noviembre de 2026. Lo que ya está hecho se marca con ✅.

## Decisiones tomadas

- **Dónde:** el juego se publica en **esquivasoretes.com.ar**.
- **Competir:** cada jugador se hace su cuenta (o entra con **Google** o **Facebook**) y sus
  récords quedan guardados online. La cuenta la crea un adulto; los chicos juegan con perfiles
  supervisados (ya está así en el modo online: [ONLINE.md](ONLINE.md)).
- **Publicidad:** en la web y dentro del juego, en carteleras del escenario (muros, la parte de
  atrás de los kioscos de diarios y más lugares, abajo). Nunca avisos que interrumpan la partida.
- **Personajes:** se empieza con 4 elegibles (el pibe, la piba, el skater y el runner) y varios
  que se destraban.
- **Puntos:** son las monedas que se juntan jugando, separadas del puntaje de cada partida (que
  es el del ranking). Un personaje se destraba al llegar a un total acumulado **o** cumpliendo su
  desafío, lo que pase primero; gastar no lo vuelve a trabar. Los objetos se compran con lo que
  queda.
- **Objetos que ayudan** (por ejemplo, una lata de espinaca que da turbo): **sí cuentan para el
  ranking**. Como en Royal Match, cuanto más jugás, más facilidades conseguís: la idea es que den
  ganas de seguir jugando. El servidor valida cada partida sabiendo qué objetos se usaron.
- **Estética:** plastilina, con los fondos de frente. **Proporciones:** las reales, las de la
  escala "realista" (29 de noviembre de 2026): al lado de las puertas el pibe se ve como un
  chico de 1,35 m; a cambio, una casa baja llena casi toda la franja de las fachadas y casi
  no se ve el cielo. Antes se había elegido la escala "encuadre", con las casas enteras y el
  cielo, pero ahí el pibe parecía de 1,83 m. Las piezas del escenario llegan por separado,
  con una hoja de personajes para ver las proporciones ([art/README.md](../art/README.md)).
- **Barrios del lanzamiento:** San Telmo, el centro, La Boca, Palermo y Lugano. El primero, de
  prueba, es **Versalles**: ahí se empiezan a sacar las fotos.

## Orden de trabajo

1. ✅ **Barrios con personalidad.** Cada barrio declara sus rasgos (gente, árboles, estado de la
   vereda, palomas, peatones del fondo) en `src/data/campaign.ts`; el generador de niveles los
   usa. Monserrat ya es "el centro": la vereda llena de gente que hay que esquivar.
2. ✅ **Versalles:** casas bajas, árboles, tranquilidad, perros, vecinas regando y vecinos
   hinchas de Vélez (banderas blancas con la V azul y un paredón pintado). Tres niveles sobre
   las cuadras que se fotografían: todo el pasaje Aguaribay (3 cuadras) y dos de Madero.
   **Faltan las esquinas** (entre qué calles está cada cuadra): mientras tanto se muestra sólo
   la calle. Va tercero en la campaña, después de Monserrat, para no cambiar el progreso
   guardado ni las reglas del servidor; se prueba directo con `?level=versalles-1`.
3. ✅ **Dificultad** (29 de noviembre de 2026):
   - **Sube de barrio en barrio.** Cada barrio con niveles ocupa un paso de una curva
     (`DIFFICULTY_CURVE` en `src/config/balance.ts`): su primer nivel arranca con un
     respiro y su último termina más arriba que el del barrio anterior, sin llegar nunca al
     máximo, así queda lugar para los barrios que se sumen. San Telmo va de 0 a 0,70,
     Monserrat de 0,35 a 0,78 y Versalles de 0,39 a 0,84 (antes los tres llegaban a 0,92–0,98).
     La Boca, desde el 25 de diciembre, de 0,42 a 0,89, Palermo, de 0,44 a 0,92, y
     Villa Lugano, desde el 26, de 0,46 a 0,94. Belgrano, de 0,47 a 0,96, San Nicolás, de 0,48 a 0,97, Recoleta, de 0,48 a 0,98, Mataderos, de 0,49 a 0,98, Puerto Madero, de 0,49 a 0,99, Retiro, de 0,49 a 0,99, Balvanera, de 0,50 a 0,99, y San Cristóbal, de 0,50 a 1,00.
     Un nivel puede fijar su propia dificultad en `src/data/campaign.ts`.
   - **Sube parejo dentro de cada nivel.** El generador lleva la cuenta de las "decisiones"
     (cada vez que hay que elegir por dónde pasar) y del esquive (cuánto hay que moverse en
     profundidad): si se adelanta deja un tramo libre o pone menos paredes; si se atrasa, al
     revés. Lo que una cuadra pone de más o de menos lo compensa la siguiente.
   - **Cada barrio presenta su mecánica.** En el primer nivel de cada barrio, la gente que
     camina por la vereda aparece de a poco (en Monserrat 1, de 4 personas en la primera
     cuadra a 20 en la quinta), la primera viene sola y atenta hacia el pibe, los que van con
     el celular llegan recién en la tercera cuadra (con el aviso "LOS DEL CELULAR NO TE VEN") y
     las baldosas flojas de una vereda rota (Lugano) también llegan de a poco.
   - `npm run dificultad` muestra, nivel por nivel y cuadra por cuadra, las decisiones, el
     esquive, los soretes y la gente.
   - Cambiaron todos los niveles: los récords locales anteriores ya no se pueden comparar y
     hay una migración nueva de reglas para el servidor.
4. ✅ **Puntos y tienda** (24 de diciembre de 2026):
   - **Los personajes se destraban por monedas o con su desafío,** lo que pase primero. Cuenta el
     total juntado desde el principio: gastar no los vuelve a trabar. Los totales: el Portero
     300, la Vieja de la Manguera 500, el Paseador de Perros 700 y el Policía 900. Para
     compararlos: hacer la campaña entera una vez, con tres estrellas en cada nivel, deja unas 870
     monedas.
   - **La tienda del barrio** se abre desde el mapa y desde la selección de personaje (tecla T o su
     botón). Vende los cuatro objetos, con monedas del juego y nunca con dinero real:

     | Objeto | Precio | Qué hace |
     | --- | --- | --- |
     | Broche de ropa | 30 | Si pisás un sorete, el tropezón dura 0,4 segundos en vez de 1,15. Queda puesto hasta el final. |
     | Lata de espinaca | 40 | Turbo de 5 segundos, cuando se quiera: con la tecla Q o su botón. |
     | Botas de lluvia | 50 | El primer sorete que se pisa no ensucia, no frena y no corta la racha. Con ellas no se patina en los charcos. |
     | Alfajor | 60 | Se sale con una cuarta zapatilla, que es la primera que se pierde. |

     Repetir un nivel ya completo da unas 50 monedas: alcanza para un objeto por partida.
   - **Uno de cada uno por partida, y se gastan recién cuando hacen efecto:** lo que no hizo falta
     vuelve a casa. En la tienda se elige cuáles llevar y cuáles guardar para un nivel difícil.
   - **Las partidas con objetos cuentan para el ranking.** El turbo no pasa la velocidad que el
     servidor da por posible (si además hay un poder, vale el más fuerte de los dos, no se suman).
     Con el alfajor gastado, el nivel no cuenta como "perfecto".
   - **Con una cuenta, la compra la hace el servidor,** y cada partida informa qué objetos usó. Si
     usó uno que el perfil no tiene, la partida queda en revisión y fuera del ranking (ver "La
     tienda" en [ONLINE.md](ONLINE.md)).
   - No cambian los niveles: los récords siguen valiendo. Hay dos migraciones nuevas para el
     servidor.
   - **Para probar:** `?objetos=todos` (o `=espinaca,botas`) los da sin comprarlos, en desarrollo o
     con `?debug`.
   - Los objetos y la moneda (con una huellita de perro) son de plastilina, por programa
     (`npm run objetos`).
   - **Falta:** jugar un rato y ajustar los precios y los totales si se hacen cortos o largos
     (`src/data/shop.ts` y `src/data/characters.ts`).
5. ✅ **Publicidad en el juego** (24 de diciembre de 2026): carteleras que traen los avisos del
   servidor, con avisos de la casa hasta que haya anunciantes, y un conteo de cuántas veces se vio
   cada uno. Cómo cargar uno, las medidas y las reglas: [PUBLICIDAD.md](PUBLICIDAD.md).
   - Unas 10 por nivel en los tres barrios: apaisadas sobre los paredones lisos y de pie contra un
     tramo de pared. No tapan puertas, ventanas, esquinas, vecinas ni la misión, y no cambian el
     nivel. Las casas de cada cuadra se eligen dejándoles lugar donde no las tape un árbol.
   - Seis avisos de la casa, de plastilina (`npm run carteleras`).
   - Un aviso pago lleva la chapita "PUBLICIDAD", sale en las carteleras por nivel que se le
     asignen y se puede limitar a un barrio y a unas fechas.
   - **Para probar:** `?avisos=casa-toby` (uno solo en todas) y `?avisos=no`. El servidor de prueba
     trae un aviso pago de mentira.
   - **Falta:** un correo de contacto para anunciantes en la portada (la cartelera "TU AVISO ACÁ"
     manda ahí), la revisión legal y sumar más lugares (la parte de atrás de los kioscos, los
     colectivos, pantallas en el centro).
6. **Online:** prueba cerrada en esquivasoretes.com.ar: el proyecto de Supabase, entrar con
   Google y Facebook, las páginas legales y la publicación automática.
7. **Arte de plastilina:** que el motor cargue fondos en alta resolución (con la primera pieza
   real) y pasar el juego al arte nuevo, barrio por barrio.
   - ✅ **Fondos por capas** (29 de noviembre de 2026, con el primer paquete: pasaje Aguaribay,
     tramo 01): conversor (`npm run fondos`), parallax para cielo, ciudad lejana y copas de
     atrás, fachadas y suelo en coordenadas del mundo, árboles ordenados por profundidad,
     escena de prueba (`?prueba=fondo`) y prueba en los niveles (`?fondo=aguaribay`, y
     `&escala=` para comparar escalas). Escala decidida: la realista (el pibe se ve como un
     chico y casi no se ve el cielo). Falta el dibujo más grande (con la escala realista, el
     de este paquete se ve apenas borroso en 1920×1080) y más tramos (ver "Fondos por capas"
     en `art/README.md`).
   - ✅ **Piso de plastilina** (24 de diciembre de 2026), en todos los barrios: lo modela un
     programa (`npm run suelo`), sin generador de imágenes.
     - Vereda con baldosas de 16 × 8 u, cordón, adoquines, los cruces y la última esquina.
     - Lo que va encima: baldosa floja, tapas, remiendos, pozos, grietas, cazuelas, baldosas
       levantadas por las raíces, hojas sueltas y en montón, y el **sorete pisado** con la suela
       marcada. Las sombras de los personajes ahora son suaves.
     - Las flores caídas son del color del árbol. Los niveles no cambiaron.
     - Ver "El piso" en `art/README.md`.
   - ✅ **Casas de plastilina** (25 de diciembre de 2026), también por programa
     (`npm run fachadas`): 946 frentes a la escala realista, de día y de noche.
     - Cada barrio tiene los suyos: casonas, balcones y negocios en San Telmo; edificios, hotel y
       comercios en Monserrat; casas bajas con jardín, garages, ligustros y vecinos hinchas de
       Vélez en Versalles; conventillos de chapa, cantinas, tango y puerto en La Boca;
       casas recicladas, murales, plantas, cafecitos y negocios para perros en Palermo;
       monoblocks, casas a medio ampliar, talleres y cumbia en Villa Lugano;
       el Barrio Chino y las casas inglesas de las Barrancas en Belgrano; el Obelisco, los teatros,
       los bancos y las pizzerías en San Nicolás; palacios, la feria y negocios paquetos en Recoleta; la feria criolla, el corral y la talabartería en Mataderos; los docks, las grúas y los veleros en Puerto Madero; la estación, el andén y los negocios de viaje en Retiro; las telas, los botones, el mercado de los arcos y la sala de ensayo en Balvanera; el salón de la milonga, la sodería, los talleres y el cine en San Cristóbal; la estación al mar, la bailanta, los colectivos y las tortillas en Constitución; la fábrica de galletitas, el viaducto, el pasaje pintado y los tambores en Barracas; el taller de globos, la escuela con torre, las casitas con jardín y la milonga en Parque Patricios; el puente de las torres, el corralón, la casa en pilotes y los negocios para un día de lluvia en Nueva Pompeya; el taller de la murga, la radio, los billares, los libros y el cotillón en Boedo; la canchita bajo la autopista, el natatorio, la fuente del pato, el palomar y las semillas en Parque Chacabuco; la cochera del tranvía, el mercado, los puestos del parque, la casa de los gatos y los cucúes en Caballito; el frontón, el tambo, el teatrito, la escuela de circo y los trompos en Almagro; el taller del elevador, la campera gigante, el cohete, el elefante y los yoyós en Villa Crespo; el mercado de pulgas, el estudio de cine, los silos, el dinosaurio y las lámparas en Colegiales; el club de remo, el parlante gigante, el sumergible, el cangrejo y las tablas en Núñez; el topo, el hongo, la zapatilla, el búho y las pelotas en Saavedra; la estación, la locomotora, la jirafa podada, el piano y los scones en Coghlan; el cucurucho, el salchicha, el zapallo, la gallina y el club de la pista en Villa Urquiza; el ovillo, la oveja, la cama, la luna y el club del metegol en Villa Pueyrredón; la colmena, el tractor, el silo, la frutilla y el tambo en Agronomía; la brújula, el mundo, el molino, el platillo volador y el laberinto en Parque Chas; el galeón, el cofre, el loro, la isla y el tiburón en Villa Ortúzar; las coronas, los escudos, los yelmos, las capas, las espadas de madera, los estandartes y los pergaminos en Chacarita; las escobas, los calderos, las pócimas, los amuletos, las varitas, los hechizos y los colmillos en La Paternal; el marciano, Saturno, el astronauta, el satélite, el observatorio, el cometa y los meteoritos en Villa General Mitre; la torta, el regalo, la piñata, el bonete, el perrito de globo y los muffins en Villa Santa Rita; la vaquita, la oruga, el abejorro, el bicho bolita, el hormiguero, la luciérnaga, el grillo y el escarabajo en Villa del Parque; el iglú, el pingüino, el muñeco de nieve, el oso polar, la morsa, la bola de cristal, el gorro de lana y el patín en Villa Devoto; los cuatro dinosaurios, el mamut, el cascarón, el volcán y la cueva en Monte Castro; la casa al revés, el cuadro, el ojo, la mano, la manzana, las escaleras, el bigote y el paraguas en Villa Real; el martillo, la tenaza, el destornillador, el taladro, la lata de pintura, la carretilla, el casco y la cinta métrica en Liniers; la vuelta al mundo, la montaña rusa, el autito chocador, la taza giratoria, el tobogán, el caballito de calesita, el pochoclo y el algodón de azúcar en Parque Avellaneda; el bólido, la cubierta, la copa, el casco, el volante, el velocímetro, el semáforo de largada y el podio en Villa Riachuelo; el lavarropas, la tele, la tostadora, la licuadora, el ventilador, la heladera, la radio y la plancha en Villa Soldati; el girasol, la rosa, el tulipán, la margarita, la maceta, el cactus, el ramo y la campanilla en Flores; la medalla, la antorcha, el silbato, el guante, la raqueta, el cronómetro, la pesa y la pileta en Floresta; la guitarra, la batería, la trompeta, el micrófono, el casete, las corcheas, el rockero y el xilofón en Vélez Sarsfield; el antifaz, el rayo, el puño, la capa, la cabina, el ¡PAF!, la guarida y el superperro en Villa Luro. Las esquinas se van turnando.
     - Se ven en los niveles, en el menú y en la postal de cada barrio. Reemplazan a las
       pixeladas, que tenían puertas de la mitad del pibe.
     - Una casa no se repite hasta que pasan otras once. Los niveles no cambiaron.
     - **Para comparar con las de antes:** `?level=san-telmo-1&casas=pixel`.
     - Ver "Las casas" en `art/README.md`.
   - ✅ **Cielo y ciudad lejana de plastilina** (24 de diciembre de 2026), también por programa
     (`npm run cielo`): los cuatro cielos, nubes que pasan, el sol al atardecer, la luna y
     estrellas que titilan de noche, y la ciudad de fondo con ventanas prendidas. Ver "El cielo"
     en `art/README.md`.
   - ✅ **Objetos simples de plastilina** (24 de diciembre de 2026), también por programa
     (`npm run objetos`): los de la tienda, la moneda, las zapatillas del marcador, la basura de
     la misión, bolsas, parada, kiosco, carteles de esquina, semáforos y los autos, el taxi y el
     colectivo de las calles que cruzan. Ver "Los objetos simples" en `art/README.md`.
   - ✅ **La gente del barrio y los perros de plastilina** (25 de diciembre de 2026), también por
     programa (`npm run gente`): 288 vecinos y 4 perros, con esqueleto. Seis sólo andan
     por La Boca: hincha, pintor, tanguera, tanguero, pescador y turista con mapa. Y seis, por
     Palermo: corredora, barbudo con café, diseñadora con bolsas, la de yoga, el de las plantas y
     la del perrito a upa. Y seis, por Villa Lugano: mecánica, chipera, acordeonista, futbolera,
     albañil y la abuela aviadora. Y siete, por Belgrano: cocinero, la de la sombrilla, el nene del dragón, la de
     taichí, estudiante, ajedrecista y florista. Y siete, por San Nicolás: acomodador, pizzera, abogada, mago,
     bailarina, librera y la estatua viviente. Y siete, por Recoleta: la señora del sombrero, botones, artesana,
     titiritero, coleccionista, modista y el de los copos de azúcar. Y seis, por Mataderos: gaucho, paisana, bombisto, asador, empanadera
     y talabartero. Y seis, por Puerto Madero: capitán, marinera, gruista, remadora, la de los binoculares y el nene del barquito. Y seis, por Retiro: guarda, maquinista, viajera, mochilero, diariero y cafetera. Y seis, por Balvanera: telera, rockera, globero, changarín, fileteador y calesitera. Y seis, por San Cristóbal: milonguera, bandoneonista, sodero, soldadora, bombera y pastero. Y seis, por Constitución: cumbiera, el del güiro, tortillera, veraneante, colectivera y heladero. Y seis, por Barracas: galletitera, mosaiquista, mama vieja, escobero, arquera y el de la oveja. Y seis, por Parque Patricios: aeronauta, inventora, boxeadora, maestro, milonguero y patinadora. Y seis, por Nueva Pompeya: farolera, lechero, jilguera, marionetista, plomera y caramelero. Y seis, por Boedo: murguero, escritora, escultora, locutor, fotógrafo y billarista. Y seis, por Parque Chacabuco: jardinera, nadador, tenista, golfista, guardaparque y picniquera. Y seis, por Caballito: tranviaria, filatelista, frutera, relojera, violinista y gatero. Y seis, por Almagro: paletera, tambera, trapecista, trompista, almohadonera y actor. Y seis, por Villa Crespo: mecánica, camperera, pianista, pepinera, yoyoísta y gruera. Y seis, por Colegiales: pulguera, camarógrafo, directora, patero, mamushkera y sillero. Y seis, por Núñez: la del imán, el de la tabla, guitarrista, nadadora, maratonista y baterista. Y seis, por Saavedra: la de las pelotas, árbitro, malabarista, basquetbolista, chupetinero y el de la radio. Y seis, por Coghlan: la del flipper, podador, cartero, flautista, apicultora y la del té. Y seis, por Villa Urquiza: la de los cucuruchos, bailarín, velera, la de la gallina, el de las pantuflas y la del rompecabezas. Y seis, por Villa Pueyrredón: la campeona de metegol, el de la siesta, la tejedora, el del mate, el plumerero y la panchera. Y seis, por Agronomía: la arriera, el agrónomo, el tractorista, la de la zanahoria, el huevero y el de la sandía. Y seis, por Parque Chas: el perdido con su mapa, la exploradora, la del aro, el rosquillero, la de la valija y la de la barredora. Y seis, por Villa Ortúzar: el pirata del garfio, la del loro, la del cofre, el del catalejo, el grumete y la que busca tesoros. Y seis, por Chacarita: la caballera, el rey del mate, la bufona, el trovador, el escudero y la princesa del sapo. Y seis, por La Paternal: la bruja, el nene fantasma, el vampiro del jugo de tomate, la momia, la adivina y el lobito. Y seis, por Villa General Mitre: la astronauta, el marciano de la maceta, la astrónoma, el nene robot, la del sombrero de Saturno y el antenista. Y seis, por Villa Santa Rita: la cumpleañera, la tortera, la payasa, el piñatero, el cornetero y el regalero. Y seis, por Villa del Parque: la bichóloga de la lupa, el nene de la red, la nena vaquita, el señor abejorro, la de la hoja gigante y el del frasco de luciérnagas. Y seis, por Villa Devoto: la nena de la pala, el nene de la bola de nieve, la del pingüino, el esquiador, el del bufandón y la del trineo. Y seis, por Monte Castro: el cavernícola, la nena del hueso, la paleontóloga, el nene disfrazado de dinosaurio, la señora del huevo y el inventor de la rueda. Y seis, por Villa Real: la pintora de cielos, el señor de la nube, la nena del caleidoscopio, el nene del bigote, la señora del pez volador y el espejero. Y seis, por Liniers: la ferretera, el albañil del balde, la electricista, la carpintera, el nene del casco y la nena de la cinta métrica. Y seis, por Parque Avellaneda: la tacera, el vendedor de copos, el forzudo, la boletera, la nena del molinillo y el nene del peluche. Y seis, por Villa Riachuelo: la dueña de la pista, el banderillero, la automovilista, la de las cubiertas, el cronometrista y el nene del karting de cartón. Y seis, por Villa Soldati: la que arregla todo, el de la aspiradora, el del parlante, la nena disfrazada de robot, el nene de la linterna y la abuela de la radio. Y seis, por Flores: la del vivero, el enamorado del ramo, la nena disfrazada de flor, el nene de la regadera, la abuela de las rosas y la perfumista. Y seis, por Floresta: la entrenadora, la abuela clavadista, la pesista, el esgrimista, el nene de la medalla y la judoca de la copa. Y seis, por Vélez Sarsfield: la cantante, el bajista, el trompetista, la maraquera, la nena de los platillos y el nene de la pandereta. Y seis, por Villa Luro: la supervecina, el Capitán Rayo, el Doctor Puaj, la nena del antifaz, el nene de la capa y la cronista.
     - Barren, saludan, riegan, caminan sin patinar y, si los chocás, se quejan con cara de enojo.
       Toby y los perros de los paseadores mueven la cola cuando están quietos.
     - Los adultos miden 1,7 m al lado del pibe, que mide 1,35.
     - Los distraídos siempre llevan el celular en la mano: se los reconoce de lejos.
     - La misma cara no se repite en una pantalla, ni en el centro con la vereda llena.
     - Los árboles eligen un dibujo que deje ver al vecino de la misión y a la que riega.
     - Ocupan el mismo lugar que antes: los niveles y los récords no cambiaron.
     - Ver "La gente del barrio y los perros" en `art/README.md`.
   - ✅ **Los personajes que faltaban, de plastilina** (25 de diciembre de 2026), también por
     programa (`npm run personajes`).
     - **La Corredora**, con la que ya están los cuatro del comienzo, y los cuatro que se destraban:
       **el Portero, la Vieja de la Manguera, el Paseador y el Policía**. Del Vecino Desconfiado,
       que todavía no se juega, el retrato.
     - Tienen todas las poses del pibe: caminan, corren sin patinar, saltan, usan su poder, se
       embarran las zapatillas, miran la suela, se marean y festejan.
     - Los adultos miden 1,7 m también cuando se juegan. Ocupan el mismo lugar en la vereda: los
       choques, los niveles y los récords no cambiaron.
     - El juego baja sólo el personaje elegido, y las hojas del pibe y las nenas pasaron a pesar la
       quinta parte: abrir el juego quedó mucho más liviano.
     - **Para probar:** `?level=versalles-1&personaje=runner` (o `portero`, `vieja`, `paseador`,
       `policia`), en desarrollo o con `?debug`.
     - Ver "Personajes" en `art/README.md`.
   - ✅ **Íconos, botones táctiles y efectos de plastilina** (25 de diciembre de 2026), también por
     programa (`npm run objetos`): estrellas, candados, medallas, un ícono para cada poder, la
     bandera de la llegada, la palanca y el botón de saltar, el «¡PLAF!», las moscas, el olor, el
     polvo, el papel picado y los charcos.
     - El agua de la vecina que riega cae en abanico y moja la misma franja que antes.
     - En el menú caminan las mismas palomas de plastilina que en los niveles.
     - Ver "Los objetos simples" en `art/README.md`.
   - ✅ **Mapa de la ciudad de plastilina** (25 de diciembre de 2026), también por programa
     (`npm run mapa`): era lo último que quedaba en pixel art.
     - Cada barrio es una pieza con sus límites reales. Los bloqueados se ven apagados y el elegido
       se levanta con un borde amarillo.
     - Los colores van rotando en el orden de la campaña y dos barrios vecinos nunca llevan el
       mismo (antes iban por comuna).
     - En el zoom más alejado entra la ciudad entera; el pellizco y la rueda acercan de a poco.
     - El barrio recién destrabado se ve con candado hasta que el camino llega y se abre.
     - Ver "El mapa de la ciudad" en `art/README.md`.
   - ✅ **Tránsito y objetos de la vereda** (30 de noviembre de 2026):
     - **No hay más autos estacionados.** La calle tiene dos carriles con sentidos opuestos
       y autos de plastilina que circulan.
       - Son 35 modelos: taxis, combis, camionetas, familias y autos con un solo conductor.
       - Los ocupantes de 6 de ellos se animan: charlan, saludan, sacan el puño, cantan.
       - Las ruedas giran según lo que avanza el auto.
       - Frenan en los semáforos de las esquinas y no bloquean el cruce.
       - Hay ratos tranquilos y ratos con varios autos.
       - Van más rápido que el pibe corriendo (de 179 a 265 unidades por segundo): ninguno
         queda a la par suyo (ajustado el 1 de diciembre, después de probarlo).
     - **Acontecimientos especiales**, sorteados una vez por nivel y sin repetirse al
       reiniciar: el Mach 5 (5 %), el DeLorean (5 %), el jeep perseguido por el
       tiranosaurio (6 %) y la Kombi de la familia viajera (20 %).
       - El Mach 5 cruza la pantalla en algo más de un segundo (antes no se distinguía qué era).
       - El DeLorean aparece andando: toda la aparición queda en la pantalla aunque el pibe camine.
       - Cuando le toca a uno, su carril se vacía antes (dejan de entrar autos): si no, en los
         barrios con mucho tránsito casi nunca quedaba libre.
     - **Árboles, faroles, tachos y soretes de plastilina**, en los mismos lugares y con las
       mismas colisiones. Los niveles no cambiaron: los récords siguen valiendo.
     - **Para probar:** `?transito=prueba` deja un auto por carril y `?evento=mach5`
       (`delorean`, `kombi` o `jurassic`) fuerza uno, en desarrollo o con `?debug`.
     - **Falta:**
       - las ruedas aparte en los dibujos;
       - árboles con más resolución y de otoño e invierno.
       - Ver "Objetos de la vereda de plastilina" y "Vehículos" en `art/README.md`.
   - ✅ **Animales del barrio** (1 de diciembre de 2026):
     - **8 gatos, 3 perros, palomas, gorriones, ratas y lagartijas** de plastilina, con
       comportamientos propios: pasean, duermen, miran, juegan, se espantan, vuelan y aterrizan,
       se asoman de sus escondites, trepan por las paredes. Reaccionan al pibe (no todos igual)
       y entre ellos: un ladrido hace volar a las palomas, un perro que corre espanta a los gatos,
       el gatito salta sobre los pájaros.
     - **El perro que persigue:** algunos niveles tienen un perro grande que ve venir al pibe, le
       ladra y sale corriendo detrás. Se escapa corriendo, con el poder del personaje, saltándolo
       o cruzando la calle; el perro se cansa a los pocos segundos. Si lo alcanza, resta puntos y
       frena, como llevarse puesto a alguien (no quita vidas).
     - **Cuántos y cuáles, por barrio** (`ANIMAL_MIX` en `src/data/animals.ts`): Versalles, con
       muchos gatos y perros; el centro, más palomas y ratas; de noche, más ratas y sin gorriones.
     - Usan su propio sorteo: **los niveles no cambiaron** (los récords siguen valiendo, sin
       migración de reglas). Las palomas del nivel quedan en sus lugares, ahora en plastilina.
     - **Para probar:** `?prueba=animales` (todas las animaciones) y `?animal=gato` (`perro`,
       `paloma`, `gorrion`, `rata`, `lagartija`, una variante, `perseguidor` o `todos`), en
       desarrollo o con `?debug`.
     - **Falta:** la misión del gato en el árbol ("Michi en apuros", con su dibujo) y las
       animaciones que no vinieron. Ver "Animales" en `art/README.md`.
     - Los gatos quedaron un 25 % más grandes que de verdad (2 de diciembre: se veían chicos).
   - ✅ **Árboles animados** (2 de diciembre de 2026):
     - Los árboles de la vereda se mecen con la brisa: cada nivel tiene 3 dibujos con brisa
       (los mismos cada vez que se juega) y los demás siguen quietos.
     - Además, **árboles con evento**: un pájaro o un gato que aparecen cuando el árbol entra en
       la pantalla.
     - Son sólo dibujo: no cambian el nivel ni las reglas, y no tapan soretes, monedas ni la
       misión.
     - **3 de diciembre: frutales y árboles con animales.** Diez árboles nuevos (un naranjo, un
       limonero, un frutal y siete con flores) reemplazaron al de viento y a los dos con evento.
       Ahora cada nivel tiene 3 dibujos con evento que se turnan, uno cada 1200 a 2000 unidades:
       asoma un pájaro, trepa un gato o se posa una paloma cuando el árbol entra en la pantalla,
       y se repite si el pibe se queda cerca.
     - **Para probar:** `?prueba=arboles` y `?arbol=todos|<id>|no`, en desarrollo o con `?debug`.
     - **Falta:** la lámina del naranjo sin cortar (vino partida y se reparó), los tres árboles
       grandes con la copa entera (vienen cortados) y las versiones de otoño e invierno. Ver
       "Árboles animados" en `art/README.md`.
   - ✅ **La Nena del Barrio y la Nena del Monopatín** (3 de diciembre de 2026): ya son de
     plastilina, como el pibe, en todo el juego (partida, portada, selección de personaje, barra
     de progreso y avatar).
     - La del monopatín va siempre arriba del monopatín: se desliza, se da impulso con un pie,
       salta con él y hace un caballito mientras dura el turbo. Lo que se le embarra son las
       ruedas.
     - **Zapatillas sucias:** el conversor ahora las ubica por color y el barro es de
       plastilina (antes eran cuadraditos). De paso se arregló al pibe: con dos soretes pisados,
       la segunda mancha le caía en la remera.
     - **Para probar:** `?level=versalles-1&personaje=skater` (o `piba`), en desarrollo o con
       `?debug`.
     - **Falta:** una pose de pie y tranquila para la Nena del Barrio (hoy espera en guardia) y otra
       para su doble salto. Ver "Personajes" en `art/README.md`.
8. ✅ **La música de cada barrio** (4 de diciembre de 2026): el tema del juego, la "Milonga del
   Sorete", suena en cada barrio en un género de la música argentina.
   - **13 géneros:** milonga (la original), tango, vals criollo, candombe, murga, chacarera,
     carnavalito, chamamé, cuarteto, cumbia, rock nacional, cachengue y tango electrónico. La
     melodía y los acordes son siempre los mismos; cambia el arreglo: el compás, el tempo, los
     instrumentos y lo que hacen el bajo, los acordes y la percusión.
   - **Los tres barrios que se juegan:** San Telmo, tango; Monserrat, candombe (era el "barrio
     del Tambor"); Versalles, la milonga original.
   - **Los otros 45 ya tienen el suyo** (`src/data/barrioMusic.ts`), con el motivo anotado
     donde lo hay: La Boca, murga; Balvanera, rock (La Perla del Once); Constitución, cumbia;
     Retiro, cuarteto (de ahí sale el tren a Córdoba); Chacarita, chamamé (de Lacroze salían
     los trenes al Litoral); Mataderos, chacarera (la Feria); Liniers, carnavalito; Palermo,
     cachengue; Puerto Madero, tango electrónico... Cambiar el de un barrio es cambiar un
     renglón. Cuando un género se repite, cada barrio lo toca en otro tono o a otro tempo, y dos
     barrios seguidos en la campaña nunca comparten género.
   - El menú y el mapa siguen con el "Tanguito de la Vereda", y los dos temas originales
     suenan igual que antes.
   - Es sólo sonido: no cambia los niveles ni las reglas.
   - **Para probar:** `?prueba=musica` (todos los géneros y la versión de cada barrio) y, en
     un nivel, `?musica=tango` o `?musica=villa-crespo`, en desarrollo o con `?debug`.
   - **Falta:** escucharlos con calma y ajustar lo que no convenza (están armados con las
     reglas de cada género y medidos para que suenen igual de fuerte que la original, pero
     el oído es la prueba que vale), y decidir si el menú y el mapa cambian de música según el
     barrio elegido.
9. **Lanzamiento público:** cuando el primer barrio esté entero en plastilina con los 4
   personajes iniciales.
   - ✅ **El arte ya está** (25 de diciembre de 2026): los tres barrios que se juegan, los menús y
     los personajes son enteros de plastilina.
   - ✅ **Abre tres veces más rápido** (25 de diciembre de 2026): baja primero sólo lo que se ve en
     el menú y el resto mientras se lo mira. Ver "Qué se baja y cuándo" en `README.md`. Si hiciera
     falta más, lo que queda es acercar los archivos a quien juega, con una red de distribución
     (CDN): el servidor está a 0,27 segundos de ida y vuelta.
   - **Falta:** el modo online (punto 6) y la revisión legal.

## Decidido: el juego en la hora y la estación de la vida real

Aprobado el 22 de noviembre de 2026: cada nivel se juega en **8 versiones** (de día y de noche, en las 4 estaciones), cada
personaje se viste según la estación y, si se quiere, el juego toma **la hora y la estación
reales** de quien juega.

- ✅ **Prototipo de la luz por hora:** un filtro de color sobre la escena sigue al sol de Buenos
  Aires (amanecer rosado, mañana, mediodía, tarde dorada, atardecer naranja y noche). El sol
  cambia con la estación: en verano se pone pasadas las 20; en invierno, antes de las 18. De
  noche se usa la ambientación de noche (ventanas prendidas y faroles). Se prueba con
  `?hora=19:30` o `?hora=real` (código: `src/graphics/daylight.ts`).
- **Mismo recorrido, mismos soretes en las 8 versiones:** así los récords se pueden
  comparar aunque cada uno juegue a otra hora. La hora y la estación cambian cómo se ve, la
  ropa y algún detalle (las hojas de otoño, las flores de primavera, los charcos de invierno),
  pero no la dificultad. Hoy los montones de hojas de otoño esconden soretes: con esta regla
  pasarían a ser decoración (o quedarían para desafíos especiales).
- **El arte no se multiplica por 8:** las fachadas son las mismas todo el año (más una capa con
  las ventanas prendidas para la noche); lo que cambia por estación son los árboles (verdes,
  otoñales, pelados, con flores) y lo que hay en el piso; el cielo y la luz los pone el filtro.
- **La ropa de cada personaje:** 3 vestuarios (verano, media estación para otoño y primavera, e
  invierno). Cada vestuario son 5 imágenes (caminar, correr, saltar, poder y sorete): 15 por
  personaje (con un vestuario por estación serían 20).
- **Hora real:** se toma la hora de la compu o del celular y la estación del hemisferio sur.
  Viene activada de entrada, con una opción para apagarla y elegir el momento a mano.
- **Para que den ganas de jugar:** logros por completar un nivel en las 4 estaciones o de día y
  de noche.

## La Boca (25 de diciembre de 2026)

- **Va cuarta en la campaña**, después de Versalles, para que se llegue jugando: los barrios que
  la separaban todavía no tienen niveles.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Del Valle Iberlucea
  de Magallanes a Pinzón, de día; Necochea de Pinzón a Pedro de Mendoza, de noche; y Olavarría de
  Del Valle Iberlucea a Ministro Brin, en otoño.
- **Sus vecinos se bajan recién al entrar al barrio** (grupo `people-la-boca` del manifiesto): el
  menú no pesa más.
- **Al publicarla** hay que aplicar la migración nueva de reglas (`…_game_rules.sql`): sin ella,
  el servidor no acepta los puntajes de sus niveles.

## Palermo (25 de diciembre de 2026)

- **Va quinto en la campaña**, después de La Boca, por lo mismo: los barrios que lo separaban
  todavía no tienen niveles.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Honduras de Thames a
  Scalabrini Ortiz, de día; Thames de Niceto Vega a Costa Rica, de noche (sin contar los
  pasajes); y República Árabe Siria de Las Heras a Del Libertador, al lado del Botánico, en otoño.
- **Muchos perros:** los paseadores con sus jaurías van por atrás y hay más perros sueltos que en
  cualquier otro barrio. Falta la mecánica propia: que la jauría deje soretes frescos.
- **Sus vecinos se bajan recién al entrar al barrio** (grupo `people-palermo` del manifiesto).
- **Al publicarlo** hay que aplicar la migración nueva de reglas (`…_game_rules.sql`): sin ella,
  el servidor no acepta los puntajes de sus niveles.

## Villa Lugano (26 de diciembre de 2026)

- **Va sexto en la campaña**, después de Palermo. Con él quedan jugables todos los barrios del lanzamiento.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Murguiondo de Aquino a
  Batlle y Ordóñez, de día; Chilavert de Cafayate a Larraya, de noche; y Soldado de la Frontera de
  Guerrico a Uriburu, entre los monoblocks, en otoño.
- **Ni un árbol y la vereda toda rota:** poca gente, y muchas baldosas flojas y soretes.
- Las casas cuentan el barrio: monoblocks, casas a medio ampliar, talleres (por el Autódromo), chipá,
  salteñas y cumbia; y una casita suiza y aviones, por sus comienzos. Nada copia marcas ni murales.
- **Al publicarlo** hay que aplicar la migración nueva de reglas, como en Palermo.

## Belgrano (26 de diciembre de 2026)

El primer barrio después de los del lanzamiento. Falta que lo vea el dueño del juego.

- **Va séptimo en la campaña**, después de Villa Lugano.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Arribeños de Echeverría a
  Monroe, por el Barrio Chino, de día; Juramento de Vuelta de Obligado a 11 de Septiembre, de noche; y
  11 de Septiembre de José Hernández a Mendoza, al lado de las Barrancas, en otoño.
- Mucha gente, vereda casi sana y bastantes palomas.
- Las casas cuentan el barrio: portal con tejas, faroles, dumplings, fideos, casa de té, bazar y
  pescadería; y casas inglesas, casonas y la glorieta. Los carteles van en castellano, sin letras chinas
  inventadas, y nada copia marcas, murales ni el arco de verdad.
- Suena una milonga, por la de la glorieta.
- Sus especiales son la danza del dragón y la carrera de rulemanes. La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive
  en Parque Patricios.
- **Al publicarlo** hay que aplicar la migración nueva de reglas, como en los anteriores.

## San Nicolás (26 de diciembre de 2026)

El centro. Falta que lo vea el dueño del juego.

- **Va octavo en la campaña**, después de Belgrano.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): San Martín de Bartolomé Mitre a
  Tucumán, por la City, de día; Corrientes de Callao a Talcahuano, la de los teatros, de noche; y Talcahuano
  de Sarmiento a Córdoba, por Tribunales, en otoño.
- Mucha gente, mucho tránsito y muchas palomas.
- Las casas cuentan el barrio: la plaza del Obelisco, el teatro con su marquesina, banco, cúpula, oficinas,
  boca de subte, galería y Tribunales; pizza al corte, libros usados, discos, instrumentos, churros,
  sombreros y disfraces. Menos el Obelisco, todo es inventado: ni marcas, ni salas, ni obras de verdad.
- Suena un tango, el que ya tenía asignado.
- Sus especiales son el mozo y el último subte. La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Recoleta (26 de diciembre de 2026)

El barrio de los palacios y los paseadores de perros. Falta que lo vea el dueño del juego.

- **Va noveno en la campaña**, después de San Nicolás.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Alvear de Ayacucho a Libertad, la de
  los palacios, de día; Quintana de Ayacucho a Libertad, de noche; y Junín de French a Guido, hasta la plaza de la
  feria, en otoño.
- Veredas casi sanas, muchos paseadores y más perros y gatos por cuadra que en casi todos los demás.
- Las casas cuentan el barrio: palacio con mansarda, gran hotel, museo, edificio de mármol, la facultad gótica, el
  gomero con su puntal, la feria de artesanos y la Embajada Canina, con su guardia; bombones, joyas, perfumes, alta
  costura, valijas, galería de arte y spa para perros. Todo es inventado: ni marcas, ni hoteles, ni obras de verdad.
- Suena un vals, el que ya tenía asignado.
- Su especial es la exposición canina. La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Mataderos (27 de diciembre de 2026)

El campo adentro de la ciudad. Falta que lo vea el dueño del juego.

- **Va décimo en la campaña**, después de Recoleta.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Lisandro de la Torre de Rodó a San Pedro,
  por donde se arma la feria, de día; Alberdi de Cafayate a Larrazábal, de noche; y Murguiondo de Alberdi a
  Directorio, en otoño.
- Veredas de barrio, bastante rotas, con gorriones, perros sueltos que corren más que en otros lados y pocos turistas.
- Las casas cuentan el barrio: la recova del mercado viejo con su reloj, la feria criolla, el escenario de la
  chacarera, el corral con tres caballos, el museo criollo, el club, la casa de la parra y el galpón de lanas;
  talabartería, parrilla, empanadas, ponchos, platería, alpargatas y dulces de campo; la pulpería y la peña. Todo es
  inventado: ni marcas, ni escudos, ni monumentos de verdad.
- Suena una chacarera, la que ya tenía asignada.
- Sus especiales son el sapo y la sortija. La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Puerto Madero (27 de diciembre de 2026)

Los diques y el río. Falta que lo vea el dueño del juego.

- **Va undécimo en la campaña**, después de Mataderos.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Juana Manso de Encarnación Ezcurra a
  Marta Lynch, de día; Olga Cossettini de Marta Lynch a Emma de la Barra, de noche; y Pierina Dealessi de Manuela
  Sáenz a Cecilia Grierson, en otoño.
- Las casas cuentan el barrio: los docks de ladrillo, la grúa, el puente que gira, los veleros, el barco museo, la
  torre de vidrio, el hotel y el mirador de la reserva; barcos en botella, sushi, rollers, gimnasio, anteojos, mapas y
  wafles; paredones con ballena, faro y contenedores. Todo es inventado: ni marcas, ni barcos, ni puentes de verdad.
- Suena tango electrónico, el que ya tenía asignado.
- Su especial es la grúa del puerto. La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Retiro (27 de diciembre de 2026)

Los trenes, los micros y la barranca. Falta que lo vea el dueño del juego.

- **Va duodécimo en la campaña**, después de Puerto Madero.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Av. del Libertador de Av. Maipú a
  Cerrito, de día; Reconquista de Av. Córdoba a Av. L. N. Alem, de noche; y Esmeralda de Paraguay a Juncal, en otoño.
- Las casas cuentan el barrio: la estación, el andén con la locomotora, la cabina de señales, la terminal de micros, la
  barranca con el ombú, el rascacielos, el hotel y la galería; trencitos, revistas, alfajores, relojes, paraguas,
  sánguches y mochilas; paredones con tren, valijas y durmientes. Todo es inventado: ni marcas, ni edificios copiados.
- Suena cuarteto, el que ya tenía asignado: de Retiro sale el tren a Córdoba.
- Su especial es la cabina de señales. La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Balvanera (27 de diciembre de 2026)

El Once, el Abasto y el Congreso: telas, rock y fileteado. Falta que lo vea el dueño del juego.

- **Va decimotercero en la campaña**, después de Retiro.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Lavalle de Av. Pueyrredón a Pte. J. E.
  Uriburu, de día; Agüero de Av. Corrientes a Tucumán, de noche; e Hipólito Yrigoyen de Pichincha a Av. Entre Ríos, en otoño.
- Las casas cuentan el barrio: el palacio de la cúpula, el mercado de los arcos, la casa fileteada, el depósito de
  telas, el patio, la sala de ensayo, la calesita y la escuela; telas, botones, cotillón, ovillos, cevichería, pelucas y
  luces; paredones con guitarra, retazos y persianas. Todo es inventado: ni marcas, ni edificios copiados.
- Suena rock, el que ya tenía asignado.
- Su especial es el de los maniquíes. La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## San Cristóbal (27 de diciembre de 2026)

Milongas, talleres y zaguanes. Falta que lo vea el dueño del juego.

- **Va decimocuarto en la campaña**, después de Balvanera.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Humberto Primo de Av. Entre Ríos a
  Pichincha, de día; La Rioja de Av. Independencia a Cochabamba, de noche; y Carlos Calvo de Av. Jujuy a 24 de
  Noviembre, en otoño.
- Las casas cuentan el barrio: el salón de la milonga, la sodería, la tornería, la imprenta, el cuartel de bomberos, el
  cine, la casa con zaguán y la plaza de las hamacas; zapatos de baile, muebles, tintorería, pastas, radios, bandoneones
  y pinturería; paredones con el abrazo, los engranajes y la fábrica. Todo es inventado: ni marcas, ni edificios copiados.
- Suena una milonga, la que ya tenía asignada.
- Su especial es la mudanza de la milonga. La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Constitución (27 de diciembre de 2026)

La estación de los trenes al mar, la cumbia y las tortillas. Falta que lo vea el dueño del juego.

- **Va decimoquinto en la campaña**, después de San Cristóbal.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Brasil de Virrey Cevallos a Lima Oeste, de
  día; Salta de Av. San Juan a Brasil, de noche; y Santiago del Estero de Estados Unidos a Constitución, en otoño.
- Las casas cuentan el barrio: la estación con su arco de vidrio, la bailanta, la pensión, la terminal de colectivos, el
  mercado, el vagón que es un bar, la casa de los mosaicos y el pasaje de las macetas; tortillas, todo para la playa,
  percusión, licuados, pilchas de fiesta, colchones y acuario; paredones con las palmeras y el tren al mar, y el de los
  azulejos. Todo es inventado: ni marcas, ni edificios copiados.
- Suena una cumbia, la que ya tenía asignada. Hay más tránsito y más palomas que en los demás.
- Su especial son las tortillas a la parrilla. La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Barracas (28 de diciembre de 2026)

La fábrica de galletitas, el viaducto y los tambores. Falta que lo vea el dueño del juego.

- **Va decimosexto en la campaña**, después de Constitución.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Montes de Oca de Brandsen a Rocha, de día;
  Av. Iriarte de Vieytes a Jovellanos, de noche; y California de Vélez Sarsfield a Santa María del Buen Aire, en otoño.
- Las casas cuentan el barrio: la fábrica con sus chimeneas, el viaducto con el tren, la iglesia de las dos agujas, la casa
  de los leones, el pasaje pintado, el mercado de flores, la casa del candombe y los talleres; galletitas sueltas, vitrales,
  bulones, trofeos, fiambres, barriletes y bañaderas; paredones con los tambores y la taza, y el de ladrillo del depósito.
  Todo es inventado: ni marcas, ni edificios ni obras copiados.
- Suena un candombe, el que ya tenía asignado. Hay más gorriones que en los demás, por las migas.
- Su especial es la fábrica de galletitas. La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Parque Patricios (28 de diciembre de 2026)

El parque, los globos y la milonga. Falta que lo vea el dueño del juego.

- **Va decimoséptimo en la campaña**, después de Barracas.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Av. Caseros de General Urquiza a Av. Jujuy,
  de día; Cátulo Castillo de Esteban de Luca a Pichincha, de noche; y Los Patos de Luna a J. C. Gómez, en otoño.
- Las casas cuentan el barrio: el taller de los globos aerostáticos, la escuela con torre, el museo de bichos, el hospital de
  juguetes, la fábrica de robots, el gimnasio de box, las casitas con jardín y el salón de la ronda; videojuegos, pochoclos,
  patines, telescopios, la huerta, tortas y juegos de mesa; paredones con los globos y los pasos de baile, y el del parque.
  Todo es inventado: ni marcas, ni clubes, ni edificios ni obras copiados.
- Suena una milonga, la que ya tenía asignada.
- Su especial es la milonga a oscuras. La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Nueva Pompeya (28 de diciembre de 2026)

El puente, los corralones y la lluvia. Falta que lo vea el dueño del juego.

- **Va decimoctavo en la campaña**, después de Parque Patricios.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Av. Sáenz de Av. Perito Moreno a Beazley, de
  día; Av. Centenera de Corrales a Santa Catalina, de noche; y Traful de Romero a Pepirí, en otoño.
- Las casas cuentan el barrio: el puente de las torres, el campanario, el corralón con su carro, la fábrica de lápices, la casa
  en pilotes, el patio del aljibe, el conservatorio y la casa de los pájaros; caramelos, mimbres, pinturas, botas de lluvia,
  quesos, alfombras y títeres; paredones con pájaros y con el farol, y el del corralón. Todo es inventado: ni marcas, ni
  clubes, ni edificios ni obras copiados.
- Es donde más gorriones y palomas hay, y las veredas están un poco más rotas.
- Suena un tango, el que ya tenía asignado.
- Su especial es «Se viene el agua». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Boedo (28 de diciembre de 2026)

Café, libros y murga. Falta que lo vea el dueño del juego.

- **Va decimonoveno en la campaña**, después de Nueva Pompeya.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Av. Boedo de Estados Unidos a Constitución, de
  día; Av. San Juan de Virrey Liniers a Castro, de noche; y Colombres de Tarija a Las Casas, en otoño.
- Las casas cuentan el barrio: el taller de la murga, el radioteatro, la casa del libro, el patio de las esculturas, los
  billares, la biblioteca, la casa de las serpentinas y la fábrica de bombos; máquinas de escribir, lentejuelas, cotillón,
  fotos, marcos, cactus y yuyos; paredones con la murga y con los libros, y el del ensayo; y los cafés de las esquinas. Todo es
  inventado: ni marcas, ni clubes, ni edificios ni obras copiados.
- Suena una murga, la que ya tenía asignada.
- Su especial es «Guerra de espuma». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Parque Chacabuco (28 de diciembre de 2026)

El parque, la autopista y las tardes al sol. Falta que lo vea el dueño del juego.

- **Va vigésimo en la campaña**, después de Boedo.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Av. Asamblea de Riglos a Senillosa, de día;
  Av. Directorio de Puan a Thompson, de noche; y Beauchef de Av. Asamblea a Av. Directorio, en otoño.
- Las casas cuentan el barrio: la canchita abajo de la autopista, el natatorio, la fuente del pato, la casa de la regadera,
  el pasaje en diagonal, el chalet de los mellizos, el palomar y la casa del árbol; semillas, bolitas, paletas, inflables,
  historietas, panqueques y gorras; paredones con el hornero y con el picnic, y el del vivero; y el merendero y el copetín
  en las esquinas. Todo es inventado: ni marcas, ni clubes, ni edificios ni obras copiados.
- Suena un carnavalito, el que ya tenía asignado.
- Su especial es «El minigolf del parque». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Caballito (29 de diciembre de 2026)

El centro de la ciudad, el tranvía viejo y los puestos del parque. Falta que lo vea el dueño del juego.

- **Va vigésimo primero en la campaña**, después de Parque Chacabuco. Es el primero de la Comuna 6.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Av. Rivadavia de Rojas a Ambrosetti, de día;
  Av. Pedro Goyena de Av. José María Moreno a Av. La Plata, de noche; y Emilio Mitre de Av. Rivadavia a Av. Directorio, en otoño.
- Las casas cuentan el barrio: la cochera del tranvía, la casa de vigas, la de la veleta, el mercado, el puente del
  trencito, los puestos del parque, la casa de los gatos y la del torreón; estampillas, monedas, cucúes, mermeladas,
  bufandas, pianos y linternas; paredones con el tranvía y con la calesita, y el de la yedra; y los tostados y el submarino
  en las esquinas. Todo es inventado: ni marcas, ni clubes, ni edificios ni obras copiados.
- Suena rock, el que ya tenía asignado.
- Su especial es «El tranvía del barrio». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Almagro (29 de diciembre de 2026)

El barrio de los tambos, los teatros chicos y el frontón. Falta que lo vea el dueño del juego.

- **Va vigésimo segundo en la campaña**, después de Caballito. Con Boedo, completa la Comuna 5.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Av. Corrientes de Yatay a Av. Medrano, de día;
  Guardia Vieja de Av. Medrano a Sánchez de Bustamante, de noche; y Don Bosco de Treinta y Tres a Boedo, en otoño.
- Las casas cuentan el barrio: el frontón, el tambo con la vaca en la puerta, el teatrito, la escuela de circo y las casas
  del abanico, del damero, de las mariposas y de las ondas; trompos, burbujas, almohadones, tazas, abanicos, imanes y
  turrones; paredones con la vaca que salta la luna y con las paletas, y el del jazmín; y los flanes y la cremona en las
  esquinas. Todo es inventado: ni marcas, ni clubes, ni edificios ni obras copiados.
- Suena una milonga, la que ya tenía asignada.
- Su especial es «El frontón». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Villa Crespo (29 de diciembre de 2026)

Las camperas de cuero, los talleres de Warnes y un piano con un clavel. Falta que lo vea el dueño del juego.

- **Va vigésimo tercero en la campaña**, después de Almagro. Es el primero de la Comuna 15.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Murillo de Thames a Av. Scalabrini Ortiz, de
  día; Av. Corrientes de Av. Juan B. Justo a Malabia, de noche; y Aguirre de Aráoz a Serrano, en otoño.
- Las casas cuentan el barrio: el taller con el auto en el elevador, la casa de la campera gigante, la de los claveles y el
  piano, la de la nube, la de los girasoles, la del cohete, la del elefante y la de las persianas de colores; repuestos,
  camperas, guantes, pepinos, naipes, jarras pingüino y yoyós; paredones con el embotellamiento y con el clavel, y el de la
  glicina; y el strudel y las malteadas en las esquinas. Todo es inventado: ni marcas, ni clubes, ni edificios ni obras
  copiados.
- Suena un tango, el que ya tenía asignado.
- Su especial es «Atasco en Warnes». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Colegiales (29 de diciembre de 2026)

El mercado de pulgas, los estudios de cine y los adoquines. Falta que lo vea el dueño del juego.

- **Va vigésimo cuarto en la campaña**, después de Villa Crespo. Es de la Comuna 13, como Belgrano.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Teodoro García de Av. Álvarez Thomas a
  Zapiola, de día; Conde de Av. Federico Lacroze a Santos Dumont, de noche; y Zapiola de Virrey Loreto a Av. Federico
  Lacroze, en otoño.
- Las casas cuentan el barrio: el mercado de pulgas, el estudio de cine, los silos hechos departamentos, la cámara, la
  tetera, el dinosaurio, el pulpo y la de los cubos; lámparas, sillas, tocadiscos, patitos, mamushkas, globos terráqueos y
  lupas; paredones con la cinta de película y con la pulga, y el de las flores; y los budines y la limonada en las
  esquinas. Todo es inventado: ni marcas, ni edificios ni obras copiados.
- Suena un vals, el que ya tenía asignado.
- Su especial es «El mercado de pulgas». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Núñez (29 de diciembre de 2026)

El río, los recitales y los clubes. Falta que lo vea el dueño del juego.

- **Va vigésimo quinto en la campaña**, después de Colegiales. Es de la Comuna 13, como Belgrano.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Manuela Pedraza de Arcos a Arribeños, de
  día; Cuba de Crisólogo Larralde a Guayra, de noche; y 3 de Febrero de Pico a Ruiz Huidobro, en otoño.
- Las casas cuentan el barrio: el club de remo, el parlante gigante, el sumergible, la pecera, el cangrejo, la ola, el
  robot y el caracol; tablas, antiparras, baterías, salvavidas, ojotas, micrófonos y veleritos; paredones con la nadadora
  y los peces, y el de los juncos; y las rabas y las sandías en las esquinas. Todo es inventado: ni marcas, ni clubes ni
  edificios copiados.
- Suena un rock, el que ya tenía asignado.
- Su especial es «La pesca con imán». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Saavedra (29 de diciembre de 2026)

El parque grande y sus inventos. Falta que lo vea el dueño del juego.

- **Va vigésimo sexto en la campaña**, después de Núñez. Es de la Comuna 12.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): García del Río de Tronador a Roque Pérez,
  de día; Plaza de Ramallo a Paroissien, de noche; y Superí de Vedia a Correa, en otoño.
- Las casas cuentan el barrio: el tronco, el topo, el hongo, la zapatilla, el búho, el cucú, la de la pelota en el techo
  y el polideportivo; pelotas, medias, molinetes, silbatos, chupetines, raquetas y hamacas; paredones con los topos y la
  hinchada, y el de la glorieta; y los pastelitos y la naranjada en las esquinas. Todo es inventado: ni marcas, ni clubes
  ni edificios copiados.
- Suena una murga, la que ya tenía asignada.
- Su especial es «El árbol de las pelotas». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Coghlan (29 de diciembre de 2026)

La estación a la inglesa, los jardines y la hora del té. Falta que lo vea el dueño del juego.

- **Va vigésimo séptimo en la campaña**, después de Saavedra. Es de la Comuna 12.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Pedro Ignacio Rivera de Tronador a Roque
  Pérez, de día; Washington de Manuela Pedraza a Manuel Ugarte, de noche; y Estomba de Núñez a Quesada, en otoño.
- Las casas cuentan el barrio: la estación, la locomotora, la jirafa podada en el cerco, la galera, el invernadero, el
  erizo, el piano y la tortuga; scones, postales, regaderas, flautas, enanitos, bonsáis y campanas; paredones con los
  zorros y los vagones, y el del rosal; y el crumble y el té helado en las esquinas. Todo es inventado: ni marcas ni
  edificios copiados.
- Suena un vals, el que ya tenía asignado.
- Su especial es «El flipper de la estación». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Villa Urquiza (30 de diciembre de 2026)

Heladerías, pistas de baile y veredas anchas. Falta que lo vea el dueño del juego.

- **Va vigésimo octavo en la campaña**, después de Coghlan. Es de la Comuna 12.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Bauness de Pedro Ignacio Rivera a Av. Olazábal,
  de día; Av. Olazábal de Andonaegui a Pacheco, de noche; y Díaz Colodrero de Iberá a Pedro Ignacio Rivera, en otoño.
- Las casas tienen forma de cualquier cosa: el cucurucho, el perro salchicha, el zapallo, la gallina, el bandoneón, el
  barquito de papel, la de ajedrez y el club de la pista; cucuruchos, rompecabezas, pantuflas, velas, jabones, moños y
  dominó; paredones con el helado larguísimo y con los zapatos que bailan, y el de la santa rita; y el granizado y los
  barquillos en las esquinas. Todo es inventado: ni marcas, ni clubes ni edificios copiados.
- Suena una milonga, la que ya tenía asignada.
- Su especial es «La torre de helado». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Villa Pueyrredón (30 de diciembre de 2026)

Siesta, lanas y mate. Falta que lo vea el dueño del juego.

- **Va vigésimo noveno en la campaña**, después de Villa Urquiza. Es de la Comuna 12.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Griveo de Nazca a Zamudio, de día;
  Av. General Mosconi de Condarco a Gavilán, de noche; y Argerich de Pareja a Av. General Mosconi, en otoño.
- Las casas: el ovillo con sus agujas, la oveja dormida, la cama de parches, la luna con gorro de dormir, la máquina de
  coser, el pulóver gigante, el mate con su pava y el club del metegol; metegoles, pijamas, mates, hilos, despertadores,
  panchos y plumeros; paredones con la siesta de la cuadra y con las ovejas que saltan, y el de la madreselva; y el mate
  cocido y los bizcochitos en las esquinas. Todo es inventado: ni marcas, ni clubes ni edificios copiados.
- Suena un cuarteto, el que ya tenía asignado.
- Su especial es «El metegol del club». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Agronomía (30 de diciembre de 2026)

El campo adentro de la ciudad. Falta que lo vea el dueño del juego.

- **Va trigésimo en la campaña**, después de Villa Pueyrredón. Es de la Comuna 15.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Julio Cortázar de Tinogasta a Zamudio, de
  día; Av. Beiró de Nazca a Caracas, de noche; y Asunción de Cuenca a Condarco, en otoño.
- Las casas: la colmena, el tractor, el galpón con sus silos, el choclo, la bota de goma, la frutilla, el espantapájaros
  y el tambo de la facultad; huevos, mieles, plantines, sombreros de paja, dulce de leche, veletas y lombrices;
  paredones con el tractor en el surco y con la cosecha, y el de las campanillas; y las tortas fritas y la chocolatada
  en las esquinas. Todo es inventado: ni marcas, ni facultades ni edificios copiados.
- Suena una chacarera, la que ya tenía asignada.
- Su especial es «El arreo de la facultad». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Parque Chas (31 de diciembre de 2026)

El barrio donde las calles dan la vuelta y todos se pierden. Falta que lo vea el dueño del juego.

- **Va trigésimo primero en la campaña**, después de Agronomía. Es de la Comuna 15.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Gándara de Bauness a Cádiz, de día; Av.
  Triunvirato de La Pampa a La Haya, de noche; y Hamburgo de Barzana a Dublín, en otoño.
- Las casas: la brújula, el mundo, el molino, la rosquilla, la valija, el platillo volador, la torre torcida y el
  laberinto de ligustro; rosquillas, souvenirs, banderines, zuecos, binoculares, aros y planos; paredones con las
  ciudades y con el caracol, y el de la lavanda; y las medialunas y el capuchino en las esquinas. Todo es inventado.
- Suena un vals, que también da vueltas: el que ya tenía asignado.
- Su especial es «La barredora redonda». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Villa Ortúzar (31 de diciembre de 2026)

El barrio de los piratas sin mar. Falta que lo vea el dueño del juego.

- **Va trigésimo segundo en la campaña**, después de Parque Chas. Es de la Comuna 15.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Charlone de 14 de Julio a Holmberg, de día;
  Av. Álvarez Thomas de Av. Elcano a Plaza, de noche; y Heredia de Av. Álvarez Thomas a Guevara, en otoño.
- Las casas: el galeón, el cofre, el loro, la isla desierta, el tiburón, el barco en la botella, el cañón y el timón;
  mapas, parches, catalejos, garfios, tricornios, anclas y sogas; paredones con el kraken y con la batalla de almohadas, y
  el del ceibo; y los cocos y los cornalitos en las esquinas. Todo es inventado.
- Suena un tango: el que ya tenía asignado.
- Su especial es «El tesoro del baldío». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Chacarita (31 de diciembre de 2026)

El reino más chico del mundo. Falta que lo vea el dueño del juego.

- **Va trigésimo tercero en la campaña**, después de Villa Ortúzar. Es de la Comuna 15.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Av. Federico Lacroze de Av. Corrientes a
  Av. Córdoba, de día; Av. Jorge Newbery de Girardot a Guzmán, de noche; y Av. Dorrego de Av. Corrientes a Charlone, en otoño.
- Las casas: el castillo, la dragona, el yelmo, la corona, el unicornio, el príncipe sapo, el escudo y la catapulta;
  coronas, escudos, yelmos, capas, espadas de madera, estandartes y pergaminos; paredones con la justa en perro salchicha y
  con la dragona de las pompas, y el de los malvones; y el banquete y los cubanitos en las esquinas. Todo es inventado.
- Suena un chamamé: el que ya tenía asignado.
- Su especial es «La defensa del castillo». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## La Paternal (31 de diciembre de 2026)

El barrio embrujado, pero simpático. Falta que lo vea el dueño del juego.

- **Va trigésimo cuarto en la campaña**, después de Chacarita. Es de la Comuna 15.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Av. San Martín de Lascano a Álvarez Jonte,
  de día; Espinosa de Biarritz a Av. Trelles, de noche; y Maturín de Añasco a Nicasio Oroño, en otoño.
- Las casas: la bruja, el caldero, el fantasma, el murciélago, la mansión torcida, la araña, la momia y la bola de cristal;
  escobas, calderos, pócimas, amuletos, varitas, hechizos y colmillos de goma; paredones con el vuelo nocturno y con la foto
  de la escuela de monstruos, y el de las violetas; y las gelatinas y las sopas en las esquinas. Todo es inventado.
- Es el barrio con más gatos. Suena un rock: el que ya tenía asignado.
- Su especial es «La pócima de la bruja». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Villa General Mitre (31 de diciembre de 2026)

El barrio espacial. Falta que lo vea el dueño del juego.

- **Va trigésimo quinto en la campaña**, después de La Paternal. Es de la Comuna 11.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Camarones de Bolivia a Boyacá, de día;
  Luis Viale de Gral. Artigas a Andrés Lamas, de noche; y Terrero de Juan A. García a Av. Juan B. Justo, en otoño.
- Las casas: el marciano, Saturno, el astronauta, el satélite, el observatorio, el sol, el cometa y el módulo lunar;
  meteoritos, antenas, cascos, estrellas, marcianitos, cohetitos y planetas; paredones con los planetas y con la caminata
  en la Luna, y el de las retamas; y los crepes y los tacos en las esquinas. Todo es inventado.
- Suena una milonga: la que ya tenía asignada.
- Su especial es «El alunizaje». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Villa Santa Rita (31 de diciembre de 2026)

El barrio de los cumpleaños: «Santa Rita, Santa Rita, lo que se da no se quita». Falta que lo vea el dueño del juego.

- **Va trigésimo sexto en la campaña**, después de Villa General Mitre. Es de la Comuna 11.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Cuenca de El Domador a Camarones, de día;
  San Blas de Emilio Lamarca a Calingasta, de noche; y Gral. César Díaz de Joaquín V. González a Campana, en otoño.
- Las casas: la torta, el regalo, la piñata, el bonete, el perrito de globo, el oso, el muffin y la caja sorpresa;
  bonetes, piñatas, velitas, cornetas, guirnaldas, sorpresitas y confites; paredones con el feliz cumpleaños y con
  animales de globo, y el de las buganvillas (la santa rita); y las pizzetas y los postres en las esquinas. Todo es
  inventado.
- Suena un candombe: el que ya tenía asignado.
- Su especial es «Los colados del cumple». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Villa del Parque (31 de diciembre de 2026)

El barrio de los bichos. Falta que lo vea el dueño del juego.

- **Va trigésimo séptimo en la campaña**, después de Villa Santa Rita. Es de la Comuna 11.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Nogoyá de Concordia a Helguera, de día;
  Pedro Lozano de San Nicolás a Campana, de noche; y Santo Tomé de Llavallol a Av. Nazca, en otoño.
- Las casas: la vaquita de San Antonio, la oruga, el abejorro, el bicho bolita, el hormiguero, la luciérnaga (de noche se
  le prende la panza), el grillo y el escarabajo; frascos, redes, botas para el ciempiés, lunares, migas, farolitos y
  capullos; paredones con el concierto de los grillos y con la carrera de caracoles, y el de las verbenas; y el néctar y
  los hojaldres en las esquinas. Todo es inventado.
- Suena un chamamé: el que ya tenía asignado.
- Su especial es «El escarabajo pelotero». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Villa Devoto (31 de diciembre de 2026)

El barrio donde nevó una vez y nunca se derritió. Falta que lo vea el dueño del juego.

- **Va trigésimo octavo en la campaña**, después de Villa del Parque. Es de la Comuna 11.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Nueva York de Sanabria a Joaquín V.
  González, de día; Habana de Marcos Paz a Mercedes, de noche; y José Cubas de Allende a Av. Lincoln, en otoño.
- Las casas: el iglú, el pingüino, el muñeco de nieve, el oso polar, la morsa, la bola de cristal, el gorro de lana y el
  patín, todas con nieve en la cornisa; trineos, esquíes, mitones, cubitos, orejeras, estufas y palas; paredones con el
  clásico de hockey de los pingüinos y con la aurora boreal, y el nevado; y el cacao y la fondue en las esquinas. Todo es
  inventado.
- La nieve está en las casas: la vereda, los árboles y el cielo son los de siempre en cada época del año.
- Suena un vals: el que ya tenía asignado.
- Su especial es «El pingüino escapista». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Monte Castro (31 de diciembre de 2026)

El barrio más antiguo de todos: el de la prehistoria. Falta que lo vea el dueño del juego.

- **Va trigésimo noveno en la campaña**, después de Villa Devoto. Es de la Comuna 10.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Lascano de Eduardo Wilde a Bahía Blanca, de
  día; Miranda de Bermúdez a Bernaldes, de noche; y Arregui de Irigoyen a Av. Lope de Vega, en otoño.
- Las casas: el brontosaurio, el triceratops, el estegosaurio, el pterodáctilo, el mamut, el cascarón, el volcán y la
  cueva; huesos, garrotes, ruedas, fósiles, piedras, taparrabos y dinosaurios de juguete en los negocios; paredones con
  pinturas rupestres y con una estampida, y el de los helechos; y los volcanes y las costillas en las esquinas. Todo es
  inventado.
- Suena un cuarteto: el que ya tenía asignado.
- Su especial es «Los pichones saltarines». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Villa Real (31 de diciembre de 2026)

El barrio que parece mentira. Falta que lo vea el dueño del juego.

- **Va cuadragésimo en la campaña**, después de Monte Castro. Es de la Comuna 10.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Nogoyá de Roma a Víctor Hugo, de día;
  Tinogasta de Bruselas a Moliere, de noche; y José Pedro Varela de Cortina a Virgilio, en otoño.
- Las casas: la que está patas para arriba, el cuadro, el ojo, la mano, la manzana, las escaleras que no llegan a ningún
  lado, el bigote y el paraguas; espejos, bigotes, narices, manzanas, llaves, galeras y nubes en frasco en los negocios;
  paredones con una ilusión óptica y con una puerta en el cielo, y el de los azahares; y los omelettes y las gaseosas en
  las esquinas. Todo es inventado: no copia ningún cuadro.
- Suena una milonga: la que ya tenía asignada.
- Su especial es «El rayo rebotador». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Liniers (31 de diciembre de 2026)

El barrio de las herramientas. Falta que lo vea el dueño del juego.

- **Va cuadragésimo primero en la campaña**, después de Villa Real. Es de la Comuna 9.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Ibarrola de Carhué a Lisandro de la Torre,
  de día; Ventura Bosch de Montiel a El Rastreador, de noche; y Caaguazú de Cosquín a Cafayate, en otoño.
- Las casas: el martillo, la tenaza, el destornillador, el taladro, la lata de pintura, la carretilla, el casco y la cinta
  métrica; clavos, tornillos, martillos, pinceles, candados, resortes y overoles en los negocios; paredones con una
  orquesta de herramientas y con hormigas albañiles, y el de las dalias; y las salteñas y los sánguches en las esquinas.
  Todo es inventado: ni marcas ni modelos.
- Suena un carnavalito: el que ya tenía asignado.
- Su especial es «El cajón de la ferretera». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Parque Avellaneda (31 de diciembre de 2026)

El barrio del parque de diversiones. Falta que lo vea el dueño del juego.

- **Va cuadragésimo segundo en la campaña**, después de Liniers. Es de la Comuna 9.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Laguna de Tandil a Laferrere, de día;
  Martínez Castro de Alberdi a Remedios, de noche; y Primera Junta de Moreto a Bruix, en otoño.
- Las casas: la vuelta al mundo, la montaña rusa, el autito chocador, la taza giratoria, el tobogán, el caballito de
  calesita, el pochoclo y el algodón de azúcar; peluches, molinillos, fichas, boletos, matracas, premios y sonajeros en los
  negocios; paredones con los bichos en la montaña rusa y con fuegos artificiales silenciosos, y el de las hortensias; y
  los copos de azúcar y las manzanitas acarameladas en las esquinas. Todo es inventado.
- Suena una murga: la que ya tenía asignada.
- Su especial es «Las tazas locas». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Villa Riachuelo (1 de enero de 2027)

El barrio de las carreras. Falta que lo vea el dueño del juego.

- **Va cuadragésimo tercero en la campaña**, después de Parque Avellaneda. Es de la Comuna 8.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Madariaga de General Paz a Piedra Buena, de
  día; Cosquín de Barros Pazos a Corrales, de noche; y Guaminí de Corrales a Roca, en otoño.
- Las casas: el bólido, la cubierta, la copa, el casco, el volante, el velocímetro, el semáforo de la largada y el podio de
  los perros; cubiertas, volantes, bocinas, llaveros, calcos, manoplas y autitos en los negocios; paredones con la largada
  de los bichos y con la tortuga que llegó primera, y el de las petunias; y los boxes y las medallas en las esquinas. Todo
  es inventado.
- Suena un rock: el que ya tenía asignado.
- Su especial es «La pista de autitos». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Villa Soldati (1 de enero de 2027)

El barrio de los aparatos. Falta que lo vea el dueño del juego.

- **Va cuadragésimo cuarto en la campaña**, después de Villa Riachuelo. Es de la Comuna 8.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Portela de Fernández de la Cruz a Tabaré, de
  día; Pedernera de Rabanal a Corrales, de noche; y Cóndor de Lafuente a Pedernera, en otoño.
- Las casas: el lavarropas, la tele, la tostadora, la licuadora, el ventilador, la heladera, la radio y la plancha;
  enchufes, ventiladores, tostadoras, pilas, parlantes, planchas y veladores en los negocios; paredones con los robots que
  pasean al perro y con la soga de la ropa, y el de las gazanias; y los arreglos y los controles en las esquinas. Todo es
  inventado.
- Suena un cachengue: el que ya tenía asignado.
- Su especial es «El enredo de cables». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Flores (1 de enero de 2027)

El barrio donde todo es una flor. Falta que lo vea el dueño del juego.

- **Va cuadragésimo quinto en la campaña**, después de Villa Soldati. Es de la Comuna 7.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Coronel Bonorino de Rivadavia a Francisco
  Bilbao, de día; Bacacay de Nazca a Fray Cayetano Rodríguez, de noche; y Caracas de Yerbal a Méndez de Andes, en otoño.
- Las casas: el girasol, la rosa, el tulipán, la margarita, la maceta, el cactus, el ramo y la campanilla; macetas, ramos,
  floreros, rosas, tulipanes, girasoles y abonos en los negocios; paredones con los girasoles y con las mariposas, y el de
  los geranios; y el vivero y los perfumes en las esquinas. Todo es inventado.
- Suena un tango: el que ya tenía asignado.
- Su especial es «El cantero mágico». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Floresta (1 de enero de 2027)

El barrio de las olimpíadas. Falta que lo vea el dueño del juego.

- **Va cuadragésimo sexto en la campaña**, después de Flores. Es de la Comuna 10.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Mercedes de Venancio Flores a Morón, de día;
  Felipe Vallese de Gualeguaychú a San Nicolás, de noche; y Emilio Lamarca de Rivadavia a Avellaneda, en otoño.
- Las casas: la medalla, la antorcha, el silbato, el guante, la raqueta, el cronómetro, la pesa y la pileta; mallas,
  bicicletas, botines, pesas, remeras, arcos y colchonetas en los negocios; paredones con la final de natación y con la
  posta de los perros, y el de las lavandas; y natación y el gimnasio en las esquinas. Todo es inventado.
- Suena una cumbia: la que ya tenía asignada.
- Su especial es «Los clavados de la abuela». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Vélez Sarsfield (1 de enero de 2027)

El barrio de la banda. Falta que lo vea el dueño del juego.

- **Va cuadragésimo séptimo en la campaña**, después de Floresta. Es de la Comuna 10.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Bermúdez de Yerbal a Morón, de día; Yerbal de
  Cardoso a Goya, de noche; y Santiago de las Carreras de Zelada a Rivadavia, en otoño.
- Las casas: la guitarra, la batería, la trompeta, el micrófono, el casete, las corcheas, el rockero y el xilofón; guitarras,
  trompetas, casetes, púas, platillos, megáfonos y entradas en los negocios; paredones con la banda de perros y con el
  público, y el de las prímulas; y camarines y vinilos en las esquinas. Todo es inventado.
- Suena un rock: el que ya tenía asignado.
- Su especial es «La prueba de sonido». La Paloma Reina estuvo acá mientras fue el último barrio: ahora vive en Villa Luro.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Villa Luro (1 de enero de 2027)

El barrio de los superhéroes y el último de la ciudad: con él, **los 48 barrios tienen sus tres niveles**. Falta que lo vea el
dueño del juego.

- **Va cuadragésimo octavo en la campaña**, después de Vélez Sarsfield. Es de la Comuna 10.
- **Tres recorridos con sus esquinas de verdad** (sacadas de OpenStreetMap): Víctor Hugo de Yerbal a Murature, de día; Miranda
  de Irigoyen a Moliere, de noche; y Ercilla de Corvalán a Byron, en otoño.
- Las casas: el antifaz, el rayo, el puño, la capa, la cabina, el ¡PAF!, la guarida y el superperro; antifaces, botas,
  cinturones, superpoderes, identidades, onomatopeyas y capas en los negocios; paredones con la tapa de la historieta y con
  las viñetas, y el de las begonias; y la academia y las historietas en las esquinas. Todo es inventado.
- Suena un vals: el que ya tenía asignado.
- Su especial propio es «La supervecina». **La Paloma Reina se mudó acá** desde Vélez Sarsfield: es la última pelea de la
  campaña.
- **Al publicarlo con el modo en línea** hay que aplicar la migración nueva de reglas, como en los anteriores.

## Nivel especial de prueba: la entrega en moto (25 de diciembre de 2026)

La idea: que cada tanto toque un nivel con otra jugabilidad, a la manera de Battletoads. Por ahora
es **una sola prueba, fuera de la campaña**: `?prueba=moto` (en desarrollo o con `&debug`). No da
monedas ni puntaje, y no toca la partida guardada.

- Hay que llevar las pizzas a una puerta de Palermo antes de que se enfríen (80 s). La moto anda
  sola y cada vez más rápido; se cambia de carril, se salta, se acelera y se frena.
- Baches, soretes, conos, lomos de burro, zanjas con rampa, autos, bocacalles y perros. Lo grande
  se avisa con un cartel antes de entrar en la pantalla. Las llamitas devuelven calor.
- Chocar no termina la entrega: cuesta tiempo. Tres estrellas con 12 s de sobra y un golpe a lo sumo.
- La mecánica está en `src/moto` (sin dibujo, con sus pruebas), los números en `motoTuning.ts`, la
  escena en `src/scenes/MotoScene.ts` y el arte en `scripts/moto` (`npm run moto`).
- **Falta decidir**, después de probarla: si va, cada cuántos niveles, si es obligatoria, qué
  premio da y qué otros niveles especiales sumar. Tampoco tiene ruido de motor todavía.

## Nivel especial de prueba: el limpiavidrios (26 de diciembre de 2026)

El segundo nivel especial, idea del dueño del juego: `?prueba=limpiavidrios` (en desarrollo o con
`&debug`), también fuera de la campaña.

- Se bajan 44 pisos en una silleta, cada vez más rápido (unos 55 s): te hamacás, frenás, soltás la
  soga y pateás la pared para pasar por delante de lo que sobresale poco.
- El secador limpia solo al pasar por una ventana sucia, y se ve quién vive adentro.
- Aires, ropa tendida, cornisas, balcones, postigos, alfombras, macetas y palomas. Lo que viene de
  afuera de la pantalla se avisa con un cartel, y el postigo tiembla antes de abrirse.
- La soga tiene cuatro hebras: cada golpe corta una y los rollos la reparan. Estrellas: llegar, el
  75 % de los vidrios limpios y un golpe a lo sumo.
- Mecánica en `src/limpiavidrios`, escena en `src/scenes/LimpiavidriosScene.ts` y arte en
  `scripts/limpiavidrios` (`npm run limpiavidrios`). Lo común con la moto (presentación, pausa,
  táctil y resultado) está en `src/scenes/EspecialScene.ts`: el próximo especial arranca de ahí.

## Nivel especial: la jauría (26 de diciembre de 2026)

El tercer especial, de San Telmo: `?prueba=paseaperros` (en desarrollo o con `&debug`) o, con la
llamada, `?prueba=llamada-paseaperros`.

- Se soltaron 18 perros en la plaza de la feria. Es una viborita: nunca se frena, cada perro que se
  engancha se suma a la fila y va más rápido. Hay 80 s para juntarlos y llevarlos con los dueños.
- Cruzarse con la propia fila es un enredo y se escapan tres; chocar un puesto suelta uno. Saltando
  se pasa por arriba de los soretes y de los perros, no de los puestos.
- La fila deja soretes frescos (pisarlos hace patinar), algunos perros disparan y, cada tanto, pasa
  un gato y la jauría tira para ahí.
- Estrellas: juntarlos a todos, con 22 s de sobra, y con una caída a lo sumo.
- Mecánica en `src/paseaperros`, escena en `src/scenes/PaseaperrosScene.ts` y arte en
  `scripts/paseaperros` (`npm run paseaperros`). El paseador y los perros son los del juego.

## Nivel especial: la carrera (26 de diciembre de 2026)

El cuarto especial, de Villa Lugano: `?prueba=carrera` (en desarrollo o con `&debug`) o, con la
llamada, `?prueba=llamada-carrera`.

- Una carrera de autos vista desde atrás, con curvas y lomadas: tres vueltas (poco más de un minuto)
  contra siete rivales, largando último.
- El auto acelera solo: se dobla, se frena y se usa el turbo, que se carga yendo pegado atrás de otro
  (la succión). Con toda la barra dura 2,8 s; desde un tercio ya se puede usar.
- La curva tira para afuera y el pasto frena. Los soretes hacen patinar, el aceite y el perro que
  cruza terminan en trompo (el perro se salva siempre) y los conos vuelan.
- Estrellas: el podio. Tercero, una; segundo, dos; primero, tres. El que va muy adelante afloja y el
  que quedó atrás aprieta, para que siempre haya carrera.
- Mecánica en `src/carrera` (ahí también `vista.ts`, la perspectiva), escena en
  `src/scenes/CarreraScene.ts` y arte en `scripts/carrera` (`npm run carrera`). Los autos y los
  carteles son inventados: ni marcas ni modelos de verdad. Necesita WebGL, para dibujar la pista.

## Nivel especial: el bote (26 de diciembre de 2026)

El quinto especial, de La Boca: `?prueba=bote` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-bote`.

- Cruzar a 12 vecinos por el Riachuelo, de La Boca a la otra orilla y al revés, en los 80 s que
  quedan de sol. Hay seis muelles con su cartelito; cada uno pide el suyo, y entran tres en el bote.
- El bote no frena: sigue de largo cuando se deja de remar, y la corriente lo lleva (más por el
  medio). Con saltar se da una remada fuerte. En el muelle hay que llegar despacio.
- Las boyas y la basura lo hacen rebotar, los camalotes lo frenan, los soretes flotando le sacan el
  control, y un barco (avisa con la bocina) lo da vuelta: los pasajeros vuelven nadando a su muelle.
- Estrellas: cruzarlos a todos, con 24 s de sol, y sin darse vuelta.
- Mecánica en `src/bote`, escena en `src/scenes/BoteScene.ts` y arte en `scripts/bote`
  (`npm run bote`). Las casas y los vecinos son los de La Boca.

## Nivel especial: el picado (26 de diciembre de 2026)

El sexto especial, de Versalles: `?prueba=picado` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-picado`.

- Un partidito en el pasaje Aguaribay, con dos mochilas de arco: hay que meter 5 goles en 90 s, antes
  de que llamen a comer. Después de cada gol el reloj se para y se saca de atrás.
- La pelota se lleva pegada al pie. Los tres del otro equipo avisan (un signo de admiración) antes
  de tirarse a barrer: cambiando de rumbo ahí, pasan de largo. Si la sacan, la revolean para atrás.
- Con saltar se patea. Derecho, el arquero la ataja casi siempre; con arriba o abajo va a ese palo
  haciendo comba. Sin la pelota, el mismo botón es un pique.
- Los soretes hacen resbalar y embarran la pelota, que anda más lenta por 5 s.
- Cada tanto gritan «¡auto!»: se para el partido (los goles no valen) y hay que irse a la vereda. El
  auto pincha la pelota si queda en la calle; un vecino tira otra. Nadie sale lastimado: es un susto.
- Estrellas: ganar, con 30 s de resto, y sin sustos.
- Mecánica en `src/picado`, escena en `src/scenes/PicadoScene.ts` y arte en `scripts/picado`
  (`npm run picado`). Las camisetas son inventadas. Las casas son las de Versalles.

## La pelea final: la Paloma Reina (26 de diciembre de 2026)

El séptimo especial: `?prueba=reina` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-reina`. Falta que la vea el dueño del juego.

- Una paloma gigante con corona copó la plaza del Obelisco. Se juntan bombuchas del piso (hasta dos)
  y se tiran para arriba, parándose justo abajo de ella. Con las manos vacías, el botón es un pique.
- Aguanta 15 bombuchazos y se enoja dos veces: vuela más rápido y tira más seguido. Lo que tira avisa
  con un círculo rojo, y el charco que queda frena.
- Cada tanto pasa al ras por una franja marcada y queda cansada en el piso: es el momento de mojarla.
  Enojada, además llama a una bandada en fila, con un hueco para pasar.
- Cuatro vidas. Estrellas: ganarle, en menos de 60 s, y que ensucie una vez como mucho.
- Vive en Villa Luro, el último barrio, aunque la pelea es al pie del Obelisco. Es una
  decisión provisoria; si se suman barrios, conviene mudarla al último (la prueba de `tests/especiales.test.ts` lo recuerda).
- Mecánica en `src/reina`, escena en `src/scenes/ReinaScene.ts` y arte en `scripts/reina` (`npm run reina`).

## Nivel especial: el gato de la azotea (26 de diciembre de 2026)

El octavo especial, el segundo de San Telmo: `?prueba=gato` (en desarrollo o con `&debug`) o, con la
llamada, `?prueba=llamada-gato`. Falta que lo vea el dueño del juego.

- Trepar por los balcones de un conventillo hasta la azotea, donde está Michifuz, en 90 s: antes de
  que se largue la tormenta. Cada partida arma un edificio distinto, siempre posible.
- Los apoyos se atraviesan desde abajo y se pisan desde arriba. La ropa tendida rebota, el andamio va
  y viene, y la cornisa floja se cae a los 0,8 s (y vuelve). Más arriba hay más de los difíciles.
- Las macetas avisan con un signo antes de caer: atontan un momento. Caerse no lastima, sólo se pierde
  altura. Se perdona saltar apenas tarde o apenas temprano.
- Estrellas: rescatarlo, con 55 s de resto, y con un macetazo como mucho.
- Mecánica en `src/gato`, escena en `src/scenes/GatoScene.ts` y arte en `scripts/gato` (`npm run gato`).

## Nivel especial: el barrilete (26 de diciembre de 2026)

El noveno especial, el segundo de Palermo: `?prueba=barrilete` (en desarrollo o con `&debug`) o, con la
llamada, `?prueba=llamada-barrilete`. Falta que lo vea el dueño del juego.

- Llevar volando un barrilete por los Bosques hasta la barrileteada del Planetario: un minuto y pico,
  siempre para adelante y cada vez más rápido. Un solo botón: apretado sube, suelto baja (en el
  celular, cualquier dedo apoyado; no hay joystick).
- Se esquivan las copas de los árboles, los nubarrones, las palomas y el pasto. El avión avisa con un
  signo en el borde y cruza por la altura que tenía el barrilete. Las ráfagas lo empujan.
- Los moños de la cola son las vidas: arranca con tres, cada golpe le saca uno y se juntan hasta cinco.
- Cada partida arma un camino distinto, siempre posible: el robot rápido llega sin un golpe.
- Estrellas: llegar, con tres moños, y con el 60 % de las monedas.
- Mecánica en `src/barrilete`, escena en `src/scenes/BarrileteScene.ts` y arte en `scripts/barrilete`
  (`npm run barrilete`).

## Nivel especial: la comparsa (26 de diciembre de 2026)

El décimo especial, el segundo de Monserrat (el viejo barrio del Tambor): `?prueba=comparsa` (en
desarrollo o con `&debug`) o, con la llamada, `?prueba=llamada-comparsa`. Falta que lo vea el dueño del juego.

- Tocar el repique en una comparsa de candombe, setenta segundos hasta la plaza. Los toques llegan por
  una guía: mano (flecha izquierda, o la mitad izquierda de la pantalla) y palo (derecha). Con un
  sorete, los dos juntos (o la barra) y se lo salta.
- En las llamadas toca primero el jefe de la cuerda y hay que contestarle igual.
- La alegría es la vida: sube con los aciertos y baja con los errores; en cero se desarma la comparsa.
  Con más alegría se suman vecinos a bailar (hasta cinco). En los primeros compases los errores pesan la mitad.
- El reloj es la música: la partida se acomoda a lo que se está oyendo, y sin sonido corre igual. La
  música es el candombe de Monserrat sin el repique, que lo pone el jugador. En la pausa se frena, y al
  volver se perdona lo que viene enseguida.
- Los toques cambian en cada partida. Estrellas: llegar, con 65 % a tiempo, y con 85 %.
- Mecánica en `src/comparsa`, escena en `src/scenes/ComparsaScene.ts` y arte en `scripts/comparsa`
  (`npm run comparsa`). La calle, las casas y los vecinos que miran son los de Monserrat.

## Nivel especial: pintar Caminito (26 de diciembre de 2026)

El undécimo especial, el segundo de La Boca: `?prueba=caminito` (en desarrollo o con `&debug`) o, con la
llamada, `?prueba=llamada-caminito`.

- Tres conventillos de chapa y tres minutos: hay que pintar las chapas grises (22 en total) del color que
  pide cada una, antes de que llegue el micro de los turistas. Cada color tiene además su seña (corazón,
  sol, olas y hoja), para no depender del color.
- Quieto delante de un tacho se moja el rodillo: alcanza para cuatro chapas y se seca a los catorce
  segundos. Delante de una chapa de ese color, pinta solo. Se sube por las escaleras del andamio y para
  bajar, flecha abajo en cualquier lado.
- Las palomas arruinan lo recién pintado: saltando debajo de ellas en el piso de arriba se las espanta (y
  dan una moneda). También hay soretes, huecos en las tablas y una pelota que cruza la vereda. Un golpe no
  termina el nivel: se pierde la pintura del rodillo y un ratito.
- Los colores y las chapas cambian en cada partida. Estrellas: terminar, con 35 segundos de sobra, y con 70.
- Mecánica en `src/caminito`, escena en `src/scenes/CaminitoScene.ts` y arte en `scripts/caminito`
  (`npm run caminito`).

## Nivel especial: las bochas (26 de diciembre de 2026)

El duodécimo especial, el segundo de Versalles: `?prueba=bochas` (en desarrollo o con `&debug`) o, con la
llamada, `?prueba=llamada-bochas`. Falta que lo vea el dueño del juego.

- Un partido a cinco puntos contra Don Roque en el club del barrio, por turnos y con la cancha vista desde
  arriba. Arriba y abajo apuntan; el botón arranca la barra de fuerza, y otra vez, tira. Una rayita marca la
  fuerza justa para llegar al bochín.
- Tres bochas cada uno por mano. Tira siempre el que no tiene la más cerca, y suma cada una que quede más
  cerca que la mejor del otro. A los quince segundos sin decidirse, tira sola.
- Los soretes frenan la bocha y la embarran; desde la segunda mano anda una perra suelta que desvía lo que le
  pasa cerca. Las monedas se juntan pasándoles por encima con una bocha propia.
- El tiro derecho al bochín siempre arranca sin soretes en el medio. Don Roque le pifia un poco y a veces va a
  sacar la bocha ajena. Estrellas: ganar, con tres puntos en contra a lo sumo, y con uno.
- Mecánica en `src/bochas`, escena en `src/scenes/BochasScene.ts` y arte en `scripts/bochas`
  (`npm run bochas`).

## Lo que hace falta de afuera

- **Versalles:** entre qué calles está cada cuadra del pasaje Aguaribay y de Madero (y por qué
  punta del pasaje se dobla a Madero).
- **Cuentas:** Supabase, Google Cloud (para entrar con Google), Meta (para entrar con Facebook),
  y el hosting con la delegación del dominio en NIC Argentina. Algunas aprobaciones, como la de
  la red de anuncios, tardan semanas y piden el sitio publicado.
- **Arte:** lo que no conviene modelar por programa: los árboles de otoño y de invierno, y las
  animaciones que les faltan a los animales. Los 4 personajes iniciales ya están.
- **Revisión legal** antes de lanzar con publicidad: juegan chicos, así que los avisos tienen que
  ser no personalizados, la ley de etiquetado frontal (27.642) prohíbe publicitarles alimentos
  con sellos, y hacen falta las condiciones y la política de privacidad.

## Barrios y sus rasgos

Se pueden probar en cualquier nivel con `?rasgos=<barrio>` (por ejemplo,
`?level=san-telmo-1&rasgos=villa-lugano`; esa partida no cuenta para los rankings).

| Barrio | Rasgos | Mecánica propia | Estado |
| --- | --- | --- | --- |
| San Telmo | Los de siempre | — | Jugable |
| Monserrat (el centro) | Mucha gente, el doble de palomas, menos árboles | Gente caminando que esquiva soretes; si la chocás, perdés puntos y te frenás | Jugable |
| Versalles | Casas bajas, muchos árboles, nadie apurado, muchos paseadores de perros y vecinas; hinchas de Vélez | Perros (muchos soretes) y vecinas regando | Jugable (faltan las esquinas) |
| La Boca | Conventillos de chapa, turistas, vereda gastada, pocos árboles | Gente y vereda rota. Más adelante: turistas que se frenan a sacar fotos | Jugable, con sus esquinas de verdad: Del Valle Iberlucea, Necochea y Olavarría |
| Palermo | Muchos paseadores con perros, palomas, vereda casi sana, casas recicladas y murales | Más adelante: la jauría deja soretes frescos | Jugable, con sus esquinas de verdad: Honduras, Thames y República Árabe Siria |
| Villa Lugano | Sin árboles, la vereda toda rota, monoblocks, talleres y cumbia | Muchas baldosas flojas | Jugable, con sus esquinas de verdad: Murguiondo, Chilavert y Soldado de la Frontera |
| Belgrano | El Barrio Chino y las Barrancas, mucha gente, vereda casi sana, palomas | Gente | Jugable, con sus esquinas de verdad: Arribeños, Juramento y 11 de Septiembre |
| San Nicolás | El Obelisco, teatros, bancos y Tribunales; mucha gente, autos y palomas | Gente y palomas | Jugable, con sus esquinas de verdad: San Martín, Corrientes y Talcahuano |
| Recoleta | Palacios, plaza con feria, negocios paquetos, vereda casi sana, muchos paseadores, perros y gatos | La exposición canina | Jugable, con sus esquinas de verdad: Alvear, Quintana y Junín |
| Mataderos | La feria criolla, caballos, parrillas y peñas; vereda de barrio, gorriones y perros sueltos | El sapo y la sortija | Jugable, con sus esquinas de verdad: Lisandro de la Torre, Alberdi y Murguiondo |
| Puerto Madero | Docks, grúas, veleros y el río; gente que corre y pasea | La grúa del puerto | Jugable, con sus esquinas de verdad: Juana Manso, Olga Cossettini y Pierina Dealessi |
| Retiro | La estación, los micros y la barranca; mucha gente apurada, palomas y autos | La cabina de señales | Jugable, con sus esquinas de verdad: Av. del Libertador, Reconquista y Esmeralda |
| Balvanera | Las telas del Once, el rock del Abasto y el Congreso; mucha gente con bultos | Los maniquíes del Once | Jugable, con sus esquinas de verdad: Lavalle, Agüero e Hipólito Yrigoyen |
| San Cristóbal | Milongas, talleres, sodería y zaguanes; barrio de gatos | La mudanza de la milonga | Jugable, con sus esquinas de verdad: Humberto Primo, La Rioja y Carlos Calvo |
| Constitución | La estación al mar, la bailanta y las tortillas; muchos colectivos y palomas | Tortillas a la parrilla | Jugable, con sus esquinas de verdad: Brasil, Salta y Santiago del Estero |
| Barracas | La fábrica de galletitas, el viaducto y el candombe; galpones, adoquines y gorriones | La fábrica de galletitas | Jugable, con sus esquinas de verdad: Montes de Oca, Av. Iriarte y California |
| Parque Patricios | El parque, los globos y la milonga; casitas con jardín y perros que salen a correr | La milonga a oscuras | Jugable, con sus esquinas de verdad: Av. Caseros, Cátulo Castillo y Los Patos |
| Nueva Pompeya | El puente, los corralones y la lluvia; gorriones, palomas y veredas rotas | Se viene el agua | Jugable, con sus esquinas de verdad: Av. Sáenz, Av. Centenera y Traful |
| Boedo | Café, libros y murga; bombos, cotillón y papelitos | Guerra de espuma | Jugable, con sus esquinas de verdad: Av. Boedo, Av. San Juan y Colombres |
| Parque Chacabuco | El parque, la autopista y el vivero; gente que corre, palomas y canteros | El minigolf del parque | Jugable, con sus esquinas de verdad: Av. Asamblea, Av. Directorio y Beauchef |
| Caballito | El tranvía viejo, el mercado y los puestos del parque; gatos en las ventanas | El tranvía del barrio | Jugable, con sus esquinas de verdad: Av. Rivadavia, Av. Pedro Goyena y Emilio Mitre |
| Almagro | El frontón, el tambo y los teatritos; palomas, perros y trompos | El frontón | Jugable, con sus esquinas de verdad: Av. Corrientes, Guardia Vieja y Don Bosco |
| Villa Crespo | Camperas, talleres y un piano con un clavel; gatos en los capós | Atasco en Warnes | Jugable, con sus esquinas de verdad: Murillo, Av. Corrientes y Aguirre |
| Colegiales | Cosas de otra época, cine y adoquines | El mercado de pulgas | Jugable, con sus esquinas de verdad: Teodoro García, Conde y Zapiola |
| Núñez | El río, los recitales y los clubes | La pesca con imán | Jugable, con sus esquinas de verdad: Manuela Pedraza, Cuba y 3 de Febrero |
| Saavedra | El parque grande y sus inventos | El árbol de las pelotas | Jugable, con sus esquinas de verdad: García del Río, Plaza y Superí |
| Coghlan | La estación inglesa y los jardines | El flipper de la estación | Jugable, con sus esquinas de verdad: Pedro I. Rivera, Washington y Estomba |
| Villa Urquiza | Heladerías, bailes y casas con forma de cualquier cosa | La torre de helado | Jugable, con sus esquinas de verdad: Bauness, Olazábal y Díaz Colodrero |
| Villa Pueyrredón | Siesta, lanas, mate y un club de barrio | El metegol del club | Jugable, con sus esquinas de verdad: Griveo, Mosconi y Argerich |
| Agronomía | El campo adentro de la ciudad: tambo, huerta y colmenas | El arreo de la facultad | Jugable, con sus esquinas de verdad: Julio Cortázar, Beiró y Asunción |
| Parque Chas | Calles redondas, brújulas y gente que se perdió | La barredora redonda | Jugable, con sus esquinas de verdad: Gándara, Triunvirato y Hamburgo |
| Villa Ortúzar | Piratas sin mar: galeones, cofres y loros | El tesoro del baldío | Jugable, con sus esquinas de verdad: Charlone, Álvarez Thomas y Heredia |
| Chacarita | El reino más chico del mundo: castillos, dragonas y coronas | La defensa del castillo | Jugable, con sus esquinas de verdad: Lacroze, Jorge Newbery y Dorrego |
| La Paternal | El barrio embrujado, pero simpático: brujas, fantasmas y murciélagos | La pócima de la bruja | Jugable, con sus esquinas de verdad: Av. San Martín, Espinosa y Maturín |
| Villa General Mitre | El barrio espacial: marcianos, planetas y cohetes | El alunizaje | Jugable, con sus esquinas de verdad: Camarones, Luis Viale y Terrero |
| Villa Santa Rita | El barrio de los cumpleaños: tortas, piñatas y globos | Los colados del cumple | Jugable, con sus esquinas de verdad: Cuenca, San Blas y Gral. César Díaz |
| Villa del Parque | El barrio de los bichos: vaquitas, orugas y luciérnagas | El escarabajo pelotero | Jugable, con sus esquinas de verdad: Nogoyá, Pedro Lozano y Santo Tomé |
| Villa Devoto | El barrio nevado: iglúes, pingüinos y trineos | El pingüino escapista | Jugable, con sus esquinas de verdad: Nueva York, Habana y José Cubas |
| Monte Castro | La prehistoria: dinosaurios, cuevas y volcanes | Los pichones saltarines | Jugable, con sus esquinas de verdad: Lascano, Miranda y Arregui |
| Villa Real | Lo que parece mentira: casas imposibles | El rayo rebotador | Jugable, con sus esquinas de verdad: Nogoyá, Tinogasta y José Pedro Varela |
| Liniers | Las herramientas y los oficios | El cajón de la ferretera | Jugable, con sus esquinas de verdad: Ibarrola, Ventura Bosch y Caaguazú |
| Parque Avellaneda | El parque de diversiones | Las tazas locas | Jugable, con sus esquinas de verdad: Laguna, Martínez Castro y Primera Junta |
| Villa Riachuelo | Las carreras | La pista de autitos | Jugable, con sus esquinas de verdad: Madariaga, Cosquín y Guaminí |
| Villa Soldati | Los aparatos | El enredo de cables | Jugable, con sus esquinas de verdad: Portela, Pedernera y Cóndor |
| Flores | Las flores | El cantero mágico | Jugable, con sus esquinas de verdad: Coronel Bonorino, Bacacay y Caracas |
| Floresta | Las olimpíadas | Los clavados de la abuela | Jugable, con sus esquinas de verdad: Mercedes, Felipe Vallese y Emilio Lamarca |
| Vélez Sarsfield | La banda | La prueba de sonido | Jugable, con sus esquinas de verdad: Bermúdez, Yerbal y Santiago de las Carreras |
| Villa Luro | Los superhéroes | La supervecina | Jugable, con sus esquinas de verdad: Víctor Hugo, Miranda y Ercilla |

## Ideas para la publicidad en el juego

Carteleras en los paredones, la parte de atrás de los kioscos de diarios, el panel de los
refugios de colectivo, el costado de los colectivos que pasan en los cruces, pizarrones en la
vereda, pantallas LED en el centro, el cartel de los taxis, y bancos y cestos de plaza. Fuera de
la partida: la pantalla de carga y la de resultados ("esta cuadra te la trajo…").

## Nivel especial: la danza del dragón (26 de diciembre de 2026)

El especial propio de Belgrano: `?prueba=dragon` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-dragon`. Falta que lo vea el dueño del juego.

- Un desfile de noche por Arribeños que no para. Se lleva la cabeza del dragón; una perla va adelante y deja
  lucecitas que marcan el camino.
- Todos pisan, y saltan, donde lo hizo la cabeza: el salto recorre el cuerpo como una ola.
- Cada 14 lucecitas se suma alguien a la cola (sale con 4, el dragón entero es de 8). Cada choque suelta al
  último, y con uno solo se desarma.
- Soretes y tiras de petardos se saltan; los puestos se esquivan; los buscapiés vienen por una línea que se
  avisa antes, y le pegan a cualquier parte del cuerpo.
- Estrellas: llegar, con 6 o más, y con los 8 y tres choques como mucho.
- Mecánica en `src/dragon`, escena en `src/scenes/DragonScene.ts` y arte en `scripts/dragon` (`npm run dragon`).
- **El dragón es provisorio:** la idea es reemplazar la cabeza, los aros del cuerpo y la cola (atlas `bicho`) por
  imágenes de ChatGPT, sin tocar la mecánica.

## Nivel especial: el mozo (26 de diciembre de 2026)

El especial propio de San Nicolás: `?prueba=mozo` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-mozo`. Falta que lo vea el dueño del juego.

- Hay que cruzar Corrientes, de noche, del bar al teatro: cinco pedidos (de 3 a 7 cosas, 25 en total) en 100
  segundos, antes de que se levante el telón.
- La torre se quiere caer: se endereza caminando para el lado al que se inclina. ESPACIO la afirma con las dos
  manos (quieto, y cada tanto). Muy inclinada, pierde de a una lo de arriba.
- Semáforo de verdad: con el rojo cruza la gente, que empuja; con el verde pasan los autos, y si uno lo toca
  vuela todo y hay que volver por otra bandeja. En la senda hay soretes y monedas.
- Estrellas: servir los cinco pedidos, con 17 cosas o más, y con 23 o más.
- Mecánica en `src/mozo`, escena en `src/scenes/MozoScene.ts` y arte en `scripts/mozo` (`npm run mozo`).

## Nivel especial: la exposición canina (26 de diciembre de 2026)

El especial propio de Recoleta: `?prueba=exposicion` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-exposicion`. Falta que lo vea el dueño del juego.

- Se presenta al caniche de la Embajada Canina: tres vueltas a la pista, cada una más rápida, con el perro
  adelante, atado a la correa.
- ESPACIO lo hace saltar vallas y aros (en el medio del salto vale doble). Arriba y abajo lo llevan: hay que
  esquivar charcos (los pisa el caniche) y soretes (los pisa quien lo presenta, que viene atrás).
- Los gatos lo tientan y tiran de la correa: hay que hacer fuerza para el otro lado o se va atrás.
- Al final de cada vuelta los jueces muestran 3, 4 y 5 poses, y se repiten de memoria con las flechas.
- Tres notas de 10: salto, conducta y poses. Se aprueba con 16 de 30; la segunda estrella, con 22, y la tercera, con 27.
- Mecánica en `src/exposicion`, escena en `src/scenes/ExposicionScene.ts` y arte en `scripts/exposicion`
  (`npm run exposicion`). Al publicarlo con el modo en línea hay que aplicar la migración nueva de reglas.

## Nivel especial: la mudanza de la milonga (27 de diciembre de 2026)

El especial propio de San Cristóbal: `?prueba=mudanza` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-mudanza`. Falta que lo vea el dueño del juego.

- Los muebles bajan de a uno por la soga y hay que acomodarlos en la caja del flete, en tres viajes. No se borran filas:
  tiene que entrar todo.
- Izquierda y derecha mueven, ESPACIO o el botón gira y abajo suelta de golpe. Una marca muestra dónde va a quedar: roja,
  si algo se rompe.
- Lo que no entra se cae a la vereda, y el gramófono y la bola de espejos se rompen si les apoyan algo encima. Las dos
  cosas cuestan una vida, de tres.
- Sin roturas, tres estrellas; con una, dos (`src/mudanza/mudanzaTuning.ts`).
- Mecánica en `src/mudanza`, escena en `src/scenes/MudanzaScene.ts` y arte en `scripts/mudanza` (`npm run mudanza`).

## Nivel especial: tortillas a la parrilla (27 de diciembre de 2026)

El especial propio de Constitución: `?prueba=tortillas` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-tortillas`. Falta que lo vea el dueño del juego.

- Cada tortilla se pone, se da vuelta y se saca cuando la aguja está en lo verde. Antes se rompe; después sirve igual,
  pero no es perfecta; y si se la olvida, se quema.
- Izquierda y derecha eligen lugar, ESPACIO o el botón hace lo que toca y arriba le pone queso, ya dada vuelta. En el
  medio de la parrilla se hacen más rápido.
- Vienen tres trenes, con 5, 7 y 8 pasajeros. Cada uno espera un rato y, si se cansa, se va: cuesta una vida, de tres. Lo
  que nadie pidió queda en la bandeja, hasta tres.
- Si nadie se va sin comer y se arruina una como mucho, tres estrellas (`src/tortillas/tortillasTuning.ts`).
- Mecánica en `src/tortillas`, escena en `src/scenes/TortillasScene.ts` y arte en `scripts/tortillas` (`npm run tortillas`).

## Nivel especial: la fábrica de galletitas (28 de diciembre de 2026)

El especial propio de Barracas: `?prueba=galletitas` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-galletitas`. Falta que lo vea el dueño del juego.

- Tres cintas suben en zigzag. Hay que estar parado en la punta de cada una para pasar la lata a la de arriba y, de la
  última, al camión. Si no hay nadie, la lata tambalea unos dos segundos y se cae: cuesta una vida, de cuatro.
- Se sube y se baja por las escaleras y se cruza por las pasarelas. Son tres turnos, de 8, 10 y 12 latas, cada vez más seguidas.
- Desde el segundo turno entran palomas que ensucian lo que pasa por abajo: se las espanta con ESPACIO o el botón,
  desde su piso. Una lata sucia se carga igual, pero no paga. Las doradas pagan triple.
- Sin roturas y con una sucia como mucho, tres estrellas (`src/galletitas/galletitasTuning.ts`).
- Mecánica en `src/galletitas`, escena en `src/scenes/GalletitasScene.ts` y arte en `scripts/galletitas` (`npm run galletitas`).

## Nivel especial: atasco en Warnes (29 de diciembre de 2026)

El especial propio de Villa Crespo: `?prueba=atasco` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-atasco`. Falta que lo vea el dueño del juego.

- Es un rompecabezas visto desde arriba: hay que correr los autos para que la grúa salga y se lleve un sorete gigante.
  Cada auto va sólo para adelante y para atrás; contra otro, bocinazo.
- **Se juega arrastrando** con el dedo o el mouse, o con el teclado: flechas para elegir, espacio para agarrar y soltar.
- Cada tanto una paloma le ensucia el vidrio a un auto, que queda frenado unos segundos (nunca a la grúa ni al que se está
  corriendo).
- Si pasan veinte segundos sin avanzar, brilla el auto que conviene correr: el juego sabe resolver el tablero.
- Son tres atascos, de 4, 7 y 10 corridas como mínimo (lo comprueba `tests/atasco.test.ts`), con cuatro minutos en total.
- Tres estrellas con ocho corridas de más como mucho; dos, con veinticuatro (`src/atasco/atascoTuning.ts`).
- Mecánica en `src/atasco`, escena en `src/scenes/AtascoScene.ts` y arte en `scripts/atasco` (`npm run atasco`).

## Nivel especial: el mercado de pulgas (29 de diciembre de 2026)

El especial propio de Colegiales: `?prueba=pulgas` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-pulgas`. Falta que lo vea el dueño del juego.

- Cada cliente pide una cosa por su nombre y su color, y hay que encontrarla entre todas las del puesto.
- **Se juega tocando** con el dedo o el mouse, o con el teclado: flechas para ir y espacio para agarrar.
- Las pulgas saltan de cosa en cosa y cada tanto cambian dos de lugar; cazarlas da puntos y monedas.
- Agarrar otra cosa cuesta 4 segundos, y meter la mano en un sorete, 7. A los 13 segundos de buscar, lo pedido se sacude.
- Son tres puestos, de 24, 36 y 50 lugares, con quince pedidos y dos minutos y medio en total.
- Tres estrellas si sobran 70 segundos; dos, si sobran 35 (`src/pulgas/pulgasTuning.ts`).
- Mecánica en `src/pulgas`, escena en `src/scenes/PulgasScene.ts` y arte en `scripts/pulgas` (`npm run pulgas`).
- Falta revisar cómo se distinguen los colores para quien confunde el rojo con el verde: el pedido dice el color escrito.

## Nivel especial: la torre de helado (30 de diciembre de 2026)

El especial propio de Villa Urquiza: `?prueba=helado` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-helado`. Falta que lo vea el dueño del juego.

- La cuchara va y viene, y hay que **soltar cada bocha justo arriba de la anterior**; al final va la cereza. Son tres
  helados: de cinco, siete y nueve bochas, cada vez con la cuchara más rápida.
- La que cae perfecta queda derechita y da una moneda. Si la torre se tuerce mucho, se cae la punta: conviene compensar
  para el otro lado.
- **De vez en cuando la cuchara trae un sorete disfrazado de chocolate**: se lo deja pasar o se lo tira al costado.
- Cada helado tiene su tiempo; si se acaba, se derrite y cuesta una de las seis vidas.
- **Se juega** con un solo botón: espacio, clic o tocando la pantalla.
- Se gana entregando los tres; dos estrellas, perdiendo hasta tres vidas; tres, hasta una (`src/helado/heladoTuning.ts`).
- Mecánica en `src/helado`, escena en `src/scenes/HeladoScene.ts` y arte en `scripts/helado` (`npm run helado`).

## Nivel especial: la pócima de la bruja (31 de diciembre de 2026)

El especial propio de La Paternal: `?prueba=pocima` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-pocima`. Falta que lo vea el dueño del juego.

- A la bruja se le mezclaron las pócimas, en capas. **Se toca un frasco y después el otro, y se vuelca lo de arriba**: sólo
  arriba de la misma pócima o en un frasco vacío. Hay que dejar cada una en su frasco, también la apestosa.
- Tres mesadas, con cuatro, cinco y siete pócimas. **Todas tienen solución**: el juego la busca antes de mostrarlas. En la
  primera no hay manera de trabarse; en las otras avisa cuando ya no queda salida.
- Se puede deshacer hasta el principio, aunque las volcadas se siguen contando. El gato trae un frasco vacío por mesada.
- Cada pócima tiene su dibujito, para quien no distingue bien los colores.
- **Se juega** con clic o con el dedo; con teclado, flechas y espacio, E para deshacer y Q para el gato.
- Tres estrellas, con hasta un 20 % más de volcadas que la receta; dos, con hasta un 60 % (`src/pocima/pocimaTuning.ts`).
- Mecánica en `src/pocima`, escena en `src/scenes/PocimaScene.ts` y arte en `scripts/pocima` (`npm run pocima`).

## Nivel especial: el alunizaje (31 de diciembre de 2026)

El especial propio de Villa General Mitre: `?prueba=alunizaje` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-alunizaje`. Falta que lo vea el dueño del juego.

- Alguien paseó al perro en la Luna y no juntó nada. **Hay que posar la nave despacito** en cada pista: junta el sorete y
  planta la bandera. Cae sola; el motor la empuja para arriba y los chorritos, para los costados.
- Tres viajes, con dos, tres y cuatro pistas. Flotan soretes, y en el valle y en el lado oscuro hay pistas en el fondo de
  un pozo. Cada luna puede salir al derecho o en espejo.
- **Golpea** contra las piedras, contra lo que flota y si baja muy rápido: el tablero y una lucecita al lado de la nave
  dicen si la velocidad está bien. Al cuarto golpe vuelve remolcada. El tanque se llena en cada pista.
- **Se juega** con las flechas (o espacio para el motor), o dejando apretado el mouse o el dedo: la nave va para ahí.
- Tres estrellas, sin golpes; dos, con hasta dos (`src/alunizaje/alunizajeTuning.ts`).
- El suelo está en `src/alunizaje/terrenos.json`: de ahí salen los choques y los dibujos. Mecánica en `src/alunizaje`,
  escena en `src/scenes/AlunizajeScene.ts` y arte en `scripts/alunizaje` (`npm run alunizaje`).

## Nivel especial: los colados del cumple (31 de diciembre de 2026)

El especial propio de Villa Santa Rita: `?prueba=colados` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-colados`. Falta que lo vea el dueño del juego.

- Se colaron soretes en el cumpleaños y están adentro de los regalos. **Hay que darles con el martillo de cotillón**
  apenas se asoman: el que se queda mucho se come una porción de torta.
- Nueve cajas y tres rondas, cada vez más rápidas. El de bonete aguanta dos golpes y el dorado deja una moneda.
- **A los invitados, no**: si le pegás a la nena o al gato, se pierde una porción. Pegarle a una caja vacía sólo hace
  perder tiempo.
- La torta tiene ocho porciones y entre ronda y ronda se reponen dos. Si se termina, se acabó la fiesta.
- **Se juega** con el mouse o el dedo en la caja, con las flechas y espacio, o con el teclado numérico, que tiene las
  teclas en el mismo lugar que las cajas.
- Las estrellas salen de las porciones perdidas: tres, con una como mucho; dos, con hasta cinco
  (`src/colados/coladosTuning.ts`).
- Mecánica en `src/colados`, escena en `src/scenes/ColadosScene.ts` y arte en `scripts/colados` (`npm run colados`).

## Nivel especial: el escarabajo pelotero (31 de diciembre de 2026)

El especial propio de Villa del Parque: `?prueba=pelotero` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-pelotero`. Falta que lo vea el dueño del juego.

- Es de ingenio. **Hay que empujar los soretes hasta las cuevas**: el escarabajo sólo empuja, de a uno, y no puede tirar.
- Cuatro jardines, con una, dos, dos y tres bolas, y tres monedas en cada uno.
- **Se puede deshacer** todo lo que uno quiera, o empezar el jardín de nuevo. Si una bola quedó trabada, la bichóloga
  avisa; y tres veces por vuelta, la lupa muestra el empujón que sigue.
- **Se juega** con las flechas, o arrastrando la bola con el mouse o el dedo: el escarabajo va solo a ponerse detrás.
  Tocando un lugar, camina hasta ahí.
- Se pierde si pasan seis minutos y se hace de noche.
- Las estrellas salen de los empujones de más sobre la solución más corta: tres, con hasta diez; dos, con hasta treinta
  (`src/pelotero/peloteroTuning.ts`). La prueba comprueba que cada jardín tenga solución y cuál es la más corta.
- Mecánica en `src/pelotero`, escena en `src/scenes/PeloteroScene.ts` y arte en `scripts/pelotero` (`npm run pelotero`).

## Nivel especial: el pingüino escapista (31 de diciembre de 2026)

El especial propio de Villa Devoto: `?prueba=pinguino` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-pinguino`. Falta que lo vea el dueño del juego.

- Es de ingenio y por turnos. **Hay que encerrar al pingüino con montones de nieve**: por cada montón, él da un paso
  hacia el borde más cercano. No pisa los soretes congelados que ya hay en el hielo.
- Cuatro pistas, cada una con menos soretes que la anterior (26, 22, 19 y 16), armadas al azar en cada vuelta. **Siempre
  se pueden ganar**: antes de mostrarlas, el juego busca una manera de encerrarlo.
- Si se escapa, se prueba otra vez en la misma pista. A la tercera, se pierde; también si pasan cinco minutos.
- Hay tres monedas por pista: se juntan poniéndoles nieve encima, aunque ese montón no sea el que más conviene.
- **Se juega** con el mouse o el dedo, o con las flechas y espacio. Tres veces por vuelta, la ayuda (L) marca un lugar que
  sirve; si ya no hay forma, avisa y no se gasta.
- Las estrellas: tres si no se escapó nunca, dos si se escapó una vez, una si fueron dos (`src/pinguino/pinguinoTuning.ts`).
- Mecánica en `src/pinguino`, escena en `src/scenes/PinguinoScene.ts` y arte en `scripts/pinguino` (`npm run pinguino`).

## Nivel especial: los pichones saltarines (31 de diciembre de 2026)

El especial propio de Monte Castro: `?prueba=pichones` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-pichones`. Falta que lo vea el dueño del juego.

- Los pichones de pterodáctilo se tiran del risco y todavía no vuelan. **Hay que llevar la cama elástica adonde cae cada
  uno**: rebotan en tres lugares marcados y llegan al nido.
- Tres tandas, de 8, 10 y 12 pichones. Los gordos (celestes) saltan más alto y tardan más; los rápidos (naranjas), al
  revés. Las caídas se reparten para que **siempre se llegue a todas**.
- También caen soretes, que hay que dejar pasar, y diez monedas, que conviene atajar.
- Seis vidas para toda la vuelta: se va una por pichón que se cae y por sorete atajado.
- **Se juega** con el mouse o el dedo, o con las flechas.
- Las estrellas: tres con un tropiezo o ninguno, dos hasta con tres, una con más (`src/pichones/pichonesTuning.ts`).
- Mecánica en `src/pichones`, escena en `src/scenes/PichonesScene.ts` y arte en `scripts/pichones` (`npm run pichones`).

## Nivel especial: el rayo rebotador (31 de diciembre de 2026)

El especial propio de Villa Real: `?prueba=espejos` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-espejos`. Falta que lo vea el dueño del juego.

- Es de ingenio y sin apuro. **Un rayo de sol entra por la ventana y hay que girar los espejos para que prenda todas las
  lamparitas a la vez.** Los espejos verdes son de vidrio: el rayo sigue de largo y además rebota. Los soretes lo tapan.
- Cinco salas al azar, que piden 2, 3, 4, 4 y 5 giros. **Siempre se pueden resolver**: el juego prueba todas las maneras
  de poner los espejos antes de mostrarlas.
- En cada sala hay ocho giros más de los que hacen falta. Si se terminan, la sala vuelve a empezar; a la tercera vez se
  pierde. También si pasan cinco minutos.
- Hay dos monedas por sala: se juntan cuando les pasa el rayo. Alcanzan los giros para las dos.
- **Se juega** con el mouse o el dedo, o con las flechas y espacio. Tres veces por vuelta, la ayuda (L) marca un espejo
  que hay que girar.
- Las estrellas: tres con hasta diez giros de más en toda la vuelta, dos con hasta veinte, una con más
  (`src/espejos/espejosTuning.ts`).
- Mecánica en `src/espejos`, escena en `src/scenes/EspejosScene.ts` y arte en `scripts/espejos` (`npm run espejos`).

## Nivel especial: el cajón de la ferretera (31 de diciembre de 2026)

El especial propio de Liniers: `?prueba=cajon` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-cajon`. Falta que lo vea el dueño del juego.

- Es de ingenio y sin reloj. **Se cambian de lugar dos piezas vecinas para alinear tres iguales**, y así se junta lo que
  pide cada vecino: la canilla que gotea, el portón trabado, la cucha del perro y la calesita.
- Alineando cuatro o más queda un **taladro**: cuando esa pieza se alinea, se lleva toda su fila y su columna.
- **Los soretes no se mueven**: se van cuando se alinea algo al lado. También están en el pedido, así que hay que sacarlos.
- Un cambio que no alinea nada vuelve solo y no gasta. Si no queda ninguno posible, el cajón se sacude.
- Cada pedido tiene sus movimientos (16, 17, 22 y 25). Si se terminan, el pedido vuelve a empezar; a la tercera vez se
  pierde.
- Hay dos monedas por pedido, pegadas a una pieza.
- **Se juega** arrastrando con el mouse o el dedo, tocando una pieza y después la de al lado, o con las flechas y espacio.
  Después de siete segundos quieto, el juego marca un cambio que sirve.
- Las estrellas: tres si sobran 24 movimientos en toda la vuelta, dos si sobran 12, una con menos
  (`src/cajon/cajonTuning.ts`).
- Mecánica en `src/cajon`, escena en `src/scenes/CajonScene.ts` y arte en `scripts/cajon` (`npm run cajon`).

## Nivel especial: las tazas locas (31 de diciembre de 2026)

El especial propio de Parque Avellaneda: `?prueba=tazas` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-tazas`. Falta que lo vea el dueño del juego.

- Es de atención. **Se ve quién viaja en cada taza giratoria, bajan las tapas, las tazas se mezclan y hay que destapar las
  de los chicos.** Las tazas son todas iguales y nunca saltan: siempre se pueden seguir con la vista.
- Ocho rondas, de tres a seis tazas, cada vez con más pases y más rápidos. Más adelante cambian dos pares a la vez, y a
  veces gira toda la plataforma.
- Destapar una vacía o la de un sorete cuesta un globo. Hay tres en toda la vuelta.
- **La yapa:** encontrados los chicos, se puede destapar una taza más, gratis, a ver si está la moneda. Hay una por ronda.
- **Se juega** con el mouse o el dedo, o con las flechas y espacio. Para elegir no hay apuro.
- Las estrellas: una por cada globo que queda (`src/tazas/tazasTuning.ts`).
- Mecánica en `src/tazas`, escena en `src/scenes/TazasScene.ts` y arte en `scripts/tazas` (`npm run tazas`).

## Nivel especial: la pista de autitos (1 de enero de 2027)

El especial propio de Villa Riachuelo: `?prueba=pista` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-pista`. Falta que lo vea el dueño del juego.

- Se maneja un autito de pista con un solo botón: **apretado acelera, suelto frena.** El que entra muy rápido a una curva
  se va de cola y, si insiste, se cae de la pista.
- Tres circuitos (el óvalo, la maní y la víbora), de cuatro vueltas cada uno. Hay cinco autitos para toda la carrera y una
  pila por circuito.
- **Los soretes a cuerda** cruzan la pista desde el segundo circuito: esperan a un costado y pasan de golpe. Hay que
  calcular cuándo.
- Una vuelta rápida vale una moneda. El tiempo que hay que bajar se ve arriba.
- **Se juega** con el mouse, el dedo, espacio o las flechas.
- Las estrellas: una por llegar, otra por caerse una vez como mucho y otra por seis vueltas rápidas
  (`src/pista/pistaTuning.ts`).
- Los circuitos están en `src/pista/circuitos.json`: el arte y la mecánica salen de los mismos puntos. Si se mueve una
  curva, hay que volver a correr `npm run pista` y `npm run online:rules`.
- Mecánica en `src/pista`, escena en `src/scenes/PistaScene.ts` y arte en `scripts/pista` (`npm run pista`).

## Nivel especial: el enredo de cables (1 de enero de 2027)

El especial propio de Villa Soldati: `?prueba=cables` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-cables`. Falta que lo vea el dueño del juego.

- Hay que **unir cada aparato con el enchufe de su color** sin que los cables se crucen. Cada color tiene además una
  figurita, para quien no los distingue.
- Son siete tableros, de 4 × 4 a 7 × 7. Desde el tercero hay **soretes**: por ahí no pasa ningún cable.
- Pasar por arriba de otro cable lo corta. Volver sobre los pasos lo recoge.
- **Tres fusibles.** Si se acaba el tiempo salta uno y, a cambio, la que arregla todo deja tendido un cable.
- Resolver un tablero antes de la mitad del tiempo y sin ayuda vale una moneda.
- Las estrellas: una por cada fusible que queda al final.
- **Se juega** arrastrando con el mouse o el dedo, o con las flechas y espacio.
- Los tableros están en `src/cables/cablesTuning.ts`, dibujados con letras. Cada vez salen girados y con otros colores. Las
  pruebas controlan que cada uno tenga una sola solución que llene el tablero, pero para ganar alcanza con unir todo.
- Mecánica en `src/cables`, escena en `src/scenes/CablesScene.ts` y arte en `scripts/cables` (`npm run cables`).

## Nivel especial: el cantero mágico (1 de enero de 2027)

El especial propio de Flores: `?prueba=cantero` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-cantero`. Falta que lo vea el dueño del juego.

- Con cada movimiento **se corren todas las plantas juntas**, y dos iguales que se chocan se juntan y crecen: semilla,
  brote, pimpollo, margarita, tulipán, rosa y girasol. Después de cada movimiento aparece una planta chica.
- Son cuatro canteros. Hay que llegar al tulipán, dos veces a la rosa y, en el último, al girasol.
- **El agua cuenta los movimientos**, no el tiempo: se puede pensar tranquilo.
- Desde el segundo cantero caen **soretes**, que se corren con lo demás y ocupan lugar. Si algo crece al lado de uno, lo
  vuelve abono y da una moneda.
- **Tres regaderas.** Si se acaba el agua o no queda ningún movimiento se gasta una y, a cambio, se van los soretes y la
  mitad más chica de las plantas.
- Las estrellas: una por cada regadera que queda al final.
- **Se juega** con las flechas o arrastrando con el mouse o el dedo.
- Los canteros están en `src/cantero/canteroTuning.ts`. Medido con jugadores simulados: moviendo al azar se gana 1 de cada
  12 veces y pensando un poco, 7 de cada 8. Con personas no se midió.
- Mecánica en `src/cantero`, escena en `src/scenes/CanteroScene.ts` y arte en `scripts/cantero` (`npm run cantero`).

## Nivel especial: los clavados de la abuela (1 de enero de 2027)

El especial propio de Floresta: `?prueba=clavados` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-clavados`. Falta que lo vea el dueño del juego.

- **Se juega con un solo botón.** Apretar hace saltar del trampolín; dejarlo apretado la hace bolita y gira rápido; soltarlo
  la estira y casi no gira. Hay que soltar a tiempo para que entre al agua de cabeza.
- Son ocho saltos, cada vez más altos. Piden media vuelta, una y media o dos y media.
- Desde el tercero hay **soretes flotando** en salvavidas: hay que elegir el momento para no caerles encima.
- Entrar bien derecha es un salto perfecto y da una moneda. Dar una vuelta de más suma puntos.
- En los tres primeros saltos, una sombra en el agua muestra cómo entraría si se estira en ese momento.
- **Tres gorras.** Se pierde una por panzazo, por vueltas de menos o por caer sobre un sorete, y el salto se repite.
- Arriba se puede esperar 12 segundos: después suena el silbato y salta igual.
- Las estrellas: una por cada gorra que queda al final.
- Los números están en `src/clavados/clavadosTuning.ts`. Medido con jugadores simulados: a los ponchazos no se gana nunca;
  errándole una décima de segundo al soltar se gana casi siempre, y con un error de quince centésimas, 8 de cada 10 veces. Con
  personas no se midió.
- Mecánica en `src/clavados`, escena en `src/scenes/ClavadosScene.ts` y arte en `scripts/clavados` (`npm run clavados`).

## Nivel especial: la prueba de sonido (1 de enero de 2027)

El especial propio de Vélez Sarsfield: `?prueba=recital` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-recital`. Falta que lo vea el dueño del juego.

- **Es un rompecajas.** La guitarra va y viene abajo y hace rebotar una púa que rompe las cajas que tapan el escenario. Según
  dónde pega en la guitarra, sale para ese lado.
- Son tres pilas de cajas: el cartón se rompe de un golpe, el baúl de dos y el bombo no se rompe nunca.
- Algunas cajas sueltan algo: una **moneda**, un **parlante** que multiplica las púas o un **sorete** que, si se toca, achica la
  guitarra un rato.
- **Cuatro púas.** Se pierde una cuando se cae la última que queda en juego.
- Si pasan seis segundos sin romper nada, el público rompe una caja, para que nadie se quede trabado al final.
- Las estrellas: una por cada púa que queda, hasta tres.
- Los números están en `src/recital/recitalTuning.ts`. Medido con jugadores simulados: paseando la guitarra sin mirar no se gana
  nunca; con un error chico se gana siempre, y con uno de 12 píxeles, 8 de cada 10 veces. Dura un poco más de dos minutos. Con
  personas no se midió.
- Mecánica en `src/recital`, escena en `src/scenes/RecitalScene.ts` y arte en `scripts/recital` (`npm run recital`).

## El invierno (2 de enero de 2027)

La quinta ambientación terminada. Falta que la vea el dueño del juego.

- Está en nueve niveles: el 3 de Villa Lugano, Retiro, Constitución, Almagro, Villa Urquiza, Villa General Mitre y Villa
  Soldati, y el 1 y el 3 de Villa Devoto, donde además nieva. Cinco cambiaron de nombre («Invierno en los monoblocks»,
  «Escarcha en la barranca», «Helada en la plataforma», «Frío de otro planeta» y «Pilas para el invierno»).
- Sol frío, árboles pelados, bufandas y vaho al respirar. Los charcos están congelados y patinan más que los de agua: no
  ensucian ni sacan vidas, y nunca están pegados a un sorete. Con las botas de lluvia no se patina.
- Números en `src/world/winter.ts`; lo que se ve, en `src/systems/WinterSystem.ts`; los charcos, en `src/systems/Puddles.ts`
  (los mismos lugares que con lluvia); las bufandas, en `CrowdSystem`. Arte: `npm run invierno`.
- Para probarlo en cualquier nivel: `?env=winter`. Al publicar con el modo en línea hay que aplicar la migración nueva de reglas.

## La lluvia (2 de enero de 2027)

La cuarta ambientación terminada, después del día, la noche y el otoño. Falta que la vea el dueño del juego.

- Está en diez niveles, repartidos por la campaña: el 3 de La Boca, Puerto Madero, San Cristóbal, Nueva Pompeya, Núñez,
  Villa Ortúzar, La Paternal, Villa Santa Rita y Floresta, y el 1 de Coghlan. Cuatro cambiaron de nombre («Olavarría bajo la
  lluvia», «Goteras en el zaguán», «Se viene la creciente» y «El aguacero embrujado»).
- Cielo nublado, faroles prendidos, gotas en tres capas, salpicaduras, charcos y gente con paraguas. Cada tanto, un
  refusilo suave detrás de las casas (sin destellos fuertes) y un trueno lejano. La lluvia se oye bajito y calla en la pausa.
- Los charcos hacen patinar un momento: no ensucian, no sacan vidas ni cortan la racha. Nunca están pegados a un sorete, a un
  árbol ni en la calle. Con las botas de lluvia, o con el personaje al que el agua no le hace nada, no se patina.
- Números y reglas en `src/world/rain.ts`; lo que se ve, en `src/systems/RainSystem.ts`; los charcos del nivel, en
  `placePuddles` (`src/world/LevelGenerator.ts`), con su propia semilla: no mueven el resto del nivel. Arte: `npm run lluvia`.
- Para probarla en cualquier nivel: `?env=rain`. Al publicar con el modo en línea hay que aplicar la migración nueva de reglas.

## El final de la campaña: el desfile (2 de enero de 2027)

Al completar los 48 barrios (y atender, o no, la última llamada), la ciudad desfila por la avenida: `?prueba=desfile`
(en desarrollo o con `&debug`). Falta que lo vea el dueño del juego.

- Con el Obelisco de fondo, pasa la carroza con el sorete de oro y quien juega festejando arriba; detrás, alguien de
  cada barrio con su nombre, en el orden de la campaña (`src/data/desfile.ts`). Arriba se cuenta lo logrado.
- Se vuelve a ver desde los récords, con el botón «VER EL DESFILE», que aparece sólo con los 48 completos.
- La pantalla de récords ahora va por páginas de seis barrios: con 48 no entraba.
- Escena en `src/scenes/DesfileScene.ts` y arte en `scripts/desfile`: `npm run desfile` y `npm run desfile:gente` (esta junta
  dibujos de `npm run gente`: hay que volver a correrla si cambia alguno de los que desfilan).

## Nivel especial: la supervecina (1 de enero de 2027)

El especial propio de Villa Luro: `?prueba=supervecina` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-supervecina`. Falta que lo vea el dueño del juego.

- **Es un juego de naves.** La supervecina vuela por el cielo de la ciudad y las pompas de jabón le salen solas: hay que
  ponerse a la altura de los malos y esquivar lo que tiran.
- Son tres tandas y el **Doctor Puaj**, en su inodoro volador. Hay soretes con alas, soretes con casco (aguantan cuatro
  pompas), soretes en cohete (avisan y salen derecho) y palomas con antiparras, que tiran.
- Los **gatos** que pasan colgados de un globo se rescatan tocándolos: cada uno es una moneda.
- Hay **dos superestornudos**, que limpian toda la pantalla: con clic, con espacio o con el botón del pañuelo.
- Con el dedo se arrastra desde cualquier lado, así la mano no la tapa.
- **Cuatro corazones.** Después de un golpe titila dos segundos y no le pasa nada.
- Las estrellas: una por cada corazón que queda, hasta tres.
- Los números están en `src/supervecina/supervecinaTuning.ts`. Medido con jugadores simulados: quieta no se gana nunca, paseando
  sin mirar se gana 1 de cada 24 veces y mirando se gana siempre. Dura unos dos minutos. Con personas no se midió.
- Mecánica en `src/supervecina`, escena en `src/scenes/SupervecinaScene.ts` y arte en `scripts/supervecina`
  (`npm run supervecina`).

## Nivel especial: la defensa del castillo (31 de diciembre de 2026)

El especial propio de Chacarita: `?prueba=castillo` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-castillo`. Falta que lo vea el dueño del juego.

- Un ejército de soretes marcha hacia la puerta. **Se mantiene apretado para cargar la catapulta y se suelta para tirar**
  una pompa de jabón: los puntitos muestran por dónde va. La carga sube, baja y vuelve a subir.
- Tres oleadas. Los soldados y los corredores caen con una pompa; el del paraguas aguanta dos; a los de los globos hay que
  pegarles en el aire, y el general del final aguanta cuatro.
- **A las vecinas que vuelven a casa no hay que mojarlas.** La dragona sopla una vez por oleada y a ellas no las toca.
- La puerta aguanta cinco golpes; el del general vale por tres.
- **Se juega** con clic, con espacio o con el dedo; la dragona, con Q o tocándola.
- Tres estrellas, sin golpes ni vecinas mojadas; dos, con hasta dos fallas (`src/castillo/castilloTuning.ts`).
- Mecánica en `src/castillo`, escena en `src/scenes/CastilloScene.ts` y arte en `scripts/castillo` (`npm run castillo`).

## Nivel especial: el tesoro del baldío (31 de diciembre de 2026)

El especial propio de Villa Ortúzar: `?prueba=tesoro` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-tesoro`. Falta que lo vea el dueño del juego.

- Hay que **destapar todo el terreno menos los soretes enterrados**: cada número dice cuántos tiene pegados esa casilla.
- Tres terrenos (la islita, la bahía y la calavera), cada uno más grande. **Siempre se resuelven pensando**: antes de
  mostrarlos, el juego comprueba que no haga falta adivinar (`src/tesoro/deducir.ts`).
- La banderita sirve para marcar los soretes, y donde hay una no se cava. **El loro sopla** una casilla limpia, una vez por
  terreno. Al cuarto sorete desenterrado, o si se acaba el tiempo, se pierde.
- **Se juega** con clic y clic derecho; con flechas, espacio, E y Q; o tocando, con el botón de la banderita.
- Tres estrellas, sin desenterrar ninguno; dos, con uno (`src/tesoro/tesoroTuning.ts`).
- Mecánica en `src/tesoro`, escena en `src/scenes/TesoroScene.ts` y arte en `scripts/tesoro` (`npm run tesoro`).

## Nivel especial: la barredora redonda (31 de diciembre de 2026)

El especial propio de Parque Chas: `?prueba=barredora` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-barredora`. Falta que lo vea el dueño del juego.

- La barredora **anda sola, siempre para el mismo lado**, por tres calles redondas. Lo único que se elige es doblar en
  la próxima esquina, para adentro o para afuera; el botón da un ratito de turbo.
- Tres vueltas (Berlín, Dublín y Londres): hay que barrer todos los soretes antes de que se acabe el tiempo. Desde la
  segunda anda suelto un perrito que deja más.
- **Los taxis perdidos vienen de frente** y también doblan: avisan con el guiño, y nunca se cruzan tan cerca que no quede
  una esquina para escapar. Al sexto choque se termina.
- **Se juega** con flechas o mouse y espacio o clic, o con el joystick y el botón en el celular.
- Tres estrellas, con un choque a lo sumo; dos, hasta tres (`src/barredora/barredoraTuning.ts`).
- Mecánica en `src/barredora`, escena en `src/scenes/BarredoraScene.ts` y arte en `scripts/barredora`
  (`npm run barredora`).

## Nivel especial: el arreo de la facultad (30 de diciembre de 2026)

El especial propio de Agronomía: `?prueba=arreo` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-arreo`. Falta que lo vea el dueño del juego.

- Sos la **perra ovejera**: las vacas escapan para el lado contrario, así que hay que darles la vuelta y empujarlas por
  la manga hasta el corral. El botón ladra y las de cerca salen corriendo.
- Tres tandas, de tres, cuatro y cinco animales, cada una con su reloj. La marrón es mañera y hay que arrimarse; los
  terneros disparan enseguida.
- **Van dejando soretes por todo el potrero**: la perra que pisa uno patina un rato. Hay una moneda por vaca guardada.
- **Se juega** con flechas o mouse y espacio o clic, o con el joystick y el botón en el celular.
- Tres estrellas, pisando hasta uno; dos, hasta cuatro (`src/arreo/arreoTuning.ts`).
- Mecánica en `src/arreo`, escena en `src/scenes/ArreoScene.ts` y arte en `scripts/arreo` (`npm run arreo`).

## Nivel especial: el metegol del club (30 de diciembre de 2026)

El especial propio de Villa Pueyrredón: `?prueba=metegol` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-metegol`. Falta que lo vea el dueño del juego.

- La mesa, desde arriba: **sos los rojos y atacás para la derecha**. Gana el que hace cuatro goles.
- Se elige una altura y cada varilla propia lleva ahí al jugador que tenga más cerca; el botón patea. Con la punta del
  pie sale cruzada. La pelota que va para el otro arco pasa entre los propios, que levantan los pies.
- El rival se pone más despierto con cada gol que le hacés; el arquero es medio dormido.
- **Una paloma tira soretes en la mesa**: la pelota que los pisa se embarra y va lenta un rato. También aparecen monedas.
- **Se juega** con flechas o mouse y espacio o clic, o con el joystick y el botón en el celular.
- Tres estrellas, recibiendo hasta un gol; dos, si te hacen dos o tres (`src/metegol/metegolTuning.ts`).
- Mecánica en `src/metegol`, escena en `src/scenes/MetegolScene.ts` y arte en `scripts/metegol` (`npm run metegol`).

## Nivel especial: el flipper de la estación (29 de diciembre de 2026)

El especial propio de Coghlan: `?prueba=flipper` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-flipper`. Falta que lo vea el dueño del juego.

- Es un flipper de verdad, con su física: resorte, dos flippers, campanas que rebotan y un túnel.
- **Con las cuatro letras de TREN prendidas se levanta la barrera**, y la bolita que entra al túnel hace salir un tren.
  Son tres trenes: el primero arranca con dos letras prendidas, el segundo con una y el tercero con ninguna.
- Los soretes frenan la bolita y se van. Hay seis bolitas; la que se pierde enseguida vuelve una vez.
- **Se juega** con las flechas, con clic de cada lado o tocando cada mitad de la pantalla.
- Se gana despachando los tres; dos estrellas, perdiendo hasta dos bolitas; tres, hasta una (`src/flipper/flipperTuning.ts`).
- Mecánica en `src/flipper`, escena en `src/scenes/FlipperScene.ts` y arte en `scripts/flipper` (`npm run flipper`).

## Nivel especial: el árbol de las pelotas (29 de diciembre de 2026)

El especial propio de Saavedra: `?prueba=pelotas` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-pelotas`. Falta que lo vea el dueño del juego.

- Todas las pelotas perdidas del parque cuelgan del mismo árbol, y se bajan a pelotazos: tres iguales juntas caen, con
  todo lo que colgaba de ellas y los soretes que tocaban. Son tres árboles, cada uno con más clases y más soretes.
- **La rama se dobla con el tiempo** y sube un poco con cada cosa que cae: si la copa toca la línea, se pierde.
- Las pelotas rebotan en los costados; una guía de puntos muestra dónde va a quedar. Desde el segundo árbol cruza una
  paloma que se lleva la pelota que la toca. Las últimas tres caen solas.
- **Se juega** apuntando con el mouse y haciendo clic, arrastrando el dedo y soltándolo, o con las flechas y el espacio.
  Tocar el canasto (o la flecha de abajo) cambia la pelota por la que sigue.
- Se gana bajando los tres; dos estrellas, en 150 segundos; tres, en 95 (`src/pelotas/pelotasTuning.ts`).
- Mecánica en `src/pelotas`, escena en `src/scenes/PelotasScene.ts` y arte en `scripts/pelotas` (`npm run pelotas`).

## Nivel especial: la pesca con imán (29 de diciembre de 2026)

El especial propio de Núñez: `?prueba=iman` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-iman`. Falta que lo vea el dueño del juego.

- Desde el muelle se tira un imán gigante para sacar la chatarra del río: son tres tiradas, cada una más honda.
- **Bajando** se esquiva a los peces y a los soretes: al tercer golpe el imán vuelve para arriba, y si llega al fondo
  agarra lo grande que haya (la bici, la heladera o el robot).
- **Subiendo** se pega todo lo que toca, hasta catorce cosas. Los peces no molestan, pero un sorete hace soltar lo
  último que se pegó.
- **Se juega** llevando el imán con el dedo, el mouse o las flechas. Un toque o el espacio tira el imantazo, que atrae
  lo que está cerca y se carga cada 3 segundos.
- Se gana con 65 kilos; dos estrellas, con 105; tres, con 140 (`src/iman/imanTuning.ts`).
- Mecánica en `src/iman`, escena en `src/scenes/ImanScene.ts` y arte en `scripts/iman` (`npm run iman`).

## Nivel especial: el frontón (29 de diciembre de 2026)

El especial propio de Almagro: `?prueba=fronton` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-fronton`. Falta que lo vea el dueño del juego.

- Las palomas dejaron la pared llena de soretes y hay que limpiarla a pelotazos, con una paleta: se corre de un lado al
  otro para que no se escape la pelota. Con la punta de la paleta sale cruzada; con el medio, derecha.
- **El paletazo**: apretar el botón justo antes de pegarle la manda más fuerte, y atraviesa los soretes en vez de rebotar.
- Los soretes secos necesitan dos pelotazos. Cuando quedan cuatro, la paleta apunta un poco sola, para que el final no canse.
- Cada tanto pasa una paloma: lo que larga hace patinar, y un pelotazo la espanta y da una moneda.
- Son tres paredes, con la pelota cada vez más rápida. Cinco pelotas perdidas o que se acabe el turno, y se termina.
- Tres estrellas con una pelota perdida como mucho; dos, con tres (`src/fronton/frontonTuning.ts`).
- Mecánica en `src/fronton`, escena en `src/scenes/FrontonScene.ts` y arte en `scripts/fronton` (`npm run fronton`).

## Nivel especial: el tranvía del barrio (29 de diciembre de 2026)

El especial propio de Caballito: `?prueba=tranvia` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-tranvia`. Falta que lo vea el dueño del juego.

- Se maneja el tranvía viejo por el barrio, visto de costado: a la derecha acelera, a la izquierda frena, y el botón toca la
  campana. Son ocho paradas en menos de dos minutos.
- El tranvía es pesado y tarda en frenar: una flechita celeste muestra hasta dónde llega si se frena ya. **Clavarlo en la
  marca amarilla** paga tres monedas; quedar cerca, una; y pasarse cuesta una de las cuatro vidas.
- Los gatos y las palomas se corren con la campana; el gato dormilón necesita dos campanazos. Llevarse uno por delante no lo
  lastima: el tranvía frena de golpe y se pierde una vida. Pasar un semáforo en rojo, también.
- **Los soretes en los rieles patinan**: por dos segundos el freno agarra menos de la mitad. Pasando despacio no pasa nada.
- Tres estrellas con cuatro clavadas y una vida perdida como mucho; dos, con dos y dos (`src/tranvia/tranviaTuning.ts`).
- Mecánica en `src/tranvia`, escena en `src/scenes/TranviaScene.ts` y arte en `scripts/tranvia` (`npm run tranvia`).

## Nivel especial: el minigolf del parque (28 de diciembre de 2026)

El especial propio de Parque Chacabuco: `?prueba=minigolf` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-minigolf`. Falta que lo vea el dueño del juego.

- Nueve hoyos vistos desde arriba: la recta, el codo, el arenero, el molino, las macetas, el puentecito, el perro curioso,
  la ese y el del campeón. Algunos salen dados vuelta, para que no sean siempre iguales.
- Con los costados se apunta; el botón larga la barra de la fuerza y otro toque le pega. Los puntitos muestran para dónde
  sale y el primer rebote.
- La pelota rebota en los canteros, las macetas, el perro y la puerta del molino, y se frena en la arena. **Los soretes y
  el agua la devuelven a donde estaba**, y el golpe cuenta.
- Cada hoyo tiene sus golpes; cada uno de más cuesta una de las cinco vidas. Con uno de más como mucho, tres estrellas;
  con dos, dos (`src/minigolf/minigolfTuning.ts`).
- Mecánica en `src/minigolf`, escena en `src/scenes/MinigolfScene.ts` y arte en `scripts/minigolf` (`npm run minigolf`).

## Nivel especial: guerra de espuma (28 de diciembre de 2026)

El especial propio de Boedo: `?prueba=espuma` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-espuma`. Es el primero de disparar, con espuma de carnaval. Falta que lo vea el dueño del juego.

- Los soretes se metieron en el corso y vienen marchando por la avenida, de lado a lado y cada vez más cerca. Hay que
  llenarlos de espuma antes de que lleguen al cordón. Cada toque del botón son tres chorritos.
- Son ocho pasadas en tres tandas: los comunes salen con un chorrito, los de galera con dos, y al final viene el Rey Momo,
  que aguanta veinte.
- Tiran bombitas de barro: se esquivan, se revientan con la espuma o las paran las vallas, que aguantan cuatro. Una
  salpicadura cuesta una vida, de cinco; si llegan al cordón, también, y retroceden.
- Una vez por pasada cruza la carroza: si se le acierta, tira monedas.
- Con dos golpes como mucho, tres estrellas; con tres, dos (`src/espuma/espumaTuning.ts`).
- Mecánica en `src/espuma`, escena en `src/scenes/EspumaScene.ts` y arte en `scripts/espuma` (`npm run espuma`).

## Nivel especial: se viene el agua (28 de diciembre de 2026)

El especial propio de Nueva Pompeya: `?prueba=inundacion` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-inundacion`. Es el primero de caños. Falta que lo vea el dueño del juego.

- Debajo de la calle hay una grilla de 7 × 4 caños torcidos. Hay que girarlos, un cuarto de vuelta por toque, para llevar la
  lluvia de la rejilla hasta la flecha que da al Riachuelo.
- El agua tarda un rato en llegar y después avanza caño por caño: el que ya tiene agua no se mueve. Si se derrama y no se
  arregla enseguida (el lugar titila), se inunda la calle: cuesta una vida, de cinco, y el agua vuelve a empezar.
- Son nueve aguaceros en tres tandas, con caminos de 7 a 13 caños. Desde la segunda hay caños tapados por un sorete:
  salen con tres toques.
- Si el agua pasa por los caños con moneda, se juntan. Armarlo antes de que llegue da más puntos.
- Con una inundación como mucho, tres estrellas; con tres, dos (`src/inundacion/inundacionTuning.ts`).
- Mecánica en `src/inundacion`, escena en `src/scenes/InundacionScene.ts` y arte en `scripts/inundacion` (`npm run inundacion`).

## Nivel especial: la milonga a oscuras (28 de diciembre de 2026)

El especial propio de Parque Patricios: `?prueba=milonga` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-milonga`. Es el primero de memoria. Falta que lo vea el dueño del juego.

- Los maestros bailan un camino por la pista, de 6 × 4 baldosas, y dejan las huellas. Se corta la luz y hay que repetirlo,
  un paso por toque. Cualquier otra baldosa tiene un sorete: cuesta una vida, de cinco, y ese queda a la vista.
- Son nueve temas en tres tandas, con caminos de 6 a 12 pasos. Desde la segunda, las huellas de atrás se van borrando.
- Con ESPACIO o el botón se prende la luz un ratito: hay tres en toda la noche. Si se acaba el tiempo del tema, cuesta una
  vida y vuelve a verse el camino.
- Con un error como mucho, tres estrellas; con tres, dos (`src/milonga/milongaTuning.ts`).
- Mecánica en `src/milonga`, escena en `src/scenes/MilongaScene.ts` y arte en `scripts/milonga` (`npm run milonga`).

## Nivel especial: los maniquíes del Once (27 de diciembre de 2026)

El especial propio de Balvanera: `?prueba=maniquies` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-maniquies`. Falta que lo vea el dueño del juego.

- Se cortó la luz en la galería, que se ve desde arriba: hay que juntar todos los botones del piso sin que te agarren
  los cuatro maniquíes con rueditas. Cada uno persigue a su manera y, cuantos menos botones quedan, más rápido van.
- Con las flechas o el joystick se camina; ESPACIO o el botón es un pique corto, que después descansa.
- Las cuatro perchas doradas prenden la luz y los asustan: al que tocás lo vestís y vuelve al probador.
- Tres sustos y se termina. Sin sustos, tres estrellas; con uno, dos (`src/maniquies/maniquiesTuning.ts`).
- Mecánica en `src/maniquies`, escena en `src/scenes/ManiquiesScene.ts` y arte en `scripts/maniquies` (`npm run maniquies`).

## Nivel especial: la cabina de señales (27 de diciembre de 2026)

El especial propio de Retiro: `?prueba=senales` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-senales`. Falta que lo vea el dueño del juego.

- Entran 24 trenes por una sola vía y hay que mandar cada uno al andén de su color y su dibujo, con tres cambios.
  Izquierda, arriba y abajo eligen el cambio; ESPACIO lo mueve. Con un tren encima, no se puede.
- Cada vez vienen más seguido. Hay expresos, que son rápidos y pagan doble, y cargueros, largos y lentos. Las palomas
  se posan en un cambio y lo traban: el primer toque las espanta.
- Tres errores y se termina. Sin errores, tres estrellas; con uno, dos (`src/senales/senalesTuning.ts`).
- Mecánica en `src/senales`, escena en `src/scenes/SenalesScene.ts` y arte en `scripts/senales` (`npm run senales`).

## Nivel especial: la grúa del puerto (27 de diciembre de 2026)

El especial propio de Puerto Madero: `?prueba=grua` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-grua`. Falta que lo vea el dueño del juego.

- Hay que cargar diez contenedores en la barcaza «Doña Flota» en 105 segundos. Las flechas mueven el carro, la carga
  se hamaca del cable y ESPACIO la suelta.
- La barcaza se mece y se inclina: si queda mucho más peso de un lado, se cae el de arriba. Los pesados cuentan doble.
  Más adelante sopla el viento (avisa antes) y las palomas empujan y ensucian la carga.
- Mil puntos por completarla, cien por contenedor perfecto y 25 por segundo que sobra: con 1600 y 2150, dos y tres
  estrellas (`src/grua/gruaTuning.ts`).
- Mecánica en `src/grua`, escena en `src/scenes/GruaScene.ts` y arte en `scripts/grua` (`npm run grua`).

## Nivel especial: la estatua viviente (27 de diciembre de 2026)

El segundo especial de Recoleta, en la feria de la plaza: `?prueba=estatua` (en desarrollo o con `&debug`) o, con la
llamada, `?prueba=llamada-estatua`. Falta que lo vea el dueño del juego.

- Como «un, dos, tres, cigarrillo cuarenta y tres»: con el ojo cerrado (nadie mira) uno se corre por el pedestal; con el
  ojo abierto, quieto. Las palomas apuntan mientras el público se distrae y lo suyo cae cuando ya mira.
- Cuando dejan una moneda en el sombrero, ESPACIO agradece con una reverencia. Más adelante hay dos palomas, y alguna
  cambia de lugar a último momento.
- Catorce miradas y cuatro vidas; un aplauso por mirada quieta y limpia y otro por agradecer: con 15 y 20, dos y tres
  estrellas (`src/estatua/estatuaTuning.ts`).
- Mecánica en `src/estatua`, escena en `src/scenes/EstatuaScene.ts` y arte en `scripts/estatua` (`npm run estatua`).

## Nivel especial: la sortija (27 de diciembre de 2026)

El tercer especial de Mataderos, a caballo: `?prueba=sortija` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-sortija`. Falta que lo vea el dueño del juego.

- Diez arcos con una argolla colgando, cada una a otra altura; desde la quinta suben y bajan, y la última, de oro, es
  más difícil y da más. Arriba y abajo mueven el palillo; derecha talonea e izquierda sujeta: despacio tiembla menos,
  pero hay que llegar a tiempo. ESPACIO salta fardos, vallas y soretes.
- Se gana con cinco argollas; con siete y nueve, dos y tres estrellas (`src/sortija/sortijaTuning.ts`).
- Mecánica en `src/sortija`, escena en `src/scenes/SortijaScene.ts` y arte en `scripts/sortija` (`npm run sortija`).
- Con éste, un barrio puede tener hasta tres especiales: las tarjetas se reparten el lugar y en el mapa va abajo.

## Nivel especial: el sapo (27 de diciembre de 2026)

El especial propio de Mataderos: el juego del sapo contra Doña Pancha, campeona de la pulpería. `?prueba=sapo` (en
desarrollo o con `&debug`) o, con la llamada, `?prueba=llamada-sapo`. Falta que lo vea el dueño del juego.

- Tres rondas de cinco tejos cada una. Izquierda y derecha apuntan; ESPACIO hace correr un aro por la mesa y ESPACIO
  otra vez suelta el tejo ahí. El pulso tiembla cada vez más.
- Los agujeros valen 10, 20 y 30; el molinete 50, si el aspa deja pasar; la boca del sapo 100. En cada ronda un sorete
  tapa un agujero y resta 10. En la segunda pasea un gato por la mesa y en la tercera el sapo cierra la boca.
- Se gana con más puntos que ella; dos y tres estrellas piden además un puntaje (`src/sapo/sapoTuning.ts`).
- Mecánica en `src/sapo`, escena en `src/scenes/SapoScene.ts` y arte en `scripts/sapo` (`npm run sapo`).

## Nivel especial: el correo aéreo (27 de diciembre de 2026)

El segundo especial de Villa Lugano, donde volaron los primeros aviones: `?prueba=correo` (en desarrollo o con
`&debug`) o, con la llamada, `?prueba=llamada-correo`. Falta que lo vea el dueño del juego.

- Se maneja un avioncito y se tiran encomiendas en paracaídas sobre 14 techos donde las esperan. Hay 20.
- La encomienda sale con el envión del avión y después la lleva el viento, que cambia por sectores (lo muestra la
  manga de arriba). Si se tira muy bajo, el paracaídas no llega a abrirse y se pierde. En las tres primeras, una marca muestra dónde caería.
- Chocar un techo o una bandada de palomas hace perder una encomienda, pero no termina el nivel.
- Estrellas: 7 entregas, 10 y 12. Caer justo en el medio suma puntos.
- El avión, los edificios y el aeródromo son inventados.
- Mecánica en `src/correo`, escena en `src/scenes/CorreoScene.ts` y arte en `scripts/correo` (`npm run correo`). Al
  publicarlo con el modo en línea hay que aplicar la migración nueva de reglas.

## Nivel especial: la carrera de rulemanes (27 de diciembre de 2026)

El segundo especial de Belgrano: `?prueba=rulemanes` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-rulemanes`. Falta que lo vea el dueño del juego.

- Una carrera de carritos de madera por la barranca, contra tres rivales. Se juega con un solo botón (o un dedo).
- Apretado, el carrito hace peso y agarra velocidad en las bajadas. Al soltar, salta: conviene en las subidas y antes
  de los soretes. Caer en bajada conserva la velocidad; caer en subida, la frena.
- Un sorete deja las ruedas pegajosas por un rato. Ni apretando siempre ni sin tocar nada se llega a tiempo.
- Estrellas: tres por ganar, dos por el segundo puesto y una por el tercero. Los rivales llegan a los 42, 48 y 56 s.
- La barranca, las monedas y los soretes cambian en cada carrera. Quienes corren llevan casco.
- Mecánica en `src/rulemanes`, escena en `src/scenes/RulemanesScene.ts` y arte en `scripts/rulemanes`
  (`npm run rulemanes`). Al publicarlo con el modo en línea hay que aplicar la migración nueva de reglas.

## Nivel especial: el último subte (26 de diciembre de 2026)

El segundo especial de San Nicolás: `?prueba=subte` (en desarrollo o con `&debug`) o, con la llamada,
`?prueba=llamada-subte`. Falta que lo vea el dueño del juego.

- El maquinista se durmió: hay que ir por los techos, con casco, de la cola a la cabina (12 vagones), en los 80
  segundos que faltan para la terminal. El cartel del comienzo aclara que en la vida real se viaja siempre adentro.
- Se corre y se salta de un vagón a otro. Las vigas y los ductos que vienen de frente se pasan cuerpo a tierra; los
  topes bajos, saltando. Una flecha avisa antes de que se vean. El tren va cada vez más rápido.
- En las curvas suena la baliza: quien no se tira al piso se va para atrás.
- Caerse, chocar o pisar un sorete no termina el nivel: se pierde tiempo. Nadie se lastima; si no llega, el tren
  frena contra unos colchones.
- Estrellas: llegar; llegar con 11 segundos de sobra; y con 22.
- Pasa por paradas con nombres de calles de verdad. Los trenes, la guarda de azulejos y los carteles son inventados.
- Mecánica en `src/subte`, escena en `src/scenes/SubteScene.ts` y arte en `scripts/subte` (`npm run subte`). Al
  publicarlo con el modo en línea hay que aplicar la migración nueva de reglas.

## Los objetos de la tienda

La lata de espinaca, el alfajor, el broche para la nariz y las botas de lluvia ya están (paso 4).
Para sumar otro: su renglón en `src/data/shop.ts`, sus números en `ITEM_TUNING`
(`src/config/balance.ts`), lo que hace en `src/scenes/GameScene.ts` y `npm run online:rules`.

## Los niveles especiales, en la campaña (26 de diciembre de 2026)

Idea aprobada por el dueño del juego: al completar un barrio suena el teléfono y alguien pide una
mano. Falta que la vea andando.

- Al menos uno por barrio, hasta tres (`src/data/especiales.ts`): la jauría en San Telmo, limpiavidrios en Monserrat, moto en Palermo, la carrera y el correo aéreo en Villa Lugano, el bote en La Boca y el picado en Versalles; en Belgrano, la danza del dragón y la carrera de rulemanes, en San Nicolás, el mozo y el último subte, en Recoleta, la exposición canina y la estatua viviente, en Mataderos, el sapo y la sortija, en Puerto Madero, la grúa del puerto, en Retiro, la cabina de señales, en Balvanera, los maniquíes del Once, en San Cristóbal, la mudanza de la milonga, en Constitución, las tortillas a la parrilla, en Barracas, la fábrica de galletitas, en Parque Patricios, la milonga a oscuras, en Nueva Pompeya, se viene el agua, en Boedo, la guerra de espuma, en Parque Chacabuco, el minigolf del parque, en Caballito, el tranvía del barrio, en Almagro, el frontón, en Villa Crespo, el atasco de Warnes, en Colegiales, el mercado de pulgas, en Núñez, la pesca con imán, en Saavedra, el árbol de las pelotas, en Coghlan, el flipper de la estación, en Villa Urquiza, la torre de helado, en Villa Pueyrredón, el metegol del club, en Agronomía, el arreo de la facultad, en Parque Chas, la barredora redonda, en Villa Ortúzar, el tesoro del baldío, en Chacarita, la defensa del castillo, en La Paternal, la pócima de la bruja, en Villa General Mitre, el alunizaje, en Villa Santa Rita, los colados del cumple, en Villa del Parque, el escarabajo pelotero, en Villa Devoto, el pingüino escapista, en Monte Castro, los pichones saltarines, en Villa Real, el rayo rebotador, en Liniers, el cajón de la ferretera, en Parque Avellaneda, las tazas locas, en Villa Riachuelo, la pista de autitos, en Villa Soldati, el enredo de cables, en Flores, el cantero mágico, en Floresta, los clavados de la abuela, en Vélez Sarsfield, la prueba de sonido, en Villa Luro, la supervecina y la pelea final, en San Telmo, el gato de la azotea, en Palermo, el barrilete, en Monserrat, la comparsa, en La Boca, pintar Caminito, y en Versalles, las bochas. Para sumar
  otro: una escena que extienda `EspecialScene`, su renglón en esa lista y su dibujo.
- Recorrido: barrio completo → llamada (`LlamadaScene`: aceptar o «ahora no») → especial → mapa. Queda
  en la pantalla del barrio (flecha arriba) y al lado de la medalla en el mapa, para repetirlo.
- Es optativo: perder o no jugarlo no frena el barrio que sigue. Quien ya tenía el barrio completo lo
  encuentra abierto.
- Reglas en `src/core/especiales.ts`: 20 monedas por estrella nueva y un tercio de lo juntado
  (`ESPECIAL_TUNING`); puntaje y récord propios, con ranking entre los perfiles del dispositivo.
- Online (26 de diciembre): ranking global de cada especial y monedas para los perfiles con cuenta,
  validados por el servidor ([ONLINE.md](ONLINE.md#los-niveles-especiales)). Al crear el proyecto de
  Supabase hay que aplicar también las migraciones `…_especiales.sql`, `…_historial_especiales.sql` y la última de reglas.
- Para probar: `?prueba=llamada` (moto), `?prueba=llamada-limpiavidrios`, `?prueba=llamada-paseaperros`, `?prueba=llamada-carrera`,
  `?prueba=llamada-bote`, `?prueba=llamada-inundacion`, `?prueba=llamada-espuma`, `?prueba=llamada-minigolf`, `?prueba=llamada-tranvia`, `?prueba=llamada-fronton`, `?prueba=llamada-atasco`, `?prueba=llamada-pulgas`, `?prueba=llamada-iman`, `?prueba=llamada-pelotas`, `?prueba=llamada-flipper`, `?prueba=llamada-helado`, `?prueba=llamada-metegol`, `?prueba=llamada-arreo`, `?prueba=llamada-barredora`, `?prueba=llamada-tesoro`, `?prueba=llamada-castillo`, `?prueba=llamada-pocima`, `?prueba=llamada-alunizaje`, `?prueba=llamada-colados`, `?prueba=llamada-pelotero`, `?prueba=llamada-pinguino`, `?prueba=llamada-pichones`, `?prueba=llamada-espejos`, `?prueba=llamada-cajon`, `?prueba=llamada-tazas`, `?prueba=llamada-pista`, `?prueba=llamada-cables`, `?prueba=llamada-cantero`, `?prueba=llamada-clavados`, `?prueba=llamada-recital`, `?prueba=llamada-supervecina`, `?prueba=llamada-picado` `?prueba=llamada-reina`, `?prueba=llamada-gato`, `?prueba=llamada-barrilete`, `?prueba=llamada-comparsa`, `?prueba=llamada-caminito`, `?prueba=llamada-bochas`, `?prueba=llamada-dragon`, `?prueba=llamada-mozo`, `?prueba=llamada-rulemanes`, `?prueba=llamada-correo`, `?prueba=llamada-sapo`, `?prueba=llamada-sortija`, `?prueba=llamada-estatua`, `?prueba=llamada-grua`, `?prueba=llamada-senales`, `?prueba=llamada-maniquies`, `?prueba=llamada-mudanza`, `?prueba=llamada-tortillas`, `?prueba=llamada-galletitas`, `?prueba=llamada-milonga`, `?prueba=llamada-subte` y `?prueba=llamada-exposicion`, en desarrollo o con `?debug`.
  A diferencia de `?prueba=moto`, guardan lo logrado.
