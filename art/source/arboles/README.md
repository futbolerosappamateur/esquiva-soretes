# Árboles animados: de dónde sale cada lámina

`npm run arboles` las convierte (configuración: `scripts/arboles/arboles.json`).
Son copias de tres entregas, todas guardadas en
`Documents/Limay/Grafica/trabajos/Limay/Esquiva Soretes/`:

1. **Primer paquete** (`Esquiva_Soretes_Arboles_Animados_Pack01.zip`, 1 de
   diciembre de 2026): las láminas sueltas de esta carpeta, con su
   `manifest.json`.
2. **Frutales** (`Arboles/Esquiva_Soretes_Frutales_Plantillas_v01.zip`, 3 de
   diciembre): la carpeta `frutales/`, con su `manifest.json`.
3. **Árboles con flores** (las siete imágenes sueltas de `Arboles/`, 3 de
   diciembre): la carpeta `flores/`. Venían con el nombre que les pone el
   generador («Imagen de ChatGPT 3 dic 2026, 02_51_25 p.m-1.png», etcétera); acá
   están en el mismo orden, con un nombre que dice qué son.

| Lámina | En el juego | Qué es |
|---|---|---|
| `01_copa_verde_amarilla_3x4.png` | `brisa-amarillo` | El árbol amarillo de la vereda (`arbol-amarillo`), con brisa. |
| `02_flores_rosas_alto_3x4.png` | `brisa-rosa` | El rosa (`arbol-rosa`), con brisa. |
| `03_copa_redonda_verde_3x4.png` | `brisa-verde` | El verde (`arbol-verde`), con brisa. |
| `04_flores_violetas_3x4.png` | `brisa-jacaranda` | El jacarandá (`arbol-jacaranda`), con brisa. |
| `flores/01_rosa_viento_2x4.png` | `rosa-viento` | Árbol de flores rosas: cada tanto, una ráfaga le saca hojas. |
| `flores/02_rosa_pajarito_2x4.png` | `rosa-pajarito` | Evento: un pajarito asoma de la copa, mira y se esconde. |
| `flores/03_rosa_gato_trepa_2x4.png` | `rosa-gato-trepa` | Evento: un gato tricolor trepa por el tronco torcido y vuelve a bajar. |
| `flores/04_rosa_alto_gorrion_2x4.png` | `rosa-gorrion` | Evento (árbol alto): un gorrión sale a una rama y se vuelve a meter. |
| `flores/05_rosa_alto_gato_negro_2x4.png` | `rosa-gato-negro` | Evento (árbol alto): un gato negro espía desde atrás del tronco, trepa un poco y se esconde. |
| `flores/06_rosa_alto_paloma_2x4.png` | `rosa-paloma` | Evento (árbol alto): llega una paloma, se posa en la rama y se queda. |
| `flores/07_violeta_gato_naranja_2x4.png` | `jacaranda-gato` | Evento (flores violetas): un gato naranja espía desde atrás del tronco. |
| `frutales/01_naranjo_gato_reparado_2x4.png` | `naranjo-gato` | Evento: un gato naranja trepa al naranjo y baja. Lámina **reparada** (ver abajo). |
| `frutales/02_frutal_pajaro_3x4.png` | `frutal-pajaro` | Evento: en un frutal de frutos rojos y amarillos, un pájaro canta, salta a una rama más alta y vuelve. |
| `frutales/03_limonero_pajaro_3x4.png` | `limonero-pajaro` | Evento: en el limonero, un pájaro asoma en la copa, canta y se esconde. |

## Qué se reemplazó el 3 de diciembre

Las tres láminas redibujadas del primer paquete salieron del juego y de esta
carpeta (siguen en el paquete y en el historial del repositorio):
`08_pajaro_y_gato_naranja` (`evento-pajaro-gato`), `09_gato_trepa_pajaro`
(`evento-gato-trepa`) y `10_viento_flores_amarillas` (`viento-amarillo`). En su
lugar están los diez árboles nuevos: uno de viento y nueve con animales. Los
cuatro de brisa (01 a 04) quedaron: son los árboles de siempre, meciéndose.

