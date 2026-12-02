/**
 * Orbitstack Tools - Excel to PDF Converter
 */
(function () {
  'use strict';

  const core = window.OrbitstackDocCore;
  if (!core) return;

  const els = {
    workspaceCard: document.getElementById('workspaceCard'),
    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('xlsxFileInput'),
    chooseFileBtn: document.getElementById('chooseFileBtn'),
    changeFileBtn: document.getElementById('changeFileBtn'),
    alert: document.getElementById('workspaceAlert'),
    workbookSection: document.getElementById('workbookSection'),
    fileNameLabel: document.getElementById('fileNameLabel'),
    fileMetaLabel: document.getElementById('fileMetaLabel'),
    sheetSelect: document.getElementById('sheetSelect'),
    paperSizeSelect: document.getElementById('paperSizeSelect'),
    orientationSelect: document.getElementById('orientationSelect'),
    exportPdfBtn: document.getElementById('exportPdfBtn'),
    previewStatsLabel: document.getElementById('previewStatsLabel'),
    previewTableWrap: document.getElementById('previewTableWrap')
  };

  let currentWorkbook = null;
  let currentFileName = 'workbook.xlsx';

  function getSheetRows(sheetName) {
    if (!currentWorkbook) return [];
    const sheet = currentWorkbook.Sheets[sheetName];
    if (!sheet) return [];
    const aoa = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    return aoa.filter((row) => row.some((cell) => String(cell).trim() !== ''));
  }

  function renderPreview() {
    if (!currentWorkbook) return;
    const selected = els.sheetSelect.value;
    const targetSheet = selected === '__ALL__' ? currentWorkbook.SheetNames[0] : selected;
    const rows = getSheetRows(targetSheet);

    if (!rows.length) {
      els.previewStatsLabel.textContent = `${targetSheet}: 0 non-empty rows`;
      els.previewTableWrap.innerHTML = `<p style="padding: 16px; color: var(--text-muted); font-size: 0.9rem;">Worksheet "${core.escapeHtml(targetSheet)}" has no cell data.</p>`;
      return;
    }

    const maxCols = rows.reduce((m, r) => Math.max(m, r.length), 0);
    const maxPreview = Math.min(rows.length, 100);
    els.previewStatsLabel.textContent = `${targetSheet}: ${rows.length} rows × ${maxCols} cols`;

    let html = '<table class="doc-data-table"><thead><tr>';
    for (let c = 0; c < maxCols; c++) {
      html += `<th>${core.escapeHtml(rows[0][c] !== undefined ? rows[0][c] : '')}</th>`;
    }
    html += '</tr></thead><tbody>';
    for (let r = 1; r < maxPreview; r++) {
      html += '<tr>';
      for (let c = 0; c < maxCols; c++) {
        html += `<td>${core.escapeHtml(rows[r][c] !== undefined ? rows[r][c] : '')}</td>`;
      }
      html += '</tr>';
    }
    html += '</tbody></table>';
    els.previewTableWrap.innerHTML = html;
  }

  async function handleFiles(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    core.hideAlert(els.alert);

    try {
      currentWorkbook = await core.readExcelWorkbook(file);
      currentFileName = file.name;

      els.fileNameLabel.textContent = file.name;
      els.fileMetaLabel.textContent = `${core.formatBytes(file.size)} • ${currentWorkbook.SheetNames.length} worksheet${currentWorkbook.SheetNames.length === 1 ? '' : 's'}`;

      els.sheetSelect.innerHTML = '<option value="__ALL__">All Worksheets</option>';
      currentWorkbook.SheetNames.forEach((name) => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        els.sheetSelect.appendChild(opt);
      });

      els.dropzone.style.display = 'none';
      els.workbookSection.style.display = 'block';
      renderPreview();
    } catch (err) {
      core.showAlert(els.alert, err.message || 'Unable to parse Excel workbook.', 'error');
    }
  }

  function exportToPdf() {
    core.hideAlert(els.alert);
    if (!currentWorkbook) return;
    if (!window.jspdf || typeof window.jspdf.jsPDF !== 'function') {
      core.showAlert(els.alert, 'jsPDF library failed to load.', 'error');
      return;
    }

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({
      orientation: els.orientationSelect.value,
      unit: 'mm',
      format: els.paperSizeSelect.value
    });

    if (typeof pdf.autoTable !== 'function') {
      core.showAlert(els.alert, 'jsPDF-AutoTable plugin failed to load.', 'error');
      return;
    }

    const targetSheets = els.sheetSelect.value === '__ALL__'
      ? currentWorkbook.SheetNames
      : [els.sheetSelect.value];

    let renderedAny = false;

    targetSheets.forEach((sheetName) => {
      const rows = getSheetRows(sheetName);
      if (!rows.length) return;

      if (renderedAny) pdf.addPage();
      renderedAny = true;

      const maxCols = rows.reduce((m, r) => Math.max(m, r.length), 0);
      const padRow = (r) => Array.from({ length: maxCols }, (_, idx) => (r[idx] !== undefined ? String(r[idx]) : ''));
      const head = [padRow(rows[0])];
      const body = rows.slice(1).map(padRow);

      pdf.setFontSize(12);
      pdf.setTextColor(15, 23, 42);
      pdf.text(`${sheetName}`, 14, 15);

      pdf.autoTable({
        head,
        body,
        startY: 20,
        theme: 'grid',
        styles: { fontSize: maxCols > 8 ? 7.5 : 9, cellPadding: 2.5, overflow: 'linebreak' },
        headStyles: { fillColor: [37, 99, 235], textColor: 255, fontStyle: 'bold' },
        margin: { top: 18, left: 12, right: 12, bottom: 14 }
      });
    });

    if (!renderedAny) {
      core.showAlert(els.alert, 'Selected worksheet(s) contain no cell data to export.', 'warning');
      return;
    }

    const outName = core.sanitizeFilename(currentFileName.replace(/\.(xlsx|xls|xlsm)$/i, ''), 'excel-export', '.pdf');
    pdf.save(outName);
  }

  core.setupUploadZone({
    dropzone: els.dropzone,
    container: els.workspaceCard,
    fileInput: els.fileInput,
    chooseBtn: els.chooseFileBtn,
    addMoreBtn: els.changeFileBtn,
    onFiles: handleFiles
  });

  els.sheetSelect.addEventListener('change', renderPreview);
  els.exportPdfBtn.addEventListener('click', exportToPdf);

  core.initFaqAccordion();
})();
