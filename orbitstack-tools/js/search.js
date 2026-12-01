/**
 * Orbitstack Tools - Global Search Engine
 * Real-time instant search with suggestions, recent tools, popular pills, and keyboard navigation.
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

  // Resolve URL accurately whether user is at root (index.html), inside /tools/, or on clean Vercel URL
  function resolveToolUrl(tool) {
    if (!tool || !tool.url) return '/';
    const path = window.location.pathname;
    if (window.location.protocol !== 'file:' && tool.route && !path.includes('/orbitstack-tools/')) {
      return tool.route;
    }
    if (path.includes('/tools/')) {
      return tool.url.replace(/^tools\//, '');
    }
    return tool.url;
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
      let recents = getRecentToolIds().filter(id => id !== toolId);
      recents.unshift(toolId);
      if (recents.length > 5) recents = recents.slice(0, 5);
      localStorage.setItem(RECENT_TOOLS_KEY, JSON.stringify(recents));
    } catch (e) {
      console.warn('Recent tools storage error', e);
    }
  }

  // Track clicks on tool links across the site
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href*="tools/"], a.dropdown-item, a.tool-card, a.suggestion-item');
    if (link) {
      const href = link.getAttribute('href') || '';
      const tool = window.OrbitstackCatalog?.getAll()?.find(t =>
        href.includes(t.slug) || href.includes(t.id) || href.endsWith(t.url)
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

    // Keyboard navigation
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
        if (activeIndex >= 0 && items[activeIndex]) {
          items[activeIndex].click();
        } else if (items.length > 0) {
          items[0].click();
        }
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
    searchModalBtn.addEventListener('click', () => {
      openSearchModal();
    });

    // Ctrl+K shortcut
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
          const results = window.OrbitstackCatalog.search(q);
          renderModalResults(results);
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
    const recentTools = recentIds.map(id => catalog.getById(id)).filter(Boolean);
    const popularTools = allTools.filter(t => t.featured).slice(0, 4);

    let html = '';

    // Recent tools section
    if (recentTools.length > 0) {
      html += `
        <div style="font-size: 0.76rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); margin: 6px 0 8px;">Recently Used</div>
        <div style="display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px;">
          ${recentTools.map(t => renderToolItemHtml(t)).join('')}
        </div>
      `;
    }

    // Popular Tools section
    html += `
      <div style="font-size: 0.76rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); margin: 6px 0 8px;">Popular Tools</div>
      <div style="display: flex; flex-direction: column; gap: 6px;">
        ${popularTools.map(t => renderToolItemHtml(t)).join('')}
      </div>
    `;

    modalSearchResults.innerHTML = html;
  }

  function renderSuggestions(tools, container) {
    if (!tools || tools.length === 0) {
      container.innerHTML = `<div class="no-results-msg" style="padding: 12px; font-size: 0.88rem; color: var(--text-muted);">No tools found matching your search.</div>`;
      container.classList.add('open');
      return;
    }

    container.innerHTML = tools.slice(0, 6).map((t, idx) => `
      <a href="${resolveToolUrl(t)}" class="suggestion-item" data-index="${idx}">
        <div class="suggestion-icon">${t.iconSvg}</div>
        <div>
          <div class="suggestion-name">${t.name}</div>
          <div class="suggestion-cat">${t.categoryName}</div>
        </div>
      </a>
    `).join('');

    container.classList.add('open');
  }

  function updateActiveItem(items) {
    items.forEach((it, idx) => {
      if (idx === activeIndex) {
        it.classList.add('active');
        it.scrollIntoView({ block: 'nearest' });
      } else {
        it.classList.remove('active');
      }
    });
  }

  function renderToolItemHtml(t) {
    return `
      <a href="${resolveToolUrl(t)}" class="suggestion-item" style="display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: var(--radius-sm); border: 1px solid var(--border-color); background: var(--bg-subtle); text-decoration: none; transition: var(--transition);">
        <div class="suggestion-icon" style="width: 34px; height: 34px; border-radius: 8px; background: var(--primary-light); color: var(--primary); display: flex; align-items: center; justify-content: center; flex-shrink: 0;">${t.iconSvg}</div>
        <div style="min-width: 0; flex: 1;">
          <div class="suggestion-name" style="font-weight: 600; color: var(--text-main); font-size: 0.9rem;">${t.name}</div>
          <div class="suggestion-cat" style="font-size: 0.78rem; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${t.categoryName} &bull; ${t.description}</div>
        </div>
      </a>
    `;
  }

  function renderModalResults(tools) {
    if (!modalSearchResults) return;
    if (!tools || tools.length === 0) {
      modalSearchResults.innerHTML = `<div class="no-results-msg" style="padding: 20px; text-align: center; color: var(--text-muted);">No tools found matching your query.</div>`;
      return;
    }

    modalSearchResults.innerHTML = tools.map(t => renderToolItemHtml(t)).join('');
  }
});
