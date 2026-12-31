# Changelog — Video Maker

Historial de versiones de la app de escritorio, en español, pensado para los amigos que la
instalan. `apps/desktop/scripts/release-desktop.mjs` toma la sección de la versión que publica
y la usa como notas del release.

## 0.6.0 — Video 3D, piezas para redes con su planificador y videos con Gemini

- **Modo Video 3D.** Un mundo 3D real: el producto vive en las pantallas de un lugar (la tele de un café, un muro de
  pantallas, el celular sobre el mostrador o la notebook), con personas, sets por rubro y una cámara que recorre la
  escena. Las pantallas pueden mostrar capturas reales de tu sistema o de tu web, que se deslizan solas.
- **Piezas para redes.** Posts, carruseles, historias y documentos de LinkedIn con el catálogo completo de formatos de
  Instagram, Facebook y LinkedIn, hechos por el productor con tu marca.
- **Planificador y Agenda.** Cada marca tiene su ritmo semanal (cuántos reels, videos y piezas), sus reglas y sus
  cuentas de redes. La Agenda muestra todo lo programado en un solo lugar, con miniaturas, red y fecha, y YouTube
  también cuenta como red.
- **Proyectos con su panel.** Cada carpeta junta sus videos, su marca, sus piezas de redes, sus publicaciones y su
  planificación. Mis videos es una tabla por carpeta, con filtros por red y reproducción directa.
- **Gemini para imágenes y video.** Con tu API key de Gemini el productor genera fotos y tomas realistas, y arma spots
  publicitarios con ellas. Antes de gastar te muestra el precio de cada toma.
- **Aprobar desde el chat.** Decirle «sí» al productor alcanza para aprobar la propuesta y pasar al render.
- **Mejor sonido.** La mezcla tiene tres canales (voz, música y videos), con niveles propios, y el audio de los clips
  que no silenciaste entra en el video.
- **Tutoriales grabados más prolijos.** El montaje usa el logo propio del proyecto, respeta lo que cambiaste a mano
  en la marca, pone sola la música de la marca si el video no tiene, y una toma regrabada reemplaza a la anterior.
- **Reels de 30 a 40 segundos**, sin recortar el guion para llegar a 30, y tarjetas de texto que entran enteras en
  vertical.
- **Todos los videos animados salen en 3D.** Cada escena tiene profundidad y una cámara que se mueve, los
  textos entran y salen girando, y hay objetos 3D reales (una tarjeta, una caja, un teléfono, un monitor o
  una moneda) con la imagen que quieras o el logo de tu marca.
- **Varios canales de YouTube.** En Configuración › YouTube podés conectar otro canal con otra cuenta de Google. Cada
  video se publica en el canal de su marca (o en el que elijas en el diálogo de publicar); la cola y las
  publicaciones muestran a qué canal va cada una.
- **Cada video nace ordenado.** Al crear un video elegís carpeta y categoría (o creás una nueva desde ahí mismo), y
  el productor también las elige antes de crearlo. Se acabaron los videos sueltos en «Sin categoría».
- **Colores por rol en la marca.** Además del color principal, la marca puede definir el color de resaltado, el del
  botón final, el de la barra de progreso y el de alerta. Cada título elige si su palabra destacada va en el color
  de marca o en el de resaltado.
- **Animaciones para cualquier negocio.** La tele vieja, el enchufe HDMI y la IA diseñando toman los colores de la
  marca y aceptan textos e imagen propios (no solo la promo de helados).
- **Firma de YouTube por marca.** La marca puede tener una firma y tags fijos que se suman solos a cada borrador de
  publicación.
- **El productor usa el modelo de la marca** cuando la marca lo pide (por ejemplo Opus).

## 0.5.1 — Videos ordenados como en YouTube y una sola biblioteca con el studio web

- **Mis videos** muestra cada categoría en el orden de su lista de YouTube. En Configuración › YouTube, «Ordenar
  como en YouTube» trae el orden de nuevo si reordenaste una lista.
- La app usa **la misma base que el studio web** sobre la carpeta de proyectos: las carpetas, categorías y
  publicaciones son las mismas en los dos, y Mis videos se actualiza solo al volver a la ventana.
- Borrar una categoría **pide confirmación** y avisa cuántos videos quedan sin categoría; tocar su nombre te lleva a
  esa sección.
- **Fable** aparece en la lista de modelos del productor, con un aviso si el CLI de Claude Code es demasiado viejo.
- La actividad del productor se lee **en el idioma de la interfaz**.
- El productor ya no puede dejar en la línea de tiempo un logo que no existe: el render explica qué falta.

## 0.5.0 — Diseño nuevo, logo nuevo y todo lo de la web dentro de la app

- **Diseño Cristal Líquido** en todas las pantallas, en claro y oscuro (o el del sistema), con un modo sólido para
  equipos lentos. La ventana de la app tiene los botones integrados y el **logo nuevo** de Video Maker.
