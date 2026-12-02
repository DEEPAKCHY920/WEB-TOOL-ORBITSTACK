/**
 * Orbitstack Tools - Shared Document Processing Core
 * Reusable validation, archive checks, HTML sanitization, upload wiring,
 * Blob lifecycle cleanup, ZIP downloads, and FAQ accordions across all 15 Document Tools.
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

  function sanitizeFilename(rawName, fallbackBase = 'orbitstack-document', ext = '.txt') {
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
    let temp = false;
    if (urlOrBlob instanceof Blob) {
      url = URL.createObjectURL(urlOrBlob);
      temp = true;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (temp) {
      setTimeout(() => URL.revokeObjectURL(url), 2500);
    }
  }

  async function downloadAsZip(entries, zipFilename) {
    if (typeof JSZip === 'undefined') {
      throw new Error('JSZip library is not loaded.');
    }
    const zip = new JSZip();
    entries.forEach((entry) => {
      zip.file(entry.filename, entry.data);
    });
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    triggerDownload(zipBlob, zipFilename);
    return zipBlob.size;
  }

  function isZipMagicBytes(arrayBuffer) {
    if (!arrayBuffer || arrayBuffer.byteLength < 4) return false;
    const b = new Uint8Array(arrayBuffer.slice(0, 4));
    return b[0] === 0x50 && b[1] === 0x4b;
  }

  function isLegacyOfficeMagicBytes(arrayBuffer) {
    if (!arrayBuffer || arrayBuffer.byteLength < 4) return false;
    const b = new Uint8Array(arrayBuffer.slice(0, 4));
    return b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0;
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

  async function validateOfficeArchive(file, expectedKind, maxBytes = 50 * 1024 * 1024) {
    if (!file) throw new Error('No file selected.');
    if (file.size === 0) throw new Error(`"${file.name}" is an empty (0-byte) file.`);
    if (file.size > maxBytes) {
      throw new Error(`"${file.name}" exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB size limit.`);
    }

    const lower = file.name.toLowerCase();
    const legacyExt = expectedKind === 'docx' ? '.doc' : expectedKind === 'xlsx' ? '.xls' : '.ppt';
    const targetExt = `.${expectedKind}`;

    if (!lower.endsWith(targetExt) && !lower.endsWith(legacyExt)) {
      throw new Error(`"${file.name}" is not a valid ${targetExt.toUpperCase()} file.`);
    }

    const arrayBuffer = await file.arrayBuffer();

    if (isLegacyOfficeMagicBytes(arrayBuffer) || (lower.endsWith(legacyExt) && !isZipMagicBytes(arrayBuffer))) {
      throw new Error(`Legacy binary Office format (${legacyExt}) is not supported strictly client-side. Please re-save "${file.name}" as ${targetExt} and upload again.`);
    }

    if (!isZipMagicBytes(arrayBuffer)) {
      throw new Error(`"${file.name}" is not a valid OpenXML ${targetExt.toUpperCase()} archive and may be corrupted.`);
    }

    if (typeof JSZip !== 'undefined') {
      let zip;
      try {
        zip = await JSZip.loadAsync(arrayBuffer);
      } catch (_) {
        throw new Error(`"${file.name}" could not be extracted as a valid ${targetExt.toUpperCase()} file.`);
      }

      const requiredPrefix = expectedKind === 'docx' ? 'word/' : expectedKind === 'xlsx' ? 'xl/' : 'ppt/';
      const hasContentTypes = Boolean(zip.file('[Content_Types].xml'));
      const hasPart = Object.keys(zip.files).some((k) => k.startsWith(requiredPrefix));
      if (!hasContentTypes || !hasPart) {
        throw new Error(`"${file.name}" is missing required ${targetExt.toUpperCase()} internal structures.`);
      }
      return { arrayBuffer, zip };
    }

    return { arrayBuffer, zip: null };
  }

  function sanitizeHtml(rawHtml) {
    const html = String(rawHtml || '');
    if (global.DOMPurify && typeof global.DOMPurify.sanitize === 'function') {
      return global.DOMPurify.sanitize(html, {
        FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'style'],
        FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur']
      });
    }
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    doc.querySelectorAll('script, iframe, object, embed, link[rel="import"], style').forEach((el) => el.remove());
    doc.querySelectorAll('*').forEach((el) => {
      Array.from(el.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        const val = String(attr.value || '').trim().toLowerCase();
        if (name.startsWith('on') || ((name === 'href' || name === 'src') && val.startsWith('javascript:'))) {
          el.removeAttribute(attr.name);
        }
      });
    });
    return doc.body.innerHTML;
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
      let depth = 0;
      dragTarget.addEventListener('dragenter', (e) => {
        e.preventDefault();
        e.stopPropagation();
        depth++;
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
        depth = Math.max(0, depth - 1);
        if (depth === 0) {
          if (dropzone) dropzone.classList.remove('drag-active');
          if (container) container.classList.remove('workspace-drag-over');
        }
      });
      dragTarget.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        depth = 0;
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

  async function copyText(text, successMsg = 'Copied to clipboard!') {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      if (global.showToast) global.showToast(successMsg, 'success', 2200);
      return true;
    } catch (_) {
      if (global.showToast) global.showToast('Copy failed. Please copy manually.', 'error', 2600);
      return false;
    }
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

  async function readExcelWorkbook(file, maxBytes = 50 * 1024 * 1024) {
    if (!file) throw new Error('No file selected.');
    if (file.size === 0) throw new Error(`"${file.name}" is an empty (0-byte) file.`);
    if (file.size > maxBytes) {
      throw new Error(`"${file.name}" exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB size limit.`);
    }
    if (typeof XLSX === 'undefined') {
      throw new Error('SheetJS library failed to load.');
    }

    const lower = file.name.toLowerCase();
    if (!/\.(xlsx|xls|xlsm)$/i.test(lower)) {
      throw new Error(`"${file.name}" is not a supported Excel file (.xlsx, .xls, .xlsm).`);
    }

    const arrayBuffer = await file.arrayBuffer();
    if (lower.endsWith('.xls') && isLegacyOfficeMagicBytes(arrayBuffer)) {
      const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' });
      if (!workbook.SheetNames.length) throw new Error(`"${file.name}" has no readable worksheets.`);
      return workbook;
    }

    if (!isZipMagicBytes(arrayBuffer)) {
      throw new Error(`"${file.name}" does not appear to be a valid Excel archive.`);
    }

    if (typeof JSZip !== 'undefined') {
      const zip = await JSZip.loadAsync(arrayBuffer);
      const hasSheets = Object.keys(zip.files).some((k) => k.startsWith('xl/'));
      if (!zip.file('[Content_Types].xml') || !hasSheets) {
        throw new Error(`"${file.name}" is missing required XLSX structure.`);
      }
    }

    const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' });
    if (!workbook.SheetNames.length) {
      throw new Error(`"${file.name}" has no worksheets.`);
    }
    return workbook;
  }

  if (typeof global.addEventListener === 'function') {
    global.addEventListener('beforeunload', revokeAllManagedUrls);
  }

  global.OrbitstackDocCore = {
    escapeHtml,
    formatBytes,
    sanitizeFilename,
    createManagedUrl,
    revokeManagedUrl,
    revokeAllManagedUrls,
    triggerDownload,
    downloadAsZip,
    isZipMagicBytes,
    isLegacyOfficeMagicBytes,
    hasPdfHeader,
    validateOfficeArchive,
    readExcelWorkbook,
    sanitizeHtml,
    setupUploadZone,
    showAlert,
    hideAlert,
    copyText,
    initFaqAccordion
  };
})(window);
