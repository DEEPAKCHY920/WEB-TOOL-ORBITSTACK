/**
 * Orbitstack Image Compressor - Upload Manager
 * Handles drag & drop, file validation, thumbnail generation, and state management.
 */

class CompressorUploader {
  constructor(options = {}) {
    this.maxFiles = options.maxFiles || 50;
    this.maxFileSizeMB = options.maxFileSizeMB || 50; // 50MB per file
    this.allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    this.files = []; // { id, file, name, size, type, dataUrl, width, height, aspectRatio, status, compressedResult }
    this.onFilesChanged = options.onFilesChanged || (() => {});
    this.onError = options.onError || ((msg) => console.error(msg));
  }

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
      const isAllowedType = this.allowedTypes.includes(file.type.toLowerCase()) ||
        /\.(jpe?g|png|webp)$/i.test(file.name);

      if (!isAllowedType) {
        this.onError(`"${file.name}" is not supported (JPG, PNG, WEBP only).`);
        continue;
      }

      if (file.size > this.maxFileSizeMB * 1024 * 1024) {
        this.onError(`"${file.name}" exceeds the ${this.maxFileSizeMB}MB limit.`);
        continue;
      }

      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    const processed = await Promise.all(
      validFiles.map(file => this.processFile(file))
    );

    this.files.push(...processed);
    this.notifyChange();
  }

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
            aspectRatio: (img.naturalWidth || 800) / (img.naturalHeight || 600),
            status: 'pending',
            compressedResult: null
          });
        };

        img.onerror = () => {
          resolve({
            id,
            file,
            name: file.name,
            size: file.size,
            type: file.type || 'image/jpeg',
            dataUrl,
            width: 800,
            height: 600,
            aspectRatio: 1.33,
            status: 'pending',
            compressedResult: null
          });
        };

        img.src = dataUrl;
      };

      reader.onerror = () => {
        this.onError(`Failed to read "${file.name}"`);
        resolve(null);
      };

      reader.readAsDataURL(file);
    });
  }

  removeFile(id) {
    const idx = this.files.findIndex(f => f.id === id);
    if (idx !== -1) {
      if (this.files[idx].compressedResult && this.files[idx].compressedResult.url) {
        URL.revokeObjectURL(this.files[idx].compressedResult.url);
      }
      this.files.splice(idx, 1);
      this.notifyChange();
    }
  }

  clearAll() {
    this.files.forEach(f => {
      if (f.compressedResult && f.compressedResult.url) {
        URL.revokeObjectURL(f.compressedResult.url);
      }
    });
    this.files = [];
    this.notifyChange();
  }

  reorder(newIdOrder) {
    const orderMap = new Map();
    newIdOrder.forEach((id, index) => orderMap.set(id, index));

    this.files.sort((a, b) => {
      const orderA = orderMap.has(a.id) ? orderMap.get(a.id) : 9999;
      const orderB = orderMap.has(b.id) ? orderMap.get(b.id) : 9999;
      return orderA - orderB;
    });

    this.notifyChange(false);
  }

  getFiles() {
    return this.files;
  }

  getCount() {
    return this.files.length;
  }

  getTotalOriginalSize() {
    return this.files.reduce((acc, f) => acc + (f.size || 0), 0);
  }

  getTotalCompressedSize() {
    return this.files.reduce((acc, f) => {
      if (f.compressedResult && f.compressedResult.size) {
        return acc + f.compressedResult.size;
      }
      return acc + (f.size || 0);
    }, 0);
  }

  getFormattedSize(bytes) {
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
      totalSize: this.getTotalOriginalSize(),
      formattedTotalSize: this.getFormattedSize(this.getTotalOriginalSize()),
      triggerFullRerender
    });
  }
}

window.CompressorUploader = CompressorUploader;
