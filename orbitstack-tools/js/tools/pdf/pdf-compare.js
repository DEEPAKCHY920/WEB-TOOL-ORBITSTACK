(function () {
  'use strict';

  var core = window.OrbitstackPdfCore;
  if (!core) return;

  core.ensurePdfJsWorker();

  var els = {
    pdfAInput: document.getElementById('pdfAInput'),
    pdfBInput: document.getElementById('pdfBInput'),
    workspaceAlert: document.getElementById('workspaceAlert'),
    metaALabel: document.getElementById('metaALabel'),
    metaBLabel: document.getElementById('metaBLabel'),
    dropzoneA: document.getElementById('dropzoneA'),
    dropzoneB: document.getElementById('dropzoneB'),
    chooseABtn: document.getElementById('chooseABtn'),
    chooseBBtn: document.getElementById('chooseBBtn'),
    previewWrapA: document.getElementById('previewWrapA'),
    previewWrapB: document.getElementById('previewWrapB'),
    canvasA: document.getElementById('canvasA'),
    canvasB: document.getElementById('canvasB'),
    scopeSelect: document.getElementById('scopeSelect'),
    diffModeSelect: document.getElementById('diffModeSelect'),
    ignoreCaseCheck: document.getElementById('ignoreCaseCheck'),
    prevPageBtn: document.getElementById('prevPageBtn'),
    syncPageLabel: document.getElementById('syncPageLabel'),
    nextPageBtn: document.getElementById('nextPageBtn'),
    copyReportBtn: document.getElementById('copyReportBtn'),
    downloadReportBtn: document.getElementById('downloadReportBtn'),
    compareBtn: document.getElementById('compareBtn'),
    diffResultsWrap: document.getElementById('diffResultsWrap'),
    statAdded: document.getElementById('statAdded'),
    statRemoved: document.getElementById('statRemoved'),
    statUnchanged: document.getElementById('statUnchanged'),
    pdfDiffViewer: document.getElementById('pdfDiffViewer')
  };

  var state = {
    docA: null, // { file, pdfJsDoc, pagesText: [] }
    docB: null,
    syncPage: 1,
    lastReportText: '',
    busy: false
  };

  function reconstructPageLines(items) {
    var rows = [];
    items.forEach(function (item) {
      var str = item.str || '';
      if (!str.trim()) return;
      var y = Math.round(item.transform[5] / 3) * 3;
      var row = rows.find(function (r) { return Math.abs(r.y - y) <= 4; });
      if (!row) {
        row = { y: y, items: [] };
        rows.push(row);
      }
      row.items.push({ x: item.transform[4], str: str });
    });
    rows.sort(function (a, b) { return b.y - a.y; });
    return rows.map(function (r) {
      r.items.sort(function (a, b) { return a.x - b.x; });
      return r.items.map(function (it) { return it.str; }).join(' ').replace(/\s+/g, ' ').trim();
    }).filter(Boolean).join('\n');
  }

  async function renderSideCanvas(docObj, pageNum, canvas, wrap) {
    if (!docObj || !docObj.pdfJsDoc) {
      wrap.style.display = 'none';
      return;
    }
    wrap.style.display = 'flex';
    if (pageNum > docObj.pdfJsDoc.numPages) {
      var cctx = canvas.getContext('2d');
      canvas.width = 360;
      canvas.height = 180;
      cctx.fillStyle = '#f1f5f9';
      cctx.fillRect(0, 0, canvas.width, canvas.height);
      cctx.fillStyle = '#64748b';
      cctx.font = '600 14px Inter, Arial, sans-serif';
      cctx.fillText('No page ' + pageNum + ' in this document', 56, 94);
      return;
    }
    var page = await docObj.pdfJsDoc.getPage(pageNum);
    var baseVp = page.getViewport({ scale: 1 });
    var targetW = Math.min(400, Math.max(240, (wrap.parentElement.clientWidth || 360) - 20));
    var vp = page.getViewport({ scale: Math.min(1.2, targetW / baseVp.width) });
    canvas.width = Math.round(vp.width);
    canvas.height = Math.round(vp.height);
    await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
  }

  function updateStepper() {
    var maxPages = Math.max(
      state.docA ? state.docA.pdfJsDoc.numPages : 0,
      state.docB ? state.docB.pdfJsDoc.numPages : 0,
      1
    );
    state.syncPage = Math.max(1, Math.min(maxPages, state.syncPage));
    els.prevPageBtn.disabled = state.syncPage <= 1 || state.busy;
    els.nextPageBtn.disabled = state.syncPage >= maxPages || state.busy;
    els.syncPageLabel.textContent = 'Page ' + state.syncPage + ' / ' + maxPages;
    els.compareBtn.disabled = !state.docA || !state.docB || state.busy;
    els.copyReportBtn.disabled = !state.lastReportText;
    els.downloadReportBtn.disabled = !state.lastReportText;
  }

  async function renderSyncPreviews() {
    updateStepper();
    await Promise.all([
      renderSideCanvas(state.docA, state.syncPage, els.canvasA, els.previewWrapA),
      renderSideCanvas(state.docB, state.syncPage, els.canvasB, els.previewWrapB)
    ]);
  }

  async function loadPdfSide(side, file) {
    core.hideAlert(els.workspaceAlert);
    try {
      var ab = await core.validatePdfUpload(file, 100 * 1024 * 1024);
      var pdfJsDoc = await window.pdfjsLib.getDocument({ data: new Uint8Array(ab) }).promise;
      var pagesText = [];
      for (var p = 1; p <= pdfJsDoc.numPages; p += 1) {
        var page = await pdfJsDoc.getPage(p);
        var tc = await page.getTextContent();
        pagesText.push(reconstructPageLines(tc.items));
      }
      var docObj = { file: file, pdfJsDoc: pdfJsDoc, pagesText: pagesText };
      if (side === 'A') {
        state.docA = docObj;
        els.metaALabel.textContent = file.name + ' (' + pdfJsDoc.numPages + 'p)';
        els.dropzoneA.style.display = 'none';
      } else {
        state.docB = docObj;
        els.metaBLabel.textContent = file.name + ' (' + pdfJsDoc.numPages + 'p)';
        els.dropzoneB.style.display = 'none';
      }
      await renderSyncPreviews();
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Could not load PDF.', 'error');
    }
  }

  function runCompare() {
    if (!state.docA || !state.docB || !window.Diff) return;
    core.hideAlert(els.workspaceAlert);

    var textA = '';
    var textB = '';
    if (els.scopeSelect.value === 'page') {
      textA = state.docA.pagesText[state.syncPage - 1] || '';
      textB = state.docB.pagesText[state.syncPage - 1] || '';
    } else {
      textA = state.docA.pagesText.map(function (t, i) { return '=== Page ' + (i + 1) + ' ===\n' + t; }).join('\n\n');
      textB = state.docB.pagesText.map(function (t, i) { return '=== Page ' + (i + 1) + ' ===\n' + t; }).join('\n\n');
    }

    var opts = { ignoreCase: Boolean(els.ignoreCaseCheck.checked) };
    var parts = els.diffModeSelect.value === 'words'
      ? window.Diff.diffWords(textA, textB, opts)
      : window.Diff.diffLines(textA, textB, opts);

    var addedCount = 0;
    var removedCount = 0;
    var unchangedCount = 0;
    var reportLines = [
      'Orbitstack PDF Comparison Report',
      'Original: ' + state.docA.file.name,
      'Modified: ' + state.docB.file.name,
      'Scope: ' + (els.scopeSelect.value === 'page' ? 'Page ' + state.syncPage : 'All Pages'),
      ''
    ];

    els.pdfDiffViewer.innerHTML = '';

    if (els.diffModeSelect.value === 'words') {
      var wrap = document.createElement('div');
      wrap.className = 'pdf-diff-line';
      wrap.style.whiteSpace = 'pre-wrap';
      parts.forEach(function (part) {
        var span = document.createElement('span');
        var wordTokens = part.value.trim() ? part.value.trim().split(/\s+/).length : 0;
        if (part.added) {
          addedCount += wordTokens;
          span.style.background = '#dcfce7';
          span.style.color = '#166534';
          span.style.padding = '0 2px';
          reportLines.push('[+ ' + part.value + ']');
        } else if (part.removed) {
          removedCount += wordTokens;
          span.style.background = '#fee2e2';
          span.style.color = '#991b1b';
          span.style.textDecoration = 'line-through';
          span.style.padding = '0 2px';
          reportLines.push('[- ' + part.value + ']');
        } else {
          unchangedCount += wordTokens;
          reportLines.push(part.value);
        }
        span.textContent = part.value;
        wrap.appendChild(span);
      });
      els.pdfDiffViewer.appendChild(wrap);
    } else {
      parts.forEach(function (part) {
        var lines = part.value.split('\n');
        if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
        lines.forEach(function (line) {
          var div = document.createElement('div');
          if (part.added) {
            addedCount += 1;
            div.className = 'pdf-diff-line is-added';
            div.textContent = '+ ' + line;
            reportLines.push('+ ' + line);
          } else if (part.removed) {
            removedCount += 1;
            div.className = 'pdf-diff-line is-removed';
            div.textContent = '- ' + line;
            reportLines.push('- ' + line);
          } else {
            unchangedCount += 1;
            div.className = 'pdf-diff-line';
            div.textContent = '  ' + line;
            reportLines.push('  ' + line);
          }
          els.pdfDiffViewer.appendChild(div);
        });
      });
    }

    els.statAdded.textContent = '+' + addedCount;
    els.statRemoved.textContent = '-' + removedCount;
    els.statUnchanged.textContent = String(unchangedCount);
    els.diffResultsWrap.style.display = 'block';
    state.lastReportText = reportLines.join('\n');
    updateStepper();
  }

  function init() {
    core.initFaqAccordion();

    core.setupUploadZone({
      dropzone: els.dropzoneA,
      fileInput: els.pdfAInput,
      chooseBtn: els.chooseABtn,
      isBusy: function () { return state.busy; },
      onFiles: function (files) {
        if (files && files[0]) loadPdfSide('A', files[0]);
      }
    });

    core.setupUploadZone({
      dropzone: els.dropzoneB,
      fileInput: els.pdfBInput,
      chooseBtn: els.chooseBBtn,
      isBusy: function () { return state.busy; },
      onFiles: function (files) {
        if (files && files[0]) loadPdfSide('B', files[0]);
      }
    });

    els.prevPageBtn.addEventListener('click', function () {
      if (state.syncPage > 1) {
        state.syncPage -= 1;
        renderSyncPreviews().then(function () {
          if (els.scopeSelect.value === 'page' && state.docA && state.docB) runCompare();
        });
      }
    });
    els.nextPageBtn.addEventListener('click', function () {
      var maxP = Math.max(
        state.docA ? state.docA.pdfJsDoc.numPages : 1,
        state.docB ? state.docB.pdfJsDoc.numPages : 1
      );
      if (state.syncPage < maxP) {
        state.syncPage += 1;
        renderSyncPreviews().then(function () {
          if (els.scopeSelect.value === 'page' && state.docA && state.docB) runCompare();
        });
      }
    });

    els.compareBtn.addEventListener('click', runCompare);
    els.copyReportBtn.addEventListener('click', function () {
      if (!state.lastReportText) return;
      navigator.clipboard.writeText(state.lastReportText).then(function () {
        core.showAlert(els.workspaceAlert, 'Comparison diff copied to clipboard.', 'success');
      }).catch(function () {});
    });
    els.downloadReportBtn.addEventListener('click', function () {
      if (!state.lastReportText) return;
      var blob = new Blob([state.lastReportText], { type: 'text/plain;charset=utf-8' });
      core.triggerDownload(blob, 'pdf-comparison-report.txt');
    });
  }

  init();
})();
