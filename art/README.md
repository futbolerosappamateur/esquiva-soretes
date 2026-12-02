# Arte del juego

Acá van los **dibujos originales** del juego (ilustraciones grandes) y las guías
para pedirlos. El juego no los usa directamente: un conversor los limpia y los
lleva al tamaño del juego (por ahora, los personajes, en
`public/assets/characters/`).

## La estética: plastilina

La estética definitiva es la de `source/estetica-fondo.png` y
`source/estetica-fondo-con-pibe.png`: muñecos y maqueta de **plastilina**, con
textura y marcas de dedos, luz cálida de atardecer y colores porteños
(adoquines, baldosas, faroles, toldos a rayas, paredes descascaradas). El pibe
ya está hecho así (`source/pibe-plastilina-*.png`) y es el único dibujo
definitivo. El resto (fachadas, vereda, autos, soretes y los otros personajes)
es provisional, en pixel art.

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
| Fachadas | Una casa por imagen, de frente, con el cielo transparente y la base recta. | 92–128 u de ancho; se ven los 128 u de abajo | 368–512 de ancho; 512 de alto visibles | 552–768 de ancho; 768 visibles |
| Vereda | Baldosas vistas desde arriba, en ángulo (como ahora), de 16 × 8 u (la grilla de las baldosas flojas). Se repite a lo ancho. | 86 u de alto | 344 de alto | 516 de alto |
| Cordón | El frente del cordón. Se repite a lo ancho. | 6 u | 24 | 36 |
| Calle | Adoquines. Se repite a lo ancho; los autos van aparte. | 50 u | 200 | 300 |
| Esquina (fin de cuadra) | La calle que cruza, con la senda peatonal, vista desde arriba. | 112 × 170 u | 448 × 680 | 672 × 1020 |
| Cruce con semáforo | Ochavas, calzada y senda. Los semáforos y los autos que cruzan van aparte. | 140 × 214 u | 560 × 856 | 840 × 1284 |

Vereda, cordón y calle pueden venir juntos, en una sola tira de 142 u de alto
(568 px ×4, 852 px ×6).

### Fachadas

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
- Las fachadas provisionales de pixel art todavía usan las proporciones viejas
  (planta baja de 46 u y pisos de 32 u, con puertas de la mitad del pibe): no
  sirven de modelo para el arte nuevo.
- Hoy hay 14 casas (casa rosa, kiosco, verdulería, garage, antigüedades, casa
  ocre, almacén, bar, casa terracota, pizzería, farmacia, paredón, casa celeste
  y casa bordó) y 2 esquinas de 128 u: el café con cúpula del principio y del
  final de cada cuadra. Las versiones de noche, con las ventanas prendidas, son
  opcionales.

### Objetos sueltos

Cada uno es una imagen aparte, de frente y con fondo transparente, cortada justo
donde toca el piso. El juego los ubica y decide si el pibe pasa por delante o
por detrás.

| Qué | En el juego | ×4 | ×6 |
| --- | --- | --- | --- |
| Árbol (copa de ~46 × 50 u y tronco de ~16 × 82 u) | ~46 × 132 u | 185 × 530 | 280 × 800 |
| Farol | 16 × 82 u | 64 × 328 | 96 × 492 |
| Vecino, paseador, perro (con animación) | 26 × 40 u | 105 × 160 | 160 × 240 |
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
luz). Sale en dos atlas: `public/assets/urbanos/urbanos` (la vereda: se baja
antes del nivel) y `frente` (las copas de primer plano: se bajan después).

- **Árboles de la vereda** (4): van en los lugares de los árboles de siempre,
  con la misma colisión. Son más grandes que los provisionales (5 a 6 m), así
  que cada árbol elige, entre los cuatro modelos y tres tamaños, uno que no
  tape los soretes, las monedas ni la misión que tiene cerca
  (`src/world/clayTrees.ts`, con la silueta que guarda el conversor).
- **Árboles de primer plano**: de los tres árboles grandes se usa sólo la copa
  (el tronco se desvanece), colgando desde arriba de la pantalla y con
  parallax. Con el tronco entero, el árbol cruzaba la vereda y tapaba soretes.
- **Faroles** (4) y **tachos** (2): en los lugares de los de siempre. De noche
  la luz se prende donde está el farol del dibujo.
- **Soretes** (10): cada tipo de obstáculo (común, gigante, camuflado) conserva
  su huella y alterna entre dos dibujos parecidos según el lugar.
- **Falta**: el sorete **pisado** de plastilina (mientras tanto se ve el
  provisional), árboles de otoño e invierno (pelados), el cartel de la parada
  de colectivo, y los árboles con **más resolución**: vinieron a 2 px por
  unidad (la mitad de lo mínimo para 1920×1080). Un árbol de 6 m mide 190 u:
  760 px de alto a ×4, 1140 a ×6.

### Árboles animados

