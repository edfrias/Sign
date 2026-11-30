/** Enlace al texto legal de cada licencia usada en el contenido. */
export const LICENSE_URLS: Record<string, string> = {
  'CC BY-NC-SA 3.0': 'https://creativecommons.org/licenses/by-nc-sa/3.0/deed.es',
};

/** Licencia de las fotos de la Fundación CNSE. */
export const CNSE_LICENSE = 'CC BY-NC-SA 3.0';

/** URL de la licencia; las de Creative Commons, en el idioma de la interfaz (`locale`: es, ca, en). */
export function licenseUrl(license?: string, locale = 'es'): string | undefined {
  const url = license ? LICENSE_URLS[license] : undefined;
  return url?.replace(/\/deed\.es$/, `/deed.${locale}`);
}
