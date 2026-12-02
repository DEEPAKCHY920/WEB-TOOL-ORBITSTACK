/**
 * Orbitstack Tools - PDF to PNG Converter
 */
(function () {
  'use strict';

  const core = window.OrbitstackPdfCore;
  if (!core) return;
  core.initFaqAccordion();
  core.ensurePdfJsWorker();

  const els = {
    workspaceCard: document.getElementById('workspaceCard'),
    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('pdfFileInput'),
    chooseFileBtn: document.getElementById('chooseFileBtn'),
    changeFileBtn: document.getElementById('changeFileBtn'),
    alert: document.getElementById('workspaceAlert'),
    progressBox: document.getElementById('progressBox'),
    progressText: document.getElementById('progressText'),
    progressStep: document.getElementById('progressStep'),
    progressFill: document.getElementById('progressFill'),
    resultWorkspace: document.getElementById('resultWorkspace'),
    fileNameLabel: document.getElementById('fileNameLabel'),
    fileMetaLabel: document.getElementById('fileMetaLabel'),
    pngScaleSelect: document.getElementById('pngScaleSelect'),
    selectAllBtn: document.getElementById('selectAllBtn'),
    deselectAllBtn: document.getElementById('deselectAllBtn'),
    downloadZipBtn: document.getElementById('downloadZipBtn'),
    pngPagesGrid: document.getElementById('pngPagesGrid')
  };

  let currentPdfDoc = null;
  let currentFileName = 'document.pdf';
  let renderedPages = [];
  let renderSeq = 0;

  function setProgress(pct, msg, step) {
    els.progressBox.style.display = 'block';
    els.progressText.textContent = msg;
    els.progressStep.textContent = step || `${Math.round(pct)}%`;
    els.progressFill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  }

  function clearRendered() {
    renderedPages.forEach((p) => core.revokeManagedUrl(p.url));
    renderedPages = [];
    els.pngPagesGrid.innerHTML = '';
  }

  function updateZipLabel() {
    const selected = renderedPages.filter((p) => p.selected).length;
    els.downloadZipBtn.textContent = `Download Selected (${selected}) (.ZIP)`;
    els.downloadZipBtn.disabled = selected === 0;
  }

  async function renderAllPages() {
    if (!currentPdfDoc) return;
    const seq = ++renderSeq;
    clearRendered();

    const scale = Number(els.pngScaleSelect.value) || 2;
    const total = currentPdfDoc.numPages;
    const base = currentFileName.replace(/\.pdf$/i, '') || 'page';

    for (let i = 1; i <= total; i++) {
      if (seq !== renderSeq) return;
      setProgress((i / total) * 100, `Rendering page ${i} of ${total} as PNG...`, `${i} / ${total}`);
      const page = await currentPdfDoc.getPage(i);
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport }).promise;

      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      const url = core.createManagedUrl(blob);
      const item = {
        pageNum: i,
        selected: true,
        blob,
        url,
        width: canvas.width,
        height: canvas.height,
        filename: `${base}-page-${i}.png`
      };
      renderedPages.push(item);

      const card = document.createElement('div');
      card.className = 'pdf-thumb-card';

      const topRow = document.createElement('label');
      topRow.style.cssText = 'display:flex;align-items:center;gap:8px;font-weight:700;font-size:0.85rem;cursor:pointer;';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = true;
      cb.addEventListener('change', () => {
        item.selected = cb.checked;
        updateZipLabel();
      });
      const lbl = document.createElement('span');
      lbl.textContent = `Page ${i}`;
      topRow.appendChild(cb);
      topRow.appendChild(lbl);

      const preview = document.createElement('div');
      preview.className = 'pdf-thumb-preview';
      const img = document.createElement('img');
      img.src = url;
      img.alt = `Page ${i} PNG preview`;
      preview.appendChild(img);

      const meta = document.createElement('div');
      meta.className = 'pdf-file-meta';
      meta.textContent = `${item.width} × ${item.height} px • ${core.formatBytes(blob.size)}`;

      const dlBtn = document.createElement('button');
      dlBtn.type = 'button';
      dlBtn.className = 'btn-outline-sm';
      dlBtn.textContent = 'Download PNG';
      dlBtn.addEventListener('click', () => core.triggerDownload(item.blob, item.filename));

      card.appendChild(topRow);
      card.appendChild(preview);
      card.appendChild(meta);
      card.appendChild(dlBtn);
      els.pngPagesGrid.appendChild(card);
    }

    els.progressBox.style.display = 'none';
    updateZipLabel();
  }

  async function handleFiles(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    core.hideAlert(els.alert);

    try {
      if (typeof pdfjsLib === 'undefined') {
        throw new Error('PDF.js library failed to load.');
      }
      core.ensurePdfJsWorker();
      const buffer = await core.validatePdfUpload(file, 100 * 1024 * 1024);

      els.dropzone.style.display = 'none';
      els.resultWorkspace.style.display = 'block';
      setProgress(10, 'Loading PDF...', 'Init');

      currentPdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
      currentFileName = file.name;
      els.fileNameLabel.textContent = file.name;
      els.fileMetaLabel.textContent = `${core.formatBytes(file.size)} • ${currentPdfDoc.numPages} page${currentPdfDoc.numPages === 1 ? '' : 's'}`;

      await renderAllPages();
    } catch (err) {
      els.progressBox.style.display = 'none';
      els.resultWorkspace.style.display = 'none';
      els.dropzone.style.display = 'block';
      const msg = String(err?.name || '').includes('Password')
        ? 'This PDF is password-protected. Unlock it first using Orbitstack Unlock PDF.'
        : (err?.message || 'Unable to process PDF.');
      core.showAlert(els.alert, msg, 'error');
    }
  }

  core.setupUploadZone({
    dropzone: els.dropzone,
    container: els.workspaceCard,
    fileInput: els.fileInput,
    chooseBtn: els.chooseFileBtn,
    addMoreBtn: els.changeFileBtn,
    onFiles: handleFiles
  });

  els.pngScaleSelect.addEventListener('change', renderAllPages);

  els.selectAllBtn.addEventListener('click', () => {
    renderedPages.forEach((p) => { p.selected = true; });
    els.pngPagesGrid.querySelectorAll('input[type="checkbox"]').forEach((c) => { c.checked = true; });
    updateZipLabel();
  });

  els.deselectAllBtn.addEventListener('click', () => {
    renderedPages.forEach((p) => { p.selected = false; });
    els.pngPagesGrid.querySelectorAll('input[type="checkbox"]').forEach((c) => { c.checked = false; });
    updateZipLabel();
  });

  els.downloadZipBtn.addEventListener('click', async () => {
    const chosen = renderedPages.filter((p) => p.selected);
    if (!chosen.length) return;
    const entries = chosen.map((p) => ({ filename: p.filename, blob: p.blob }));
    const zipName = core.wrapDownloadFilename(currentFileName, 'png-pages', '.zip');
    await core.downloadAsZip(entries, zipName);
  });
})();
