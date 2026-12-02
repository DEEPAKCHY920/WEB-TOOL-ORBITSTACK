/**
 * Orbitstack Tools - Remove PDF Metadata
 */
(function () {
  'use strict';

  const core = window.OrbitstackPdfCore;
  if (!core) return;
  core.initFaqAccordion();

  const els = {
    workspaceCard: document.getElementById('workspaceCard'),
    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('pdfFileInput'),
    chooseFileBtn: document.getElementById('chooseFileBtn'),
    changeFileBtn: document.getElementById('changeFileBtn'),
    cleanBtn: document.getElementById('cleanMetadataBtn'),
    downloadBtn: document.getElementById('downloadCleanedBtn'),
    alert: document.getElementById('workspaceAlert'),
    workArea: document.getElementById('workArea'),
    fileNameLabel: document.getElementById('fileNameLabel'),
    fileMetaLabel: document.getElementById('fileMetaLabel'),
    fieldsGrid: document.getElementById('fieldsToggleGrid'),
    metaTableBody: document.getElementById('metaTableBody')
  };

  let origBytes = null;
  let cleanedBytes = null;
  let currentFileName = 'document.pdf';
  let origProps = null;

  function formatDateSafe(d) {
    if (!d) return null;
    try { return d.toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC'); } catch (_) { return String(d); }
  }

  function extractProps(pdfDoc, PDFLibRef) {
    const hasXmp = pdfDoc.catalog && typeof pdfDoc.catalog.has === 'function'
      ? pdfDoc.catalog.has(PDFLibRef.PDFName.of('Metadata'))
      : false;
    return [
      { key: 'title', label: 'Title', value: pdfDoc.getTitle() || null },
      { key: 'author', label: 'Author', value: pdfDoc.getAuthor() || null },
      { key: 'subject', label: 'Subject', value: pdfDoc.getSubject() || null },
      { key: 'keywords', label: 'Keywords', value: pdfDoc.getKeywords() || null },
      { key: 'creator', label: 'Creator Software', value: pdfDoc.getCreator() || null },
      { key: 'producer', label: 'PDF Producer', value: pdfDoc.getProducer() || null },
      { key: 'creationDate', label: 'Creation Date', value: formatDateSafe(pdfDoc.getCreationDate()) },
      { key: 'modificationDate', label: 'Modification Date', value: formatDateSafe(pdfDoc.getModificationDate()) },
      { key: 'xmp', label: 'Catalog XMP Stream', value: hasXmp ? 'Present' : null }
    ];
  }

  function renderComparisonTable(beforeRows, afterRows) {
    els.metaTableBody.innerHTML = '';
    beforeRows.forEach((row, idx) => {
      const tr = document.createElement('tr');
      const tdLabel = document.createElement('td');
      tdLabel.style.fontWeight = '700';
      tdLabel.textContent = row.label;

      const tdBefore = document.createElement('td');
      tdBefore.textContent = row.value || 'Not present';
      if (!row.value) tdBefore.style.color = 'var(--text-light)';

      const tdAfter = document.createElement('td');
      if (!afterRows) {
        tdAfter.textContent = 'Pending clean...';
        tdAfter.style.color = 'var(--text-muted)';
      } else {
        const afterVal = afterRows[idx]?.value;
        tdAfter.textContent = afterVal ? afterVal : 'Removed (absent)';
        tdAfter.style.color = afterVal ? 'var(--text-body)' : '#16A34A';
        if (!afterVal) tdAfter.style.fontWeight = '700';
      }

      tr.appendChild(tdLabel);
      tr.appendChild(tdBefore);
      tr.appendChild(tdAfter);
      els.metaTableBody.appendChild(tr);
    });
  }

  async function handleFiles(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    core.hideAlert(els.alert);

    try {
      const PDFLibRef = await core.ensurePdfLib();
      origBytes = await core.validatePdfUpload(file, 100 * 1024 * 1024);
      cleanedBytes = null;

      const pdfDoc = await PDFLibRef.PDFDocument.load(origBytes, { ignoreEncryption: false });
      origProps = extractProps(pdfDoc, PDFLibRef);
      currentFileName = file.name;

      els.fileNameLabel.textContent = file.name;
      els.fileMetaLabel.textContent = `${core.formatBytes(file.size)} • ${pdfDoc.getPageCount()} pages`;
      els.downloadBtn.style.display = 'none';
      els.dropzone.style.display = 'none';
      els.workArea.style.display = 'block';
      renderComparisonTable(origProps, null);
    } catch (err) {
      const msg = String(err?.message || '').toLowerCase().includes('encrypt')
        ? 'Encrypted PDFs cannot have metadata edited until unlocked first with Unlock PDF.'
        : (err?.message || 'Unable to inspect PDF metadata.');
      core.showAlert(els.alert, msg, 'error');
    }
  }

  async function cleanAndVerify() {
    if (!origBytes) return;
    core.hideAlert(els.alert);

    try {
      const PDFLibRef = await core.ensurePdfLib();
      const doc = await PDFLibRef.PDFDocument.load(origBytes, { updateMetadata: false });
      const selected = new Set(
        Array.from(els.fieldsGrid.querySelectorAll('input[type="checkbox"]:checked')).map((c) => c.dataset.field)
      );

      // Access low-level Info dictionary so deleted keys are genuinely removed instead of blank strings
      const infoDict = typeof doc.getInfoDict === 'function'
        ? doc.getInfoDict()
        : (doc.context.trailerInfo.Info ? doc.context.lookup(doc.context.trailerInfo.Info) : null);

      const deleteInfoKey = (keyName) => {
        if (infoDict && typeof infoDict.delete === 'function') {
          infoDict.delete(PDFLibRef.PDFName.of(keyName));
        }
      };

      if (selected.has('title')) deleteInfoKey('Title');
      if (selected.has('author')) deleteInfoKey('Author');
      if (selected.has('subject')) deleteInfoKey('Subject');
      if (selected.has('keywords')) deleteInfoKey('Keywords');
      if (selected.has('creator')) deleteInfoKey('Creator');
      if (selected.has('producer')) deleteInfoKey('Producer');
      if (selected.has('dates')) {
        deleteInfoKey('CreationDate');
        deleteInfoKey('ModDate');
      }
      if (selected.has('xmp') && doc.catalog && typeof doc.catalog.delete === 'function') {
        doc.catalog.delete(PDFLibRef.PDFName.of('Metadata'));
      }

      cleanedBytes = await doc.save();

      // Reload exported PDF right in memory with updateMetadata: false to verify actual post-clean state
      const verifyDoc = await PDFLibRef.PDFDocument.load(cleanedBytes, { updateMetadata: false });
      const verifiedProps = extractProps(verifyDoc, PDFLibRef);
      renderComparisonTable(origProps, verifiedProps);

      els.downloadBtn.style.display = 'inline-flex';
      core.showAlert(els.alert, 'Metadata scrubbed and verified against reloaded export bytes. Ready to download!', 'info');
    } catch (err) {
      core.showAlert(els.alert, err?.message || 'Failed to clean metadata.', 'error');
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

  els.cleanBtn.addEventListener('click', cleanAndVerify);
  els.downloadBtn.addEventListener('click', () => {
    if (!cleanedBytes) return;
    const blob = new Blob([cleanedBytes], { type: 'application/pdf' });
    core.triggerDownload(blob, core.wrapDownloadFilename(currentFileName, 'clean-metadata', '.pdf'));
  });
})();
