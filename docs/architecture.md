# Arquitectura

> **Estado:** en construcción (Fase 2, iteración 1). Decididos: stack, librerías, hosting, autenticación y despliegue (2026-12-21). Pendientes: ver sección 5.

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
- Límite de 500 MB: los rankings de usuario deben guardarse de forma compacta (se define en el modelo de datos).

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

## 5. Pendiente de definir

- Nombre del dominio.
- Estructura del frontend: componentes, manejo de estado, rutas y comunicación con la API.
- Estructura del backend: capas, modelo de datos, contrato de la API y del protocolo de Socket.IO, y manejo de errores.
