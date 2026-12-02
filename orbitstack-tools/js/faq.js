/**
 * Orbitstack Tools - Shared Accessible FAQ Accordion Controller
 * Single reusable controller across homepage, directory, tool, company, legal & 404 pages.
 */
(function (global) {
  'use strict';

  function initFaqAccordions(root = document) {
    const groups = Array.from(root.querySelectorAll('.orbit-faq-section, .tool-faq-section, .about-faq-list, #faqs'));
    if (!groups.length && root.querySelector('.faq-item')) {
      groups.push(root);
    }

    groups.forEach((group, groupIdx) => {
      const items = Array.from(group.querySelectorAll('.faq-item'));
      if (!items.length) return;

      const setState = (item, open) => {
        const btn = item.querySelector('.faq-question');
        const panel = item.querySelector('.faq-answer');
        item.classList.toggle('active', open);
        if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (panel) panel.setAttribute('aria-hidden', open ? 'false' : 'true');
      };

      items.forEach((item, idx) => {
        const btn = item.querySelector('.faq-question');
        const panel = item.querySelector('.faq-answer');
        if (!btn || !panel) return;

        // Assign deterministic unique IDs & ARIA wiring if absent
        if (!btn.id) btn.id = `faq-q-${groupIdx + 1}-${idx + 1}`;
        if (!panel.id) panel.id = `faq-a-${groupIdx + 1}-${idx + 1}`;
        btn.setAttribute('aria-controls', panel.id);
        panel.setAttribute('role', 'region');
        panel.setAttribute('aria-labelledby', btn.id);

        setState(item, item.classList.contains('active'));

        if (btn.dataset.faqBound === 'true') return;
        btn.dataset.faqBound = 'true';

        btn.addEventListener('click', () => {
          const isOpen = item.classList.contains('active');
          items.forEach((other) => setState(other, false));
          if (!isOpen) setState(item, true);
        });

        btn.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            items[(idx + 1) % items.length]?.querySelector('.faq-question')?.focus();
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            items[(idx - 1 + items.length) % items.length]?.querySelector('.faq-question')?.focus();
          } else if (e.key === 'Home') {
            e.preventDefault();
            items[0]?.querySelector('.faq-question')?.focus();
          } else if (e.key === 'End') {
            e.preventDefault();
            items[items.length - 1]?.querySelector('.faq-question')?.focus();
          }
        });
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initFaqAccordions(document));
  } else {
    initFaqAccordions(document);
  }

  global.OrbitstackFaq = {
    init: initFaqAccordions
  };
})(window);
