# Árboles animados: de dónde sale cada lámina

Son copias, sin tocar, de las hojas 4×3 del paquete
`Esquiva_Soretes_Arboles_Animados_Pack01.zip`, del 1 de diciembre de 2026. El
paquete está en `Documents/Limay/Grafica/trabajos/Limay/Esquiva Soretes/` y
vienen con su `manifest.json`. Cada hoja trae sus 12 cuadros fila por fila, y es
idéntica a los PNG sueltos del paquete (se compararon píxel por píxel).
`npm run arboles` las convierte (configuración: `scripts/arboles/arboles.json`).

| Lámina | En el juego | Qué es |
|---|---|---|
| `01_copa_verde_amarilla_3x4.png` | `brisa-amarillo` | El árbol amarillo de la vereda (`arbol-amarillo`), con brisa. |
| `02_flores_rosas_alto_3x4.png` | `brisa-rosa` | El rosa (`arbol-rosa`), con brisa. |
| `03_copa_redonda_verde_3x4.png` | `brisa-verde` | El verde (`arbol-verde`), con brisa. |
| `04_flores_violetas_3x4.png` | `brisa-jacaranda` | El jacarandá (`arbol-jacaranda`), con brisa. |
| `10_viento_flores_amarillas_3x4.png` | `viento-amarillo` | Un árbol nuevo, de flores amarillas, con viento. |
| `08_pajaro_y_gato_naranja_3x4.png` | `evento-pajaro-gato` | Evento: un pájaro se posa, canta y se va. Después trepa un gato naranja, que se queda en la rama. |
| `09_gato_trepa_pajaro_3x4.png` | `evento-gato-trepa` | Evento: un gato negro trepa hacia un pájaro y vuelve a sentarse al pie. |

## Qué no se usó y por qué

- **05 (árbol grande amarillo), 06 (grande rosado) y 07 (tronco curvo), con
  brisa.** La copa viene **cortada en línea recta** a los costados. Ya venía así
  en `Graficos_1.png`, donde se tocaban con los árboles vecinos. En esos tres
  bordes hay de 30 a 122 filas pegadas a la misma columna, cuando un borde
  natural toca de 2 a 15. En la vereda se notaría. Las copas de primer plano
  siguen siendo las quietas de siempre: tienen el mismo corte, pero cuelgan
  desde arriba y van oscurecidas.
- **Lo repetido:** las hojas **2×4** (8 cuadros, para plantillas viejas), los
  **webp**, los **GIF** (son sólo vista previa) y los cuadros sueltos. Son los
  mismos dibujos.
- **El material de referencia del paquete:** `VISTA_GENERAL.jpg`,
  `README_PARA_CLAUDE.md` y las imágenes quietas de `referencias/`.

## Notas sobre el dibujo

- **Los de brisa (01 a 04):** conservan el dibujo original, y el viento es una
  deformación mínima. El pie queda quieto (±0,1 px), el ciclo cierra (del
  último cuadro al primero cambia lo mismo que entre dos seguidos) y miden lo
  mismo que sus gemelos quietos.
- **Los redibujados (08, 09 y 10):** cambian de forma de un cuadro a otro (el
  tronco, los huecos, la copa). El conversor los alinea por el tronco; en el 08
  la base saltaba 19 px entre cuadros. El 10 «hierve» un poco al mecerse.
- **El gato y el pájaro de 08 y 09:** son parte del dibujo del árbol, no animales
  del juego. Son decoración, a lo sumo una vez por nivel.
- **Las siluetas anchas (08, 09 y 10):** tienen montículos de pasto anchos (de 80
  a 108 u) y el gato al pie. Como el árbol no puede tapar soretes, monedas ni la
  misión, salen menos seguido que los otros.
