/**
 * Orbitstack Tools - Homepage Controller
 * Renders complete clickable tool cards, popular tools, category filtering, search shortcuts, and FAQ accordions.
 */

document.addEventListener('DOMContentLoaded', () => {
  const toolsGrid = document.getElementById('toolsGrid');
  const popularGrid = document.getElementById('popularToolsGrid');
  const toolsCountLabel = document.getElementById('toolsFilterCount');
  const catPills = document.querySelectorAll('.cat-pill');
  const searchChips = document.querySelectorAll('[data-search-term]');
  const heroSearchInput = document.getElementById('heroSearchInput');
  const faqItems = Array.from(document.querySelectorAll('.faq-item'));

  function getToolHref(tool) {
    if (window.OrbitstackRoutes && typeof window.OrbitstackRoutes.resolveHref === 'function') {
      return window.OrbitstackRoutes.resolveHref(tool.slug || tool.route);
    }
    return tool.route || tool.url;
  }

  function renderCards(container, tools, actionLabel = 'Use Tool') {
    if (!container) return;

    if (!tools || tools.length === 0) {
      container.innerHTML = `
        <div class="tool-card tool-card-empty">
          <p>No utilities match this category right now.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = tools.map((tool) => `
      <a href="${getToolHref(tool)}" class="tool-card tool-card-clickable" data-tool-id="${tool.id}">
        <div class="tool-card-top">
          <div class="tool-card-icon ${tool.iconColor}">
            ${tool.iconSvg}
          </div>
          <span class="tool-category-badge">${tool.categoryName}</span>
        </div>

        <h3 class="tool-card-title">${tool.name}</h3>
        <p class="tool-card-desc">${tool.description}</p>

        <div class="tool-card-footer">
          <span class="tool-card-link">
            <span>${actionLabel}</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
          </span>
        </div>
      </a>
    `).join('');
  }

  function applyCategoryFilter(category) {
    if (!window.OrbitstackCatalog) return;
    const tools = window.OrbitstackCatalog.getByCategory(category || 'all');

    catPills.forEach((p) => {
      const isActive = (p.dataset.category || 'all') === (category || 'all');
      p.classList.toggle('active', isActive);
      p.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    if (toolsCountLabel) {
      toolsCountLabel.textContent = `Showing ${tools.length} tool${tools.length === 1 ? '' : 's'}`;
    }

    renderCards(toolsGrid, tools, 'Use Tool');
  }

  // Initial render from tools-data.js
  if (window.OrbitstackCatalog) {
    if (popularGrid) {
      renderCards(popularGrid, window.OrbitstackCatalog.getPopular(), 'Open Tool');
    }
    const urlCat = new URLSearchParams(window.location.search).get('category') || 'all';
    applyCategoryFilter(urlCat);
  }

  // Category Pills Filter (no page reload)
  catPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      applyCategoryFilter(pill.dataset.category || 'all');
    });
  });

  // Ecosystem cards & quick-filter triggers
  document.querySelectorAll('[data-select-category]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-select-category') || 'all';
      applyCategoryFilter(cat);
      document.getElementById('tools-directory')?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Hero Popular Search Chips
  searchChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const term = chip.getAttribute('data-search-term') || '';
      if (heroSearchInput) {
        heroSearchInput.value = term;
        heroSearchInput.focus();
        heroSearchInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
  });

  // Accessible FAQ Accordion
  function syncFaqAria(item, open) {
    const qBtn = item.querySelector('.faq-question');
    const ans = item.querySelector('.faq-answer');
    item.classList.toggle('active', open);
    if (qBtn) qBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (ans) ans.setAttribute('aria-hidden', open ? 'false' : 'true');
  }

  faqItems.forEach((item) => {
    const q = item.querySelector('.faq-question');
    if (!q) return;
    syncFaqAria(item, item.classList.contains('active'));
    q.addEventListener('click', () => {
      const isOpen = item.classList.contains('active');
      faqItems.forEach((i) => syncFaqAria(i, false));
      if (!isOpen) syncFaqAria(item, true);
    });
  });
});
