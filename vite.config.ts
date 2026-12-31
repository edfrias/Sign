import { createReadStream, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * WASM de MediaPipe autoalojado: se sirve desde node_modules en desarrollo y se copia a dist/mediapipe/wasm
 * al construir. Así siempre coincide con la versión instalada y no hace falta ningún CDN.
 * Solo la variante clásica con SIMD (la 1.x ya no trae otra), que es la que pide FilesetResolver.forVisionTasks().
 */
const MEDIAPIPE_WASM_DIR = fileURLToPath(new URL('./node_modules/@mediapipe/tasks-vision/wasm/', import.meta.url));
/** En el nombre de la caché: los ficheros no llevan hash y un WASM antiguo no sirve con el código nuevo. */
const MEDIAPIPE_VERSION: string = JSON.parse(readFileSync(MEDIAPIPE_WASM_DIR + '../package.json', 'utf8')).version;
const MEDIAPIPE_WASM_FILES = [
  'vision_wasm_internal.js',
  'vision_wasm_internal.wasm',
];

function mediapipeWasm(): Plugin {
  return {
    name: 'sign-mediapipe-wasm',
    configureServer(server) {
      server.middlewares.use('/mediapipe/wasm/', (req, res, next) => {
        const file = req.url?.split('?')[0]?.replace(/^\//, '');
        if (!file || !MEDIAPIPE_WASM_FILES.includes(file)) return next();
        res.setHeader('Content-Type', file.endsWith('.wasm') ? 'application/wasm' : 'text/javascript');
        createReadStream(MEDIAPIPE_WASM_DIR + file).pipe(res);
      });
    },
    generateBundle() {
      for (const file of MEDIAPIPE_WASM_FILES) {
        this.emitFile({ type: 'asset', fileName: `mediapipe/wasm/${file}`, source: readFileSync(MEDIAPIPE_WASM_DIR + file) });
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    mediapipeWasm(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Sign', // sin idioma: el manifiesto es uno por instalación y la UI está en es, ca y en
        short_name: 'Sign',
        description: 'Aprende lenguas de signos con lecciones, repaso y práctica con cámara.',
        lang: 'es',
        theme_color: '#17382d',
        background_color: '#f7f9f8',
        display: 'standalone',
        start_url: '/',
        // PNG para Android/iOS (pnpm icons los regenera desde icon.svg); el SVG para el resto
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: {
        // woff2: Inter autoalojada, para que la tipografía también funcione sin conexión
        globPatterns: ['**/*.{js,css,html,svg,png,webp,json,woff2}'],
        // El vocabulario (~10 MB, 539 fotos) no se descarga al instalar: cada foto se guarda
        // en caché la primera vez que se ve (regla /media/ de abajo). El alfabeto sí se precarga.
        globIgnores: ['**/media/lse/vocabulario/**', '**/mediapipe/**'],
        runtimeCaching: [
          {
            // WASM de MediaPipe y modelo de manos (~22 MB, autoalojados en /mediapipe/): no se precargan
            // al instalar; se guardan la primera vez que se abre Cámara y desde ahí funcionan sin conexión
            urlPattern: ({ url }) => url.pathname.startsWith('/mediapipe/'),
            handler: 'CacheFirst',
            options: {
              cacheName: `mediapipe-${MEDIAPIPE_VERSION}`,
              expiration: { maxEntries: 10 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/media/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'sign-media',
              expiration: { maxEntries: 1000 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        // Ficheros separados: el contenido cambia más a menudo que el código, y MediaPipe es grande
        manualChunks(id) {
          if (id.includes('/content/') && id.endsWith('.json')) return 'content';
          if (id.includes('@mediapipe')) return 'mediapipe';
          if (id.includes('node_modules')) return 'vendor';
        },
      },
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
