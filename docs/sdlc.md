# Ciclo de vida de proyecto

Proyecto: aplicación web pública, sin fines de lucro, con usuarios reales de todo el mundo.
Propósito y alcance general: suite de herramientas para preparar drafts de fantasy baseball. Por ahora incluye dos: un creador de rankings de jugadores y mock drafts para practicar contra CPUs, otros usuarios reales o una combinación de ambos.
Stack tecnológico: por definir en la primera sesión del proyecto (ver sección 10).
Carga esperada: picos de hasta 50 usuarios concurrentes.
Herramientas: Claude Pro, Claude Code en VS Code, Git y GitHub.

---

## 1. Enfoque: desarrollo iterativo e incremental

El proyecto sigue un ciclo de vida iterativo e incremental. Cada iteración recorre las fases de requerimientos y planificación, diseño, codificación, pruebas y despliegue sobre un subconjunto de features priorizados de la lista de requerimientos.

Una iteración se considera completa cuando los features seleccionados cumplen sus criterios de aceptación, sus pruebas pasan y la versión resultante está desplegada. Al inicio de cada iteración se revisa y, de ser necesario, se actualiza la lista de requerimientos y sus prioridades.

### Backlog y alcance de la iteración

- **Backlog:** la lista completa de requerimientos. Siempre está abierta para anotar ideas nuevas.
- **Alcance de la iteración:** el subconjunto del backlog elegido para la vuelta actual. Es lo único que se construye en esa iteración.

### Congelamiento del alcance

El alcance de cada iteración se define durante su planificación y queda congelado desde el inicio de la fase de diseño.

Durante la iteración solo se permiten:

1. **Aclaraciones** de requerimientos existentes (precisar un detalle sin cambiar lo que se pide).
2. **Reducciones de alcance** (sacar o posponer algo que resultó más difícil de lo previsto).
3. **Correcciones de errores críticos o de seguridad.**

Cualquier requerimiento nuevo o cambio de alcance se registra en el backlog y se evalúa en la planificación de la siguiente iteración. Durante el despliegue solo se hacen correcciones para que lo ya construido funcione.

### Duración

Las iteraciones deben ser cortas (de pocos features) para que esperar a la siguiente vuelta no cueste demasiado.

---

## 2. Flujo general

```mermaid
flowchart LR
  A[Requerimientos y planificación] --> B[Diseño]
  B --> C[Codificación y pruebas por feature]
  C --> D[Pruebas E2E y manuales]
  D --> E[Despliegue]
  E --> F[Cierre y retrospectiva]
  F --> A
```

---

## 3. Uso de Claude: herramientas y modelos

### Herramienta principal

Claude Code dentro de VS Code. Se usa para todo el ciclo: requerimientos, diseño, código, pruebas y configuración de despliegue. El chat de claude.ai se reserva para casos puntuales (explorar ideas sin tocar archivos, subir documentos largos o pedir una segunda opinión en un chat limpio).

### Modelos por fase

| Fase | Modelo | Uso |
|---|---|---|
| Requerimientos y planificación | Opus | Visión, lista de features, criterios de aceptación, prioridades |
| Diseño: decisiones arquitectónicas | Opus | Stack, arquitectura, modelo de datos, API, autenticación |
| Diseño: trabajo visual y de detalle | Sonnet | Pantallas, estilos, detalle sobre la arquitectura ya definida |
| Codificación y pruebas | Sonnet | Implementación, pruebas, correcciones |
| Tareas mecánicas | Haiku | Renombrar, boilerplate, explicar una expresión regular |
| Problemas difíciles | Opus | Cuando Sonnet o Haiku no logran resolverlo |
| Despliegue | Sonnet | Configuración de CI/CD y de infraestructura (Opus solo para elegir hosting) |

El comando `/model opusplan` en Claude Code usa Opus al planear y Sonnet al ejecutar.

### Gestión de la cuota de Claude Pro

