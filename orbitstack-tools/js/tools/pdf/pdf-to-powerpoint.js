(function () {
  'use strict';

  var core = window.OrbitstackPdfCore;
  if (!core) return;

  core.ensurePdfJsWorker();

  var els = {
    workspaceCard: document.getElementById('workspaceCard'),
    pdfFileInput: document.getElementById('pdfFileInput'),
    workspaceAlert: document.getElementById('workspaceAlert'),
    dropzone: document.getElementById('dropzone'),
    chooseFileBtn: document.getElementById('chooseFileBtn'),
    workArea: document.getElementById('workArea'),
    fileNameLabel: document.getElementById('fileNameLabel'),
    fileMetaLabel: document.getElementById('fileMetaLabel'),
    changeFileBtn: document.getElementById('changeFileBtn'),
    exportPptxBtn: document.getElementById('exportPptxBtn'),
    slideModeSelect: document.getElementById('slideModeSelect'),
    aspectSelect: document.getElementById('aspectSelect'),
    renderScaleWrap: document.getElementById('renderScaleWrap'),
    renderScaleSelect: document.getElementById('renderScaleSelect'),
    pageRangeInput: document.getElementById('pageRangeInput'),
    slideDeckMeta: document.getElementById('slideDeckMeta'),
    slidePreviewGrid: document.getElementById('slidePreviewGrid')
  };

  var state = {
    file: null,
    pdfJsDoc: null,
    pageCount: 0,
    firstPageSizePt: { width: 960, height: 540 },
    thumbCards: [],
    busy: false
  };

  function getSelectedIndices() {
    var raw = (els.pageRangeInput.value || '').trim();
    if (!raw) {
      var all = [];
      for (var i = 0; i < state.pageCount; i += 1) all.push(i);
      return all;
    }
    return core.parsePageRanges(raw, state.pageCount).uniqueIndices;
  }

  function updateThumbVisibility() {
    var selected;
    try {
      selected = new Set(getSelectedIndices());
    } catch (err) {
      return;
    }
    var visibleCount = 0;
    state.thumbCards.forEach(function (card, idx) {
      var show = selected.has(idx);
      card.style.display = show ? 'block' : 'none';
      if (show) visibleCount += 1;
    });
    els.slideDeckMeta.textContent = visibleCount + ' of ' + state.pageCount + ' slide(s) queued';
  }

  async function renderThumbnails() {
    els.slidePreviewGrid.innerHTML = '';
    state.thumbCards = [];
    for (var p = 1; p <= state.pageCount; p += 1) {
      var page = await state.pdfJsDoc.getPage(p);
      var baseVp = page.getViewport({ scale: 1 });
      if (p === 1) {
        state.firstPageSizePt = { width: baseVp.width, height: baseVp.height };
      }
      var thumbVp = page.getViewport({ scale: Math.min(0.45, 220 / baseVp.width) });
      var canvas = document.createElement('canvas');
      canvas.width = Math.round(thumbVp.width);
      canvas.height = Math.round(thumbVp.height);
      await page.render({ canvasContext: canvas.getContext('2d'), viewport: thumbVp }).promise;

      var card = document.createElement('div');
      card.className = 'pdf-thumb-card';
      card.innerHTML = '<div class="pdf-thumb-meta"><strong>Slide ' + p + '</strong><span>' +
        Math.round(baseVp.width) + ' &times; ' + Math.round(baseVp.height) + ' pt</span></div>';
      card.insertBefore(canvas, card.firstChild);
      els.slidePreviewGrid.appendChild(card);
      state.thumbCards.push(card);
    }
    updateThumbVisibility();
  }

  async function loadPdfFile(file) {
    core.hideAlert(els.workspaceAlert);
    try {
      var ab = await core.validatePdfUpload(file, 100 * 1024 * 1024);
      var pdfJsDoc = await window.pdfjsLib.getDocument({ data: new Uint8Array(ab) }).promise;
      state.file = file;
      state.pdfJsDoc = pdfJsDoc;
      state.pageCount = pdfJsDoc.numPages;

      els.fileNameLabel.textContent = file.name;
      els.fileMetaLabel.textContent = core.formatBytes(file.size) + ' • ' + state.pageCount + ' pages';
      els.dropzone.style.display = 'none';
      els.workArea.style.display = 'block';

      await renderThumbnails();
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Could not load PDF.', 'error');
    }
  }

  function extractTextBoxesForSlide(tc, pageW, pageH, slideW, slideH) {
    var rows = [];
    tc.items.forEach(function (it) {
      var str = (it.str || '').trim();
      if (!str) return;
      var pdfX = it.transform[4];
      var pdfY = it.transform[5];
      var hPt = Math.max(8, Math.abs(it.height || it.transform[0] || 14));
      var row = rows.find(function (r) { return Math.abs(r.pdfY - pdfY) <= 5; });
      if (!row) {
        row = { pdfY: pdfY, minX: pdfX, maxH: hPt, items: [] };
        rows.push(row);
      }
      if (pdfX < row.minX) row.minX = pdfX;
      if (hPt > row.maxH) row.maxH = hPt;
      row.items.push({ x: pdfX, str: str });
    });

    rows.sort(function (a, b) { return b.pdfY - a.pdfY; });
    return rows.map(function (r) {
      r.items.sort(function (a, b) { return a.x - b.x; });
      var text = r.items.map(function (it) { return it.str; }).join(' ').replace(/\s+/g, ' ').trim();
      var xIn = Math.max(0.2, Math.min(slideW - 1.2, (r.minX / pageW) * slideW));
      var topFromBottom = 1 - (r.pdfY / pageH);
      var yIn = Math.max(0.15, Math.min(slideH - 0.5, topFromBottom * slideH - 0.18));
      var fontSize = Math.max(10, Math.min(42, Math.round(r.maxH * (slideW * 72 / pageW) * 0.85)));
      return {
        text: text,
        x: xIn,
        y: yIn,
        w: Math.max(1.2, slideW - xIn - 0.25),
        h: Math.max(0.35, (fontSize / 72) * 1.45),
        fontSize: fontSize,
        bold: fontSize >= 18
      };
    }).filter(function (b) { return b.text.length > 0; });
  }

  async function exportPptx() {
    if (!state.pdfJsDoc || state.busy) return;
    if (!window.PptxGenJS) {
      core.showAlert(els.workspaceAlert, 'PptxGenJS library failed to load. Please refresh.', 'error');
      return;
    }

    var indices;
    try {
      indices = getSelectedIndices();
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Invalid page range.', 'error');
      return;
    }

    core.hideAlert(els.workspaceAlert);
    state.busy = true;
    els.exportPptxBtn.disabled = true;
    els.exportPptxBtn.textContent = 'Building PPTX...';

    try {
      var pres = new window.PptxGenJS();
      var slideW = 13.333;
      var slideH = 7.5;

      if (els.aspectSelect.value === '4x3') {
        pres.layout = 'LAYOUT_4x3';
        slideW = 10;
        slideH = 7.5;
      } else if (els.aspectSelect.value === '16x9') {
        pres.layout = 'LAYOUT_WIDE';
        slideW = 13.333;
        slideH = 7.5;
      } else {
        var pwIn = state.firstPageSizePt.width / 72;
        var phIn = state.firstPageSizePt.height / 72;
        var ratio = phIn / Math.max(0.1, pwIn);
        slideW = Math.max(6, Math.min(16, pwIn));
        slideH = Math.max(4, Math.min(16, slideW * ratio));
        pres.defineLayout({ name: 'PDF_CUSTOM', width: slideW, height: slideH });
        pres.layout = 'PDF_CUSTOM';
      }

      var mode = els.slideModeSelect.value;
      var renderScale = Math.max(1, Math.min(2.5, Number(els.renderScaleSelect.value) || 2.0));

      for (var i = 0; i < indices.length; i += 1) {
        var pageNum = indices[i] + 1;
        var page = await state.pdfJsDoc.getPage(pageNum);
        var baseVp = page.getViewport({ scale: 1 });
        var slide = pres.addSlide();

        if (mode === 'text') {
          var tc = await page.getTextContent();
          var boxes = extractTextBoxesForSlide(tc, baseVp.width, baseVp.height, slideW, slideH);
          if (!boxes.length) {
            slide.addText('[No selectable digital text on PDF page ' + pageNum + ']', {
              x: 0.6, y: 0.6, w: slideW - 1.2, h: 0.6, fontSize: 14, color: '64748B'
            });
          } else {
            boxes.forEach(function (box) {
              slide.addText(box.text, {
                x: box.x,
                y: box.y,
                w: box.w,
                h: box.h,
                fontSize: box.fontSize,
                bold: box.bold,
                color: '1E293B',
                valign: 'top'
              });
            });
          }
        } else {
          var vp = page.getViewport({ scale: renderScale });
          var canvas = document.createElement('canvas');
          canvas.width = Math.round(vp.width);
          canvas.height = Math.round(vp.height);
          await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
          var pngDataUrl = canvas.toDataURL('image/png');
          slide.addImage({
            data: pngDataUrl,
            x: 0,
            y: 0,
            w: slideW,
            h: slideH
          });
        }
      }

      var blob = await pres.write({ outputType: 'blob' });
      core.triggerDownload(blob, core.wrapDownloadFilename(state.file.name, 'slides', '.pptx'));
      core.showAlert(
        els.workspaceAlert,
        'PowerPoint deck (.pptx) generated with ' + indices.length + ' slide(s) in ' +
          (mode === 'text' ? 'Editable Text' : 'High-Fidelity Visual') + ' mode.',
        'success'
      );
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Failed to export PPTX deck.', 'error');
    } finally {
      state.busy = false;
      els.exportPptxBtn.textContent = 'Download PPTX';
      els.exportPptxBtn.disabled = false;
    }
  }

  function init() {
    core.initFaqAccordion();

    core.setupUploadZone({
      dropzone: els.dropzone,
      container: els.workspaceCard,
      fileInput: els.pdfFileInput,
      chooseBtn: els.chooseFileBtn,
      isBusy: function () { return state.busy; },
      onFiles: function (files) {
        if (files && files[0]) loadPdfFile(files[0]);
      }
    });

    els.changeFileBtn.addEventListener('click', function () {
      els.pdfFileInput.value = '';
      els.pdfFileInput.click();
    });

    els.slideModeSelect.addEventListener('change', function () {
      els.renderScaleWrap.style.opacity = els.slideModeSelect.value === 'image' ? '1' : '0.45';
    });

    els.pageRangeInput.addEventListener('input', updateThumbVisibility);
    els.exportPptxBtn.addEventListener('click', exportPptx);
  }

  init();
})();
