/**
 * Orbitstack Image to PDF - Main Application Controller
 * Connects Upload, Settings, PDF Generator, and UI interactions.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Instances
  const uploader = new ImageUploader({
    maxFiles: 50,
    maxFileSizeMB: 50,
    onFilesChanged: handleFilesChanged,
    onError: (msg) => showToast(msg, 'error')
  });

  const pdfGenerator = new PDFGenerator();
  let sortableInstance = null;
  let lastGeneratedPdf = null;

  // DOM Elements - Upload & Dropzone
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('fileInput');
  const chooseFilesBtn = document.getElementById('chooseFilesBtn');
  const addMoreBtn = document.getElementById('addMoreBtn');
  const clearAllBtn = document.getElementById('clearAllBtn');
  const previewContainer = document.getElementById('previewContainer');
  const uploadStats = document.getElementById('uploadStats');
  const imageCountBadge = document.getElementById('imageCountBadge');
  const totalSizeBadge = document.getElementById('totalSizeBadge');

  // DOM Elements - Settings
  const pageSizeSelect = document.getElementById('pageSize');
  const customDimensionsGroup = document.getElementById('customDimensionsGroup');
  const customWidthInput = document.getElementById('customWidth');
  const customHeightInput = document.getElementById('customHeight');
  const orientationPortraitBtn = document.getElementById('orientationPortrait');
  const orientationLandscapeBtn = document.getElementById('orientationLandscape');
  let currentOrientation = 'portrait';
  const imageFitSelect = document.getElementById('imageFit');
  const pageMarginSelect = document.getElementById('pageMargin');
  const customMarginGroup = document.getElementById('customMarginGroup');
  const customMarginInput = document.getElementById('customMargin');
  const imageQualitySelect = document.getElementById('imageQuality');
  const pdfFileNameInput = document.getElementById('pdfFileName');
  const pageNumberingCheckbox = document.getElementById('pageNumbering');
  const pageBgColorInput = document.getElementById('pageBgColor');
  const toggleAdvancedBtn = document.getElementById('toggleAdvancedBtn');
  const advancedSettingsPanel = document.getElementById('advancedSettingsPanel');

  // DOM Elements - Conversion & Modals
  const convertBtn = document.getElementById('convertBtn');
  const progressWrapper = document.getElementById('progressWrapper');
  const progressBar = document.getElementById('progressBar');
  const progressPercent = document.getElementById('progressPercent');
  const progressStatus = document.getElementById('progressStatus');

  const successModal = document.getElementById('successModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const successFileName = document.getElementById('successFileName');
  const successPageCount = document.getElementById('successPageCount');
  const successFileSize = document.getElementById('successFileSize');
  const downloadPdfBtn = document.getElementById('downloadPdfBtn');
  const previewPdfBtn = document.getElementById('previewPdfBtn');
  const convertAnotherBtn = document.getElementById('convertAnotherBtn');

  // Toast Container
  const toastContainer = document.getElementById('toastContainer');

  // Initialize event listeners
  setupDropzone();
  setupSettingsHandlers();
  setupConversionHandler();
  setupModals();
  setupFaqAccordion();
  setupMobileNav();
  setupSearchAndLogin();
  setupClipboardPaste();

  // Load sample images for demonstration if empty or let user start clean
  updateEmptyState();

  /**
   * Dropzone & File Selection Handling
   */
  function setupDropzone() {
    // Browse button triggers file input
    chooseFilesBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      fileInput.click();
    });

    if (addMoreBtn) {
      addMoreBtn.addEventListener('click', () => fileInput.click());
    }

    dropzone.addEventListener('click', (e) => {
      // If clicked outside button, trigger file input
      if (!e.target.closest('button')) {
        fileInput.click();
      }
    });

    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        uploader.addFiles(e.target.files);
        fileInput.value = ''; // Reset for re-selection of same file if needed
      }
    });

    // Drag and Drop Events
    ['dragenter', 'dragover'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add('drag-active');
      });
    });

    ['dragleave', 'dragend'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove('drag-active');
      });
    });

    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove('drag-active');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        uploader.addFiles(e.dataTransfer.files);
      }
    });

    // Clear all
    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', () => {
        if (uploader.getCount() > 0) {
          uploader.clearAll();
          showToast('All images removed.', 'info');
        }
      });
    }
  }

  /**
   * Clipboard Paste: Allow users to paste copied images directly
   */
  function setupClipboardPaste() {
    window.addEventListener('paste', (e) => {
      const items = (e.clipboardData || e.originalEvent.clipboardData).items;
      const imageFiles = [];
      for (const item of items) {
        if (item.type.indexOf('image') !== -1) {
          const file = item.getAsFile();
          if (file) imageFiles.push(file);
        }
      }
      if (imageFiles.length > 0) {
        uploader.addFiles(imageFiles);
        showToast(`Pasted ${imageFiles.length} image(s) from clipboard!`, 'success');
      }
    });
  }

  /**
   * Updates UI when files change in ImageUploader
   */
  function handleFilesChanged({ files, count, formattedTotalSize, triggerFullRerender }) {
    if (imageCountBadge) imageCountBadge.textContent = `${count} ${count === 1 ? 'image' : 'images'}`;
    if (totalSizeBadge) totalSizeBadge.textContent = formattedTotalSize;

    if (count > 0) {
      uploadStats.style.display = 'flex';
      convertBtn.removeAttribute('disabled');
      convertBtn.classList.remove('btn-disabled');
    } else {
      uploadStats.style.display = 'none';
      convertBtn.setAttribute('disabled', 'true');
      convertBtn.classList.add('btn-disabled');
    }

    if (triggerFullRerender) {
      renderThumbnails(files);
    }
  }

  /**
   * Renders the thumbnail gallery cards
   */
  function renderThumbnails(files) {
    previewContainer.innerHTML = '';

    if (files.length === 0) {
      updateEmptyState();
      return;
    }

    files.forEach((fileItem, index) => {
      const card = document.createElement('div');
      card.className = 'thumb-card';
      card.dataset.id = fileItem.id;

      card.innerHTML = `
        <div class="thumb-drag-handle" title="Drag to reorder">
          <svg width="14" height="20" viewBox="0 0 14 20" fill="currentColor">
            <circle cx="4" cy="4" r="1.8" />
            <circle cx="10" cy="4" r="1.8" />
            <circle cx="4" cy="10" r="1.8" />
            <circle cx="10" cy="10" r="1.8" />
            <circle cx="4" cy="16" r="1.8" />
            <circle cx="10" cy="16" r="1.8" />
          </svg>
        </div>
        <div class="thumb-image-wrapper">
          <img src="${fileItem.dataUrl}" alt="${escapeHtml(fileItem.name)}" loading="lazy" />
          <span class="thumb-badge">${index + 1}</span>
          <button type="button" class="thumb-remove-btn" data-id="${fileItem.id}" title="Remove image">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <line x1="2" y1="2" x2="10" y2="10" />
              <line x1="10" y1="2" x2="2" y2="10" />
            </svg>
          </button>
        </div>
        <div class="thumb-info">
          <div class="thumb-name" title="${escapeHtml(fileItem.name)}">${escapeHtml(fileItem.name)}</div>
          <div class="thumb-meta">${fileItem.width}×${fileItem.height} • ${formatBytes(fileItem.size)}</div>
        </div>
      `;

      // Remove button listener
      const removeBtn = card.querySelector('.thumb-remove-btn');
      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        uploader.removeFile(fileItem.id);
        showToast('Image removed.', 'info');
      });

      previewContainer.appendChild(card);
    });

    // Initialize or refresh SortableJS
    initSortable();
  }

  function updateEmptyState() {
    previewContainer.innerHTML = `
      <div class="preview-empty-hint">
        <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
          <circle cx="8.5" cy="8.5" r="1.5"/>
          <polyline points="21 15 16 10 5 21"/>
        </svg>
        <p>No images selected yet. Add images above to preview and reorder pages.</p>
      </div>
    `;
  }

  /**
   * Drag-and-drop Sortable initialization
   */
  function initSortable() {
    if (sortableInstance) {
      sortableInstance.destroy();
      sortableInstance = null;
    }

    if (window.Sortable && previewContainer.children.length > 1) {
      sortableInstance = new Sortable(previewContainer, {
        animation: 200,
        handle: '.thumb-drag-handle',
        ghostClass: 'sortable-ghost',
        chosenClass: 'sortable-chosen',
        dragClass: 'sortable-drag',
        onEnd: () => {
          // Reorder items in uploader state based on DOM IDs
          const cards = previewContainer.querySelectorAll('.thumb-card');
          const newOrder = Array.from(cards).map(c => c.dataset.id);
          uploader.reorder(newOrder);

          // Update number badges
          cards.forEach((card, idx) => {
            const badge = card.querySelector('.thumb-badge');
            if (badge) badge.textContent = (idx + 1).toString();
          });
        }
      });
    }
  }

  /**
   * Settings Handlers
   */
  function setupSettingsHandlers() {
    // Orientation Segmented Buttons
    orientationPortraitBtn.addEventListener('click', () => {
      currentOrientation = 'portrait';
      orientationPortraitBtn.classList.add('active');
      orientationLandscapeBtn.classList.remove('active');
    });

    orientationLandscapeBtn.addEventListener('click', () => {
      currentOrientation = 'landscape';
      orientationLandscapeBtn.classList.add('active');
      orientationPortraitBtn.classList.remove('active');
    });

    // Page Size Custom dimensions toggle
    pageSizeSelect.addEventListener('change', () => {
      if (pageSizeSelect.value === 'custom') {
        customDimensionsGroup.style.display = 'grid';
      } else {
        customDimensionsGroup.style.display = 'none';
      }
    });

    // Page Margin Custom group toggle
    pageMarginSelect.addEventListener('change', () => {
      if (pageMarginSelect.value === 'custom') {
        customMarginGroup.style.display = 'block';
      } else {
        customMarginGroup.style.display = 'none';
      }
    });

    // Advanced settings accordion
    if (toggleAdvancedBtn && advancedSettingsPanel) {
      toggleAdvancedBtn.addEventListener('click', () => {
        const isOpen = advancedSettingsPanel.classList.toggle('open');
        toggleAdvancedBtn.classList.toggle('expanded', isOpen);
        toggleAdvancedBtn.querySelector('.toggle-arrow').style.transform = isOpen ? 'rotate(180deg)' : 'rotate(0deg)';
      });
    }
  }

  /**
   * PDF Conversion Flow
   */
  function setupConversionHandler() {
    convertBtn.addEventListener('click', async () => {
      const images = uploader.getFiles();

      if (!images || images.length === 0) {
        showToast('Please upload at least one image before converting.', 'warning');
        dropzone.classList.add('shake-animation');
        setTimeout(() => dropzone.classList.remove('shake-animation'), 600);
        return;
      }

      // Collect settings
      const settings = {
        pageSize: pageSizeSelect.value,
        customWidth: customWidthInput ? customWidthInput.value : 210,
        customHeight: customHeightInput ? customHeightInput.value : 297,
        orientation: currentOrientation,
        imageFit: imageFitSelect.value,
        margin: pageMarginSelect.value,
        customMargin: customMarginInput ? customMarginInput.value : 0,
        quality: imageQualitySelect ? imageQualitySelect.value : 0.92,
        fileName: pdfFileNameInput && pdfFileNameInput.value ? pdfFileNameInput.value : 'orbitstack-converted.pdf',
        pageNumbering: pageNumberingCheckbox ? pageNumberingCheckbox.checked : false,
        pageBgColor: pageBgColorInput ? pageBgColorInput.value : '#FFFFFF'
      };

      // Show progress state
      convertBtn.setAttribute('disabled', 'true');
      convertBtn.classList.add('btn-loading');
      progressWrapper.style.display = 'block';
      progressBar.style.width = '0%';
      progressPercent.textContent = '0%';
      progressStatus.textContent = 'Starting conversion...';

      try {
        const startTime = performance.now();

        const result = await pdfGenerator.generate(images, settings, (current, total, percent, status) => {
          progressBar.style.width = `${percent}%`;
          progressPercent.textContent = `${percent}%`;
          progressStatus.textContent = status;
        });

        const elapsedTime = ((performance.now() - startTime) / 1000).toFixed(1);
        lastGeneratedPdf = result;

        // Auto trigger download
        triggerDownload(result.url, result.fileName);

        // Show Success Screen
        showSuccessModal(result, elapsedTime);
        showToast(`PDF created successfully (${result.formattedFileSize})!`, 'success');

      } catch (err) {
        console.error('PDF Generation Error:', err);
        showToast(err.message || 'Error occurred while generating PDF.', 'error');
      } finally {
        convertBtn.removeAttribute('disabled');
        convertBtn.classList.remove('btn-loading');
        setTimeout(() => {
          progressWrapper.style.display = 'none';
        }, 800);
      }
    });
  }

  /**
   * Triggers a programmatic download
   */
  function triggerDownload(url, filename) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Success Screen / Modal
   */
  function showSuccessModal(pdfResult, elapsedTime) {
    successFileName.textContent = pdfResult.fileName;
    successPageCount.textContent = `${pdfResult.pageCount} ${pdfResult.pageCount === 1 ? 'Page' : 'Pages'}`;
    successFileSize.textContent = `${pdfResult.formattedFileSize} (in ${elapsedTime}s)`;

    successModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function hideSuccessModal() {
    successModal.classList.remove('active');
    document.body.style.overflow = '';
  }

  function setupModals() {
    if (modalCloseBtn) modalCloseBtn.addEventListener('click', hideSuccessModal);

    successModal.addEventListener('click', (e) => {
      if (e.target === successModal) hideSuccessModal();
    });

    downloadPdfBtn.addEventListener('click', () => {
      if (lastGeneratedPdf) {
        triggerDownload(lastGeneratedPdf.url, lastGeneratedPdf.fileName);
        showToast('Download started!', 'success');
      }
    });

    previewPdfBtn.addEventListener('click', () => {
      if (lastGeneratedPdf) {
        window.open(lastGeneratedPdf.url, '_blank');
      }
    });

    convertAnotherBtn.addEventListener('click', () => {
      hideSuccessModal();
      uploader.clearAll();
      window.scrollTo({ top: dropzone.offsetTop - 120, behavior: 'smooth' });
    });
  }

  /**
   * FAQ Accordion
   */
  function setupFaqAccordion() {
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
      const question = item.querySelector('.faq-question');
      question.addEventListener('click', () => {
        const isOpen = item.classList.contains('active');
        // Close all others
        faqItems.forEach(i => i.classList.remove('active'));
        if (!isOpen) {
          item.classList.add('active');
        }
      });
    });
  }

  /**
   * Mobile Navigation Toggle
   */
  function setupMobileNav() {
    if (window.__orbitstackNavInitialized) return;
    const navToggle = document.getElementById('navToggle');
    const mobileMenu = document.getElementById('mobileMenu');
    const mobileMenuClose = document.getElementById('mobileMenuClose');

    if (navToggle && mobileMenu) {
      navToggle.addEventListener('click', () => {
        mobileMenu.classList.add('open');
        document.body.style.overflow = 'hidden';
      });

      if (mobileMenuClose) {
        mobileMenuClose.addEventListener('click', () => {
          mobileMenu.classList.remove('open');
          document.body.style.overflow = '';
        });
      }

      mobileMenu.addEventListener('click', (e) => {
        if (e.target === mobileMenu || e.target.classList.contains('mobile-nav-link')) {
          mobileMenu.classList.remove('open');
          document.body.style.overflow = '';
        }
      });
    }
  }

  /**
   * Search and Login Dialogs
   */
  function setupSearchAndLogin() {
    const searchBtn = document.getElementById('searchBtn');
    const searchModal = document.getElementById('searchModal');
    const searchModalClose = document.getElementById('searchModalClose');
    const toolSearchInput = document.getElementById('toolSearchInput');
    const toolListItems = document.querySelectorAll('.search-tool-item');

    if (searchBtn && searchModal) {
      searchBtn.addEventListener('click', () => {
        searchModal.classList.add('active');
        if (toolSearchInput) {
          setTimeout(() => toolSearchInput.focus(), 100);
        }
      });

      if (searchModalClose) {
        searchModalClose.addEventListener('click', () => searchModal.classList.remove('active'));
      }

      searchModal.addEventListener('click', (e) => {
        if (e.target === searchModal) searchModal.classList.remove('active');
      });

      if (toolSearchInput) {
        toolSearchInput.addEventListener('input', (e) => {
          const val = e.target.value.toLowerCase().trim();
          toolListItems.forEach(item => {
            const title = item.querySelector('.search-tool-title').textContent.toLowerCase();
            const desc = item.querySelector('.search-tool-desc').textContent.toLowerCase();
            if (title.includes(val) || desc.includes(val)) {
              item.style.display = 'flex';
            } else {
              item.style.display = 'none';
            }
          });
        });
      }
    }

    // Login modal
    const loginBtn = document.getElementById('loginBtn');
    const loginModal = document.getElementById('loginModal');
    const loginModalClose = document.getElementById('loginModalClose');
    const authForm = document.getElementById('authForm');

    if (loginBtn && loginModal) {
      loginBtn.dataset.orbitAuthBound = 'true';
      loginBtn.addEventListener('click', () => {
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
          showToast('Welcome to Orbitstack! (Guest access active)', 'success');
          loginModal.classList.remove('active');
        });
      }
    }

    // Keyboard shortcuts (Escape closes modals)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (searchModal) searchModal.classList.remove('active');
        if (loginModal) loginModal.classList.remove('active');
        if (successModal) hideSuccessModal();
      }
    });
  }

  /**
   * Toast Notifications
   */
  function showToast(message, type = 'info', duration = 3500) {
    if (!toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let iconSvg = '';
    if (type === 'success') {
      iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`;
    } else if (type === 'error') {
      iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
    } else if (type === 'warning') {
      iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
    } else {
      iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
    }

    toast.innerHTML = `
      <div class="toast-icon">${iconSvg}</div>
      <div class="toast-msg">${escapeHtml(message)}</div>
      <button class="toast-close" type="button">&times;</button>
    `;

    toast.querySelector('.toast-close').addEventListener('click', () => {
      toast.classList.add('toast-hide');
      setTimeout(() => toast.remove(), 250);
    });

    toastContainer.appendChild(toast);

    setTimeout(() => {
      if (toast.parentElement) {
        toast.classList.add('toast-hide');
        setTimeout(() => toast.remove(), 250);
      }
    }, duration);
  }

  /**
   * Utilities
   */
  function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Pre-load demo images if requested by user query parameter (e.g. ?demo=1)
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('demo') === '1') {
    loadDemoImages();
  }

  function loadDemoImages() {
    const demoSvgs = [
      { name: 'mountain_landscape.jpg', color1: '#1E3A8A', color2: '#3B82F6', title: 'Mountain Vista' },
      { name: 'lake_reflection.png', color1: '#065F46', color2: '#10B981', title: 'Emerald Lake' },
      { name: 'sunset_horizon.webp', color1: '#9A3412', color2: '#F97316', title: 'Golden Sunset' },
      { name: 'forest_trail.jpg', color1: '#14532D', color2: '#22C55E', title: 'Forest Trail' }
    ];

    demoSvgs.forEach((item, idx) => {
      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
          <defs>
            <linearGradient id="grad${idx}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="${item.color1}"/>
              <stop offset="100%" stop-color="${item.color2}"/>
            </linearGradient>
          </defs>
          <rect width="800" height="600" fill="url(#grad${idx})"/>
          <circle cx="400" cy="240" r="120" fill="#FFFFFF" fill-opacity="0.15"/>
          <path d="M 0 450 Q 200 350 400 450 T 800 450 L 800 600 L 0 600 Z" fill="#FFFFFF" fill-opacity="0.25"/>
          <text x="400" y="300" font-family="sans-serif" font-weight="bold" font-size="36" fill="#FFFFFF" text-anchor="middle">${item.title}</text>
          <text x="400" y="340" font-family="sans-serif" font-size="18" fill="#FFFFFF" fill-opacity="0.8" text-anchor="middle">Orbitstack Sample Image</text>
        </svg>
      `;
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const file = new File([blob], item.name, { type: 'image/png' });
      uploader.addFiles([file]);
    });
  }
});
