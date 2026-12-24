# Requerimientos (backlog)

> **Estado:** cerrado el 2026-12-16 (Fase 1, iteración 1). Los IDs quedan fijos. Alcance de la iteración en curso: `docs/iteration-1.md`.

## Convenciones

- **ID:** prefijo por grupo (`DAT`, `GEN`, `RNK`, `MCK`, `RNF`) y número. Mientras el backlog esté en borrador, los IDs se renumeran para seguir el orden del documento. Desde que se cierra la Fase 1 de la primera iteración, los IDs quedan fijos: no se reutilizan aunque un feature se elimine y no cambian si cambia su prioridad.
- **Prioridad:** Alta, Media o Baja. Dentro de cada sección, los features se ordenan por prioridad.
- **MVP:** ✅ si forma parte del mínimo publicable. No hay fecha de lanzamiento fija: se publica cuando el MVP esté completo.
- **Criterios de aceptación:** forma "el usuario puede [acción] con [datos] y ocurre [resultado verificable]".

---

## 1. Datos de jugadores (DAT)

Procesos internos que alimentan las dos herramientas. No tienen pantalla de administración.

### DAT-01 Importación de jugadores desde la MLB Stats API — Alta ✅
- Un script importa jugadores, equipos y estadísticas de la temporada anterior y los guarda en la base de datos.
- Ejecutar el script dos veces seguidas no duplica jugadores (idempotente).
- Si la API falla, el script termina con error y no deja datos a medio escribir.

### DAT-02 Carga del ranking base desde CSV — Alta ✅
- Un script carga o actualiza el ranking base desde un CSV del desarrollador con las columnas: orden, ID de MLB y nombre (el nombre solo sirve como referencia legible).
- Las filas cuyo ID de MLB no existe entre los jugadores importados se reportan y no se cargan.
- Si el nombre de una fila no coincide con el del jugador de ese ID, el script muestra una advertencia (para detectar IDs mal copiados) pero la fila se carga.
- Un ID repetido en el CSV hace fallar la carga completa sin modificar el ranking base vigente.
- Al actualizar, los rankings de usuario ya creados no cambian.

### DAT-03 Elegibilidad por posición según plataforma — Alta ✅
- Para cada jugador se calcula la elegibilidad bajo las reglas de ESPN, Yahoo, CBS y Fantrax a partir de los juegos por posición.
- Las reglas (umbrales de juegos, temporadas consideradas) son configurables sin cambiar código de la aplicación.
- Un jugador con juegos suficientes en dos o más posiciones aparece como elegible en ellas.
- Aclaración (2026-12-24): se calculan también LF, CF y RF por separado, además de OF, para las ligas que usan esos huecos. Un jugador sin juegos suficientes en MLB en ninguna posición es elegible en su posición principal según MLB (los juegos de ligas menores quedan para DAT-08).

### DAT-04 Ficha básica del jugador — Alta ✅
- El usuario puede abrir la ficha de un jugador desde un ranking o un draft y ve equipo, posiciones elegibles y estadísticas de la temporada anterior.

### DAT-05 Cruce de IDs con Chadwick Register — Media
- Cada jugador importado queda asociado a su ID de MLB y, cuando existe, a los IDs de otras fuentes del registro (FanGraphs, Baseball-Reference, etc.).
- Los jugadores sin coincidencia quedan listados en un reporte del script.
- Solo es necesario cuando se crucen datos de otras fuentes: se implementa junto con DAT-07 o RNK-13. Al implementarlo se añade la atribución a Chadwick en GEN-03.

### DAT-06 Actualización programada de datos — Media
- La importación (DAT-01, DAT-03 y, cuando exista, DAT-05) se ejecuta automáticamente con una periodicidad configurable.
- Un fallo de la ejecución programada queda registrado y no deja la aplicación sin datos.

### DAT-08 Elegibilidad con juegos de ligas menores — Media
- Para un jugador sin juegos suficientes en MLB en una posición, la elegibilidad suma también sus juegos en ligas menores, en las plataformas que lo hacen (por ejemplo, ESPN).
- Si cada plataforma usa o no las ligas menores se configura en el archivo de reglas de DAT-03.
- Requiere importar los juegos por posición de ligas menores (amplía DAT-01).

### DAT-07 Proyecciones — Baja
- Bloqueado hasta definir una fuente con permiso de uso (ver `docs/vision.md`).

---

## 2. General y cuentas (GEN)

