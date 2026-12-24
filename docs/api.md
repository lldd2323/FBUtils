# Contrato de la API y de Socket.IO

> **Estado:** aprobado el 2026-12-24 (Fase 2, iteración 1). Los esquemas Zod del código compartido entre front y back son el contrato ejecutable; este documento los describe. Si difieren, se corrige el que esté mal y se actualiza el otro en el mismo pull request.

Modelo de datos y decisiones de fondo: `docs/architecture.md`, sección 5.

## 1. Convenciones

### Canales

- **REST** (`/api/...`): pedir y guardar datos (jugadores, rankings, perfil, crear drafts, ver resultados).
- **Socket.IO**: todo lo que ocurre dentro de una sala de draft (lobby, picks, conexiones), porque cada cambio debe llegar a todos al instante (RNF-01).

### Formato

- JSON con nombres en `camelCase`. Fechas en ISO 8601 UTC (`"2026-12-24T15:30:00.000Z"`).
- Ids: `uuid` para rankings, drafts, equipos de draft y usuarios; entero (ID de MLB) para jugadores y equipos de MLB.
- Sin versión en la URL (`/api`, no `/api/v1`): frontend y backend se despliegan juntos.
- Los tipos de este documento usan notación TypeScript. `?` indica un campo opcional.

### Autenticación

- Encabezado `Authorization: Bearer <access token de Supabase>` en cada petición que lo requiera (marcadas con 🔒).
- El servidor verifica la firma del token y toma el id del usuario de él; nunca de la URL ni del cuerpo (RNF-02).
- Socket.IO: el token va en el handshake (sección 4.1).

### Errores

Toda respuesta de error tiene la forma:

```ts
{ error: { code: string; details?: unknown } }
```

El frontend muestra el texto según `code`, en el idioma del usuario (RNF-06). `details` solo se usa en `VALIDATION_FAILED` (los problemas que reporta Zod, con la ruta del campo) y en `RANKING_CONFLICT`.

| Código | HTTP | Cuándo |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Falta el token, es inválido o caducó |
| `NOT_FOUND` | 404 | El recurso no existe **o pertenece a otro usuario** (no se revela cuál de los dos) |
| `VALIDATION_FAILED` | 400 | El cuerpo o los parámetros no cumplen el esquema |
| `INVALID_RANKING_ORDER` | 422 | El orden enviado no tiene exactamente los mismos jugadores que el ranking, o los tiers están fuera de rango |
| `RANKING_LIMIT_REACHED` | 409 | El usuario ya tiene 3 rankings (RNK-04) |
| `RANKING_CONFLICT` | 409 | El ranking se guardó desde otro lugar después de la versión que tenía el cliente |
| `RATE_LIMITED` | 429 | Se superó el límite de peticiones |
| `INTERNAL_ERROR` | 500 | Error inesperado (el detalle va al log, nunca al cliente) |

Los códigos propios de Socket.IO están en la sección 4.5.

### Límite de peticiones (RNF-02)

Valores iniciales, configurables por variable de entorno:

| Qué | Límite |
|---|---|
| Toda la API, por IP | 300 peticiones por minuto |
| `POST /api/rankings` y `POST /api/drafts`, por usuario | 10 por minuto |
| `DELETE /api/me`, por usuario | 3 por hora |
| `draft:join`, por usuario | 30 por minuto |

### Caché

Jugadores, equipos y ranking base solo cambian cuando se ejecutan los scripts de importación. Esas respuestas llevan `ETag` y `Cache-Control: no-cache`: el navegador guarda la copia y pregunta si cambió; si no cambió, el servidor responde `304` sin cuerpo.

## 2. Tipos compartidos

