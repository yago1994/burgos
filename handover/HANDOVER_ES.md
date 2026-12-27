# The Burgos Survey: traspaso para audio, música y acabado visual

Escrito el 27 de diciembre de 2026 para la IA que se encargará del estilo. Versión descrita: commit `8bb5647` de `main`.

- **Web:** https://yago1994.github.io/burgos/
- **Código:** https://github.com/yago1994/burgos (GitHub Pages sirve `main`, así que cada push se publica)
- **Responsable:** Yago. Él decide el tono, las voces, la música y cualquier cambio en una historia.

## 1. Qué es

Una web para el móvil que recorre la historia de Burgos a pie, con un grupo de amigos. Quienes caminan son historiadores del año 2226 que viajan al pasado para mirar, nunca para cambiar nada. Un plano militar de 1877 los guía por 27 paradas, unos 7 km. Cada parada tiene un año, una historia breve para leer o escuchar, detalles que buscar en el edificio real, una nota sobre lo segura que es la historia y sus fuentes. Muchas tienen imágenes antiguas que se pueden superponer al lugar real con la cámara.

Tiene que parecer la audioguía de un museo en la que el visitante es quien camina.

## 2. Tu trabajo

**Haz primero la sección 4:** el paseo tiene que empezar cerca de Jesuitas. Después:

1. **Narración:** sustituir la voz robótica del móvil por una narración grabada.
2. **Música y ambiente:** un mundo sonoro discreto que cambie con el siglo.
3. **Sonidos de la interfaz:** muy pocos y suaves.
4. **Retoques visuales:** la lista de la sección 8.

No te corresponde, salvo que Yago lo pida: añadir paradas o datos, cambiar la ruta más allá de la sección 4 o rehacer la aplicación.

## 3. Lo que ha pedido Yago

Son indicaciones suyas, casi todas correcciones. No las deshagas.

- Primero los hechos, y más narración. **De momento, sin humor.** Puede que lo quiera más adelante.
- Las novelas de Jodi Taylor son una referencia por los historiadores que visitan el pasado, no por las bromas. No uses nunca sus personajes, su instituto, sus términos ni sus textos.
- **Ladrillos solo en la Catedral**, porque ahí se ve construir. En lo demás le parecían excesivos.
- El plano antiguo guía el camino y las paradas van en orden.
- Menos animaciones. Más arquitectura real, historia e imágenes antiguas.
- En la Catedral: un modelo 3D por el que moverse, con una gran multitud trabajando.
- El paseo empieza cerca de Jesuitas (sección 4).
- Importan más los pequeños secretos de la calle que los monumentos famosos.
- El paseo no tiene límite de tiempo.
- Solo lugares gratuitos y al aire libre.

Descartó un armario que viajaba en el tiempo, una «Small Facts Bureau» con chistes y las escenas de ladrillos en cada parada.

## 4. Primera tarea: empezar el paseo cerca de Jesuitas

**Indicación de Yago: el recorrido tiene que empezar cerca de Jesuitas.** Es el Colegio La Merced y San Francisco Javier, al este del centro y al sur del río. Ahora el paseo empieza en el Arco de Santa María, a unos 1,3 km a pie.

**Punto de salida:** `42.33988, -3.69014`, en el camino público junto al colegio. Es un punto de salida, no una parada 28. El colegio es del siglo XX, así que no inventes una historia antigua para el edificio.

**Qué muestra allí el plano de 1877:** campo abierto y el Paseo de la Quinta, con sus hileras de árboles junto al río. Es una entrada natural al pasado: el grupo llega fuera de la ciudad antigua y entra caminando. A este primer tramo le irían bien unas líneas de narración, con la aprobación de Yago.

**Orden propuesto.** El camino pasa primero por la Casa de Miranda, así que conviene intercambiar las dos primeras paradas:

Jesuitas → `miranda` (1030 m) → `santamaria` (700 m) → `cid` (360 m) → el resto, igual.

Así no se pasa por delante de Miranda para luego volver, y se ahorran unos 300 m. El paseo completo queda en unos 8 km. Si Yago prefiere el orden anterior, de Jesuitas a `santamaria` hay unos 1320 m.

