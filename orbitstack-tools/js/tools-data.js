/**
 * Orbitstack Tools - Master Centralized Catalog
 * Powers dropdown navigation, homepage search, category filters, and related tools.
 */

const ORBITSTACK_TOOLS = [
  // ==================== PDF TOOLS ====================
  {
    id: 'image-to-pdf',
    name: 'Image to PDF',
    slug: 'image-to-pdf',
    url: 'tools/image-to-pdf.html',
    route: '/tools/image-to-pdf',
    category: 'pdf',
    categoryName: 'PDF Tools',
    iconColor: 'purple',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
    description: 'Convert JPG, PNG, JPEG, WEBP and other images to a high-quality PDF file instantly.',
    featured: true,
    status: 'active',
    seoTitle: 'Image to PDF Converter - 100% Free & Secure | Orbitstack Tools',
    seoDesc: 'Convert JPG, PNG, WEBP images into organized, customizable PDF files client-side.',
    keywords: ['image to pdf', 'jpg to pdf', 'png to pdf', 'convert photo to pdf', 'images to pdf', 'pic to pdf']
  },
  {
    id: 'merge-pdf',
    name: 'Merge PDF',
    slug: 'merge-pdf',
    url: 'tools/merge-pdf.html',
    route: '/tools/merge-pdf',
    category: 'pdf',
    categoryName: 'PDF Tools',
    iconColor: 'indigo',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>`,
    description: 'Combine multiple PDF files into one ordered document in seconds with zero quality loss.',
    featured: true,
    status: 'active',
    seoTitle: 'Merge PDF Online - Combine Multiple PDF Files | Orbitstack Tools',
    seoDesc: 'Combine multiple PDF files into one ordered document in your browser securely.',
    keywords: ['merge pdf', 'combine pdf', 'join pdf', 'pdf binder', 'merge pdfs', 'concatenate pdf']
  },
  {
    id: 'compress-pdf',
    name: 'Compress PDF',
    slug: 'compress-pdf',
    url: 'tools/compress-pdf.html',
    route: '/tools/compress-pdf',
    category: 'pdf',
    categoryName: 'PDF Tools',
    iconColor: 'blue',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
    description: 'Reduce PDF file size while keeping visual elements sharp and readable.',
    featured: true,
    status: 'active',
    seoTitle: 'Compress PDF Online - Reduce PDF File Size | Orbitstack Tools',
    seoDesc: 'Shrink large PDF documents in your browser without uploading to any remote server.',
    keywords: ['compress pdf', 'reduce pdf size', 'shrink pdf', 'pdf compressor', 'small pdf']
  },
  {
    id: 'split-pdf',
    name: 'Split PDF',
    slug: 'split-pdf',
    url: 'tools/split-pdf.html',
    route: '/tools/split-pdf',
    category: 'pdf',
    categoryName: 'PDF Tools',
    iconColor: 'emerald',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>`,
    description: 'Extract specific pages or page ranges from large PDF documents into separate files.',
    featured: true,
    status: 'active',
    seoTitle: 'Split PDF Online - Separate PDF Pages | Orbitstack Tools',
    seoDesc: 'Extract individual pages or ranges from your PDF quickly and securely.',
    keywords: ['split pdf', 'separate pdf', 'extract pdf pages', 'cut pdf', 'divide pdf']
  },
  {
    id: 'pdf-to-jpg',
    name: 'PDF to JPG',
    slug: 'pdf-to-jpg',
    url: 'tools/pdf-to-jpg.html',
    route: '/tools/pdf-to-jpg',
    category: 'pdf',
    categoryName: 'PDF Tools',
    iconColor: 'amber',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
    description: 'Convert every page of your PDF into crisp, high-resolution JPG images.',
    featured: true,
    status: 'active',
    seoTitle: 'PDF to JPG Converter - Extract PDF Pages as Images | Orbitstack Tools',
    seoDesc: 'Turn PDF pages into crisp JPG images online for free. Download individually or as a ZIP.',
    keywords: ['pdf to jpg', 'pdf to image', 'convert pdf to jpeg', 'pdf pages to pictures', 'pdf to png']
  },
  {
    id: 'jpg-to-pdf',
    name: 'JPG to PDF',
    slug: 'jpg-to-pdf',
    url: 'tools/jpg-to-pdf.html',
    route: '/tools/jpg-to-pdf',
    category: 'pdf',
    categoryName: 'PDF Tools',
    iconColor: 'purple',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
    description: 'Turn JPG and JPEG photos into a clean, professional PDF file.',
    featured: true,
    status: 'active',
    seoTitle: 'JPG to PDF Converter Online Free | Orbitstack Tools',
    seoDesc: 'Convert JPG and JPEG images to PDF format in seconds with custom page size and orientation.',
    keywords: ['jpg to pdf', 'jpeg to pdf', 'convert photo to pdf']
  },
  {
    id: 'rotate-pdf',
    name: 'Rotate PDF',
    slug: 'rotate-pdf',
    url: 'tools/rotate-pdf.html',
    route: '/tools/rotate-pdf',
    category: 'pdf',
    categoryName: 'PDF Tools',
    iconColor: 'rose',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
    description: 'Rotate upside-down or sideways PDF pages by 90, 180, or 270 degrees permanently.',
    featured: true,
    status: 'active',
    seoTitle: 'Rotate PDF Online - Turn PDF Pages 90, 180 Degrees | Orbitstack Tools',
    seoDesc: 'Fix orientation of PDF pages permanently in your browser with live previews.',
    keywords: ['rotate pdf', 'turn pdf', 'orient pdf', 'rotate pages']
  },
  {
    id: 'word-to-pdf',
    name: 'Word to PDF',
    slug: 'word-to-pdf',
    url: 'tools/word-to-pdf.html',
    route: '/tools/word-to-pdf',
    category: 'pdf',
    categoryName: 'PDF Tools',
    iconColor: 'blue',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/></svg>`,
    description: 'Convert DOCX Word documents into standardized, printable PDF files locally.',
    featured: true,
    status: 'active',
    seoTitle: 'Word to PDF Converter Online Free | Orbitstack Tools',
    seoDesc: 'Convert DOCX Word documents into PDF files securely in your browser.',
    keywords: ['word to pdf', 'docx to pdf', 'doc to pdf']
  },

  // ==================== IMAGE TOOLS ====================
  {
    id: 'image-compressor',
    name: 'Image Compressor',
    slug: 'image-compressor',
    url: 'tools/image-compressor.html',
    route: '/image-compressor',
    category: 'image',
    categoryName: 'Image Tools',
    iconColor: 'purple',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
    description: 'Compress JPG, PNG, and WEBP images by up to 80% without losing visual quality.',
    featured: true,
    status: 'active',
    seoTitle: 'Image Compressor - Reduce Image File Size Online | Orbitstack Tools',
    seoDesc: 'Compress images in your browser with real-time savings calculation and batch ZIP downloads.',
    keywords: ['image compressor', 'compress jpg', 'compress png', 'compress webp', 'reduce image size', 'shrink photo']
  },
  {
    id: 'image-resizer',
    name: 'Image Resizer',
    slug: 'image-resizer',
    url: 'tools/image-resizer.html',
    route: '/image-resizer',
    category: 'image',
    categoryName: 'Image Tools',
    iconColor: 'amber',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
    description: 'Resize image dimensions by width and height in pixels while maintaining aspect ratio.',
    featured: true,
    status: 'active',
    seoTitle: 'Image Resizer - Change Image Dimensions Online | Orbitstack Tools',
    seoDesc: 'Resize photos to exact pixel width and height without quality degradation.',
    keywords: ['image resizer', 'resize photo', 'change image size', 'scale image', 'pixel resizer']
  },
  {
    id: 'image-cropper',
    name: 'Image Cropper',
    slug: 'image-cropper',
    url: 'tools/image-cropper.html',
    route: '/image-cropper',
    category: 'image',
    categoryName: 'Image Tools',
    iconColor: 'emerald',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg>`,
    description: 'Crop images interactively with aspect ratio presets (1:1, 16:9, 4:3) and freeform crop.',
    featured: true,
    status: 'active',
    seoTitle: 'Image Cropper - Crop Photos Online Free | Orbitstack Tools',
    seoDesc: 'Crop, rotate, and trim images online with instant client-side canvas download.',
    keywords: ['image cropper', 'crop photo', 'crop picture', 'trim image', 'aspect ratio crop']
  },
  {
    id: 'jpg-to-png',
    name: 'JPG to PNG',
    slug: 'jpg-to-png',
    url: 'tools/jpg-to-png.html',
    route: '/jpg-to-png',
    category: 'image',
    categoryName: 'Image Tools',
    iconColor: 'rose',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
    description: 'Convert JPEG images to lossless PNG format with instant client-side preview and export.',
    featured: true,
    status: 'active',
    seoTitle: 'JPG to PNG Converter - Convert Photos to PNG | Orbitstack Tools',
    seoDesc: 'Convert JPG images to lossless PNG format effortlessly inside your browser.',
    keywords: ['jpg to png', 'jpeg to png', 'convert jpg to png', 'image converter']
  },
  {
    id: 'png-to-jpg',
    name: 'PNG to JPG',
    slug: 'png-to-jpg',
    url: 'tools/png-to-jpg.html',
    route: '/png-to-jpg',
    category: 'image',
    categoryName: 'Image Tools',
    iconColor: 'blue',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
    description: 'Convert PNG images to lightweight JPG format with background color selection and quality control.',
    featured: true,
    status: 'active',
    seoTitle: 'PNG to JPG Converter - Convert PNG to JPEG Online | Orbitstack Tools',
    seoDesc: 'Convert PNG graphics to standard lightweight JPG images instantly.',
    keywords: ['png to jpg', 'png to jpeg', 'convert png']
  },
  {
    id: 'image-to-webp',
    name: 'Image to WEBP',
    slug: 'image-to-webp',
    url: 'tools/image-to-webp.html',
    route: '/image-to-webp',
    category: 'image',
    categoryName: 'Image Tools',
    iconColor: 'purple',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
    description: 'Convert JPG, PNG, and other images to modern Google WEBP with quality control and size savings.',
    featured: true,
    status: 'active',
    seoTitle: 'Image to WEBP Converter Online | Orbitstack Tools',
    seoDesc: 'Convert images to modern lightweight WebP format for fast web page loading.',
    keywords: ['image to webp', 'jpg to webp', 'png to webp']
  },
  {
    id: 'webp-to-jpg',
    name: 'WEBP to JPG',
    slug: 'webp-to-jpg',
    url: 'tools/webp-to-jpg.html',
    route: '/webp-to-jpg',
    category: 'image',
    categoryName: 'Image Tools',
    iconColor: 'indigo',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
    description: 'Convert WebP images to universally compatible JPG format with background fill and quality settings.',
    featured: true,
    status: 'active',
    seoTitle: 'WEBP to JPG Converter Online | Orbitstack Tools',
    seoDesc: 'Convert WEBP files into standard JPG pictures with one click.',
    keywords: ['webp to jpg', 'convert webp to jpeg']
  },
  {
    id: 'image-editor',
    name: 'Image Editor',
    slug: 'image-editor',
    url: 'tools/image-editor.html',
    route: '/image-editor',
    category: 'image',
    categoryName: 'Image Tools',
    iconColor: 'emerald',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
    description: 'Adjust brightness, contrast, saturation, blur, rotate, flip, crop with Undo/Redo, and export JPG/PNG/WEBP.',
    featured: true,
    status: 'active',
    seoTitle: 'Online Image Editor - Quick Photo Adjustments | Orbitstack Tools',
    seoDesc: 'Edit photos with brightness, contrast, saturation, blur, crop, flip, rotate, and multi-format export.',
    keywords: ['image editor', 'photo editor', 'edit picture']
  },

  // ==================== UPCOMING TOOLS PLACEHOLDER ====================
  // Developer tools removed from active catalog (Coming Soon tab on directory/homepage)

  // ==================== TEXT & PRODUCTIVITY ====================
  {
    id: 'qr-code-generator',
    name: 'QR Code Generator',
    slug: 'qr-code-generator',
    url: 'tools/qr-code-generator.html',
    route: '/qr-code-generator',
    category: 'productivity',
    categoryName: 'Productivity Tools',
    iconColor: 'emerald',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><circle cx="17.5" cy="17.5" r="1.5"/></svg>`,
    description: 'Generate customizable high-resolution QR codes for websites, WiFi, and text.',
    featured: true,
    status: 'active',
    seoTitle: 'QR Code Generator - Create Free Custom QR Codes | Orbitstack Tools',
    seoDesc: 'Generate high-res QR codes for URLs, contact info, and WiFi with custom colors and instant download.',
    keywords: ['qr code generator', 'create qr code', 'make qr code', 'free qr code', 'qr code maker']
  },
  {
    id: 'word-counter',
    name: 'Word Counter',
    slug: 'word-counter',
    url: 'tools/word-counter.html',
    route: '/word-counter',
    category: 'text',
    categoryName: 'Text Tools',
    iconColor: 'blue',
    iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="17" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="17" y1="18" x2="3" y2="18"/></svg>`,
    description: 'Count words, characters, sentences, paragraphs, and estimate reading time in real time.',
    featured: true,
    status: 'active',
    seoTitle: 'Word Counter - Real-Time Character & Word Count | Orbitstack Tools',
    seoDesc: 'Free online word counter, character counter, reading time estimator and text analysis tool.',
    keywords: ['word counter', 'character counter', 'count words', 'reading time', 'text statistics']
  }
];

// Registry API for consuming everywhere
window.OrbitstackCatalog = {
  getAll: () => ORBITSTACK_TOOLS,
  getFeatured: () => ORBITSTACK_TOOLS.filter(t => t.featured),
  getByCategory: (category) => ORBITSTACK_TOOLS.filter(t => t.category === category),
  getById: (id) => ORBITSTACK_TOOLS.find(t => t.id === id || t.slug === id),
  search: (query) => {
    if (!query) return ORBITSTACK_TOOLS;
    const q = query.toLowerCase().trim();
    return ORBITSTACK_TOOLS.filter(t => 
      t.name.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.categoryName.toLowerCase().includes(q) ||
      t.keywords.some(k => k.toLowerCase().includes(q))
    );
  }
};
window.OrbitstackToolsRegistry = window.OrbitstackCatalog;

