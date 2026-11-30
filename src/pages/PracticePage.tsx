import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { DrawingUtils, HandLandmarker } from '@mediapipe/tasks-vision';
import { db } from '../db/db';
import { clearTemplates, replaceTemplates } from '../db/actions';
import { getHandLandmarker } from '../vision/handLandmarker';
import { getReferenceTemplates, type ReferenceResult } from '../vision/referenceTemplates';
import { averageVectors, normalizeHand, type Handedness } from '../vision/features';
import { TOLERANCE, evaluate, proximity, rankSigns, type Evaluation, type Proximity, type Tolerance } from '../vision/classifier';
import {
  CalibrationSession,
  IdleTracker,
  PracticeSession,
  type CalibrationCheck,
  type CalibrationSnapshot,
  type IdleState,
  type PracticeSnapshot,
} from '../vision/sessions';
import type { StoredTemplate } from '../db/db';
import { beep, unlockAudio } from '../vision/sound';
import { SOUND_KEY, useStoredBoolean } from '../state/preferences';
import { useLanguage } from '../state/LanguageContext';
import { SignDescriptionList, SignMedia } from '../components/SignCard';
import { HandZoom } from '../components/HandZoom';
import { useStudyClock } from '../progress/useStudy';

/**
 * Suavizado por tiempo, no por número de fotogramas: a 1 fps, 8 fotogramas serían 8 s mezclando
 * la letra anterior con la nueva.
 */
const SMOOTHING_MS = 300;
/** Para guardar una calibración, la letra pedida debe estar entre las N referencias más parecidas. */
const CALIBRATION_TOP_N = 3;
const TOLERANCE_KEY = 'sign.tolerance';
// «Exigencia» (practice.toleranceLevels): cuánto se parece tu mano antes de darla por buena;
// internamente, la tolerancia del clasificador.
/** «¡Así!» solo cuando ya llevas este tramo de la barra: antes sería un elogio sin resultado. */
const HOLD_PRAISE = 0.2;

