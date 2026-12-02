/**
 * Orbitstack Tools - Word to PDF Converter
 * Converts .docx documents locally via Mammoth.js + html2canvas + jsPDF, powered by OrbitstackPdfCore.
 */

document.addEventListener('DOMContentLoaded', () => {
  const core = window.OrbitstackPdfCore;
  if (!core) return;

  core.initFaqAccordion();

  const MAX_FILE_BYTES = 50 * 1024 * 1024;

  const docDropzone = document.getElementById('docDropzone');
  const docFileInput = document.getElementById('docFileInput');
  const chooseDocBtn = document.getElementById('chooseDocBtn');
  const workspaceAlert = document.getElementById('workspaceAlert');

  const wordWorkspace = document.getElementById('wordWorkspace');
  const docFileTitle = document.getElementById('docFileTitle');
  const docFileMeta = document.getElementById('docFileMeta');
  const changeFileBtn = document.getElementById('changeFileBtn');
  const resetWorkspaceBtn = document.getElementById('resetWorkspaceBtn');

  const pageSizeSelect = document.getElementById('wordPageSize');
  const marginSelect = document.getElementById('wordMargin');
  const outputFileNameInput = document.getElementById('outputFileName');
  const convertWordBtn = document.getElementById('convertWordBtn');

  const wordStatusBox = document.getElementById('wordStatusBox');
  const wordStatusText = document.getElementById('wordStatusText');
  const wordStatusStep = document.getElementById('wordStatusStep');
  const wordProgressFill = document.getElementById('wordProgressFill');

  const mammothNotesBanner = document.getElementById('mammothNotesBanner');
  const wordPreviewSheet = document.getElementById('wordPreviewSheet');

  const wordSuccessCard = document.getElementById('wordSuccessCard');
  const wordSuccessText = document.getElementById('wordSuccessText');
  const resFileName = document.getElementById('resFileName');
  const resPageCount = document.getElementById('resPageCount');
  const resFileSize = document.getElementById('resFileSize');
  const downloadWordPdfBtn = document.getElementById('downloadWordPdfBtn');
  const convertAnotherBtn = document.getElementById('convertAnotherBtn');

  let currentFile = null;
  let currentHtml = '';
  let generatedPdfUrl = null;
  let isProcessing = false;

  const PAGE_SIZES_MM = {
    a4: [210, 297],
    letter: [215.9, 279.4]
  };

  function setStatus(percent, text, step) {
    if (!wordStatusBox) return;
    wordStatusBox.style.display = 'block';
    if (wordStatusText) wordStatusText.textContent = text;
    if (wordStatusStep) wordStatusStep.textContent = step || '';
    if (wordProgressFill) wordProgressFill.style.width = `${Math.max(0, Math.min(100, percent))}%`;
  }

  function resetWorkspace() {
    if (isProcessing) return;
    currentFile = null;
    currentHtml = '';
    if (generatedPdfUrl) {
      core.revokeManagedUrl(generatedPdfUrl);
      generatedPdfUrl = null;
    }
    core.hideAlert(workspaceAlert);
    if (wordStatusBox) wordStatusBox.style.display = 'none';
    if (wordSuccessCard) wordSuccessCard.style.display = 'none';
    if (wordWorkspace) wordWorkspace.style.display = 'none';
    if (docDropzone) docDropzone.style.display = 'block';
    if (wordPreviewSheet) wordPreviewSheet.innerHTML = '';
    if (mammothNotesBanner) {
      mammothNotesBanner.style.display = 'none';
      mammothNotesBanner.textContent = '';
    }
  }

  async function handleDocFiles(files) {
    if (!files || !files.length || isProcessing) return;
    const file = files[0];
    core.hideAlert(workspaceAlert);

    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.docx') && !lower.endsWith('.doc')) {
      core.showAlert(workspaceAlert, `"${file.name}" is not a Word document. Please upload a .docx file.`, 'error');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      core.showAlert(workspaceAlert, `"${file.name}" exceeds the 50 MB size limit.`, 'error');
      return;
    }

    if (!window.mammoth) {
      core.showAlert(workspaceAlert, 'DOCX parser (Mammoth.js) failed to load. Please refresh and try again.', 'error');
      return;
    }

    try {
      const arrayBuffer = await file.arrayBuffer();

      if (core.isLegacyDocMagicBytes(arrayBuffer) || (lower.endsWith('.doc') && !core.isZipMagicBytes(arrayBuffer))) {
        core.showAlert(
          workspaceAlert,
          `Legacy binary Word (.doc, 97–2003) files such as "${file.name}" cannot be converted strictly client-side without a backend converter. Please save the file as .docx in Microsoft Word or LibreOffice and upload the .docx version.`,
          'error'
        );
        return;
      }

      if (!core.isZipMagicBytes(arrayBuffer)) {
        core.showAlert(workspaceAlert, `"${file.name}" does not have a valid DOCX archive header and may be corrupted.`, 'error');
        return;
      }

      const result = await mammoth.convertToHtml(
        { arrayBuffer },
        {
          styleMap: [
            "p[style-name='Title'] => h1.doc-title:fresh",
            "p[style-name='Subtitle'] => p.doc-subtitle:fresh"
          ]
        }
      );

      currentFile = file;
      currentHtml = result.value || '<p>(Empty document)</p>';

      if (docFileTitle) docFileTitle.textContent = file.name;
      if (docFileMeta) docFileMeta.textContent = `DOCX Document • ${core.formatBytes(file.size)}`;
      if (outputFileNameInput) {
        outputFileNameInput.value = core.sanitizeFilename(file.name.replace(/\.docx?$/i, ''), 'orbitstack-word', '.pdf');
      }

      if (wordPreviewSheet) {
        wordPreviewSheet.innerHTML = currentHtml;
      }

      const importantWarnings = (result.messages || []).filter((m) => m.type === 'warning' || m.type === 'error');
      if (mammothNotesBanner) {
        if (importantWarnings.length > 0) {
          mammothNotesBanner.style.display = 'block';
          mammothNotesBanner.textContent = `Client-side DOCX preview note: ${importantWarnings.length} complex Word styling element(s) were simplified cleanly for local PDF export.`;
        } else {
          mammothNotesBanner.style.display = 'none';
        }
      }

      if (docDropzone) docDropzone.style.display = 'none';
      if (wordSuccessCard) wordSuccessCard.style.display = 'none';
      if (wordWorkspace) wordWorkspace.style.display = 'block';
    } catch (err) {
      console.error('DOCX parse error:', err);
      core.showAlert(workspaceAlert, `Could not parse "${file.name}". Ensure it is an unencrypted .docx file.`, 'error');
    }
  }

  core.setupUploadZone({
    dropzone: docDropzone,
    fileInput: docFileInput,
    chooseBtn: chooseDocBtn,
    isBusy: () => isProcessing,
    onFiles: handleDocFiles
  });

  if (changeFileBtn && docFileInput) {
    changeFileBtn.addEventListener('click', () => {
      if (!isProcessing) docFileInput.click();
    });
  }

  resetWorkspaceBtn?.addEventListener('click', resetWorkspace);

  if (convertWordBtn) {
    convertWordBtn.addEventListener('click', async () => {
      if (!currentFile || !wordPreviewSheet || isProcessing) return;

      const jsPdfCtor = window.jspdf?.jsPDF;
      if (!jsPdfCtor || !window.html2canvas) {
        core.showAlert(workspaceAlert, 'PDF export dependencies (jsPDF / html2canvas) are unavailable. Please refresh.', 'error');
        return;
      }

      isProcessing = true;
      convertWordBtn.disabled = true;
      const origBtnHtml = convertWordBtn.innerHTML;
      convertWordBtn.innerHTML = '<span>Converting to PDF...</span>';
      core.hideAlert(workspaceAlert);

      try {
        setStatus(20, 'Rendering document layout...', 'Step 1/3');

        const pageKey = pageSizeSelect?.value || 'a4';
        const [pageWidthMm, pageHeightMm] = PAGE_SIZES_MM[pageKey] || PAGE_SIZES_MM.a4;
        const marginMm = Math.max(5, Math.min(40, parseFloat(marginSelect?.value || '18')));

        const canvas = await html2canvas(wordPreviewSheet, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#FFFFFF',
          logging: false
        });

        setStatus(65, 'Paginating content into PDF pages...', 'Step 2/3');

        const pdf = new jsPdfCtor({
          orientation: 'portrait',
          unit: 'mm',
          format: [pageWidthMm, pageHeightMm],
          compress: true
        });

        const printableWidthMm = pageWidthMm - marginMm * 2;
        const printableHeightMm = pageHeightMm - marginMm * 2;

        // Pixel slice height corresponding to 1 printable page height
        const pxPerMm = canvas.width / printableWidthMm;
        const pageSliceHeightPx = Math.max(1, Math.floor(printableHeightMm * pxPerMm));

        let offsetPx = 0;
        let pageIndex = 0;

        while (offsetPx < canvas.height) {
          const sliceHeightPx = Math.min(pageSliceHeightPx, canvas.height - offsetPx);
          const sliceCanvas = document.createElement('canvas');
          sliceCanvas.width = canvas.width;
          sliceCanvas.height = sliceHeightPx;

          const sliceCtx = sliceCanvas.getContext('2d', { alpha: false });
          sliceCtx.fillStyle = '#FFFFFF';
          sliceCtx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
          sliceCtx.drawImage(
            canvas,
            0, offsetPx, canvas.width, sliceHeightPx,
            0, 0, canvas.width, sliceHeightPx
          );

          const imgData = sliceCanvas.toDataURL('image/jpeg', 0.94);
          const sliceHeightMm = sliceHeightPx / pxPerMm;

          if (pageIndex > 0) {
            pdf.addPage([pageWidthMm, pageHeightMm], 'portrait');
          }
          pdf.addImage(imgData, 'JPEG', marginMm, marginMm, printableWidthMm, sliceHeightMm);

          sliceCanvas.width = 0;
          sliceCanvas.height = 0;
          offsetPx += sliceHeightPx;
          pageIndex += 1;
        }

        canvas.width = 0;
        canvas.height = 0;

        setStatus(95, 'Finalizing PDF output...', 'Step 3/3');

        const pdfBlob = pdf.output('blob');
        if (generatedPdfUrl) core.revokeManagedUrl(generatedPdfUrl);
        generatedPdfUrl = core.createManagedUrl(pdfBlob);

        const outName = core.sanitizeFilename(
          outputFileNameInput?.value || currentFile.name.replace(/\.docx?$/i, ''),
          'orbitstack-word-to-pdf',
          '.pdf'
        );

        setStatus(100, 'Conversion complete!', `${pageIndex} page${pageIndex === 1 ? '' : 's'}`);

        if (resFileName) resFileName.textContent = outName;
        if (resPageCount) resPageCount.textContent = String(pageIndex);
        if (resFileSize) resFileSize.textContent = core.formatBytes(pdfBlob.size);
        if (wordSuccessText) {
          wordSuccessText.textContent = `Converted "${currentFile.name}" into a ${pageIndex}-page PDF (${core.formatBytes(pdfBlob.size)}).`;
        }

        if (wordWorkspace) wordWorkspace.style.display = 'none';
        if (wordSuccessCard) wordSuccessCard.style.display = 'block';

        core.triggerDownload(generatedPdfUrl, outName);
        if (window.showToast) window.showToast('Word document converted to PDF!', 'success');

        if (downloadWordPdfBtn) {
          downloadWordPdfBtn.onclick = () => core.triggerDownload(generatedPdfUrl, outName);
        }
      } catch (err) {
        console.error('Word to PDF error:', err);
        if (wordStatusBox) wordStatusBox.style.display = 'none';
        core.showAlert(workspaceAlert, 'Conversion failed: ' + (err.message || 'Unknown error'), 'error');
      } finally {
        isProcessing = false;
        convertWordBtn.disabled = false;
        convertWordBtn.innerHTML = origBtnHtml;
      }
    });
  }

  convertAnotherBtn?.addEventListener('click', resetWorkspace);
});
