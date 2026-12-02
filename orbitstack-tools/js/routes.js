/**
 * Orbitstack Tools - Centralized Route, Theme & Asset Path Registry
 * Single source of truth for clean public routes, physical HTML files,
 * legacy route normalization, and root-relative/local path resolution.
 */

(function () {
  'use strict';

  const THEME_KEY = 'orbitstack_theme';

  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.setAttribute('data-theme', savedTheme || (prefersDark ? 'dark' : 'light'));
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'light');
  }

  const ROUTE_ENTRIES = [
    { id: 'home', route: '/', file: '/html/index.html', category: 'core' },
    { id: 'about', route: '/about', file: '/html/pages/about.html', category: 'company' },
    { id: 'contact', route: '/contact', file: '/html/pages/contact.html', category: 'company' },
    { id: 'help', route: '/help', file: '/html/pages/help.html', category: 'company' },
    { id: 'all-tools', route: '/tools/all-tools', file: '/html/pages/all-tools.html', category: 'category' },
    { id: 'privacy-policy', route: '/privacy-policy', file: '/html/pages/legal/privacy-policy.html', category: 'legal' },
    { id: 'terms', route: '/terms', file: '/html/pages/legal/terms.html', category: 'legal' },
    { id: 'disclaimer', route: '/disclaimer', file: '/html/pages/legal/disclaimer.html', category: 'legal' },
    { id: 'cookie-policy', route: '/cookie-policy', file: '/html/pages/legal/cookie-policy.html', category: 'legal' },
    { id: 'copyright-policy', route: '/copyright-policy', file: '/html/pages/legal/copyright-policy.html', category: 'legal' },

    // Image Tools
    { id: 'image-compressor', route: '/tools/image-compressor', file: '/html/tools/image/image-compressor.html', category: 'image' },
    { id: 'image-resizer', route: '/tools/image-resizer', file: '/html/tools/image/image-resizer.html', category: 'image' },
    { id: 'image-cropper', route: '/tools/image-cropper', file: '/html/tools/image/image-cropper.html', category: 'image' },
    { id: 'image-editor', route: '/tools/image-editor', file: '/html/tools/image/image-editor.html', category: 'image' },
    { id: 'image-converter', route: '/tools/image-converter', file: '/html/tools/image/image-converter.html', category: 'image' },
    { id: 'image-to-webp', route: '/tools/image-to-webp', file: '/html/tools/image/image-to-webp.html', category: 'image' },
    { id: 'jpg-to-png', route: '/tools/jpg-to-png', file: '/html/tools/image/jpg-to-png.html', category: 'image' },
    { id: 'png-to-jpg', route: '/tools/png-to-jpg', file: '/html/tools/image/png-to-jpg.html', category: 'image' },
    { id: 'webp-to-jpg', route: '/tools/webp-to-jpg', file: '/html/tools/image/webp-to-jpg.html', category: 'image' },

    // PDF Tools
    { id: 'image-to-pdf', route: '/tools/image-to-pdf', file: '/html/tools/pdf/image-to-pdf.html', category: 'pdf' },
    { id: 'jpg-to-pdf', route: '/tools/jpg-to-pdf', file: '/html/tools/pdf/jpg-to-pdf.html', category: 'pdf' },
    { id: 'pdf-to-jpg', route: '/tools/pdf-to-jpg', file: '/html/tools/pdf/pdf-to-jpg.html', category: 'pdf' },
    { id: 'merge-pdf', route: '/tools/merge-pdf', file: '/html/tools/pdf/merge-pdf.html', category: 'pdf' },
    { id: 'compress-pdf', route: '/tools/compress-pdf', file: '/html/tools/pdf/compress-pdf.html', category: 'pdf' },
    { id: 'split-pdf', route: '/tools/split-pdf', file: '/html/tools/pdf/split-pdf.html', category: 'pdf' },
    { id: 'rotate-pdf', route: '/tools/rotate-pdf', file: '/html/tools/pdf/rotate-pdf.html', category: 'pdf' },
    { id: 'word-to-pdf', route: '/tools/word-to-pdf', file: '/html/tools/pdf/word-to-pdf.html', category: 'pdf' },

    // Developer & Productivity Tools
    { id: 'developer-tools', route: '/tools/developer-tools', file: '/html/tools/developer/developer-tools.html', category: 'developer' },
    { id: 'json-formatter', route: '/tools/json-formatter', file: '/html/tools/developer/json-formatter.html', category: 'developer' },
    { id: 'qr-code-generator', route: '/tools/qr-code-generator', file: '/html/tools/developer/qr-code-generator.html', category: 'developer' },
    { id: 'word-counter', route: '/tools/word-counter', file: '/html/tools/developer/word-counter.html', category: 'developer' }
  ];

  const byId = {};
  const byAnyPath = {};

  ROUTE_ENTRIES.forEach((entry) => {
    byId[entry.id] = entry;
    byAnyPath[entry.route] = entry;
    byAnyPath[entry.file] = entry;
    const cleanPhysical = entry.file.replace(/\.html$/i, '');
    byAnyPath[cleanPhysical] = entry;
    const legacyNoHtmlPrefix = entry.file.replace(/^\/html/, '');
    byAnyPath[legacyNoHtmlPrefix] = entry;
    byAnyPath[legacyNoHtmlPrefix.replace(/\.html$/i, '')] = entry;

    if (entry.category === 'image' || entry.category === 'pdf' || entry.category === 'developer') {
      byAnyPath[`/tools/${entry.category}/${entry.id}`] = entry;
      byAnyPath[`/tools/${entry.category}/${entry.id}.html`] = entry;
    }

    if (entry.id !== 'home') {
      byAnyPath[`/${entry.id}`] = entry;
      byAnyPath[`/${entry.id}.html`] = entry;
      byAnyPath[`/tools/${entry.id}`] = entry;
      byAnyPath[`/tools/${entry.id}.html`] = entry;
    } else {
      byAnyPath['/index'] = entry;
      byAnyPath['/index.html'] = entry;
    }
  });

  // Legacy aliases requested for backward compatibility
  if (byId['about']) byId['pages/about'] = byId['about'];
  if (byId['contact']) byId['pages/contact'] = byId['contact'];
  if (byId['help']) byId['pages/help'] = byId['help'];
  if (byId['all-tools']) {
    byId['pages/categories/all-tools'] = byId['all-tools'];
    byAnyPath['/all-tools'] = byId['all-tools'];
    byAnyPath['/all-tools.html'] = byId['all-tools'];
  }
  if (byId['json-formatter']) {
    byAnyPath['/json-validator'] = byId['json-formatter'];
  }

  function isSubfolderHosted() {
    if (typeof window === 'undefined') return false;
    const p = (window.location.pathname || '/').replace(/\\/g, '/');
    return window.location.protocol === 'file:'
      || p.includes('/orbitstack-tools/')
      || p.startsWith('/html/')
      || p === '/html';
  }

  function stripSubfolderPrefix(pathname) {
    let p = String(pathname || '/').replace(/\\/g, '/').split('#')[0].split('?')[0];
    const marker = '/orbitstack-tools/';
    const idx = p.indexOf(marker);
    if (idx !== -1) {
      p = '/' + p.slice(idx + marker.length);
    }
    p = p.replace(/\/+$/, '') || '/';
    return p;
  }

  function normalizeRoute(pathname) {
    const clean = stripSubfolderPrefix(pathname);
    const hit = byAnyPath[clean] || byAnyPath[clean.replace(/\.html$/i, '')];
    if (hit) return hit.route;
    return clean.replace(/\.html$/i, '') || '/';
  }

  function getEntry(idOrPath) {
    if (!idOrPath) return null;
    if (byId[idOrPath]) return byId[idOrPath];
    const norm = normalizeRoute(idOrPath);
    return byAnyPath[norm] || byAnyPath[stripSubfolderPrefix(idOrPath)] || null;
  }

  function resolveHref(idOrRoute, queryString = '') {
    const raw = String(idOrRoute || '');
    const entry = getEntry(raw);
    const targetRoute = entry ? entry.route : (raw.startsWith('/') ? raw : `/${raw}`);
    const q = queryString ? (queryString.startsWith('?') ? queryString : `?${queryString}`) : '';

    if (!isSubfolderHosted()) {
      return `${targetRoute}${q}`;
    }

    const physical = (entry ? entry.file : targetRoute).replace(/^\//, '');
    const p = (typeof window !== 'undefined' ? window.location.pathname : '/').replace(/\\/g, '/');
    if (p.includes('/html/pages/legal/') || /\/html\/tools\/(image|pdf|developer)\//.test(p)) {
      return `../../../${physical}${q}`;
    }
    if (p.includes('/html/pages/')) {
      return `../../${physical}${q}`;
    }
    if (p.includes('/html/')) {
      return `../${physical}${q}`;
    }
    return `${physical}${q}`;
  }

  if (typeof document !== 'undefined' && isSubfolderHosted()) {
    document.addEventListener('DOMContentLoaded', () => {
      document.querySelectorAll('a[href^="/"]').forEach((a) => {
        const raw = a.getAttribute('href') || '';
        if (!raw || raw.startsWith('//') || raw.startsWith('/orbitstack-tools/')) return;
        const [p, q] = raw.split('?');
        const entry = getEntry(p);
        if (entry) {
          a.setAttribute('href', resolveHref(entry.id, q || ''));
        }
      });
    });
  }

  window.OrbitstackRoutes = {
    DOMAIN: 'https://tools.orbitstack.in',
    PORTFOLIO_URL: 'https://orbitstack.in/',
    THEME_KEY,
    ROUTES: ROUTE_ENTRIES,
    byId,
    isSubfolderHosted,
    normalizeRoute,
    getEntry,
    resolveHref
  };
})();
