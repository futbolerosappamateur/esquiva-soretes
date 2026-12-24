# ESQUIVA SORETES — Pack técnico de suelo y especificaciones v02

**Estado:** PROTOTIPO DE SUELO + GUÍA DE ARTE. No es la entrega final de las fachadas 02/03 ni las esquinas de Aguaribay. No se afirma que se hayan reconstruido esas casas.

## Origen
Revisados `source.zip` y `README.md` suministrados, y el tramo 01 de `source/fondos/aguaribay-01`. El fondo original mide 2172×724, y el terreno del panorama tiene una vereda de solo ~47 px de alto; el juego necesita 86 unidades para vereda, 6 para cordón y 50 para calle.

## Este paquete
`suelo/vereda_tile_960.png`, `cordon_tile_960.png`, `calle_tile_960.png`: **texturas procedimentales de prueba**, dibujadas independientemente con un patrón repetible de 960px en X (y baldosas que no se estiran verticalmente).
`suelo/suelo_completo_2880x852.png`: 2880x852 con las tres partes: 516 px de vereda, 36 px de cordón, 300 px de calle. Equivale a ×6 en la pantalla lógica de 480×270.
`suelo/suelo_completo_1920x568.png`: escala ×4.
`VISTA_PREVIA_SUELO_v02.jpg`: composición **orientativa** del tramo 01 con la base nueva y líneas de anclaje, para evaluar estilo y geometría; NO es un fondo jugable calibrado ni reemplazo del tramo 01.
`plantillas/diagnostico_capas_source.json`: diagnóstico de transparencia de las capas actuales.
`plantillas/referencia_escalas.png`: relación de medidas.

## Geometría de referencia (consultar siempre el proyecto real)
- Pantalla de diseño: 480×270 unidades, dibujada ×4 o ×6.
- Fachadas: ocupan 0–128u de alto. Su base es y=128u.
- Vereda: 128–214u (86u). Objetos callejeros suelen anclarse cerca de y=209u.
- Cordón: 214–220u (6u).
- Calle: 220–270u (50u). **La colisión real se define en coordenadas del motor**, no a partir de este JPG de prueba.
- Cielo: factor de scroll .05; ciudad lejana: .18; vegetación trasera: ~.40; fachadas/vereda/calle/árboles cercanos: 1.0. Los objetos cercanos van ordenados por coordenada del pie.

## Tamaño panoramas y escala
- Tramo 01 existente: 2172px, insuficiente para ×4 a la escala realista.
- El README indica 2418px (×4) y 3626px (×6) para mantener la escala realista del tramo. El resumen 2680/3115 corresponde a otros encuadres. **No mezclar anchos de encuadres en tramos consecutivos.**
- Escala realista del proyecto: pibe de 42u ≈ 1,35m; puerta de 2,2m ≈ 68u; planta baja 4m ≈124u. Mantener esta correspondencia para que la casa no se vea de juguete respecto del pibe.
- En escala realista, el cielo casi no se ve sobre las casas bajas. Mostrar parallax en huecos, patios, esquinas y techos bajos en vez de empequeñecer puertas.

## Próximos dibujos de fachadas (pendientes)
1. Tramo 02 a partir de las fotos originales, con autos tapando las casas retirados de la composición de fachadas. Reconstruir de forma coherente las zonas ocultas, SIN alterar las casas de referencia que ya están visibles.
2. Tramo 03; misma base y altura que el 01/02. Documentar orden de las fachadas de las dos cuadras de Aguaribay, y añadir empalmes reales entre tramos.
3. Esquinas de Aguaribay/Madero y cualquier otra esquina fotografiada. Exportar arte trasero y un asset de esquina/cruce con señales y senda separados.
4. Exportar cada fachada y árbol desde capas originales independientes, alpha verdadero. Nunca recortar por color una pintura compuesta para producir una silueta final, pues quedan restos de cielo/puertas.
5. Añadir tests de empalme de fachadas y de suelo en X y revisar capas sobre fondos claros, oscuros y checkerboard.

## Importante sobre este suelo de prueba
El suelo de esta entrega es un **patrón nuevo procedural**, diseñado para la geometría del juego. No se generó de la pintura original y **no debe considerarse estilísticamente final**: revisar su aspecto al lado de las fachadas en Phaser. Es mejor un suelo proporcional y continuo provisional que escalar 47px para rellenar 516px; el arte final podrá sustituirlo sin cambiar geometría ni colisiones.