### GEN-01 Inicio de sesión con proveedor externo — Alta ✅
- El usuario puede registrarse e iniciar sesión con al menos un proveedor externo (por definir en diseño) y queda identificado en todas las herramientas.
- No se almacenan contraseñas en la base de datos de la aplicación.
- El usuario puede cerrar sesión y deja de tener acceso a sus datos desde ese navegador.

### GEN-02 Interfaz bilingüe (español / inglés) — Alta ✅
- El usuario puede cambiar el idioma desde cualquier página y todos los textos de la interfaz cambian sin recargar sus datos.
- El idioma inicial se elige según el navegador y la elección queda guardada.

### GEN-03 Créditos, aviso legal, política de privacidad y términos de uso — Alta ✅
- Existe una página accesible desde el pie de página con el aviso de uso de datos de MLB, la atribución de cualquier otra fuente de datos que se use (por ejemplo, Chadwick Register si se implementa DAT-05) y la aclaración de que el sitio no está afiliado a MLB ni a ninguna plataforma.
- Existe una política de privacidad que indica qué datos se guardan y para qué.
- Existen términos de uso que indican las condiciones de uso del sitio. Ambos documentos están en español e inglés y enlazados desde el pie de página.

### GEN-04 Eliminar cuenta — Alta ✅
- El usuario puede eliminar su cuenta y, tras confirmarlo, se borran sus datos personales, rankings e historial de drafts.

### GEN-05 Canal de feedback — Alta ✅
- Desde cualquier página hay un enlace para enviar comentarios o reportar errores (por ejemplo, a un formulario o canal externo).

### GEN-06 Modo invitado — Media
- Un usuario sin cuenta puede hacer un mock draft contra CPUs usando el ranking base.
- Al terminar, se le ofrece crear una cuenta; sin cuenta, el resultado no se guarda.

### GEN-07 Tema oscuro — Media
- El usuario puede alternar entre tema claro y oscuro y la preferencia queda guardada.

### GEN-08 Inicio de sesión con enlace mágico por email — Media
- El usuario puede escribir su email, recibir un enlace de un solo uso y, al abrirlo, queda con la sesión iniciada sin contraseña (cubre a quien no tenga cuenta de Google, Discord ni Microsoft, por ejemplo usuarios de Yahoo).
- El enlace caduca tras un tiempo limitado y solo funciona una vez.
- El formulario tiene límite de intentos para impedir que se use para enviar correos a direcciones ajenas.
- Los correos se envían en español o inglés según el idioma del usuario.
- Requiere un servicio de correo con dominio propio configurado (SPF y DKIM).

---

## 3. Creador de rankings (RNK)

### RNK-01 Crear un ranking — Alta ✅
- Crear y guardar rankings requiere sesión iniciada (GEN-01). Sin sesión, el usuario puede ver el ranking base, y al intentar crear un ranking se le pide iniciar sesión.
- El usuario puede crear un ranking indicando nombre, reglas de elegibilidad (ESPN, Yahoo, CBS o Fantrax) y número de equipos de su liga (8 a 16, por defecto 12), y obtiene una copia del ranking base en ese orden.
- Las posiciones mostradas para cada jugador corresponden a las reglas elegidas.
- El usuario puede cambiar después las reglas de elegibilidad y el número de equipos sin perder el orden de su ranking.

### RNK-02 Reordenar jugadores — Alta ✅
- El usuario puede mover un jugador arrastrándolo y el resto se renumera.
- El usuario puede mover un jugador escribiendo su nuevo número de ranking (alternativa accesible al arrastre, usable con teclado).

### RNK-03 Buscar y filtrar — Alta ✅
- El usuario puede filtrar el ranking por una o varias posiciones elegibles y por uno o varios equipos, y buscar por nombre; la lista muestra solo los jugadores que cumplen todos los filtros activos.
- El usuario puede quitar todos los filtros con una sola acción.
- Reordenar mientras hay un filtro activo respeta el orden global (no se pierde la posición de los jugadores ocultos).

### RNK-04 Guardado y gestión de rankings — Alta ✅
- Los cambios se guardan automáticamente; al recargar la página o entrar desde otro dispositivo con la misma cuenta, el ranking está igual.
- El usuario puede tener hasta 3 rankings, renombrarlos y eliminarlos.
- Con 3 rankings, la opción de crear otro se desactiva y se indica que debe eliminar uno primero; el servidor rechaza la creación aunque se intente directamente.

### RNK-05 Tiers — Alta ✅
- El usuario puede insertar, mover y eliminar separadores de tier; los tiers se ven también en el draft room.

### RNK-06 Vista por posición — Alta ✅
- El usuario puede ver su ranking separado por posición (por ejemplo, "SS #1, SS #2…") derivado del orden global.

