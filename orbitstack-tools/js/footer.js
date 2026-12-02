/**
 * Orbitstack - Centralized Shared Footer Component
 * Renders one consistent, accessible, Light & Dark mode responsive footer across all pages.
 * All links resolve via OrbitstackRoutes to clean URLs with fallback support.
 */

(function () {
  'use strict';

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
    FALLBACK_ROUTES[id] = `/tools/${id}`;
  });
  [
    'add-pages-to-pdf', 'pdf-to-word', 'pdf-to-excel', 'pdf-to-powerpoint',
    'pdf-to-txt', 'pdf-to-png', 'pdf-editor', 'sign-pdf', 'crop-pdf',
    'protect-pdf', 'unlock-pdf', 'redact-pdf', 'add-watermark',
    'add-page-numbers', 'remove-pdf-metadata', 'pdf-compare'
  ].forEach((id) => {
    FALLBACK_ROUTES[id] = `/tools/pdf/${id}`;
  });

  function routeHref(idOrRoute, query = '') {
    const r = window.OrbitstackRoutes;
    if (r && typeof r.resolveHref === 'function') {
      return r.resolveHref(idOrRoute, query);
    }
    const base = FALLBACK_ROUTES[idOrRoute] || (idOrRoute.startsWith('/') ? idOrRoute : `/${idOrRoute}`);
    const q = query ? (query.startsWith('?') ? query : `?${query}`) : '';
    return `${base}${q}`;
  }

  function renderFooter(footerEl) {
    const currentYear = new Date().getFullYear();

    footerEl.innerHTML = `
      <div class="footer-glow-top-left" aria-hidden="true"></div>
      <div class="footer-glow-bottom-left" aria-hidden="true"></div>
      <div class="footer-glow-top-right" aria-hidden="true"></div>
      <div class="footer-glow-bottom-right" aria-hidden="true"></div>

      <div class="site-container">
        <div class="footer-main-grid">
          <!-- Column 1: Brand Information -->
          <div class="footer-brand-col">
            <div class="footer-brand-header">
              <a href="${routeHref('home')}" class="footer-brand-logo" aria-label="Orbitstack Home">
                <svg class="footer-logo-svg" viewBox="0 0 176 38" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <defs>
                    <linearGradient id="ftPlanet" x1="4" y1="4" x2="34" y2="34" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stop-color="#A78BFA"/>
                      <stop offset="50%" stop-color="#8B5CF6"/>
                      <stop offset="100%" stop-color="#6738E8"/>
                    </linearGradient>
                    <linearGradient id="ftRing" x1="0" y1="0" x2="38" y2="38" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stop-color="#C4B5FD"/>
                      <stop offset="100%" stop-color="#6738E8"/>
                    </linearGradient>
                  </defs>
                  <circle cx="19" cy="19" r="11" fill="url(#ftPlanet)"/>
                  <circle cx="16" cy="15" r="3.5" fill="#FFFFFF" fill-opacity="0.35"/>
                  <ellipse cx="19" cy="19" rx="16" ry="6" transform="rotate(-28 19 19)" stroke="url(#ftRing)" stroke-width="2.5" fill="none"/>
                  <circle cx="31" cy="12" r="2.2" fill="#8B5CF6" stroke="#FFFFFF" stroke-width="1"/>
                  <text x="44" y="26" font-family="'Poppins', 'Inter', sans-serif" font-weight="700" font-size="20" class="footer-logo-wordmark-dark">Orbit<tspan fill="#8B5CF6">stack</tspan></text>
                </svg>
              </a>
              <span class="footer-suite-badge">Tools Platform</span>
            </div>

            <p class="footer-brand-desc">
              Orbitstack provides powerful, easy-to-use online tools for image processing, PDF management, and digital productivity. Our goal is to make everyday digital tasks faster, simpler, and more accessible.
            </p>

            <div class="footer-contact-links">
              <a href="https://orbitstack.in/" target="_blank" rel="noopener noreferrer" class="footer-meta-link">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                <span>https://orbitstack.in/</span>
              </a>
              <a href="mailto:contact@orbitstack.in" class="footer-meta-link">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                <span>contact@orbitstack.in</span>
              </a>
            </div>

            <div class="footer-social-row" aria-label="Orbitstack Social Links">
              <a href="https://github.com/DEEPAKCHY920" target="_blank" rel="noopener noreferrer" class="social-icon-btn" aria-label="GitHub">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>
              </a>
              <a href="https://www.linkedin.com/in/deepakchy1710/" target="_blank" rel="noopener noreferrer" class="social-icon-btn" aria-label="LinkedIn">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
              </a>
              <a href="https://www.instagram.com/deepakchy1710/" target="_blank" rel="noopener noreferrer" class="social-icon-btn" aria-label="Instagram">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
              </a>
              <a href="https://x.com/Deepak_Chy920" target="_blank" rel="noopener noreferrer" class="social-icon-btn" aria-label="X (Twitter)">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
            </div>
          </div>

          <!-- Column 2: Image Tools -->
          <div class="footer-nav-col footer-col-open">
            <button type="button" class="footer-col-toggle" aria-expanded="true">
              <span class="footer-col-header">
                <span class="col-header-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                </span>
                <h4>Image Tools</h4>
              </span>
              <svg class="footer-col-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            <ul class="footer-nav-list">
              <li><a href="${routeHref('image-compressor')}"><span>Image Compressor</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('image-resizer')}"><span>Image Resizer</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('image-cropper')}"><span>Image Cropper</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('jpg-to-png')}"><span>JPG to PNG</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('png-to-jpg')}"><span>PNG to JPG</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('image-to-webp')}"><span>Image to WEBP</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('webp-to-jpg')}"><span>WEBP to JPG</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('image-editor')}"><span>Image Editor</span><span class="chevron">&rsaquo;</span></a></li>
            </ul>
          </div>

          <!-- Column 3: PDF Tools -->
          <div class="footer-nav-col">
            <button type="button" class="footer-col-toggle" aria-expanded="false">
              <span class="footer-col-header">
                <span class="col-header-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/></svg>
                </span>
                <h4>PDF Tools</h4>
              </span>
              <svg class="footer-col-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            <ul class="footer-nav-list">
              <li><a href="${routeHref('image-to-pdf')}"><span>Image to PDF</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('merge-pdf')}"><span>Merge PDF</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('compress-pdf')}"><span>Compress PDF</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('split-pdf')}"><span>Split PDF</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('pdf-to-jpg')}"><span>PDF to JPG</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('jpg-to-pdf')}"><span>JPG to PDF</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('rotate-pdf')}"><span>Rotate PDF</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('word-to-pdf')}"><span>Word to PDF</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('add-pages-to-pdf')}"><span>Add Pages to PDF</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('pdf-editor')}"><span>PDF Editor</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('pdf-to-word')}"><span>PDF to Word</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('sign-pdf')}"><span>Sign PDF</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('protect-pdf')}"><span>Protect PDF</span><span class="chevron">&rsaquo;</span></a></li>
            </ul>
          </div>

          <!-- Column 4: Company -->
          <div class="footer-nav-col">
            <button type="button" class="footer-col-toggle" aria-expanded="false">
              <span class="footer-col-header">
                <span class="col-header-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
                </span>
                <h4>Company</h4>
              </span>
              <svg class="footer-col-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            <ul class="footer-nav-list">
              <li><a href="${routeHref('document-tools')}"><span>Document Tools</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('merge-word-documents')}"><span>Merge Word Docs</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('excel-to-pdf')}"><span>Excel to PDF</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('powerpoint-to-pdf')}"><span>PowerPoint to PDF</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('markdown-editor')}"><span>Markdown Editor</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('developer-tools')}"><span>Developer Tools</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('about')}"><span>About Us</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('contact')}"><span>Contact Us</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('help')}"><span>Help Center</span><span class="chevron">&rsaquo;</span></a></li>
            </ul>
          </div>

          <!-- Column 5: Legal -->
          <div class="footer-nav-col">
            <button type="button" class="footer-col-toggle" aria-expanded="false">
              <span class="footer-col-header">
                <span class="col-header-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                </span>
                <h4>Legal</h4>
              </span>
              <svg class="footer-col-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            <ul class="footer-nav-list">
              <li><a href="${routeHref('privacy-policy')}"><span>Privacy Policy</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('terms')}"><span>Terms &amp; Conditions</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('disclaimer')}"><span>Disclaimer</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('cookie-policy')}"><span>Cookie Policy</span><span class="chevron">&rsaquo;</span></a></li>
              <li><a href="${routeHref('copyright-policy')}"><span>Copyright Policy</span><span class="chevron">&rsaquo;</span></a></li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom-bar">
          <p class="footer-copyright">
            &copy; <span id="orbitFooterYear">${currentYear}</span> <strong>Orbitstack</strong>. All rights reserved.
          </p>

          <div class="footer-bottom-links">
            <a href="${routeHref('privacy-policy')}">Privacy Policy</a>
            <span class="dot" aria-hidden="true">&bull;</span>
            <a href="${routeHref('terms')}">Terms &amp; Conditions</a>
            <span class="dot" aria-hidden="true">&bull;</span>
            <a href="${routeHref('contact')}">Contact</a>
            <span class="footer-credit-divider" aria-hidden="true">|</span>
            <a href="https://orbitstack.in/" target="_blank" rel="noopener noreferrer" class="footer-product-badge">
              <span>A Product of</span> <strong>Orbitstack</strong>
            </a>
          </div>
        </div>
      </div>
    `;

    const cols = Array.from(footerEl.querySelectorAll('.footer-nav-col'));
    cols.forEach((col) => {
      const btn = col.querySelector('.footer-col-toggle');
      if (!btn) return;
      btn.addEventListener('click', () => {
        if (window.innerWidth > 640) return;
        const isOpen = col.classList.contains('footer-col-open');
        cols.forEach((c) => {
          c.classList.remove('footer-col-open');
          const b = c.querySelector('.footer-col-toggle');
          if (b) b.setAttribute('aria-expanded', 'false');
        });
        if (!isOpen) {
          col.classList.add('footer-col-open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  function initFooters() {
    document.querySelectorAll('footer.site-footer').forEach(renderFooter);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFooters);
  } else {
    initFooters();
  }
})();
