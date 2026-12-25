# Publicidad en las carteleras del barrio

En las veredas hay carteleras de plastilina con avisos: unas apaisadas sobre los paredones y otras
de pie, contra las casas. Son unas **10 por nivel**, siempre en los mismos lugares, y los avisos
cambian en cada intento. De noche están iluminadas.

Mientras no haya anunciantes salen los **avisos de la casa**: levantá lo de tu perro, la tienda del
barrio, el lavadero de zapatillas, se busca a Toby, el ranking y "tu aviso acá".

## Las reglas

Juegan chicos, así que el juego y el servidor ya cumplen esto por su cuenta:

- **Nunca interrumpen.** Son parte del escenario: no frenan la partida, no se tocan y no abren
  ningún enlace.
- **No dependen de quién juega.** Lo único que se puede elegir es el barrio.
- **Se distinguen.** Un aviso pago lleva la chapita **PUBLICIDAD**; los de la casa, no.
- **Las imágenes son nuestras.** Se guardan en el almacenamiento del proyecto. El juego no acepta
  una dirección de afuera, así ningún anunciante puede seguir a quien juega.
- **Un aviso nuevo nace apagado.** Alguien lo tiene que mirar y prender.

Lo que hay que mirar antes de prender uno:

- [ ] Ningún alimento ni bebida con sellos (la ley 27.642 prohíbe publicitarlos para chicos).
- [ ] Nada de alcohol, tabaco, vapeadores, apuestas, préstamos ni contenido para adultos.
- [ ] No parece un botón, un premio ni una parte del juego.
- [ ] No pide datos, ni que alguien llame, escriba o compre ya.
- [ ] El anunciante tiene los derechos de lo que aparece (fotos, personajes, marcas).

Falta la revisión de un abogado antes de vender el primero (está en [PLAN.md](PLAN.md)).

## La imagen

| Formato | Dónde va | Medida exacta |
| --- | --- | --- |
| Apaisado (2:1) | Paredones | **432 × 216 px** |
| Vertical (2:3) | Contra las casas | **192 × 288 px** |

- `.webp`, `.png` o `.jpg`, de hasta 300 KB. Nombre en minúsculas, sin espacios ni acentos.
- Conviene mandar **los dos**: Monserrat y Versalles sólo tienen carteleras verticales.
- Una imagen de otra proporción no se muestra (no se deforma): en su lugar queda uno de la casa.
- Se ve chica y en movimiento: pocas palabras y grandes. En un celular la pantalla entera mide unos
  6,5 cm de alto, así que una letra de 30 px de la imagen se ve de poco más de 1 mm. Lo importante,
  de 30 px para arriba.

## Cargar un aviso

Hace falta el modo online andando ([ONLINE.md](ONLINE.md)). En el panel de Supabase:

1. **Storage → avisos:** crear una carpeta para el anunciante y subir las imágenes.
2. **SQL Editor:**

   ```sql
   insert into public.ads (id, advertiser, label, image_2x1, image_2x3, per_level, starts_on, ends_on)
   values ('bici-enero', 'Bicicletería La Cadena', 'ARREGLOS EN EL DÍA',
     'la-cadena/ancho.webp', 'la-cadena/alto.webp', 2, '2027-01-01', '2027-01-31');
   ```

3. Revisar la lista de arriba y prenderlo:

   ```sql
   update public.ads set active = true where id = 'bici-enero';
   ```

| Columna | Qué es |
| --- | --- |
| `per_level` | En cuántas carteleras de cada nivel sale, de 1 a 4 |
| `barrios` | Sólo en esos barrios, por ejemplo `'{versalles,san-telmo}'`. Sin esto, en todos |
| `starts_on`, `ends_on` | Primer y último día, los dos incluidos. Sin esto, hasta que se apague |
| `advertiser` | Quién lo paga. No sale del servidor |

Cada juego toma el cambio la próxima vez que se abre. Si se venden más lugares de los que hay, se
reparten en proporción. Los de la casa también se pueden apagar:
`update public.ads set active = false where id = 'casa-tu-aviso';`

## Cuántas veces se vio

```sql
select * from public.ad_report('2027-01-01', '2027-01-31');
```

Da un renglón por barrio y uno con el total de cada aviso.

**Qué es una vista:** al menos la mitad del aviso estuvo en la pantalla durante un segundo seguido,
sin contar lo que tapan un árbol o un farol. Cada cartelera cuenta una sola vez por intento. Si la
imagen todavía no llegó, se cuenta el de la casa que se mostró en su lugar.

**Para qué sirve el número:** el conteo lo manda el juego, que corre en la computadora de cada uno,
y alguien con conocimientos podría inflarlo. Por eso conviene **vender por período** (una quincena,
un mes) y mostrar las vistas como referencia, no cobrar por vista. Las que vienen de partidas con
cuenta están en una columna aparte: si las otras se disparan solas, algo raro pasa.

**Qué se guarda:** sólo totales por aviso, día y barrio. No queda registrado quién vio qué, ni
desde dónde. Sin conexión, los totales esperan en el dispositivo hasta 14 días. Sin modo online, no
salen de ahí.

## Probar

- `npm run online:sandbox` y `npm run dev:sandbox` ([ONLINE.md](ONLINE.md)): el servidor de prueba
  trae un aviso pago de una bicicletería inventada, para ver cómo queda.
- `?avisos=casa-toby` en un nivel pone ese aviso en todas las carteleras, y `?avisos=no` las saca
  (en desarrollo o con `?debug`; esas vistas no se cuentan).

## Para quien programa

| Archivo | Qué hace |
| --- | --- |
| `src/data/ads.ts` | Medidas de las carteleras, avisos de la casa y ajustes (`AD_TUNING`) |
| `src/world/ads/adPlan.ts` | Dónde van: paredones y tramos de pared lisa, donde no los tapa un árbol, lejos de esquinas, vecinas y misión. No cambia el nivel |
| `src/world/houses/housePlan.ts` | Qué casa va en cada lugar: arma cada cuadra dejando pared lisa para las carteleras |
| `src/world/ads/adRotation.ts` | Qué aviso va en cada una |
| `src/world/ads/adViews.ts` | Cuándo se cuenta una vista |
| `src/world/ads/AdSystem.ts` | El dibujo en la escena |
| `src/core/adLog.ts`, `src/social/adsService.ts` | El registro de vistas y los pedidos al servidor |
| `supabase/migrations/20261224230000_ads.sql` | Tablas, funciones y permisos |
| `scripts/carteleras/` | Los dibujos: `npm run carteleras` |

**Para sumar un aviso de la casa:** dibujarlo en los dos formatos en
`scripts/carteleras/generar-carteleras.mjs`, agregar su renglón en `HOUSE_ADS` y en una migración
nueva (`insert into public.ads (id, house, label, active) …`).
