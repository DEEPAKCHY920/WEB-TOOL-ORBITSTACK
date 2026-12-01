# Orbitstack Tools — Pre-Migration Technical Audit (Phase 1)

**Audit Scope:** `d:\WEB TOOL ORBITSTACK\orbitstack-tools\` (`https://tools.orbitstack.in/`)  
**Audit Date:** 2026-12-01  
**Preserved Outside Scope:** Workspace root legacy prototype, `orbitstack/`, `orbitstack-image-compressor/`, and personal portfolio (`https://orbitstack.in/`).

---

## 1. Original Inventory Summary

- **Total Files Audited in `orbitstack-tools/`:** **66**
  - **HTML Pages:** 31 (`index.html`, 3 company pages, 5 legal pages, 1 category directory, 9 image tools, 8 PDF tools, 4 developer tools)
  - **Stylesheets (CSS):** 6 (`css/global.css`, `css/navbar.css`, `css/footer.css`, `css/homepage.css`, `css/about.css`, `css/tool-pages.css`)
  - **JavaScript Modules:** 24 (6 root scripts in `js/` + 18 tool scripts in `js/tools/`)
  - **Assets:** 1 vector logo (`assets/logo/logo.svg`) + empty `assets/icons/` directory
  - **Config / Meta / Docs:** 4 (`vercel.json`, `sitemap.xml`, `robots.txt`, `README.md`)

---

## 2. Original File Locations & Migration Mapping

### A. Entry Point & Non-Tool Pages (10 HTML Files)
| Original Path | Page Title | Planned Target Path | Clean Route |
| :--- | :--- | :--- | :--- |
| `index.html` | Orbitstack Tools - Online Image, PDF & Developer Processing Platform | `index.html` (Preserved) | `/` |
| `about.html` | About Orbitstack \| Online Image & PDF Tools | `pages/about.html` | `/about` |
| `contact.html` | Contact Us - Orbitstack Tools | `pages/contact.html` | `/contact` |
| `help.html` | Help Center - Troubleshooting & Guides \| Orbitstack Tools | `pages/help.html` | `/help` |
| `tools/all-tools.html` | All Tools Directory | `pages/categories/all-tools.html` | `/tools/all-tools` |
| `privacy-policy.html` | Privacy Policy - Orbitstack Tools | `pages/legal/privacy-policy.html` | `/privacy-policy` |
| `terms.html` | Terms & Conditions - Orbitstack Tools | `pages/legal/terms.html` | `/terms` |
| `disclaimer.html` | Disclaimer - Orbitstack Tools | `pages/legal/disclaimer.html` | `/disclaimer` |
| `cookie-policy.html` | Cookie Policy - Orbitstack Tools | `pages/legal/cookie-policy.html` | `/cookie-policy` |
| `copyright-policy.html` | Copyright Policy - Orbitstack Tools | `pages/legal/copyright-policy.html` | `/copyright-policy` |

### B. Image Tools (9 HTML Files)
| Original Path | Planned Target Path | Clean Route |
| :--- | :--- | :--- |
| `tools/image-compressor.html` | `tools/image/image-compressor.html` | `/tools/image-compressor` |
| `tools/image-resizer.html` | `tools/image/image-resizer.html` | `/tools/image-resizer` |
| `tools/image-cropper.html` | `tools/image/image-cropper.html` | `/tools/image-cropper` |
| `tools/image-editor.html` | `tools/image/image-editor.html` | `/tools/image-editor` |
| `tools/image-converter.html` | `tools/image/image-converter.html` | `/tools/image-converter` |
| `tools/image-to-webp.html` | `tools/image/image-to-webp.html` | `/tools/image-to-webp` |
| `tools/jpg-to-png.html` | `tools/image/jpg-to-png.html` | `/tools/jpg-to-png` |
| `tools/png-to-jpg.html` | `tools/image/png-to-jpg.html` | `/tools/png-to-jpg` |
| `tools/webp-to-jpg.html` | `tools/image/webp-to-jpg.html` | `/tools/webp-to-jpg` |

### C. PDF Tools (8 HTML Files)
| Original Path | Planned Target Path | Clean Route |
| :--- | :--- | :--- |
| `tools/image-to-pdf.html` | `tools/pdf/image-to-pdf.html` | `/tools/image-to-pdf` |
| `tools/jpg-to-pdf.html` | `tools/pdf/jpg-to-pdf.html` | `/tools/jpg-to-pdf` |
| `tools/pdf-to-jpg.html` | `tools/pdf/pdf-to-jpg.html` | `/tools/pdf-to-jpg` |
| `tools/merge-pdf.html` | `tools/pdf/merge-pdf.html` | `/tools/merge-pdf` |
| `tools/compress-pdf.html` | `tools/pdf/compress-pdf.html` | `/tools/compress-pdf` |
| `tools/split-pdf.html` | `tools/pdf/split-pdf.html` | `/tools/split-pdf` |
| `tools/rotate-pdf.html` | `tools/pdf/rotate-pdf.html` | `/tools/rotate-pdf` |
| `tools/word-to-pdf.html` | `tools/pdf/word-to-pdf.html` | `/tools/word-to-pdf` |