`npm run arboles` convierte las hojas de `source/arboles/` en un atlas por
árbol (`public/assets/arboles/<id>.png|json`) y en `src/data/treeArt.json`. De
dónde sale cada hoja y qué se descartó está en `source/arboles/README.md`; la
configuración, en `scripts/arboles/arboles.json`. El dibujo no se re-muestrea:
queda a la resolución del paquete, la misma de los árboles quietos. Todos los
cuadros comparten un lienzo con el pie en el centro, así se pueden dar vuelta.
`--debug` deja en `art/debug/arboles/` los cuadros de cada uno con su pie y su
base, y `_todos.png` con todos juntos.

En el juego (`src/world/clayTrees.ts` y `src/world/WorldView.ts`):

- **Cuántos hay por nivel:** cada nivel elige **3 dibujos con brisa** (siempre
  los mismos para ese nivel) y, la mitad de las veces, **un árbol con evento**.
- **Cómo se mezclan:** el de brisa reemplaza a su gemelo quieto y los dibujos
  sin brisa en ese nivel siguen quietos. Por eso hay de los dos: según el nivel,
  se mece entre el 42 % y el 73 % de los árboles.
- **Qué pueden tapar:** como los quietos, cada árbol elige un dibujo y un tamaño
  que no tapen soretes, monedas ni la misión. La silueta junta todos los
  cuadros, sin las hojas que caen.
- **Cómo se cargan:** se bajan en segundo plano (unos 4,5 MB de memoria de video
  y 1,4 MB de descarga cada uno). Hasta que llegan queda el árbol quieto, y el
  cambio se hace fuera de la pantalla. Fuera de cámara no se mueven.
- **Los eventos:** arrancan cuando el árbol entra en la pantalla, se ven una vez
  y quedan en su último cuadro. Llevan el piar y el maullido sintetizados de los
  animales.
- **Dónde no hay:** en las cuadras con fondo por capas (ahí está el árbol del
  dibujo) y en invierno (árboles pelados).

**Para probar** (en desarrollo o con `?debug`): `?prueba=arboles` muestra cada
animado junto a su gemelo quieto. En un nivel, `?arbol=todos` usa todos los
dibujos con brisa; `?arbol=evento`, o el id de un evento, pone uno después de la
primera pantalla; `?arbol=no` los deja todos quietos.

