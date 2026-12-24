# Esquiva Soretes — Autos clásicos solo con conductor (Pack 02)

Se incluyen 12 vehículos estilo plastilina/stop motion, todos vistos de perfil hacia la derecha. Cada uno lleva **solo un conductor**, sin acompañantes. Cada PNG y WebP tiene transparencia real (canal alfa).

## Archivos
- `AUTOS_12_SOLO_CONDUCTOR_3x4.png` y `.webp`: hojas completas de 3 columnas x 4 filas. Cada celda es de 512 x 256 px.
- `png/` y `webp/`: 12 vehículos individuales, recortados con márgenes y manteniendo la transparencia. Se recomienda usar estos archivos en Phaser.
- `asset_manifest.json`: nombres y dimensiones.
- `VISTA_GENERAL.jpg`: solo previsualización; este archivo NO es transparente.

## Integración sugerida en Phaser
- Cargar cada auto como imagen individual y animar su desplazamiento sobre el eje X de la calle.
- Dibujar sobre la capa de calzada, con depth dependiente de la posición Y (huella de ruedas).
- Las ruedas todavía son parte de una imagen estática. Para girarlas habrá que separarlas o generar nuevas variantes.
- Para circular hacia la izquierda, verificar si conviene invertir el sprite o preparar vista con conductor del lado correcto: `flipX` invierte también el volante y el conductor.
- No usar sprites estacionados, como solicitó el proyecto. Los 12 modelos son vehículos en tránsito.
- Dimensionar respetando proporciones entre compactos, sedanes, familiar, combi y camioneta.
- Validar el contacto de las ruedas con la calzada y las colisiones al cruzar con semáforo.

## Control de calidad
Es una tanda visual, no incluye animaciones de ruedas ni vistas frontal/trasera. Revisar escala en runtime antes de integrarla definitivamente.