```ts
type Platform = "ESPN" | "Yahoo" | "CBS" | "Fantrax";

// Posiciones elegibles que se calculan (architecture.md, sección 5.7)
type Position = "C" | "1B" | "2B" | "3B" | "SS" | "LF" | "CF" | "RF" | "OF" | "DH" | "SP" | "RP";

// Huecos del roster; los combinados se resuelven en código
type RosterSlot = Position | "MI" | "CI" | "UTIL" | "P" | "BN";

type Language = "es" | "en";

interface Player {
  id: number;               // ID de MLB
  name: string;
  teamId: number | null;    // null si es agente libre
  primaryPosition: string;  // según MLB
  positions: Position[];    // elegibles en la plataforma pedida
}

interface MlbTeam { id: number; abbreviation: string; name: string; }

interface Profile {
  id: string;
  displayName: string;
  preferredLanguage: Language;
  showRoundMarkers: boolean;
}

interface RankingSummary {
  id: string;
  name: string;             // 1 a 50 caracteres
  platform: Platform;
  teamCount: number;        // 8 a 16
  updatedAt: string;
}

interface Ranking extends RankingSummary {
  playerOrder: number[];    // IDs de MLB en orden; la posición 1 es el índice 0
  tierBreaks: number[];     // posiciones (desde 1) donde empieza un tier nuevo, ascendentes, entre 2 y playerOrder.length
  version: number;          // cambia solo al guardar el orden o los tiers
  createdAt: string;
}

interface DraftConfig {
  platform: Platform;
  teamCount: number;                       // 8 a 16
  roster: { slot: RosterSlot; count: number }[];  // las rondas = suma de count
  scoring: "h2h_categories" | "roto";
  categories: { hitting: string[]; pitching: string[] };  // de la lista soportada (requirements.md, sección 6)
  pickSeconds: number | null;              // null = sin límite; solo si cpuCount = teamCount − 1 (sin otros humanos, MCK-05)
  draftOrder: "random" | number;           // posición del creador (1..teamCount) o aleatoria (sección 3.5)
  cpuCount: number;                        // equipos de CPU, de 0 a teamCount − 1; teamCount − 1 = draft solo contra CPUs
}

type DraftStatus = "lobby" | "in_progress" | "completed" | "abandoned";

interface DraftTeam {
  id: string;
  slot: number | null;              // 1..teamCount, lugar en el orden; null en el lobby (se asigna al iniciar)
  kind: "human" | "cpu";            // en el lobby solo hay equipos humanos; los de CPU se crean al iniciar
  displayName: string | null;       // nombre visible del usuario; null en CPU, libre o cuenta borrada
  connected: boolean;               // solo tiene sentido en "human"
}

interface DraftPick {
  pickNumber: number;   // 1..teamCount × rondas
  teamId: string;
  playerId: number;
}

interface CurrentPick {
  pickNumber: number;
  teamId: string;
  deadline: string | null;  // hora absoluta de vencimiento; null sin límite
}

interface DraftSnapshot {
  id: string;
  status: DraftStatus;
  config: DraftConfig;
  rounds: number;
  inviteToken: string;
  isHost: boolean;            // relativo a quien pide
  myTeamId: string | null;    // relativo a quien pide
  myRankingId: string | null; // ranking que eligió quien pide; null = ranking base
  teams: DraftTeam[];
  picks: DraftPick[];
  currentPick: CurrentPick | null;  // null si no está en curso
  serverTime: string;         // para corregir la diferencia de reloj del navegador
}
```

## 3. Endpoints REST

### 3.1 Salud

**`GET /health`** (fuera de `/api`, sin autenticación). Consulta la BD.
- `200 { status: "ok" }` o `503 { status: "unavailable" }`.

### 3.2 Datos de jugadores (públicos)

**`GET /api/players?platform=ESPN`** — RNK-01, RNK-03, MCK-04
- `platform` obligatorio.
- `200 { platform: Platform; players: Player[] }`. Incluye todos los jugadores importados (~1.500).

**`GET /api/players/:id?platform=ESPN`** — DAT-04
- `200`:
  ```ts
  {
    id: number; name: string; team: MlbTeam | null;
    primaryPosition: string; positions: Position[];
    season: number;                                   // temporada de las estadísticas
    stats: { hitting?: Record<string, number>; pitching?: Record<string, number> };
  }
  ```
- `404 NOT_FOUND`.

**`GET /api/teams`** — RNK-03, MCK-04
- `200 { teams: MlbTeam[] }`.

**`GET /api/base-ranking`** — RNK-01
- `200 { playerIds: number[]; updatedAt: string }`.

### 3.3 Perfil 🔒

**`GET /api/me`** — GEN-01
- Si el perfil no existe (primer inicio de sesión), se crea con el nombre visible del token.
- `200 Profile`.

**`PATCH /api/me`** — GEN-02, RNK-08
- Cuerpo: `{ preferredLanguage?: Language; showRoundMarkers?: boolean }`.
- `200 Profile`.

**`DELETE /api/me`** — GEN-04
- Cuerpo: `{ confirm: true }` (evita borrados por una llamada accidental).
- Borra el usuario en Supabase Auth; la cascada hace el resto (architecture.md, sección 5.5).
- `204`.

### 3.4 Rankings 🔒

Un usuario solo ve y cambia sus propios rankings; los demás responden `404 NOT_FOUND`.

**`GET /api/rankings`** — RNK-04
- `200 { rankings: RankingSummary[] }`.

**`POST /api/rankings`** — RNK-01, RNK-04
- Cuerpo: `{ name: string; platform: Platform; teamCount?: number }` (`teamCount` por defecto 12).
- Crea una copia del ranking base vigente, sin tiers.
- `201 Ranking`. `409 RANKING_LIMIT_REACHED` si ya tiene 3 (se comprueba en una transacción).

