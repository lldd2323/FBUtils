# Visión del proyecto

## Propósito

FBUtils es una aplicación web que reúne herramientas para preparar drafts de fantasy baseball. Su objetivo es ayudar a los jugadores a llegar al draft real con una estrategia clara y práctica previa.

## Problema que resuelve

- **Disponibilidad:** las plataformas grandes (ESPN, Yahoo, etc.) suelen habilitar sus mock drafts recién a inicios o mediados de febrero, cerca del inicio del spring training. Antes de esa fecha no hay dónde practicar. FBUtils busca estar disponible todo el año, incluidas las semanas previas a esa apertura.
- **Capacidad de respuesta:** al ser un proyecto pequeño y enfocado en la comunidad, el feedback de los usuarios puede convertirse en cambios rápidamente, en lugar de depender de los ciclos de producto de grandes corporaciones.

Es una aplicación pensada para la comunidad realmente dedicada al fantasy baseball.

## Alcance general

La aplicación se concibe como una suite de utilidades independientes. Por ahora se contemplan dos herramientas:

1. **Creador de rankings de jugadores:** permite elaborar rankings personalizados de jugadores.
2. **Mock drafts:** permite practicar drafts simulados contra jugadores controlados por CPU, contra otros usuarios reales, o contra una combinación de ambos.

## Público objetivo

- Accesible para usuarios principiantes, intermedios y avanzados, **priorizando a los usuarios intermedios y avanzados**.
- **Idiomas:** español e inglés.
- **Dispositivos:** web de escritorio como prioridad; móvil como soporte secundario (debe ser usable, pero el diseño se optimiza para escritorio).

## Formatos de liga soportados (por ahora)

| Aspecto | Soportado por ahora | Contemplado a futuro |
|---|---|---|
| Puntuación | H2H por categorías y Roto | H2H por puntos y otros |
| Tipo de draft | Snake | Subasta (auction) |
| Tamaño de liga | Configurable, de 8 a 16 equipos | — |
| Posiciones del roster | Configurables | — |
| Tipo de liga | Redraft | Keeper y dynasty |

## Fuera del alcance

Exclusiones actuales (pueden entrar en iteraciones futuras):

- Puntuación por puntos, drafts de subasta y ligas keeper o dynasty (ver tabla anterior).
- Importar ligas o sincronizar con ESPN, Yahoo u otras plataformas.
- Gestión de ligas durante la temporada (lineups, waivers, trades).
- Aplicación móvil nativa.
- Panel de administración.
- Notificaciones por email.

La lista vigente se mantiene en `docs/requirements.md` (sección "Fuera del alcance").

## Fuentes de datos de jugadores

| Dato | Fuente | Notas |
|---|---|---|
| Lista de jugadores, equipos y estadísticas | MLB Stats API (statsapi.mlb.com) | Se importa con un script propio ejecutado periódicamente y se guarda en la base de datos de la app. Los usuarios no consultan la API de MLB directamente. Uso no comercial. |
| Cruce de IDs entre fuentes (a futuro) | Chadwick Register | Solo se necesitará al cruzar datos de otras fuentes (proyecciones, importación de CSV de usuarios). Licencia Open Data Commons Attribution: cuando se use, requiere atribución visible en el sitio. |
| Ranking base (sustituto del ADP) | Ranking propio elaborado por el desarrollador | Sirve como orden de partida para los rankings de usuario y como referencia para las CPUs. Se mantiene en un CSV que identifica a los jugadores por su ID de MLB y se carga o actualiza con un script interno (sin pantalla de administración por ahora). |
| Proyecciones | Pendiente | No se republican proyecciones de terceros sin permiso. |

**Elegibilidad por posición:** cada plataforma aplica reglas distintas. El usuario elige, al crear su ranking, qué reglas de elegibilidad aplicar (ESPN, Yahoo, CBS o Fantrax). La elegibilidad se calcula a partir de las estadísticas de la MLB Stats API.

## Contexto

- Aplicación web pública y sin fines de lucro, con usuarios reales de todo el mundo.
- Carga esperada: picos de hasta 50 usuarios concurrentes.
- Se despliega con dominio propio.
- **Fecha de lanzamiento:** sin fecha fija (proyecto personal). Se publica cuando el MVP definido en `docs/requirements.md` esté completo.

## Stack elegido

TypeScript, con React (Vite) en el frontend, Fastify y Socket.IO en el backend, y PostgreSQL. Hosting en Fly.io (servidor) y Supabase (base de datos y autenticación). Detalle y motivos en `docs/architecture.md`.

## Por definir

- Fuente de proyecciones (y si se incluirán).