## El naranjo vino mal cortado

La lámina del naranjo mide 1536×1152 y trae **8 cuadros de 384×576** (dos filas
de cuatro: el naranjo es más alto que los otros). El paquete la cortó como si
fueran 12 cuadros de 384×384, así que sus «cuadros» son medio árbol cada uno, y
además borró 11 px en cada borde de celda: a cada naranjo le falta una franja de
22 filas (en el tronco a los de arriba, en la copa a los de abajo).

`node scripts/arboles/reparar-naranjo.mjs` arma
`frutales/01_naranjo_gato_reparado_2x4.png` desde `01_naranjo_gato_3x4.png` (la
del paquete, sin tocar):

- **Fila de arriba:** rellena la franja del tronco con el tronco de arriba y el
  de abajo, espejados y fundidos entre sí.
- **Fila de abajo:** una copa no se puede inventar, así que cada cuadro lleva la
  copa entera de un cuadro de la fila de arriba y, del propio, el tronco con el
  gato y la base, unidos en un tramo de tronco liso.

Se ve bien, pero las copas de los cuatro últimos cuadros son las de los cuatro
primeros. **Si se vuelve a exportar la lámina sin cortar** (o los 8 cuadros
sueltos, enteros), alcanza con copiarla acá, apuntar `arboles.json` a ella y
borrar el reparador.

## Qué no se usó y por qué

- **Del primer paquete, 05 (árbol grande amarillo), 06 (grande rosado) y 07
  (tronco curvo), con brisa.** La copa viene **cortada en línea recta** a los
  costados. Ya venía así en `Graficos_1.png`, donde se tocaban con los árboles
  vecinos. En esos tres bordes hay de 30 a 122 filas pegadas a la misma columna,
  cuando un borde natural toca de 2 a 15. En la vereda se notaría.
- **De los frutales:** la plantilla de tres árboles y los `arboles_individuales`
  (son un cuadro de cada animación; el del naranjo está cortado por la mitad),
  las láminas 2×4 (los mismos cuadros, menos) y los cuadros sueltos.
- **Lo repetido de todos:** los **webp**, los **GIF** (son sólo vista previa) y
  el material de referencia (`VISTA_GENERAL.jpg`, los README de cada paquete).

## Notas sobre el dibujo

- **Los de brisa (01 a 04):** conservan el dibujo original, y el viento es una
  deformación mínima. El pie queda quieto (±0,1 px), el ciclo cierra y miden lo
  mismo que sus gemelos quietos.
- **Los diez nuevos están redibujados cuadro por cuadro:** la copa y el tronco
  cambian un poco de forma de uno a otro. El conversor los alinea por el tronco
  y toma como pie el centro del tronco arriba de las raíces. Por eso los de
  evento están quietos hasta que pasa algo, en vez de mecerse todo el tiempo.
- **Las láminas de `flores/` salen de un «quitar fondo»:** traen una bruma casi
  invisible llena de colores (alfa 1 a 12; en un visor que no mezcla la
  transparencia se ve como un halo rojo y amarillo) y el dibujo no llega a opaco
  (alfa 248 a 253). El conversor borra la bruma, les da a los bordes el color del
  dibujo de al lado y estira el alfa (`"limpiar": true`). Tampoco se dividen
  justo en su grilla (1774×887 en 4×2): cada pieza va a la celda donde cae su
  centro (`"celdas": "sueltas"`).
- **Las de `frutales/` vienen con alfa de todo o nada** (sin borde suave): a la
  escala del juego no se nota.
- **El gato y los pájaros son parte del dibujo del árbol,** no animales del
  juego: son decoración y no tienen reglas.
- **Qué pueden tapar:** son árboles finos (de 100 a 128 u de ancho con la copa,
  contra 139 a 196 de los de siempre), así que encuentran lugar más fácil que
  los tres que reemplazan, que tenían montículos de pasto de 80 a 108 u.
