/**
 * Orbitstack Tools - Dedicated Client-Side Image Editor
 * Supports live brightness, contrast, saturation, blur adjustments, 90/180 rotation,
 * horizontal/vertical flips, interactive crop region apply, Undo/Redo stack, Reset,
 * and multi-format JPG/PNG/WEBP export.
 */

document.addEventListener('DOMContentLoaded', () => {
  const core = window.OrbitstackImageCore;
  if (!core) return;

  core.initFaqAccordion();

  const imageDropzone = document.getElementById('imageDropzone');
  const imageFileInput = document.getElementById('imageFileInput');
  const chooseImageBtn = document.getElementById('chooseImageBtn');
  const workspaceAlert = document.getElementById('workspaceAlert');
  const editorWorkspace = document.getElementById('editorWorkspace');

  const editorCanvas = document.getElementById('editorCanvas');
  const canvasInfoLabel = document.getElementById('canvasInfoLabel');

  const brightnessSlider = document.getElementById('brightnessSlider');
  const contrastSlider = document.getElementById('contrastSlider');
  const saturationSlider = document.getElementById('saturationSlider');
  const blurSlider = document.getElementById('blurSlider');

  const brightnessVal = document.getElementById('brightnessVal');
  const contrastVal = document.getElementById('contrastVal');
  const saturationVal = document.getElementById('saturationVal');
  const blurVal = document.getElementById('blurVal');

  const rotateLeftBtn = document.getElementById('rotateLeftBtn');
  const rotateRightBtn = document.getElementById('rotateRightBtn');
  const flipHBtn = document.getElementById('flipHBtn');
  const flipVBtn = document.getElementById('flipVBtn');

  const toggleCropModeBtn = document.getElementById('toggleCropModeBtn');
  const applyCropBtn = document.getElementById('applyCropBtn');
  const cancelCropBtn = document.getElementById('cancelCropBtn');

  const undoBtn = document.getElementById('undoBtn');
  const redoBtn = document.getElementById('redoBtn');
  const resetAdjustmentsBtn = document.getElementById('resetAdjustmentsBtn');
  const changeImageBtn = document.getElementById('changeImageBtn');

  const exportFormatSelect = document.getElementById('exportFormatSelect');
  const exportQualitySlider = document.getElementById('exportQualitySlider');
  const exportQualityVal = document.getElementById('exportQualityVal');
  const exportImageBtn = document.getElementById('exportImageBtn');

  if (!editorCanvas) return;
  const ctx = editorCanvas.getContext('2d');

  const DEFAULT_STATE = {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    blur: 0,
    rotationDeg: 0,
    flipH: false,
    flipV: false,
    // Crop in normalized [0..1] coordinates of rotated+flipped source
    cropNorm: { x: 0, y: 0, w: 1, h: 1 }
  };

  let originalImg = null;
  let currentObjectUrl = null;
  let originalName = 'edited-image';
  let state = cloneState(DEFAULT_STATE);
  let undoStack = [];
  let redoStack = [];

  let isCropping = false;
  let cropDraft = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
  let isDraggingCrop = false;
  let dragStart = { x: 0, y: 0 };

  function cloneState(s) {
    return {
      ...s,
      cropNorm: { ...s.cropNorm }
    };
  }

  function pushHistory(prevStateSnapshot) {
    undoStack.push(cloneState(prevStateSnapshot));
    if (undoStack.length > 30) undoStack.shift();
    redoStack = [];
    syncHistoryButtons();
  }

  function syncHistoryButtons() {
    if (undoBtn) undoBtn.disabled = undoStack.length === 0;
    if (redoBtn) redoBtn.disabled = redoStack.length === 0;
  }

  function syncSliderControls() {
    if (brightnessSlider) brightnessSlider.value = String(state.brightness);
    if (contrastSlider) contrastSlider.value = String(state.contrast);
    if (saturationSlider) saturationSlider.value = String(state.saturation);
    if (blurSlider) blurSlider.value = String(state.blur);

    if (brightnessVal) brightnessVal.textContent = `${state.brightness}%`;
    if (contrastVal) contrastVal.textContent = `${state.contrast}%`;
    if (saturationVal) saturationVal.textContent = `${state.saturation}%`;
    if (blurVal) blurVal.textContent = `${state.blur} px`;
  }

  function buildTransformedBaseCanvas(includeCrop = true, includeFilters = true) {
    const normRot = ((state.rotationDeg % 360) + 360) % 360;
    const swapped = normRot === 90 || normRot === 270;
    const fullW = swapped ? originalImg.naturalHeight : originalImg.naturalWidth;
    const fullH = swapped ? originalImg.naturalWidth : originalImg.naturalHeight;

    const temp = document.createElement('canvas');
    temp.width = fullW;
    temp.height = fullH;
    const tCtx = temp.getContext('2d');
    tCtx.imageSmoothingEnabled = true;
    tCtx.imageSmoothingQuality = 'high';

    if (includeFilters) {
      tCtx.filter = `brightness(${state.brightness}%) contrast(${state.contrast}%) saturate(${state.saturation}%) blur(${state.blur}px)`;
    }

    tCtx.translate(fullW / 2, fullH / 2);
    tCtx.rotate((normRot * Math.PI) / 180);
    tCtx.scale(state.flipH ? -1 : 1, state.flipV ? -1 : 1);
    tCtx.drawImage(originalImg, -originalImg.naturalWidth / 2, -originalImg.naturalHeight / 2);

    if (!includeCrop || (state.cropNorm.x === 0 && state.cropNorm.y === 0 && state.cropNorm.w === 1 && state.cropNorm.h === 1)) {
      return temp;
    }

    const sx = Math.max(0, Math.round(state.cropNorm.x * fullW));
    const sy = Math.max(0, Math.round(state.cropNorm.y * fullH));
    const sw = Math.max(1, Math.min(fullW - sx, Math.round(state.cropNorm.w * fullW)));
    const sh = Math.max(1, Math.min(fullH - sy, Math.round(state.cropNorm.h * fullH)));

    const cropped = document.createElement('canvas');
    cropped.width = sw;
    cropped.height = sh;
    const cCtx = cropped.getContext('2d');
    cCtx.drawImage(temp, sx, sy, sw, sh, 0, 0, sw, sh);
    temp.width = 0;
    temp.height = 0;
    return cropped;
  }

  function renderPreview() {
    if (!originalImg) return;

    const fullRendered = buildTransformedBaseCanvas(true, true);
    const maxW = 760;
    const maxH = 480;
    const scale = Math.min(1, maxW / fullRendered.width, maxH / fullRendered.height);

    editorCanvas.width = Math.max(1, Math.round(fullRendered.width * scale));
    editorCanvas.height = Math.max(1, Math.round(fullRendered.height * scale));

    ctx.clearRect(0, 0, editorCanvas.width, editorCanvas.height);
    ctx.drawImage(fullRendered, 0, 0, editorCanvas.width, editorCanvas.height);

    if (canvasInfoLabel) {
      canvasInfoLabel.textContent = `Output Resolution: ${fullRendered.width} × ${fullRendered.height} px • Rotation: ${state.rotationDeg}°`;
    }

    fullRendered.width = 0;
    fullRendered.height = 0;

    if (isCropping) {
      const rx = cropDraft.x * editorCanvas.width;
      const ry = cropDraft.y * editorCanvas.height;
      const rw = cropDraft.w * editorCanvas.width;
      const rh = cropDraft.h * editorCanvas.height;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.fillRect(0, 0, editorCanvas.width, ry);
      ctx.fillRect(0, ry, rx, rh);
      ctx.fillRect(rx + rw, ry, editorCanvas.width - (rx + rw), rh);
      ctx.fillRect(0, ry + rh, editorCanvas.width, editorCanvas.height - (ry + rh));

      ctx.strokeStyle = '#8B5CF6';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, rw, rh);
    }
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

      originalImg = decoded.img;
      currentObjectUrl = decoded.objectUrl;
      originalName = file.name.replace(/\.[^/.]+$/, '') || 'edited-image';
      state = cloneState(DEFAULT_STATE);
      undoStack = [];
      redoStack = [];
      isCropping = false;
      syncCropModeButtons();
      syncSliderControls();
      syncHistoryButtons();

      if (imageDropzone) imageDropzone.style.display = 'none';
      if (editorWorkspace) editorWorkspace.style.display = 'block';
      renderPreview();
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

  function bindAdjustmentSlider(sliderEl, labelEl, prop, suffix) {
    if (!sliderEl) return;
    let beforeDragSnapshot = null;
    sliderEl.addEventListener('mousedown', () => { beforeDragSnapshot = cloneState(state); });
    sliderEl.addEventListener('touchstart', () => { beforeDragSnapshot = cloneState(state); }, { passive: true });
    sliderEl.addEventListener('input', () => {
      state[prop] = Number(sliderEl.value);
      if (labelEl) labelEl.textContent = `${state[prop]}${suffix}`;
      renderPreview();
    });
    sliderEl.addEventListener('change', () => {
      if (beforeDragSnapshot && beforeDragSnapshot[prop] !== state[prop]) {
        pushHistory(beforeDragSnapshot);
      }
      beforeDragSnapshot = null;
    });
  }

  bindAdjustmentSlider(brightnessSlider, brightnessVal, 'brightness', '%');
  bindAdjustmentSlider(contrastSlider, contrastVal, 'contrast', '%');
  bindAdjustmentSlider(saturationSlider, saturationVal, 'saturation', '%');
  bindAdjustmentSlider(blurSlider, blurVal, 'blur', ' px');

  rotateLeftBtn?.addEventListener('click', () => {
    if (!originalImg) return;
    pushHistory(state);
    state.rotationDeg = (((state.rotationDeg - 90) % 360) + 360) % 360;
    renderPreview();
  });

  rotateRightBtn?.addEventListener('click', () => {
    if (!originalImg) return;
    pushHistory(state);
    state.rotationDeg = (((state.rotationDeg + 90) % 360) + 360) % 360;
    renderPreview();
  });

  flipHBtn?.addEventListener('click', () => {
    if (!originalImg) return;
    pushHistory(state);
    state.flipH = !state.flipH;
    renderPreview();
  });

  flipVBtn?.addEventListener('click', () => {
    if (!originalImg) return;
    pushHistory(state);
    state.flipV = !state.flipV;
    renderPreview();
  });

  function syncCropModeButtons() {
    if (toggleCropModeBtn) toggleCropModeBtn.style.display = isCropping ? 'none' : 'inline-flex';
    if (applyCropBtn) applyCropBtn.style.display = isCropping ? 'inline-flex' : 'none';
    if (cancelCropBtn) cancelCropBtn.style.display = isCropping ? 'inline-flex' : 'none';
    editorCanvas.style.cursor = isCropping ? 'crosshair' : 'default';
  }

  toggleCropModeBtn?.addEventListener('click', () => {
    if (!originalImg) return;
    isCropping = true;
    cropDraft = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
    syncCropModeButtons();
    renderPreview();
  });

  cancelCropBtn?.addEventListener('click', () => {
    isCropping = false;
    syncCropModeButtons();
    renderPreview();
  });

  applyCropBtn?.addEventListener('click', () => {
    if (!originalImg || !isCropping) return;
    pushHistory(state);
    // Compose cropDraft onto current cropNorm
    const c = state.cropNorm;
    state.cropNorm = {
      x: c.x + cropDraft.x * c.w,
      y: c.y + cropDraft.y * c.h,
      w: Math.max(0.02, cropDraft.w * c.w),
      h: Math.max(0.02, cropDraft.h * c.h)
    };
    isCropping = false;
    syncCropModeButtons();
    renderPreview();
    if (window.showToast) window.showToast('Crop applied! Export anytime or click Undo.', 'success');
  });

  function normCoords(clientX, clientY) {
    const rect = editorCanvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / (rect.width || 1))),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / (rect.height || 1)))
    };
  }

  editorCanvas.addEventListener('mousedown', (e) => {
    if (!isCropping) return;
    isDraggingCrop = true;
    dragStart = normCoords(e.clientX, e.clientY);
    cropDraft = { x: dragStart.x, y: dragStart.y, w: 0.05, h: 0.05 };
  });

  window.addEventListener('mousemove', (e) => {
    if (!isCropping || !isDraggingCrop) return;
    const p = normCoords(e.clientX, e.clientY);
    cropDraft = {
      x: Math.min(dragStart.x, p.x),
      y: Math.min(dragStart.y, p.y),
      w: Math.max(0.04, Math.abs(p.x - dragStart.x)),
      h: Math.max(0.04, Math.abs(p.y - dragStart.y))
    };
    renderPreview();
  });

  window.addEventListener('mouseup', () => {
    isDraggingCrop = false;
  });

  undoBtn?.addEventListener('click', () => {
    if (!undoStack.length) return;
    redoStack.push(cloneState(state));
    state = undoStack.pop();
    isCropping = false;
    syncCropModeButtons();
    syncSliderControls();
    syncHistoryButtons();
    renderPreview();
  });

  redoBtn?.addEventListener('click', () => {
    if (!redoStack.length) return;
    undoStack.push(cloneState(state));
    state = redoStack.pop();
    isCropping = false;
    syncCropModeButtons();
    syncSliderControls();
    syncHistoryButtons();
    renderPreview();
  });

  resetAdjustmentsBtn?.addEventListener('click', () => {
    if (!originalImg) return;
    pushHistory(state);
    state = cloneState(DEFAULT_STATE);
    isCropping = false;
    syncCropModeButtons();
    syncSliderControls();
    renderPreview();
    if (window.showToast) window.showToast('All adjustments reset to original.', 'info');
  });

  exportQualitySlider?.addEventListener('input', () => {
    if (exportQualityVal) exportQualityVal.textContent = `${exportQualitySlider.value}%`;
  });

  exportImageBtn?.addEventListener('click', async () => {
    if (!originalImg) return;
    core.hideAlert(workspaceAlert);

    const targetMime = exportFormatSelect?.value || 'image/png';
    const quality = Math.max(0.1, Math.min(1, Number(exportQualitySlider?.value || 92) / 100));

    try {
      const rendered = buildTransformedBaseCanvas(true, true);
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = rendered.width;
      exportCanvas.height = rendered.height;
      const eCtx = exportCanvas.getContext('2d', { alpha: targetMime !== 'image/jpeg' });
      if (targetMime === 'image/jpeg') {
        eCtx.fillStyle = '#FFFFFF';
        eCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
      }
      eCtx.drawImage(rendered, 0, 0);
      rendered.width = 0;
      rendered.height = 0;

      const blob = await core.canvasToBlob(exportCanvas, targetMime, quality);
      exportCanvas.width = 0;
      exportCanvas.height = 0;

      const ext = `.${core.mimeToExt(blob.type || targetMime)}`;
      const filename = core.sanitizeFilename(`${originalName}_edited`, 'orbitstack-edited', ext);
      core.triggerDownload(blob, filename);

      if (window.showToast) window.showToast(`Exported ${ext.slice(1).toUpperCase()} (${core.formatBytes(blob.size)})!`, 'success');
    } catch (err) {
      console.error('Editor export error:', err);
      core.showAlert(workspaceAlert, 'Export failed: ' + (err.message || 'Unknown error'), 'error');
    }
  });
});
