/**
 * Orbitstack Tools - Global Search Engine
 * Real-time instant search across tools-data.js using OrbitstackRoutes clean URLs.
 */

document.addEventListener('DOMContentLoaded', () => {
  const heroSearchInput = document.getElementById('heroSearchInput');
  const suggestionsDropdown = document.getElementById('searchSuggestionsDropdown');
  const heroSearchBtn = document.getElementById('heroSearchBtn');

  const searchModalBtn = document.getElementById('searchBtn');
  const globalSearchModal = document.getElementById('globalSearchModal');
  const modalSearchInput = document.getElementById('modalSearchInput');
  const modalSearchResults = document.getElementById('modalSearchResults');
  const modalSearchClose = document.getElementById('modalSearchClose');

  const RECENT_TOOLS_KEY = 'orbitstack_recent_tools';
  let activeIndex = -1;

  function resolveToolUrl(tool) {
    if (!tool) return '/';
    if (window.OrbitstackRoutes && typeof window.OrbitstackRoutes.resolveHref === 'function') {
      return window.OrbitstackRoutes.resolveHref(tool.slug || tool.route);
    }
    return tool.route || `/${tool.url}`;
  }

  function getRecentToolIds() {
    try {
      return JSON.parse(localStorage.getItem(RECENT_TOOLS_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function trackToolUsage(toolId) {
    if (!toolId) return;
    try {
      let recents = getRecentToolIds().filter((id) => id !== toolId);
      recents.unshift(toolId);
      if (recents.length > 5) recents = recents.slice(0, 5);
      localStorage.setItem(RECENT_TOOLS_KEY, JSON.stringify(recents));
    } catch (e) {}
  }

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a.dropdown-item, a.tool-card, a.suggestion-item');
    if (link) {
      const href = link.getAttribute('href') || '';
      const tool = window.OrbitstackCatalog?.getAll()?.find((t) =>
        href.includes(t.slug) || href.includes(t.id)
      );
      if (tool) trackToolUsage(tool.id);
    }
  });

  // 1. Homepage Hero Search
  if (heroSearchInput && suggestionsDropdown) {
    heroSearchInput.addEventListener('input', (e) => {
      const q = e.target.value.trim();
      if (!q) {
        suggestionsDropdown.classList.remove('open');
        suggestionsDropdown.innerHTML = '';
        activeIndex = -1;
        return;
      }
      const results = window.OrbitstackCatalog ? window.OrbitstackCatalog.search(q) : [];
      renderSuggestions(results, suggestionsDropdown);
    });

    heroSearchInput.addEventListener('keydown', (e) => {
      const items = suggestionsDropdown.querySelectorAll('.suggestion-item');
      if (!items.length) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIndex = (activeIndex + 1) % items.length;
        updateActiveItem(items);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIndex = (activeIndex - 1 + items.length) % items.length;
        updateActiveItem(items);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeIndex >= 0 && items[activeIndex]) items[activeIndex].click();
        else if (items.length > 0) items[0].click();
      } else if (e.key === 'Escape') {
        suggestionsDropdown.classList.remove('open');
      }
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.hero-search-wrapper') && !e.target.closest('.popular-search-chip')) {
        suggestionsDropdown.classList.remove('open');
      }
    });

    if (heroSearchBtn) {
      heroSearchBtn.addEventListener('click', () => {
        const q = heroSearchInput.value.trim();
        if (q && window.OrbitstackCatalog) {
          const results = window.OrbitstackCatalog.search(q);
          if (results.length > 0) {
            trackToolUsage(results[0].id);
            window.location.href = resolveToolUrl(results[0]);
          }
        }
      });
    }
  }

  // 2. Global Search Modal (from navbar / Ctrl+K)
  if (searchModalBtn && globalSearchModal) {
    searchModalBtn.addEventListener('click', openSearchModal);

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearchModal();
      }
    });

    if (modalSearchClose) {
      modalSearchClose.addEventListener('click', () => globalSearchModal.classList.remove('active'));
    }

    globalSearchModal.addEventListener('click', (e) => {
      if (e.target === globalSearchModal) globalSearchModal.classList.remove('active');
    });

    if (modalSearchInput) {
      modalSearchInput.addEventListener('input', (e) => {
        const q = e.target.value.trim();
        if (!q) {
          renderModalDefaultState();
        } else if (window.OrbitstackCatalog) {
          renderModalResults(window.OrbitstackCatalog.search(q));
        }
      });
    }
  }

  function openSearchModal() {
    globalSearchModal.classList.add('active');
    if (modalSearchInput) {
      modalSearchInput.value = '';
      setTimeout(() => modalSearchInput.focus(), 100);
      renderModalDefaultState();
    }
  }

  function renderModalDefaultState() {
    if (!modalSearchResults || !window.OrbitstackCatalog) return;
    const catalog = window.OrbitstackCatalog;
    const allTools = catalog.getAll();
    const recentIds = getRecentToolIds();
    const recentTools = recentIds.map((id) => catalog.getById(id)).filter(Boolean);
    const popularTools = allTools.filter((t) => t.popular || t.featured).slice(0, 4);

    let html = '';
    if (recentTools.length > 0) {
      html += `<div style="font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); padding: 4px 8px;">Recent Tools</div>`;
      html += buildModalItemsHtml(recentTools);
    }
    html += `<div style="font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); padding: 10px 8px 4px;">Popular Tools</div>`;
    html += buildModalItemsHtml(popularTools);
    modalSearchResults.innerHTML = html;
  }

  function renderSuggestions(tools, container) {
    activeIndex = -1;
    if (tools.length === 0) {
      container.innerHTML = `<div class="no-results-msg">No matching tools found. Try "Image Compressor", "Merge PDF", "Split PDF", or "JSON".</div>`;
      container.classList.add('open');
      return;
    }

    container.innerHTML = tools.slice(0, 7).map((t, idx) => `
      <a href="${resolveToolUrl(t)}" class="suggestion-item" data-index="${idx}">
        <div class="suggestion-icon">${t.iconSvg}</div>
        <div class="suggestion-info">
          <div class="suggestion-name">${t.name}</div>
          <div class="suggestion-cat">${t.categoryName}</div>
        </div>
      </a>
    `).join('');
    container.classList.add('open');
  }

  function updateActiveItem(items) {
    items.forEach((item, idx) => {
      item.classList.toggle('active', idx === activeIndex);
      if (idx === activeIndex) item.scrollIntoView({ block: 'nearest' });
    });
  }

  function renderModalResults(tools) {
    if (!modalSearchResults) return;
    if (tools.length === 0) {
      modalSearchResults.innerHTML = `<div style="text-align: center; padding: 24px; color: var(--text-muted);">No tools found matching your query.</div>`;
      return;
    }
    modalSearchResults.innerHTML = buildModalItemsHtml(tools);
  }

  function buildModalItemsHtml(tools) {
    return tools.map((t) => `
      <a href="${resolveToolUrl(t)}" class="suggestion-item" style="display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: var(--radius-md); border: 1px solid var(--border-color); text-decoration: none;">
        <div class="tool-card-icon ${t.iconColor}" style="width: 38px; height: 38px; border-radius: 9px; flex-shrink: 0;">${t.iconSvg}</div>
        <div style="flex: 1; min-width: 0;">
          <div style="font-size: 0.92rem; font-weight: 700; color: var(--text-main);">${t.name}</div>
          <div style="font-size: 0.76rem; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${t.description}</div>
        </div>
        <span style="font-size: 0.75rem; font-weight: 600; color: var(--primary);">&rarr;</span>
      </a>
    `).join('');
  }
});
