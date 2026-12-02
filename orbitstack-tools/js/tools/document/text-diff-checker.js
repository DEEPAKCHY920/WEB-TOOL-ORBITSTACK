/**
 * Orbitstack Tools - Text Diff Checker
 */
(function () {
  'use strict';

  const core = window.OrbitstackDocCore;
  if (!core) return;

  const els = {
    alert: document.getElementById('workspaceAlert'),
    diffModeSelect: document.getElementById('diffModeSelect'),
    ignoreCaseCheck: document.getElementById('ignoreCaseCheck'),
    trimWhitespaceCheck: document.getElementById('trimWhitespaceCheck'),
    loadSampleBtn: document.getElementById('loadSampleBtn'),
    swapTextBtn: document.getElementById('swapTextBtn'),
    clearAllBtn: document.getElementById('clearAllBtn'),
    compareBtn: document.getElementById('compareBtn'),
    uploadLeftBtn: document.getElementById('uploadLeftBtn'),
    uploadRightBtn: document.getElementById('uploadRightBtn'),
    leftFileInput: document.getElementById('leftFileInput'),
    rightFileInput: document.getElementById('rightFileInput'),
    leftTextInput: document.getElementById('leftTextInput'),
    rightTextInput: document.getElementById('rightTextInput'),
    diffResultsWrap: document.getElementById('diffResultsWrap'),
    statAdded: document.getElementById('statAdded'),
    statRemoved: document.getElementById('statRemoved'),
    statUnchanged: document.getElementById('statUnchanged'),
    copyDiffBtn: document.getElementById('copyDiffBtn'),
    downloadDiffBtn: document.getElementById('downloadDiffBtn'),
    diffViewer: document.getElementById('diffViewer')
  };

  let lastUnifiedText = '';

  function normalizeTextForDiff(text) {
    let val = String(text || '').replace(/\r\n/g, '\n');
    if (els.trimWhitespaceCheck.checked) {
      val = val
        .split('\n')
        .map((line) => line.trim().replace(/\s+/g, ' '))
        .join('\n');
    }
    return val;
  }

  function runDiff() {
    core.hideAlert(els.alert);
    if (typeof Diff === 'undefined') {
      core.showAlert(els.alert, 'jsdiff library is not loaded.', 'error');
      return;
    }

    const leftRaw = normalizeTextForDiff(els.leftTextInput.value);
    const rightRaw = normalizeTextForDiff(els.rightTextInput.value);

    if (!leftRaw && !rightRaw) {
      els.diffResultsWrap.style.display = 'none';
      core.showAlert(els.alert, 'Enter or load text in at least one pane before comparing.', 'warning');
      return;
    }

    const ignoreCase = els.ignoreCaseCheck.checked;
    const mode = els.diffModeSelect.value;

    let added = 0;
    let removed = 0;
    let unchanged = 0;

    els.diffViewer.innerHTML = '';

    if (mode === 'words') {
      const parts = Diff.diffWords(leftRaw, rightRaw, { ignoreCase });
      const inlineWrap = document.createElement('div');
      inlineWrap.style.padding = '14px';
      inlineWrap.style.whiteSpace = 'pre-wrap';

      const textChunks = [];
      parts.forEach((part) => {
        const words = part.value.trim() ? part.value.trim().split(/\s+/).length : 0;
        const span = document.createElement('span');
        span.textContent = part.value;
        if (part.added) {
          added += words || 1;
          span.style.background = 'rgba(22, 163, 74, 0.2)';
          span.style.color = '#166534';
          span.style.fontWeight = '700';
          textChunks.push(`+ ${part.value}`);
        } else if (part.removed) {
          removed += words || 1;
          span.style.background = 'rgba(239, 68, 68, 0.2)';
          span.style.color = '#991B1B';
          span.style.textDecoration = 'line-through';
          textChunks.push(`- ${part.value}`);
        } else {
          unchanged += words;
          textChunks.push(`  ${part.value}`);
        }
        inlineWrap.appendChild(span);
      });

      els.diffViewer.appendChild(inlineWrap);
      els.statAdded.textContent = `+${added} words added`;
      els.statRemoved.textContent = `-${removed} words removed`;
      els.statUnchanged.textContent = `${unchanged} words unchanged`;
      lastUnifiedText = textChunks.join('\n');
    } else {
      const parts = Diff.diffLines(leftRaw, rightRaw, { ignoreCase });
      const patchLines = [];

      parts.forEach((part) => {
        const lines = part.value.replace(/\n$/, '').split('\n');
        lines.forEach((lineText) => {
          const row = document.createElement('div');
          row.className = 'doc-diff-line';

          const sign = document.createElement('span');
          sign.className = 'doc-diff-sign';

          const content = document.createElement('span');
          content.textContent = lineText;

          if (part.added) {
            added++;
            row.classList.add('is-add');
            sign.textContent = '+';
            patchLines.push(`+ ${lineText}`);
          } else if (part.removed) {
            removed++;
            row.classList.add('is-del');
            sign.textContent = '-';
            patchLines.push(`- ${lineText}`);
          } else {
            unchanged++;
            sign.textContent = ' ';
            patchLines.push(`  ${lineText}`);
          }

          row.appendChild(sign);
          row.appendChild(content);
          els.diffViewer.appendChild(row);
        });
      });

      els.statAdded.textContent = `+${added} lines added`;
      els.statRemoved.textContent = `-${removed} lines removed`;
      els.statUnchanged.textContent = `${unchanged} lines unchanged`;
      lastUnifiedText = patchLines.join('\n');
    }

    els.diffResultsWrap.style.display = 'block';
  }

  function wireFileLoad(btn, input, targetTextarea) {
    btn.addEventListener('click', () => input.click());
    input.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      input.value = '';
      if (!file) return;
      if (file.size === 0) {
        core.showAlert(els.alert, `"${file.name}" is empty (0 bytes).`, 'error');
        return;
      }
      targetTextarea.value = await file.text();
      if (els.leftTextInput.value && els.rightTextInput.value) runDiff();
    });
  }

  wireFileLoad(els.uploadLeftBtn, els.leftFileInput, els.leftTextInput);
  wireFileLoad(els.uploadRightBtn, els.rightFileInput, els.rightTextInput);

  els.compareBtn.addEventListener('click', runDiff);
  els.diffModeSelect.addEventListener('change', () => {
    if (els.diffResultsWrap.style.display === 'block') runDiff();
  });
  els.ignoreCaseCheck.addEventListener('change', () => {
    if (els.diffResultsWrap.style.display === 'block') runDiff();
  });
  els.trimWhitespaceCheck.addEventListener('change', () => {
    if (els.diffResultsWrap.style.display === 'block') runDiff();
  });

  els.swapTextBtn.addEventListener('click', () => {
    const tmp = els.leftTextInput.value;
    els.leftTextInput.value = els.rightTextInput.value;
    els.rightTextInput.value = tmp;
    if (els.leftTextInput.value || els.rightTextInput.value) runDiff();
  });

  els.clearAllBtn.addEventListener('click', () => {
    els.leftTextInput.value = '';
    els.rightTextInput.value = '';
    els.diffViewer.innerHTML = '';
    els.diffResultsWrap.style.display = 'none';
    core.hideAlert(els.alert);
  });

  els.loadSampleBtn.addEventListener('click', () => {
    els.leftTextInput.value = [
      'Service Tier: Standard',
      'Storage Limit: 10 GB',
      'Server Upload: Required',
      'Price: $12 / month',
      'Support: Email only'
    ].join('\n');
    els.rightTextInput.value = [
      'Service Tier: Client-Side Pro',
      'Storage Limit: Unlimited (Local Browser)',
      'Server Upload: Zero Uploads',
      'Price: Free ($0)',
      'Support: Community & Docs'
    ].join('\n');
    runDiff();
  });

  els.copyDiffBtn.addEventListener('click', () => {
    if (!lastUnifiedText) return;
    core.copyText(lastUnifiedText, 'Diff copied to clipboard!');
  });

  els.downloadDiffBtn.addEventListener('click', () => {
    if (!lastUnifiedText) return;
    const blob = new Blob([lastUnifiedText], { type: 'text/plain;charset=utf-8' });
    core.triggerDownload(blob, 'orbitstack-text-diff.txt');
  });

  core.initFaqAccordion();
})();
