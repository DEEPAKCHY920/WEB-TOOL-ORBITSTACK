/**
 * Orbitstack Tools - Compare Word Documents (.docx)
 */
(function () {
  'use strict';

  const core = window.OrbitstackDocCore;
  if (!core) return;

  const els = {
    docAInput: document.getElementById('docAInput'),
    docBInput: document.getElementById('docBInput'),
    dropzoneA: document.getElementById('dropzoneA'),
    dropzoneB: document.getElementById('dropzoneB'),
    chooseABtn: document.getElementById('chooseABtn'),
    chooseBBtn: document.getElementById('chooseBBtn'),
    docAMeta: document.getElementById('docAMeta'),
    docBMeta: document.getElementById('docBMeta'),
    alert: document.getElementById('workspaceAlert'),
    modeSelect: document.getElementById('compareModeSelect'),
    ignoreCaseCheck: document.getElementById('ignoreCaseCheck'),
    compareDocsBtn: document.getElementById('compareDocsBtn'),
    copyReportBtn: document.getElementById('copyReportBtn'),
    downloadReportBtn: document.getElementById('downloadReportBtn'),
    compareResultWrap: document.getElementById('compareResultWrap'),
    statAdded: document.getElementById('statAdded'),
    statRemoved: document.getElementById('statRemoved'),
    statUnchanged: document.getElementById('statUnchanged'),
    diffViewer: document.getElementById('docDiffViewer')
  };

  const docs = { a: null, b: null };
  let lastReportText = '';

  async function loadDoc(slot, fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    core.hideAlert(els.alert);

    try {
      const { arrayBuffer } = await core.validateOfficeArchive(file, 'docx');
      if (typeof mammoth === 'undefined') {
        throw new Error('Mammoth.js failed to load.');
      }
      const res = await mammoth.extractRawText({ arrayBuffer });
      docs[slot] = {
        name: file.name,
        text: String(res.value || '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
      };
      const metaEl = slot === 'a' ? els.docAMeta : els.docBMeta;
      metaEl.textContent = `${file.name} (${core.formatBytes(file.size)})`;

      if (docs.a && docs.b) {
        runComparison();
      }
    } catch (err) {
      core.showAlert(els.alert, err.message || 'Unable to read DOCX file.', 'error');
    }
  }

  function runComparison() {
    core.hideAlert(els.alert);
    if (!docs.a || !docs.b) {
      core.showAlert(els.alert, 'Please upload both Original (A) and Revised (B) Word documents.', 'warning');
      return;
    }
    if (typeof Diff === 'undefined') {
      core.showAlert(els.alert, 'jsdiff library failed to load.', 'error');
      return;
    }

    const mode = els.modeSelect.value;
    const ignoreCase = els.ignoreCaseCheck.checked;
    let added = 0;
    let removed = 0;
    let unchanged = 0;
    const reportLines = [
      `Orbitstack Word Document Comparison`,
      `Original (A): ${docs.a.name}`,
      `Revised  (B): ${docs.b.name}`,
      `--------------------------------------------------`
    ];

    els.diffViewer.innerHTML = '';

    if (mode === 'words') {
      const parts = Diff.diffWords(docs.a.text, docs.b.text, { ignoreCase });
      const wrap = document.createElement('div');
      wrap.style.padding = '16px';
      wrap.style.whiteSpace = 'pre-wrap';

      parts.forEach((part) => {
        const count = part.value.trim() ? part.value.trim().split(/\s+/).length : 0;
        const span = document.createElement('span');
        span.textContent = part.value;
        if (part.added) {
          added += count || 1;
          span.style.background = 'rgba(22, 163, 74, 0.2)';
          span.style.color = '#166534';
          span.style.fontWeight = '700';
          reportLines.push(`[+ADDED] ${part.value}`);
        } else if (part.removed) {
          removed += count || 1;
          span.style.background = 'rgba(239, 68, 68, 0.2)';
          span.style.color = '#991B1B';
          span.style.textDecoration = 'line-through';
          reportLines.push(`[-REMOVED] ${part.value}`);
        } else {
          unchanged += count;
          reportLines.push(part.value);
        }
        wrap.appendChild(span);
      });

      els.diffViewer.appendChild(wrap);
      els.statAdded.textContent = `+${added} words added`;
      els.statRemoved.textContent = `-${removed} words removed`;
      els.statUnchanged.textContent = `${unchanged} words unchanged`;
    } else {
      const parts = Diff.diffLines(docs.a.text, docs.b.text, { ignoreCase });
      parts.forEach((part) => {
        const lines = part.value.replace(/\n$/, '').split('\n');
        lines.forEach((line) => {
          const row = document.createElement('div');
          row.className = 'doc-diff-line';

          const sign = document.createElement('span');
          sign.className = 'doc-diff-sign';

          const body = document.createElement('span');
          body.textContent = line;

          if (part.added) {
            added++;
            row.classList.add('is-add');
            sign.textContent = '+';
            reportLines.push(`+ ${line}`);
          } else if (part.removed) {
            removed++;
            row.classList.add('is-del');
            sign.textContent = '-';
            reportLines.push(`- ${line}`);
          } else {
            unchanged++;
            sign.textContent = ' ';
            reportLines.push(`  ${line}`);
          }

          row.appendChild(sign);
          row.appendChild(body);
          els.diffViewer.appendChild(row);
        });
      });

      els.statAdded.textContent = `+${added} lines added`;
      els.statRemoved.textContent = `-${removed} lines removed`;
      els.statUnchanged.textContent = `${unchanged} lines unchanged`;
    }

    lastReportText = reportLines.join('\n');
    els.compareResultWrap.style.display = 'block';
  }

  core.setupUploadZone({
    dropzone: els.dropzoneA,
    container: els.dropzoneA,
    fileInput: els.docAInput,
    chooseBtn: els.chooseABtn,
    onFiles: (files) => loadDoc('a', files)
  });

  core.setupUploadZone({
    dropzone: els.dropzoneB,
    container: els.dropzoneB,
    fileInput: els.docBInput,
    chooseBtn: els.chooseBBtn,
    onFiles: (files) => loadDoc('b', files)
  });

  els.compareDocsBtn.addEventListener('click', runComparison);
  els.modeSelect.addEventListener('change', () => {
    if (docs.a && docs.b) runComparison();
  });
  els.ignoreCaseCheck.addEventListener('change', () => {
    if (docs.a && docs.b) runComparison();
  });

  els.copyReportBtn.addEventListener('click', () => {
    if (!lastReportText) return;
    core.copyText(lastReportText, 'Comparison diff copied!');
  });

  els.downloadReportBtn.addEventListener('click', () => {
    if (!lastReportText) {
      core.showAlert(els.alert, 'Compare two DOCX documents before downloading a report.', 'warning');
      return;
    }
    const blob = new Blob([lastReportText], { type: 'text/plain;charset=utf-8' });
    core.triggerDownload(blob, 'orbitstack-word-comparison.txt');
  });

  core.initFaqAccordion();
})();