- El uso se limita por ventanas de cinco horas y por semana, compartidas entre chat y Claude Code.
- Opus gasta mucho más que Sonnet: se reserva para decisiones estructurales y problemas difíciles.
- Una sesión por fase o por feature. Usar `/clear` al cambiar de tarea, o `/compact` para conservar un resumen.
- Los chats largos son caros porque cada mensaje reprocesa el historial.

### Continuidad entre sesiones

La memoria del proyecto vive en el repositorio, no en la conversación:

- `CLAUDE.md` en la raíz: stack, convenciones y estado actual.
- Documentos en `docs/` que cada sesión nueva puede leer.

---

## 4. Estructura documental del repositorio

```
/
  CLAUDE.md
  docs/
    sdlc.md
    vision.md              (propósito, alcance general y stack elegido)
    requirements.md        (backlog completo)
    iteration-N.md         (alcance y criterios de cada iteración)
    architecture.md        (decisiones arquitectónicas y diagramas Mermaid)
    api.md                 (contrato de la API REST y de Socket.IO)
    design-system.md       (estilo visual)
    wireframes/            (bocetos o capturas)
```

---

## 5. Fases

### Fase 1: Requerimientos y planificación (Opus)

**Primera iteración**

- Definir el propósito y el alcance general del proyecto (qué problema resuelve, para quién y qué queda fuera). Se registra en `docs/vision.md`.
- Crear la lista de features de la aplicación, lo más específica posible por feature.
- Escribir criterios de aceptación verificables para cada uno. Forma de ejemplo: "el usuario puede [acción] con [datos] y ocurre [resultado verificable]".
- Dividir los features en tres secciones: alta, mediana y baja prioridad.
- Marcar cuál es el MVP (el mínimo que ya tiene sentido publicar).
- Definir requerimientos no funcionales: seguridad, rendimiento (50 usuarios concurrentes), privacidad, accesibilidad y compatibilidad.

**Cada iteración**

- Revisar y, si hace falta, actualizar el backlog y las prioridades.
- Elegir el subconjunto de features de la iteración, empezando por los de alta prioridad.
- Confirmar que cada feature elegido tiene criterios de aceptación claros.

**Regla:** al cerrar esta fase, el alcance de la iteración queda congelado. Cualquier requerimiento nuevo que surja en las demás fases se anota en el backlog para una iteración futura.

**Salida:** `docs/vision.md` (primera iteración), `docs/requirements.md` actualizado y `docs/iteration-N.md` con el alcance.

### Fase 2: Diseño (Opus para decisiones arquitectónicas, Sonnet para lo visual)

- En la primera iteración, elegir el stack tecnológico (frontend, backend, base de datos y librería de componentes de UI, si aplica), con base en los requerimientos y en lo que el desarrollador domina o quiere aprender.
- Crear wireframes de las pantallas (en wireframe.cc, en papel o como texto en Markdown) y pasarle capturas a Claude, o describir lo deseado por escrito.
- Definir un estilo visual:
  - Colores: primario, secundario, de acento, neutros y semánticos (éxito, error, advertencia, información).
  - Modo claro y oscuro (decidir si se incluirá).
  - Fuente de texto, escala de tamaños y pesos.
  - Espaciado, radio de bordes, sombras o bordes.
  - Iconografía (una sola librería).
  - Estados de los componentes (reposo, hover, foco, deshabilitado, error).
  - Contraste suficiente para legibilidad.
- Iterar sobre la UI hasta quedar satisfecho. Una forma económica es pedir una versión estática con datos falsos y verla en el navegador.
- Definir la estructura del frontend: arquitectura de componentes, manejo de estado, enrutamiento y comunicación con la API.
- Definir la estructura del backend: capas, modelo de datos y relaciones, contrato de la API (endpoints con entradas y salidas), autenticación y autorización, y manejo de errores.
- En la primera iteración, elegir el hosting (frontend, backend y base de datos), porque condiciona la arquitectura.
- Pedir a Claude que documente las decisiones arquitectónicas.

