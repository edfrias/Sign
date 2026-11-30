// Auditoría de accesibilidad con axe-core en un navegador real (Chrome o Edge del sistema).
// Recorre todas las pantallas en modo claro y oscuro y falla si hay infracciones WCAG 2.2 A/AA.
//
// Uso: pnpm a11y                        (todas las pantallas)
//      pnpm a11y --only creditos        (una ruta; también vale "/creditos" fuera de Git Bash)
//      A11Y_BROWSER=msedge pnpm a11y    (otro navegador: chrome | msedge)

import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { AxeBuilder } from '@axe-core/playwright';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const REPORT_DIR = new URL('../a11y-report/', import.meta.url);

/** Pantallas y estados a revisar. `prepare` deja la página en el estado que interesa;
 *  `viewport` la mide en otro tamaño (móvil: pestañas abajo en lugar de barra lateral);
 *  `locale` cambia el idioma de la interfaz (por defecto, castellano). */
const MOBILE = { width: 375, height: 812 };
const PAGES = [
  // Primero: `firstRun` borra la marca de bienvenida vista; el resto de pantallas la tienen puesta
  { name: 'Hoy (primera vez)', path: '/', firstRun: true, ready: 'text=Elegir lengua y ritmo' },
  { name: 'Hoy (primera vez, móvil)', path: '/', firstRun: true, viewport: MOBILE, ready: 'text=Elegir lengua y ritmo' },
  { name: 'Bienvenida', path: '/bienvenida', firstRun: true },
  { name: 'Bienvenida (móvil)', path: '/bienvenida', firstRun: true, viewport: MOBILE },
  { name: 'Hoy', path: '/' },
  { name: 'Hoy (móvil)', path: '/', viewport: MOBILE },
  { name: 'Aprender', path: '/aprender' },
  { name: 'Aprender (móvil)', path: '/aprender', viewport: MOBILE },
  { name: 'Alfabeto', path: '/aprender/alfabeto' },
  {
    name: 'Alfabeto (filtro, móvil)',
    path: '/aprender/alfabeto',
    viewport: MOBILE,
    prepare: (page) => page.getByRole('button', { name: 'Con movimiento' }).click(),
  },
  { name: 'Unidad', path: '/aprender/cnse-familia' },
  { name: 'Unidad inexistente', path: '/aprender/no-existe' },
  {
    name: 'Lección (solo la mano)',
    path: '/leccion/alfabeto-1',
    prepare: (page) => page.getByRole('button', { name: 'Solo la mano' }).click(),
  },
  { name: 'Repaso de unidad', path: '/quiz/unidad/alfabeto' },
  { name: 'Tú', path: '/tu' },
  { name: 'Tú (móvil)', path: '/tu', viewport: MOBILE },
  { name: 'Lección', path: '/leccion/alfabeto-1' },
  { name: 'Lección (móvil)', path: '/leccion/alfabeto-1', viewport: MOBILE },
  { name: 'Lección de vocabulario', path: '/leccion/cnse-saludos-y-cortesia-1' },
  { name: 'Lección inexistente', path: '/leccion/no-existe' },
  { name: 'Quiz «reconocer»', path: '/quiz/alfabeto-1', init: fixedRandom(0.9) },
  {
    name: 'Quiz respondido',
    path: '/quiz/alfabeto-1',
    init: fixedRandom(0.9),
    prepare: async (page) => {
      await page.locator('.option').first().click();
      await page.getByRole('button', { name: 'Continuar' }).waitFor();
    },
  },
  { name: 'Quiz «recordar»', path: '/quiz/cnse-saludos-y-cortesia-1', init: fixedRandom(0.1), viewport: MOBILE },
  {
    name: 'Quiz fallado con «Ver signo» (móvil)',
    path: '/quiz/cnse-saludos-y-cortesia-1',
    init: fixedRandom(0.1),
    viewport: MOBILE,
    prepare: answerWrongAndShowSign,
  },
  { name: 'Repaso vacío', path: '/repaso' },
  { name: 'Diccionario', path: '/diccionario' },
  {
    name: 'Diccionario (categoría y búsqueda, móvil)',
    path: '/diccionario',
    viewport: MOBILE,
    prepare: async (page) => {
      await page.getByRole('button', { name: 'Animales' }).click();
      await page.getByRole('searchbox', { name: 'Buscar palabra' }).fill('ga');
    },
  },
  {
    name: 'Diccionario sin resultados',
    path: '/diccionario',
    prepare: (page) => page.getByRole('searchbox', { name: 'Buscar palabra' }).fill('zzzz'),
  },
  { name: 'Práctica con cámara', path: '/practica', ready: 'role=button[name=/^Empezar práctica/]' },
  { name: 'Créditos', path: '/creditos', prepare: (page) => page.locator('details summary').first().click() },
  { name: 'Página no encontrada', path: '/no-existe' },
  // Otros idiomas de la interfaz: textos más largos (catalán) y el atributo lang del documento
  { name: 'Hoy (primera vez, catalán, móvil)', path: '/', firstRun: true, locale: 'ca', viewport: MOBILE, ready: 'text=Tria llengua i ritme' },
  { name: 'Tú (catalán)', path: '/tu', locale: 'ca', ready: "h2:has-text(\"Idioma de l'aplicació\")" },
  { name: 'Lección (inglés, móvil)', path: '/leccion/alfabeto-1', locale: 'en', viewport: MOBILE, ready: 'text=Hand only' },
  { name: 'Práctica con cámara (inglés)', path: '/practica', locale: 'en', ready: 'role=button[name=/^Start practice/]' },
  { name: 'Créditos (inglés)', path: '/creditos', locale: 'en', ready: 'h1:has-text("Credits and licences")' },
  // Al final: deja progreso guardado en el contexto y cambiaría las pantallas «vacías» de arriba
  { name: 'Hoy (con progreso y repaso)', path: '/', viewport: MOBILE, prepare: seedProgress },
];

