/**
 * Orbitstack Tools - Developer Utilities Controller
 * HTML/CSS/JS minification, Base64 & URL encoding, UUID v4 generation
 */

document.addEventListener('DOMContentLoaded', () => {
  // Tab switching
  const tabButtons = document.querySelectorAll('.dev-tab-btn');
  const tabPanels = document.querySelectorAll('.dev-tab-panel');

  function activateTab(tabId) {
    tabButtons.forEach(btn => {
      if (btn.getAttribute('data-tab') === tabId) {
        btn.classList.add('active');
        btn.style.borderColor = 'var(--primary)';
        btn.style.background = 'var(--primary-light)';
        btn.style.color = 'var(--primary)';
      } else {
        btn.classList.remove('active');
        btn.style.borderColor = 'var(--border-color)';
        btn.style.background = 'transparent';
        btn.style.color = 'var(--text-main)';
      }
    });

    tabPanels.forEach(panel => {
      panel.style.display = panel.id === `tab-${tabId}` ? 'block' : 'none';
    });
  }

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab');
      activateTab(tabId);
      window.location.hash = tabId;
    });
  });

  // Check URL hash on load
  const currentHash = window.location.hash.replace('#', '');
  if (currentHash) {
    const cleanHash = currentHash.replace(/-formatter|-minifier|-generator/g, '');
    if (document.getElementById(`tab-${cleanHash}`)) {
      activateTab(cleanHash);
    } else if (document.getElementById(`tab-${currentHash}`)) {
      activateTab(currentHash);
    }
  }

  // --- HTML UTILITIES ---
  const htmlInput = document.getElementById('htmlInput');
  const htmlOutput = document.getElementById('htmlOutput');
  const formatHtmlBtn = document.getElementById('formatHtmlBtn');
  const minifyHtmlBtn = document.getElementById('minifyHtmlBtn');
  const copyHtmlBtn = document.getElementById('copyHtmlBtn');
  const clearHtmlBtn = document.getElementById('clearHtmlBtn');

  if (formatHtmlBtn && htmlInput && htmlOutput) {
    formatHtmlBtn.addEventListener('click', () => {
      let html = htmlInput.value;
      if (!html.trim()) return;

      // Simple, robust HTML beautifier
      let formatted = '';
      let indent = 0;
      const tab = '  ';

      html.split(/>\s*</).forEach((element) => {
        if (element.match(/^\/\w/)) indent--;
        formatted += '\n' + tab.repeat(Math.max(0, indent)) + '<' + element + '>';
        if (element.match(/^<?\w[^>]*[^\/]$/) && !element.startsWith('input') && !element.startsWith('img') && !element.startsWith('br') && !element.startsWith('hr')) {
          indent++;
        }
      });

      htmlOutput.value = formatted.substring(1);
      if (window.showToast) window.showToast('HTML beautified!', 'success');
    });

    minifyHtmlBtn.addEventListener('click', () => {
      let html = htmlInput.value;
      if (!html.trim()) return;

      const minified = html
        .replace(/<!--[\s\S]*?-->/g, '') // strip comments
        .replace(/\s+/g, ' ')           // collapse whitespace
        .replace(/> </g, '><')          // remove space between tags
        .trim();

      htmlOutput.value = minified;
      if (window.showToast) window.showToast('HTML minified!', 'success');
    });

    copyHtmlBtn.addEventListener('click', () => {
      if (!htmlOutput.value) return;
      navigator.clipboard.writeText(htmlOutput.value);
      if (window.showToast) window.showToast('Copied to clipboard!', 'info');
    });

    clearHtmlBtn.addEventListener('click', () => {
      htmlInput.value = '';
      htmlOutput.value = '';
    });
  }

  // --- CSS UTILITIES ---
  const cssInput = document.getElementById('cssInput');
  const cssOutput = document.getElementById('cssOutput');
  const minifyCssBtn = document.getElementById('minifyCssBtn');
  const beautifyCssBtn = document.getElementById('beautifyCssBtn');
  const copyCssBtn = document.getElementById('copyCssBtn');
  const clearCssBtn = document.getElementById('clearCssBtn');

  if (minifyCssBtn && cssInput && cssOutput) {
    minifyCssBtn.addEventListener('click', () => {
      let css = cssInput.value;
      if (!css.trim()) return;

      const minified = css
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\s+/g, ' ')
        .replace(/\s*([:;{}])\s*/g, '$1')
        .replace(/;}/g, '}')
        .trim();

      cssOutput.value = minified;
      if (window.showToast) window.showToast('CSS minified!', 'success');
    });

    beautifyCssBtn.addEventListener('click', () => {
      let css = cssInput.value;
      if (!css.trim()) return;

      const beautified = css
        .replace(/\s*\{\s*/g, ' {\n  ')
        .replace(/\s*;\s*/g, ';\n  ')
        .replace(/\s*\}\s*/g, '\n}\n\n')
        .trim();

      cssOutput.value = beautified;
      if (window.showToast) window.showToast('CSS formatted!', 'success');
    });

    copyCssBtn.addEventListener('click', () => {
      if (!cssOutput.value) return;
      navigator.clipboard.writeText(cssOutput.value);
      if (window.showToast) window.showToast('Copied CSS to clipboard!', 'info');
    });

    clearCssBtn.addEventListener('click', () => {
      cssInput.value = '';
      cssOutput.value = '';
    });
  }

  // --- JS MINIFIER ---
  const jsInput = document.getElementById('jsInput');
  const jsOutput = document.getElementById('jsOutput');
  const minifyJsBtn = document.getElementById('minifyJsBtn');
  const copyJsBtn = document.getElementById('copyJsBtn');
  const clearJsBtn = document.getElementById('clearJsBtn');

  if (minifyJsBtn && jsInput && jsOutput) {
    minifyJsBtn.addEventListener('click', () => {
      let js = jsInput.value;
      if (!js.trim()) return;

      const minified = js
        .replace(/\/\*[\s\S]*?\*\//g, '') // multi-line comments
        .replace(/\/\/.*$/gm, '')          // single line comments
        .replace(/^\s+|\s+$/gm, '')        // leading/trailing whitespace
        .replace(/\s+/g, ' ')              // collapse whitespace
        .trim();

      jsOutput.value = minified;
      if (window.showToast) window.showToast('JavaScript minified!', 'success');
    });

    copyJsBtn.addEventListener('click', () => {
      if (!jsOutput.value) return;
      navigator.clipboard.writeText(jsOutput.value);
      if (window.showToast) window.showToast('Copied JS to clipboard!', 'info');
    });

    clearJsBtn.addEventListener('click', () => {
      jsInput.value = '';
      jsOutput.value = '';
    });
  }

  // --- BASE64 ENCODER / DECODER ---
  const base64Input = document.getElementById('base64Input');
  const base64Output = document.getElementById('base64Output');
  const encodeBase64Btn = document.getElementById('encodeBase64Btn');
  const decodeBase64Btn = document.getElementById('decodeBase64Btn');
  const copyBase64Btn = document.getElementById('copyBase64Btn');
  const clearBase64Btn = document.getElementById('clearBase64Btn');

  if (encodeBase64Btn && base64Input && base64Output) {
    encodeBase64Btn.addEventListener('click', () => {
      try {
        const text = base64Input.value;
        const encoded = btoa(unescape(encodeURIComponent(text)));
        base64Output.value = encoded;
        if (window.showToast) window.showToast('Base64 encoded!', 'success');
      } catch (err) {
        if (window.showToast) window.showToast('Encoding error: ' + err.message, 'error');
      }
    });

    decodeBase64Btn.addEventListener('click', () => {
      try {
        const text = base64Input.value.trim();
        const decoded = decodeURIComponent(escape(atob(text)));
        base64Output.value = decoded;
        if (window.showToast) window.showToast('Base64 decoded!', 'success');
      } catch (err) {
        if (window.showToast) window.showToast('Invalid Base64 input string.', 'error');
      }
    });

    copyBase64Btn.addEventListener('click', () => {
      if (!base64Output.value) return;
      navigator.clipboard.writeText(base64Output.value);
      if (window.showToast) window.showToast('Copied result!', 'info');
    });

    clearBase64Btn.addEventListener('click', () => {
      base64Input.value = '';
      base64Output.value = '';
    });
  }

  // --- URL ENCODER / DECODER ---
  const urlInput = document.getElementById('urlInput');
  const urlOutput = document.getElementById('urlOutput');
  const encodeUrlBtn = document.getElementById('encodeUrlBtn');
  const decodeUrlBtn = document.getElementById('decodeUrlBtn');
  const copyUrlBtn = document.getElementById('copyUrlBtn');
  const clearUrlBtn = document.getElementById('clearUrlBtn');

  if (encodeUrlBtn && urlInput && urlOutput) {
    encodeUrlBtn.addEventListener('click', () => {
      try {
        urlOutput.value = encodeURIComponent(urlInput.value);
        if (window.showToast) window.showToast('URL encoded!', 'success');
      } catch (err) {
        if (window.showToast) window.showToast('URL encoding error.', 'error');
      }
    });

    decodeUrlBtn.addEventListener('click', () => {
      try {
        urlOutput.value = decodeURIComponent(urlInput.value);
        if (window.showToast) window.showToast('URL decoded!', 'success');
      } catch (err) {
        if (window.showToast) window.showToast('Invalid URL encoded format.', 'error');
      }
    });

    copyUrlBtn.addEventListener('click', () => {
      if (!urlOutput.value) return;
      navigator.clipboard.writeText(urlOutput.value);
      if (window.showToast) window.showToast('Copied URL!', 'info');
    });

    clearUrlBtn.addEventListener('click', () => {
      urlInput.value = '';
      urlOutput.value = '';
    });
  }

  // --- UUID V4 GENERATOR ---
  const uuidCount = document.getElementById('uuidCount');
  const generateUuidBtn = document.getElementById('generateUuidBtn');
  const copyUuidBtn = document.getElementById('copyUuidBtn');
  const uuidOutput = document.getElementById('uuidOutput');

  function generateUUIDv4() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  if (generateUuidBtn && uuidOutput) {
    generateUuidBtn.addEventListener('click', () => {
      const count = Math.min(50, Math.max(1, parseInt(uuidCount?.value || '5', 10)));
      const uuids = [];
      for (let i = 0; i < count; i++) {
        uuids.push(generateUUIDv4());
      }
      uuidOutput.value = uuids.join('\n');
      if (window.showToast) window.showToast(`Generated ${count} UUID v4 identifier(s)!`, 'success');
    });

    copyUuidBtn?.addEventListener('click', () => {
      if (!uuidOutput.value) return;
      navigator.clipboard.writeText(uuidOutput.value);
      if (window.showToast) window.showToast('Copied UUIDs to clipboard!', 'info');
    });

    // Generate initial UUIDs
    generateUuidBtn.click();
  }
});
