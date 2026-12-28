# Arquitectura

> **Estado:** en construcción (Fase 2, iteración 1). Decididos: stack, librerías, hosting, autenticación y despliegue (2026-12-21); diagrama de entidades y relaciones (2026-12-23); modelo de datos completo: orden del ranking y tiers, elegibilidad por plataforma y estado del draft en curso (2026-12-24); contrato de la API (2026-12-24, sección 6 y `docs/api.md`); estructura del código (2026-12-24, sección 7). Pendientes: ver sección 8.

## 1. Stack tecnológico

| Capa | Elección |
|---|---|
| Lenguaje | TypeScript en frontend y backend (tipos compartidos, por ejemplo el estado del draft) |
| Frontend | React (SPA construida con Vite) |
| Backend | Node.js con Fastify |
| Tiempo real | Socket.IO (salas, reconexión) sobre el mismo servidor Fastify |
| Base de datos | PostgreSQL (administrada por Supabase) |

**Motivo:** los requerimientos más exigentes del MVP son los del draft multijugador (MCK-05, MCK-07, MCK-08): temporizador y autopick controlados por el servidor, picks en menos de 1 s (RNF-01) y reconexión. Un servidor Node persistente con Socket.IO los resuelve de forma directa. Un solo lenguaje en todo el proyecto simplifica el código y las pruebas.

**Alternativas descartadas:**
- Next.js con funciones serverless y tiempo real externo: los temporizadores del servidor no encajan en funciones serverless.
- Supabase como backend completo: la lógica del draft quedaría en funciones SQL o edge functions, más difíciles de probar.
- Python (FastAPI): dos lenguajes y sin equivalente maduro a Socket.IO.
- Elixir (Phoenix LiveView): ecosistema más pequeño.

### Librerías

| Uso | Librería | Motivo | Alternativa descartada |
|---|---|---|---|
| Acceso a la BD y migraciones | Drizzle ORM (con drizzle-kit) | Ligero y cercano a SQL; control fino para guardar los rankings de forma compacta | Prisma (más pesado y con menos control del SQL) |
| Validación | Zod | Un mismo esquema valida la API, los mensajes de Socket.IO y los formularios; se comparte entre front y back (RNF-02) | TypeBox (menos cómodo en formularios) |
| Componentes de UI | shadcn/ui (sobre Radix) + Tailwind CSS | Componentes accesibles que viven en el repo y se adaptan al sistema de diseño | Mantine y MUI (estilo propio difícil de personalizar; MUI además pesado) |
| Arrastrar y soltar | dnd-kit | Soporte de teclado y lector de pantalla (RNK-02, RNF-04) | — |
| Listas largas | TanStack Virtual | Desplazamiento fluido en listas de más de 1.000 jugadores | — |
| Iconos | Lucide | Única librería de iconos; es la que usa shadcn/ui | — |
| Rutas del frontend | React Router | La más usada y documentada | — |
| Datos del servidor en el frontend | TanStack Query | Caché, recarga y guardado con reintentos; resuelve el guardado automático y el conflicto de versión (RNK-04) | — |
| Estado del draft en vivo | Zustand | Tienda pequeña que alimentan los eventos de Socket.IO; cada componente se actualiza solo con lo que usa | — |
| Formularios | React Hook Form | Es lo que usa shadcn/ui; valida con los esquemas Zod del contrato | — |
| Traducciones | react-i18next | Detecta el idioma del navegador, recuerda la elección y cambia sin recargar (GEN-02) | react-intl (más verboso) |

**Textos del backend:** el servidor no traduce nada. Devuelve códigos de error (por ejemplo, `RANKING_LIMIT_REACHED`) y el frontend los muestra en el idioma del usuario (RNF-06).

### Pruebas

| Tipo | Herramienta |
|---|---|
| Unitarias (front y back) | Vitest |
| Componentes React | React Testing Library |
| Integración de la API | `inject` de Fastify contra un PostgreSQL real en Docker dentro del CI |
| Integración de Socket.IO | Varios clientes `socket.io-client` simulando participantes |
| API simulada en el frontend | MSW |
| E2E | Playwright |

## 2. Hosting

| Pieza | Proveedor | Plan | Costo estimado |
|---|---|---|---|
| Servidor (API, Socket.IO) | Fly.io | 1 máquina `shared-cpu-1x`, 512 MB, siempre encendida | ~3.7 USD/mes |
| Base de datos y autenticación | Supabase | Gratuito (500 MB de BD, hasta 50.000 usuarios activos al mes) | 0 USD |
| Respaldos | GitHub Actions + Cloudflare R2 | `pg_dump` diario cifrado, guardado en un bucket privado (gratis hasta 10 GB) | 0 USD |
| Dominio y DNS | Cloudflare Registrar | Registro anual a precio de costo; DNS gratuito | Pago anual (`.app`) |

