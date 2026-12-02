(function () {
  'use strict';

  var core = window.OrbitstackPdfCore;
  if (!core) return;

  var QPDF_ESM_URL = 'https://cdn.jsdelivr.net/npm/@neslinesli93/qpdf-wasm@0.3.1/+esm';
  var QPDF_WASM_URL = 'https://cdn.jsdelivr.net/npm/@neslinesli93/qpdf-wasm@0.3.1/dist/qpdf.wasm';

  var els = {
    workspaceCard: document.getElementById('workspaceCard'),
    pdfFileInput: document.getElementById('pdfFileInput'),
    workspaceAlert: document.getElementById('workspaceAlert'),
    dropzone: document.getElementById('dropzone'),
    chooseFileBtn: document.getElementById('chooseFileBtn'),
    workArea: document.getElementById('workArea'),
    lockStatusPill: document.getElementById('lockStatusPill'),
    fileNameLabel: document.getElementById('fileNameLabel'),
    fileMetaLabel: document.getElementById('fileMetaLabel'),
    changeFileBtn: document.getElementById('changeFileBtn'),
    unlockPdfBtn: document.getElementById('unlockPdfBtn'),
    unlockPasswordInput: document.getElementById('unlockPasswordInput'),
    showPasswordCheck: document.getElementById('showPasswordCheck'),
    allowEmptyOwnerCheck: document.getElementById('allowEmptyOwnerCheck')
  };

  var state = {
    file: null,
    pdfBytes: null,
    qpdfFactory: null,
    isEncrypted: true,
    busy: false
  };

  async function createQpdfInstance(logs) {
    if (!state.qpdfFactory) {
      var mod = await import(QPDF_ESM_URL);
      state.qpdfFactory = mod.default;
    }
    return await state.qpdfFactory({
      locateFile: function () { return QPDF_WASM_URL; },
      print: function (txt) { logs.stdout.push(String(txt)); },
      printErr: function (txt) { logs.stderr.push(String(txt)); },
      noInitialRun: true
    });
  }

  async function inspectEncryptionStatus(bytes) {
    // Check PDF trailer / file tail first so user-password-protected PDFs never emit false stderr warnings on upload
    var tailSlice = bytes.slice(Math.max(0, bytes.length - 131072));
    var tailText = new TextDecoder('latin1').decode(tailSlice);
    if (/\/Encrypt\b/.test(tailText)) {
      return true;
    }
    var logs = { stdout: [], stderr: [] };
    try {
      var qpdf = await createQpdfInstance(logs);
      qpdf.FS.writeFile('/in.pdf', bytes);
      var code;
      try {
        code = qpdf.callMain(['--requires-password', '/in.pdf']);
      } catch (e) {
        code = typeof e.status === 'number' ? e.status : 2;
      }
      return code === 0 || code === 3 || /password/i.test(logs.stderr.join(' '));
    } catch (err) {
      return false;
    }
  }

  async function loadPdfFile(file) {
    core.hideAlert(els.workspaceAlert);
    try {
      var ab = await core.validatePdfUpload(file, 100 * 1024 * 1024);
      var bytes = new Uint8Array(ab);
      state.file = file;
      state.pdfBytes = bytes;
      els.fileNameLabel.textContent = file.name;
      els.dropzone.style.display = 'none';
      els.workArea.style.display = 'block';
      els.fileMetaLabel.textContent = core.formatBytes(file.size) + ' • Checking encryption dictionary...';
      els.lockStatusPill.textContent = 'CHECKING';

      state.isEncrypted = await inspectEncryptionStatus(bytes);
      if (state.isEncrypted) {
        els.lockStatusPill.textContent = 'ENCRYPTED';
        els.fileMetaLabel.textContent = core.formatBytes(file.size) + ' • Password-protected PDF detected';
        els.unlockPdfBtn.disabled = false;
      } else {
        els.lockStatusPill.textContent = 'UNLOCKED';
        els.fileMetaLabel.textContent = core.formatBytes(file.size) + ' • Not encrypted';
        core.showAlert(els.workspaceAlert, 'This PDF is already unencrypted and does not require a password.', 'info');
        els.unlockPdfBtn.disabled = true;
      }
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Could not load PDF.', 'error');
    }
  }

  async function unlockPdf() {
    if (!state.pdfBytes || state.busy) return;
    core.hideAlert(els.workspaceAlert);

    var pwd = els.unlockPasswordInput.value || '';
    var emptyOwnerOnly = Boolean(els.allowEmptyOwnerCheck.checked);

    if (!pwd && !emptyOwnerOnly) {
      core.showAlert(
        els.workspaceAlert,
        'Enter the authorized PDF password (or check the owner-only option if the PDF opens without a prompt).',
        'error'
      );
      return;
    }

    state.busy = true;
    els.unlockPdfBtn.disabled = true;
    els.unlockPdfBtn.textContent = 'Decrypting...';

    try {
      var logs = { stdout: [], stderr: [] };
      var qpdf = await createQpdfInstance(logs);

      qpdf.FS.writeFile('/in.pdf', state.pdfBytes);

      var args = ['--password=' + pwd, '--decrypt', '/in.pdf', '/out.pdf'];
      var code;
      try {
        code = qpdf.callMain(args);
      } catch (callErr) {
        code = typeof callErr.status === 'number' ? callErr.status : 2;
      }

      if (code !== 0 && code !== 3) {
        var stderrText = logs.stderr.join(' ').trim();
        if (/invalid password/i.test(stderrText) || code === 2) {
          throw new Error('Incorrect password. Please verify the authorized user or owner password and try again.');
        }
        throw new Error(stderrText || 'Could not decrypt PDF (exit code ' + code + ').');
      }

      var decryptedBytes = qpdf.FS.readFile('/out.pdf');

      var outBlob = new Blob([decryptedBytes], { type: 'application/pdf' });
      core.triggerDownload(outBlob, core.wrapDownloadFilename(state.file.name, 'unlocked', '.pdf'));
      core.showAlert(els.workspaceAlert, 'PDF decrypted cleanly! Encryption dictionary removed.', 'success');
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Decryption failed.', 'error');
    } finally {
      state.busy = false;
      els.unlockPdfBtn.disabled = !state.isEncrypted;
      els.unlockPdfBtn.textContent = 'Unlock & Download PDF';
    }
  }

  function init() {
    core.initFaqAccordion();

    core.setupUploadZone({
      dropzone: els.dropzone,
      container: els.workspaceCard,
      fileInput: els.pdfFileInput,
      chooseBtn: els.chooseFileBtn,
      isBusy: function () { return state.busy; },
      onFiles: function (files) {
        if (files && files[0]) loadPdfFile(files[0]);
      }
    });

    els.changeFileBtn.addEventListener('click', function () {
      els.pdfFileInput.value = '';
      els.pdfFileInput.click();
    });

    els.showPasswordCheck.addEventListener('change', function () {
      els.unlockPasswordInput.type = els.showPasswordCheck.checked ? 'text' : 'password';
    });

    els.unlockPdfBtn.addEventListener('click', unlockPdf);
  }

  init();
})();
