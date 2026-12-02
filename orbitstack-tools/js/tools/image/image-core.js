/**
 * Orbitstack Tools - Shared Image Processing Core
 * Reusable validation, drag-and-drop, high-quality canvas resampling, Blob lifecycle, ZIP export, and alerts.
 */

(function (global) {
  'use strict';

  const managedUrls = new Set();

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  function sanitizeFilename(rawName, fallbackBase = 'orbitstack-image', ext = '.png') {
    const cleanExt = ext.startsWith('.') ? ext : `.${ext}`;
    const extRegex = new RegExp(`\\${cleanExt}$`, 'i');
    const cleaned = String(rawName || '')
      .trim()
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
      .replace(/\.[^/.]+$/, '')
      .replace(extRegex, '');
    return (cleaned || fallbackBase) + cleanExt;
  }

  function mimeToExt(mime) {
    if (mime === 'image/png') return 'png';
    if (mime === 'image/webp') return 'webp';
    return 'jpg';
  }

  function extFromFilename(name) {
    const m = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    return m ? m[1] : '';
  }

  function isValidImageFile(file, allowedExts = ['jpg', 'jpeg', 'png', 'webp']) {
    if (!file || file.size === 0) return false;
    const ext = extFromFilename(file.name);
    const extOk = allowedExts.includes(ext);
    const mimeOk = !file.type || file.type.startsWith('image/');
    return extOk && mimeOk;
  }

  function createManagedUrl(blob) {
    const url = URL.createObjectURL(blob);
    managedUrls.add(url);
    return url;
  }

  function revokeManagedUrl(url) {
    if (!url) return;
    managedUrls.delete(url);
    try {
      URL.revokeObjectURL(url);
    } catch (_e) {
      // ignore
    }
  }

  function revokeAllManagedUrls() {
    managedUrls.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch (_e) {
        // ignore
      }
    });
    managedUrls.clear();
  }

  function triggerDownload(urlOrBlob, filename) {
    let url = urlOrBlob;
    let isTemp = false;
    if (urlOrBlob instanceof Blob) {
      url = URL.createObjectURL(urlOrBlob);
      isTemp = true;
    }
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (isTemp) {
      setTimeout(() => URL.revokeObjectURL(url), 2500);
    }
  }

  async function ensureJsZip() {
    if (global.JSZip) return global.JSZip;
    const fallbacks = [
      'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
      'https://unpkg.com/jszip@3.10.1/dist/jszip.min.js'
    ];
    for (const src of fallbacks) {
      try {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = src;
          s.async = true;
          s.onload = () => resolve();
          s.onerror = () => reject(new Error('CDN failed'));
          (document.head || document.body).appendChild(s);
        });
        if (global.JSZip) return global.JSZip;
      } catch (_e) {
        // try next
      }
    }
    throw new Error('ZIP library failed to load. Please check your connection.');
  }

  async function downloadAsZip(entries, zipFilename) {
    const ZipCtor = await ensureJsZip();
    const zip = new ZipCtor();
    entries.forEach((entry) => {
      zip.file(entry.filename, entry.blob);
    });
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    triggerDownload(zipBlob, zipFilename);
    return zipBlob.size;
  }

  function decodeImageFile(file) {
    return new Promise((resolve, reject) => {
      const objectUrl = createManagedUrl(file);
      const img = new Image();
      img.onload = () => {
        if (!img.naturalWidth || !img.naturalHeight) {
          revokeManagedUrl(objectUrl);
          reject(new Error(`"${file.name}" has zero dimensions or is unreadable.`));
          return;
        }
        resolve({
          img,
          width: img.naturalWidth,
          height: img.naturalHeight,
          objectUrl
        });
      };
      img.onerror = () => {
        revokeManagedUrl(objectUrl);
        reject(new Error(`Could not decode "${file.name}". The file may be corrupted or unsupported.`));
      };
      img.src = objectUrl;
    });
  }

  /**
   * Stepped high-quality downsampling/resampling using HTML5 Canvas.
   * Performs multi-step 0.5x passes when downscaling > 2x to avoid aliasing.
   */
  function drawHighQuality(imgOrCanvas, targetWidth, targetHeight, options = {}) {
    const srcW = imgOrCanvas.naturalWidth || imgOrCanvas.width;
    const srcH = imgOrCanvas.naturalHeight || imgOrCanvas.height;
    const outW = Math.max(1, Math.round(targetWidth));
    const outH = Math.max(1, Math.round(targetHeight));

    let currentSource = imgOrCanvas;
    let curW = srcW;
    let curH = srcH;
    const tempCanvases = [];

    while (curW * 0.5 >= outW && curH * 0.5 >= outH && curW > outW && curH > outH) {
      const nextW = Math.max(outW, Math.floor(curW * 0.5));
      const nextH = Math.max(outH, Math.floor(curH * 0.5));
      const stepCanvas = document.createElement('canvas');
      stepCanvas.width = nextW;
      stepCanvas.height = nextH;
      const stepCtx = stepCanvas.getContext('2d');
      stepCtx.imageSmoothingEnabled = true;
      stepCtx.imageSmoothingQuality = 'high';
      stepCtx.drawImage(currentSource, 0, 0, nextW, nextH);
      tempCanvases.push(stepCanvas);
      currentSource = stepCanvas;
      curW = nextW;
      curH = nextH;
    }

    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    const ctx = outCanvas.getContext('2d', { alpha: !options.fillBackground });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (options.fillBackground) {
      ctx.fillStyle = options.fillBackground;
      ctx.fillRect(0, 0, outW, outH);
    }

    if (options.filter) {
      ctx.filter = options.filter;
    }

    ctx.drawImage(currentSource, 0, 0, outW, outH);

    // Release intermediate step canvases immediately
    tempCanvases.forEach((c) => {
      c.width = 0;
      c.height = 0;
    });

    return outCanvas;
  }

  function canvasToBlob(canvas, mimeType, quality = 0.92) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
            return;
          }
          try {
            const dataUrl = canvas.toDataURL(mimeType, quality);
            const parts = dataUrl.split(',');
            const mimeMatch = parts[0].match(/:(.*?);/);
            const actualMime = mimeMatch ? mimeMatch[1] : mimeType;
            const bstr = atob(parts[1]);
            const u8 = new Uint8Array(bstr.length);
            for (let i = 0; i < bstr.length; i++) u8[i] = bstr.charCodeAt(i);
            resolve(new Blob([u8], { type: actualMime }));
          } catch (err) {
            reject(err);
          }
        },
        mimeType,
        quality
      );
    });
  }

  function setupUploadZone({ dropzone, container, fileInput, chooseBtn, addMoreBtn, isBusy, onFiles }) {
    if (!fileInput) return;

    if (chooseBtn) {
      chooseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!isBusy?.()) fileInput.click();
      });
    }

    if (addMoreBtn) {
      addMoreBtn.addEventListener('click', () => {
        if (!isBusy?.()) fileInput.click();
      });
    }

    if (dropzone) {
      dropzone.addEventListener('click', (e) => {
        if (!e.target.closest('button') && !isBusy?.()) fileInput.click();
      });
      dropzone.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !isBusy?.()) {
          e.preventDefault();
          fileInput.click();
        }
      });
    }

    const dragTarget = container || dropzone;
    if (dragTarget) {
      ['dragenter', 'dragover'].forEach((ev) => {
        dragTarget.addEventListener(ev, (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (dropzone) dropzone.classList.add('drag-active');
        });
      });
      ['dragleave', 'drop'].forEach((ev) => {
        dragTarget.addEventListener(ev, (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (ev === 'drop' || !dragTarget.contains(e.relatedTarget)) {
            if (dropzone) dropzone.classList.remove('drag-active');
          }
        });
      });
      dragTarget.addEventListener('drop', (e) => {
        if (!isBusy?.() && e.dataTransfer?.files?.length) {
          onFiles(e.dataTransfer.files);
        }
      });
    }

    fileInput.addEventListener('change', (e) => {
      if (e.target.files?.length) {
        onFiles(e.target.files);
        fileInput.value = '';
      }
    });
  }

  function showAlert(el, message, type = 'warning') {
    if (!el) {
      if (global.showToast) global.showToast(message, type === 'info' ? 'info' : 'error');
      return;
    }
    el.className = `workspace-alert alert-${type}`;
    el.textContent = message;
    el.style.display = 'flex';
  }

  function hideAlert(el) {
    if (!el) return;
    el.style.display = 'none';
    el.textContent = '';
  }

  function initFaqAccordion(selector = '.tool-faq-section .faq-item') {
    const runFallback = () => {
      if (global.OrbitstackFaq && typeof global.OrbitstackFaq.init === 'function') {
        global.OrbitstackFaq.init(document);
        return;
      }
      const items = document.querySelectorAll(selector);
      items.forEach((item) => {
        const btn = item.querySelector('.faq-question');
        if (!btn || btn.dataset.faqBound === 'true') return;
        btn.dataset.faqBound = 'true';
        btn.addEventListener('click', () => {
          const isOpen = item.classList.contains('active');
          items.forEach((other) => other.classList.remove('active'));
          if (!isOpen) item.classList.add('active');
        });
      });
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', runFallback, { once: true });
    } else {
      runFallback();
    }
  }

  if (typeof global.addEventListener === 'function') {
    global.addEventListener('beforeunload', revokeAllManagedUrls);
  }

  global.OrbitstackImageCore = {
    escapeHtml,
    formatBytes,
    sanitizeFilename,
    mimeToExt,
    extFromFilename,
    isValidImageFile,
    createManagedUrl,
    revokeManagedUrl,
    revokeAllManagedUrls,
    triggerDownload,
    downloadAsZip,
    decodeImageFile,
    drawHighQuality,
    canvasToBlob,
    setupUploadZone,
    showAlert,
    hideAlert,
    initFaqAccordion
  };
})(window);
