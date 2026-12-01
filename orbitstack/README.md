

# Orbitstack - Image to PDF Converter

A modern, responsive, client-side web application built for **Orbitstack** to convert JPG, PNG, JPEG, and WEBP images into high-quality PDF files.

![Orbitstack](assets/logo.svg)

---

## 🚀 Key Features

- **100% Client-Side Privacy**: All processing occurs locally in the browser sandbox. Files are never uploaded to any remote server or stored.
- **Multiple Image Formats**: Supports JPG, JPEG, PNG, and WEBP formats up to 50 images per session.
- **Drag-and-Drop Image Reordering**: Powered by SortableJS with touch-friendly handles to arrange pages before conversion.
- **Direct Clipboard Paste**: Press `Ctrl+V` (or `Cmd+V`) anywhere on the page to paste images and screenshots directly into the converter.
- **Comprehensive PDF Customization**:
  - **Page Sizes**: A4, A3, A5, Letter, Legal, and Custom (with custom width/height in mm).
  - **Orientation**: Portrait or Landscape with real-time toggle.
  - **Image Fit**: Fit to Page (aspect ratio preserved), Fill Page (stretch/full bleed), and Original Size.
  - **Page Margins**: No Margin (0 mm), Small (10 mm), Medium (20 mm), Large (30 mm), or Custom mm.
  - **Additional Controls**: Image quality compression (High, Medium, Low), custom PDF filename, automatic page numbering ("Page X of Y"), and custom page background color.
- **Success Screen & Auto-Download**: Instant download with statistics (page count, file size, elapsed time) and preview in a new tab.
- **SaaS UI/UX Design**: Modern design matching Orbitstack brand identity (#6738E8 primary color, Poppins & Inter typography, sleek cards, responsive navigation).
- **SEO Ready**: Semantic HTML5, Schema.org JSON-LD structured data, OpenGraph tags, and informative FAQ section.

---

## 🛠️ Technology Stack

- **HTML5**: Semantic markup with ARIA accessibility.
- **CSS3**: Modern CSS Variables, Flexbox, Grid, custom scrollbars, and keyframe animations.
- **Vanilla JavaScript (ES6+)**: Clean, modular object-oriented architecture (`ImageUploader`, `PDFGenerator`, and `App`).
- **jsPDF (v2.5.1)**: Client-side PDF generation.
- **SortableJS (v1.15.2)**: Drag-and-drop thumbnail reordering.

---

## 📂 Project Structure

```
d:/WEB TOOL ORBITSTACK/
├── index.html              # Main application entry point
├── css/
│   └── style.css           # Full styling, theme variables & responsive rules
├── js/
│   ├── app.js              # Application orchestrator, event listeners & UI logic
│   ├── upload.js           # File upload manager, validation & thumbnail builder
│   └── pdf-generator.js    # jsPDF conversion engine with dimension calculations
├── assets/
│   ├── logo.svg            # Orbitstack brand vector logo
│   └── icons/              # Component vector icons
└── README.md               # Documentation
```

---

## 💻 How to Run Locally

You can open `index.html` directly in any modern web browser (Chrome, Edge, Firefox, Safari) or serve it with any local static HTTP server:

```powershell
# Using Python
python -m http.server 8000

# Using Node http-server or npx serve
npx serve .
```

Then visit `http://localhost:8000` in your web browser.

---

## 🔒 Security & Privacy

This application does not make any network requests to transmit user image data. All object URLs generated with `URL.createObjectURL` are properly managed and revoked to prevent memory leaks.
