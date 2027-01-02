# Arte del juego

Acá van los **dibujos originales** del juego (ilustraciones grandes) y las guías
para pedirlos. El juego no los usa directamente: un conversor los limpia y los
lleva al tamaño del juego (cada tipo de dibujo tiene el suyo y su carpeta en
`public/assets/`: personajes, autos, animales, árboles, objetos y fondos).

**Lo que falta dibujar**, todo junto y con el pedido listo para pegar en el generador de
imágenes: [PEDIDOS.md](PEDIDOS.md).

## La estética: plastilina

La estética definitiva es la de `source/estetica-fondo.png` y
`source/estetica-fondo-con-pibe.png`: muñecos y maqueta de **plastilina**, con
textura y marcas de dedos, luz cálida de atardecer y colores porteños
(adoquines, baldosas, faroles, toldos a rayas, paredes descascaradas). Ya
están hechos así el pibe y las dos nenas (`source/pibe-plastilina-*.png`,
`piba-plastilina-*.png` y `skater-plastilina-*.png`), los autos, los animales,
los árboles, los objetos de la vereda, el piso, las casas, el cielo con la
ciudad lejana, los objetos de la tienda, los cruces con sus autos y semáforos,
la gente del barrio con sus perros, los demás personajes que se juegan, los
íconos, los botones táctiles, los efectos y el mapa de la ciudad (desde el piso
en adelante no salen de un dibujo: los modela un programa, ver "Las casas", "El
piso", "El cielo", "Los objetos simples", "El mapa de la ciudad", "La gente del
barrio y los perros" y "Personajes"). Con eso ya no queda nada en pixel art: lo
de antes sólo aparece si un dibujo no llega a bajar.

**En el juego los fondos van de frente**, no en perspectiva como en esas dos
imágenes: las fachadas se ven derechas y la vereda, como en el juego de ahora.
De las referencias se toman el material, la luz y los colores, no el ángulo.

## Resolución

El juego se diseña en una pantalla de **480×270 unidades (u)** y se dibuja con
la resolución real de la pantalla: en una de 1920×1080 cada unidad son 4
píxeles (**×4**); en las más grandes, hasta 6 (**×6**, 2880×1620). Para que un
dibujo se vea nítido tiene que tener **entre 4 y 6 píxeles por unidad**: el
mínimo es ×4 y lo ideal, ×6. Con menos, el juego lo agranda y se ve borroso.

## Fondos de frente

![Capas del fondo](guia-capas-fondo.png)

`guia-capas-fondo.png` es una captura del juego con cada capa marcada. Las
capas, de atrás para adelante (medidas en píxeles):

| Capa | Cómo es | En el juego | ×4 (mínimo) | ×6 (ideal) |
| --- | --- | --- | --- | --- |
| Cielo | Fijo, atrás de todo. Se ve arriba de las casas bajas y en las esquinas. Uno por ambiente: día, atardecer, noche y nublado. | 480 × 270 u | 1920 × 1080 | 2880 × 1620 |
| Ciudad lejana | Siluetas de edificios, cúpulas y tanques. Se mueve más lento que la calle y se repite a lo ancho. | 480 × 128 u | 1920 × 512 | 2880 × 768 |
| Casas | Una por imagen, de frente, con el cielo transparente y la base recta. | 124–244 u de ancho y 132 de alto; se ven los 128 u de abajo | 496–976 × 528 | 744–1464 × 792 |
| Vereda | Baldosas vistas desde arriba, en ángulo (como ahora), de 16 × 8 u (la grilla de las baldosas flojas). Se repite a lo ancho. | 86 u de alto | 344 de alto | 516 de alto |
| Cordón | El frente del cordón. Se repite a lo ancho. | 6 u | 24 | 36 |
| Calle | Adoquines. Se repite a lo ancho; los autos van aparte. | 50 u | 200 | 300 |
| Esquina (fin de cuadra) | La calle que cruza, con la senda peatonal, vista desde arriba. | 112 × 170 u | 448 × 680 | 672 × 1020 |
| Cruce con semáforo | Ochavas, calzada y senda. Los semáforos y los autos que cruzan van aparte ("Los objetos simples"). | 140 × 214 u | 560 × 856 | 840 × 1284 |

**Ya están todas** ("Las casas", "El piso" y "El cielo", más abajo): no hace falta
pedirlas.

### Las casas

Las 946 las modela un programa (25 de diciembre de 2026): `npm run fachadas`
(`scripts/fachadas/`), con el mismo material y la misma luz que el piso. Son frentes
de San Telmo, el centro, Versalles, La Boca, Palermo, Villa Lugano, Belgrano, San Nicolás, Recoleta, Mataderos, Puerto Madero, Retiro, Balvanera, San Cristóbal, Constitución, Barracas, Parque Patricios, Nueva Pompeya, Boedo, Parque Chacabuco, Caballito, Almagro, Villa Crespo, Colegiales, Núñez, Saavedra, Coghlan, Villa Urquiza, Villa Pueyrredón, Agronomía, Parque Chas, Villa Ortúzar, Chacarita, La Paternal, Villa General Mitre, Villa Santa Rita, Villa del Parque, Villa Devoto, Monte Castro, Villa Real, Liniers, Parque Avellaneda, Villa Riachuelo, Villa Soldati, Flores, Floresta, Vélez Sarsfield y Villa Luro, negocios, paredones y esquinas, cada uno de
día y de noche (con las luces prendidas), a ×4 y a ×6, en `public/assets/fachadas/`.

| Archivo de `scripts/fachadas/` | Qué tiene |
| --- | --- |
| `casas.mjs` | Cada casa: la lista de sus partes, de adelante hacia atrás |
| `boca.mjs` | Las de La Boca, con lo suyo: chapa acanalada, balcones y escaleras de madera, ropa tendida y cosas del puerto |
| `palermo.mjs` | Las de Palermo: hormigón, listones de madera, jardín vertical, bicis, cactus, neón y murales |
| `lugano.mjs` | Las de Villa Lugano: monoblocks, ladrillo hueco, venecitas, talleres con autos de carrera, cumbia y murales |
| `belgrano.mjs` | Las de Belgrano: portal, tejados y faroles del Barrio Chino, casas inglesas y casonas de las Barrancas |
| `nicolas.mjs` | Las de San Nicolás: el Obelisco, teatro, banco, cúpula, subte, galería, Tribunales y los negocios de Corrientes |
| `recoleta.mjs` | Las de Recoleta: palacio, embajada canina, gran hotel, museo, el gomero, la feria, la facultad gótica y los negocios paquetos |
| `mataderos.mjs` | Las de Mataderos: la recova, la feria criolla, el escenario, el corral con caballos, el museo criollo, el club y los negocios de campo |
| `madero.mjs` | Las de Puerto Madero: los docks, la grúa, el puente que gira, los veleros, el barco museo, la torre y los negocios del puerto |
| `retiro.mjs` | Las de Retiro: la estación, el andén, la cabina de señales, la terminal, la barranca y los negocios de viaje |
| `balvanera.mjs` | Las de Balvanera: el palacio, el mercado, la sala de ensayo, la calesita y los negocios del Once |
| `cristobal.mjs` | Las de San Cristóbal: el salón de la milonga, la sodería, la tornería, la imprenta, los bomberos, el cine y los negocios de barrio |
| `constitucion.mjs` | Las de Constitución: la estación al mar, la bailanta, la pensión, los colectivos, el mercado, el vagón y los negocios de paso |
| `barracas.mjs` | Las de Barracas: la fábrica de galletitas, el viaducto, la iglesia, los leones, el pasaje pintado, las flores, el candombe, los talleres y los negocios |
| `patricios.mjs` | Las de Parque Patricios: el taller de globos, la escuela, el museo de bichos, los juguetes, los robots, el gimnasio, las casitas, el salón y los negocios |
| `pompeya.mjs` | Las de Nueva Pompeya: el puente, el campanario, el corralón, la fábrica de lápices, la casa en pilotes, el aljibe, el conservatorio y los negocios |
| `boedo.mjs` | Las de Boedo: el taller de la murga, el radioteatro, los billares, la biblioteca, la fábrica de bombos, el cotillón, los cafés y los demás negocios |
| `chacabuco.mjs` | Las de Parque Chacabuco: la canchita bajo la autopista, el natatorio, la fuente del pato, el palomar, la casa del árbol, el merendero y los negocios para una tarde al sol |
| `caballito.mjs` | Las de Caballito: la cochera del tranvía, el mercado, el puente del trencito, los puestos del parque, la casa de los gatos y los negocios de colección |
| `almagro.mjs` | Las de Almagro: el frontón, el tambo, el teatrito, la escuela de circo, las casas del abanico y las mariposas, y los negocios de cosas lindas |
| `crespo.mjs` | Las de Villa Crespo: el taller, la campera gigante, el piano con claveles, la nube, el cohete, el elefante y los negocios |
| `colegiales.mjs` | Las de Colegiales: el mercado de pulgas, el estudio de cine, los silos, la cámara, la tetera, el dinosaurio, el pulpo, los cubos y los negocios de cosas viejas |
| `nunez.mjs` | Las de Núñez: el club de remo, el parlante gigante, el sumergible, la pecera, el cangrejo, la ola, el robot, el caracol y los negocios de agua y de música |
| `saavedra.mjs` | Las de Saavedra: el tronco, el topo, el hongo, la zapatilla, el búho, el cucú, la de la pelota en el techo, el polideportivo y los negocios de parque |
| `coghlan.mjs` | Las de Coghlan: la estación, la locomotora, la jirafa podada, la galera, el invernadero, el erizo, el piano, la tortuga y los negocios de jardín y de merienda |
| `urquiza.mjs` | Las de Villa Urquiza: el bandoneón, el salchicha, el cucurucho, la de ajedrez, el zapallo, el barquito de papel, la gallina, el club de la pista y sus negocios |
| `pueyrredon.mjs` | Las de Villa Pueyrredón: el ovillo, la oveja, la cama, la luna con gorro, la máquina de coser, el pulóver, el mate, el club del metegol y sus negocios |
| `agronomia.mjs` | Las de Agronomía: la colmena, el tractor, el silo, el choclo, la bota, la frutilla, el espantapájaros, el tambo de la facultad y sus negocios de granja |
| `chas.mjs` | Las de Parque Chas: la brújula, el mundo, el molino, la rosquilla, la valija, el platillo volador, la torre torcida, el laberinto y sus negocios para viajeros |
| `ortuzar.mjs` | Las de Villa Ortúzar: el galeón, el cofre, el loro, la isla, el tiburón, la botella, el cañón, el timón y sus negocios de piratas |
| `chacarita.mjs` | Las de Chacarita: el castillo, la dragona, el yelmo, la corona, el unicornio, el príncipe sapo, el escudo, la catapulta y sus negocios de caballeros |
| `paternal.mjs` | Las de La Paternal: la bruja, el caldero, el fantasma, el murciélago, la mansión torcida, la araña, la momia, la bola de cristal y sus negocios de magia |
| `mitre.mjs` | Las de Villa General Mitre: el marciano, Saturno, el astronauta, el satélite, el observatorio, el sol, el cometa, el módulo lunar y sus negocios espaciales |
| `rita.mjs` | Las de Villa Santa Rita: la torta, el regalo, la piñata, el bonete, el perrito de globo, el oso, el muffin, la caja sorpresa y sus negocios de cotillón |
| `parque.mjs` | Las de Villa del Parque: la vaquita, la oruga, el abejorro, el bicho bolita, el hormiguero, la luciérnaga, el grillo, el escarabajo y sus negocios para bichos |
| `devoto.mjs` | Las de Villa Devoto: el iglú, el pingüino, el muñeco de nieve, el oso polar, la morsa, la bola de cristal, el gorro de lana, el patín y sus negocios de invierno |
| `castro.mjs` | Las de Monte Castro: los dinosaurios, el mamut, el cascarón, el volcán, la cueva y sus negocios de la prehistoria |
| `real.mjs` | Las de Villa Real: la casa al revés, el cuadro, el ojo, la mano, la manzana, las escaleras, el bigote, el paraguas y sus negocios de lo que no existe |
| `liniers.mjs` | Las de Liniers: el martillo, la tenaza, el destornillador, el taladro, la lata de pintura, la carretilla, el casco, la cinta métrica y sus negocios de ferretería |
| `avellaneda.mjs` | Las de Parque Avellaneda: la vuelta al mundo, la montaña rusa, el autito chocador, la taza, el tobogán, el caballito, el pochoclo, el algodón de azúcar y sus negocios de kermés |
| `riachuelo.mjs` | Las de Villa Riachuelo: el bólido, la cubierta, la copa, el casco, el volante, el velocímetro, el semáforo de largada, el podio y sus negocios de carreras |
| `soldati.mjs` | Las de Villa Soldati: el lavarropas, la tele, la tostadora, la licuadora, el ventilador, la heladera, la radio, la plancha y sus negocios de aparatos |
| `flores.mjs` | Las de Flores: el girasol, la rosa, el tulipán, la margarita, la maceta, el cactus, el ramo, la campanilla y sus negocios de flores |
| `floresta.mjs` | Las de Floresta: la medalla, la antorcha, el silbato, el guante, la raqueta, el cronómetro, la pesa, la pileta y sus negocios de deportes |
| `velez.mjs` | Las de Vélez Sarsfield: la guitarra, la batería, la trompeta, el micrófono, el casete, las corcheas, el rockero, el xilofón y sus negocios de música |
| `luro.mjs` | Las de Villa Luro: el antifaz, el rayo, el puño, la capa, la cabina, el ¡PAF!, la guarida, el superperro y sus negocios para héroes |
| `piezas.mjs` | Revoque, ladrillos, puertas, ventanas, rejas y plantas |
| `frentes.mjs` | Vidrieras con toldo y cartel, portones, tejas, balcones, afiches y murales |
| `cosas.mjs` | La mercadería: panes, botellas, libros, herramientas, juguetes |
| `noche.mjs` | La noche: el tinte del juego, las luces de adentro y su resplandor en la pared |

- **Para cambiar o sumar una:** `npm run fachadas -- casona-rosa kiosco` hace sólo ésas y
  `-- --rapido`, una pasada de prueba con menos detalle.
- **Qué casas van en cada barrio:** `HOUSE_SETS`, en `src/data/houses.ts`.
- **Las medidas** (ancho, alto y tramos de pared lisa) las anota el generador en
  `src/data/houses.json`. Con eso el juego llena cada cuadra de esquina a esquina, sin
  huecos ni casas cortadas (`src/world/houses/housePlan.ts`), y sabe dónde entra una
  cartelera y por dónde trepa una lagartija.
- **Es sólo dibujo:** los niveles, las colisiones y los récords son los mismos.
- **Se bajan de a poco:** al empezar, las que se ven; las demás, a medida que se acercan.
  Hasta que llega su dibujo, cada casa es una pared lisa de su color.
- **Nada de marcas ni de diseños conocidos:** los negocios son inventados y la V azul de
  los hinchas de Vélez va sin escudo.
- En el borde derecho no va nada importante: la casa siguiente se monta hasta 3,5 u.
- **Para comparar con las de antes:** `?level=san-telmo-1&casas=pixel` (en desarrollo o con
  `?debug`).
- `tests/houses.test.ts` revisa los archivos, las medidas y cómo se llena cada cuadra.

**La medida:**

- Se ve la franja de abajo, de **128 u**: la base de las casas está en la línea
  de 128 u y lo que sobresale por arriba de la pantalla no se ve.
- **Proporciones** (decidido el 29 de noviembre de 2026, con el primer fondo por
  capas): las **reales**, las del pibe (42 u, un chico de 1,35 m): un metro son
  unas **31 u**. Una puerta de 2,2 m mide unas 68 u (274 px ×4, 411 px ×6) y una
  planta baja de 4 m, unas 124 u: en la franja de 128 u entran unos 4,1 m, así
  que una casa baja llena casi toda la franja, del cielo se ve apenas una tira y
  las casas de dos pisos quedan cortadas arriba. Es a propósito: el pibe tiene
  que verse como un chico. Con la escala de encuadre (23 u por metro) se veían
  las casas enteras, con el techo y el cielo, pero al lado de las puertas el
  pibe parecía de 1,83 m. La hoja de proporciones (abajo) sirve para
  chequearlo.

### Objetos sueltos

Cada uno es una imagen aparte, de frente y con fondo transparente, cortada justo
donde toca el piso. El juego los ubica y decide si el pibe pasa por delante o
por detrás.

| Qué | En el juego | ×4 | ×6 |
| --- | --- | --- | --- |
| Árbol (copa de ~46 × 50 u y tronco de ~16 × 82 u) | ~46 × 132 u | 185 × 530 | 280 × 800 |
| Farol | 16 × 82 u | 64 × 328 | 96 × 492 |
| Vecino adulto (1,7 m) | ~52 u de alto | 208 | 312 |
| Sorete común / gigante | ~16 × 10 u / ~30 × 24 u | 64 × 40 / 120 × 96 | 96 × 60 / 180 × 144 |

- Árboles, faroles, bolardos y carteles se apoyan en la línea de **209 u**,
  junto al cordón. Para los objetos chicos (bolardos, tachos, cajones,
  macetas), medilos contra el pibe en la guía.
- **No hay autos estacionados**: todos los autos de la calle circulan (ver
  "Vehículos", abajo).

### Objetos de la vereda de plastilina

La plantilla `source/urbanos/graficos-1.png` (árboles, faroles, tachos y
soretes) se separa con `npm run urbanos` (`scripts/urbanos/urbanos.json` dice
dónde está cada uno, su tamaño en el juego y, en los faroles, dónde está la
luz). Sale en dos atlas `.webp` (hace falta Python con Pillow):
`public/assets/urbanos/urbanos` (la vereda: se baja al abrir el juego, porque
está en el menú) y `frente` (las copas de primer plano: se bajan durante el
nivel).

- **Árboles de la vereda** (4): van en los lugares de los árboles de siempre,
  con la misma colisión. Son más grandes que los provisionales (5 a 6 m), así
  que cada árbol elige, entre los cuatro modelos y tres tamaños, uno que no
  tape los soretes, las monedas ni la misión que tiene cerca
  (`src/world/clayTrees.ts`, con la silueta que guarda el conversor).
- **Árboles de primer plano**: son las copas de los cuatro árboles de la
  vereda (las de los tres grandes venían cortadas a los costados y en la
  pantalla se veía el corte recto). El conversor les saca el tronco y las ramas
  (`"kind": "canopy"`) y las deja **fuera de foco** (`"blur"`, 2 por defecto):
  están pegadas a la cámara, y así tampoco se nota que el dibujo se agranda al
  triple. Cuelgan desde arriba de la pantalla, más grandes y más oscuras que en
  la vereda, con parallax y un vaivén leve; nunca bajan hasta donde se juega.
  En otoño se tiñen como los demás árboles y en invierno no hay. Los ajustes
  están en `FOREGROUND_TREES` (`src/data/urban.ts`).
- **Faroles** (4) y **tachos** (2): en los lugares de los de siempre. De noche
  la luz se prende donde está el farol del dibujo.
- **Soretes** (10): cada tipo de obstáculo (común, gigante, camuflado) conserva
  su huella y alterna entre dos dibujos parecidos según el lugar.
- **Falta**: árboles de otoño e invierno (pelados), el cartel de la parada
  de colectivo, y los árboles con **más resolución**: vinieron a 2 px por
  unidad (la mitad de lo mínimo para 1920×1080). Un árbol de 6 m mide 190 u:
  760 px de alto a ×4, 1140 a ×6.

### El piso

El piso no sale de ningún dibujo: `npm run suelo` (`scripts/suelo/`) lo modela con
cuentas. Cada pieza es un relieve (bordes redondeados, amasado, huellas de dedos) y un
color, iluminados con el mismo sol cálido de arriba a la izquierda. Así las baldosas
respetan justo la grilla del juego, cosa que a los generadores de imágenes les cuesta.
Tarda unos 15 segundos y deja todo en `public/assets/suelo/`, a ×4 y a ×6 (hace falta
Python con Pillow, para los `.webp`). El juego lo carga por el manifiesto
(`groundArt`, en `src/assets/manifest.ts`); si un archivo falta, queda el provisional.

| Archivo | Qué tiene |
| --- | --- |
| `vereda` | Baldosas de 16 × 8 u y el cordón. Se repite cada 320 u y vuelve a empezar en cada cuadra, como la grilla de las baldosas flojas |
| `calle` | Adoquines; se repite cada 320 u en todo el nivel |
| `cruce`, `final` | La calle que cruza (con semáforo, y la última): adoquines, senda, rampas con baldosas amarillas de botones y, al fondo, las copas de la cuadra siguiente |
| `detalles` | Tapas, remiendos, pozos, grietas, rejillas, papeles, cazuelas, baldosas levantadas por las raíces y hojas sueltas |
| `floja` | La baldosa floja, quieta y pisada |
| `hojas`, `hojas-tapa` | Los montones de hojas secas y las que tapan a medias al sorete camuflado |
| `pisados` | Los soretes pisados, con la suela marcada |

- **Para ajustar algo** (un color, el ancho de las juntas): los valores están arriba de
  todo en `scripts/suelo/generar-suelo.mjs`. `npm run suelo -- vereda` hace una sola
  pieza y `-- --rapido`, todas en 4 segundos con menos detalle, para ir probando.
- **Nada marrón** que no sea un sorete: la tierra de los pozos es gris a propósito.
- **Las flores caídas** toman el color del árbol que quedó en ese lugar (`fallenTints`,
  en `src/data/urban.ts`).
- El dibujo no cambia el nivel: los lugares, las colisiones y los récords son los mismos
  (`tests/ground.test.ts` revisa que las flojas y las tapas caigan justo en una baldosa).

### El cielo

`npm run cielo` (`scripts/cielo/`) modela el cielo y la ciudad lejana con el mismo
material y la misma luz que el piso (`scripts/plastilina/`). Tarda medio minuto y deja
todo en `public/assets/cielo/`.

| Archivo | Qué tiene |
| --- | --- |
| `dia`, `atardecer`, `noche`, `nublado` | Los cuatro cielos, estirados con los dedos. Van en una sola versión, a 2 píxeles por unidad: quedan apenas fuera de foco y no distraen |
| `ciudad`, `ciudad-noche` | Edificios, cúpulas, tanques, una iglesia y copas de árboles. Se repite cada 512 u y se mueve a 0,3 de la calle. De noche, con ventanas prendidas |
| `cosas` | Seis nubes, la luna, el sol y las estrellas, sueltas |

- **Dónde va cada cosa:** `src/world/sky/skyMath.ts` (las nubes, su viento, la luna, el
  sol y las estrellas, algunas titilan suave).
- **El color según el ambiente** (nubes rosadas al atardecer, violetas de noche): `LIGHT`,
  en `src/world/sky/skyView.ts`.
- **Para ajustar un cielo:** sus colores, de arriba al horizonte, están en `SKIES`, en
  `scripts/cielo/generar-cielo.mjs`. `npm run cielo -- dia` hace uno solo y
  `-- --rapido`, todos en 6 segundos con menos detalle.
- Si un tramo de fachadas trae su propio cielo (como el de Aguaribay), de día se ve ése.

### Los objetos simples

`npm run objetos` (`scripts/objetos/`) modela, con el mismo material, las piezas que se
arman con formas simples. Tarda unos segundos y deja un atlas por grupo en
`public/assets/objetos/`, a ×4 y a ×6.

| Atlas | Qué tiene |
| --- | --- |
| `iconos` | Los objetos de la tienda, la moneda con la huellita, las zapatillas del marcador, las estrellas, el candado, las medallas, los poderes y el resto de los íconos (`iconos.mjs`). Con el doble de detalle, porque algunos se ven agrandados |
| `controles` | Los botones de la pantalla táctil: la palanca, saltar, pausa y pantalla completa |
| `efectos`, `plaf` | Polvo, gotas, chispas, papel picado, hojitas, el globo de «!» y el «¡PLAF!» (`efectos.mjs`) |
| `olor`, `moscas` | Los hilitos de olor y las moscas, con su movimiento |
| `monedas` | La moneda de la vereda, girando |
| `basura` | El papel, la lata y la botella de la misión |
| `calle` | Las bolsas de consorcio, la parada, el kiosco de diarios y el cartel de esquina: el poste y la chapa vacía en once anchos (el nombre de la calle lo escribe el juego) |
| `semaforos`, `peatonal` | Los semáforos de los cruces, y el del marcador, al doble de tamaño |
| `cruces` | Los autos, el taxi y el colectivo de las calles que cruzan, de frente y de atrás, con su sombra |

Las carteleras y los avisos de la casa salen igual, con `npm run carteleras`
(`scripts/carteleras/` → `public/assets/carteleras/`).

- **Para sumar o cambiar una pieza:** cada una es una lista de partes, de adelante hacia
  atrás, armada con bolas, cajas redondeadas y choricitos (`scripts/plastilina/formas.mjs`).
  Las letras en relieve salen de `scripts/plastilina/letras.mjs`, con la tipografía del juego. Cada
  cartel se dibuja una sola vez y queda guardado en la carpeta temporal (`esquiva-letras`), que se puede borrar tranquilamente.
  Si dos barrios usan el mismo nombre de casa o de vecino, el generador frena y avisa (`scripts/plastilina/juntar.mjs`).
- `npm run objetos -- cruces` hace un solo atlas y `-- --rapido`, todos con menos detalle.
- **Nada de marcas ni de diseños conocidos** en etiquetas, tapas de revistas y carteles.
- `tests/objects.test.ts` revisa que esté cada cuadro que usa el juego, de su tamaño.

### El mapa de la ciudad

`npm run mapa` (`scripts/mapa/`) modela el mapa a partir de los límites reales de los 48
barrios (`public/data/caba-barrios.geojson`). Tarda algo más de un minuto y deja todo en
`public/assets/mapa/`, a ×4 y a ×6.

| Archivo | Qué tiene |
| --- | --- |
| `barrios-1` a `barrios-5` | Una pieza por barrio, casi blanca, con las calles marcadas con un palito. El juego las tiñe. Van con el doble de detalle, porque el mapa se ve agrandado |
| `base` | Lo que queda abajo: el río con sus olas, el Riachuelo, la General Paz y los accesos, y la provincia con arbolitos y casas |
| `cosas` | El velerito y la lancha de paseo |

- **Los colores no están en el dibujo:** son los ocho de `CLAY_COLORS`, en
  `src/world/map/barrioColors.ts`. Ninguno es celeste como el río ni verde como el pasto.
- **Son reales sólo los límites de los barrios.** La dirección de las calles sale de la forma
  de cada barrio, y el río, los accesos y la provincia están ubicados a ojo.
- **Para ajustar algo:** la canaleta entre barrios y sus puntas redondeadas están en `PIECE`; las
  calles, en `STREETS`; la costa, en `LAND`. `npm run mapa -- base` hace una sola pieza y
  `-- --rapido`, todo con menos detalle.
- **Si cambia el tamaño del mapa** (`CITY_FRAME`, en `src/world/map/geo.ts`) hay que volver a
  generarlo: `tests/cityMap.test.ts` revisa que cada pieza caiga en su lugar.

### La gente del barrio y los perros

`npm run gente` (`scripts/gente/`) modela a los vecinos y a los perros que pasean. Son
muñecos de bulto, con esqueleto: la cadera, la espalda, los codos y las rodillas se doblan y
la ropa los acompaña. La luz y el material son los de siempre. Cada uno sale en un atlas en
`public/assets/gente/`, a ×4 y a ×6. Entero tarda varios minutos; uno solo, menos de uno.

| Archivo de `scripts/gente/` | Qué tiene |
| --- | --- |
| `vecinos.mjs` | Las 15 personas de todos los barrios: medidas, ropa, lo que llevan y sus poses |
| `boca.mjs` | Las 6 que sólo andan por La Boca |
| `palermo.mjs` | Las 6 que sólo andan por Palermo |
| `lugano.mjs` | Las 6 que sólo andan por Villa Lugano |
| `belgrano.mjs` | Las 7 que sólo andan por Belgrano |
| `nicolas.mjs` | Las 7 que sólo andan por San Nicolás |
| `recoleta.mjs` | Las 7 que sólo andan por Recoleta |
| `mataderos.mjs` | Las 6 que sólo andan por Mataderos |
| `madero.mjs` | Las 6 que sólo andan por Puerto Madero |
| `retiro.mjs` | Las 6 que sólo andan por Retiro |
| `balvanera.mjs` | Las 6 que sólo andan por Balvanera |
| `cristobal.mjs` | Las 6 que sólo andan por San Cristóbal |
| `constitucion.mjs` | Las 6 que sólo andan por Constitución |
| `barracas.mjs` | Las 6 que sólo andan por Barracas |
| `patricios.mjs` | Las 6 que sólo andan por Parque Patricios |
| `pompeya.mjs` | Las 6 que sólo andan por Nueva Pompeya |
| `boedo.mjs` | Las 6 que sólo andan por Boedo |
| `chacabuco.mjs` | Las 6 que sólo andan por Parque Chacabuco |
| `caballito.mjs` | Las 6 que sólo andan por Caballito |
| `almagro.mjs` | Las 6 que sólo andan por Almagro |
| `crespo.mjs` | Las 6 que sólo andan por Villa Crespo |
| `colegiales.mjs` | Las 6 que sólo andan por Colegiales |
| `nunez.mjs` | Las 6 que sólo andan por Núñez |
| `saavedra.mjs` | Las 6 que sólo andan por Saavedra |
| `coghlan.mjs` | Las 6 que sólo andan por Coghlan |
| `urquiza.mjs` | Las 6 que sólo andan por Villa Urquiza |
| `pueyrredon.mjs` | Las 6 que sólo andan por Villa Pueyrredón |
| `agronomia.mjs` | Las 6 que sólo andan por Agronomía |
| `chas.mjs` | Las 6 que sólo andan por Parque Chas |
| `ortuzar.mjs` | Las 6 que sólo andan por Villa Ortúzar |
| `chacarita.mjs` | Las 6 que sólo andan por Chacarita |
| `paternal.mjs` | Las 6 que sólo andan por La Paternal |
| `mitre.mjs` | Las 6 que sólo andan por Villa General Mitre |
| `rita.mjs` | Las 6 que sólo andan por Villa Santa Rita |
| `parque.mjs` | Las 6 que sólo andan por Villa del Parque |
| `devoto.mjs` | Las 6 que sólo andan por Villa Devoto |
| `castro.mjs` | Las 6 que sólo andan por Monte Castro |
| `real.mjs` | Las 6 que sólo andan por Villa Real |
| `liniers.mjs` | Las 6 que sólo andan por Liniers |
| `avellaneda.mjs` | Las 6 que sólo andan por Parque Avellaneda |
| `riachuelo.mjs` | Las 6 que sólo andan por Villa Riachuelo |
| `soldati.mjs` | Las 6 que sólo andan por Villa Soldati |
| `flores.mjs` | Las 6 que sólo andan por Flores |
| `floresta.mjs` | Las 6 que sólo andan por Floresta |
| `velez.mjs` | Las 6 que sólo andan por Vélez Sarsfield |
| `luro.mjs` | Las 6 que sólo andan por Villa Luro |
| `muneco.mjs` | El esqueleto, la caminata y las prendas |
| `cabeza.mjs` | Las caras con sus gestos, los peinados, los sombreros y los anteojos |
| `cosas.mjs` | La escoba, la manguera, el changuito, el celular, el termo y el mate, la guitarra... |
| `perros.mjs` | Los cuatro perros: medidas, colores y trote |

| Quiénes | Dónde aparecen |
| --- | --- |
| `portero` y `portero-alt` | Barren la vereda y piden ayuda en sus misiones |
| `senora` | Riega la vereda, con ruleros y pantuflas |
| `duena` | La dueña de Toby |
| `walker` | El paseador, que va por atrás con sus tres perros |
| `vecina`, `lady`, `abuelo`, `tourist`, `mate`, `mozo`, `musico` | Caminan por la vereda; los del centro son los que hay que esquivar |
| `celular`, `oficinista`, `selfie` | Los distraídos: van con el celular en la mano y no se corren |
| `perro-chico`, `perro-mediano`, `perro-grande` | Los perros de los paseadores |
| `perro-salchicha` | Toby |

- **Quién es cada uno en un nivel** lo decide `src/world/crowdLooks.ts`: los va turnando de
  izquierda a derecha para que la misma cara no se repita en una pantalla.
- **Los pies no patinan:** cada `.json` dice cuánto avanza la persona en una vuelta de
  caminar y el juego ajusta el ritmo a su velocidad (`src/graphics/people.ts`).
- **Para cambiar o sumar a alguien:** se agrega a `GENTE`, en `vecinos.mjs`, y a la lista de
  `src/data/people.ts`. `npm run gente -- mozo abuelo` hace sólo ésos y `-- --rapido`, una
  pasada de prueba con menos detalle.
- **Es sólo dibujo:** son más altos que los pixelados (un adulto mide 1,7 m; el pibe, 1,35),
  pero ocupan el mismo lugar en la vereda y los choques son iguales.
- Todos son inventados: nadie se parece a una persona real ni a un personaje conocido.
- `tests/people.test.ts` revisa que estén todos los cuadros y cómo se reparten las caras.

**Filtro suave.** El juego nació en pixel art y por defecto muestra las
texturas sin suavizar. Los atlas de plastilina (personajes, objetos de la
vereda, árboles animados, animales y vehículos) llevan `"smooth": true` en su
`.json` y el juego los suaviza al cargarlos (`applySmoothFilter`, enganchado en
`src/main.ts`); sin eso, las ilustraciones se ven serruchadas al agrandarse.
Los conversores ya lo escriben: un atlas nuevo hecho a mano tiene que llevarlo.

### Árboles animados

`npm run arboles` convierte las hojas de `source/arboles/` en un atlas por
árbol (`public/assets/arboles/<id>.png|json`) y en `src/data/treeArt.json`. De
dónde sale cada hoja y qué se descartó está en `source/arboles/README.md`; la
configuración, en `scripts/arboles/arboles.json`. El dibujo no se re-muestrea:
queda a la resolución del paquete (de 1,8 a 2,9 px por unidad, como los árboles
quietos). Todos los cuadros comparten un lienzo con el pie en el centro, así se
pueden dar vuelta. `--debug` deja en `art/debug/arboles/` los cuadros de cada
uno con su pie y su base, y `_todos.png` con todos juntos.

Hay de dos clases (3 de diciembre de 2026: los diez nuevos reemplazaron al de
viento y a los dos con pájaro y gato del primer paquete):

- **De brisa** (5): los cuatro árboles de siempre meciéndose, y uno de flores
  rosas al que cada tanto una ráfaga le saca hojas.
- **De evento** (9): tres frutales (naranjo, limonero y uno de frutos rojos y
  amarillos) y seis árboles con flores. Están quietos hasta que entran en la
  pantalla; ahí asoma un pájaro, trepa un gato o se posa una paloma.

El conversor acepta láminas tal como salen del generador: les limpia la
transparencia (`limpiar`), las corta aunque no se dividan justo (`celdas`),
alinea los cuadros por el tronco (`registrar`) y deja elegir el orden de los
cuadros (`secuencia`), cada cuánto se repite el evento (`repite`) y sus sonidos.

En el juego (`src/world/clayTrees.ts` y `src/world/WorldView.ts`):

- **Cuántos hay por nivel:** cada nivel elige **3 dibujos con brisa** y **3 con
  evento** (siempre los mismos para ese nivel).
- **Cómo se mezclan:** el de brisa reemplaza a su gemelo quieto (el de flores
  rosas se suma) y los dibujos sin brisa en ese nivel siguen quietos. Los de
  evento se turnan: hay uno cada 1200 a 2000 unidades, de 9 a 11 por nivel, y
  nunca dos a la vez en la pantalla. Según el nivel, entre el 55 % y el 75 % de
  los árboles tiene animación.
- **Qué pueden tapar:** como los quietos, cada árbol elige un dibujo y un tamaño
  que no tapen soretes, monedas ni la misión. La silueta junta todos los
  cuadros, sin las hojas que caen.
- **Cómo se cargan:** se bajan en segundo plano (de 1,7 a 4,9 MB de memoria de
  video y de 0,4 a 1,4 MB de descarga cada uno; un nivel usa seis). Hasta que
  llegan queda el árbol quieto, y el cambio se hace fuera de la pantalla. Fuera
  de cámara no se mueven.
- **Los eventos:** arrancan cuando el árbol entra en la pantalla y, si el pibe
  se queda cerca, vuelven a pasar cada 5 a 9 segundos (la paloma no: se posa y
  se queda). Llevan el piar, el maullido y el aleteo sintetizados de los
  animales, más bajos cuanto más lejos.
- **Dónde no hay:** en las cuadras con fondo por capas (ahí está el árbol del
  dibujo) y en invierno (árboles pelados).

**Para probar** (en desarrollo o con `?debug`): `?prueba=arboles` muestra cada
animado junto a su gemelo quieto. En un nivel, `?arbol=todos` usa todos los
dibujos con brisa; `?arbol=naranjo-gato` (o el id de otro de evento) hace que
todos los eventos del nivel sean ese, el primero enseguida; `?arbol=no` los
deja todos quietos.

**Para los próximos**: la lámina del naranjo sin cortar (vino partida y se
reparó: ver `source/arboles/README.md`); los tres árboles grandes (05, 06 y 07)
con la copa entera, sin el corte recto de los costados (servirían en la vereda;
las copas de primer plano ya no dependen de ellos: salen de los árboles
chicos), y versiones de otoño e invierno. Si un árbol nuevo trae un animal,
conviene que el primer cuadro y el último sean el árbol solo: así puede estar
quieto en muchos lugares y el animal aparece cuando el pibe pasa.

### Animales

`npm run animales` convierte las láminas de `source/animales/` (de dónde sale
cada una y qué se descartó: `source/animales/README.md`; configuración:
`scripts/animales/animales.json`) en un atlas por animal
(`public/assets/animales/<id>.png|json`) y `src/data/animalArt.json`. Limpia la
bruma del fondo, separa cada cuadro por su figura, registra los cuadros por su
celda, los apoya en el piso y escala todo el animal con una sola medida (el alto
de la cabeza, o el largo), nunca cada cuadro por separado. Todos los cuadros de
un animal comparten un lienzo con el punto de apoyo en el mismo lugar.
`--debug` deja en `art/debug/animales/` cada animación con su piso y su apoyo, y
`_todos.png` con todos a la escala del juego junto al alto del pibe.

En el juego (`?prueba=animales` muestra todas las animaciones; `?animal=gato`,
`perro`, `paloma`, `gorrion`, `rata`, `lagartija`, una variante como
`gato-tuxedo`, `perseguidor` o `todos` los pone delante del pibe; en desarrollo
o con `?debug`): 8 gatos, 3 perros, palomas, gorriones, ratas y lagartijas, a
tamaño real. Los gatos, en cambio, son un **25 % más grandes** que de verdad,
porque se veían chicos (2 de diciembre de 2026): la cabeza queda a unos 35 cm del
piso, casi a la rodilla del pibe. Al agrandarlos también se agranda su
`velocidad` en `animales.json`, para que las patas no patinen.

**Para los próximos dibujos de animales**:

- **Una sola lámina por animal** con todas sus animaciones, en la **misma
  grilla** y a la **misma escala**, mirando a la derecha, con fondo
  transparente de verdad (los de ChatGPT traen una bruma de fondo que se limpia,
  pero algunos bordes quedan teñidos).
- **Cuadros enteros**, sin cortar contra el borde de la celda, y el animal en el
  mismo lugar de cada celda (las patas sobre la misma línea).
- **Ciclos que cierren**: el último cuadro tiene que llevar al primero.
- **Faltan** (cada animal hace sólo lo que tiene animado):
  - gatos que caminan: **sentarse, acostarse, dormir, lavarse la cara,
    bostezar, erizarse y arquear el lomo, correr y trepar**; el gato
    **atrapado en el árbol** para la misión "Michi en apuros";
  - perrita: **sentarse, acostarse, ladrar y correr**; perro grande:
    **caminar, ladrar y sentarse** (la alerta es un solo cuadro); perro chico:
    **caminar**; el perro mediano hay que **rehacerlo** (cambia de tamaño);
  - palomas y gorriones: **posado y despegue** con las proporciones de la
    lámina 4, y el gorrión **saltando** (los saltitos los hace el código);
  - rata: **asomarse** desde un escondite;
  - lagartija: **trepando de lomo** (hoy se gira la de la pared) y
    **entrando en una grieta**;
  - los **perros de los paseadores** y el perro perdido (Toby) ya son de
    plastilina, pero los hace un programa (ver "La gente del barrio y los
    perros").

### Vehículos

`npm run vehiculos` convierte los dibujos de `source/vehiculos/` (configuración:
`scripts/vehiculos/vehiculos.json`) en `public/assets/vehiculos/<id>.png|json`
y `src/data/vehicleArt.json`. Para cada uno:

1. Limpia el fondo (la bruma casi invisible que dejan los "quitar fondo", los
   bordes teñidos) y borra el humo del escape y la sombra pintada en el piso.
2. Busca las ruedas (círculos en la parte de abajo) y recorta el centro de cada
   una como un disco aparte, que el juego hace girar según lo que avanza el
   auto (una vuelta cada 2π·r: no patina). La carrocería queda quieta.
3. En las láminas de 8 cuadros, alinea cada cuadro con el primero por las
   ruedas y guarda **sólo lo que cambia en la cabina** (los ocupantes): la
   carrocería es siempre la misma imagen y los ocupantes se animan encima.
4. Lo achica a 4 píxeles por unidad. La escala sale del **alto** de cada auto
   (en `vehiculos.json`): los paquetes vienen todos del mismo ancho de celda,
   así que un Mini venía tan largo como un sedán.

`art/debug/vehiculos/` (con `--debug`) tiene una imagen de control por auto:
las ruedas encontradas (rojo: neumático, verde: el disco que gira) y cada cuadro
armado.

**En el juego**: la calle tiene dos carriles con sentidos opuestos (el del
cordón, ruedas en **254 u**, va hacia la izquierda; el de adelante, en
**268 u**, hacia la derecha). Los dos a la misma escala, como el pibe, que
tampoco se achica hacia el fondo. Las combis y el jeep (más de 50 u de alto)
van por el de adelante: en el del cordón taparían la vereda.

**Para los próximos dibujos de vehículos**:

- **De perfil puro**, mirando a la derecha, con fondo transparente de verdad y
  sin humo, sombra ni piso pintados.
- **Las ruedas aparte** (o al menos marcadas): una imagen de la carrocería sin
  ruedas y una de cada rueda, con el centro marcado. Hoy el juego recorta la
  llanta del dibujo y la gira encima: el borde del neumático no gira.
- **Todos a la misma escala** (los mismos píxeles por metro): una puerta de
  auto de ~1 m, unos 124 px a ×4.
- Algunos vinieron **de tres cuartos** (Fiat 500 amarillo, combi naranja, Mini
  bordó): la llanta es una elipse y el juego la gira achatada. En los Citroën,
  la rueda de atrás está tapada por el guardabarros y sólo gira la parte de
  abajo.
- **Animaciones de ocupantes**: 8 cuadros del auto entero, con el auto **en el
  mismo lugar** en todos (si se corre, rebota o cambia de tamaño, ese cuadro no
  se puede usar: pasó en algunos del jeep y del Mach 5).
- El **tránsito de las calles que cruzan** (los autos que vienen de frente o
  de atrás en los cruces) lo modela un programa: ver "Los objetos simples".

### La moto de las entregas

`npm run moto` (con `--rapido`, un borrador) modela con `scripts/moto` lo del nivel de la moto y lo
deja en `public/assets/moto`: el repartidor en todas sus poses, las cosas de la calle (baches,
zanja, rampa, lomo, conos, carteles) y la avenida, que se repite cada 320 u. Las ruedas giran con
los rayos sueltos (`rayos`) puestos encima de cada una. Se ve con `?prueba=moto`.

### El bote

`npm run bote` (con `--rapido`, un borrador) modela con `scripts/bote` lo de ese nivel, en
`public/assets/bote`: el bote con su botero en volumen, el agua, la ribera y la orilla (se repiten
cada 320 unidades), los muelles con sus carteles, los barcos y lo que flota. Se ve con `?prueba=bote`.

### El picado

`npm run picado` (con `--rapido`, un borrador) modela con `scripts/picado` lo de ese nivel, en
`public/assets/picado`: los cinco pibes en todas sus poses, la calle (se repite cada 320 unidades),
las mochilas, la pelota limpia y embarrada, y lo dibujado con tiza. Se ve con `?prueba=picado`.

### El gato de la azotea

`npm run gato` (con `--rapido`, un borrador) modela con `scripts/gato` lo de ese nivel, en
`public/assets/gato`: quien trepa, Michifuz, los dos pisos del conventillo que se alternan, el patio,
la azotea, los apoyos y las macetas. Se ve con `?prueba=gato`.

### El barrilete

`npm run barrilete` (con `--rapido`, un borrador) modela con `scripts/barrilete` lo de ese nivel, en
`public/assets/barrilete`: quien lo remonta, el barrilete y sus moños, los árboles, los nubarrones, el
avión, el Planetario y los fondos (se repiten cada 320 unidades). Se ve con `?prueba=barrilete`.

### La comparsa

`npm run comparsa` (con `--rapido`, un borrador) modela con `scripts/comparsa` lo de ese nivel, en
`public/assets/comparsa`: quien toca el repique, el jefe y los otros dos tambores, la mama vieja, el
gramillero, el escobero, la abanderada, dos vecinos que bailan, las fichas de la guía, el papel picado
y el arco de globos. Se ve con `?prueba=comparsa`.

### Pintar Caminito

`npm run caminito` (con `--rapido`, un borrador) modela con `scripts/caminito` lo de ese nivel, en
`public/assets/caminito`: la pintora y su rodillo (aparte, porque cambia de color: cada cuadro de ella dice
dónde va la mano), las chapas, las ventanas, los tachos, el andamio y el micro. Se ve con `?prueba=caminito`.

### Las bochas

`npm run bochas` (con `--rapido`, un borrador) modela con `scripts/bochas` lo de ese nivel, en
`public/assets/bochas`: la cancha con el club, el pibe y Don Roque en todas sus poses, las bochas rodando
(limpias y embarradas), el bochín, el cartel, la parra y las ventanas del bufet. Se ve con `?prueba=bochas`.

### La danza del dragón

`npm run dragon` (con `--rapido`, un borrador) modela con `scripts/dragon` lo de ese nivel, en
`public/assets/dragon`: el dragón en piezas (cabeza, aros del cuerpo y cola, que el juego acomoda), los que lo
llevan, la de la perla, la calle, los puestos, los petardos y el portal. Se ve con `?prueba=dragon`.

### El mozo

`npm run mozo` (con `--rapido`, un borrador) modela con `scripts/mozo` lo de ese nivel, en `public/assets/mozo`:
el pibe de mozo, la avenida con su senda, la barra del bar y lo que lleva la bandeja, suelto, que el juego apila
e inclina. Los autos, los vecinos y las casas son los de siempre. Se ve con `?prueba=mozo`.

### La mudanza de la milonga

`npm run mudanza` (con `--rapido`, un borrador) modela con `scripts/mudanza` lo de ese nivel, en `public/assets/mudanza`:
la cuadra de la milonga, el flete, el pibe, el dueño del salón y los muebles, sanos y rotos. Cada mueble ocupa justo los
casilleros que dice `src/mudanza/mudanzaTuning.ts`. Se ve con `?prueba=mudanza`.

### Las tortillas a la parrilla

`npm run tortillas` (con `--rapido`, un borrador) modela con `scripts/tortillas` lo de ese nivel, en
`public/assets/tortillas`: el hall de la estación, el tren, el puesto con sus brasas, el pibe y las tortillas en cada punto.
Los pasajeros son los vecinos de siempre. Se ve con `?prueba=tortillas`.

### La fábrica de galletitas

`npm run galletitas` (con `--rapido`, un borrador) modela con `scripts/galletitas` lo de ese nivel, en
`public/assets/galletitas`: la fábrica con sus pasarelas, las cintas, el camión, quien trabaja, las latas y la paloma. Los pisos y las
escaleras están donde los usa `src/scenes/GalletitasScene.ts`. Se ve con `?prueba=galletitas`.

### El atasco de Warnes

`npm run atasco` (con `--rapido`, un borrador) modela con `scripts/atasco` lo de ese nivel, en
`public/assets/atasco`: los autos, los camiones y la grúa vistos desde arriba (cada uno acostado y parado, para que la luz
venga siempre del mismo lado), la avenida y el sorete gigante. Se ve con `?prueba=atasco`.

### El mercado de pulgas

`npm run pulgas` (con `--rapido`, un borrador) modela con `scripts/pulgas` lo de ese nivel, en
`public/assets/pulgas`: el puesto con su toldo, los catorce cachivaches en cuatro colores, la pulga, la mano y el sorete.
Se ve con `?prueba=pulgas`.

### La torre de helado

`npm run helado` (con `--rapido`, un borrador) modela con `scripts/helado` lo de ese nivel, en `public/assets/helado`:
el local, las bochas de siete gustos, la cereza, el sorete disfrazado, el cucurucho con su pie, la cuchara, la de los
cucuruchos y los tres clientes. Se ve con `?prueba=helado`.

### La pócima de la bruja

`npm run pocima` (con `--rapido`, un borrador) modela con `scripts/pocima` lo de ese nivel, en `public/assets/pocima`: la
cocina con los dos estantes y el caldero, los frascos, las siete pócimas con su dibujito, los corchos, el gato y la bruja.
Se ve con `?prueba=pocima`.

### El alunizaje

`npm run alunizaje` (con `--rapido`, un borrador) modela con `scripts/alunizaje` lo de ese nivel, en
`public/assets/alunizaje`: las tres lunas (con el suelo de `src/alunizaje/terrenos.json`), la nave con sus caras, los
chorros, los soretes que flotan, las banderas y la astronauta. Se ve con `?prueba=alunizaje`.

### Los colados del cumple

`npm run colados` (con `--rapido`, un borrador) modela con `scripts/colados` lo de ese nivel, en
`public/assets/colados`: el salón, las cajas de regalo, los soretes y los invitados que se asoman, el martillo, la
torta de ocho porciones a ninguna y la cumpleañera. Se ve con `?prueba=colados`.

### El escarabajo pelotero

`npm run pelotero` (con `--rapido`, un borrador) modela con `scripts/pelotero` lo de ese nivel, en
`public/assets/pelotero`: la plaza de arriba, la tierra, las plantas, las cuevas, las bolas, el escarabajo para los cuatro
lados y la bichóloga. Se ve con `?prueba=pelotero`.

### El pingüino escapista

`npm run pinguino` (con `--rapido`, un borrador) modela con `scripts/pinguino` lo de ese nivel, en
`public/assets/pinguino`: el lago de arriba, los hexágonos de hielo, los soretes congelados, los montones de nieve, el
pingüino y su dueña. Se ve con `?prueba=pinguino`.

### Los pichones saltarines

`npm run pichones` (con `--rapido`, un borrador) modela con `scripts/pichones` lo de ese nivel, en
`public/assets/pichones`: el valle del volcán, la cama elástica, el nido, la mamá, los pichones y los dos que llevan la
cama. Se ve con `?prueba=pichones`.

### El rayo rebotador

`npm run espejos` (con `--rapido`, un borrador) modela con `scripts/espejos` lo de ese nivel, en
`public/assets/espejos`: el taller de arriba, los espejos, las lamparitas, los soretes y el espejero. El rayo lo dibuja el
juego. Se ve con `?prueba=espejos`.

### El cajón de la ferretera

`npm run cajon` (con `--rapido`, un borrador) modela con `scripts/cajon` lo de ese nivel, en `public/assets/cajon`: la
ferretería con el cajón abierto, las seis piezas, el sorete, el aro del taladro y la ferretera. Se ve con `?prueba=cajon`.

### Las tazas locas

`npm run tazas` (con `--rapido`, un borrador) modela con `scripts/tazas` lo de ese nivel, en `public/assets/tazas`: la
kermés con la plataforma, la taza en cuatro partes (fondo, quien viaja, frente y tapa) y la tacera. Se ve con
`?prueba=tazas`.

### La pista de autitos

`npm run pista` (con `--rapido`, un borrador) modela con `scripts/pista` lo de ese nivel, en `public/assets/pista`: los tres
circuitos (sobre los puntos de `src/pista/circuitos.json`), el autito mirando para 32 lados, el sorete a cuerda y la dueña
de la pista. Se ve con `?prueba=pista`.

### El enredo de cables

`npm run cables` (con `--rapido`, un borrador) modela con `scripts/cables` lo de ese nivel, en `public/assets/cables`: el
taller, los siete aparatos dormidos y despiertos, sus enchufes, los tramos de cable (blancos: cada uno toma su color en el
juego) y la que arregla todo. Se ve con `?prueba=cables`.

### El cantero mágico

`npm run cantero` (con `--rapido`, un borrador) modela con `scripts/cantero` lo de ese nivel, en `public/assets/cantero`: el
jardín, las siete plantas, el sorete, el cantero, las regaderas y la del vivero. Se ve con `?prueba=cantero`.

### Los clavados de la abuela

`npm run clavados` (con `--rapido`, un borrador) modela con `scripts/clavados` lo de ese nivel, en `public/assets/clavados`:
el club con su tribuna, el agua, el trampolín, los soretes en salvavidas, las salpicadas y la abuela. Se ve con
`?prueba=clavados`.

### La prueba de sonido

`npm run recital` (con `--rapido`, un borrador) modela con `scripts/recital` lo de ese nivel, en `public/assets/recital`: el
escenario, las cajas, la púa, la guitarra, los regalos y la banda. Se ve con `?prueba=recital`.

### El invierno

`npm run invierno` (con `--rapido`, un borrador) modela con `scripts/invierno` los árboles pelados, el hielo, las bufandas, el
vaho y los copos, en `public/assets/invierno`: se bajan sólo en los niveles de invierno. Cada árbol es el mellizo sin hojas de
uno de la vereda. El `.json` dice dónde tiene el cuello cada vecino: si se suma gente o cambia una pose, hay que volver a
correrlo. Se ve con `?env=winter`.

### La lluvia

`npm run lluvia` (con `--rapido`, un borrador) modela con `scripts/lluvia` los charcos, las gotas, las salpicaduras y los
paraguas, en `public/assets/lluvia`: se bajan sólo en los niveles con lluvia. El ícono de la nube está en `npm run objetos --
iconos`. Se ve con `?env=rain`. Los charcos miden lo mismo que `RAIN.sizes` (`src/world/rain.ts`), que es donde se patina.

### El desfile

`npm run desfile` (con `--rapido`, un borrador) modela con `scripts/desfile` la avenida y la carroza del final de la campaña, en
`public/assets/desfile`. `npm run desfile:gente` junta ahí a alguien de cada barrio, con los dibujos de `npm run gente`. Se ve
con `?prueba=desfile`.

### La supervecina

`npm run supervecina` (con `--rapido`, un borrador) modela con `scripts/supervecina` lo de ese nivel, en
`public/assets/supervecina`: el cielo, la ciudad y los techos que pasan de fondo, los soretes voladores, el Doctor Puaj, los
gatos en globo y la supervecina. Se ve con `?prueba=supervecina`.

### La defensa del castillo

`npm run castillo` (con `--rapido`, un borrador) modela con `scripts/castillo` lo de ese nivel, en `public/assets/castillo`:
el campo con el castillo, la catapulta, las pompas, la dragona, la puerta, el ejército de soretes, la vecina y la
caballera. Se ve con `?prueba=castillo`.

### El tesoro del baldío

`npm run tesoro` (con `--rapido`, un borrador) modela con `scripts/tesoro` lo de ese nivel, en `public/assets/tesoro`:
el baldío visto desde arriba, las casillas, el loro, el cofre, la banderita y la capitana. Se ve con `?prueba=tesoro`.

### La barredora redonda

`npm run barredora` (con `--rapido`, un borrador) modela con `scripts/barredora` lo de ese nivel, en
`public/assets/barredora`: el barrio visto desde arriba, la barredora y el taxi perdido mirando para 24 lados, el
perrito, la de la escoba y los soretes. Se ve con `?prueba=barredora`.

### El arreo de la facultad

`npm run arreo` (con `--rapido`, un borrador) modela con `scripts/arreo` lo de ese nivel, en `public/assets/arreo`:
el potrero con su manga y su corral, las vacas overas y marrones, los terneros, la perra ovejera, la arriera, el sorete
y el ladrido. Se ve con `?prueba=arreo`.

### El metegol del club

`npm run metegol` (con `--rapido`, un borrador) modela con `scripts/metegol` lo de ese nivel, en `public/assets/metegol`:
el salón con su mesa, los jugadores de los dos equipos, las varillas, la pelota limpia y embarrada, el sorete, la paloma,
la campeona, el rival y los que miran. Se ve con `?prueba=metegol`.

### El flipper de la estación

`npm run flipper` (con `--rapido`, un borrador) modela con `scripts/flipper` lo de ese nivel, en `public/assets/flipper`:
la mesa, la bolita, los flippers, las campanas, los faroles de las letras, la barrera, el tren y la del flipper. La mesa
toma las medidas de `src/flipper/flipperTuning.ts`: si cambian, hay que volver a dibujarla. Se ve con `?prueba=flipper`.

### El árbol de las pelotas

`npm run pelotas` (con `--rapido`, un borrador) modela con `scripts/pelotas` lo de ese nivel, en `public/assets/pelotas`:
el parque, la copa con su rama, las seis pelotas, el sorete, la paloma, el canasto y la que tira. Se ve con
`?prueba=pelotas`.

### La pesca con imán

`npm run iman` (con `--rapido`, un borrador) modela con `scripts/iman` lo de ese nivel, en `public/assets/iman`: la costa
con el muelle, el agua que se repite, el lecho, el imán, la chatarra, los peces y la del imán. Se ve con `?prueba=iman`.

### El frontón

`npm run fronton` (con `--rapido`, un borrador) modela con `scripts/fronton` lo de ese nivel, en
`public/assets/fronton`: la cancha entera, quien juega con su paleta, la pelota con su estela y los soretes pegados, frescos
y secos. La paloma es la del barrio. Se ve con `?prueba=fronton`.

### El tranvía del barrio

`npm run tranvia` (con `--rapido`, un borrador) modela con `scripts/tranvia` lo de ese nivel, en
`public/assets/tranvia`: el coche con sus ruedas y su trole, quien maneja, los pasajeros, la calle con los rieles, los
semáforos y la parada. Las casas de atrás son las del barrio. Las medidas del coche las usa `src/scenes/TranviaScene.ts`. Se
ve con `?prueba=tranvia`.

### El minigolf del parque

`npm run minigolf` (con `--rapido`, un borrador) modela con `scripts/minigolf` lo de ese nivel, en
`public/assets/minigolf`: la cancha, los canteros, la arena y el agua (a la medida de cada hoyo, que lee de
`src/minigolf/minigolfTuning.ts`), el molino, el puente, las macetas y quien juega con su palo. Si se cambia el tamaño de un
cantero, hay que volver a dibujarlos. Se ve con `?prueba=minigolf`.

### Guerra de espuma

`npm run espuma` (con `--rapido`, un borrador) modela con `scripts/espuma` lo de ese nivel, en
`public/assets/espuma`: la avenida del corso, los soretes murgueros, el Rey Momo, la carroza, las vallas, la espuma y quien
juega con su pomo. El cordón está donde lo usa `src/scenes/EspumaScene.ts`. Se ve con `?prueba=espuma`.

### Se viene el agua

`npm run inundacion` (con `--rapido`, un borrador) modela con `scripts/inundacion` lo de ese nivel, en
`public/assets/inundacion`: el corte de la calle con el río, los caños secos y con agua, quien juega con su piloto, la plomera y
el sorete que tapa. La grilla está donde la usa `src/scenes/InundacionScene.ts`. Se ve con `?prueba=inundacion`.

### La milonga a oscuras

`npm run milonga` (con `--rapido`, un borrador) modela con `scripts/milonga` lo de ese nivel, en
`public/assets/milonga`: el salón con su pista, los maestros, el bandoneonista, quien aprende con la escoba, las huellas y los
soretes. Las baldosas están donde las usa `src/scenes/MilongaScene.ts`. Se ve con `?prueba=milonga`.

### Los maniquíes del Once

`npm run maniquies` (con `--rapido`, un borrador) modela con `scripts/maniquies` lo de ese nivel, en `public/assets/maniquies`:
la galería vista desde arriba, el pibe con la linterna, los maniquíes, los botones y las perchas. Los puestos salen del
mismo plano que usa el juego. Se ve con `?prueba=maniquies`.

### La cabina de señales

`npm run senales` (con `--rapido`, un borrador) modela con `scripts/senales` lo de ese nivel, en `public/assets/senales`:
las vías y los andenes vistos desde arriba, la cabina, los trenes, los cambios y quien los mueve. Las vías salen de la
misma geometría que usa el juego. Se ve con `?prueba=senales`.

### La grúa del puerto

`npm run grua` (con `--rapido`, un borrador) modela con `scripts/grua` lo de ese nivel, en `public/assets/grua`:
el puerto con la grúa, el muelle, el agua, la barcaza, los contenedores y quien maneja. Se ve con `?prueba=grua`.

### La estatua viviente

`npm run estatua` (con `--rapido`, un borrador) modela con `scripts/estatua` lo de ese nivel, en `public/assets/estatua`:
la estatua plateada con sus poses, el pedestal, el ojo del público, el sombrero y la plaza con su gomero. La paloma es la
del barrio. Se ve con `?prueba=estatua`.

### La sortija

`npm run sortija` (con `--rapido`, un borrador) modela con `scripts/sortija` lo de ese nivel, en `public/assets/sortija`:
el palomino al galope y su jinete (dibujos aparte: el juego sienta a uno sobre el otro y el palillo va solo), los arcos
con sus argollas, la pista, el cerco y la feria del fondo. Se ve con `?prueba=sortija`.

### El sapo

`npm run sapo` (con `--rapido`, un borrador) modela con `scripts/sapo` lo de ese nivel, en `public/assets/sapo`: la
pulpería, la mesa con sus agujeros (que salen de `src/sapo/sapoTuning.ts`: si se mueven, hay que volver a generarla), el
sapo de bronce con sus caras, los tejos, el molinete y quienes juegan. El gato es el del barrio. Se ve con `?prueba=sapo`.

### El correo aéreo

`npm run correo` (con `--rapido`, un borrador) modela con `scripts/correo` lo de ese nivel, en `public/assets/correo`:
el avioncito con quien lo pilotea, los edificios, las casitas, la calle, el fondo y las encomiendas. La gente de los
techos es la de Villa Lugano. Se ve con `?prueba=correo`.

### La carrera de rulemanes

`npm run rulemanes` (con `--rapido`, un borrador) modela con `scripts/rulemanes` lo de ese nivel, en
`public/assets/rulemanes`: quienes corren con sus carritos, el pasto de la barranca, el fondo y lo que hay al costado.
La gente que mira es la de Belgrano. Se ve con `?prueba=rulemanes`.

### El último subte

`npm run subte` (con `--rapido`, un borrador) modela con `scripts/subte` lo de ese nivel, en `public/assets/subte`:
quien corre por los techos, el maquinista, los vagones, el túnel, la estación y lo que viene de frente. La gente del
andén es la de siempre. Se ve con `?prueba=subte`.

### La exposición canina

`npm run exposicion` (con `--rapido`, un borrador) modela con `scripts/exposicion` lo de ese nivel, en
`public/assets/exposicion`: el caniche y quien lo presenta en todas sus poses, la pista, las vallas, los aros, la
mesa de los jueces y el vallado. Las casas y la gente son las de Recoleta. Se ve con `?prueba=exposicion`.

### La Paloma Reina

`npm run reina` (con `--rapido`, un borrador) modela con `scripts/reina` lo de la pelea final, en
`public/assets/reina`: la Reina y quien la enfrenta en todas sus poses, la bandada, la plaza, el
Obelisco, las bombuchas y los enchastres. Se ve con `?prueba=reina`.

### La carrera

`npm run carrera` (con `--rapido`, un borrador) modela con `scripts/carrera` lo de ese nivel, en
`public/assets/carrera`: las cupecitas en volumen (seis colores, derechas y doblando, y el trompo del
jugador), la pista y el pasto (vistos de arriba; el juego los pone en perspectiva y se repiten cada
120 unidades), el horizonte, la tribuna, los carteles y lo que hay tirado. Se ve con `?prueba=carrera`.

### La plaza del paseaperros

`npm run paseaperros` (con `--rapido`, un borrador) modela con `scripts/paseaperros` lo de ese nivel,
en `public/assets/paseaperros`: el piso (se repite cada 320 unidades), los puestos de la feria, las
mesas, el banco, el cantero y los banderines. Se ve con `?prueba=paseaperros`.

### El edificio del limpiavidrios

`npm run limpiavidrios` (con `--rapido`, un borrador) modela con `scripts/limpiavidrios` lo de ese
nivel, en `public/assets/limpiavidrios`: el limpiavidrios en su silleta, la pared (se repite en
cada piso y sus ventanas son agujeros: la gente se dibuja atrás), la medianera, la azotea, la
entrada y lo que estorba. Los de adentro son los vecinos y los gatos de siempre.

### Fondos por capas (un tramo de cuadra entero)

Además de las piezas sueltas, un fondo puede llegar como un **tramo de cuadra
dibujado entero y separado en capas** (el primero es el de Versalles, pasaje
Aguaribay: `source/fondos/aguaribay-01/`, del paquete
`Esquiva_Soretes_Aguaribay_Capas_v01.zip`). El juego lo usa así:

| Capa | Cómo se mueve | Para qué |
| --- | --- | --- |
| Cielo | Parallax 0,05 (casi quieto) | Se ve arriba de las casas bajas |
| Ciudad lejana | Parallax 0,18 | Siluetas detrás de todo |
| Vegetación de atrás | Parallax 0,40 | Copas que asoman entre las casas |
| Fachadas | **Con la calle** (en coordenadas del mundo) | Las casas: no patinan contra la vereda |
| Vereda, cordón y calle | **Con la calle** | El piso por donde se camina |
| Árboles sueltos | **Con la calle**, ordenados por la profundidad del pie | El pibe pasa por delante o por detrás |

Las fachadas nunca tienen parallax: si la pared se moviera distinto que la
vereda, el pibe parecería patinar contra las puertas y los árboles.

**Convertir un paquete** (recorta, limpia, vuelve repetibles el cielo, el suelo
y las capas de atrás, y mide el árbol):

```bash
npm run fondos -- scripts/fondos/aguaribay-01.json --debug
```

La configuración (`scripts/fondos/<tramo>.json`) dice dónde están las capas,
las filas del dibujo donde apoyan las casas, empieza el cordón y empieza la
calle, una medida conocida (una puerta de 2,2 m) para medir las proporciones y los
arreglos de la separación automática (manchas a borrar, parches del cielo, la
guía del tronco del árbol). Si el paquete trae su propio suelo visto desde
arriba, `ground.parts` nombra sus partes (vereda, cordón y calle, en ese orden) y
`ground.pxPerUnit` cuántos píxeles mide cada unidad (6 = ×6): ese suelo se usa
tal cual, con cualquier escala de las fachadas. Genera las imágenes en
`public/assets/fondos/<tramo>/`, sus medidas en `src/data/backdrops/<tramo>.json`
y, con `--debug`, imágenes de control en `art/debug/fondo-<tramo>-*.png` (la
composición con las líneas marcadas y los empalmes del suelo y del cielo).
El fondo se declara en `src/data/backdrops.ts` (factores de parallax, calles
donde va y los árboles propios del tramo).

**Probarlo:**

- `?prueba=fondo` abre la **escena de prueba**: cuatro tramos seguidos, una
  esquina con su calle transversal y dos tramos más, con el pibe y la cámara
  del juego. Teclas: `1`–`6` muestran u ocultan cada capa, `B` cambia la escala
  (`+` y `-` la ajustan de a poco), `F` los factores de parallax, `C` la
  cámara (la del juego, una sin redondear y una libre), `V` aleja la vista
  (el recuadro amarillo es la pantalla del juego), `T` lleva al próximo
  empalme entre tramos (`Mayús`+`T`, al anterior), `O` mece o frena las copas,
  `L` muestra las guías (líneas del piso, regla de la puerta, la y del pie de
  cada árbol) y `H` la ayuda.
- `&escala=realista` (o `intermedia`, o `encuadre`) cambia la escala del fondo
  en un nivel, para comparar (sólo cambia el dibujo).
- `?level=versalles-1&fondo=aguaribay` juega el nivel con el fondo en las
  cuadras del pasaje Aguaribay (las de Madero siguen con las casas de
  siempre). Sólo cambia el dibujo: soretes, colisiones, cruces y récords son
  los mismos. Los árboles del nivel usan el árbol del paquete en el mismo lugar
  y con la misma huella.

**Lo que mostró el primer paquete (Aguaribay v01) y conviene pedir en el próximo:**

1. **Resolución:** con la escala elegida (realista, punto 3) este paquete
   tiene 3,6 px por unidad: no llega a los 4 que pide 1920×1080, así que el
   juego lo agranda y se ve apenas borroso. El próximo tiene que venir más
   grande: la **puerta de 2,2 m, de 274 px** para ×4 (el mismo tramo, de unos
   **2420 px de ancho**) y **de 411 px** para pantallas grandes (×6: unos
   **3630 px de ancho**). En este paquete la puerta mide 246 px y el tramo,
   2172 px.
2. **Vereda y calle vistas desde arriba:** la vereda del paquete v01 era una
   tira de frente de 47 px (13 u) y el juego necesita **86 u de vereda** para
   caminar en profundidad (344 px ×4, 516 px ×6) y **50 u de calle**. Llegó
   aparte en el **paquete v02 ("suelo técnico", 29 de noviembre de 2026)**:
   vereda, cordón y calle de adoquines vistos desde arriba, a ×6 y repetibles
   cada 960 px (160 u). Era un **patrón de prueba** (sus fuentes están en
   `source/fondos/aguaribay-suelo-v02/`) y sus baldosas, de unas 13 × 11 u, no
   coincidían con las flojas. **Ya no hace falta pedirlo:** en los niveles se usa
   el piso de plastilina del juego ("El piso", arriba) también en estos tramos.
   El del paquete se ve sólo en la escena de prueba.
3. **Escala: realista** (decidido el 29 de noviembre de 2026, después de
   probar las tres). Las puertas y las casas miden lo que medirían al lado del
   pibe, que así se ve como un chico de 1,35 m. El precio: la franja de 128 u
   muestra 4,1 m de alto, así que en este tramo la casa baja la llena casi
   entera, del cielo asoman unas 7 u y la ciudad y las copas de atrás casi no
   se ven. Con la escala de encuadre se veían los techos, el cielo y el
   parallax, pero el pibe parecía de 1,83 m. Para que todos los tramos tengan
   la misma proporción, **un metro tiene que medir lo mismo en todos los
   dibujos** (la puerta de 2,2 m, 411 px ×6) y la base de las casas tiene que
   quedar en la misma fila. Lo que pase de 4,1 m por encima de la base no se
   ve al jugar. La escena de prueba sigue mostrando las otras dos escalas con
   la tecla `B`.
4. **La separación automática:** las capas 04 y 05 cortan en filas que no
   son las de la vereda y la calle (el conversor vuelve a cortar en las líneas
   reales), había dos nubes pegadas en la capa de fachadas, la última fila de
   las fachadas venía semitransparente, el cielo tenía un parche y una nube
   cortada, y el árbol suelto traía pegados la puerta, el murito y la reja de
   atrás del tronco (y un pedazo de cielo con una antena). Todo eso se arregla
   en la conversión, pero lo ideal es exportar **cada capa desde el archivo
   original, con fondo transparente de verdad**, y cada árbol por separado.
5. **Empalmes:** el tramo 01 repetido une un pilar de ladrillo con un muro de
   piedra y se lee como dos casas distintas: sirve. Para que no se repita la
   misma cuadra hacen falta más tramos (02, 03...) de la misma altura y con la
   base de las casas en la misma fila.
6. **Esquinas:** siguen siendo las provisionales (el café con cúpula). Faltan
   las de Aguaribay.

### Carteleras para publicidad

Ya hay dos, hechas por programa (24 de diciembre de 2026): la **cartelera** de
paredón, apaisada, y la **afichera** de pie, vertical. Las medidas de los avisos
están en [docs/PUBLICIDAD.md](../docs/PUBLICIDAD.md).

Más adelante puede haber en otros lugares: la parte de atrás de los kioscos de
diarios, el panel de los refugios de colectivo, pantallas en el centro, el
costado de los colectivos... Para dibujar una:

- Dibujá la cartelera **vacía**: el marco y, adentro, un rectángulo liso de un
  solo color. El juego pone el aviso adentro (y lo cambia sin tocar el dibujo).
- Usá formatos comunes, así sirven los avisos de cualquier anunciante:
  **horizontal 2:1** (cartelera de paredón o de kiosco), **vertical 2:3**
  (refugio de colectivo) y **16:9** (pantalla).
- Mejor como pieza aparte (un kiosco con su cartelera, un refugio) que pintada
  dentro de una fachada: así el juego decide dónde va cada una.

### Cómo mandarlos

- **Primero Versalles**, el barrio de prueba; después San Telmo y esa zona.
- **Cada pieza por separado** (una fachada por imagen, la vereda, cada árbol,
  cada objeto), y junto con ellas **una hoja con los personajes al lado de
  algunas piezas** (una puerta, un auto, un árbol) para ver las proporciones.
- Si partís de fotos de la calle, que sean bien de frente y con luz pareja;
  después se pasan a plastilina con la misma luz para todas.

### Cómo pedirlos (a una IA o a un ilustrador)

- **Vista de frente, sin punto de fuga.** La vereda y la calle se ven desde
  arriba, en ángulo, pero también sin fuga: las líneas de las baldosas, paralelas.
- **El mismo material y la misma luz en todas las piezas**: plastilina y luz
  cálida que viene siempre del mismo lado.
- **Fondo transparente** (o un color plano que el dibujo no use, como verde
  chillón), sin halos ni sombras sobre el fondo.
- **Una pieza por imagen**, con un margen chico alrededor.
- **Las piezas que se repiten** (vereda, cordón, calle, ciudad lejana) tienen
  que empalmar: lo que sale por el borde derecho sigue por el izquierdo.
- **Grandes**: al menos ×4; lo ideal, ×6 (ver las tablas).
- Guardalas en `art/source/` con nombres claros: `fachada-kiosco.png`,
  `vereda.png`, `arbol-1.png`...

## Logo de la portada

La marca llegó el 8 de diciembre de 2026 y está en `source/marca/`:

- `logo-principal.png` (1254 × 1254): el cartel con el obelisco, el mate, el farol y el
  sorete sobre la vereda. Es el del menú y la portada.
- `logo-horizontal.png` (2172 × 724): la versión apaisada. Se usa en la imagen para compartir.
- `piezas.png`: la versión compacta, el isotipo, la "ES" (los íconos salen de ahí), el sorete,
  el mate y el farol sueltos.
- `brand-board.png`: todas las versiones juntas y la paleta: azul marino `#1E315B`, crema
  `#F2E1C8`, amarillo mostaza `#F6B21A`, celeste `#7EC7E8`, marrón `#8B5A3C`, verde `#6BA24A`,
  coral `#E67D6F` y verde azulado `#3E7E72`.

El logo principal viene quieto. Para que siga animado como el GIF de antes (`source/logo.gif`:
el sorete salta y el farol titila), `npm run logo` lo separa en capas y el juego las anima:

- **La placa:** el logo sin el sorete ni sus cuatro chispas. Los huecos se rellenan con lo
  que los rodea, siguiendo el borde del arco del cartel y las filas de baldosas, porque cuando
  el sorete salta se ve lo que tenía atrás.
- **El sorete y las chispas**, cada uno con su sombrita pegada (se mueve con ellos).
- **La luz del farol** apagándose, y dos manchas hechas por código: la sombra de apoyo del
  sorete (se achica y se aclara cuando salta) y el brillo del farol.

La animación va de a pasos, a 12 por segundo, como el stop-motion. Los pasos (cuánto sube el
sorete, cuánto se aplasta y se estira, el tamaño de las chispas y la luz del farol) están en
`PASOS`, en `scripts/logo/capas-logo.mjs`, y los usan el juego y la portada.

```bash
npm run logo                 # o con -- --debug
```

Genera:

- `public/assets/ui/logo-capas.webp|json`: el atlas del juego. El menú muestra el logo de 104
  unidades de alto; el dibujo alcanza para pantallas ×6.
- `src/data/logoArt.json`: dónde va cada pieza y los pasos (lo lee `src/ui/clayLogo.ts`).
- `sitio/logo/`: las capas de la portada en WebP y `logo.css` (posiciones y animación). El HTML
  lo escribe en `sitio/index.html`, entre `<!-- logo: -->` y `<!-- /logo -->`.
- Los íconos, en `sitio/` y en `public/`: `favicon-32.png` y `favicon-64.png` (la "ES"),
  `apple-touch-icon.png` e `icon-512.png` (el logo sobre el azul marino de la marca).
- `sitio/og-image.jpg`: la imagen para compartir (1200 × 630: el logo horizontal sobre el
  atardecer de la portada).

Con `--debug` deja en `art/debug/logo/` qué tomó por cada pieza (`1-piezas`), la placa
rellena (`2-placa` y `2-placa-zona`), los 16 pasos armados como en el juego (`3-pasos`) y el
ícono (`4-icono-es`). Los WebP y el JPEG los escribe Python con Pillow; si no está, quedan en
PNG y lo avisa.

Si llega otra versión del logo principal con el mismo dibujo, alcanza con reemplazar
`logo-principal.png` y correr `npm run logo`. Si el sorete o el farol cambian de lugar, hay que
revisar las cajas donde los busca el script (`SORETE_BOX`, `SPARK_BOX` y `LAMP_BOX`).

## Personajes

| Personaje | Look | Dibujo |
| --- | --- | --- |
| El Pibe de la Gorra | `pibe` | plastilina |
| La Nena del Barrio | `piba` | plastilina (3 de diciembre de 2026) |
| La Nena del Monopatín | `skater` | plastilina (3 de diciembre de 2026) |
| La Corredora | `runner` | plastilina, por programa (25 de diciembre de 2026) |
| Los que se destraban | `portero`, `vieja`, `paseador`, `policia` | plastilina, por programa (25 de diciembre de 2026) |
| El Vecino Desconfiado | `neighbor` | sólo su retrato: todavía no se juega |

Hay dos maneras de hacer un personaje: **dibujado**, a partir de láminas (el
pibe y las dos nenas), o **modelado por programa** (los demás). El juego no
nota la diferencia: los dos dan las mismas hojas con los mismos nombres de
cuadro, anotadas en `src/data/playerArt.ts`.

**Se baja sólo el elegido.** Las tres hojas de un personaje (zapatillas
limpias, una sucia y las dos sucias) pesan entre 370 y 550 KB en ×4. Al abrir el
juego se baja sólo la limpia del elegido; mientras se mira el menú, los retratos
de todos y sus otras dos hojas. Al quedarse un momento sobre otro en la pantalla
de elegir, las de ese se van adelantando. Si no llegan, ese personaje se ve
pixelado y se juega igual
(`src/graphics/characterTextures.ts`).

### Los que se modelan por programa

`npm run personajes` (`scripts/gente/`) los hace con el mismo esqueleto que
[la gente del barrio](#la-gente-del-barrio-y-los-perros). Cada uno tiene 30
cuadros: esperar, respirar, parpadear, 8 de caminar, 8 de correr, el salto, el
poder, los cuatro del sorete pisado, el mareo y el festejo.

| Archivo de `scripts/gente/` | Qué tiene |
| --- | --- |
| `jugables.mjs` | Cómo es cada uno, qué lleva, cómo se mueve y su retrato |
| `poses.mjs` | Las poses que comparten, desde la espera hasta el festejo |
| `generar-personajes.mjs` | Arma las hojas, los retratos y los datos para el juego |

- **La Corredora:** vincha, colita al viento, calza y un reloj cronómetro. Mide lo mismo que el
  pibe y las nenas.
- **El Portero** es Roberto, el mismo que barre en las misiones, con zapatillas claras (en unos
  zapatos marrones no se notaría el barro). Saca la escoba sólo para su poder.
- **La Vieja de la Manguera** es Marta: vestido floreado, delantal y el rollo de manguera al
  hombro, con la punta siempre en la mano. El agua sale de ahí.
- **El Paseador** lleva las correas en la mano, y la mano se mueve con él.
- **El Policía:** camisa celeste, guantes blancos y el silbato colgado, que se lleva a la boca.

`npm run personajes -- vieja` hace sólo sus hojas, `-- vieja-portrait`, su retrato, y
`-- --rapido`, una pasada de prueba con menos detalle. Los cinco enteros tardan varios minutos.
El `.json` de cada hoja dice, además de los cuadros:

- `origin`: dónde apoya los pies. Ahí se para y sobre ese punto se da vuelta.
- `cycles`: cuánto avanza en una vuelta de caminar y de correr. La corrida sigue la velocidad y
  los pies no patinan.
- `spots`: dónde está, en cada cuadro, la mano de las correas, la punta de la manguera o la boca.
- El cuadro `head`: la cabecita de la barra de progreso y del mapa.

Los adultos miden 1,7 m al lado del pibe, también cuando se juegan. **Es sólo dibujo:** la
huella, los choques y los récords son los mismos. `tests/playerArt.test.ts` revisa todo esto.

### Los que vienen de láminas

Cada personaje de a pie viene en **cinco imágenes, una por animación**. Las del
pibe:

| Imagen | Poses | Qué usa el juego (fila.columna) |
| --- | --- | --- |
| `caminar` | 8 (2 filas de 4) | los 8 pasos de caminar |
| `correr` | 8 (2 filas de 4) | un paso en 4 poses: aterriza (0.3), apoyo (0.0), impulso (1.1) y en el aire (0.2) |
| `saltar` | 6 (2 filas de 3) | preparar el salto (0.0), subir (0.2), bajar (1.1) y festejar (1.0 y 0.2) |
| `poder` | 6 (2 filas de 3) | quieto (0.0, que también es el retrato), respirar (1.2) y el poder (0.2) |
| `sorete` | 8 (2 filas de 4) | el susto (0.1), el pie levantado (0.3), mirar la suela (1.0), el asco (1.1) y mareado (0.2) |

Las de **la Nena del Barrio** son las mismas cinco, con las poses en otro
orden:

| Imagen | Poses | Qué usa el juego (fila.columna) |
| --- | --- | --- |
| `caminar` | 8 (2 filas de 4) | los 8 pasos de caminar |
| `correr` | 8 (2 filas de 4) | el segundo paso: aterriza (1.0), apoyo (1.1), impulso (1.2) y en el aire (1.3) |
| `saltar` | 6 (2 filas de 3) | preparar el salto (0.0), subir (0.2), bajar (1.1) y el salto con los brazos abiertos (1.0), que es su poder y su festejo |
| `poder` | 6 (2 filas de 3) | quieta (0.0, que también es el retrato) y respirar (1.2) |
| `sorete` | 8 (2 filas de 4) | el susto (0.2), el pie levantado (1.0), mirar la suela (1.1), el asco (1.2) y mareada (1.3) |

**La Nena del Monopatín** va siempre arriba del monopatín y viene en cuatro
imágenes de 8 poses (2 filas de 4):

| Imagen | Qué usa el juego (fila.columna) |
| --- | --- |
| `andar` | quieta (0.0 y 1.3), deslizarse (0.0), el impulso con el pie (0.1 y 0.2) y, yendo rápido, medio agachada (1.2) |
| `saltar` | agacharse (0.1), en el aire (0.3) y bajar (1.0) |
| `turbo` | el caballito (0.3): es su poder y parte del festejo |
| `sorete` | el susto (0.2), mirar para atrás (0.3), mirar la suela (1.0), el asco (1.1) y resignada (1.3) |

Cada personaje tiene su configuración (`scripts/sprites/<look>.json`), con una
nota (`"note"`) que cuenta por qué se eligió cada pose. Se completa mirando las
imágenes de control (más abajo).

**Falta dibujar:**

- **La Nena del Barrio de pie y tranquila.** Hoy espera en guardia y con el
  ceño fruncido: son las únicas poses de pie de su paquete (las de `poder`).
- **El doble salto de la Nena del Barrio.** Su imagen `poder` trae una
  embestida, que es el poder del pibe; por ahora, en el segundo salto abre los
  brazos, con el mismo dibujo del festejo.

**Sobre ruedas.** La nena del monopatín no da pasos: se desliza y cada tanto se
da impulso con un pie. Por eso sus ciclos van por tiempo (`"seconds"`) y no por
distancia, sus cuadros se acomodan por la tabla (`"anchor"`), para que el
monopatín no se le corra por debajo, y lo que se embarra son las ruedas. Para
otro personaje sobre ruedas conviene pedir: de pie deslizándose, dos poses del
impulso (la pierna yendo hacia atrás y estirada), una agachada para ir rápido,
y el vehículo siempre de perfil, entero y del mismo tamaño.

**La corrida.** De las ocho poses de `correr` del pibe se usan cuatro: las
otras repetían el apoyo o apoyaban los dos pies a la vez, y puestas en fila el
pibe parecía patinar. De perfil las dos piernas se ven iguales, así que alcanza
con **un paso** que se repite. Para los próximos personajes conviene pedirlo
así: **aterrizaje** (el pie de adelante recién apoyado), **apoyo** (el cuerpo
un poco más abajo, el pie debajo), **impulso** (el pie de atrás empujando) y
**vuelo** (los dos pies en el aire, dibujado más arriba que la línea del
piso), con la cabeza a la misma altura salvo en el apoyo. Con una pose más
entre cada una (8 en total) queda todavía más suave.

- **Tamaño:** en las imágenes del pibe cada pose mide entre 350 y 450 px de
  alto, y así se ve nítido hasta en pantallas ×6 (el personaje mide 42 u: 168 px
  en ×4 y 252 px en ×6). Mínimo: 170 px por pose; para ×6, 250 px o más.
- **Fondo transparente de verdad** (o un color plano que el personaje no use),
  sin bordes ni halos de otro color.
- **Todas las poses mirando a la derecha** (el juego las da vuelta para ir a la
  izquierda) y, en cada fila, con los **pies sobre la misma línea** (la pose en
  el aire de la corrida, más arriba: el conversor le conserva esa altura).
- **El mismo personaje y del mismo tamaño en las cinco imágenes**: ropa,
  mochila, peinado y proporciones iguales (con IA estos detalles suelen cambiar
  y al animar parpadean). Si una imagen viene a otro tamaño, se corrige con
  `"scale"`: en el pibe, `saltar` vino un 7 % más chica y `sorete`, un 12 %.
- **Zapatillas limpias**, y de un color que no se repita en el pantalón: las
  versiones sucias las hace el conversor, que las ubica por color (`"shoes"`,
  más abajo).
- **Retrato** (selección de personaje): sale de una pose (en el pibe, la
  primera de `poder`) o de una imagen aparte de cuerpo entero, de unos 460 px
  de alto (76 u).

## Convertir las imágenes de un personaje

```bash
npm run sprites -- scripts/sprites/pibe.json --debug    # o piba.json, skater.json
```

Genera, en `public/assets/characters/`:

- `<look>-0@4.webp`, `-1@4` y `-2@4` (y los `@6`), cada uno con su `.json`:
  zapatillas limpias, una sucia y dos sucias, en cuadros de 192×192 (×4) y de
  288×288 (×6). El juego descarga los del tamaño que necesita su pantalla.
- `<look>-portrait.webp`: el retrato.

Los `.webp` los escribe Python con Pillow, como en el resto del arte.

Con `--debug` además genera, en `art/debug/` (no se sube al repositorio):

- `<look>-<imagen>-segments.png`: cada imagen con sus poses numeradas como
  `fila.columna` (para completar la configuración).
- `<look>-0-x4.png` (y `-1`, `-2`): los cuadros convertidos, ampliados.
- `<look>-shoes.png`: qué tomó por zapatilla (o por rueda) en cada cuadro: en
  verde la de adelante, en celeste la otra y en violeta lo que sobre.
- `<look>-portrait-check.png`: el retrato sobre fondo oscuro y claro, para
  revisar que no le queden bordes del fondo original.

Después se suma el personaje a `DRAWN_LOOKS`, en `src/data/playerArt.ts` (y si
antes se modelaba por programa, se saca de `MODELED_LOOKS`). El look es el de
`src/graphics/characterLooks.ts`: `pibe`, `piba`, `skater`, `runner`,
`portero`, `vieja`, `paseador` o `policia`. Si un look está en esas listas, el
juego usa su dibujo en todos lados (partida, menú, selección, barra de
progreso, mapa y avatar online); si no, el provisional.

Para verlo jugar sin elegirlo en el menú: `?level=versalles-1&personaje=runner`
(el look o el id del personaje; en desarrollo o con `?debug`). Y su
configuración se suma a `CONFIGS` en `tests/sprites.test.ts`, que revisa que
estén todos los cuadros, que cada ciclo diga su ritmo y que el barro no manche
otra cosa.

### La configuración (`scripts/sprites/<look>.json`)

```jsonc
{
  "look": "pibe",
  // "smooth" conserva el sombreado de la ilustración; "pixel" la pasa a pixel art.
  "style": "smooth",
  // Genera hojas para pantallas ×4 y ×6.
  "renderScales": [4, 6],
  // Alto del personaje en el juego (unidades) y cuadro que define la escala.
  "targetUnits": 42,
  "reference": "idle0",
  // Limpieza: transparencia mínima y color del borde que dejó el recorte (acá, rojo).
  "clean": { "minAlpha": 128, "fringe": { "minR": 200, "maxG": 60, "maxB": 60, "maxAlpha": 250 } },
  // Separación de los dibujos: área mínima y distancia para unir pedacitos sueltos.
  "minArea": 300,
  "mergeGap": 12,
  // Una imagen por animación; "scale" corrige una imagen dibujada a otro tamaño.
  // "baseline": "row" conserva la altura de cada pose sobre la línea del piso de su
  // fila (la pose en el aire de la corrida queda en el aire, no apoyada).
  "sheets": {
    "caminar": { "source": "art/source/pibe-plastilina-caminar.png" },
    "correr": { "source": "art/source/pibe-plastilina-correr.png", "baseline": "row" },
    "saltar": { "source": "art/source/pibe-plastilina-saltar.png", "scale": 1.07 }
  },
  // El retrato sale de una pose.
  "portrait": { "sheet": "poder", "sprite": [0, 0] },
  // Cuadro del juego → [imagen, fila, columna]. También admite
  // { "sheet", "sprite": [fila, columna], "scale", "flip", "nudge" (corrimiento) }.
  "frames": {
    "idle0": ["poder", 0, 0],
    "walk0": ["caminar", 0, 0]
  },
  // Ciclos: sus cuadros se alinean por la cabeza (no tiembla de un cuadro al otro;
  // "headBand" dice qué parte de arriba del dibujo es la cabeza, 0.3 por defecto) y
  // "distance" es lo que avanza el personaje en una vuelta del ciclo (unidades).
  "cycles": {
    "walk": { "frames": ["walk0", "walk1", "walk2", "walk3", "walk4", "walk5", "walk6", "walk7"], "distance": 30 },
    "run": { "frames": ["run0", "run1", "run2", "run3"], "distance": 33 }
  },
  // Las zapatillas, para embarrarlas: dónde buscarlas y de qué color son (ver abajo).
  "shoes": {
    "band": 0.4,
    "accent": { "hue": [340, 12], "minSat": 0.3, "minVal": 0.3 },
    "body": { "maxSat": 0.32, "minVal": 0.5 },
    "minAccent": 0.15
  }
}
```

Con `"distance"`, la corrida se anima a la velocidad justa para que **los pies
no patinen** (y las piernas se apuran o se frenan con la velocidad real: una
baldosa floja, un turbo). Se mide en los cuadros ya convertidos: cuánto
retrocede el pie de apoyo de un cuadro al siguiente, por la cantidad de
cuadros. Conviene redondearla para que dé un ritmo parejo: con 33 u, el pibe
corre a 15 cuadros por segundo, 4 refrescos justos de una pantalla de 60 Hz.
La caminata queda con su ritmo de siempre (en el juego se camina más rápido de
lo que dan los pasos dibujados); su distancia la usa la portada, donde el pibe
pasea despacio.

**Sobre ruedas: `"seconds"`, `"sequence"` y `"anchor"`.** La nena del monopatín
no da pasos, así que sus ciclos no llevan `"distance"`:

```jsonc
  // La tabla del monopatín: el rosa del 16 % de abajo del dibujo. Todos los cuadros se acomodan
  // por ahí (y no por el torso o la cabeza): el monopatín queda quieto debajo de ella.
  "anchor": { "band": 0.16, "color": { "hue": [322, 356], "minSat": 0.35, "minVal": 0.45 } },
  "cycles": {
    // "seconds": lo que dura una vuelta a la velocidad normal. "sequence": el orden en que se
    // muestran los cuadros (los repetidos son el rato que va deslizándose).
    "walk": {
      "frames": ["walk0", "walk1", "walk2"],
      "sequence": ["walk0", "walk0", "walk0", "walk0", "walk0", "walk1", "walk2", "walk2", "walk1"],
      "seconds": 1.26
    }
  }
```

A la velocidad base (la del pibe), una vuelta dura 1,26 s caminando y 0,72 s
corriendo; ella va un poco más rápido y se impulsa cada 1,2 s y cada 0,65 s. Si
la velocidad cambia (el turbo, una baldosa floja), el ritmo acompaña.

**Zapatillas sucias: `"shoes"`.** El conversor ubica las zapatillas por color,
en la parte de abajo de la figura, y pinta el barro sólo ahí: la suela y la
punta, con el borde ondulado y alguna salpicadura, conservando el sombreado
del dibujo. Con un sorete pisado se embarra la de adelante y con dos, las dos.

- `"band"`: qué parte de abajo de la figura se mira (0.4 = el 40 %).
- `"accent"`: el color propio de la zapatilla (el rojo de las del pibe, el
  rosa de las de la nena) y `"body"`, el resto (la suela y la puntera
  blancas). Cada color se describe con `"hue"` (el tono, de 0 a 360 grados,
  `[desde, hasta]`; `[340, 12]` pasa por el 0), `"minSat"` y `"maxSat"` (qué
  tan vivo, de 0 a 1) y `"minVal"` y `"maxVal"` (qué tan claro).
- `"minAccent"`: cuánto del color propio tiene que tener una mancha para ser
  una zapatilla (0.15 = el 15 %). Así no se toman por zapatilla la remera
  rayada del pibe, una mano o la raya blanca de un pantalón.
- `"minArea"` y `"maxArea"` (en unidades cuadradas; 6 y 48 si no se dicen): lo
  más chico se descarta y lo más grande son las dos zapatillas superpuestas
  (un pie pasa por delante del otro), que se parten al medio.
- `"open"` y `"fill"` (en unidades; 0.75 y 0.3): lo más fino que `"open"` no es
  una zapatilla, y los huequitos de hasta `"fill"` se tapan antes de mirar.
- `"mud": "wheel"`: lo que se busca son ruedas y el barro va en la banda de
  rodamiento. Lo usa la nena del monopatín (sus zapatillas son marrones y el
  barro no se notaría), con el amarillo de las ruedas como color.

Para ajustarlo se mira `art/debug/<look>-shoes.png`; con la variable de entorno
`SHOES_LOG=1`, el conversor además escribe cada mancha que encontró: su
tamaño, cuánto tiene del color propio y si la descartó. Sin `"shoes"` se usa el
método anterior (lo claro o rojo de la parte de abajo, en cuadraditos), que
alcanza para el pixel art.

Cuadros que usa el juego: `idle0`, `idle1`, `blink`, `walk0`…`walk7` y
`run0`…`run7` (los que haya, seguidos desde el 0: el pibe camina con 8 y corre
con 4; la nena del monopatín usa 3 y 3), `jumpPrep`, `jumpUp`, `jumpDown`,
`special0` (su poder), `stepShock` y `stepLift` (pisar un sorete), `stepLook` y
`stepDisgust` (mirar la suela, asco), `dizzy` (mareado) y `win0`, `win1`
(festejo).

La configuración de una sola hoja grande (`"source"`, `"region"`,
`"renderScale"`, `"targetHeight"`) también funciona: es la de la ilustración
anterior del pibe, guardada en `scripts/sprites/pibe-ilustracion.json` junto
con su hoja, `source/pibe-sheet.png`.

### Los dibujos de los niveles especiales

`npm run especiales` arma `public/assets/especiales`: la moto, el paseaperros, el limpiavidrios, la cupecita de la carrera, el bote, el pibe del picado, la Paloma Reina, el gato, el barrilete, la comparsa, la pintora de Caminito y Don Roque (los mismos modelos
de sus niveles) para el mapa y la pantalla del barrio, y el teléfono de la llamada en tres cuadros.
