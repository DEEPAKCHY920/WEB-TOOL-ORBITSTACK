/**
 * Orbitstack Tools - Word to TXT Converter
 */
(function () {
  'use strict';

  const core = window.OrbitstackDocCore;
  if (!core) return;

  const els = {
    workspaceCard: document.getElementById('workspaceCard'),
    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('docxFileInput'),
    chooseFileBtn: document.getElementById('chooseFileBtn'),
    changeFileBtn: document.getElementById('changeFileBtn'),
    alert: document.getElementById('workspaceAlert'),
    editorSection: document.getElementById('editorSection'),
    fileNameLabel: document.getElementById('fileNameLabel'),
    fileMetaLabel: document.getElementById('fileMetaLabel'),
    statWords: document.getElementById('statWords'),
    statLines: document.getElementById('statLines'),
    statChars: document.getElementById('statChars'),
    collapseCheck: document.getElementById('collapseBlankLinesCheck'),
    copyBtn: document.getElementById('copyTxtBtn'),
    downloadBtn: document.getElementById('downloadTxtBtn'),
    outputArea: document.getElementById('txtOutputArea')
  };

  let rawExtractedText = '';
  let currentFileName = 'document.docx';

  function updateStats(text) {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const lines = text ? text.split(/\r?\n/).length : 0;
    els.statWords.textContent = words.toLocaleString();
    els.statLines.textContent = lines.toLocaleString();
    els.statChars.textContent = text.length.toLocaleString();
  }

  function applyFormatting() {
    const formatted = els.collapseCheck.checked
      ? rawExtractedText.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
      : rawExtractedText.replace(/\r\n/g, '\n');
    els.outputArea.value = formatted;
    updateStats(formatted);
  }

  async function handleFiles(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    core.hideAlert(els.alert);

    try {
      const { arrayBuffer } = await core.validateOfficeArchive(file, 'docx');
      if (typeof mammoth === 'undefined') {
        throw new Error('Mammoth.js library failed to load. Check your connection and reload.');
      }

      const result = await mammoth.extractRawText({ arrayBuffer });
      rawExtractedText = String(result.value || '');
      currentFileName = file.name;

      els.fileNameLabel.textContent = file.name;
      els.fileMetaLabel.textContent = core.formatBytes(file.size);
      els.dropzone.style.display = 'none';
      els.editorSection.style.display = 'block';

      applyFormatting();

      if (!rawExtractedText.trim()) {
        core.showAlert(els.alert, 'This DOCX archive was parsed successfully, but it contains no readable plain text.', 'info');
      }
    } catch (err) {
      core.showAlert(els.alert, err.message || 'Unable to extract text from the uploaded Word file.', 'error');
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

  els.collapseCheck.addEventListener('change', applyFormatting);
  els.outputArea.addEventListener('input', () => updateStats(els.outputArea.value));

  els.copyBtn.addEventListener('click', () => {
    if (!els.outputArea.value) return;
    core.copyText(els.outputArea.value, 'Plain text copied to clipboard!');
  });

  els.downloadBtn.addEventListener('click', () => {
    const text = els.outputArea.value;
    const outName = core.sanitizeFilename(currentFileName.replace(/\.docx?$/i, ''), 'extracted-text', '.txt');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    core.triggerDownload(blob, outName);
  });

  core.initFaqAccordion();
})();