### Cómo se sirve el frontend

Fastify sirve el frontend compilado (los archivos estáticos que genera Vite) desde la misma máquina de Fly.io. La API (`/api/...`) y Socket.IO quedan en el mismo dominio. Así hay un solo despliegue, no hace falta CORS para el frontend propio y el login y los WebSockets funcionan sin configuración entre dominios. Si en el futuro hace falta una carga más rápida en regiones lejanas, se puede poner un CDN delante sin cambiar la arquitectura.

Se descartó servir el frontend desde un CDN aparte (Cloudflare Pages, Netlify) porque implica dos despliegues y CORS entre dominios.

### Región

Servidor y base de datos en la **costa este de EE. UU.**: región `iad` en Fly.io y `us-east-1` en Supabase. Ambos deben estar en la misma región porque cada consulta viaja entre ellos. Es el punto más equilibrado para el público esperado (EE. UU., Latinoamérica y España).

### Respaldos

- Un workflow programado de GitHub Actions ejecuta `pg_dump` una vez al día, cifra el resultado y lo sube a un bucket **privado** de Cloudflare R2.
- Los respaldos están fuera de Supabase: un problema en Supabase no afecta a los respaldos.
- La clave de cifrado se guarda como secreto de GitHub y además en un lugar seguro del desarrollador (por ejemplo, un gestor de contraseñas). Sin ella no se puede restaurar.
- Se descartó guardarlos como artefactos de GitHub Actions (retención máxima de 90 días y descargables por cualquier usuario de GitHub si el repo es público) y en el Storage de Supabase (mismo proveedor que la BD).
- RNF-07 exige probar la restauración al menos una vez.

### Dominio

- Se compra en Cloudflare Registrar, que también gestiona el DNS. Es la misma cuenta que se usa para R2.
- HTTPS: certificado gratuito emitido por Fly.io para el dominio propio.
- Dominio: **`fbutils.app`** (comprado el 2026-12-28). Los dominios `.app` solo se abren por HTTPS en los navegadores (HSTS precargado).
- La compra y las cuentas las gestiona el desarrollador; no se comparten con Claude.

**Capacidad:** el pico esperado (50 usuarios concurrentes) cabe holgadamente en una sola máquina de 512 MB, así que no se limita la cantidad de usuarios. Si el uso crece, lo primero que se escala es la base de datos (plan de pago de Supabase).

**Riesgos y cómo se cubren:**
- Supabase gratuito pausa el proyecto tras una semana sin actividad. Con usuarios reales no debería ocurrir; el monitoreo del endpoint `/health` (que consulta la BD) lo detecta.
- El plan gratuito de Supabase no ofrece respaldos diarios descargables, así que RNF-07 se cubre con el `pg_dump` propio.
- Límite de 500 MB: los rankings de usuario se guardan de forma compacta, como arreglos (sección 5.6).

Precios consultados en diciembre de 2026 en fuentes que no siempre coinciden. Confirmarlos en las páginas oficiales al contratar.

## 3. Autenticación

- **Servicio:** Supabase Auth (cumple RNF-02: no se implementa desde cero).
- **Proveedores de inicio de sesión:** Google, Discord y Microsoft (cubre cuentas de Outlook, Hotmail y Live). Elegidos en diseño, como indica GEN-01.
- **Sin contraseñas:** solo inicio de sesión social, así que la app no almacena contraseñas (GEN-01).
- **Datos guardados:** identificador del proveedor, email y nombre visible (RNF-03).
- **Verificación en el servidor:** Fastify verifica el token de Supabase en cada petición a la API y en el handshake de Socket.IO. Toda acción (picks, ediciones) se valida en el servidor con el usuario del token; nunca se confía en el cliente (RNF-02).
- **Descartado para el MVP:** el inicio de sesión con enlace mágico por email, porque requiere un servicio de correo. Queda en el backlog como GEN-08.

## 4. Diagrama de despliegue

```mermaid
flowchart LR
  U[Navegador<br/>React SPA] -- HTTPS / WebSocket --> F[Fly.io<br/>Fastify + Socket.IO]
  U -- OAuth --> A[Supabase Auth<br/>Google / Discord / Microsoft]
  F -- verifica token --> A
  F -- SQL --> D[(Supabase<br/>PostgreSQL)]
  G[GitHub Actions] -- pg_dump diario --> D
  G -- respaldo cifrado --> R[(Cloudflare R2<br/>bucket privado)]
  G -- CI/CD --> F
  C[Cloudflare DNS<br/>dominio propio] -.-> F
```