En iteraciones posteriores el diseño es incremental: solo se añaden las decisiones nuevas y se actualizan los documentos.

**Salida:** `docs/architecture.md`, `docs/api.md` (contrato de la API) y `docs/design-system.md`, con los valores del estilo definidos como variables en el código.

### Fase 3: Codificación (Sonnet, Haiku y Opus)

Codificación y pruebas van de la mano. El ciclo se repite para cada feature del alcance:

1. Crear una rama de feature a partir de `main`.
2. Codificar el feature con Sonnet, junto con sus pruebas unitarias y de integración en la misma sesión.
3. Revisar manualmente que lo codificado cumpla con lo pedido:
   - Lectura rápida del código en general (leer el diff antes de cada commit).
   - Revisión cuidadosa de autenticación, permisos y validación de datos.
4. Iterar hasta cumplir los criterios de aceptación.
5. Hacer commit en la rama de feature y abrir un pull request hacia `main`.
6. Esperar a que el CI ejecute las pruebas.

Usar Haiku para tareas mecánicas y Opus cuando Sonnet no pueda resolver un problema.

Buenas prácticas:

- Una sesión de Claude por feature.
- Actualizar `CLAUDE.md` y la documentación cuando cambie algo relevante.
- Nunca subir secretos, claves ni archivos `.env`.

### Fase 4: Pruebas (Sonnet)

| Tipo | Herramientas | Cuándo |
|---|---|---|
| Unitarias | Framework de pruebas del stack elegido (backend y frontend) | Con cada feature, junto con la codificación |
| Integración | Pruebas de la API contra una base de datos de prueba ligera; API simulada en el frontend | Con cada feature, junto con la codificación |
| E2E | Playwright | Al completar un flujo de usuario completo, y antes de desplegar |
| Manuales | Uso real de la aplicación | Revisión rápida por feature y pasada completa antes de desplegar |

Reglas:

- Los pull requests solo se aceptan cuando pasan todas las pruebas. Esto se hace cumplir con la protección de la rama `main` en GitHub.
- Tras el merge, se borra la rama del feature.
- Las pruebas E2E se limitan a los flujos críticos (2 o 3) y se ejecutan en el CI, no en el equipo local.
- La prueba manual completa se hace en el entorno desplegado antes de dar la iteración por cerrada.
- Pasada de seguridad básica: auditar dependencias y revisar autenticación, permisos y validación de entradas.
- Pedir a Claude casos límite explícitos: entradas inválidas, usuario sin permisos, lista vacía.
- Revisar que las pruebas verifiquen algo real y no pasen siempre.

### Fase 5: Despliegue (Sonnet)

**Primera iteración (configuración única)**

- Elegir hosting del frontend, del backend y de la base de datos (decisión tomada en el diseño).
- Comprar el dominio y configurar el DNS.
- Activar HTTPS.
- Guardar secretos y variables de entorno en el proveedor, nunca en el repositorio.
- Base de datos administrada con respaldos automáticos.
- Pipeline en GitHub Actions: compilar, probar y desplegar al fusionar a `main`.
- Monitoreo básico: logs, endpoint `/health`, alerta de caída y alerta de gasto.
- Seguridad básica: CORS restringido, límite de intentos de inicio de sesión y cabeceras de seguridad.
- Servicio de correo, si habrá verificación de cuenta o recuperación de contraseña.
- Política de privacidad y términos de uso.

**Cada iteración**

- Confirmar que `main` pasa todas las pruebas.
- Respaldar la base de datos y aplicar las migraciones antes de desplegar.
- Desplegar.
- Smoke test manual en producción con un checklist corto de los flujos críticos.
- Revisar los logs tras el despliegue.
- Tener un plan de rollback para volver a la versión anterior si algo falla.
- Etiquetar la versión (tag en Git) y anotar los cambios.

