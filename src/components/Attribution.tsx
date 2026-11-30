import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CNSE_LICENSE, licenseUrl } from '../content/licenses';
import { currentLocale } from '../i18n';
import { useTranslation } from 'react-i18next';

/**
 * Atribución obligatoria de las fotos de la Fundación CNSE (CC BY-NC-SA 3.0).
 * `children`: lo que va antes en el pie (en la barra lateral, el selector de lengua).
 */
export function Attribution({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <footer className="site-footer">
      {children}
      <p className="attribution">
        {t('attribution.signImages')}{' '}
        <a href="https://www.fundacioncnse.org/educa/bancolse/" target="_blank" rel="noopener noreferrer">Fundación CNSE</a>,{' '}
        <a href={licenseUrl(CNSE_LICENSE, currentLocale())} target="_blank" rel="noopener noreferrer license">
          CC BY-NC-SA 3.0
        </a>
        {' · '}
        <Link to="/creditos">{t('attribution.creditsAndLicenses')}</Link>
      </p>
    </footer>
  );
}