Fly.io (región `iad`) y Supabase (región `us-east-1`) están en la costa este de EE. UU. Fastify sirve también los archivos estáticos del frontend.

## 5. Modelo de datos

> **Estado:** completo. Diagrama de entidades y relaciones aprobado el 2026-12-23; decisiones sobre rankings (5.6), elegibilidad (5.7) y estado del draft (5.8) tomadas el 2026-12-24.

### 5.1 Diagrama de entidades y relaciones

```mermaid
erDiagram
  AUTH_USER ||--|| PROFILE : "tiene"
  PROFILE ||--o{ RANKING : "crea (máx. 3)"
  RANKING }o..|{ PLAYER : "ordena (arreglo player_order)"
  PLAYER ||--o| BASE_RANKING_ENTRY : "aparece en"
  MLB_TEAM |o--o{ PLAYER : "tiene en su roster"
  PLAYER ||--o{ PLAYER_SEASON_STATS : "acumula"
  PLAYER ||--o{ PLAYER_POSITION_GAMES : "juega"
  PLAYER ||--o{ PLAYER_ELIGIBILITY : "es elegible"
  PROFILE |o--o{ DRAFT : "es anfitrión de"
  DRAFT ||--|{ DRAFT_TEAM : "tiene"
  PROFILE |o--o{ DRAFT_TEAM : "ocupa"
  RANKING |o--o{ DRAFT_TEAM : "guía la lista y el autopick de"
  DRAFT ||--o{ DRAFT_PICK : "registra"
  DRAFT_TEAM ||--o{ DRAFT_PICK : "hace"
  PLAYER ||--o{ DRAFT_PICK : "es elegido en"

  AUTH_USER {
    uuid id PK "gestionada por Supabase Auth"
    text email "solo en Supabase, no se copia"
  }
  PROFILE {
    uuid id PK, FK "= AUTH_USER.id"
    text display_name
    text preferred_language "es | en"
    boolean show_round_markers "RNK-08"
    timestamptz created_at
  }
  MLB_TEAM {
    int id PK "ID de MLB"
    text abbreviation
    text name
  }
  PLAYER {
    int id PK "ID de MLB"
    text full_name
    int mlb_team_id FK "null si es agente libre"
    text primary_position "según MLB; las elegibles van en PLAYER_ELIGIBILITY"
    timestamptz updated_at
  }
  PLAYER_SEASON_STATS {
    int player_id PK, FK
    int season PK
    text stat_group PK "hitting | pitching"
    jsonb stats
  }
  PLAYER_POSITION_GAMES {
    int player_id PK, FK
    int season PK
    text position PK "C, 1B, 2B, 3B, SS, LF, CF, RF, DH, P"
    int games
    int games_started
  }
  PLAYER_ELIGIBILITY {
    int player_id PK, FK
    text platform PK "ESPN | Yahoo | CBS | Fantrax"
    text[] positions "sección 5.7"
  }
  BASE_RANKING_ENTRY {
    int rank PK
    int player_id FK, UK
  }
  RANKING {
    uuid id PK
    uuid user_id FK
    text name
    text platform "reglas de elegibilidad"
    int team_count "8 a 16"
    int[] player_order "IDs de MLB en orden (sección 5.6)"
    int[] tier_breaks "posiciones donde empieza cada tier"
    int version "control de versión al guardar el orden (api.md)"
    timestamptz created_at
    timestamptz updated_at
  }
  DRAFT {
    uuid id PK
    uuid host_user_id FK "null si el anfitrión borró su cuenta"
    text invite_token UK "enlace de invitación"
    text status "lobby | in_progress | completed | abandoned"
    jsonb config "plataforma, equipos, CPUs, roster, puntuación, categorías, tiempo por pick, orden"
    int rounds "calculado del roster"
    timestamptz created_at
    timestamptz pick_deadline "vencimiento del pick actual; null sin límite"
    timestamptz last_activity_at "para detectar abandono (sección 5.8)"
    timestamptz created_at
    timestamptz started_at
    timestamptz completed_at
  }
  DRAFT_TEAM {
    uuid id PK
    uuid draft_id FK
    int draft_slot "1..N, posición en el orden; null en el lobby"
    text kind "human | cpu"
    uuid user_id FK "null si es CPU o si el usuario borró su cuenta"
    uuid ranking_id FK "null = ranking base"
  }
  DRAFT_PICK {
    uuid draft_id PK, FK
    int pick_number PK "1..equipos x rondas"
    uuid draft_team_id FK
    int player_id FK
    timestamptz picked_at
  }
```