/** Math.random fijo: con 0,1 las preguntas con foto son «recordar»; con 0,9, «reconocer». */
function fixedRandom(value) {
  return `Math.random = () => ${value};`;
}

/** Responde opciones distintas en preguntas sucesivas hasta fallar una, y abre «Ver signo». */
async function answerWrongAndShowSign(page) {
  for (let i = 0; i < 8; i++) {
    const options = page.locator('.option');
    await options.nth(i % (await options.count())).click();
    const verSigno = page.getByRole('button', { name: 'Ver signo' });
    if (await verSigno.isVisible()) {
      await verSigno.click();
      await page.getByRole('button', { name: 'Ocultar signo' }).waitFor();
      return;
    }
    await page.getByRole('button', { name: 'Continuar' }).click();
  }
  throw new Error('No se consiguió fallar ninguna pregunta');
}

/** Una lección hecha, seis signos pendientes de repaso y 7 min de estudio hoy, escritos en IndexedDB. */
async function seedProgress(page) {
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('sign');
        req.onerror = reject;
        req.onsuccess = () => {
          const tx = req.result.transaction(['progress', 'reviews', 'activity'], 'readwrite');
          const d = new Date();
          const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          tx.objectStore('activity').put({ day, seconds: 7 * 60 }); // 7 de 10 min: el anillo a medias
          tx.objectStore('progress').put({ lang: 'lse', lessonId: 'alfabeto-1', completedAt: Date.now() });
          for (const id of ['lse-a', 'lse-b', 'lse-c', 'lse-ch', 'lse-d', 'lse-e']) {
            tx.objectStore('reviews').put({ signId: id, lang: 'lse', ease: 2.5, interval: 0, repetitions: 0, due: Date.now() - 1000 });
          }
          tx.oncomplete = () => resolve();
          tx.onerror = reject;
        };
      }),
  );
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByText('Seguir aprendiendo').waitFor();
  await page.getByText('6 signos pendientes').waitFor();
  await page.getByText('7 de 10 min').waitFor();
}

const SCHEMES = ['light', 'dark'];

