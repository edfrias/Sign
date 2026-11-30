import { describe, expect, it } from 'vitest';
import es from './locales/es.json';
import ca from './locales/ca.json';
import en from './locales/en.json';
import { detectLocale } from './index';

/** Todas las claves de un catálogo, con su ruta («today.title»). */
function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keys(v as object, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

/** Variables {{así}} de un texto. */
const vars = (s: string) => [...s.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

function get(obj: object, path: string): unknown {
  return path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], obj);
}

describe('catálogos de traducción', () => {
  const source = keys(es).sort();

  for (const [name, catalog] of [['ca', ca], ['en', en]] as const) {
    it(`${name} tiene las mismas claves que es`, () => {
      expect(keys(catalog).sort()).toEqual(source);
    });

    it(`${name} usa las mismas variables que es`, () => {
      for (const key of source) {
        expect(vars(get(catalog, key) as string), key).toEqual(vars(get(es, key) as string));
      }
    });

    it(`${name} no deja textos vacíos`, () => {
      for (const key of source) expect((get(catalog, key) as string).trim(), key).not.toBe('');
    });
  }
});

describe('detectLocale', () => {
  it('prefiere el idioma guardado', () => {
    expect(detectLocale('ca', ['en-US'])).toBe('ca');
  });

  it('usa el primer idioma del navegador que la app tiene', () => {
    expect(detectLocale(null, ['fr-FR', 'ca-ES-valencia', 'en'])).toBe('ca');
    expect(detectLocale(null, ['en-US'])).toBe('en');
  });

  it('ignora valores guardados que no son idiomas de la app y cae en castellano', () => {
    expect(detectLocale('fr', ['de-DE'])).toBe('es');
    expect(detectLocale(null, [])).toBe('es');
  });
});
