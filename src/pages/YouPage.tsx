import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { languages } from '../content/loader';
import { languageSummary } from '../content/summary';
import { dayKey } from '../progress/activity';
import { useDailyProgress, useGoal } from '../progress/useStudy';
import { GoalChoice } from '../components/GoalChoice';
import { useLanguage } from '../state/LanguageContext';
import { SOUND_KEY, useStoredBoolean } from '../state/preferences';
import { BackupPanel } from '../components/BackupPanel';
import { StorageDetails } from '../components/StorageDetails';
import { LOCALES, currentLocale, setLocale, signLanguageLabel } from '../i18n';

/** Tú: resumen, lengua, idioma de la app, ajustes de cámara, datos y créditos. */
export function YouPage() {
  const { t } = useTranslation();
  const { lang, setLang } = useLanguage();
  const [sound, setSound] = useStoredBoolean(SOUND_KEY, true);
  const [goal, setGoal] = useGoal();
  const daily = useDailyProgress(goal);
  const locale = currentLocale();

  const stats = useLiveQuery(async () => {
    const [lessons, signs] = await Promise.all([
      db.progress.where('lang').equals(lang).toArray(),
      db.reviews.where('lang').equals(lang).count(),
    ]);
    return { signs, lessons: lessons.length, lessonDays: lessons.map((l) => dayKey(l.completedAt)) };
  }, [lang]);
  // Días de estudio: con al menos un minuto contado o con alguna lección completada (anteriores al reloj)
  const studyDays = new Set([...(daily?.studyDays ?? []), ...(stats?.lessonDays ?? [])]).size;
  const calibrated = useLiveQuery(async () => new Set(await db.templates.orderBy('signId').keys()).size);

  return (
    <>
      <header className="page-head">
        <h1>{t('you.title')}</h1>
        <p className="muted">{t('you.noAccount')}</p>
      </header>

      <section className="you-section" aria-labelledby="tu-resumen">
        <h2 id="tu-resumen">{t('you.summary')}</h2>
        <dl className="stats">
          <div className="stat">
            <dt>{t('you.signsLearned')}</dt>
            <dd>{stats?.signs ?? 0}</dd>
          </div>
          <div className="stat">
            <dt>{t('you.lessonsDone')}</dt>
            <dd>{stats?.lessons ?? 0}</dd>
          </div>
          <div className="stat">
            <dt>{t('you.studyDays')}</dt>
            <dd>{studyDays}</dd>
          </div>
          <div className="stat">
            <dt>{t('you.streak')}</dt>
            <dd>{daily?.count ?? 0}</dd>
          </div>
        </dl>
      </section>

      <section className="you-section" aria-labelledby="tu-lengua">
        <h2 id="tu-lengua">{t('you.languageAndGoal')}</h2>
        <fieldset className="choice-list">
          <legend className="visually-hidden">{t('you.signLanguageStudied')}</legend>
          {languages.map((l) => {
            const { count, onlyLetters, testing } = languageSummary(l.id);
            const { name, region } = signLanguageLabel(t, l);
            return (
              <label key={l.id} className="choice">
                <input type="radio" name="lengua" value={l.id} checked={l.id === lang} onChange={() => setLang(l.id)} />
                <span className="choice-text">
                  <strong>{name} ({l.short})</strong>
                  <span className="muted">
                    {t(onlyLetters ? 'signLanguage.letters' : 'signLanguage.signs', { count })} · {region}
                    {testing && ` · ${t('signLanguage.testing')}`}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>
        <fieldset className="choice-list goal-fieldset">
          <legend>{t('you.dailyGoal')}</legend>
          <GoalChoice name="meta-tu" value={goal} onChange={setGoal} />
          <p className="muted small">{t('you.dailyGoalHelp')}</p>
        </fieldset>
      </section>

      <section className="you-section" aria-labelledby="tu-idioma">
        <h2 id="tu-idioma">{t('uiLanguage.title')}</h2>
        <fieldset className="choice-list">
          <legend className="visually-hidden">{t('uiLanguage.title')}</legend>
          {LOCALES.map((l) => (
            <label key={l.id} className="choice">
              <input type="radio" name="idioma" value={l.id} checked={l.id === locale} onChange={() => setLocale(l.id)} />
              <span className="choice-text">
                {/* Cada idioma se nombra en sí mismo, y el lector de pantalla lo pronuncia en ese idioma */}
                <strong lang={l.id}>{l.name}</strong>
              </span>
            </label>
          ))}
        </fieldset>
        <p className="muted small">{t('uiLanguage.help')}</p>
      </section>

      <section className="you-section" aria-labelledby="tu-camara">
        <h2 id="tu-camara">{t('you.camera')}</h2>
        <label className="check-row">
          <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} />
          <span>
            {t('you.beeps')}
            <span className="muted small">{t('you.beepsNote')}</span>
          </span>
        </label>
        <p className="muted">
          {calibrated ? t('you.calibrated', { count: calibrated }) : t('you.notCalibrated')}{' '}
          {t('you.adjustIn')} <Link to="/practica">{t('you.cameraSettings')}</Link>.
        </p>
      </section>

      <section className="you-section" aria-labelledby="tu-datos">
        <h2 id="tu-datos">{t('you.privacy')}</h2>
        <p className="muted">{t('you.privacyText')}</p>
        <StorageDetails />
        <BackupPanel />
      </section>

      <section className="you-section" aria-labelledby="tu-creditos">
        <h2 id="tu-creditos">{t('you.credits')}</h2>
        <p className="muted">{t('you.creditsText')}</p>
        <Link to="/creditos" className="button">{t('attribution.creditsAndLicenses')}</Link>
      </section>
    </>
  );
}
