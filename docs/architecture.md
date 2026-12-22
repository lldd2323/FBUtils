# Arquitectura

> **Estado:** en construcción (Fase 2, iteración 1). Decididos: stack, hosting y autenticación (2026-12-21). Pendientes: ver sección 5.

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

## 2. Hosting

| Pieza | Proveedor | Plan | Costo estimado |
|---|---|---|---|
| Servidor (API, Socket.IO) | Fly.io | 1 máquina `shared-cpu-1x`, 512 MB, siempre encendida | ~3.7 USD/mes |
| Base de datos y autenticación | Supabase | Gratuito (500 MB de BD, hasta 50.000 usuarios activos al mes) | 0 USD |
| Respaldos | GitHub Actions | `pg_dump` diario programado | 0 USD |
| Dominio | Por definir | Registro anual | ~10–15 USD/año |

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
  G -- CI/CD --> F
```

## 5. Pendiente de definir

- Cómo se sirve el frontend (desde el mismo servidor en Fly.io o desde un CDN aparte).
- Región del servidor y de la base de datos.
- Dónde se guardan los respaldos. Contienen datos personales (emails): no pueden quedar como artefactos accesibles públicamente; deben ir a un almacenamiento privado o cifrados.
- Dominio y proveedor de DNS.
- ORM o acceso a la BD, librería de validación, librería de componentes de UI, librería de i18n y framework de pruebas.
- Estructura del frontend: componentes, manejo de estado, rutas y comunicación con la API.
- Estructura del backend: capas, modelo de datos, contrato de la API y del protocolo de Socket.IO, y manejo de errores.