function parseArgs() {
  const i = process.argv.indexOf('--only');
  const raw = i > 0 ? process.argv[i + 1] : null;
  // Se acepta "creditos" o "/creditos". Sin barra funciona también en Git Bash,
  // que convierte los argumentos que empiezan por "/" en rutas de Windows.
  return { only: raw == null ? null : `/${raw.replace(/^\/+/, '')}` };
}

function formatViolation(v) {
  const lines = [`  ✗ [${v.impact}] ${v.id}: ${v.help}`, `    ${v.helpUrl}`];
  for (const node of v.nodes.slice(0, 5)) {
    lines.push(`    → ${node.target.join(' ')}`);
    if (node.failureSummary) lines.push(`      ${node.failureSummary.split('\n').slice(1).join(' ').trim()}`);
  }
  if (v.nodes.length > 5) lines.push(`    … y ${v.nodes.length - 5} elementos más`);
  return lines.join('\n');
}

async function main() {
  const { only } = parseArgs();
  const pages = only ? PAGES.filter((p) => p.path === only) : PAGES;
  if (pages.length === 0) throw new Error(`Ruta desconocida: ${only}`);

  const server = await createServer({ logLevel: 'error', server: { port: 5199, strictPort: false } });
  await server.listen();
  const base = server.resolvedUrls.local[0].replace(/\/$/, '');

  const browser = await chromium.launch({ channel: process.env.A11Y_BROWSER ?? 'chrome' });
  const report = [];
  let total = 0;

  try {
    for (const scheme of SCHEMES) {
      // Un contexto nuevo por esquema: sin progreso guardado, como un visitante nuevo
      const context = await browser.newContext({ colorScheme: scheme, locale: 'es-ES', viewport: { width: 1280, height: 900 } });
      for (const p of pages) {
        const page = await context.newPage();
        if (p.viewport) await page.setViewportSize(p.viewport);
        // Sin progreso, Hoy muestra la invitación a empezar: salvo en esas pantallas, se da por vista
        // Igual con el aviso de lo que se guarda: solo aparece en las pantallas de primera vez
        await page.addInitScript(
          p.firstRun
            ? "localStorage.removeItem('sign.welcomed'); localStorage.removeItem('sign.storageNotice')"
            : "localStorage.setItem('sign.welcomed', '1'); localStorage.setItem('sign.storageNotice', '1')",
        );
        await page.addInitScript(`localStorage.setItem('sign.locale', '${p.locale ?? 'es'}')`);
        if (p.init) await page.addInitScript(p.init);
        await page.goto(base + p.path, { waitUntil: 'networkidle' });
        if (p.ready) await page.locator(p.ready).waitFor();
        await page.locator('main').waitFor();
        if (p.prepare) await p.prepare(page);
        const htmlLang = await page.evaluate(() => document.documentElement.lang);
        if (htmlLang !== (p.locale ?? 'es')) throw new Error(`${p.name}: <html lang="${htmlLang}">, se esperaba "${p.locale ?? 'es'}"`);

        const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        const label = `${p.name} (${p.path}, ${scheme === 'light' ? 'claro' : 'oscuro'})`;
        total += result.violations.length;
        report.push({ page: p.name, path: p.path, scheme, violations: result.violations, incomplete: result.incomplete.length });

        if (result.violations.length === 0) console.log(`✓ ${label}`);
        else {
          console.log(`✗ ${label}: ${result.violations.length} problema(s)`);
          for (const v of result.violations) console.log(formatViolation(v));
        }
        await page.close();
      }
      await context.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }

  await mkdir(REPORT_DIR, { recursive: true });
  await writeFile(new URL('report.json', REPORT_DIR), JSON.stringify(report, null, 2));
  console.log(`\n${total === 0 ? '✓ Sin problemas' : `✗ ${total} problema(s)`} · informe en a11y-report/report.json`);
  process.exit(total === 0 ? 0 : 1);
}

main().catch((err) => {
  if (String(err).includes('Chromium distribution') || String(err).includes('executable')) {
    console.error('No se encontró el navegador. Instala Chrome o usa A11Y_BROWSER=msedge.');
  }
  console.error(err);
  process.exit(1);
});
