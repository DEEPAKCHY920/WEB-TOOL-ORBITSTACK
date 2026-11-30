/**
 * Orbitstack Image Compressor - Download Manager
 * Handles single image downloads and multi-file ZIP generation using JSZip.
 */

class DownloadManager {
  constructor() {}

  /**
   * Downloads a single file
   * @param {Blob|string} blobOrUrl 
   * @param {string} filename 
   */
  downloadSingle(blobOrUrl, filename) {
    let url = blobOrUrl;
    let isCreated = false;

    if (blobOrUrl instanceof Blob) {
      url = URL.createObjectURL(blobOrUrl);
      isCreated = true;
    }

    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'compressed-image.jpg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    if (isCreated) {
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
  }

  /**
   * Generates and downloads a ZIP file of all compressed images
   * @param {Array} items - List of file items with compressedResult
   * @param {Function} onProgress - Progress callback
   * @param {string} zipFilename - Output zip filename
   */
  async downloadAllAsZip(items, onProgress = () => {}, zipFilename = 'orbitstack-compressed-images.zip') {
    if (!window.JSZip) {
      throw new Error('JSZip library is not loaded. Please verify your connection.');
    }

    const compressedItems = items.filter(it => it.compressedResult && it.compressedResult.blob);

    if (compressedItems.length === 0) {
      throw new Error('No compressed images available to download.');
    }

    const zip = new window.JSZip();
    const folder = zip.folder('orbitstack-compressed');

    const total = compressedItems.length;
    for (let i = 0; i < total; i++) {
      const item = compressedItems[i];
      const res = item.compressedResult;
      
      // Prevent duplicate names in zip
      let fileName = res.filename;
      folder.file(fileName, res.blob);

      const percent = Math.round(((i + 1) / total) * 40); // 0-40% for file adding
      onProgress(percent, `Adding ${fileName} to archive...`);
    }

    onProgress(50, 'Compressing ZIP package...');

    // Generate zip blob with progress
    const zipBlob = await zip.generateAsync(
      {
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 }
      },
      (metadata) => {
        const p = Math.round(50 + (metadata.percent / 2));
        onProgress(p, `Packing ZIP: ${Math.round(metadata.percent)}%`);
      }
    );

    onProgress(100, 'Download starting...');
    this.downloadSingle(zipBlob, zipFilename);
    return zipBlob;
  }
}

window.DownloadManager = DownloadManager;
