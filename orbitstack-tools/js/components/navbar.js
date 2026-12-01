/**
 * Orbitstack Tools - Centralized Shared Navbar, Mobile Drawer, Modals & Navigation Controller
 * Renders the single source-of-truth navigation bar synchronously into #siteHeader to eliminate FOUC,
 * injects #globalSearchModal, #mobileDrawer, and #toastContainer on demand, and handles:
 *   - Unified Hover + Click dropdowns with viewport edge alignment & single-open enforcement
 *   - Full ARIA + Arrow/Home/End/Escape keyboard navigation
 *   - Light/Dark Theme toggle & persistence
 *   - Mobile Drawer + Scroll Lock + Category Accordions
 *   - Clean-route active page & parent menu highlighting via OrbitstackRoutes
 */

(function () {
  'use strict';

  if (window.__orbitstackNavbarInitialized) return;
  window.__orbitstackNavbarInitialized = true;

  const THEME_KEY = 'orbitstack_theme';
  const r = window.OrbitstackRoutes;

  function hrefFor(idOrRoute, query = '') {
    if (r && typeof r.resolveHref === 'function') {
      return r.resolveHref(idOrRoute, query);
    }
    const base = idOrRoute.startsWith('/') ? idOrRoute : `/${idOrRoute}`;
    return query ? `${base}?${query}` : base;
  }

  function logoSrc() {
    if (r && typeof r.isSubfolderHosted === 'function' && r.isSubfolderHosted()) {
      const p = (typeof window !== 'undefined' ? window.location.pathname : '/').replace(/\\/g, '/');
      if (p.includes('/pages/legal/') || p.includes('/pages/categories/') || /\/tools\/(image|pdf|developer)\//.test(p)) {
        return '../../assets/logo/logo.svg';
      }
      if (p.includes('/pages/') || p.includes('/tools/')) {
        return '../assets/logo/logo.svg';
      }
      return 'assets/logo/logo.svg';
    }
    return '/assets/logo/logo.svg';
  }

  function buildHeaderMarkup() {
    const logo = logoSrc();
    return `
      <div class="site-container">
        <nav class="navbar" aria-label="Main Navigation">
          <a href="${hrefFor('home')}" class="nav-brand" aria-label="Orbitstack Tools Home">
            <img src="${logo}" alt="Orbitstack Logo" class="nav-logo-img" width="150" height="36">
          </a>

          <ul class="nav-menu">
            <li class="nav-item">
              <a href="${hrefFor('home')}" class="nav-link">Home</a>
            </li>
            <li class="nav-item">
              <a href="${hrefFor('all-tools')}" class="nav-link">All Tools</a>
            </li>

            <!-- Image Tools Dropdown -->
            <li class="nav-item has-dropdown">
              <button type="button" class="nav-link nav-dropdown-trigger" id="imageToolsDropdownBtn" aria-haspopup="true" aria-expanded="false" aria-controls="imageToolsDropdownMenu">
                <span>Image Tools</span>
                <svg class="arrow" viewBox="0 0 24 24" fill="none"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
              <div class="nav-dropdown nav-dropdown--wide" id="imageToolsDropdownMenu" role="menu" aria-labelledby="imageToolsDropdownBtn">
                <div class="dropdown-header-label">Image Processing Utilities</div>
                <div class="dropdown-grid">
                  <a href="${hrefFor('image-compressor')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">Image Compressor</span><span class="dropdown-item-desc">Shrink JPG, PNG &amp; WEBP size</span></div>
                    </div>
                    <span class="dropdown-badge badge-popular">Popular</span>
                  </a>
                  <a href="${hrefFor('image-resizer')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">Image Resizer</span><span class="dropdown-item-desc">Resize by pixels or percentage</span></div>
                    </div>
                  </a>
                  <a href="${hrefFor('image-cropper')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6.13 1L6 16a2 2 0 0 0 2 2h15"/><path d="M1 6.13L16 6a2 2 0 0 1 2 2v15"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">Image Cropper</span><span class="dropdown-item-desc">Crop photos with aspect ratios</span></div>
                    </div>
                  </a>
                  <a href="${hrefFor('image-editor')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">Image Editor</span><span class="dropdown-item-desc">Filters, adjust, rotate &amp; export</span></div>
                    </div>
                  </a>
                  <a href="${hrefFor('image-converter')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">Image Converter</span><span class="dropdown-item-desc">Batch JPG, PNG &amp; WEBP convert</span></div>
                    </div>
                  </a>
                  <a href="${hrefFor('jpg-to-png')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">JPG to PNG</span><span class="dropdown-item-desc">Lossless PNG conversion</span></div>
                    </div>
                  </a>
                  <a href="${hrefFor('png-to-jpg')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">PNG to JPG</span><span class="dropdown-item-desc">Background fill &amp; compression</span></div>
                    </div>
                  </a>
                  <a href="${hrefFor('image-to-webp')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">Image to WEBP</span><span class="dropdown-item-desc">Next-gen web optimization</span></div>
                    </div>
                  </a>
                  <a href="${hrefFor('webp-to-jpg')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 15l4-4 4 4"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">WEBP to JPG</span><span class="dropdown-item-desc">Universal JPEG compatibility</span></div>
                    </div>
                  </a>
                </div>
                <div class="dropdown-footer-action">
                  <a href="${hrefFor('all-tools', 'category=image')}" class="dropdown-footer-link" role="menuitem">
                    <span>Explore All Image Tools</span><span>&rarr;</span>
                  </a>
                </div>
              </div>
            </li>

            <!-- PDF Tools Dropdown -->
            <li class="nav-item has-dropdown">
              <button type="button" class="nav-link nav-dropdown-trigger" id="pdfToolsDropdownBtn" aria-haspopup="true" aria-expanded="false" aria-controls="pdfToolsDropdownMenu">
                <span>PDF Tools</span>
                <svg class="arrow" viewBox="0 0 24 24" fill="none"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
              <div class="nav-dropdown nav-dropdown--wide" id="pdfToolsDropdownMenu" role="menu" aria-labelledby="pdfToolsDropdownBtn">
                <div class="dropdown-header-label">PDF Document Suite</div>
                <div class="dropdown-grid">
                  <a href="${hrefFor('image-to-pdf')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">Image to PDF</span><span class="dropdown-item-desc">Photos &amp; scans to PDF</span></div>
                    </div>
                  </a>
                  <a href="${hrefFor('jpg-to-pdf')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">JPG to PDF</span><span class="dropdown-item-desc">Turn JPGs into structured PDF</span></div>
                    </div>
                  </a>
                  <a href="${hrefFor('pdf-to-jpg')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">PDF to JPG</span><span class="dropdown-item-desc">Render PDF pages as images</span></div>
                    </div>
                  </a>
                  <a href="${hrefFor('merge-pdf')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">Merge PDF</span><span class="dropdown-item-desc">Combine multiple PDFs cleanly</span></div>
                    </div>
                    <span class="dropdown-badge badge-popular">Popular</span>
                  </a>
                  <a href="${hrefFor('compress-pdf')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">Compress PDF</span><span class="dropdown-item-desc">Shrink PDF file size</span></div>
                    </div>
                  </a>
                  <a href="${hrefFor('split-pdf')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="5 12 12 5 19 12"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">Split PDF</span><span class="dropdown-item-desc">Extract custom page ranges</span></div>
                    </div>
                  </a>
                  <a href="${hrefFor('rotate-pdf')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">Rotate PDF</span><span class="dropdown-item-desc">Fix page orientation permanently</span></div>
                    </div>
                  </a>
                  <a href="${hrefFor('word-to-pdf')}" class="dropdown-item" role="menuitem">
                    <div class="dropdown-item-left">
                      <div class="dropdown-icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg></div>
                      <div class="dropdown-item-text"><span class="dropdown-item-title">Word to PDF</span><span class="dropdown-item-desc">Convert DOCX documents to PDF</span></div>
                    </div>
                  </a>
                </div>
                <div class="dropdown-footer-action">
                  <a href="${hrefFor('all-tools', 'category=pdf')}" class="dropdown-footer-link" role="menuitem">
                    <span>Explore All PDF Tools</span><span>&rarr;</span>
                  </a>
                </div>
              </div>
            </li>

            <li class="nav-item"><a href="${hrefFor('pages/about')}" class="nav-link">About</a></li>
            <li class="nav-item"><a href="${hrefFor('pages/contact')}" class="nav-link">Contact</a></li>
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

  function buildMobileDrawerMarkup() {
    const logo = logoSrc();
    return `
      <div class="mobile-drawer" id="mobileDrawer" role="dialog" aria-modal="true" aria-label="Mobile Navigation" aria-hidden="true">
        <div class="mobile-drawer-content">
          <div class="mobile-drawer-header">
            <a href="${hrefFor('home')}" aria-label="Orbitstack Tools Home">
              <img src="${logo}" alt="Orbitstack" style="height: 32px;">
            </a>
            <button type="button" class="modal-close-btn" id="mobileDrawerClose" aria-label="Close mobile menu" style="position: static;">&times;</button>
          </div>
          <ul class="mobile-nav-list">
            <li><a href="${hrefFor('home')}" class="mobile-nav-link">Home</a></li>
            <li><a href="${hrefFor('all-tools')}" class="mobile-nav-link">All Tools</a></li>
            <li class="mobile-nav-item has-accordion">
              <button type="button" class="mobile-nav-link mobile-accordion-toggle" aria-expanded="false">
                <span>Image Tools</span>
                <svg class="mobile-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
              <div class="mobile-accordion-content">
                <a href="${hrefFor('image-compressor')}" class="mobile-sub-link">Image Compressor</a>
                <a href="${hrefFor('image-resizer')}" class="mobile-sub-link">Image Resizer</a>
                <a href="${hrefFor('image-cropper')}" class="mobile-sub-link">Image Cropper</a>
                <a href="${hrefFor('image-editor')}" class="mobile-sub-link">Image Editor</a>
                <a href="${hrefFor('image-converter')}" class="mobile-sub-link">Image Converter</a>
                <a href="${hrefFor('jpg-to-png')}" class="mobile-sub-link">JPG to PNG</a>
                <a href="${hrefFor('png-to-jpg')}" class="mobile-sub-link">PNG to JPG</a>
                <a href="${hrefFor('image-to-webp')}" class="mobile-sub-link">Image to WEBP</a>
                <a href="${hrefFor('webp-to-jpg')}" class="mobile-sub-link">WEBP to JPG</a>
                <a href="${hrefFor('all-tools', 'category=image')}" class="mobile-sub-link" style="color: var(--primary); font-weight: 600;">All Image Tools &rarr;</a>
              </div>
            </li>
            <li class="mobile-nav-item has-accordion">
              <button type="button" class="mobile-nav-link mobile-accordion-toggle" aria-expanded="false">
                <span>PDF Tools</span>
                <svg class="mobile-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
              <div class="mobile-accordion-content">
                <a href="${hrefFor('image-to-pdf')}" class="mobile-sub-link">Image to PDF</a>
                <a href="${hrefFor('jpg-to-pdf')}" class="mobile-sub-link">JPG to PDF</a>
                <a href="${hrefFor('pdf-to-jpg')}" class="mobile-sub-link">PDF to JPG</a>
                <a href="${hrefFor('merge-pdf')}" class="mobile-sub-link">Merge PDF</a>
                <a href="${hrefFor('compress-pdf')}" class="mobile-sub-link">Compress PDF</a>
                <a href="${hrefFor('split-pdf')}" class="mobile-sub-link">Split PDF</a>
                <a href="${hrefFor('rotate-pdf')}" class="mobile-sub-link">Rotate PDF</a>
                <a href="${hrefFor('word-to-pdf')}" class="mobile-sub-link">Word to PDF</a>
                <a href="${hrefFor('all-tools', 'category=pdf')}" class="mobile-sub-link" style="color: var(--primary); font-weight: 600;">All PDF Tools &rarr;</a>
              </div>
            </li>
            <li><a href="${hrefFor('pages/about')}" class="mobile-nav-link">About</a></li>
            <li><a href="${hrefFor('pages/contact')}" class="mobile-nav-link">Contact</a></li>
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

  function mountShellSynchronously() {
    const header = document.getElementById('siteHeader') || document.querySelector('header.site-header');
    if (header && !header.querySelector('nav.navbar')) {
      header.innerHTML = buildHeaderMarkup();
    }
  }

  function ensureOverlaysAndToast() {
    if (!document.getElementById('globalSearchModal')) {
      const wrap = document.createElement('div');
      wrap.innerHTML = buildSearchModalMarkup();
      document.body.appendChild(wrap.firstElementChild);
    }
    if (!document.getElementById('mobileDrawer')) {
      const wrap = document.createElement('div');
      wrap.innerHTML = buildMobileDrawerMarkup();
      document.body.appendChild(wrap.firstElementChild);
    }
    if (!document.getElementById('toastContainer')) {
      const tc = document.createElement('div');
      tc.id = 'toastContainer';
      tc.className = 'toast-container';
      tc.setAttribute('aria-live', 'polite');
      document.body.appendChild(tc);
    }
  }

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
      window.showToast(`Switched to ${newTheme === 'dark' ? 'Dark' : 'Light'} Mode`, 'info', 2000);
    }
  }

  function highlightActiveLinks() {
    const canonicalNavPath = r
      ? r.normalizeRoute(window.location.pathname)
      : ((window.location.pathname || '/').replace(/\/+$/, '').replace(/\.html$/i, '') || '/');
    const currentCategory = new URLSearchParams(window.location.search).get('category') || '';

    document.querySelectorAll('.nav-menu .active, .mobile-nav-list .active').forEach((el) => {
      el.classList.remove('active');
      el.removeAttribute('aria-current');
    });

    document.querySelectorAll('.dropdown-item, .dropdown-footer-link, .nav-menu > .nav-item > a.nav-link, .mobile-nav-link, .mobile-sub-link').forEach((link) => {
      const rawHref = link.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('http') || rawHref.startsWith('mailto:')) return;

      const [hrefPathRaw, hrefQuery] = rawHref.split('#')[0].split('?');
      const hrefNorm = r
        ? r.normalizeRoute(hrefPathRaw || '/')
        : ((hrefPathRaw || '/').replace(/\/+$/, '').replace(/\.html$/i, '') || '/');

      const allToolsRoute = (r && r.byId && r.byId['all-tools'] ? r.byId['all-tools'].route : '/pages/categories/all-tools');
      let isMatch = false;
      if (hrefQuery) {
        const qCat = new URLSearchParams(hrefQuery).get('category');
        isMatch = (hrefNorm === canonicalNavPath && qCat && qCat === currentCategory);
      } else if (hrefNorm === allToolsRoute) {
        isMatch = (canonicalNavPath === allToolsRoute && !currentCategory);
      } else {
        isMatch = (hrefNorm === canonicalNavPath);
      }

      if (isMatch) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');

        const parentDropdown = link.closest('.nav-item.has-dropdown');
        if (parentDropdown) {
          parentDropdown.querySelector('.nav-dropdown-trigger')?.classList.add('active');
        }
        const parentAccordion = link.closest('.mobile-nav-item.has-accordion');
        if (parentAccordion) {
          parentAccordion.querySelector('.mobile-accordion-toggle')?.classList.add('active');
        }
      }
    });
  }

  initTheme();
  mountShellSynchronously();
  highlightActiveLinks();

  function setupInteractions() {
    mountShellSynchronously();
    ensureOverlaysAndToast();
    highlightActiveLinks();

    window.showToast = function (message, type = 'info', duration = 3500) {
      const container = document.getElementById('toastContainer');
      if (!container) return;

      const toast = document.createElement('div');
      toast.className = `toast toast-${type}`;

      let iconSvg = '';
      if (type === 'success') {
        iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`;
      } else if (type === 'error') {
        iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
      } else {
        iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
      }

      toast.innerHTML = `
        <div class="toast-icon">${iconSvg}</div>
        <div class="toast-msg">${message}</div>
        <button class="toast-close" type="button" aria-label="Close notification">&times;</button>
      `;

      toast.querySelector('.toast-close').addEventListener('click', () => {
        toast.classList.add('toast-hide');
        setTimeout(() => toast.remove(), 250);
      });

      container.appendChild(toast);

      setTimeout(() => {
        if (toast.parentElement) {
          toast.classList.add('toast-hide');
          setTimeout(() => toast.remove(), 250);
        }
      }, duration);
    };

    const themeToggleBtn = document.getElementById('themeToggle');
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', toggleTheme);
    }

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
      if (rect.right > window.innerWidth - 16) {
        menu.classList.add('dropdown-align-right');
      }
    }

    function closeDropdown(item) {
      if (!item) return;
      item.classList.remove('dropdown-open');
      const trigger = item.querySelector('.nav-dropdown-trigger');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    }

    function closeAllDropdowns(exceptItem = null) {
      dropdownItems.forEach((item) => {
        if (item !== exceptItem) closeDropdown(item);
      });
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

      trigger.setAttribute('aria-haspopup', 'true');
      trigger.setAttribute('aria-expanded', 'false');
      if (menu.id) trigger.setAttribute('aria-controls', menu.id);
      menu.setAttribute('role', 'menu');
      menu.querySelectorAll('.dropdown-item, .dropdown-footer-link').forEach((link) => {
        link.setAttribute('role', 'menuitem');
      });

      item.addEventListener('mouseenter', () => {
        if (!supportsDesktopHover()) return;
        if (hoverCloseTimer) {
          clearTimeout(hoverCloseTimer);
          hoverCloseTimer = null;
        }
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
            if (e.key === 'ArrowDown') links[0]?.focus();
          }
          return;
        }
        if (!isOpen) return;

        const activeIdx = links.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          links[(activeIdx < 0 ? 0 : (activeIdx + 1) % links.length)]?.focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          links[(activeIdx <= 0 ? links.length - 1 : activeIdx - 1)]?.focus();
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
      if (!e.target.closest('.nav-item.has-dropdown')) {
        closeAllDropdowns();
      }
    });

    window.addEventListener('resize', () => {
      const openItem = dropdownItems.find((it) => it.classList.contains('dropdown-open'));
      if (openItem) {
        if (window.innerWidth <= 980) closeAllDropdowns();
        else positionDropdown(openItem.querySelector('.nav-dropdown'));
      }
    });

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
      mobileDrawerClose?.focus();
    }

    function closeMobileDrawer() {
      if (!mobileDrawer || !mobileDrawer.classList.contains('open')) return;
      mobileDrawer.classList.remove('open');
      mobileDrawer.setAttribute('aria-hidden', 'true');
      if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    if (navToggle && mobileDrawer) {
      navToggle.setAttribute('aria-controls', 'mobileDrawer');
      navToggle.setAttribute('aria-expanded', 'false');
      mobileDrawer.setAttribute('aria-hidden', 'true');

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
        toggle.setAttribute('aria-expanded', 'false');
        toggle.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const isOpen = acc.classList.contains('open');
          mobileAccordions.forEach((a) => {
            a.classList.remove('open');
            a.querySelector('.mobile-accordion-toggle')?.setAttribute('aria-expanded', 'false');
          });
          if (!isOpen) {
            acc.classList.add('open');
            toggle.setAttribute('aria-expanded', 'true');
          }
        });
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllDropdowns();
        closeMobileDrawer();
        document.getElementById('globalSearchModal')?.classList.remove('active');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupInteractions);
  } else {
    setupInteractions();
  }
})();
