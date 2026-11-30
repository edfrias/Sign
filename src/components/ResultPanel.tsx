import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { Sign } from '../content/types';
import type { QuestionKind } from '../quiz/buildQuiz';
import { SignDescriptionList, SignMedia } from './SignCard';
import { CheckIcon, CloseIcon } from './icons';

/** Línea de explicación bajo «¡Correcto!» o «Casi». */
function resultDetail(t: TFunction, correct: boolean, sign: Sign, kind: QuestionKind, comesBack: boolean) {
  const gloss = sign.gloss;
  if (correct) return t('result.correctDetail', { gloss });
  const why = kind === 'recall' ? t('result.recallDetail', { gloss }) : t('result.recognizeDetail', { gloss });
  return comesBack ? `${why} ${t('result.comesBack')}` : why;
}

/** Texto de una línea con lo que ha pasado: también es lo que se anuncia al lector de pantalla. */
export function resultMessage(t: TFunction, correct: boolean, sign: Sign, kind: QuestionKind, comesBack: boolean) {
  const title = correct ? t('result.correct') : `${t('result.almost')}.`;
  return `${title} ${resultDetail(t, correct, sign, kind, comesBack)}`;
}

/**
 * Panel inferior tras responder, común a «reconocer» y «recordar»: ✓ o ✕ con texto (nunca solo color),
 * una línea de explicación, «Continuar» y, si se ha fallado, «Ver signo» para repasarlo en el momento.
 */
export function ResultPanel({
  correct,
  sign,
  kind,
  comesBack,
  onContinue,
}: {
  correct: boolean;
  sign: Sign;
  kind: QuestionKind;
  comesBack: boolean;
  onContinue: () => void;
}) {
  const { t } = useTranslation();
  const [showSign, setShowSign] = useState(false);
  const continueRef = useRef<HTMLButtonElement>(null);

  // El botón pulsado queda desactivado: el foco pasa a «Continuar» para seguir con el teclado
  useEffect(() => continueRef.current?.focus(), []);

  const detail = resultDetail(t, correct, sign, kind, comesBack);
  return (
    <section className={`result-panel ${correct ? 'is-correct' : 'is-wrong'}`} aria-labelledby="resultado-titulo">
      <div className="result-inner">
        {showSign && (
          <div className="result-sign">
            <SignMedia sign={sign} handZoom />
            <SignDescriptionList sign={sign} />
          </div>
        )}
        <div className="result-row">
          <div className="result-text">
            <h2 id="resultado-titulo" className="result-title">
              <span className="result-icon">{correct ? <CheckIcon /> : <CloseIcon />}</span>
              {correct ? t('result.correct') : t('result.almost')}
            </h2>
            <p>{detail}</p>
          </div>
          <div className="result-actions">
            {!correct && (
              <button type="button" className="button" aria-expanded={showSign} onClick={() => setShowSign((v) => !v)}>
                {showSign ? t('result.hideSign') : t('result.showSign')}
              </button>
            )}
            <button ref={continueRef} type="button" className="button primary" onClick={onContinue}>
              {t('result.continue')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
