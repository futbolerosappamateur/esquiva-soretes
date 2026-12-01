# ESQUIVA SORETES — AUTOS CLÁSICOS CON CONDUCTOR

Paquete de prototipos visuales para Phaser.

- `autos_nuevos/`: 8 vehículos de las dos últimas láminas aprobadas, recortados a PNG/WebP con alfa real. Todos incluyen conductor visible y algunos pasajeros.
- `clasicos_adicionales/`: 9 reinterpretaciones de los autos clásicos del primer lote, esta vez con conductor y en algunos casos pasajeros. No son calcos exactos de los bocetos anteriores.
- `hojas/`: dos planillas transparentes de referencia.
- `VISTA_GENERAL.jpg`: previsualización con fondo para verlos.

## Integración

1. Cada PNG/WebP es un sprite individual, no una animación de 8 frames. Cargar como imagen estática, colocar sobre la capa de calle y actualizar posición X por delta time.
2. Están orientados hacia la derecha. Para circulación hacia izquierda usar `setFlipX(true)`; comprobar que la ubicación del conductor sea coherente en cada dirección.
3. Las ruedas están integradas en las imágenes; la rotación física requiere separarlas en una revisión posterior. Por ahora usar desplazamiento y ligero bobbing opcional.
4. Ajustar escala física en relación al ancho de vereda y alto del jugador: evitar fijar velocidad o tamaño basado en los píxeles originales.
5. Mantener hitbox ajustada a la carrocería y no incluir sombras o humo; no mover las fachadas con los vehículos.
6. Los autos de esta entrega son *vehículos en circulación*, sin animaciones de estacionamiento.
7. Revisar visualmente halos o algunos bordes antes de aprobar la versión definitiva.
8. Licencias: son reinterpretaciones originales generadas para el juego a partir de referencias de diseño; no incorporar las fotos de stock referenciadas como assets del juego.
