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
    fileNameLabel: document.getElementById('fileNameLabel'),
    fileMetaLabel: document.getElementById('fileMetaLabel'),
    changeFileBtn: document.getElementById('changeFileBtn'),
    encryptPdfBtn: document.getElementById('encryptPdfBtn'),
    userPasswordInput: document.getElementById('userPasswordInput'),
    confirmPasswordInput: document.getElementById('confirmPasswordInput'),
    ownerPasswordInput: document.getElementById('ownerPasswordInput'),
    showPasswordCheck: document.getElementById('showPasswordCheck'),
    strengthFill: document.getElementById('strengthFill'),
    strengthLabel: document.getElementById('strengthLabel'),
    permPrintSelect: document.getElementById('permPrintSelect'),
    permCopyCheck: document.getElementById('permCopyCheck'),
    permModifyCheck: document.getElementById('permModifyCheck')
  };

  var state = {
    file: null,
    pdfBytes: null,
    qpdfFactory: null,
    busy: false
  };

  function evaluateStrength(pwd) {
    if (!pwd) return { pct: 0, color: '#e2e8f0', text: 'Strength: Enter password' };
    var score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 10) score += 1;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score += 1;
    if (/\d/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    if (pwd.length < 4) return { pct: 15, color: '#ef4444', text: 'Strength: Too short (min 4 chars)' };
    if (score <= 2) return { pct: 40, color: '#f59e0b', text: 'Strength: Fair' };
    if (score <= 4) return { pct: 75, color: '#0284c7', text: 'Strength: Good' };
    return { pct: 100, color: '#16a34a', text: 'Strength: Strong' };
  }

  function updateStrengthUI() {
    var st = evaluateStrength(els.userPasswordInput.value || '');
    els.strengthFill.style.width = st.pct + '%';
    els.strengthFill.style.background = st.color;
    els.strengthLabel.textContent = st.text;
  }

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

  async function loadPdfFile(file) {
    core.hideAlert(els.workspaceAlert);
    try {
      var ab = await core.validatePdfUpload(file, 100 * 1024 * 1024);
      state.file = file;
      state.pdfBytes = new Uint8Array(ab);
      els.fileNameLabel.textContent = file.name;
      els.fileMetaLabel.textContent = core.formatBytes(file.size) + ' • Ready for AES-256 encryption';
      els.dropzone.style.display = 'none';
      els.workArea.style.display = 'block';
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Could not load PDF.', 'error');
    }
  }

  async function encryptPdf() {
    if (!state.pdfBytes || state.busy) return;
    core.hideAlert(els.workspaceAlert);

    var userPwd = els.userPasswordInput.value || '';
    var confirmPwd = els.confirmPasswordInput.value || '';
    var ownerPwd = els.ownerPasswordInput.value || '';

    if (userPwd.length < 4) {
      core.showAlert(els.workspaceAlert, 'Please enter an Open (User) Password of at least 4 characters.', 'error');
      return;
    }
    if (userPwd !== confirmPwd) {
      core.showAlert(els.workspaceAlert, 'Open Password and Confirm Open Password do not match.', 'error');
      return;
    }
    if (!ownerPwd) {
      ownerPwd = userPwd;
    }

    state.busy = true;
    els.encryptPdfBtn.disabled = true;
    els.encryptPdfBtn.textContent = 'Encrypting (AES-256)...';

    try {
      var logs = { stdout: [], stderr: [] };
      var qpdf = await createQpdfInstance(logs);

      qpdf.FS.writeFile('/in.pdf', state.pdfBytes);

      var printFlag = els.permPrintSelect.value || 'full';
      var modifyFlag = els.permModifyCheck.checked ? 'all' : 'none';
      var extractFlag = els.permCopyCheck.checked ? 'y' : 'n';

      var exitCode;
      try {
        exitCode = qpdf.callMain([
          '--encrypt', userPwd, ownerPwd, '256',
          '--print=' + printFlag,
          '--modify=' + modifyFlag,
          '--extract=' + extractFlag,
          '--',
          '/in.pdf',
          '/out.pdf'
        ]);
      } catch (callErr) {
        exitCode = typeof callErr.status === 'number' ? callErr.status : 2;
      }

      if (exitCode !== 0 && exitCode !== 3) {
        var errMsg = logs.stderr.join(' ').trim() || 'QPDF encryption returned exit code ' + exitCode;
        throw new Error(errMsg);
      }

      var encryptedBytes = qpdf.FS.readFile('/out.pdf');

      var outBlob = new Blob([encryptedBytes], { type: 'application/pdf' });
      core.triggerDownload(outBlob, core.wrapDownloadFilename(state.file.name, 'protected', '.pdf'));
      core.showAlert(
        els.workspaceAlert,
        'PDF encrypted successfully with AES-256! Store your password securely.',
        'success'
      );
    } catch (err) {
      core.showAlert(els.workspaceAlert, err.message || 'Failed to encrypt PDF.', 'error');
    } finally {
      state.busy = false;
      els.encryptPdfBtn.disabled = false;
      els.encryptPdfBtn.textContent = 'Encrypt & Download PDF';
    }
  }

  function init() {
    core.initFaqAccordion();
    updateStrengthUI();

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

    els.userPasswordInput.addEventListener('input', updateStrengthUI);
    els.showPasswordCheck.addEventListener('change', function () {
      var t = els.showPasswordCheck.checked ? 'text' : 'password';
      els.userPasswordInput.type = t;
      els.confirmPasswordInput.type = t;
      els.ownerPasswordInput.type = t;
    });

    els.encryptPdfBtn.addEventListener('click', encryptPdf);
  }

  init();
})();
