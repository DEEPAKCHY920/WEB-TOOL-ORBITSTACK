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
    convertWordBtn: document.getElementById('convertWordBtn'),
    scopeSelect: document.getElementById('scopeSelect'),
    customPagesWrap: document.getElementById('customPagesWrap'),
    customPagesInput: document.getElementById('customPagesInput'),
    headingDetectCheck: document.getElementById('headingDetectCheck'),
    pageBreakCheck: document.getElementById('pageBreakCheck'),
    statPages: document.getElementById('statPages'),
    statHeadings: document.getElementById('statHeadings'),
    statParas: document.getElementById('statParas'),
    previewStatus: document.getElementById('previewStatus'),
    docxPreviewText: document.getElementById('docxPreviewText')
  };

  var state = {
    file: null,
    pdfJsDoc: null,
    pageCount: 0,
    pagesData: [], // [{ pageNum, blocks: [{ type: 'h1'|'h2'|'p', text }] }]
    busy: false
  };

  function detectBodyFontSize(weightedHeights) {
    if (!weightedHeights.length) return 12;
    var bucketWeights = {};
    var bestSize = 12;
    var bestWeight = -1;
    weightedHeights.forEach(function (entry) {
      var rounded = Math.round(entry.size * 2) / 2;
      bucketWeights[rounded] = (bucketWeights[rounded] || 0) + entry.chars;
      if (bucketWeights[rounded] > bestWeight) {
        bestWeight = bucketWeights[rounded];
        bestSize = rounded;
      }
    });
    return bestSize || 12;
  }

  async function extractStructuredPages(pdfJsDoc) {
    var rawPages = [];
    var weightedHeights = [];

    for (var p = 1; p <= pdfJsDoc.numPages; p += 1) {
      var page = await pdfJsDoc.getPage(p);
      var tc = await page.getTextContent();
      var lines = [];

      tc.items.forEach(function (item) {
        var str = (item.str || '').replace(/\s+/g, ' ').trim();
        if (!str) return;
        var y = Math.round(item.transform[5] / 3) * 3;
        var h = Math.max(6, Math.abs(item.height || item.transform[0] || 12));
        weightedHeights.push({ size: h, chars: str.length });

        var line = lines.find(function (l) { return Math.abs(l.y - y) <= 4; });
        if (!line) {
          line = { y: y, maxH: h, items: [] };
          lines.push(line);
        }
        if (h > line.maxH) line.maxH = h;
        line.items.push({ x: item.transform[4], str: str });
      });

      lines.sort(function (a, b) { return b.y - a.y; });
      var structuredLines = lines.map(function (ln) {
        ln.items.sort(function (a, b) { return a.x - b.x; });
        return {
          y: ln.y,
          fontSize: ln.maxH,
          text: ln.items.map(function (it) { return it.str; }).join(' ').replace(/\s+/g, ' ').trim()
        };
      }).filter(function (ln) { return ln.text.length > 0; });

      rawPages.push({ pageNum: p, lines: structuredLines });
    }

    var bodySize = detectBodyFontSize(weightedHeights);
    return { bodySize: bodySize, rawPages: rawPages };
  }

  function buildBlocksFromPages(extracted, detectHeadings) {
    var bodySize = extracted.bodySize;
    return extracted.rawPages.map(function (pg) {
      var blocks = [];
      var curPara = [];
      var prevY = null;

      function flushPara() {
        if (curPara.length) {
          blocks.push({ type: 'p', text: curPara.join(' ') });
          curPara = [];
        }
      }

      pg.lines.forEach(function (ln) {
        var isH1 = detectHeadings && ln.fontSize >= bodySize * 1.45 && ln.text.length < 140;
        var isH2 = detectHeadings && !isH1 && ln.fontSize >= bodySize * 1.2 && ln.text.length < 140;

        if (isH1 || isH2) {
          flushPara();
          blocks.push({ type: isH1 ? 'h1' : 'h2', text: ln.text });
          prevY = ln.y;
          return;
        }

        if (prevY !== null && Math.abs(prevY - ln.y) > bodySize * 1.9) {
          flushPara();
        }
        curPara.push(ln.text);
        prevY = ln.y;
      });
      flushPara();

      return { pageNum: pg.pageNum, blocks: blocks };
    });
  }

  function getSelectedPageIndices() {
    if (els.scopeSelect.value === 'all') {
      return state.pagesData.map(function (_, i) { return i; });
    }
    var parsed = core.parsePageRanges(els.customPagesInput.value, state.pageCount);
    return parsed.uniqueIndices;
  }

  function refreshPreview() {
    if (!state.extracted) return;
    core.hideAlert(els.workspaceAlert);
    state.pagesData = buildBlocksFromPages(state.extracted, Boolean(els.headingDetectCheck.checked));

    var indices;
    try {
      indices = getSelectedPageIndices();
    } catch (err) {
      indices = state.pagesData.map(function (_, i) { return i; });
    }

    var headingCount = 0;
    var paraCount = 0;
    var previewChunks = [];

    indices.forEach(function (idx) {
      var pg = state.pagesData[idx];
      if (!pg) return;
      var lines = ['--- Page ' + pg.pageNum + ' ---'];
      if (!pg.blocks.length) {
        lines.push('[No digital text layer found on this page]');
      } else {
        pg.blocks.forEach(function (blk) {
          if (blk.type === 'h1') {
            headingCount += 1;
            lines.push('[H1] ' + blk.text);
          } else if (blk.type === 'h2') {
            headingCount += 1;
            lines.push('[H2] ' + blk.text);
          } else {
            paraCount += 1;
            lines.push(blk.text);
          }
        });
      }
      previewChunks.push(lines.join('\n\n'));
    });

    els.statPages.textContent = String(indices.length);
    els.statHeadings.textContent = String(headingCount);
    els.statParas.textContent = String(paraCount);
    els.docxPreviewText.value = previewChunks.join('\n\n');
    els.previewStatus.textContent = indices.length + ' page(s) ready';
    els.convertWordBtn.disabled = indices.length === 0 || state.busy;

    if (headingCount + paraCount === 0 && state.pageCount > 0) {
      core.showAlert(
        els.workspaceAlert,
        'No embedded text found in this PDF. It appears to be scanned/image-only and requires OCR software before Word conversion.',
        'warning'
      );
    }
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
      els.previewStatus.textContent = 'Parsing text...';

      state.extracted = await extractStructuredPages(pdfJsDoc);
      refreshPreview();
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Could not load PDF.', 'error');
    }
  }

  async function exportDocx() {
    if (!state.pagesData.length || state.busy) return;
    if (!window.docx) {
      core.showAlert(els.workspaceAlert, 'DOCX generator library failed to load. Please refresh.', 'error');
      return;
    }

    var indices;
    try {
      indices = getSelectedPageIndices();
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Invalid page range.', 'error');
      return;
    }

    core.hideAlert(els.workspaceAlert);
    state.busy = true;
    els.convertWordBtn.disabled = true;
    els.convertWordBtn.textContent = 'Generating DOCX...';

    try {
      var docxLib = window.docx;
      var children = [];
      var includeBreaks = Boolean(els.pageBreakCheck.checked);

      indices.forEach(function (idx, pos) {
        var pg = state.pagesData[idx];
        if (!pg) return;
        if (pos > 0 && includeBreaks) {
          children.push(new docxLib.Paragraph({ children: [new docxLib.PageBreak()] }));
        }
        pg.blocks.forEach(function (blk) {
          if (blk.type === 'h1') {
            children.push(new docxLib.Paragraph({
              text: blk.text,
              heading: docxLib.HeadingLevel.HEADING_1,
              spacing: { before: 200, after: 120 }
            }));
          } else if (blk.type === 'h2') {
            children.push(new docxLib.Paragraph({
              text: blk.text,
              heading: docxLib.HeadingLevel.HEADING_2,
              spacing: { before: 160, after: 100 }
            }));
          } else {
            children.push(new docxLib.Paragraph({
              children: [new docxLib.TextRun({ text: blk.text, size: 22 })],
              spacing: { after: 140 }
            }));
          }
        });
      });

      if (!children.length) {
        children.push(new docxLib.Paragraph({ text: '' }));
      }

      var wordDoc = new docxLib.Document({
        sections: [{ children: children }]
      });
      var blob = await docxLib.Packer.toBlob(wordDoc);
      core.triggerDownload(blob, core.wrapDownloadFilename(state.file.name, 'converted', '.docx'));
      core.showAlert(els.workspaceAlert, 'DOCX file generated across ' + indices.length + ' page(s).', 'success');
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Failed to build DOCX.', 'error');
    } finally {
      state.busy = false;
      els.convertWordBtn.textContent = 'Download DOCX';
      els.convertWordBtn.disabled = false;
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

    els.scopeSelect.addEventListener('change', function () {
      els.customPagesWrap.style.display = els.scopeSelect.value === 'custom' ? 'block' : 'none';
      refreshPreview();
    });
    els.customPagesInput.addEventListener('input', refreshPreview);
    els.headingDetectCheck.addEventListener('change', refreshPreview);
    els.convertWordBtn.addEventListener('click', exportDocx);
  }

  init();
})();
