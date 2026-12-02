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
    exportExcelBtn: document.getElementById('exportExcelBtn'),
    pageSelect: document.getElementById('pageSelect'),
    sheetModeSelect: document.getElementById('sheetModeSelect'),
    xGapInput: document.getElementById('xGapInput'),
    reparseBtn: document.getElementById('reparseBtn'),
    statRows: document.getElementById('statRows'),
    statCols: document.getElementById('statCols'),
    statTotalRows: document.getElementById('statTotalRows'),
    previewMetaLabel: document.getElementById('previewMetaLabel'),
    previewTable: document.getElementById('previewTable')
  };

  var state = {
    file: null,
    pdfJsDoc: null,
    rawPagesItems: [], // [[items]]
    parsedSheets: [],  // [{ pageNum, rows: [[cell]] }]
    busy: false
  };

  function normalizeCellValue(val) {
    var s = String(val || '').trim();
    if (!s) return '';
    var unformatted = s.replace(/,/g, '');
    if (/^-?\d+(\.\d+)?$/.test(unformatted) && !(unformatted.length > 1 && unformatted.startsWith('0') && !unformatted.startsWith('0.'))) {
      var n = Number(unformatted);
      if (Number.isFinite(n)) return n;
    }
    return s;
  }

  function extractPageTable(items, xGap) {
    var rowMap = [];
    items.forEach(function (it) {
      var str = (it.str || '').trim();
      if (!str) return;
      var x = it.transform[4];
      var y = it.transform[5];
      var w = Math.max(4, it.width || str.length * 4.5);
      var row = rowMap.find(function (r) { return Math.abs(r.y - y) <= 4.5; });
      if (!row) {
        row = { y: y, tokens: [] };
        rowMap.push(row);
      }
      row.tokens.push({ x: x, endX: x + w, str: str });
    });

    rowMap.sort(function (a, b) { return b.y - a.y; });

    // Segment each row into cell fragments separated by > xGap points
    var rawCellsPerRow = rowMap.map(function (r) {
      r.tokens.sort(function (a, b) { return a.x - b.x; });
      var cells = [];
      r.tokens.forEach(function (tok) {
        var prev = cells[cells.length - 1];
        if (!prev || (tok.x - prev.endX) > xGap) {
          cells.push({ x: tok.x, endX: tok.endX, text: tok.str });
        } else {
          prev.text += ' ' + tok.str;
          prev.endX = Math.max(prev.endX, tok.endX);
        }
      });
      return cells;
    });

    // Cluster cell start positions into shared sheet column anchors
    var anchors = [];
    var allXs = [];
    rawCellsPerRow.forEach(function (cells) {
      cells.forEach(function (c) { allXs.push(c.x); });
    });
    allXs.sort(function (a, b) { return a - b; });
    allXs.forEach(function (x) {
      var last = anchors[anchors.length - 1];
      if (last === undefined || Math.abs(x - last) > Math.max(12, xGap * 1.1)) {
        anchors.push(x);
      }
    });

    var colCount = Math.max(1, anchors.length);
    return rawCellsPerRow.map(function (cells) {
      var rowArr = new Array(colCount).fill('');
      cells.forEach(function (c) {
        var bestIdx = 0;
        var bestDist = Infinity;
        for (var i = 0; i < anchors.length; i += 1) {
          var d = Math.abs(c.x - anchors[i]);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }
        rowArr[bestIdx] = rowArr[bestIdx]
          ? String(rowArr[bestIdx]) + ' ' + c.text.trim()
          : normalizeCellValue(c.text);
      });
      return rowArr;
    });
  }

  function renderTablePreview() {
    var selVal = els.pageSelect.value;
    var rows = [];
    if (selVal === 'all') {
      state.parsedSheets.forEach(function (s) {
        rows = rows.concat(s.rows);
      });
    } else {
      var pageNum = Number(selVal);
      var target = state.parsedSheets.find(function (s) { return s.pageNum === pageNum; });
      rows = target ? target.rows : [];
    }

    var maxCols = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
    var totalRows = state.parsedSheets.reduce(function (sum, s) { return sum + s.rows.length; }, 0);

    els.statRows.textContent = String(rows.length);
    els.statCols.textContent = String(maxCols);
    els.statTotalRows.textContent = String(totalRows);
    els.previewMetaLabel.textContent = rows.length + ' row(s), ' + maxCols + ' column(s)';

    els.previewTable.innerHTML = '';
    if (!rows.length) {
      var trEmpty = document.createElement('tr');
      trEmpty.innerHTML = '<td style="color:#64748b;padding:18px;">No structured table text found on this selection.</td>';
      els.previewTable.appendChild(trEmpty);
      return;
    }

    var previewLimit = Math.min(rows.length, 60);
    for (var r = 0; r < previewLimit; r += 1) {
      var tr = document.createElement('tr');
      for (var c = 0; c < maxCols; c += 1) {
        var cellEl = document.createElement(r === 0 ? 'th' : 'td');
        var val = rows[r][c];
        cellEl.textContent = val !== undefined && val !== null ? String(val) : '';
        tr.appendChild(cellEl);
      }
      els.previewTable.appendChild(tr);
    }
  }

  function reparseAllPages() {
    var xGap = Math.max(4, Math.min(80, Number(els.xGapInput.value) || 14));
    state.parsedSheets = state.rawPagesItems.map(function (items, idx) {
      return { pageNum: idx + 1, rows: extractPageTable(items, xGap) };
    });

    var totalRows = state.parsedSheets.reduce(function (sum, s) { return sum + s.rows.length; }, 0);
    els.exportExcelBtn.disabled = totalRows === 0 || state.busy;

    if (totalRows === 0 && state.rawPagesItems.length > 0) {
      core.showAlert(
        els.workspaceAlert,
        'No selectable text coordinates detected in this PDF. Scanned image tables require OCR software before Excel conversion.',
        'warning'
      );
    } else {
      core.hideAlert(els.workspaceAlert);
    }
    renderTablePreview();
  }

  async function loadPdfFile(file) {
    core.hideAlert(els.workspaceAlert);
    try {
      var ab = await core.validatePdfUpload(file, 100 * 1024 * 1024);
      var pdfJsDoc = await window.pdfjsLib.getDocument({ data: new Uint8Array(ab) }).promise;
      state.file = file;
      state.pdfJsDoc = pdfJsDoc;
      state.rawPagesItems = [];

      els.pageSelect.innerHTML = '';
      for (var p = 1; p <= pdfJsDoc.numPages; p += 1) {
        var page = await pdfJsDoc.getPage(p);
        var tc = await page.getTextContent();
        state.rawPagesItems.push(tc.items);
        var opt = document.createElement('option');
        opt.value = String(p);
        opt.textContent = 'Page ' + p;
        els.pageSelect.appendChild(opt);
      }
      var allOpt = document.createElement('option');
      allOpt.value = 'all';
      allOpt.textContent = 'All Pages Combined';
      els.pageSelect.appendChild(allOpt);
      els.pageSelect.value = '1';

      els.fileNameLabel.textContent = file.name;
      els.fileMetaLabel.textContent = core.formatBytes(file.size) + ' • ' + pdfJsDoc.numPages + ' pages';
      els.dropzone.style.display = 'none';
      els.workArea.style.display = 'block';

      reparseAllPages();
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Could not load PDF.', 'error');
    }
  }

  function exportXlsx() {
    if (!state.parsedSheets.length || state.busy) return;
    if (!window.XLSX) {
      core.showAlert(els.workspaceAlert, 'SheetJS library failed to load.', 'error');
      return;
    }

    core.hideAlert(els.workspaceAlert);
    state.busy = true;
    els.exportExcelBtn.disabled = true;
    els.exportExcelBtn.textContent = 'Exporting XLSX...';

    try {
      var wb = window.XLSX.utils.book_new();
      if (els.sheetModeSelect.value === 'single') {
        var combined = [];
        state.parsedSheets.forEach(function (s) {
          combined = combined.concat(s.rows);
        });
        var wsSingle = window.XLSX.utils.aoa_to_sheet(combined.length ? combined : [['No table data']]);
        window.XLSX.utils.book_append_sheet(wb, wsSingle, 'All Pages');
      } else {
        state.parsedSheets.forEach(function (s) {
          var ws = window.XLSX.utils.aoa_to_sheet(s.rows.length ? s.rows : [['']]);
          window.XLSX.utils.book_append_sheet(wb, ws, 'Page ' + s.pageNum);
        });
      }

      var wbBytes = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      var blob = new Blob([wbBytes], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      core.triggerDownload(blob, core.wrapDownloadFilename(state.file.name, 'tables', '.xlsx'));
      core.showAlert(els.workspaceAlert, 'Excel workbook (.xlsx) exported successfully.', 'success');
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Failed to build XLSX workbook.', 'error');
    } finally {
      state.busy = false;
      els.exportExcelBtn.textContent = 'Download XLSX';
      els.exportExcelBtn.disabled = false;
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

    els.pageSelect.addEventListener('change', renderTablePreview);
    els.reparseBtn.addEventListener('click', reparseAllPages);
    els.exportExcelBtn.addEventListener('click', exportXlsx);
  }

  init();
})();