Las credenciales y cuentas las gestiona el desarrollador; no se comparten con Claude.

### Fase 6: Cierre de iteración y mantenimiento

- Retrospectiva corta: qué funcionó, qué no, qué ajustar.
- Mover lo pendiente y las ideas nuevas al backlog.
- Actualizar la documentación.
- Revisar el feedback de usuarios reales y anotarlo en el backlog.
- Mantenimiento continuo: actualizar dependencias, revisar logs y verificar que los respaldos funcionen.

---

## 6. Primera iteración: orden especial

1. Requerimientos y planificación, incluyendo propósito y alcance general del proyecto.
2. Diseño de la estructura base: elección del stack, arquitectura, estilo visual y hosting.
3. Desplegar un esqueleto mínimo (una pantalla y un endpoint) con CI/CD y dominio, para descubrir temprano los problemas de configuración.
4. Codificación y pruebas de los features del alcance.
5. Pruebas E2E, pruebas manuales y despliegue.
6. Cierre.

---

## 7. Control de versiones (Git y GitHub)

- **`main`:** siempre estable y desplegable. Cada actualización se despliega.
- **Ramas de feature:** una por feature o por corrección de feature, de vida corta (por ejemplo `feature/nombre-del-feature`).
- **Ramas de fix:** para errores ya presentes en `main` o en producción (por ejemplo `fix/descripcion-del-error`). Si el arreglo pertenece al feature en curso, se hace en esa misma rama. Los cambios menores sin relación pueden agruparse en una sola rama (`chore/ajustes-menores`).
- **Ramas `develop`, `staging` y `hotfix`:** no se usan al inicio. Se evalúan más adelante si hacen falta.
- No existe una rama de pruebas: las pruebas se ejecutan en el CI sobre cada pull request.
- Proteger `main` (Settings → Branches): exigir que pasen las pruebas y evitar commits directos.
- Commits pequeños con mensajes claros. Los mensajes redactados por Claude se leen antes de aceptarlos.
- Configurar `.gitignore` desde el primer commit.

---

## 8. Definición de terminado (Definition of Done)

Un feature está terminado cuando:

- [ ] Cumple todos sus criterios de aceptación.
- [ ] El código fue revisado (con cuidado en autenticación, permisos y validación).
- [ ] Tiene pruebas unitarias y de integración, y pasan.
- [ ] El pull request pasó el CI y fue fusionado a `main`.
- [ ] La rama del feature fue borrada.
- [ ] La documentación y `CLAUDE.md` están actualizados si cambió algo relevante.

Una iteración está terminada cuando, además:

- [ ] Los flujos críticos pasan las pruebas E2E.
- [ ] Se hizo la pasada manual completa.
- [ ] La versión está desplegada y verificada en producción.
- [ ] La versión está etiquetada y los pendientes están en el backlog.

---

## 9. Seguridad y aspectos legales

- No implementar la autenticación desde cero: usar la solución estándar del stack elegido o un proveedor externo.
- Contraseñas con hash, HTTPS obligatorio, CORS restringido, límite de intentos de login y validación de todo lo que llega del usuario.
- Secretos fuera del repositorio.
- Al guardar datos personales de usuarios de varios países, publicar una política de privacidad y términos de uso. Algunos países tienen leyes de protección de datos más estrictas; conviene consultar a alguien que conozca el tema.

---

## 10. Decisiones pendientes

Decididas el 2026-12-21 (detalle en `docs/architecture.md`):

- Stack tecnológico: TypeScript, con React (Vite), Fastify, Socket.IO y PostgreSQL. Componentes de UI: shadcn/ui con Tailwind CSS.
- Hosting: Fly.io (servidor) y Supabase (base de datos).
- Autenticación: Supabase Auth con Google, Discord y Microsoft.

Pendientes:

- Si se agregará una rama `develop` o un entorno de `staging` más adelante.
