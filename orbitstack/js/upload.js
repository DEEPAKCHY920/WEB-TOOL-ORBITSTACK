/**
 * Orbitstack Image to PDF - Upload Module
 * Handles file drag & drop, validation, thumbnail generation, reordering, and state management.
 */

class ImageUploader {
  constructor(options = {}) {
    this.maxFiles = options.maxFiles || 50;
    this.maxFileSizeMB = options.maxFileSizeMB || 40; // 40MB per image
    this.allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    this.files = []; // Array of { id, file, name, size, type, dataUrl, width, height, aspectRatio }
    this.onFilesChanged = options.onFilesChanged || (() => {});
    this.onError = options.onError || ((msg) => console.error(msg));
    this.sortableInstance = null;
  }

  /**
   * Add files from FileList or Array of File objects
   */
  async addFiles(incomingFiles) {
    if (!incomingFiles || incomingFiles.length === 0) return;

    const currentCount = this.files.length;
    const remainingSlots = this.maxFiles - currentCount;

    if (remainingSlots <= 0) {
      this.onError(`Maximum limit of ${this.maxFiles} images reached.`);
      return;
    }

    const filesToProcess = Array.from(incomingFiles).slice(0, remainingSlots);
    if (incomingFiles.length > remainingSlots) {
      this.onError(`Only ${remainingSlots} more image(s) could be added (max ${this.maxFiles}).`);
    }

    const validFiles = [];
    for (const file of filesToProcess) {
      // Validate MIME type
      const isAllowedType = this.allowedTypes.includes(file.type.toLowerCase()) || 
        /\.(jpe?g|png|webp)$/i.test(file.name);

      if (!isAllowedType) {
        this.onError(`"${file.name}" is not a supported format (JPG, PNG, WEBP only).`);
        continue;
      }

      // Validate size
      if (file.size > this.maxFileSizeMB * 1024 * 1024) {
        this.onError(`"${file.name}" exceeds the ${this.maxFileSizeMB}MB file size limit.`);
        continue;
      }

      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    // Process valid files into preview items
    const processedItems = await Promise.all(
      validFiles.map(file => this.processFile(file))
    );

    this.files.push(...processedItems);
    this.notifyChange();
  }

  /**
   * Reads image file to extract base64 data URL and natural dimensions
   */
  processFile(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      const id = 'img_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);

      reader.onload = (e) => {
        const dataUrl = e.target.result;
        const img = new Image();

        img.onload = () => {
          resolve({
            id,
            file,
            name: file.name,
            size: file.size,
            type: file.type || 'image/jpeg',
            dataUrl,
            width: img.naturalWidth || 800,
            height: img.naturalHeight || 600,
            aspectRatio: (img.naturalWidth || 800) / (img.naturalHeight || 600)
          });
        };

        img.onerror = () => {
          // Fallback if dimensions fail
          resolve({
            id,
            file,
            name: file.name,
            size: file.size,
            type: file.type || 'image/jpeg',
            dataUrl,
            width: 800,
            height: 600,
            aspectRatio: 1.33
          });
        };

        img.src = dataUrl;
      };

      reader.onerror = () => {
        this.onError(`Failed to read file: ${file.name}`);
        resolve(null);
      };

      reader.readAsDataURL(file);
    });
  }

  /**
   * Remove a single file by ID
   */
  removeFile(id) {
    const index = this.files.findIndex(f => f.id === id);
    if (index !== -1) {
      this.files.splice(index, 1);
      this.notifyChange();
    }
  }

  /**
   * Clear all uploaded files
   */
  clearAll() {
    this.files = [];
    this.notifyChange();
  }

  /**
   * Reorder files according to new ID order (from drag & drop)
   */
  reorder(newIdOrder) {
    const orderMap = new Map();
    newIdOrder.forEach((id, index) => orderMap.set(id, index));

    this.files.sort((a, b) => {
      const orderA = orderMap.has(a.id) ? orderMap.get(a.id) : 9999;
      const orderB = orderMap.has(b.id) ? orderMap.get(b.id) : 9999;
      return orderA - orderB;
    });

    this.notifyChange(false); // don't re-render entire grid during active drag
  }

  /**
   * Move item up or down programmatically
   */
  moveItem(index, direction) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= this.files.length) return;
    
    const [moved] = this.files.splice(index, 1);
    this.files.splice(targetIndex, 0, moved);
    this.notifyChange();
  }

  /**
   * Returns list of currently uploaded files
   */
  getFiles() {
    return this.files;
  }

  /**
   * Returns total count
   */
  getCount() {
    return this.files.length;
  }

  /**
   * Returns total file size in bytes
   */
  getTotalSize() {
    return this.files.reduce((acc, f) => acc + (f.size || 0), 0);
  }

  /**
   * Format bytes to human readable string (KB, MB)
   */
  getFormattedTotalSize() {
    const bytes = this.getTotalSize();
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  notifyChange(triggerFullRerender = true) {
    this.onFilesChanged({
      files: this.files,
      count: this.getCount(),
      totalSize: this.getTotalSize(),
      formattedTotalSize: this.getFormattedTotalSize(),
      triggerFullRerender
    });
  }
}

// Export for browser
window.ImageUploader = ImageUploader;
