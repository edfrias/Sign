import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isStoragePersisted } from '../db/persist';

/** Qué guarda Sign en este navegador y para qué; y si el navegador lo protege de borrados. */
export function StorageDetails() {
  const { t } = useTranslation();
  const [persisted, setPersisted] = useState<boolean | null>(null);
  useEffect(() => {
    void isStoragePersisted().then(setPersisted);
  }, []);

  const items = [
    ['storage.progressTerm', 'storage.progressDesc'],
    ['storage.calibrationTerm', 'storage.calibrationDesc'],
    ['storage.preferencesTerm', 'storage.preferencesDesc'],
    ['storage.cacheTerm', 'storage.cacheDesc'],
  ] as const;

  return (
    <div className="storage-details">
      <h3>{t('storage.detailsTitle')}</h3>
      <dl>
        {items.map(([term, desc]) => (
          <div key={term}>
            <dt>{t(term)}</dt>
            <dd>{t(desc)}</dd>
          </div>
        ))}
      </dl>
      <p className="muted">{t('storage.where')}</p>
      {persisted !== null && <p className="muted">{persisted ? t('storage.persisted') : t('storage.notPersisted')}</p>}
    </div>
  );
}