### 5.2 Entidades

| Entidad | Para qué sirve | Requerimientos |
|---|---|---|
| `AUTH_USER` | Usuario de Supabase Auth (tabla `auth.users`). Guarda email e identificador del proveedor; la app no la modifica. | GEN-01, RNF-03 |
| `PROFILE` | Datos propios de la app por usuario: nombre visible y preferencias (idioma, indicadores de ronda). Se crea en el primer inicio de sesión. Las preferencias se guardan aquí para que se apliquen en todos los dispositivos de la cuenta; sin sesión iniciada, se guardan solo en el navegador. | GEN-01, GEN-02, RNK-08 |
| `MLB_TEAM` | Equipos de MLB, para mostrar y filtrar por equipo. | DAT-01, RNK-03, MCK-04 |
| `PLAYER` | Jugadores importados. La clave es el ID de MLB, así la importación es idempotente con un *upsert*. `primary_position` es la posición principal que asigna MLB (se usa para mostrar y para novatos sin juegos). Los jugadores nunca se borran, porque los referencian rankings y drafts. Qué jugadores se pueden draftear lo decide el ranking base (sección 5.5), así que no hace falta un indicador de "activo". | DAT-01 |
| `PLAYER_SEASON_STATS` | Estadísticas de la temporada anterior, en `jsonb` porque solo se muestran (no se consultan por columna). Se guardan en la BD en vez de consultar la API de MLB en cada visita: la ficha no depende de que la API esté disponible ni de su velocidad, y no se le hacen miles de peticiones. | DAT-01, DAT-04 |
| `PLAYER_POSITION_GAMES` | Juegos y aperturas por posición y temporada, copiados de la API de MLB. Permiten recalcular la elegibilidad cuando cambian las reglas aunque la API no esté disponible, y consultar los datos de origen desde la BD. | DAT-01, DAT-03 |
| `PLAYER_ELIGIBILITY` | Posiciones elegibles de cada jugador en cada plataforma, calculadas a partir de `PLAYER_POSITION_GAMES` con las reglas del archivo JSON (sección 5.7). | DAT-03, RNK-01, RNK-06, MCK-03, MCK-05 |
| `BASE_RANKING_ENTRY` | El ranking base: una fila por jugador con su orden. Es una sola lista (~1.000 filas), así que no necesita formato compacto. | DAT-02 |
| `RANKING` | Ranking de un usuario: nombre, plataforma, número de equipos, orden de los jugadores (copia del base al crearlo) y separadores de tier, estos dos últimos como arreglos (sección 5.6). | RNK-01, RNK-02, RNK-04, RNK-05 |
| `DRAFT` | Un mock draft (solo contra CPUs o sala multijugador) y su configuración. | MCK-01, MCK-02, MCK-07 |
| `DRAFT_TEAM` | Cada equipo del draft: quién lo controla (usuario o CPU), su lugar en el orden (se asigna al iniciar; en el lobby solo existen los equipos de los usuarios unidos, sin lugar) y qué ranking eligió su usuario. Ese ranking ordena su lista de disponibles y lo usa el servidor para el autopick, también cuando el usuario está desconectado. | MCK-04, MCK-05, MCK-07, MCK-08 |
| `DRAFT_PICK` | Cada pick hecho. La ronda se deriva de `pick_number` y del número de equipos. | MCK-02, MCK-06, MCK-08 |

### 5.3 Usuarios: Supabase Auth y `PROFILE`

La base de datos de Supabase es un PostgreSQL con varios esquemas. El esquema `auth` pertenece al servicio de autenticación de Supabase; el esquema `public` es el de la app (todas las tablas de este modelo, salvo `AUTH_USER`).

**Inicio de sesión:**
1. El usuario pulsa "Entrar con Google" (o Discord, o Microsoft). El frontend, con la librería `supabase-js`, lo envía al proveedor.
2. El proveedor confirma su identidad y lo devuelve a Supabase.
3. Supabase busca o crea el usuario en `auth.users` (id, email, fecha del último acceso, nombre y avatar que da el proveedor) y la cuenta del proveedor en `auth.identities`.
4. Supabase entrega al navegador un token firmado (JWT) que incluye el `id` del usuario, y un token para renovarlo.
5. El navegador envía ese token en cada petición a la API y al conectarse a Socket.IO. Fastify verifica la firma y toma el `id` del usuario sin consultar `auth.users`.

**Por qué una tabla `PROFILE` aparte:** `auth.users` es de Supabase: la crea, la modifica en sus actualizaciones y recomienda no añadirle columnas. Los datos propios de la app (nombre visible y preferencias) van en `PROFILE`, dentro de `public`, donde las migraciones de Drizzle tienen control total.

