import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { LanguageContent, Unit } from '../content/types';
import { useLanguage } from '../state/LanguageContext';
import { useCompletedLessons, useLearnedSigns } from '../progress/hooks';
import { LessonPath } from '../components/LessonPath';
import { isAlphabetUnit } from '../components/UnitRow';
import { ArrowLeftIcon, CameraIcon, CheckIcon, MoveIcon } from '../components/icons';

/** /aprender/:unitId — el camino de lecciones de una unidad; el alfabeto, además, como cuadrícula. */
export function UnitPage() {
  const { unitId = '' } = useParams();
  const { lang, content } = useLanguage();
  const { t } = useTranslation();
  const completed = useCompletedLessons(lang);
  const unit = content.units.find((u) => u.id === unitId);

  if (!unit) {
    return (
      <section className="hero">
        <h1>{t('unit.notFound')}</h1>
        <p className="muted">{t('unit.notFoundText', { language: content.language.short })}</p>
        <Link to="/aprender" className="button primary">{t('unit.seeUnits')}</Link>
      </section>
    );
  }
  if (!completed) return null;

  const done = unit.lessons.filter((l) => completed.has(l.id)).length;
  return (
    <>
      <Link to="/aprender" className="back-link"><ArrowLeftIcon /> {t('tabs.learn')}</Link>
      <header className="page-head">
        <h1>{unit.title}</h1>
        <p className="muted">{unit.description} · {t('unit.lessonsDone', { done, total: unit.lessons.length })}</p>
      </header>

      {isAlphabetUnit(content, unit) && <AlphabetGrid content={content} unit={unit} lang={lang} />}

      <section aria-labelledby="unidad-lecciones">
        <h2 id="unidad-lecciones" className="section-title">{t('unit.lessons')}</h2>
        <LessonPath unit={unit} completed={completed} />
      </section>
    </>
  );
}

type Filter = 'all' | 'static' | 'dynamic';
const FILTERS: Filter[] = ['all', 'static', 'dynamic'];

/** Las letras del alfabeto en cuadrícula de 5: aprendida, estática (se practica con cámara) o con movimiento. */
function AlphabetGrid({ content, unit, lang }: { content: LanguageContent; unit: Unit; lang: string }) {
  const { t } = useTranslation();
  const learned = useLearnedSigns(lang);
  const [filter, setFilter] = useState<Filter>('all');

  const letters = unit.lessons.flatMap((lesson) =>
    lesson.signIds.flatMap((id) => {
      const sign = content.signById.get(id);
      return sign ? [{ sign, lessonId: lesson.id }] : [];
    }),
  );
  const shown = letters.filter(({ sign }) => filter === 'all' || sign.kind === filter);
  const learnedCount = letters.filter(({ sign }) => learned?.has(sign.id)).length;
  const hasStatic = letters.some(({ sign }) => sign.kind === 'static');

  return (
    <section className="alphabet" aria-labelledby="letras-titulo">
      <div className="section-head">
        <div>
          <h2 id="letras-titulo" className="section-title">{t('unit.letters')}</h2>
          <p className="muted">{t('unit.lettersLearned', { learned: learnedCount, total: letters.length })}</p>
        </div>
        {hasStatic && (
          <Link to="/practica" className="button primary"><CameraIcon /> {t('unit.spellWithCamera')}</Link>
        )}
      </div>

      <div className="segmented" role="group" aria-label={t('unit.filterLetters')}>
        {FILTERS.map((f) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {t(`unit.filters.${f}`)}
          </button>
        ))}
      </div>

      <ul className="legend" aria-label={t('unit.legend')}>
        <li><span className="legend-icon is-ok"><CheckIcon /></span> {t('unit.legendLearned')}</li>
        <li><span className="legend-icon"><CameraIcon /></span> {t('unit.legendStatic')}</li>
        <li><span className="legend-icon"><MoveIcon /></span> {t('unit.legendDynamic')}</li>
      </ul>

      <ul className="letter-grid">
        {shown.map(({ sign, lessonId }) => {
          const isLearned = learned?.has(sign.id);
          const status = [
            isLearned ? t('unit.statusLearned') : t('unit.statusNotLearned'),
            sign.kind === 'static' ? t('unit.statusStatic') : t('unit.statusDynamic'),
          ].join(', ');
          return (
            <li key={sign.id}>
              <Link
                to={`/leccion/${lessonId}?signo=${encodeURIComponent(sign.id)}`}
                className={`letter-cell ${isLearned ? 'is-learned' : ''}`}
                aria-label={`${sign.gloss}: ${status}`}
              >
                <span className="letter-glyph">{sign.gloss}</span>
                <span className="letter-icons" aria-hidden="true">
                  {sign.kind === 'static' ? <CameraIcon /> : <MoveIcon />}
                  {isLearned && <span className="is-ok"><CheckIcon /></span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
