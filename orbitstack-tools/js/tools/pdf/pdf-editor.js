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
    saveEditedPdfBtn: document.getElementById('saveEditedPdfBtn'),
    toolModeGroup: document.getElementById('toolModeGroup'),
    undoBtn: document.getElementById('undoBtn'),
    redoBtn: document.getElementById('redoBtn'),
    deleteSelBtn: document.getElementById('deleteSelBtn'),
    annoTextInput: document.getElementById('annoTextInput'),
    annoSizeInput: document.getElementById('annoSizeInput'),
    annoColorInput: document.getElementById('annoColorInput'),
    prevPageBtn: document.getElementById('prevPageBtn'),
    pageIndicator: document.getElementById('pageIndicator'),
    nextPageBtn: document.getElementById('nextPageBtn'),
    editorStage: document.getElementById('editorStage'),
    pdfBaseCanvas: document.getElementById('pdfBaseCanvas'),
    pdfDrawCanvas: document.getElementById('pdfDrawCanvas'),
    annoList: document.getElementById('annoList'),
    annoCountLabel: document.getElementById('annoCountLabel')
  };

  var state = {
    file: null,
    pdfBytes: null,
    pdfJsDoc: null,
    pageCount: 0,
    currentPage: 1,
    activeTool: 'text',
    annotations: [],
    selectedId: null,
    undoStack: [],
    redoStack: [],
    nextId: 1,
    busy: false,
    renderTask: null,
    interaction: null // { mode: 'create'|'move'|'resize', startX, startY, anno, orig }
  };

  function cloneAnnotations(list) {
    return JSON.parse(JSON.stringify(list));
  }

  function pushUndo() {
    state.undoStack.push({
      annotations: cloneAnnotations(state.annotations),
      selectedId: state.selectedId
    });
    if (state.undoStack.length > 50) state.undoStack.shift();
    state.redoStack = [];
    updateToolbarButtons();
  }

  function undo() {
    if (!state.undoStack.length) return;
    state.redoStack.push({
      annotations: cloneAnnotations(state.annotations),
      selectedId: state.selectedId
    });
    var snap = state.undoStack.pop();
    state.annotations = snap.annotations;
    state.selectedId = snap.selectedId;
    syncControlsFromSelection();
    renderOverlay();
    renderAnnotationList();
    updateToolbarButtons();
  }

  function redo() {
    if (!state.redoStack.length) return;
    state.undoStack.push({
      annotations: cloneAnnotations(state.annotations),
      selectedId: state.selectedId
    });
    var snap = state.redoStack.pop();
    state.annotations = snap.annotations;
    state.selectedId = snap.selectedId;
    syncControlsFromSelection();
    renderOverlay();
    renderAnnotationList();
    updateToolbarButtons();
  }

  function getSelectedAnnotation() {
    if (!state.selectedId) return null;
    for (var i = 0; i < state.annotations.length; i += 1) {
      if (state.annotations[i].id === state.selectedId) return state.annotations[i];
    }
    return null;
  }

  function deleteSelected() {
    if (!state.selectedId) return;
    pushUndo();
    state.annotations = state.annotations.filter(function (a) {
      return a.id !== state.selectedId;
    });
    state.selectedId = null;
    renderOverlay();
    renderAnnotationList();
    updateToolbarButtons();
  }

  function updateToolbarButtons() {
    els.undoBtn.disabled = state.undoStack.length === 0 || state.busy;
    els.redoBtn.disabled = state.redoStack.length === 0 || state.busy;
    els.deleteSelBtn.disabled = !state.selectedId || state.busy;
    els.prevPageBtn.disabled = state.currentPage <= 1 || state.busy;
    els.nextPageBtn.disabled = state.currentPage >= state.pageCount || state.busy;
    els.saveEditedPdfBtn.disabled = !state.pdfBytes || state.busy;
    els.pageIndicator.textContent = 'Page ' + state.currentPage + ' / ' + (state.pageCount || 1);
  }

  function setTool(tool) {
    state.activeTool = tool;
    var btns = els.toolModeGroup.querySelectorAll('[data-tool]');
    btns.forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-tool') === tool);
    });
    els.pdfDrawCanvas.style.cursor = tool === 'select' ? 'default' : 'crosshair';
  }

  function hexToRgba(hex, alpha) {
    var clean = String(hex || '#111827').replace('#', '');
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    var n = parseInt(clean, 16);
    var r = (n >> 16) & 255;
    var g = (n >> 8) & 255;
    var b = n & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function getAnnotationBoundsPx(anno, w, h) {
    if (anno.type === 'text') {
      var fontSize = Math.max(8, (anno.size || 18) * (w / 612));
      var textStr = anno.text || 'Text';
      var estW = Math.max(40, textStr.length * fontSize * 0.56 + 8);
      var estH = fontSize * 1.25;
      return { x: anno.x * w, y: anno.y * h - fontSize, w: estW, h: estH };
    }
    if (anno.type === 'note') {
      return { x: anno.x * w, y: anno.y * h, w: Math.max(80, (anno.w || 0.2) * w), h: Math.max(46, (anno.h || 0.1) * h) };
    }
    if (anno.type === 'draw' && anno.points && anno.points.length) {
      var minX = 1, minY = 1, maxX = 0, maxY = 0;
      anno.points.forEach(function (pt) {
        if (pt.x < minX) minX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y > maxY) maxY = pt.y;
      });
      return {
        x: minX * w - 4,
        y: minY * h - 4,
        w: Math.max(12, (maxX - minX) * w + 8),
        h: Math.max(12, (maxY - minY) * h + 8)
      };
    }
    return {
      x: Math.min(anno.x, anno.x + anno.w) * w,
      y: Math.min(anno.y, anno.y + anno.h) * h,
      w: Math.max(8, Math.abs(anno.w) * w),
      h: Math.max(8, Math.abs(anno.h) * h)
    };
  }

  function renderOverlay() {
    var canvas = els.pdfDrawCanvas;
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    var pageAnnos = state.annotations.filter(function (a) {
      return a.page === state.currentPage;
    });

    pageAnnos.forEach(function (anno) {
      ctx.save();
      var color = anno.color || '#dc2626';
      var pxScale = w / 612;

      if (anno.type === 'text') {
        var fontPx = Math.max(10, (anno.size || 18) * pxScale);
        ctx.font = '600 ' + fontPx + 'px Inter, Helvetica, Arial, sans-serif';
        ctx.fillStyle = color;
        ctx.fillText(anno.text || 'Text', anno.x * w, anno.y * h);
      } else if (anno.type === 'note') {
        var bx = anno.x * w;
        var by = anno.y * h;
        var bw = Math.max(80, (anno.w || 0.22) * w);
        var bh = Math.max(46, (anno.h || 0.1) * h);
        ctx.fillStyle = '#fef3c7';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx, by, bw, bh);
        ctx.fillStyle = '#78350f';
        var notePx = Math.max(10, Math.min(14, (anno.size || 14) * pxScale));
        ctx.font = '600 ' + notePx + 'px Inter, Helvetica, Arial, sans-serif';
        ctx.fillText((anno.text || 'Note').slice(0, 40), bx + 8, by + notePx + 8, bw - 16);
      } else if (anno.type === 'highlight') {
        ctx.fillStyle = hexToRgba(color, 0.36);
        ctx.fillRect(anno.x * w, anno.y * h, anno.w * w, anno.h * h);
      } else if (anno.type === 'rect') {
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(2, (anno.size || 18) * 0.14);
        ctx.strokeRect(anno.x * w, anno.y * h, anno.w * w, anno.h * h);
      } else if (anno.type === 'circle') {
        var cx = (anno.x + anno.w / 2) * w;
        var cy = (anno.y + anno.h / 2) * h;
        var rx = Math.max(2, Math.abs(anno.w * w) / 2);
        var ry = Math.max(2, Math.abs(anno.h * h) / 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(2, (anno.size || 18) * 0.14);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (anno.type === 'draw' && anno.points && anno.points.length > 1) {
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(2, (anno.size || 18) * 0.16);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(anno.points[0].x * w, anno.points[0].y * h);
        for (var i = 1; i < anno.points.length; i += 1) {
          ctx.lineTo(anno.points[i].x * w, anno.points[i].y * h);
        }
        ctx.stroke();
      }

      if (anno.id === state.selectedId) {
        var bounds = getAnnotationBoundsPx(anno, w, h);
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 3]);
        ctx.strokeRect(bounds.x, bounds.y, bounds.w, bounds.h);
        ctx.setLineDash([]);
        if (anno.type !== 'draw' && anno.type !== 'text') {
          ctx.fillStyle = '#2563eb';
          ctx.fillRect(bounds.x + bounds.w - 6, bounds.y + bounds.h - 6, 10, 10);
        }
      }
      ctx.restore();
    });
  }

  function renderAnnotationList() {
    els.annoCountLabel.textContent = String(state.annotations.length);
    if (!state.annotations.length) {
      els.annoList.innerHTML = '<span style="font-size:0.84rem;color:#64748b;">No annotations yet. Select a tool above and click or drag on the page.</span>';
      return;
    }
    els.annoList.innerHTML = '';
    state.annotations.forEach(function (anno) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'pdf-annotation-chip' + (anno.id === state.selectedId ? ' is-selected' : '');
      var label = anno.type.toUpperCase() + ' (p' + anno.page + ')';
      if (anno.text) label += ': ' + anno.text.slice(0, 18);
      chip.textContent = label;
      chip.addEventListener('click', function () {
        state.selectedId = anno.id;
        if (anno.page !== state.currentPage) {
          state.currentPage = anno.page;
          renderCurrentPage();
        } else {
          renderOverlay();
        }
        syncControlsFromSelection();
        renderAnnotationList();
        updateToolbarButtons();
      });
      els.annoList.appendChild(chip);
    });
  }

  function syncControlsFromSelection() {
    var sel = getSelectedAnnotation();
    if (!sel) return;
    if (typeof sel.text === 'string') els.annoTextInput.value = sel.text;
    if (sel.size) els.annoSizeInput.value = String(sel.size);
    if (sel.color) els.annoColorInput.value = sel.color;
  }

  async function renderCurrentPage() {
    if (!state.pdfJsDoc) return;
    if (state.renderTask) {
      try { state.renderTask.cancel(); } catch (e) {}
    }
    var page = await state.pdfJsDoc.getPage(state.currentPage);
    var baseVp = page.getViewport({ scale: 1 });
    var maxW = Math.min(760, Math.max(320, (els.editorStage.parentElement.clientWidth || 720) - 24));
    var scale = Math.min(1.6, maxW / baseVp.width);
    var viewport = page.getViewport({ scale: scale });

    els.pdfBaseCanvas.width = Math.round(viewport.width);
    els.pdfBaseCanvas.height = Math.round(viewport.height);
    els.pdfDrawCanvas.width = els.pdfBaseCanvas.width;
    els.pdfDrawCanvas.height = els.pdfBaseCanvas.height;

    var ctx = els.pdfBaseCanvas.getContext('2d');
    state.renderTask = page.render({ canvasContext: ctx, viewport: viewport });
    try {
      await state.renderTask.promise;
    } catch (err) {
      if (!err || err.name !== 'RenderingCancelledException') throw err;
    }
    renderOverlay();
    updateToolbarButtons();
  }

  async function loadPdfFile(file) {
    core.hideAlert(els.workspaceAlert);
    try {
      var ab = await core.validatePdfUpload(file, 100 * 1024 * 1024);
      var bytesCopy = new Uint8Array(ab.slice(0));
      var loadingTask = window.pdfjsLib.getDocument({ data: bytesCopy });
      var pdfJsDoc = await loadingTask.promise;

      state.file = file;
      state.pdfBytes = new Uint8Array(ab);
      state.pdfJsDoc = pdfJsDoc;
      state.pageCount = pdfJsDoc.numPages;
      state.currentPage = 1;
      state.annotations = [];
      state.selectedId = null;
      state.undoStack = [];
      state.redoStack = [];

      els.fileNameLabel.textContent = file.name;
      els.fileMetaLabel.textContent = core.formatBytes(file.size) + ' • ' + state.pageCount + (state.pageCount === 1 ? ' page' : ' pages');
      els.dropzone.style.display = 'none';
      els.workArea.style.display = 'block';

      renderAnnotationList();
      await renderCurrentPage();
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Could not load PDF file.', 'error');
    }
  }

  function getCanvasCoords(e) {
    var rect = els.pdfDrawCanvas.getBoundingClientRect();
    var clientX = e.touches ? e.touches[0].clientX : e.clientX;
    var clientY = e.touches ? e.touches[0].clientY : e.clientY;
    var xPx = ((clientX - rect.left) / rect.width) * els.pdfDrawCanvas.width;
    var yPx = ((clientY - rect.top) / rect.height) * els.pdfDrawCanvas.height;
    return {
      xPx: Math.max(0, Math.min(els.pdfDrawCanvas.width, xPx)),
      yPx: Math.max(0, Math.min(els.pdfDrawCanvas.height, yPx)),
      x: Math.max(0, Math.min(1, xPx / els.pdfDrawCanvas.width)),
      y: Math.max(0, Math.min(1, yPx / els.pdfDrawCanvas.height))
    };
  }

  function hitTest(xPx, yPx) {
    var w = els.pdfDrawCanvas.width;
    var h = els.pdfDrawCanvas.height;
    for (var i = state.annotations.length - 1; i >= 0; i -= 1) {
      var a = state.annotations[i];
      if (a.page !== state.currentPage) continue;
      var b = getAnnotationBoundsPx(a, w, h);
      if (xPx >= b.x - 4 && xPx <= b.x + b.w + 8 && yPx >= b.y - 4 && yPx <= b.y + b.h + 8) {
        var onHandle = a.id === state.selectedId && a.type !== 'text' && a.type !== 'draw' &&
          xPx >= b.x + b.w - 10 && yPx >= b.y + b.h - 10;
        return { anno: a, onHandle: onHandle };
      }
    }
    return null;
  }

  function onPointerDown(e) {
    if (!state.pdfJsDoc || state.busy) return;
    e.preventDefault();
    var pt = getCanvasCoords(e);

    if (state.activeTool === 'select') {
      var hit = hitTest(pt.xPx, pt.yPx);
      if (hit) {
        state.selectedId = hit.anno.id;
        syncControlsFromSelection();
        pushUndo();
        state.interaction = {
          mode: hit.onHandle ? 'resize' : 'move',
          startX: pt.x,
          startY: pt.y,
          anno: hit.anno,
          orig: JSON.parse(JSON.stringify(hit.anno))
        };
      } else {
        state.selectedId = null;
      }
      renderOverlay();
      renderAnnotationList();
      updateToolbarButtons();
      return;
    }

    pushUndo();
    var id = state.nextId++;
    var color = els.annoColorInput.value || '#dc2626';
    var size = Math.max(8, Math.min(72, Number(els.annoSizeInput.value) || 18));
    var textVal = (els.annoTextInput.value || '').trim() || (state.activeTool === 'note' ? 'Review Note' : 'Text');

    if (state.activeTool === 'text' || state.activeTool === 'note') {
      var newTextAnno = {
        id: id,
        page: state.currentPage,
        type: state.activeTool,
        x: pt.x,
        y: pt.y,
        w: state.activeTool === 'note' ? 0.24 : 0,
        h: state.activeTool === 'note' ? 0.11 : 0,
        text: textVal,
        size: size,
        color: color
      };
      state.annotations.push(newTextAnno);
      state.selectedId = id;
      renderOverlay();
      renderAnnotationList();
      updateToolbarButtons();
      return;
    }

    var created = {
      id: id,
      page: state.currentPage,
      type: state.activeTool,
      x: pt.x,
      y: pt.y,
      w: 0.01,
      h: 0.01,
      size: size,
      color: color,
      points: state.activeTool === 'draw' ? [{ x: pt.x, y: pt.y }] : undefined
    };
    state.annotations.push(created);
    state.selectedId = id;
    state.interaction = { mode: 'create', startX: pt.x, startY: pt.y, anno: created };
    renderOverlay();
    renderAnnotationList();
    updateToolbarButtons();
  }

  function onPointerMove(e) {
    if (!state.interaction) return;
    e.preventDefault();
    var pt = getCanvasCoords(e);
    var inter = state.interaction;
    var anno = inter.anno;

    if (inter.mode === 'move') {
      var dx = pt.x - inter.startX;
      var dy = pt.y - inter.startY;
      if (anno.type === 'draw' && inter.orig.points) {
        anno.points = inter.orig.points.map(function (p) {
          return { x: Math.max(0, Math.min(1, p.x + dx)), y: Math.max(0, Math.min(1, p.y + dy)) };
        });
      } else {
        anno.x = Math.max(0, Math.min(0.98, inter.orig.x + dx));
        anno.y = Math.max(0.02, Math.min(0.99, inter.orig.y + dy));
      }
    } else if (inter.mode === 'resize') {
      anno.w = Math.max(0.02, pt.x - anno.x);
      anno.h = Math.max(0.02, pt.y - anno.y);
    } else if (inter.mode === 'create') {
      if (anno.type === 'draw') {
        anno.points.push({ x: pt.x, y: pt.y });
      } else {
        anno.x = Math.min(inter.startX, pt.x);
        anno.y = Math.min(inter.startY, pt.y);
        anno.w = Math.max(0.02, Math.abs(pt.x - inter.startX));
        anno.h = Math.max(0.02, Math.abs(pt.y - inter.startY));
      }
    }
    renderOverlay();
  }

  function onPointerUp() {
    if (!state.interaction) return;
    state.interaction = null;
    renderAnnotationList();
    updateToolbarButtons();
  }

  async function saveEditedPdf() {
    if (!state.pdfBytes || state.busy) return;
    core.hideAlert(els.workspaceAlert);
    state.busy = true;
    updateToolbarButtons();
    els.saveEditedPdfBtn.textContent = 'Saving...';

    try {
      var PDFLib = await core.ensurePdfLib();
      var doc = await PDFLib.PDFDocument.load(state.pdfBytes, { ignoreEncryption: true });
      var font = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      var pages = doc.getPages();

      state.annotations.forEach(function (anno) {
        var page = pages[anno.page - 1];
        if (!page) return;
        var sz = page.getSize();
        var pw = sz.width;
        var ph = sz.height;
        var c = core.hexToRgbNormalized(anno.color || '#dc2626');
        var pdfColor = PDFLib.rgb(c.r, c.g, c.b);

        if (anno.type === 'text') {
          var fs = Math.max(8, Number(anno.size) || 18);
          page.drawText(anno.text || 'Text', {
            x: anno.x * pw,
            y: ph - anno.y * ph,
            size: fs,
            font: font,
            color: pdfColor
          });
        } else if (anno.type === 'note') {
          var nw = Math.max(90, (anno.w || 0.22) * pw);
          var nh = Math.max(40, (anno.h || 0.1) * ph);
          var nx = anno.x * pw;
          var ny = ph - (anno.y * ph) - nh;
          page.drawRectangle({
            x: nx,
            y: ny,
            width: nw,
            height: nh,
            color: PDFLib.rgb(0.996, 0.953, 0.78),
            borderColor: pdfColor,
            borderWidth: 1.5
          });
          page.drawText((anno.text || 'Note').slice(0, 60), {
            x: nx + 8,
            y: ny + nh - 16,
            size: Math.max(9, Math.min(13, Number(anno.size) || 11)),
            font: font,
            color: PDFLib.rgb(0.47, 0.21, 0.06),
            maxWidth: nw - 16
          });
        } else if (anno.type === 'highlight') {
          page.drawRectangle({
            x: anno.x * pw,
            y: ph - (anno.y + anno.h) * ph,
            width: anno.w * pw,
            height: anno.h * ph,
            color: pdfColor,
            opacity: 0.35
          });
        } else if (anno.type === 'rect') {
          page.drawRectangle({
            x: anno.x * pw,
            y: ph - (anno.y + anno.h) * ph,
            width: anno.w * pw,
            height: anno.h * ph,
            borderColor: pdfColor,
            borderWidth: Math.max(1.5, (anno.size || 18) * 0.12)
          });
        } else if (anno.type === 'circle') {
          var rx = Math.max(2, (anno.w * pw) / 2);
          var ry = Math.max(2, (anno.h * ph) / 2);
          page.drawEllipse({
            x: anno.x * pw + rx,
            y: ph - (anno.y * ph + ry),
            xScale: rx,
            yScale: ry,
            borderColor: pdfColor,
            borderWidth: Math.max(1.5, (anno.size || 18) * 0.12)
          });
        } else if (anno.type === 'draw' && anno.points && anno.points.length > 1) {
          var thick = Math.max(1.5, (anno.size || 18) * 0.14);
          for (var i = 1; i < anno.points.length; i += 1) {
            page.drawLine({
              start: { x: anno.points[i - 1].x * pw, y: ph - anno.points[i - 1].y * ph },
              end: { x: anno.points[i].x * pw, y: ph - anno.points[i].y * ph },
              thickness: thick,
              color: pdfColor
            });
          }
        }
      });

      var outBytes = await doc.save();
      var blob = new Blob([outBytes], { type: 'application/pdf' });
      core.triggerDownload(blob, core.wrapDownloadFilename(state.file.name, 'edited', '.pdf'));
      core.showAlert(els.workspaceAlert, 'Edited PDF exported with ' + state.annotations.length + ' annotation(s).', 'success');
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Failed to save edited PDF.', 'error');
    } finally {
      state.busy = false;
      els.saveEditedPdfBtn.textContent = 'Save & Download PDF';
      updateToolbarButtons();
    }
  }

  function updateSelectedProp(field, val) {
    var sel = getSelectedAnnotation();
    if (!sel) return;
    sel[field] = val;
    renderOverlay();
    renderAnnotationList();
  }

  function init() {
    core.initFaqAccordion();
    setTool('text');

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

    els.toolModeGroup.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-tool]');
      if (!btn) return;
      setTool(btn.getAttribute('data-tool'));
    });

    els.undoBtn.addEventListener('click', undo);
    els.redoBtn.addEventListener('click', redo);
    els.deleteSelBtn.addEventListener('click', deleteSelected);

    els.annoTextInput.addEventListener('input', function () {
      updateSelectedProp('text', els.annoTextInput.value);
    });
    els.annoSizeInput.addEventListener('input', function () {
      updateSelectedProp('size', Math.max(8, Math.min(72, Number(els.annoSizeInput.value) || 18)));
    });
    els.annoColorInput.addEventListener('input', function () {
      updateSelectedProp('color', els.annoColorInput.value);
    });

    els.prevPageBtn.addEventListener('click', function () {
      if (state.currentPage > 1) {
        state.currentPage -= 1;
        state.selectedId = null;
        renderCurrentPage();
        renderAnnotationList();
      }
    });
    els.nextPageBtn.addEventListener('click', function () {
      if (state.currentPage < state.pageCount) {
        state.currentPage += 1;
        state.selectedId = null;
        renderCurrentPage();
        renderAnnotationList();
      }
    });

    els.pdfDrawCanvas.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);
    els.pdfDrawCanvas.addEventListener('touchstart', onPointerDown, { passive: false });
    window.addEventListener('touchmove', onPointerMove, { passive: false });
    window.addEventListener('touchend', onPointerUp);

    els.saveEditedPdfBtn.addEventListener('click', saveEditedPdf);
  }

  init();
})();
