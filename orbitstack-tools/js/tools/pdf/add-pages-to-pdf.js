/**
 * Orbitstack Tools - Add Pages to PDF Controller (PDF + Image Support)
 * Unified organizer supporting PDFs (single/multi), JPG, JPEG, PNG, and WEBP images,
 * real PDF.js lazy thumbnails, blank page insertion, secondary PDF page import,
 * drag/touch reordering, multi-select delete with Undo, and lossless pdf-lib export.
 */

document.addEventListener('DOMContentLoaded', () => {
  const core = window.OrbitstackPdfCore;
  if (!core) return;

  core.initFaqAccordion();

  if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }

  const MAX_PDF_BYTES = 100 * 1024 * 1024; // 100 MB
  const MAX_IMG_BYTES = 50 * 1024 * 1024;  // 50 MB
  const MAX_FILES = 50;
  const MAX_UNDO = 30;
  const MM_TO_PT = 72 / 25.4;

  const PAGE_PRESETS_PT = {
    a4: [595.28, 841.89],
    letter: [612, 792],
    legal: [612, 1008],
    a3: [841.89, 1190.55],
    a5: [419.53, 595.28]
  };

  // DOM Elements
  const addPagesCard = document.getElementById('addPagesCard');
  const mainPdfInput = document.getElementById('mainPdfInput');
  const secondaryPdfInput = document.getElementById('secondaryPdfInput');
  const insertImagesInput = document.getElementById('insertImagesInput');
  const mainDropzone = document.getElementById('mainDropzone');
  const browseMainPdfBtn = document.getElementById('browseMainPdfBtn');
  const workspaceAlert = document.getElementById('workspaceAlert');
  const organizerWorkspace = document.getElementById('organizerWorkspace');

  const sourceFileCount = document.getElementById('sourceFileCount');
  const sourceFilesChips = document.getElementById('sourceFilesChips');
  const addMorePdfsBtn = document.getElementById('addMorePdfsBtn');
  const resetAllBtn = document.getElementById('resetAllBtn');

  const selectionStatusBadge = document.getElementById('selectionStatusBadge');
  const selectAllPagesBtn = document.getElementById('selectAllPagesBtn');
  const deselectAllPagesBtn = document.getElementById('deselectAllPagesBtn');
  const undoActionBtn = document.getElementById('undoActionBtn');
  const deleteSelectedBtn = document.getElementById('deleteSelectedBtn');

  const previewProgressBox = document.getElementById('previewProgressBox');
  const previewProgressText = document.getElementById('previewProgressText');
  const previewProgressStep = document.getElementById('previewProgressStep');
  const previewProgressFill = document.getElementById('previewProgressFill');

  const pagesOrganizerGrid = document.getElementById('pagesOrganizerGrid');

  const summaryTotalPages = document.getElementById('summaryTotalPages');
  const summaryImagePages = document.getElementById('summaryImagePages');
  const summaryBlankPages = document.getElementById('summaryBlankPages');
  const summarySourceDocs = document.getElementById('summarySourceDocs');
  const outputFilenameInput = document.getElementById('outputFilenameInput');
  const downloadPdfBtn = document.getElementById('downloadPdfBtn');

  const exportStatusBox = document.getElementById('exportStatusBox');
  const exportStatusText = document.getElementById('exportStatusText');
  const exportStatusStep = document.getElementById('exportStatusStep');
  const exportProgressFill = document.getElementById('exportProgressFill');

  const exportSuccessBanner = document.getElementById('exportSuccessBanner');
  const exportSuccessDesc = document.getElementById('exportSuccessDesc');
  const resOutName = document.getElementById('resOutName');
  const resOutPages = document.getElementById('resOutPages');
  const resOutBlanks = document.getElementById('resOutBlanks');
  const resOutSize = document.getElementById('resOutSize');
  const downloadAgainBtn = document.getElementById('downloadAgainBtn');

  // Image Insertion Sidebar Controls
  const insertImagesDropzone = document.getElementById('insertImagesDropzone');
  const chooseInsertImagesBtn = document.getElementById('chooseInsertImagesBtn');
  const stagedImagesWrap = document.getElementById('stagedImagesWrap');
  const stagedImagesCount = document.getElementById('stagedImagesCount');
  const clearStagedImagesBtn = document.getElementById('clearStagedImagesBtn');
  const stagedImagesList = document.getElementById('stagedImagesList');
  const imgPageSizeSelect = document.getElementById('imgPageSizeSelect');
  const imgFitModeSelect = document.getElementById('imgFitModeSelect');
  const imgCustomDimsRow = document.getElementById('imgCustomDimsRow');
  const imgCustomW = document.getElementById('imgCustomW');
  const imgCustomH = document.getElementById('imgCustomH');
  const imgCropWarning = document.getElementById('imgCropWarning');
  const imgOrientBtns = Array.from(document.querySelectorAll('.img-orient-btn'));
  const imgPositionMode = document.getElementById('imgPositionMode');
  const imgTargetPageGroup = document.getElementById('imgTargetPageGroup');
  const imgTargetPageSelect = document.getElementById('imgTargetPageSelect');
  const imgPositionHint = document.getElementById('imgPositionHint');
  const insertImagesBtn = document.getElementById('insertImagesBtn');

  // Blank Page Controls
  const blankPageSize = document.getElementById('blankPageSize');
  const customBlankDimsRow = document.getElementById('customBlankDimsRow');
  const customBlankW = document.getElementById('customBlankW');
  const customBlankH = document.getElementById('customBlankH');
  const blankOrientBtns = Array.from(document.querySelectorAll('.orientation-btn:not(.img-orient-btn)'));
  const blankPositionMode = document.getElementById('blankPositionMode');
  const blankCountInput = document.getElementById('blankCountInput');
  const blankTargetPageGroup = document.getElementById('blankTargetPageGroup');
  const blankTargetPageSelect = document.getElementById('blankTargetPageSelect');
  const blankPositionHint = document.getElementById('blankPositionHint');
  const insertBlankPageBtn = document.getElementById('insertBlankPageBtn');

  // Secondary PDF Controls
  const secondaryDropzone = document.getElementById('secondaryDropzone');
  const chooseSecondaryPdfBtn = document.getElementById('chooseSecondaryPdfBtn');
  const secondaryPickerArea = document.getElementById('secondaryPickerArea');
  const secondaryPdfName = document.getElementById('secondaryPdfName');
  const secondaryPickedCount = document.getElementById('secondaryPickedCount');
  const secSelectAllBtn = document.getElementById('secSelectAllBtn');
  const secClearBtn = document.getElementById('secClearBtn');
  const secChangePdfBtn = document.getElementById('secChangePdfBtn');
  const secondaryThumbGrid = document.getElementById('secondaryThumbGrid');
  const importPositionMode = document.getElementById('importPositionMode');
  const importTargetPageGroup = document.getElementById('importTargetPageGroup');
  const importTargetPageSelect = document.getElementById('importTargetPageSelect');
  const importPositionHint = document.getElementById('importPositionHint');
  const insertPickedPagesBtn = document.getElementById('insertPickedPagesBtn');

  // State
  let docSeq = 0;
  let imgSeq = 0;
  let uidSeq = 0;
  let sourceDocs = new Map();   // docId -> { id, name, size, bytes, pageCount, pageSizes, pdfJsDoc, thumbs, role }
  let sourceImages = new Map(); // imgId -> { id, name, format, size, widthPx, heightPx, bytes, thumbUrl, file, role }
  let timelinePages = [];       // { uid, type: 'pdf'|'image'|'blank', docId?, imgId?, sourcePageIndex?, width, height, fitMode?, label, isImported? }
  let selectedUids = new Set();
  let undoStack = [];

  let blankOrientation = 'portrait';
  let imgOrientation = 'portrait';
  let stagedImageIds = [];
  let secondaryDocId = null;
  let secondaryPicked = new Set();
  let sortableInstance = null;
  let thumbObserver = null;
  let renderInFlight = new Set();
  let renderQueue = [];
  let isQueueRunning = false;
  let isExporting = false;
  let lastExportUrl = null;
  let lastExportFilename = 'orbitstack-organized-document.pdf';
  let secondaryRenderSession = 0;

  function nextUid() {
    uidSeq += 1;
    return `pg-${uidSeq}`;
  }

  function pushUndo() {
    undoStack.push({
      pages: timelinePages.map((p) => ({ ...p })),
      selected: Array.from(selectedUids)
    });
    if (undoStack.length > MAX_UNDO) {
      undoStack.shift();
    }
    syncToolbarState();
  }

  function undoLastAction() {
    if (isExporting || undoStack.length === 0) return;
    const prev = undoStack.pop();
    timelinePages = prev.pages;
    selectedUids = new Set(prev.selected.filter((id) => timelinePages.some((p) => p.uid === id)));
    hideExportSuccess();
    renderAll();
    if (window.showToast) window.showToast('Reverted last page change', 'info', 2000);
  }

  function hideExportSuccess() {
    if (exportSuccessBanner) exportSuccessBanner.style.display = 'none';
  }

  function revokeExportUrl() {
    if (lastExportUrl) {
      core.revokeManagedUrl(lastExportUrl);
      lastExportUrl = null;
    }
  }

  function setExportStatus(percent, text, step) {
    if (!exportStatusBox) return;
    exportStatusBox.style.display = 'block';
    if (exportStatusText) exportStatusText.textContent = text;
    if (exportStatusStep) exportStatusStep.textContent = step || '';
    if (exportProgressFill) exportProgressFill.style.width = `${Math.max(0, Math.min(100, percent))}%`;
  }

  function hideExportStatus() {
    if (exportStatusBox) exportStatusBox.style.display = 'none';
    if (exportProgressFill) exportProgressFill.style.width = '0%';
  }

  function setPreviewProgress(done, total) {
    if (!previewProgressBox) return;
    if (!total || done >= total) {
      previewProgressBox.style.display = 'none';
      return;
    }
    previewProgressBox.style.display = 'block';
    const pct = Math.round((done / total) * 100);
    if (previewProgressText) previewProgressText.textContent = `Rendering thumbnails (${done} of ${total})...`;
    if (previewProgressStep) previewProgressStep.textContent = `${pct}%`;
    if (previewProgressFill) previewProgressFill.style.width = `${pct}%`;
  }

  /* ---------------- Validation: PDF & Images ---------------- */
  function classifyUploadFile(file) {
    if (!file) return 'invalid';
    const name = file.name.toLowerCase();
    const type = (file.type || '').toLowerCase();

    if (name.endsWith('.pdf') && (!type || type === 'application/pdf' || type === 'application/x-pdf')) {
      return 'pdf';
    }
    const isImgExt = /\.(jpe?g|png|webp)$/.test(name);
    const isImgMime = !type || type === 'image/jpeg' || type === 'image/jpg' || type === 'image/png' || type === 'image/webp';
    if (isImgExt && isImgMime) {
      return 'image';
    }
    return 'invalid';
  }

  function detectImageFormatFromBytes(bytes, filename) {
    const b = new Uint8Array(bytes.slice(0, 16));
    if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'JPG';
    if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'PNG';
    if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
        b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) {
      return 'WEBP';
    }
    // Fallback to extension only if header check fails
    const lower = filename.toLowerCase();
    if (lower.endsWith('.png')) return 'PNG';
    if (lower.endsWith('.webp')) return 'WEBP';
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'JPG';
    return null;
  }

  function hasValidImageMagic(bytes) {
    const b = new Uint8Array(bytes.slice(0, 16));
    const isJpg = b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    const isPng = b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
    const isWebp = b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50;
    return isJpg || isPng || isWebp;
  }

  async function loadValidatedPdf(file) {
    if (!file) throw new Error('No file selected.');
    if (file.size > MAX_PDF_BYTES) {
      throw new Error(`"${file.name}" exceeds the 100 MB PDF limit.`);
    }
    if (!core.isValidPdfFile(file)) {
      throw new Error(`"${file.name}" is not a valid PDF file.`);
    }

    const bytes = await file.arrayBuffer();
    if (!core.hasPdfHeader(bytes)) {
      throw new Error(`"${file.name}" is missing a valid %PDF- header and may be corrupted.`);
    }

    const pdfLib = await core.ensurePdfLib();
    let pdfDoc;
    let pages;
    try {
      pdfDoc = await pdfLib.PDFDocument.load(bytes, { ignoreEncryption: false });
      pages = pdfDoc.getPages();
    } catch (err) {
      const msg = String(err?.message || '');
      if (msg.toLowerCase().includes('encrypt')) {
        throw new Error(`"${file.name}" is password-protected. Please unlock it before uploading.`);
      }
      throw new Error(`"${file.name}" appears to be corrupted or invalid and could not be opened.`);
    }

    if (!pages || !pages.length) {
      throw new Error(`"${file.name}" contains 0 pages.`);
    }

    const pageSizes = pages.map((p) => {
      const sz = p.getSize();
      return { width: sz.width || 595.28, height: sz.height || 841.89 };
    });

    let pdfJsDoc = null;
    if (window.pdfjsLib) {
      try {
        pdfJsDoc = await pdfjsLib.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
      } catch (_) {
        pdfJsDoc = null;
      }
    }

    docSeq += 1;
    const docRecord = {
      id: `doc-${docSeq}`,
      name: file.name,
      size: file.size,
      bytes,
      pageCount: pages.length,
      pageSizes,
      pdfJsDoc,
      thumbs: new Map(),
      role: 'main'
    };
    sourceDocs.set(docRecord.id, docRecord);
    return docRecord;
  }

  async function loadValidatedImage(file) {
    if (!file) throw new Error('No image selected.');
    if (file.size > MAX_IMG_BYTES) {
      throw new Error(`"${file.name}" exceeds the 50 MB per-image limit.`);
    }

    const kind = classifyUploadFile(file);
    if (kind !== 'image') {
      throw new Error(`"${file.name}" is not a supported image format (allowed: JPG, JPEG, PNG, WEBP).`);
    }

    const bytes = await file.arrayBuffer();
    if (!hasValidImageMagic(bytes)) {
      throw new Error(`"${file.name}" has an invalid or corrupted image header.`);
    }

    const format = detectImageFormatFromBytes(bytes, file.name) || 'IMG';
    const thumbUrl = core.createManagedUrl(file);

    const dims = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        if (!img.naturalWidth || !img.naturalHeight) {
          reject(new Error(`"${file.name}" decoded with zero dimensions.`));
        } else {
          resolve({ widthPx: img.naturalWidth, heightPx: img.naturalHeight });
        }
      };
      img.onerror = () => {
        reject(new Error(`"${file.name}" could not be decoded as a valid ${format} image.`));
      };
      img.src = thumbUrl;
    }).catch((err) => {
      core.revokeManagedUrl(thumbUrl);
      throw err;
    });

    imgSeq += 1;
    const imgRecord = {
      id: `img-${imgSeq}`,
      name: file.name,
      format,
      size: file.size,
      widthPx: dims.widthPx,
      heightPx: dims.heightPx,
      bytes,
      thumbUrl,
      file,
      role: 'main'
    };
    sourceImages.set(imgRecord.id, imgRecord);
    return imgRecord;
  }

  /* ---------------- PDF.js Thumbnail Rendering ---------------- */
  async function renderThumbnailToBlobUrl(docRecord, pageIndex, scale = 0.42) {
    if (!docRecord) return null;
    if (docRecord.thumbs.has(pageIndex)) {
      return docRecord.thumbs.get(pageIndex);
    }
    if (!docRecord.pdfJsDoc) return null;

    const page = await docRecord.pdfJsDoc.getPage(pageIndex + 1);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { alpha: false });
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.78));
    canvas.width = 0;
    canvas.height = 0;

    if (!blob) return null;
    const url = core.createManagedUrl(blob);
    docRecord.thumbs.set(pageIndex, url);
    return url;
  }

  function enqueueThumbRender(docId, pageIndex, cardUid) {
    const key = `${docId}:${pageIndex}`;
    const doc = sourceDocs.get(docId);
    if (!doc || doc.thumbs.has(pageIndex)) return;
    if (renderInFlight.has(key)) return;
    if (renderQueue.some((q) => q.key === key)) return;
    renderQueue.push({ key, docId, pageIndex, cardUid });
    processRenderQueue();
  }

  async function processRenderQueue() {
    if (isQueueRunning) return;
    isQueueRunning = true;

    const totalPendingInitial = timelinePages.filter((p) => p.type === 'pdf' && !sourceDocs.get(p.docId)?.thumbs.has(p.sourcePageIndex)).length;
    let renderedInBatch = 0;

    while (renderQueue.length > 0) {
      const task = renderQueue.shift();
      const doc = sourceDocs.get(task.docId);
      if (!doc) continue;

      if (doc.thumbs.has(task.pageIndex)) {
        updateCardsForSourcePage(task.docId, task.pageIndex, doc.thumbs.get(task.pageIndex));
        continue;
      }

      renderInFlight.add(task.key);
      try {
        const url = await renderThumbnailToBlobUrl(doc, task.pageIndex, 0.42);
        updateCardsForSourcePage(task.docId, task.pageIndex, url);
      } catch (_) {
        updateCardsForSourcePage(task.docId, task.pageIndex, null);
      } finally {
        renderInFlight.delete(task.key);
      }

      renderedInBatch += 1;
      if (totalPendingInitial > 6) {
        setPreviewProgress(renderedInBatch, totalPendingInitial);
      }
      await new Promise((r) => setTimeout(r, 10));
    }

    setPreviewProgress(1, 1);
    isQueueRunning = false;
  }

  function updateCardsForSourcePage(docId, pageIndex, url) {
    if (!pagesOrganizerGrid) return;
    const cards = pagesOrganizerGrid.querySelectorAll(`.ap-page-card[data-doc-id="${docId}"][data-src-page="${pageIndex}"]`);
    cards.forEach((card) => {
      const box = card.querySelector('.ap-thumb-box');
      if (!box) return;
      if (url) {
        box.innerHTML = `<img src="${url}" alt="Page preview" loading="lazy">`;
      } else {
        box.innerHTML = `<div class="ap-thumb-loading"><span>Preview unavailable</span></div>`;
      }
    });
  }

  function setupThumbObserver() {
    if (thumbObserver) thumbObserver.disconnect();
    if (!('IntersectionObserver' in window) || !pagesOrganizerGrid) return;

    thumbObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const card = entry.target;
        const docId = card.dataset.docId;
        const srcPage = parseInt(card.dataset.srcPage, 10);
        if (docId && !isNaN(srcPage)) {
          enqueueThumbRender(docId, srcPage, card.dataset.uid);
        }
        thumbObserver.unobserve(card);
      });
    }, { rootMargin: '320px 0px' });
  }

  /* ---------------- Main Upload (Mixed PDFs + Images) ---------------- */
  async function handleMainUpload(fileList) {
    if (isExporting || !fileList || !fileList.length) return;
    core.hideAlert(workspaceAlert);

    const files = Array.from(fileList);
    const errors = [];
    const addedEntries = [];
    let loadedPdfsCount = 0;
    let loadedImgsCount = 0;

    for (const file of files) {
      const totalSources = Array.from(sourceDocs.values()).filter((d) => d.role === 'main').length +
                           Array.from(sourceImages.values()).filter((i) => i.role === 'main').length;
      if (totalSources >= MAX_FILES) {
        errors.push(`Maximum limit of ${MAX_FILES} uploaded files reached.`);
        break;
      }

      const kind = classifyUploadFile(file);
      if (kind === 'invalid') {
        errors.push(`"${file.name}" is not a supported PDF or image file (allowed: PDF, JPG, JPEG, PNG, WEBP).`);
        continue;
      }

      if (kind === 'pdf') {
        try {
          const rec = await loadValidatedPdf(file);
          rec.role = 'main';
          loadedPdfsCount += 1;
          for (let i = 0; i < rec.pageCount; i++) {
            const sz = rec.pageSizes[i];
            addedEntries.push({
              uid: nextUid(),
              type: 'pdf',
              docId: rec.id,
              sourcePageIndex: i,
              width: sz.width,
              height: sz.height,
              label: `${rec.name} • p.${i + 1}`,
              isImported: false
            });
          }
        } catch (err) {
          errors.push(err.message);
        }
      } else {
        try {
          const imgRec = await loadValidatedImage(file);
          imgRec.role = 'main';
          loadedImgsCount += 1;
          const dims = computeImagePageDimensionsPt(imgRec, 0);
          addedEntries.push({
            uid: nextUid(),
            type: 'image',
            imgId: imgRec.id,
            width: dims.width,
            height: dims.height,
            fitMode: imgFitModeSelect ? imgFitModeSelect.value : 'contain',
            label: `${imgRec.name} (${imgRec.format})`,
            isImported: false
          });
        } catch (err) {
          errors.push(err.message);
        }
      }
    }

    if (errors.length) {
      core.showAlert(workspaceAlert, errors.join(' '), addedEntries.length ? 'warning' : 'error');
    }

    if (!addedEntries.length) return;

    if (timelinePages.length > 0) {
      pushUndo();
    }

    timelinePages.push(...addedEntries);

    if (mainDropzone) mainDropzone.style.display = 'none';
    if (organizerWorkspace) organizerWorkspace.style.display = 'block';
    hideExportSuccess();
    renderAll();

    if (window.showToast) {
      const parts = [];
      if (loadedPdfsCount) parts.push(`${loadedPdfsCount} PDF(s)`);
      if (loadedImgsCount) parts.push(`${loadedImgsCount} image(s)`);
      window.showToast(`Added ${addedEntries.length} page(s) from ${parts.join(' and ')}`, 'success', 2600);
    }
  }

  function renderSourceChips() {
    if (!sourceFilesChips) return;
    const activeDocIds = new Set(timelinePages.filter((p) => p.type === 'pdf').map((p) => p.docId));
    const activeImgIds = new Set(timelinePages.filter((p) => p.type === 'image').map((p) => p.imgId));

    const displayDocs = Array.from(sourceDocs.values()).filter((d) => d.role === 'main' || activeDocIds.has(d.id));
    const displayImgs = Array.from(sourceImages.values()).filter((img) => img.role === 'main' || activeImgIds.has(img.id));
    const totalCount = displayDocs.length + displayImgs.length;

    if (sourceFileCount) sourceFileCount.textContent = String(totalCount);
    if (summarySourceDocs) summarySourceDocs.textContent = String(totalCount);

    if (!totalCount) {
      sourceFilesChips.innerHTML = `<span style="font-size: 0.84rem; color: var(--text-muted);">No source files loaded. Add PDFs or images above, or insert blank pages.</span>`;
      return;
    }

    const docChips = displayDocs.map((d) => `
      <div class="ap-file-chip" data-doc-chip="${core.escapeHtml(d.id)}">
        <span class="ap-card-type-pill">PDF</span>
        <span class="ap-file-chip-name" title="${core.escapeHtml(d.name)}">${core.escapeHtml(d.name)}</span>
        <span class="ap-file-chip-meta">${d.pageCount}p &bull; ${core.formatBytes(d.size)}</span>
        <button type="button" class="ap-file-chip-remove" data-remove-doc="${core.escapeHtml(d.id)}" title="Remove ${core.escapeHtml(d.name)} and its pages" aria-label="Remove ${core.escapeHtml(d.name)}">&times;</button>
      </div>
    `);

    const imgChips = displayImgs.map((img) => `
      <div class="ap-file-chip" data-img-chip="${core.escapeHtml(img.id)}">
        <span class="ap-card-type-pill is-image">${core.escapeHtml(img.format)}</span>
        <span class="ap-file-chip-name" title="${core.escapeHtml(img.name)}">${core.escapeHtml(img.name)}</span>
        <span class="ap-file-chip-meta">${img.widthPx}&times;${img.heightPx} &bull; ${core.formatBytes(img.size)}</span>
        <button type="button" class="ap-file-chip-remove" data-remove-img="${core.escapeHtml(img.id)}" title="Remove ${core.escapeHtml(img.name)} and its page(s)" aria-label="Remove ${core.escapeHtml(img.name)}">&times;</button>
      </div>
    `);

    sourceFilesChips.innerHTML = [...docChips, ...imgChips].join('');

    sourceFilesChips.querySelectorAll('[data-remove-doc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (isExporting) return;
        removeSourceDocument(btn.getAttribute('data-remove-doc'));
      });
    });

    sourceFilesChips.querySelectorAll('[data-remove-img]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (isExporting) return;
        removeSourceImage(btn.getAttribute('data-remove-img'));
      });
    });
  }

  function removeSourceDocument(docId) {
    const doc = sourceDocs.get(docId);
    if (!doc) return;
    pushUndo();
    timelinePages = timelinePages.filter((p) => p.docId !== docId);
    doc.role = 'removed';
    selectedUids = new Set(Array.from(selectedUids).filter((uid) => timelinePages.some((p) => p.uid === uid)));
    hideExportSuccess();
    renderAll();
    if (window.showToast) window.showToast(`Removed "${doc.name}" from document`, 'info', 2200);
  }

  function removeSourceImage(imgId) {
    const img = sourceImages.get(imgId);
    if (!img) return;
    pushUndo();
    timelinePages = timelinePages.filter((p) => p.imgId !== imgId);
    img.role = 'removed';
    selectedUids = new Set(Array.from(selectedUids).filter((uid) => timelinePages.some((p) => p.uid === uid)));
    hideExportSuccess();
    renderAll();
    if (window.showToast) window.showToast(`Removed "${img.name}" from document`, 'info', 2200);
  }

  function syncToolbarState() {
    const selCount = selectedUids.size;
    if (selectionStatusBadge) selectionStatusBadge.textContent = `${selCount} selected`;
    if (deselectAllPagesBtn) deselectAllPagesBtn.disabled = selCount === 0;
    if (deleteSelectedBtn) deleteSelectedBtn.disabled = selCount === 0 || isExporting;
    if (selectAllPagesBtn) selectAllPagesBtn.disabled = timelinePages.length === 0;
    if (undoActionBtn) undoActionBtn.disabled = undoStack.length === 0 || isExporting;
    if (downloadPdfBtn) downloadPdfBtn.disabled = timelinePages.length === 0 || isExporting;

    const blankCount = timelinePages.filter((p) => p.type === 'blank').length;
    const imageCount = timelinePages.filter((p) => p.type === 'image').length;
    if (summaryTotalPages) summaryTotalPages.textContent = String(timelinePages.length);
    if (summaryImagePages) summaryImagePages.textContent = String(imageCount);
    if (summaryBlankPages) summaryBlankPages.textContent = String(blankCount);
  }

  function formatPositionHintText(mode, targetSelectEl) {
    const total = timelinePages.length;
    if (total === 0) return 'Inserts as Page 1 of the document';
    if (mode === 'start') return 'Inserts before Page 1 (becomes the new first page)';
    if (mode === 'end') return `Inserts at the end (after Page ${total})`;
    const idx = Math.max(0, Math.min(total - 1, parseInt(targetSelectEl?.value || '0', 10) || 0));
    const pageNum = idx + 1;
    if (mode === 'before') {
      return pageNum === 1
        ? 'Inserts before Page 1 (becomes the new first page)'
        : `Inserts between Page ${pageNum - 1} and Page ${pageNum}`;
    }
    return pageNum === total
      ? `Inserts at the end (after Page ${total})`
      : `Inserts between Page ${pageNum} and Page ${pageNum + 1}`;
  }

  function updatePositionHints() {
    if (imgPositionHint) imgPositionHint.textContent = formatPositionHintText(imgPositionMode?.value, imgTargetPageSelect);
    if (blankPositionHint) blankPositionHint.textContent = formatPositionHintText(blankPositionMode?.value, blankTargetPageSelect);
    if (importPositionHint) importPositionHint.textContent = formatPositionHintText(importPositionMode?.value, importTargetPageSelect);
  }

  function syncTargetDropdowns() {
    const populateSelect = (selectEl, groupEl, modeVal) => {
      if (!selectEl || !groupEl) return;
      const needsTarget = modeVal === 'before' || modeVal === 'after';
      groupEl.style.display = needsTarget ? 'block' : 'none';
      if (!timelinePages.length) {
        selectEl.innerHTML = '<option value="0">No pages available</option>';
        selectEl.disabled = true;
        return;
      }
      selectEl.disabled = false;
      const prevVal = selectEl.value;
      selectEl.innerHTML = timelinePages.map((p, idx) => {
        const tag = p.type === 'blank' ? 'Blank Page' : p.label;
        return `<option value="${idx}">Page ${idx + 1} (${core.escapeHtml(tag)})</option>`;
      }).join('');
      if (prevVal !== '' && parseInt(prevVal, 10) < timelinePages.length) {
        selectEl.value = prevVal;
      } else {
        selectEl.value = String(timelinePages.length - 1);
      }
    };

    populateSelect(imgTargetPageSelect, imgTargetPageGroup, imgPositionMode?.value);
    populateSelect(blankTargetPageSelect, blankTargetPageGroup, blankPositionMode?.value);
    populateSelect(importTargetPageSelect, importTargetPageGroup, importPositionMode?.value);
    updatePositionHints();
  }

  function renderPagesGrid() {
    if (!pagesOrganizerGrid) return;
    setupThumbObserver();
    renderQueue = [];

    if (!timelinePages.length) {
      pagesOrganizerGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 36px 18px; border: 1.5px dashed var(--border-color); border-radius: var(--radius-md); color: var(--text-muted);">
          <p style="margin-bottom: 10px; font-weight: 600;">No pages in your document yet.</p>
          <p style="font-size: 0.86rem;">Add PDFs or images above, insert blank sheets, or import pages from another PDF.</p>
        </div>
      `;
      if (sortableInstance) {
        sortableInstance.destroy();
        sortableInstance = null;
      }
      return;
    }

    pagesOrganizerGrid.innerHTML = '';

    timelinePages.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'ap-page-card' + (selectedUids.has(item.uid) ? ' is-selected' : '');
      card.dataset.uid = item.uid;
      if (item.type === 'pdf') {
        card.dataset.docId = item.docId;
        card.dataset.srcPage = String(item.sourcePageIndex);
      }

      const isSelected = selectedUids.has(item.uid);
      let thumbMarkup = '';
      let typeBadge = '<span class="ap-card-type-pill">PDF</span>';
      let subLabel = item.label;

      if (item.type === 'blank') {
        const isLandscape = item.width > item.height;
        const previewW = isLandscape ? 120 : 88;
        const previewH = Math.max(54, Math.min(156, Math.round(previewW * (item.height / Math.max(1, item.width)))));
        thumbMarkup = `
          <div class="ap-blank-sheet-preview" style="width: ${previewW}px; height: ${previewH}px;">
            <span>Blank</span>
            <small>${Math.round(item.width / MM_TO_PT)} &times; ${Math.round(item.height / MM_TO_PT)} mm</small>
          </div>
        `;
        typeBadge = '<span class="ap-card-type-pill is-blank">Blank</span>';
      } else if (item.type === 'image') {
        const imgRec = sourceImages.get(item.imgId);
        if (imgRec) {
          thumbMarkup = `<img src="${imgRec.thumbUrl}" alt="${core.escapeHtml(imgRec.name)} preview" loading="lazy">`;
          typeBadge = `<span class="ap-card-type-pill is-image">${core.escapeHtml(imgRec.format)}</span>`;
          subLabel = `${imgRec.name} • ${imgRec.widthPx}×${imgRec.heightPx}`;
        } else {
          thumbMarkup = `<div class="ap-thumb-loading"><span>Image missing</span></div>`;
          typeBadge = `<span class="ap-card-type-pill is-image">IMG</span>`;
        }
      } else {
        const doc = sourceDocs.get(item.docId);
        const cachedThumb = doc ? doc.thumbs.get(item.sourcePageIndex) : null;
        if (cachedThumb) {
          thumbMarkup = `<img src="${cachedThumb}" alt="Page ${index + 1} preview" loading="lazy">`;
        } else {
          thumbMarkup = `
            <div class="ap-thumb-loading">
              <div class="ap-thumb-spinner"></div>
              <span>Rendering...</span>
            </div>
          `;
        }
        if (item.isImported) {
          typeBadge = '<span class="ap-card-type-pill is-imported">Added PDF</span>';
        }
      }

      card.innerHTML = `
        <div class="ap-card-top">
          <label class="ap-select-wrap" title="Select Page ${index + 1}">
            <input type="checkbox" class="ap-select-checkbox" ${isSelected ? 'checked' : ''} aria-label="Select page ${index + 1}">
            <span class="ap-page-num-label">Page ${index + 1}</span>
          </label>
          <div class="ap-card-top-actions">
            <span class="ap-drag-handle" title="Drag to reorder" aria-label="Drag handle">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.8"/><circle cx="15" cy="6" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="9" cy="18" r="1.8"/><circle cx="15" cy="18" r="1.8"/></svg>
            </span>
            <button type="button" class="ap-card-delete-btn" title="Delete Page ${index + 1}" aria-label="Delete page ${index + 1}">&times;</button>
          </div>
        </div>

        <div class="ap-thumb-box">${thumbMarkup}</div>

        <div class="ap-card-meta">
          <span class="ap-card-source" title="${core.escapeHtml(subLabel)}">${core.escapeHtml(subLabel)}</span>
          ${typeBadge}
        </div>

        <div class="ap-card-move-row">
          <button type="button" class="ap-move-btn" data-move="-1" ${index === 0 ? 'disabled' : ''} title="Move page earlier">&larr; Move</button>
          <button type="button" class="ap-move-btn" data-move="1" ${index === timelinePages.length - 1 ? 'disabled' : ''} title="Move page later">Move &rarr;</button>
        </div>
      `;

      const checkbox = card.querySelector('.ap-select-checkbox');
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) selectedUids.add(item.uid);
        else selectedUids.delete(item.uid);
        card.classList.toggle('is-selected', checkbox.checked);
        syncToolbarState();
      });

      card.querySelector('.ap-card-delete-btn').addEventListener('click', () => {
        if (isExporting) return;
        pushUndo();
        timelinePages = timelinePages.filter((p) => p.uid !== item.uid);
        selectedUids.delete(item.uid);
        hideExportSuccess();
        renderAll();
      });

      card.querySelectorAll('.ap-move-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isExporting) return;
          const delta = parseInt(btn.dataset.move, 10);
          const curIdx = timelinePages.findIndex((p) => p.uid === item.uid);
          const nextIdx = curIdx + delta;
          if (curIdx < 0 || nextIdx < 0 || nextIdx >= timelinePages.length) return;
          pushUndo();
          const [moved] = timelinePages.splice(curIdx, 1);
          timelinePages.splice(nextIdx, 0, moved);
          hideExportSuccess();
          renderAll();
        });
      });

      pagesOrganizerGrid.appendChild(card);

      if (item.type === 'pdf') {
        const doc = sourceDocs.get(item.docId);
        if (doc && !doc.thumbs.has(item.sourcePageIndex)) {
          if (index < 12 || !thumbObserver) {
            enqueueThumbRender(item.docId, item.sourcePageIndex, item.uid);
          } else {
            thumbObserver.observe(card);
          }
        }
      }
    });

    initSortable();
  }

  function initSortable() {
    if (typeof Sortable === 'undefined' || !pagesOrganizerGrid) return;
    if (sortableInstance) sortableInstance.destroy();
    sortableInstance = Sortable.create(pagesOrganizerGrid, {
      animation: 170,
      handle: '.ap-drag-handle',
      ghostClass: 'sortable-ghost',
      chosenClass: 'sortable-chosen',
      onEnd: (evt) => {
        if (evt.oldIndex === evt.newIndex || evt.oldIndex == null || evt.newIndex == null) return;
        pushUndo();
        const [moved] = timelinePages.splice(evt.oldIndex, 1);
        timelinePages.splice(evt.newIndex, 0, moved);
        hideExportSuccess();
        refreshCardOrderInPlace();
      }
    });
  }

  function refreshCardOrderInPlace() {
    if (!pagesOrganizerGrid) return;
    const cards = Array.from(pagesOrganizerGrid.querySelectorAll('.ap-page-card'));
    cards.forEach((card, idx) => {
      const lbl = card.querySelector('.ap-page-num-label');
      if (lbl) lbl.textContent = `Page ${idx + 1}`;
      const leftBtn = card.querySelector('.ap-move-btn[data-move="-1"]');
      const rightBtn = card.querySelector('.ap-move-btn[data-move="1"]');
      if (leftBtn) leftBtn.disabled = idx === 0;
      if (rightBtn) rightBtn.disabled = idx === timelinePages.length - 1;
    });
    syncToolbarState();
    syncTargetDropdowns();
  }

  function renderAll() {
    renderSourceChips();
    renderPagesGrid();
    syncToolbarState();
    syncTargetDropdowns();
  }

  /* ---------------- Page Dimensions & Insertion Helpers ---------------- */
  function resolveDimensionsPt(preset, orient, customWEl, customHEl, refIdx, fallbackAutoImage) {
    let wPt = 595.28;
    let hPt = 841.89;

    if (preset === 'match') {
      const refPage = (refIdx != null && timelinePages[refIdx])
        ? timelinePages[refIdx]
        : timelinePages.find((p) => p.type === 'pdf') || timelinePages[0];
      if (refPage) {
        wPt = refPage.width;
        hPt = refPage.height;
      } else if (fallbackAutoImage && fallbackAutoImage.widthPx > fallbackAutoImage.heightPx) {
        return { width: 841.89, height: 595.28 };
      }
    } else if (preset === 'custom') {
      const wMm = Math.max(30, Math.min(1500, parseFloat(customWEl?.value || '210') || 210));
      const hMm = Math.max(30, Math.min(1500, parseFloat(customHEl?.value || '297') || 297));
      wPt = wMm * MM_TO_PT;
      hPt = hMm * MM_TO_PT;
    } else if (PAGE_PRESETS_PT[preset]) {
      [wPt, hPt] = PAGE_PRESETS_PT[preset];
    }

    const minDim = Math.min(wPt, hPt);
    const maxDim = Math.max(wPt, hPt);
    return orient === 'landscape'
      ? { width: maxDim, height: minDim }
      : { width: minDim, height: maxDim };
  }

  function computeImagePageDimensionsPt(imgRec, refIdx) {
    const preset = imgPageSizeSelect ? imgPageSizeSelect.value : 'match';
    return resolveDimensionsPt(preset, imgOrientation, imgCustomW, imgCustomH, refIdx, imgRec);
  }

  function getInsertionIndex(mode, targetSelectEl) {
    if (!timelinePages.length || mode === 'end') return timelinePages.length;
    if (mode === 'start') return 0;
    const targetIdx = Math.max(0, Math.min(timelinePages.length - 1, parseInt(targetSelectEl?.value || '0', 10) || 0));
    return mode === 'before' ? targetIdx : targetIdx + 1;
  }

  /* ---------------- Staged Images Sidebar Panel ---------------- */
  async function handleStagedImagesUpload(fileList) {
    if (isExporting || !fileList || !fileList.length) return;
    core.hideAlert(workspaceAlert);
    const errors = [];
    let added = 0;

    for (const file of Array.from(fileList)) {
      if (stagedImageIds.length >= MAX_FILES) {
        errors.push(`Maximum ${MAX_FILES} images can be queued at once.`);
        break;
      }
      try {
        const rec = await loadValidatedImage(file);
        rec.role = 'staged';
        stagedImageIds.push(rec.id);
        added += 1;
      } catch (err) {
        errors.push(err.message);
      }
    }

    if (errors.length) {
      core.showAlert(workspaceAlert, errors.join(' '), added ? 'warning' : 'error');
    }

    renderStagedImages();
  }

  function renderStagedImages() {
    if (!stagedImagesWrap || !stagedImagesList) return;
    stagedImageIds = stagedImageIds.filter((id) => sourceImages.has(id));
    if (stagedImagesCount) stagedImagesCount.textContent = String(stagedImageIds.length);
    if (insertImagesBtn) insertImagesBtn.disabled = stagedImageIds.length === 0 || isExporting;

    if (!stagedImageIds.length) {
      stagedImagesWrap.style.display = 'none';
      stagedImagesList.innerHTML = '';
      return;
    }

    stagedImagesWrap.style.display = 'block';
    stagedImagesList.innerHTML = stagedImageIds.map((id) => {
      const img = sourceImages.get(id);
      return `
        <div class="ap-staged-img-row" data-staged-id="${core.escapeHtml(id)}">
          <img src="${img.thumbUrl}" alt="${core.escapeHtml(img.name)}" class="ap-staged-img-thumb">
          <div class="ap-staged-img-info">
            <div class="ap-staged-img-name" title="${core.escapeHtml(img.name)}">${core.escapeHtml(img.name)}</div>
            <div class="ap-staged-img-meta">${core.escapeHtml(img.format)} &bull; ${img.widthPx}&times;${img.heightPx} &bull; ${core.formatBytes(img.size)}</div>
          </div>
          <button type="button" class="ap-file-chip-remove" data-remove-staged="${core.escapeHtml(id)}" aria-label="Remove ${core.escapeHtml(img.name)}">&times;</button>
        </div>
      `;
    }).join('');

    stagedImagesList.querySelectorAll('[data-remove-staged]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-remove-staged');
        stagedImageIds = stagedImageIds.filter((x) => x !== id);
        renderStagedImages();
      });
    });
  }

  function insertStagedImages() {
    if (isExporting || !stagedImageIds.length) return;
    core.hideAlert(workspaceAlert);

    const mode = imgPositionMode ? imgPositionMode.value : 'end';
    const insertAt = getInsertionIndex(mode, imgTargetPageSelect);
    const refIdx = (mode === 'before' || mode === 'after')
      ? Math.max(0, Math.min(timelinePages.length - 1, parseInt(imgTargetPageSelect?.value || '0', 10) || 0))
      : 0;
    const fitMode = imgFitModeSelect ? imgFitModeSelect.value : 'contain';

    pushUndo();
    const additions = [];
    stagedImageIds.forEach((id) => {
      const imgRec = sourceImages.get(id);
      if (!imgRec) return;
      imgRec.role = 'main';
      const dims = computeImagePageDimensionsPt(imgRec, refIdx);
      additions.push({
        uid: nextUid(),
        type: 'image',
        imgId: imgRec.id,
        width: dims.width,
        height: dims.height,
        fitMode,
        label: `${imgRec.name} (${imgRec.format})`,
        isImported: true
      });
    });

    if (!additions.length) return;
    timelinePages.splice(insertAt, 0, ...additions);
    stagedImageIds = [];
    renderStagedImages();
    hideExportSuccess();
    renderAll();

    if (window.showToast) {
      window.showToast(`Inserted ${additions.length} image page(s) at position ${insertAt + 1}`, 'success', 2600);
    }
  }

  /* ---------------- Blank Page Insertion ---------------- */
  function insertBlankPages() {
    if (isExporting) return;
    core.hideAlert(workspaceAlert);

    const mode = blankPositionMode ? blankPositionMode.value : 'end';
    const count = Math.max(1, Math.min(20, parseInt(blankCountInput?.value || '1', 10) || 1));
    const insertAt = getInsertionIndex(mode, blankTargetPageSelect);
    const refIdx = (mode === 'before' || mode === 'after')
      ? Math.max(0, Math.min(timelinePages.length - 1, parseInt(blankTargetPageSelect?.value || '0', 10) || 0))
      : 0;
    const dims = resolveDimensionsPt(blankPageSize?.value || 'a4', blankOrientation, customBlankW, customBlankH, refIdx);

    const presetLabel = blankPageSize?.value === 'match'
      ? 'Matched'
      : (blankPageSize?.value || 'A4').toUpperCase();
    const orientLabel = blankOrientation === 'landscape' ? 'Landscape' : 'Portrait';

    pushUndo();
    const additions = [];
    for (let i = 0; i < count; i++) {
      additions.push({
        uid: nextUid(),
        type: 'blank',
        width: dims.width,
        height: dims.height,
        label: `Blank • ${presetLabel} ${orientLabel}`,
        isImported: false
      });
    }

    timelinePages.splice(insertAt, 0, ...additions);
    hideExportSuccess();
    renderAll();

    if (window.showToast) {
      window.showToast(`Inserted ${count} blank page(s) at position ${insertAt + 1}`, 'success', 2400);
    }
  }

  /* ---------------- Secondary PDF Picker ---------------- */
  async function handleSecondaryPdfSelect(fileList) {
    if (isExporting || !fileList || !fileList.length) return;
    core.hideAlert(workspaceAlert);
    const file = fileList[0];

    try {
      const rec = await loadValidatedPdf(file);
      rec.role = 'secondary';
      secondaryDocId = rec.id;
      secondaryPicked = new Set();

      if (secondaryDropzone) secondaryDropzone.style.display = 'none';
      if (secondaryPickerArea) secondaryPickerArea.style.display = 'block';
      if (secondaryPdfName) secondaryPdfName.textContent = rec.name;

      await renderSecondaryPickerGrid(rec);
    } catch (err) {
      core.showAlert(workspaceAlert, err.message, 'error');
    }
  }

  async function renderSecondaryPickerGrid(doc) {
    if (!secondaryThumbGrid) return;
    const mySession = ++secondaryRenderSession;
    secondaryThumbGrid.innerHTML = '';
    syncSecondaryButtons();

    for (let i = 0; i < doc.pageCount; i++) {
      if (mySession !== secondaryRenderSession) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ap-sec-page-btn';
      btn.dataset.secPage = String(i);
      btn.innerHTML = `
        <span class="ap-sec-check">&#10003;</span>
        <div class="ap-sec-thumb">
          <div class="ap-thumb-loading"><div class="ap-thumb-spinner"></div></div>
        </div>
        <span class="ap-sec-label">Page ${i + 1}</span>
      `;
      btn.addEventListener('click', () => {
        if (secondaryPicked.has(i)) secondaryPicked.delete(i);
        else secondaryPicked.add(i);
        btn.classList.toggle('is-picked', secondaryPicked.has(i));
        syncSecondaryButtons();
      });
      secondaryThumbGrid.appendChild(btn);
    }

    for (let i = 0; i < doc.pageCount; i++) {
      if (mySession !== secondaryRenderSession) return;
      try {
        const url = await renderThumbnailToBlobUrl(doc, i, 0.3);
        if (mySession !== secondaryRenderSession) return;
        const thumbBox = secondaryThumbGrid.querySelector(`[data-sec-page="${i}"] .ap-sec-thumb`);
        if (thumbBox) {
          thumbBox.innerHTML = url
            ? `<img src="${url}" alt="Secondary page ${i + 1}">`
            : `<span style="font-size: 0.7rem; color: var(--text-muted);">P.${i + 1}</span>`;
        }
      } catch (_) {
        const thumbBox = secondaryThumbGrid.querySelector(`[data-sec-page="${i}"] .ap-sec-thumb`);
        if (thumbBox) thumbBox.innerHTML = `<span style="font-size: 0.7rem; color: var(--text-muted);">P.${i + 1}</span>`;
      }
      await new Promise((r) => setTimeout(r, 8));
    }
  }

  function syncSecondaryButtons() {
    if (secondaryPickedCount) secondaryPickedCount.textContent = `${secondaryPicked.size} selected`;
    if (insertPickedPagesBtn) insertPickedPagesBtn.disabled = secondaryPicked.size === 0 || !secondaryDocId || isExporting;
  }

  function insertSecondaryPages() {
    if (isExporting || !secondaryDocId || secondaryPicked.size === 0) return;
    const doc = sourceDocs.get(secondaryDocId);
    if (!doc) return;

    const sortedIndices = Array.from(secondaryPicked).sort((a, b) => a - b);
    const mode = importPositionMode ? importPositionMode.value : 'end';
    const insertAt = getInsertionIndex(mode, importTargetPageSelect);

    pushUndo();
    const additions = sortedIndices.map((idx) => {
      const sz = doc.pageSizes[idx] || { width: 595.28, height: 841.89 };
      return {
        uid: nextUid(),
        type: 'pdf',
        docId: doc.id,
        sourcePageIndex: idx,
        width: sz.width,
        height: sz.height,
        label: `${doc.name} • p.${idx + 1}`,
        isImported: true
      };
    });

    timelinePages.splice(insertAt, 0, ...additions);
    hideExportSuccess();
    renderAll();

    if (window.showToast) {
      window.showToast(`Inserted ${additions.length} page(s) from "${doc.name}"`, 'success', 2600);
    }
  }

  /* ---------------- Image Decoding & PDF Embedding ---------------- */
  async function decodeImageViaCanvasToPngBytes(imgRec) {
    const imgEl = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Failed to decode "${imgRec.name}" in browser canvas.`));
      el.src = imgRec.thumbUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = imgEl.naturalWidth || imgRec.widthPx;
    canvas.height = imgEl.naturalHeight || imgRec.heightPx;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error(`Canvas 2D context unavailable for "${imgRec.name}".`);
    }
    ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);

    const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    canvas.width = 0;
    canvas.height = 0;

    if (!pngBlob) {
      throw new Error(`Failed to encode "${imgRec.name}" for PDF embedding.`);
    }
    return await pngBlob.arrayBuffer();
  }

  async function getEmbeddedImageForPdf(outDoc, imgRec, embeddedCache) {
    if (embeddedCache.has(imgRec.id)) {
      return embeddedCache.get(imgRec.id);
    }

    let embedded;
    if (imgRec.format === 'JPG') {
      try {
        embedded = await outDoc.embedJpg(imgRec.bytes);
      } catch (_) {
        const pngBytes = await decodeImageViaCanvasToPngBytes(imgRec);
        embedded = await outDoc.embedPng(pngBytes);
      }
    } else if (imgRec.format === 'PNG') {
      try {
        embedded = await outDoc.embedPng(imgRec.bytes);
      } catch (_) {
        const pngBytes = await decodeImageViaCanvasToPngBytes(imgRec);
        embedded = await outDoc.embedPng(pngBytes);
      }
    } else {
      // WEBP: decode browser-side via canvas to lossless PNG before embedding
      const pngBytes = await decodeImageViaCanvasToPngBytes(imgRec);
      embedded = await outDoc.embedPng(pngBytes);
    }

    embeddedCache.set(imgRec.id, embedded);
    return embedded;
  }

  function drawImageOnPdfPage(pdfLib, page, embeddedImg, pageW, pageH, fitMode) {
    const imgW = Math.max(1, embeddedImg.width);
    const imgH = Math.max(1, embeddedImg.height);

    if (fitMode === 'cover' && pdfLib.pushGraphicsState && pdfLib.rectangle && pdfLib.clip && pdfLib.endPath && pdfLib.popGraphicsState) {
      const scale = Math.max(pageW / imgW, pageH / imgH);
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      const x = (pageW - drawW) / 2;
      const y = (pageH - drawH) / 2;

      page.pushOperators(
        pdfLib.pushGraphicsState(),
        pdfLib.rectangle(0, 0, pageW, pageH),
        pdfLib.clip(),
        pdfLib.endPath()
      );
      page.drawImage(embeddedImg, { x, y, width: drawW, height: drawH });
      page.pushOperators(pdfLib.popGraphicsState());
      return;
    }

    // Contain / Fit (default): complete image remains visible, centered, aspect ratio preserved
    const pad = (pageW > 80 && pageH > 80) ? 16 : 0;
    const availW = pageW - pad * 2;
    const availH = pageH - pad * 2;
    const scale = Math.min(availW / imgW, availH / imgH);
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const x = (pageW - drawW) / 2;
    const y = (pageH - drawH) / 2;

    page.drawImage(embeddedImg, { x, y, width: drawW, height: drawH });
  }

  /* ---------------- Lossless PDF Assembly & Download ---------------- */
  async function buildAndDownloadPdf() {
    if (isExporting) return;
    if (!timelinePages.length) {
      core.showAlert(workspaceAlert, 'Your document has no pages to export. Upload a PDF or image, or add a blank page first.', 'warning');
      return;
    }

    core.hideAlert(workspaceAlert);
    isExporting = true;
    syncToolbarState();
    hideExportSuccess();

    const originalBtnHtml = downloadPdfBtn.innerHTML;
    downloadPdfBtn.innerHTML = '<span class="btn-spinner"></span><span>Building PDF...</span>';

    try {
      setExportStatus(8, 'Loading PDF processing engine...', 'Step 1/3');
      const pdfLib = await core.ensurePdfLib();
      const outDoc = await pdfLib.PDFDocument.create();
      const loadedSrcCache = new Map();
      const embeddedImgCache = new Map();

      const total = timelinePages.length;
      for (let i = 0; i < total; i++) {
        const item = timelinePages[i];
        const pct = 12 + Math.round(((i + 1) / total) * 76);
        setExportStatus(pct, `Assembling page ${i + 1} of ${total}...`, `${i + 1}/${total}`);

        if (item.type === 'blank') {
          outDoc.addPage([item.width, item.height]);
        } else if (item.type === 'image') {
          const imgRec = sourceImages.get(item.imgId);
          if (!imgRec) {
            throw new Error('A referenced image is no longer loaded.');
          }
          const embeddedImg = await getEmbeddedImageForPdf(outDoc, imgRec, embeddedImgCache);
          const page = outDoc.addPage([item.width, item.height]);
          drawImageOnPdfPage(pdfLib, page, embeddedImg, item.width, item.height, item.fitMode || 'contain');
        } else {
          const docRec = sourceDocs.get(item.docId);
          if (!docRec) {
            throw new Error('A referenced source PDF is no longer loaded.');
          }
          let srcPdf = loadedSrcCache.get(item.docId);
          if (!srcPdf) {
            srcPdf = await pdfLib.PDFDocument.load(docRec.bytes, { ignoreEncryption: false });
            loadedSrcCache.set(item.docId, srcPdf);
          }
          const [copiedPage] = await outDoc.copyPages(srcPdf, [item.sourcePageIndex]);
          outDoc.addPage(copiedPage);
        }

        if (i % 8 === 0) {
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      setExportStatus(94, 'Serializing final PDF document...', 'Finalizing');
      const outBytes = await outDoc.save();
      const outBlob = new Blob([outBytes], { type: 'application/pdf' });

      revokeExportUrl();
      lastExportUrl = core.createManagedUrl(outBlob);
      lastExportFilename = core.sanitizeFilename(outputFilenameInput?.value, 'orbitstack-organized-document', '.pdf');
      if (outputFilenameInput) outputFilenameInput.value = lastExportFilename;

      setExportStatus(100, 'Download ready!', 'Complete');
      core.triggerDownload(lastExportUrl, lastExportFilename);

      const blankCount = timelinePages.filter((p) => p.type === 'blank').length;
      const imageCount = timelinePages.filter((p) => p.type === 'image').length;
      if (resOutName) resOutName.textContent = lastExportFilename;
      if (resOutPages) resOutPages.textContent = String(total);
      if (resOutBlanks) resOutBlanks.textContent = String(blankCount);
      if (resOutSize) resOutSize.textContent = core.formatBytes(outBlob.size);
      if (exportSuccessDesc) {
        exportSuccessDesc.textContent = `Assembled ${total} page(s) (${imageCount} image page(s), ${blankCount} blank page(s)) in exact order (${core.formatBytes(outBlob.size)}).`;
      }
      if (exportSuccessBanner) exportSuccessBanner.style.display = 'block';
      if (window.showToast) window.showToast('Updated PDF downloaded!', 'success', 3000);
    } catch (err) {
      core.showAlert(workspaceAlert, err.message || 'Failed to build the updated PDF.', 'error');
    } finally {
      isExporting = false;
      downloadPdfBtn.innerHTML = originalBtnHtml;
      syncToolbarState();
      setTimeout(() => hideExportStatus(), 700);
    }
  }

  function resetEntireWorkspace() {
    if (isExporting) return;
    secondaryRenderSession += 1;
    if (thumbObserver) thumbObserver.disconnect();
    renderQueue = [];
    renderInFlight.clear();
    core.revokeAllManagedUrls();
    lastExportUrl = null;

    sourceDocs.clear();
    sourceImages.clear();
    timelinePages = [];
    selectedUids.clear();
    undoStack = [];
    stagedImageIds = [];
    secondaryDocId = null;
    secondaryPicked.clear();

    if (pagesOrganizerGrid) pagesOrganizerGrid.innerHTML = '';
    if (secondaryThumbGrid) secondaryThumbGrid.innerHTML = '';
    renderStagedImages();
    if (secondaryPickerArea) secondaryPickerArea.style.display = 'none';
    if (secondaryDropzone) secondaryDropzone.style.display = 'block';
    if (organizerWorkspace) organizerWorkspace.style.display = 'none';
    if (mainDropzone) mainDropzone.style.display = 'block';
    hideExportSuccess();
    hideExportStatus();
    core.hideAlert(workspaceAlert);
  }

  /* ---------------- Event Wiring ---------------- */
  core.setupUploadZone({
    dropzone: mainDropzone,
    container: addPagesCard,
    fileInput: mainPdfInput,
    chooseBtn: browseMainPdfBtn,
    addMoreBtn: addMorePdfsBtn,
    isBusy: () => isExporting,
    onFiles: handleMainUpload
  });

  core.setupUploadZone({
    dropzone: insertImagesDropzone,
    container: insertImagesDropzone,
    fileInput: insertImagesInput,
    chooseBtn: chooseInsertImagesBtn,
    isBusy: () => isExporting,
    onFiles: handleStagedImagesUpload
  });

  core.setupUploadZone({
    dropzone: secondaryDropzone,
    container: secondaryDropzone,
    fileInput: secondaryPdfInput,
    chooseBtn: chooseSecondaryPdfBtn,
    addMoreBtn: secChangePdfBtn,
    isBusy: () => isExporting,
    onFiles: handleSecondaryPdfSelect
  });

  if (resetAllBtn) resetAllBtn.addEventListener('click', resetEntireWorkspace);
  if (clearStagedImagesBtn) {
    clearStagedImagesBtn.addEventListener('click', () => {
      stagedImageIds = [];
      renderStagedImages();
    });
  }

  if (selectAllPagesBtn) {
    selectAllPagesBtn.addEventListener('click', () => {
      selectedUids = new Set(timelinePages.map((p) => p.uid));
      renderPagesGrid();
      syncToolbarState();
    });
  }

  if (deselectAllPagesBtn) {
    deselectAllPagesBtn.addEventListener('click', () => {
      selectedUids.clear();
      renderPagesGrid();
      syncToolbarState();
    });
  }

  if (deleteSelectedBtn) {
    deleteSelectedBtn.addEventListener('click', () => {
      if (isExporting || selectedUids.size === 0) return;
      const count = selectedUids.size;
      pushUndo();
      timelinePages = timelinePages.filter((p) => !selectedUids.has(p.uid));
      selectedUids.clear();
      hideExportSuccess();
      renderAll();
      if (window.showToast) window.showToast(`Deleted ${count} selected page(s)`, 'info', 2200);
    });
  }

  if (undoActionBtn) undoActionBtn.addEventListener('click', undoLastAction);

  if (imgPageSizeSelect) {
    imgPageSizeSelect.addEventListener('change', () => {
      if (imgCustomDimsRow) {
        imgCustomDimsRow.style.display = imgPageSizeSelect.value === 'custom' ? 'grid' : 'none';
      }
    });
  }

  if (imgFitModeSelect) {
    imgFitModeSelect.addEventListener('change', () => {
      if (imgCropWarning) {
        imgCropWarning.style.display = imgFitModeSelect.value === 'cover' ? 'block' : 'none';
      }
    });
  }

  imgOrientBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      imgOrientBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      imgOrientation = btn.dataset.imgOrient === 'landscape' ? 'landscape' : 'portrait';
    });
  });

  if (blankPageSize) {
    blankPageSize.addEventListener('change', () => {
      if (customBlankDimsRow) {
        customBlankDimsRow.style.display = blankPageSize.value === 'custom' ? 'grid' : 'none';
      }
    });
  }

  blankOrientBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      blankOrientBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      blankOrientation = btn.dataset.orient === 'landscape' ? 'landscape' : 'portrait';
    });
  });

  if (imgPositionMode) imgPositionMode.addEventListener('change', syncTargetDropdowns);
  if (imgTargetPageSelect) imgTargetPageSelect.addEventListener('change', updatePositionHints);
  if (blankPositionMode) blankPositionMode.addEventListener('change', syncTargetDropdowns);
  if (blankTargetPageSelect) blankTargetPageSelect.addEventListener('change', updatePositionHints);
  if (importPositionMode) importPositionMode.addEventListener('change', syncTargetDropdowns);
  if (importTargetPageSelect) importTargetPageSelect.addEventListener('change', updatePositionHints);

  if (insertImagesBtn) insertImagesBtn.addEventListener('click', insertStagedImages);
  if (insertBlankPageBtn) insertBlankPageBtn.addEventListener('click', insertBlankPages);

  if (secSelectAllBtn) {
    secSelectAllBtn.addEventListener('click', () => {
      const doc = sourceDocs.get(secondaryDocId);
      if (!doc || !secondaryThumbGrid) return;
      secondaryPicked = new Set(Array.from({ length: doc.pageCount }, (_, i) => i));
      secondaryThumbGrid.querySelectorAll('.ap-sec-page-btn').forEach((b) => b.classList.add('is-picked'));
      syncSecondaryButtons();
    });
  }

  if (secClearBtn) {
    secClearBtn.addEventListener('click', () => {
      secondaryPicked.clear();
      if (secondaryThumbGrid) {
        secondaryThumbGrid.querySelectorAll('.ap-sec-page-btn').forEach((b) => b.classList.remove('is-picked'));
      }
      syncSecondaryButtons();
    });
  }

  if (insertPickedPagesBtn) insertPickedPagesBtn.addEventListener('click', insertSecondaryPages);
  if (downloadPdfBtn) downloadPdfBtn.addEventListener('click', buildAndDownloadPdf);
  if (downloadAgainBtn) {
    downloadAgainBtn.addEventListener('click', () => {
      if (lastExportUrl) core.triggerDownload(lastExportUrl, lastExportFilename);
    });
  }
});
