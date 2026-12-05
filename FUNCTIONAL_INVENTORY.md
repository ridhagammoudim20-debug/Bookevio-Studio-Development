# Bookevio Studio v1.0 — Functional Inventory of Historical Reference Archives

> **AUDIT STATUS: METADATA-ONLY (`BLK-D00-01`)**  
> The four reference ZIP archives (`Amazon_KDP_Studio_v5.4.1_RC-next.8_Marked_Contours(1).zip`, `KDP_Codex_Full_Repair_Package_R03(1).zip`, `KDP_Studio_v6_Alpha01.zip`, and `KDP_Market_Intelligence_v5.5_Plan.zip`) and any `references/` directory are **not present in this workspace**.  
> This inventory was compiled exclusively from the authoritative `SOURCE_INVENTORY.json` manifest (563 archived file entries) and `MASTER_DEVELOPMENT_BLUEPRINT_AR.md`. Every entry is explicitly flagged `SOURCE_ARCHIVE_MISSING_BLOCKED` until the read-only ZIP archives are supplied and extracted for source-level verification.

---

## 1. Archive Manifest Summary (`SOURCE_INVENTORY.json`)

| Key | Archive Filename | Recorded SHA-256 | File Entries | Workspace Presence | Source Audit State |
|---|---|---|---:|---|---|
| `legacy` | `Amazon_KDP_Studio_v5.4.1_RC-next.8_Marked_Contours(1).zip` | `a815830dab25651b6cc9b4e9d93ce6a42c8ea9110bd12a59bf5e043112f931c8` | 479 | **MISSING** | `SOURCE_ARCHIVE_MISSING_BLOCKED` |
| `r03` | `KDP_Codex_Full_Repair_Package_R03(1).zip` | `8cc3625d32b919a86614848540fd58736bc2772cc3be2421a1ce00b0f604a2c5` | 28 | **MISSING** | `SOURCE_ARCHIVE_MISSING_BLOCKED` |
| `alpha` | `KDP_Studio_v6_Alpha01.zip` | `c806aec792546140e1a348718f4b2d732f5e758ea2a54f85b5ee5ceca2d1321b` | 48 | **MISSING** | `SOURCE_ARCHIVE_MISSING_BLOCKED` |
| `market` | `KDP_Market_Intelligence_v5.5_Plan.zip` | `be152445af3f15fd3d34a6b92d7a066ecf5a983849e5b178be5968a3bd89fd9e` | 8 | **MISSING** | `SOURCE_ARCHIVE_MISSING_BLOCKED` |

---

## 2. Legacy Studio v5.4.1 (`Amazon_KDP_Studio_v5.3/`, 479 Entries)

### 2.1 Core & Storage Modules (`js/core/`, 5 files + `js/app.js`)
| Archived Path | Functional Domain | Tentative Disposition (Pending Source Inspection) | Target Batch | Audit Flag |
|---|---|---|---|---|
| `js/app.js` | Monolithic shell, navigation & stage orchestration | **RETIRE / REBUILD** (replaced by clean React/TS 6-stage shell) | D01 | `SOURCE_ARCHIVE_MISSING_BLOCKED` |
| `js/core/storage-manager.js` | Browser storage persistence | **REBUILD** (replaced by `src/core/storage.ts` IndexedDB v2 + fallback) | D01 | `SOURCE_ARCHIVE_MISSING_BLOCKED` |
| `js/core/backup-manager.js` | Backup & restore serialization | **ADAPT / REBUILD** (foundation implemented in `src/core/storage.ts`; ZIP container in D02/D08) | D01–D08 | `SOURCE_ARCHIVE_MISSING_BLOCKED` |
| `js/core/migration-manager.js` | Schema versioning & migration | **ADAPT** (inspect v5 schema keys before D02 legacy import support) | D02 | `SOURCE_ARCHIVE_MISSING_BLOCKED` |
| `js/core/error-manager.js` | Error capture & user reporting | **REBUILD** (centralized error handling in `src/core/storage.ts` & UI banners) | D01 | `SOURCE_ARCHIVE_MISSING_BLOCKED` |
| `js/core/advanced-data.js` | Extended studio metadata/datasets | **INSPECT FOR ADAPTATION** (check reusable taxonomies for Knowledge Hub) | D03 | `SOURCE_ARCHIVE_MISSING_BLOCKED` |

### 2.2 Feature Engines (`js/features/`, 28 files)
| Group | Archived Modules | Tentative Disposition | Target Batch | Audit Flag |
|---|---|---|---|---|
| **Knowledge & Story** | `knowledge-hub.js`, `knowledge-xlsx.js`, `character-intelligence.js`, `smart-story.js`, `advanced-tracker.js` | **INSPECT & REBUILD** (extract verified schemas/taxonomies; rebuild cleanly decoupled from DOM) | D03–D04 | `SOURCE_ARCHIVE_MISSING_BLOCKED` |
| **Artwork & Vector/PDF** | `kcq-artwork.js`, `print-svg-local.js`, `print-pdf-local.js`, `premium-vector-pdf.js`, `kcq-pdf-reader.js`, `quality-reader.js` | **HIGH-VALUE INSPECTION** (inspect SVG contour/PDF logic; rebuild deterministic 800% geometry repair engine) | D02, D05, D06 | `SOURCE_ARCHIVE_MISSING_BLOCKED` |
| **Interior & Matter Templates** | `book-manifest.js`, `interior-production-r05.js`, `print-production.js`, `premium-matter.js`, `premium-page.js`, `production-export-r06.js`, `qr-local-r06.js` | **INSPECT & CONSOLIDATE** (R02 requires single modern front/back matter editor; retire legacy duplicate) | D06 | `SOURCE_ARCHIVE_MISSING_BLOCKED` |
| **Cover Studio** | `cover-composer-r03.js`, `cover-typography-r04.js`, `professional-cover.js` | **INSPECT & CONSOLIDATE** (unify into single side-by-side Front/Back/Full-Wrap cover studio) | D07 | `SOURCE_ARCHIVE_MISSING_BLOCKED` |
| **Marketing & Publishing** | `aplus-gift.js`, `professional-showcase.js`, `kcq-publication.js` | **INSPECT & REBUILD** (separate Marketing Center outside 6 production stages per R02) | D08 | `SOURCE_ARCHIVE_MISSING_BLOCKED` |
| **Quality Assurance** | `kcq-rules.js`, `quality-evaluator.js`, `quality-gate-r07.js`, `quality-intelligence.js` | **HIGH-VALUE INSPECTION** (preserve KDP rules & QA scoring principles; enforce separate technical vs artistic checks) | D09 | `SOURCE_ARCHIVE_MISSING_BLOCKED` |

