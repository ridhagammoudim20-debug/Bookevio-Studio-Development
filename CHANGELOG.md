# Bookevio Studio v1.0 — Development Changelog

> Note: Historical blueprint revision history is preserved untouched in `CHANGELOG_R02.md`.

---

## [1.0.0-d01-blockers-prep] — 2026-12-04

### Added
- `WINDOWS_OFFLINE_VERIFICATION_CHECKLIST_AR.md` — Complete Arabic step-by-step offline verification guide and result reporting template for Windows Google Chrome and Microsoft Edge `file://` testing (`BLK-D01-01`).
- `dist-portable/Bookevio_Studio_v1.0_Portable_Windows.zip` (`138,264 bytes`, SHA-256 `054d0ea478e936801862e3591026d6f5647df0ed8dc51cf707d69f74079bff48`) bundling `index.html`, `BUILD_MANIFEST.json`, and `WINDOWS_OFFLINE_VERIFICATION_CHECKLIST_AR.md` for mobile download and transfer to Windows.

### Changed
- `BLOCKERS.md`, `D00_SOURCE_AUDIT.md`, `DEVELOPMENT_STATE.json`: Recorded project owner rejection of clean-room waiver, verified Google AI Studio excluded `references/` and all 4 binary ZIP archives during import while container extraction tools (`unzip`, `python3`) are present, and listed the exact minimal extracted source set (`77` files, `~2.28 MB`) needed to clear `BLK-D00-01`. Kept `AT-V6-FND-02` strictly `BLOCKED` and `D02` locked.

---

## [1.0.0-d01-audit] — 2026-12-04

### Added
- **Dual Portable Build Pipeline (`V6-FND-02`, `V6-FND-05`):**
  - `vite.portable.config.ts` compiling React 19 + TypeScript into a single production classic IIFE bundle (`inlineDynamicImports: true`, `cssCodeSplit: false`, `jsxRuntime: 'automatic'`).
  - `scripts/build-portable.mjs` assembling self-contained `dist-portable/index.html` + `dist-portable/BUILD_MANIFEST.json` with automated compliance assertions (blocking `<script type="module">`, external stylesheets/scripts, external fonts/CDNs, and cloud/AI SDKs).
  - `package.json` scripts: `npm run build:portable` and `npm test`.
- **Hardened Centralized Storage & Portability (`V6-FND-03`, `V6-FND-04`, `STO-001/002/004/006`):**
  - Upgraded `src/core/storage.ts` to IndexedDB v2 with transactional stores (`workspace_meta`, `projects`, `blobs`, `jobs`), non-destructive v1->v2 migration, explicit `MemoryStorageAdapter` fallback, future `schemaVersion` rejection, FNV-1a content-addressed blob deduplication, checksummed workspace backup/restore, `.bookevio.json` single-book export/import, and `.bookevlib.json` knowledge export/import.
- **Pure Domain JobRunner (`JOB-001`, `JOB-004`, `JOB-007`):**
  - Added `src/core/jobRunner.ts` implementing idempotency deduplication, strict state transition matrix, stale-job invalidation, and `RUNNING -> INTERRUPTED` crash recovery on workspace hydration.
- **Automated Test Suite (`tests/foundation.test.ts` + `vitest.config.ts`):**
  - Added 10 real automated tests covering R02 159-requirement reconciliation, IndexedDB persistence, write-failure rollback, backup/project/library round-trips & tamper/future-schema rejection, blob deduplication, Cat vs Puppy isolation, SVG pure/raster detection & script sanitization, QA Go/No-Go + spine math, JobRunner lifecycle, and `jsdom` Unicode `file://` boot of `dist-portable/index.html` (`10/10 PASS`).
- **D00–D01 Governance & Audit Records:**
  - Created `FUNCTIONAL_INVENTORY.md`, `D00_SOURCE_AUDIT.md`, `D01_FOUNDATION_REPORT.md`, `PORTABLE_BUILD_REPORT.md`, `TEST_RESULTS.json`, `BLOCKERS.md`, and `CHANGELOG.md`.

### Changed
- **Offline Typography Hygiene (`index.html`, `src/index.css`):**
  - Removed all external Google Fonts (`fonts.googleapis.com` / `fonts.gstatic.com`) links and replaced with local-first Arabic/Latin/Monospace font stacks.
- **UI Portability & Traceability Enhancements (`src/App.tsx`, `src/components/ProjectsFactoryView.tsx`, `src/components/KnowledgeHubView.tsx`, `src/components/BlueprintTraceabilityView.tsx`):**
  - Wired workspace JSON backup/restore banner, `.bookevio.json` project import/export, `.bookevlib.json` knowledge import/export, automatic blob dedup registration on SVG upload, `recoverInterruptedJobs` on startup, and live `auditStatus` + R02 `gateBatch`/`group` rendering in the Requirements Explorer.
- **Governance JSON Updates (`DEVELOPMENT_STATE.json`, `REQUIREMENTS_TRACEABILITY.json`, `ACCEPTANCE_TEST_MATRIX.json`):**
  - Preserved all 159 original requirements and test procedures intact; added honest `auditStatus` classifications, real test statuses (`3 PASS`, `29 PARTIAL`, `1 BLOCKED`, `126 NOT_RUN`), blockers (`BLK-D00-01`, `BLK-D01-01`), and explicit `D00 = NO_GO` / `D01 = NO_GO` gate decisions.

### Fixed
- **Portable Bundle Runtime Error (`TypeError: s.jsxDEV is not a function`):**
  - Caught by Vitest `jsdom` execution of `dist-portable/index.html`; fixed by enforcing `NODE_ENV=production` + `--mode production` in `build:portable` and `mode: 'production'` + `react({ jsxRuntime: 'automatic' })` in `vite.portable.config.ts`.
- **R02 Requirements Explorer Filtering (`src/components/BlueprintTraceabilityView.tsx`):**
  - Resolved `undefined` batch/workstream rendering for the 49 R02 extension items (`BFT`, `PLB`, `CMP`, `CLR`, `LIC`, `JOB`, `STO`).

---

## [1.0.0-bootstrap] — 2026-12-04

### Added
- Initial Vite + React 19 + TypeScript + Tailwind CSS v4 workspace implementing the bilingual AR RTL / EN LTR shell, Light/Dark themes, collapsible sidebar, 6-stage navigation shell, Knowledge Hub starter view, Book Setup starter view, Marketing placeholder view, and R02 Traceability viewer while preserving all original R02 blueprint documents untouched.
