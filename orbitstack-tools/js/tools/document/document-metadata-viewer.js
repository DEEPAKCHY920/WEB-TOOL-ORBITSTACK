/**
 * Orbitstack Tools - Document Metadata Viewer
 */
(function () {
  'use strict';

  const core = window.OrbitstackDocCore;
  if (!core) return;

  const els = {
    workspaceCard: document.getElementById('workspaceCard'),
    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('metaFileInput'),
    chooseFileBtn: document.getElementById('chooseFileBtn'),
    inspectAnotherBtn: document.getElementById('inspectAnotherBtn'),
    alert: document.getElementById('workspaceAlert'),
    metaResultsWrap: document.getElementById('metaResultsWrap'),
    metaFormatBadge: document.getElementById('metaFormatBadge'),
    metaFileName: document.getElementById('metaFileName'),
    metaFileSummary: document.getElementById('metaFileSummary'),
    metaTableBody: document.getElementById('metaTableBody'),
    copyJsonBtn: document.getElementById('copyJsonBtn'),
    downloadJsonBtn: document.getElementById('downloadJsonBtn')
  };

  let currentReport = null;

  function readXmlTagText(doc, localName) {
    if (!doc) return null;
    const all = doc.getElementsByTagName('*');
    for (let i = 0; i < all.length; i++) {
      if (all[i].localName === localName) {
        const txt = (all[i].textContent || '').trim();
        if (txt) return txt;
      }
    }
    return null;
  }

  function formatDateSafe(d) {
    if (!d) return null;
    try {
      const date = d instanceof Date ? d : new Date(d);
      if (Number.isNaN(date.getTime())) return String(d);
      return date.toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC');
    } catch (_) {
      return String(d);
    }
  }

  function renderRows(file, formatLabel, rows) {
    currentReport = {
      fileName: file.name,
      fileSizeBytes: file.size,
      fileSizeFormatted: core.formatBytes(file.size),
      format: formatLabel,
      properties: rows.reduce((acc, item) => {
        acc[item.key] = item.value === null || item.value === undefined || item.value === '' ? null : item.value;
        return acc;
      }, {})
    };

    els.metaFormatBadge.textContent = formatLabel;
    els.metaFileName.textContent = file.name;
    els.metaFileSummary.textContent = `${core.formatBytes(file.size)} • Last modified ${formatDateSafe(file.lastModified) || 'Unknown'}`;

    els.metaTableBody.innerHTML = '';
    rows.forEach((item) => {
      const tr = document.createElement('tr');
      const th = document.createElement('td');
      th.style.fontWeight = '700';
      th.textContent = item.label;

      const td = document.createElement('td');
      if (item.value === null || item.value === undefined || item.value === '') {
        td.innerHTML = '<span class="doc-meta-unavailable">Unavailable (not present in file)</span>';
      } else {
        td.textContent = String(item.value);
      }

      tr.appendChild(th);
      tr.appendChild(td);
      els.metaTableBody.appendChild(tr);
    });

    els.dropzone.style.display = 'none';
    els.metaResultsWrap.style.display = 'block';
  }

  async function inspectOffice(file, kind) {
    const { zip } = await core.validateOfficeArchive(file, kind);
    const parser = new DOMParser();

    const coreFile = zip.file('docProps/core.xml');
    const appFile = zip.file('docProps/app.xml');
    const coreDoc = coreFile ? parser.parseFromString(await coreFile.async('text'), 'application/xml') : null;
    const appDoc = appFile ? parser.parseFromString(await appFile.async('text'), 'application/xml') : null;

    const allKeys = Object.keys(zip.files);
    const rows = [
      { key: 'title', label: 'Title', value: readXmlTagText(coreDoc, 'title') },
      { key: 'subject', label: 'Subject', value: readXmlTagText(coreDoc, 'subject') },
      { key: 'creator', label: 'Author / Creator', value: readXmlTagText(coreDoc, 'creator') },
      { key: 'lastModifiedBy', label: 'Last Modified By', value: readXmlTagText(coreDoc, 'lastModifiedBy') },
      { key: 'keywords', label: 'Keywords', value: readXmlTagText(coreDoc, 'keywords') },
      { key: 'description', label: 'Description', value: readXmlTagText(coreDoc, 'description') },
      { key: 'created', label: 'Created Timestamp', value: formatDateSafe(readXmlTagText(coreDoc, 'created')) },
      { key: 'modified', label: 'Modified Timestamp', value: formatDateSafe(readXmlTagText(coreDoc, 'modified')) },
      { key: 'revision', label: 'Revision', value: readXmlTagText(coreDoc, 'revision') },
      { key: 'application', label: 'Creator Application', value: readXmlTagText(appDoc, 'Application') },
      { key: 'company', label: 'Company', value: readXmlTagText(appDoc, 'Company') },
      { key: 'pages', label: 'Pages', value: readXmlTagText(appDoc, 'Pages') },
      { key: 'words', label: 'Words', value: readXmlTagText(appDoc, 'Words') },
      { key: 'slides', label: 'Slides', value: readXmlTagText(appDoc, 'Slides') },
      { key: 'mediaCount', label: 'Embedded Media Assets', value: String(allKeys.filter((k) => /\/media\//i.test(k)).length) },
      { key: 'archiveEntries', label: 'OpenXML Internal Files', value: String(allKeys.length) }
    ];

    renderRows(file, kind.toUpperCase(), rows);
  }

  async function inspectPdf(file) {
    if (file.size === 0) throw new Error(`"${file.name}" is empty (0 bytes).`);
    const bytes = await file.arrayBuffer();
    if (!core.hasPdfHeader(bytes)) {
      throw new Error(`"${file.name}" is missing the %PDF- header and appears invalid.`);
    }
    if (typeof PDFLib === 'undefined') {
      throw new Error('pdf-lib library failed to load.');
    }
    const pdfDoc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
    const pageCount = pdfDoc.getPageCount();
    const firstPage = pageCount > 0 ? pdfDoc.getPage(0).getSize() : null;
    const dims = firstPage ? `${Math.round(firstPage.width)} × ${Math.round(firstPage.height)} pt` : null;

    const rows = [
      { key: 'title', label: 'Title', value: pdfDoc.getTitle() || null },
      { key: 'author', label: 'Author', value: pdfDoc.getAuthor() || null },
      { key: 'subject', label: 'Subject', value: pdfDoc.getSubject() || null },
      { key: 'keywords', label: 'Keywords', value: pdfDoc.getKeywords() || null },
      { key: 'creator', label: 'Creator Application', value: pdfDoc.getCreator() || null },
      { key: 'producer', label: 'PDF Producer', value: pdfDoc.getProducer() || null },
      { key: 'creationDate', label: 'Creation Date', value: formatDateSafe(pdfDoc.getCreationDate()) },
      { key: 'modificationDate', label: 'Modification Date', value: formatDateSafe(pdfDoc.getModificationDate()) },
      { key: 'pageCount', label: 'Page Count', value: String(pageCount) },
      { key: 'firstPageSize', label: 'First Page Dimensions', value: dims },
      { key: 'encrypted', label: 'Encrypted', value: pdfDoc.isEncrypted ? 'Yes' : 'No' }
    ];

    renderRows(file, 'PDF', rows);
  }

  async function inspectText(file, ext) {
    if (file.size === 0) throw new Error(`"${file.name}" is empty (0 bytes).`);
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const hasBom = bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
    const text = new TextDecoder('utf-8').decode(bytes);
    const lines = text.replace(/\r\n/g, '\n').split('\n').length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;

    const rows = [
      { key: 'encoding', label: 'Detected Encoding', value: hasBom ? 'UTF-8 with BOM' : 'UTF-8 / ASCII' },
      { key: 'lines', label: 'Line Count', value: String(lines) },
      { key: 'words', label: 'Word Count', value: String(words) },
      { key: 'characters', label: 'Character Count', value: String(text.length) },
      { key: 'lineEndings', label: 'Line Endings', value: /\r\n/.test(text) ? 'CRLF (Windows)' : /\n/.test(text) ? 'LF (Unix)' : 'Single line' }
    ];

    renderRows(file, ext.toUpperCase(), rows);
  }

  async function handleFiles(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    core.hideAlert(els.alert);

    const extMatch = file.name.toLowerCase().match(/\.([a-z0-9]+)$/);
    const ext = extMatch ? extMatch[1] : '';

    try {
      if (ext === 'docx' || ext === 'xlsx' || ext === 'pptx') {
        await inspectOffice(file, ext);
      } else if (ext === 'pdf') {
        await inspectPdf(file);
      } else if (ext === 'txt' || ext === 'md' || ext === 'csv') {
        await inspectText(file, ext);
      } else {
        throw new Error(`Unsupported format ".${ext || 'unknown'}". Supported: DOCX, XLSX, PPTX, PDF, TXT, MD, CSV.`);
      }
    } catch (err) {
      core.showAlert(els.alert, err.message || 'Unable to inspect file metadata.', 'error');
    }
  }

  core.setupUploadZone({
    dropzone: els.dropzone,
    container: els.workspaceCard,
    fileInput: els.fileInput,
    chooseBtn: els.chooseFileBtn,
    addMoreBtn: els.inspectAnotherBtn,
    onFiles: handleFiles
  });

  els.copyJsonBtn.addEventListener('click', () => {
    if (!currentReport) return;
    core.copyText(JSON.stringify(currentReport, null, 2), 'Metadata JSON copied!');
  });

  els.downloadJsonBtn.addEventListener('click', () => {
    if (!currentReport) return;
    const blob = new Blob([JSON.stringify(currentReport, null, 2)], { type: 'application/json;charset=utf-8' });
    const outName = core.sanitizeFilename(`${currentReport.fileName}-metadata`, 'document-metadata', '.json');
    core.triggerDownload(blob, outName);
  });

  core.initFaqAccordion();
})();
