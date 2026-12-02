/**
 * Orbitstack Tools - PDF to TXT Converter
 */
(function () {
  'use strict';

  const core = window.OrbitstackPdfCore;
  if (!core) return;
  core.initFaqAccordion();
  core.ensurePdfJsWorker();

  const els = {
    workspaceCard: document.getElementById('workspaceCard'),
    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('pdfFileInput'),
    chooseFileBtn: document.getElementById('chooseFileBtn'),
    changeFileBtn: document.getElementById('changeFileBtn'),
    alert: document.getElementById('workspaceAlert'),
    progressBox: document.getElementById('progressBox'),
    progressText: document.getElementById('progressText'),
    progressStep: document.getElementById('progressStep'),
    progressFill: document.getElementById('progressFill'),
    resultWorkspace: document.getElementById('resultWorkspace'),
    fileNameLabel: document.getElementById('fileNameLabel'),
    fileMetaLabel: document.getElementById('fileMetaLabel'),
    statPages: document.getElementById('statPages'),
    statWords: document.getElementById('statWords'),
    statLines: document.getElementById('statLines'),
    statChars: document.getElementById('statChars'),
    pageBreakCheck: document.getElementById('pageBreakMarkersCheck'),
    copyBtn: document.getElementById('copyTxtBtn'),
    downloadBtn: document.getElementById('downloadTxtBtn'),
    outputArea: document.getElementById('txtOutputArea')
  };

  let extractedPages = [];
  let currentFileName = 'document.pdf';

  function setProgress(pct, msg, step) {
    els.progressBox.style.display = 'block';
    els.progressText.textContent = msg;
    els.progressStep.textContent = step || `${Math.round(pct)}%`;
    els.progressFill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  }

  function updateStats(text) {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const lines = text ? text.split(/\r?\n/).length : 0;
    els.statWords.textContent = words.toLocaleString();
    els.statLines.textContent = lines.toLocaleString();
    els.statChars.textContent = text.length.toLocaleString();
  }

  function rebuildTextOutput() {
    const useBreaks = els.pageBreakCheck.checked;
    const parts = extractedPages.map((p) => {
      if (!useBreaks) return p.text;
      return `--- Page ${p.pageNum} ---\n${p.text}`;
    });
    const finalTxt = parts.join('\n\n').trim();
    els.outputArea.value = finalTxt;
    updateStats(finalTxt);
  }

  function extractStructuredLines(textContent) {
    const items = textContent.items || [];
    if (!items.length) return '';

    const lines = [];
    let curLine = [];
    let lastY = null;

    items.forEach((item) => {
      const str = item.str || '';
      const y = item.transform ? item.transform[5] : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        lines.push(curLine.join(' ').replace(/\s+/g, ' ').trim());
        curLine = [];
      }
      if (str.trim()) curLine.push(str);
      if (item.hasEOL) {
        lines.push(curLine.join(' ').replace(/\s+/g, ' ').trim());
        curLine = [];
        lastY = null;
      } else if (y !== null) {
        lastY = y;
      }
    });

    if (curLine.length) {
      lines.push(curLine.join(' ').replace(/\s+/g, ' ').trim());
    }
    return lines.filter(Boolean).join('\n');
  }

  async function handleFiles(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    core.hideAlert(els.alert);

    try {
      if (typeof pdfjsLib === 'undefined') {
        throw new Error('PDF.js library failed to load. Please refresh and try again.');
      }
      core.ensurePdfJsWorker();
      const buffer = await core.validatePdfUpload(file, 100 * 1024 * 1024);

      els.dropzone.style.display = 'none';
      els.resultWorkspace.style.display = 'none';
      setProgress(10, 'Opening PDF document...', 'Loading');

      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
      const pdfDoc = await loadingTask.promise;
      const numPages = pdfDoc.numPages;

      extractedPages = [];
      for (let i = 1; i <= numPages; i++) {
        setProgress((i / numPages) * 100, `Extracting text from page ${i} of ${numPages}...`, `${i} / ${numPages}`);
        const page = await pdfDoc.getPage(i);
        const content = await page.getTextContent();
        extractedPages.push({ pageNum: i, text: extractStructuredLines(content) });
      }

      els.progressBox.style.display = 'none';
      currentFileName = file.name;
      els.fileNameLabel.textContent = file.name;
      els.fileMetaLabel.textContent = `${core.formatBytes(file.size)} • ${numPages} page${numPages === 1 ? '' : 's'}`;
      els.statPages.textContent = String(numPages);

      rebuildTextOutput();
      els.resultWorkspace.style.display = 'block';

      if (!extractedPages.some((p) => p.text.trim().length > 0)) {
        core.showAlert(els.alert, 'No selectable text was found in this PDF (it may contain scanned page images without an OCR text layer).', 'info');
      }
    } catch (err) {
      els.progressBox.style.display = 'none';
      els.dropzone.style.display = 'block';
      const msg = String(err?.name || '').includes('Password')
        ? 'This PDF is password-protected. Unlock it first using Orbitstack Unlock PDF.'
        : (err?.message || 'Unable to read PDF document.');
      core.showAlert(els.alert, msg, 'error');
    }
  }

  core.setupUploadZone({
    dropzone: els.dropzone,
    container: els.workspaceCard,
    fileInput: els.fileInput,
    chooseBtn: els.chooseFileBtn,
    addMoreBtn: els.changeFileBtn,
    onFiles: handleFiles
  });

  els.pageBreakCheck.addEventListener('change', rebuildTextOutput);
  els.outputArea.addEventListener('input', () => updateStats(els.outputArea.value));

  els.copyBtn.addEventListener('click', async () => {
    if (!els.outputArea.value) return;
    try {
      await navigator.clipboard.writeText(els.outputArea.value);
      if (window.showToast) window.showToast('Extracted text copied!', 'success', 2200);
    } catch (_) {
      core.showAlert(els.alert, 'Clipboard copy blocked. Select text and press Ctrl+C.', 'warning');
    }
  });

  els.downloadBtn.addEventListener('click', () => {
    const outName = core.wrapDownloadFilename(currentFileName, 'extracted', '.txt');
    const blob = new Blob([els.outputArea.value], { type: 'text/plain;charset=utf-8' });
    core.triggerDownload(blob, outName);
  });
})();