**Cómo se relacionan:** uno a uno, con el mismo identificador. `PROFILE.id` es a la vez clave primaria y clave foránea hacia `auth.users.id`, con borrado en cascada. El servidor crea el `PROFILE` en la primera petición autenticada de cada usuario, copiando el nombre visible del token.

**Datos personales (RNF-03):** el email y el identificador del proveedor solo están en `auth.users`; la app no los copia. En `PROFILE` solo está el nombre visible.

**Borrar la cuenta:** el servidor pide a Supabase que borre el usuario de `auth.users` (con la clave de servicio, guardada como variable de entorno). La cascada borra el `PROFILE` y lo que cuelga de él (sección 5.5).

### 5.4 Lo que no son tablas

Estos catálogos son fijos y cambian solo con una versión nueva de la app, así que se definen como constantes TypeScript compartidas entre front y back (con sus esquemas Zod), no en la BD:

- Categorías soportadas (`docs/requirements.md`, sección 6).
- Posiciones, huecos del roster (C, 1B, 2B, 3B, SS, LF, CF, RF, OF, MI, CI, UTIL, SP, RP, P, banca) con las posiciones que acepta cada hueco, y plataformas (ESPN, Yahoo, CBS, Fantrax).
- Configuraciones predefinidas de liga (MCK-01).
- Reglas de elegibilidad por plataforma (DAT-03): un solo archivo JSON con las reglas de las cuatro plataformas, que lee el script de importación y valida con Zod. Se cambian con un pull request sobre ese archivo, sin tocar el código de la aplicación.

**Nombres:** en la BD, tablas y columnas en `snake_case` (convención de PostgreSQL); en TypeScript, Drizzle las expone en `camelCase` (por ejemplo, `preferred_language` → `preferredLanguage`).

`DRAFT.config` es `jsonb` por la misma razón: se lee y se escribe completo, nunca se filtra por sus campos, y se valida con Zod al crear el draft.

### 5.5 Reglas de integridad y borrado

- **Unicidad:** un jugador aparece una sola vez por ranking, una sola vez en el ranking base y una sola vez por draft (`DRAFT_PICK`: único por `draft_id` + `player_id`). Un usuario ocupa como máximo un equipo por draft (único por `draft_id` + `user_id`).
- **Máximo 3 rankings por usuario (RNK-04):** lo valida el servidor dentro de una transacción al crear; la BD no tiene una restricción nativa para eso.
- **Borrar un ranking:** su orden y sus tiers se borran con él, porque están en la misma fila. Los equipos de draft que lo usaban pasan a usar el ranking base (`ranking_id` a `null`).
- **Eliminar la cuenta (GEN-04), decidido el 2026-12-23:**
  - Se borra el usuario de Supabase Auth; en cascada se borran su `PROFILE` y sus rankings.
  - En los drafts donde participó, su equipo queda sin dueño (`user_id` a `null`), y si era anfitrión, `host_user_id` queda en `null`. Así no se borra el draft que también es de los demás participantes.
  - Los drafts sin ningún participante humano restante se borran.
  - Descartado: borrar en cascada los drafts que creó, porque los demás participantes perderían drafts que también son suyos.
- **Actualizar el ranking base (DAT-02):** reemplaza `BASE_RANKING_ENTRY` en una transacción; no toca los rankings de usuario.
- **Jugadores que se pueden draftear:** solo los del ranking base vigente. Un jugador que se retira o deja MLB se quita del CSV del ranking base (DAT-02) y deja de aparecer en drafts nuevos, aunque siga en rankings de usuario creados antes.
- **Jugadores que no están en el ranking elegido** (por ejemplo, añadidos al ranking base después de crearlo): en el draft room y en el autopick aparecen al final de la lista, en el orden del ranking base (aclaración de MCK-04 y MCK-05).

### 5.6 Orden del ranking y tiers (decidido el 2026-12-24)

**Decisión:** el orden y los tiers de cada ranking de usuario se guardan como dos arreglos en la fila de `RANKING`:

- `player_order int[]`: los IDs de MLB de los jugadores, en orden. La posición en el arreglo es el número de ranking.
- `tier_breaks int[]`: las posiciones, en orden ascendente, donde empieza un tier nuevo. Por ejemplo, `[13, 31]` significa un separador antes del jugador 13 y otro antes del 31.

**Motivo:** el límite de 500 MB del plan gratuito de Supabase. Estimación con rankings de ~1.000 jugadores (las cifras dependen del tamaño real del ranking base y de la compresión de PostgreSQL):

