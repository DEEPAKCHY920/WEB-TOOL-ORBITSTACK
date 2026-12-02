/**
 * Orbitstack Tools - Self-Contained Image to PDF & JPG to PDF Controller
 * Powered by OrbitstackPdfCore, jsPDF, and SortableJS.
 */

document.addEventListener('DOMContentLoaded', () => {
  const core = window.OrbitstackPdfCore;
  if (!core) return;

  core.initFaqAccordion();

  const MAX_FILES = 50;
  const MAX_FILE_BYTES = 50 * 1024 * 1024;

  const converterCard = document.getElementById('converter');
  const jpgOnlyMode = converterCard?.dataset.mode === 'jpg-only';

  const fileInput = document.getElementById('fileInput');
  const dropzone = document.getElementById('dropzone');
  const chooseFilesBtn = document.getElementById('chooseFilesBtn');
  const addMoreBtn = document.getElementById('addMoreBtn');
  const clearAllBtn = document.getElementById('clearAllBtn');
  const uploadStats = document.getElementById('uploadStats');
  const imageCountBadge = document.getElementById('imageCountBadge');
  const totalSizeBadge = document.getElementById('totalSizeBadge');
  const previewContainer = document.getElementById('previewContainer');
  const workspaceAlert = document.getElementById('workspaceAlert');

  // Settings
  const pageSizeSelect = document.getElementById('pageSize');
  const customDimensionsGroup = document.getElementById('customDimensionsGroup');
  const customWidthInput = document.getElementById('customWidth');
  const customHeightInput = document.getElementById('customHeight');
  const orientationPortraitBtn = document.getElementById('orientationPortrait');
  const orientationLandscapeBtn = document.getElementById('orientationLandscape');
  const imageFitSelect = document.getElementById('imageFit');
  const pageMarginSelect = document.getElementById('pageMargin');
  const customMarginGroup = document.getElementById('customMarginGroup');
  const customMarginInput = document.getElementById('customMargin');
  const imageQualitySelect = document.getElementById('imageQuality');
  const pdfFileNameInput = document.getElementById('pdfFileName');

  // Action & Progress
  const convertBtn = document.getElementById('convertBtn');
  const progressWrapper = document.getElementById('progressWrapper');
  const progressStatus = document.getElementById('progressStatus');
  const progressPercent = document.getElementById('progressPercent');
  const progressBar = document.getElementById('progressBar');

  // Success Modal
  const successModal = document.getElementById('successModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const successFileName = document.getElementById('successFileName');
  const successPageCount = document.getElementById('successPageCount');
  const successFileSize = document.getElementById('successFileSize');
  const downloadPdfBtn = document.getElementById('downloadPdfBtn');
  const previewPdfBtn = document.getElementById('previewPdfBtn');
  const convertAnotherBtn = document.getElementById('convertAnotherBtn');

  let currentOrientation = 'portrait';
  let uploadedImages = []; // { id, signature, name, size, width, height, objectUrl, file }
  let sortableInstance = null;
  let isConverting = false;
  let lastPdfUrl = null;
  let lastPdfName = jpgOnlyMode ? 'orbitstack-jpg-to-pdf.pdf' : 'orbitstack-images.pdf';

  const PAGE_DIMENSIONS_MM = {
    a4: [210, 297],
    a3: [297, 420],
    a5: [148, 210],
    letter: [215.9, 279.4],
    legal: [215.9, 355.6]
  };

  function isAcceptedImage(file) {
    if (!file) return false;
    const lower = file.name.toLowerCase();
    if (jpgOnlyMode) {
      const extOk = lower.endsWith('.jpg') || lower.endsWith('.jpeg');
      const mimeOk = !file.type || file.type === 'image/jpeg' || file.type === 'image/jpg';
      return extOk && mimeOk;
    }
    const extOk = /\.(jpe?g|png|webp)$/i.test(lower);
    const mimeOk = !file.type || /^image\/(jpeg|jpg|png|webp)$/i.test(file.type);
    return extOk && mimeOk;
  }

  function loadImageDimensions(objectUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight, img });
      img.onerror = () => reject(new Error('Could not decode image file.'));
      img.src = objectUrl;
    });
  }

  async function handleIncomingFiles(fileList) {
    if (isConverting) return;
    core.hideAlert(workspaceAlert);

    const files = Array.from(fileList);
    const errors = [];
    let added = 0;

    for (const file of files) {
      if (uploadedImages.length >= MAX_FILES) {
        errors.push(`Maximum limit of ${MAX_FILES} images reached.`);
        break;
      }

      if (!isAcceptedImage(file)) {
        errors.push(
          jpgOnlyMode
            ? `"${file.name}" is not a valid JPG/JPEG image.`
            : `"${file.name}" is unsupported. Please use JPG, JPEG, PNG, or WEBP.`
        );
        continue;
      }

      if (file.size === 0) {
        errors.push(`"${file.name}" is empty.`);
        continue;
      }

      if (file.size > MAX_FILE_BYTES) {
        errors.push(`"${file.name}" exceeds the 50 MB size limit.`);
        continue;
      }

      const signature = `${file.name}::${file.size}::${file.lastModified}`;
      if (uploadedImages.some((item) => item.signature === signature)) {
        continue;
      }

      const objectUrl = core.createManagedUrl(file);
      try {
        const dims = await loadImageDimensions(objectUrl);
        uploadedImages.push({
          id: 'img_' + Math.random().toString(36).slice(2, 11),
          signature,
          file,
          name: file.name,
          size: file.size,
          width: dims.width,
          height: dims.height,
          objectUrl
        });
        added++;
      } catch (err) {
        core.revokeManagedUrl(objectUrl);
        errors.push(`"${file.name}" could not be read as a valid image.`);
      }
    }

    if (added > 0 && window.showToast) {
      window.showToast(`Added ${added} image${added > 1 ? 's' : ''}.`, 'success', 2200);
    }
    if (errors.length > 0) {
      core.showAlert(workspaceAlert, errors.slice(0, 3).join(' '), 'error');
      if (window.showToast) window.showToast(errors[0], 'error', 3800);
    }

    renderImages();
  }

  function initSortable() {
    if (!previewContainer || typeof Sortable === 'undefined') return;
    if (sortableInstance) {
      sortableInstance.destroy();
      sortableInstance = null;
    }

    sortableInstance = Sortable.create(previewContainer, {
      animation: 160,
      handle: '.img-drag-handle',
      ghostClass: 'sortable-ghost',
      onEnd: () => {
        const ids = Array.from(previewContainer.children).map((el) => el.dataset.id);
        const byId = new Map(uploadedImages.map((item) => [item.id, item]));
        uploadedImages = ids.map((id) => byId.get(id)).filter(Boolean);
        renderImages();
      }
    });
  }

  function renderImages() {
    const count = uploadedImages.length;
    const totalBytes = uploadedImages.reduce((sum, item) => sum + item.size, 0);

    if (uploadStats) {
      uploadStats.classList.toggle('visible', count > 0);
    }
    if (imageCountBadge) {
      imageCountBadge.textContent = `${count} ${count === 1 ? 'image' : 'images'}`;
    }
    if (totalSizeBadge) {
      totalSizeBadge.textContent = core.formatBytes(totalBytes);
    }
    if (convertBtn) {
      convertBtn.disabled = count === 0 || isConverting;
    }

    if (!previewContainer) return;
    previewContainer.innerHTML = '';

    uploadedImages.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'img-thumb-card';
      card.dataset.id = item.id;

      card.innerHTML = `
        <div class="img-thumb-top">
          <span class="file-order-badge" style="min-width: 24px; height: 22px; font-size: 0.72rem;">#${index + 1}</span>
          <div style="display: flex; align-items: center; gap: 4px;">
            <button type="button" class="btn-icon-action img-drag-handle" style="width: 26px; height: 24px; font-size: 0.78rem; cursor: grab;" title="Drag to reorder">&#8942;&#8942;</button>
            <button type="button" class="btn-icon-action btn-img-up" style="width: 24px; height: 24px; font-size: 0.75rem;" title="Move Up" ${index === 0 ? 'disabled' : ''}>&uarr;</button>
            <button type="button" class="btn-icon-action btn-img-down" style="width: 24px; height: 24px; font-size: 0.75rem;" title="Move Down" ${index === count - 1 ? 'disabled' : ''}>&darr;</button>
            <button type="button" class="btn-icon-action btn-remove-item" style="width: 24px; height: 24px; font-size: 0.85rem;" title="Remove image">&times;</button>
          </div>
        </div>
        <div class="img-thumb-preview">
          <img src="${item.objectUrl}" alt="${core.escapeHtml(item.name)}">
        </div>
        <div class="img-thumb-name" title="${core.escapeHtml(item.name)}">${core.escapeHtml(item.name)}</div>
        <div class="img-thumb-meta">${item.width}&times;${item.height} &bull; ${core.formatBytes(item.size)}</div>
      `;

      card.querySelector('.btn-img-up')?.addEventListener('click', () => {
        if (index > 0 && !isConverting) {
          [uploadedImages[index - 1], uploadedImages[index]] = [uploadedImages[index], uploadedImages[index - 1]];
          renderImages();
        }
      });

      card.querySelector('.btn-img-down')?.addEventListener('click', () => {
        if (index < uploadedImages.length - 1 && !isConverting) {
          [uploadedImages[index], uploadedImages[index + 1]] = [uploadedImages[index + 1], uploadedImages[index]];
          renderImages();
        }
      });

      card.querySelector('.btn-remove-item')?.addEventListener('click', () => {
        if (isConverting) return;
        const [removed] = uploadedImages.splice(index, 1);
        if (removed?.objectUrl) core.revokeManagedUrl(removed.objectUrl);
        renderImages();
      });

      previewContainer.appendChild(card);
    });

    initSortable();
  }

  function clearAllImages() {
    if (isConverting) return;
    uploadedImages.forEach((item) => core.revokeManagedUrl(item.objectUrl));
    uploadedImages = [];
    core.hideAlert(workspaceAlert);
    renderImages();
  }

  core.setupUploadZone({
    dropzone,
    container: converterCard,
    fileInput,
    chooseBtn: chooseFilesBtn,
    addMoreBtn,
    isBusy: () => isConverting,
    onFiles: handleIncomingFiles
  });

  clearAllBtn?.addEventListener('click', () => {
    clearAllImages();
    if (window.showToast) window.showToast('Cleared all images.', 'info', 2000);
  });

  // Settings listeners
  pageSizeSelect?.addEventListener('change', () => {
    if (customDimensionsGroup) {
      customDimensionsGroup.style.display = pageSizeSelect.value === 'custom' ? 'grid' : 'none';
    }
  });

  pageMarginSelect?.addEventListener('change', () => {
    if (customMarginGroup) {
      customMarginGroup.style.display = pageMarginSelect.value === 'custom' ? 'block' : 'none';
    }
  });

  orientationPortraitBtn?.addEventListener('click', () => {
    currentOrientation = 'portrait';
    orientationPortraitBtn.classList.add('active');
    orientationLandscapeBtn?.classList.remove('active');
  });

  orientationLandscapeBtn?.addEventListener('click', () => {
    currentOrientation = 'landscape';
    orientationLandscapeBtn.classList.add('active');
    orientationPortraitBtn?.classList.remove('active');
  });

  function getMarginMm() {
    const val = pageMarginSelect?.value || 'medium';
    if (val === 'none') return 0;
    if (val === 'small') return 10;
    if (val === 'large') return 30;
    if (val === 'custom') return Math.max(0, Math.min(80, parseFloat(customMarginInput?.value || '15') || 0));
    return 20;
  }

  function getPageSizeMm(imgWidthPx, imgHeightPx) {
    const sizeType = pageSizeSelect?.value || 'a4';
    if (sizeType === 'original') {
      // 96 DPI px -> mm (1 px = 0.264583 mm)
      const mmW = Math.max(40, imgWidthPx * 0.264583);
      const mmH = Math.max(40, imgHeightPx * 0.264583);
      return currentOrientation === 'landscape'
        ? [Math.max(mmW, mmH), Math.min(mmW, mmH)]
        : [mmW, mmH];
    }

    let base;
    if (sizeType === 'custom') {
      base = [
        Math.max(50, parseFloat(customWidthInput?.value || '210') || 210),
        Math.max(50, parseFloat(customHeightInput?.value || '297') || 297)
      ];
    } else {
      base = PAGE_DIMENSIONS_MM[sizeType] || PAGE_DIMENSIONS_MM.a4;
    }

    const shortSide = Math.min(base[0], base[1]);
    const longSide = Math.max(base[0], base[1]);
    return currentOrientation === 'landscape' ? [longSide, shortSide] : [shortSide, longSide];
  }

  async function renderImageToJpegDataUrl(item, quality = 0.88) {
    const { img } = await loadImageDimensions(item.objectUrl);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    // White backdrop ensures transparent PNG/WEBP images never render black in JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    return {
      dataUrl: canvas.toDataURL('image/jpeg', quality),
      width: img.naturalWidth,
      height: img.naturalHeight
    };
  }

  function updateProgress(status, pct) {
    if (progressWrapper) progressWrapper.classList.add('visible');
    if (progressStatus) progressStatus.textContent = status;
    if (progressPercent) progressPercent.textContent = `${pct}%`;
    if (progressBar) progressBar.style.width = `${pct}%`;
  }

  convertBtn?.addEventListener('click', async () => {
    if (isConverting) return;
    if (uploadedImages.length === 0) {
      if (window.showToast) window.showToast('Please upload at least 1 image first.', 'error');
      return;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
      core.showAlert(workspaceAlert, 'jsPDF library failed to load. Please refresh the page.', 'error');
      return;
    }

    isConverting = true;
    convertBtn.disabled = true;
    const originalBtnHtml = convertBtn.innerHTML;
    convertBtn.innerHTML = `<span class="btn-spinner"></span><span>Generating PDF...</span>`;

    try {
      const { jsPDF } = window.jspdf;
      const marginMm = getMarginMm();
      const fitMode = imageFitSelect?.value || 'fit';
      const quality = parseFloat(imageQualitySelect?.value || '0.88') || 0.88;
      let pdf = null;

      for (let i = 0; i < uploadedImages.length; i++) {
        const item = uploadedImages[i];
        const pct = Math.round(((i + 0.5) / uploadedImages.length) * 90);
        updateProgress(`Processing image ${i + 1} of ${uploadedImages.length}...`, pct);

        const rendered = await renderImageToJpegDataUrl(item, quality);
        const [pageW, pageH] = getPageSizeMm(rendered.width, rendered.height);
        const orientation = pageW > pageH ? 'landscape' : 'portrait';

        if (!pdf) {
          pdf = new jsPDF({ orientation, unit: 'mm', format: [pageW, pageH] });
        } else {
          pdf.addPage([pageW, pageH], orientation);
        }

        const usableW = Math.max(10, pageW - marginMm * 2);
        const usableH = Math.max(10, pageH - marginMm * 2);
        const imgAspect = rendered.width / rendered.height;
        const boxAspect = usableW / usableH;

        let drawW = usableW;
        let drawH = usableH;

        if (fitMode === 'original') {
          const pxToMm = 0.264583;
          drawW = rendered.width * pxToMm;
          drawH = rendered.height * pxToMm;
          if (drawW > usableW || drawH > usableH) {
            const scale = Math.min(usableW / drawW, usableH / drawH);
            drawW *= scale;
            drawH *= scale;
          }
        } else if (fitMode === 'fit') {
          if (imgAspect > boxAspect) {
            drawW = usableW;
            drawH = usableW / imgAspect;
          } else {
            drawH = usableH;
            drawW = usableH * imgAspect;
          }
        }

        const x = (pageW - drawW) / 2;
        const y = (pageH - drawH) / 2;
        pdf.addImage(rendered.dataUrl, 'JPEG', x, y, drawW, drawH, undefined, 'FAST');
      }

      updateProgress('Finalizing PDF document...', 96);
      const pdfBlob = pdf.output('blob');

      if (lastPdfUrl) core.revokeManagedUrl(lastPdfUrl);
      lastPdfUrl = core.createManagedUrl(pdfBlob);
      lastPdfName = core.sanitizeFilename(
        pdfFileNameInput?.value || (jpgOnlyMode ? 'orbitstack-jpg-to-pdf' : 'orbitstack-images'),
        jpgOnlyMode ? 'orbitstack-jpg-to-pdf' : 'orbitstack-images',
        '.pdf'
      );

      updateProgress('Done!', 100);

      if (successFileName) successFileName.textContent = lastPdfName;
      if (successPageCount) successPageCount.textContent = String(uploadedImages.length);
      if (successFileSize) successFileSize.textContent = core.formatBytes(pdfBlob.size);

      core.triggerDownload(lastPdfUrl, lastPdfName);
      successModal?.classList.add('active');

      if (window.showToast) {
        window.showToast('PDF generated and downloading!', 'success', 3200);
      }
    } catch (err) {
      console.error('Image to PDF error:', err);
      core.showAlert(workspaceAlert, `Failed to convert images: ${err?.message || 'Unknown error'}`, 'error');
      if (window.showToast) window.showToast('PDF generation failed.', 'error');
    } finally {
      isConverting = false;
      convertBtn.innerHTML = originalBtnHtml;
      convertBtn.disabled = uploadedImages.length === 0;
      setTimeout(() => {
        if (progressWrapper) progressWrapper.classList.remove('visible');
      }, 1500);
    }
  });

  // Success modal actions
  modalCloseBtn?.addEventListener('click', () => successModal?.classList.remove('active'));
  successModal?.addEventListener('click', (e) => {
    if (e.target === successModal) successModal.classList.remove('active');
  });

  downloadPdfBtn?.addEventListener('click', () => {
    if (lastPdfUrl) core.triggerDownload(lastPdfUrl, lastPdfName);
  });

  previewPdfBtn?.addEventListener('click', () => {
    if (lastPdfUrl) window.open(lastPdfUrl, '_blank', 'noopener');
  });

  convertAnotherBtn?.addEventListener('click', () => {
    successModal?.classList.remove('active');
    clearAllImages();
  });
});
