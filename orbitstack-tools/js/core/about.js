/**
 * Orbitstack Tools - About Page Interactive Controller
 * Powers accessible FAQ accordions and fail-safe progressive reveals.
 */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', () => {
    const faqItems = Array.from(document.querySelectorAll('.about-faq-list .faq-item'));
    function setFaqState(item, expanded) {
      const btn = item.querySelector('.faq-question');
      const panel = item.querySelector('.faq-answer');
      item.classList.toggle('active', expanded);
      if (btn) btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      if (panel) panel.setAttribute('aria-hidden', expanded ? 'false' : 'true');
    }
    faqItems.forEach((item, index) => {
      const btn = item.querySelector('.faq-question');
      if (!btn) return;
      setFaqState(item, item.classList.contains('active'));
      btn.addEventListener('click', () => {
        const isOpen = item.classList.contains('active');
        faqItems.forEach((other) => setFaqState(other, false));
        if (!isOpen) setFaqState(item, true);
      });
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          faqItems[(index + 1) % faqItems.length]?.querySelector('.faq-question')?.focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          faqItems[(index - 1 + faqItems.length) % faqItems.length]?.querySelector('.faq-question')?.focus();
        }
      });
    });

    // Ensure all reveals remain visible by default; animate smoothly only when IntersectionObserver is available
    const revealEls = document.querySelectorAll('.about-reveal');
    if ('IntersectionObserver' in window && revealEls.length) {
      document.documentElement.classList.add('js-about-reveal');
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.05, rootMargin: '0px 0px -16px 0px' });
      revealEls.forEach((el) => observer.observe(el));
      setTimeout(() => {
        revealEls.forEach((el) => el.classList.add('is-visible'));
      }, 450);
    } else {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    }
  });
})();
