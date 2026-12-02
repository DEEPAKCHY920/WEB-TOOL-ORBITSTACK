/**
 * Orbitstack Tools - Remove Duplicate Lines
 */
(function () {
  'use strict';

  const core = window.OrbitstackDocCore;
  if (!core) return;

  const els = {
    alert: document.getElementById('workspaceAlert'),
    fileInput: document.getElementById('txtFileInput'),
    uploadFileBtn: document.getElementById('uploadFileBtn'),
    sampleBtn: document.getElementById('sampleBtn'),
    dedupeBtn: document.getElementById('dedupeBtn'),
    clearInputBtn: document.getElementById('clearInputBtn'),
    copyOutputBtn: document.getElementById('copyOutputBtn'),
    downloadOutputBtn: document.getElementById('downloadOutputBtn'),
    caseSensitiveCheck: document.getElementById('caseSensitiveCheck'),
    trimLinesCheck: document.getElementById('trimLinesCheck'),
    removeEmptyCheck: document.getElementById('removeEmptyCheck'),
    sortOrderSelect: document.getElementById('sortOrderSelect'),
    inputArea: document.getElementById('inputTextArea'),
    outputArea: document.getElementById('outputTextArea'),
    statOriginal: document.getElementById('statOriginal'),
    statUnique: document.getElementById('statUnique'),
    statRemoved: document.getElementById('statRemoved')
  };

  let currentFileBase = 'unique-lines';

  function deduplicateLines() {
    core.hideAlert(els.alert);
    const raw = els.inputArea.value;
    if (!raw.length) {
      els.outputArea.value = '';
      els.statOriginal.textContent = '0';
      els.statUnique.textContent = '0';
      els.statRemoved.textContent = '0';
      return;
    }

    const lines = raw.replace(/\r\n/g, '\n').split('\n');
    const caseSensitive = els.caseSensitiveCheck.checked;
    const trimLines = els.trimLinesCheck.checked;
    const removeEmpty = els.removeEmptyCheck.checked;
    const sortOrder = els.sortOrderSelect.value;

    const seen = new Set();
    const unique = [];

    lines.forEach((rawLine) => {
      const processed = trimLines ? rawLine.trim() : rawLine;
      if (removeEmpty && processed.trim() === '') {
        return;
      }
      const key = caseSensitive ? processed : processed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(processed);
      }
    });

    if (sortOrder === 'asc') {
      unique.sort((a, b) => a.localeCompare(b));
    } else if (sortOrder === 'desc') {
      unique.sort((a, b) => b.localeCompare(a));
    }

    els.outputArea.value = unique.join('\n');
    els.statOriginal.textContent = lines.length.toLocaleString();
    els.statUnique.textContent = unique.length.toLocaleString();
    els.statRemoved.textContent = Math.max(0, lines.length - unique.length).toLocaleString();
  }

  els.uploadFileBtn.addEventListener('click', () => els.fileInput.click());
  els.fileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    els.fileInput.value = '';
    if (!file) return;
    if (file.size === 0) {
      core.showAlert(els.alert, `"${file.name}" is empty (0 bytes).`, 'error');
      return;
    }
    currentFileBase = `${file.name.replace(/\.[^.]+$/, '')}-unique`;
    els.inputArea.value = await file.text();
    deduplicateLines();
  });

  els.sampleBtn.addEventListener('click', () => {
    els.inputArea.value = [
      'apple@example.com',
      'banana@example.com',
      'APPLE@example.com',
      '  banana@example.com  ',
      '',
      'cherry@example.com',
      'apple@example.com',
      'date@example.com'
    ].join('\n');
    deduplicateLines();
  });

  els.clearInputBtn.addEventListener('click', () => {
    els.inputArea.value = '';
    deduplicateLines();
  });

  els.dedupeBtn.addEventListener('click', deduplicateLines);
  els.inputArea.addEventListener('input', deduplicateLines);
  els.caseSensitiveCheck.addEventListener('change', deduplicateLines);
  els.trimLinesCheck.addEventListener('change', deduplicateLines);
  els.removeEmptyCheck.addEventListener('change', deduplicateLines);
  els.sortOrderSelect.addEventListener('change', deduplicateLines);

  els.copyOutputBtn.addEventListener('click', () => {
    if (!els.outputArea.value) return;
    core.copyText(els.outputArea.value, 'Unique lines copied!');
  });

  els.downloadOutputBtn.addEventListener('click', () => {
    if (!els.outputArea.value) {
      core.showAlert(els.alert, 'No unique lines available to download.', 'warning');
      return;
    }
    const outName = core.sanitizeFilename(currentFileBase, 'unique-lines', '.txt');
    const blob = new Blob([els.outputArea.value], { type: 'text/plain;charset=utf-8' });
    core.triggerDownload(blob, outName);
  });

  core.initFaqAccordion();
})();
