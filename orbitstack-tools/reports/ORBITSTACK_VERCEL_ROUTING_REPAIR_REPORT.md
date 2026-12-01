# Orbitstack Tools — Vercel Root Directory & Route Verification Report

**Production Domain:** `https://tools.orbitstack.in/`  
**Repository Workspace:** `d:\WEB TOOL ORBITSTACK\`  
**Required Vercel Root Directory:** `orbitstack-tools`  
**Current HEAD Commit:** `f71548f` (`main`)

---

## 1. Root Cause Diagnosis (Live Production Probe)

Probing the live production deployment at `https://tools.orbitstack.in/` revealed why clean routes currently return Vercel `404`:

| Live Probed URL | Observed HTTP Status | Explanation |
| :--- | :---: | :--- |
| `https://tools.orbitstack.in/` | `404` | Outer repo root `index.html` was removed in `85feba0` |
| `https://tools.orbitstack.in/about` | `404` | `orbitstack-tools/vercel.json` is ignored because Vercel Root Directory is `.` |
| `https://tools.orbitstack.in/tools/image-compressor` | `404` | Clean tool routes not active while Vercel deploys outer repo root |
| `https://tools.orbitstack.in/nonexistent-test-404` | `404` | Generic Vercel `404` served (`HAS_CUSTOM_404: false`) instead of `orbitstack-tools/404.html` |
| `https://tools.orbitstack.in/orbitstack-tools/` | **`200`** | Serves `orbitstack-tools/index.html` (`Orbitstack Tools - Online Image, PDF & Developer Processing Platform`) |
| `https://tools.orbitstack.in/orbitstack-tools/pages/about.html` | **`200`** | Deployed directly under `/orbitstack-tools/` subpath |
| `https://tools.orbitstack.in/orbitstack-tools/tools/image/image-compressor.html` | **`200`** | Deployed directly under `/orbitstack-tools/` subpath |
| `https://tools.orbitstack.in/orbitstack-tools/vercel.json` | **`200`** | Config file sits inside `/orbitstack-tools/` rather than deployed root |
| `https://tools.orbitstack.in/orbitstack-tools/404.html` | **`200`** | Custom 404 page exists on disk and on remote `main` inside `/orbitstack-tools/` |

**Verified Conclusion:**  
The Vercel Project for `tools.orbitstack.in` is currently configured in **Vercel Dashboard** with **Root Directory = `.` (outer repository root)** instead of **`orbitstack-tools`**. Because Vercel only reads `vercel.json`, `index.html`, and `404.html` from the configured project Root Directory (and because `vercel.json` has no `rootDirectory` property—that setting lives strictly in Vercel Project Settings), no file change inside the repository can switch the hosted Root Directory without updating the Vercel project setting (or Vercel CLI/API with credentials, neither of which is present/signed in on this machine).

---

## 2. Physical File & Public Route Mapping Audit (`orbitstack-tools/`)

All `32` HTML files inside `orbitstack-tools/` (`31` public routes + `404.html`) exist on disk, match `orbitstack-tools/vercel.json` (`84` rewrites, `cleanUrls: true`, `trailingSlash: false`, `0` catch-all rewrites, `0` rewrite loops), and pass static reference verification (`checked=479`, `bad=0`):

