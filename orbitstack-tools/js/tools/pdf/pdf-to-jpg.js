/**
 * Orbitstack Tools - PDF to JPG Controller
 * Powered by PDF.js, JSZip, and OrbitstackPdfCore.
 */

document.addEventListener('DOMContentLoaded', () => {
  const core = window.OrbitstackPdfCore;
  if (!core) return;

  core.initFaqAccordion();

  if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }

  const MAX_FILE_BYTES = 100 * 1024 * 1024;

  const pdfDropzone = document.getElementById('pdfDropzone');
  const pdfFileInput = document.getElementById('pdfFileInput');
  const choosePdfBtn = document.getElementById('choosePdfBtn');
  const workspaceAlert = document.getElementById('workspaceAlert');
  const pdfWorkspace = document.getElementById('pdfWorkspace');
  const pdfPagesGrid = document.getElementById('pdfPagesGrid');
  const pdfDocTitle = document.getElementById('pdfDocTitle');
  const pdfDocMeta = document.getElementById('pdfDocMeta');
  const downloadAllPagesBtn = document.getElementById('downloadAllPagesBtn');
  const convertNewPdfBtn = document.getElementById('convertNewPdfBtn');
  const qualityScaleSelect = document.getElementById('pdfRenderQuality');
  const jpgQualitySelect = document.getElementById('jpgCompressionQuality');

  const renderStatusBox = document.getElementById('renderStatusBox');
  const renderStatusText = document.getElementById('renderStatusText');
  const renderStatusStep = document.getElementById('renderStatusStep');
  const renderProgressFill = document.getElementById('renderProgressFill');

  let currentPdfDoc = null;
  let originalPdfName = 'document';
  let renderedImages = []; // { pageNum, blob, url, filename, width, height }
  let isRendering = false;
  let renderSessionId = 0;

  function setRenderProgress(percent, text, step) {
    if (!renderStatusBox) return;
    renderStatusBox.style.display = 'block';
    if (renderStatusText) renderStatusText.textContent = text;
    if (renderStatusStep) renderStatusStep.textContent = step || '';
    if (renderProgressFill) renderProgressFill.style.width = `${Math.max(0, Math.min(100, percent))}%`;
  }

  function clearRenderedImages() {
    renderedImages.forEach((img) => {
      if (img.url) core.revokeManagedUrl(img.url);
    });
    renderedImages = [];
    if (pdfPagesGrid) pdfPagesGrid.innerHTML = '';
  }

  function resetWorkspace() {
    renderSessionId += 1;
    isRendering = false;
    clearRenderedImages();
    currentPdfDoc = null;
    core.hideAlert(workspaceAlert);
    if (renderStatusBox) renderStatusBox.style.display = 'none';
    if (pdfWorkspace) pdfWorkspace.style.display = 'none';
    if (pdfDropzone) pdfDropzone.style.display = 'block';
  }

  async function handlePdfFiles(files) {
    if (!files || !files.length) return;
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

    if (!window.pdfjsLib) {
      core.showAlert(workspaceAlert, 'PDF.js library failed to load. Refresh the page and try again.', 'error');
      return;
    }

    try {
      const arrayBuffer = await file.arrayBuffer();
      if (!core.hasPdfHeader(arrayBuffer)) {
        core.showAlert(workspaceAlert, `"${file.name}" does not have a valid PDF signature.`, 'error');
        return;
      }

      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
      currentPdfDoc = await loadingTask.promise;
      originalPdfName = file.name.replace(/\.pdf$/i, '');

      if (pdfDocTitle) pdfDocTitle.textContent = file.name;
      if (pdfDropzone) pdfDropzone.style.display = 'none';
      if (pdfWorkspace) pdfWorkspace.style.display = 'block';

      await renderAllPages();
    } catch (err) {
      console.error('PDF load error:', err);
      const msg = (err && /password/i.test(err.name + ' ' + err.message))
        ? `"${file.name}" is password-protected. Please unlock it first.`
        : `Failed to read "${file.name}". It may be corrupted.`;
      core.showAlert(workspaceAlert, msg, 'error');
    }
  }

  core.setupUploadZone({
    dropzone: pdfDropzone,
    fileInput: pdfFileInput,
    chooseBtn: choosePdfBtn,
    isBusy: () => false,
    onFiles: handlePdfFiles
  });

  async function renderAllPages() {
    if (!currentPdfDoc || !pdfPagesGrid) return;

    const mySession = ++renderSessionId;
    isRendering = true;
    clearRenderedImages();
    core.hideAlert(workspaceAlert);

    if (downloadAllPagesBtn) downloadAllPagesBtn.disabled = true;

    const scale = parseFloat(qualityScaleSelect?.value || '1.5');
    const jpgQuality = parseFloat(jpgQualitySelect?.value || '0.88');
    const total = currentPdfDoc.numPages;

    if (pdfDocMeta) pdfDocMeta.textContent = `Rendering ${total} page${total === 1 ? '' : 's'}...`;

    try {
      for (let i = 1; i <= total; i++) {
        if (mySession !== renderSessionId) return;

        setRenderProgress(Math.round((i / total) * 100), `Rendering page ${i} of ${total}...`, `${i}/${total}`);
        const page = await currentPdfDoc.getPage(i);
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { alpha: false });
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvasContext: ctx, viewport }).promise;
        if (mySession !== renderSessionId) {
          canvas.width = 0;
          canvas.height = 0;
          return;
        }

        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', jpgQuality));
        const url = core.createManagedUrl(blob);
        const safeName = core.sanitizeFilename(`${originalPdfName}_page_${i}`, `page_${i}`, '.jpg');

        const pageInfo = {
          pageNum: i,
          blob,
          url,
          filename: safeName,
          width: canvas.width,
          height: canvas.height
        };
        renderedImages.push(pageInfo);

        canvas.width = 0;
        canvas.height = 0;

        const card = document.createElement('div');
        card.className = 'preview-card';
        card.style.cssText = 'border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 12px; background: var(--bg-card); text-align: center; display: flex; flex-direction: column; gap: 10px;';
        card.innerHTML = `
          <div style="aspect-ratio: 3/4; overflow: hidden; border-radius: 6px; border: 1px solid var(--border-color); background: #fff; display: flex; align-items: center; justify-content: center;">
            <img src="${url}" alt="Page ${i}" style="max-width: 100%; max-height: 100%; object-fit: contain;">
          </div>
          <div style="font-size: 0.85rem; font-weight: 600; color: var(--text-main);">Page ${i}</div>
          <div style="font-size: 0.78rem; color: var(--text-muted);">${pageInfo.width}&times;${pageInfo.height}px &bull; ${core.formatBytes(blob.size)}</div>
          <button type="button" class="btn-outline-sm" data-download-page style="width: 100%; justify-content: center;">Download JPG</button>
        `;
        card.querySelector('[data-download-page]').addEventListener('click', () => {
          core.triggerDownload(url, safeName);
        });
        pdfPagesGrid.appendChild(card);
      }

      if (mySession === renderSessionId) {
        if (pdfDocMeta) {
          pdfDocMeta.textContent = `${total} page${total === 1 ? '' : 's'} rendered (${scale}x DPI, ${Math.round(jpgQuality * 100)}% JPG)`;
        }
        if (renderStatusBox) renderStatusBox.style.display = 'none';
        if (downloadAllPagesBtn) downloadAllPagesBtn.disabled = renderedImages.length === 0;
        if (window.showToast) window.showToast(`Rendered ${total} JPG image${total === 1 ? '' : 's'}!`, 'success');
      }
    } catch (err) {
      console.error('Render error:', err);
      if (renderStatusBox) renderStatusBox.style.display = 'none';
      core.showAlert(workspaceAlert, 'Error rendering PDF pages: ' + (err.message || 'Unknown error'), 'error');
    } finally {
      if (mySession === renderSessionId) isRendering = false;
    }
  }

  qualityScaleSelect?.addEventListener('change', () => {
    if (currentPdfDoc) renderAllPages();
  });

  jpgQualitySelect?.addEventListener('change', () => {
    if (currentPdfDoc) renderAllPages();
  });

  downloadAllPagesBtn?.addEventListener('click', async () => {
    if (!renderedImages.length || isRendering) return;
    downloadAllPagesBtn.disabled = true;
    const origText = downloadAllPagesBtn.textContent;
    downloadAllPagesBtn.textContent = 'Creating ZIP...';

    try {
      await core.downloadAsZip(
        renderedImages.map((img) => ({ filename: img.filename, blob: img.blob })),
        `${originalPdfName}_jpg_pages.zip`
      );
      if (window.showToast) window.showToast('Downloading ZIP archive of JPG pages.', 'success');
    } catch (err) {
      console.error('ZIP error:', err);
      core.showAlert(workspaceAlert, err.message || 'Failed to generate ZIP file.', 'error');
    } finally {
      downloadAllPagesBtn.disabled = false;
      downloadAllPagesBtn.textContent = origText;
    }
  });

  convertNewPdfBtn?.addEventListener('click', resetWorkspace);
});
