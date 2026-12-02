/**
 * Orbitstack Tools - Extract Images from Word (.docx)
 */
(function () {
  'use strict';

  const core = window.OrbitstackDocCore;
  if (!core) return;

  const els = {
    workspaceCard: document.getElementById('workspaceCard'),
    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('docxFileInput'),
    chooseFileBtn: document.getElementById('chooseFileBtn'),
    changeFileBtn: document.getElementById('changeFileBtn'),
    downloadAllZipBtn: document.getElementById('downloadAllZipBtn'),
    alert: document.getElementById('workspaceAlert'),
    mediaResultsWrap: document.getElementById('mediaResultsWrap'),
    fileNameLabel: document.getElementById('fileNameLabel'),
    fileMetaLabel: document.getElementById('fileMetaLabel'),
    mediaGrid: document.getElementById('mediaGrid')
  };

  let extractedAssets = [];
  let sourceDocBase = 'docx-images';

  const MIME_BY_EXT = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    bmp: 'image/bmp',
    tif: 'image/tiff',
    tiff: 'image/tiff',
    emf: 'image/x-emf',
    wmf: 'image/x-wmf'
  };

  function measureImageDimensions(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  function clearExtracted() {
    extractedAssets.forEach((a) => core.revokeManagedUrl(a.url));
    extractedAssets = [];
    els.mediaGrid.innerHTML = '';
  }

  async function handleFiles(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    core.hideAlert(els.alert);

    try {
      const { zip } = await core.validateOfficeArchive(file, 'docx');
      clearExtracted();

      const mediaEntries = Object.keys(zip.files)
        .filter((k) => !zip.files[k].dir && /^word\/media\//i.test(k))
        .sort();

      sourceDocBase = file.name.replace(/\.docx?$/i, '') || 'docx-images';
      els.fileNameLabel.textContent = file.name;

      if (!mediaEntries.length) {
        els.fileMetaLabel.textContent = `${core.formatBytes(file.size)} • 0 images found`;
        els.dropzone.style.display = 'none';
        els.mediaResultsWrap.style.display = 'block';
        els.downloadAllZipBtn.disabled = true;
        els.mediaGrid.innerHTML = '';
        core.showAlert(els.alert, 'No embedded images were found inside word/media/ of this DOCX document.', 'info');
        return;
      }

      els.downloadAllZipBtn.disabled = false;

      for (const zipPath of mediaEntries) {
        const entryName = zipPath.split('/').pop();
        const ext = (entryName.split('.').pop() || '').toLowerCase();
        const mime = MIME_BY_EXT[ext] || 'application/octet-stream';
        const u8 = await zip.files[zipPath].async('uint8array');
        const blob = new Blob([u8], { type: mime });
        const url = core.createManagedUrl(blob);

        const canBrowserRender = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'].includes(ext);
        const dims = canBrowserRender ? await measureImageDimensions(url) : null;

        extractedAssets.push({ filename: entryName, ext, u8, blob, url, dims, canBrowserRender });
      }

      els.fileMetaLabel.textContent = `${core.formatBytes(file.size)} • ${extractedAssets.length} image${extractedAssets.length === 1 ? '' : 's'} extracted`;

      extractedAssets.forEach((asset) => {
        const card = document.createElement('div');
        card.className = 'doc-media-card';

        const thumb = document.createElement('div');
        thumb.className = 'doc-media-thumb';
        if (asset.canBrowserRender) {
          const img = document.createElement('img');
          img.src = asset.url;
          img.alt = asset.filename;
          thumb.appendChild(img);
        } else {
          const span = document.createElement('span');
          span.className = 'doc-file-meta';
          span.textContent = `.${asset.ext.toUpperCase()} vector`;
          thumb.appendChild(span);
        }

        const title = document.createElement('div');
        title.className = 'doc-file-title';
        title.style.fontSize = '0.86rem';
        title.textContent = asset.filename;

        const meta = document.createElement('div');
        meta.className = 'doc-file-meta';
        const dimLabel = asset.dims ? `${asset.dims.width} × ${asset.dims.height}` : asset.ext.toUpperCase();
        meta.textContent = `${asset.ext.toUpperCase()} • ${dimLabel} • ${core.formatBytes(asset.blob.size)}`;

        const dlBtn = document.createElement('button');
        dlBtn.type = 'button';
        dlBtn.className = 'btn-outline-sm';
        dlBtn.textContent = 'Download Image';
        dlBtn.addEventListener('click', () => core.triggerDownload(asset.blob, asset.filename));

        card.appendChild(thumb);
        card.appendChild(title);
        card.appendChild(meta);
        card.appendChild(dlBtn);
        els.mediaGrid.appendChild(card);
      });

      els.dropzone.style.display = 'none';
      els.mediaResultsWrap.style.display = 'block';
    } catch (err) {
      core.showAlert(els.alert, err.message || 'Failed to inspect Word file images.', 'error');
    }
  }

  core.setupUploadZone({
    dropzone: els.dropzone,
    container: els.workspaceCard,
    fileInput: els.fileInput,
    chooseBtn: els.chooseFileBtn,
    addMoreBtn: els.changeFileBtn,
    onFiles: handleFiles
  });

  els.downloadAllZipBtn.addEventListener('click', async () => {
    if (!extractedAssets.length) return;
    try {
      const entries = extractedAssets.map((a) => ({ filename: a.filename, data: a.u8 }));
      const zipName = core.sanitizeFilename(`${sourceDocBase}-images`, 'docx-images', '.zip');
      await core.downloadAsZip(entries, zipName);
    } catch (err) {
      core.showAlert(els.alert, err.message || 'Failed to create ZIP archive.', 'error');
    }
  });

  core.initFaqAccordion();
})();