| Opción | Tamaño por ranking | Rankings en ~500 MB | Al mover un jugador |
|---|---|---|---|
| Arreglos en `RANKING` (elegida) | ~4 KB | ~120.000 (≈ 40.000 usuarios) | Se reescribe un valor de ~4 KB |
| Una fila por jugador | ~85 KB (filas e índice) | ~6.000 (≈ 2.000 usuarios) | Se reescriben hasta 1.000 filas |

**Descartado:** guardar solo las diferencias con el ranking base: ocupa menos, pero se complica cuando cambia el ranking base (DAT-02).

**Cómo se usa:**
- **Guardado automático (RNK-04):** el frontend envía el orden completo poco después de cada cambio, no un pedido por cada movimiento.
- **Edición desde dos dispositivos:** cada guardado envía la `version` que tenía el cliente. Si otro guardado ocurrió antes, el servidor lo rechaza con `RANKING_CONFLICT` y el frontend recarga el ranking y avisa, en vez de pisar los cambios sin aviso (detalle en `docs/api.md`).
- **Validación en el servidor (RNF-02):** el orden enviado tiene exactamente los mismos jugadores que el guardado, sin repetir (solo cambia el orden); separadores sin repetir, en orden y dentro de la lista. PostgreSQL no admite claves foráneas sobre los elementos de un arreglo, así que lo valida el servidor. Los IDs se validan contra `PLAYER` solo al crear el ranking (copia del base); como los jugadores nunca se borran, siguen siendo válidos.
- **Tiers en pantalla (RNK-05):** los separadores son elementos de la lista que se arrastran como un jugador más. Al guardar, el frontend convierte la lista en los dos arreglos, y al cargar, al revés.
- **Ranking base:** sigue con una fila por jugador (`BASE_RANKING_ENTRY`): es una sola lista y así es más fácil validarla al cargar el CSV.
- **Limitación aceptada:** no se puede consultar con SQL en qué posición tiene un jugador cada usuario. Ningún requerimiento del MVP lo necesita.

### 5.7 Elegibilidad por plataforma (decidido el 2026-12-24)

**Datos de origen (`PLAYER_POSITION_GAMES`):** juegos (`games`) y aperturas (`games_started`) por posición y temporada, con las posiciones tal como las da MLB: C, 1B, 2B, 3B, SS, LF, CF, RF, DH y P. Las aperturas hacen falta porque Yahoo cuenta aperturas en la posición y porque todas las plataformas separan abridores de relevistas: SP según `games_started` y RP según `games − games_started`. El total de juegos de la temporada (para reglas en porcentaje, como el 25 % de ESPN) sale de `PLAYER_SEASON_STATS`.

**Resultado (`PLAYER_ELIGIBILITY`):** una fila por jugador y plataforma, con las posiciones elegibles en un arreglo (`positions text[]`, por ejemplo `{2B,SS,OF}`). Es lo que necesita la app: al cargar un ranking o un draft se piden las posiciones de cada jugador en una plataforma, y los filtros se aplican en el navegador. El tamaño no importa aquí: son datos compartidos (~6.000 filas), no copias por usuario.

**Posiciones que se calculan:** C, 1B, 2B, 3B, SS, LF, CF, RF, OF, DH, SP y RP.
- OF se calcula con su propia regla (ESPN, por ejemplo, suma los juegos en LF, CF y RF); LF, CF y RF se calculan por separado para las ligas que usan esos huecos.
- Los huecos combinados del roster (MI, CI, UTIL, P, banca) no se guardan: se resuelven en código con la configuración de la liga.
- Un jugador sin juegos suficientes en ninguna posición (por ejemplo, un novato) es elegible en su posición principal (`PLAYER.primary_position`).

**Reglas:** en el archivo JSON (sección 5.4), por plataforma: umbrales de juegos o aperturas, porcentaje, temporadas consideradas y regla de OF. Las cifras se confirman con las fuentes oficiales al implementar DAT-03; las consultadas en diciembre de 2026 no siempre coinciden.

**Jugadores de dos posiciones (como Ohtani):** en el MVP son un solo jugador en todas las plataformas, elegible como bateador y como lanzador (como en ESPN). Separarlos en dos entradas en las plataformas que lo hacen (como Yahoo) queda en el backlog como RNK-15. Cuando se implemente, la entrada del lanzador se podrá guardar en el mismo `player_order` con el ID en negativo, sin cambiar la forma de guardar los rankings.

**Fuera del MVP:** los juegos de ligas menores para novatos (los usa ESPN) quedan en el backlog como DAT-08; la separación de jugadores de dos posiciones, como RNK-15.

