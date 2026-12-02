/**
 * Orbitstack Tools - Markdown Editor & Exporter
 */
(function () {
  'use strict';

  const core = window.OrbitstackDocCore;
  if (!core) return;

  const SAMPLE_MARKDOWN = `# Orbitstack Markdown Editor

Write **GitHub-flavored Markdown** with live sanitized preview and one-click export to \`.md\`, \`.html\`, or \`.pdf\`.

## Features
- Live XSS-safe preview powered by Marked.js + DOMPurify
- Formatting toolbar for headings, code blocks, links, and tables
- 100% browser-only privacy

## Quick Table Example

| Format | Extension | Local Export |
| :--- | :--- | :--- |
| Markdown | \`.md\` | Instant |
| Web Page | \`.html\` | Styled HTML5 |
| Document | \`.pdf\` | Multi-page A4 |

\`\`\`js
console.log("Orbitstack Document Tools - 100% Client-Side");
\`\`\`
`;

  const els = {
    alert: document.getElementById('workspaceAlert'),
    fileInput: document.getElementById('mdFileInput'),
    uploadMdBtn: document.getElementById('uploadMdBtn'),
    copyMdBtn: document.getElementById('copyMdBtn'),
    copyHtmlBtn: document.getElementById('copyHtmlBtn'),
    downloadMdBtn: document.getElementById('downloadMdBtn'),
    downloadHtmlBtn: document.getElementById('downloadHtmlBtn'),
    downloadPdfBtn: document.getElementById('downloadPdfBtn'),
    resetSampleBtn: document.getElementById('resetSampleBtn'),
    toolbar: document.getElementById('mdToolbar'),
    inputArea: document.getElementById('mdInputArea'),
    previewArea: document.getElementById('mdPreviewArea'),
    wordCount: document.getElementById('mdWordCount'),
    charCount: document.getElementById('mdCharCount'),
    readTime: document.getElementById('mdReadTime')
  };

  let currentBaseName = 'orbitstack-notes';
  let currentSanitizedHtml = '';

  function renderMarkdown() {
    const md = els.inputArea.value || '';
    if (typeof marked !== 'undefined') {
      marked.setOptions({ gfm: true, breaks: true });
      const rawHtml = marked.parse(md);
      currentSanitizedHtml = core.sanitizeHtml(rawHtml);
    } else {
      currentSanitizedHtml = `<pre>${core.escapeHtml(md)}</pre>`;
    }

    els.previewArea.innerHTML = currentSanitizedHtml || '<p style="color: var(--text-muted);">Start typing Markdown to preview...</p>';

    const words = md.trim() ? md.trim().split(/\s+/).length : 0;
    els.wordCount.textContent = words.toLocaleString();
    els.charCount.textContent = md.length.toLocaleString();
    els.readTime.textContent = `${Math.max(1, Math.ceil(words / 200))} min`;
  }

  function insertSnippet(action) {
    const ta = els.inputArea;
    const start = ta.selectionStart || 0;
    const end = ta.selectionEnd || 0;
    const selected = ta.value.slice(start, end);

    const snippets = {
      h1: { prefix: '# ', suffix: '', placeholder: 'Heading 1' },
      h2: { prefix: '## ', suffix: '', placeholder: 'Heading 2' },
      bold: { prefix: '**', suffix: '**', placeholder: 'bold text' },
      italic: { prefix: '*', suffix: '*', placeholder: 'italic text' },
      code: { prefix: '`', suffix: '`', placeholder: 'code' },
      codeblock: { prefix: '\n```\n', suffix: '\n```\n', placeholder: 'console.log("hello");' },
      link: { prefix: '[', suffix: '](https://tools.orbitstack.in)', placeholder: 'Link text' },
      quote: { prefix: '> ', suffix: '', placeholder: 'Quoted insight' },
      ul: { prefix: '- ', suffix: '', placeholder: 'List item' },
      table: { prefix: '\n| Column 1 | Column 2 |\n| :--- | :--- |\n| Value 1 | Value 2 |\n', suffix: '', placeholder: '' }
    };

    const spec = snippets[action];
    if (!spec) return;

    const mid = selected || spec.placeholder;
    const inserted = spec.prefix + mid + spec.suffix;
    ta.setRangeText(inserted, start, end, 'select');
    ta.focus();
    renderMarkdown();
  }

  function buildHtmlDocument() {
    return [
      '<!DOCTYPE html>',
      '<html lang="en">',
      '<head>',
      '  <meta charset="UTF-8">',
      '  <meta name="viewport" content="width=device-width, initial-scale=1.0">',
      `  <title>${core.escapeHtml(currentBaseName)}</title>`,
      '  <style>',
      '    body { font-family: system-ui, -apple-system, sans-serif; max-width: 820px; margin: 40px auto; padding: 0 24px; line-height: 1.7; color: #1e293b; }',
      '    pre { background: #f1f5f9; padding: 14px; border-radius: 6px; overflow-x: auto; }',
      '    code { background: #eff6ff; padding: 2px 5px; border-radius: 4px; }',
      '    pre code { background: transparent; padding: 0; }',
      '    table { width: 100%; border-collapse: collapse; margin: 1em 0; }',
      '    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }',
      '    blockquote { border-left: 4px solid #2563eb; margin: 1em 0; padding-left: 14px; color: #475569; }',
      '  </style>',
      '</head>',
      '<body>',
      currentSanitizedHtml,
      '</body>',
      '</html>'
    ].join('\n');
  }

  async function exportPdf() {
    core.hideAlert(els.alert);
    if (!els.inputArea.value.trim()) {
      core.showAlert(els.alert, 'Write some Markdown before exporting to PDF.', 'warning');
      return;
    }
    if (typeof html2canvas === 'undefined' || !window.jspdf) {
      core.showAlert(els.alert, 'PDF export libraries failed to load.', 'error');
      return;
    }

    const originalText = els.downloadPdfBtn.textContent;
    els.downloadPdfBtn.disabled = true;
    els.downloadPdfBtn.textContent = 'Generating PDF...';

    const container = document.createElement('div');
    container.style.cssText = 'position:fixed; left:-9999px; top:0; width:760px; padding:36px; background:#ffffff; color:#0f172a; font-family:Inter,Arial,sans-serif; font-size:14px; line-height:1.65;';
    container.className = 'doc-rendered-preview';
    container.innerHTML = currentSanitizedHtml;
    document.body.appendChild(container);

    try {
      const canvas = await html2canvas(container, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 12;
      const printW = pageW - margin * 2;
      const imgH = (canvas.height * printW) / canvas.width;
      const imgData = canvas.toDataURL('image/png');

      let yOffset = 0;
      const printableH = pageH - margin * 2;
      let pageIdx = 0;

      while (yOffset < imgH) {
        if (pageIdx > 0) pdf.addPage();
        pdf.addImage(imgData, 'PNG', margin, margin - yOffset, printW, imgH);
        yOffset += printableH;
        pageIdx++;
      }

      pdf.save(core.sanitizeFilename(currentBaseName, 'markdown-document', '.pdf'));
    } catch (err) {
      core.showAlert(els.alert, err.message || 'Failed to generate PDF.', 'error');
    } finally {
      document.body.removeChild(container);
      els.downloadPdfBtn.disabled = false;
      els.downloadPdfBtn.textContent = originalText;
    }
  }

  els.toolbar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-md]');
    if (btn) insertSnippet(btn.dataset.md);
  });

  els.uploadMdBtn.addEventListener('click', () => els.fileInput.click());
  els.fileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    els.fileInput.value = '';
    if (!file) return;
    if (file.size === 0) {
      core.showAlert(els.alert, `"${file.name}" is empty (0 bytes).`, 'error');
      return;
    }
    currentBaseName = file.name.replace(/\.(md|markdown|txt)$/i, '') || 'document';
    els.inputArea.value = await file.text();
    renderMarkdown();
  });

  els.resetSampleBtn.addEventListener('click', () => {
    currentBaseName = 'orbitstack-notes';
    els.inputArea.value = SAMPLE_MARKDOWN;
    renderMarkdown();
  });

  els.inputArea.addEventListener('input', renderMarkdown);

  els.copyMdBtn.addEventListener('click', () => {
    core.copyText(els.inputArea.value, 'Markdown copied!');
  });
  els.copyHtmlBtn.addEventListener('click', () => {
    core.copyText(currentSanitizedHtml, 'HTML copied!');
  });

  els.downloadMdBtn.addEventListener('click', () => {
    const blob = new Blob([els.inputArea.value], { type: 'text/markdown;charset=utf-8' });
    core.triggerDownload(blob, core.sanitizeFilename(currentBaseName, 'notes', '.md'));
  });

  els.downloadHtmlBtn.addEventListener('click', () => {
    const blob = new Blob([buildHtmlDocument()], { type: 'text/html;charset=utf-8' });
    core.triggerDownload(blob, core.sanitizeFilename(currentBaseName, 'notes', '.html'));
  });

  els.downloadPdfBtn.addEventListener('click', exportPdf);

  els.inputArea.value = SAMPLE_MARKDOWN;
  renderMarkdown();
  core.initFaqAccordion();
})();
