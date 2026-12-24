# Sistema de diseño

> **Estado:** aprobado el 2026-12-24 (Fase 2, iteración 1). Maqueta de referencia con datos falsos: `docs/wireframes/style-preview.html` (se abre en el navegador).

Estilo **"béisbol clásico"**: papel crema, tinta azul marino, detalles en rojo costura y azul como color de acción. La prioridad es leer con comodidad listas largas de jugadores.

En el código, todos los valores de este documento se definen como **variables CSS**, conectadas a las variables de tema de shadcn/ui y Tailwind. Los componentes no escriben colores a mano.

## 1. Colores

| Variable | Valor | Uso |
|---|---|---|
| `--paper` | `#FBF8F1` | Fondo general |
| `--surface` | `#FFFDF8` | Tarjetas y listas |
| `--surface-sunken` | `#F3EDE0` | Encabezados de tabla, bandas de ronda |
| `--border` | `#E2D9C6` | Bordes |
| `--border-strong` | `#C9BC9F` | Bordes de campos y botones secundarios |
| `--border-row` | `#EFE8DA` | Separación entre filas |
| `--row-hover` | `#FAF5EA` | Fila con el puntero encima |
| `--ink` | `#1B2A41` | Texto principal |
| `--ink-muted` | `#5E6472` | Texto secundario |
| `--navy` | `#14213D` | Barra superior, títulos, reloj del draft, chip activo |
| `--primary` | `#1E4FA3` | Botones, enlaces, foco, selección |
| `--primary-hover` | `#183F82` | Botón primario con el puntero encima |
| `--primary-tint` | `#E7EEF8` | Fila o columna seleccionada |
| `--stitch` | `#B3202A` | Rojo costura: logo, línea de los tiers, franja de la barra superior, temporizador y pick en curso |

**El rojo costura no se usa en botones**, para que no se confunda con un error.

### Semánticos

| Estado | Texto | Fondo |
|---|---|---|
| Éxito | `#276B2C` | `#E8F3E9` |
| Advertencia | `#9A5B00` | `#FBF1DE` |
| Error | `#B42318` | `#FCECEA` |
| Información | `#1E4FA3` | `#E7EEF8` |

### Posiciones

Un color por grupo. **Siempre** van con el texto de la posición: el color nunca es la única señal (RNF-04).

| Grupo | Texto | Fondo |
|---|---|---|
| C | `#7A4E2D` | `#F3E9DF` |
| 1B, 2B, 3B, SS | `#1E4FA3` | `#E7EEF8` |
| OF, LF, CF, RF | `#2E6B3A` | `#E6F1E8` |
| DH | `#5E6472` | `#ECEDEF` |
| SP | `#8A2432` | `#F7E6E8` |
| RP | `#6B3FA0` | `#EFE8F7` |

## 2. Modo claro y oscuro

El MVP solo tiene modo claro. El modo oscuro está en el backlog (GEN-07); al usar variables, añadirlo consiste en definir una segunda paleta.

## 3. Logo

Una pelota de béisbol con costuras rojas y el nombre **FBUtils** en Zilla Slab 700, con **"FB" en rojo costura** (`--stitch`) y "Utils" en el color del texto que lo rodea.

Sobre la barra superior marina, el contraste de "FB" es bajo (unos 2,4:1). WCAG exime a los logotipos, pero ese rojo **no** se usa para texto normal sobre marino.

## 4. Tipografía

| Familia | Uso | Pesos |
|---|---|---|
| **Zilla Slab** (serifa de losa) | Logo, títulos, separadores de tier, reloj | 500, 600, 700 |
| **Inter** | Texto, tablas, formularios y botones | 400, 500, 600 |

Las fuentes se **sirven desde nuestro propio servidor**, no desde Google Fonts, que registraría la IP de cada visitante (RNF-03). Todo el texto usa números de ancho fijo (`tabular-nums`) para que las columnas se alineen.

| Nivel | Fuente, tamaño y peso |
|---|---|
| Título 1 | Zilla 30 px / 700 |
| Título 2 | Zilla 24 px / 600 |
| Título 3 | Zilla 18 px / 600 |
| Texto de párrafos y formularios | Inter 16 px / 400 |
| Tablas y listas | Inter 14 px / 400 (nombre del jugador en 500) |
| Pequeño | Inter 12 px / 500 |

Títulos con mayúscula en cada palabra cuando son nombres de sección de la app (por ejemplo, **"Draft Room"**).

## 5. Forma y espaciado

- **Espaciado:** múltiplos de 4 px (escala de Tailwind). Margen lateral de página: 24 px. Ancho máximo del contenido: 1280 px.
- **Radios:** 4 px (insignias), 6 px (botones y campos), 10 px (tarjetas), redondo completo (chips).
- **Bordes en vez de sombras**, para un aspecto de papel. Sombra solo en menús, diálogos y elementos arrastrados: `0 8px 24px rgba(20, 33, 61, .14)`.
- **Densidad compacta:** filas de jugadores de 32 px.
- **Alturas de control:** 36 px normal y 28 px pequeño. En pantallas táctiles, el área que responde al toque es de al menos 40 px aunque el control se vea más pequeño.

## 6. Iconografía

Solo **Lucide**.

## 7. Componentes y estados

| Componente | Variantes |
|---|---|
| Botón | Primario (azul), secundario (borde), fantasma (solo texto azul), peligro (rojo de error, solo para borrar). Texto siempre centrado |
| Campo | Borde `--border-strong`; en error, borde y mensaje en color de error |
| Chip de filtro | Inactivo con borde; activo en marino |
| Mensaje | Éxito, información, advertencia y error |

| Estado | Regla |
|---|---|
| Hover | Fondo algo más oscuro (`--primary-hover`, `--row-hover`, `--surface-sunken`) |
| Foco | Contorno de 2 px en `--primary`, visible siempre al navegar con teclado |
| Deshabilitado | Opacidad 45 % y cursor no permitido |
| Seleccionado | Fondo `--primary-tint` |
| Jugador que no cabe en el roster | Fila con opacidad 45 % y botón deshabilitado |

## 8. Pantallas principales

- **Editor de ranking:** marcas de ronda ("R1", "R2"…) en el margen izquierdo, con bandas alternas; asa para arrastrar; número de ranking editable (alternativa de teclado, RNK-02); separadores de tier con línea discontinua en rojo costura.
- **Draft Room:** reloj sobre fondo marino con el tiempo en rojo costura; lista de disponibles a la izquierda y roster a la derecha; tablero por ronda y equipo debajo, con la columna propia resaltada, el borde izquierdo de cada pick en el color de su posición y el pick en curso enmarcado en rojo.

## 9. Accesibilidad y adaptación

- Contraste mínimo de 4,5:1 en texto (WCAG 2.1 AA). Los pares de esta paleta se comprobaron, salvo la excepción del logo (sección 3).
- Escritorio (≥ 1280 px) primero; en móvil (≥ 360 px) las columnas se apilan y se ocultan las secundarias, sin perder funciones (RNF-05).
