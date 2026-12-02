/**
 * Orbitstack Tools - Add Watermark to PDF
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
    wmImageInput: document.getElementById('wmImageInput'),
    chooseFileBtn: document.getElementById('chooseFileBtn'),
    changeFileBtn: document.getElementById('changeFileBtn'),
    applyBtn: document.getElementById('applyWatermarkBtn'),
    alert: document.getElementById('workspaceAlert'),
    workArea: document.getElementById('workArea'),
    fileNameLabel: document.getElementById('fileNameLabel'),
    fileMetaLabel: document.getElementById('fileMetaLabel'),
    modeTextBtn: document.getElementById('modeTextBtn'),
    modeImageBtn: document.getElementById('modeImageBtn'),
    textControlsWrap: document.getElementById('textControlsWrap'),
    imageControlsWrap: document.getElementById('imageControlsWrap'),
    wmTextInput: document.getElementById('wmTextInput'),
    wmFontSize: document.getElementById('wmFontSize'),
    wmColor: document.getElementById('wmColor'),
    chooseWmImgBtn: document.getElementById('chooseWmImgBtn'),
    wmImgNameLabel: document.getElementById('wmImgNameLabel'),
    wmImageWidthPct: document.getElementById('wmImageWidthPct'),
    wmOpacity: document.getElementById('wmOpacity'),
    wmOpacityVal: document.getElementById('wmOpacityVal'),
    wmRotation: document.getElementById('wmRotation'),
    wmPosition: document.getElementById('wmPosition'),
    wmPageRange: document.getElementById('wmPageRange'),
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
  let wmMode = 'text';
  let wmImageAsset = null; // { pngBytes, imgEl, width, height, name }

  async function loadWatermarkImage(file) {
    if (!file) return;
    if (file.size === 0 || file.size > 50 * 1024 * 1024) {
      throw new Error('Watermark image must be between 1 byte and 50 MB.');
    }
    const url = core.createManagedUrl(file);
    try {
      const img = await new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => rej(new Error('Could not decode watermark image.'));
        i.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 200;
      canvas.height = img.naturalHeight || 200;
      canvas.getContext('2d').drawImage(img, 0, 0);
      const pngBlob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      wmImageAsset = {
        pngBytes: new Uint8Array(await pngBlob.arrayBuffer()),
        imgEl: img,
        width: canvas.width,
        height: canvas.height,
        name: file.name
      };
      els.wmImgNameLabel.textContent = `${file.name} (${canvas.width}×${canvas.height})`;
      await renderPreview();
    } finally {
      core.revokeManagedUrl(url);
    }
  }

  function getTargetIndices() {
    const raw = els.wmPageRange.value.trim();
    if (!raw) return new Set(Array.from({ length: totalPages }, (_, i) => i + 1));
    const parsed = core.parsePageRanges(raw, totalPages);
    return new Set(parsed.uniqueIndices.map((idx) => idx + 1));
  }

  function computeAnchors(pageW, pageH, boxW, boxH, pos) {
    const pad = 36;
    if (pos === 'top-left') return [{ cx: pad + boxW / 2, cy: pageH - pad - boxH / 2 }];
    if (pos === 'top-right') return [{ cx: pageW - pad - boxW / 2, cy: pageH - pad - boxH / 2 }];
    if (pos === 'bottom-left') return [{ cx: pad + boxW / 2, cy: pad + boxH / 2 }];
    if (pos === 'bottom-right') return [{ cx: pageW - pad - boxW / 2, cy: pad + boxH / 2 }];
    if (pos === 'tile') {
      const pts = [];
      for (const rx of [0.22, 0.52, 0.82]) {
        for (const ry of [0.22, 0.52, 0.82]) {
          pts.push({ cx: pageW * rx, cy: pageH * ry });
        }
      }
      return pts;
    }
    return [{ cx: pageW / 2, cy: pageH / 2 }];
  }

  async function renderPreview() {
    if (!pdfJsDoc) return;
    els.previewPageLabel.textContent = `Page ${previewPage} of ${totalPages}`;
    els.prevPreviewBtn.disabled = previewPage <= 1;
    els.nextPreviewBtn.disabled = previewPage >= totalPages;

    const page = await pdfJsDoc.getPage(previewPage);
    const baseVp = page.getViewport({ scale: 1 });
    const scale = Math.min(1.25, 520 / baseVp.width);
    const viewport = page.getViewport({ scale });

    const canvas = els.previewCanvas;
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;

    const targets = getTargetIndices();
    if (!targets.has(previewPage)) return;

    const opacity = (Number(els.wmOpacity.value) || 30) / 100;
    const rotDeg = Number(els.wmRotation.value) || 0;
    const rotRad = (-rotDeg * Math.PI) / 180;
    const pos = els.wmPosition.value;

    ctx.save();
    ctx.globalAlpha = opacity;

    if (wmMode === 'image' && wmImageAsset) {
      const targetW = canvas.width * ((Number(els.wmImageWidthPct.value) || 35) / 100);
      const targetH = targetW * (wmImageAsset.height / wmImageAsset.width);
      const anchors = computeAnchors(canvas.width, canvas.height, targetW, targetH, pos);
      anchors.forEach((a) => {
        const cyCanvas = canvas.height - a.cy;
        ctx.save();
        ctx.translate(a.cx, cyCanvas);
        ctx.rotate(rotRad);
        ctx.drawImage(wmImageAsset.imgEl, -targetW / 2, -targetH / 2, targetW, targetH);
        ctx.restore();
      });
    } else if (wmMode === 'text' && els.wmTextInput.value.trim()) {
      const text = els.wmTextInput.value.trim();
      const fSizePx = (Number(els.wmFontSize.value) || 44) * scale;
      ctx.font = `700 ${fSizePx}px Helvetica, Arial, sans-serif`;
      ctx.fillStyle = els.wmColor.value || '#6738E8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const wPx = ctx.measureText(text).width;
      const anchors = computeAnchors(canvas.width, canvas.height, wPx, fSizePx, pos);
      anchors.forEach((a) => {
        const cyCanvas = canvas.height - a.cy;
        ctx.save();
        ctx.translate(a.cx, cyCanvas);
        ctx.rotate(rotRad);
        ctx.fillText(text, 0, 0);
        ctx.restore();
      });
    }
    ctx.restore();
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
        : (err?.message || 'Unable to load PDF.');
      core.showAlert(els.alert, msg, 'error');
    }
  }

  async function applyWatermark() {
    if (!pdfBytes) return;
    core.hideAlert(els.alert);

    if (wmMode === 'text' && !els.wmTextInput.value.trim()) {
      core.showAlert(els.alert, 'Enter watermark text before applying.', 'warning');
      return;
    }
    if (wmMode === 'image' && !wmImageAsset) {
      core.showAlert(els.alert, 'Upload a watermark logo image first.', 'warning');
      return;
    }

    try {
      const PDFLibRef = await core.ensurePdfLib();
      const doc = await PDFLibRef.PDFDocument.load(pdfBytes);
      const font = await doc.embedFont(PDFLibRef.StandardFonts.HelveticaBold);
      const embeddedImg = wmMode === 'image' ? await doc.embedPng(wmImageAsset.pngBytes) : null;

      const opacity = Math.max(0.05, Math.min(1, (Number(els.wmOpacity.value) || 30) / 100));
      const rotDeg = Number(els.wmRotation.value) || 0;
      const rad = (rotDeg * Math.PI) / 180;
      const pos = els.wmPosition.value;
      const targets = getTargetIndices();
      const { r, g, b } = core.hexToRgbNormalized(els.wmColor.value);
      const color = PDFLibRef.rgb(r, g, b);

      doc.getPages().forEach((page, idx) => {
        if (!targets.has(idx + 1)) return;
        const { width, height } = page.getSize();

        if (wmMode === 'image' && embeddedImg) {
          const w = width * ((Number(els.wmImageWidthPct.value) || 35) / 100);
          const h = w * (wmImageAsset.height / wmImageAsset.width);
          const anchors = computeAnchors(width, height, w, h, pos);
          anchors.forEach((a) => {
            const x = a.cx - (w / 2) * Math.cos(rad) + (h / 2) * Math.sin(rad);
            const y = a.cy - (w / 2) * Math.sin(rad) - (h / 2) * Math.cos(rad);
            page.drawImage(embeddedImg, { x, y, width: w, height: h, rotate: PDFLibRef.degrees(rotDeg), opacity });
          });
        } else {
          const text = els.wmTextInput.value.trim();
          const sizePt = Math.max(10, Math.min(120, Number(els.wmFontSize.value) || 44));
          const textW = font.widthOfTextAtSize(text, sizePt);
          const textH = sizePt * 0.72;
          const anchors = computeAnchors(width, height, textW, textH, pos);
          anchors.forEach((a) => {
            const x = a.cx - (textW / 2) * Math.cos(rad) + (textH / 2) * Math.sin(rad);
            const y = a.cy - (textW / 2) * Math.sin(rad) - (textH / 2) * Math.cos(rad);
            page.drawText(text, { x, y, size: sizePt, font, color, rotate: PDFLibRef.degrees(rotDeg), opacity });
          });
        }
      });

      const outBytes = await doc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      core.triggerDownload(blob, core.wrapDownloadFilename(currentFileName, 'watermarked', '.pdf'));
    } catch (err) {
      core.showAlert(els.alert, err?.message || 'Failed to add watermark.', 'error');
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

  els.modeTextBtn.addEventListener('click', () => {
    wmMode = 'text';
    els.modeTextBtn.classList.add('active');
    els.modeImageBtn.classList.remove('active');
    els.textControlsWrap.style.display = 'grid';
    els.imageControlsWrap.style.display = 'none';
    renderPreview();
  });

  els.modeImageBtn.addEventListener('click', () => {
    wmMode = 'image';
    els.modeImageBtn.classList.add('active');
    els.modeTextBtn.classList.remove('active');
    els.textControlsWrap.style.display = 'none';
    els.imageControlsWrap.style.display = 'grid';
    renderPreview();
  });

  els.chooseWmImgBtn.addEventListener('click', () => els.wmImageInput.click());
  els.wmImageInput.addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    els.wmImageInput.value = '';
    if (!f) return;
    try { await loadWatermarkImage(f); } catch (err) { core.showAlert(els.alert, err.message, 'error'); }
  });

  ['wmTextInput', 'wmFontSize', 'wmColor', 'wmImageWidthPct', 'wmOpacity', 'wmRotation', 'wmPosition', 'wmPageRange'].forEach((id) => {
    els[id].addEventListener('input', () => {
      if (id === 'wmOpacity') els.wmOpacityVal.textContent = `${els.wmOpacity.value}%`;
      renderPreview();
    });
    els[id].addEventListener('change', renderPreview);
  });

  els.prevPreviewBtn.addEventListener('click', () => {
    if (previewPage > 1) { previewPage--; renderPreview(); }
  });
  els.nextPreviewBtn.addEventListener('click', () => {
    if (previewPage < totalPages) { previewPage++; renderPreview(); }
  });

  els.applyBtn.addEventListener('click', applyWatermark);
})();
