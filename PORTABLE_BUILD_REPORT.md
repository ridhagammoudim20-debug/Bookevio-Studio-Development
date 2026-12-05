# Bookevio Studio v1.0 — Dual Build Targets & Portable Build Report

- **Generated:** 2026-12-04T23:38:03.954Z
- **Portable Output:** `dist-portable/index.html`
- **Portable Byte Size:** `529,199 bytes` (`~516.8 KB`)
- **Portable SHA-256:** `f8f6a966351e67e7caad9975c0c6740ed5988827906a551458a4f148f53b0c8e`
- **Headless `file://` Status:** **`PASS` (`jsdom` Unicode `file://` boot & AR->EN toggle verified)**
- **Native Desktop Chrome/Edge `file://` Status:** **`BLOCKED` (`BLK-D01-01` — no desktop browser binary in container)**

---

## 1. Dual Build Architecture (Task 3)

React 19 + TypeScript source maintainability (`src/`) is preserved intact with two completely independent build targets:

| Target | Commands | Configuration | Output | Purpose |
|---|---|---|---|---|
| **Development / Web** | `npm run dev` / `npm run build` | `vite.config.ts` | Dev server (`0.0.0.0:3000`) & `dist/` (`index.html`, CSS, JS) | Google AI Studio live preview & standard web deployment |
| **Local Portable (`file://`)** | `npm run build:portable` | `vite.portable.config.ts` + `scripts/build-portable.mjs` | Self-contained `dist-portable/index.html` + `dist-portable/BUILD_MANIFEST.json` | Offline single-file end-user execution via double-click (`file://`) |

---

## 2. How `file://` Compatibility Restrictions Were Solved

Setting `base: "./"` alone fails under `file://` because modern browsers enforce CORS restrictions on `<script type="module">` and dynamic `import()` over `file://`, and block `fetch()` of local sibling assets.

To eliminate every `file://` failure mode:
1. **Classic IIFE Bundle (`vite.portable.config.ts`):** Compiles `src/main.tsx` using Vite library mode with `formats: ['iife']`, `inlineDynamicImports: true`, `cssCodeSplit: false`, `mode: 'production'`, and `react({ jsxRuntime: 'automatic' })` under `NODE_ENV=production` so zero ES modules, zero dynamic imports, and zero `jsxDEV` development references exist.
2. **Single-File HTML Inliner (`scripts/build-portable.mjs`):** Reads the compiled CSS and classic IIFE JavaScript from `.portable-tmp/`, escapes inline `</script>` / `</style>` sequences safely, embeds both inline into a single `dist-portable/index.html`, computes SHA-256, writes `dist-portable/BUILD_MANIFEST.json`, and deletes `.portable-tmp/`.
3. **Zero External Resources:** Removed Google Fonts (`fonts.googleapis.com` / `fonts.gstatic.com`) from `index.html` and `src/index.css`; replaced with local-first Arabic/Latin/Monospace font stacks. Icons are tree-shaken inline SVG components (`lucide-react`).

---

## 3. Mandatory Portable Constraint Verification

Automated static assertions run on every `npm run build:portable` AND again inside `tests/foundation.test.ts`:

| Constraint | Verification Method | Result |
|---|---|---|
| Single self-contained `dist-portable/index.html` | File existence + manifest check | **PASS** (`529,199 bytes`) |
| No local server / Node.js / npm required by end user | All CSS & JS inlined; zero external asset refs | **PASS** |
| No `<script type="module">` or `import()` | Regex scan of `dist-portable/index.html` | **PASS** |
| No external `<link rel="stylesheet">` or `<script src="http...">` | Regex scan of `dist-portable/index.html` | **PASS** |
| No external CDNs or Google Fonts | Regex scan blocking `fonts.googleapis.com`, `fonts.gstatic.com`, `cdn.`, `unpkg.com`, `jsdelivr.net` | **PASS** |
| No Gemini API / Firebase / Google Cloud runtime deps | Scan of `package.json` & portable HTML (`@google/genai`, `firebase`, `googleapis`) | **PASS** |
| No runtime `fetch()` for local resources | Static scan of `src/` + inlined script | **PASS** |
| No mandatory authentication | Anonymous local offline startup | **PASS** |
| No browser security bypass flags (`--allow-file-access-from-files`) | Not needed (classic inline script + inlined CSS) | **PASS** |
| Boots cleanly under Unicode/spaces `file://` URL in `jsdom` | `tests/foundation.test.ts` Test 10 (`file:///مسار عربي مع مسافات/Bookevio Studio/index.html`) | **PASS** (`576 ms`; renders AR `dir="rtl"`, switches to EN `dir="ltr"`) |
| Real desktop Chrome & Edge offline `file://` E2E | Manual / Playwright desktop execution | **`BLOCKED` (`BLK-D01-01`)** |

---

## 4. Defect Caught & Fixed During Portable Verification

During automated `jsdom` execution of the initial portable build, Vitest caught a real runtime defect:
- **Error:** `TypeError: s.jsxDEV is not a function` when executing the IIFE bundle inside `jsdom`.
- **Root Cause:** `@vitejs/plugin-react` emitted development `jsxDEV` calls because `NODE_ENV` in the build container was unset while `define: { 'process.env.NODE_ENV': '"production"' }` stripped the dev runtime export.
- **Fix Applied:** Enforced `NODE_ENV=production` and `--mode production` in `package.json` (`build:portable`) plus explicit `mode: 'production'` and `react({ jsxRuntime: 'automatic' })` in `vite.portable.config.ts`.
- **Re-Verification:** Rebuilt `dist-portable/index.html` and re-ran `npm test` — `jsdom` booted the full React app cleanly under a Unicode `file://` URL and passed interactive RTL/LTR switching (`10/10 PASS`).

---

## 5. Required Desktop Offline Checklist (To Clear `BLK-D01-01`)

Before promoting D01 from `NO_GO` to `GO`:
1. Copy `dist-portable/index.html` to a local folder containing Arabic characters and spaces (e.g., `C:\مشاريع بوكيفيو\Bookevio Studio Test\index.html`).
2. Disconnect internet completely (Airplane Mode / Network Off).
3. Open `index.html` directly via double-click (`file://`) in **Google Chrome** and **Microsoft Edge**.
4. Confirm DevTools Console = 0 errors and DevTools Network = 0 HTTP requests.
5. Create a project, upload an SVG, switch AR/EN and Light/Dark, close and reopen the browser, verify persistence (or explicit fallback banner), and test `.bookevio.json` export/import round-trip.
