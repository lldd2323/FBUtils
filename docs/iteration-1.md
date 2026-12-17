# Iteración 1

> **Estado:** Fase 1 (requerimientos y planificación) cerrada el 2026-12-16. Siguiente fase: diseño.
> El alcance queda congelado al iniciar la fase de diseño (ver `docs/sdlc.md`, sección 1).

## Objetivo

Construir y publicar el MVP: todos los features de prioridad Alta del backlog y todos los requerimientos no funcionales. Los criterios de aceptación de cada feature están en `docs/requirements.md`.

## Alcance

### Esqueleto desplegado (primera iteración)
- Una pantalla y un endpoint desplegados con CI/CD y dominio propio, antes de construir los features (`docs/sdlc.md`, sección 6).

### Datos de jugadores
- DAT-01 Importación de jugadores desde la MLB Stats API
- DAT-02 Carga del ranking base desde CSV
- DAT-03 Elegibilidad por posición según plataforma (ESPN, Yahoo, CBS, Fantrax)
- DAT-04 Ficha básica del jugador

### General y cuentas
- GEN-01 Inicio de sesión con proveedor externo
- GEN-02 Interfaz bilingüe (español / inglés)
- GEN-03 Créditos, aviso legal, política de privacidad y términos de uso
- GEN-04 Eliminar cuenta
- GEN-05 Canal de feedback

### Creador de rankings
- RNK-01 Crear un ranking
- RNK-02 Reordenar jugadores
- RNK-03 Buscar y filtrar
- RNK-04 Guardado y gestión de rankings (máximo 3 por usuario)
- RNK-05 Tiers
- RNK-06 Vista por posición
- RNK-07 Exportar a CSV
- RNK-08 Indicadores visuales de ronda

### Mock drafts
- MCK-01 Configurar la liga del draft
- MCK-02 Draft snake contra CPUs
- MCK-03 Lógica de las CPUs
- MCK-04 Draft room
- MCK-05 Temporizador y autopick
- MCK-06 Resultado del draft
- MCK-07 Salas multijugador por invitación
- MCK-08 Desconexión y reconexión

### Requerimientos no funcionales
- RNF-01 a RNF-07 (rendimiento, seguridad, privacidad, accesibilidad, compatibilidad, internacionalización, respaldos).

## Orden de trabajo

1. **Diseño:** stack, arquitectura, modelo de datos, autenticación, hosting y estilo visual (`docs/architecture.md`, `docs/design-system.md`).
2. **Esqueleto desplegado** con CI/CD y dominio. Tras la primera ejecución del CI en un pull request, marcar ese check como obligatorio en la protección de `main` en GitHub, y añadir al `.gitignore` las reglas propias del stack.
3. **Features**, uno por rama, en un orden que respete las dependencias. Orden propuesto (se confirma en diseño):
   1. GEN-02 (base de traducciones, para que ningún texto se escriba fijo desde el inicio) y GEN-01.
   2. DAT-01, DAT-03, DAT-02 (datos necesarios para todo lo demás).
   3. RNK-01 a RNK-04, luego RNK-05 a RNK-08.
   4. DAT-04.
   5. MCK-01 a MCK-06 (draft contra CPUs), luego MCK-07 y MCK-08 (multijugador).
   6. GEN-03, GEN-04, GEN-05.
4. **Pruebas E2E y pasada manual completa.**
5. **Despliegue del MVP y cierre de la iteración.**

## Fuera de esta iteración

Todos los features de prioridad Media y Baja, y los pendientes de la sección 9 de `docs/requirements.md` (por ejemplo, la revisión de categorías).

## Criterio de terminado

Se aplica la definición de terminado de `docs/sdlc.md` (sección 8), por feature y por iteración.
