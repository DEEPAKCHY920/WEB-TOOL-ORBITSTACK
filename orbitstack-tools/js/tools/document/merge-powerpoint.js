/**
 * Orbitstack Tools - Merge PowerPoint Files (.pptx)
 */
(function () {
  'use strict';

  const core = window.OrbitstackDocCore;
  const pptxCore = window.OrbitstackPptxCore;
  if (!core || !pptxCore) return;

  const els = {
    workspaceCard: document.getElementById('workspaceCard'),
    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('pptxMultiInput'),
    chooseFilesBtn: document.getElementById('chooseFilesBtn'),
    addMoreBtn: document.getElementById('addMoreBtn'),
    clearQueueBtn: document.getElementById('clearQueueBtn'),
    mergedFilenameInput: document.getElementById('mergedFilenameInput'),
    filesSection: document.getElementById('filesSection'),
    filesQueueList: document.getElementById('filesQueueList'),
    queueSummaryLabel: document.getElementById('queueSummaryLabel'),
    mergePptxBtn: document.getElementById('mergePptxBtn'),
    successCard: document.getElementById('successCard'),
    resFileName: document.getElementById('resFileName'),
    resSlideCount: document.getElementById('resSlideCount'),
    resFileSize: document.getElementById('resFileSize'),
    downloadMergedBtn: document.getElementById('downloadMergedBtn'),
    mergeAnotherBtn: document.getElementById('mergeAnotherBtn'),
    alert: document.getElementById('workspaceAlert')
  };

  let queuedDecks = [];
  let mergedBlob = null;
  let mergedFileName = 'orbitstack-merged-presentation.pptx';
  let isBusy = false;

  function renderQueue() {
    els.filesQueueList.innerHTML = '';

    if (!queuedDecks.length) {
      els.dropzone.style.display = 'block';
      els.filesSection.style.display = 'none';
      els.successCard.style.display = 'none';
      return;
    }

    els.dropzone.style.display = 'none';
    els.filesSection.style.display = 'block';

    const totalSlides = queuedDecks.reduce((sum, d) => sum + d.deck.slides.length, 0);
    els.queueSummaryLabel.textContent = `${queuedDecks.length} deck${queuedDecks.length === 1 ? '' : 's'} queued • ${totalSlides} total slides`;

    queuedDecks.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = 'merge-file-card';
      li.dataset.id = item.id;

      const handle = document.createElement('span');
      handle.className = 'drag-handle';
      handle.title = 'Drag to reorder';
      handle.textContent = '⋮⋮';

      const badge = document.createElement('span');
      badge.className = 'file-order-badge';
      badge.textContent = String(idx + 1);

      const meta = document.createElement('div');
      meta.className = 'file-meta';
      const title = document.createElement('div');
      title.className = 'file-name';
      title.textContent = item.deck.fileName;
      const sub = document.createElement('div');
      sub.className = 'file-submeta';
      sub.textContent = `${item.deck.slides.length} slide${item.deck.slides.length === 1 ? '' : 's'} • ${core.formatBytes(item.deck.fileSize)}`;
      meta.appendChild(title);
      meta.appendChild(sub);

      const actions = document.createElement('div');
      actions.className = 'merge-file-actions';

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'btn-icon-action';
      upBtn.disabled = idx === 0;
      upBtn.textContent = '↑';
      upBtn.addEventListener('click', () => {
        if (idx === 0) return;
        const [moved] = queuedDecks.splice(idx, 1);
        queuedDecks.splice(idx - 1, 0, moved);
        renderQueue();
      });

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'btn-icon-action';
      downBtn.disabled = idx === queuedDecks.length - 1;
      downBtn.textContent = '↓';
      downBtn.addEventListener('click', () => {
        if (idx === queuedDecks.length - 1) return;
        const [moved] = queuedDecks.splice(idx, 1);
        queuedDecks.splice(idx + 1, 0, moved);
        renderQueue();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-icon-action delete';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', () => {
        queuedDecks = queuedDecks.filter((d) => d.id !== item.id);
        renderQueue();
      });

      actions.appendChild(upBtn);
      actions.appendChild(downBtn);
      actions.appendChild(delBtn);

      li.appendChild(handle);
      li.appendChild(badge);
      li.appendChild(meta);
      li.appendChild(actions);
      els.filesQueueList.appendChild(li);
    });
  }

  async function handleFiles(fileList) {
    if (!fileList || !fileList.length) return;
    core.hideAlert(els.alert);
    els.successCard.style.display = 'none';

    const errors = [];
    for (const file of Array.from(fileList)) {
      try {
        const deck = await pptxCore.parsePptxDeck(file);
        queuedDecks.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          deck
        });
      } catch (err) {
        errors.push(err.message);
      }
    }

    renderQueue();
    if (errors.length) {
      core.showAlert(els.alert, errors[0], 'error');
    }
  }

  function hexClean(colorStr, fallback = 'FFFFFF') {
    const clean = String(colorStr || '').replace('#', '').trim();
    return /^[0-9A-Fa-f]{6}$/.test(clean) ? clean.toUpperCase() : fallback;
  }

  async function mergePresentations() {
    core.hideAlert(els.alert);
    if (queuedDecks.length < 2) {
      core.showAlert(els.alert, 'Please upload at least 2 PPTX presentations to merge.', 'warning');
      return;
    }
    if (typeof PptxGenJS === 'undefined') {
      core.showAlert(els.alert, 'PptxGenJS library failed to load.', 'error');
      return;
    }

    isBusy = true;
    const origText = els.mergePptxBtn.textContent;
    els.mergePptxBtn.disabled = true;
    els.mergePptxBtn.textContent = 'Merging...';

    try {
      const pres = new PptxGenJS();
      const firstDeck = queuedDecks[0].deck;
      const targetW = firstDeck.widthIn || 10;
      const targetH = firstDeck.heightIn || 7.5;
      pres.defineLayout({ name: 'ORBITSTACK_MERGED', width: targetW, height: targetH });
      pres.layout = 'ORBITSTACK_MERGED';

      let totalSlides = 0;

      for (const item of queuedDecks) {
        const deck = item.deck;
        const scaleX = targetW / (deck.widthIn || targetW);
        const scaleY = targetH / (deck.heightIn || targetH);

        for (const srcSlide of deck.slides) {
          const slide = pres.addSlide();
          totalSlides++;

          if (srcSlide.background) {
            slide.background = { color: hexClean(srcSlide.background, 'FFFFFF') };
          }

          for (const el of srcSlide.elements) {
            const x = el.box.x * scaleX;
            const y = el.box.y * scaleY;
            const w = Math.max(0.1, el.box.w * scaleX);
            const h = Math.max(0.1, el.box.h * scaleY);

            if (el.type === 'image' && el.dataUri) {
              slide.addImage({ data: el.dataUri, x, y, w, h });
            } else if (el.type === 'shape') {
              const richItems = [];
              (el.paragraphs || []).forEach((p, pIdx) => {
                p.runs.forEach((r, rIdx) => {
                  richItems.push({
                    text: r.text,
                    options: {
                      fontSize: Math.max(8, Math.round(r.fontSizePt || 18)),
                      bold: Boolean(r.bold),
                      italic: Boolean(r.italic),
                      color: hexClean(r.color, '0F172A'),
                      bullet: p.isBullet && rIdx === 0 ? true : undefined,
                      align: p.align || 'left',
                      breakLine: rIdx === p.runs.length - 1 && pIdx < el.paragraphs.length - 1
                    }
                  });
                });
              });

              const shapeOpts = {
                x,
                y,
                w,
                h,
                valign: 'top',
                fill: el.fillColor ? { color: hexClean(el.fillColor) } : undefined,
                line: el.strokeColor ? { color: hexClean(el.strokeColor), pt: 1 } : undefined
              };

              if (richItems.length) {
                slide.addText(richItems, shapeOpts);
              } else if (el.fillColor || el.strokeColor) {
                const shapeType = el.shapeKind === 'ellipse' ? pres.ShapeType.ellipse : pres.ShapeType.rect;
                slide.addShape(shapeType, shapeOpts);
              }
            } else if (el.type === 'table' && el.rows.length) {
              const tableRows = el.rows.map((row) =>
                row.map((cell) => ({
                  text: cell.text || '',
                  options: cell.fill ? { fill: hexClean(cell.fill) } : {}
                }))
              );
              slide.addTable(tableRows, { x, y, w, h, border: { pt: 1, color: '94A3B8' }, fontSize: 12 });
            }
          }
        }
      }

      mergedBlob = await pres.write({ outputType: 'blob' });
      mergedFileName = core.sanitizeFilename(els.mergedFilenameInput.value, 'orbitstack-merged-presentation', '.pptx');

      els.resFileName.textContent = mergedFileName;
      els.resSlideCount.textContent = String(totalSlides);
      els.resFileSize.textContent = core.formatBytes(mergedBlob.size);
      els.successCard.style.display = 'block';
    } catch (err) {
      core.showAlert(els.alert, err.message || 'Failed to merge PowerPoint files.', 'error');
    } finally {
      isBusy = false;
      els.mergePptxBtn.disabled = false;
      els.mergePptxBtn.textContent = origText;
    }
  }

  if (typeof Sortable !== 'undefined' && els.filesQueueList) {
    new Sortable(els.filesQueueList, {
      handle: '.drag-handle',
      animation: 150,
      onEnd: () => {
        const order = Array.from(els.filesQueueList.children).map((el) => el.dataset.id);
        queuedDecks.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
        renderQueue();
      }
    });
  }

  core.setupUploadZone({
    dropzone: els.dropzone,
    container: els.workspaceCard,
    fileInput: els.fileInput,
    chooseBtn: els.chooseFilesBtn,
    addMoreBtn: els.addMoreBtn,
    isBusy: () => isBusy,
    onFiles: handleFiles
  });

  els.clearQueueBtn.addEventListener('click', () => {
    queuedDecks = [];
    mergedBlob = null;
    core.hideAlert(els.alert);
    renderQueue();
  });

  els.mergePptxBtn.addEventListener('click', mergePresentations);

  els.downloadMergedBtn.addEventListener('click', () => {
    if (mergedBlob) core.triggerDownload(mergedBlob, mergedFileName);
  });

  els.mergeAnotherBtn.addEventListener('click', () => {
    queuedDecks = [];
    mergedBlob = null;
    renderQueue();
  });

  core.initFaqAccordion();
})();
