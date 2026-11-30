/**
 * Orbitstack Image Compressor - Compression Engine
 * Uses Browser Canvas API & toBlob() for high-performance client-side image compression.
 */

class ImageCompressorEngine {
  constructor() {}

  /**
   * Compresses a single image item based on provided settings
   * @param {Object} item - File item from CompressorUploader
   * @param {Object} settings - Compression settings configuration
   * @returns {Promise<Object>} Compression result with Blob, size, and dimensions
   */
  async compressSingle(item, settings = {}) {
    return new Promise((resolve, reject) => {
      const img = new Image();

      img.onload = async () => {
        try {
          // 1. Calculate target dimensions
          let targetWidth = img.naturalWidth || item.width || 800;
          let targetHeight = img.naturalHeight || item.height || 600;
          const originalRatio = targetWidth / targetHeight;

          if (settings.resizeEnabled) {
            const reqWidth = parseInt(settings.customWidth);
            const reqHeight = parseInt(settings.customHeight);

            if (reqWidth > 0 && reqHeight > 0) {
              if (settings.maintainAspectRatio) {
                if (reqWidth / reqHeight > originalRatio) {
                  targetHeight = reqHeight;
                  targetWidth = Math.round(reqHeight * originalRatio);
                } else {
                  targetWidth = reqWidth;
                  targetHeight = Math.round(reqWidth / originalRatio);
                }
              } else {
                targetWidth = reqWidth;
                targetHeight = reqHeight;
              }
            } else if (reqWidth > 0) {
              targetWidth = reqWidth;
              targetHeight = Math.round(reqWidth / originalRatio);
            } else if (reqHeight > 0) {
              targetHeight = reqHeight;
              targetWidth = Math.round(reqHeight * originalRatio);
            }
          }

          // 2. Determine target MIME type
          let outputFormat = settings.outputFormat || 'original';
          let targetMime = item.type;

          if (outputFormat === 'jpeg' || outputFormat === 'image/jpeg') {
            targetMime = 'image/jpeg';
          } else if (outputFormat === 'png' || outputFormat === 'image/png') {
            targetMime = 'image/png';
          } else if (outputFormat === 'webp' || outputFormat === 'image/webp') {
            targetMime = 'image/webp';
          } else {
            // 'original' format
            targetMime = item.type || 'image/jpeg';
          }

          // 3. Set quality
          let quality = parseFloat(settings.quality);
          if (isNaN(quality) || quality < 0.05) quality = 0.8;
          if (quality > 1.0) quality = 1.0;

          // 4. Draw to Canvas
          const canvas = document.createElement('canvas');
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const ctx = canvas.getContext('2d', { alpha: true });

          // Smooth rendering
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          // If output is JPEG and source might have transparency, fill white background
          if (targetMime === 'image/jpeg') {
            ctx.fillStyle = settings.backgroundColor || '#FFFFFF';
            ctx.fillRect(0, 0, targetWidth, targetHeight);
          }

          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

          // 5. Compress to Blob
          let blob = await this.canvasToBlob(canvas, targetMime, quality);

          // If user set a Target File Size (in KB) and output is compressible
          if (settings.targetFileSizeKB && settings.targetFileSizeKB > 0 && targetMime !== 'image/png') {
            blob = await this.optimizeToTargetSize(canvas, targetMime, quality, settings.targetFileSizeKB * 1024);
          }

          // Fallback if compressed size is larger than original and format unchanged
          if (blob.size >= item.size && targetMime === item.type && !settings.resizeEnabled && quality >= 0.9) {
            // If lossless re-compression produced larger file, use original file
            blob = item.file;
          }

          const compressedSize = blob.size;
          const originalSize = item.size;
          const savedBytes = Math.max(0, originalSize - compressedSize);
          const reductionPercent = originalSize > 0 
            ? Math.max(0, Math.round(((originalSize - compressedSize) / originalSize) * 100))
            : 0;

          // Generate appropriate output extension
          let ext = '.jpg';
          if (targetMime === 'image/png') ext = '.png';
          else if (targetMime === 'image/webp') ext = '.webp';
          else ext = '.jpg';

          const baseName = item.name.replace(/\.[^/.]+$/, '');
          const outputFilename = `${baseName}-compressed${ext}`;

          const result = {
            blob,
            url: URL.createObjectURL(blob),
            filename: outputFilename,
            width: targetWidth,
            height: targetHeight,
            size: compressedSize,
            formattedSize: this.formatBytes(compressedSize),
            originalSize,
            formattedOriginalSize: this.formatBytes(originalSize),
            savedBytes,
            formattedSavedBytes: this.formatBytes(savedBytes),
            reductionPercent,
            mimeType: targetMime
          };

          resolve(result);
        } catch (err) {
          reject(err);
        }
      };

      img.onerror = () => reject(new Error(`Failed to load image: ${item.name}`));
      img.src = item.dataUrl;
    });
  }

  /**
   * Promise wrapper around canvas.toBlob
   */
  canvasToBlob(canvas, mimeType, quality) {
    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            // Fallback via dataURL if toBlob fails
            const dataUrl = canvas.toDataURL(mimeType, quality);
            resolve(this.dataUrlToBlob(dataUrl));
          }
        },
        mimeType,
        quality
      );
    });
  }

  /**
   * Helper to approximate a target file size in bytes
   */
  async optimizeToTargetSize(canvas, mimeType, initialQuality, targetBytes) {
    let minQ = 0.1;
    let maxQ = initialQuality;
    let bestBlob = await this.canvasToBlob(canvas, mimeType, initialQuality);

    if (bestBlob.size <= targetBytes) {
      return bestBlob;
    }

    // Binary search quality (up to 4 iterations)
    for (let i = 0; i < 4; i++) {
      const midQ = (minQ + maxQ) / 2;
      const testBlob = await this.canvasToBlob(canvas, mimeType, midQ);

      if (testBlob.size <= targetBytes) {
        bestBlob = testBlob;
        minQ = midQ;
      } else {
        maxQ = midQ;
        bestBlob = testBlob;
      }
    }

    return bestBlob;
  }

  dataUrlToBlob(dataUrl) {
    const arr = dataUrl.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  }

  formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

window.ImageCompressorEngine = ImageCompressorEngine;
