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
    previewCroppedBtn: document.getElementById('previewCroppedBtn'),
    downloadCroppedBtn: document.getElementById('downloadCroppedBtn'),
    cropTopPct: document.getElementById('cropTopPct'),
    cropRightPct: document.getElementById('cropRightPct'),
    cropBottomPct: document.getElementById('cropBottomPct'),
    cropLeftPct: document.getElementById('cropLeftPct'),
    cropScope: document.getElementById('cropScope'),
    prevPageBtn: document.getElementById('prevPageBtn'),
    pageLabel: document.getElementById('pageLabel'),
    nextPageBtn: document.getElementById('nextPageBtn'),
    resetCropBtn: document.getElementById('resetCropBtn'),
    origSizeLabel: document.getElementById('origSizeLabel'),
    cropStage: document.getElementById('cropStage'),
    pdfBaseCanvas: document.getElementById('pdfBaseCanvas'),
    cropBoxEl: document.getElementById('cropBoxEl'),
    cropHandle: document.getElementById('cropHandle'),
    croppedSizeLabel: document.getElementById('croppedSizeLabel'),
    croppedPreviewCanvas: document.getElementById('croppedPreviewCanvas')
  };

  var state = {
    file: null,
    pdfBytes: null,
    pdfJsDoc: null,
    pageCount: 0,
    currentPage: 1,
    pageWidthPt: 612,
    pageHeightPt: 792,
    margins: { top: 8, right: 8, bottom: 8, left: 8 },
    dragState: null,
    busy: false
  };

  function clampMargins(m) {
    var top = Math.max(0, Math.min(45, Number(m.top) || 0));
    var right = Math.max(0, Math.min(45, Number(m.right) || 0));
    var bottom = Math.max(0, Math.min(45, Number(m.bottom) || 0));
    var left = Math.max(0, Math.min(45, Number(m.left) || 0));
    if (left + right > 90) right = Math.max(0, 90 - left);
    if (top + bottom > 90) bottom = Math.max(0, 90 - top);
    return { top: top, right: right, bottom: bottom, left: left };
  }

  function syncInputsFromState() {
    els.cropTopPct.value = String(Math.round(state.margins.top * 10) / 10);
    els.cropRightPct.value = String(Math.round(state.margins.right * 10) / 10);
    els.cropBottomPct.value = String(Math.round(state.margins.bottom * 10) / 10);
    els.cropLeftPct.value = String(Math.round(state.margins.left * 10) / 10);
  }

  function syncOverlayBox() {
    var w = els.pdfBaseCanvas.width;
    var h = els.pdfBaseCanvas.height;
    var leftPx = (state.margins.left / 100) * w;
    var topPx = (state.margins.top / 100) * h;
    var boxW = Math.max(16, ((100 - state.margins.left - state.margins.right) / 100) * w);
    var boxH = Math.max(16, ((100 - state.margins.top - state.margins.bottom) / 100) * h);

    els.cropBoxEl.style.left = Math.round(leftPx) + 'px';
    els.cropBoxEl.style.top = Math.round(topPx) + 'px';
    els.cropBoxEl.style.width = Math.round(boxW) + 'px';
    els.cropBoxEl.style.height = Math.round(boxH) + 'px';

    var newW = Math.round(state.pageWidthPt * (1 - (state.margins.left + state.margins.right) / 100));
    var newH = Math.round(state.pageHeightPt * (1 - (state.margins.top + state.margins.bottom) / 100));
    els.origSizeLabel.textContent = Math.round(state.pageWidthPt) + ' × ' + Math.round(state.pageHeightPt) + ' pt';
    els.croppedSizeLabel.textContent = newW + ' × ' + newH + ' pt';
  }

  function updateButtons() {
    els.prevPageBtn.disabled = state.currentPage <= 1 || state.busy;
    els.nextPageBtn.disabled = state.currentPage >= state.pageCount || state.busy;
    els.pageLabel.textContent = 'Page ' + state.currentPage + ' / ' + (state.pageCount || 1);
    els.previewCroppedBtn.disabled = !state.pdfBytes || state.busy;
    els.downloadCroppedBtn.disabled = !state.pdfBytes || state.busy;
  }

  async function buildCroppedPdfBytes() {
    var PDFLib = await core.ensurePdfLib();
    var doc = await PDFLib.PDFDocument.load(state.pdfBytes, { ignoreEncryption: true });
    var pages = doc.getPages();
    var indices = els.cropScope.value === 'current'
      ? [state.currentPage - 1]
      : pages.map(function (_, idx) { return idx; });

    indices.forEach(function (idx) {
      var page = pages[idx];
      if (!page) return;
      var sz = page.getSize();
      var pw = sz.width;
      var ph = sz.height;
      var cropX = (state.margins.left / 100) * pw;
      var cropY = (state.margins.bottom / 100) * ph;
      var cropW = Math.max(20, pw * (1 - (state.margins.left + state.margins.right) / 100));
      var cropH = Math.max(20, ph * (1 - (state.margins.top + state.margins.bottom) / 100));
      page.setCropBox(cropX, cropY, cropW, cropH);
      page.setMediaBox(cropX, cropY, cropW, cropH);
    });

    return await doc.save();
  }

  async function renderCroppedPreview() {
    if (!state.pdfBytes) return;
    try {
      var croppedBytes = await buildCroppedPdfBytes();
      var previewDoc = await window.pdfjsLib.getDocument({ data: croppedBytes }).promise;
      var page = await previewDoc.getPage(state.currentPage);
      var baseVp = page.getViewport({ scale: 1 });
      var targetW = Math.min(440, Math.max(240, (els.croppedPreviewCanvas.parentElement.clientWidth || 380) - 20));
      var vp = page.getViewport({ scale: Math.min(1.5, targetW / baseVp.width) });
      els.croppedPreviewCanvas.width = Math.round(vp.width);
      els.croppedPreviewCanvas.height = Math.round(vp.height);
      var ctx = els.croppedPreviewCanvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Could not render cropped preview.', 'error');
    }
  }

  async function renderCurrentPage() {
    if (!state.pdfJsDoc) return;
    var page = await state.pdfJsDoc.getPage(state.currentPage);
    var baseVp = page.getViewport({ scale: 1 });
    state.pageWidthPt = baseVp.width;
    state.pageHeightPt = baseVp.height;
    var targetW = Math.min(440, Math.max(240, (els.cropStage.parentElement.clientWidth || 380) - 20));
    var vp = page.getViewport({ scale: Math.min(1.4, targetW / baseVp.width) });
    els.pdfBaseCanvas.width = Math.round(vp.width);
    els.pdfBaseCanvas.height = Math.round(vp.height);
    var ctx = els.pdfBaseCanvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    syncOverlayBox();
    updateButtons();
    await renderCroppedPreview();
  }

  async function loadPdfFile(file) {
    core.hideAlert(els.workspaceAlert);
    try {
      var ab = await core.validatePdfUpload(file, 100 * 1024 * 1024);
      var pdfJsDoc = await window.pdfjsLib.getDocument({ data: new Uint8Array(ab.slice(0)) }).promise;
      state.file = file;
      state.pdfBytes = new Uint8Array(ab);
      state.pdfJsDoc = pdfJsDoc;
      state.pageCount = pdfJsDoc.numPages;
      state.currentPage = 1;
      els.fileNameLabel.textContent = file.name;
      els.fileMetaLabel.textContent = core.formatBytes(file.size) + ' • ' + state.pageCount + ' pages';
      els.dropzone.style.display = 'none';
      els.workArea.style.display = 'block';
      syncInputsFromState();
      await renderCurrentPage();
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Failed to load PDF.', 'error');
    }
  }

  function bindCropBoxDrag() {
    els.cropBoxEl.addEventListener('mousedown', function (e) {
      if (e.target === els.cropHandle) return;
      e.preventDefault();
      state.dragState = { mode: 'move', startX: e.clientX, startY: e.clientY, orig: Object.assign({}, state.margins) };
    });
    els.cropHandle.addEventListener('mousedown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      state.dragState = { mode: 'resize', startX: e.clientX, startY: e.clientY, orig: Object.assign({}, state.margins) };
    });
    window.addEventListener('mousemove', function (e) {
      if (!state.dragState) return;
      var w = Math.max(1, els.pdfBaseCanvas.width);
      var h = Math.max(1, els.pdfBaseCanvas.height);
      var dxPct = ((e.clientX - state.dragState.startX) / w) * 100;
      var dyPct = ((e.clientY - state.dragState.startY) / h) * 100;
      var orig = state.dragState.orig;

      if (state.dragState.mode === 'move') {
        var spanH = orig.left + orig.right;
        var spanV = orig.top + orig.bottom;
        var nextLeft = Math.max(0, Math.min(spanH, orig.left + dxPct));
        var nextTop = Math.max(0, Math.min(spanV, orig.top + dyPct));
        state.margins = {
          left: nextLeft,
          right: spanH - nextLeft,
          top: nextTop,
          bottom: spanV - nextTop
        };
      } else {
        state.margins = clampMargins({
          top: orig.top,
          left: orig.left,
          right: orig.right - dxPct,
          bottom: orig.bottom - dyPct
        });
      }
      syncInputsFromState();
      syncOverlayBox();
    });
    window.addEventListener('mouseup', function () {
      if (!state.dragState) return;
      state.dragState = null;
      renderCroppedPreview();
    });
  }

  async function downloadCropped() {
    if (!state.pdfBytes || state.busy) return;
    core.hideAlert(els.workspaceAlert);
    state.busy = true;
    updateButtons();
    els.downloadCroppedBtn.textContent = 'Cropping...';
    try {
      var outBytes = await buildCroppedPdfBytes();
      var blob = new Blob([outBytes], { type: 'application/pdf' });
      core.triggerDownload(blob, core.wrapDownloadFilename(state.file.name, 'cropped', '.pdf'));
      core.showAlert(els.workspaceAlert, 'Cropped PDF exported with updated page bounds.', 'success');
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Could not crop PDF.', 'error');
    } finally {
      state.busy = false;
      els.downloadCroppedBtn.textContent = 'Crop & Download PDF';
      updateButtons();
    }
  }

  function init() {
    core.initFaqAccordion();
    bindCropBoxDrag();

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

    [els.cropTopPct, els.cropRightPct, els.cropBottomPct, els.cropLeftPct].forEach(function (inp) {
      inp.addEventListener('input', function () {
        state.margins = clampMargins({
          top: els.cropTopPct.value,
          right: els.cropRightPct.value,
          bottom: els.cropBottomPct.value,
          left: els.cropLeftPct.value
        });
        syncOverlayBox();
      });
    });

    els.resetCropBtn.addEventListener('click', function () {
      state.margins = { top: 0, right: 0, bottom: 0, left: 0 };
      syncInputsFromState();
      syncOverlayBox();
      renderCroppedPreview();
    });

    els.cropScope.addEventListener('change', renderCroppedPreview);
    els.previewCroppedBtn.addEventListener('click', renderCroppedPreview);
    els.downloadCroppedBtn.addEventListener('click', downloadCropped);

    els.prevPageBtn.addEventListener('click', function () {
      if (state.currentPage > 1) {
        state.currentPage -= 1;
        renderCurrentPage();
      }
    });
    els.nextPageBtn.addEventListener('click', function () {
      if (state.currentPage < state.pageCount) {
        state.currentPage += 1;
        renderCurrentPage();
      }
    });
  }

  init();
})();
