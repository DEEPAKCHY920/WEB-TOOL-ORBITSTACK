/**
 * Orbitstack Tools - PowerPoint to Images Converter
 */
(function () {
  'use strict';

  const core = window.OrbitstackDocCore;
  const pptxCore = window.OrbitstackPptxCore;
  if (!core || !pptxCore) return;

  const els = {
    workspaceCard: document.getElementById('workspaceCard'),
    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('pptxFileInput'),
    chooseFileBtn: document.getElementById('chooseFileBtn'),
    changeFileBtn: document.getElementById('changeFileBtn'),
    imageFormatSelect: document.getElementById('imageFormatSelect'),
    downloadAllZipBtn: document.getElementById('downloadAllZipBtn'),
    alert: document.getElementById('workspaceAlert'),
    slidesWrap: document.getElementById('slidesWrap'),
    fileNameLabel: document.getElementById('fileNameLabel'),
    fileMetaLabel: document.getElementById('fileMetaLabel'),
    slidesPreviewGrid: document.getElementById('slidesPreviewGrid')
  };

  let currentDeck = null;
  let slideCanvases = [];

  function canvasToBlobPromise(canvas, format) {
    const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
    return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), mime, 0.94));
  }

  function renderSlideCards() {
    if (!currentDeck) return;
    const format = els.imageFormatSelect.value;
    const ext = format === 'jpeg' ? 'jpg' : 'png';
    const base = currentDeck.fileName.replace(/\.pptx?$/i, '') || 'slide';

    els.slidesPreviewGrid.innerHTML = '';

    slideCanvases.forEach((canvas, idx) => {
      const card = document.createElement('div');
      card.className = 'doc-media-card';

      const thumb = document.createElement('div');
      thumb.className = 'doc-slide-thumb';
      const img = document.createElement('img');
      img.src = canvas.toDataURL(format === 'jpeg' ? 'image/jpeg' : 'image/png', 0.9);
      img.alt = `Slide ${idx + 1}`;
      thumb.appendChild(img);

      const title = document.createElement('div');
      title.className = 'doc-file-title';
      title.style.fontSize = '0.86rem';
      title.textContent = `${base}-slide-${idx + 1}.${ext}`;

      const meta = document.createElement('div');
      meta.className = 'doc-file-meta';
      meta.textContent = `${canvas.width} × ${canvas.height} px • ${ext.toUpperCase()}`;

      const dlBtn = document.createElement('button');
      dlBtn.type = 'button';
      dlBtn.className = 'btn-outline-sm';
      dlBtn.textContent = `Download ${ext.toUpperCase()}`;
      dlBtn.addEventListener('click', async () => {
        const blob = await canvasToBlobPromise(canvas, format);
        core.triggerDownload(blob, `${base}-slide-${idx + 1}.${ext}`);
      });

      card.appendChild(thumb);
      card.appendChild(title);
      card.appendChild(meta);
      card.appendChild(dlBtn);
      els.slidesPreviewGrid.appendChild(card);
    });
  }

  async function handleFiles(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    core.hideAlert(els.alert);

    try {
      currentDeck = await pptxCore.parsePptxDeck(file);
      slideCanvases = [];

      els.fileNameLabel.textContent = currentDeck.fileName;
      els.fileMetaLabel.textContent = `${core.formatBytes(currentDeck.fileSize)} • ${currentDeck.slides.length} slide${currentDeck.slides.length === 1 ? '' : 's'}`;

      for (const slide of currentDeck.slides) {
        const canvas = await pptxCore.renderSlideToCanvas(slide, currentDeck.widthIn, currentDeck.heightIn, 144);
        slideCanvases.push(canvas);
      }

      renderSlideCards();
      els.dropzone.style.display = 'none';
      els.slidesWrap.style.display = 'block';
    } catch (err) {
      core.showAlert(els.alert, err.message || 'Unable to parse PowerPoint presentation.', 'error');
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

  els.imageFormatSelect.addEventListener('change', renderSlideCards);

  els.downloadAllZipBtn.addEventListener('click', async () => {
    if (!currentDeck || !slideCanvases.length) return;
    const format = els.imageFormatSelect.value;
    const ext = format === 'jpeg' ? 'jpg' : 'png';
    const base = currentDeck.fileName.replace(/\.pptx?$/i, '') || 'slides';

    const entries = [];
    for (let i = 0; i < slideCanvases.length; i++) {
      const blob = await canvasToBlobPromise(slideCanvases[i], format);
      const u8 = new Uint8Array(await blob.arrayBuffer());
      entries.push({ filename: `${base}-slide-${i + 1}.${ext}`, data: u8 });
    }

    const zipName = core.sanitizeFilename(`${base}-slides`, 'pptx-slides', '.zip');
    await core.downloadAsZip(entries, zipName);
  });

  core.initFaqAccordion();
})();
