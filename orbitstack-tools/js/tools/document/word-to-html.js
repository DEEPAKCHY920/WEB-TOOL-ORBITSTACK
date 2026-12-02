/**
 * Orbitstack Tools - Word to HTML Converter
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
    outputSection: document.getElementById('outputSection'),
    fileNameLabel: document.getElementById('fileNameLabel'),
    fileMetaLabel: document.getElementById('fileMetaLabel'),
    fullDocWrapperCheck: document.getElementById('fullDocWrapperCheck'),
    copyHtmlBtn: document.getElementById('copyHtmlBtn'),
    downloadHtmlBtn: document.getElementById('downloadHtmlBtn'),
    htmlVisualPreview: document.getElementById('htmlVisualPreview'),
    htmlSourceOutput: document.getElementById('htmlSourceOutput'),
    htmlByteCount: document.getElementById('htmlByteCount')
  };

  let sanitizedFragment = '';
  let currentFileName = 'document.docx';

  function buildFullDocument(bodyHtml, titleText) {
    const safeTitle = core.escapeHtml(titleText.replace(/\.docx?$/i, '') || 'Document');
    return [
      '<!DOCTYPE html>',
      '<html lang="en">',
      '<head>',
      '  <meta charset="UTF-8">',
      '  <meta name="viewport" content="width=device-width, initial-scale=1.0">',
      `  <title>${safeTitle}</title>`,
      '  <style>',
      '    body { font-family: system-ui, -apple-system, sans-serif; max-width: 820px; margin: 40px auto; padding: 0 20px; line-height: 1.65; color: #1e293b; }',
      '    table { border-collapse: collapse; width: 100%; margin: 1.2em 0; }',
      '    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }',
      '    img { max-width: 100%; height: auto; }',
      '  </style>',
      '</head>',
      '<body>',
      bodyHtml,
      '</body>',
      '</html>'
    ].join('\n');
  }

  function updateSourceView() {
    const out = els.fullDocWrapperCheck.checked
      ? buildFullDocument(sanitizedFragment, currentFileName)
      : sanitizedFragment;
    els.htmlSourceOutput.value = out;
    els.htmlByteCount.textContent = `${out.length.toLocaleString()} chars`;
  }

  async function handleFiles(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    core.hideAlert(els.alert);

    try {
      const { arrayBuffer } = await core.validateOfficeArchive(file, 'docx');
      if (typeof mammoth === 'undefined') {
        throw new Error('Mammoth.js library failed to load.');
      }

      const result = await mammoth.convertToHtml(
        { arrayBuffer },
        { styleMap: ['u => u'] }
      );
      sanitizedFragment = core.sanitizeHtml(result.value || '');
      currentFileName = file.name;

      els.fileNameLabel.textContent = file.name;
      els.fileMetaLabel.textContent = core.formatBytes(file.size);
      els.htmlVisualPreview.innerHTML = sanitizedFragment || '<p style="color: var(--text-muted);">No visible content extracted from this DOCX.</p>';
      els.dropzone.style.display = 'none';
      els.outputSection.style.display = 'block';
      updateSourceView();
    } catch (err) {
      core.showAlert(els.alert, err.message || 'Unable to convert Word file to HTML.', 'error');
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

  els.fullDocWrapperCheck.addEventListener('change', updateSourceView);

  els.copyHtmlBtn.addEventListener('click', () => {
    if (!els.htmlSourceOutput.value) return;
    core.copyText(els.htmlSourceOutput.value, 'HTML source copied to clipboard!');
  });

  els.downloadHtmlBtn.addEventListener('click', () => {
    const outName = core.sanitizeFilename(currentFileName.replace(/\.docx?$/i, ''), 'converted-document', '.html');
    const blob = new Blob([els.htmlSourceOutput.value], { type: 'text/html;charset=utf-8' });
    core.triggerDownload(blob, outName);
  });

  core.initFaqAccordion();
})();