**`GET /api/rankings/:id`** — RNK-01 a RNK-06
- `200 Ranking`.

**`PATCH /api/rankings/:id`** — RNK-01, RNK-04
- Cuerpo: `{ name?: string; platform?: Platform; teamCount?: number }`. No cambia el orden ni `version`.
- `200 RankingSummary`.

**`PUT /api/rankings/:id/order`** — RNK-02, RNK-04, RNK-05
- Guardado automático; el frontend lo llama poco después de cada cambio, no por cada movimiento.
- Cuerpo: `{ playerOrder: number[]; tierBreaks: number[]; version: number }`, donde `version` es la que el cliente cargó o recibió en el último guardado.
- Validaciones:
  - `playerOrder` tiene exactamente los mismos jugadores que el ranking guardado, sin repetir (solo cambia el orden). Así no hace falta comprobar que cada ID exista.
  - `tierBreaks` ascendente, sin repetir, con valores entre 2 y `playerOrder.length`.
- Si la versión coincide: guarda, incrementa `version` y responde `200 { version: number; updatedAt: string }`.
- Si no coincide: `409 RANKING_CONFLICT` con `details: { currentVersion: number }`. El frontend recarga el ranking y avisa al usuario de que se modificó desde otro lugar.
- `422 INVALID_RANKING_ORDER` si falla alguna validación.

**`DELETE /api/rankings/:id`** — RNK-04
- `204`. Los equipos de draft que lo usaban pasan al ranking base.

**Exportar a CSV (RNK-07):** no tiene endpoint. El navegador genera el archivo con los datos que ya tiene.

### 3.5 Drafts 🔒

**`POST /api/drafts`** — MCK-01, MCK-02, MCK-07
- Cuerpo: `{ config: DraftConfig; rankingId?: string | null }`.
  - `config.cpuCount = teamCount − 1`: draft solo contra CPUs; nadie más puede unirse.
  - `config.cpuCount` menor: sala multijugador; quedan `teamCount − cpuCount − 1` lugares para invitados.
  - `rankingId`: ranking del creador para su lista y su autopick; `null` u omitido = ranking base.
- El creador queda como participante del lobby, igual que los invitados que se unan después.
- Valida que las categorías estén en la lista soportada, que el roster tenga al menos un hueco y que `pickSeconds` solo sea `null` si `cpuCount = teamCount − 1`.
- `201 { id: string; inviteToken: string }`. El frontend arma el enlace de invitación con el token.
- Los dos casos empiezan en `lobby` y se inician con `draft:start` (mismo flujo en código y pruebas).

**Orden del draft (aclaración de MCK-01 y MCK-07):** el lobby es una lista de participantes, sin posiciones. Las posiciones se asignan al iniciar:
- Si `draftOrder` es un número, el creador conserva esa posición y los demás equipos (humanos y CPU) se sortean entre las restantes.
- Si `draftOrder` es `"random"`, se sortean todas las posiciones, la del creador incluida.

Así nadie gana nada por entrar antes a la sala.

**`GET /api/drafts/:id`** — MCK-06
- Solo para el anfitrión y los participantes; los demás reciben `404 NOT_FOUND`.
- `200 DraftSnapshot`. Sirve para ver el resultado de un draft terminado sin abrir Socket.IO.

## 4. Socket.IO

### 4.1 Conexión

- El cliente se conecta con `io({ auth: (cb) => cb({ token }) })`. Al usar una función, cada reconexión envía el token vigente (Supabase lo renueva cada hora).
- El servidor verifica el token en el handshake. Si es inválido, rechaza la conexión con `connect_error` y el mensaje `UNAUTHENTICATED`.
- Cada draft es una sala (`draft:<id>`). Un socket entra a la sala al hacer `draft:join`.

### 4.2 Reconexión (MCK-08)

- Socket.IO reconecta solo. Tras cada reconexión, el cliente vuelve a enviar `draft:join` y **reemplaza todo su estado** con la respuesta. No se reenvían los eventos perdidos: el estado completo es más simple y siempre correcto.
- Lo mismo ocurre después de un reinicio del servidor (architecture.md, sección 5.8).

### 4.3 Del cliente al servidor

Todos los eventos llevan una función de respuesta (*acknowledgement*) que recibe `{ ok: true, ... }` o `{ ok: false, error: { code } }`. Todos incluyen `draftId`, salvo `draft:join` por enlace.

