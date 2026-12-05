# Bookevio Studio v1.0 — Active Blockers Register

- **Last Updated:** 2026-12-04
- **Active Blockers:** `2` (`BLK-D00-01`, `BLK-D01-01`)
- **Governance Directive:** **Clean-room waiver REJECTED by project owner.** Real source inspection of the historical reference archives is mandatory to clear `BLK-D00-01`.
- **D02 Unlock Status:** **LOCKED (`NO_GO`)** until both `BLK-D00-01` and `BLK-D01-01` are resolved with verifiable evidence.

---

## `BLK-D00-01` — Reference Directory & 4 ZIP Archives Excluded on Google AI Studio Import

- **Batch Affected:** `D00` (Source Audit & Functional Inventory)
- **Severity:** `HIGH` (Gate Blocker -> `D00 = NO_GO`)
- **Status:** `OPEN / BLOCKED` (Waiver explicitly **REJECTED**)
- **Forensic Workspace Verification:**
  - Inspected `/app/applet` root and subdirectories (`ls -la`, `find . -maxdepth 4 ...`).
  - **Result:** The `references/` directory does **not** exist in the workspace, and **0** `.zip` archives exist anywhere in `/app/applet`.
  - **Import Diagnosis:** Comparing against the initial Turn 1 imported file tree (14 root `.md`/`.json`/`.txt` files only), **Google AI Studio excluded the `references/` directory and all 4 binary `.zip` archives during project import**.
  - **Extraction Capability Check:** Container extraction tools **ARE installed and available** (`/usr/bin/unzip`, `/usr/bin/python3`, `/usr/bin/tar`, `/usr/local/bin/node`). Extraction is blocked solely because the archive files were not imported into the workspace.

### Exact Reference Archive Inventory & Accessibility Status
*(Archive compressed `.zip` sizes are not stored in `SOURCE_INVENTORY.json`; uncompressed content totals and SHA-256 hashes come directly from `SOURCE_INVENTORY.json`.)*

| # | Expected Path (`references/`) | Entries | Uncompressed Sum | Recorded SHA-256 | Accessibility Status |
|---|---|---:|---:|---|---|
| 1 | `references/Amazon_KDP_Studio_v5.4.1_RC-next.8_Marked_Contours(1).zip` | 479 | `54,340,561 B` (`51.82 MB`) | `a815830dab25651b6cc9b4e9d93ce6a42c8ea9110bd12a59bf5e043112f931c8` | `EXCLUDED_ON_IMPORT / MISSING` |
| 2 | `references/KDP_Codex_Full_Repair_Package_R03(1).zip` | 28 | `1,516,987 B` (`1.45 MB`) | `8cc3625d32b919a86614848540fd58736bc2772cc3be2421a1ce00b0f604a2c5` | `EXCLUDED_ON_IMPORT / MISSING` |
| 3 | `references/KDP_Studio_v6_Alpha01.zip` | 48 | `2,182,985 B` (`2.08 MB`) | `c806aec792546140e1a348718f4b2d732f5e758ea2a54f85b5ee5ceca2d1321b` | `EXCLUDED_ON_IMPORT / MISSING` |
| 4 | `references/KDP_Market_Intelligence_v5.5_Plan.zip` | 8 | `32,115 B` (`31.4 KB`) | `be152445af3f15fd3d34a6b92d7a066ecf5a983849e5b178be5968a3bd89fd9e` | `EXCLUDED_ON_IMPORT / MISSING` (Deferred outside v1.0) |