**Este documento va con dos archivos:**

- `map_wide.jpg` (4280 × 1920): el mismo plano, ampliado hacia el este. El `old/map.jpg` actual termina justo antes del punto de salida. El borde izquierdo, el superior y la escala son idénticos, así que `OX`, `OY` y `UP` de `js/map.js` no cambian.
- `start_route.json`: el trazado a pie de los tres tramos nuevos.

**Qué hay que cambiar:**

1. Sustituye `old/map.jpg` por `map_wide.jpg`, con el mismo nombre.
2. En `js/map.js`, cambia el ancho del plano de `3480` a `4280` en `near()` y en el límite de desplazamiento. Revisa la vista inicial y el recorte de `#open .plate`.
3. En `js/stops.js`, pon `miranda` antes de `santamaria`. En `js/legs.js`, sustituye los dos primeros tramos por `miranda_to_santamaria` y `santamaria_to_cid`.
4. Da un `leg` a la primera parada con `start_to_miranda`. La aplicación supone que no lo tiene: en `js/map.js`, la línea `LEG.forEach` lee `XY[i - 1]`, que no existe para la primera parada, así que ahí necesita el punto de salida. Revisa también `leg()` y `card()`. El texto «The walk starts here» debe nombrar ahora Jesuitas.
5. Dibuja una marca de salida distinta de los números de las paradas.
6. Corrige las frases que dependen del orden: `miranda` habla de «the gate you just left» y `cid`, de «the bridge you have crossed».
7. Cambia «about 7 km» por «about 8 km» en `index.html` y en `README.md`. El progreso guardado usa la posición de las paradas, así que cambia la clave `burgos-survey` de `js/app.js`.

El ajuste del plano solo se comprobó con puntos del casco antiguo. Compara el punto de posición con el lugar real en la zona de Jesuitas antes de fiarte de él.

## 5. Cómo está organizado el código

Módulos ES sin más. No hay compilación, framework, servidor ni archivo de paquetes. Three.js r170 está en `vendor/`.

| Archivo | Qué contiene |
|---|---|
| `index.html` | Todas las pantallas y todo el CSS |
| `js/app.js` | Pantallas, lectura en voz alta, llegada, visor de fotos, cámara, controles de la Catedral |
| `js/stops.js` | Historias, años, detalles, notas de certeza, fuentes, marcas de las imágenes, preámbulo |
| `js/map.js` | El plano de 1877 en un canvas, ajustado a coordenadas reales |
| `js/church.js` | Explorador de la Catedral, multitud, grúas, línea de tiempo, textos de cada parte (`PARTS`) |
| `js/stage.js`, `js/window.js` | Vista de cámara e imagen antigua colocada en ella |
| `js/nav.js` | GPS, brújula, contador de pasos |
| `js/legs.js`, `js/cathedral.js`, `js/cathedral.json` | Trazado de la ruta y modelo de la Catedral ya procesado |
| `sw.js` | Caché para usarla sin conexión |

Las pantallas son las secciones `#open`, `#map`, `#stop`, `#pic`, `#ar` y `#church`. `go(nombre)` cambia de una a otra. En la consola del navegador, `survey` da acceso a `open(i)`, `go(nombre)`, `map`, `nav`, `STOPS` y `church`. Los índices de las paradas empiezan en 0.

Para ejecutarla: `python3 -m http.server` en la carpeta del repositorio y abre `localhost`. El GPS y la cámara solo funcionan en `localhost` o con HTTPS. Las herramientas de Chrome permiten simular una posición en Sensors.

## 6. Audio

### Cómo funciona ahora la lectura

- `text(el, párrafos, botón)` divide cada párrafo en frases y mete cada una en un `<span class="s">`.
- `listen(botón)` inicia y pausa. `say()` lee una frase con `speechSynthesis`, resalta su `span` y se desplaza hasta ella. `hush()` lo detiene todo. `go()` llama a `hush()` al salir de una parada.
- Puntos débiles: la voz depende del móvil, suele ser plana y puede cortarse al bloquear la pantalla.

### Qué hay que construir