| Evento | Datos | Quién y cuándo | Respuesta correcta |
|---|---|---|---|
| `draft:join` | `{ draftId } \| { inviteToken }` | Cualquier usuario. En `lobby`, se une como participante si quedan lugares para humanos (`teamCount − cpuCount`). En cualquier estado, quien ya tiene equipo lo recupera | `{ ok: true, state: DraftSnapshot }` |
| `draft:setRanking` | `{ draftId, rankingId: string \| null }` | Un participante, antes de que termine el draft. El ranking debe ser suyo | `{ ok: true }` |
| `draft:setCpuCount` | `{ draftId, cpuCount: number }` | El anfitrión, en `lobby`. Cambia cuántos equipos son CPU (MCK-07). No puede dejar menos lugares que los humanos ya unidos, ni bajar de `teamCount − 1` si `pickSeconds` es `null` | `{ ok: true }` |
| `draft:start` | `{ draftId }` | El anfitrión, en `lobby`. Los lugares que no ocupó ningún humano pasan a CPU, y se asignan las posiciones (sección 3.5) | `{ ok: true }` |
| `draft:pick` | `{ draftId, pickNumber, playerId }` | El dueño del turno, en `in_progress`. `pickNumber` debe ser el pick actual, para que un pick enviado tarde no caiga en otro turno | `{ ok: true }` |

### 4.4 Del servidor a la sala

Las acciones de cada draft se procesan una por una (architecture.md, sección 5.8), así que los eventos llegan en orden.

| Evento | Datos | Cuándo |
|---|---|---|
| `draft:lobbyUpdated` | `{ teams: DraftTeam[]; cpuCount: number }` | Alguien se une al lobby o el anfitrión cambia la cantidad de CPUs |
| `draft:started` | `{ teams: DraftTeam[]; currentPick: CurrentPick; serverTime: string }` | Se inició el draft, con todos los equipos (humanos y CPU) y sus posiciones |
| `draft:pickMade` | `{ pick: DraftPick; auto: boolean; currentPick: CurrentPick \| null; serverTime: string }` | Se hizo un pick. `auto` indica si fue autopick o de CPU; solo se envía en el momento, no se guarda. `currentPick` es `null` si fue el último |
| `draft:presence` | `{ teamId: string; connected: boolean }` | Un participante se conectó o se desconectó |
| `draft:timerReset` | `{ currentPick: CurrentPick; serverTime: string }` | Tras un reinicio del servidor, el pick actual vuelve a empezar con el tiempo completo |
| `draft:completed` | `{}` | Terminó el draft (los clientes ya tienen todos los picks) |
| `draft:abandoned` | `{}` | El draft pasó a abandonado (7 días sin actividad) |

**Jugadores que no caben (MCK-04):** el navegador desactiva el botón de draftear y atenúa en la lista a los jugadores que no caben en el roster del equipo. Usa la misma función del código compartido que el servidor ejecuta en cada pick, en el autopick y en las CPUs, y que ordena el roster por posición en pantalla. La función prueba todas las formas de acomodar a los jugadores ya elegidos (por ejemplo, mover a un jugador elegible en 2B y SS de SS a 2B para que quepa un SS). Mientras quede banca libre, cualquier jugador cabe. `NO_ROSTER_SLOT` queda como red de seguridad ante un navegador manipulado (RNF-02).

**Cuenta regresiva:** cada navegador calcula la diferencia entre su reloj y `serverTime`, y la aplica a `deadline`. Así la cuenta coincide en todos aunque los relojes de los equipos no estén en hora.

### 4.5 Códigos de error de Socket.IO

| Código | Cuándo |
|---|---|
| `UNAUTHENTICATED` | Token inválido o caducado |
| `VALIDATION_FAILED` | Los datos no cumplen el esquema |
| `DRAFT_NOT_FOUND` | No existe el draft o el enlace, o no participas en un draft que ya empezó |
| `DRAFT_FULL` | No quedan lugares para humanos en el lobby |
| `INVALID_CPU_COUNT` | La cantidad de CPUs deja menos lugares que los humanos ya unidos, o deja otros humanos en un draft sin límite de tiempo |
| `DRAFT_WRONG_STATUS` | La acción no corresponde al estado del draft (por ejemplo, `draft:pick` en el lobby) |
| `NOT_HOST` | La acción es solo para el anfitrión |
| `NOT_YOUR_TURN` | El pick actual es de otro equipo |
| `STALE_PICK` | `pickNumber` no es el pick actual |
| `PLAYER_UNAVAILABLE` | El jugador ya fue elegido o no está en el ranking base vigente |
| `NO_ROSTER_SLOT` | El jugador no cabe en ningún hueco libre del roster del equipo |
| `RANKING_NOT_FOUND` | El ranking no existe o no es del usuario |
| `RATE_LIMITED` | Se superó el límite de `draft:join` |
| `INTERNAL_ERROR` | Error inesperado |