/** Icono de acierto (trazo único, hereda el color del texto). */
function CheckIcon() {
  return (
    <svg className="band-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4.5 12.5l5 5L19.5 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function cameraError(t: TFunction, e: unknown): string {
  const name = e instanceof DOMException ? e.name : '';
  if (name === 'NotAllowedError') return t('practice.errors.blocked');
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return t('practice.errors.notFound');
  if (name === 'NotReadableError') return t('practice.errors.busy');
  return t('practice.errors.unknown', { message: (e as Error)?.message ?? t('practice.errors.unknownMessage') });
}

type Status = 'idle' | 'loading' | 'running' | 'error';
type Session = { kind: 'practice'; s: PracticeSession } | { kind: 'calibrate'; s: CalibrationSession };

function loadTolerance(): Tolerance {
  try {
    const v = localStorage.getItem(TOLERANCE_KEY);
    if (v && v in TOLERANCE) return v as Tolerance;
  } catch {
    /* sin almacenamiento */
  }
  return 'normal';
}

/** La lista de signos empezando por `startId` y dando la vuelta. */
function rotate(ids: string[], startId?: string) {
  const i = Math.max(0, startId ? ids.indexOf(startId) : 0);
  return [...ids.slice(i), ...ids.slice(0, i)];
}

export function PracticePage() {
  const { lang, content } = useLanguage();
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const staticSigns = useMemo(() => content.signs.filter((s) => s.kind === 'static'), [content]);
  const staticIds = useMemo(() => staticSigns.map((s) => s.id), [staticSigns]);
  const startId = staticIds.includes(params.get('signo') ?? '') ? params.get('signo')! : staticIds[0];
  const gloss = (id?: string) => (id ? content.signById.get(id)?.gloss ?? id : '');

  // Plantillas: referencias de las fotos + calibración propia
  const [refs, setRefs] = useState<ReferenceResult | null>(null);
  const [refsError, setRefsError] = useState('');
  useEffect(() => {
    setRefs(null);
    getReferenceTemplates(lang, content.signs)
      .then(setRefs)
      .catch((e: Error) => setRefsError(e.message));
  }, [lang, content]);
  const userTemplates = useLiveQuery(() => db.templates.toArray(), []);
  const calibratedIds = useMemo(() => new Set(userTemplates?.map((t) => t.signId)), [userTemplates]);
  const templates = useMemo(() => [...(refs?.templates ?? []), ...(userTemplates ?? [])], [refs, userTemplates]);

  const [tolerance, setToleranceState] = useState<Tolerance>(loadTolerance);
  const setTolerance = (t: Tolerance) => {
    setToleranceState(t);
    try {
      localStorage.setItem(TOLERANCE_KEY, t);
    } catch {
      /* sin persistencia */
    }
  };
  const [sound, setSound] = useStoredBoolean(SOUND_KEY, true);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const [handVisible, setHandVisible] = useState(false);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [guess, setGuess] = useState<string | undefined>();
  const [practice, setPractice] = useState<PracticeSnapshot | null>(null);
  const [calibration, setCalibration] = useState<CalibrationSnapshot | null>(null);
  const [roundIds, setRoundIds] = useState<string[]>([]);
  const sessionTotal = roundIds.length;
  const [idle, setIdle] = useState<IdleState>('active');
  /** Aviso en la página cuando la sesión terminó sola (p. ej. nadie delante de la cámara) */
  const [notice, setNotice] = useState('');
  const idleTracker = useRef(new IdleTracker());

  const session = useRef<Session | null>(null);
  // Lo que lee el bucle de la cámara sin reiniciarse
  const refTemplates = refs?.templates ?? [];
  const live = useRef({ templates, refTemplates, tolerance, sound });
  live.current = { templates, refTemplates, tolerance, sound };

  const play = (tone: Parameters<typeof beep>[0]) => live.current.sound && beep(tone);

  /**
   * Antes de guardar una calibración: la letra pedida debe estar entre las más parecidas de las
   * fotos de referencia. Si no hay referencia para esa letra, se acepta.
   */
  const checkCalibration: CalibrationCheck = (signId, vectors) => {
    const refsNow = live.current.refTemplates;
    if (!refsNow.some((t) => t.signId === signId)) return true;
    const ranking = rankSigns(averageVectors(vectors), refsNow);
    const position = ranking.findIndex((m) => m.signId === signId);
    return position >= 0 && position < CALIBRATION_TOP_N;
  };

  // Borrar la calibración se puede deshacer durante unos segundos (mejor que pedir confirmación)
  const [deleted, setDeleted] = useState<StoredTemplate[] | null>(null);
  const undoTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(undoTimer.current), []);
  async function deleteCalibration() {
    const rows = await db.templates.toArray();
    await clearTemplates();
    setDeleted(rows);
    window.clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setDeleted(null), 8000);
  }
  async function undoDelete() {
    window.clearTimeout(undoTimer.current);
    if (deleted?.length) await db.templates.bulkPut(deleted);
    setDeleted(null);
  }

  /** `ids`: una ronda con solo esas letras (p. ej. repetir las saltadas). Si no, todas desde `fromId`. */
  function startSession(kind: Session['kind'], fromId = startId, ids?: string[]) {
    unlockAudio(); // este clic es el último gesto necesario
    const order = ids?.length ? ids : rotate(staticIds, fromId);
    setRoundIds(order);
    setNotice('');
    setIdle('active');
    idleTracker.current = new IdleTracker();
    session.current =
      kind === 'practice'
        ? { kind, s: new PracticeSession(order) }
        : { kind, s: new CalibrationSession(order, undefined, checkCalibration) };
    setPractice(kind === 'practice' ? session.current.s.snapshot() as PracticeSnapshot : null);
    setCalibration(kind === 'calibrate' ? session.current.s.snapshot() as CalibrationSnapshot : null);
    if (status !== 'running') setStatus('loading');
  }

  function stopSession() {
    session.current = null;
    setPractice(null);
    setCalibration(null);
  }

  /** Terminar: cierra la sesión y la cámara y devuelve el foco al botón de empezar. */
  function endSession() {
    stopSession();
    setStatus('idle');
    requestAnimationFrame(() => startButtonRef.current?.focus());
  }
  const endSessionRef = useRef(endSession);
  endSessionRef.current = endSession;

  // Modo práctica: la sesión ocupa la pantalla. Se bloquea el scroll de la página y el foco
  // pasa al propio panel (no a un botón, para que Espacio siga sirviendo para saltar).
  const focusMode = !!(practice || calibration);
  // Tiempo de estudio: cuenta con la sesión en marcha, sin exigir tocar nada (manos libres)
  useStudyClock(focusMode && status === 'running', true);
  const stageRef = useRef<HTMLDivElement>(null);
  const startButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!focusMode) return;
    document.documentElement.classList.add('practice-focus');
    stageRef.current?.focus();
    return () => document.documentElement.classList.remove('practice-focus');
  }, [focusMode]);

  /** Mantiene Tab dentro del panel mientras está a pantalla completa. */
  function trapFocus(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'Tab') return;
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]')];
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && (document.activeElement === first || document.activeElement === e.currentTarget)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  // Teclado durante la sesión: Esc termina; Espacio salta la letra (salvo sobre un botón o control,
  // donde Espacio conserva su función normal).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && session.current) {
        e.preventDefault();
        endSessionRef.current();
        return;
      }
      if (e.code !== 'Space' || session.current?.kind !== 'practice') return;
      const el = e.target as HTMLElement | null;
      if (el?.closest('button, a, input, select, textarea, [contenteditable="true"]')) return;
      e.preventDefault();
      if (session.current.s.skip(performance.now())) play('skip');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const cameraActive = status === 'loading' || status === 'running';

  useEffect(() => {
    if (!cameraActive) return;
    let stream: MediaStream | null = null;
    let raf = 0;
    let stopped = false;
    const buffer: { t: number; vec: number[] }[] = [];
    let lastTime = -1;

    (async () => {
      try {
        const [landmarker, media] = await Promise.all([
          getHandLandmarker('VIDEO'),
          navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false }),
        ]);
        stream = media;
        if (stopped) {
          media.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current!;
        video.srcObject = media;
        // Cámara desconectada a mitad de sesión (USB, permiso retirado, otra app): avisar y dejar reintentar
        media.getVideoTracks()[0]?.addEventListener('ended', () => {
          if (stopped) return;
          setError(t('practice.errors.disconnected'));
          setStatus('error');
        });
        await video.play();
        setStatus('running');
        loop(landmarker, video);
      } catch (e) {
        if (stopped) return;
        setError(cameraError(t, e));
        setStatus('error');
      }
    })();

    function loop(landmarker: HandLandmarker, video: HTMLVideoElement) {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const draw = ctx ? new DrawingUtils(ctx) : null;

      const tick = () => {
        if (stopped) return;
        if (video.currentTime !== lastTime && video.videoWidth) {
          lastTime = video.currentTime;
          const now = performance.now();
          const res = landmarker.detectForVideo(video, now);

          if (canvas && ctx && draw) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            for (const hand of res.landmarks) {
              draw.drawConnectors(hand, HandLandmarker.HAND_CONNECTIONS, { color: '#58a6ff', lineWidth: 3 });
              draw.drawLandmarks(hand, { color: '#f0f6fc', lineWidth: 1, radius: 3 });
            }
          }

          const hand = res.landmarks[0];
          const side = res.handedness[0]?.[0]?.categoryName as Handedness | undefined;
          const vec = hand && side ? normalizeHand(hand, side) : null;
          if (vec) {
            buffer.push({ t: now, vec });
            while (buffer.length > 1 && buffer[0]!.t < now - SMOOTHING_MS) buffer.shift();
          } else {
            buffer.length = 0;
          }
          const smooth = vec ? averageVectors(buffer.map((b) => b.vec)) : null;
          const { templates: tpl, tolerance: tol } = live.current;
          setHandVisible(!!vec);
          setGuess(smooth && tpl.length ? rankSigns(smooth, tpl)[0]?.signId : undefined);

          const sess = session.current;
          if (sess) {
            const idleState = idleTracker.current.update(now, !!vec);
            setIdle(idleState);
            if (idleState === 'abandoned') {
              // Nadie delante de la cámara desde hace minutos: se apaga por privacidad y batería
              setNotice(t('practice.abandoned'));
              endSessionRef.current();
              return;
            }
          }
          if (sess?.kind === 'practice') {
            const target = sess.s.snapshot().signId;
            const ev = smooth && target && tpl.length ? evaluate(smooth, tpl, target, TOLERANCE[tol]) : null;
            const event = sess.s.update(now, !!vec, !!ev?.correct);
            if (event === 'success') play('ok');
            if (event === 'skipped') play('skip');
            if (event === 'finished') play('done');
            setEvaluation(ev);
            setPractice({ ...sess.s.snapshot() });
          } else if (sess?.kind === 'calibrate') {
            const event = sess.s.update(now, vec);
            if (event?.type === 'captured') {
              void replaceTemplates(event.signId, event.vectors);
              play('saved');
            }
            if (event?.type === 'rejected') play('skip');
            if (event?.type === 'finished') play('done');
            setEvaluation(null);
            setCalibration({ ...sess.s.snapshot() });
          } else {
            setEvaluation(null);
          }
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      setHandVisible(false);
      setEvaluation(null);
      setGuess(undefined);
    };
  }, [cameraActive]); // eslint-disable-line react-hooks/exhaustive-deps

  if (staticSigns.length === 0) return <p>{t('practice.noStatic')}</p>;

  const active = practice ?? calibration;
  const targetId = active?.signId ?? startId;
  const target = targetId ? content.signById.get(targetId) : undefined;
  const refsReady = !!refs;

  // Texto y barra del panel de la cámara. Un solo mensaje cada vez, coherente con lo que mide la app.
  const letter = gloss(targetId);
  const near: Proximity | null =
    practice?.phase === 'signing' && handVisible ? proximity(evaluation?.target?.distance, TOLERANCE[tolerance]) : null;
  let headline = '';
  let flashText = '';
  let progress = 0;
  let flash: 'ok' | 'skip' | 'saved' | null = null;
  if (practice) {
    if (practice.phase === 'signing') {
      const lookalike = evaluation?.best && evaluation.best.signId !== practice.signId ? gloss(evaluation.best.signId) : '';
      headline = !handVisible
        ? t('practice.showHand')
        : evaluation?.correct && practice.hold >= HOLD_PRAISE ? t('practice.holdIt')
        : evaluation?.correct ? t('practice.almostHold')
        : lookalike ? t('practice.looksLike', { letter: lookalike })
        : near === 'cerca' ? t('practice.nearAdjust')
        : t('practice.tryAgain');
      progress = practice.hold;
    } else if (practice.phase === 'success') {
      flash = 'ok';
      flashText = t('practice.wellDone', { letter });
    } else if (practice.phase === 'skipped') {
      flash = 'skip';
      flashText = t('practice.skipped', { letter });
    }
  } else if (calibration) {
    const p = calibration.phase;
    headline =
      p === 'preparing' ? t('practice.calibPrepare', { letter })
      : p === 'waiting' ? (handVisible ? t('practice.calibHold', { letter }) : t('practice.showHand'))
      : p === 'capturing' ? t('practice.calibRecording', { letter })
      : '';
    progress = calibration.progress;
    if (p === 'saved') {
      flash = 'saved';
      flashText = t('practice.calibSaved', { letter });
    } else if (p === 'rejected') {
      // Mismo tratamiento que un salto: ámbar y foto modelo resaltada para comparar
      flash = 'skip';
      flashText = calibration.givingUp
        ? t('practice.calibGivingUp', { letter })
        : t('practice.calibRetry', { letter });
    }
  }

  // Nadie a la vista desde hace un rato: la sesión espera, y sigue sola en cuanto vuelve la mano
  const away = idle === 'idle' && !flash && active?.phase !== 'finished';
  if (away) headline = t('practice.stillThere');

  const finished = active?.phase === 'finished';
  const okCount = practice ? [...practice.results.values()].filter((r) => r === 'ok').length : 0;
  const skippedIds = practice ? [...practice.results].filter(([, r]) => r === 'skipped').map(([id]) => id) : [];
  const skippedGlosses = skippedIds.map((id) => gloss(id));

  // Lo que oye un lector de pantalla: solo cambia con hechos (letra nueva, acierto, salto, fin),
  // no con cada fotograma
  const announcement =
    status !== 'running' || !active ? ''
    : finished
      ? practice
        ? t('practice.announceRoundDone', { ok: okCount, total: practice.results.size }) +
          (skippedGlosses.length ? t('practice.announceStruggled', { letters: skippedGlosses.join(', ') }) : '')
        : t('practice.announceCalibDone', { count: calibration?.saved.size ?? 0 })
    : away ? headline
    : flash ? flashText
    : practice ? t('practice.announceLetter', { letter, index: practice.index + 1, total: sessionTotal })
    : calibration?.phase === 'preparing'
      ? t('practice.announceCalibPrepare', { letter, index: calibration.index + 1, total: sessionTotal })
    : '';

  // Línea de estado bajo la cámara
  const statusLine = away
    ? t('practice.moreLight')
    : calibration && !finished
      ? t('practice.calibrating', { index: calibration.index + 1, total: sessionTotal }) +
        (handVisible ? '' : t('practice.noHandSuffix'))
      : !handVisible
        ? t('practice.noHand')
        : practice?.phase === 'signing'
          ? t('practice.skipIn', {
              proximity: t(`practice.proximity.${near ?? 'lejos'}`),
              seconds: Math.ceil(practice.remainingMs / 1000),
            })
          : guess ? t('practice.looksLike', { letter: gloss(guess) }) : t('practice.handDetected');

  return (
    <section className="practice">
      <h1>{t('practice.title')}</h1>
      <p className="muted">{t('practice.intro')}</p>

      <div className="practice-start">
        <button
          ref={startButtonRef}
          type="button"
          className="button primary practice-start-button"
          disabled={!refsReady}
          onClick={() => startSession('practice')}
        >
          {t('practice.start')} <span className="button-sub">{t('practice.startFrom', { letter: gloss(startId) })}</span>
        </button>
        <details className="practice-settings">
          <summary>{t('practice.settings')}</summary>
          <div className="practice-settings-body">
            <div className="practice-settings-row">
              <label>
                {t('practice.tolerance')}
                <select value={tolerance} onChange={(e) => setTolerance(e.target.value as Tolerance)} aria-describedby="exigencia-help">
                  {(Object.keys(TOLERANCE) as Tolerance[]).map((level) => (
                    <option key={level} value={level}>{t(`practice.toleranceLevels.${level}`)}</option>
                  ))}
                </select>
              </label>
              <label className="check">
                <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> {t('practice.sound')}
              </label>
            </div>
            <p id="exigencia-help" className="muted small">{t('practice.toleranceHelp')}</p>

            <div className="practice-settings-row">
              <button type="button" className="button" disabled={!refsReady} onClick={() => startSession('calibrate')}>
                {t('practice.calibrate')}
              </button>
              <span role="status" className="undo-status">{deleted && t('practice.calibrationDeleted')}</span>
              {deleted ? (
                <button type="button" className="button" onClick={undoDelete}>{t('practice.undo')}</button>
              ) : (
                calibratedIds.size > 0 && (
                  <button type="button" className="button" onClick={deleteCalibration}>
                    {t('practice.deleteCalibration', { count: calibratedIds.size })}
                  </button>
                )
              )}
            </div>
            <p className="muted small">{t('practice.calibrationHelp')}</p>
          </div>
        </details>
      </div>
      <div role="status">{notice && <p className="notice">{notice}</p>}</div>
      {!refsReady && !refsError && <p className="muted" role="status">{t('practice.preparingRefs')}</p>}
      {refsError && (
        <p role="alert">{t('practice.refsError', { error: refsError })}</p>
      )}

      <div className="practice-grid">
        {/* El mismo contenedor pasa a pantalla completa durante una sesión: así el <video> no se desmonta
            y no se pierde la imagen de la cámara. */}
        <div
          ref={stageRef}
          className={focusMode ? 'stage is-focus' : 'card stage'}
          role={focusMode ? 'dialog' : undefined}
          aria-modal={focusMode || undefined}
          aria-label={focusMode ? (practice ? t('practice.practiceRunning') : t('practice.calibrationRunning')) : undefined}
          tabIndex={focusMode ? -1 : undefined}
          onKeyDown={focusMode ? trapFocus : undefined}
        >
          <p className="visually-hidden" aria-live="polite" aria-atomic="true">{announcement}</p>
          {focusMode && (
            <div className="stage-bar">
              <span className="stage-count">
                {practice ? t('practice.practice') : t('practice.calibration')}
                {!finished && active && <> · <strong>{active.index + 1}</strong> {t('practice.countOf', { total: sessionTotal })}</>}
              </span>
              <button type="button" className="button stage-exit" onClick={endSession}>
                {t('practice.exit')} <kbd>Esc</kbd>
              </button>
            </div>
          )}
          <div className="stage-main">
          <div className={`camera ${flash ? `flash-${flash}` : ''}`}>
            <video ref={videoRef} playsInline muted aria-hidden="true" />
            <canvas ref={canvasRef} aria-hidden="true" />

            {status === 'running' && active && !finished && (
              <>
                <div className="camera-target" aria-hidden="true">{gloss(targetId)}</div>
                {/* Mensaje y barra de mantener en una sola banda: se llena de verde mientras mantienes el
                    signo, queda verde al acertar y ámbar al saltar. Cambia varias veces por segundo, así que
                    los lectores de pantalla oyen la región `announcement`, que solo cambia con los hechos. */}
                <div className={`camera-band ${flash ? `is-${flash}` : ''}`} aria-hidden="true">
                  <span className="camera-band-fill" style={{ transform: `scaleX(${flash ? 1 : progress})` }} aria-hidden="true" />
                  <span className="camera-band-text">
                    {(flash === 'ok' || flash === 'saved') && <CheckIcon />}
                    {flash ? flashText : headline}
                  </span>
                </div>
              </>
            )}

            {status === 'running' && finished && (
              <div className="camera-overlay round-end">
                {practice ? (
                  <>
                    <h2>{skippedIds.length === 0 ? t('practice.allValidated') : t('practice.roundDone')}</h2>
                    <p>
                      {t('practice.validated')} <strong>{okCount}</strong>{' '}
                      {t('practice.validatedOf', { count: practice.results.size })}
                      {skippedIds.length > 0 && t('practice.struggled', { letters: skippedGlosses.join(', ') })}
                    </p>
                    <div className="round-end-actions">
                      {skippedIds.length > 0 ? (
                        <button type="button" className="button primary" autoFocus onClick={() => startSession('practice', undefined, skippedIds)}>
                          {t('practice.repeatSkipped', { count: skippedIds.length })}
                        </button>
                      ) : (
                        <button type="button" className="button primary" autoFocus onClick={() => startSession('practice')}>
                          {t('practice.anotherRound')}
                        </button>
                      )}
                      <button type="button" className="button stage-exit" onClick={endSession}>{t('practice.back')}</button>
                    </div>
                    <p className="round-end-note">{t('practice.dailyTip')}</p>
                  </>
                ) : (
                  <>
                    <h2>{t('practice.calibrationDone')}</h2>
                    <p>{t('practice.savedLetters', { count: calibration?.saved.size ?? 0 })}</p>
                    <div className="round-end-actions">
                      <button type="button" className="button primary" autoFocus onClick={() => startSession('practice')}>
                        {t('practice.start')}
                      </button>
                      <button type="button" className="button stage-exit" onClick={endSession}>{t('practice.back')}</button>
                    </div>
                  </>
                )}
              </div>
            )}

            {status !== 'running' && (
              <div className="camera-overlay">
                {status === 'loading' ? (
                  <p>{t('practice.loadingCamera')}</p>
                ) : status === 'error' ? (
                  <>
                    <p role="alert">{error}</p>
                    <button type="button" className="button" onClick={() => setStatus('loading')}>
                      {t('practice.retry')}
                    </button>
                  </>
                ) : (
                  <div className="camera-setup">
                    <p className="camera-setup-title">{t('practice.beforeStart')}</p>
                    <ul>
                      <li>{t('practice.tipDistance')}</li>
                      <li>{t('practice.tipLight')}</li>
                      <li>{t('practice.tipHand')}</li>
                    </ul>
                    <button type="button" className="button" onClick={() => { unlockAudio(); setStatus('loading'); }}>
                      {t('practice.tryCamera')}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
          {/* Foto modelo junto a la cámara. Al saltar una letra se resalta: es el momento de comparar. */}
          {focusMode && target?.media?.image && !finished && (
            <figure className={`stage-model ${flash === 'skip' ? 'is-highlight' : ''}`}>
              <span className="stage-model-frame">
                <img src={target.media.image} alt={t('practice.modelOf', { letter: target.gloss })} />
                <HandZoom sign={target} className="media-zoom" />
              </span>
              <figcaption>{flash === 'skip' ? t('practice.thisIs', { letter }) : t('practice.model')}</figcaption>
            </figure>
          )}
          </div>

          {/* Las letras de la ronda: hechas con ✓, saltadas tachadas, la actual destacada */}
          {focusMode && !finished && active && roundIds.length > 1 && (
            <ol className="round-letters" aria-label={t('practice.roundLetters')}>
              {roundIds.map((id, i) => {
                const outcome = practice ? practice.results.get(id) : calibration?.saved.has(id) ? 'ok' : undefined;
                const current = i === active.index;
                return (
                  <li
                    key={id}
                    className={`${outcome ? `is-${outcome}` : ''} ${current ? 'is-current' : ''}`}
                    aria-current={current ? 'step' : undefined}
                  >
                    {outcome === 'ok' && <CheckIcon />}
                    {gloss(id)}
                    <span className="visually-hidden">
                      {outcome === 'ok' ? t('practice.srDone') : outcome === 'skipped' ? t('practice.srSkipped') : ''}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}

          {status === 'running' && !finished && (
            <div className="stage-status">
              <span className={focusMode ? '' : 'muted'}>{statusLine}</span>
              {!focusMode && (
                <button type="button" className="button" onClick={endSession}>
                  {t('practice.turnOff')}
                </button>
              )}
            </div>
          )}
          {focusMode && (
            <p className="stage-foot">
              {practice?.phase === 'signing' && (
                <>{t('practice.skipHint')}<span className="kbd-only">{t('practice.skipHintKey')}</span>. </>
              )}
              {t('practice.modelPhotos')}
            </p>
          )}
        </div>

        <div className="card side">
          <h2 id="letras-titulo" className="side-title">{t('practice.startWith')}</h2>
          {/* Fuera de la sesión: elegir letra cambia la que se ve aquí y por dónde empieza la práctica.
              Durante la sesión este panel queda tapado por el modo práctica. */}
          <ul className="letter-chips" aria-labelledby="letras-titulo">
            {staticIds.map((id) => {
              const current = id === startId;
              return (
                <li key={id}>
                  <button
                    type="button"
                    className={`chip-letter ${current ? 'current' : ''}`}
                    aria-current={current || undefined}
                    aria-label={`${gloss(id)}${calibratedIds.has(id) ? t('practice.calibratedSuffix') : ''}`}
                    onClick={() => setParams({ signo: id })}
                  >
                    {gloss(id)}{calibratedIds.has(id) && <sup aria-hidden="true">•</sup>}
                  </button>
                </li>
              );
            })}
          </ul>
          {target && (
            <>
              <h3 className="side-letter">{target.gloss}</h3>
              <SignMedia sign={target} />
              <SignDescriptionList sign={target} />
            </>
          )}

        </div>
      </div>
    </section>
  );
}
