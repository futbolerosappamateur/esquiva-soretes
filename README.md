# ESQUIVA SORETES 💩

*Una aventura de mierda por Buenos Aires.*

Arcade 2.5D de desplazamiento lateral: recorré las veredas de Buenos Aires esquivando
soretes, baldosas flojas y hojas sospechosas, cruzá las calles con el semáforo y llegá a la
esquina con las zapatillas limpias.

Idea original de mi hija. Hecho con **Phaser 3**, **TypeScript** y **Vite**.

## Modo online (en preparación)

Cuentas, perfiles en la nube y **rankings globales** con Supabase. **Sin configurarlo, el juego
funciona como siempre en modo local** (el menú dice `MODO LOCAL`). Guía completa, paso a paso:
**[docs/ONLINE.md](docs/ONLINE.md)**.

El rumbo del juego (dominio, cuentas con Google y Facebook, publicidad, puntos y tienda, barrios)
está en **[docs/PLAN.md](docs/PLAN.md)**.

- **Cuentas** con correo y contraseña, creadas por un adulto. Cada cuenta tiene hasta 6
  **perfiles de jugador**: el propio y **perfiles supervisados** para chicos (sin correo propio,
  privados, fuera de los rankings y sin funciones sociales hasta que el adulto las habilite).
- **Perfil público**: apodo único, avatar (personajes del juego, nada de fotos), personaje
  favorito, estadísticas, insignias y privacidad (público, sólo amigos o privado).
- **Progreso guardado en la nube** y sincronizado: se puede jugar sin conexión y las partidas se
  mandan solas cuando vuelve. **Historial de partidas** y **récords personales**.
- **Rankings globales** por nivel: menor tiempo, mayor puntaje y mejor marca de cada personaje.
  Sólo partidas **verificadas por el servidor, completas y sin retomar desde un checkpoint**. En el juego:
  RANKING → **VER: GLOBAL** (o la tecla **G**). Tocando un apodo se ve su ficha y se puede
  **reportar** o **bloquear**.
- **Seguridad:** el juego nunca escribe la base directamente; funciones del servidor validan cada
  partida (tiempo, puntaje, progresión y eventos), con Row Level Security en todas las tablas.
  Nunca va una clave secreta en el juego.
- **Importación:** el progreso de un perfil local se puede pasar una vez a un perfil online; queda
  como "no verificado" (cuenta para la campaña y los récords personales, no para los rankings).
- Preparado en el servidor para la etapa 2 (**amigos**, rankings entre amigos y **desafíos**).

