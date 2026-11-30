# ESQUIVA SORETES — Versalles / Aguaribay — Capas 2.5D (prototipo v01)

## Origen y fidelidad
Este pack toma como base el panorama de maqueta generado para el primer tramo de Aguaribay que incorpora la casa de referencia completa (dos ventanas y puerta central). No equivale a un fotomontaje exacto de toda la cuadra ni sustituye las fotografías. El resto de la cuadra original queda en `refs/` como referencia para próximas iteraciones; también se adjunta un ensayo de panorama largo con una transición visible que no debe usarse todavía en producción; en esta prueba se priorizó un único tramo gráfico coherente, sin árboles delanteros incrustados. El skyline distante es una reconstrucción artística aproximada.

## Archivos
- `AGUARIBAY_tramo01_base_sin_arbol.png`: vista limpia para comparar y validar (2172 × 724 px).
- `AGUARIBAY_tramo01_con_arbol.jpg`: mockup opcional con el árbol en primer plano.
- `layers/00_cielo.png`: cielo de fondo, opaco.
- `layers/01_edificios_lejanos.png`: skyline ilustrado con alpha, aproximado.
- `layers/02_vegetacion_trasera.png`: recortes de copas detrás de fachadas (prototipo de segmentación por color).
- `layers/03_fachadas_completas.png`: fachadas sin cielo azul ni superficie del suelo (segmentación automática inicial).
- `layers/04_vereda_y_cordon.png`: suelo de vereda y cordón, con transparencia en el resto.
- `layers/05_calle_adoquinada.png`: calle, con transparencia en el resto.
- `layers/06_arbol_cercano.png`: árbol cercano montado a coordenadas de cuadra (segmentación automática a revisar).
- `layers/arbol_individual.png`: árbol aislado para ubicarlo como entidad dinámica.
- `VISTA_CAPAS_COMBINADAS.jpg`: chequeo rápido de composición.
- `PREVIEW_PARALLAX.gif`: vista en desplazamiento simulada de las capas.
- `refs/panorama_extendido_ensamble_exploratorio.jpg`: montaje largo que conserva el resto de las casas del panorama inicial; hay una unión visible en el tramo casa-garaje. Para su uso final requiere retocar el empalme y recortar árboles incrustados.
- `refs/`: el panorama previo y la casa corregida aislada, para comparación y mejoras futuras.

## Orden y movimiento
0. Cielo: factor cámara 0.05 (o imagen fija); sin colisiones.
1. Skyline: scrollFactor 0.18; sin colisiones.
2. Vegetación trasera: scrollFactor 0.38-0.55; decoración sin colisiones.
3. Fachadas: **factor 1.00**. No separar la pared en parallax si puerta/esquina/árbol se anclan a coordenadas del mundo.
4. Vereda/cordón: **factor 1.00** (misma escala que colisiones y personaje).
5. Calle: **factor 1.00** (coordenadas reales del juego, cruces / coches).
6. Árbol de primer plano: **factor 1.00** y profundidad dinámica en función de su pie (y).

IMPORTANTE: no desplazar las fachadas a 0.5 mientras la vereda se desplaza a 1: eso hace que el personaje se deslice respecto de puertas, árboles y obstáculos. El parallax visual debe estar sobre todo DETRÁS de los edificios; los objetos jugables se anclan a worldX/worldY.

## Animación ambiental
- Árbol: ligera oscilación de copa (2 a 3 px) o algunos sprites sueltos de hojas; NO mover el tronco de su punto de contacto.
- Cielo/nubes: deriva lenta independiente o animar nubes adicionales en una capa de sprites.
- Luz y sombras: overlay alpha para horario y estación; no redibujar toda la cuadra por cada horario.
- Animales: gorriones, palomas, lagartijas, gatos y perros en sprites y entidades separadas, nunca horneados en la fachada.

## Validación y limitaciones
Estos PNG son una primera separación por color y máscara, **no** recortes manuales pixel-perfect de cada casa. Revisar los bordes de las copas, huecos contra el cielo, continuidad de puertas y árbol. Para el producto final, conviene exportar cada fachada desde el archivo maestro como PNG transparente y modelar cada árbol/cordón como asset independiente; el fondo compuesto ya es útil para probar escala, cámara y movimiento. Si una capa presenta artefactos visibles, usar el panorama limpio como backdrop temporal y conservar los elementos movibles en sprites independientes.
