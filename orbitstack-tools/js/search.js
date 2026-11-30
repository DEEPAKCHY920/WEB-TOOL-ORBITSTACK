/**
 * Orbitstack Tools - Global Search Engine
 * Real-time instant search with suggestions, category matches, and keyboard navigation.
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

  let activeIndex = -1;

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

      const results = window.OrbitstackCatalog.search(q);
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
      if (!e.target.closest('.hero-search-wrapper')) {
        suggestionsDropdown.classList.remove('open');
      }
    });

    if (heroSearchBtn) {
      heroSearchBtn.addEventListener('click', () => {
        const q = heroSearchInput.value.trim();
        if (q) {
          const results = window.OrbitstackCatalog.search(q);
          if (results.length > 0) {
            window.location.href = results[0].url;
          }
        }
      });
    }
  }

  // 2. Global Search Modal (from navbar)
  if (searchModalBtn && globalSearchModal) {
    searchModalBtn.addEventListener('click', () => {
      globalSearchModal.classList.add('active');
      if (modalSearchInput) {
        setTimeout(() => modalSearchInput.focus(), 100);
        renderModalResults(window.OrbitstackCatalog.getAll());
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
        const results = window.OrbitstackCatalog.search(q);
        renderModalResults(results);
      });
    }
  }

  function renderSuggestions(tools, container) {
    if (!tools || tools.length === 0) {
      container.innerHTML = `<div class="no-results-msg">No tools found matching your search.</div>`;
      container.classList.add('open');
      return;
    }

    container.innerHTML = tools.slice(0, 6).map((t, idx) => `
      <a href="${t.url}" class="suggestion-item" data-index="${idx}">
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

  function renderModalResults(tools) {
    if (!modalSearchResults) return;
    if (!tools || tools.length === 0) {
      modalSearchResults.innerHTML = `<div class="no-results-msg">No tools found matching your query.</div>`;
      return;
    }

    modalSearchResults.innerHTML = tools.map(t => `
      <a href="${t.url}" class="suggestion-item">
        <div class="suggestion-icon">${t.iconSvg}</div>
        <div>
          <div class="suggestion-name">${t.name}</div>
          <div class="suggestion-cat">${t.categoryName} • ${t.description}</div>
        </div>
      </a>
    `).join('');
  }
});