- La barra lateral muestra **los pasos del video** (productor, biblioteca, storyboard, voz y vista previa) con su
  estado, y cada pantalla tiene **una sola acción principal** arriba.
- **Biblioteca** con grilla de miniaturas, visor ampliado con teclado y comparación lado a lado, y búsqueda de
  **imágenes, video y música libres** para importar al video.
- **Marcas** con un único botón de guardar; **ajustes en pestañas** (Productor, Voz, YouTube, Agentes y Apariencia);
  **cola de publicación** más clara.
- **Aprender**: guía, cómo funciona, el tutorial en video, preguntas frecuentes y capturas.
- **Acerca de**: versión, **buscar actualizaciones**, requisitos del equipo con cómo resolver lo que falte, licencias,
  código abierto y privacidad.
- **Conectar agentes**: la configuración lista para copiar en Claude Code, Copilot, Gemini u otro cliente MCP.

## 0.4.3 — Storyboard de motion graphics que funciona y mejor español

- **Motion graphics**: el storyboard fallaba con las versiones nuevas del CLI de Claude y el productor se quedaba sin
  poder armar el video; ahora se genera bien y la validación sigue siendo la misma.
- El productor **conserva las tildes y las eñes** en las propuestas, los guiones y los subtítulos.
- Las **fotos libres** que baja el productor se guardan con nombres sin tildes ni paréntesis.

## 0.4.2 — Motion graphics con capturas que se desplazan, varios dispositivos y animaciones

- **Capturas con scroll**: una captura de página completa baja sola dentro del marco del dispositivo, para mostrar
  toda la web en una escena.
- **Monitor, tablet y celular a la vez**: la misma web en los tres dispositivos, con el desplazamiento escalonado.
- **Animaciones ilustradas** sincronizadas con la voz: envío, pago, pedidos, nube segura, dominio y publicación.
- En la escena de conexiones, los **cables llegan a la tele, al equipo y a la fuente** en lugar de quedar flotando.

## 0.4.1 — Voces de ElevenLabs, mejor mezcla y revisión más completa

- **Voces de ElevenLabs**: cargá tu key en Configuración › Voces de ElevenLabs y elegí voces de su biblioteca (por
  ejemplo Malena, rioplatense) junto a las voces locales. El estudio guarda cada frase generada para no gastar
  créditos dos veces y te avisa si la key no es válida o se acabaron los créditos.
- **Mezcla de motion graphics**: la música se escucha clara cuando no hay voz y baja lo justo mientras se habla, según
  el volumen de cada voz; el golpe de la revelación de marca ya no tapa la frase.
- **Revisión automática** más completa: suma los efectos de sonido al volumen de la voz, avisa si los subtítulos
  quedan tapados por el logo, el chat o un recuadro, y mira varios cuadros por escena.
- **Cola de publicación**: encolá varios videos para YouTube; el estudio los sube de a uno respetando el límite diario
  del canal, reintenta si YouTube no acepta más subidas y los agrega a la lista de su categoría.
- El productor puede **preparar la publicación** (título, descripción, etiquetas) y la encola sólo con tu confirmación.
- La vista previa y las Entregas muestran **todos los videos terminados** del proyecto, aunque se hayan hecho en otra
  instalación del estudio.
- **Conectar YouTube** abre el login de Google en tu navegador.
- La cámara de las escenas de interfaz mantiene el cursor del mismo tamaño y encuadra bien los avisos anchos.

## 0.4.0 — Tus marcas, publicar en YouTube y un productor con más criterio

- Nueva página **Marcas**: creá una marca de cero o duplicando una existente, con nombre, logo, colores, tipografías,
  voz, música, fotos y productos, y elegila al crear cada video. Los videos de motion graphics y los de material
  crudo usan su logo, sus colores y su voz.
- **Publicar en YouTube** desde el estudio: conectás tu canal y publicás cada video con título, descripción y
  créditos de música.
- **Revisión automática** de cada video: volumen de la voz y de la música por tramo, cuadros negros o congelados,
  silencios largos y duración contra lo prometido. Si encuentra algo grave, no te deja publicar sin avisarte.
- **Propuesta antes de producir**: el productor te ofrece dos o tres enfoques con su duración y el tiempo estimado,
  vos elegís uno y ves una muestra corta antes del video completo.
- El productor **mira tu material** antes de proponer y te avisa si alguna foto o captura no sirve para la idea o si
  falta algo; después del render revisa el video escena por escena y te dice qué corregir.
- Escenas que explican una **interfaz** con cursor, clics y resaltados sobrios; la cámara sigue cada paso para que
  el texto se lea.
- **Dirección de voz** por frase (ritmo, energía y pausas) y música por tramos que baja mientras se habla.
- **Video de referencia**: subí un video que te guste y el estudio analiza sus escenas, su ritmo y su voz para que el
  productor proponga algo parecido.
- Si escribís mientras el productor trabaja, tu mensaje queda en espera y se envía solo cuando termina.

## 0.3.3 — Videos de motion graphics completos en el estudio

