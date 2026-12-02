/**
 * Orbitstack Tools - PowerPoint to PDF Converter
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
    exportPdfBtn: document.getElementById('exportPdfBtn'),
    alert: document.getElementById('workspaceAlert'),
    slidesWrap: document.getElementById('slidesWrap'),
    fileNameLabel: document.getElementById('fileNameLabel'),
    fileMetaLabel: document.getElementById('fileMetaLabel'),
    slidesPreviewGrid: document.getElementById('slidesPreviewGrid')
  };

  let currentDeck = null;
  let slideCanvases = [];

  async function handleFiles(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    core.hideAlert(els.alert);

    try {
      currentDeck = await pptxCore.parsePptxDeck(file);
      slideCanvases = [];
      els.slidesPreviewGrid.innerHTML = '';

      els.fileNameLabel.textContent = currentDeck.fileName;
      els.fileMetaLabel.textContent = `${core.formatBytes(currentDeck.fileSize)} • ${currentDeck.slides.length} slide${currentDeck.slides.length === 1 ? '' : 's'} (${currentDeck.widthIn.toFixed(1)}" × ${currentDeck.heightIn.toFixed(1)}")`;

      for (const slide of currentDeck.slides) {
        const canvas = await pptxCore.renderSlideToCanvas(slide, currentDeck.widthIn, currentDeck.heightIn, 130);
        slideCanvases.push(canvas);

        const card = document.createElement('div');
        card.className = 'doc-media-card';

        const thumb = document.createElement('div');
        thumb.className = 'doc-slide-thumb';
        const img = document.createElement('img');
        img.src = canvas.toDataURL('image/png');
        img.alt = `Slide ${slide.index}`;
        thumb.appendChild(img);

        const title = document.createElement('div');
        title.className = 'doc-file-title';
        title.style.fontSize = '0.86rem';
        title.textContent = `Slide ${slide.index}`;

        card.appendChild(thumb);
        card.appendChild(title);
        els.slidesPreviewGrid.appendChild(card);
      }

      els.dropzone.style.display = 'none';
      els.slidesWrap.style.display = 'block';
    } catch (err) {
      core.showAlert(els.alert, err.message || 'Unable to parse PowerPoint presentation.', 'error');
    }
  }

  function exportPdf() {
    core.hideAlert(els.alert);
    if (!currentDeck || !slideCanvases.length) return;
    if (!window.jspdf || typeof window.jspdf.jsPDF !== 'function') {
      core.showAlert(els.alert, 'jsPDF library failed to load.', 'error');
      return;
    }

    const { jsPDF } = window.jspdf;
    const widthMm = currentDeck.widthIn * 25.4;
    const heightMm = currentDeck.heightIn * 25.4;
    const orientation = widthMm >= heightMm ? 'landscape' : 'portrait';

    const pdf = new jsPDF({
      orientation,
      unit: 'mm',
      format: [widthMm, heightMm]
    });

    slideCanvases.forEach((canvas, idx) => {
      if (idx > 0) pdf.addPage([widthMm, heightMm], orientation);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
      pdf.addImage(dataUrl, 'JPEG', 0, 0, widthMm, heightMm);
    });

    const outName = core.sanitizeFilename(currentDeck.fileName.replace(/\.pptx?$/i, ''), 'presentation', '.pdf');
    pdf.save(outName);
  }

  core.setupUploadZone({
    dropzone: els.dropzone,
    container: els.workspaceCard,
    fileInput: els.fileInput,
    chooseBtn: els.chooseFileBtn,
    addMoreBtn: els.changeFileBtn,
    onFiles: handleFiles
  });

  els.exportPdfBtn.addEventListener('click', exportPdf);
  core.initFaqAccordion();
})();
