# 05 · Rediseño de UI/UX

Fuente de verdad visual: canvas «Sign — rediseño UI/UX»
(https://claude.ai/artifact/GvBN3LqLMcfqvvz4UwBhdh) + *Sign UI/UX Visual Manual v1.1* (PDF).
Este documento resume lo decidido para poder implementarlo sin abrir el canvas.

## Por qué

La UI actual funciona pero:

- **Inicio sin «siguiente paso».** Es un índice de 12 unidades en acordeón; no dice por dónde ibas.
- **La mano es diminuta.** En las fotos del Banco LSE la mano ocupa una fracción mínima; en móvil la glosa
  y «Siguiente» quedan bajo el pliegue.
- **Estética de herramienta de desarrollo** (paleta Primer de GitHub, fuente del sistema).
- **Navegación superior en móvil**, lejos del pulgar; la lengua es un `<select>` diminuto.
- **Un solo formato de repaso** (foto → palabra). La copia de seguridad vive en la portada.

## Principios (se suman a los de `PRODUCT.md`)

1. Una acción principal por pantalla.
2. La mano siempre visible: cada foto lleva un recorte ampliado de la mano.
3. Nunca solo color: acierto/error/estado siempre con icono + texto.
4. Objetivos táctiles ≥ 44 px; texto ≥ 4,5:1 en ambos temas.
5. Adulto y sobrio (manual v1.1): sin códigos infantiles, sin emojis, sin degradados decorativos.

## Tokens

Fuente: **Inter** 400/500/600/700, autoalojada para que la PWA funcione offline
(`@fontsource-variable/inter`), nunca desde Google Fonts.

Se mantienen los nombres de variable actuales de `src/styles.css`; solo cambian los valores
y se añaden `--accent-soft`, `--surface-alt`, `--mint`, `--night`, `--stage*`.

```css
:root {
  --night: #111d2b;
  --forest: #17382d;
  --mint: #b6ebd6;

  --bg: #f7f9f8;
  --surface: #ffffff;
  --surface-alt: #eef2f0;
  --text: #17251f;
  --muted: #4c5d55;
  --border: #dde5e1;
  --accent: #17382d;        /* Forest: acción principal */
  --accent-text: #ffffff;
  --accent-soft: #ddf3ea;   /* selección, pista de anillos/barras, pestaña activa */
  --hero: #17382d;          /* tarjeta «Continúa» */
  --hand-ring: #17382d;     /* borde del zoom a la mano sobre claro */
  --ok: #1a7f4b;   --ok-bg: #ddf3e7;
  --warn: #8a4b00; --warn-bg: #fff1dc;
  --bad: #b42318;  --bad-bg: #fdecea;

  --stage: #111d2b;  --stage-2: #1c2b3a;  --stage-line: #354758;  --stage-muted: #c1ced8;

  --radius-xs: 6px; --radius-sm: 10px; --radius: 16px; --radius-lg: 20px; --radius-xl: 24px;
  --font: "Inter Variable", Inter, system-ui, sans-serif;
  color-scheme: light;
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg: #111d2b;
    --surface: #1c2b3a;
    --surface-alt: #243746;
    --text: #f4f7f9;
    --muted: #c1ced8;
    --border: #354758;
    --accent: #b6ebd6;      /* Mint */
    --accent-text: #111d2b;
    --accent-soft: #244638;
    --hero: #243746;
    --hand-ring: #b6ebd6;
    --ok: #6fd39b;   --ok-bg: #173b2a;
    --warn: #f2b45a; --warn-bg: #3a2a12;
    --bad: #ff8a80;  --bad-bg: #3b1a1a;
    color-scheme: dark;
  }
}
```

Escala tipográfica: 48/56 700 (glosa) · 30/38 700 (título de pantalla) · 20/28 600 (título de tarjeta) ·
16/24 400 (cuerpo) · 13/18 700 mayúsculas con `letter-spacing: .06em` (etiquetas) · 12/18 (créditos).
Títulos ≥ 24 px con `letter-spacing: -0.02em`. Espaciado en múltiplos de 4.

Iconos: trazo 2 px, `stroke-linecap: round`, 24×24, `currentColor`; decorativos con `aria-hidden`.

## Navegación

- **Móvil (< 768 px):** barra de pestañas inferior fija: **Hoy · Aprender · Cámara · Diccionario · Tú**.
  Pestaña activa: icono dentro de una píldora `--accent-soft`, texto 700, `aria-current="page"`.
- **Escritorio:** barra lateral (240–280 px) con logo, las mismas 5 entradas, selector de lengua y créditos abajo.
- Lección, quiz y cámara son **pantallas de foco**: sin pestañas, con ✕ para salir.
- Rutas propuestas: `/` (Hoy), `/aprender`, `/aprender/:unidad` (p. ej. alfabeto), `/leccion/:id`,
  `/repaso`, `/quiz/:leccion`, `/practica`, `/diccionario`, `/tu`, `/creditos`, `/bienvenida`.

## Pantallas

| Pantalla | Qué lleva | Notas |
|---|---|---|
| **Bienvenida** | Elegir lengua (tarjetas LSE «568 signos», ASL «3 letras · En pruebas») + ritmo diario 5/10/15 min + «Empezar con el alfabeto». | No es la primera pantalla: en la primera visita Hoy muestra arriba una invitación («Elegir lengua y ritmo» / «Ahora no») que lleva aquí; pantalla de foco con ✕ para volver. Sin cuenta; «tu progreso vive en este dispositivo». |
| **Hoy** | Cabecera: selector de lengua + racha. Anillo de meta diaria. Tarjeta **Continúa** (fondo `--hero`, zoom de mano, lección y posición, barra, «Seguir aprendiendo»). Tarjeta **Repaso** (n pendientes, ~min, «Repasar»). Tarjeta **Cámara**. | Es la portada. Racha y meta diaria: **pendiente de confirmar** (encajan con «poco y a menudo»). |
| **Aprender** | Progreso global (lecciones y signos). Unidad actual como camino vertical: nodos ✓ hechos, nodo actual destacado con «Empezar», resto numerados, y un nodo final «Repaso de la unidad». Otras unidades como filas con foto, subtítulo y barra. | Todo desbloqueado: se puede saltar. |
| **Alfabeto** | Cuadrícula 5 columnas con las 30 letras; cada celda indica aprendida (✓), estática con cámara o con movimiento. Filtros Todas/Estáticas/Con movimiento. «Deletrear con cámara». | |
| **Lección** | ✕ + barra segmentada + «2/6». Glosa grande, insignias (Estático / Cámara). Selector «Signo completo / Solo la mano». Foto con zoom circular de la mano. Configuración / Orientación / Ubicación en filas con icono. Barra inferior fija: ← · «Probar» (cámara) · «Siguiente». | Créditos en una línea pequeña bajo la foto. |
| **Repaso: reconocer** | «¿Qué letra/signo es?» + foto + zoom de mano + 4 opciones 2×2. | |
| **Repaso: recordar** | «¿Cuál es "gracias"?» + 4 fotos 2×2. | Nuevo tipo de pregunta, inverso al actual. |
| **Resultado** | Panel inferior `aria-live`: ✓ «¡Correcto!» / ✕ «Casi», explicación de una línea, «Continuar» (+ «Ver signo» si falla). Fallo → vuelve en el repaso. | Aplica a ambos tipos. |
| **Diccionario** | Buscador destacado, chips de categoría con scroll horizontal, recuento, leyenda (Aprendido / Cámara), rejilla de 2 columnas de tarjetas con foto. | |
| **Tú** | Resumen (signos aprendidos, lecciones, días). Lengua y meta diaria. **Idioma de la app** (Castellano / Català / English). Cámara: pitidos, calibración. Datos: qué se guarda y por qué, si el almacenamiento es persistente, exportar/importar copia, privacidad. Créditos. | La copia de seguridad sale de la portada. |
| **Aviso de datos** | En la primera visita, arriba de cualquier pantalla principal: qué guarda Sign en el dispositivo y por qué, «Entendido» y «Ver qué se guarda» (lleva a Tú). | Informativo, sin aceptar/rechazar: todo es necesario y nada sale del dispositivo. Dentro del contenido, no flotante, para no tapar nada. No vuelve a salir. |
| **Cámara (modo foco)** | Fondo `--stage` en ambos temas. Letra objetivo enorme sobre el vídeo, foto modelo con zoom a la derecha, franja inferior con progreso de «mantén». Fila de las 18 letras de la ronda (hechas ✓, actual destacada). «Salir · Esc». | Mantiene lo que ya funciona: manos libres, legible a 1 m, pitidos + aviso visual. |

## Zoom a la mano

Cada signo necesita `handFocus: { x: number, y: number, scale?: number }` (fracciones 0–1 del centro de la mano en la foto).

- Calcularlo **una vez** con un script (`scripts/hand-focus.mjs`) que use el Hand Landmarker de
  `@mediapipe/tasks-vision` sobre cada `public/media/**.webp` y escriba el resultado en `content/*/hand-focus.json`
  (aparte de `signs*.json`, que se regeneran al importar).
- Si no detecta mano: centro de la caja de landmarks de la persona o, en su defecto, omitir el campo
  (el componente muestra la foto completa sin zoom).
- Componente `HandZoom`: contenedor circular `overflow: hidden`, `<img>` escalado ×2,6–3 y desplazado
  para centrar `handFocus`; borde 3–4 px `--hand-ring`. Imagen decorativa (`alt=""`): el signo ya tiene
  descripción en texto.

## Logo

**Pendiente.** Edgar lo diseñará por su cuenta. Mientras tanto se mantiene `public/icon.svg`.

## Orden de implementación

Cada paso deja la app usable; tras cada uno: `pnpm typecheck && pnpm test && pnpm a11y`.

1. **Tokens**: valores nuevos en `src/styles.css` + Inter autoalojada. Revisar contrastes en ambos temas.
2. **Shell**: componente de layout con barra de pestañas (móvil) / barra lateral (escritorio);
   pantallas de foco sin pestañas; página **Tú** (mover `BackupPanel` y selector de lengua).
3. **Hoy**: «Continúa» a partir del progreso guardado (primera lección no completada), repaso pendiente desde `src/srs`.
4. **Zoom a la mano**: script `handFocus` + componente `HandZoom`.
5. **Aprender + Alfabeto + Lección** (barra inferior fija, selector de vista).
6. **Repaso**: tipo «recordar» en `src/quiz` + panel de resultado común.
7. **Diccionario y Cámara**: retoques sobre lo existente.
8. **Bienvenida** (primera ejecución) y, si se confirma, racha + meta diaria.

## Decisiones abiertas

- ¿Racha de días y meta diaria? (diseñadas, sin confirmar)
- Pantalla de Progreso detallada y vista de tablet: sin diseñar.
- Logo definitivo.
