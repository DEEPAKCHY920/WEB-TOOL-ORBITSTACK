/**
 * Orbitstack Tools - Split PDF Controller
 * Supports splitting by custom ranges (separate PDFs or combined) and split-every-page with ZIP export.
 */

document.addEventListener('DOMContentLoaded', () => {
  const core = window.OrbitstackPdfCore;
  if (!core) return;

  core.initFaqAccordion();

  const MAX_FILE_BYTES = 100 * 1024 * 1024;

  const choosePdfBtn = document.getElementById('choosePdfBtn');
  const pdfFileInput = document.getElementById('pdfFileInput');
  const pdfDropzone = document.getElementById('pdfDropzone');
  const workspaceAlert = document.getElementById('workspaceAlert');
  const splitWorkspace = document.getElementById('splitWorkspace');
  const pdfDocName = document.getElementById('pdfDocName');
  const pdfDocMeta = document.getElementById('pdfDocMeta');
  const rangeInputGroup = document.getElementById('rangeInputGroup');
  const pageRangeInput = document.getElementById('pageRangeInput');
  const selectAllPagesBtn = document.getElementById('selectAllPagesBtn');
  const changeFileBtn = document.getElementById('changeFileBtn');
  const resetWorkspaceBtn = document.getElementById('resetWorkspaceBtn');
  const splitPdfBtn = document.getElementById('splitPdfBtn');
  const splitStatusBox = document.getElementById('splitStatusBox');
  const splitStatusText = document.getElementById('splitStatusText');
  const splitStatusStep = document.getElementById('splitStatusStep');
  const splitProgressFill = document.getElementById('splitProgressFill');

  const splitSuccessCard = document.getElementById('splitSuccessCard');
  const splitSuccessText = document.getElementById('splitSuccessText');
  const downloadSplitPdfBtn = document.getElementById('downloadSplitPdfBtn');
  const downloadPrimaryLabel = document.getElementById('downloadPrimaryLabel');
  const splitAnotherBtn = document.getElementById('splitAnotherBtn');
  const splitResultsList = document.getElementById('splitResultsList');

  let currentArrayBuffer = null;
  let currentPdfDoc = null;
  let totalPageCount = 0;
  let originalFileName = 'Document';
  let outputEntries = []; // { filename, blob, url, pagesLabel, sizeBytes }
  let isProcessing = false;

  const modeRadios = document.querySelectorAll('input[name="splitMode"]');
  function syncModeCards() {
    const selected = document.querySelector('input[name="splitMode"]:checked')?.value || 'ranges-separate';
    modeRadios.forEach((radio) => {
      const parent = radio.closest('label');
      if (!parent) return;
      const titleSpan = parent.querySelector('span');
      if (radio.checked) {
        parent.style.borderColor = 'var(--primary)';
        parent.style.background = 'var(--primary-light)';
        if (titleSpan) titleSpan.style.color = 'var(--primary)';
      } else {
        parent.style.borderColor = 'var(--border-color)';
        parent.style.background = 'var(--bg-card)';
        if (titleSpan) titleSpan.style.color = 'var(--text-main)';
      }
    });
    if (rangeInputGroup) {
      rangeInputGroup.style.display = selected === 'every-page' ? 'none' : 'block';
    }
  }
  modeRadios.forEach((radio) => radio.addEventListener('change', syncModeCards));

  function clearOutputs() {
    outputEntries.forEach((entry) => {
      if (entry.url) core.revokeManagedUrl(entry.url);
    });
    outputEntries = [];
    if (splitResultsList) splitResultsList.innerHTML = '';
  }

  function resetWorkspace() {
    if (isProcessing) return;
    currentArrayBuffer = null;
    currentPdfDoc = null;
    totalPageCount = 0;
    clearOutputs();
    core.hideAlert(workspaceAlert);
    if (splitStatusBox) splitStatusBox.style.display = 'none';
    if (splitSuccessCard) splitSuccessCard.style.display = 'none';
    if (splitWorkspace) splitWorkspace.style.display = 'none';
    if (pdfDropzone) pdfDropzone.style.display = 'block';
  }

  function setProgress(percent, text, step) {
    if (!splitStatusBox) return;
    splitStatusBox.style.display = 'block';
    if (splitStatusText) splitStatusText.textContent = text;
    if (splitStatusStep) splitStatusStep.textContent = step || '';
    if (splitProgressFill) splitProgressFill.style.width = `${Math.max(0, Math.min(100, percent))}%`;
  }

  async function handlePdfFiles(files) {
    if (!files || !files.length || isProcessing) return;
    const file = files[0];
    core.hideAlert(workspaceAlert);

    if (file.size > MAX_FILE_BYTES) {
      core.showAlert(workspaceAlert, `"${file.name}" exceeds the 100 MB per-file limit.`, 'error');
      return;
    }

    if (!core.isValidPdfFile(file)) {
      core.showAlert(workspaceAlert, `"${file.name}" is not a valid PDF file.`, 'error');
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      if (!core.hasPdfHeader(buffer)) {
        core.showAlert(workspaceAlert, `"${file.name}" does not contain a valid PDF header.`, 'error');
        return;
      }

      const pdfLib = await core.ensurePdfLib();
      const loadedDoc = await pdfLib.PDFDocument.load(buffer, { ignoreEncryption: false });
      const pages = loadedDoc.getPageCount();
      if (pages < 1) {
        core.showAlert(workspaceAlert, `"${file.name}" contains 0 pages.`, 'error');
        return;
      }

      clearOutputs();
      currentArrayBuffer = buffer;
      currentPdfDoc = loadedDoc;
      totalPageCount = pages;
      originalFileName = file.name.replace(/\.pdf$/i, '');

      if (pdfDocName) pdfDocName.textContent = file.name;
      if (pdfDocMeta) pdfDocMeta.textContent = `Total pages: ${totalPageCount} • Size: ${core.formatBytes(file.size)}`;

      if (pageRangeInput) {
        pageRangeInput.value = totalPageCount > 1 ? `1-${Math.min(totalPageCount, 2)}` : '1';
        pageRangeInput.placeholder = `e.g. 1-${Math.min(totalPageCount, 3)}, ${totalPageCount}`;
      }

      syncModeCards();
      if (pdfDropzone) pdfDropzone.style.display = 'none';
      if (splitSuccessCard) splitSuccessCard.style.display = 'none';
      if (splitWorkspace) splitWorkspace.style.display = 'block';
    } catch (err) {
      const msg = (err && /encrypt/i.test(err.message))
        ? `"${file.name}" is password-protected or encrypted and cannot be split in browser.`
        : `Failed to read "${file.name}". The file may be corrupted.`;
      core.showAlert(workspaceAlert, msg, 'error');
    }
  }

  core.setupUploadZone({
    dropzone: pdfDropzone,
    fileInput: pdfFileInput,
    chooseBtn: choosePdfBtn,
    isBusy: () => isProcessing,
    onFiles: handlePdfFiles
  });

  if (changeFileBtn && pdfFileInput) {
    changeFileBtn.addEventListener('click', () => {
      if (!isProcessing) pdfFileInput.click();
    });
  }

  if (resetWorkspaceBtn) {
    resetWorkspaceBtn.addEventListener('click', resetWorkspace);
  }

  if (selectAllPagesBtn && pageRangeInput) {
    selectAllPagesBtn.addEventListener('click', () => {
      if (totalPageCount > 0) {
        pageRangeInput.value = totalPageCount === 1 ? '1' : `1-${totalPageCount}`;
      }
    });
  }

  function renderSplitResults() {
    if (!splitResultsList) return;
    splitResultsList.innerHTML = '';

    outputEntries.forEach((entry) => {
      const row = document.createElement('div');
      row.className = 'merge-file-card';
      row.innerHTML = `
        <div class="merge-file-main">
          <div class="file-icon-box" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
          </div>
          <div class="file-meta">
            <div class="file-name" title="${core.escapeHtml(entry.filename)}">${core.escapeHtml(entry.filename)}</div>
            <div class="file-submeta">
              <span>${core.escapeHtml(entry.pagesLabel)}</span> &bull; <span>${core.formatBytes(entry.sizeBytes)}</span>
            </div>
          </div>
        </div>
        <div class="merge-file-actions">
          <button type="button" class="btn-outline-sm" data-download-one>Download</button>
        </div>
      `;
      row.querySelector('[data-download-one]').addEventListener('click', () => {
        core.triggerDownload(entry.url, entry.filename);
      });
      splitResultsList.appendChild(row);
    });
  }

  if (splitPdfBtn) {
    splitPdfBtn.addEventListener('click', async () => {
      if (!currentPdfDoc || !currentArrayBuffer || isProcessing) return;
      core.hideAlert(workspaceAlert);

      const mode = document.querySelector('input[name="splitMode"]:checked')?.value || 'ranges-separate';
      let tasks = []; // { label, display, indices }

      if (mode === 'every-page') {
        for (let i = 0; i < totalPageCount; i++) {
          tasks.push({
            label: `page_${i + 1}`,
            display: `Page ${i + 1}`,
            indices: [i]
          });
        }
      } else {
        const rawRange = (pageRangeInput?.value || '').trim();
        const parsed = core.parsePageRanges(rawRange, totalPageCount);
        if (!parsed.groups.length || !parsed.uniqueIndices.length) {
          core.showAlert(workspaceAlert, `Please enter valid page numbers or ranges between 1 and ${totalPageCount} (for example: 1-3, 5).`, 'error');
          return;
        }
        if (mode === 'ranges-single') {
          tasks.push({
            label: `pages_${rawRange.replace(/[^\d-]+/g, '_').replace(/^_+|_+$/g, '') || 'extracted'}`,
            display: `${parsed.uniqueIndices.length} page${parsed.uniqueIndices.length === 1 ? '' : 's'}`,
            indices: parsed.uniqueIndices
          });
        } else {
          tasks = parsed.groups;
        }
      }

      isProcessing = true;
      splitPdfBtn.disabled = true;
      const originalBtnHtml = splitPdfBtn.innerHTML;
      splitPdfBtn.innerHTML = '<span>Splitting PDF...</span>';
      clearOutputs();

      try {
        for (let t = 0; t < tasks.length; t++) {
          const group = tasks[t];
          const pct = Math.round(((t + 1) / tasks.length) * 95);
          setProgress(pct, `Creating split file ${t + 1} of ${tasks.length}...`, group.display);

          const outDoc = await PDFLib.PDFDocument.create();
          const copied = await outDoc.copyPages(currentPdfDoc, group.indices);
          copied.forEach((p) => outDoc.addPage(p));
          const bytes = await outDoc.save();
          const blob = new Blob([bytes], { type: 'application/pdf' });
          const url = core.createManagedUrl(blob);
          const safeFile = core.sanitizeFilename(`${originalFileName}_${group.label}`, `orbitstack_split_${t + 1}`, '.pdf');

          outputEntries.push({
            filename: safeFile,
            blob,
            url,
            pagesLabel: `${group.indices.length} page${group.indices.length === 1 ? '' : 's'} (${group.display})`,
            sizeBytes: bytes.byteLength
          });
        }

        setProgress(100, 'Split complete!', `${outputEntries.length} PDF${outputEntries.length === 1 ? '' : 's'}`);
        renderSplitResults();

        if (splitWorkspace) splitWorkspace.style.display = 'none';
        if (splitSuccessCard) splitSuccessCard.style.display = 'block';

        const totalOutputBytes = outputEntries.reduce((sum, e) => sum + e.sizeBytes, 0);
        if (splitSuccessText) {
          splitSuccessText.textContent = outputEntries.length === 1
            ? `Created 1 PDF (${outputEntries[0].pagesLabel}, ${core.formatBytes(totalOutputBytes)}).`
            : `Created ${outputEntries.length} separate PDF files (${core.formatBytes(totalOutputBytes)} total). Download individually or as a ZIP archive.`;
        }

        if (outputEntries.length === 1) {
          if (downloadPrimaryLabel) downloadPrimaryLabel.textContent = 'Download Split PDF';
          core.triggerDownload(outputEntries[0].url, outputEntries[0].filename);
          if (downloadSplitPdfBtn) {
            downloadSplitPdfBtn.onclick = () => core.triggerDownload(outputEntries[0].url, outputEntries[0].filename);
          }
          if (window.showToast) window.showToast('Split PDF is ready and downloading!', 'success');
        } else {
          if (downloadPrimaryLabel) downloadPrimaryLabel.textContent = `Download All (${outputEntries.length} PDFs as ZIP)`;
          if (downloadSplitPdfBtn) {
            downloadSplitPdfBtn.onclick = async () => {
              try {
                await core.downloadAsZip(
                  outputEntries.map((e) => ({ filename: e.filename, blob: e.blob })),
                  `${originalFileName}_split_pdfs.zip`
                );
                if (window.showToast) window.showToast('Downloading ZIP archive of split PDFs.', 'success');
              } catch (zipErr) {
                core.showAlert(workspaceAlert, zipErr.message || 'ZIP export failed.', 'error');
              }
            };
          }
          if (window.showToast) window.showToast(`Created ${outputEntries.length} split PDFs!`, 'success');
        }
      } catch (err) {
        console.error('Split error:', err);
        if (splitStatusBox) splitStatusBox.style.display = 'none';
        core.showAlert(workspaceAlert, 'Failed to split PDF: ' + (err.message || 'Unknown error'), 'error');
      } finally {
        isProcessing = false;
        splitPdfBtn.disabled = false;
        splitPdfBtn.innerHTML = originalBtnHtml;
      }
    });
  }

  if (splitAnotherBtn) {
    splitAnotherBtn.addEventListener('click', resetWorkspace);
  }
});
