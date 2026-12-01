/**
 * Orbitstack Tools - Image Resizer Controller
 * Powered by OrbitstackImageCore: pixels, percentage scaling, presets, aspect lock, quality, and stepped downscaling.
 */

document.addEventListener('DOMContentLoaded', () => {
  const core = window.OrbitstackImageCore;
  if (!core) return;

  core.initFaqAccordion();

  const chooseImageBtn = document.getElementById('chooseImageBtn');
  const imageFileInput = document.getElementById('imageFileInput');
  const imageDropzone = document.getElementById('imageDropzone');
  const workspaceAlert = document.getElementById('workspaceAlert');
  const resizerWorkspace = document.getElementById('resizerWorkspace');
  const imagePreview = document.getElementById('imagePreview');
  const originalDimensionsLabel = document.getElementById('originalDimensionsLabel');
  const outputDimensionsLabel = document.getElementById('outputDimensionsLabel');
  const percentResizeInput = document.getElementById('percentResizeInput');
  const widthInput = document.getElementById('widthInput');
  const heightInput = document.getElementById('heightInput');
  const aspectRatioCheck = document.getElementById('aspectRatioCheck');
  const formatSelect = document.getElementById('formatSelect');
  const resizeQualitySlider = document.getElementById('resizeQualitySlider');
  const resizeQualityVal = document.getElementById('resizeQualityVal');
  const resizeDownloadBtn = document.getElementById('resizeDownloadBtn');
  const changeImageBtn = document.getElementById('changeImageBtn');
  const resetResizerBtn = document.getElementById('resetResizerBtn');

  let currentImg = null;
  let currentObjectUrl = null;
  let originalWidth = 0;
  let originalHeight = 0;
  let originalMime = 'image/jpeg';
  let originalFileName = 'image';
  let originalSizeBytes = 0;

  function updateTargetSummary() {
    const w = parseInt(widthInput?.value || '0', 10) || 0;
    const h = parseInt(heightInput?.value || '0', 10) || 0;
    if (outputDimensionsLabel) {
      outputDimensionsLabel.textContent = `Target Output: ${w} × ${h} px`;
    }
  }

  function resetWorkspace() {
    if (currentObjectUrl) {
      core.revokeManagedUrl(currentObjectUrl);
      currentObjectUrl = null;
    }
    currentImg = null;
    originalWidth = 0;
    originalHeight = 0;
    core.hideAlert(workspaceAlert);
    if (resizerWorkspace) resizerWorkspace.style.display = 'none';
    if (imageDropzone) imageDropzone.style.display = 'block';
  }

  async function handleFiles(files) {
    if (!files || !files.length) return;
    const file = files[0];
    core.hideAlert(workspaceAlert);

    if (!core.isValidImageFile(file, ['jpg', 'jpeg', 'png', 'webp'])) {
      core.showAlert(workspaceAlert, `"${file.name}" is not a valid JPG, PNG, or WEBP image.`, 'error');
      return;
    }

    try {
      const decoded = await core.decodeImageFile(file);
      if (currentObjectUrl) core.revokeManagedUrl(currentObjectUrl);

      currentImg = decoded.img;
      currentObjectUrl = decoded.objectUrl;
      originalWidth = decoded.width;
      originalHeight = decoded.height;
      originalSizeBytes = file.size;
      originalMime = file.type || (file.name.toLowerCase().endsWith('.png') ? 'image/png' : file.name.toLowerCase().endsWith('.webp') ? 'image/webp' : 'image/jpeg');
      originalFileName = file.name.replace(/\.[^/.]+$/, '') || 'image';

      if (imagePreview) imagePreview.src = currentObjectUrl;
      if (originalDimensionsLabel) {
        originalDimensionsLabel.textContent = `Original: ${originalWidth} × ${originalHeight} px (${core.formatBytes(originalSizeBytes)})`;
      }
      if (widthInput) widthInput.value = String(originalWidth);
      if (heightInput) heightInput.value = String(originalHeight);
      if (percentResizeInput) percentResizeInput.value = '100';
      updateTargetSummary();

      if (imageDropzone) imageDropzone.style.display = 'none';
      if (resizerWorkspace) resizerWorkspace.style.display = 'block';
    } catch (err) {
      core.showAlert(workspaceAlert, err.message || 'Could not load image.', 'error');
    }
  }

  core.setupUploadZone({
    dropzone: imageDropzone,
    fileInput: imageFileInput,
    chooseBtn: chooseImageBtn,
    isBusy: () => false,
    onFiles: handleFiles
  });

  changeImageBtn?.addEventListener('click', () => imageFileInput?.click());
  resetResizerBtn?.addEventListener('click', resetWorkspace);

  widthInput?.addEventListener('input', () => {
    const w = parseInt(widthInput.value, 10);
    if (aspectRatioCheck?.checked && originalWidth > 0 && !isNaN(w) && w > 0) {
      heightInput.value = String(Math.max(1, Math.round((w / originalWidth) * originalHeight)));
    }
    updateTargetSummary();
  });

  heightInput?.addEventListener('input', () => {
    const h = parseInt(heightInput.value, 10);
    if (aspectRatioCheck?.checked && originalHeight > 0 && !isNaN(h) && h > 0) {
      widthInput.value = String(Math.max(1, Math.round((h / originalHeight) * originalWidth)));
    }
    updateTargetSummary();
  });

  function applyPercentScale(pct) {
    if (!originalWidth || !originalHeight) return;
    const clamped = Math.max(1, Math.min(500, pct));
    if (percentResizeInput) percentResizeInput.value = String(clamped);
    if (aspectRatioCheck) aspectRatioCheck.checked = true;
    widthInput.value = String(Math.max(1, Math.round((originalWidth * clamped) / 100)));
    heightInput.value = String(Math.max(1, Math.round((originalHeight * clamped) / 100)));
    updateTargetSummary();
  }

  document.querySelectorAll('.percent-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyPercentScale(parseInt(btn.dataset.pct || '100', 10));
    });
  });

  percentResizeInput?.addEventListener('input', () => {
    const pct = parseFloat(percentResizeInput.value);
    if (!isNaN(pct) && pct > 0) applyPercentScale(pct);
  });

  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const w = parseInt(btn.getAttribute('data-w'), 10);
      const h = parseInt(btn.getAttribute('data-h'), 10);
      if (widthInput) widthInput.value = String(w);
      if (heightInput) heightInput.value = String(h);
      if (aspectRatioCheck) aspectRatioCheck.checked = false;
      updateTargetSummary();
    });
  });

  resizeQualitySlider?.addEventListener('input', () => {
    if (resizeQualityVal) resizeQualityVal.textContent = `${resizeQualitySlider.value}%`;
  });

  resizeDownloadBtn?.addEventListener('click', async () => {
    if (!currentImg) return;
    core.hideAlert(workspaceAlert);

    const targetW = parseInt(widthInput?.value || '0', 10);
    const targetH = parseInt(heightInput?.value || '0', 10);

    if (isNaN(targetW) || isNaN(targetH) || targetW < 1 || targetH < 1 || targetW > 12000 || targetH > 12000) {
      core.showAlert(workspaceAlert, 'Please enter valid width and height values between 1 and 12000 px.', 'error');
      return;
    }

    let outMime = formatSelect?.value === 'original' ? originalMime : formatSelect?.value;
    if (!outMime || outMime === 'original') outMime = 'image/jpeg';

    const quality = Math.max(0.1, Math.min(1, Number(resizeQualitySlider?.value || 92) / 100));

    try {
      const outCanvas = core.drawHighQuality(currentImg, targetW, targetH, {
        fillBackground: outMime === 'image/jpeg' ? '#FFFFFF' : null
      });
      const blob = await core.canvasToBlob(outCanvas, outMime, quality);
      outCanvas.width = 0;
      outCanvas.height = 0;

      const ext = `.${core.mimeToExt(blob.type || outMime)}`;
      const outName = core.sanitizeFilename(`${originalFileName}_${targetW}x${targetH}`, 'orbitstack-resized', ext);
      core.triggerDownload(blob, outName);

      if (outputDimensionsLabel) {
        outputDimensionsLabel.textContent = `Downloaded: ${targetW} × ${targetH} px (${core.formatBytes(blob.size)})`;
      }
      if (window.showToast) window.showToast(`Resized to ${targetW}×${targetH}px (${core.formatBytes(blob.size)})!`, 'success');
    } catch (err) {
      console.error('Resize error:', err);
      core.showAlert(workspaceAlert, 'Failed to resize image: ' + (err.message || 'Unknown error'), 'error');
    }
  });
});
