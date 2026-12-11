import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export function RouteMeta() {
  const { pathname } = useLocation();
  const { lang, t } = useLanguage();

  useEffect(() => {
    let title = t.meta.landing;

    if (pathname.startsWith('/how-it-works')) {
      title = t.meta.howItWorks;
    } else if (pathname.startsWith('/login')) {
      title = t.meta.login;
    } else if (pathname.startsWith('/signup')) {
      title = t.meta.signup;
    } else if (pathname.startsWith('/m')) {
      title = t.meta.munshi;
    } else if (pathname.startsWith('/app/herd')) {
      title = t.meta.herd;
    } else if (pathname.startsWith('/app/money')) {
      title = t.meta.money;
    } else if (pathname.startsWith('/app/sun')) {
      title = t.meta.sun;
    } else if (pathname.startsWith('/app/health')) {
      title = t.meta.health;
    } else if (pathname.startsWith('/app/animals')) {
      title = t.meta.animal;
    } else if (pathname.startsWith('/app/settings')) {
      title = t.meta.settings;
    } else if (pathname.startsWith('/app/billing')) {
      title = t.meta.billing;
    } else if (pathname.startsWith('/app')) {
      title = t.meta.today;
    }

    document.title = title;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', title);

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', t.tagline);

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', t.tagline);
  }, [pathname, lang, t]);

  return null;
}