### RNK-07 Exportar a CSV — Alta ✅
- El usuario puede descargar su ranking como CSV con orden, nombre, equipo y posiciones elegibles.

### RNK-08 Indicadores visuales de ronda — Alta ✅
- Con N equipos en la liga del ranking, los jugadores en las posiciones 1 a N se marcan como "Ronda 1", los de N+1 a 2N como "Ronda 2", y así sucesivamente (por ejemplo, con pestañas o marcas en el margen de la lista).
- Los indicadores son solo visuales: no cambian el orden, no se guardan como datos del ranking y no afectan los tiers, los drafts ni la exportación.
- Al cambiar el número de equipos (RNK-01), los indicadores se recalculan al instante.
- Al mover un jugador, los indicadores se recalculan al instante según la nueva posición.
- Con filtros activos, cada jugador conserva la ronda que le corresponde por su posición en el orden global.
- Los indicadores están activados por defecto y el usuario puede desactivarlos con un interruptor; la elección queda guardada.

### RNK-09 Duplicar ranking — Media
- El usuario puede duplicar un ranking existente y obtener una copia independiente (sujeto al límite de RNK-04).

### RNK-10 Excluir jugadores — Media
- El usuario puede marcar jugadores como "no draftear"; quedan ocultos por defecto y no se eligen en autopick.

### RNK-11 Comparación con el ranking base — Media
- Junto a cada jugador se muestra la diferencia (+/−) entre su posición en el ranking del usuario y en el ranking base.

### RNK-12 Notas y etiquetas por jugador — Media
- El usuario puede añadir una nota de texto y etiquetas (por ejemplo, "sleeper") a un jugador; se ven en el ranking y en el draft room.

### RNK-13 Importar desde CSV — Media
- El usuario puede subir un CSV con nombres o IDs; los jugadores reconocidos se ordenan según el archivo y se informa cuáles no se reconocieron.

### RNK-15 Jugadores de dos posiciones separados según la plataforma — Media
- En las plataformas que separan a los jugadores de dos posiciones (por ejemplo, Yahoo con Shohei Ohtani), el jugador aparece como dos entradas independientes (bateador y lanzador) en los rankings y en los drafts; en las demás, como uno solo.
- El CSV del ranking base (DAT-02) puede traer las dos entradas de un mismo jugador, cada una con su orden.
- Al cambiar la plataforma de un ranking (RNK-01), el jugador se separa o se une sin perder el resto del orden.
- En un draft, cada entrada se elige por separado y solo cabe en los huecos de su rol.
- En el MVP, estos jugadores son un solo jugador en todas las plataformas, elegible como bateador y como lanzador.

### RNK-14 Compartir ranking — Baja
- El usuario puede generar un enlace de solo lectura a su ranking; cualquier persona con el enlace lo ve sin poder editarlo, y el dueño puede revocarlo.

---

## 4. Mock drafts (MCK)

### MCK-01 Configurar la liga del draft — Alta ✅
- El usuario puede configurar: número de equipos (8 a 16), posiciones del roster y cantidad por posición, tipo de puntuación (H2H por categorías o Roto), categorías y su posición de pick (o aleatoria).
- Las categorías por defecto son 5x5: R, HR, RBI, SB, AVG para bateadores y W, SV, K, ERA, WHIP para lanzadores. El usuario puede quitar, añadir o reemplazar categorías de la lista de categorías soportadas (sección 6).
- El número de rondas se calcula a partir del roster.
- Hay configuraciones predefinidas (por ejemplo, "estándar 12 equipos 5x5") que se pueden ajustar.
- Aclaración (2026-12-24): la configuración incluye obligatoriamente la plataforma (ESPN, Yahoo, CBS o Fantrax), que define la elegibilidad de los jugadores en ese draft para todos los participantes. El roster puede incluir huecos LF, CF y RF; las configuraciones predefinidas usan solo OF.
- Aclaración (2026-12-24): si el creador elige su posición de pick, la conserva y los demás equipos (humanos y CPU) se sortean entre las posiciones restantes al iniciar el draft; si elige "aleatoria", se sortean todas. El orden de llegada a la sala no influye.

### MCK-02 Draft snake contra CPUs — Alta ✅
- El usuario puede iniciar un draft donde los demás equipos son CPUs; el orden se invierte en cada ronda.
- Un jugador elegido desaparece de la lista de disponibles para todos.
- El draft termina cuando todos los equipos completan su roster.

### MCK-03 Lógica de las CPUs — Alta ✅
- Las CPUs eligen principalmente según el ranking base, con variación aleatoria acotada, de modo que dos drafts con la misma configuración no producen resultados idénticos.
- Las CPUs no eligen jugadores que no puedan colocar en su roster y priorizan posiciones vacías en las rondas finales.

