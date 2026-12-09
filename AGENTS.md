# Project Invariants: Maktabah Maftoohah — Kamus Al-Munawwir

> Governed by central standards defined in `maktabah-orchestrator`.

## Core Architectural Invariants
1. **GitHub Pages Subpath Compatibility**:
   - All network requests for assets and data MUST use relative paths (e.g., `./data/...`, `./css/...`, `./js/...`, `./pages/...`).
   - Absolute root paths (e.g. `/data/...`) break under subpath hosting (`https://maktabah-maftoohah.github.io/kamus-al-munawwir/`).

2. **Encoding & File Standards**:
   - All text files (JSON, JS, MJS, CSS, HTML, MD, PY, XML) MUST strictly use UTF-8 encoding without BOM.
   - Python output operations MUST specify `encoding="utf-8"` and `ensure_ascii=False`.

3. **Zero-Build Vanilla ES6 Architecture**:
   - Modern browser vanilla ES6 modules (`import` / `export`) only.
   - Zero compilation, bundling, or external npm runtime dependencies.
   - Self-hosted offline fonts (`./fonts/*.woff2`) and PNG PWA/OG icons (`./assets/*.png`).

4. **Scholarly Lexicon Authenticity**:
   - NEVER synthesize, autocomplete, or hallucinate Arabic headwords, roots, or dictionary definitions.
   - All entries and flipbook WebP scans must derive strictly from an authenticated printed edition of *Kamus Al-Munawwir* (K.H. Ahmad Warson Munawwir).

5. **GitHub Pages Exclusivity**:
   - Public HTML and JS files MUST NOT link to any `github.com` repository URL.

6. **Verification & Testing Commands**:
   - `python scripts/verify_project.py`
   - `python scripts/verify_data_integrity.py`
   - `node --test tests/search-utils.test.mjs`
   - Dev Server: `python scripts/serve.py --port 8000`
