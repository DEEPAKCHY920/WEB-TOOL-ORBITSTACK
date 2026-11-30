# Orbitstack Tools – Master Online Utilities Platform

> **"Powerful Online Tools. Simple. Fast. Free."**

- **Live URL**: [https://tools.orbitstack.in](https://tools.orbitstack.in)
- **Parent Brand**: [https://orbitstack.in](https://orbitstack.in)
- **Author Attribution**: A Product of Orbitstack • Crafted with 💜 by Deepak Choudhary

---

## 🌟 Overview

Orbitstack Tools is a centralized, high-performance, and privacy-first online tools platform designed with a modern SaaS aesthetic. Every tool processes files directly inside the user's browser via native Web APIs, guaranteeing 100% privacy, near-instant speed, and zero server storage overhead.

---

## 🛠️ Included Production-Ready Tools

| Category | Tool | Capabilities | Technology |
| :--- | :--- | :--- | :--- |
| **PDF Tools** | **Image to PDF** | Up to 50 JPG/PNG/WEBP images, drag & drop reordering, custom page sizes (A4, Letter, Custom), margins, orientations | jsPDF, SortableJS |
| **PDF Tools** | **PDF to JPG** | High-res page rendering, single and batch ZIP downloads | PDF.js, JSZip |
| **Image Tools** | **Image Compressor** | Multi-file compression, precision quality slider, dimension scaling, format conversion, real-time savings calculations | HTML5 Canvas, JSZip |
| **Productivity** | **QR Code Generator** | Custom foreground/background colors, resolutions, instant PNG download | QRCode.js |
| **Text Tools** | **Word Counter** | Live word & character count, reading time, sentences, paragraphs, and 1-click case conversions (UPPERCASE, lowercase, Title Case, slug) | Vanilla ES6+ |
| **Developer** | **JSON Formatter** | Beautify, minify, syntax validation, indentation controls, instant error detection | Native JSON API |

---

## 🚀 Key Architectural Highlights

1. **Centralized Scalable Catalog (`js/tools-data.js`)**: All tools are defined in a structured configuration module. New tools can be added in seconds without editing homepage markup.
2. **Global Real-Time Search (`js/search.js`)**: Search by name, category, or keywords with instant suggestions and keyboard arrow navigation.
3. **SEO Optimized**: Complete OpenGraph, Twitter Cards, XML sitemap (`sitemap.xml`), `robots.txt`, and Schema.org structured data.
4. **AdSense Ready**: Gracefully integrated reserved container slots ready for Google AdSense monetization without layout shifts.
5. **Vercel & Clean URLs**: `vercel.json` provides clean URL rewrites (e.g. `/image-to-pdf` maps directly to `/tools/image-to-pdf.html`).
6. **Custom Footers**: High-fidelity Orbitstack footer featuring 5 navigation columns, social buttons, product badge, copyright, and link to parent brand [https://orbitstack.in](https://orbitstack.in).

---

## 💻 Local Development

Run any local web server from the project root:

```powershell
cd orbitstack-tools
python -m http.server 3000
```

Then visit `http://localhost:3000` in your web browser.
