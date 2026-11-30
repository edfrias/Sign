import i18n, { type TFunction } from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { Language } from '../content/types';
import es from './locales/es.json';
import ca from './locales/ca.json';
import en from './locales/en.json';

/**
 * Idioma de la interfaz (no confundir con la lengua de signos que se estudia, en state/LanguageContext).
 * El castellano es la fuente: las claves nuevas se escriben primero en es.json.
 * Todo va dentro del paquete: sin peticiones de red, funciona sin conexión.
 */
export const LOCALES = [
  { id: 'es', name: 'Castellano', intl: 'es-ES' },
  { id: 'ca', name: 'Català', intl: 'ca-ES' },
  { id: 'en', name: 'English', intl: 'en-GB' },
] as const;

export type Locale = (typeof LOCALES)[number]['id'];
export const DEFAULT_LOCALE: Locale = 'es';
const STORAGE_KEY = 'sign.locale';

const isLocale = (v: unknown): v is Locale => LOCALES.some((l) => l.id === v);

/** Idioma inicial: el guardado; si no, el primero del navegador que tengamos; si no, castellano. */
export function detectLocale(saved: string | null, preferred: readonly string[]): Locale {
  if (isLocale(saved)) return saved;
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

function savedLocale(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // almacenamiento no disponible
  }
}

const browserLocales = (): readonly string[] =>
  typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language];

void i18n.use(initReactI18next).init({
  resources: { es: { translation: es }, ca: { translation: ca }, en: { translation: en } },
  lng: detectLocale(savedLocale(), browserLocales()),
  fallbackLng: DEFAULT_LOCALE,
  supportedLngs: LOCALES.map((l) => l.id),
  interpolation: { escapeValue: false }, // React ya escapa
  initAsync: false, // recursos en el paquete: listo antes del primer render
});

function syncDocument(lng: string) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lng;
  document.title = i18n.t('app.title');
}
syncDocument(i18n.language);
i18n.on('languageChanged', syncDocument);

export function setLocale(locale: Locale) {
  void i18n.changeLanguage(locale);
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* sin persistencia */
  }
}

export function currentLocale(): Locale {
  return isLocale(i18n.language) ? i18n.language : DEFAULT_LOCALE;
}

/** Etiqueta BCP 47 para Intl (fechas, números) del idioma actual. */
export function intlLocale(): string {
  return LOCALES.find((l) => l.id === currentLocale())!.intl;
}

/** Nombre y región de una lengua de signos en el idioma de la interfaz (si no hay traducción, la de content/). */
export function signLanguageLabel(t: TFunction, language: Language) {
  const names = t('signLanguage.names', { returnObjects: true }) as Record<string, string>;
  const regions = t('signLanguage.regions', { returnObjects: true }) as Record<string, string>;
  return { name: names[language.id] ?? language.name, region: regions[language.id] ?? language.region };
}

export default i18n;
