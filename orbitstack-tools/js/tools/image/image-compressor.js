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
  const outputFormatSelect = document.getElementById('outputFormat');
  const resizeToggle = document.getElementById('resizeToggle');
  const resizeFieldsGroup = document.getElementById('resizeFieldsGroup');
  const customWidthInput = document.getElementById('customWidth');
  const customHeightInput = document.getElementById('customHeight');
  const maintainAspectCheckbox = document.getElementById('maintainAspectRatio');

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
        if (res.notSmaller) {
          statusHtml = `<span class="img-status-pill pill-neutral">Already optimal (${core.formatBytes(res.size)} &bull; 0% smaller)</span>`;
        } else {
          statusHtml = `<span class="img-status-pill pill-success">${core.formatBytes(item.size)} &rarr; ${core.formatBytes(res.size)} (-${res.percent}%)</span>`;
        }
      }

      card.innerHTML = `
        <div class="img-card-left">
          ${compareThumbsHtml}
          <div class="img-card-meta">
            <div class="file-name" title="${core.escapeHtml(item.name)}">${core.escapeHtml(item.name)}</div>
            <div class="file-submeta">${item.width}&times;${item.height} px ${res && (res.width !== item.width || res.height !== item.height) ? ` &rarr; ${res.width}&times;${res.height} px` : ''}</div>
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
      for (let i = 0; i < items.length; i++) {
        const pct = Math.round(((i + 1) / items.length) * 100);
        if (progressStatus) progressStatus.textContent = `Compressing ${i + 1} of ${items.length}...`;
        if (progressPercent) progressPercent.textContent = `${pct}%`;
        if (progressBar) progressBar.style.width = `${pct}%`;

        await compressOne(items[i]);
        if (items[i].result?.notSmaller) unshrunkCount++;
      }

      renderList();
      updateSummaryCard();

      if (unshrunkCount === items.length) {
        core.showAlert(workspaceAlert, 'Note: Images are already tightly optimized for the selected settings—no additional byte reduction was possible without lowering quality or switching to WEBP.', 'info');
      } else if (unshrunkCount > 0) {
        core.showAlert(workspaceAlert, `${unshrunkCount} image(s) could not be compressed smaller cleanly and kept their original compact size.`, 'info');
      }

      if (window.showToast) {
        window.showToast(
          unshrunkCount === items.length ? 'Processed images (0% further savings possible).' : 'Images compressed! Preview before/after or download.',
          unshrunkCount === items.length ? 'info' : 'success'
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
