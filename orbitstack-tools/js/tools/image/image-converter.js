/**
 * Orbitstack Tools - Modular Image Converter Controller
 * Powers JPG to PNG, PNG to JPG, Image to WEBP, WEBP to JPG, and General Image Converter.
 * Backed by OrbitstackImageCore with background compositing, quality control, live previews, single & ZIP downloads.
 */

document.addEventListener('DOMContentLoaded', () => {
  const core = window.OrbitstackImageCore;
  if (!core) return;

  core.initFaqAccordion();

  const MAX_FILES = 50;
  const MAX_FILE_BYTES = 50 * 1024 * 1024;

  const workspaceCard = document.getElementById('converterWorkspaceCard');
  const workspaceAlert = document.getElementById('workspaceAlert');
  const chooseImagesBtn = document.getElementById('chooseImagesBtn');
  const imageFileInput = document.getElementById('imageFileInput');
  const imageDropzone = document.getElementById('imageDropzone');
  const convertWorkspace = document.getElementById('convertWorkspace');
  const imageListContainer = document.getElementById('imageListContainer');
  const fileCountBadge = document.getElementById('fileCountBadge');
  const addMoreImagesBtn = document.getElementById('addMoreImagesBtn');
  const clearAllBtn = document.getElementById('clearAllBtn');

  const targetFormatSelect = document.getElementById('targetFormatSelect');
  const bgColorGroup = document.getElementById('bgColorGroup');
  const bgColorInput = document.getElementById('bgColorInput');
  const qualityGroup = document.getElementById('qualityGroup');
  const qualitySlider = document.getElementById('convQualitySlider');
  const qualityValueText = document.getElementById('convQualityVal');

  const convertAllBtn = document.getElementById('convertAllBtn');
  const downloadAllZipBtn = document.getElementById('downloadAllZipBtn');

  const breadcrumbTitle = document.getElementById('breadcrumbTitle');
  const pageMainHeading = document.getElementById('pageMainHeading');
  const pageSubHeading = document.getElementById('pageSubHeading');

  const dataSourceExts = workspaceCard?.dataset.sourceExts
    ? workspaceCard.dataset.sourceExts.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
    : ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'];
  const presetTargetMime = workspaceCard?.dataset.targetMime || '';

  // Legacy query-param adaptation when loaded via image-converter.html
  const urlParams = new URLSearchParams(window.location.search);
  const queryFormat = urlParams.get('format') || urlParams.get('to');
  if (!presetTargetMime && targetFormatSelect) {
    if (queryFormat === 'png') {
      targetFormatSelect.value = 'image/png';
      if (breadcrumbTitle) breadcrumbTitle.textContent = 'JPG to PNG';
      if (pageMainHeading) pageMainHeading.innerHTML = `JPG to <span class="gradient-text" style="background: var(--primary-gradient); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;">PNG Converter</span>`;
      if (pageSubHeading) pageSubHeading.textContent = 'Convert JPG/JPEG photos to lossless PNG images directly in your browser.';
    } else if (queryFormat === 'jpg' || queryFormat === 'jpeg') {
      targetFormatSelect.value = 'image/jpeg';
      if (breadcrumbTitle) breadcrumbTitle.textContent = 'PNG to JPG';
      if (pageMainHeading) pageMainHeading.innerHTML = `PNG to <span class="gradient-text" style="background: var(--primary-gradient); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;">JPG Converter</span>`;
      if (pageSubHeading) pageSubHeading.textContent = 'Convert transparent PNG or WEBP images to lightweight JPG with selectable background fill.';
    } else if (queryFormat === 'webp') {
      targetFormatSelect.value = 'image/webp';
      if (breadcrumbTitle) breadcrumbTitle.textContent = 'Image to WEBP';
      if (pageMainHeading) pageMainHeading.innerHTML = `Image to <span class="gradient-text" style="background: var(--primary-gradient); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;">WEBP Converter</span>`;
      if (pageSubHeading) pageSubHeading.textContent = 'Convert images to modern WebP format for faster websites and compact file size.';
    }
  } else if (presetTargetMime && targetFormatSelect) {
    targetFormatSelect.value = presetTargetMime;
  }

  let uploadedImages = []; // { id, signature, file, name, size, width, height, objectUrl, img, result }
  let isProcessing = false;

  function activeTargetMime() {
    return presetTargetMime || targetFormatSelect?.value || 'image/png';
  }

  function syncSettingsVisibility() {
    const mime = activeTargetMime();
    if (bgColorGroup) {
      bgColorGroup.style.display = mime === 'image/jpeg' ? 'block' : 'none';
    }
    if (qualityGroup) {
      qualityGroup.style.display = mime === 'image/png' ? 'none' : 'block';
    }
  }

  qualitySlider?.addEventListener('input', () => {
    if (qualityValueText) qualityValueText.textContent = `${qualitySlider.value}%`;
  });

  targetFormatSelect?.addEventListener('change', () => {
    syncSettingsVisibility();
    // Clear stale converted results when format changes
    uploadedImages.forEach((item) => {
      if (item.result?.url) core.revokeManagedUrl(item.result.url);
      item.result = null;
    });
    if (downloadAllZipBtn) downloadAllZipBtn.style.display = 'none';
    renderImageList();
  });

  document.querySelectorAll('[data-bg-swatch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (bgColorInput) bgColorInput.value = btn.dataset.bgSwatch;
    });
  });

  function clearItemUrls(item) {
    if (item.objectUrl) core.revokeManagedUrl(item.objectUrl);
    if (item.result?.url) core.revokeManagedUrl(item.result.url);
  }

  function resetAll() {
    if (isProcessing) return;
    uploadedImages.forEach(clearItemUrls);
    uploadedImages = [];
    core.hideAlert(workspaceAlert);
    if (downloadAllZipBtn) downloadAllZipBtn.style.display = 'none';
    renderImageList();
  }

  function renderImageList() {
    if (uploadedImages.length === 0) {
      if (convertWorkspace) convertWorkspace.style.display = 'none';
      if (imageDropzone) imageDropzone.style.display = 'block';
      return;
    }

    if (imageDropzone) imageDropzone.style.display = 'none';
    if (convertWorkspace) convertWorkspace.style.display = 'block';
    if (fileCountBadge) fileCountBadge.textContent = String(uploadedImages.length);

    const hasCompleted = uploadedImages.some((x) => x.result?.blob);
    if (downloadAllZipBtn) {
      downloadAllZipBtn.style.display = hasCompleted && uploadedImages.length > 1 ? 'inline-flex' : 'none';
    }

    if (!imageListContainer) return;
    imageListContainer.innerHTML = '';

    uploadedImages.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = 'image-result-card';

      const res = item.result;
      const diffBadge = res
        ? (() => {
          const deltaPct = item.size > 0 ? Math.round(((res.size - item.size) / item.size) * 100) : 0;
          const sign = deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`;
          return `<span class="img-status-pill ${deltaPct <= 0 ? 'pill-success' : 'pill-neutral'}">${core.formatBytes(item.size)} &rarr; ${core.formatBytes(res.size)} (${sign})</span>`;
        })()
        : `<span class="img-status-pill pill-pending">${item.width}&times;${item.height} &bull; ${core.formatBytes(item.size)}</span>`;

      row.innerHTML = `
        <div class="img-card-left">
          <div class="compare-thumb-box single-thumb">
            <img src="${res ? res.url : item.objectUrl}" alt="${core.escapeHtml(item.name)}">
          </div>
          <div class="img-card-meta">
            <div class="file-name" title="${core.escapeHtml(item.name)}">${core.escapeHtml(item.name)}</div>
            <div style="margin-top: 4px;">${diffBadge}</div>
          </div>
        </div>
        <div class="img-card-actions">
          ${res ? `<button type="button" class="btn-outline-sm" data-download-one>Download ${core.escapeHtml(res.extLabel)}</button>` : ''}
          <button type="button" class="btn-icon-action btn-remove-item" data-remove-one title="Remove image" aria-label="Remove ${core.escapeHtml(item.name)}">&times;</button>
        </div>
      `;

      row.querySelector('[data-download-one]')?.addEventListener('click', () => {
        if (res) core.triggerDownload(res.url, res.filename);
      });

      row.querySelector('[data-remove-one]')?.addEventListener('click', () => {
        if (isProcessing) return;
        const [removed] = uploadedImages.splice(index, 1);
        if (removed) clearItemUrls(removed);
        renderImageList();
      });

      imageListContainer.appendChild(row);
    });
  }

  async function handleIncomingFiles(fileList) {
    if (!fileList || !fileList.length || isProcessing) return;
    core.hideAlert(workspaceAlert);

    const errors = [];
    for (const file of Array.from(fileList)) {
      if (uploadedImages.length >= MAX_FILES) {
        errors.push(`Maximum limit of ${MAX_FILES} images reached.`);
        break;
      }
      if (!core.isValidImageFile(file, dataSourceExts)) {
        errors.push(`"${file.name}" is unsupported here (accepted: ${dataSourceExts.map((e) => e.toUpperCase()).join(', ')}).`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        errors.push(`"${file.name}" exceeds the 50 MB size limit.`);
        continue;
      }
      const sig = `${file.name}::${file.size}::${file.lastModified}`;
      if (uploadedImages.some((x) => x.signature === sig)) continue;

      try {
        const decoded = await core.decodeImageFile(file);
        uploadedImages.push({
          id: 'cv_' + Math.random().toString(36).slice(2, 9),
          signature: sig,
          file,
          name: file.name,
          size: file.size,
          width: decoded.width,
          height: decoded.height,
          objectUrl: decoded.objectUrl,
          img: decoded.img,
          result: null
        });
      } catch (err) {
        errors.push(err.message);
      }
    }

    if (errors.length) {
      core.showAlert(workspaceAlert, errors.slice(0, 3).join(' '), 'error');
    }
    renderImageList();
  }

  core.setupUploadZone({
    dropzone: imageDropzone,
    container: workspaceCard,
    fileInput: imageFileInput,
    chooseBtn: chooseImagesBtn,
    addMoreBtn: addMoreImagesBtn,
    isBusy: () => isProcessing,
    onFiles: handleIncomingFiles
  });

  clearAllBtn?.addEventListener('click', resetAll);

  async function convertOne(item, targetMime, quality, bgColor) {
    const outCanvas = core.drawHighQuality(item.img, item.width, item.height, {
      fillBackground: targetMime === 'image/jpeg' ? (bgColor || '#FFFFFF') : null
    });
    const blob = await core.canvasToBlob(outCanvas, targetMime, quality);
    outCanvas.width = 0;
    outCanvas.height = 0;

    const ext = core.mimeToExt(blob.type || targetMime);
    const filename = core.sanitizeFilename(item.name.replace(/\.[^/.]+$/, ''), 'orbitstack-converted', `.${ext}`);
    if (item.result?.url) core.revokeManagedUrl(item.result.url);
    const url = core.createManagedUrl(blob);

    item.result = {
      blob,
      url,
      filename,
      size: blob.size,
      extLabel: ext.toUpperCase()
    };
  }

  convertAllBtn?.addEventListener('click', async () => {
    if (!uploadedImages.length || isProcessing) return;

    const targetMime = activeTargetMime();
    const quality = Math.max(0.1, Math.min(1, Number(qualitySlider?.value || 92) / 100));
    const bgColor = bgColorInput?.value || '#FFFFFF';

    isProcessing = true;
    convertAllBtn.disabled = true;
    const origHtml = convertAllBtn.innerHTML;
    convertAllBtn.innerHTML = `<span class="btn-spinner"></span><span>Converting...</span>`;
    core.hideAlert(workspaceAlert);

    try {
      for (let i = 0; i < uploadedImages.length; i++) {
        await convertOne(uploadedImages[i], targetMime, quality, bgColor);
      }

      renderImageList();

      if (uploadedImages.length === 1 && uploadedImages[0].result) {
        core.triggerDownload(uploadedImages[0].result.url, uploadedImages[0].result.filename);
        if (window.showToast) {
          window.showToast(`Converted to ${uploadedImages[0].result.extLabel} (${core.formatBytes(uploadedImages[0].result.size)})!`, 'success');
        }
      } else {
        if (window.showToast) {
          window.showToast(`Converted ${uploadedImages.length} images! Download individually or as ZIP.`, 'success');
        }
      }
    } catch (err) {
      console.error('Conversion error:', err);
      core.showAlert(workspaceAlert, 'Conversion failed: ' + (err.message || 'Unknown error'), 'error');
    } finally {
      isProcessing = false;
      convertAllBtn.disabled = false;
      convertAllBtn.innerHTML = origHtml;
    }
  });

  downloadAllZipBtn?.addEventListener('click', async () => {
    const completed = uploadedImages.filter((x) => x.result?.blob);
    if (!completed.length) return;
    downloadAllZipBtn.disabled = true;
    try {
      const extLabel = core.mimeToExt(activeTargetMime()).toUpperCase();
      await core.downloadAsZip(
        completed.map((x) => ({ filename: x.result.filename, blob: x.result.blob })),
        `Orbitstack_${extLabel}_Images.zip`
      );
      if (window.showToast) window.showToast('Downloading ZIP archive!', 'success');
    } catch (err) {
      core.showAlert(workspaceAlert, err.message || 'ZIP creation failed.', 'error');
    } finally {
      downloadAllZipBtn.disabled = false;
    }
  });

  syncSettingsVisibility();
  renderImageList();
});