### D. Developer & Productivity Tools (4 HTML Files)
| Original Path | Planned Target Path | Clean Route |
| :--- | :--- | :--- |
| `tools/json-formatter.html` | `tools/developer/json-formatter.html` | `/tools/json-formatter` |
| `tools/developer-tools.html` | `tools/developer/developer-tools.html` | `/tools/developer-tools` |
| `tools/qr-code-generator.html` | `tools/developer/qr-code-generator.html` | `/tools/qr-code-generator` |
| `tools/word-counter.html` | `tools/developer/word-counter.html` | `/tools/word-counter` |

### E. CSS Stylesheets (6 Files) & JavaScript Modules (24 Files)
- **CSS:** `css/global.css` → `css/base/global.css`; `css/navbar.css` → `css/components/navbar.css`; `css/footer.css` → `css/components/footer.css`; `css/homepage.css` → `css/pages/homepage.css`; `css/about.css` → `css/pages/about.css`; `css/tool-pages.css` → `css/pages/tool-pages.css`.
- **JS Core & Components:** `js/tools-data.js` → `js/core/tools-data.js`; `js/app.js` → `js/core/app.js`; `js/about.js` → `js/core/about.js`; new `js/core/routes.js`; `js/navigation.js` → refactored into `js/components/navbar.js` (also injects shared header/modal/drawer); `js/footer.js` → `js/components/footer.js`; `js/search.js` → `js/components/search.js`.
- **JS Tools (18 Files):** `js/tools/*.js` remain organized inside `js/tools/`: `image-core.js`, `image-compressor.js`, `image-converter.js`, `image-cropper.js`, `image-editor.js`, `image-resizer.js`, `pdf-core.js`, `image-to-pdf.js`, `merge-pdf.js`, `compress-pdf.js`, `split-pdf.js`, `pdf-to-jpg.js`, `rotate-pdf.js`, `word-to-pdf.js`, `developer-tools.js`, `json-formatter.js`, `qr-generator.js`, `word-counter.js`.

---

## 3. External Library & Font Dependencies Audited

- **Google Fonts:** `Inter` (400–700) & `Poppins` (500–800) via `https://fonts.googleapis.com` & `https://fonts.gstatic.com`.
- **CDNJS Libraries (used across tool pages):**
  - `pdf-lib` (`1.17.1`)
  - `pdf.js` (`3.11.174`)
  - `jszip` (`3.10.1`)
  - `Sortable` (`1.15.2`)
  - `mammoth` (`1.8.0`)
  - `html2canvas` (`1.4.1`)
  - `jspdf` (`2.5.1`)
  - `qrcodejs` (`1.0.0`)

---

## 4. Issues & Root Causes Identified Before Migration

1. **Orphan `</div>` Closing Tags on All 22 Files in `tools/*.html`:** Each file had 4 extra closing `</div>` tags (e.g., `tools/all-tools.html` `div=83/87`, `tools/merge-pdf.html` `div=127/131`), left over from previous manual footer edits.
2. **Duplicated Inline Component Markup & Obsolete Fake Login UI:** 30 non-homepage HTML files duplicated ~250 lines of inline `<header>`, `#globalSearchModal`, `#mobileDrawer`, `#toastContainer`, and obsolete `#loginBtn` / `#loginModal` markup.
3. **Relative Asset & `.html` Anchor Fragility Across Directory Depths:**
   - Company/legal pages used relative `css/global.css`, `assets/logo/logo.svg`, and `about.html` contained 22 hardcoded `.html` links (`tools/image-compressor.html`, `contact.html`, `privacy-policy.html`, `index.html`). Moving pages into `pages/`, `pages/legal/`, or `tools/<category>/` without root-relative paths and clean routes would immediately break CSS, JS, logo assets, and navigation links.
4. **Silent Rendering Risk on About Page (`.about-reveal`):** `css/about.css` set `.about-reveal { opacity: 0; }` unconditionally before JavaScript ran; if `about.js` failed or delayed, About sections stayed invisible.
5. **Hardcoded `.html` Footer Links & Missing Route Config:** `js/footer.js` emitted `.html` URLs and `#how-it-works` / `#faqs` fragments, and `index.html` footer copy lived inside `js/footer.js` with `data-footer-base`.
6. **Duplicate Entries in `sitemap.xml`:** `sitemap.xml` listed both `/image-compressor` and `/tools/image-compressor` as separate `<url>` entries for all Image/PDF tools, while omitting `/tools/image-converter` and clean `/tools/developer-tools`, `/tools/json-formatter`, `/tools/qr-code-generator`, `/tools/word-counter` canonicals.
7. **Legacy Sibling Copies Outside `orbitstack-tools/`:** Root workspace index/css/js, `/orbitstack/`, and `/orbitstack-image-compressor/` are older copies and explicitly preserved untouched outside this migration.
