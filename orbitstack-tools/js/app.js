/**
 * Orbitstack Tools - Homepage Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  const toolsGrid = document.getElementById('toolsGrid');
  const catPills = document.querySelectorAll('.cat-pill');
  const faqItems = document.querySelectorAll('.faq-item');

  let activeCategory = 'all';

  // Render initial tools
  if (toolsGrid && window.OrbitstackCatalog) {
    renderTools(window.OrbitstackCatalog.getAll());
  }

  // Category Pills Filter
  catPills.forEach(pill => {
    pill.addEventListener('click', () => {
      catPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');

      activeCategory = pill.dataset.category || 'all';

      if (activeCategory === 'all') {
        renderTools(window.OrbitstackCatalog.getAll());
      } else if (activeCategory === 'coming-soon' || activeCategory === 'developer') {
        if (toolsGrid) {
          toolsGrid.innerHTML = `
            <div class="tool-card" style="grid-column: 1 / -1; text-align: center; padding: 52px 24px;">
              <div style="display: inline-flex; padding: 6px 14px; border-radius: 999px; background: var(--primary-light); color: var(--primary); font-size: 0.78rem; font-weight: 700; margin-bottom: 12px;">COMING SOON</div>
              <h3 class="tool-card-title" style="font-size: 1.4rem; margin-bottom: 8px;">Coming Soon</h3>
              <p class="tool-card-desc" style="max-width: 520px; margin: 0 auto;">New online utilities are coming soon. Try our PDF and Image tools above!</p>
            </div>
          `;
        }
      } else {
        renderTools(window.OrbitstackCatalog.getByCategory(activeCategory));
      }
    });
  });

  // Render Tool Cards
  function renderTools(tools) {
    if (!toolsGrid) return;

    if (!tools || tools.length === 0) {
      toolsGrid.innerHTML = `
        <div style="grid-column: 1 / -1; padding: 40px; text-align: center; color: var(--text-muted); background: #FFFFFF; border-radius: var(--radius-lg); border: 1px dashed var(--border-color);">
          <p>No tools available in this category yet. Check back soon!</p>
        </div>
      `;
      return;
    }

    toolsGrid.innerHTML = tools.map(tool => `
      <div class="tool-card">
        <div class="tool-card-top">
          <div class="tool-card-icon ${tool.iconColor}">
            ${tool.iconSvg}
          </div>
          <span class="tool-category-badge">${tool.categoryName}</span>
        </div>

        <h3 class="tool-card-title">${tool.name}</h3>
        <p class="tool-card-desc">${tool.description}</p>

        <div class="tool-card-footer">
          <a href="${tool.url}" class="tool-card-link">
            <span>Launch Tool</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
          </a>
        </div>
      </div>
    `).join('');
  }

  // FAQ Accordion
  faqItems.forEach(item => {
    const q = item.querySelector('.faq-question');
    if (q) {
      q.addEventListener('click', () => {
        const isOpen = item.classList.contains('active');
        faqItems.forEach(i => i.classList.remove('active'));
        if (!isOpen) item.classList.add('active');
      });
    }
  });
});