**Para los próximos**: los tres árboles grandes (05, 06 y 07) con la copa
entera, sin el corte recto de los costados (servirían en la vereda y en primer
plano), y versiones de otoño e invierno.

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
  - los **perros de los paseadores** y el perro perdido (Toby) siguen siendo los
    provisionales.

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
  de atrás en los cruces) todavía es el provisional: falta cada auto **de
  frente y de atrás** en plastilina.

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
  cuadras del pasaje Aguaribay (las de Madero siguen con las fachadas de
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
   cada 960 px (160 u). El juego ya lo usa (sus fuentes están en
   `source/fondos/aguaribay-suelo-v02/`), pero es un **patrón de prueba**, no
   de plastilina. Para el definitivo:
   - De plastilina, con la misma luz que las fachadas.
   - **Baldosas de 16 × 8 u** (96 × 48 px ×6, 64 × 32 px ×4), con la primera
     fila apoyada en el borde de arriba de la vereda: es la grilla de las
     baldosas flojas del juego. Las del v02 miden unas 13 × 11 u y las flojas
     (los rectángulos grises) no coinciden con las dibujadas.
   - **La baldosa floja dibujada aparte**, igual a las de la vereda (quieta y
     levantada), y las cazuelas de los árboles.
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

El juego va a mostrar avisos en el escenario: carteleras en los paredones, la
parte de atrás de los kioscos de diarios, el panel de los refugios de
colectivo, pantallas en el centro, el costado de los colectivos... Para eso:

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

El logo animado (de plastilina: el sorete salta y el farol titila) está en
`source/logo.gif` y sus cuadros, en `source/logo/`. Para actualizarlo:

```bash
npm run logo                 # arma public/assets/ui/logo.png con los cuadros de source/logo/
```

El conversor suaviza el borde y avisa si los cuadros son chicos. El juego y la
portada usan esa misma hoja **en WebP** (pesa la cuarta parte):
`public/assets/ui/logo.webp` y `sitio/logo-animado.webp`. Se generan a partir
de `public/assets/ui/logo.png` con cualquier conversor a WebP que conserve la
transparencia (por ejemplo, squoosh.app). Para que se
vea nítido en pantallas grandes conviene mandarlo **de 1200 px o más, en PNG
con fondo transparente** y, si es animado, **un PNG por cuadro** (el GIF tiene
256 colores y el borde serruchado). En el menú se muestra de 104 unidades de
alto (`LOGO_UNITS` en `src/assets/manifest.ts`).

## Personajes

Cada personaje viene en **cinco imágenes, una por animación**, como el pibe:

| Imagen | Poses | Qué usa el juego (fila.columna) |
| --- | --- | --- |
| `caminar` | 8 (2 filas de 4) | los 8 pasos de caminar |
| `correr` | 8 (2 filas de 4) | los 8 pasos de correr |
| `saltar` | 6 (2 filas de 3) | preparar el salto (0.0), subir (0.2), bajar (1.1) y festejar (1.0 y 0.2) |
| `poder` | 6 (2 filas de 3) | quieto (0.0, que también es el retrato), respirar (1.2) y el poder (0.2) |
| `sorete` | 8 (2 filas de 4) | el susto (0.1), el pie levantado (0.3), mirar la suela (1.0), el asco (1.1) y mareado (0.2) |

Si los próximos personajes vienen con las poses en ese mismo orden, sirve la
configuración del pibe cambiando sólo los nombres de los archivos.

- **Tamaño:** en las imágenes del pibe cada pose mide entre 350 y 450 px de
  alto, y así se ve nítido hasta en pantallas ×6 (el personaje mide 42 u: 168 px
  en ×4 y 252 px en ×6). Mínimo: 170 px por pose; para ×6, 250 px o más.
- **Fondo transparente de verdad** (o un color plano que el personaje no use),
  sin bordes ni halos de otro color.
- **Todas las poses mirando a la derecha** (el juego las da vuelta para ir a la
  izquierda) y, en cada fila, con los **pies sobre la misma línea**.
- **El mismo personaje y del mismo tamaño en las cinco imágenes**: ropa,
  mochila, peinado y proporciones iguales (con IA estos detalles suelen cambiar
  y al animar parpadean). Si una imagen viene a otro tamaño, se corrige con
  `"scale"`: en el pibe, `saltar` vino un 7 % más chica y `sorete`, un 12 %.
- **Zapatillas limpias**: las versiones sucias las hace el conversor.
- **Retrato** (selección de personaje): sale de una pose (en el pibe, la
  primera de `poder`) o de una imagen aparte de cuerpo entero, de unos 460 px
  de alto (76 u).

## Convertir las imágenes de un personaje

```bash
npm run sprites -- scripts/sprites/pibe.json --debug
```

Genera, en `public/assets/characters/`:

- `<look>-0@4.png`, `-1@4` y `-2@4` (y los `@6`), cada uno con su `.json`:
  zapatillas limpias, una sucia y dos sucias, en cuadros de 192×192 (×4) y de
  288×288 (×6). El juego descarga los del tamaño que necesita su pantalla.
- `<look>-portrait.png`: el retrato.

Con `--debug` además genera, en `art/debug/` (no se sube al repositorio):

- `<look>-<imagen>-segments.png`: cada imagen con sus poses numeradas como
  `fila.columna` (para completar la configuración).
- `<look>-0-x4.png` (y `-1`, `-2`): los cuadros convertidos, ampliados.
- `<look>-portrait-check.png`: el retrato sobre fondo oscuro y claro, para
  revisar que no le queden bordes del fondo original.

Después se declara el personaje en `src/assets/manifest.ts`:

```ts
...characterArt('piba', [4, 6]),
characterPortrait('piba'),
```

El look es el de `src/graphics/characterLooks.ts`: `pibe`, `piba`, `skater`,
`runner`, `portero`, `vieja`, `paseador` o `policia`. Si un look tiene sus
hojas, el juego usa ese dibujo en todos lados (partida, menú, selección, barra
de progreso, mapa y avatar online); si no, el provisional.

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
  "sheets": {
    "caminar": { "source": "art/source/pibe-plastilina-caminar.png" },
    "saltar": { "source": "art/source/pibe-plastilina-saltar.png", "scale": 1.07 }
  },
  // El retrato sale de una pose.
  "portrait": { "sheet": "poder", "sprite": [0, 0] },
  // Cuadro del juego → [imagen, fila, columna]. También admite
  // { "sheet", "sprite": [fila, columna], "scale", "flip", "nudge" (corrimiento) }.
  "frames": {
    "idle0": ["poder", 0, 0],
    "walk0": ["caminar", 0, 0]
  }
}
```

Cuadros que usa el juego: `idle0`, `idle1`, `blink`, `walk0`…`walk7` (4 a 8),
`run0`…`run7` (4 a 8), `jumpPrep`, `jumpUp`, `jumpDown`, `special0` (su
poder), `stepShock` y `stepLift` (pisar un sorete), `stepLook` y `stepDisgust`
(mirar la suela, asco), `dizzy` (mareado) y `win0`, `win1` (festejo).

La configuración de una sola hoja grande (`"source"`, `"region"`,
`"renderScale"`, `"targetHeight"`) también funciona: es la de la ilustración
anterior del pibe, guardada en `scripts/sprites/pibe-ilustracion.json` junto
con su hoja, `source/pibe-sheet.png`.