### Mandatory Resolution Path (No Clean-Room Waiver)
- **Preferred Option 1 (If AI Studio / GitHub import allows `.zip` files):** Supply the 4 ZIP files under `references/` (especially #1 and #2). Since `/usr/bin/unzip` and `python3` are installed, extraction and full source audit will run immediately.
- **Preferred Option 2 (If AI Studio excludes `.zip` files on import — Lightweight Extracted Source Upload, `~2.28 MB` total):** Extract locally and upload ONLY these plain-text source directories into `references/` (skipping ~52 MB of binary baseline zips, old docs, and `.webp` screenshots):
  1. `references/v5/js/` — **34 JS files (`1.85 MB`)**: `app.js`, `core/*.js` (5), `features/*.js` (28)
  2. `references/v5/knowledge/` — **4 JSON files (`6.6 KB`)**: `KDP_OFFICIAL_RULES.json`, `KDP_PRINT_PROFILES.json`, `KDP_RELEASE_GATE.json`, `KDP_SOURCE_REGISTRY.json`
  3. `references/v5/vendor/licenses/` — **19 TXT files (`103.0 KB`)**: all vendor JS & font license texts (`LIC-006`)
  4. `references/v5/qa/` — **16 JSON/CSV files (`81.7 KB`)**: acceptance baselines & contour/smoothing checkpoints
  5. `references/v5/` root shell — **5 files (`99.5 KB`)**: `index.html`, `styles/app.css`, `styles/utility.css`, `BUILD_MANIFEST.json`, `DEVELOPMENT_STATE.json`
  6. `references/r03/` text specs — **14 MD/JSON files (`121.5 KB`)**: `BUG_REGISTER.json`, `VECTOR_REPAIR_SPEC.md`, `PROMPT_SYNC_SPEC.md`, `UX_HELP_GUIDE_SPEC.md`, `USER_GUIDE_BLUEPRINT_AR.md`, `DETAILED_AUDIT_REPORT.md`, `ACCEPTANCE_TEST_MATRIX.md`, `BASELINE_REVIEW.md`, `EVIDENCE_INDEX.md`, `MASTER_REPAIR_PROMPT.md`, `README_AR.md`, `REGRESSION_CHECKLIST.md`, `REPAIR_ROADMAP.md`, `USAGE_OPTIMIZATION_PROTOCOL.md`
  7. *(Optional secondary reference)* `references/alpha01/` — **6 files (`47.2 KB`)**: `index.html`, `app/core.js`, `app/ui.js`, `app/ui.css`, `tests/core.test.cjs`, `tests/browser.py`

---

## `BLK-D01-01` — Native Windows Chrome/Edge Offline `file://` Verification Pending

- **Batch Affected:** `D01` (`V6-FND-02` / `AT-V6-FND-02`, `V6-FND-03`, `V6-UX-02`)
- **Severity:** `HIGH` (Gate Blocker -> `D01 = NO_GO`)
- **Status:** `OPEN / BLOCKED` (`AT-V6-FND-02` remains strictly `BLOCKED` until executed on Windows)
- **Context:**
  - Container lacks desktop Chrome/Edge/Chromium binaries.
  - Project owner is currently operating from a mobile device; Windows testing will be executed later.
- **Prepared Downloadable Deliverables (Ready for Transfer to Windows):**
  1. `dist-portable/Bookevio_Studio_v1.0_Portable_Windows.zip` — **`138,264 bytes`** (`~135 KB`), SHA-256: `054d0ea478e936801862e3591026d6f5647df0ed8dc51cf707d69f74079bff48` (contains `index.html`, `BUILD_MANIFEST.json`, and `WINDOWS_OFFLINE_VERIFICATION_CHECKLIST_AR.md`).
  2. `dist-portable/index.html` — **`529,199 bytes`**, SHA-256: `f8f6a966351e67e7caad9975c0c6740ed5988827906a551458a4f148f53b0c8e`.
  3. `WINDOWS_OFFLINE_VERIFICATION_CHECKLIST_AR.md` — Complete Arabic step-by-step verification guide and result submission template.
- **Resolution Path:**
  - Transfer `Bookevio_Studio_v1.0_Portable_Windows.zip` to Windows, extract into a folder with Arabic characters and spaces, disconnect internet, run Chrome + Edge verification per `WINDOWS_OFFLINE_VERIFICATION_CHECKLIST_AR.md`, and submit the filled report template in the next session.
