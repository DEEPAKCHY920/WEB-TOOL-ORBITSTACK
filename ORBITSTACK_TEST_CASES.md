# ORBITSTACK TEST CASES & EXECUTION EVIDENCE

**Execution Run:** `qa_browser_suite.js` (`task-1002`), `verify_ecosystem.js`, `audit_css_classes.js`, `test_merge_pdf.js`, `test_pdf_suite.js`  
**Date:** 2026-12-01  

| Category | Feature | Test | Result | Evidence |
| :--- | :--- | :--- | :---: | :--- |
| **Navigation** | All 18 Routes & Static Links | Load `/`, `/all-tools`, 8 `/tools/<image>`, 8 `/tools/<pdf>` over HTTP + verify 728 navbar links across 26 HTML files | **PASS** | 18/18 Chrome routes exit `0`; `verify_ecosystem.js`: `0 errors`; 0 console/HTTP errors |
| **Navigation** | Homepage Categories | Click `PDF Tools` & `Image Tools` category pills and count rendered cards | **PASS** | `imgCount: 8`, `pdfCount: 8` (`qa_browser_suite.js`) |
| **Navigation** | Dropdown, Modals & Theme | Open/close `Tools` dropdown (`aria-expanded`), Search modal (`editor` filter), Login modal, Dark/Light theme toggle, Breadcrumbs, Back nav | **PASS** | `dropExpanded: "true"`, `searchHits: 1`, `landedHref: "/tools/image-to-pdf.html"`, `backPath: "/"`, `dark -> light` |
| **Navigation** | Mobile Hamburger Drawer | Click `#navToggle` at `360x800` viewport | **PASS** | `mobileDrawer.classList.contains('open') === true` (`task-1002`) |
| **Image Tool 1** | Image Compressor | Upload `JPG + PNG + invalid.txt`, compress at `Q=50%`, check before/after thumbs, download ZIP | **PASS** | Rejected `invalid.txt`, 2 Before/After imgs loaded (`naturalWidth > 0`), valid `PK` ZIP (`59,893 B`) |
| **Image Tool 2** | Image Resizer | Upload `800×600` PNG, click `50%` (`400×300`), apply `1280×720` preset + `WEBP`, verify output bytes & decoded pixels | **PASS** | Downloaded `75,920 B` `RIFF..WEBP`, Chrome decoded `1280×720` px |
| **Image Tool 3** | Image Cropper | Upload `JPG`, select `3:2`, rotate `+90°`, flip H, check live preview & JPEG export | **PASS** | Selection `480 × 320 px (3:2)`, preview active, downloaded `FF D8` JPEG (`34,676 B`) |
| **Image Tool 4** | JPG to PNG | Reject non-JPG PNG file cleanly, convert JPG -> PNG | **PASS** | Alert displayed on PNG, exported `89 50 4E 47` PNG (`653,683 B`) |
| **Image Tool 5** | PNG to JPG | Upload transparent PNG, set background `#FF00AA`, `Q=80`, export JPG | **PASS** | Downloaded valid `FF D8` JPEG (`45,987 B`) |
| **Image Tool 6** | Image to WEBP | Upload `PNG + JPG` batch, convert to WEBP, export ZIP archive | **PASS** | Downloaded valid `PK` ZIP (`86,644 B`) |
| **Image Tool 7** | WEBP to JPG | Upload `WEBP` image, convert on white background to JPG | **PASS** | Downloaded valid `FF D8` JPEG (`79,341 B`) |
| **Image Tool 8** | Image Editor | Adjust Brightness `130%`, Contrast `120%`, Rotate `+90°`, Flip V, Undo, Redo, export PNG | **PASS** | Readout `Output Resolution: 600 × 800 px • Rotation: 90°`, exported `89 50` PNG (`632,201 B`) |
| **PDF Tool 1** | Image to PDF | Upload `JPG + PNG`, generate A4 PDF | **PASS** | Downloaded `%PDF-` file (`157,359 B`) |
| **PDF Tool 2** | JPG to PDF | Reject `PNG` in `jpg-only` mode, convert `JPG` -> PDF | **PASS** | Alert on `sample-alpha.png`, downloaded `%PDF-` (`70,541 B`) |
| **PDF Tool 3** | Merge PDF | Reject corrupt PDF, merge two 2-page PDFs (4 pages total) | **PASS** | `totalPages: "4"`, downloaded `%PDF-` (`90,056 B`) + `test_merge_pdf.js` passed |
| **PDF Tool 4** | Compress PDF | Compress 2-page PDF (`48.23 KB`), check output stats + non-expansion guard | **PASS** | Output `22.8 KB` (`-53%`, `23,352 B` `%PDF-`); Node test verified `0%` notice on non-compressible input |
| **PDF Tool 5** | Split PDF | Split 2-page PDF with `"1, 2"` into separate PDFs + ZIP download | **PASS** | 2 `.merge-file-card` cards rendered cleanly (`split-pdf-results.png`), `PK` ZIP (`65,979 B`) |
| **PDF Tool 6** | PDF to JPG | Render 2-page PDF previews and download ZIP | **PASS** | 2 rendered `<img>` (`naturalWidth > 0`), `PK` ZIP (`29,117 B`), Blob URLs revoked on reset |
| **PDF Tool 7** | Rotate PDF | Render 2 page thumbnails, Rotate All `+90°`, export modified PDF | **PASS** | 2 thumbnails, downloaded rotated `%PDF-` (`46,214 B`) |
| **PDF Tool 8** | Word to PDF | Reject legacy OLE `.doc`, render `.docx` via Mammoth, paginate to PDF | **PASS** | `.doc` error alert shown, DOCX text rendered in `#wordPreviewSheet`, downloaded `%PDF-` (`84,115 B`) |
| **Responsive** | 8 Viewport Matrix | Check `1920x1080`, `1440x900`, `1366x768`, `1024x768`, `768x1024`, `430x932`, `390x844`, `360x800` across 5 key pages | **PASS** | 40/40 checks passed with `0` horizontal overflows (`scrollWidth <= innerWidth`) |
| **Performance** | Chrome Load / FCP | Measure `navigation.loadEventEnd` & `first-contentful-paint` across all 18 routes | **PASS** | Observed `Load: 66–391 ms`, `FCP: 72–312 ms` locally |
| **Performance** | Lighthouse CLI Score | Run CLI Lighthouse Performance / A11y / Best Practices / SEO | **BLOCKED** | `lighthouse` CLI binary is not installed globally (`Get-Command lighthouse` absent) |
| **SEO / A11y** | Metadata, Headings & ARIA | Inspect `<title>`, meta description, canonical, single `<h1>`, `alt`, button labels, `<nav aria-label>` | **PASS** | `seo=true`, `a11y=true` across all 18 Chrome-tested routes |
