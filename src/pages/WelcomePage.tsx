import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { signLanguageLabel } from '../i18n';
import { getContent, languages } from '../content/loader';
import { languageSummary } from '../content/summary';
import { useLanguage } from '../state/LanguageContext';
import { markWelcomed, useGoal } from '../progress/useStudy';
import { GoalChoice } from '../components/GoalChoice';
import { isAlphabetUnit } from '../components/UnitRow';

/** Empezar: elegir lengua y ritmo diario, y entrar en la primera lección. Se llega desde Hoy; sin cuenta. */
export function WelcomePage() {
  const { lang, setLang } = useLanguage();
  const { t } = useTranslation();
  const [goal, setGoal] = useGoal();
  const [chosen, setChosen] = useState(lang);
  const navigate = useNavigate();

  const content = getContent(chosen);
  const firstUnit = content.units[0];
  const firstLesson = firstUnit?.lessons[0];
  const startsWithAlphabet = !!firstUnit && isAlphabetUnit(content, firstUnit);

  function finish(to: string) {
    setLang(chosen);
    markWelcomed();
    navigate(to, { replace: true });
  }

  return (
    <section className="welcome">
      <header className="welcome-head">
        <img src="/icon.svg" alt="" width={56} height={56} />
        <h1>{t('welcome.title')}</h1>
        <p className="muted">{t('welcome.intro')}</p>
      </header>

      <fieldset className="choice-list">
        <legend className="welcome-legend">{t('welcome.whichLanguage')}</legend>
        {languages.map((l) => {
          const { count, onlyLetters, testing } = languageSummary(l.id);
          const { name, region } = signLanguageLabel(t, l);
          return (
            <label key={l.id} className="choice">
              <input type="radio" name="lengua-inicio" value={l.id} checked={chosen === l.id} onChange={() => setChosen(l.id)} />
              <span className="choice-text">
                <strong>{name} ({l.short})</strong>
                <span className="muted">
                  {t(onlyLetters ? 'signLanguage.letters' : 'signLanguage.signs', { count })} · {region}
                </span>
              </span>
              {testing && <span className="badge warn">{t('signLanguage.testing')}</span>}
            </label>
          );
        })}
      </fieldset>

      <fieldset className="choice-list">
        <legend className="welcome-legend">{t('welcome.howLong')}</legend>
        <GoalChoice name="meta-inicio" value={goal} onChange={setGoal} />
        <p className="muted small">{t('welcome.howLongHelp')}</p>
      </fieldset>

      <div className="welcome-actions">
        {firstLesson && (
          <button type="button" className="button primary welcome-start" onClick={() => finish(`/leccion/${firstLesson.id}`)}>
            {startsWithAlphabet ? t('welcome.startAlphabet') : t('welcome.startFirst')}
          </button>
        )}
      </div>
    </section>
  );
}