- Una sola barra en todas las pantallas del video: productor, motion, biblioteca, storyboard, voz y vista previa.
  Ya no perdés el acceso al chat del productor al entrar a una sección.
- En los videos de motion graphics, storyboard, voz y vista previa muestran lo que se generó: las escenas con
  sus textos y fotos, la voz de cada escena para escucharla y el video con botones para saltar a cada escena.
- Las sugerencias del productor ahora son botones que cargan el texto en la caja: lo podés editar antes de enviar.
- El productor usa bien tus fotos nuevas en las escenas, sin rehacer el storyboard entero ni cambiar el volumen
  de la música.

## 0.3.2 — Ajustá tus videos de motion graphics conversando

- Botón "Ajustar con el productor" en cada video de motion graphics: le pedís cambios en tus palabras
  ("bajá la música", "cambiá el título de la escena 3") y el productor edita las escenas, te muestra el
  cambio y rehace el video.
- Rehacer un video ajustado es mucho más rápido: sólo se vuelve a grabar la voz de las escenas que cambiaste.
- La música suena más baja por defecto y cada video puede tener su propio volumen.
- Las pantallas de los equipos muestran el contenido con la inclinación real del vidrio.

## 0.3.1 — Los videos hechos quedan a la vista

- La página Motion muestra el último video que hiciste (y el crédito de su música) apenas la abrís, no
  sólo justo después de hacerlo.

## 0.3.0 — Videos con motion graphics: un guion y unas fotos alcanzan

- Al crear un video ahora elegís el camino: **Motion graphics** (escribís el guion, subís unas fotos con
  una línea que diga qué muestran, y el Video Maker diseña las escenas animadas, pone la voz, elige la
  música y corta al ritmo) o **Material crudo** (el montaje de grabaciones de siempre).
- Página nueva **Motion** en cada video de motion graphics: marca, formato horizontal o vertical (reels),
  música, guion e imágenes; "Armar storyboard" te muestra las escenas antes de gastar tiempo en el video,
  y "Hacer video" muestra el avance ("Voz 3/7", "Render…") y el reproductor al terminar.
- El productor también sabe armar videos de motion graphics desde la conversación.
- La marca DisplayAds viene con sus equipos (Counter 15 y el nuevo Easy Pro) y sus fotos aprobadas.
- El crédito de la música ya no aparece sobre el video: queda en un archivo `.credits.txt` al lado del
  MP4 para que lo pegues en la descripción de la publicación (la licencia de los temas lo pide).
- Claude se usa siempre con tu suscripción, y cada llamada es mucho más barata: ya no carga la
  configuración de Claude Code de tu máquina.

## 0.2.0 — Storyboard sin Claude y material libre para B-roll

- El storyboard (la propuesta de escenas del video: qué se dice y qué se ve en cada una) ahora también funciona con OpenRouter — ya no
  hace falta tener Claude conectado para generarlo, alcanza con cualquiera de los dos motores.
- El productor puede buscar y traer video y fotos libres para B-roll desde Wikimedia Commons y
  la biblioteca de NASA, directo desde la conversación — el crédito de cada uno se guarda solo
  en el archivo de créditos del proyecto.
- El productor ahora puede mirar las fotos que subís, para armar mejor la Receta Publicidad.
- Arreglado: la voz generada fallaba cuando una frase tenía que acelerarse un poco para entrar en su
  tiempo, y los subtítulos podían perder las tildes al ajustar el logo o las placas.
- La web explica por qué no recomendamos los modelos gratis de OpenRouter y actualiza los precios.

## 0.1.0 — Primera versión para amigos

Primera versión que sale del disco del dev. Como es la primera, esto es todo lo que hace la app
hoy:

- Un estudio de video que corre entero en tu Mac: subís tu material (grabaciones de pantalla,
  cámara, fotos, música) y un productor de IA propone guion, corte, subtítulos, locución y
  música, y vos confirmás o ajustás cada paso.
- El render final (mezcla de video, audio, subtítulos y logo) se hace en tu máquina con ffmpeg y
  Remotion — no sale nada de tu material a ningún servidor.
- Tres recetas listas para empezar: Tutorial (pantalla grabada + voz sincronizada), Tutorial
  vertical (la misma receta en 9:16 para Reels/TikTok/Shorts) y Publicidad (spot corto a partir
  de fotos).
- Voces en español generadas localmente (es_AR, es_ES, es_MX) para narrar sin grabar tu propia
  voz, además de la opción de usar una locución tuya.
- Conversación con el productor por Claude Code (con tu propia suscripción) o por una API key de
  OpenRouter — vos elegís el motor y el modelo desde Configuración.
- Primer arranque con las descargas de los modelos necesarios (voces, transcripción, navegador
  para el render) verificadas por tamaño y sha256, reanudables si se cortan.
- App sin firmar (sin cuenta de Apple Developer): la primera apertura pide un paso extra en
  Ajustes de Privacidad y seguridad — documentado en la web de instalación.
