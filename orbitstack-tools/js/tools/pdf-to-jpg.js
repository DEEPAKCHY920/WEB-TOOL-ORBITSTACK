/**
 * Orbitstack Tools - PDF to JPG Converter
 * Uses Mozilla's PDF.js to render PDF document pages onto Canvas and export as crisp JPG images.
 */

document.addEventListener('DOMContentLoaded', () => {
  const pdfDropzone = document.getElementById('pdfDropzone');
  const pdfFileInput = document.getElementById('pdfFileInput');
  const choosePdfBtn = document.getElementById('choosePdfBtn');
  const pdfWorkspace = document.getElementById('pdfWorkspace');
  const pdfPagesGrid = document.getElementById('pdfPagesGrid');
  const pdfDocTitle = document.getElementById('pdfDocTitle');
  const pdfDocMeta = document.getElementById('pdfDocMeta');
  const downloadAllPagesBtn = document.getElementById('downloadAllPagesBtn');
  const convertNewPdfBtn = document.getElementById('convertNewPdfBtn');
  const qualitySelect = document.getElementById('pdfRenderQuality');

  let currentPdfDoc = null;
  let renderedPages = []; // { pageNum, blob, dataUrl, filename }

  // Set worker source for PDF.js
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }

  // Setup dropzone
  if (choosePdfBtn && pdfFileInput) {
    choosePdfBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      pdfFileInput.click();
    });

    pdfDropzone.addEventListener('click', () => pdfFileInput.click());

    pdfFileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        loadPdfFile(e.target.files[0]);
      }
    });

    ['dragenter', 'dragover'].forEach(name => {
      pdfDropzone.addEventListener(name, (e) => {
        e.preventDefault();
        pdfDropzone.classList.add('drag-active');
      });
    });

    ['dragleave', 'dragend'].forEach(name => {
      pdfDropzone.addEventListener(name, (e) => {
        e.preventDefault();
        pdfDropzone.classList.remove('drag-active');
      });
    });

    pdfDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      pdfDropzone.classList.remove('drag-active');
      if (e.dataTransfer && e.dataTransfer.files.length > 0) {
        loadPdfFile(e.dataTransfer.files[0]);
      }
    });
  }

  async function loadPdfFile(file) {
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      showToast('Please select a valid PDF file.', 'error');
      return;
    }

    showToast(`Loading "${file.name}"...`, 'info');
    const scale = parseFloat(qualitySelect ? qualitySelect.value : 1.5) || 1.5;

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      currentPdfDoc = pdf;
      renderedPages = [];

      pdfDocTitle.textContent = file.name;
      pdfDocMeta.textContent = `${pdf.numPages} Pages • ${(file.size / (1024 * 1024)).toFixed(2)} MB`;

      pdfDropzone.style.display = 'none';
      pdfWorkspace.style.display = 'block';
      pdfPagesGrid.innerHTML = '<div style="padding: 30px; text-align: center; color: var(--text-muted); grid-column: 1 / -1;">Rendering PDF pages into high-resolution JPG images...</div>';

      await renderAllPages(pdf, file.name, scale);

    } catch (err) {
      console.error(err);
      showToast(`Failed to parse PDF: ${err.message}`, 'error');
    }
  }

  async function renderAllPages(pdf, filename, scale = 1.5) {
    pdfPagesGrid.innerHTML = '';
    const baseName = filename.replace(/\.[^/.]+$/, '');

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');

      // Draw white background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;

      // Convert to JPG blob
      const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.92));
      const url = URL.createObjectURL(blob);
      const pageFilename = `${baseName}-page-${pageNum}.jpg`;

      const pageItem = { pageNum, blob, url, filename: pageFilename };
      renderedPages.push(pageItem);

      // Create Page Card
      const card = document.createElement('div');
      card.className = 'pdf-page-card';
      card.style.cssText = 'background: #FFFFFF; border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 12px; box-shadow: var(--shadow-sm); display: flex; flex-direction: column;';

      card.innerHTML = `
        <div style="width: 100%; height: 220px; overflow: hidden; border-radius: var(--radius-sm); background: #F1F3F9; margin-bottom: 10px; display: flex; align-items: center; justify-content: center;">
          <img src="${url}" alt="Page ${pageNum}" style="max-width: 100%; max-height: 100%; object-fit: contain; display: block;" />
        </div>
        <div style="display: flex; align-items: center; justify-content: space-between; margin-top: auto; padding-top: 8px; border-top: 1px solid var(--border-color);">
          <span style="font-size: 0.84rem; font-weight: 700; color: var(--text-main);">Page ${pageNum}</span>
          <button type="button" class="btn-primary" style="padding: 6px 14px; font-size: 0.8rem;" data-page="${pageNum}">
            Download JPG
          </button>
        </div>
      `;

      card.querySelector('button').addEventListener('click', () => {
        downloadFile(blob, pageFilename);
        showToast(`Downloaded Page ${pageNum}`, 'success');
      });

      pdfPagesGrid.appendChild(card);
    }

    showToast(`Rendered all ${pdf.numPages} pages successfully!`, 'success');
  }

  function downloadFile(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  // Download all as ZIP
  if (downloadAllPagesBtn) {
    downloadAllPagesBtn.addEventListener('click', async () => {
      if (!window.JSZip || renderedPages.length === 0) {
        showToast('No pages available to download.', 'warning');
        return;
      }

      downloadAllPagesBtn.setAttribute('disabled', 'true');
      downloadAllPagesBtn.textContent = 'Packing ZIP...';

      try {
        const zip = new window.JSZip();
        renderedPages.forEach(p => {
          zip.file(p.filename, p.blob);
        });

        const zipBlob = await zip.generateAsync({ type: 'blob' });
        downloadFile(zipBlob, `${pdfDocTitle.textContent.replace(/\.[^/.]+$/, '')}-all-pages.zip`);
        showToast('ZIP archive downloaded successfully!', 'success');
      } catch (err) {
        showToast(`ZIP generation failed: ${err.message}`, 'error');
      } finally {
        downloadAllPagesBtn.removeAttribute('disabled');
        downloadAllPagesBtn.textContent = 'Download All as ZIP';
      }
    });
  }

  if (convertNewPdfBtn) {
    convertNewPdfBtn.addEventListener('click', () => {
      pdfWorkspace.style.display = 'none';
      pdfDropzone.style.display = 'block';
      pdfFileInput.value = '';
    });
  }
});
