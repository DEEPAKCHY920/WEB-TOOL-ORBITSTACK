# Orbitstack - Image Compressor Online

A high-performance, client-side **Image Compressor** web application built for **Orbitstack**. Compress JPG, PNG, JPEG, and WEBP images by up to 80% without losing visual clarity.

![Orbitstack](assets/logo.svg)

---

## ⚡ Key Capabilities

- **100% In-Browser Privacy**: Compression executes client-side via HTML5 Canvas API and `HTMLCanvasElement.toBlob()`. Images are never uploaded to any remote server or stored.
- **Accurate Real-Time Calculation**: Compares original file bytes against output blob bytes directly (e.g. *Original: 4.8 MB → Compressed: 1.1 MB (-77%)*).
- **Flexible Compression Settings**:
  - **Presets**: Low (Best Quality), Medium (Balanced), and High (Smallest Size).
  - **Custom Precision Slider**: 5% to 100% lossy/lossless scale.
  - **Format Conversion**: Keep Original, or convert to JPG, PNG, or modern WEBP.
  - **Resize Dimensions**: Custom Width and Height with aspect ratio preservation.
  - **Target File Size Optimization**: Iterative search to compress under a target KB threshold.
- **Batch Processing**: Compress up to 50 photos simultaneously without UI freezing.
- **Single & Batch Downloads**:
  - Download individual compressed images directly.
  - "Download All Images (ZIP)" generates an in-memory `.zip` archive via JSZip.
- **Clipboard Paste**: Press `Ctrl+V` anywhere on the screen to paste clipboard screenshots directly into the compressor.
- **Modern SaaS Theme**: Consistent with Orbitstack brand identity (#6738E8 primary, Poppins & Inter fonts, custom high-fidelity footer, responsive design).

---

## 📂 Project Structure

```
orbitstack-image-compressor/
├── index.html              # Main application entry point with SEO & schema
├── css/
│   └── style.css           # Full styling, responsive rules & custom footer
├── js/
│   ├── app.js              # UI controller, event bindings & state orchestrator
│   ├── upload.js           # Multi-file upload manager, validation & previews
│   ├── compressor.js       # Canvas compression engine & byte calculations
│   └── download.js         # Single file downloader & JSZip archiver
├── assets/
│   ├── logo.svg            # Orbitstack brand vector logo
│   └── icons/              # Component vector icons
└── README.md               # Documentation
```

---

## 🚀 How to Run Locally

Serve the application with any static web server:

```powershell
# Using Python
cd orbitstack-image-compressor
python -m http.server 8080

# Using Node
npx serve .
```

Visit `http://localhost:8080` (or `http://localhost:8080?demo=1` to auto-load sample test images).