### 2.3 Local Vendor Libraries, Fonts & Licenses (`vendor/`, 64 files)
| Category | Listed Assets in `SOURCE_INVENTORY.json` | Reuse Assessment | License Audit Status |
|---|---|---|---|
| **PDF & Vector/Canvas** | `pdf-lib.min.js`, `pdfjs-core.js`, `pdfjs-worker.js`, `fabric.min.js`, `imagetracer.js` | **STRONG REUSE CANDIDATES** for D02/D05/D06/D07 (offline-capable local bundles) | License text files listed (`pdf-lib.txt`, `pdfjs.txt`, `fabric.txt`, `imagetracer.txt`) — **UNINSPECTED (`BLK-D00-01`)** |
| **Packaging & Spreadsheets** | `jszip-3.10.1.js`, `xlsx-0.20.3.js` | **STRONG REUSE CANDIDATES** for `.bookevio` ZIP (D02/D08) and Knowledge XLSX (D03) | `jszip.txt`, `xlsx.txt` — **UNINSPECTED (`BLK-D00-01`)** |
| **Arabic Bidi, Fonts & QR** | `bidi-1.0.3.min.js`, `fontkit-1.1.1.js`, `cairo-data.js`, `qrcodejs-1.0.0.js`, `jsQR.js` | **REUSE CANDIDATES** for Arabic PDF shaping & QR generation in D06/D07 | `bidi-js-1.0.3.txt`, `fontkit.txt`, `qrcodejs.txt`, `jsqr.txt` — **UNINSPECTED (`BLK-D00-01`)** |
| **Local Fonts (`vendor/fonts/`)** | `cairo-variable.ttf`, `google-01.woff2`..`google-29.woff2`, `kdp-fonts.css` | **REUSE CANDIDATES** once font licenses (`font-cairo.txt`, `font-tajawal.txt`, `font-poppins.txt`, `font-fredoka.txt`, `font-bangers.txt`, `font-jetbrainsmono.txt`) are verified | **UNINSPECTED (`BLK-D00-01`)** |
| **UI Icon Kits** | `iconify-icon-2.1.0.js`, `ph-icons.js` | **RETIRE** (replaced by bundled tree-shaken `lucide-react` in current app) | N/A |

### 2.4 Knowledge Datasets, QA Baselines & Tests (`knowledge/`: 4, `qa/`: 16, `tests/`: 53, `docs/`: 263)
- **KDP Rule Files (`knowledge/`):** `KDP_OFFICIAL_RULES.json`, `KDP_PRINT_PROFILES.json`, `KDP_RELEASE_GATE.json`, `KDP_SOURCE_REGISTRY.json` — **HIGH-VALUE REUSE CANDIDATES** for `V6-PRT-02` (D06) once extracted and verified against current official KDP specifications.
- **QA Baselines (`qa/`):** 16 acceptance & checkpoint JSON/CSV files (including `MARKED_CONTOURS_ACCEPTANCE.json`, `FREE_END_CAP_ACCEPTANCE.json`, `DIGITAL_SMOOTHING_ACCEPTANCE.json`). **Reference only** — cannot replace live Bookevio v1.0 tests.
- **Legacy Tests (`tests/`):** 53 test scripts — inspect for regression vector edge cases before D05 (`REC-023`).

---

## 3. Other Reference Archives (`r03`, `alpha`, `market`)

- **R03 Repair Package (`28` entries):** Contains `BUG_REGISTER.json`, `VECTOR_REPAIR_SPEC.md`, `PROMPT_SYNC_SPEC.md`, `UX_HELP_GUIDE_SPEC.md`, `USER_GUIDE_BLUEPRINT_AR.md`, and 6 evidence screenshots. Its 59 functional requirements are already consolidated into `REQUIREMENTS_TRACEABILITY.json`; source visual inspection remains blocked by `BLK-D00-01`.
- **v6 Alpha01 (`48` entries):** Contains `app/core.js`, `app/ui.js`, `app/ui.css`, `tests/core.test.cjs`, `tests/browser.py`, and 31 reference files. Per `DECISIONS.md` and `DEVELOPMENT_STATE.json`, Alpha01 is **historical reference only** — not active code scope.
- **Market Intelligence v5.5 Plan (`8` entries):** Explicitly **DEFERRED outside v1.0** per `DECISIONS.md` and `MASTER_DEVELOPMENT_BLUEPRINT_AR.md`. Do not implement in v1.0.