### MCK-04 Draft room — Alta ✅
- El usuario ve: lista de jugadores disponibles ordenada por su ranking elegido (o el base), tablero de picks por ronda y equipo, su roster por posición y el pick actual.
- La lista de disponibles se puede filtrar por posición y por uno o varios equipos, y buscar por nombre.
- Aclaración (2026-12-23): los jugadores que no están en el ranking elegido (por ejemplo, añadidos al ranking base después de crearlo) aparecen al final de la lista, en el orden del ranking base. El autopick (MCK-05) sigue el mismo orden. Solo se pueden draftear los jugadores del ranking base vigente.
- Aclaración (2026-12-24): los jugadores que no caben en ningún hueco libre del roster del usuario (teniendo en cuenta que los ya elegidos se pueden reacomodar) se ven atenuados y no se pueden draftear. Mientras quede banca libre, cualquier jugador cabe.

### MCK-05 Temporizador y autopick — Alta ✅
- El tiempo por pick es configurable (incluida la opción sin límite en drafts solo contra CPUs).
- Si el tiempo se agota, se elige automáticamente el mejor jugador disponible según el ranking del usuario que encaje en su roster.

### MCK-06 Resultado del draft — Alta ✅
- Al terminar, el usuario ve los rosters finales de todos los equipos y el tablero completo.

### MCK-07 Salas multijugador por invitación — Alta ✅
- El usuario puede crear una sala y compartir un enlace; quien lo abre (con sesión iniciada) ocupa un equipo libre.
- El anfitrión decide cuántos equipos quedan para CPUs e inicia el draft; los picks de cualquier participante se ven en todos los navegadores en menos de 1 segundo (ver RNF-01).
- Solo el usuario dueño del turno puede hacer el pick (validado en el servidor).
- Aclaración (2026-12-24): en el lobby, quien abre el enlace se une como participante si quedan lugares para humanos; la posición de su equipo se sortea al iniciar (ver MCK-01). Los lugares que nadie ocupe al iniciar pasan a CPU.

### MCK-08 Desconexión y reconexión — Alta ✅
- Si un participante se desconecta, sus picks se hacen por autopick hasta que vuelva.
- Al reabrir el enlace, el participante recupera su equipo y ve el estado actual del draft.
- Aclaración (2026-12-24): cuando le toca a un participante desconectado, se esperan 10 segundos de gracia antes del autopick. Si el servidor se reinicia a mitad de un pick, ese pick vuelve a empezar con el tiempo completo. Un draft sin actividad durante 7 días se da por abandonado.

### MCK-09 Historial de drafts — Media
- El usuario puede ver la lista de sus drafts terminados y abrir el resultado de cualquiera.

### MCK-10 Simular hasta mi turno — Media
- En drafts solo contra CPUs, el usuario puede avanzar instantáneamente hasta su siguiente pick.

### MCK-11 Cola de jugadores — Media
- El usuario puede armar una cola de jugadores durante el draft; el autopick usa la cola antes que el ranking.

### MCK-12 Pausar y reanudar — Media
- En drafts solo contra CPUs, el usuario puede pausar, salir y retomar el draft después.
- En salas multijugador, solo el anfitrión puede pausar y reanudar.

### MCK-13 Salas públicas — Media
- El usuario puede publicar su sala en un listado público; otros usuarios ven las salas abiertas con su configuración y pueden unirse.

### MCK-14 Exportar resultado — Media
- El usuario puede descargar el resultado del draft como CSV.

### MCK-15 Chat de sala — Baja
- Los participantes de una sala multijugador pueden enviarse mensajes de texto durante el draft.

### MCK-16 Deshacer pick — Baja
- En drafts solo contra CPUs, el usuario puede deshacer su último pick y los picks de CPU posteriores.

### MCK-17 Análisis del draft — Baja
- Al terminar, se muestra una evaluación por equipo (por ejemplo, fortaleza por categoría). Depende de DAT-07.

---

## 5. Requerimientos no funcionales (RNF)

### RNF-01 Rendimiento
- Soporta 50 usuarios concurrentes (mezcla de edición de rankings y drafts) sin errores.
- En un draft multijugador, un pick aparece en los demás navegadores en menos de 1 segundo (p95).
- Las páginas principales cargan en menos de 3 segundos en una conexión de banda ancha.

