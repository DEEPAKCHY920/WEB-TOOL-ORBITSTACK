/**
 * Orbitstack Tools - Add Page Numbers to PDF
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
    applyBtn: document.getElementById('applyNumbersBtn'),
    alert: document.getElementById('workspaceAlert'),
    workArea: document.getElementById('workArea'),
    fileNameLabel: document.getElementById('fileNameLabel'),
    fileMetaLabel: document.getElementById('fileMetaLabel'),
    posVertical: document.getElementById('posVertical'),
    posHorizontal: document.getElementById('posHorizontal'),
    numberFormat: document.getElementById('numberFormat'),
    startNumber: document.getElementById('startNumber'),
    fontSize: document.getElementById('fontSize'),
    textColor: document.getElementById('textColor'),
    excludePages: document.getElementById('excludePages'),
    prevPreviewBtn: document.getElementById('prevPreviewBtn'),
    nextPreviewBtn: document.getElementById('nextPreviewBtn'),
    previewPageLabel: document.getElementById('previewPageLabel'),
    previewCanvas: document.getElementById('previewCanvas')
  };

  let pdfBytes = null;
  let pdfJsDoc = null;
  let currentFileName = 'document.pdf';
  let previewPage = 1;
  let totalPages = 1;

  function toRomanLower(num) {
    const map = [[1000,'m'],[900,'cm'],[500,'d'],[400,'cd'],[100,'c'],[90,'xc'],[50,'l'],[40,'xl'],[10,'x'],[9,'ix'],[5,'v'],[4,'iv'],[1,'i']];
    let n = Math.max(1, num);
    let out = '';
    for (const [val, sym] of map) {
      while (n >= val) { out += sym; n -= val; }
    }
    return out;
  }

  function getExcludedSet() {
    const parsed = core.parsePageRanges(els.excludePages.value, totalPages);
    return new Set(parsed.uniqueIndices.map((idx) => idx + 1));
  }

  function formatLabel(seqNum, totalIncluded) {
    const fmt = els.numberFormat.value;
    if (fmt === 'plain') return String(seqNum);
    if (fmt === 'page_n') return `Page ${seqNum}`;
    if (fmt === 'n_slash_total') return `${seqNum} / ${totalIncluded}`;
    if (fmt === 'roman') return toRomanLower(seqNum);
    return `Page ${seqNum} of ${totalIncluded}`;
  }

  function getNumberMap() {
    const excluded = getExcludedSet();
    const startVal = Math.max(1, parseInt(els.startNumber.value, 10) || 1);
    let includedCount = 0;
    for (let p = 1; p <= totalPages; p++) {
      if (!excluded.has(p)) includedCount++;
    }
    const maxDisplayTotal = startVal + Math.max(0, includedCount - 1);
    const map = new Map();
    let seq = startVal;
    for (let p = 1; p <= totalPages; p++) {
      if (!excluded.has(p)) {
        map.set(p, formatLabel(seq, maxDisplayTotal));
        seq++;
      }
    }
    return map;
  }

  async function renderPreview() {
    if (!pdfJsDoc) return;
    els.previewPageLabel.textContent = `Page ${previewPage} of ${totalPages}`;
    els.prevPreviewBtn.disabled = previewPage <= 1;
    els.nextPreviewBtn.disabled = previewPage >= totalPages;

    const page = await pdfJsDoc.getPage(previewPage);
    const baseVp = page.getViewport({ scale: 1 });
    const targetScale = Math.min(1.3, 520 / baseVp.width);
    const viewport = page.getViewport({ scale: targetScale });

    const canvas = els.previewCanvas;
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;

    const numMap = getNumberMap();
    const label = numMap.get(previewPage);
    if (label) {
      const fSizePx = (parseFloat(els.fontSize.value) || 11) * targetScale;
      ctx.save();
      ctx.font = `600 ${fSizePx}px Helvetica, Arial, sans-serif`;
      ctx.fillStyle = els.textColor.value || '#334155';
      const marginX = 28 * targetScale;
      const marginY = 24 * targetScale;
      const y = els.posVertical.value === 'top' ? marginY + fSizePx : canvas.height - marginY;
      const hAlign = els.posHorizontal.value;
      ctx.textAlign = hAlign === 'left' ? 'left' : hAlign === 'right' ? 'right' : 'center';
      const x = hAlign === 'left' ? marginX : hAlign === 'right' ? canvas.width - marginX : canvas.width / 2;
      ctx.fillText(label, x, y);
      ctx.restore();
    }
  }

  async function handleFiles(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    core.hideAlert(els.alert);

    try {
      core.ensurePdfJsWorker();
      await core.ensurePdfLib();
      pdfBytes = await core.validatePdfUpload(file, 100 * 1024 * 1024);

      pdfJsDoc = await pdfjsLib.getDocument({ data: new Uint8Array(pdfBytes.slice(0)) }).promise;
      totalPages = pdfJsDoc.numPages;
      previewPage = 1;
      currentFileName = file.name;

      els.fileNameLabel.textContent = file.name;
      els.fileMetaLabel.textContent = `${core.formatBytes(file.size)} • ${totalPages} page${totalPages === 1 ? '' : 's'}`;
      els.dropzone.style.display = 'none';
      els.workArea.style.display = 'block';
      await renderPreview();
    } catch (err) {
      const msg = String(err?.name || '').includes('Password')
        ? 'This PDF is password-protected. Unlock it first using Unlock PDF.'
        : (err?.message || 'Unable to load PDF file.');
      core.showAlert(els.alert, msg, 'error');
    }
  }

  async function applyAndDownload() {
    if (!pdfBytes) return;
    core.hideAlert(els.alert);

    try {
      const PDFLibRef = await core.ensurePdfLib();
      const doc = await PDFLibRef.PDFDocument.load(pdfBytes);
      const font = await doc.embedFont(PDFLibRef.StandardFonts.Helvetica);
      const numMap = getNumberMap();
      const sizePt = Math.max(6, Math.min(36, parseFloat(els.fontSize.value) || 11));
      const { r, g, b } = core.hexToRgbNormalized(els.textColor.value);
      const color = PDFLibRef.rgb(r, g, b);

      const pages = doc.getPages();
      pages.forEach((page, idx) => {
        const text = numMap.get(idx + 1);
        if (!text) return;
        const { width, height } = page.getSize();
        const textWidth = font.widthOfTextAtSize(text, sizePt);
        const marginX = 28;
        const marginY = 22;

        let x = (width - textWidth) / 2;
        if (els.posHorizontal.value === 'left') x = marginX;
        else if (els.posHorizontal.value === 'right') x = Math.max(marginX, width - textWidth - marginX);

        const y = els.posVertical.value === 'top' ? Math.max(marginY, height - marginY - sizePt) : marginY;
        page.drawText(text, { x, y, size: sizePt, font, color });
      });

      const outBytes = await doc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      core.triggerDownload(blob, core.wrapDownloadFilename(currentFileName, 'numbered', '.pdf'));
    } catch (err) {
      core.showAlert(els.alert, err?.message || 'Failed to add page numbers.', 'error');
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

  ['posVertical', 'posHorizontal', 'numberFormat', 'startNumber', 'fontSize', 'textColor', 'excludePages'].forEach((id) => {
    els[id].addEventListener('input', renderPreview);
    els[id].addEventListener('change', renderPreview);
  });

  els.prevPreviewBtn.addEventListener('click', () => {
    if (previewPage > 1) { previewPage--; renderPreview(); }
  });
  els.nextPreviewBtn.addEventListener('click', () => {
    if (previewPage < totalPages) { previewPage++; renderPreview(); }
  });

  els.applyBtn.addEventListener('click', applyAndDownload);
})();
