import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { languages } from '../content/loader';
import { useLanguage } from '../state/LanguageContext';
import { nextLesson, reviewMinutes } from '../progress/today';
import { CameraIcon, HandIcon, ReviewIcon } from '../components/icons';
import { HandZoom } from '../components/HandZoom';
import { GoalRing, StreakChip } from '../components/GoalRing';
import { markWelcomed, useDailyProgress, useGoal, useWelcomed } from '../progress/useStudy';

/** Hoy: la portada. Una acción principal (seguir con la lección) y, al lado, repaso y cámara. */
export function TodayPage() {
  const { lang, setLang, content } = useLanguage();
  const { t } = useTranslation();
  const completed = useLiveQuery(
    async () => new Set((await db.progress.where('lang').equals(lang).toArray()).map((p) => p.lessonId)),
    [lang],
  );
  const dueCount = useLiveQuery(
    () => db.reviews.where('due').belowOrEqual(Date.now()).filter((r) => r.lang === lang).count(),
    [lang],
  );
  const hasStatic = content.signs.some((s) => s.kind === 'static');
  const [goal] = useGoal();
  const daily = useDailyProgress(goal);
  const welcomed = useWelcomed();
  const [introDismissed, setIntroDismissed] = useState(false);
  // Primera vez (sin progreso guardado): la app se ve entera y, arriba, la invitación a configurarla
  const showIntro = welcomed === false && !introDismissed;

  return (
    <>
      <header className="page-head today-head">
        <h1>{t('today.title')}</h1>
        {daily && <StreakChip count={daily.count} />}
        {/* En escritorio la lengua se elige en la barra lateral */}
        <label className="today-lang">
          <span className="visually-hidden">{t('signLanguage.label')}</span>
          <select value={lang} onChange={(e) => setLang(e.target.value)}>
            {languages.map((l) => (
              <option key={l.id} value={l.id}>{l.short}</option>
            ))}
          </select>
        </label>
      </header>

      {showIntro && (
        <StartIntro
          onDismiss={() => {
            markWelcomed();
            setIntroDismissed(true);
          }}
        />
      )}

      {daily && (
        <section className="goal" aria-labelledby="hoy-meta">
          <GoalRing fraction={daily.fraction} done={daily.todayDone} />
          <div>
            <h2 id="hoy-meta" className="goal-title">{t('today.goalTitle')}</h2>
            <p className="goal-text">
              {daily.todayDone
                ? t('today.goalDone', { minutes: daily.minutes, goal })
                : t('today.goalProgress', { minutes: Math.min(daily.minutes, goal), goal })}
              <span className="muted">{t('today.goalCounts')}</span>
            </p>
          </div>
          <Link to="/tu#tu-lengua" className="goal-change" aria-label={t('today.changeGoal')}>{t('today.change')}</Link>
        </section>
      )}

      {/* Hasta que se lea el progreso no se sabe qué lección toca: mejor vacío que un salto */}
      {completed && <ContinueCard completed={completed} />}

      <div className="today-cards">
        <section className="card today-card" aria-labelledby="hoy-repaso">
          <h2 id="hoy-repaso" className="today-card-title"><ReviewIcon /> {t('today.review')}</h2>
          {dueCount ? (
            <>
              <p>
                <strong>{t('today.due', { count: dueCount })}</strong>
                <span className="muted">{t('today.aboutMinutes', { minutes: reviewMinutes(dueCount) })}</span>
              </p>
              <Link to="/repaso" className="button">{t('today.doReview')}</Link>
            </>
          ) : (
            <p className="muted">{t('today.nothingDue')}</p>
          )}
        </section>

        {hasStatic && (
          <section className="card today-card" aria-labelledby="hoy-camara">
            <h2 id="hoy-camara" className="today-card-title"><CameraIcon /> {t('today.camera')}</h2>
            <p className="muted">{t('today.cameraText')}</p>
            <Link to="/practica" className="button">{t('today.cameraButton')}</Link>
          </section>
        )}
      </div>
    </>
  );
}

/** Primera visita: invita a elegir lengua y ritmo sin cerrar el paso al resto de la app. */
function StartIntro({ onDismiss }: { onDismiss: () => void }) {
  const { t } = useTranslation();
  return (
    <section className="intro" aria-labelledby="hoy-intro">
      <span className="intro-icon" aria-hidden="true"><HandIcon /></span>
      <div className="intro-body">
        <h2 id="hoy-intro" className="intro-title">{t('today.introTitle')}</h2>
        <p className="muted">{t('today.introText')}</p>
      </div>
      <div className="intro-actions">
        <Link to="/bienvenida" className="button primary">{t('today.introChoose')}</Link>
        <button type="button" className="intro-dismiss" onClick={onDismiss}>{t('today.introDismiss')}</button>
      </div>
    </section>
  );
}

function ContinueCard({ completed }: { completed: ReadonlySet<string> }) {
  const { content } = useLanguage();
  const { t } = useTranslation();
  const next = nextLesson(content.units, completed);

  if (!next) {
    return (
      <section className="continue" aria-labelledby="hoy-continua">
        <p className="label continue-kicker">{t('today.courseDone')}</p>
        <h2 id="hoy-continua" className="continue-title">{t('today.allLessonsDone')}</h2>
        <p className="continue-meta">{t('today.allLessonsText')}</p>
        <Link to="/aprender" className="button continue-button">{t('today.seeLessons')}</Link>
      </section>
    );
  }

  const { unit, lesson, lessonIndex, unitDone, started } = next;
  const total = unit.lessons.length;
  // Primer signo de la lección con la mano localizada, para el recorte
  const preview = lesson.signIds.map((id) => content.signById.get(id)).find((s) => s?.handFocus && s.media?.image);
  return (
    <section className="continue" aria-labelledby="hoy-continua">
      {preview && (
        <figure className="continue-figure">
          <HandZoom sign={preview} />
          {preview.media?.credit && (
            <figcaption>
              {preview.media.credit.split(' · ')[0]}
              {preview.media.license && ` · ${preview.media.license}`}
            </figcaption>
          )}
        </figure>
      )}
      <p className="label continue-kicker">{started ? t('today.continue') : t('today.startHere')}</p>
      <h2 id="hoy-continua" className="continue-title">{lesson.title}</h2>
      <p className="continue-meta">
        {t('today.lessonMeta', {
          unit: unit.title,
          index: lessonIndex + 1,
          total,
          signs: t('path.signs', { count: lesson.signIds.length }),
        })}
      </p>
      <div className="continue-progress">
        <progress value={unitDone} max={total} aria-labelledby="hoy-unidad" />
        <span id="hoy-unidad">{t('today.unitProgress', { done: unitDone, count: total })}</span>
      </div>
      <Link to={`/leccion/${lesson.id}`} className="button continue-button">
        {started ? t('today.keepLearning') : t('today.start')}
      </Link>
    </section>
  );
}
