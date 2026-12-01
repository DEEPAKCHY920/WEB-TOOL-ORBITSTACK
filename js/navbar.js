/**
 * Orbitstack Standalone - Reusable SaaS Navbar & Mobile Drawer Controller
 * Unified Hover + Click dropdowns without flicker, Viewport edge detection,
 * Single-open enforcement, ARIA + Keyboard navigation, Mobile Accordions, and Scroll Lock.
 */

(function () {
  'use strict';

  if (window.__orbitstackNavInitialized) return;
  window.__orbitstackNavInitialized = true;

  document.addEventListener('DOMContentLoaded', () => {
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

      menu.addEventListener('click', (e) => {
        if (e.target.closest('a')) {
          closeAllDropdowns();
        }
      });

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

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.nav-item.has-dropdown')) {
        closeAllDropdowns();
      }
    });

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

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllDropdowns();
        closeMobileDrawer();
      }
    });
  });
})();
