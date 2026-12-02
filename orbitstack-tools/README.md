# Orbitstack Tools – Master Online Utilities Platform

> **"Powerful Online Tools. Simple. Fast. Free."**

- **Live URL**: [https://tools.orbitstack.in](https://tools.orbitstack.in)
- **Parent Brand**: [https://orbitstack.in](https://orbitstack.in)
- **Author Attribution**: A Product of Orbitstack • Crafted with 💜 by Deepak Choudhary

---

## 🌟 Overview

Orbitstack Tools is a centralized, privacy-first online tools platform designed with a modern SaaS aesthetic. Every tool processes files directly inside the user's browser via native Web APIs, guaranteeing client-side privacy, fast speed, and zero server storage overhead.

---

## 📁 Project Architecture (3 Core Source Folders)

```text
orbitstack-tools/
├── html/
│   ├── index.html
│   ├── 404.html
│   ├── pages/
│   │   ├── about.html
│   │   ├── contact.html
│   │   ├── help.html
│   │   ├── all-tools.html
│   │   └── legal/
│   │       ├── privacy-policy.html
│   │       ├── terms.html
│   │       ├── disclaimer.html
│   │       ├── cookie-policy.html
│   │       └── copyright-policy.html
│   └── tools/
│       ├── image/
│       ├── pdf/
│       └── developer/
├── css/
│   ├── global.css
│   ├── navbar.css
│   ├── footer.css
│   ├── homepage.css
│   ├── tool-pages.css
│   ├── about.css
│   └── 404.css
├── js/
│   ├── app.js
│   ├── routes.js
│   ├── tools-data.js
│   ├── about.js
│   ├── navbar.js
│   ├── footer.js
│   ├── search.js
│   └── tools/
│       ├── image/
│       ├── pdf/
│       └── developer/
├── assets/
│   └── logo/
├── config/
│   └── routes.json
├── reports/
├── robots.txt
├── sitemap.xml
├── vercel.json
└── README.md
```

---

## 🛠️ Included Production-Ready Tools (21 Tools)

| Category | Tools | Technology |
| :--- | :--- | :--- |
| **Image Tools (9)** | Image Compressor, Image Resizer, Image Cropper, Image Editor, Image Converter, Image to WEBP, JPG to PNG, PNG to JPG, WEBP to JPG | HTML5 Canvas, JSZip |
| **PDF Tools (8)** | Image to PDF, JPG to PDF, PDF to JPG, Merge PDF, Compress PDF, Split PDF, Rotate PDF, Word to PDF | pdf-lib, PDF.js, jsPDF, SortableJS, Mammoth, html2canvas |
| **Developer & Productivity (4)** | Developer Tools Suite, JSON Formatter, QR Code Generator, Word Counter | Vanilla ES6+, QRCode.js |

---

## 🚀 Key Architectural Highlights

1. **Centralized Route & Theme Registry (`js/routes.js`, `config/routes.json`)**: Single source of truth for clean public URLs, dark/light theme initialization, and local/production path resolution.
2. **Shared Navbar & Footer Components (`js/navbar.js`, `js/footer.js`, `js/search.js`)**: Renders consistent navigation, mobile drawer, global search (`Ctrl+K`), and 5-column responsive footer across all 32 HTML pages.
3. **Vercel Clean-URL Routing (`vercel.json`)**: Maps clean public URLs (`/`, `/about`, `/tools/all-tools`, `/tools/<slug>`, `/privacy-policy`, etc.) to `html/` destinations while preserving 301 legacy redirects and a true HTTP `404` status with `html/404.html`.
4. **SEO & Accessibility**: Complete OpenGraph, Twitter Cards, XML sitemap (`sitemap.xml`), `robots.txt`, and Schema.org structured data.

---

## 💻 Local Development

Serve `orbitstack-tools/` using a local HTTP server (or Vercel CLI `vercel dev` to simulate `vercel.json` routes):

```powershell
cd orbitstack-tools
npx vercel dev
```
