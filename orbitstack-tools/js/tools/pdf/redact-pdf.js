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
    applyRedactBtn: document.getElementById('applyRedactBtn'),
    searchWordInput: document.getElementById('searchWordInput'),
    markMatchesBtn: document.getElementById('markMatchesBtn'),
    prevPageBtn: document.getElementById('prevPageBtn'),
    pageLabel: document.getElementById('pageLabel'),
    nextPageBtn: document.getElementById('nextPageBtn'),
    undoRedactBtn: document.getElementById('undoRedactBtn'),
    clearPageRedactsBtn: document.getElementById('clearPageRedactsBtn'),
    confirmRedactCheck: document.getElementById('confirmRedactCheck'),
    redactStage: document.getElementById('redactStage'),
    pdfBaseCanvas: document.getElementById('pdfBaseCanvas'),
    pdfDrawCanvas: document.getElementById('pdfDrawCanvas'),
    redactCountLabel: document.getElementById('redactCountLabel'),
    redactList: document.getElementById('redactList')
  };

  var state = {
    file: null,
    pdfBytes: null,
    pdfJsDoc: null,
    pageCount: 0,
    currentPage: 1,
    zones: [], // { id, page, x, y, w, h, label } (normalized 0..1 top-down)
    nextId: 1,
    drawing: null,
    busy: false
  };

  function updateControls() {
    els.prevPageBtn.disabled = state.currentPage <= 1 || state.busy;
    els.nextPageBtn.disabled = state.currentPage >= state.pageCount || state.busy;
    els.pageLabel.textContent = 'Page ' + state.currentPage + ' / ' + (state.pageCount || 1);
    els.undoRedactBtn.disabled = state.zones.length === 0 || state.busy;
    var hasCur = state.zones.some(function (z) { return z.page === state.currentPage; });
    els.clearPageRedactsBtn.disabled = !hasCur || state.busy;
    els.applyRedactBtn.disabled = state.zones.length === 0 || !els.confirmRedactCheck.checked || state.busy;
  }

  function renderOverlay() {
    var c = els.pdfDrawCanvas;
    var ctx = c.getContext('2d');
    var w = c.width;
    var h = c.height;
    ctx.clearRect(0, 0, w, h);

    state.zones.filter(function (z) { return z.page === state.currentPage; }).forEach(function (z) {
      var rx = z.x * w;
      var ry = z.y * h;
      var rw = z.w * w;
      var rh = z.h * h;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, rw, rh);
    });
  }

  function renderZonesList() {
    els.redactCountLabel.textContent = state.zones.length + (state.zones.length === 1 ? ' zone across PDF' : ' zones across PDF');
    els.redactList.innerHTML = '';
    if (!state.zones.length) {
      els.redactList.innerHTML = '<span style="font-size:0.84rem;color:#64748b;">Drag boxes over the preview or use Find & Mark Word above.</span>';
      updateControls();
      return;
    }

    state.zones.forEach(function (z) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'pdf-annotation-chip';
      chip.textContent = 'p' + z.page + ' • ' + (z.label || 'Manual Box') + ' ×';
      chip.title = 'Click to remove redaction zone';
      chip.addEventListener('click', function () {
        state.zones = state.zones.filter(function (item) { return item.id !== z.id; });
        renderOverlay();
        renderZonesList();
      });
      els.redactList.appendChild(chip);
    });
    updateControls();
  }

  async function renderCurrentPage() {
    if (!state.pdfJsDoc) return;
    var page = await state.pdfJsDoc.getPage(state.currentPage);
    var baseVp = page.getViewport({ scale: 1 });
    var availW = Math.min(760, Math.max(300, (els.redactStage.parentElement.clientWidth || 700) - 24));
    var vp = page.getViewport({ scale: Math.min(1.5, availW / baseVp.width) });
    els.pdfBaseCanvas.width = Math.round(vp.width);
    els.pdfBaseCanvas.height = Math.round(vp.height);
    els.pdfDrawCanvas.width = els.pdfBaseCanvas.width;
    els.pdfDrawCanvas.height = els.pdfBaseCanvas.height;
    await page.render({ canvasContext: els.pdfBaseCanvas.getContext('2d'), viewport: vp }).promise;
    renderOverlay();
    updateControls();
  }

  async function loadPdfFile(file) {
    core.hideAlert(els.workspaceAlert);
    try {
      var ab = await core.validatePdfUpload(file, 100 * 1024 * 1024);
      var bytes = new Uint8Array(ab);
      var pdfJsDoc = await window.pdfjsLib.getDocument({ data: new Uint8Array(ab.slice(0)) }).promise;
      state.file = file;
      state.pdfBytes = bytes;
      state.pdfJsDoc = pdfJsDoc;
      state.pageCount = pdfJsDoc.numPages;
      state.currentPage = 1;
      state.zones = [];

      els.fileNameLabel.textContent = file.name;
      els.fileMetaLabel.textContent = core.formatBytes(file.size) + ' • ' + state.pageCount + ' pages';
      els.dropzone.style.display = 'none';
      els.workArea.style.display = 'block';
      els.confirmRedactCheck.checked = false;

      renderZonesList();
      await renderCurrentPage();
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Could not load PDF.', 'error');
    }
  }

  async function markWordMatches() {
    if (!state.pdfJsDoc || state.busy) return;
    core.hideAlert(els.workspaceAlert);
    var query = (els.searchWordInput.value || '').trim().toLowerCase();
    if (!query) {
      core.showAlert(els.workspaceAlert, 'Enter a sensitive word, name, or number to search and mark.', 'warning');
      return;
    }

    var added = 0;
    for (var p = 1; p <= state.pageCount; p += 1) {
      var page = await state.pdfJsDoc.getPage(p);
      var vp = page.getViewport({ scale: 1 });
      var tc = await page.getTextContent();
      tc.items.forEach(function (it) {
        var str = it.str || '';
        if (!str) return;
        var lower = str.toLowerCase();
        var matchIdx = lower.indexOf(query);
        if (matchIdx === -1) return;

        // Calculate proportional sub-span bounding box inside PDF.js text transform
        var itemX = it.transform[4];
        var itemY = it.transform[5];
        var itemW = Math.max(10, it.width || str.length * 6);
        var itemH = Math.max(10, Math.abs(it.height || it.transform[3] || 12));

        var startFrac = matchIdx / Math.max(1, str.length);
        var lenFrac = Math.min(1, (query.length + 0.5) / Math.max(1, str.length));
        var boxX = itemX + startFrac * itemW - 2;
        var boxW = Math.max(16, lenFrac * itemW + 6);
        var boxTopPdf = itemY + itemH * 1.15;

        state.zones.push({
          id: state.nextId++,
          page: p,
          x: Math.max(0, Math.min(0.98, boxX / vp.width)),
          y: Math.max(0, Math.min(0.98, (vp.height - boxTopPdf) / vp.height)),
          w: Math.max(0.02, Math.min(1, boxW / vp.width)),
          h: Math.max(0.018, Math.min(0.25, (itemH * 1.35) / vp.height)),
          label: 'Match: "' + query + '"'
        });
        added += 1;
      });
    }

    renderOverlay();
    renderZonesList();
    if (added > 0) {
      core.showAlert(els.workspaceAlert, 'Marked ' + added + ' matching occurrence(s) for permanent redaction.', 'info');
    } else {
      core.showAlert(els.workspaceAlert, 'No exact digital text matches found for "' + query + '". You can drag manual boxes directly on pages.', 'warning');
    }
  }

  function dataUrlToUint8Array(dataUrl) {
    var base64 = dataUrl.split(',')[1];
    var bin = atob(base64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function applyPermanentRedactions() {
    if (!state.pdfBytes || !state.zones.length || !els.confirmRedactCheck.checked || state.busy) return;
    core.hideAlert(els.workspaceAlert);
    state.busy = true;
    updateControls();
    els.applyRedactBtn.textContent = 'Sanitizing PDF...';

    try {
      var PDFLib = await core.ensurePdfLib();
      var srcDoc = await PDFLib.PDFDocument.load(state.pdfBytes, { ignoreEncryption: true, updateMetadata: false });
      var outDoc = await PDFLib.PDFDocument.create();

      var redactedPagesSet = new Set(state.zones.map(function (z) { return z.page; }));
      var scale = 2.0;

      for (var p = 1; p <= state.pageCount; p += 1) {
        if (!redactedPagesSet.has(p)) {
          var copied = await outDoc.copyPages(srcDoc, [p - 1]);
          outDoc.addPage(copied[0]);
        } else {
          var jsPage = await state.pdfJsDoc.getPage(p);
          var origVp = jsPage.getViewport({ scale: 1 });
          var renderVp = jsPage.getViewport({ scale: scale });

          var off = document.createElement('canvas');
          off.width = Math.round(renderVp.width);
          off.height = Math.round(renderVp.height);
          var octx = off.getContext('2d');
          octx.fillStyle = '#ffffff';
          octx.fillRect(0, 0, off.width, off.height);
          await jsPage.render({ canvasContext: octx, viewport: renderVp }).promise;

          // Burn solid black opaque redactions straight into bitmap pixels
          octx.fillStyle = '#000000';
          state.zones.filter(function (z) { return z.page === p; }).forEach(function (z) {
            var bx = Math.max(0, z.x * off.width - 2);
            var by = Math.max(0, z.y * off.height - 2);
            var bw = z.w * off.width + 4;
            var bh = z.h * off.height + 4;
            octx.fillRect(bx, by, bw, bh);
          });

          var pngBytes = dataUrlToUint8Array(off.toDataURL('image/png'));
          var pngImg = await outDoc.embedPng(pngBytes);
          var newPage = outDoc.addPage([origVp.width, origVp.height]);
          newPage.drawImage(pngImg, { x: 0, y: 0, width: origVp.width, height: origVp.height });
        }
      }

      // Wipe Info dictionary and XMP metadata on redacted document
      outDoc.setTitle('');
      outDoc.setAuthor('');
      outDoc.setSubject('');
      outDoc.setKeywords([]);
      outDoc.setCreator('');
      outDoc.setProducer('');

      var outBytes = await outDoc.save();

      // Automated verification: ensure zero selectable text survives on redacted pages
      var verifyDoc = await window.pdfjsLib.getDocument({ data: new Uint8Array(outBytes.slice(0)) }).promise;
      var leakedChars = 0;
      for (var rp of redactedPagesSet) {
        var vPage = await verifyDoc.getPage(rp);
        var vtc = await vPage.getTextContent();
        vtc.items.forEach(function (it) { leakedChars += (it.str || '').trim().length; });
      }

      var blob = new Blob([outBytes], { type: 'application/pdf' });
      core.triggerDownload(blob, core.wrapDownloadFilename(state.file.name, 'redacted', '.pdf'));

      core.showAlert(
        els.workspaceAlert,
        'Redacted PDF exported (' + redactedPagesSet.size + ' page(s) sanitized via bitmap rebuild; verified ' +
          leakedChars + ' selectable characters remaining on redacted pages).',
        leakedChars === 0 ? 'success' : 'warning'
      );
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Redaction failed.', 'error');
    } finally {
      state.busy = false;
      els.applyRedactBtn.textContent = 'Apply Redactions & Download';
      updateControls();
    }
  }

  function getCanvasNorm(e) {
    var rect = els.pdfDrawCanvas.getBoundingClientRect();
    var cx = e.touches ? e.touches[0].clientX : e.clientX;
    var cy = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: Math.max(0, Math.min(1, (cx - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (cy - rect.top) / rect.height))
    };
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

    els.markMatchesBtn.addEventListener('click', markWordMatches);
    els.confirmRedactCheck.addEventListener('change', updateControls);
    els.applyRedactBtn.addEventListener('click', applyPermanentRedactions);

    els.undoRedactBtn.addEventListener('click', function () {
      if (!state.zones.length) return;
      state.zones.pop();
      renderOverlay();
      renderZonesList();
    });

    els.clearPageRedactsBtn.addEventListener('click', function () {
      state.zones = state.zones.filter(function (z) { return z.page !== state.currentPage; });
      renderOverlay();
      renderZonesList();
    });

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

    els.pdfDrawCanvas.addEventListener('mousedown', function (e) {
      if (!state.pdfJsDoc || state.busy) return;
      e.preventDefault();
      var pt = getCanvasNorm(e);
      var zone = { id: state.nextId++, page: state.currentPage, x: pt.x, y: pt.y, w: 0.01, h: 0.01, label: 'Manual Box' };
      state.zones.push(zone);
      state.drawing = { startX: pt.x, startY: pt.y, zone: zone };
      renderOverlay();
    });

    window.addEventListener('mousemove', function (e) {
      if (!state.drawing) return;
      var pt = getCanvasNorm(e);
      var z = state.drawing.zone;
      z.x = Math.min(state.drawing.startX, pt.x);
      z.y = Math.min(state.drawing.startY, pt.y);
      z.w = Math.max(0.015, Math.abs(pt.x - state.drawing.startX));
      z.h = Math.max(0.015, Math.abs(pt.y - state.drawing.startY));
      renderOverlay();
    });

    window.addEventListener('mouseup', function () {
      if (!state.drawing) return;
      state.drawing = null;
      renderZonesList();
    });
  }

  init();
})();