- Una grabación por parada e idioma, por ejemplo `audio/en/santamaria.m4a`, y otra para el preámbulo.
- Junto a cada una, un pequeño archivo con el segundo en que empieza cada frase, en el mismo orden que los `span`. Mantén el resaltado: ayuda a seguir el texto en una calle con ruido.
- Conserva `speechSynthesis` como alternativa si falta un archivo o no hay conexión.
- Si cambia una historia, hay que volver a grabarla y a medir los tiempos. **Pide a Yago que apruebe el texto antes de grabar.**
- Trata el idioma como un parámetro desde el principio. Hoy los textos de la aplicación están solo en inglés y el español está pendiente.
- Texto total: 3823 palabras en las paradas y 163 en el preámbulo. A ritmo tranquilo son unos 28 minutos en inglés. En español suele salir algo más largo.

### Dirección de la voz

- Una sola voz, o dos como mucho. Adulta, serena y cercana al micrófono, como un buen guía de museo.
- Sin prisa, con pausas de verdad después de fechas y nombres.
- Nada de voces teatrales ni imitaciones de personajes históricos.
- En la versión inglesa también hay que pronunciar bien los nombres españoles: Jimena, Fernán González, Coronería, Llana.
- En español, castellano de España.
- Si la voz es sintética, indícalo en la pantalla About. No clones la voz de una persona real.

### Normas para el sonido

- **Nada suena solo.** Los móviles lo bloquean y la gente está cruzando calles. Todo empieza con un toque.
- Un interruptor claro para música y ambiente, que se recuerde entre visitas. La narración tiene su propio botón.
- Baja la música al menos 12 dB bajo la voz. En el altavoz de un móvil y al aire libre, deben ganar las palabras.
- Entradas y salidas graduales de 1 a 2 segundos. Detén todo en `go()`, con las llamadas y al ocultar la página, salvo la narración que haya iniciado la persona.
- Mezcla primero para el altavoz del móvil y después para auriculares. Los graves no se oirán.
- Los iPhone tratan de forma distinta Web Audio y `<audio>` con el modo silencio activado. Prueba ambos en uno real.
- Tamaño: la aplicación ocupa ahora unos 6,7 MB. En AAC mono a unos 64 kbps, la narración ocupará unos 13 o 14 MB por idioma. Descarga cada parada cuando haga falta y no la añadas a la lista de instalación de `sw.js`.

### Dónde conectar los sonidos

| Momento | Lugar en `js/app.js` |
|---|---|
| Llegada a una parada | `card()`, dentro de `if (told !== st.at)`. Ya vibra. |
| Entrada en un año | `open(i)` |
| Salida hacia la siguiente parada | `done(i)` y `$('next').onclick` |
| Deslizar entre hoy y el pasado | `$('wipe').oninput`. Le iría muy bien un fundido entre la calle actual y el ambiente antiguo. |
| Construcción de la Catedral | `church.onYear`, `church.onDone`, `$('cplay').onclick` |

## 7. Música

Burgos tiene música propia para casi cada siglo. Úsala antes que nada genérico.

| Época | Fuente | Nota |
|---|---|---|
| Hacia 1300 | **Códice de Las Huelgas** | Manuscrito musical del convento de Las Huelgas, en la propia Burgos, que todavía lo conserva |
| Siglo XVI | **Antonio de Cabezón** (1510-1566) | Organista de la corte de Carlos V y Felipe II, nacido cerca de Burgos |
| Tradicional | **Federico Olmeda**, *Folklore de Castilla o Cancionero popular de Burgos* (1903) | Canciones populares de la provincia, recogidas por el organista de la Catedral |
| Años treinta | **Antonio José** (1902-1936) | Compositor burgalés y protagonista de la parada 21 |

Instrumentos de la tierra y de la época: dulzaina, tamboril, órgano, voces, vihuela, campanas, pandero.

**Derechos.** Una obra antigua puede ser de uso libre aunque su edición moderna o su grabación no lo sean. Haz grabaciones o arreglos nuevos a partir de fuentes claramente libres de derechos, o usa grabaciones cuya licencia lo permita. Revisa con especial cuidado las ediciones de Antonio José. Anota cada fuente y cada licencia en el README y en la pantalla About.

