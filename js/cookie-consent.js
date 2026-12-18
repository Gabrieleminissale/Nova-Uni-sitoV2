/* ==========================================================================
   Nova Uni — cookie-consent.js
   Banner cookie + Google Analytics 4 caricato solo dopo il consenso
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'novauni_cookie_consent_v1';
  const CONSENT_VERSION = '1';
  const GA_ID = 'G-ZYQ7B6HPRJ';

  // ---- Storage helpers --------------------------------------------------
  const readConsent = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (obj.version !== CONSENT_VERSION) return null;
      return obj;
    } catch (e) { return null; }
  };

  const writeConsent = (analytics) => {
    const obj = {
      version: CONSENT_VERSION,
      analytics: !!analytics,
      timestamp: new Date().toISOString()
    };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(obj)); } catch (e) {}
    return obj;
  };

  // ---- Google Analytics -------------------------------------------------
  // Finché l'utente non accetta, nessuna richiesta parte verso Google.
  let gaLoaded = false;
  const gtag = (...args) => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(args);
  };
  if (typeof window.gtag !== 'function') window.gtag = gtag;

  const loadAnalytics = () => {
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    if (gaLoaded) return;
    gaLoaded = true;
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(s);
  };

  const deleteAnalyticsCookies = () => {
    const host = location.hostname;
    const domains = ['', host, `.${host}`, `.${host.replace(/^www\./, '')}`];
    document.cookie.split(';').map(c => c.trim().split('=')[0])
      .filter(name => name === '_ga' || name.startsWith('_ga_'))
      .forEach(name => domains.forEach(d => {
        document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ''}`;
      }));
  };

  const revokeAnalytics = () => {
    if (gaLoaded) {
      window.gtag('consent', 'update', { analytics_storage: 'denied' });
      window[`ga-disable-${GA_ID}`] = true;
    }
    deleteAnalyticsCookies();
  };

  // ---- Banner UI --------------------------------------------------------
  const banner = document.getElementById('cookieBanner');
  const acceptBtn = document.getElementById('cc-accept');
  const rejectBtn = document.getElementById('cc-reject');
  const root = document.documentElement;

  // Il pulsante WhatsApp resta visibile e si sposta sopra il banner.
  const updateBannerOffset = () => {
    if (!banner || banner.hidden) return;
    root.style.setProperty('--cookie-banner-offset', `${banner.offsetHeight}px`);
  };

  const showBanner = () => {
    if (!banner) return;
    banner.hidden = false;
    document.body.classList.add('has-cookie-banner');
    updateBannerOffset();
    requestAnimationFrame(() => banner.classList.add('is-visible'));
  };

  const hideBanner = () => {
    if (!banner) return;
    banner.classList.remove('is-visible');
    document.body.classList.remove('has-cookie-banner');
    root.style.removeProperty('--cookie-banner-offset');
    setTimeout(() => { banner.hidden = true; }, 300);
  };

  window.addEventListener('resize', updateBannerOffset, { passive: true });

  // ---- Init -------------------------------------------------------------
  const saved = readConsent();
  if (saved) {
    if (saved.analytics) loadAnalytics();
  } else {
    showBanner();
  }

  // ---- Bind actions -----------------------------------------------------
  if (acceptBtn) {
    acceptBtn.addEventListener('click', () => {
      writeConsent(true);
      window[`ga-disable-${GA_ID}`] = false;
      loadAnalytics();
      hideBanner();
    });
  }
  if (rejectBtn) {
    rejectBtn.addEventListener('click', () => {
      writeConsent(false);
      revokeAnalytics();
      hideBanner();
    });
  }

  // Riapertura banner da link nel footer (data-cc-open)
  document.querySelectorAll('[data-cc-open]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      showBanner();
    });
  });
})();
