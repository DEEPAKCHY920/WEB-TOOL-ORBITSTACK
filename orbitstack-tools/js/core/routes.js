/**
 * Orbitstack Tools - Centralized Route, Theme & Asset Path Registry
 * Single source of truth for clean public routes, legacy redirects/aliases,
 * physical HTML file mappings, and depth-independent asset resolution across
 * Vercel clean URLs, localhost dev servers, VS Code Live Server, and file://.
 */

(function () {
  'use strict';

  const THEME_KEY = 'orbitstack_theme';

  // Apply theme synchronously in <head> to prevent Light -> Dark flash on navigation
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.setAttribute('data-theme', savedTheme || (prefersDark ? 'dark' : 'light'));
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'light');
  }

  const ROUTE_ENTRIES = [
    { id: 'home', route: '/', file: '/index.html', category: 'core' },
    { id: 'about', route: '/about', file: '/pages/about.html', category: 'company' },
    { id: 'contact', route: '/contact', file: '/pages/contact.html', category: 'company' },
    { id: 'help', route: '/help', file: '/pages/help.html', category: 'company' },
    { id: 'all-tools', route: '/tools/all-tools', file: '/pages/categories/all-tools.html', category: 'category' },
    { id: 'privacy-policy', route: '/privacy-policy', file: '/pages/legal/privacy-policy.html', category: 'legal' },
    { id: 'terms', route: '/terms', file: '/pages/legal/terms.html', category: 'legal' },
    { id: 'disclaimer', route: '/disclaimer', file: '/pages/legal/disclaimer.html', category: 'legal' },
    { id: 'cookie-policy', route: '/cookie-policy', file: '/pages/legal/cookie-policy.html', category: 'legal' },
    { id: 'copyright-policy', route: '/copyright-policy', file: '/pages/legal/copyright-policy.html', category: 'legal' },

    // Image Tools
    { id: 'image-compressor', route: '/tools/image-compressor', file: '/tools/image/image-compressor.html', category: 'image' },
    { id: 'image-resizer', route: '/tools/image-resizer', file: '/tools/image/image-resizer.html', category: 'image' },
    { id: 'image-cropper', route: '/tools/image-cropper', file: '/tools/image/image-cropper.html', category: 'image' },
    { id: 'image-editor', route: '/tools/image-editor', file: '/tools/image/image-editor.html', category: 'image' },
    { id: 'image-converter', route: '/tools/image-converter', file: '/tools/image/image-converter.html', category: 'image' },
    { id: 'image-to-webp', route: '/tools/image-to-webp', file: '/tools/image/image-to-webp.html', category: 'image' },
    { id: 'jpg-to-png', route: '/tools/jpg-to-png', file: '/tools/image/jpg-to-png.html', category: 'image' },
    { id: 'png-to-jpg', route: '/tools/png-to-jpg', file: '/tools/image/png-to-jpg.html', category: 'image' },
    { id: 'webp-to-jpg', route: '/tools/webp-to-jpg', file: '/tools/image/webp-to-jpg.html', category: 'image' },

    // PDF Tools
    { id: 'image-to-pdf', route: '/tools/image-to-pdf', file: '/tools/pdf/image-to-pdf.html', category: 'pdf' },
    { id: 'jpg-to-pdf', route: '/tools/jpg-to-pdf', file: '/tools/pdf/jpg-to-pdf.html', category: 'pdf' },
    { id: 'pdf-to-jpg', route: '/tools/pdf-to-jpg', file: '/tools/pdf/pdf-to-jpg.html', category: 'pdf' },
    { id: 'merge-pdf', route: '/tools/merge-pdf', file: '/tools/pdf/merge-pdf.html', category: 'pdf' },
    { id: 'compress-pdf', route: '/tools/compress-pdf', file: '/tools/pdf/compress-pdf.html', category: 'pdf' },
    { id: 'split-pdf', route: '/tools/split-pdf', file: '/tools/pdf/split-pdf.html', category: 'pdf' },
    { id: 'rotate-pdf', route: '/tools/rotate-pdf', file: '/tools/pdf/rotate-pdf.html', category: 'pdf' },
    { id: 'word-to-pdf', route: '/tools/word-to-pdf', file: '/tools/pdf/word-to-pdf.html', category: 'pdf' },

    // Developer & Productivity Tools
    { id: 'json-formatter', route: '/tools/json-formatter', file: '/tools/developer/json-formatter.html', category: 'developer' },
    { id: 'developer-tools', route: '/tools/developer-tools', file: '/tools/developer/developer-tools.html', category: 'developer' },
    { id: 'qr-code-generator', route: '/tools/qr-code-generator', file: '/tools/developer/qr-code-generator.html', category: 'developer' },
    { id: 'word-counter', route: '/tools/word-counter', file: '/tools/developer/word-counter.html', category: 'developer' }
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
      if (entry.route.startsWith('/tools/')) {
        byAnyPath[`${entry.route}.html`] = entry;
      }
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

  // When running via Live Server (/orbitstack-tools/...) or file://, adapt static clean /links inside <main>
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
