import { Link } from 'react-router-dom';
import { CNSE_LICENSE, licenseUrl } from '../content/licenses';
import { currentLocale } from '../i18n';
import { useTranslation } from 'react-i18next';

/** Atribución de una lista de miniaturas (cada foto completa lleva la suya). */
export function PhotoCredit() {
  const { t } = useTranslation();
  return (
    <p className="photo-credit">
      {t('attribution.photos')}{' '}
      <a href="https://www.fundacioncnse.org/educa/bancolse/" target="_blank" rel="noopener noreferrer">
        Fundación CNSE · Banco de imágenes y signos LSE
      </a>
      {' · '}
      <a href={licenseUrl(CNSE_LICENSE, currentLocale())} target="_blank" rel="noopener noreferrer license">
        CC BY-NC-SA 3.0
      </a>
      {' · '}
      <Link to="/creditos">{t('attribution.credits')}</Link>
    </p>
  );
}
