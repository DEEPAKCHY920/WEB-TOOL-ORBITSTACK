(function () {
  'use strict';

  var core = window.OrbitstackPdfCore;
  if (!core) return;

  core.ensurePdfJsWorker();

  var els = {
    workspaceCard: document.getElementById('workspaceCard'),
    pdfFileInput: document.getElementById('pdfFileInput'),
    sigUploadInput: document.getElementById('sigUploadInput'),
    workspaceAlert: document.getElementById('workspaceAlert'),
    dropzone: document.getElementById('dropzone'),
    chooseFileBtn: document.getElementById('chooseFileBtn'),
    workArea: document.getElementById('workArea'),
    fileNameLabel: document.getElementById('fileNameLabel'),
    fileMetaLabel: document.getElementById('fileMetaLabel'),
    changeFileBtn: document.getElementById('changeFileBtn'),
    saveSignedBtn: document.getElementById('saveSignedBtn'),
    sigTabs: document.getElementById('sigTabs'),
    tabDraw: document.getElementById('tabDraw'),
    tabType: document.getElementById('tabType'),
    tabUpload: document.getElementById('tabUpload'),
    sigPadCanvas: document.getElementById('sigPadCanvas'),
    sigInkColor: document.getElementById('sigInkColor'),
    clearSigPadBtn: document.getElementById('clearSigPadBtn'),
    sigTypeInput: document.getElementById('sigTypeInput'),
    sigTypeStyle: document.getElementById('sigTypeStyle'),
    sigTypeColor: document.getElementById('sigTypeColor'),
    uploadSigImgBtn: document.getElementById('uploadSigImgBtn'),
    sigImgName: document.getElementById('sigImgName'),
    applyScope: document.getElementById('applyScope'),
    customScopeWrap: document.getElementById('customScopeWrap'),
    customScopeInput: document.getElementById('customScopeInput'),
    placeSignatureBtn: document.getElementById('placeSignatureBtn'),
    prevPageBtn: document.getElementById('prevPageBtn'),
    pageLabel: document.getElementById('pageLabel'),
    nextPageBtn: document.getElementById('nextPageBtn'),
    sigStage: document.getElementById('sigStage'),
    pdfBaseCanvas: document.getElementById('pdfBaseCanvas'),
    sigPlacedBox: document.getElementById('sigPlacedBox'),
    sigPlacedPreview: document.getElementById('sigPlacedPreview'),
    sigResizeHandle: document.getElementById('sigResizeHandle')
  };

  var state = {
    file: null,
    pdfBytes: null,
    pdfJsDoc: null,
    pageCount: 0,
    currentPage: 1,
    activeTab: 'draw',
    padHasInk: false,
    drawingPad: false,
    uploadedSigDataUrl: null,
    placedSigDataUrl: null,
    placed: { x: 0.62, y: 0.78, w: 0.28, h: 0.1 },
    dragState: null,
    busy: false
  };

  function setupPadCanvas() {
    var ctx = els.sigPadCanvas.getContext('2d');
    ctx.clearRect(0, 0, els.sigPadCanvas.width, els.sigPadCanvas.height);
    state.padHasInk = false;
  }

  function getPadPos(e) {
    var rect = els.sigPadCanvas.getBoundingClientRect();
    var cx = e.touches ? e.touches[0].clientX : e.clientX;
    var cy = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((cx - rect.left) / rect.width) * els.sigPadCanvas.width,
      y: ((cy - rect.top) / rect.height) * els.sigPadCanvas.height
    };
  }

  function bindDrawPad() {
    var ctx = els.sigPadCanvas.getContext('2d');
    function start(e) {
      e.preventDefault();
      state.drawingPad = true;
      var p = getPadPos(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.strokeStyle = els.sigInkColor.value || '#0f172a';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      state.padHasInk = true;
    }
    function move(e) {
      if (!state.drawingPad) return;
      e.preventDefault();
      var p = getPadPos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    function end() {
      state.drawingPad = false;
    }
    els.sigPadCanvas.addEventListener('mousedown', start);
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    els.sigPadCanvas.addEventListener('touchstart', start, { passive: false });
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', end);
  }

  function renderTypedSignaturePng() {
    var text = (els.sigTypeInput.value || '').trim();
    if (!text) return null;
    var c = document.createElement('canvas');
    c.width = 720;
    c.height = 220;
    var ctx = c.getContext('2d');
    var style = els.sigTypeStyle.value || 'italic';
    var fontSpec = style === 'bold'
      ? '700 84px Georgia, "Times New Roman", serif'
      : style === 'clean'
        ? '600 76px "Plus Jakarta Sans", Arial, sans-serif'
        : 'italic 700 88px Georgia, "Brush Script MT", cursive, serif';
    ctx.font = fontSpec;
    var metrics = ctx.measureText(text);
    if (metrics.width > 660) {
      var scale = 660 / metrics.width;
      ctx.scale(scale, scale);
    }
    ctx.fillStyle = els.sigTypeColor.value || '#0f172a';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 24, 110);
    return c.toDataURL('image/png');
  }

  function getActiveSignatureDataUrl() {
    if (state.activeTab === 'draw') {
      if (!state.padHasInk) {
        core.showAlert(els.workspaceAlert, 'Please draw your signature on the pad before placing it.', 'error');
        return null;
      }
      return els.sigPadCanvas.toDataURL('image/png');
    }
    if (state.activeTab === 'type') {
      var typedUrl = renderTypedSignaturePng();
      if (!typedUrl) {
        core.showAlert(els.workspaceAlert, 'Please enter your name or initials for the typed signature.', 'error');
        return null;
      }
      return typedUrl;
    }
    if (!state.uploadedSigDataUrl) {
      core.showAlert(els.workspaceAlert, 'Please upload a signature image (PNG, JPG, or WEBP).', 'error');
      return null;
    }
    return state.uploadedSigDataUrl;
  }

  function positionPlacedBox() {
    if (!state.placedSigDataUrl) {
      els.sigPlacedBox.style.display = 'none';
      return;
    }
    var w = els.pdfBaseCanvas.width;
    var h = els.pdfBaseCanvas.height;
    els.sigPlacedBox.style.display = 'block';
    els.sigPlacedBox.style.left = Math.round(state.placed.x * w) + 'px';
    els.sigPlacedBox.style.top = Math.round(state.placed.y * h) + 'px';
    els.sigPlacedBox.style.width = Math.round(state.placed.w * w) + 'px';
    els.sigPlacedBox.style.height = Math.round(state.placed.h * h) + 'px';
  }

  function placeSignatureOnStage() {
    core.hideAlert(els.workspaceAlert);
    var url = getActiveSignatureDataUrl();
    if (!url) return;
    state.placedSigDataUrl = url;
    els.sigPlacedPreview.src = url;
    els.sigPlacedBox.classList.add('is-active');
    positionPlacedBox();
    updateButtons();
  }

  function updateButtons() {
    els.prevPageBtn.disabled = state.currentPage <= 1 || state.busy;
    els.nextPageBtn.disabled = state.currentPage >= state.pageCount || state.busy;
    els.pageLabel.textContent = 'Page ' + state.currentPage + ' / ' + (state.pageCount || 1);
    els.saveSignedBtn.disabled = !state.pdfBytes || !state.placedSigDataUrl || state.busy;
  }

  async function renderCurrentPage() {
    if (!state.pdfJsDoc) return;
    var page = await state.pdfJsDoc.getPage(state.currentPage);
    var baseVp = page.getViewport({ scale: 1 });
    var availW = Math.min(720, Math.max(300, (els.sigStage.parentElement.clientWidth || 700) - 24));
    var scale = Math.min(1.5, availW / baseVp.width);
    var vp = page.getViewport({ scale: scale });
    els.pdfBaseCanvas.width = Math.round(vp.width);
    els.pdfBaseCanvas.height = Math.round(vp.height);
    var ctx = els.pdfBaseCanvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    positionPlacedBox();
    updateButtons();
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
      await renderCurrentPage();
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Could not load PDF.', 'error');
    }
  }

  function handleSigUploadFile(file) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
      core.showAlert(els.workspaceAlert, 'Signature image must be PNG, JPG, or WEBP.', 'error');
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas');
        var maxW = 720;
        var ratio = Math.min(1, maxW / img.width);
        c.width = Math.max(1, Math.round(img.width * ratio));
        c.height = Math.max(1, Math.round(img.height * ratio));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        state.uploadedSigDataUrl = c.toDataURL('image/png');
        els.sigImgName.textContent = file.name;
        core.hideAlert(els.workspaceAlert);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function dataUrlToUint8Array(dataUrl) {
    var base64 = dataUrl.split(',')[1];
    var bin = atob(base64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function saveSignedPdf() {
    if (!state.pdfBytes || !state.placedSigDataUrl || state.busy) return;
    core.hideAlert(els.workspaceAlert);

    var targetIndices = [];
    try {
      if (els.applyScope.value === 'current') {
        targetIndices = [state.currentPage - 1];
      } else if (els.applyScope.value === 'all') {
        for (var i = 0; i < state.pageCount; i += 1) targetIndices.push(i);
      } else {
        var parsed = core.parsePageRanges(els.customScopeInput.value, state.pageCount);
        targetIndices = parsed.uniqueIndices;
      }
    } catch (rangeErr) {
      core.showAlert(els.workspaceAlert, rangeErr.message || 'Invalid page selection.', 'error');
      return;
    }

    state.busy = true;
    updateButtons();
    els.saveSignedBtn.textContent = 'Applying...';

    try {
      var PDFLib = await core.ensurePdfLib();
      var doc = await PDFLib.PDFDocument.load(state.pdfBytes, { ignoreEncryption: true });
      var sigPngBytes = dataUrlToUint8Array(state.placedSigDataUrl);
      var embeddedSig = await doc.embedPng(sigPngBytes);
      var pages = doc.getPages();

      targetIndices.forEach(function (idx) {
        var page = pages[idx];
        if (!page) return;
        var sz = page.getSize();
        var drawW = state.placed.w * sz.width;
        var drawH = state.placed.h * sz.height;
        var drawX = state.placed.x * sz.width;
        var drawY = sz.height - (state.placed.y * sz.height) - drawH;
        page.drawImage(embeddedSig, {
          x: drawX,
          y: drawY,
          width: drawW,
          height: drawH
        });
      });

      var outBytes = await doc.save();
      var blob = new Blob([outBytes], { type: 'application/pdf' });
      core.triggerDownload(blob, core.wrapDownloadFilename(state.file.name, 'signed', '.pdf'));
      core.showAlert(els.workspaceAlert, 'Signed PDF saved across ' + targetIndices.length + ' page(s).', 'success');
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Failed to apply signature.', 'error');
    } finally {
      state.busy = false;
      els.saveSignedBtn.textContent = 'Apply & Download PDF';
      updateButtons();
    }
  }

  function bindPlacedBoxDrag() {
    function getClient(e) {
      return {
        x: e.touches ? e.touches[0].clientX : e.clientX,
        y: e.touches ? e.touches[0].clientY : e.clientY
      };
    }
    els.sigPlacedBox.addEventListener('mousedown', function (e) {
      if (e.target === els.sigResizeHandle) return;
      e.preventDefault();
      var c = getClient(e);
      state.dragState = { mode: 'move', startX: c.x, startY: c.y, orig: Object.assign({}, state.placed) };
    });
    els.sigResizeHandle.addEventListener('mousedown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var c = getClient(e);
      state.dragState = { mode: 'resize', startX: c.x, startY: c.y, orig: Object.assign({}, state.placed) };
    });
    window.addEventListener('mousemove', function (e) {
      if (!state.dragState) return;
      var c = getClient(e);
      var w = Math.max(1, els.pdfBaseCanvas.width);
      var h = Math.max(1, els.pdfBaseCanvas.height);
      var dx = (c.x - state.dragState.startX) / w;
      var dy = (c.y - state.dragState.startY) / h;
      if (state.dragState.mode === 'move') {
        state.placed.x = Math.max(0, Math.min(1 - state.placed.w, state.dragState.orig.x + dx));
        state.placed.y = Math.max(0, Math.min(1 - state.placed.h, state.dragState.orig.y + dy));
      } else {
        state.placed.w = Math.max(0.08, Math.min(1 - state.placed.x, state.dragState.orig.w + dx));
        state.placed.h = Math.max(0.04, Math.min(1 - state.placed.y, state.dragState.orig.h + dy));
      }
      positionPlacedBox();
    });
    window.addEventListener('mouseup', function () {
      state.dragState = null;
    });
  }

  function init() {
    core.initFaqAccordion();
    setupPadCanvas();
    bindDrawPad();
    bindPlacedBoxDrag();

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

    els.sigTabs.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-tab]');
      if (!btn) return;
      state.activeTab = btn.getAttribute('data-tab');
      els.sigTabs.querySelectorAll('[data-tab]').forEach(function (b) {
        b.classList.toggle('is-active', b === btn);
      });
      els.tabDraw.style.display = state.activeTab === 'draw' ? 'block' : 'none';
      els.tabType.style.display = state.activeTab === 'type' ? 'block' : 'none';
      els.tabUpload.style.display = state.activeTab === 'upload' ? 'block' : 'none';
    });

    els.clearSigPadBtn.addEventListener('click', setupPadCanvas);
    els.uploadSigImgBtn.addEventListener('click', function () {
      els.sigUploadInput.click();
    });
    els.sigUploadInput.addEventListener('change', function () {
      if (els.sigUploadInput.files && els.sigUploadInput.files[0]) {
        handleSigUploadFile(els.sigUploadInput.files[0]);
      }
    });

    els.applyScope.addEventListener('change', function () {
      els.customScopeWrap.style.display = els.applyScope.value === 'custom' ? 'block' : 'none';
    });

    els.placeSignatureBtn.addEventListener('click', placeSignatureOnStage);
    els.saveSignedBtn.addEventListener('click', saveSignedPdf);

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