**Plataforma del draft:** la elegibilidad depende de la plataforma, y el draft la necesita para que las CPUs y el autopick sepan dónde cabe cada jugador (MCK-03, MCK-05). Por eso la plataforma es parte obligatoria de `DRAFT.config` (aclaración de MCK-01). En un draft multijugador rige la plataforma del draft para todos; de los rankings de los participantes solo se usa el orden.

### 5.8 Estado del draft en curso (decidido el 2026-12-24)

**Problema:** el servidor es una sola máquina que se reinicia en cada despliegue (y a veces por mantenimiento de Fly.io). Un estado solo en memoria se perdería; un estado solo en la BD no puede llevar temporizadores, que corren dentro de un proceso.

**Decisión:** la BD guarda lo que no se puede perder; la memoria, lo que se puede reconstruir.

| En la BD (sobrevive a reinicios) | En memoria del servidor (se reconstruye) |
|---|---|
| `DRAFT`: estado, configuración, `pick_deadline` (hora en que vence el pick actual) y `last_activity_at` | El temporizador del pick actual |
| `DRAFT_TEAM`: quién ocupa cada equipo, desde el lobby | Qué participantes están conectados |
| `DRAFT_PICK`: cada pick, guardado antes de avisar a los demás | Una copia del draft cargada desde la BD: picks, jugadores disponibles, rankings y elegibilidad para el autopick |

**Cómo funciona:**
- **Pick actual:** no se guarda; es la cantidad de picks hechos más uno.
- **Flujo de un pick:** el servidor valida el turno (RNF-02), guarda el pick en la BD, actualiza `pick_deadline` y `last_activity_at` en la misma transacción y luego lo envía a todos por Socket.IO. Guardar en la misma región tarda milisegundos, dentro de lo que pide RNF-01.
- **Sin carreras:** las acciones de cada draft se procesan una por una (una cola por draft), así que un pick manual y el autopick del temporizador no chocan. La clave primaria de `DRAFT_PICK` (`draft_id` + `pick_number`) impide además guardar dos veces el mismo pick.
- **CPUs y autopick:** los hace siempre el servidor, con el mismo flujo que un pick manual.
- **Reinicio del servidor:** al arrancar, carga los drafts `in_progress` y reanuda sus temporizadores. El pick que estaba en curso vuelve a empezar con el tiempo completo, porque durante la caída nadie podía elegir. Los navegadores se reconectan solos y reciben el estado completo, igual que en una reconexión normal (MCK-08).
- **Turno de un participante desconectado (MCK-08):** se esperan 10 segundos de gracia y luego se hace autopick. Si vuelve a tiempo, elige él; si no, los demás no esperan el temporizador completo cada ronda.
- **Drafts abandonados:** un draft en `lobby` o `in_progress` sin actividad durante 7 días pasa a `abandoned` y se libera de la memoria. Mientras tanto, un draft solo contra CPUs y sin límite de tiempo queda esperando al usuario.
- Los 10 segundos y los 7 días son constantes del código, fáciles de ajustar.

**Descartado:**
- Redis u otro almacén externo: con una sola máquina no aporta nada y es un servicio más que pagar y mantener.
- Leer todo de la BD en cada acción: más lento y no resuelve los temporizadores.
- Respetar el vencimiento original tras un reinicio: castiga al usuario por una caída que no es suya.

**Limitación aceptada:** cada draft vive en un solo proceso. Si algún día hace falta más de una máquina, habrá que añadir un adaptador de Socket.IO (por ejemplo, con Redis) y repartir los drafts entre máquinas. Con el pico esperado de 50 usuarios no hace falta.

## 6. Contrato de la API y de Socket.IO

Está en `docs/api.md` (aprobado el 2026-12-24): convenciones, códigos de error, límites de peticiones, endpoints REST y eventos de Socket.IO. Decisiones principales:

- **REST** para pedir y guardar datos; **Socket.IO** para todo lo que ocurre dentro de una sala de draft.
- Errores como códigos (`{ error: { code } }`) que el frontend traduce (RNF-06).
- Los recursos de otro usuario responden `404`, para no revelar que existen.
- Guardado del ranking con control de versión (`RANKING_CONFLICT`).
- Exportar a CSV (RNK-07) se hace en el navegador, sin endpoint.
- El draft solo contra CPUs usa el mismo flujo que una sala (lobby y `draft:start`).
- Tras una reconexión, el cliente pide el estado completo del draft en vez de recibir los eventos perdidos.

## 7. Estructura del código

Decidida el 2026-12-24.

### 7.1 Repositorio

Un monorepo con **npm workspaces** (un solo `npm install` para todo). Se descartó pnpm: es más rápido, pero es una herramienta más que instalar y aprender.

