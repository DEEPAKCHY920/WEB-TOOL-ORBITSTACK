/**
 * Orbitstack Tools - Production Merge PDF Controller
 * Client-side PDF merging using pdf-lib & SortableJS with full validation,
 * real progress updates, memory management, and accessible interactions.
 */

document.addEventListener('DOMContentLoaded', () => {
  const MAX_FILES = 50;
  const MIN_FILES = 2;
  const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

  // DOM Elements
  const mergeCard = document.getElementById('mergeCard');
  const workspaceAlert = document.getElementById('workspaceAlert');
  const choosePdfBtn = document.getElementById('choosePdfBtn');
  const pdfFileInput = document.getElementById('pdfFileInput');
  const pdfDropzone = document.getElementById('pdfDropzone');
  const mergeWorkspace = document.getElementById('mergeWorkspace');
  const pdfFilesList = document.getElementById('pdfFilesList');
  const addMoreFilesBtn = document.getElementById('addMoreFilesBtn');
  const clearAllFilesBtn = document.getElementById('clearAllFilesBtn');
  const fileCountBadge = document.getElementById('fileCountBadge');
  const summaryDocCount = document.getElementById('summaryDocCount');
  const summaryPageCount = document.getElementById('summaryPageCount');
  const summaryTotalSize = document.getElementById('summaryTotalSize');
  const outputFileNameInput = document.getElementById('outputFileName');
  const mergeBtn = document.getElementById('mergeBtn');
  const mergeStatusBox = document.getElementById('mergeStatusBox');
  const mergeStatusText = document.getElementById('mergeStatusText');
  const mergeStatusStep = document.getElementById('mergeStatusStep');
  const mergeProgressFill = document.getElementById('mergeProgressFill');

  const mergeSuccessCard = document.getElementById('mergeSuccessCard');
  const successSummaryText = document.getElementById('successSummaryText');
  const resFileName = document.getElementById('resFileName');
  const resTotalPages = document.getElementById('resTotalPages');
  const resDocCount = document.getElementById('resDocCount');
  const resFileSize = document.getElementById('resFileSize');
  const downloadMergedPdfBtn = document.getElementById('downloadMergedPdfBtn');
  const mergeAnotherBtn = document.getElementById('mergeAnotherBtn');
  const clearResultFilesBtn = document.getElementById('clearResultFilesBtn');

  let uploadedPdfs = []; // { id, signature, name, size, pageCount, arrayBuffer }
  let mergedBlobUrl = null;
  let mergedFileName = 'orbitstack-merged.pdf';
  let sortableInstance = null;
  let isMerging = false;

  // Helpers
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  function sanitizeFilename(rawName) {
    const cleaned = (rawName || '')
      .trim()
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
      .replace(/\.pdf$/i, '');
    return (cleaned || 'orbitstack-merged') + '.pdf';
  }

  function revokeMergedBlob() {
    if (mergedBlobUrl) {
      URL.revokeObjectURL(mergedBlobUrl);
      mergedBlobUrl = null;
    }
  }

  function releaseUploadedMemory() {
    uploadedPdfs.forEach(item => {
      item.arrayBuffer = null;
    });
    uploadedPdfs = [];
  }

  function showAlert(message, type = 'warning') {
    if (!workspaceAlert) return;
    workspaceAlert.className = `workspace-alert alert-${type}`;
    workspaceAlert.textContent = message;
    workspaceAlert.style.display = 'flex';
  }

  function hideAlert() {
    if (workspaceAlert) {
      workspaceAlert.style.display = 'none';
      workspaceAlert.textContent = '';
    }
  }

  function setProcessingStatus(text, stepLabel, percent) {
    if (!mergeStatusBox) return;
    mergeStatusBox.style.display = 'block';
    if (mergeStatusText) mergeStatusText.textContent = text;
    if (mergeStatusStep) mergeStatusStep.textContent = stepLabel || '';
    if (mergeProgressFill && typeof percent === 'number') {
      mergeProgressFill.style.width = `${Math.min(100, Math.max(0, percent))}%`;
    }
  }

  function hideProcessingStatus() {
    if (mergeStatusBox) mergeStatusBox.style.display = 'none';
    if (mergeProgressFill) mergeProgressFill.style.width = '0%';
  }

  function triggerDownload(url, filename) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Verify %PDF- header magic bytes
  function hasPdfHeader(arrayBuffer) {
    if (!arrayBuffer || arrayBuffer.byteLength < 5) return false;
    const headerBytes = new Uint8Array(arrayBuffer.slice(0, 1024));
    let headerText = '';
    for (let i = 0; i < headerBytes.length; i++) {
      headerText += String.fromCharCode(headerBytes[i]);
    }
    return headerText.includes('%PDF-');
  }

  function isValidPdfFileObject(file) {
    if (!file) return false;
    const nameOk = file.name.toLowerCase().endsWith('.pdf');
    const mimeOk = !file.type || file.type === 'application/pdf' || file.type === 'application/x-pdf';
    return nameOk && mimeOk;
  }

  // Trigger File Input
  if (choosePdfBtn && pdfFileInput) {
    choosePdfBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      pdfFileInput.click();
    });
  }

  if (addMoreFilesBtn && pdfFileInput) {
    addMoreFilesBtn.addEventListener('click', () => {
      if (!isMerging) pdfFileInput.click();
    });
  }

  if (pdfDropzone && pdfFileInput) {
    pdfDropzone.addEventListener('click', (e) => {
      if (!e.target.closest('button')) pdfFileInput.click();
    });

    pdfDropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pdfFileInput.click();
      }
    });

    pdfFileInput.addEventListener('change', (e) => {
      if (e.target.files?.length) {
        handleIncomingFiles(e.target.files);
        pdfFileInput.value = '';
      }
    });
  }

  // Drag & Drop across the entire workspace card (supports initial upload & adding more)
  const dragTarget = mergeCard || pdfDropzone;
  if (dragTarget) {
    let dragCounter = 0;

    dragTarget.addEventListener('dragenter', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter++;
      if (pdfDropzone) pdfDropzone.classList.add('drag-active');
      if (mergeCard) mergeCard.classList.add('workspace-drag-over');
    });

    dragTarget.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    dragTarget.addEventListener('dragleave', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) {
        if (pdfDropzone) pdfDropzone.classList.remove('drag-active');
        if (mergeCard) mergeCard.classList.remove('workspace-drag-over');
      }
    });

    dragTarget.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter = 0;
      if (pdfDropzone) pdfDropzone.classList.remove('drag-active');
      if (mergeCard) mergeCard.classList.remove('workspace-drag-over');
      if (!isMerging && e.dataTransfer?.files?.length) {
        handleIncomingFiles(e.dataTransfer.files);
      }
    });
  }

  async function handleIncomingFiles(fileList) {
    if (isMerging) return;
    hideAlert();

    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    if (typeof PDFLib === 'undefined' && window.OrbitstackPdfCore?.ensurePdfLib) {
      try {
        await window.OrbitstackPdfCore.ensurePdfLib();
      } catch (loadErr) {
        showAlert(loadErr.message || 'PDF processing engine failed to load. Please refresh the page and check your connection.', 'error');
        return;
      }
    }
    if (typeof PDFLib === 'undefined') {
      showAlert('PDF processing engine failed to load. Please refresh the page and check your connection.', 'error');
      return;
    }

    const errors = [];
    let addedCount = 0;
    let skippedDuplicates = 0;

    for (const file of incoming) {
      if (uploadedPdfs.length >= MAX_FILES) {
        errors.push(`Maximum limit of ${MAX_FILES} PDF files reached.`);
        break;
      }

      if (!isValidPdfFileObject(file)) {
        errors.push(`"${file.name}" is not a valid PDF file.`);
        continue;
      }

      if (file.size === 0) {
        errors.push(`"${file.name}" is empty (0 bytes).`);
        continue;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        errors.push(`"${file.name}" exceeds the 50 MB individual file size limit.`);
        continue;
      }

      const signature = `${file.name}::${file.size}::${file.lastModified}`;
      if (uploadedPdfs.some(item => item.signature === signature)) {
        skippedDuplicates++;
        continue;
      }

      try {
        const arrayBuffer = await file.arrayBuffer();
        if (!hasPdfHeader(arrayBuffer)) {
          errors.push(`"${file.name}" does not have a valid PDF file header.`);
          continue;
        }

        const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
        const pageCount = pdfDoc.getPageCount();
        if (pageCount < 1) {
          errors.push(`"${file.name}" contains 0 pages.`);
          continue;
        }

        uploadedPdfs.push({
          id: 'pdf_' + Math.random().toString(36).slice(2, 11),
          signature,
          name: file.name,
          size: file.size,
          pageCount,
          arrayBuffer
        });
        addedCount++;
      } catch (err) {
        const msg = String(err?.message || '').toLowerCase();
        if (msg.includes('encrypt')) {
          errors.push(`"${file.name}" is password-protected or encrypted and cannot be merged.`);
        } else {
          errors.push(`"${file.name}" appears corrupted or unreadable as a PDF.`);
        }
      }
    }

    if (addedCount > 0 && window.showToast) {
      window.showToast(`Added ${addedCount} PDF file${addedCount > 1 ? 's' : ''}.`, 'success', 2500);
    }

    if (skippedDuplicates > 0 && window.showToast) {
      window.showToast(`Skipped ${skippedDuplicates} duplicate file${skippedDuplicates > 1 ? 's' : ''}.`, 'info', 2500);
    }

    if (errors.length > 0) {
      showAlert(errors.slice(0, 3).join(' '), 'error');
      if (window.showToast) window.showToast(errors[0], 'error', 4000);
    }

    renderPdfList();
  }

  function initSortable() {
    if (!pdfFilesList || typeof Sortable === 'undefined') return;
    if (sortableInstance) {
      sortableInstance.destroy();
      sortableInstance = null;
    }

    sortableInstance = Sortable.create(pdfFilesList, {
      animation: 180,
      handle: '.drag-handle',
      ghostClass: 'sortable-ghost',
      chosenClass: 'sortable-chosen',
      onEnd: () => {
        const orderedIds = Array.from(pdfFilesList.children).map(el => el.dataset.id);
        const mapById = new Map(uploadedPdfs.map(item => [item.id, item]));
        uploadedPdfs = orderedIds.map(id => mapById.get(id)).filter(Boolean);
        renderPdfList();
      }
    });
  }

  function renderPdfList() {
    hideProcessingStatus();

    if (uploadedPdfs.length === 0) {
      if (mergeWorkspace) mergeWorkspace.style.display = 'none';
      if (mergeSuccessCard) mergeSuccessCard.style.display = 'none';
      if (pdfDropzone) pdfDropzone.style.display = 'block';
      return;
    }

    if (pdfDropzone) pdfDropzone.style.display = 'none';
    if (mergeSuccessCard) mergeSuccessCard.style.display = 'none';
    if (mergeWorkspace) mergeWorkspace.style.display = 'block';

    const totalPages = uploadedPdfs.reduce((sum, item) => sum + item.pageCount, 0);
    const totalBytes = uploadedPdfs.reduce((sum, item) => sum + item.size, 0);

    if (fileCountBadge) fileCountBadge.textContent = uploadedPdfs.length;
    if (summaryDocCount) summaryDocCount.textContent = uploadedPdfs.length;
    if (summaryPageCount) summaryPageCount.textContent = totalPages;
    if (summaryTotalSize) summaryTotalSize.textContent = formatBytes(totalBytes);

    if (uploadedPdfs.length < MIN_FILES) {
      showAlert(`Please add at least ${MIN_FILES} PDF files to enable merging (currently ${uploadedPdfs.length} selected).`, 'warning');
      if (mergeBtn) mergeBtn.disabled = true;
    } else {
      if (workspaceAlert && workspaceAlert.classList.contains('alert-warning')) {
        hideAlert();
      }
      if (mergeBtn) mergeBtn.disabled = false;
    }

    pdfFilesList.innerHTML = '';

    uploadedPdfs.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'merge-file-card';
      card.dataset.id = item.id;

      card.innerHTML = `
        <div class="merge-file-main">
          <div class="drag-handle" title="Drag to reorder" aria-label="Drag handle for ${escapeHtml(item.name)}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="9" cy="6" r="1.8"/><circle cx="15" cy="6" r="1.8"/>
              <circle cx="9" cy="12" r="1.8"/><circle cx="15" cy="12" r="1.8"/>
              <circle cx="9" cy="18" r="1.8"/><circle cx="15" cy="18" r="1.8"/>
            </svg>
          </div>
          <span class="file-order-badge" aria-label="Position ${index + 1}">#${index + 1}</span>
          <div class="file-icon-box" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
          </div>
          <div class="file-meta">
            <div class="file-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</div>
            <div class="file-submeta">${item.pageCount} ${item.pageCount === 1 ? 'page' : 'pages'} &bull; ${formatBytes(item.size)}</div>
          </div>
        </div>
        <div class="merge-file-actions">
          <button type="button" class="btn-icon-action btn-move-up" title="Move Up" aria-label="Move ${escapeHtml(item.name)} up" ${index === 0 ? 'disabled' : ''}>&uarr;</button>
          <button type="button" class="btn-icon-action btn-move-down" title="Move Down" aria-label="Move ${escapeHtml(item.name)} down" ${index === uploadedPdfs.length - 1 ? 'disabled' : ''}>&darr;</button>
          <button type="button" class="btn-icon-action btn-remove-item" title="Remove file" aria-label="Remove ${escapeHtml(item.name)}">&times;</button>
        </div>
      `;

      card.querySelector('.btn-move-up')?.addEventListener('click', () => {
        if (index > 0 && !isMerging) {
          [uploadedPdfs[index - 1], uploadedPdfs[index]] = [uploadedPdfs[index], uploadedPdfs[index - 1]];
          renderPdfList();
        }
      });

      card.querySelector('.btn-move-down')?.addEventListener('click', () => {
        if (index < uploadedPdfs.length - 1 && !isMerging) {
          [uploadedPdfs[index], uploadedPdfs[index + 1]] = [uploadedPdfs[index + 1], uploadedPdfs[index]];
          renderPdfList();
        }
      });

      card.querySelector('.btn-remove-item')?.addEventListener('click', () => {
        if (isMerging) return;
        const [removed] = uploadedPdfs.splice(index, 1);
        if (removed) removed.arrayBuffer = null;
        renderPdfList();
        if (window.showToast) window.showToast(`Removed "${removed?.name || 'file'}".`, 'info', 2000);
      });

      pdfFilesList.appendChild(card);
    });

    initSortable();
  }

  function resetAllFiles(showMessage = false) {
    if (isMerging) return;
    hideAlert();
    hideProcessingStatus();
    revokeMergedBlob();
    releaseUploadedMemory();
    renderPdfList();
    if (showMessage && window.showToast) {
      window.showToast('All uploaded files cleared.', 'info', 2200);
    }
  }

  if (clearAllFilesBtn) {
    clearAllFilesBtn.addEventListener('click', () => resetAllFiles(true));
  }

  if (clearResultFilesBtn) {
    clearResultFilesBtn.addEventListener('click', () => resetAllFiles(true));
  }

  if (mergeAnotherBtn) {
    mergeAnotherBtn.addEventListener('click', () => resetAllFiles(false));
  }

  // Merge PDF Execution
  if (mergeBtn) {
    mergeBtn.addEventListener('click', async () => {
      if (isMerging) return;

      if (uploadedPdfs.length < MIN_FILES) {
        showAlert(`Please upload at least ${MIN_FILES} PDF files before merging.`, 'error');
        if (window.showToast) window.showToast('Please select at least 2 PDF files.', 'error');
        return;
      }

      if (typeof PDFLib === 'undefined') {
        showAlert('PDF library not available. Please reload the page.', 'error');
        return;
      }

      isMerging = true;
      hideAlert();
      mergeBtn.disabled = true;
      if (addMoreFilesBtn) addMoreFilesBtn.disabled = true;
      if (clearAllFilesBtn) clearAllFilesBtn.disabled = true;

      const originalBtnHtml = mergeBtn.innerHTML;
      mergeBtn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span><span>Merging PDFs...</span>`;

      try {
        setProcessingStatus('Preparing PDF files...', `0 / ${uploadedPdfs.length}`, 8);
        await new Promise(r => setTimeout(r, 30)); // allow UI repaint

        const mergedPdf = await PDFLib.PDFDocument.create();
        let totalPagesMerged = 0;
        const totalDocs = uploadedPdfs.length;

        for (let i = 0; i < totalDocs; i++) {
          const item = uploadedPdfs[i];
          const progressBase = 10 + Math.round((i / totalDocs) * 75);
          setProcessingStatus(
            `Reading & merging "${item.name}"...`,
            `Document ${i + 1} of ${totalDocs}`,
            progressBase
          );

          const srcDoc = await PDFLib.PDFDocument.load(item.arrayBuffer);
          const pageIndices = srcDoc.getPageIndices();
          const copiedPages = await mergedPdf.copyPages(srcDoc, pageIndices);

          copiedPages.forEach((page) => {
            mergedPdf.addPage(page);
          });

          totalPagesMerged += copiedPages.length;
        }

        setProcessingStatus('Generating final PDF...', `${totalPagesMerged} pages`, 92);
        const mergedBytes = await mergedPdf.save();

        setProcessingStatus('Your PDF is ready!', '100%', 100);
        const mergedBlob = new Blob([mergedBytes], { type: 'application/pdf' });

        revokeMergedBlob();
        mergedBlobUrl = URL.createObjectURL(mergedBlob);
        mergedFileName = sanitizeFilename(outputFileNameInput?.value || 'orbitstack-merged.pdf');

        // Populate Result Screen
        if (resFileName) resFileName.textContent = mergedFileName;
        if (resTotalPages) resTotalPages.textContent = String(totalPagesMerged);
        if (resDocCount) resDocCount.textContent = String(totalDocs);
        if (resFileSize) resFileSize.textContent = formatBytes(mergedBytes.byteLength);
        if (successSummaryText) {
          successSummaryText.textContent = `Combined ${totalDocs} documents (${totalPagesMerged} total pages) into ${mergedFileName}.`;
        }

        if (mergeWorkspace) mergeWorkspace.style.display = 'none';
        if (mergeSuccessCard) mergeSuccessCard.style.display = 'block';

        // Trigger immediate download
        triggerDownload(mergedBlobUrl, mergedFileName);
        if (window.showToast) {
          window.showToast('PDF Successfully Merged!', 'success', 3500);
        }
      } catch (err) {
        console.error('Merge PDF error:', err);
        hideProcessingStatus();
        showAlert(`Failed to merge PDFs: ${err?.message || 'Unexpected error'}`, 'error');
        if (window.showToast) window.showToast('Merge failed. Please check your PDF files.', 'error');
      } finally {
        isMerging = false;
        if (mergeBtn) {
          mergeBtn.innerHTML = originalBtnHtml;
          mergeBtn.disabled = uploadedPdfs.length < MIN_FILES;
        }
        if (addMoreFilesBtn) addMoreFilesBtn.disabled = false;
        if (clearAllFilesBtn) clearAllFilesBtn.disabled = false;
      }
    });
  }

  if (downloadMergedPdfBtn) {
    downloadMergedPdfBtn.addEventListener('click', () => {
      if (!mergedBlobUrl) {
        if (window.showToast) window.showToast('No merged PDF available. Please merge files again.', 'error');
        return;
      }
      triggerDownload(mergedBlobUrl, mergedFileName);
    });
  }

  // Release Blob URLs and memory on page unload
  window.addEventListener('beforeunload', () => {
    revokeMergedBlob();
    releaseUploadedMemory();
  });

  // FAQ Accordion on Merge PDF page
  const faqItems = document.querySelectorAll('.tool-faq-section .faq-item');
  faqItems.forEach((item) => {
    const btn = item.querySelector('.faq-question');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const isOpen = item.classList.contains('active');
      faqItems.forEach(other => other.classList.remove('active'));
      if (!isOpen) item.classList.add('active');
    });
  });
});