### Una idea sonora para cada parada

Los números son los actuales. Las paradas 1 y 2 se intercambian si sigues la sección 4.

Son sugerencias. El ambiente puede grabarse o diseñarse, pero no debe dar a entender hechos que no conocemos.

| N.º | id | Año | Título en la app | Palabras | Idea |
|---|---|---|---|---|---|
| 1 | santamaria | 1536 | A gate for an emperor | 154 | Río, pasos en un puente, órgano lejano |
| 2 | miranda | 1545 | A canon with good taste | 124 | Patio tranquilo, vihuela |
| 3 | cid | 1081 | Exile | 171 | Caballos al paso, viento, una voz grave |
| 4 | cordon | 1497 | The house of the rope | 147 | Sala grande, pluma sobre papel, conjunto suave |
| 5 | sanjuan | 1091 | Where the pilgrims came in | 140 | Arroyo, una campana, canto lejano |
| 6 | haro | 1519 | The man who paid for the world | 130 | Monedas y después jarcias y agua |
| 7 | capitania | 1936 | The balcony | 134 | **Sin música.** Solo el sonido de una sala |
| 8 | sangil | 1300 | The church above the gate | 144 | Voces de Las Huelgas, eco de piedra |
| 9 | flora | 1050 | The king's garden | 111 | Agua, pájaros, hojas |
| 10 | tenebregosa | 1200 | The dark street | 132 | Talleres, murmullos en muchas lenguas |
| 11 | esteban | 1372 | Horseshoes | 136 | Pandero, cuerda pulsada, una puerta de madera |
| 12 | retablo | 1290 | The first neighbourhood | 116 | Ladera, una campana pequeña |
| 13 | mirador | 1813 | The hill where it began and ended | 160 | Viento. Como mucho, un estruendo grave y lejano |
| 14 | sanmartin | 1390 | The rabbi who became a bishop | 164 | Contención. Una sola línea de cuerda |
| 15 | solar | 1784 | An address with no house | 120 | Casi silencio |
| 16 | empecinado | 1825 | The stubborn one | 130 | Dulzaina, lenta |
| 17 | fgonzalez | 1586 | The arch to nowhere | 133 | Cabezón, órgano, pocas notas |
| 18 | celestina | 1499 | A printer on the slope | 153 | Prensa, papel, laúd suave |
| 19 | coroneria | 1250 | The door that is too high | 146 | Muchos pies en una escalera, voces |
| 20 | llana | 1482 | Coming down to the flat | 134 | Mercado, cinceles |
| 21 | paloma | 1936 | A composer on the Calle de la Paloma | 135 | Silencio bajo la historia. Su propia música al final, solo si los derechos lo permiten |
| 22 | sarmental | 1808 | Two weeks before Madrid | 123 | Gentío que se detiene. **Sin disparos** |
| 23 | catedral | 1221 | Three hundred and forty-six years | 159 | Cinceles, poleas, carros y después voces |
| 24 | gadea | 1072 | The oath | 137 | Una nota sostenida |
| 25 | isla | 1939 | The last bulletin | 150 | **Sin música.** No uses la emisión original |
| 26 | consulado | 1494 | A harbour with no sea | 171 | Ovejas, carros y después el mar |
| 27 | mayor | 1874 | The day the river came in | 169 | Mercado, lluvia, agua que sube y después el presente |

**Las paradas 7, 14, 21 y 25 exigen un cuidado especial.** Tratan de la Guerra Civil, de la persecución de los judíos y de personas asesinadas, y hay familias que aún lo recuerdan. Sin dramatismo, marchas, himnos ni consignas.

## 8. Acabado visual

### El estilo que hay que conservar

Nace del plano de 1877: grabado, claro, sereno.

| Variable | Valor | Uso |
|---|---|---|
| `--paper` | `#d6cab6` | Hoja del plano |
| `--sheet` | `#fffdf6` | Paneles de lectura |
| `--ink` | `#242326` | Texto y contornos |
| `--soft` | `#5d574e` | Texto secundario |
| `--red` | `#a3182b` | Ruta, años, acción principal |
| `--blue` | `#1d5c8a` | Solo la posición de quien camina y los enlaces |