```
/
  package.json            (workspaces)
  apps/
    web/                  React + Vite (frontend)
    server/               Fastify + Socket.IO (backend y scripts de datos)
  packages/
    shared/               código que usan los dos
  config/
    eligibility-rules.json
  e2e/                    pruebas Playwright
  docs/
  .github/workflows/
  Dockerfile, fly.toml
```

**`packages/shared`:** esquemas Zod del contrato (`docs/api.md`), constantes (posiciones, huecos del roster, categorías, configuraciones predefinidas) y la lógica pura que necesitan los dos lados: orden snake, comprobación de si un jugador cabe en el roster y orden de la lista de disponibles. Al escribirse una sola vez, navegador y servidor no pueden dar resultados distintos.

### 7.2 Backend (`apps/server/src`)

```
app.ts            arma la instancia de Fastify (las pruebas la usan con inject, sin abrir un puerto)
server.ts         la pone a escuchar
config/           variables de entorno, validadas con Zod al arrancar
db/               esquema de Drizzle, migraciones y conexión
plugins/          autenticación, límites de peticiones, manejo de errores, archivos estáticos
modules/
  players/        routes.ts → service.ts → repository.ts
  me/
  rankings/
  drafts/
draft-engine/     salas en memoria, cola de acciones, temporizadores y eventos de Socket.IO
  cpu.ts          lógica de las CPUs (MCK-03), solo en el servidor
scripts/          importar jugadores (DAT-01), calcular elegibilidad (DAT-03), cargar ranking base (DAT-02)
```

- **Capas por módulo:** `routes` recibe la petición y la valida con Zod; `service` tiene la lógica y los permisos; `repository` es el único que habla con la BD. La lógica se prueba sin HTTP y las consultas quedan en un solo lugar.
- **Errores:** los servicios lanzan un `AppError` con su código (por ejemplo, `RANKING_LIMIT_REACHED`). Un único manejador lo convierte en `{ error: { code } }`; los errores de Zod pasan a `VALIDATION_FAILED` y cualquier otro a `INTERNAL_ERROR`, con el detalle solo en el log. En Socket.IO, cada evento hace lo mismo y responde por su confirmación.
- **Logs:** el logger de Fastify (pino). Se registra el id del usuario, nunca su email (RNF-03).

### 7.3 Frontend (`apps/web/src`)

```
app/              rutas y proveedores (sesión, idioma, consultas)
features/
  auth/  rankings/  draft/  players/  account/  legal/
                  cada una con sus componentes, hooks y llamadas a la API
components/ui/    componentes de shadcn/ui
lib/              cliente de la API (añade el token), cliente de Socket.IO, Supabase (solo login)
i18n/             es.json, en.json
```

| Ruta | Pantalla |
|---|---|
| `/` | Inicio |
| `/rankings` | Mis rankings |
| `/rankings/base` | Ranking base, visible sin sesión |
| `/rankings/:id` | Editor de ranking |
| `/drafts/new` | Configurar un draft |
| `/drafts/:id` | Sala: lobby, draft en curso y resultado |
| `/join/:token` | Enlace de invitación |
| `/account` | Cuenta, preferencias y eliminar cuenta |
| `/legal/...` | Créditos, privacidad y términos |
| `/auth/callback` | Regreso del inicio de sesión con el proveedor |

**Manejo de estado:**
- **Datos del servidor** (jugadores, rankings, perfil): TanStack Query. Se encarga de la caché, la recarga y el guardado automático con su conflicto de versión.
- **Draft en vivo:** una tienda de Zustand que alimentan los eventos de Socket.IO. Cada componente se vuelve a dibujar solo con lo que usa, importante con listas de 1.000 jugadores.
- **Formularios:** React Hook Form con los esquemas Zod del contrato.

### 7.4 Seguridad: la API automática de Supabase

Supabase publica una API sobre todas las tablas del esquema `public`, accesible con la clave pública del proyecto (que va dentro del frontend). Para que nadie lea ni escriba saltándose nuestro servidor:

- La **Data API queda desactivada** en el proyecto de Supabase, junto con la exposición automática de tablas nuevas. No la usamos, y el inicio de sesión no depende de ella.
- Como segunda capa, por si alguien la activa, todas nuestras tablas tienen **Row Level Security activado y sin ninguna política**, así esa API no puede leer ni escribir nada.
- El servidor se conecta directo a PostgreSQL con su propio usuario, al que no le afecta.
- El frontend usa Supabase solo para iniciar sesión.
- Se aplica en una migración y hay una prueba de integración que lo verifica.

## 8. Pendiente de definir

- Nada por ahora.
