/**
 * Orbitstack Tools - Centralized Shared Navbar, Mobile Drawer, Modals & Navigation Controller
 * - Self-contained clean-URL route table (no load-order dependency on OrbitstackRoutes)
 * - Desktop + mobile menus generated from one data source
 * - Hover + click dropdowns, full keyboard navigation, theme toggle, mobile drawer
 * - Active-link highlighting that works for clean URLs AND physical .html paths
 */
(function () {
  'use strict';

  if (window.__orbitstackNavbarInitialized) return;
  window.__orbitstackNavbarInitialized = true;

  const THEME_KEY = 'orbitstack_theme';
  const CURRENT_SCRIPT_SRC = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src)
    ? document.currentScript.src
    : '';

  /* ------------------------------------------------------------------ *
   * CLEAN-URL FALLBACK TABLE (delegates to window.OrbitstackRoutes first)
   * ------------------------------------------------------------------ */
  const FALLBACK_ROUTES = {
    'home': '/',
    'about': '/about',
    'contact': '/contact',
    'help': '/help',
    'pages/about': '/about',
    'pages/contact': '/contact',
    'pages/help': '/help',
    'all-tools': '/tools/all-tools',
    'privacy-policy': '/privacy-policy',
    'terms': '/terms',
    'disclaimer': '/disclaimer',
    'cookie-policy': '/cookie-policy',
    'copyright-policy': '/copyright-policy'
  };

  [
    'image-compressor', 'image-resizer', 'image-cropper', 'image-editor',
    'image-converter', 'image-to-webp', 'jpg-to-png', 'png-to-jpg', 'webp-to-jpg',
    'image-to-pdf', 'jpg-to-pdf', 'pdf-to-jpg', 'merge-pdf', 'compress-pdf',
    'split-pdf', 'rotate-pdf', 'word-to-pdf',
    'developer-tools', 'json-formatter', 'qr-code-generator', 'word-counter'
  ].forEach((id) => {
    FALLBACK_ROUTES[id] = '/tools/' + id;
  });
  FALLBACK_ROUTES['all-tools'] = '/tools/all-tools';
  FALLBACK_ROUTES['document-tools'] = '/document-tools';
  [
    'add-pages-to-pdf', 'pdf-to-word', 'pdf-to-excel', 'pdf-to-powerpoint',
    'pdf-to-txt', 'pdf-to-png', 'pdf-editor', 'sign-pdf', 'crop-pdf',
    'protect-pdf', 'unlock-pdf', 'redact-pdf', 'add-watermark',
    'add-page-numbers', 'remove-pdf-metadata', 'pdf-compare'
  ].forEach((id) => {
    FALLBACK_ROUTES[id] = '/tools/pdf/' + id;
  });
  [
    'merge-word-documents', 'word-to-txt', 'word-to-html', 'excel-to-pdf', 'csv-to-excel',
    'merge-excel-files', 'powerpoint-to-pdf', 'powerpoint-to-images', 'merge-powerpoint',
    'text-diff-checker', 'remove-duplicate-lines', 'markdown-editor',
    'extract-images-from-word', 'compare-word-documents', 'document-metadata-viewer'
  ].forEach((id) => {
    FALLBACK_ROUTES[id] = '/tools/document/' + id;
  });

  function routesLib() {
    return window.OrbitstackRoutes || null;
  }

  function hasRoutesLib() {
    const lib = routesLib();
    return !!(lib && typeof lib.resolveHref === 'function');
  }

  function isLocalSubfolder() {
    const lib = routesLib();
    try {
      return !!(lib && typeof lib.isSubfolderHosted === 'function' && lib.isSubfolderHosted());
    } catch (e) {
      return false;
    }
  }

  function hrefFor(idOrRoute, query) {
    const q = query || '';
    const lib = routesLib();
    if (lib && typeof lib.resolveHref === 'function') {
      return lib.resolveHref(idOrRoute, q);
    }
    const route = FALLBACK_ROUTES[idOrRoute]
      || (String(idOrRoute).charAt(0) === '/' ? normalizeRoute(idOrRoute) : '/' + idOrRoute);
    if (!FALLBACK_ROUTES[idOrRoute] && String(idOrRoute).charAt(0) !== '/') {
      console.warn('[Orbitstack navbar] Unknown route id:', idOrRoute);
    }
    return q ? route + (q.charAt(0) === '?' ? q : '?' + q) : route;
  }

  const SUBDIR_PDF_SLUGS = new Set([
    'add-pages-to-pdf', 'pdf-to-word', 'pdf-to-excel', 'pdf-to-powerpoint',
    'pdf-to-txt', 'pdf-to-png', 'pdf-editor', 'sign-pdf', 'crop-pdf',
    'protect-pdf', 'unlock-pdf', 'redact-pdf', 'add-watermark',
    'add-page-numbers', 'remove-pdf-metadata', 'pdf-compare'
  ]);

  /** Map any pathname (clean or physical .html) to its canonical clean route. */
  function normalizeRoute(pathname) {
    const lib = routesLib();
    if (lib && typeof lib.normalizeRoute === 'function') {
      return lib.normalizeRoute(pathname);
    }
    let p = String(pathname || '/').replace(/\\/g, '/').split('#')[0].split('?')[0];
    p = p.replace(/\/index\.html$/i, '/').replace(/\.html$/i, '');
    p = p.replace(/\/+$/, '') || '/';

    if (p === '/index' || p === '/html/index') return '/';
    p = p.replace(/^\/html/, '');
    p = p.replace(/^\/pages\/(?:categories\/)?all-tools$/, '/tools/all-tools');
    p = p.replace(/^\/pages\/legal\/([^/]+)$/, '/$1');
    p = p.replace(/^\/pages\/(about|contact|help)$/, '/$1');
    const pdfSlugMatch = p.match(/^\/tools\/pdf\/([^/]+)$/);
    if (pdfSlugMatch && SUBDIR_PDF_SLUGS.has(pdfSlugMatch[1])) {
      return p;
    }
    if (!p.startsWith('/tools/document/')) {
      p = p.replace(/^\/tools\/(image|pdf|developer|document)\/([^/]+)$/, '/tools/$2');
    }
    return p;
  }

  function logoSrc() {
    if (CURRENT_SCRIPT_SRC) {
      try {
        return new URL('../assets/logo/logo.svg', CURRENT_SCRIPT_SRC).href;
      } catch (e) {}
    }
    if (isLocalSubfolder()) {
      const p = (window.location.pathname || '/').replace(/\\/g, '/');
      if (p.includes('/html/pages/legal/') || /\/html\/tools\/(image|pdf|developer|document)\//.test(p)) {
        return '../../../assets/logo/logo.svg';
      }
      if (p.includes('/html/pages/')) return '../../assets/logo/logo.svg';
      if (p.includes('/html/') || p.includes('/categories/')) return '../assets/logo/logo.svg';
      return 'assets/logo/logo.svg';
    }
    return '/assets/logo/logo.svg';
  }

  function logoMarkup(heightPx) {
    const src = logoSrc();
    const h = heightPx || 36;
    const w = Math.round((200 / 48) * h);
    const fallbackSvg = `<svg viewBox="0 0 200 48" width="${w}" height="${h}" class="nav-logo-img" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="display:none;"><defs><linearGradient id="nbOrbitGrad" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#8B5CF6"/><stop offset="100%" stop-color="#6738E8"/></linearGradient><linearGradient id="nbRingGrad" x1="2" y1="2" x2="46" y2="46" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#A78BFA"/><stop offset="100%" stop-color="#4C1D95"/></linearGradient></defs><circle cx="24" cy="24" r="14" fill="url(#nbOrbitGrad)"/><circle cx="20" cy="19" r="4.5" fill="#FFFFFF" fill-opacity="0.35"/><path d="M 7 31 C 3 24, 7 15, 17 10 C 27 5, 39 8, 43 14" stroke="url(#nbRingGrad)" stroke-width="3" stroke-linecap="round" opacity="0.4"/><ellipse cx="24" cy="24" rx="20" ry="7.5" transform="rotate(-30 24 24)" stroke="#6738E8" stroke-width="3.2" stroke-linecap="round" fill="none"/><circle cx="39" cy="16" r="3" fill="#6738E8" stroke="#FFFFFF" stroke-width="1.5"/><text x="56" y="31" font-family="'Poppins', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif" font-weight="700" font-size="24" fill="#11152D" letter-spacing="-0.5">Orbit<tspan fill="#6738E8">stack</tspan></text></svg>`;
    return `<img src="${src}" alt="Orbitstack Logo" class="nav-logo-img" width="${w}" height="${h}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='block';">${fallbackSvg}`;
  }

  /* ------------------------------------------------------------------ *
   * MENU DATA (single source for desktop dropdowns + mobile accordions)
   * ------------------------------------------------------------------ */
  const IMAGE_TOOLS = [
    { id: 'image-compressor', title: 'Image Compressor', desc: 'Shrink JPG, PNG &amp; WEBP size', popular: true,
      icon: '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>' },
    { id: 'image-resizer', title: 'Image Resizer', desc: 'Resize by pixels or percentage',
      icon: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>' },
    { id: 'image-cropper', title: 'Image Cropper', desc: 'Crop photos with aspect ratios',
      icon: '<path d="M6.13 1L6 16a2 2 0 0 0 2 2h15"/><path d="M1 6.13L16 6a2 2 0 0 1 2 2v15"/>' },
    { id: 'image-editor', title: 'Image Editor', desc: 'Filters, adjust, rotate &amp; export',
      icon: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>' },
    { id: 'image-converter', title: 'Image Converter', desc: 'Batch JPG, PNG &amp; WEBP convert',
      icon: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>' },
    { id: 'jpg-to-png', title: 'JPG to PNG', desc: 'Lossless PNG conversion',
      icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>' },
    { id: 'png-to-jpg', title: 'PNG to JPG', desc: 'Background fill &amp; compression',
      icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/>' },
    { id: 'image-to-webp', title: 'Image to WEBP', desc: 'Next-gen web optimization',
      icon: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>' },
    { id: 'webp-to-jpg', title: 'WEBP to JPG', desc: 'Universal JPEG compatibility',
      icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 15l4-4 4 4"/>' }
  ];

  const PDF_TOOLS = [
    { id: 'image-to-pdf', title: 'Image to PDF', desc: 'Photos &amp; scans to PDF',
      icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>' },
    { id: 'jpg-to-pdf', title: 'JPG to PDF', desc: 'Turn JPGs into structured PDF',
      icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>' },
    { id: 'pdf-to-jpg', title: 'PDF to JPG', desc: 'Render PDF pages as images',
      icon: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>' },
    { id: 'merge-pdf', title: 'Merge PDF', desc: 'Combine multiple PDFs cleanly', popular: true,
      icon: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>' },
    { id: 'compress-pdf', title: 'Compress PDF', desc: 'Shrink PDF file size',
      icon: '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/>' },
    { id: 'split-pdf', title: 'Split PDF', desc: 'Extract custom page ranges',
      icon: '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="5 12 12 5 19 12"/>' },
    { id: 'rotate-pdf', title: 'Rotate PDF', desc: 'Fix page orientation permanently',
      icon: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>' },
    { id: 'word-to-pdf', title: 'Word to PDF', desc: 'Convert DOCX documents to PDF',
      icon: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>' },
    { id: 'add-pages-to-pdf', title: 'Add Pages to PDF', desc: 'Insert images, blank or PDF pages',
      icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/>' },
    { id: 'pdf-editor', title: 'PDF Editor', desc: 'Add text, highlights & shapes', isNew: true,
      icon: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>' },
    { id: 'pdf-to-word', title: 'PDF to Word', desc: 'Convert PDF text to DOCX', popular: true,
      icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><line x1="8" y1="13" x2="16" y2="13"/>' },
    { id: 'pdf-to-excel', title: 'PDF to Excel', desc: 'Extract tables into XLSX', isNew: true,
      icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="3" x2="9" y2="21"/>' },
    { id: 'sign-pdf', title: 'Sign PDF', desc: 'Draw, type or upload signature', isNew: true,
      icon: '<path d="M2 17c3-4 6 2 9-2s5 2 9-2"/>' },
    { id: 'protect-pdf', title: 'Protect PDF', desc: 'Encrypt PDFs with AES-256 lock', isNew: true,
      icon: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>' },
    { id: 'redact-pdf', title: 'Redact PDF', desc: 'Permanently black out text', isNew: true,
      icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="7" y="13" width="10" height="4" fill="currentColor"/>' }
  ];

  const DOCUMENT_TOOLS = [
    { id: 'merge-word-documents', title: 'Merge Word Docs', desc: 'Combine DOCX files cleanly', isNew: true,
      icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/>' },
    { id: 'word-to-txt', title: 'Word to TXT', desc: 'Extract plain text from DOCX',
      icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><line x1="16" y1="13" x2="8" y2="13"/>' },
    { id: 'word-to-html', title: 'Word to HTML', desc: 'Convert DOCX to clean HTML',
      icon: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>' },
    { id: 'excel-to-pdf', title: 'Excel to PDF', desc: 'Convert XLSX sheets to PDF', popular: true,
      icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 8l8 8"/><path d="M16 8l-8 8"/>' },
    { id: 'csv-to-excel', title: 'CSV to Excel', desc: 'Convert CSV into XLSX format',
      icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="3" x2="9" y2="21"/>' },
    { id: 'merge-excel-files', title: 'Merge Excel Files', desc: 'Combine XLSX workbooks cleanly',
      icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="9" x2="9" y2="21"/>' },
    { id: 'powerpoint-to-pdf', title: 'PowerPoint to PDF', desc: 'Export PPTX decks to PDF',
      icon: '<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8"/>' },
    { id: 'powerpoint-to-images', title: 'PPT to Images', desc: 'Export PPTX slides as PNG/JPG',
      icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/>' },
    { id: 'merge-powerpoint', title: 'Merge PowerPoint', desc: 'Combine multiple PPTX decks',
      icon: '<rect x="2" y="4" width="20" height="14" rx="2"/><line x1="12" y1="8" x2="12" y2="14"/>' },
    { id: 'markdown-editor', title: 'Markdown Editor', desc: 'Live MD preview + HTML/PDF', popular: true,
      icon: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>' },
    { id: 'text-diff-checker', title: 'Text Diff Checker', desc: 'Compare texts side-by-side',
      icon: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>' },
    { id: 'document-metadata-viewer', title: 'Metadata Viewer', desc: 'Inspect DOCX, XLSX, PPTX & PDF',
      icon: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/>' }
  ];

  const ARROW_SVG = '<svg class="arrow" viewBox="0 0 24 24" fill="none"><polyline points="6 9 12 15 18 9"/></svg>';

  function dropdownItemMarkup(t) {
    return `
      <a href="${hrefFor(t.id)}" class="dropdown-item" role="menuitem">
        <div class="dropdown-item-left">
          <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${t.icon}</svg></div>
          <div class="dropdown-item-text"><span class="dropdown-item-title">${t.title}</span><span class="dropdown-item-desc">${t.desc}</span></div>
        </div>
        ${t.popular ? '<span class="dropdown-badge badge-popular">Popular</span>' : (t.isNew ? '<span class="dropdown-badge badge-new">New</span>' : '')}
      </a>`;
  }

  function dropdownMarkup(key, label, headerLabel, tools, category, footerText) {
    return `
      <li class="nav-item has-dropdown">
        <button type="button" class="nav-link nav-dropdown-trigger" id="${key}DropdownBtn" aria-haspopup="true" aria-expanded="false" aria-controls="${key}DropdownMenu">
          <span>${label}</span>${ARROW_SVG}
        </button>
        <div class="nav-dropdown nav-dropdown--wide" id="${key}DropdownMenu" role="menu" aria-labelledby="${key}DropdownBtn">
          <div class="dropdown-header-label">${headerLabel}</div>
          <div class="dropdown-grid">${tools.map(dropdownItemMarkup).join('')}</div>
          <div class="dropdown-footer-action">
            <a href="${category === 'document' ? hrefFor('document-tools') : hrefFor('all-tools', 'category=' + category)}" class="dropdown-footer-link" role="menuitem">
              <span>${footerText}</span><span>&rarr;</span>
            </a>
          </div>
        </div>
      </li>`;
  }

  function buildHeaderMarkup() {
    return `
      <div class="site-container">
        <nav class="navbar" aria-label="Main Navigation">
          <a href="${hrefFor('home')}" class="nav-brand" aria-label="Orbitstack Tools Home">
            ${logoMarkup(36)}
          </a>

          <ul class="nav-menu">
            <li class="nav-item"><a href="${hrefFor('home')}" class="nav-link">Home</a></li>
            <li class="nav-item"><a href="${hrefFor('all-tools')}" class="nav-link">All Tools</a></li>
            ${dropdownMarkup('imageTools', 'Image Tools', 'Image Processing Utilities', IMAGE_TOOLS, 'image', 'Explore All Image Tools')}
            ${dropdownMarkup('pdfTools', 'PDF Tools', 'PDF Document Suite (24)', PDF_TOOLS, 'pdf', 'Explore All 24 PDF Tools')}
            ${dropdownMarkup('documentTools', 'Document Tools', 'Word, Excel, PPT &amp; Text Tools', DOCUMENT_TOOLS, 'document', 'Explore All 15 Document Tools')}
            <li class="nav-item"><a href="${hrefFor('developer-tools')}" class="nav-link">Developer Tools</a></li>
            <li class="nav-item"><a href="${hrefFor('about')}" class="nav-link">About</a></li>
            <li class="nav-item"><a href="${hrefFor('contact')}" class="nav-link">Contact</a></li>
          </ul>

          <div class="nav-actions">
            <button type="button" class="icon-btn" id="searchBtn" aria-label="Search tools" title="Search tools (Ctrl+K)">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            </button>
            <button type="button" class="icon-btn" id="themeToggle" aria-label="Toggle dark/light theme" title="Toggle theme">
              <svg class="theme-icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <circle cx="12" cy="12" r="5"/>
                <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
              </svg>
              <svg class="theme-icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            </button>
            <button type="button" class="nav-toggle-btn" id="navToggle" aria-label="Open mobile menu" aria-controls="mobileDrawer" aria-expanded="false">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
          </div>
        </nav>
      </div>`;
  }

  function mobileAccordionMarkup(label, tools, category, footerText) {
    return `
      <li class="mobile-nav-item has-accordion">
        <button type="button" class="mobile-nav-link mobile-accordion-toggle" aria-expanded="false">
          <span>${label}</span>
          <svg class="mobile-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
        <div class="mobile-accordion-content">
          ${tools.map((t) => `<a href="${hrefFor(t.id)}" class="mobile-sub-link">${t.title}</a>`).join('')}
          <a href="${category === 'document' ? hrefFor('document-tools') : hrefFor('all-tools', 'category=' + category)}" class="mobile-sub-link" style="color: var(--primary); font-weight: 600;">${footerText} &rarr;</a>
        </div>
      </li>`;
  }

  function buildMobileDrawerMarkup() {
    return `
      <div class="mobile-drawer" id="mobileDrawer" role="dialog" aria-modal="true" aria-label="Mobile Navigation" aria-hidden="true">
        <div class="mobile-drawer-content">
          <div class="mobile-drawer-header">
            <a href="${hrefFor('home')}" aria-label="Orbitstack Tools Home">
              ${logoMarkup(32)}
            </a>
            <button type="button" class="modal-close-btn" id="mobileDrawerClose" aria-label="Close mobile menu" style="position: static;">&times;</button>
          </div>
          <ul class="mobile-nav-list">
            <li><a href="${hrefFor('home')}" class="mobile-nav-link">Home</a></li>
            <li><a href="${hrefFor('all-tools')}" class="mobile-nav-link">All Tools</a></li>
            ${mobileAccordionMarkup('Image Tools', IMAGE_TOOLS, 'image', 'All Image Tools')}
            ${mobileAccordionMarkup('PDF Tools', PDF_TOOLS, 'pdf', 'All PDF Tools')}
            ${mobileAccordionMarkup('Document Tools', DOCUMENT_TOOLS, 'document', 'All 15 Document Tools')}
            <li><a href="${hrefFor('developer-tools')}" class="mobile-nav-link">Developer Tools</a></li>
            <li><a href="${hrefFor('about')}" class="mobile-nav-link">About</a></li>
            <li><a href="${hrefFor('contact')}" class="mobile-nav-link">Contact</a></li>
          </ul>
          <a href="${hrefFor('all-tools')}" class="btn-primary" style="margin-top: 24px; width: 100%; justify-content: center;">
            <span>Explore All Tools &rarr;</span>
          </a>
        </div>
      </div>`;
  }

  function buildSearchModalMarkup() {
    return `
      <div class="modal-overlay" id="globalSearchModal" role="dialog" aria-modal="true" aria-label="Quick Tool Search">
        <div class="modal-box" style="max-width: 580px;">
          <button type="button" class="modal-close-btn" id="modalSearchClose" aria-label="Close search">&times;</button>
          <h3 style="font-size: 1.25rem; margin-bottom: 16px;">Quick Tool Search</h3>
          <div style="position: relative; margin-bottom: 16px;">
            <input type="text" id="modalSearchInput" class="field-input" placeholder="Type a tool name, e.g. PDF, Image, JSON, QR..." autocomplete="off">
          </div>
          <div id="modalSearchResults" style="max-height: 320px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px;"></div>
        </div>
      </div>`;
  }

  let renderedWithRoutesLib = hasRoutesLib();

  function mountShellSynchronously(forceRerender) {
    const header = document.getElementById('siteHeader') || document.querySelector('header.site-header');
    if (header && (forceRerender || !header.querySelector('nav.navbar'))) {
      header.innerHTML = buildHeaderMarkup();
    }
  }

  function ensureOverlaysAndToast(forceRerender) {
    if (!document.getElementById('globalSearchModal')) {
      const wrap = document.createElement('div');
      wrap.innerHTML = buildSearchModalMarkup();
      document.body.appendChild(wrap.firstElementChild);
    }
    const existingDrawer = document.getElementById('mobileDrawer');
    if (!existingDrawer) {
      const wrap = document.createElement('div');
      wrap.innerHTML = buildMobileDrawerMarkup();
      document.body.appendChild(wrap.firstElementChild);
    } else if (forceRerender) {
      const wrap = document.createElement('div');
      wrap.innerHTML = buildMobileDrawerMarkup();
      existingDrawer.replaceWith(wrap.firstElementChild);
    }
    if (!document.getElementById('toastContainer')) {
      const tc = document.createElement('div');
      tc.id = 'toastContainer';
      tc.className = 'toast-container';
      tc.setAttribute('aria-live', 'polite');
      document.body.appendChild(tc);
    }
  }

  /* ------------------------------ Theme ------------------------------ */
  function initTheme() {
    try {
      const savedTheme = localStorage.getItem(THEME_KEY);
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.setAttribute('data-theme', savedTheme || (prefersDark ? 'dark' : 'light'));
    } catch (e) {
      document.documentElement.setAttribute('data-theme', 'light');
    }
  }

  function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    try { localStorage.setItem(THEME_KEY, newTheme); } catch (e) {}
    if (window.showToast) {
      window.showToast('Switched to ' + (newTheme === 'dark' ? 'Dark' : 'Light') + ' Mode', 'info', 2000);
    }
  }

  /* ------------------------- Active link state ------------------------ */
  function highlightActiveLinks() {
    const currentPath = normalizeRoute(window.location.pathname);
    const currentCategory = new URLSearchParams(window.location.search).get('category') || '';
    const allToolsRoute = normalizeRoute(hrefFor('all-tools'));

    document.querySelectorAll('.nav-menu .active, .mobile-nav-list .active').forEach((el) => {
      el.classList.remove('active');
      el.removeAttribute('aria-current');
    });

    document.querySelectorAll(
      '.dropdown-item, .dropdown-footer-link, .nav-menu > .nav-item > a.nav-link, .mobile-nav-link, .mobile-sub-link'
    ).forEach((link) => {
      const rawHref = link.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || /^(https?:|mailto:|tel:)/i.test(rawHref)) return;

      const noHash = rawHref.split('#')[0];
      const qIdx = noHash.indexOf('?');
      const hrefPath = qIdx >= 0 ? noHash.slice(0, qIdx) : noHash;
      const hrefQuery = qIdx >= 0 ? noHash.slice(qIdx + 1) : '';
      const hrefNorm = normalizeRoute(hrefPath || '/');

      let isMatch;
      if (hrefQuery) {
        const qCat = new URLSearchParams(hrefQuery).get('category');
        isMatch = hrefNorm === currentPath && !!qCat && qCat === currentCategory;
      } else if (hrefNorm === allToolsRoute) {
        isMatch = currentPath === allToolsRoute && !currentCategory;
      } else {
        isMatch = hrefNorm === currentPath;
      }

      if (!isMatch) return;
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');

      const parentDropdown = link.closest('.nav-item.has-dropdown');
      if (parentDropdown) parentDropdown.querySelector('.nav-dropdown-trigger')?.classList.add('active');
      const parentAccordion = link.closest('.mobile-nav-item.has-accordion');
      if (parentAccordion) parentAccordion.querySelector('.mobile-accordion-toggle')?.classList.add('active');
    });
  }

  initTheme();
  mountShellSynchronously();
  highlightActiveLinks();

  /* --------------------------- Interactions --------------------------- */
  function setupInteractions() {
    const shouldUpgradeFromRoutesLib = !renderedWithRoutesLib && hasRoutesLib();
    if (shouldUpgradeFromRoutesLib) {
      renderedWithRoutesLib = true;
    }
    mountShellSynchronously(shouldUpgradeFromRoutesLib);
    ensureOverlaysAndToast(shouldUpgradeFromRoutesLib);
    highlightActiveLinks();

    window.showToast = function (message, type, duration) {
      type = type || 'info';
      duration = duration || 3500;
      const container = document.getElementById('toastContainer');
      if (!container) return;

      const toast = document.createElement('div');
      toast.className = 'toast toast-' + type;

      let iconSvg;
      if (type === 'success') {
        iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>';
      } else if (type === 'error') {
        iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
      } else {
        iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';
      }

      toast.innerHTML =
        '<div class="toast-icon">' + iconSvg + '</div>' +
        '<div class="toast-msg">' + message + '</div>' +
        '<button class="toast-close" type="button" aria-label="Close notification">&times;</button>';

      const dismiss = () => {
        toast.classList.add('toast-hide');
        setTimeout(() => toast.remove(), 250);
      };
      toast.querySelector('.toast-close').addEventListener('click', dismiss);
      container.appendChild(toast);
      setTimeout(() => { if (toast.parentElement) dismiss(); }, duration);
    };

    const themeToggleBtn = document.getElementById('themeToggle');
    if (themeToggleBtn) themeToggleBtn.addEventListener('click', toggleTheme);

    /* ---- Dropdowns ---- */
    const dropdownItems = Array.from(document.querySelectorAll('.nav-item.has-dropdown'));
    let hoverCloseTimer = null;
    let openedByHoverAt = 0;

    function supportsDesktopHover() {
      return window.innerWidth > 980 && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    }

    function positionDropdown(menu) {
      if (!menu) return;
      menu.classList.remove('dropdown-align-right');
      const rect = menu.getBoundingClientRect();
      if (rect.right > window.innerWidth - 16) menu.classList.add('dropdown-align-right');
    }

    function closeDropdown(item) {
      if (!item) return;
      item.classList.remove('dropdown-open');
      const trigger = item.querySelector('.nav-dropdown-trigger');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    }

    function closeAllDropdowns(exceptItem) {
      dropdownItems.forEach((item) => { if (item !== exceptItem) closeDropdown(item); });
    }

    function openDropdown(item) {
      if (!item) return;
      closeAllDropdowns(item);
      item.classList.add('dropdown-open');
      const trigger = item.querySelector('.nav-dropdown-trigger');
      const menu = item.querySelector('.nav-dropdown');
      if (trigger) trigger.setAttribute('aria-expanded', 'true');
      positionDropdown(menu);
    }

    dropdownItems.forEach((item) => {
      const trigger = item.querySelector('.nav-dropdown-trigger');
      const menu = item.querySelector('.nav-dropdown');
      if (!trigger || !menu) return;

      item.addEventListener('mouseenter', () => {
        if (!supportsDesktopHover()) return;
        if (hoverCloseTimer) { clearTimeout(hoverCloseTimer); hoverCloseTimer = null; }
        if (!item.classList.contains('dropdown-open')) {
          openedByHoverAt = Date.now();
          openDropdown(item);
        }
      });

      item.addEventListener('mouseleave', () => {
        if (!supportsDesktopHover()) return;
        hoverCloseTimer = setTimeout(() => closeDropdown(item), 140);
      });

      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = item.classList.contains('dropdown-open');
        const justOpenedByHover = Date.now() - openedByHoverAt < 280;
        if (isOpen && !justOpenedByHover) closeDropdown(item);
        else openDropdown(item);
      });

      menu.addEventListener('click', (e) => {
        if (e.target.closest('a')) closeAllDropdowns();
      });

      item.addEventListener('keydown', (e) => {
        const links = Array.from(menu.querySelectorAll('.dropdown-item, .dropdown-footer-link'));
        const isOpen = item.classList.contains('dropdown-open');

        if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
          if (document.activeElement === trigger) {
            e.preventDefault();
            openDropdown(item);
            if (e.key === 'ArrowDown' && links[0]) links[0].focus();
          }
          return;
        }
        if (!isOpen) return;

        const activeIdx = links.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          links[activeIdx < 0 ? 0 : (activeIdx + 1) % links.length]?.focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          links[activeIdx <= 0 ? links.length - 1 : activeIdx - 1]?.focus();
        } else if (e.key === 'Home') {
          e.preventDefault();
          links[0]?.focus();
        } else if (e.key === 'End') {
          e.preventDefault();
          links[links.length - 1]?.focus();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          closeDropdown(item);
          trigger.focus();
        }
      });
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.nav-item.has-dropdown')) closeAllDropdowns();
    });

    window.addEventListener('resize', () => {
      const openItem = dropdownItems.find((it) => it.classList.contains('dropdown-open'));
      if (!openItem) return;
      if (window.innerWidth <= 980) closeAllDropdowns();
      else positionDropdown(openItem.querySelector('.nav-dropdown'));
    });

    /* ---- Mobile drawer ---- */
    const navToggle = document.getElementById('navToggle');
    const mobileDrawer = document.getElementById('mobileDrawer');
    const mobileDrawerClose = document.getElementById('mobileDrawerClose');

    function openMobileDrawer() {
      if (!mobileDrawer) return;
      closeAllDropdowns();
      mobileDrawer.classList.add('open');
      mobileDrawer.setAttribute('aria-hidden', 'false');
      if (navToggle) navToggle.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      if (mobileDrawerClose) mobileDrawerClose.focus();
    }

    function closeMobileDrawer() {
      if (!mobileDrawer || !mobileDrawer.classList.contains('open')) return;
      mobileDrawer.classList.remove('open');
      mobileDrawer.setAttribute('aria-hidden', 'true');
      if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    if (navToggle && mobileDrawer) {
      navToggle.addEventListener('click', openMobileDrawer);
      if (mobileDrawerClose) {
        mobileDrawerClose.addEventListener('click', () => {
          closeMobileDrawer();
          navToggle.focus();
        });
      }

      mobileDrawer.addEventListener('click', (e) => {
        if (e.target === mobileDrawer || e.target.closest('a.mobile-nav-link, a.mobile-sub-link, a.btn-primary')) {
          closeMobileDrawer();
        }
      });

      const mobileAccordions = Array.from(mobileDrawer.querySelectorAll('.mobile-nav-item.has-accordion'));
      mobileAccordions.forEach((acc) => {
        const toggle = acc.querySelector('.mobile-accordion-toggle');
        if (!toggle) return;
        toggle.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const wasOpen = acc.classList.contains('open');
          mobileAccordions.forEach((a) => {
            a.classList.remove('open');
            a.querySelector('.mobile-accordion-toggle')?.setAttribute('aria-expanded', 'false');
          });
          if (!wasOpen) {
            acc.classList.add('open');
            toggle.setAttribute('aria-expanded', 'true');
          }
        });
      });

      // Close drawer if viewport grows to desktop width
      window.addEventListener('resize', () => {
        if (window.innerWidth > 980) closeMobileDrawer();
      });
    }

    /* ---- Search modal open/close (results logic lives in search.js) ---- */
    const searchBtn = document.getElementById('searchBtn');
    const searchModal = document.getElementById('globalSearchModal');
    const searchClose = document.getElementById('modalSearchClose');
    if (searchBtn && searchModal) {
      searchBtn.addEventListener('click', () => {
        searchModal.classList.add('active');
        const input = document.getElementById('modalSearchInput');
        if (input) setTimeout(() => input.focus(), 60);
      });
    }
    if (searchClose && searchModal) {
      searchClose.addEventListener('click', () => searchModal.classList.remove('active'));
    }
    if (searchModal) {
      searchModal.addEventListener('click', (e) => {
        if (e.target === searchModal) searchModal.classList.remove('active');
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllDropdowns();
        closeMobileDrawer();
        searchModal?.classList.remove('active');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupInteractions);
  } else {
    setupInteractions();
  }
})();