### RNF-02 Seguridad
- Autenticación con la solución estándar del stack o un proveedor externo (no implementada desde cero).
- El servidor valida toda acción (picks, ediciones) y los permisos del usuario; nunca confía en el cliente.
- Solo HTTPS; secretos en variables de entorno; límite de peticiones en endpoints sensibles.

### RNF-03 Privacidad
- Se guarda solo lo mínimo: identificador del proveedor, email y nombre visible.
- Sin rastreadores de terceros. El usuario puede borrar su cuenta (GEN-04).

### RNF-04 Accesibilidad
- Objetivo WCAG 2.1 AA en las pantallas principales.
- Toda acción de arrastrar tiene una alternativa con teclado (RNK-02).

### RNF-05 Compatibilidad
- Últimas dos versiones de Chrome, Firefox, Edge y Safari.
- Optimizado para escritorio (≥ 1280 px); usable en móvil (≥ 360 px) sin funciones bloqueadas.

### RNF-06 Internacionalización
- Ningún texto de la interfaz está escrito directamente en el código; todo sale de los archivos de traducción en español e inglés.

### RNF-07 Disponibilidad y respaldo
- Copia de seguridad diaria de la base de datos, con restauración probada al menos una vez.

---

## 6. Categorías soportadas

Lista aprobada para el MVP; se volverá a revisar en una iteración futura (ver sección 9). Las marcadas con ★ forman el 5x5 por defecto. "Menor es mejor" indica categorías donde gana el valor más bajo.

**Bateo**

| Categoría | Nombre | Notas |
|---|---|---|
| R ★ | Carreras anotadas | |
| HR ★ | Jonrones | |
| RBI ★ | Carreras impulsadas | |
| SB ★ | Bases robadas | |
| AVG ★ | Promedio de bateo | |
| H | Hits | |
| 2B | Dobles | |
| 3B | Triples | |
| XBH | Extrabases | 2B + 3B + HR |
| TB | Bases totales | |
| BB | Bases por bolas | |
| K | Ponches (bateador) | Menor es mejor |
| NSB | Bases robadas netas | SB − CS |
| OBP | Porcentaje de embasarse | |
| SLG | Slugging | |
| OPS | OBP + SLG | |

**Pitcheo**

| Categoría | Nombre | Notas |
|---|---|---|
| W ★ | Victorias | |
| SV ★ | Salvamentos | |
| K ★ | Ponches | |
| ERA ★ | Efectividad | Menor es mejor |
| WHIP ★ | (BB + H) / IP | Menor es mejor |
| QS | Aperturas de calidad | |
| HLD | Holds | |
| SV+HLD | Salvamentos + holds | |
| NSV | Salvamentos netos | SV − BS |
| IP | Entradas lanzadas | |
| L | Derrotas | Menor es mejor |
| K/9 | Ponches por 9 entradas | |
| K/BB | Ponches por base por bolas | |
| BB | Bases por bolas (lanzador) | Menor es mejor |
| HR | Jonrones permitidos | Menor es mejor |

---

## 7. Resumen por prioridad

| Prioridad | Features |
|---|---|
| Alta | DAT-01, DAT-02, DAT-03, DAT-04, GEN-01, GEN-02, GEN-03, GEN-04, GEN-05, RNK-01, RNK-02, RNK-03, RNK-04, RNK-05, RNK-06, RNK-07, RNK-08, MCK-01, MCK-02, MCK-03, MCK-04, MCK-05, MCK-06, MCK-07, MCK-08 |
| Media | DAT-05, DAT-06, DAT-08, GEN-06, GEN-07, GEN-08, RNK-09, RNK-10, RNK-11, RNK-12, RNK-13, RNK-15, MCK-09, MCK-10, MCK-11, MCK-12, MCK-13, MCK-14 |
| Baja | DAT-07, RNK-14, MCK-15, MCK-16, MCK-17 |

**MVP:** todos los features de prioridad Alta (25) y todos los RNF.

## 8. Fuera del alcance

- Puntuación por puntos, drafts de subasta, ligas keeper y dynasty (ya en `docs/vision.md`).
- Importar ligas o sincronizar con ESPN, Yahoo u otras plataformas.
- Gestión de ligas durante la temporada (lineups, waivers, trades).
- Aplicación móvil nativa.
- Panel de administración.
- Notificaciones por email.

## 9. Pendientes para iteraciones futuras

Revisiones y decisiones que no forman parte del MVP:

1. Volver a revisar la lista de categorías soportadas (sección 6): añadir, quitar o ajustar categorías.
2. Idea: que el script de importación (DAT-01) pueda exportar un CSV con todos los jugadores y sus IDs de MLB, como punto de partida para armar el CSV del ranking base (DAT-02).
