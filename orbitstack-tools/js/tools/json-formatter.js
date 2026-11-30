/**
 * Orbitstack Tools - JSON Formatter & Validator
 */

document.addEventListener('DOMContentLoaded', () => {
  const jsonInput = document.getElementById('jsonInput');
  const jsonStatus = document.getElementById('jsonStatus');
  const btnFormatJson = document.getElementById('btnFormatJson');
  const btnMinifyJson = document.getElementById('btnMinifyJson');
  const btnValidateJson = document.getElementById('btnValidateJson');
  const btnClearJson = document.getElementById('btnClearJson');
  const btnCopyJson = document.getElementById('btnCopyJson');
  const indentSelect = document.getElementById('jsonIndent');

  function parseJSON() {
    const raw = jsonInput.value.trim();
    if (!raw) {
      jsonStatus.textContent = 'Paste or enter JSON data above.';
      jsonStatus.className = 'json-status-neutral';
      return null;
    }

    try {
      const obj = JSON.parse(raw);
      jsonStatus.textContent = '✓ Valid JSON syntax';
      jsonStatus.className = 'json-status-valid';
      return obj;
    } catch (e) {
      jsonStatus.textContent = `✗ Invalid JSON: ${e.message}`;
      jsonStatus.className = 'json-status-error';
      return null;
    }
  }

  if (btnFormatJson) {
    btnFormatJson.addEventListener('click', () => {
      const obj = parseJSON();
      if (obj !== null) {
        const indent = indentSelect ? parseInt(indentSelect.value) : 2;
        jsonInput.value = JSON.stringify(obj, null, indent);
        showToast('JSON beautified successfully!', 'success');
      }
    });
  }

  if (btnMinifyJson) {
    btnMinifyJson.addEventListener('click', () => {
      const obj = parseJSON();
      if (obj !== null) {
        jsonInput.value = JSON.stringify(obj);
        showToast('JSON minified!', 'success');
      }
    });
  }

  if (btnValidateJson) {
    btnValidateJson.addEventListener('click', () => {
      const obj = parseJSON();
      if (obj !== null) {
        showToast('JSON is 100% valid!', 'success');
      } else {
        showToast('JSON has errors.', 'error');
      }
    });
  }

  if (btnClearJson) {
    btnClearJson.addEventListener('click', () => {
      jsonInput.value = '';
      jsonStatus.textContent = 'Ready';
      jsonStatus.className = 'json-status-neutral';
    });
  }

  if (btnCopyJson) {
    btnCopyJson.addEventListener('click', () => {
      if (jsonInput.value) {
        navigator.clipboard.writeText(jsonInput.value).then(() => {
          showToast('Copied to clipboard!', 'success');
        });
      }
    });
  }

  if (jsonInput) {
    jsonInput.addEventListener('input', parseJSON);
  }
});
