/**
 * Orbitstack Tools - Rotate PDF Controller
 * Live PDF.js page previews, per-page & bulk rotation controls, live orientation readout, and pdf-lib export.
 */

document.addEventListener('DOMContentLoaded', () => {
  const core = window.OrbitstackPdfCore;
  if (!core) return;

  core.initFaqAccordion();

  if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }

  const MAX_FILE_BYTES = 100 * 1024 * 1024;

  const choosePdfBtn = document.getElementById('choosePdfBtn');
  const pdfFileInput = document.getElementById('pdfFileInput');
  const pdfDropzone = document.getElementById('pdfDropzone');
  const workspaceAlert = document.getElementById('workspaceAlert');
  const rotateWorkspace = document.getElementById('rotateWorkspace');
  const pdfDocTitle = document.getElementById('pdfDocTitle');
  const pdfDocMeta = document.getElementById('pdfDocMeta');
  const changeFileBtn = document.getElementById('changeFileBtn');
  const resetWorkspaceBtn = document.getElementById('resetWorkspaceBtn');

  const rotateAllLeftBtn = document.getElementById('rotateAllLeftBtn');
  const rotateAllRightBtn = document.getElementById('rotateAllRightBtn');
  const rotateAll180Btn = document.getElementById('rotateAll180Btn');
  const resetAllRotationsBtn = document.getElementById('resetAllRotationsBtn');
  const applyRotateBtn = document.getElementById('applyRotateBtn');

  const rotateStatusBox = document.getElementById('rotateStatusBox');
  const rotateStatusText = document.getElementById('rotateStatusText');
  const rotateStatusStep = document.getElementById('rotateStatusStep');
  const rotateProgressFill = document.getElementById('rotateProgressFill');
  const rotatePagesGrid = document.getElementById('rotatePagesGrid');

  const rotateSuccessCard = document.getElementById('rotateSuccessCard');
  const rotateSuccessText = document.getElementById('rotateSuccessText');
  const downloadRotatedPdfBtn = document.getElementById('downloadRotatedPdfBtn');
  const rotateAnotherBtn = document.getElementById('rotateAnotherBtn');

  let currentArrayBuffer = null;
  let originalFileName = 'Document';
  let rotatedBlobUrl = null;
  let pageStates = []; // { index, width, height, baseOrientation, deltaDeg, thumbUrl }
  let isProcessing = false;
  let previewSession = 0;

  function setStatus(percent, text, step) {
    if (!rotateStatusBox) return;
    rotateStatusBox.style.display = 'block';
    if (rotateStatusText) rotateStatusText.textContent = text;
    if (rotateStatusStep) rotateStatusStep.textContent = step || '';
    if (rotateProgressFill) rotateProgressFill.style.width = `${Math.max(0, Math.min(100, percent))}%`;
  }

  function clearPageStates() {
    previewSession += 1;
    pageStates.forEach((p) => {
      if (p.thumbUrl) core.revokeManagedUrl(p.thumbUrl);
    });
    pageStates = [];
    if (rotatePagesGrid) rotatePagesGrid.innerHTML = '';
  }

  function resetWorkspace() {
    if (isProcessing) return;
    clearPageStates();
    currentArrayBuffer = null;
    if (rotatedBlobUrl) {
      core.revokeManagedUrl(rotatedBlobUrl);
      rotatedBlobUrl = null;
    }
    core.hideAlert(workspaceAlert);
    if (rotateStatusBox) rotateStatusBox.style.display = 'none';
    if (rotateSuccessCard) rotateSuccessCard.style.display = 'none';
    if (rotateWorkspace) rotateWorkspace.style.display = 'none';
    if (pdfDropzone) pdfDropzone.style.display = 'block';
  }

  function normalizeAngle(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function effectiveOrientation(pageState) {
    const swapped = (pageState.deltaDeg / 90) % 2 === 1;
    const isLandscape = swapped ? (pageState.height > pageState.width) : (pageState.width > pageState.height);
    if (Math.abs(pageState.width - pageState.height) < 1) return 'Square';
    return isLandscape ? 'Landscape' : 'Portrait';
  }

  function updateCardVisual(index) {
    const state = pageStates[index];
    if (!state || !rotatePagesGrid) return;
    const card = rotatePagesGrid.querySelector(`[data-page-index="${index}"]`);
    if (!card) return;

    const imgEl = card.querySelector('[data-preview-img]');
    const badgeEl = card.querySelector('[data-angle-badge]');
    const orientEl = card.querySelector('[data-orient-text]');

    if (imgEl) {
      imgEl.style.transform = `rotate(${state.deltaDeg}deg)`;
    }
    if (badgeEl) {
      badgeEl.textContent = state.deltaDeg === 0 ? '0°' : `+${state.deltaDeg}°`;
      badgeEl.style.background = state.deltaDeg === 0 ? 'var(--bg-subtle)' : 'var(--primary-light)';
      badgeEl.style.color = state.deltaDeg === 0 ? 'var(--text-muted)' : 'var(--primary)';
    }
    if (orientEl) {
      orientEl.textContent = effectiveOrientation(state);
    }
  }

  function rotateSinglePage(index, delta) {
    const state = pageStates[index];
    if (!state) return;
    state.deltaDeg = normalizeAngle(state.deltaDeg + delta);
    updateCardVisual(index);
  }

  function rotateAllPages(delta) {
    pageStates.forEach((state, idx) => {
      state.deltaDeg = normalizeAngle(state.deltaDeg + delta);
      updateCardVisual(idx);
    });
  }

  function resetAllRotations() {
    pageStates.forEach((state, idx) => {
      state.deltaDeg = 0;
      updateCardVisual(idx);
    });
  }

  async function renderPagePreviews(buffer) {
    if (!window.pdfjsLib || !rotatePagesGrid) return;
    const mySession = ++previewSession;
    rotatePagesGrid.innerHTML = '';

    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
    const pdf = await loadingTask.promise;

    for (let i = 1; i <= pdf.numPages; i++) {
      if (mySession !== previewSession) return;
      setStatus(Math.round((i / pdf.numPages) * 100), `Rendering preview ${i} of ${pdf.numPages}...`, `${i}/${pdf.numPages}`);

      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 0.55 });
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { alpha: false });
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;
      if (mySession !== previewSession) {
        canvas.width = 0;
        canvas.height = 0;
        return;
      }

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
      const thumbUrl = core.createManagedUrl(blob);
      canvas.width = 0;
      canvas.height = 0;

      const idx = i - 1;
      if (pageStates[idx]) {
        pageStates[idx].thumbUrl = thumbUrl;
      }

      const card = document.createElement('div');
      card.dataset.pageIndex = String(idx);
      card.style.cssText = 'border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 12px; background: var(--bg-card); display: flex; flex-direction: column; gap: 10px;';
      card.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; font-size: 0.82rem;">
          <strong style="color: var(--text-main);">Page ${i}</strong>
          <span data-angle-badge style="padding: 2px 8px; border-radius: 999px; font-weight: 700; font-size: 0.75rem; background: var(--bg-subtle); color: var(--text-muted);">0&deg;</span>
        </div>
        <div style="height: 200px; overflow: hidden; border-radius: 6px; border: 1px solid var(--border-color); background: #fff; display: flex; align-items: center; justify-content: center; padding: 8px;">
          <img data-preview-img src="${thumbUrl}" alt="Page ${i} preview" style="max-width: 100%; max-height: 100%; object-fit: contain; transition: transform 0.25s ease;">
        </div>
        <div style="font-size: 0.78rem; color: var(--text-muted); text-align: center;">
          Orientation: <strong data-orient-text style="color: var(--text-main);">${effectiveOrientation(pageStates[idx])}</strong>
        </div>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;">
          <button type="button" class="btn-outline-sm" data-rot="-90" title="Rotate 90° Left" style="justify-content: center; padding: 6px 4px; font-size: 0.78rem;">&larr; 90&deg;</button>
          <button type="button" class="btn-outline-sm" data-rot="90" title="Rotate 90° Right" style="justify-content: center; padding: 6px 4px; font-size: 0.78rem;">90&deg; &rarr;</button>
          <button type="button" class="btn-outline-sm" data-rot="180" title="Flip 180°" style="justify-content: center; padding: 6px 4px; font-size: 0.78rem;">180&deg;</button>
        </div>
      `;
      card.querySelectorAll('[data-rot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          rotateSinglePage(idx, parseInt(btn.dataset.rot, 10));
        });
      });
      rotatePagesGrid.appendChild(card);
    }

    if (mySession === previewSession && rotateStatusBox) {
      rotateStatusBox.style.display = 'none';
    }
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
      const pdfDoc = await pdfLib.PDFDocument.load(buffer, { ignoreEncryption: false });
      const pages = pdfDoc.getPages();
      if (!pages.length) {
        core.showAlert(workspaceAlert, `"${file.name}" has no pages to rotate.`, 'error');
        return;
      }

      clearPageStates();
      if (rotatedBlobUrl) {
        core.revokeManagedUrl(rotatedBlobUrl);
        rotatedBlobUrl = null;
      }

      currentArrayBuffer = buffer;
      originalFileName = file.name.replace(/\.pdf$/i, '');

      pageStates = pages.map((p, idx) => {
        const size = p.getSize();
        return {
          index: idx,
          width: size.width,
          height: size.height,
          deltaDeg: 0,
          thumbUrl: null
        };
      });

      if (pdfDocTitle) pdfDocTitle.textContent = file.name;
      if (pdfDocMeta) pdfDocMeta.textContent = `${pages.length} page${pages.length === 1 ? '' : 's'} • ${core.formatBytes(file.size)}`;

      if (pdfDropzone) pdfDropzone.style.display = 'none';
      if (rotateSuccessCard) rotateSuccessCard.style.display = 'none';
      if (rotateWorkspace) rotateWorkspace.style.display = 'block';

      await renderPagePreviews(buffer);
    } catch (err) {
      console.error('Rotate PDF load error:', err);
      const msg = (err && /encrypt/i.test(err.message))
        ? `"${file.name}" is password-protected and cannot be modified in browser.`
        : `Could not load "${file.name}". The file may be corrupted.`;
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

  resetWorkspaceBtn?.addEventListener('click', resetWorkspace);
  rotateAllLeftBtn?.addEventListener('click', () => rotateAllPages(-90));
  rotateAllRightBtn?.addEventListener('click', () => rotateAllPages(90));
  rotateAll180Btn?.addEventListener('click', () => rotateAllPages(180));
  resetAllRotationsBtn?.addEventListener('click', resetAllRotations);

  if (applyRotateBtn) {
    applyRotateBtn.addEventListener('click', async () => {
      if (!currentArrayBuffer || !pageStates.length || isProcessing) return;
      core.hideAlert(workspaceAlert);

      const changedCount = pageStates.filter((s) => s.deltaDeg !== 0).length;
      if (changedCount === 0) {
        core.showAlert(workspaceAlert, 'No rotation applied yet. Rotate one or more pages first before saving.', 'warning');
        return;
      }

      isProcessing = true;
      applyRotateBtn.disabled = true;
      const originalBtnHtml = applyRotateBtn.innerHTML;
      applyRotateBtn.innerHTML = '<span>Saving Rotated PDF...</span>';

      try {
        const pdfDoc = await PDFLib.PDFDocument.load(currentArrayBuffer.slice(0), { ignoreEncryption: false });
        const pages = pdfDoc.getPages();

        pageStates.forEach((state, idx) => {
          if (state.deltaDeg !== 0 && pages[idx]) {
            const existingAngle = pages[idx].getRotation().angle || 0;
            const nextAngle = normalizeAngle(existingAngle + state.deltaDeg);
            pages[idx].setRotation(PDFLib.degrees(nextAngle));
          }
        });

        const rotatedBytes = await pdfDoc.save();
        const blob = new Blob([rotatedBytes], { type: 'application/pdf' });
        if (rotatedBlobUrl) core.revokeManagedUrl(rotatedBlobUrl);
        rotatedBlobUrl = core.createManagedUrl(blob);

        if (rotateWorkspace) rotateWorkspace.style.display = 'none';
        if (rotateSuccessCard) rotateSuccessCard.style.display = 'block';
        if (rotateSuccessText) {
          rotateSuccessText.textContent = `Permanently rotated ${changedCount} page${changedCount === 1 ? '' : 's'} (${core.formatBytes(rotatedBytes.byteLength)}).`;
        }

        const outName = core.sanitizeFilename(`${originalFileName}_rotated`, 'orbitstack-rotated', '.pdf');
        core.triggerDownload(rotatedBlobUrl, outName);

        if (window.showToast) window.showToast(`Rotated ${changedCount} page${changedCount === 1 ? '' : 's'} and saved PDF!`, 'success');

        if (downloadRotatedPdfBtn) {
          downloadRotatedPdfBtn.onclick = () => core.triggerDownload(rotatedBlobUrl, outName);
        }
      } catch (err) {
        console.error('Rotation save error:', err);
        core.showAlert(workspaceAlert, 'Rotation failed: ' + (err.message || 'Unknown error'), 'error');
      } finally {
        isProcessing = false;
        applyRotateBtn.disabled = false;
        applyRotateBtn.innerHTML = originalBtnHtml;
      }
    });
  }

  rotateAnotherBtn?.addEventListener('click', resetWorkspace);
});
