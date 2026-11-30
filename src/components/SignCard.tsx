import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Sign, SignDescription } from '../content/types';
import { licenseUrl } from '../content/licenses';
import { currentLocale } from '../i18n';
import { HandZoom } from './HandZoom';
import { CompassIcon, FaceIcon, HandIcon, MoveIcon, PinIcon } from './icons';

const ICONS: Record<keyof SignDescription, ReactNode> = {
  handshape: <HandIcon />,
  orientation: <CompassIcon />,
  location: <PinIcon />,
  movement: <MoveIcon />,
  nonManual: <FaceIcon />,
};

/** Atribución exigida por la licencia: autoría, enlace a la fuente original y a la licencia. */
function Credit({ sign, noLink }: { sign: Sign; noLink?: boolean }) {
  const { t } = useTranslation();
  const media = sign.media;
  if (!media?.credit) return null;
  const licUrl = licenseUrl(media.license, currentLocale());
  return (
    <figcaption>
      {!noLink && sign.source?.startsWith('http') ? (
        <a href={sign.source} target="_blank" rel="noopener noreferrer" title={t('sign.originalPage')}>{media.credit}</a>
      ) : (
        media.credit
      )}
      {media.license && (
        <>
          {' · '}
          {licUrl ? <a href={licUrl} target="_blank" rel="noopener noreferrer license">{media.license}</a> : media.license}
        </>
      )}
      {' · '}
      <Link to="/creditos">{t('attribution.credits')}</Link>
    </figcaption>
  );
}

export function SignLinks({ sign }: { sign: Sign }) {
  const { t } = useTranslation();
  if (!sign.links?.length) return null;
  return (
    <p className="links">
      {t('sign.seeIn')}{' '}
      {sign.links.map((l, i) => (
        <span key={l.url}>
          {i > 0 && ' · '}
          <a href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>
        </span>
      ))}
    </p>
  );
}

/**
 * `hideAnswer`: en los quizzes, no revelar la glosa en textos alternativos ni enlaces.
 * `handZoom`: superpone el recorte ampliado de la mano (lección y quiz).
 * `view="hand"`: en lugar de la foto completa, solo el recorte de la mano, grande.
 */
export function SignMedia({
  sign,
  hideAnswer,
  handZoom,
  view = 'full',
}: {
  sign: Sign;
  hideAnswer?: boolean;
  handZoom?: boolean;
  view?: 'full' | 'hand';
}) {
  const { t } = useTranslation();
  const [slow, setSlow] = useState(false);
  const media = sign.media;
  const label = hideAnswer ? t('sign.toGuess') : t('sign.named', { gloss: sign.gloss });

  if (media?.video) {
    return (
      <figure className="media">
        <video
          key={media.video}
          src={media.video}
          poster={media.image}
          autoPlay
          loop
          muted
          playsInline
          ref={(el) => {
            if (el) el.playbackRate = slow ? 0.5 : 1;
          }}
          aria-label={t('sign.video', { label })}
        />
        <button type="button" className="chip" onClick={() => setSlow((s) => !s)}>
          {slow ? t('sign.normalSpeed') : t('sign.slower')}
        </button>
        <Credit sign={sign} noLink={hideAnswer} />
      </figure>
    );
  }
  if (media?.image && view === 'hand' && sign.handFocus) {
    return (
      <figure className="media media-hand">
        <span className="media-hand-frame" role="img" aria-label={t('sign.handDetail', { label })}>
          <HandZoom sign={sign} />
        </span>
        <Credit sign={sign} noLink={hideAnswer} />
      </figure>
    );
  }
  if (media?.image) {
    return (
      <figure className="media">
        <span className="media-frame">
          <img src={media.image} alt={label} loading="lazy" />
          {handZoom && <HandZoom sign={sign} className="media-zoom" />}
        </span>
        <Credit sign={sign} noLink={hideAnswer} />
      </figure>
    );
  }
  return (
    <div className="media media-empty" role="img" aria-label={t('sign.noVideoLabel', { label })}>
      <span aria-hidden="true">✋</span>
      <small>{t('sign.noVideoYet')}</small>
    </div>
  );
}

export function SignDescriptionList({ sign }: { sign: Sign }) {
  const { t } = useTranslation();
  const entries = (Object.entries(sign.description) as [keyof SignDescription, string | undefined][]).filter(([, v]) => v);
  if (entries.length === 0) {
    return sign.media ? <p className="muted desc">{t('sign.lookAtImage')}</p> : null;
  }
  return (
    <dl className="desc">
      {entries.map(([k, v]) => (
        <div key={k}>
          <dt>{ICONS[k]}{t(`sign.fields.${k}`)}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** "Variante 2", etc.: distingue signos distintos para la misma palabra. */
export function VariantLabel({ sign }: { sign: Sign }) {
  return sign.variant ? <span className="variant">· {sign.variant}</span> : null;
}

export function UnverifiedBadge({ sign }: { sign: Sign }) {
  const { t } = useTranslation();
  if (sign.verified !== false) return null;
  return (
    <span className="badge warn" title={t('sign.unverifiedHint')}>
      {t('sign.unverified')}
    </span>
  );
}
