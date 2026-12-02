/**
 * Orbitstack Tools - Merge Word Documents (.docx)
 */
(function () {
  'use strict';

  const core = window.OrbitstackDocCore;
  if (!core) return;

  const els = {
    workspaceCard: document.getElementById('workspaceCard'),
    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('docxMultiInput'),
    chooseFilesBtn: document.getElementById('chooseFilesBtn'),
    addMoreBtn: document.getElementById('addMoreBtn'),
    clearQueueBtn: document.getElementById('clearQueueBtn'),
    pageBreakCheck: document.getElementById('pageBreakBetweenDocs'),
    mergedFilenameInput: document.getElementById('mergedFilenameInput'),
    filesSection: document.getElementById('filesSection'),
    filesQueueList: document.getElementById('filesQueueList'),
    queueSummaryLabel: document.getElementById('queueSummaryLabel'),
    mergeBtn: document.getElementById('mergeBtn'),
    successCard: document.getElementById('successCard'),
    resFileName: document.getElementById('resFileName'),
    resDocCount: document.getElementById('resDocCount'),
    resFileSize: document.getElementById('resFileSize'),
    downloadMergedBtn: document.getElementById('downloadMergedBtn'),
    mergeAnotherBtn: document.getElementById('mergeAnotherBtn'),
    alert: document.getElementById('workspaceAlert')
  };

  let queuedDocs = [];
  let mergedBlob = null;
  let mergedName = 'orbitstack-merged-word.docx';
  let isBusy = false;

  async function dataUriToPngBytes(dataUri) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || 320;
        const h = img.naturalHeight || 200;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(async (blob) => {
          if (!blob) return resolve(null);
          const buf = await blob.arrayBuffer();
          const maxW = 540;
          const scale = w > maxW ? maxW / w : 1;
          resolve({
            data: new Uint8Array(buf),
            width: Math.round(w * scale),
            height: Math.round(h * scale)
          });
        }, 'image/png');
      };
      img.onerror = () => resolve(null);
      img.src = dataUri;
    });
  }

  function extractInlineRuns(node, docxLib, style = {}) {
    const { TextRun, ExternalHyperlink } = docxLib;
    const runs = [];

    node.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        if (child.nodeValue) {
          runs.push(new TextRun({
            text: child.nodeValue,
            bold: Boolean(style.bold),
            italics: Boolean(style.italics),
            underline: style.underline ? {} : undefined,
            font: style.code ? 'Consolas' : undefined
          }));
        }
        return;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) return;

      const tag = child.tagName.toLowerCase();
      if (tag === 'br') {
        runs.push(new TextRun({ break: 1 }));
        return;
      }

      const nextStyle = {
        bold: style.bold || tag === 'strong' || tag === 'b',
        italics: style.italics || tag === 'em' || tag === 'i',
        underline: style.underline || tag === 'u',
        code: style.code || tag === 'code'
      };

      if (tag === 'a' && child.getAttribute('href')) {
        const href = child.getAttribute('href');
        if (/^https?:/i.test(href)) {
          const innerRuns = extractInlineRuns(child, docxLib, nextStyle);
          if (innerRuns.length) {
            runs.push(new ExternalHyperlink({ link: href, children: innerRuns }));
            return;
          }
        }
      }

      runs.push(...extractInlineRuns(child, docxLib, nextStyle));
    });

    return runs;
  }

  async function htmlFragmentToDocxChildren(html, docxLib) {
    const { Paragraph, HeadingLevel, TextRun, Table, TableRow, TableCell, WidthType, ImageRun } = docxLib;
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
    const root = doc.body.firstElementChild;
    const children = [];

    const headingMap = {
      h1: HeadingLevel.HEADING_1,
      h2: HeadingLevel.HEADING_2,
      h3: HeadingLevel.HEADING_3,
      h4: HeadingLevel.HEADING_4
    };

    async function processElement(el, listType = null, listLevel = 0) {
      const tag = el.tagName ? el.tagName.toLowerCase() : '';

      if (headingMap[tag]) {
        children.push(new Paragraph({
          heading: headingMap[tag],
          children: extractInlineRuns(el, docxLib)
        }));
        return;
      }

      if (tag === 'ul' || tag === 'ol') {
        for (const li of Array.from(el.children)) {
          if (li.tagName.toLowerCase() === 'li') {
            const runs = [];
            Array.from(li.childNodes).forEach((n) => {
              if (n.nodeType === Node.TEXT_NODE && n.nodeValue) {
                runs.push(new TextRun({ text: n.nodeValue }));
              } else if (n.nodeType === Node.ELEMENT_NODE && !['ul', 'ol'].includes(n.tagName.toLowerCase())) {
                runs.push(...extractInlineRuns(n, docxLib));
              }
            });
            children.push(new Paragraph({
              children: runs.length ? runs : [new TextRun('')],
              bullet: tag === 'ul' ? { level: listLevel } : undefined,
              numbering: tag === 'ol' ? { reference: 'orbitstack-numbering', level: listLevel } : undefined
            }));
            for (const sub of Array.from(li.children)) {
              const subTag = sub.tagName.toLowerCase();
              if (subTag === 'ul' || subTag === 'ol') {
                await processElement(sub, subTag, Math.min(3, listLevel + 1));
              }
            }
          }
        }
        return;
      }

      if (tag === 'table') {
        const trs = Array.from(el.querySelectorAll('tr'));
        if (!trs.length) return;
        const rows = trs.map((tr) => {
          const cells = Array.from(tr.children).map((cellEl) => {
            const isHeader = cellEl.tagName.toLowerCase() === 'th';
            return new TableCell({
              children: [new Paragraph({
                children: extractInlineRuns(cellEl, docxLib, { bold: isHeader })
              })]
            });
          });
          return new TableRow({ children: cells });
        });
        children.push(new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows
        }));
        children.push(new Paragraph({ text: '' }));
        return;
      }

      if (tag === 'img' && el.getAttribute('src')) {
        const converted = await dataUriToPngBytes(el.getAttribute('src'));
        if (converted) {
          children.push(new Paragraph({
            children: [new ImageRun({
              data: converted.data,
              transformation: { width: converted.width, height: converted.height }
            })]
          }));
        }
        return;
      }

      // Paragraph or generic wrapper
      const childImages = Array.from(el.querySelectorAll('img'));
      if (childImages.length && tag === 'p') {
        for (const imgEl of childImages) {
          await processElement(imgEl);
        }
        const textRuns = extractInlineRuns(el, docxLib);
        if (textRuns.length) children.push(new Paragraph({ children: textRuns }));
        return;
      }

      if (tag === 'p' || tag === 'blockquote' || tag === 'pre') {
        const runs = extractInlineRuns(el, docxLib, { code: tag === 'pre' });
        children.push(new Paragraph({ children: runs.length ? runs : [new TextRun('')] }));
        return;
      }

      for (const child of Array.from(el.children)) {
        await processElement(child, listType, listLevel);
      }
    }

    if (root) {
      for (const child of Array.from(root.children)) {
        await processElement(child);
      }
    }

    if (!children.length) {
      children.push(new Paragraph({ text: '' }));
    }
    return children;
  }

  function renderQueue() {
    els.filesQueueList.innerHTML = '';

    if (!queuedDocs.length) {
      els.dropzone.style.display = 'block';
      els.filesSection.style.display = 'none';
      els.successCard.style.display = 'none';
      return;
    }

    els.dropzone.style.display = 'none';
    els.filesSection.style.display = 'block';
    els.queueSummaryLabel.textContent = `${queuedDocs.length} DOCX document${queuedDocs.length === 1 ? '' : 's'} queued`;

    queuedDocs.forEach((item, idx) => {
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
      title.textContent = item.name;
      const sub = document.createElement('div');
      sub.className = 'file-submeta';
      sub.textContent = core.formatBytes(item.size);
      meta.appendChild(title);
      meta.appendChild(sub);

      const actions = document.createElement('div');
      actions.className = 'merge-file-actions';

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'btn-icon-action';
      upBtn.title = 'Move Up';
      upBtn.disabled = idx === 0;
      upBtn.textContent = '↑';
      upBtn.addEventListener('click', () => {
        if (idx === 0) return;
        const [moved] = queuedDocs.splice(idx, 1);
        queuedDocs.splice(idx - 1, 0, moved);
        renderQueue();
      });

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'btn-icon-action';
      downBtn.title = 'Move Down';
      downBtn.disabled = idx === queuedDocs.length - 1;
      downBtn.textContent = '↓';
      downBtn.addEventListener('click', () => {
        if (idx === queuedDocs.length - 1) return;
        const [moved] = queuedDocs.splice(idx, 1);
        queuedDocs.splice(idx + 1, 0, moved);
        renderQueue();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-icon-action delete';
      delBtn.title = 'Remove';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', () => {
        queuedDocs = queuedDocs.filter((d) => d.id !== item.id);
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
        const { arrayBuffer } = await core.validateOfficeArchive(file, 'docx');
        queuedDocs.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          size: file.size,
          arrayBuffer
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

  async function mergeQueuedDocs() {
    core.hideAlert(els.alert);
    if (queuedDocs.length < 2) {
      core.showAlert(els.alert, 'Please upload at least 2 DOCX documents to merge.', 'warning');
      return;
    }
    if (typeof mammoth === 'undefined' || typeof docx === 'undefined') {
      core.showAlert(els.alert, 'Required Word processing libraries are not loaded.', 'error');
      return;
    }

    isBusy = true;
    const origText = els.mergeBtn.textContent;
    els.mergeBtn.disabled = true;
    els.mergeBtn.textContent = 'Merging...';

    try {
      const combinedChildren = [];
      const addPageBreak = els.pageBreakCheck.checked;

      for (let i = 0; i < queuedDocs.length; i++) {
        const item = queuedDocs[i];
        const result = await mammoth.convertToHtml(
          { arrayBuffer: item.arrayBuffer },
          { styleMap: ['u => u'] }
        );
        const blocks = await htmlFragmentToDocxChildren(result.value || '', docx);

        if (i > 0 && addPageBreak) {
          combinedChildren.push(new docx.Paragraph({ children: [new docx.PageBreak()] }));
        }
        combinedChildren.push(...blocks);
      }

      const outDoc = new docx.Document({
        numbering: {
          config: [{
            reference: 'orbitstack-numbering',
            levels: [
              { level: 0, format: docx.LevelFormat.DECIMAL, text: '%1.', alignment: docx.AlignmentType.START },
              { level: 1, format: docx.LevelFormat.LOWER_LETTER, text: '%2)', alignment: docx.AlignmentType.START },
              { level: 2, format: docx.LevelFormat.LOWER_ROMAN, text: '%3.', alignment: docx.AlignmentType.START }
            ]
          }]
        },
        sections: [{ children: combinedChildren }]
      });

      mergedBlob = await docx.Packer.toBlob(outDoc);
      mergedName = core.sanitizeFilename(els.mergedFilenameInput.value, 'orbitstack-merged-word', '.docx');

      els.resFileName.textContent = mergedName;
      els.resDocCount.textContent = String(queuedDocs.length);
      els.resFileSize.textContent = core.formatBytes(mergedBlob.size);
      els.successCard.style.display = 'block';
    } catch (err) {
      core.showAlert(els.alert, err.message || 'Failed to merge Word documents.', 'error');
    } finally {
      isBusy = false;
      els.mergeBtn.disabled = false;
      els.mergeBtn.textContent = origText;
    }
  }

  if (typeof Sortable !== 'undefined' && els.filesQueueList) {
    new Sortable(els.filesQueueList, {
      handle: '.drag-handle',
      animation: 150,
      onEnd: () => {
        const order = Array.from(els.filesQueueList.children).map((el) => el.dataset.id);
        queuedDocs.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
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
    queuedDocs = [];
    mergedBlob = null;
    core.hideAlert(els.alert);
    renderQueue();
  });

  els.mergeBtn.addEventListener('click', mergeQueuedDocs);

  els.downloadMergedBtn.addEventListener('click', () => {
    if (mergedBlob) core.triggerDownload(mergedBlob, mergedName);
  });

  els.mergeAnotherBtn.addEventListener('click', () => {
    queuedDocs = [];
    mergedBlob = null;
    renderQueue();
  });

  core.initFaqAccordion();
})();
