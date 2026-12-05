/**
 * Orbitstack Tools - Remove PDF Pages Controller
 * Renders PDF page thumbnails locally via PDF.js, lets users mark pages to delete
 * by clicking cards or entering page ranges (e.g. 1, 3-5), and exports kept pages
 * losslessly using pdf-lib in the browser.
 */

document.addEventListener('DOMContentLoaded', () => {
  const core = window.OrbitstackPdfCore;
  if (!core) return;

  core.initFaqAccordion();
  core.ensurePdfJsWorker();

  const MAX_FILE_BYTES = 100 * 1024 * 1024; // 100 MB

  const workspaceCard = document.getElementById('workspaceCard');
  const workspaceAlert = document.getElementById('workspaceAlert');
  const pdfFileInput = document.getElementById('pdfFileInput');
  const dropzone = document.getElementById('dropzone');
  const chooseFileBtn = document.getElementById('chooseFileBtn');

  const workArea = document.getElementById('workArea');
  const fileNameLabel = document.getElementById('fileNameLabel');
  const fileMetaLabel = document.getElementById('fileMetaLabel');
  const changeFileBtn = document.getElementById('changeFileBtn');
  const resetBtn = document.getElementById('resetBtn');

  const removePagesInput = document.getElementById('removePagesInput');
  const selectOddBtn = document.getElementById('selectOddBtn');
  const selectEvenBtn = document.getElementById('selectEvenBtn');
  const invertSelectionBtn = document.getElementById('invertSelectionBtn');
  const clearSelectionBtn = document.getElementById('clearSelectionBtn');

  const previewProgressBox = document.getElementById('previewProgressBox');
  const previewProgressText = document.getElementById('previewProgressText');
  const previewProgressStep = document.getElementById('previewProgressStep');
  const previewProgressFill = document.getElementById('previewProgressFill');

  const pagesGrid = document.getElementById('pagesGrid');

  const statTotalPages = document.getElementById('statTotalPages');
  const statRemovePages = document.getElementById('statRemovePages');
  const statKeepPages = document.getElementById('statKeepPages');
  const outputFilenameInput = document.getElementById('outputFilenameInput');
  const removePagesBtn = document.getElementById('removePagesBtn');

  const exportStatusBox = document.getElementById('exportStatusBox');
  const exportStatusText = document.getElementById('exportStatusText');
  const exportStatusStep = document.getElementById('exportStatusStep');
  const exportProgressFill = document.getElementById('exportProgressFill');

  const successCard = document.getElementById('successCard');
  const successSummaryText = document.getElementById('successSummaryText');
  const resRemovedCount = document.getElementById('resRemovedCount');
  const resKeptCount = document.getElementById('resKeptCount');
  const resOutputSize = document.getElementById('resOutputSize');
  const downloadAgainBtn = document.getElementById('downloadAgainBtn');
  const processAnotherBtn = document.getElementById('processAnotherBtn');

  let currentArrayBuffer = null;
  let currentPdfDoc = null;
  let totalPageCount = 0;
  let originalFilename = 'document.pdf';
  let markedForRemoval = new Set(); // 0-based page indices
  let renderToken = 0;
  let isProcessing = false;
  let lastOutputUrl = null;
  let lastOutputFilename = 'trimmed.pdf';

  function clearLastOutput() {
    if (lastOutputUrl) {
      core.revokeManagedUrl(lastOutputUrl);
      lastOutputUrl = null;
    }
  }

  function formatIndicesToRanges(indicesSet) {
    const sorted = Array.from(indicesSet).map((i) => i + 1).sort((a, b) => a - b);
    if (!sorted.length) return '';
    const ranges = [];
    let start = sorted[0];
    let prev = sorted[0];
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] === prev + 1) {
        prev = sorted[i];
      } else {
        ranges.push(start === prev ? String(start) : `${start}-${prev}`);
        start = sorted[i];
        prev = sorted[i];
      }
    }
    ranges.push(start === prev ? String(start) : `${start}-${prev}`);
    return ranges.join(', ');
  }

  function syncCardsAndCounters(syncInput = true) {
    const removeCount = markedForRemoval.size;
    const keepCount = Math.max(0, totalPageCount - removeCount);

    if (statTotalPages) statTotalPages.textContent = String(totalPageCount);
    if (statRemovePages) statRemovePages.textContent = String(removeCount);
    if (statKeepPages) statKeepPages.textContent = String(keepCount);

    if (syncInput && removePagesInput) {
      removePagesInput.value = formatIndicesToRanges(markedForRemoval);
    }

    if (pagesGrid) {
      pagesGrid.querySelectorAll('.remove-page-card').forEach((card) => {
        const idx = Number(card.dataset.pageIndex);
        const marked = markedForRemoval.has(idx);
        card.classList.toggle('is-marked', marked);
        card.setAttribute('aria-pressed', marked ? 'true' : 'false');
        const badge = card.querySelector('.remove-page-badge');
        if (badge) {
          badge.textContent = marked ? 'Remove' : 'Keep';
        }
        const cb = card.querySelector('.remove-page-checkbox');
        if (cb) cb.checked = marked;
      });
    }

    if (clearSelectionBtn) clearSelectionBtn.disabled = removeCount === 0 || isProcessing;

    const canExport = totalPageCount > 0 && removeCount > 0 && keepCount >= 1 && !isProcessing;
    if (removePagesBtn) removePagesBtn.disabled = !canExport;

    if (totalPageCount > 0 && keepCount === 0) {
      core.showAlert(workspaceAlert, 'You cannot remove every page. Leave at least 1 page to keep in the output PDF.', 'warning');
    } else if (workspaceAlert && workspaceAlert.textContent.includes('cannot remove every page')) {
      core.hideAlert(workspaceAlert);
    }
  }

  function buildPageCardSkeletons(count) {
    if (!pagesGrid) return;
    pagesGrid.innerHTML = '';
    for (let idx = 0; idx < count; idx++) {
      const card = document.createElement('div');
      card.className = 'remove-page-card';
      card.dataset.pageIndex = String(idx);
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-pressed', 'false');
      card.setAttribute('aria-label', `Toggle removal for page ${idx + 1}`);

      card.innerHTML = `
        <div class="remove-card-top">
          <label class="remove-card-check" onclick="event.stopPropagation()">
            <input type="checkbox" class="remove-page-checkbox" aria-label="Mark page ${idx + 1} for removal">
            <span>Page ${idx + 1}</span>
          </label>
          <span class="remove-page-badge">Keep</span>
        </div>
        <div class="remove-page-thumb">
          <span class="remove-thumb-placeholder">Page ${idx + 1}</span>
        </div>
      `;

      const toggleCard = () => {
        if (isProcessing) return;
        if (markedForRemoval.has(idx)) markedForRemoval.delete(idx);
        else markedForRemoval.add(idx);
        syncCardsAndCounters(true);
      };

      card.addEventListener('click', (e) => {
        if (e.target.closest('input[type="checkbox"]')) return;
        toggleCard();
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleCard();
        }
      });
      card.querySelector('.remove-page-checkbox').addEventListener('change', (e) => {
        if (isProcessing) {
          e.target.checked = markedForRemoval.has(idx);
          return;
        }
        if (e.target.checked) markedForRemoval.add(idx);
        else markedForRemoval.delete(idx);
        syncCardsAndCounters(true);
      });

      pagesGrid.appendChild(card);
    }
  }

  async function renderThumbnails(bufferCopy, token) {
    const pdfjs = core.ensurePdfJsWorker();
    if (!pdfjs || !pagesGrid) return;

    if (previewProgressBox) previewProgressBox.style.display = 'block';
    try {
      const loadingTask = pdfjs.getDocument({ data: bufferCopy });
      const pdfJsDoc = await loadingTask.promise;
      const count = pdfJsDoc.numPages;

      for (let pageNum = 1; pageNum <= count; pageNum++) {
        if (token !== renderToken) return;

        const pct = Math.round((pageNum / count) * 100);
        if (previewProgressText) previewProgressText.textContent = `Rendering page previews (${pageNum} of ${count})...`;
        if (previewProgressStep) previewProgressStep.textContent = `${pct}%`;
        if (previewProgressFill) previewProgressFill.style.width = `${pct}%`;

        try {
          const page = await pdfJsDoc.getPage(pageNum);
          if (token !== renderToken) return;
          const baseVp = page.getViewport({ scale: 1 });
          const scale = Math.min(0.65, 220 / Math.max(1, baseVp.width));
          const vp = page.getViewport({ scale });

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(vp.width));
          canvas.height = Math.max(1, Math.round(vp.height));
          const ctx = canvas.getContext('2d');
          await page.render({ canvasContext: ctx, viewport: vp }).promise;

          if (token !== renderToken) {
            canvas.width = 0;
            canvas.height = 0;
            return;
          }

          const card = pagesGrid.querySelector(`.remove-page-card[data-page-index="${pageNum - 1}"]`);
          const thumbBox = card?.querySelector('.remove-page-thumb');
          if (thumbBox) {
            thumbBox.innerHTML = '';
            thumbBox.appendChild(canvas);
          }
          page.cleanup();
        } catch (_pageErr) {
          // Keep placeholder text if individual thumbnail fails
        }
      }
      await pdfJsDoc.destroy();
    } catch (_err) {
      // Fallback placeholders remain usable if PDF.js is unavailable
    } finally {
      if (token === renderToken && previewProgressBox) {
        previewProgressBox.style.display = 'none';
      }
    }
  }

  function resetWorkspace() {
    if (isProcessing) return;
    renderToken++;
    clearLastOutput();
    currentArrayBuffer = null;
    currentPdfDoc = null;
    totalPageCount = 0;
    markedForRemoval.clear();
    core.hideAlert(workspaceAlert);
    if (pagesGrid) pagesGrid.innerHTML = '';
    if (removePagesInput) removePagesInput.value = '';
    if (previewProgressBox) previewProgressBox.style.display = 'none';
    if (exportStatusBox) exportStatusBox.style.display = 'none';
    if (successCard) successCard.style.display = 'none';
    if (workArea) workArea.style.display = 'none';
    if (dropzone) dropzone.style.display = 'block';
  }

  async function handleFiles(files) {
    if (!files || !files.length || isProcessing) return;
    const file = files[0];
    core.hideAlert(workspaceAlert);

    try {
      const buffer = await core.validatePdfUpload(file, MAX_FILE_BYTES);
      const pdfLib = await core.ensurePdfLib();

      let pdfDoc;
      try {
        pdfDoc = await pdfLib.PDFDocument.load(buffer, { ignoreEncryption: false });
      } catch (loadErr) {
        const msg = String(loadErr?.message || '').toLowerCase();
        if (msg.includes('encrypt') || msg.includes('password')) {
          core.showAlert(workspaceAlert, `"${file.name}" is password-protected. Please unlock it first with Unlock PDF before removing pages.`, 'error');
          return;
        }
        throw loadErr;
      }

      const pageCount = pdfDoc.getPageCount();
      if (pageCount < 2) {
        core.showAlert(workspaceAlert, `"${file.name}" only has ${pageCount} page. Upload a multi-page PDF with at least 2 pages to remove pages.`, 'warning');
        return;
      }

      clearLastOutput();
      currentArrayBuffer = buffer;
      currentPdfDoc = pdfDoc;
      totalPageCount = pageCount;
      originalFilename = file.name;
      markedForRemoval.clear();
      renderToken++;
      const myToken = renderToken;

      if (fileNameLabel) fileNameLabel.textContent = file.name;
      if (fileMetaLabel) fileMetaLabel.textContent = `${pageCount} pages • ${core.formatBytes(file.size)}`;
      if (outputFilenameInput) outputFilenameInput.value = core.wrapDownloadFilename(file.name, 'trimmed');

      if (dropzone) dropzone.style.display = 'none';
      if (successCard) successCard.style.display = 'none';
      if (workArea) workArea.style.display = 'block';

      buildPageCardSkeletons(pageCount);
      syncCardsAndCounters(true);

      // Copy buffer for PDF.js worker so ArrayBuffer is not detached
      const workerBuffer = new Uint8Array(buffer.slice(0));
      renderThumbnails(workerBuffer, myToken);
    } catch (err) {
      core.showAlert(workspaceAlert, err.message || 'Could not load PDF file.', 'error');
    }
  }

  core.setupUploadZone({
    dropzone,
    container: workspaceCard,
    fileInput: pdfFileInput,
    chooseBtn: chooseFileBtn,
    isBusy: () => isProcessing,
    onFiles: handleFiles
  });

  changeFileBtn?.addEventListener('click', () => {
    if (!isProcessing) pdfFileInput?.click();
  });
  resetBtn?.addEventListener('click', resetWorkspace);
  processAnotherBtn?.addEventListener('click', resetWorkspace);

  removePagesInput?.addEventListener('input', () => {
    if (!totalPageCount || isProcessing) return;
    const parsed = core.parsePageRanges(removePagesInput.value, totalPageCount);
    markedForRemoval = new Set(parsed.uniqueIndices);
    syncCardsAndCounters(false);
  });

  selectOddBtn?.addEventListener('click', () => {
    if (!totalPageCount || isProcessing) return;
    markedForRemoval = new Set();
    for (let i = 0; i < totalPageCount; i++) {
      if ((i + 1) % 2 === 1) markedForRemoval.add(i);
    }
    syncCardsAndCounters(true);
  });

  selectEvenBtn?.addEventListener('click', () => {
    if (!totalPageCount || isProcessing) return;
    markedForRemoval = new Set();
    for (let i = 0; i < totalPageCount; i++) {
      if ((i + 1) % 2 === 0) markedForRemoval.add(i);
    }
    syncCardsAndCounters(true);
  });

  invertSelectionBtn?.addEventListener('click', () => {
    if (!totalPageCount || isProcessing) return;
    const next = new Set();
    for (let i = 0; i < totalPageCount; i++) {
      if (!markedForRemoval.has(i)) next.add(i);
    }
    markedForRemoval = next;
    syncCardsAndCounters(true);
  });

  clearSelectionBtn?.addEventListener('click', () => {
    if (!totalPageCount || isProcessing) return;
    markedForRemoval.clear();
    syncCardsAndCounters(true);
  });

  removePagesBtn?.addEventListener('click', async () => {
    if (!currentPdfDoc || isProcessing) return;
    const removeCount = markedForRemoval.size;
    const keepIndices = [];
    for (let i = 0; i < totalPageCount; i++) {
      if (!markedForRemoval.has(i)) keepIndices.push(i);
    }

    if (removeCount === 0) {
      core.showAlert(workspaceAlert, 'Select at least one page to remove.', 'warning');
      return;
    }
    if (keepIndices.length === 0) {
      core.showAlert(workspaceAlert, 'You cannot remove every page. Leave at least 1 page to keep in the output PDF.', 'warning');
      return;
    }

    isProcessing = true;
    removePagesBtn.disabled = true;
    core.hideAlert(workspaceAlert);
    const origBtnHtml = removePagesBtn.innerHTML;
    removePagesBtn.innerHTML = '<span class="btn-spinner"></span><span>Removing Pages...</span>';

    if (exportStatusBox) exportStatusBox.style.display = 'block';
    if (exportStatusText) exportStatusText.textContent = 'Copying kept pages...';
    if (exportStatusStep) exportStatusStep.textContent = '45%';
    if (exportProgressFill) exportProgressFill.style.width = '45%';

    try {
      const pdfLib = await core.ensurePdfLib();
      const outDoc = await pdfLib.PDFDocument.create();
      const copiedPages = await outDoc.copyPages(currentPdfDoc, keepIndices);
      copiedPages.forEach((p) => outDoc.addPage(p));

      if (exportStatusText) exportStatusText.textContent = 'Finalizing trimmed PDF...';
      if (exportStatusStep) exportStatusStep.textContent = '90%';
      if (exportProgressFill) exportProgressFill.style.width = '90%';

      const pdfBytes = await outDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });

      clearLastOutput();
      lastOutputFilename = core.sanitizeFilename(
        outputFilenameInput?.value || core.wrapDownloadFilename(originalFilename, 'trimmed'),
        'orbitstack-trimmed',
        '.pdf'
      );
      lastOutputUrl = core.createManagedUrl(blob);

      if (exportStatusStep) exportStatusStep.textContent = '100%';
      if (exportProgressFill) exportProgressFill.style.width = '100%';

      core.triggerDownload(lastOutputUrl, lastOutputFilename);

      if (resRemovedCount) resRemovedCount.textContent = String(removeCount);
      if (resKeptCount) resKeptCount.textContent = String(keepIndices.length);
      if (resOutputSize) resOutputSize.textContent = core.formatBytes(blob.size);
      if (successSummaryText) {
        successSummaryText.textContent = `Removed ${removeCount} ${removeCount === 1 ? 'page' : 'pages'} and saved "${lastOutputFilename}" with ${keepIndices.length} ${keepIndices.length === 1 ? 'page' : 'pages'}.`;
      }

      if (exportStatusBox) exportStatusBox.style.display = 'none';
      if (workArea) workArea.style.display = 'none';
      if (successCard) successCard.style.display = 'block';

      if (window.showToast) {
        window.showToast(`Removed ${removeCount} page(s)! PDF downloaded.`, 'success');
      }
    } catch (err) {
      if (exportStatusBox) exportStatusBox.style.display = 'none';
      core.showAlert(workspaceAlert, 'Failed to remove pages: ' + (err.message || 'Unknown error'), 'error');
    } finally {
      isProcessing = false;
      removePagesBtn.innerHTML = origBtnHtml;
      syncCardsAndCounters(false);
    }
  });

  downloadAgainBtn?.addEventListener('click', () => {
    if (lastOutputUrl) {
      core.triggerDownload(lastOutputUrl, lastOutputFilename);
    }
  });
});