Para verlo sin crear nada: `npm run online:sandbox` y, en otra terminal, `npm run dev:sandbox`
(abre un servidor online de **prueba** local en http://localhost:5174).

## Novedades de la versión 0.3

- **Personajes con poderes.** Cada uno tiene un poder (tecla **E** o botón redondo en el celular),
  una ventaja pasiva y, a veces, una desventaja. Las diferencias son moderadas: todos pueden
  terminar todos los niveles y ningún poder es obligatorio.
  - Iniciales: **El Pibe de la Gorra** (esquive rápido), **La Nena del Barrio** (salto doble),
    **La Nena del Monopatín** (turbo, siempre en monopatín rosa) y **La Corredora** (sprint).
  - Con su desafío o juntando monedas, lo que pase primero: **El Portero** (escobazo; depositá 20
    residuos o juntá 300 monedas), **La Vieja de la Manguera** (manguerazo; esquivá 15 chorros o
    500), **El Paseador de Perros** (olfato canino; 10 misiones con animales o 700) y **El Policía**
    (silbatazo que frena el tránsito; 25 cruces seguros o 900). Cuenta todo lo juntado: gastar
    monedas no los vuelve a trabar.
  - **El Vecino Desconfiado** queda preparado para más adelante (no se puede elegir todavía).
- **Selección arcade** con estadísticas, poder, pasiva, desventaja y tus mejores marcas con cada
  personaje. Los bloqueados se ven como silueta con candado y lo que falta para desbloquearlos.
- **Cronómetro** por nivel (`TIEMPO 02:35.4`): arranca al tomar el control, se frena en pausa y al
  cambiar de pestaña, y para en la última esquina. Sin límite de tiempo.
- **Récords de velocidad y de puntuación por separado**, con ranking por nivel (top 10), por
  personaje y personales. Partidas con checkpoint: se ven en resultados pero no entran al ranking
  de velocidad. Todo es local (queda en este dispositivo), sin datos de ejemplo.
- **Perfiles locales** con apodo (sin registro ni correo). El guardado de la v0.2 pasa a ser el
  perfil "JUGADOR 1" sin perder nada.
- **Contrarreloj** (se habilita al completar el nivel): mismo recorrido, ranking propio y **R**
  para reintentar al toque.
- **Bonus de velocidad** en modo normal: +2000 / +1000 / +500 según el tiempo.
- **Pantalla de resultados** nueva: tiempo, tu mejor tiempo, el récord del nivel (de quién es y por
  cuánto), puesto en el ranking y mensajes de récord. "¡NUEVO RÉCORD DE VELOCIDAD!" es el del nivel
  entre todos los perfiles; lo personal se dice aparte ("¡SUPERASTE TU MEJOR TIEMPO POR 4.2 SEGUNDOS!").
- **Vecinas que riegan la vereda** (avisan antes del chorro y el carril del cordón queda seco) y
  la misión del **perro perdido**.
- **Logros persistentes** que desbloquean personajes, con aviso en pantalla.
- **La tienda del barrio:** objetos que ayudan en la partida, con las monedas que se juntan jugando
  y sin dinero real. Está explicada en "Cómo jugar".
- **Carteleras en el barrio:** avisos de la casa y, cuando haya anunciantes, publicidad
  identificada que nunca interrumpe ([docs/PUBLICIDAD.md](docs/PUBLICIDAD.md)).

## Novedades de la versión 0.2

- **Campaña por barrios:** ciudad → barrios → niveles → cuadras. Cada barrio tiene 3 niveles
  de 5 cuadras, unidas por 4 esquinas con cruce peatonal. Completar un barrio desbloquea el siguiente.
- **Mapa de Buenos Aires** con los límites reales de los 48 barrios (datos oficiales de BA Data).
  Barrios bloqueados desaturados, disponibles a color, completados con insignia, ficha del
  jugador, caminos de progresión y animación al desbloquear. Se maneja con mouse, teclado y toque
  (arrastrar, pellizcar y botones de zoom).
- **San Telmo** jugable completo (día, noche y otoño) y **Monserrat** con un recorrido provisional.
- **Cruces peatonales** con semáforo vehicular y peatonal sincronizados, autos, taxis y
  colectivos que circulan en profundidad, bocinas de aviso, y choques caricaturescos.
- **Checkpoints** en cada esquina: si perdés, reintentás desde la última esquina.
- **Ambientaciones** por nivel: día, noche (faroles, ventanas encendidas), otoño (hojas y más
  soretes camuflados), lluvia (charcos que hacen patinar, paraguas y algún trueno) e invierno
  (hielo, árboles pelados, bufandas y vaho). Estructura preparada para primavera y verano.
- **Personajes seleccionables** (El Pibe, La Piba, La Corredora, Don Tito y Roberto el portero,
  que se desbloquea con monedas). Todos tienen las mismas capacidades.
- **Monedas** persistentes y una primera **misión**: el portero te pide juntar basura y llevarla al tacho.
- **Arreglo del salto:** se puede saltar en cualquier dirección. Además de Espacio, ahora saltan
  **X** y **K** (muchos teclados no registran Espacio cuando hay dos flechas apretadas).

## Cómo jugar

| Acción | Teclado | Celular |
| --- | --- | --- |
| Avanzar / correr (mantener) | → o D | Joystick (mitad izquierda) |
| Retroceder | ← o A | Joystick |
| Ir hacia las casas / hacia el cordón | ↑ W / ↓ S | Joystick |
| Saltar | Espacio, X o K | Tocar la mitad derecha |
| Poder especial | E | Botón redondo (arriba del salto) |
| Abrir la lata de espinaca (de la tienda) | Q | Su botón (a la izquierda del salto) |
| Tienda (en el mapa y en la selección de personaje) | T | Botón TIENDA |
| Reintentar (contrarreloj) | R | — |
| Ranking: global / este dispositivo | G | Botón VER |
| Pausa | Esc o P | Botón ❚❚ |

- **Si al moverte en diagonal no salta con Espacio**, es el teclado, no el juego: muchos teclados de
  notebook no registran la barra espaciadora con dos flechas apretadas ("ghosting"). Saltá con **X**
  (o J o K). El juego lo avisa la primera vez que caminás en diagonal.
- Pisar un sorete ensucia una de tus **3 zapatillas**. Con las tres sucias: game over.
- La **baldosa floja** te salpica y resta 100 puntos.
- El **sorete gigante** se rodea, o se salta *corriendo*. El **camuflado** se esconde entre las hojas.
- En las esquinas: cruzá con el **hombrecito verde** (+250) y sin que te toque un auto (+150).
  Esperar el rojo no resta puntos ni corta la racha. Si te toca un auto perdés una zapatilla
  y volvés a la ochava.
- Las **monedas** se guardan al completar cada cuadra. No son puntos: destraban personajes y compran
  objetos en la tienda.
- **La tienda** vende un **broche de ropa** (30 monedas: el olor no te marea y el tropezón es más
  corto), una **lata de espinaca** (40: turbo de 5 segundos, cuando quieras), **botas de lluvia**
  (50: el primer sorete que pisás no te ensucia ni te frena) y un **alfajor** (60: salís con cuatro
  zapatillas). A cada partida llevás uno de cada uno y se gastan recién cuando te ayudan. Las
  partidas con objetos cuentan para los rankings.
- Las **vecinas que riegan** avisan antes del chorro: mojarse resta 50 puntos y resbala un poco,
  pero no ensucia zapatillas. Pasar sin mojarte da +100 y cuenta para desbloquear a la vieja.
- **Perro perdido:** tocalo, te sigue, y llevalo con su dueña (que espera más adelante).

Puntos: +10 por metro, +50 por sorete esquivado (multiplicador ×2 a ×5 por racha), +25 si pasás
"por un pelo", +1000 por cuadra sin pisar nada. Las estrellas (1 a 3) dependen del puntaje; completar
el nivel siempre da al menos una y alcanza para avanzar.

## Requisitos

- Node.js 20.19 o superior (o 22.12+). Probado con Node 24.

## Comandos

```bash
npm install        # instala dependencias (sólo la primera vez)
npm run dev        # servidor local en http://localhost:5173
npm test           # pruebas automáticas de la lógica (Vitest)
npm run build      # chequeo de TypeScript + build de producción en dist/
npm run preview    # sirve el build de producción en http://localhost:4173
npm run typecheck  # sólo el chequeo de TypeScript

# Modo online (ver docs/ONLINE.md)
npm run online:sandbox  # servidor online de PRUEBA local (cuentas y rankings, sin Supabase)
npm run dev:sandbox     # el juego usando ese servidor, en http://localhost:5174
npm run online:rules    # regenera la migración de reglas si cambian niveles o personajes
```

**Probar en el celular:** con `npm run dev`, la consola muestra una dirección `Network`
(por ejemplo `http://192.168.0.10:5173`). Abrila desde un celular conectado al mismo Wi-Fi
y poné el teléfono en horizontal.

### Parámetros de depuración (en la URL)

- `?debug` muestra huellas de colisión, autos, teclas apretadas y FPS (F2 lo oculta).
  Si al apretar Espacio no aparece en "TECLAS", es el teclado (ghosting): usá X o K.
- `?level=san-telmo-2` abre directamente ese nivel (ids en `src/data/campaign.ts`).
- `?block=3` empieza en la esquina anterior a la cuadra 3.
- `?env=night` fuerza una ambientación (`day`, `night`, `autumn`, `winter`, `spring`, `summer`, `rain`).
- `?seed=1234` cambia la semilla del nivel (por defecto cada nivel es siempre igual).
- `?hora=19:30` (o `?hora=real`) prueba la luz según la hora: un filtro de color que sigue al sol
  de Buenos Aires según la estación; de noche usa la ambientación de noche. No cuenta para los
  rankings.
- `?rasgos=villa-lugano` arma el nivel con los rasgos de otro barrio (gente, árboles, vereda rota,
  palomas): sirve para probar un barrio que todavía no tiene niveles. Esa partida no cuenta para los
  rankings.
- `?unlockall` desbloquea todos los barrios jugables y todos los personajes (modifica el progreso
  guardado del perfil activo).
- `?scale=N` (de 1 a 8, admite decimales) fija la resolución interna: `?scale=1` es la original
  de 480×270 y `?scale=4`, 1920×1080 (ver "Resolución" más abajo).
- `?prueba=musica` abre la prueba de música: el tema del juego en cada género y, con ↑ ↓, la
  versión de cada barrio. En un nivel, `?musica=tango` hace sonar ese género y
  `?musica=villa-crespo`, la música de ese barrio (las dos cosas, en desarrollo o con `?debug`).

- `?objetos=todos` da los cuatro objetos de la tienda sin comprarlos (o `?objetos=espinaca,botas`,
  sólo esos). En desarrollo o con `?debug`.
- `?avisos=casa-toby` pone ese aviso en todas las carteleras y `?avisos=no` las saca. En desarrollo o
  con `?debug`.
- `?casas=pixel` dibuja las casas provisionales de antes, sin carteleras, para comparar. En
  desarrollo o con `?debug`.

Los atajos que cambian el nivel, la posición o los objetos (`?seed`, `?env`, `?block`, `?objetos`)
marcan la partida como asistida: no entra al ranking de velocidad.

Se pueden combinar: `http://localhost:5173/?debug&level=monserrat-1&block=2&env=night`

## Cómo está hecho

### Resolución

El juego se diseña en **480×270**: posiciones, tamaños, textos y cuentas usan esas unidades. Pero se
**dibuja con la resolución de la pantalla**: el lienzo tiene tantos píxeles como la zona donde se ve
(en una pantalla de 1920×1080, 4 píxeles por unidad), así nada se estira y las letras y los dibujos
definitivos se ven nítidos en una pantalla grande. Si cambia el tamaño de la ventana o se pasa a
pantalla completa, cambia la resolución y el diseño sigue igual. Todas las cámaras tienen zoom igual a
la escala, desde la esquina (`src/graphics/renderScale.ts`).

- **Topes:** 2880×1620 con placa de video aparte, 1920×1080 con placa integrada (medido en una
  Intel Iris Xe: 60 cuadros por segundo a 1920×1080, 33 a 2560×1440) y 1440×810 en celulares.
- **Control de fluidez:** si durante la partida el juego va a menos de 50 cuadros por segundo, baja la
  resolución lo necesario (nunca por debajo de 960×540).
- **Sin placa de video** (dibujo por software) se usa la resolución original, 480×270.
- **El movimiento va de a un píxel de la pantalla,** no de a una unidad del juego (que en 1920×1080 son
  cuatro). Phaser redondea a unidades enteras, algo que sólo servía para el pixel art:
  `roundToCanvasPixels` (`src/graphics/renderScale.ts`) lo cambia para todas las escenas.
- **Letras:** Geologica SemiBold (`src/assets/fonts/`), dibujada a la resolución actual con las
  mismas medidas que tenía la fuente pixelada (`src/graphics/BitmapFontBuilder.ts`). La fuente
  pixelada (`fontData.ts`) se sigue usando para los carteles dibujados en el mundo.
- **Paneles, botones, logo y mascota** se dibujan con formas suaves y con el detalle de la pantalla
  completa (`uiTextures.ts`); los gráficos provisionales, en pixel art, sólo aparecen si un dibujo no
  llega a bajar.

### Qué se baja y cuándo

El servidor está lejos: cada pedido cuesta tanto como lo que pesa. Por eso, para abrir el menú se
baja sólo lo que se ve ahí (unos 30 archivos, contra 119 de antes), y el resto mientras se lo mira.

- **`src/start.ts` es lo primero que corre.** Es chico: mientras bajan Phaser y el juego, ya pide los
  dibujos del menú (`src/assets/menuFiles.ts`). `BootScene` los espera y abre el menú.
- **Cada dibujo del manifiesto dice cuándo hace falta** (`group`: `menu`, `portraits`, `people` o
  `level`). Los que no son del menú se adelantan de a cuatro, en el orden en que van a aparecer
  (`MenuScene.fetchTheRest`, `src/assets/prefetch.ts`). A quien se apura, cada pantalla le dice
  cuánto falta.
- **Las medidas de cada lámina (su `.json`) viajan en el código,** para no pedirlas de a una, y cada
  dibujo se pide con la versión de su carpeta, para que el navegador lo guarde hasta que cambie
  (`scripts/vite/plugins.mjs`).
- **El código también va por partes** (`vite.config.ts`). `inicio` es lo que usa `src/start.ts`: si quedara junto con lo
  demás, los dibujos esperarían a que baje el motor. `comun` junta lo compartido, para no abrir con decenas de
  archivitos. Cada nivel especial viaja en el suyo y se baja cuando suena el teléfono
  (`src/scenes/escenasEspeciales.ts`; nadie tiene que importarlos directo). Las medidas de la gente, que son cientos,
  llegan mientras se mira el menú (`fetchPeopleData`).
- **`tests/loading.test.ts` cuida que siga así:** falla si lo que se baja para el menú se agranda.
- **Medido** el 25 de diciembre de 2026 imitando la red de una casa contra el servidor de la demo:
  de 16 a 5 segundos en una compu y de 19 a 7 en un celular lento.
- **Medido de nuevo** el 2 de enero de 2027, ya con 48 barrios y 59 especiales, sólo con la red lenta imitada: el juego había
  pasado de 5,2 a 8 segundos, y con el código por partes volvió a 5,4.

### Perspectiva 2.5D

Cada entidad tiene tres coordenadas: `x` (avance), `y` (**profundidad** dentro de la vereda) y
`z` (altura del salto). El sprite se dibuja en `(x, y - z)`, la sombra en `(x, y)` y todo se ordena
por `y`. Las colisiones usan sólo la **huella de los pies**. La física del jugador está en
`PlayerMotor` (sin Phaser) y tiene pruebas para las 9 direcciones caminando y corriendo.

### Camino siempre posible

El generador arma cada cuadra por tramos con patrones y valida cada tramo con una grilla de
caminos: si no queda un recorrido posible sin saltar, reintenta con otro patrón. Las pruebas lo
verifican con un validador independiente en todas las cuadras de todos los niveles. Las monedas y
la basura de la misión se ubican siempre sobre celdas alcanzables.

### Cruces

La calle transversal es una franja vertical: los vehículos avanzan en el eje de profundidad,
perpendicular al jugador. El semáforo (`TrafficLight`) alterna verde de autos → amarillo → todo
rojo → verde peatonal → titilante → todo rojo, con ciclos cortos. Los autos frenan antes de la
senda y el verde peatonal nunca empieza con un auto encima de las rayas: las pruebas simulan
miles de ciclos en ambos sentidos y con tránsito denso. Al acercarse, el semáforo se sincroniza
para que la espera sea breve.

### Mapa

`public/data/caba-barrios.geojson` es una versión simplificada (≈1.500 vértices, sin inventar
límites) del dataset oficial **Barrios** de Buenos Aires Data. Se regenera con
`node scripts/build-geo.mjs <barrios.geojson>`.

- **Cada barrio es una pieza de plastilina** con esos límites, que `npm run mapa` modela casi
  blanca y el juego tiñe: apagada si está bloqueado, de su color si se puede jugar. Los colores van
  rotando en el orden de la campaña y dos barrios que se tocan nunca llevan el mismo
  (`src/world/map/barrioColors.ts`).
- **El elegido se levanta** con un borde amarillo. El que se acaba de destrabar aparece todavía con
  candado: el camino avanza hasta él y se abre a la vista.
- **Zoom continuo**, con la rueda, los botones, las teclas o el pellizco. En el más alejado entra la
  ciudad entera.
- **Es decorativo y aproximado** todo lo que no son los límites: las calles marcadas, el río, los
  accesos y la provincia.
- **Cuándo se baja:** mientras se mira el menú. Al empezar un nivel, se suelta de la memoria.
- **Si falta un dibujo**, se ve el mapa pixelado (`PixelCity.ts`). Si faltan los límites, uno
  provisional, claramente marcado como tal.

### Guardado

- `esquivaSoretes:save` — versión 3: **perfiles** (apodo + progreso de cada uno: barrios,
  niveles, estrellas, monedas, personajes, misiones y logros). Tiene migración: el guardado de la
  v0.2 se convierte en el perfil "JUGADOR 1"; datos viejos o corruptos se rescatan sin romper el juego.
- `esquivaSoretes:leaderboard` — récords de cada partida (nivel, modalidad, perfil, apodo,
  personaje, tiempo, puntaje, fecha, zapatillas, si fue asistida). Los puntajes por nivel de la
  v0.2 se importan una sola vez como récords de puntuación (sin tiempo).
- `esquivaSoretes:records` y `esquivaSoretes:settings` — los de la v0.1, intactos.
- Los récords del dispositivo pasan por `RecordsRepository` (`src/core/recordsRepository.ts`) y
  siguen en LocalStorage. Los rankings globales son otra fuente (modo online, validados en el
  servidor): ver [docs/ONLINE.md](docs/ONLINE.md).
- Modo online: un perfil local puede ser la **copia** de un perfil online (`online` en el perfil);
  el servidor manda y reemplaza esa copia al sincronizar. `esquivaSoretes:outbox` guarda las
  partidas que esperan conexión y `esquivaSoretes:auth` la sesión de Supabase.
- "Reiniciar progreso" en Opciones (con confirmación) borra la campaña, las monedas y los
  personajes, pero conserva récords y opciones.

### Poderes

Cada poder es una clase (`src/abilities/`) con fases lista → activa → recarga, que actúa sobre el
juego a través de una interfaz (`AbilityHost`) y no conoce Phaser: por eso se prueba sin
navegador. Las pasivas viven en `PassiveController`. Duraciones, recargas y efectos están en
`ABILITY_TUNING` y `PASSIVE_TUNING` (`src/config/balance.ts`); las estadísticas de cada personaje
en `src/data/characters.ts`. Los poderes no atraviesan sólidos ni vehículos, y el silbatazo sólo
habilita el paso cuando la senda quedó libre (probado con silbatazos en cualquier momento).

### Música

No hay archivos de audio: la música se sintetiza en el momento (`src/audio/`). Son dos temas
originales, la **"Milonga del Sorete"** (la de la partida) y el **"Tanguito de la Vereda"** (el
del menú y el mapa).

**Cada barrio toca la milonga en un género de la música argentina**: San Telmo en tango,
Monserrat en candombe, La Boca en murga, Balvanera en rock, Chacarita en chamamé... Son 13
géneros: milonga (la original, que suena en Versalles), tango, vals criollo, candombe, murga,
chacarera, carnavalito, chamamé, cuarteto, cumbia, rock nacional, cachengue y tango electrónico.

- **La melodía y los acordes son siempre los mismos** (`src/audio/theme.ts`); en los géneros de
  tres tiempos (vals, chacarera, chamamé) la melodía canta las mismas notas con otras duraciones.
- **Lo que cambia es el arreglo** (`src/audio/styles.ts`): el compás, el tempo, qué instrumento
  canta en cada sección y qué hacen el bajo, los acordes y la percusión compás por compás. Los
  instrumentos (violín, quena, sikus, acordeón, trompetas, coro, guitarras, charango, los
  tambores del candombe, el bombo legüero, el bombo con platillo de la murga, güiro...) están en
  `src/audio/synth.ts`.
- **Qué género le toca a cada barrio** está en `src/data/barrioMusic.ts`. Cuando un género se
  repite, cada barrio lo toca en otro tono o a otro tempo: no hay dos barrios que suenen igual,
  y dos barrios seguidos en la campaña nunca comparten género.
- Las pruebas comprueban que ningún género cambie una nota de la melodía, que el acompañamiento
  toque notas del acorde de cada compás y que los dos temas originales sigan como se compusieron.

### Estructura

```
src/
  start.ts                lo primero que corre: pide los dibujos del menú mientras baja el juego
  main.ts                 configuración de Phaser y escenas
  config/                 dimensiones, balance, controles, paleta y textos
  data/                   datos del escenario: campaña, ambientaciones, vehículos, personajes, NPC, misiones, tienda
  core/                   LocalStorage, perfiles y progreso, cronómetro, rankings, logros, estado de la partida
  abilities/              poderes (uno por personaje) y pasivas
  assets/                 manifiesto, carga y adelanto de gráficos definitivos
  audio/                  sintetizador Web Audio: efectos, música y sus versiones por género
  input/                  teclado (KeyboardInputState) + controles táctiles
  graphics/               lienzo de pixel art, fuente, animaciones, looks de personajes
    textures/             generadores de los gráficos provisionales
  entities/               jugador (motor + vista), obstáculos, palomas y peatones
  npc/                    NPC con comportamientos (lógica separada de la vista)
  systems/                colisiones, puntuación, cámara, efectos, monedas y misiones
  world/                  generador de niveles, vista del mundo, temas
    ads/                  carteleras: dónde van, qué aviso toca, cuándo se cuenta una vista
    crossing/             semáforo, tránsito, lógica y vista de los cruces
    ground/               vereda, cordón y calle de plastilina
    houses/               casas de plastilina: cuál va en cada lugar y cuándo se baja su dibujo
    sky/                  cielo, nubes, luna y ciudad lejana de plastilina
    map/                  mapa de la ciudad: límites, proyección, colores y dibujo (plastilina o pixelado)
  scenes/                 Boot, Menú, Mapa, Barrio, Personaje, Tienda, Juego, HUD, Pausa, Resultados...
  social/                 modo online: sesión, cola de partidas, reglas de apodos, avatares
    rules/                reglas del juego que se exportan al servidor
    ui/                   panel HTML de la cuenta (formularios, perfiles, historial, ficha pública)
  debug/                  overlay de depuración y parámetros de URL
supabase/migrations/      esquema, seguridad (RLS) y funciones del servidor; reglas generadas
docs/ONLINE.md            guía del modo online (configuración, seguridad, privacidad, moderación)
docs/PLAN.md              rumbo acordado y orden de trabajo
docs/PUBLICIDAD.md        carteleras: reglas, medidas, cómo cargar un aviso y cuántas veces se vio
docs/PUBLICAR.md          cómo se arma y se sube el sitio (portada pública + demo con contraseña)
sitio/                    la portada de esquivasoretes.com.ar (npm run sitio arma todo en dist-sitio/)
tests/                    pruebas de Vitest (salto, teclado, cruces, niveles, guardado, mapa, poderes,
                          cronómetro y récords, perfiles y logros, tienda, vecinas y perro perdido,
                          rasgos de barrio, gente caminando y su dibujo, dibujos de los personajes,
                          música de los barrios, casas, carteleras y qué se baja al abrir)
  social/                 base de datos online (PostgreSQL real con PGlite) y cliente online
scripts/                  test.mjs (lanzador de pruebas), build-geo.mjs (datos del mapa),
                          online-rules.mjs (reglas del servidor), online-sandbox/ (servidor de prueba),
                          fachadas/, suelo/, cielo/, objetos/, mapa/, carteleras/ y gente/ (modelan con
                          plastilina/)
                          y los conversores de arte (sprites/, urbanos/, animales/...);
                          vite/ (cómo se arma el juego para que abra rápido)
```

## Cómo extenderlo

- **Balancear:** `src/config/balance.ts` (velocidades, puntos, duración de los niveles, semáforos,
  tránsito, estrellas, monedas).
- **Nuevo nivel o barrio:** `src/data/campaign.ts`. Cada nivel enumera sus calles, ambientación y
  dificultad; el generador hace el resto. El orden de los 48 barrios es configurable.
- **Personalidad de un barrio:** sus `traits` en `src/data/campaign.ts` (gente caminando por la
  vereda, árboles, estado de la vereda, palomas y peatones del fondo; ver
  `src/data/barrioTraits.ts`). Con los valores por defecto los niveles no cambian.
- **Casas de un barrio:** su lista en `HOUSE_SETS` (`src/data/houses.ts`): esquinas, casas, negocios y
  paredones. Una casa nueva se modela en `scripts/fachadas/casas.mjs` (`npm run fachadas`). Es sólo
  dibujo: los niveles no cambian.
- **Ambientación:** `src/data/environments.ts`.
- **Música de un barrio:** su renglón en `src/data/barrioMusic.ts` (género y, si se quiere, otro
  tono u otro tempo). **Un género nuevo:** una entrada en `STYLES` (`src/audio/styles.ts`), con
  el patrón de cada instrumento para un compás. Se escuchan en `?prueba=musica`.
- **Vehículos:** `src/data/vehicles.ts`. **Personajes:** `src/data/characters.ts` + un look en
  `src/graphics/characterLooks.ts` y su dibujo en `src/data/playerArt.ts`. **NPC:** `src/data/npcs.ts` (se arman combinando
  comportamientos de `src/npc/behaviors.ts`). **Misiones:** `src/data/missions.ts`.
- **Objetos de la tienda:** nombre, efecto y precio en `src/data/shop.ts`; cuánto dura o cuánto
  ayuda cada uno, en `ITEM_TUNING` (`src/config/balance.ts`). El total de monedas de cada personaje
  está en `src/data/characters.ts`. Después de cambiar un precio o un total: `npm run online:rules`.
- **Gráficos definitivos:** declarar los archivos en `src/assets/manifest.ts` (imágenes,
  spritesheets o atlas con fondo transparente, con nombres de frame y punto de apoyo) y decir cuándo
  hacen falta (`group`). Reemplazan al gráfico provisional con la misma clave sin tocar la lógica. Cada personaje dibuja su versión de
  las animaciones con los mismos nombres de cuadro (`ANIMATION_FRAMES` en `src/data/characters.ts`);
  las ideas para cada uno (el portero revisando la suela, la vieja lavándose las zapatillas...) están
  anotadas en el campo `animations` de cada personaje.
- **Dibujos de personajes:** las ilustraciones originales van en `art/source/` (una imagen por
  animación) y se convierten con `npm run sprites -- scripts/sprites/<look>.json` (limpia el fondo,
  recorta cada dibujo, lo achica conservando el sombreado, apoya los pies y arma las versiones con
  zapatillas sucias, en dos tamaños según la pantalla). Los que no tienen láminas se modelan por
  programa: `npm run personajes` (`scripts/gente/jugables.mjs`). Cómo pedir las imágenes, cómo
  configurarlas y cómo se modela uno: [art/README.md](art/README.md).
- **Estética definitiva:** plastilina, con los fondos de frente. Las referencias, las capas del
  fondo con sus medidas (`art/guia-capas-fondo.png`) y cómo pedir cada pieza están en
  [art/README.md](art/README.md).

## Elementos provisionales

- **Ya son definitivos, de plastilina:** los ocho personajes que se juegan, la gente del barrio con
  sus perros, los autos, los animales, los árboles, faroles, tachos y soretes, el logo, el piso, las
  casas, el cielo y la ciudad lejana, las esquinas con sus autos y semáforos, los objetos de la
  tienda, los íconos, los botones táctiles, los efectos («¡PLAF!», moscas, olor, polvo, agua) y el
  mapa de la ciudad.
- **El pixel art de antes** (generado por código, original, sin recursos de terceros) quedó de
  respaldo: sólo se ve si un dibujo de plastilina no llega a bajar.
- El arte que se podría sumar, con su pedido: [art/PEDIDOS.md](art/PEDIDOS.md).
- Efectos de sonido y música **sintetizados** con Web Audio API.
- Monserrat y Versalles tienen un recorrido provisional.
- Si a un personaje le falta una animación, se usa la de reposo sin errores.
- Otros NPC (paseador, policía, gato...) están definidos como datos pero todavía no aparecen.
  La primavera y el verano están preparados como estructura.


## Créditos

Idea: mi hija. Motor: [Phaser 3](https://phaser.io). Todo el arte y el audio son originales.

Letra: [Geologica](https://github.com/googlefonts/geologica) (SemiBold), de The Geologica Project
Authors, licencia [SIL Open Font License 1.1](https://openfontlicense.org) (ver `src/assets/fonts/LICENSE.md`).

Límites de los barrios: dataset **Barrios**, [Buenos Aires Data](https://data.buenosaires.gob.ar/dataset/barrios),
Gobierno de la Ciudad de Buenos Aires, licencia
[CC BY 2.5 AR](https://creativecommons.org/licenses/by/2.5/ar/). Simplificado para el juego.
