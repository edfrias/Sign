import 'i18next';
import type es from './locales/es.json';

// Claves tipadas a partir de es.json: una clave que no existe es un error de compilación.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof es };
  }
}
