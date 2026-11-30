import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { importProgress, readAllProgress } from '../db/actions';
import {
  BackupError,
  MAX_BACKUP_BYTES,
  backupCounts,
  backupDateStamp,
  buildBackup,
  parseBackup,
  type Backup,
  type BackupData,
} from '../db/backup';
import { intlLocale } from '../i18n';

/** Descargar e importar una copia del progreso (todo vive solo en este navegador). */
export function BackupPanel() {
  const { t } = useTranslation();
  /** «2 lecciones completadas, 5 signos en repaso…», en el idioma de la interfaz */
  const describe = (b: BackupData) => {
    const n = backupCounts(b);
    return [
      t('backup.summary.lessons', { count: n.lessons }),
      t('backup.summary.reviews', { count: n.reviews }),
      t('backup.summary.letters', { count: n.letters }),
      ...(n.days ? [t('backup.summary.days', { count: n.days })] : []),
    ].join(', ');
  };
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function download() {
    setError('');
    const backup = buildBackup(await readAllProgress());
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = t('backup.fileName', { date: backupDateStamp() });
    a.click();
    URL.revokeObjectURL(url);
    setMessage(t('backup.downloaded', { summary: describe(backup) }));
  }

  async function choose(file: File | undefined) {
    setMessage('');
    setError('');
    setPending(null);
    if (!file) return;
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new BackupError('tooBig');
      setPending(parseBackup(await file.text()));
    } catch (e) {
      setError(e instanceof BackupError ? t(`backup.errors.${e.code}`) : t('backup.errors.unreadable'));
    } finally {
      if (fileRef.current) fileRef.current.value = ''; // permite elegir el mismo fichero otra vez
    }
  }

  async function confirmImport() {
    if (!pending) return;
    setBusy(true);
    try {
      await importProgress(pending);
      setMessage(t('backup.imported'));
      setPending(null);
    } catch {
      setError(t('backup.errors.saveFailed'));
    } finally {
      setBusy(false);
    }
  }

  const exportedOn = pending?.exportedAt
    ? new Date(pending.exportedAt).toLocaleDateString(intlLocale(), { day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  return (
    <section className="backup" aria-labelledby="backup-title">
      <h3 id="backup-title">{t('backup.title')}</h3>
      <p className="muted">{t('backup.intro')}</p>
      <div className="actions">
        <button type="button" className="button" onClick={download}>{t('backup.download')}</button>
        <button type="button" className="button" onClick={() => fileRef.current?.click()}>{t('backup.import')}</button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="visually-hidden"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => void choose(e.target.files?.[0])}
        />
      </div>

      {pending && (
        <div className="backup-confirm">
          <p>
            {exportedOn
              ? t('backup.confirmDated', { date: exportedOn, summary: describe(pending) })
              : t('backup.confirm', { summary: describe(pending) })}
          </p>
          <div className="actions">
            <button type="button" className="button primary" disabled={busy} onClick={confirmImport} autoFocus>
              {t('backup.importAndMerge')}
            </button>
            <button type="button" className="button" disabled={busy} onClick={() => setPending(null)}>{t('backup.cancel')}</button>
          </div>
        </div>
      )}
      <p role="status" className="backup-status">{message}</p>
      <p role="alert" className="backup-error">{error}</p>
    </section>
  );
}
