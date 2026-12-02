/**
 * Orbitstack Tools - Shared File & PDF Processing Core
 * Provides reusable file selection, drag-and-drop, validation, status updates,
 * Blob lifecycle cleanup, ZIP downloads, and FAQ accordions across all PDF tools.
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

  function sanitizeFilename(rawName, fallbackBase = 'orbitstack-output', ext = '.pdf') {
    const cleanExt = ext.startsWith('.') ? ext : `.${ext}`;
    const extRegex = new RegExp(`\\${cleanExt}$`, 'i');
    const cleaned = String(rawName || '')
      .trim()
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
      .replace(extRegex, '');
    return (cleaned || fallbackBase) + cleanExt;
  }

  function createManagedUrl(blob) {
    const url = URL.createObjectURL(blob);
    managedUrls.add(url);
    return url;
  }

  function revokeManagedUrl(url) {
    if (!url) return;
    try {
      URL.revokeObjectURL(url);
    } catch (_) {}
    managedUrls.delete(url);
  }

  function revokeAllManagedUrls() {
    managedUrls.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch (_) {}
    });
    managedUrls.clear();
  }

  function triggerDownload(urlOrBlob, filename) {
    let url = urlOrBlob;
    let tempUrl = false;
    if (urlOrBlob instanceof Blob) {
      url = URL.createObjectURL(urlOrBlob);
      tempUrl = true;
    }
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (tempUrl) {
      setTimeout(() => URL.revokeObjectURL(url), 2500);
    }
  }

  async function downloadAsZip(entries, zipFilename) {
    if (typeof JSZip === 'undefined') {
      throw new Error('JSZip library is not loaded.');
    }
    const zip = new JSZip();
    entries.forEach((entry) => {
      zip.file(entry.filename, entry.blob);
    });
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    triggerDownload(zipBlob, zipFilename);
    return zipBlob.size;
  }

  function hasPdfHeader(arrayBuffer) {
    if (!arrayBuffer || arrayBuffer.byteLength < 5) return false;
    const bytes = new Uint8Array(arrayBuffer.slice(0, 1024));
    let header = '';
    for (let i = 0; i < bytes.length; i++) {
      header += String.fromCharCode(bytes[i]);
    }
    return header.includes('%PDF-');
  }

  function isZipMagicBytes(arrayBuffer) {
    if (!arrayBuffer || arrayBuffer.byteLength < 4) return false;
    const b = new Uint8Array(arrayBuffer.slice(0, 4));
    return b[0] === 0x50 && b[1] === 0x4b; // "PK"
  }

  function isLegacyDocMagicBytes(arrayBuffer) {
    if (!arrayBuffer || arrayBuffer.byteLength < 4) return false;
    const b = new Uint8Array(arrayBuffer.slice(0, 4));
    return b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0;
  }

  function isValidPdfFile(file) {
    if (!file) return false;
    const nameOk = file.name.toLowerCase().endsWith('.pdf');
    const mimeOk = !file.type || file.type === 'application/pdf' || file.type === 'application/x-pdf';
    return nameOk && mimeOk;
  }

  function parsePageRanges(rangeStr, maxPages) {
    const groups = [];
    const seenSingle = new Set();
    const parts = String(rangeStr || '').split(',');

    for (const part of parts) {
      const clean = part.trim();
      if (!clean) continue;

      if (clean.includes('-')) {
        const segments = clean.split('-').map((s) => parseInt(s.trim(), 10));
        if (segments.length !== 2 || isNaN(segments[0]) || isNaN(segments[1])) continue;
        const start = Math.max(1, Math.min(segments[0], segments[1]));
        const end = Math.min(maxPages, Math.max(segments[0], segments[1]));
        if (start > maxPages || end < 1) continue;

        const indices = [];
        for (let p = start; p <= end; p++) {
          indices.push(p - 1);
          seenSingle.add(p - 1);
        }
        if (indices.length > 0) {
          groups.push({
            label: start === end ? `page-${start}` : `pages-${start}-${end}`,
            display: start === end ? `Page ${start}` : `Pages ${start}-${end}`,
            indices
          });
        }
      } else {
        const p = parseInt(clean, 10);
        if (!isNaN(p) && p >= 1 && p <= maxPages) {
          seenSingle.add(p - 1);
          groups.push({
            label: `page-${p}`,
            display: `Page ${p}`,
            indices: [p - 1]
          });
        }
      }
    }

    return {
      groups,
      uniqueIndices: Array.from(seenSingle).sort((a, b) => a - b)
    };
  }

  function setupUploadZone({ dropzone, container, fileInput, chooseBtn, addMoreBtn, isBusy, onFiles }) {
    if (chooseBtn && fileInput) {
      chooseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!isBusy || !isBusy()) fileInput.click();
      });
    }

    if (addMoreBtn && fileInput) {
      addMoreBtn.addEventListener('click', () => {
        if (!isBusy || !isBusy()) fileInput.click();
      });
    }

    if (dropzone && fileInput) {
      dropzone.addEventListener('click', (e) => {
        if (!e.target.closest('button') && (!isBusy || !isBusy())) {
          fileInput.click();
        }
      });

      dropzone.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && (!isBusy || !isBusy())) {
          e.preventDefault();
          fileInput.click();
        }
      });
    }

    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        if (e.target.files?.length) {
          onFiles(e.target.files);
          fileInput.value = '';
        }
      });
    }

    const dragTarget = container || dropzone;
    if (dragTarget) {
      let dragDepth = 0;

      dragTarget.addEventListener('dragenter', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dragDepth++;
        if (dropzone) dropzone.classList.add('drag-active');
        if (container) container.classList.add('workspace-drag-over');
      });

      dragTarget.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
      });

      dragTarget.addEventListener('dragleave', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) {
          if (dropzone) dropzone.classList.remove('drag-active');
          if (container) container.classList.remove('workspace-drag-over');
        }
      });

      dragTarget.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dragDepth = 0;
        if (dropzone) dropzone.classList.remove('drag-active');
        if (container) container.classList.remove('workspace-drag-over');
        if ((!isBusy || !isBusy()) && e.dataTransfer?.files?.length) {
          onFiles(e.dataTransfer.files);
        }
      });
    }
  }

  function showAlert(el, message, type = 'warning') {
    if (!el) return;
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
        if (!btn || btn.dataset.faqBound) return;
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

  async function ensurePdfLib() {
    if (global.PDFLib) return global.PDFLib;
    const fallbacks = [
      'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js',
      'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js'
    ];
    for (const src of fallbacks) {
      try {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = src;
          s.async = true;
          s.onload = () => resolve();
          s.onerror = () => reject(new Error('CDN load failed'));
          (document.head || document.body).appendChild(s);
        });
        if (global.PDFLib) return global.PDFLib;
      } catch (_err) {
        // Try next CDN mirror
      }
    }
    throw new Error('Could not load the PDF processing engine (pdf-lib). Please check your internet connection and refresh.');
  }

  function ensurePdfJsWorker() {
    if (global.pdfjsLib && global.pdfjsLib.GlobalWorkerOptions) {
      global.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
    return global.pdfjsLib || null;
  }

  async function validatePdfUpload(file, maxBytes = 100 * 1024 * 1024) {
    if (!file) throw new Error('No PDF file selected.');
    if (file.size === 0) throw new Error(`"${file.name}" is an empty (0-byte) file.`);
    if (file.size > maxBytes) {
      throw new Error(`"${file.name}" exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB size limit.`);
    }
    if (!isValidPdfFile(file)) {
      throw new Error(`"${file.name}" is not a valid .pdf file.`);
    }
    const arrayBuffer = await file.arrayBuffer();
    if (!hasPdfHeader(arrayBuffer)) {
      throw new Error(`"${file.name}" is missing the %PDF- signature and appears corrupted.`);
    }
    return arrayBuffer;
  }

  function hexToRgbNormalized(hex) {
    const clean = String(hex || '#000000').replace('#', '').trim();
    if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return { r: 0, g: 0, b: 0 };
    return {
      r: parseInt(clean.slice(0, 2), 16) / 255,
      g: parseInt(clean.slice(2, 4), 16) / 255,
      b: parseInt(clean.slice(4, 6), 16) / 255
    };
  }

  function wrapDownloadFilename(origName, suffix, ext = '.pdf') {
    const base = String(origName || 'document').replace(/\.pdf$/i, '') || 'document';
    return sanitizeFilename(`${base}${suffix ? '-' + suffix : ''}`, 'orbitstack-output', ext);
  }

  global.OrbitstackPdfCore = {
    escapeHtml,
    formatBytes,
    sanitizeFilename,
    createManagedUrl,
    revokeManagedUrl,
    revokeAllManagedUrls,
    triggerDownload,
    downloadAsZip,
    hasPdfHeader,
    isZipMagicBytes,
    isLegacyDocMagicBytes,
    isValidPdfFile,
    parsePageRanges,
    setupUploadZone,
    showAlert,
    hideAlert,
    initFaqAccordion,
    ensurePdfLib,
    ensurePdfJsWorker,
    validatePdfUpload,
    hexToRgbNormalized,
    wrapDownloadFilename
  };
})(window);
