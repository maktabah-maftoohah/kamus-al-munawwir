# Maktabah Maftoohah — Kamus Al-Munawwir (قاموس المنوّر)

> Part of the **Maktabah Maftoohah** (المكتبة المفتوحة) Open Islamic Heritage Library.

## Overview
Zero-build, offline-first digital dictionary and **RTL Flipbook Evidence Viewer** for **Kamus Al-Munawwir: Arab–Indonesia Terlengkap** compiled by **K.H. Ahmad Warson Munawwir** (1934–2013 CE).

## Features
- **Zero-Build Vanilla ES6**: Runs natively in modern browsers with zero bundlers or runtime dependencies.
- **Offline-First PWA**: Self-hosted `Amiri` & `Inter` WOFF2 fonts, PNG icons, and Service Worker caching (`sw.js`).
- **28-Letter Hijaiyah Navigation & Diacritic-Insensitive Search**: Pure ES6 Arabic normalization (`js/search-utils.js`) supporting search by headword, root (*jadhr*), or Indonesian/Malay/English meaning.
- **Self-Hosted RTL Evidence Flipbook (`flipbook.html`)**: Two-page Arabic right-to-left spread viewer with URL deep-linking (`?vol=1&page=...`), `★ Target Reference` highlighting, zoom, scrubber, and Entry Evidence Drawer.

## Data & Scan Ingestion Workflow
1. **Dictionary Entries** (from verified JSONL matching `schemas/dictionary.schema.json`):
   ```bash
   python scripts/build_dataset.py --input raw/munawwir_entries.jsonl
   ```
2. **Flipbook Page Scans** (from authenticated print PDF placed in `pdf/munawwir1.pdf`):
   ```bash
   python scripts/convert_pdfs_to_webp.py --width 880 --quality 72
   ```
3. **Refresh SEO & Verification**:
   ```bash
   python scripts/generate_seo.py
   python scripts/verify_project.py
   python scripts/verify_data_integrity.py
   node --test tests/search-utils.test.mjs
   ```
