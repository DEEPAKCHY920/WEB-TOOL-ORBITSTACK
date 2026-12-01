/**
 * Orbitstack Image Compressor - Main Controller
 * Orchestrates UI events, batch compression, dynamic results, and downloads.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Module Instances
  const uploader = new CompressorUploader({
    maxFiles: 50,
    maxFileSizeMB: 50,
    onFilesChanged: handleFilesChanged,
    onError: (msg) => showToast(msg, 'error')
  });

  const compressor = new ImageCompressorEngine();
  const downloader = new DownloadManager();

  // DOM Elements - Upload & Dropzone
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('fileInput');
  const chooseFilesBtn = document.getElementById('chooseFilesBtn');
  const addMoreBtn = document.getElementById('addMoreBtn');
  const clearAllBtn = document.getElementById('clearAllBtn');
  const imagesListContainer = document.getElementById('imagesListContainer');
  const uploadStats = document.getElementById('uploadStats');
  const imageCountBadge = document.getElementById('imageCountBadge');
  const totalSizeBadge = document.getElementById('totalSizeBadge');

  // DOM Elements - Settings
  const levelBtns = document.querySelectorAll('.comp-level-btn');
  const qualitySlider = document.getElementById('qualitySlider');
  const qualityValueText = document.getElementById('qualityValueText');
  const outputFormatSelect = document.getElementById('outputFormat');
  const resizeToggle = document.getElementById('resizeToggle');
  const resizeFieldsGroup = document.getElementById('resizeFieldsGroup');
  const customWidthInput = document.getElementById('customWidth');
  const customHeightInput = document.getElementById('customHeight');
  const maintainAspectCheckbox = document.getElementById('maintainAspectRatio');
  const targetSizeInput = document.getElementById('targetSizeKB');
  const toggleAdvancedSettingsBtn = document.getElementById('toggleAdvancedSettingsBtn');
  const advancedSettingsPanel = document.getElementById('advancedSettingsPanel');

  // DOM Elements - Actions & Progress
  const compressBtn = document.getElementById('compressBtn');
  const progressWrapper = document.getElementById('progressWrapper');
  const progressBar = document.getElementById('progressBar');
  const progressPercent = document.getElementById('progressPercent');
  const progressStatus = document.getElementById('progressStatus');

  // DOM Elements - Results Summary Banner
  const resultsSummaryCard = document.getElementById('resultsSummaryCard');
  const resOriginalTotal = document.getElementById('resOriginalTotal');
  const resCompressedTotal = document.getElementById('resCompressedTotal');
  const resTotalSaved = document.getElementById('resTotalSaved');
  const resOverallPercent = document.getElementById('resOverallPercent');
  const downloadAllZipBtn = document.getElementById('downloadAllZipBtn');
  const compressMoreBtn = document.getElementById('compressMoreBtn');
  const resetAllBtn = document.getElementById('resetAllBtn');

  // Modals & Navigation
  const toastContainer = document.getElementById('toastContainer');
  let sortableInstance = null;

  // Active state
  let currentQuality = 0.75; // default 75%

  // Initialize all listeners
  setupDropzone();
  setupSettingsHandlers();
  setupCompressionHandler();
  setupResultsActions();
  setupClipboardPaste();
  setupFaqAccordion();
  setupModalsAndNav();

  // If URL has ?demo=1, load sample images
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('demo') === '1') {
    loadDemoImages();
  }

  /**
   * Dropzone & Upload Handling
   */
  function setupDropzone() {
    chooseFilesBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      fileInput.click();
    });

    if (addMoreBtn) {
      addMoreBtn.addEventListener('click', () => fileInput.click());
    }

    dropzone.addEventListener('click', (e) => {
      if (!e.target.closest('button')) {
        fileInput.click();
      }
    });

    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        uploader.addFiles(e.target.files);
        fileInput.value = '';
      }
    });

    // Drag events
    ['dragenter', 'dragover'].forEach(name => {
      dropzone.addEventListener(name, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add('drag-active');
      });
    });

    ['dragleave', 'dragend'].forEach(name => {
      dropzone.addEventListener(name, (e) => {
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

    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', () => {
        if (uploader.getCount() > 0) {
          uploader.clearAll();
          resultsSummaryCard.style.display = 'none';
          showToast('All images removed.', 'info');
        }
      });
    }
  }

  /**
   * Clipboard Paste Listener
   */
  function setupClipboardPaste() {
    window.addEventListener('paste', (e) => {
      const items = (e.clipboardData || e.originalEvent.clipboardData).items;
      const images = [];
      for (const item of items) {
        if (item.type.indexOf('image') !== -1) {
          const file = item.getAsFile();
          if (file) images.push(file);
        }
      }
      if (images.length > 0) {
        uploader.addFiles(images);
        showToast(`Pasted ${images.length} image(s) from clipboard!`, 'success');
      }
    });
  }

  /**
   * Settings Event Listeners
   */
  function setupSettingsHandlers() {
    // Compression Level Presets
    levelBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        levelBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const level = btn.dataset.level;
        if (level === 'low') {
          setQuality(0.90);
        } else if (level === 'medium') {
          setQuality(0.75);
        } else if (level === 'high') {
          setQuality(0.50);
        }
      });
    });

    // Quality Slider
    qualitySlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value);
      currentQuality = val / 100;
      qualityValueText.textContent = `${val}%`;

      // Update active preset button highlight
      levelBtns.forEach(b => b.classList.remove('active'));
      if (val >= 88) {
        document.querySelector('[data-level="low"]').classList.add('active');
      } else if (val >= 65) {
        document.querySelector('[data-level="medium"]').classList.add('active');
      } else if (val <= 55) {
        document.querySelector('[data-level="high"]').classList.add('active');
      }
    });

    function setQuality(val) {
      currentQuality = val;
      const percent = Math.round(val * 100);
      qualitySlider.value = percent;
      qualityValueText.textContent = `${percent}%`;
    }

    // Resize image toggle
    if (resizeToggle) {
      resizeToggle.addEventListener('change', () => {
        resizeFieldsGroup.style.display = resizeToggle.checked ? 'grid' : 'none';
      });
    }

    // Maintain aspect ratio calculator
    if (customWidthInput && customHeightInput && maintainAspectCheckbox) {
      customWidthInput.addEventListener('input', () => {
        if (maintainAspectCheckbox.checked) {
          const files = uploader.getFiles();
          if (files.length > 0) {
            const ratio = files[0].aspectRatio || 1.33;
            const w = parseInt(customWidthInput.value);
            if (w > 0) {
              customHeightInput.value = Math.round(w / ratio);
            }
          }
        }
      });
    }

    // Advanced settings accordion
    if (toggleAdvancedSettingsBtn && advancedSettingsPanel) {
      toggleAdvancedSettingsBtn.addEventListener('click', () => {
        const isOpen = advancedSettingsPanel.classList.toggle('open');
        toggleAdvancedSettingsBtn.classList.toggle('expanded', isOpen);
      });
    }
  }

  /**
   * Files State Changed
   */
  function handleFilesChanged({ files, count, totalSize, formattedTotalSize, triggerFullRerender }) {
    if (imageCountBadge) imageCountBadge.textContent = `${count} ${count === 1 ? 'image' : 'images'}`;
    if (totalSizeBadge) totalSizeBadge.textContent = formattedTotalSize;

    if (count > 0) {
      uploadStats.style.display = 'flex';
      compressBtn.removeAttribute('disabled');
      compressBtn.classList.remove('btn-disabled');
    } else {
      uploadStats.style.display = 'none';
      compressBtn.setAttribute('disabled', 'true');
      compressBtn.classList.add('btn-disabled');
      resultsSummaryCard.style.display = 'none';
    }

    if (triggerFullRerender) {
      renderImagesList(files);
    }
  }

  /**
   * Render Uploaded Images List
   */
  function renderImagesList(files) {
    imagesListContainer.innerHTML = '';

    if (files.length === 0) {
      imagesListContainer.innerHTML = `
        <div class="empty-list-notice">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" stroke-width="1.8">
            <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
          </svg>
          <p>No images uploaded yet. Select images above to begin compression.</p>
        </div>
      `;
      return;
    }

    files.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'image-item-card';
      card.dataset.id = item.id;

      const hasCompressed = item.compressedResult !== null;
      const res = item.compressedResult;

      card.innerHTML = `
        <div class="item-drag-handle" title="Drag to reorder">⋮⋮</div>
        
        <div class="item-thumb-wrapper">
          <img src="${hasCompressed ? res.url : item.dataUrl}" alt="${escapeHtml(item.name)}" />
          <span class="item-index-badge">${index + 1}</span>
        </div>

        <div class="item-details">
          <div class="item-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</div>
          
          <div class="item-meta-row">
            <span class="meta-original">Original: ${uploader.getFormattedSize(item.size)} (${item.width}×${item.height})</span>
            
            ${hasCompressed ? `
              <span class="meta-arrow">→</span>
              <span class="meta-compressed">Compressed: <strong>${res.formattedSize}</strong> (${res.width}×${res.height})</span>
              <span class="meta-badge-saved">Saved ${res.reductionPercent}%</span>
            ` : `
              <span class="meta-status-pending">Ready to compress</span>
            `}
          </div>
        </div>

        <div class="item-actions">
          ${hasCompressed ? `
            <button type="button" class="btn-single-download" data-id="${item.id}" title="Download this compressed image">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              <span>Download</span>
            </button>
          ` : ''}

          <button type="button" class="btn-remove-item" data-id="${item.id}" title="Remove image">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      `;

      // Single download event
      const singleDlBtn = card.querySelector('.btn-single-download');
      if (singleDlBtn) {
        singleDlBtn.addEventListener('click', () => {
          if (item.compressedResult) {
            downloader.downloadSingle(item.compressedResult.blob, item.compressedResult.filename);
            showToast(`Downloaded "${item.compressedResult.filename}"`, 'success');
          }
        });
      }

      // Remove button event
      const removeBtn = card.querySelector('.btn-remove-item');
      removeBtn.addEventListener('click', () => {
        uploader.removeFile(item.id);
        showToast('Image removed.', 'info');
      });

      imagesListContainer.appendChild(card);
    });

    initSortable();
  }

  function initSortable() {
    if (sortableInstance) {
      sortableInstance.destroy();
      sortableInstance = null;
    }

    if (window.Sortable && imagesListContainer.children.length > 1) {
      sortableInstance = new Sortable(imagesListContainer, {
        animation: 180,
        handle: '.item-drag-handle',
        ghostClass: 'sortable-ghost',
        onEnd: () => {
          const cards = imagesListContainer.querySelectorAll('.image-item-card');
          const newOrder = Array.from(cards).map(c => c.dataset.id);
          uploader.reorder(newOrder);

          cards.forEach((card, idx) => {
            const badge = card.querySelector('.item-index-badge');
            if (badge) badge.textContent = (idx + 1).toString();
          });
        }
      });
    }
  }

  /**
   * Compression Execution Flow
   */
  function setupCompressionHandler() {
    compressBtn.addEventListener('click', async () => {
      const files = uploader.getFiles();

      if (!files || files.length === 0) {
        showToast('Please upload at least one image to compress.', 'warning');
        dropzone.classList.add('shake-animation');
        setTimeout(() => dropzone.classList.remove('shake-animation'), 600);
        return;
      }

      // Collect settings
      const settings = {
        quality: currentQuality,
        outputFormat: outputFormatSelect.value,
        resizeEnabled: resizeToggle ? resizeToggle.checked : false,
        customWidth: customWidthInput ? customWidthInput.value : null,
        customHeight: customHeightInput ? customHeightInput.value : null,
        maintainAspectRatio: maintainAspectCheckbox ? maintainAspectCheckbox.checked : true,
        targetFileSizeKB: targetSizeInput && targetSizeInput.value ? parseFloat(targetSizeInput.value) : null
      };

      // UI state
      compressBtn.setAttribute('disabled', 'true');
      compressBtn.classList.add('btn-loading');
      progressWrapper.style.display = 'block';
      progressBar.style.width = '0%';
      progressPercent.textContent = '0%';
      progressStatus.textContent = 'Preparing compression...';

      const total = files.length;
      let completedCount = 0;

      for (let i = 0; i < total; i++) {
        const item = files[i];
        progressStatus.textContent = `Compressing ${item.name} (${i + 1}/${total})...`;

        try {
          const result = await compressor.compressSingle(item, settings);
          item.compressedResult = result;
          item.status = 'compressed';
        } catch (err) {
          console.error(`Failed to compress ${item.name}`, err);
          showToast(`Error compressing ${item.name}: ${err.message}`, 'error');
        }

        completedCount++;
        const percent = Math.round((completedCount / total) * 100);
        progressBar.style.width = `${percent}%`;
        progressPercent.textContent = `${percent}%`;

        // Small tick to prevent UI lock
        await new Promise(r => setTimeout(r, 15));
      }

      progressStatus.textContent = 'Compression complete!';
      showToast(`Successfully compressed ${total} image(s)!`, 'success');

      // Update cards & display results summary
      renderImagesList(files);
      updateResultsSummary(files);

      setTimeout(() => {
        progressWrapper.style.display = 'none';
        compressBtn.removeAttribute('disabled');
        compressBtn.classList.remove('btn-loading');
      }, 600);
    });
  }

  /**
   * Results Summary Calculations
   */
  function updateResultsSummary(files) {
    const totalOriginal = uploader.getTotalOriginalSize();
    const totalCompressed = uploader.getTotalCompressedSize();
    const totalSaved = Math.max(0, totalOriginal - totalCompressed);
    const overallReduction = totalOriginal > 0 
      ? Math.max(0, Math.round((totalSaved / totalOriginal) * 100))
      : 0;

    resOriginalTotal.textContent = uploader.getFormattedSize(totalOriginal);
    resCompressedTotal.textContent = uploader.getFormattedSize(totalCompressed);
    resTotalSaved.textContent = uploader.getFormattedSize(totalSaved);
    resOverallPercent.textContent = `-${overallReduction}%`;

    resultsSummaryCard.style.display = 'block';
    resultsSummaryCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /**
   * Results Actions: Download All (ZIP), Compress More, Reset
   */
  function setupResultsActions() {
    if (downloadAllZipBtn) {
      downloadAllZipBtn.addEventListener('click', async () => {
        const files = uploader.getFiles();
        try {
          downloadAllZipBtn.setAttribute('disabled', 'true');
          downloadAllZipBtn.textContent = 'Generating ZIP...';

          await downloader.downloadAllAsZip(files, (percent, msg) => {
            downloadAllZipBtn.textContent = `${msg}`;
          });

          showToast('ZIP archive downloaded successfully!', 'success');
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          downloadAllZipBtn.removeAttribute('disabled');
          downloadAllZipBtn.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            <span>Download All Images (ZIP)</span>
          `;
        }
      });
    }

    if (compressMoreBtn) {
      compressMoreBtn.addEventListener('click', () => {
        fileInput.click();
      });
    }

    if (resetAllBtn) {
      resetAllBtn.addEventListener('click', () => {
        uploader.clearAll();
        resultsSummaryCard.style.display = 'none';
        window.scrollTo({ top: dropzone.offsetTop - 120, behavior: 'smooth' });
      });
    }
  }

  /**
   * FAQ Accordion
   */
  function setupFaqAccordion() {
    const faqItems = document.querySelectorAll('.faq-item');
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
  }

  /**
   * Modals & Navigation
   */
  function setupModalsAndNav() {
    const searchBtn = document.getElementById('searchBtn');
    const searchModal = document.getElementById('searchModal');
    const searchModalClose = document.getElementById('searchModalClose');
    const toolSearchInput = document.getElementById('toolSearchInput');
    const toolListItems = document.querySelectorAll('.search-tool-item');

    if (searchBtn && searchModal) {
      searchBtn.addEventListener('click', () => {
        searchModal.classList.add('active');
        if (toolSearchInput) setTimeout(() => toolSearchInput.focus(), 100);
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
            item.style.display = (title.includes(val) || desc.includes(val)) ? 'flex' : 'none';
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
      loginBtn.addEventListener('click', () => loginModal.classList.add('active'));
      if (loginModalClose) loginModalClose.addEventListener('click', () => loginModal.classList.remove('active'));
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

    // Mobile nav (handled by js/navbar.js when initialized)
    if (!window.__orbitstackNavInitialized) {
      const navToggle = document.getElementById('navToggle');
      const mobileMenu = document.getElementById('mobileMenu');
      const mobileMenuClose = document.getElementById('mobileMenuClose');

      if (navToggle && mobileMenu) {
        navToggle.addEventListener('click', () => {
          mobileMenu.classList.add('active');
          document.body.style.overflow = 'hidden';
        });

        if (mobileMenuClose) {
          mobileMenuClose.addEventListener('click', () => {
            mobileMenu.classList.remove('active');
            document.body.style.overflow = '';
          });
        }

        mobileMenu.addEventListener('click', (e) => {
          if (e.target === mobileMenu || e.target.classList.contains('mobile-nav-link')) {
            mobileMenu.classList.remove('active');
            document.body.style.overflow = '';
          }
        });
      }
    }

    // Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (searchModal) searchModal.classList.remove('active');
        if (loginModal) loginModal.classList.remove('active');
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

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function loadDemoImages() {
    const demos = [
      { name: 'camera_portrait_hd.jpg', color1: '#1E3A8A', color2: '#3B82F6', text: 'HD Portrait (Sample)' },
      { name: 'nature_banner.png', color1: '#065F46', color2: '#10B981', text: 'Nature Vista (PNG)' },
      { name: 'graphic_illustration.webp', color1: '#7C2D12', color2: '#EA580C', text: 'Vector Artwork (WEBP)' }
    ];

    demos.forEach((item, idx) => {
      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
          <defs>
            <linearGradient id="g${idx}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="${item.color1}"/>
              <stop offset="100%" stop-color="${item.color2}"/>
            </linearGradient>
          </defs>
          <rect width="1200" height="800" fill="url(#g${idx})"/>
          <circle cx="600" cy="350" r="180" fill="#FFFFFF" fill-opacity="0.18"/>
          <path d="M 0 600 Q 300 450 600 600 T 1200 600 L 1200 800 L 0 800 Z" fill="#FFFFFF" fill-opacity="0.25"/>
          <text x="600" y="400" font-family="sans-serif" font-weight="bold" font-size="48" fill="#FFFFFF" text-anchor="middle">${item.text}</text>
          <text x="600" y="460" font-family="sans-serif" font-size="24" fill="#FFFFFF" fill-opacity="0.8" text-anchor="middle">Orbitstack Image Compressor Demo</text>
        </svg>
      `;
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const file = new File([blob], item.name, { type: 'image/jpeg' });
      uploader.addFiles([file]);
    });
  }
});
