/**
 * Orbitstack Tools - Compress PDF Controller
 * Honest client-side compression using pdf-lib, pdf.js, and OrbitstackPdfCore.
 */

document.addEventListener('DOMContentLoaded', () => {
  const core = window.OrbitstackPdfCore;
  if (!core) return;

  core.initFaqAccordion();

  if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }

  const MAX_FILE_BYTES = 100 * 1024 * 1024;

  const choosePdfBtn = document.getElementById('choosePdfBtn');
  const pdfFileInput = document.getElementById('pdfFileInput');
  const pdfDropzone = document.getElementById('pdfDropzone');
  const workspaceAlert = document.getElementById('workspaceAlert');
  const compressWorkspace = document.getElementById('compressWorkspace');
  const pdfDocTitle = document.getElementById('pdfDocTitle');
  const pdfDocMeta = document.getElementById('pdfDocMeta');
  const changeFileBtn = document.getElementById('changeFileBtn');
  const resetWorkspaceBtn = document.getElementById('resetWorkspaceBtn');
  const compressPdfBtn = document.getElementById('compressPdfBtn');
  const compressStatusBox = document.getElementById('compressStatusBox');
  const compressStatusText = document.getElementById('compressStatusText');
  const compressStatusStep = document.getElementById('compressStatusStep');
  const compressProgressFill = document.getElementById('compressProgressFill');

  const compressSuccessCard = document.getElementById('compressSuccessCard');
  const compressSuccessHeading = document.getElementById('compressSuccessHeading');
  const compressNote = document.getElementById('compressNote');
  const statOriginalSize = document.getElementById('statOriginalSize');
  const statCompressedSize = document.getElementById('statCompressedSize');
  const statSavingsPercent = document.getElementById('statSavingsPercent');
  const downloadCompressedPdfBtn = document.getElementById('downloadCompressedPdfBtn');
  const compressAnotherBtn = document.getElementById('compressAnotherBtn');

  let currentFile = null;
  let currentArrayBuffer = null;
  let compressedBlobUrl = null;
  let isProcessing = false;

  const levelRadios = document.querySelectorAll('input[name="compressLevel"]');
  levelRadios.forEach((radio) => {
    radio.addEventListener('change', () => {
      levelRadios.forEach((r) => {
        const parent = r.closest('label');
        if (!parent) return;
        parent.style.borderColor = 'var(--border-color)';
        parent.style.background = 'var(--bg-card)';
        const header = parent.querySelector('div');
        if (header) header.style.color = 'var(--text-main)';
      });
      const activeParent = radio.closest('label');
      if (activeParent) {
        activeParent.style.borderColor = 'var(--primary)';
        activeParent.style.background = 'var(--primary-light)';
        const header = activeParent.querySelector('div');
        if (header) header.style.color = 'var(--primary)';
      }
    });
  });

  function setProgress(percent, text, step) {
    if (!compressStatusBox) return;
    compressStatusBox.style.display = 'block';
    if (compressStatusText) compressStatusText.textContent = text;
    if (compressStatusStep) compressStatusStep.textContent = step || '';
    if (compressProgressFill) compressProgressFill.style.width = `${Math.max(0, Math.min(100, percent))}%`;
  }

  function resetWorkspace() {
    if (isProcessing) return;
    currentFile = null;
    currentArrayBuffer = null;
    if (compressedBlobUrl) {
      core.revokeManagedUrl(compressedBlobUrl);
      compressedBlobUrl = null;
    }
    core.hideAlert(workspaceAlert);
    if (compressStatusBox) compressStatusBox.style.display = 'none';
    if (compressSuccessCard) compressSuccessCard.style.display = 'none';
    if (compressWorkspace) compressWorkspace.style.display = 'none';
    if (pdfDropzone) pdfDropzone.style.display = 'block';
    if (compressNote) {
      compressNote.style.display = 'none';
      compressNote.textContent = '';
    }
  }

  async function handlePdfFiles(files) {
    if (!files || !files.length || isProcessing) return;
    const file = files[0];
    core.hideAlert(workspaceAlert);

    if (file.size > MAX_FILE_BYTES) {
      core.showAlert(workspaceAlert, `"${file.name}" exceeds the 100 MB per-file limit.`, 'error');
      return;
    }

    if (!core.isValidPdfFile(file)) {
      core.showAlert(workspaceAlert, `"${file.name}" is not a valid PDF file.`, 'error');
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      if (!core.hasPdfHeader(buffer)) {
        core.showAlert(workspaceAlert, `"${file.name}" does not contain a valid PDF header.`, 'error');
        return;
      }

      const pdfLib = await core.ensurePdfLib();
      const pdfDoc = await pdfLib.PDFDocument.load(buffer, { ignoreEncryption: false });
      const pageCount = pdfDoc.getPageCount();
      if (pageCount < 1) {
        core.showAlert(workspaceAlert, `"${file.name}" contains no readable pages.`, 'error');
        return;
      }

      currentFile = file;
      currentArrayBuffer = buffer;
      if (compressedBlobUrl) {
        core.revokeManagedUrl(compressedBlobUrl);
        compressedBlobUrl = null;
      }

      if (pdfDocTitle) pdfDocTitle.textContent = file.name;
      if (pdfDocMeta) pdfDocMeta.textContent = `${pageCount} page${pageCount === 1 ? '' : 's'} • Original size: ${core.formatBytes(file.size)}`;

      if (pdfDropzone) pdfDropzone.style.display = 'none';
      if (compressSuccessCard) compressSuccessCard.style.display = 'none';
      if (compressWorkspace) compressWorkspace.style.display = 'block';
    } catch (err) {
      const msg = (err && /encrypt/i.test(err.message))
        ? `"${file.name}" is password-protected or encrypted. Unlock it before compressing.`
        : `Could not read "${file.name}". The PDF may be corrupted.`;
      core.showAlert(workspaceAlert, msg, 'error');
    }
  }

  core.setupUploadZone({
    dropzone: pdfDropzone,
    fileInput: pdfFileInput,
    chooseBtn: choosePdfBtn,
    isBusy: () => isProcessing,
    onFiles: handlePdfFiles
  });

  if (changeFileBtn && pdfFileInput) {
    changeFileBtn.addEventListener('click', () => {
      if (!isProcessing) pdfFileInput.click();
    });
  }

  if (resetWorkspaceBtn) {
    resetWorkspaceBtn.addEventListener('click', resetWorkspace);
  }

  if (compressPdfBtn) {
    compressPdfBtn.addEventListener('click', async () => {
      if (!currentFile || !currentArrayBuffer || isProcessing) return;

      isProcessing = true;
      compressPdfBtn.disabled = true;
      const originalBtnHtml = compressPdfBtn.innerHTML;
      compressPdfBtn.innerHTML = '<span>Compressing PDF...</span>';
      core.hideAlert(workspaceAlert);

      try {
        const level = document.querySelector('input[name="compressLevel"]:checked')?.value || 'balanced';
        const origSize = currentFile.size;

        setProgress(10, 'Optimizing PDF object streams...', 'Step 1');
        const srcDoc = await PDFLib.PDFDocument.load(currentArrayBuffer.slice(0), { ignoreEncryption: false });
        const streamOptBytes = await srcDoc.save({ useObjectStreams: true });

        let bestBytes = streamOptBytes;
        let usedOriginalFallback = false;

        if (level !== 'light') {
          if (!window.pdfjsLib) {
            throw new Error('PDF rendering engine (PDF.js) is unavailable.');
          }
          const quality = level === 'high' ? 0.52 : 0.74;
          const scale = level === 'high' ? 1.15 : 1.45;

          const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(currentArrayBuffer.slice(0)) });
          const pdf = await loadingTask.promise;
          const rasterPdf = await PDFLib.PDFDocument.create();

          for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            const pct = Math.round(15 + (pageNum / pdf.numPages) * 78);
            setProgress(pct, `Optimizing page ${pageNum} of ${pdf.numPages}...`, `${pageNum}/${pdf.numPages}`);

            const page = await pdf.getPage(pageNum);
            const viewport = page.getViewport({ scale });
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d', { alpha: false });
            canvas.width = Math.max(1, Math.round(viewport.width));
            canvas.height = Math.max(1, Math.round(viewport.height));

            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            await page.render({ canvasContext: ctx, viewport }).promise;

            const jpegBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
            const jpegBytes = await jpegBlob.arrayBuffer();
            const embeddedImage = await rasterPdf.embedJpg(jpegBytes);

            const origViewport = page.getViewport({ scale: 1.0 });
            const newPage = rasterPdf.addPage([origViewport.width, origViewport.height]);
            newPage.drawImage(embeddedImage, {
              x: 0,
              y: 0,
              width: origViewport.width,
              height: origViewport.height
            });

            canvas.width = 0;
            canvas.height = 0;
          }

          setProgress(95, 'Finalizing compressed PDF...', 'Saving');
          const rasterBytes = await rasterPdf.save({ useObjectStreams: true });

          if (rasterBytes.byteLength < bestBytes.byteLength) {
            bestBytes = rasterBytes;
          }
        }

        let finalBytes = bestBytes;
        if (bestBytes.byteLength >= origSize) {
          finalBytes = new Uint8Array(currentArrayBuffer);
          usedOriginalFallback = true;
        }

        const newSize = finalBytes.byteLength;
        const savedBytes = Math.max(0, origSize - newSize);
        const savings = origSize > 0 ? Math.round((savedBytes / origSize) * 100) : 0;

        setProgress(100, 'Complete!', 'Done');

        if (statOriginalSize) statOriginalSize.textContent = core.formatBytes(origSize);
        if (statCompressedSize) statCompressedSize.textContent = core.formatBytes(newSize);
        if (statSavingsPercent) statSavingsPercent.textContent = savedBytes > 0 ? `-${savings}%` : '0%';

        if (compressSuccessHeading) {
          compressSuccessHeading.textContent = savedBytes > 0
            ? 'PDF Compressed Successfully!'
            : 'PDF Is Already Compact';
        }
        if (compressNote) {
          if (usedOriginalFallback || savedBytes === 0) {
            compressNote.style.display = 'block';
            compressNote.textContent = 'Notice: This PDF could not be reduced further client-side without inflating its structure or degrading readability, so your original compact copy has been preserved.';
          } else {
            compressNote.style.display = 'block';
            compressNote.textContent = `Reduced by ${core.formatBytes(savedBytes)} (${savings}% smaller) using ${level === 'light' ? 'Low (lossless)' : level === 'high' ? 'High' : 'Medium'} compression.`;
          }
        }

        const outName = core.sanitizeFilename(`${currentFile.name.replace(/\.pdf$/i, '')}_compressed`, 'orbitstack-compressed', '.pdf');
        const blob = new Blob([finalBytes], { type: 'application/pdf' });
        if (compressedBlobUrl) core.revokeManagedUrl(compressedBlobUrl);
        compressedBlobUrl = core.createManagedUrl(blob);

        if (compressWorkspace) compressWorkspace.style.display = 'none';
        if (compressSuccessCard) compressSuccessCard.style.display = 'block';

        core.triggerDownload(compressedBlobUrl, outName);
        if (window.showToast) {
          window.showToast(
            savedBytes > 0 ? `Compressed by ${savings}%! Downloading PDF.` : 'PDF already optimized (0% extra savings). Downloading original copy.',
            savedBytes > 0 ? 'success' : 'info'
          );
        }

        if (downloadCompressedPdfBtn) {
          downloadCompressedPdfBtn.onclick = () => core.triggerDownload(compressedBlobUrl, outName);
        }
      } catch (err) {
        console.error('Compression error:', err);
        if (compressStatusBox) compressStatusBox.style.display = 'none';
        core.showAlert(workspaceAlert, 'Compression failed: ' + (err.message || 'Unknown error'), 'error');
      } finally {
        isProcessing = false;
        compressPdfBtn.disabled = false;
        compressPdfBtn.innerHTML = originalBtnHtml;
      }
    });
  }

  if (compressAnotherBtn) {
    compressAnotherBtn.addEventListener('click', resetWorkspace);
  }
});
