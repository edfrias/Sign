import { useTranslation } from 'react-i18next';
import { getContent, languages } from '../content/loader';
import { licenseUrl } from '../content/licenses';
import { currentLocale } from '../i18n';
import type { Sign } from '../content/types';

const BANCO_LSE = 'https://www.fundacioncnse.org/educa/bancolse/';
const FUNDACION_CNSE = 'https://www.fundacioncnse.org/';
/** Ficha oficial del modelo de manos: ahí consta su licencia (Apache 2.0) */
const MODEL_CARD =
  'https://storage.googleapis.com/mediapipe-assets/Model%20Card%20Hand%20Tracking%20(Lite_Full)%20with%20Fairness%20Oct%202021.pdf';

/** Todo el material de terceros incluido en la app, agrupado por autoría y licencia. */
function thirdPartyMedia() {
  const groups = new Map<string, { credit: string; license?: string; items: { lang: string; sign: Sign }[] }>();
  for (const lang of languages) {
    for (const sign of getContent(lang.id).signs) {
      const credit = sign.media?.credit;
      if (!credit) continue;
      const key = `${credit}|${sign.media?.license ?? ''}`;
      if (!groups.has(key)) groups.set(key, { credit, license: sign.media?.license, items: [] });
      groups.get(key)!.items.push({ lang: lang.short, sign });
    }
  }
  return [...groups.values()];
}

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;

function SourceList({ items }: { items: { lang: string; sign: Sign }[] }) {
  const { t } = useTranslation();
  return (
    <details>
      <summary>{t('credits.originalPages', { count: items.length })}</summary>
      <ul className="credit-list">
        {items.map(({ lang, sign }) => (
          <li key={sign.id}>
            <span>{lang} · {sign.gloss}</span>{' '}
            {sign.source?.startsWith('http') ? <a href={sign.source} {...ext}>{sign.source}</a> : sign.source}
          </li>
        ))}
      </ul>
    </details>
  );
}

export function CreditsPage() {
  const { t } = useTranslation();
  const groups = thirdPartyMedia();

  return (
    <section className="credits">
      <h1>{t('credits.title')}</h1>
      <p>{t('credits.intro')}</p>

      <h2>{t('credits.includedImages')}</h2>
      {groups.map((g) => g.credit.startsWith('Fundación CNSE') ? (
        <article key={g.credit + g.license} className="card credit-block">
          <h3>{t('credits.bancoTitle')}</h3>
          <dl className="desc">
            <div>
              <dt>{t('credits.authorship')}</dt>
              <dd>
                <a href={FUNDACION_CNSE} {...ext}>{t('credits.foundationName')}</a>. {t('credits.funding')}
              </dd>
            </div>
            <div>
              <dt>{t('credits.source')}</dt>
              <dd><a href={BANCO_LSE} {...ext}>{BANCO_LSE}</a></dd>
            </div>
            <div>
              <dt>{t('credits.license')}</dt>
              <dd>
                {licenseUrl(g.license) ? (
                  <a href={licenseUrl(g.license, currentLocale())} {...ext} rel="noopener noreferrer license">
                    {t('credits.ccName', { license: g.license })}
                  </a>
                ) : (
                  g.license
                )}
                {t('credits.educationalUse')}
              </dd>
            </div>
            <div>
              <dt>{t('credits.changes')}</dt>
              <dd>{t('credits.changesText')}</dd>
            </div>
            <div>
              <dt>{t('credits.derivedLicense')}</dt>
              <dd>{t('credits.derivedLicenseText', { license: g.license })}</dd>
            </div>
          </dl>

          <SourceList items={g.items} />
        </article>
      ) : (
        <article key={g.credit + g.license} className="card credit-block">
          <h3>{g.credit}</h3>
          <p>
            {t('credits.licenseLabel')}{' '}
            {licenseUrl(g.license) ? <a href={licenseUrl(g.license, currentLocale())} {...ext}>{g.license}</a> : g.license}
          </p>
          <SourceList items={g.items} />
        </article>
      ))}

      <p className="muted">{t('credits.notAffiliated')}</p>

      <h2>{t('credits.consulted')}</h2>
      <p>{t('credits.consultedText')}</p>
      <ul>
        <li>
          <a href="https://fundacioncnse-dilse.org/" {...ext}>DILSE</a>, {t('credits.dilse')}{' '}
          <a href="https://dilse.bartol.es/" {...ext}>dilse.bartol.es</a>, {t('credits.bartol')}
        </li>
        <li><a href="https://www.spreadthesign.com/es.es/alphabet/22/" {...ext}>Spread the Sign</a>, European Sign Language Centre.</li>
        <li><a href="https://www.sematos.eu/es/lse" {...ext}>Sématos</a>.</li>
      </ul>

      <h2>{t('credits.software')}</h2>
      <ul>
        <li>
          {t('credits.handDetection')}{' '}
          <a href="https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker" {...ext}>MediaPipe Hand Landmarker</a>{' '}
          {t('credits.mediapipeLicense')}{' '}
          <a href="https://www.apache.org/licenses/LICENSE-2.0" {...ext} rel="noopener noreferrer license">{t('credits.apacheText')}</a>
          {' · '}
          <a href={MODEL_CARD} {...ext}>{t('credits.modelCard')}</a>
        </li>
        <li>{t('credits.otherSoftware')}</li>
      </ul>
    </section>
  );
}