Tipografías: Abril Fatface para años y títulos, Source Serif 4 para las historias y Source Sans 3 para los controles. El texto es de 18 px porque se lee en la calle.

### Cabos sueltos, primero los más útiles

1. **Lectura de noche.** La aplicación es muy clara y la gente caminará a oscuras. Añade un modo tenue para los paneles y el plano.
2. **Marcas de archivo.** `river.jpg`, `gate1900.jpg` y `apse1900.jpg` muestran cortado el logotipo del archivo AFCEC en la esquina inferior izquierda. Recórtalo del todo o muéstralo entero y, en ambos casos, conserva el crédito escrito.
3. **Las paradas 18 y 23** casi se tapan una a otra al ver la ruta completa.
4. **Los cambios de pantalla** son bruscos. Ayudaría una transición breve y discreta al entrar en cada año. Respeta `prefers-reduced-motion`.
5. **El panel de la Catedral** ocupa buena parte de un móvil pequeño. Haz que se pueda plegar.
6. **17 paradas no tienen imagen antigua** y muestran su lugar en el plano de 1877. Ese marco podría ser más bonito.
7. **La pantalla inicial** muestra un recorte del plano. El grabado de 1572 (`old/city1572.jpg`) podría ser una primera imagen más potente.
8. **Icono e imagen para compartir.** El icono es sencillo y los enlaces compartidos no tienen imagen de vista previa.

### Límites

- Prueba a 360 × 640 y a 390 × 844. Nada debe desplazarse hacia los lados.
- Botones de al menos 44 px de alto. Mucho contraste, por el sol.
- Que dibujar siga siendo ligero. La Catedral ya dibuja unos 790 000 triángulos, así que no añadas ahí efectos pesados.

## 9. No cambies esto sin preguntar a Yago

- Hechos, fechas, nombres, notas de certeza y fuentes de `js/stops.js`.
- Coordenadas de las paradas, `js/legs.js` más allá de la sección 4 y los 20 puntos de control del principio de `js/map.js`.
- Créditos de las imágenes y de la pantalla About.
- El orden de las paradas, salvo el cambio de la sección 4.

Si encuentras un error histórico, comunícalo con una fuente. No lo corrijas sin avisar.

**Datos por comprobar.** Se escribieron a partir de conocimientos generales. Confírmalos antes de grabar:

- El rabino Salomón ha-Leví, convertido en el obispo Pablo de Santa María (parada 14)
- La detención y la muerte de El Empecinado (parada 16)
- Los negocios anteriores de Cristóbal de Haro en Lisboa (parada 6)
- *La Celestina*: que solo se conserva un ejemplar de la primera edición conocida (parada 18)
- La pérdida de las vidrieras de la Catedral en la explosión de 1813 (parada 13)

La vida de Antonio José (parada 21) ya se ha confirmado. Las fuentes sitúan su muerte el 8, el 9 o el 11 de octubre de 1936, y la aplicación ya dice que el día no es seguro.

## 10. Antes de publicar

- [ ] Cambia el nombre de la caché `V` en `sw.js` (ahora `burgos-survey-2`). Añade a su lista los archivos nuevos pequeños, pero no la narración.
- [ ] Las 27 paradas se abren, suenan, se pausan y continúan. El resaltado coincide con la voz.
- [ ] El audio se detiene al salir de una parada, al abrir la cámara y al abrir la Catedral.
- [ ] La aplicación sigue funcionando sin sonido y sin cobertura.
- [ ] Probada en un iPhone y en un Android reales, en la calle. **Nadie lo ha hecho todavía.** Hasta ahora todo se ha probado en un navegador de móvil simulado, con GPS y cámara falsos.
- [ ] Los créditos y licencias nuevos están en el README y en la pantalla About.
- [ ] Yago ha escuchado una parada terminada y la ha aprobado antes de hacer las otras 26.
- [ ] La ruta empieza cerca de Jesuitas, y el plano, la línea y los textos coinciden.

**Un buen primer paso:** cuando funcione la nueva salida, termina del todo `santamaria`, con voz, ambiente, música y la transición a 1536, y enséñasela.
