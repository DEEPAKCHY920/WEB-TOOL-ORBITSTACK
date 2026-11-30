/**
 * Orbitstack Image to PDF - PDF Generator Module
 * Uses jsPDF to build crisp, customizable PDF files client-side.
 */

class PDFGenerator {
  constructor() {
    this.PAGE_SIZES = {
      'a4': { width: 210, height: 297, label: 'A4 (210 × 297 mm)' },
      'a3': { width: 297, height: 420, label: 'A3 (297 × 420 mm)' },
      'a5': { width: 148, height: 210, label: 'A5 (148 × 210 mm)' },
      'letter': { width: 215.9, height: 279.4, label: 'Letter (216 × 279 mm)' },
      'legal': { width: 215.9, height: 355.6, label: 'Legal (216 × 356 mm)' }
    };

    this.MARGIN_PRESETS = {
      'none': 0,
      'small': 10,
      'medium': 20,
      'large': 30
    };
  }

  /**
   * Main PDF generation function
   * @param {Array} images - List of image objects from ImageUploader
   * @param {Object} options - PDF settings configuration
   * @param {Function} onProgress - Callback (current, total, percentage, status)
   * @returns {Promise<Object>} Generated PDF metadata, blob and object URL
   */
  async generate(images, options = {}, onProgress = () => {}) {
    if (!images || images.length === 0) {
      throw new Error('Please select at least one image to convert.');
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
      throw new Error('jsPDF library failed to load. Please check your internet connection.');
    }

    const { jsPDF } = window.jspdf;

    // Parse options
    const pageSizeKey = (options.pageSize || 'a4').toLowerCase();
    const orientation = options.orientation === 'landscape' ? 'l' : 'p';
    const imageFit = options.imageFit || 'fit'; // 'fit', 'fill', 'original'
    const marginKey = options.margin || 'medium';
    const customMargin = parseFloat(options.customMargin) || 0;
    const quality = parseFloat(options.quality) || 0.92;
    const addPageNumbers = !!options.pageNumbering;
    const pageBgColor = options.pageBgColor || '#FFFFFF';
    const customWidth = parseFloat(options.customWidth) || 210;
    const customHeight = parseFloat(options.customHeight) || 297;
    let fileName = (options.fileName || 'orbitstack-converted.pdf').trim();
    if (!fileName.toLowerCase().endsWith('.pdf')) {
      fileName += '.pdf';
    }

    // Resolve margin in mm
    let margin = this.MARGIN_PRESETS.hasOwnProperty(marginKey)
      ? this.MARGIN_PRESETS[marginKey]
      : customMargin;
    if (isNaN(margin) || margin < 0) margin = 0;

    // Resolve base dimensions (Portrait reference)
    let baseWidth, baseHeight;
    if (pageSizeKey === 'custom') {
      baseWidth = customWidth > 10 ? customWidth : 210;
      baseHeight = customHeight > 10 ? customHeight : 297;
    } else if (this.PAGE_SIZES[pageSizeKey]) {
      baseWidth = this.PAGE_SIZES[pageSizeKey].width;
      baseHeight = this.PAGE_SIZES[pageSizeKey].height;
    } else {
      baseWidth = 210;
      baseHeight = 297;
    }

    // Apply orientation swap if landscape
    let pageWidth, pageHeight;
    if (orientation === 'l') {
      pageWidth = Math.max(baseWidth, baseHeight);
      pageHeight = Math.min(baseWidth, baseHeight);
    } else {
      pageWidth = Math.min(baseWidth, baseHeight);
      pageHeight = Math.max(baseWidth, baseHeight);
    }

    // Ensure margins do not exceed page dimensions
    if (margin * 2 >= pageWidth || margin * 2 >= pageHeight) {
      margin = Math.max(0, Math.min(pageWidth, pageHeight) / 10);
    }

    const printableWidth = pageWidth - (margin * 2);
    const printableHeight = pageHeight - (margin * 2);

    // Initialize jsPDF
    const doc = new jsPDF({
      orientation: orientation,
      unit: 'mm',
      format: [pageWidth, pageHeight],
      compress: true
    });

    const total = images.length;

    for (let i = 0; i < total; i++) {
      const item = images[i];
      const pageIndex = i + 1;

      // Report progress
      const percent = Math.round(((i) / total) * 100);
      onProgress(i + 1, total, percent, `Processing image ${pageIndex} of ${total}...`);
      
      // Add new page for subsequent images
      if (i > 0) {
        doc.addPage([pageWidth, pageHeight], orientation);
      }

      // Draw background color if non-white
      if (pageBgColor && pageBgColor.toLowerCase() !== '#ffffff') {
        const rgb = this.hexToRgb(pageBgColor);
        if (rgb) {
          doc.setFillColor(rgb.r, rgb.g, rgb.b);
          doc.rect(0, 0, pageWidth, pageHeight, 'F');
        }
      }

      // Prepare image data with compression if requested
      const processedImageData = await this.prepareImageData(item, quality);

      // Calculate placement
      const imgProps = this.calculateImagePlacement(
        item.width,
        item.height,
        printableWidth,
        printableHeight,
        margin,
        imageFit
      );

      // Determine format string for jsPDF
      const format = item.type.includes('png') ? 'PNG' : 'JPEG';

      // Insert image
      try {
        doc.addImage(
          processedImageData,
          format,
          imgProps.x,
          imgProps.y,
          imgProps.width,
          imgProps.height,
          undefined,
          'FAST'
        );
      } catch (err) {
        console.warn('Direct addImage failed, trying fallback canvas method', err);
        const fallbackData = await this.renderToCanvas(item.dataUrl, item.width, item.height, quality);
        doc.addImage(
          fallbackData,
          'JPEG',
          imgProps.x,
          imgProps.y,
          imgProps.width,
          imgProps.height,
          undefined,
          'FAST'
        );
      }

      // Add page numbers if enabled
      if (addPageNumbers) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(130, 130, 145);
        const footerText = `Page ${pageIndex} of ${total}`;
        const textWidth = doc.getTextWidth(footerText);
        const textX = (pageWidth - textWidth) / 2;
        const textY = pageHeight - Math.max(4, margin / 2);
        doc.text(footerText, textX, textY);
      }

      // Allow UI tick so browser doesn't lock
      await new Promise(r => setTimeout(r, 20));
    }

