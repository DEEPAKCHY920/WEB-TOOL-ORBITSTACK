/**
 * Orbitstack Tools - Merge Excel Files (.xlsx)
 */
(function () {
  'use strict';

  const core = window.OrbitstackDocCore;
  if (!core) return;

  const els = {
    workspaceCard: document.getElementById('workspaceCard'),
    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('xlsxMultiInput'),
    chooseFilesBtn: document.getElementById('chooseFilesBtn'),
    addMoreBtn: document.getElementById('addMoreBtn'),
    clearAllBtn: document.getElementById('clearAllBtn'),
    mergeModeSelect: document.getElementById('mergeModeSelect'),
    outputFileInput: document.getElementById('outputFileInput'),
    mergeWorkWrap: document.getElementById('mergeWorkWrap'),
    sheetSelectionList: document.getElementById('sheetSelectionList'),
    mergeSummaryLabel: document.getElementById('mergeSummaryLabel'),
    mergeXlsxBtn: document.getElementById('mergeXlsxBtn'),
    alert: document.getElementById('workspaceAlert')
  };

  let sheetItems = [];

  function sanitizeSheetTabName(raw, usedSet) {
    let base = String(raw || 'Sheet').replace(/[\\/?*\[\]:]/g, '').trim() || 'Sheet';
    base = base.slice(0, 31);
    let candidate = base;
    let counter = 2;
    while (usedSet.has(candidate.toLowerCase())) {
      const suffix = `_${counter}`;
      candidate = base.slice(0, Math.max(1, 31 - suffix.length)) + suffix;
      counter++;
    }
    usedSet.add(candidate.toLowerCase());
    return candidate;
  }

  function renderSheets() {
    els.sheetSelectionList.innerHTML = '';

    if (!sheetItems.length) {
      els.dropzone.style.display = 'block';
      els.mergeWorkWrap.style.display = 'none';
      return;
    }

    els.dropzone.style.display = 'none';
    els.mergeWorkWrap.style.display = 'block';

    const selectedCount = sheetItems.filter((s) => s.selected).length;
    els.mergeSummaryLabel.textContent = `${selectedCount} of ${sheetItems.length} worksheets selected`;

    sheetItems.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'doc-sheet-item';

      const top = document.createElement('label');
      top.className = 'doc-sheet-item-top';
      top.style.cursor = 'pointer';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = item.selected;
      cb.addEventListener('change', () => {
        item.selected = cb.checked;
        const count = sheetItems.filter((s) => s.selected).length;
        els.mergeSummaryLabel.textContent = `${count} of ${sheetItems.length} worksheets selected`;
      });

      const title = document.createElement('span');
      title.textContent = `${item.fileName} -> ${item.originalName}`;

      top.appendChild(cb);
      top.appendChild(title);

      const meta = document.createElement('div');
      meta.className = 'doc-file-meta';
      meta.textContent = `${item.rowCount} rows × ${item.colCount} cols`;

      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.className = 'field-input';
      nameInput.style.height = '34px';
      nameInput.style.fontSize = '0.82rem';
      nameInput.maxLength = 31;
      nameInput.value = item.targetName;
      nameInput.placeholder = 'Target sheet name';
      nameInput.addEventListener('input', () => {
        item.targetName = nameInput.value;
      });

      card.appendChild(top);
      card.appendChild(meta);
      card.appendChild(nameInput);
      els.sheetSelectionList.appendChild(card);
    });
  }

  async function handleFiles(fileList) {
    if (!fileList || !fileList.length) return;
    core.hideAlert(els.alert);

    const errors = [];
    for (const file of Array.from(fileList)) {
      try {
        const wb = await core.readExcelWorkbook(file);
        wb.SheetNames.forEach((sheetName) => {
          const ws = wb.Sheets[sheetName];
          const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
          const colCount = rows.reduce((m, r) => Math.max(m, r.length), 0);
          sheetItems.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            fileName: file.name,
            originalName: sheetName,
            targetName: sheetName,
            selected: true,
            sheet: ws,
            rows,
            rowCount: rows.length,
            colCount
          });
        });
      } catch (err) {
        errors.push(err.message);
      }
    }

    renderSheets();
    if (errors.length) {
      core.showAlert(els.alert, errors[0], 'error');
    }
  }

  function exportMergedWorkbook() {
    core.hideAlert(els.alert);
    const chosen = sheetItems.filter((s) => s.selected);
    if (!chosen.length) {
      core.showAlert(els.alert, 'Select at least one worksheet to merge.', 'warning');
      return;
    }

    const mode = els.mergeModeSelect.value;
    const outWb = XLSX.utils.book_new();

    if (mode === 'append') {
      const combinedRows = [];
      let baseHeaderKey = null;

      chosen.forEach((item, idx) => {
        if (!item.rows.length) return;
        const headerKey = JSON.stringify(item.rows[0].map((v) => String(v).trim()));
        if (idx === 0) {
          baseHeaderKey = headerKey;
          combinedRows.push(...item.rows);
        } else if (baseHeaderKey && headerKey === baseHeaderKey) {
          combinedRows.push(...item.rows.slice(1));
        } else {
          combinedRows.push(...item.rows);
        }
      });

      const ws = XLSX.utils.aoa_to_sheet(combinedRows);
      XLSX.utils.book_append_sheet(outWb, ws, 'Combined_Data');
    } else {
      const usedNames = new Set();
      chosen.forEach((item) => {
        const tabName = sanitizeSheetTabName(item.targetName || item.originalName, usedNames);
        const cloned = XLSX.utils.aoa_to_sheet(item.rows);
        XLSX.utils.book_append_sheet(outWb, cloned, tabName);
      });
    }

    const outArr = XLSX.write(outWb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([outArr], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const filename = core.sanitizeFilename(els.outputFileInput.value, 'orbitstack-merged-workbook', '.xlsx');
    core.triggerDownload(blob, filename);
  }

  core.setupUploadZone({
    dropzone: els.dropzone,
    container: els.workspaceCard,
    fileInput: els.fileInput,
    chooseBtn: els.chooseFilesBtn,
    addMoreBtn: els.addMoreBtn,
    onFiles: handleFiles
  });

  els.clearAllBtn.addEventListener('click', () => {
    sheetItems = [];
    core.hideAlert(els.alert);
    renderSheets();
  });

  els.mergeXlsxBtn.addEventListener('click', exportMergedWorkbook);

  core.initFaqAccordion();
})();
