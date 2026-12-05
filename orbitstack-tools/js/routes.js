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
    { id: 'compress-image-to-100kb', route: '/tools/compress-image-to-100kb', file: '/html/tools/image/compress-image-to-100kb.html', category: 'image' },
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
    { id: 'add-pages-to-pdf', route: '/tools/pdf/add-pages-to-pdf', file: '/html/tools/pdf/add-pages-to-pdf.html', category: 'pdf' },
    { id: 'remove-pdf-pages', route: '/tools/pdf/remove-pdf-pages', file: '/html/tools/pdf/remove-pdf-pages.html', category: 'pdf' },
    { id: 'pdf-to-word', route: '/tools/pdf/pdf-to-word', file: '/html/tools/pdf/pdf-to-word.html', category: 'pdf' },
    { id: 'pdf-to-excel', route: '/tools/pdf/pdf-to-excel', file: '/html/tools/pdf/pdf-to-excel.html', category: 'pdf' },
    { id: 'pdf-to-powerpoint', route: '/tools/pdf/pdf-to-powerpoint', file: '/html/tools/pdf/pdf-to-powerpoint.html', category: 'pdf' },
    { id: 'pdf-to-txt', route: '/tools/pdf/pdf-to-txt', file: '/html/tools/pdf/pdf-to-txt.html', category: 'pdf' },
    { id: 'pdf-to-png', route: '/tools/pdf/pdf-to-png', file: '/html/tools/pdf/pdf-to-png.html', category: 'pdf' },
    { id: 'pdf-editor', route: '/tools/pdf/pdf-editor', file: '/html/tools/pdf/pdf-editor.html', category: 'pdf' },
    { id: 'sign-pdf', route: '/tools/pdf/sign-pdf', file: '/html/tools/pdf/sign-pdf.html', category: 'pdf' },
    { id: 'crop-pdf', route: '/tools/pdf/crop-pdf', file: '/html/tools/pdf/crop-pdf.html', category: 'pdf' },
    { id: 'protect-pdf', route: '/tools/pdf/protect-pdf', file: '/html/tools/pdf/protect-pdf.html', category: 'pdf' },
    { id: 'unlock-pdf', route: '/tools/pdf/unlock-pdf', file: '/html/tools/pdf/unlock-pdf.html', category: 'pdf' },
    { id: 'redact-pdf', route: '/tools/pdf/redact-pdf', file: '/html/tools/pdf/redact-pdf.html', category: 'pdf' },
    { id: 'add-watermark', route: '/tools/pdf/add-watermark', file: '/html/tools/pdf/add-watermark.html', category: 'pdf' },
    { id: 'add-page-numbers', route: '/tools/pdf/add-page-numbers', file: '/html/tools/pdf/add-page-numbers.html', category: 'pdf' },
    { id: 'remove-pdf-metadata', route: '/tools/pdf/remove-pdf-metadata', file: '/html/tools/pdf/remove-pdf-metadata.html', category: 'pdf' },
    { id: 'pdf-compare', route: '/tools/pdf/pdf-compare', file: '/html/tools/pdf/pdf-compare.html', category: 'pdf' },

    // Developer & Productivity Tools
    { id: 'developer-tools', route: '/tools/developer-tools', file: '/html/tools/developer/developer-tools.html', category: 'developer' },
    { id: 'json-formatter', route: '/tools/json-formatter', file: '/html/tools/developer/json-formatter.html', category: 'developer' },
    { id: 'qr-code-generator', route: '/tools/qr-code-generator', file: '/html/tools/developer/qr-code-generator.html', category: 'developer' },
    { id: 'word-counter', route: '/tools/word-counter', file: '/html/tools/developer/word-counter.html', category: 'developer' },

    // Document Tools Category & Utilities (15)
    { id: 'document-tools', route: '/document-tools', file: '/html/pages/document-tools.html', category: 'category' },
    { id: 'merge-word-documents', route: '/tools/document/merge-word-documents', file: '/html/tools/document/merge-word-documents.html', category: 'document' },
    { id: 'word-to-txt', route: '/tools/document/word-to-txt', file: '/html/tools/document/word-to-txt.html', category: 'document' },
    { id: 'word-to-html', route: '/tools/document/word-to-html', file: '/html/tools/document/word-to-html.html', category: 'document' },
    { id: 'excel-to-pdf', route: '/tools/document/excel-to-pdf', file: '/html/tools/document/excel-to-pdf.html', category: 'document' },
    { id: 'csv-to-excel', route: '/tools/document/csv-to-excel', file: '/html/tools/document/csv-to-excel.html', category: 'document' },
    { id: 'merge-excel-files', route: '/tools/document/merge-excel-files', file: '/html/tools/document/merge-excel-files.html', category: 'document' },
    { id: 'powerpoint-to-pdf', route: '/tools/document/powerpoint-to-pdf', file: '/html/tools/document/powerpoint-to-pdf.html', category: 'document' },
    { id: 'powerpoint-to-images', route: '/tools/document/powerpoint-to-images', file: '/html/tools/document/powerpoint-to-images.html', category: 'document' },
    { id: 'merge-powerpoint', route: '/tools/document/merge-powerpoint', file: '/html/tools/document/merge-powerpoint.html', category: 'document' },
    { id: 'text-diff-checker', route: '/tools/document/text-diff-checker', file: '/html/tools/document/text-diff-checker.html', category: 'document' },
    { id: 'remove-duplicate-lines', route: '/tools/document/remove-duplicate-lines', file: '/html/tools/document/remove-duplicate-lines.html', category: 'document' },
    { id: 'markdown-editor', route: '/tools/document/markdown-editor', file: '/html/tools/document/markdown-editor.html', category: 'document' },
    { id: 'extract-images-from-word', route: '/tools/document/extract-images-from-word', file: '/html/tools/document/extract-images-from-word.html', category: 'document' },
    { id: 'compare-word-documents', route: '/tools/document/compare-word-documents', file: '/html/tools/document/compare-word-documents.html', category: 'document' },
    { id: 'document-metadata-viewer', route: '/tools/document/document-metadata-viewer', file: '/html/tools/document/document-metadata-viewer.html', category: 'document' }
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

    if (entry.category === 'image' || entry.category === 'pdf' || entry.category === 'developer' || entry.category === 'document') {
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
  if (byId['document-tools']) {
    byId['pages/document-tools'] = byId['document-tools'];
    byAnyPath['/tools/document-tools'] = byId['document-tools'];
    byAnyPath['/document-tools.html'] = byId['document-tools'];
  }

  function isSubfolderHosted() {
    if (typeof window === 'undefined') return false;
    const p = (window.location.pathname || '/').replace(/\\/g, '/');
    return window.location.protocol === 'file:'
      || p.includes('/orbitstack-tools/')
      || p.startsWith('/html/')
      || p === '/html'
      || p.startsWith('/categories/');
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
    if (p.includes('/html/pages/legal/') || /\/html\/tools\/(image|pdf|developer|document)\//.test(p)) {
      return `../../../${physical}${q}`;
    }
    if (p.includes('/html/pages/')) {
      return `../../${physical}${q}`;
    }
    if (p.includes('/html/') || p.includes('/categories/')) {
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
