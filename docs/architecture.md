# Arquitectura

> **Estado:** en construcción (Fase 2, iteración 1). Decididos: stack, librerías, hosting, autenticación y despliegue (2026-12-21); diagrama de entidades y relaciones (2026-12-23); orden del ranking y tiers (2026-12-24). En curso: decisiones pendientes del modelo de datos (sección 5.7). Pendientes: ver sección 6.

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
| Dominio y DNS | Cloudflare Registrar | Registro anual a precio de costo; DNS gratuito | ~10–11 USD/año (`.com`) |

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
- El nombre del dominio está pendiente de elegir.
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

> **Estado:** diagrama de entidades y relaciones aprobado (2026-12-23). Es un modelo **lógico**: la forma física de algunas entidades (marcadas con ⚙) se decide en la sección 5.7.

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
    text position PK
    int games
  }
  PLAYER_ELIGIBILITY {
    int player_id PK, FK
    text platform PK "ESPN | Yahoo | CBS | Fantrax"
    text position PK "⚙"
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
    timestamptz created_at
    timestamptz updated_at
  }
  DRAFT {
    uuid id PK
    uuid host_user_id FK "null si el anfitrión borró su cuenta"
    text invite_token UK "enlace de invitación"
    text status "lobby | in_progress | completed | abandoned"
    jsonb config "equipos, roster, puntuación, categorías, tiempo por pick"
    int rounds "calculado del roster"
    timestamptz created_at
    timestamptz started_at
    timestamptz completed_at
  }
  DRAFT_TEAM {
    uuid id PK
    uuid draft_id FK
    int draft_slot "1..N, posición en el orden"
    text kind "open | human | cpu"
    uuid user_id FK "null si es CPU o está libre"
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
| `PLAYER_POSITION_GAMES` | Juegos por posición y temporada, copiados de la API de MLB. Permiten recalcular la elegibilidad cuando cambian las reglas aunque la API no esté disponible, y consultar los datos de origen desde la BD. | DAT-01, DAT-03 |
| `PLAYER_ELIGIBILITY` | Posiciones elegibles de cada jugador en cada plataforma, calculadas a partir de `PLAYER_POSITION_GAMES` con las reglas del archivo JSON. | DAT-03, RNK-01, RNK-06 |
| `BASE_RANKING_ENTRY` | El ranking base: una fila por jugador con su orden. Es una sola lista (~1.000 filas), así que no necesita formato compacto. | DAT-02 |
| `RANKING` | Ranking de un usuario: nombre, plataforma, número de equipos, orden de los jugadores (copia del base al crearlo) y separadores de tier, estos dos últimos como arreglos (sección 5.6). | RNK-01, RNK-02, RNK-04, RNK-05 |
| `DRAFT` | Un mock draft (solo contra CPUs o sala multijugador) y su configuración. | MCK-01, MCK-02, MCK-07 |
| `DRAFT_TEAM` | Cada equipo del draft: su lugar en el orden, quién lo controla (usuario, CPU o libre) y qué ranking eligió su usuario. Ese ranking ordena su lista de disponibles y lo usa el servidor para el autopick, también cuando el usuario está desconectado. | MCK-04, MCK-05, MCK-07, MCK-08 |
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
- Posiciones (C, 1B, 2B, 3B, SS, OF, UTIL, SP, RP, P, etc.) y plataformas (ESPN, Yahoo, CBS, Fantrax).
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
- **Validación en el servidor (RNF-02):** IDs sin repetir y existentes en `PLAYER`; separadores sin repetir, en orden y dentro de la lista. PostgreSQL no admite claves foráneas sobre los elementos de un arreglo, así que lo valida el servidor. Como los jugadores nunca se borran, basta con validar al guardar.
- **Tiers en pantalla (RNK-05):** los separadores son elementos de la lista que se arrastran como un jugador más. Al guardar, el frontend convierte la lista en los dos arreglos, y al cargar, al revés.
- **Ranking base:** sigue con una fila por jugador (`BASE_RANKING_ENTRY`): es una sola lista y así es más fácil validarla al cargar el CSV.
- **Limitación aceptada:** no se puede consultar con SQL en qué posición tiene un jugador cada usuario. Ningún requerimiento del MVP lo necesita.

### 5.7 Decisiones pendientes del modelo

Las entidades marcadas con ⚙ y el estado del draft en curso se deciden en los siguientes pasos:

1. **Elegibilidad por plataforma:** cómo se guardan las posiciones (filas, arreglo o máscara de bits) y qué posiciones distingue cada plataforma.
2. **Estado del draft en curso:** qué vive en memoria del servidor (temporizador, conexiones) y qué se escribe en la BD en cada pick, para soportar reconexión (MCK-08) y reinicios del servidor.

## 6. Pendiente de definir

- Nombre del dominio.
- Estructura del frontend: componentes, manejo de estado, rutas y comunicación con la API.
- Estructura del backend: capas, decisiones pendientes del modelo de datos (sección 5.7), contrato de la API y del protocolo de Socket.IO, y manejo de errores.
