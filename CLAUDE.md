# Sign

PWA para aprender lenguas de signos (LSE con contenido completo del Banco de Imágenes de la Fundación CNSE; ASL en pruebas).
React 18 + TypeScript + Vite, react-router, Dexie (IndexedDB) para el progreso, MediaPipe Tasks Vision para la práctica con cámara.
Sin backend ni cuentas: todo vive en el dispositivo.

## Antes de tocar nada

- `PRODUCT.md`: propósito y principios del producto.
- `docs/05-rediseno-ui.md`: **rediseño de UI/UX en curso**: tokens, navegación, pantallas y orden de implementación.
- `docs/02-architecture.md` y `docs/03-roadmap.md` para el resto.

## Comandos

- `pnpm dev`: servidor de desarrollo
- `pnpm typecheck` · `pnpm test` · `pnpm a11y` (axe con Playwright): pasar los tres antes de dar un paso por terminado
- `pnpm build`
- `pnpm icons`: regenera los PNG de la PWA desde `public/icon.svg`

## Reglas

- Idioma de los documentos: español. La UI está en castellano, catalán e inglés con i18next (`src/i18n/`): ningún texto visible escrito a mano en los componentes; cada clave nueva va primero a `es.json` y después a `ca.json` y `en.json`. El contenido de signos (`content/`) no se traduce.
- **Nunca inventar signos** ni describir cómo se hace uno sin fuente: el contenido sale de `content/` y de sus fuentes (`docs/04-sources.md`).
- Las fotos de la Fundación CNSE son CC BY-NC-SA 3.0: mantener siempre la atribución visible junto a la imagen.
- Accesibilidad: objetivos táctiles ≥ 44 px, contraste ≥ 4,5:1 en tema claro y oscuro, nunca solo color (icono + texto), elementos interactivos reales (`button`, `a`), sin `onClick` en `div`.
- La cámara no sale del dispositivo; nada de analítica, cookies ni llamadas a servicios externos (tipografía y MediaPipe van autoalojados).
- Al actualizar MediaPipe (PR de Dependabot), seguir «Updating MediaPipe» en `docs/02-architecture.md`.
- Trabajar el rediseño por pasos en una rama, un commit por paso del orden de `docs/05-rediseno-ui.md`.