    onProgress(total, total, 100, 'Finalizing and compressing PDF document...');

    // Generate output Blob
    const pdfBlob = doc.output('blob');
    const pdfUrl = URL.createObjectURL(pdfBlob);
    const fileSize = pdfBlob.size;
    const formattedFileSize = this.formatBytes(fileSize);

    return {
      blob: pdfBlob,
      url: pdfUrl,
      fileName,
      pageCount: total,
      fileSize,
      formattedFileSize
    };
  }

  /**
   * Calculates proper placement (x, y, width, height) in millimeters
   */
  calculateImagePlacement(imgWidth, imgHeight, pWidth, pHeight, margin, fitMode) {
    let w, h, x, y;
    const imgRatio = imgWidth / imgHeight;
    const pageRatio = pWidth / pHeight;

    if (fitMode === 'fill') {
      // Fill entire printable area (may distort if ratios mismatch)
      w = pWidth;
      h = pHeight;
      x = margin;
      y = margin;
    } else if (fitMode === 'original') {
      // 96 DPI conversion: 1 px ≈ 0.264583 mm
      const mmPerPx = 0.264583;
      w = imgWidth * mmPerPx;
      h = imgHeight * mmPerPx;

      // If larger than printable area, clamp preserving aspect ratio
      if (w > pWidth || h > pHeight) {
        if (imgRatio > pageRatio) {
          w = pWidth;
          h = pWidth / imgRatio;
        } else {
          h = pHeight;
          w = pHeight * imgRatio;
        }
      }

      // Center on page
      x = margin + (pWidth - w) / 2;
      y = margin + (pHeight - h) / 2;
    } else {
      // 'fit': Best fit within printable area preserving proportions
      if (imgRatio > pageRatio) {
        w = pWidth;
        h = pWidth / imgRatio;
      } else {
        h = pHeight;
        w = pHeight * imgRatio;
      }
      x = margin + (pWidth - w) / 2;
      y = margin + (pHeight - h) / 2;
    }

    return { x, y, width: w, height: h };
  }

  /**
   * Adjusts image quality/compression using an off-screen canvas if needed
   */
  async prepareImageData(item, quality) {
    // If quality is high and original format is standard JPEG/PNG, use direct dataUrl
    if (quality >= 0.95 && (item.type === 'image/jpeg' || item.type === 'image/png')) {
      return item.dataUrl;
    }

    // WEBP or custom compression request -> convert via canvas to JPEG
    return await this.renderToCanvas(item.dataUrl, item.width, item.height, quality);
  }

  /**
   * Helper to draw image onto canvas and export as compressed JPEG
   */
  renderToCanvas(dataUrl, width, height, quality) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || width || 1200;
        canvas.height = img.naturalHeight || height || 800;
        const ctx = canvas.getContext('2d');
        
        // Fill canvas with white in case of transparent PNG/WEBP
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        const compressedUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedUrl);
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  /**
   * Converts Hex color to RGB
   */
  hexToRgb(hex) {
    const cleanHex = hex.replace('#', '');
    if (cleanHex.length === 3) {
      const r = parseInt(cleanHex[0] + cleanHex[0], 16);
      const g = parseInt(cleanHex[1] + cleanHex[1], 16);
      const b = parseInt(cleanHex[2] + cleanHex[2], 16);
      return { r, g, b };
    } else if (cleanHex.length === 6) {
      const r = parseInt(cleanHex.substring(0, 2), 16);
      const g = parseInt(cleanHex.substring(2, 4), 16);
      const b = parseInt(cleanHex.substring(4, 6), 16);
      return { r, g, b };
    }
    return null;
  }

  /**
   * Formats bytes to readable unit
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

// Export for browser
window.PDFGenerator = PDFGenerator;
