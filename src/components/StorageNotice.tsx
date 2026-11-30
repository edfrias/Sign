import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { STORAGE_NOTICE_KEY, useStoredBoolean } from '../state/preferences';
import { StorageIcon } from './icons';

/**
 * Aviso de lo que Sign guarda en el dispositivo, como los avisos de cookies pero sin pedir consentimiento:
 * todo es necesario para que la app funcione y nada sale del dispositivo. Va dentro del contenido
 * (no flotando) para no tapar nada; se cierra una vez y no vuelve.
 */
export function StorageNotice() {
  const { t } = useTranslation();
  const [seen, setSeen] = useStoredBoolean(STORAGE_NOTICE_KEY, false);
  if (seen) return null;

  const dismiss = (moveFocus: boolean) => {
    setSeen(true);
    // El botón desaparece: el foco pasa al contenido en vez de perderse
    if (moveFocus) requestAnimationFrame(() => document.getElementById('contenido')?.focus());
  };

  return (
    <section className="intro storage-notice" aria-labelledby="aviso-datos">
      <span className="intro-icon" aria-hidden="true"><StorageIcon /></span>
      <div className="intro-body">
        <p id="aviso-datos" className="storage-notice-title">{t('storage.noticeTitle')}</p>
        <p className="muted">{t('storage.noticeText')}</p>
      </div>
      <div className="intro-actions">
        <button type="button" className="button primary" onClick={() => dismiss(true)}>{t('storage.ok')}</button>
        <Link to="/tu#tu-datos" className="intro-dismiss" onClick={() => dismiss(false)}>{t('storage.details')}</Link>
      </div>
    </section>
  );
}
