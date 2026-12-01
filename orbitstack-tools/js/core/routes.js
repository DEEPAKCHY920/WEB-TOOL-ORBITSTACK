/**
 * Orbitstack Tools - Centralized Route, Theme & Asset Path Registry
 * Single source of truth for actual category-structured public routes,
 * physical HTML files, legacy route normalization, and asset resolution.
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
    { id: 'home', route: '/', file: '/index.html', category: 'core' },
    { id: 'about', route: '/pages/about', file: '/pages/about.html', category: 'company' },
    { id: 'contact', route: '/pages/contact', file: '/pages/contact.html', category: 'company' },
    { id: 'help', route: '/pages/help', file: '/pages/help.html', category: 'company' },
    { id: 'all-tools', route: '/pages/categories/all-tools', file: '/pages/categories/all-tools.html', category: 'category' },
    { id: 'privacy-policy', route: '/pages/legal/privacy-policy', file: '/pages/legal/privacy-policy.html', category: 'legal' },
    { id: 'terms', route: '/pages/legal/terms', file: '/pages/legal/terms.html', category: 'legal' },
    { id: 'disclaimer', route: '/pages/legal/disclaimer', file: '/pages/legal/disclaimer.html', category: 'legal' },
    { id: 'cookie-policy', route: '/pages/legal/cookie-policy', file: '/pages/legal/cookie-policy.html', category: 'legal' },
    { id: 'copyright-policy', route: '/pages/legal/copyright-policy', file: '/pages/legal/copyright-policy.html', category: 'legal' },

    // Image Tools
    { id: 'image-compressor', route: '/tools/image/image-compressor', file: '/tools/image/image-compressor.html', category: 'image' },
    { id: 'image-resizer', route: '/tools/image/image-resizer', file: '/tools/image/image-resizer.html', category: 'image' },
    { id: 'image-cropper', route: '/tools/image/image-cropper', file: '/tools/image/image-cropper.html', category: 'image' },
    { id: 'image-editor', route: '/tools/image/image-editor', file: '/tools/image/image-editor.html', category: 'image' },
    { id: 'image-converter', route: '/tools/image/image-converter', file: '/tools/image/image-converter.html', category: 'image' },
    { id: 'image-to-webp', route: '/tools/image/image-to-webp', file: '/tools/image/image-to-webp.html', category: 'image' },
    { id: 'jpg-to-png', route: '/tools/image/jpg-to-png', file: '/tools/image/jpg-to-png.html', category: 'image' },
    { id: 'png-to-jpg', route: '/tools/image/png-to-jpg', file: '/tools/image/png-to-jpg.html', category: 'image' },
    { id: 'webp-to-jpg', route: '/tools/image/webp-to-jpg', file: '/tools/image/webp-to-jpg.html', category: 'image' },

    // PDF Tools
    { id: 'image-to-pdf', route: '/tools/pdf/image-to-pdf', file: '/tools/pdf/image-to-pdf.html', category: 'pdf' },
    { id: 'jpg-to-pdf', route: '/tools/pdf/jpg-to-pdf', file: '/tools/pdf/jpg-to-pdf.html', category: 'pdf' },
    { id: 'pdf-to-jpg', route: '/tools/pdf/pdf-to-jpg', file: '/tools/pdf/pdf-to-jpg.html', category: 'pdf' },
    { id: 'merge-pdf', route: '/tools/pdf/merge-pdf', file: '/tools/pdf/merge-pdf.html', category: 'pdf' },
    { id: 'compress-pdf', route: '/tools/pdf/compress-pdf', file: '/tools/pdf/compress-pdf.html', category: 'pdf' },
    { id: 'split-pdf', route: '/tools/pdf/split-pdf', file: '/tools/pdf/split-pdf.html', category: 'pdf' },
    { id: 'rotate-pdf', route: '/tools/pdf/rotate-pdf', file: '/tools/pdf/rotate-pdf.html', category: 'pdf' },
    { id: 'word-to-pdf', route: '/tools/pdf/word-to-pdf', file: '/tools/pdf/word-to-pdf.html', category: 'pdf' },

    // Developer & Productivity Tools
    { id: 'developer-tools', route: '/tools/developer/developer-tools', file: '/tools/developer/developer-tools.html', category: 'developer' },
    { id: 'json-formatter', route: '/tools/developer/json-formatter', file: '/tools/developer/json-formatter.html', category: 'developer' },
    { id: 'qr-code-generator', route: '/tools/developer/qr-code-generator', file: '/tools/developer/qr-code-generator.html', category: 'developer' },
    { id: 'word-counter', route: '/tools/developer/word-counter', file: '/tools/developer/word-counter.html', category: 'developer' }
  ];

  const byId = {};
  const byAnyPath = {};

  ROUTE_ENTRIES.forEach((entry) => {
    byId[entry.id] = entry;
    byAnyPath[entry.route] = entry;
    byAnyPath[entry.file] = entry;
    byAnyPath[entry.file.replace(/\.html$/i, '')] = entry;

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

  if (byId['json-formatter']) {
    byAnyPath['/json-validator'] = byId['json-formatter'];
  }

  function isSubfolderHosted() {
    if (typeof window === 'undefined') return false;
    return window.location.protocol === 'file:' || window.location.pathname.includes('/orbitstack-tools/');
  }

  function stripSubfolderPrefix(pathname) {
    let p = (pathname || '/').replace(/\\/g, '/');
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
    return byAnyPath[norm] || null;
  }

  function resolveHref(idOrRoute, queryString = '') {
    const entry = getEntry(idOrRoute);
    const targetRoute = entry ? entry.route : (idOrRoute.startsWith('/') ? idOrRoute : `/${idOrRoute}`);
    const q = queryString ? (queryString.startsWith('?') ? queryString : `?${queryString}`) : '';

    if (!isSubfolderHosted()) {
      return `${targetRoute}${q}`;
    }

    const physical = (entry ? entry.file : targetRoute).replace(/^\//, '');
    const p = (typeof window !== 'undefined' ? window.location.pathname : '/').replace(/\\/g, '/');
    if (p.includes('/pages/legal/') || p.includes('/pages/categories/') || /\/tools\/(image|pdf|developer)\//.test(p)) {
      return `../../${physical}${q}`;
    }
    if (p.includes('/pages/') || p.includes('/tools/')) {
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
