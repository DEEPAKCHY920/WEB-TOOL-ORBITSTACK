/**
 * Orbitstack Tools - QR Code Generator
 * Generates custom QR codes with color customization and high-resolution PNG download.
 */

document.addEventListener('DOMContentLoaded', () => {
  const qrTextInput = document.getElementById('qrTextInput');
  const qrSizeSelect = document.getElementById('qrSize');
  const qrFgColor = document.getElementById('qrFgColor');
  const qrBgColor = document.getElementById('qrBgColor');
  const qrDisplay = document.getElementById('qrDisplay');
  const downloadQrBtn = document.getElementById('downloadQrBtn');

  let qrInstance = null;

  function generateQR() {
    if (!qrDisplay) return;
    const text = qrTextInput ? qrTextInput.value.trim() : '';

    if (!text) {
      qrDisplay.innerHTML = '<p style="color: var(--text-muted); font-size: 0.9rem;">Enter text or URL to preview QR code</p>';
      if (downloadQrBtn) downloadQrBtn.setAttribute('disabled', 'true');
      return;
    }

    qrDisplay.innerHTML = '';
    const size = parseInt(qrSizeSelect ? qrSizeSelect.value : 256) || 256;
    const fg = qrFgColor ? qrFgColor.value : '#000000';
    const bg = qrBgColor ? qrBgColor.value : '#FFFFFF';

    if (window.QRCode) {
      qrInstance = new QRCode(qrDisplay, {
        text: text,
        width: size,
        height: size,
        colorDark: fg,
        colorLight: bg,
        correctLevel: QRCode.CorrectLevel.H
      });

      if (downloadQrBtn) downloadQrBtn.removeAttribute('disabled');
    }
  }

  if (qrTextInput) qrTextInput.addEventListener('input', generateQR);
  if (qrSizeSelect) qrSizeSelect.addEventListener('change', generateQR);
  if (qrFgColor) qrFgColor.addEventListener('input', generateQR);
  if (qrBgColor) qrBgColor.addEventListener('input', generateQR);

  if (downloadQrBtn) {
    downloadQrBtn.addEventListener('click', () => {
      const img = qrDisplay.querySelector('img');
      const canvas = qrDisplay.querySelector('canvas');

      let dataUrl = '';
      if (canvas) {
        dataUrl = canvas.toDataURL('image/png');
      } else if (img && img.src) {
        dataUrl = img.src;
      }

      if (dataUrl) {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = 'orbitstack-qrcode.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast('QR Code downloaded successfully!', 'success');
      }
    });
  }

  // Initial demo render
  if (qrTextInput && qrTextInput.value) {
    generateQR();
  }
});
