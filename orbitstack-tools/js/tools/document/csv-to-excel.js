/**
 * Orbitstack Tools - CSV to Excel Converter
 */
(function () {
  'use strict';

  const core = window.OrbitstackDocCore;
  if (!core) return;

  const els = {
    workspaceCard: document.getElementById('workspaceCard'),
    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('csvFileInput'),
    chooseFileBtn: document.getElementById('chooseFileBtn'),
    loadSampleBtn: document.getElementById('loadSampleCsvBtn'),
    alert: document.getElementById('workspaceAlert'),
    delimiterSelect: document.getElementById('delimiterSelect'),
    sheetNameInput: document.getElementById('sheetNameInput'),
    downloadXlsxBtn: document.getElementById('downloadXlsxBtn'),
    csvInputArea: document.getElementById('csvInputArea'),
    csvSourceLabel: document.getElementById('csvSourceLabel'),
    previewStatsLabel: document.getElementById('previewStatsLabel'),
    tablePreviewWrapper: document.getElementById('tablePreviewWrapper')
  };

  let currentFileBase = 'orbitstack-spreadsheet';

  function parseCsvText(rawText, selectedDelimiter) {
    const cleaned = String(rawText || '').replace(/^\uFEFF/, '');
    if (!cleaned.trim()) return [];

    let delimiter = selectedDelimiter === 'tab' ? '\t' : selectedDelimiter;
    if (delimiter === 'auto') {
      const sampleLine = cleaned.split(/\r?\n/).find((l) => l.trim().length > 0) || '';
      const counts = {
        ',': (sampleLine.match(/,/g) || []).length,
        ';': (sampleLine.match(/;/g) || []).length,
        '\t': (sampleLine.match(/\t/g) || []).length,
        '|': (sampleLine.match(/\|/g) || []).length
      };
      delimiter = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
      if (counts[delimiter] === 0) delimiter = ',';
    }

    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;

    for (let i = 0; i < cleaned.length; i++) {
      const ch = cleaned[i];
      const next = cleaned[i + 1];

      if (ch === '"') {
        if (inQuotes && next === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (!inQuotes && ch === delimiter) {
        row.push(cell);
        cell = '';
      } else if (!inQuotes && (ch === '\n' || ch === '\r')) {
        if (ch === '\r' && next === '\n') i++;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }

    if (cell.length > 0 || row.length > 0) {
      row.push(cell);
      rows.push(row);
    }

    // Remove trailing empty line if present
    while (rows.length && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') {
      rows.pop();
    }

    return rows;
  }

  function renderPreview() {
    core.hideAlert(els.alert);
    const rows = parseCsvText(els.csvInputArea.value, els.delimiterSelect.value);
    if (!rows.length) {
      els.previewStatsLabel.textContent = '0 rows × 0 cols';
      els.tablePreviewWrapper.innerHTML = '<p style="padding: 18px; color: var(--text-muted); font-size: 0.9rem;">Upload a CSV file or enter CSV data to see a formatted table preview.</p>';
      return [];
    }

    const colCount = rows.reduce((max, r) => Math.max(max, r.length), 0);
    els.previewStatsLabel.textContent = `${rows.length.toLocaleString()} rows × ${colCount} cols`;

    const maxPreview = Math.min(rows.length, 100);
    let html = '<table class="doc-data-table"><thead><tr>';
    for (let c = 0; c < colCount; c++) {
      const val = rows[0][c] !== undefined ? rows[0][c] : `Col ${c + 1}`;
      html += `<th>${core.escapeHtml(val)}</th>`;
    }
    html += '</tr></thead><tbody>';

    for (let r = 1; r < maxPreview; r++) {
      html += '<tr>';
      for (let c = 0; c < colCount; c++) {
        html += `<td>${core.escapeHtml(rows[r][c] !== undefined ? rows[r][c] : '')}</td>`;
      }
      html += '</tr>';
    }
    html += '</tbody></table>';
    if (rows.length > 100) {
      html += `<p style="padding: 10px 12px; font-size: 0.8rem; color: var(--text-muted);">Showing first 100 of ${rows.length.toLocaleString()} rows. All rows are included in the downloaded Excel file.</p>`;
    }

    els.tablePreviewWrapper.innerHTML = html;
    return rows;
  }

  async function handleFiles(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    core.hideAlert(els.alert);

    if (file.size === 0) {
      core.showAlert(els.alert, `"${file.name}" is empty (0 bytes).`, 'error');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      core.showAlert(els.alert, `"${file.name}" exceeds the 50 MB size limit.`, 'error');
      return;
    }

    const lower = file.name.toLowerCase();
    if (!/\.(csv|tsv|txt)$/i.test(lower)) {
      core.showAlert(els.alert, `"${file.name}" is not a valid CSV, TSV, or TXT file.`, 'error');
      return;
    }

    try {
      const text = await file.text();
      currentFileBase = file.name.replace(/\.(csv|tsv|txt)$/i, '') || 'spreadsheet';
      els.csvSourceLabel.textContent = `${file.name} (${core.formatBytes(file.size)})`;
      els.csvInputArea.value = text;
      renderPreview();
    } catch (err) {
      core.showAlert(els.alert, 'Unable to read CSV file contents.', 'error');
    }
  }

  core.setupUploadZone({
    dropzone: els.dropzone,
    container: els.workspaceCard,
    fileInput: els.fileInput,
    chooseBtn: els.chooseFileBtn,
    onFiles: handleFiles
  });

  els.loadSampleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    currentFileBase = 'sample-sales-report';
    els.csvSourceLabel.textContent = 'Sample CSV loaded';
    els.csvInputArea.value = [
      'OrderID,Customer,Plan,AmountUSD,Country,Status',
      'ORD-1001,Aarav Sharma,Pro Annual,149,India,Paid',
      'ORD-1002,Maya Lin,Team Monthly,49,Singapore,Paid',
      'ORD-1003,Lucas Meyer,Pro Monthly,19,Germany,Pending',
      'ORD-1004,Elena Novak,Enterprise,499,Poland,Paid'
    ].join('\n');
    renderPreview();
  });

  els.csvInputArea.addEventListener('input', renderPreview);
  els.delimiterSelect.addEventListener('change', renderPreview);

  els.downloadXlsxBtn.addEventListener('click', () => {
    core.hideAlert(els.alert);
    if (typeof XLSX === 'undefined') {
      core.showAlert(els.alert, 'SheetJS library is not loaded. Please reload and try again.', 'error');
      return;
    }
    const rows = parseCsvText(els.csvInputArea.value, els.delimiterSelect.value);
    if (!rows.length) {
      core.showAlert(els.alert, 'Please upload a CSV file or enter CSV data before downloading.', 'warning');
      return;
    }

    const safeSheet = (els.sheetNameInput.value || 'Sheet1').replace(/[\\/?*\[\]:]/g, '').slice(0, 31) || 'Sheet1';
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, safeSheet);

    const wbOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbOut], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const outName = core.sanitizeFilename(currentFileBase, 'orbitstack-excel', '.xlsx');
    core.triggerDownload(blob, outName);
  });

  core.initFaqAccordion();
})();
