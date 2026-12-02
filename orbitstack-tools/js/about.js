/**
 * Orbitstack Tools - About Page Interactive Controller
 * Powers accessible FAQ accordions and fail-safe progressive reveals.
 */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', () => {
    if (window.OrbitstackFaq && typeof window.OrbitstackFaq.init === 'function') {
      window.OrbitstackFaq.init(document);
    }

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
