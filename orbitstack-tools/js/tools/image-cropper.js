/**
 * Orbitstack Tools - Image Cropper Controller
 * Interactive move & 8-handle resize crop selection, aspect ratio locks (1:1, 4:3, 16:9, 3:2, Freeform),
 * 90-degree rotation, horizontal/vertical flip, live crop preview canvas, and multi-format export.
 */

document.addEventListener('DOMContentLoaded', () => {
  const core = window.OrbitstackImageCore;
  if (!core) return;

  core.initFaqAccordion();

  const chooseImageBtn = document.getElementById('chooseImageBtn');
  const imageFileInput = document.getElementById('imageFileInput');
  const imageDropzone = document.getElementById('imageDropzone');
  const workspaceAlert = document.getElementById('workspaceAlert');
  const cropperWorkspace = document.getElementById('cropperWorkspace');
  const cropCanvas = document.getElementById('cropCanvas');
  const cropPreviewCanvas = document.getElementById('cropPreviewCanvas');
  const selectionSizeLabel = document.getElementById('selectionSizeLabel');
  const rotateLeftBtn = document.getElementById('rotateLeftBtn');
  const rotateRightBtn = document.getElementById('rotateRightBtn');
  const flipHBtn = document.getElementById('flipHBtn');
  const flipVBtn = document.getElementById('flipVBtn');
  const changeImageBtn = document.getElementById('changeImageBtn');
  const resetCropBtn = document.getElementById('resetCropBtn');
  const cropFormatSelect = document.getElementById('cropFormatSelect');
  const cropDownloadBtn = document.getElementById('cropDownloadBtn');

  if (!cropCanvas) return;
  const ctx = cropCanvas.getContext('2d');

  let originalImg = null;
  let currentObjectUrl = null;
  let sourceCanvas = null;
  let rotationDeg = 0;
  let flipH = false;
  let flipV = false;
  let originalFileName = 'cropped_image';
  let originalMime = 'image/jpeg';

  let activeRatio = 'free';
  let cropBox = { x: 0, y: 0, width: 0, height: 0 };

  // Pointer interaction state: 'new' | 'move' | 'nw'|'n'|'ne'|'e'|'se'|'s'|'sw'|'w' | null
  let dragMode = null;
  let dragStart = { x: 0, y: 0 };
  let boxStart = { x: 0, y: 0, width: 0, height: 0 };

  const HANDLE_RADIUS = 7;

  function ratioNumber(name) {
    if (name === '1:1') return 1;
    if (name === '4:3') return 4 / 3;
    if (name === '16:9') return 16 / 9;
    if (name === '3:2') return 3 / 2;
    return null;
  }

  function resetAll() {
    if (currentObjectUrl) {
      core.revokeManagedUrl(currentObjectUrl);
      currentObjectUrl = null;
    }
    originalImg = null;
    if (sourceCanvas) {
      sourceCanvas.width = 0;
      sourceCanvas.height = 0;
      sourceCanvas = null;
    }
    rotationDeg = 0;
    flipH = false;
    flipV = false;
    core.hideAlert(workspaceAlert);
    if (cropperWorkspace) cropperWorkspace.style.display = 'none';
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

      originalImg = decoded.img;
      currentObjectUrl = decoded.objectUrl;
      rotationDeg = 0;
      flipH = false;
      flipV = false;
      originalMime = file.type || (file.name.toLowerCase().endsWith('.png') ? 'image/png' : file.name.toLowerCase().endsWith('.webp') ? 'image/webp' : 'image/jpeg');
      originalFileName = file.name.replace(/\.[^/.]+$/, '') || 'image';

      if (imageDropzone) imageDropzone.style.display = 'none';
      if (cropperWorkspace) cropperWorkspace.style.display = 'block';

      rebuildTransformedSource();
      initCanvasAndCrop();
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
  resetCropBtn?.addEventListener('click', () => {
    if (!originalImg) {
      resetAll();
      return;
    }
    rotationDeg = 0;
    flipH = false;
    flipV = false;
    activeRatio = 'free';
    document.querySelectorAll('.ratio-btn').forEach((b) => {
      b.classList.toggle('active-ratio', b.dataset.ratio === 'free');
    });
    rebuildTransformedSource();
    initCanvasAndCrop();
  });

  function rebuildTransformedSource() {
    if (!originalImg) return;
    const normalized = ((rotationDeg % 360) + 360) % 360;
    const swapped = normalized === 90 || normalized === 270;

    const offscreen = document.createElement('canvas');
    offscreen.width = swapped ? originalImg.naturalHeight : originalImg.naturalWidth;
    offscreen.height = swapped ? originalImg.naturalWidth : originalImg.naturalHeight;

    const offCtx = offscreen.getContext('2d');
    offCtx.imageSmoothingEnabled = true;
    offCtx.imageSmoothingQuality = 'high';
    offCtx.translate(offscreen.width / 2, offscreen.height / 2);
    offCtx.rotate((normalized * Math.PI) / 180);
    offCtx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    offCtx.drawImage(originalImg, -originalImg.naturalWidth / 2, -originalImg.naturalHeight / 2);

    if (sourceCanvas) {
      sourceCanvas.width = 0;
      sourceCanvas.height = 0;
    }
    sourceCanvas = offscreen;
  }

  rotateLeftBtn?.addEventListener('click', () => {
    if (!originalImg) return;
    rotationDeg = (((rotationDeg - 90) % 360) + 360) % 360;
    rebuildTransformedSource();
    initCanvasAndCrop();
  });

  rotateRightBtn?.addEventListener('click', () => {
    if (!originalImg) return;
    rotationDeg = (((rotationDeg + 90) % 360) + 360) % 360;
    rebuildTransformedSource();
    initCanvasAndCrop();
  });

  flipHBtn?.addEventListener('click', () => {
    if (!originalImg) return;
    flipH = !flipH;
    rebuildTransformedSource();
    initCanvasAndCrop();
  });

  flipVBtn?.addEventListener('click', () => {
    if (!originalImg) return;
    flipV = !flipV;
    rebuildTransformedSource();
    initCanvasAndCrop();
  });

  function initCanvasAndCrop() {
    if (!sourceCanvas) return;

    const maxDisplayW = Math.min(window.innerWidth - 96, 760);
    const maxDisplayH = 480;
    const scale = Math.min(1, maxDisplayW / sourceCanvas.width, maxDisplayH / sourceCanvas.height);

    cropCanvas.width = Math.max(60, Math.round(sourceCanvas.width * scale));
    cropCanvas.height = Math.max(60, Math.round(sourceCanvas.height * scale));

    cropBox = {
      x: cropCanvas.width * 0.1,
      y: cropCanvas.height * 0.1,
      width: cropCanvas.width * 0.8,
      height: cropCanvas.height * 0.8
    };

    enforceRatioAndBounds();
    drawCropCanvas();
  }

  function enforceRatioAndBounds() {
    const targetRatio = ratioNumber(activeRatio);
    cropBox.width = Math.max(24, Math.min(cropCanvas.width, cropBox.width));
    cropBox.height = Math.max(24, Math.min(cropCanvas.height, cropBox.height));

    if (targetRatio) {
      let h = cropBox.width / targetRatio;
      if (cropBox.y + h > cropCanvas.height) {
        h = cropCanvas.height - cropBox.y;
        cropBox.width = Math.max(24, h * targetRatio);
      }
      if (cropBox.x + cropBox.width > cropCanvas.width) {
        cropBox.width = cropCanvas.width - cropBox.x;
        h = cropBox.width / targetRatio;
      }
      cropBox.height = Math.max(24 / targetRatio, h);
    }

    cropBox.x = Math.max(0, Math.min(cropCanvas.width - cropBox.width, cropBox.x));
    cropBox.y = Math.max(0, Math.min(cropCanvas.height - cropBox.height, cropBox.y));
  }

  function getHandlePositions() {
    const { x, y, width: w, height: h } = cropBox;
    return {
      nw: { x, y },
      n: { x: x + w / 2, y },
      ne: { x: x + w, y },
      e: { x: x + w, y: y + h / 2 },
      se: { x: x + w, y: y + h },
      s: { x: x + w / 2, y: y + h },
      sw: { x, y: y + h },
      w: { x, y: y + h / 2 }
    };
  }

  function drawCropCanvas() {
    if (!sourceCanvas) return;

    ctx.clearRect(0, 0, cropCanvas.width, cropCanvas.height);
    ctx.drawImage(sourceCanvas, 0, 0, cropCanvas.width, cropCanvas.height);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(0, 0, cropCanvas.width, cropCanvas.height);

    const sx = (cropBox.x / cropCanvas.width) * sourceCanvas.width;
    const sy = (cropBox.y / cropCanvas.height) * sourceCanvas.height;
    const sw = Math.max(1, (cropBox.width / cropCanvas.width) * sourceCanvas.width);
    const sh = Math.max(1, (cropBox.height / cropCanvas.height) * sourceCanvas.height);

    ctx.clearRect(cropBox.x, cropBox.y, cropBox.width, cropBox.height);
    ctx.drawImage(sourceCanvas, sx, sy, sw, sh, cropBox.x, cropBox.y, cropBox.width, cropBox.height);

    // Border & rule of thirds
    ctx.strokeStyle = '#8B5CF6';
    ctx.lineWidth = 2;
    ctx.strokeRect(cropBox.x, cropBox.y, cropBox.width, cropBox.height);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    const tw = cropBox.width / 3;
    const th = cropBox.height / 3;
    ctx.beginPath();
    ctx.moveTo(cropBox.x + tw, cropBox.y);
    ctx.lineTo(cropBox.x + tw, cropBox.y + cropBox.height);
    ctx.moveTo(cropBox.x + tw * 2, cropBox.y);
    ctx.lineTo(cropBox.x + tw * 2, cropBox.y + cropBox.height);
    ctx.moveTo(cropBox.x, cropBox.y + th);
    ctx.lineTo(cropBox.x + cropBox.width, cropBox.y + th);
    ctx.moveTo(cropBox.x, cropBox.y + th * 2);
    ctx.lineTo(cropBox.x + cropBox.width, cropBox.y + th * 2);
    ctx.stroke();

    // 8 Corner / Edge resize handles
    const handles = getHandlePositions();
    Object.values(handles).forEach((pt) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#6738E8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, HANDLE_RADIUS - 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    if (selectionSizeLabel) {
      selectionSizeLabel.textContent = `${Math.round(sw)} × ${Math.round(sh)} px (${activeRatio.toUpperCase()})`;
    }

    // Live Preview Canvas update
    if (cropPreviewCanvas) {
      const pMax = 260;
      const pScale = Math.min(1, pMax / sw, 200 / sh);
      cropPreviewCanvas.width = Math.max(1, Math.round(sw * pScale));
      cropPreviewCanvas.height = Math.max(1, Math.round(sh * pScale));
      const pCtx = cropPreviewCanvas.getContext('2d');
      pCtx.imageSmoothingEnabled = true;
      pCtx.imageSmoothingQuality = 'high';
      pCtx.clearRect(0, 0, cropPreviewCanvas.width, cropPreviewCanvas.height);
      pCtx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, cropPreviewCanvas.width, cropPreviewCanvas.height);
    }
  }

  document.querySelectorAll('.ratio-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.ratio-btn').forEach((b) => b.classList.remove('active-ratio'));
      btn.classList.add('active-ratio');
      activeRatio = btn.getAttribute('data-ratio') || 'free';
      enforceRatioAndBounds();
      drawCropCanvas();
    });
  });

  function getCanvasCoords(clientX, clientY) {
    const rect = cropCanvas.getBoundingClientRect();
    const scaleX = cropCanvas.width / (rect.width || 1);
    const scaleY = cropCanvas.height / (rect.height || 1);
    return {
      x: Math.max(0, Math.min(cropCanvas.width, (clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(cropCanvas.height, (clientY - rect.top) * scaleY))
    };
  }

  function hitTest(pos) {
    const handles = getHandlePositions();
    for (const [key, pt] of Object.entries(handles)) {
      if (Math.hypot(pos.x - pt.x, pos.y - pt.y) <= HANDLE_RADIUS + 6) {
        return key;
      }
    }
    if (pos.x >= cropBox.x && pos.x <= cropBox.x + cropBox.width && pos.y >= cropBox.y && pos.y <= cropBox.y + cropBox.height) {
      return 'move';
    }
    return 'new';
  }

  function startPointer(clientX, clientY) {
    if (!sourceCanvas) return;
    const pos = getCanvasCoords(clientX, clientY);
    dragMode = hitTest(pos);
    dragStart = { x: pos.x, y: pos.y };
    boxStart = { ...cropBox };
    if (dragMode === 'new') {
      cropBox = { x: pos.x, y: pos.y, width: 24, height: 24 };
    }
  }

  function movePointer(clientX, clientY) {
    if (!sourceCanvas) return;
    const pos = getCanvasCoords(clientX, clientY);

    if (!dragMode) {
      const hit = hitTest(pos);
      const cursorMap = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', move: 'move', new: 'crosshair' };
      cropCanvas.style.cursor = cursorMap[hit] || 'crosshair';
      return;
    }

    const dx = pos.x - dragStart.x;
    const dy = pos.y - dragStart.y;
    const minSize = 24;

    if (dragMode === 'move') {
      cropBox.x = Math.max(0, Math.min(cropCanvas.width - cropBox.width, boxStart.x + dx));
      cropBox.y = Math.max(0, Math.min(cropCanvas.height - cropBox.height, boxStart.y + dy));
      drawCropCanvas();
      return;
    }

    if (dragMode === 'new') {
      cropBox.x = dx >= 0 ? dragStart.x : pos.x;
      cropBox.y = dy >= 0 ? dragStart.y : pos.y;
      cropBox.width = Math.max(minSize, Math.abs(dx));
      cropBox.height = Math.max(minSize, Math.abs(dy));
      enforceRatioAndBounds();
      drawCropCanvas();
      return;
    }

    // Corner / Edge handle resizing
    let { x, y, width, height } = boxStart;
    if (dragMode.includes('e')) width = Math.max(minSize, Math.min(cropCanvas.width - x, boxStart.width + dx));
    if (dragMode.includes('s')) height = Math.max(minSize, Math.min(cropCanvas.height - y, boxStart.height + dy));
    if (dragMode.includes('w')) {
      const nextX = Math.max(0, Math.min(boxStart.x + boxStart.width - minSize, boxStart.x + dx));
      width = boxStart.x + boxStart.width - nextX;
      x = nextX;
    }
    if (dragMode.includes('n')) {
      const nextY = Math.max(0, Math.min(boxStart.y + boxStart.height - minSize, boxStart.y + dy));
      height = boxStart.y + boxStart.height - nextY;
      y = nextY;
    }

    cropBox = { x, y, width, height };
    enforceRatioAndBounds();
    drawCropCanvas();
  }

  function endPointer() {
    if (!dragMode) return;
    dragMode = null;
    if (cropBox.width < 20 || cropBox.height < 20) {
      initCanvasAndCrop();
    }
  }

  cropCanvas.addEventListener('mousedown', (e) => startPointer(e.clientX, e.clientY));
  window.addEventListener('mousemove', (e) => movePointer(e.clientX, e.clientY));
  window.addEventListener('mouseup', endPointer);

  cropCanvas.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      e.preventDefault();
      startPointer(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: false });

  window.addEventListener('touchmove', (e) => {
    if (dragMode && e.touches.length === 1) {
      movePointer(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: false });

  window.addEventListener('touchend', endPointer);

  cropDownloadBtn?.addEventListener('click', async () => {
    if (!sourceCanvas) return;
    core.hideAlert(workspaceAlert);

    try {
      const sx = (cropBox.x / cropCanvas.width) * sourceCanvas.width;
      const sy = (cropBox.y / cropCanvas.height) * sourceCanvas.height;
      const sw = Math.max(1, (cropBox.width / cropCanvas.width) * sourceCanvas.width);
      const sh = Math.max(1, (cropBox.height / cropCanvas.height) * sourceCanvas.height);

      let outMime = cropFormatSelect?.value === 'original' ? originalMime : cropFormatSelect?.value;
      if (!outMime || outMime === 'original') outMime = 'image/jpeg';

      const outCanvas = document.createElement('canvas');
      outCanvas.width = Math.max(1, Math.round(sw));
      outCanvas.height = Math.max(1, Math.round(sh));
      const outCtx = outCanvas.getContext('2d', { alpha: outMime !== 'image/jpeg' });
      outCtx.imageSmoothingEnabled = true;
      outCtx.imageSmoothingQuality = 'high';
      if (outMime === 'image/jpeg') {
        outCtx.fillStyle = '#FFFFFF';
        outCtx.fillRect(0, 0, outCanvas.width, outCanvas.height);
      }
      outCtx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, outCanvas.width, outCanvas.height);

      const blob = await core.canvasToBlob(outCanvas, outMime, 0.94);
      outCanvas.width = 0;
      outCanvas.height = 0;

      const ext = `.${core.mimeToExt(blob.type || outMime)}`;
      const outName = core.sanitizeFilename(`${originalFileName}_cropped`, 'orbitstack-cropped', ext);
      core.triggerDownload(blob, outName);

      if (window.showToast) window.showToast(`Cropped (${Math.round(sw)}×${Math.round(sh)}px) and downloaded!`, 'success');
    } catch (err) {
      console.error('Crop error:', err);
      core.showAlert(workspaceAlert, 'Failed to crop image: ' + (err.message || 'Unknown error'), 'error');
    }
  });
});
