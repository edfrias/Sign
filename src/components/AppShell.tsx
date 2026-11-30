import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { ParseKeys } from 'i18next';
import { languages } from '../content/loader';
import { signLanguageLabel } from '../i18n';
import { useLanguage } from '../state/LanguageContext';
import { Attribution } from './Attribution';
import { StorageNotice } from './StorageNotice';
import { CameraIcon, DictionaryIcon, LearnIcon, TodayIcon, YouIcon } from './icons';

const TABS: { to: string; label: ParseKeys; icon: ReactNode; end?: boolean }[] = [
  { to: '/', label: 'tabs.today', icon: <TodayIcon />, end: true },
  { to: '/aprender', label: 'tabs.learn', icon: <LearnIcon /> },
  { to: '/practica', label: 'tabs.camera', icon: <CameraIcon /> },
  { to: '/diccionario', label: 'tabs.dictionary', icon: <DictionaryIcon /> },
  { to: '/tu', label: 'tabs.you', icon: <YouIcon /> },
];

/**
 * Marco de las pantallas principales: pestañas fijas abajo en móvil (< 768 px) y
 * barra lateral en escritorio. Es una sola <nav>; el CSS la coloca en un sitio u otro.
 */
export function AppShell() {
  const { lang, setLang } = useLanguage();
  const { t } = useTranslation();

  return (
    <div className="shell">
      <a className="skip-link" href="#contenido">{t('app.skipToContent')}</a>
      <div className="sidebar">
        <header className="sidebar-head">
          <NavLink to="/" className="brand">
            <img src="/icon.svg" alt="" width={32} height={32} />
            Sign
          </NavLink>
        </header>
        <nav className="tabs" aria-label={t('app.mainNav')}>
          <ul>
            {TABS.map((tab) => (
              <li key={tab.to}>
                <NavLink to={tab.to} end={tab.end} className="tab">
                  <span className="tab-icon">{tab.icon}</span>
                  <span className="tab-label">{t(tab.label)}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <Attribution>
          <label className="sidebar-lang">
            <span className="label">{t('signLanguage.label')}</span>
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              {languages.map((l) => (
                <option key={l.id} value={l.id}>{l.short} ({signLanguageLabel(t, l).region})</option>
              ))}
            </select>
          </label>
        </Attribution>
      </div>

      <main id="contenido" tabIndex={-1}>
        <StorageNotice />
        <Outlet />
      </main>
    </div>
  );
}
