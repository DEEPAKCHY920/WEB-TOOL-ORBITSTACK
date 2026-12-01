/**
 * Orbitstack Tools - Advanced SaaS Navigation Controller
 * Handles: Unified Hover + Click dropdowns without flicker, Viewport edge detection,
 * Single-open enforcement, ARIA + Keyboard navigation, Theme Toggle, Mobile Accordions,
 * Active Route highlighting, and Global Modals.
 */

(function () {
  'use strict';

  // Prevent duplicate initialization if script is loaded twice
  if (window.__orbitstackNavInitialized) return;
  window.__orbitstackNavInitialized = true;

  // --- THEME ENGINE ---
  const THEME_KEY = 'orbitstack_theme';

  function initTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const currentTheme = savedTheme || (prefersDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', currentTheme);
  }

  function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem(THEME_KEY, newTheme);
    if (window.showToast) {
      window.showToast(`Switched to ${newTheme === 'dark' ? 'Dark' : 'Light'} Mode`, 'info', 2000);
    }
  }

  initTheme();

  document.addEventListener('DOMContentLoaded', () => {
    const themeToggleBtn = document.getElementById('themeToggle');
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', toggleTheme);
    }

    // --- UNIFIED HOVER + CLICK DROPDOWN ENGINE ---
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

      // Desktop Hover Open (debounced leave prevents flickering)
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
        hoverCloseTimer = setTimeout(() => {
          closeDropdown(item);
        }, 140);
      });

      // Click Toggle (works on touch, keyboard, and desktop without hover/click conflict)
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        const isOpen = item.classList.contains('dropdown-open');
        const justOpenedByHover = Date.now() - openedByHoverAt < 280;

        if (isOpen && !justOpenedByHover) {
          closeDropdown(item);
        } else {
          openDropdown(item);
        }
      });

      // Close dropdown when selecting a link inside it
      menu.addEventListener('click', (e) => {
        if (e.target.closest('a')) {
          closeAllDropdowns();
        }
      });

      // Full Keyboard Navigation inside dropdown & trigger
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
          const nextIdx = activeIdx < 0 ? 0 : (activeIdx + 1) % links.length;
          links[nextIdx]?.focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          const prevIdx = activeIdx <= 0 ? links.length - 1 : activeIdx - 1;
          links[prevIdx]?.focus();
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

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.nav-item.has-dropdown')) {
        closeAllDropdowns();
      }
    });

    // Re-check positioning on window resize
    window.addEventListener('resize', () => {
      const openItem = dropdownItems.find((it) => it.classList.contains('dropdown-open'));
      if (openItem) {
        if (window.innerWidth <= 980) {
          closeAllDropdowns();
        } else {
          positionDropdown(openItem.querySelector('.nav-dropdown'));
        }
      }
    });

    // --- MOBILE DRAWER & ACCORDIONS ---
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
        if (e.target === mobileDrawer || e.target.closest('a.mobile-nav-link, a.mobile-sub-link')) {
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

    // --- LOGIN MODAL ---
    const loginBtn = document.getElementById('loginBtn');
    const loginModal = document.getElementById('loginModal');
    const loginModalClose = document.getElementById('loginModalClose');
    const authForm = document.getElementById('authForm');

    if (loginBtn && loginModal && !loginBtn.dataset.orbitAuthBound) {
      loginBtn.dataset.orbitAuthBound = 'true';
      loginBtn.addEventListener('click', () => {
        closeAllDropdowns();
        closeMobileDrawer();
        loginModal.classList.add('active');
      });

      if (loginModalClose) {
        loginModalClose.addEventListener('click', () => loginModal.classList.remove('active'));
      }

      loginModal.addEventListener('click', (e) => {
        if (e.target === loginModal) loginModal.classList.remove('active');
      });

      if (authForm) {
        authForm.addEventListener('submit', (e) => {
          e.preventDefault();
          if (window.showToast) {
            window.showToast('Welcome to Orbitstack! (Guest access active)', 'success');
          }
          loginModal.classList.remove('active');
        });
      }
    }

    // Global Escape key handler
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllDropdowns();
        closeMobileDrawer();
        document.getElementById('globalSearchModal')?.classList.remove('active');
        loginModal?.classList.remove('active');
      }
    });

    // --- ACTIVE ROUTE HIGHLIGHT ---
    const pathClean = window.location.pathname.replace(/\/$/, '') || '/';
    const currentFile = pathClean.split('/').pop() || 'index.html';
    const currentSlug = currentFile.replace(/\.html$/i, '') || 'index';
    const currentFullSlug = currentSlug + window.location.search;

    if (currentSlug !== 'index') {
      document.querySelectorAll('.nav-menu .nav-link.active, .nav-menu .dropdown-item.active, .mobile-nav-list .active').forEach((el) => {
        el.classList.remove('active');
      });
    }

    document.querySelectorAll('.dropdown-item, .nav-menu > .nav-item > a.nav-link, .mobile-nav-link, .mobile-sub-link').forEach((link) => {
      const rawHref = link.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('http')) return;

      const [hrefPath, hrefQuery] = rawHref.split('#')[0].split('?');
      const hrefFile = (hrefPath || '').split('/').pop() || 'index.html';
      const hrefSlug = hrefFile.replace(/\.html$/i, '') || 'index';
      const hrefFull = hrefSlug + (hrefQuery ? '?' + hrefQuery : '');

      const isMatch = hrefQuery
        ? hrefFull === currentFullSlug
        : (hrefSlug === currentSlug && !rawHref.includes('#'));

      if (isMatch) {
        link.classList.add('active');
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

    // --- TOAST NOTIFICATION UTILITY ---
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
  });
})();