| Public Route | Physical File in `orbitstack-tools/` | Live Prod (`tools.orbitstack.in`) | Vercel-Root Sim (`orbitstack-tools/`) |
| :--- | :--- | :---: | :---: |
| `/` | `index.html` | `404` (blocked by Root Dir) | `200` |
| `/about` | `pages/about.html` | `404` (blocked by Root Dir) | `200` |
| `/contact` | `pages/contact.html` | `404` (blocked by Root Dir) | `200` |
| `/help` | `pages/help.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/all-tools` | `pages/categories/all-tools.html` | `404` (blocked by Root Dir) | `200` |
| `/privacy-policy` | `pages/legal/privacy-policy.html` | `404` (blocked by Root Dir) | `200` |
| `/terms` | `pages/legal/terms.html` | `404` (blocked by Root Dir) | `200` |
| `/disclaimer` | `pages/legal/disclaimer.html` | `404` (blocked by Root Dir) | `200` |
| `/cookie-policy` | `pages/legal/cookie-policy.html` | `404` (blocked by Root Dir) | `200` |
| `/copyright-policy` | `pages/legal/copyright-policy.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/image-compressor` | `tools/image/image-compressor.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/image-resizer` | `tools/image/image-resizer.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/image-cropper` | `tools/image/image-cropper.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/image-editor` | `tools/image/image-editor.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/image-converter` | `tools/image/image-converter.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/image-to-webp` | `tools/image/image-to-webp.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/jpg-to-png` | `tools/image/jpg-to-png.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/png-to-jpg` | `tools/image/png-to-jpg.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/webp-to-jpg` | `tools/image/webp-to-jpg.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/image-to-pdf` | `tools/pdf/image-to-pdf.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/jpg-to-pdf` | `tools/pdf/jpg-to-pdf.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/pdf-to-jpg` | `tools/pdf/pdf-to-jpg.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/merge-pdf` | `tools/pdf/merge-pdf.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/compress-pdf` | `tools/pdf/compress-pdf.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/split-pdf` | `tools/pdf/split-pdf.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/rotate-pdf` | `tools/pdf/rotate-pdf.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/word-to-pdf` | `tools/pdf/word-to-pdf.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/developer-tools` | `tools/developer/developer-tools.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/json-formatter` | `tools/developer/json-formatter.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/qr-code-generator` | `tools/developer/qr-code-generator.html` | `404` (blocked by Root Dir) | `200` |
| `/tools/word-counter` | `tools/developer/word-counter.html` | `404` (blocked by Root Dir) | `200` |
| Unknown route (`/nonexistent-vercel-check`) | `404.html` | Generic Vercel `404` | Custom `404.html` (`404`) |

---

## 3. Asset Paths, Internal Links & Security Configuration Status

- **Internal Navigation Links:** Navbar (`js/components/navbar.js`), footer (`js/components/footer.js`), search results (`js/components/search.js`), tool cards (`js/core/app.js`, `pages/categories/all-tools.html`), and inner links (`routes.js`) use canonical clean URLs (`/`, `/about`, `/contact`, `/help`, `/privacy-policy`, `/tools/all-tools`, `/tools/<slug>`).
- **Asset & Library References:** Checked via `verify_static_links.js` (`32` HTML files, `479` checked `href`/`src` attributes -> `0` missing files). Regular pages use depth-relative paths (`css/...`, `../css/...`, `../../css/...`) which resolve cleanly across both Vercel Root (`/` -> clamps `..` at `/`) and local previews; `404.html` uses root-relative `/css/...`, `/js/...`, and `/assets/logo/logo.svg` so arbitrary multi-segment broken URLs (`/a/b/c`) load every asset properly once `orbitstack-tools` is the Vercel Root Directory.
- **Vercel Configuration (`orbitstack-tools/vercel.json`):** Contains `cleanUrls: true`, `trailingSlash: false`, `84` explicit non-conflicting rewrites (zero catch-all rules, zero loops), security headers (`X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`, `Referrer-Policy`), and asset cache headers.
- **Local Verification Suites Passed on `orbitstack-tools/`:**
  - `verify_static_links.js`: `htmlFiles=32 | checked=479 | bad=0`
  - `qa_404_suite.js` (Chrome CDP + local Vercel-root simulator): **`15 PASSED, 0 FAILED`**
  - `qa_migration_full_suite.js` (Chrome CDP + local Vercel-root simulator, commit `f71548f`): **`52 PASSED, 0 FAILED`**

---

## 4. Required Manual Fix in Vercel Dashboard (Blocked External Action)

Because Vercel CLI is not installed (`vercel` command not found) and no Vercel account/token credentials are connected locally, the **Root Directory** setting must be updated once in the Vercel web dashboard for the `tools.orbitstack.in` project:

1. Open the Vercel project connected to `DEEPAKCHY920/WEB-TOOL-ORBITSTACK` serving **`tools.orbitstack.in`**.
2. Go to **Settings -> Build and Deployment** (or **General**) -> **Root Directory**.
3. Click **Edit**, enter **`orbitstack-tools`**, and click **Save**.
4. Trigger a **Redeploy** of the latest `main` commit (`f71548f`) — do **not** modify any separate project for `orbitstack.in`.
5. After redeploy completes, re-run the live HTTP verification across `https://tools.orbitstack.in/` and all 31 clean URLs + `/nonexistent-test`.
