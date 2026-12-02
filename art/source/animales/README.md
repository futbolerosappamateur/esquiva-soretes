# Animales: de dónde sale cada lámina

Copias (sin tocar) de las láminas elegidas de la carpeta
`Documents/Limay/Grafica/trabajos/Limay/Esquiva Soretes/Animales/`. El conversor
(`npm run animales`, configuración en `scripts/animales/animales.json`) las
limpia, separa los cuadros y arma un atlas por animal en `public/assets/animales/`.
Los originales quedan en esa carpeta: no se borró ni se reescribió nada.

| Archivo | Original | Qué es |
| --- | --- | --- |
| `gato-gris-camina.png` | `Imagen de ChatGPT 26 nov 2026, 01_12_17 a.m-1.png` | gato gris, caminata de 8 cuadros |
| `gato-negro-camina.png` | `Imagen de ChatGPT … 01_12_22 a.m-2.png` | gato negro, caminata de 8 cuadros |
| `gato-peludo-descansa.png` | `Imagen de ChatGPT … 01_12_24 a.m-3.png` | gato peludo blanco y negro: duerme, se despierta, se estira y se sienta |
| `gato-naranja-camina.png` | `Imagen de ChatGPT … 01_12_26 a.m-4.png` | gato naranja atigrado, caminata de 8 cuadros |
| `gatito-juega.png` | `Imagen de ChatGPT … 01_12_28 a.m-5.png` | gatito carey: se agazapa, salta, cae y da un zarpazo |
| `gato-atigrado-camina.png` | `Esquiva_Soretes_Versalles_Pack01_Animales.zip` → `cat_tabby_walk_2x4.png` | gato atigrado gris, caminata |
| `gato-tuxedo-mira.png` | `Esquiva_Soretes_Versalles_Pack02_Animales.zip` → `cat_tuxedo_idle_2x4.png` | gato blanco y negro sentado: mira y parpadea |
| `gato-colorado-huye.png` | Pack02 → `cat_orange_runaway_2x4.png` | gato colorado corriendo |
| `perra-negra.png` | `Perra de plastilina en movimiento.png` | la perrita: parada, caminando, olfateando y un saltito |
| `perro-grande-corre.png` | Pack01 → `dog_big_chase_run_2x4.png` | perro grande: alerta (cuadro 1) y carrera (2 a 8) |
| `perro-chico-ladra.png` | Pack02 → `dog_small_bark_2x4.png` | perro chico ladrando |
| `palomas-y-gorriones.png` | `Sprite Sheet de Gorriones y Palomas-4.png` | gorrión y paloma: caminar (8), picotear (4), volar (8), aterrizar (6) |
| `rata-corre.png` | Pack02 → `rat_gray_scurry_2x4.png` | rata corriendo |
| `rata-susto.png` | Pack02 → `rat_gray_startled_2x4.png` | rata que se asusta (y olfatea) |
| `lagartija-reposo.png` | `Esquiva_Soretes_Versalles_Lagartija_Pack02.zip` → `lagartija_reposo_2x4.png` | lagartija tomando sol |
| `lagartija-huye.png` | Lagartija Pack02 → `lagartija_huir_2x4.png` | lagartija corriendo (de perfil) |
| `lagartija-pared.png` | Lagartija Pack02 → `lagartija_pared_horizontal_2x4.png` | lagartija en la pared (de lomo); girada, trepa |

## Lo que no se usó, y por qué

- **`Esquiva_Soretes_Versalles_Aves_Pack01/`** (gorrión y paloma: suelo, vuelo,
  aterrizaje): 21 de los 48 cuadros tienen **cortes rectos** (picos y puntas de
  ala cortados a la derecha, la panza cortada abajo en el vuelo; en la paloma
  volando, los 8). Se recortaron de la lámina original con cuadros que se
  pisaban. Se usó la lámina original (`Sprite Sheet de Gorriones y Palomas-4.png`),
  donde cada cuadro está entero.
- **`Sprite Sheet de Gorriones y Palomas-2.png`**: las mismas aves (posado,
  caminata, vuelo, picoteo, despegue, aterrizaje de 4 cuadros) con otras
  proporciones que la lámina 4. Para que el pájaro no cambie de forma al pasar
  de una animación a otra se usó una sola lámina. El "posado" y el "despegue"
  servirían si se redibujan con las proporciones de la 4.
- **`Sprite de Gorriones de Plastilina-3.png`**: otro diseño de gorrión (cejas,
  ojos grandes) con rayitas de acción dibujadas en los cuadros.
- **`Gorrión de arcilla cantando-1.png`, `Gorrión de plastilina en vuelo-5.png`
  y `-6.png`**: ilustraciones sueltas de una sola pose, de frente, en otro
  estilo: no son animaciones.
- **`lagartija_trepar_*`** (`Esquiva_Soretes_Lagartija_Versalles.zip`): es otra
  lagartija (un gecko verde con manchas, visto de arriba): la lagartija
  cambiaría de color y de forma al pasar de una animación a otra. Además, la
  cabeza está cortada arriba en los cuadros 3, 4 y 8, y está pixelada
  (agrandada). Para trepar se gira la de `lagartija_pared_horizontal`.
- **`dog_medium_walk`** (Pack02, el perro mediano): los cuadros 1 y 2 son
  **bastante más grandes** (un 20 a 30 % más anchos) que el resto (al caminar "latiría") y la lámina mezcla
  caminata y olfateo, así que no tiene un ciclo de caminata utilizable.
- **Duplicados**: las carpetas sueltas `lagartija_*` son el contenido de los
  zip; los `.webp` son las mismas hojas que los `.png`; los cuadros sueltos
  (`frames/00.png`…) son los de las hojas; los `.gif` y `_contacto.jpg` son
  para revisar.

## Cómo se eligieron los cuadros

Todas las láminas vienen sobre una grilla regular (el animal, en el mismo lugar
de cada celda: el hocico y las patas coinciden), así que los cuadros se
registran por su celda y se apoyan en el piso de la animación. Se midió cuánto
cambia la silueta entre cuadros seguidos (incluido el último con el primero)
para elegir ciclos sin saltos:

- La **perrita**: el ciclo de caminata es 1-2-3-4 (los cuadros 5 y 6 tienen la
  cola levantada y saltan al volver al 2).
- La **paloma** camina con los cuadros 1 a 5 (del 8 al 1 hay un salto).
- La **lagartija en la pared** usa los cuadros 2 a 8; el reposo va y vuelve.
- El **gato peludo** no trae el piso parejo en la segunda fila: cada cuadro se
  apoya en su propio piso.
