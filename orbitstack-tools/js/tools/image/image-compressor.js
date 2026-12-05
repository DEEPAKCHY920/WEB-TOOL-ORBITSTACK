/**
 * Orbitstack Tools - Self-Contained Image Compressor Controller
 * Supports JPG, JPEG, PNG, WEBP batch uploads, quality/level presets, optional resize,
 * before/after visual compare, honest non-bloat guarantee, single & ZIP downloads.
 */

document.addEventListener('DOMContentLoaded', () => {
  const core = window.OrbitstackImageCore;
  if (!core) return;

  core.initFaqAccordion();

  const MAX_FILES = 50;
  const MAX_FILE_BYTES = 50 * 1024 * 1024;

  const compressorCard = document.getElementById('compressor');
  const workspaceAlert = document.getElementById('workspaceAlert');
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('fileInput');
  const chooseFilesBtn = document.getElementById('chooseFilesBtn');
  const addMoreBtn = document.getElementById('addMoreBtn');
  const clearAllBtn = document.getElementById('clearAllBtn');
  const uploadStats = document.getElementById('uploadStats');
  const imageCountBadge = document.getElementById('imageCountBadge');
  const totalSizeBadge = document.getElementById('totalSizeBadge');
  const imagesListContainer = document.getElementById('imagesListContainer');

  const levelBtns = document.querySelectorAll('.comp-level-btn');
  const qualitySlider = document.getElementById('qualitySlider');
  const qualityValueText = document.getElementById('qualityValueText');
  const targetKbGroup = document.getElementById('targetKbGroup');
  const targetKbBtns = document.querySelectorAll('.target-kb-btn');
  const targetKbValueText = document.getElementById('targetKbValueText');
  const keepDimensionsToggle = document.getElementById('keepDimensionsToggle');
  const outputFormatSelect = document.getElementById('outputFormat');
  const resizeToggle = document.getElementById('resizeToggle');
  const resizeFieldsGroup = document.getElementById('resizeFieldsGroup');
  const customWidthInput = document.getElementById('customWidth');
  const customHeightInput = document.getElementById('customHeight');
  const maintainAspectCheckbox = document.getElementById('maintainAspectRatio');

  const isTargetMode = Boolean(targetKbGroup && targetKbBtns.length > 0);
  const MAX_TARGET_CANVAS_PIXELS = 24000000; // ~24 MP cap for mobile Safari canvas safety
  let selectedTargetKb = isTargetMode
    ? Number(targetKbGroup.dataset.defaultKb || 100)
    : 0;

  const compressBtn = document.getElementById('compressBtn');
  const progressWrapper = document.getElementById('progressWrapper');
  const progressStatus = document.getElementById('progressStatus');
  const progressPercent = document.getElementById('progressPercent');
  const progressBar = document.getElementById('progressBar');

  const resultsSummaryCard = document.getElementById('resultsSummaryCard');
  const resOriginalTotal = document.getElementById('resOriginalTotal');
  const resCompressedTotal = document.getElementById('resCompressedTotal');
  const resTotalSaved = document.getElementById('resTotalSaved');
  const resOverallPercent = document.getElementById('resOverallPercent');
  const downloadAllZipBtn = document.getElementById('downloadAllZipBtn');
  const compressMoreBtn = document.getElementById('compressMoreBtn');
  const resetAllBtn = document.getElementById('resetAllBtn');

  let items = []; // { id, signature, file, name, size, type, width, height, objectUrl, result }
  let isProcessing = false;

  const LEVEL_PRESETS = {
    low: 90,
    medium: 75,
    high: 50
  };

  function syncLevelUI(val) {
    if (qualityValueText) qualityValueText.textContent = `${val}%`;
    levelBtns.forEach((btn) => {
      const presetVal = LEVEL_PRESETS[btn.dataset.level];
      btn.classList.toggle('active', presetVal === Number(val));
    });
  }

  levelBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const presetVal = LEVEL_PRESETS[btn.dataset.level] || 75;
      if (qualitySlider) qualitySlider.value = String(presetVal);
      syncLevelUI(presetVal);
    });
  });

  qualitySlider?.addEventListener('input', () => {
    syncLevelUI(qualitySlider.value);
  });

  if (isTargetMode) {
    targetKbBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const kb = Number(btn.dataset.targetKb || 100);
        selectedTargetKb = kb;
        targetKbBtns.forEach((b) => b.classList.toggle('active', b === btn));
        if (targetKbValueText) targetKbValueText.textContent = `${kb} KB`;
      });
    });
  }

  resizeToggle?.addEventListener('change', () => {
    if (resizeFieldsGroup) {
      resizeFieldsGroup.style.display = resizeToggle.checked ? 'grid' : 'none';
    }
  });

  function clearItemUrls(item) {
    if (item.objectUrl) core.revokeManagedUrl(item.objectUrl);
    if (item.result?.url) core.revokeManagedUrl(item.result.url);
  }

  function resetAll() {
    if (isProcessing) return;
    items.forEach(clearItemUrls);
    items = [];
    core.hideAlert(workspaceAlert);
    if (resultsSummaryCard) resultsSummaryCard.style.display = 'none';
    if (progressWrapper) progressWrapper.style.display = 'none';
    renderList();
  }

  function renderList() {
    const count = items.length;
    const totalOriginal = items.reduce((s, x) => s + x.size, 0);

    if (uploadStats) {
      uploadStats.classList.toggle('visible', count > 0);
      uploadStats.style.display = count > 0 ? 'flex' : 'none';
    }
    if (imageCountBadge) imageCountBadge.textContent = `${count} ${count === 1 ? 'image' : 'images'}`;
    if (totalSizeBadge) totalSizeBadge.textContent = core.formatBytes(totalOriginal);
    if (compressBtn) compressBtn.disabled = count === 0;
    if (dropzone) dropzone.style.display = count > 0 ? 'none' : 'block';

    if (!imagesListContainer) return;

    if (count === 0) {
      imagesListContainer.innerHTML = `<div class="empty-list-notice"><p>No images uploaded yet. Select images above to begin compression.</p></div>`;
      return;
    }

    imagesListContainer.innerHTML = '';
    items.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'image-result-card';

      const res = item.result;
      const compareThumbsHtml = res
        ? `
          <div class="compare-thumbs-pair">
            <div class="compare-thumb-box">
              <img src="${item.objectUrl}" alt="Original ${core.escapeHtml(item.name)}">
              <span>Before</span>
            </div>
            <div class="compare-thumb-box">
              <img src="${res.url}" alt="Compressed ${core.escapeHtml(item.name)}">
              <span>After</span>
            </div>
          </div>`
        : `
          <div class="compare-thumb-box single-thumb">
            <img src="${item.objectUrl}" alt="${core.escapeHtml(item.name)}">
          </div>`;

      let statusHtml = `<span class="img-status-pill pill-pending">Ready (${item.width}&times;${item.height} &bull; ${core.formatBytes(item.size)})</span>`;
      if (res) {
        if (res.alreadyUnderTarget) {
          statusHtml = `<span class="img-status-pill pill-neutral">Already under ${res.targetKb} KB (${formatDecimalKb(res.size)} &bull; unchanged)</span>`;
        } else if (res.targetMissed) {
          statusHtml = `<span class="img-status-pill pill-warning">${formatDecimalKb(item.size)} &rarr; ${formatDecimalKb(res.size)} (exceeds ${res.targetKb} KB at original dimensions)</span>`;
        } else if (res.targetKb) {
          const resizedNote = (res.width !== item.width || res.height !== item.height) ? ' &bull; resized' : '';
          statusHtml = `<span class="img-status-pill pill-success">${formatDecimalKb(item.size)} &rarr; ${formatDecimalKb(res.size)} (-${res.percent}% &bull; &le; ${res.targetKb} KB${resizedNote})</span>`;
        } else if (res.notSmaller) {
          statusHtml = `<span class="img-status-pill pill-neutral">Already optimal (${core.formatBytes(res.size)} &bull; 0% smaller)</span>`;
        } else {
          statusHtml = `<span class="img-status-pill pill-success">${core.formatBytes(item.size)} &rarr; ${core.formatBytes(res.size)} (-${res.percent}%)</span>`;
        }
      }

      const dimsSubmeta = res && (res.width !== item.width || res.height !== item.height)
        ? `${item.width}&times;${item.height} px &rarr; ${res.width}&times;${res.height} px`
        : `${item.width}&times;${item.height} px`;

      card.innerHTML = `
        <div class="img-card-left">
          ${compareThumbsHtml}
          <div class="img-card-meta">
            <div class="file-name" title="${core.escapeHtml(item.name)}">${core.escapeHtml(item.name)}</div>
            <div class="file-submeta">${dimsSubmeta}</div>
            <div style="margin-top: 6px;">${statusHtml}</div>
          </div>
        </div>
        <div class="img-card-actions">
          ${res ? `<button type="button" class="btn-outline-sm" data-download-one>Download</button>` : ''}
          <button type="button" class="btn-icon-action btn-remove-item" data-remove-one title="Remove" aria-label="Remove ${core.escapeHtml(item.name)}">&times;</button>
        </div>
      `;

      const dlBtn = card.querySelector('[data-download-one]');
      if (dlBtn && res) {
        dlBtn.addEventListener('click', () => core.triggerDownload(res.url, res.filename));
      }

      card.querySelector('[data-remove-one]').addEventListener('click', () => {
        if (isProcessing) return;
        const [removed] = items.splice(index, 1);
        if (removed) clearItemUrls(removed);
        if (items.every((x) => !x.result) && resultsSummaryCard) {
          resultsSummaryCard.style.display = 'none';
        } else if (items.length > 0 && items.some((x) => x.result)) {
          updateSummaryCard();
        }
        renderList();
      });

      imagesListContainer.appendChild(card);
    });
  }

  function updateSummaryCard() {
    const completed = items.filter((x) => x.result);
    if (!completed.length || !resultsSummaryCard) return;

    const origTotal = completed.reduce((s, x) => s + x.size, 0);
    const compTotal = completed.reduce((s, x) => s + x.result.size, 0);
    const saved = Math.max(0, origTotal - compTotal);
    const pct = origTotal > 0 ? Math.round((saved / origTotal) * 100) : 0;

    if (resOriginalTotal) resOriginalTotal.textContent = core.formatBytes(origTotal);
    if (resCompressedTotal) resCompressedTotal.textContent = core.formatBytes(compTotal);
    if (resTotalSaved) resTotalSaved.textContent = core.formatBytes(saved);
    if (resOverallPercent) resOverallPercent.textContent = saved > 0 ? `-${pct}%` : '0%';
    resultsSummaryCard.style.display = 'block';
  }

  async function handleFiles(fileList) {
    if (!fileList || !fileList.length || isProcessing) return;
    core.hideAlert(workspaceAlert);

    const errors = [];
    for (const file of Array.from(fileList)) {
      if (items.length >= MAX_FILES) {
        errors.push(`Maximum ${MAX_FILES} images allowed per batch.`);
        break;
      }
      if (!core.isValidImageFile(file, ['jpg', 'jpeg', 'png', 'webp'])) {
        errors.push(`"${file.name}" is not a supported JPG, PNG, or WEBP image.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        errors.push(`"${file.name}" exceeds the 50 MB size limit.`);
        continue;
      }
      const sig = `${file.name}::${file.size}::${file.lastModified}`;
      if (items.some((x) => x.signature === sig)) {
        continue;
      }

      try {
        const decoded = await core.decodeImageFile(file);
        items.push({
          id: 'c_' + Math.random().toString(36).slice(2, 9),
          signature: sig,
          file,
          name: file.name,
          size: file.size,
          type: file.type || (file.name.toLowerCase().endsWith('.png') ? 'image/png' : file.name.toLowerCase().endsWith('.webp') ? 'image/webp' : 'image/jpeg'),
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
    renderList();
  }

  core.setupUploadZone({
    dropzone,
    container: compressorCard,
    fileInput,
    chooseBtn: chooseFilesBtn,
    addMoreBtn,
    isBusy: () => isProcessing,
    onFiles: handleFiles
  });

  clearAllBtn?.addEventListener('click', resetAll);
  resetAllBtn?.addEventListener('click', resetAll);
  compressMoreBtn?.addEventListener('click', () => {
    if (!isProcessing) fileInput?.click();
  });

  function formatDecimalKb(bytes) {
    if (!bytes || bytes <= 0) return '0 B';
    if (bytes < 1000) return `${bytes} B`;
    if (bytes < 1000 * 1000) return `${(bytes / 1000).toFixed(1)} KB`;
    return `${(bytes / (1000 * 1000)).toFixed(2)} MB`;
  }

  async function compressToTargetKb(item, targetKb, targetMime, startW, startH) {
    const targetBytes = targetKb * 1000;
    const minAcceptBytes = targetBytes * 0.90;
    const keepDimensions = Boolean(keepDimensionsToggle?.checked);
    let activeMime = targetMime;
    let activeFillBg = activeMime === 'image/jpeg' ? '#FFFFFF' : null;

    // Guard against >~24 MP canvas allocations on mobile Safari
    let baseW = startW;
    let baseH = startH;
    const pxCount = baseW * baseH;
    if (pxCount > MAX_TARGET_CANVAS_PIXELS) {
      const capScale = Math.sqrt(MAX_TARGET_CANVAS_PIXELS / pxCount);
      baseW = Math.max(1, Math.floor(baseW * capScale));
      baseH = Math.max(1, Math.floor(baseH * capScale));
    }

    let bestBlob = null;
    let outW = baseW;
    let outH = baseH;
    let targetMissed = false;

    let baseCanvas = core.drawHighQuality(item.img, baseW, baseH, { fillBackground: activeFillBg });

    async function encodeWithMimeFallback(canvasRef, w, h, q, isBaseCanvas) {
      let blob = await core.canvasToBlob(canvasRef, activeMime, q);
      if (blob.type && blob.type !== activeMime) {
        activeMime = 'image/jpeg';
        activeFillBg = '#FFFFFF';
        const fbCanvas = core.drawHighQuality(item.img, w, h, { fillBackground: activeFillBg });
        if (isBaseCanvas) {
          baseCanvas.width = 0;
          baseCanvas.height = 0;
          baseCanvas = fbCanvas;
          blob = await core.canvasToBlob(baseCanvas, activeMime, q);
        } else {
          try {
            blob = await core.canvasToBlob(fbCanvas, activeMime, q);
          } finally {
            fbCanvas.width = 0;
            fbCanvas.height = 0;
          }
        }
      }
      return blob;
    }

    try {
      // Test high quality first (PNG ignores quality; JPEG/WEBP stays crisp if already <= target)
      const highBlob = await encodeWithMimeFallback(
        baseCanvas,
        baseW,
        baseH,
        activeMime === 'image/png' ? 0.92 : 0.96,
        true
      );

      if (activeMime === 'image/png' || highBlob.size <= targetBytes) {
        bestBlob = highBlob;
      } else {
        let low = 0.05;
        let high = 0.96;
        let smallestBlob = highBlob;

        for (let iter = 0; iter < 9; iter++) {
          const mid = (low + high) / 2;
          const probe = await encodeWithMimeFallback(baseCanvas, baseW, baseH, mid, true);
          if (probe.size < smallestBlob.size) smallestBlob = probe;

          if (probe.size <= targetBytes) {
            if (!bestBlob || probe.size > bestBlob.size) {
              bestBlob = probe;
            }
            if (probe.size >= minAcceptBytes) {
              break; // Hit 90-100% target ceiling band
            }
            low = mid;
          } else {
            high = mid;
          }
        }

        if (!bestBlob) {
          bestBlob = smallestBlob;
        }
      }
    } finally {
      baseCanvas.width = 0;
      baseCanvas.height = 0;
    }

    // Phase 2: Proportional dimension downscale if Phase 1 still exceeds targetBytes
    if (bestBlob.size > targetBytes) {
      if (keepDimensions) {
        targetMissed = true;
      } else {
        let lowScale = 0.10;
        let highScale = 1.0;
        let fittedBlob = null;
        let fittedW = baseW;
        let fittedH = baseH;
        let smallestScaledBlob = bestBlob;
        let smallestScaledW = baseW;
        let smallestScaledH = baseH;

        for (let iter = 0; iter < 7; iter++) {
          const midScale = (lowScale + highScale) / 2;
          const tryW = Math.max(16, Math.round(baseW * midScale));
          const tryH = Math.max(16, Math.round(baseH * midScale));
          const scaledCanvas = core.drawHighQuality(item.img, tryW, tryH, { fillBackground: activeFillBg });
          let probe;
          try {
            const searchQuality = activeMime === 'image/png' ? 0.92 : 0.72;
            probe = await encodeWithMimeFallback(scaledCanvas, tryW, tryH, searchQuality, false);
          } finally {
            scaledCanvas.width = 0;
            scaledCanvas.height = 0;
          }

          if (probe.size < smallestScaledBlob.size) {
            smallestScaledBlob = probe;
            smallestScaledW = tryW;
            smallestScaledH = tryH;
          }

          if (probe.size <= targetBytes) {
            fittedBlob = probe;
            fittedW = tryW;
            fittedH = tryH;
            if (probe.size >= minAcceptBytes) {
              break;
            }
            lowScale = midScale;
          } else {
            highScale = midScale;
          }
        }

        if (fittedBlob) {
          bestBlob = fittedBlob;
          outW = fittedW;
          outH = fittedH;
        } else {
          bestBlob = smallestScaledBlob;
          outW = smallestScaledW;
          outH = smallestScaledH;
          if (bestBlob.size > targetBytes) {
            targetMissed = true;
          }
        }
      }
    }

    return { blob: bestBlob, width: outW, height: outH, targetMissed };
  }

  async function compressOne(item) {
    const quality = Math.max(0.05, Math.min(1, Number(qualitySlider?.value || 75) / 100));
    const fmt = outputFormatSelect?.value || 'original';

    let targetMime = item.type;
    if (fmt === 'jpeg') targetMime = 'image/jpeg';
    else if (fmt === 'png') targetMime = 'image/png';
    else if (fmt === 'webp') targetMime = 'image/webp';

    let targetW = item.width;
    let targetH = item.height;
    const ratio = item.width / item.height;

    if (resizeToggle?.checked) {
      const reqW = parseInt(customWidthInput?.value || '0', 10);
      const reqH = parseInt(customHeightInput?.value || '0', 10);
      const lock = maintainAspectCheckbox ? maintainAspectCheckbox.checked : true;
      if (reqW > 0 && reqH > 0) {
        if (lock) {
          if (reqW / reqH > ratio) {
            targetH = reqH;
            targetW = Math.round(reqH * ratio);
          } else {
            targetW = reqW;
            targetH = Math.round(reqW / ratio);
          }
        } else {
          targetW = reqW;
          targetH = reqH;
        }
      } else if (reqW > 0) {
        targetW = reqW;
        targetH = Math.round(reqW / ratio);
      } else if (reqH > 0) {
        targetH = reqH;
        targetW = Math.round(reqH * ratio);
      }
    }

    if (isTargetMode) {
      const targetBytes = selectedTargetKb * 1000;
      let blob;
      let outW = item.width;
      let outH = item.height;
      let alreadyUnderTarget = false;
      let targetMissed = false;

      if (item.size <= targetBytes && !resizeToggle?.checked) {
        blob = item.file;
        alreadyUnderTarget = true;
      } else {
        const res = await compressToTargetKb(item, selectedTargetKb, targetMime, targetW, targetH);
        blob = res.blob;
        outW = res.width;
        outH = res.height;
        targetMissed = res.targetMissed;
      }

      const ext = `.${core.mimeToExt(blob.type || targetMime)}`;
      const suffix = alreadyUnderTarget ? 'original' : `${selectedTargetKb}kb`;
      const filename = core.sanitizeFilename(`${item.name.replace(/\.[^/.]+$/, '')}-${suffix}`, 'orbitstack-compressed', ext);
      if (item.result?.url) core.revokeManagedUrl(item.result.url);
      const url = core.createManagedUrl(blob);

      const saved = Math.max(0, item.size - blob.size);
      const percent = (item.size > 0 && saved > 0) ? Math.min(99, Math.round((saved / item.size) * 100)) : 0;
      const heavyDownscale = !alreadyUnderTarget && ((outW < item.width * 0.5) || (outH < item.height * 0.5));

      item.result = {
        blob,
        url,
        filename,
        size: blob.size,
        width: outW,
        height: outH,
        percent,
        notSmaller: blob.size >= item.size,
        targetKb: selectedTargetKb,
        alreadyUnderTarget,
        targetMissed,
        heavyDownscale
      };
      return;
    }

    const canvas = core.drawHighQuality(item.img, targetW, targetH, {
      fillBackground: targetMime === 'image/jpeg' ? '#FFFFFF' : null
    });

    let blob = await core.canvasToBlob(canvas, targetMime, quality);
    canvas.width = 0;
    canvas.height = 0;

    // Never return a larger file than original when format & dimensions did not intentionally change
    let notSmaller = false;
    const sameFormat = targetMime === item.type;
    const sameDims = targetW === item.width && targetH === item.height;
    if (blob.size >= item.size) {
      if (sameFormat && sameDims) {
        blob = item.file;
      }
      notSmaller = blob.size >= item.size;
    }

    const ext = `.${core.mimeToExt(blob.type || targetMime)}`;
    const filename = core.sanitizeFilename(`${item.name.replace(/\.[^/.]+$/, '')}-compressed`, 'orbitstack-compressed', ext);
    if (item.result?.url) core.revokeManagedUrl(item.result.url);
    const url = core.createManagedUrl(blob);

    const saved = Math.max(0, item.size - blob.size);
    const percent = item.size > 0 ? Math.round((saved / item.size) * 100) : 0;

    item.result = {
      blob,
      url,
      filename,
      size: blob.size,
      width: targetW,
      height: targetH,
      percent,
      notSmaller
    };
  }

  compressBtn?.addEventListener('click', async () => {
    if (!items.length || isProcessing) return;

    isProcessing = true;
    compressBtn.disabled = true;
    core.hideAlert(workspaceAlert);
    const origHtml = compressBtn.innerHTML;
    compressBtn.innerHTML = `<span class="btn-spinner"></span><span>Compressing...</span>`;

    if (progressWrapper) progressWrapper.style.display = 'block';

    try {
      let unshrunkCount = 0;
      let alreadyUnderCount = 0;
      let missedTargetCount = 0;
      for (let i = 0; i < items.length; i++) {
        const pct = Math.round(((i + 1) / items.length) * 100);
        if (progressStatus) progressStatus.textContent = `Compressing ${i + 1} of ${items.length}...`;
        if (progressPercent) progressPercent.textContent = `${pct}%`;
        if (progressBar) progressBar.style.width = `${pct}%`;

        await compressOne(items[i]);
        if (items[i].result?.alreadyUnderTarget) alreadyUnderCount++;
        else if (items[i].result?.targetMissed) missedTargetCount++;
        else if (items[i].result?.notSmaller) unshrunkCount++;
      }

      renderList();
      updateSummaryCard();

      if (isTargetMode) {
        const heavyItems = items.filter((x) => x.result?.heavyDownscale);
        const heavyNotice = heavyItems
          .map((x) => {
            const outMime = x.result?.blob?.type || '';
            let suggestion = 'try JPG or WEBP output.';
            if (outMime === 'image/jpeg') {
              suggestion = 'try a larger target size.';
            } else if (outMime === 'image/webp') {
              suggestion = 'try a larger target size or JPG output.';
            }
            return `Image was reduced from ${x.width}x${x.height} to ${x.result.width}x${x.result.height} to reach the target. For better quality at this size, ${suggestion}`;
          })
          .join(' ');

        if (missedTargetCount > 0) {
          const fmt = outputFormatSelect?.value || 'jpeg';
          let formatHint = ' or switch Output Format to JPG / WEBP.';
          if (fmt === 'jpeg') {
            formatHint = ' or switch Output Format to WEBP.';
          } else if (fmt === 'webp') {
            formatHint = '.';
          }
          const msg = `${missedTargetCount} image(s) could not reach ${selectedTargetKb} KB at original dimensions. Uncheck "Keep original dimensions"${formatHint}`;
          core.showAlert(workspaceAlert, heavyNotice ? `${msg} ${heavyNotice}` : msg, 'warning');
        } else if (heavyNotice || alreadyUnderCount > 0) {
          const parts = [];
          if (heavyNotice) parts.push(heavyNotice);
          if (alreadyUnderCount > 0) {
            parts.push(`${alreadyUnderCount} image(s) were already under ${selectedTargetKb} KB and returned unchanged.`);
          }
          core.showAlert(workspaceAlert, parts.join(' '), 'info');
        }
      } else if (unshrunkCount === items.length) {
        core.showAlert(workspaceAlert, 'Note: Images are already tightly optimized for the selected settings—no additional byte reduction was possible without lowering quality or switching to WEBP.', 'info');
      } else if (unshrunkCount > 0) {
        core.showAlert(workspaceAlert, `${unshrunkCount} image(s) could not be compressed smaller cleanly and kept their original compact size.`, 'info');
      }

      if (window.showToast) {
        window.showToast(
          isTargetMode
            ? (missedTargetCount > 0 ? `Processed batch; ${missedTargetCount} image(s) need smaller dimensions to hit ${selectedTargetKb} KB.` : `Images ready under ${selectedTargetKb} KB!`)
            : (unshrunkCount === items.length ? 'Processed images (0% further savings possible).' : 'Images compressed! Preview before/after or download.'),
          missedTargetCount > 0 ? 'warning' : (unshrunkCount === items.length ? 'info' : 'success')
        );
      }
    } catch (err) {
      console.error('Compression failure:', err);
      core.showAlert(workspaceAlert, 'Compression failed: ' + (err.message || 'Unknown error'), 'error');
    } finally {
      isProcessing = false;
      compressBtn.disabled = items.length === 0;
      compressBtn.innerHTML = origHtml;
    }
  });

  downloadAllZipBtn?.addEventListener('click', async () => {
    const completed = items.filter((x) => x.result?.blob);
    if (!completed.length) return;

    downloadAllZipBtn.disabled = true;
    const origText = downloadAllZipBtn.textContent;
    downloadAllZipBtn.textContent = 'Creating ZIP...';
    try {
      await core.downloadAsZip(
        completed.map((x) => ({ filename: x.result.filename, blob: x.result.blob })),
        'orbitstack-compressed-images.zip'
      );
      if (window.showToast) window.showToast('Downloading ZIP archive.', 'success');
    } catch (err) {
      core.showAlert(workspaceAlert, err.message || 'Failed to build ZIP archive.', 'error');
    } finally {
      downloadAllZipBtn.disabled = false;
      downloadAllZipBtn.textContent = origText;
    }
  });

  renderList();
});
