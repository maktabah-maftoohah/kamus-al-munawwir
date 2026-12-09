#!/usr/bin/env python3
"""
Deterministic dataset builder for Kamus Al-Munawwir (قاموس المنوّر).
Builds data/collection.json, data/letters/01..28.json, and data/search-index.json
strictly from verified Archive.org OCR archives and optional curated JSONL entries
(zero synthetic text generation).
"""
import argparse
import gzip
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
RAW_DIR = ROOT / "raw"
LETTERS_DIR = DATA_DIR / "letters"

# Verified 28 Hijaiyah letter sections & printed page spans (Kamus Al-Munawwir, 1,595 pages)
HIJAIYAH_LETTERS = [
    (1, "أ", "الألف", "Alif", "Alif", 1, 53),
    (2, "ب", "الباء", "Ba", "Ba", 54, 126),
    (3, "ت", "التاء", "Ta", "Ta", 127, 149),
    (4, "ث", "الثاء", "Tha", "Tha", 150, 161),
    (5, "ج", "الجيم", "Jim", "Jim", 162, 228),
    (6, "ح", "الحاء", "Ha", "Ha", 229, 316),
    (7, "خ", "الخاء", "Kha", "Kha", 317, 381),
    (8, "د", "الدال", "Dal", "Dal", 382, 438),
    (9, "ذ", "الذال", "Dhal", "Dhal", 439, 457),
    (10, "ر", "الراء", "Ra", "Ra", 458, 556),
    (11, "ز", "الزاي", "Zay", "Zay", 557, 599),
    (12, "س", "السين", "Sin", "Sin", 600, 686),
    (13, "ش", "الشين", "Syin", "Shin", 687, 758),
    (14, "ص", "الصاد", "Sad", "Sad", 759, 807),
    (15, "ض", "الضاد", "Dad", "Dad", 808, 835),
    (16, "ط", "الطاء", "Ta'", "Ta'", 836, 878),
    (17, "ظ", "الظاء", "Za'", "Za'", 879, 885),
    (18, "ع", "العين", "'Ayn", "'Ayn", 886, 993),
    (19, "غ", "الغين", "Ghayn", "Ghayn", 994, 1028),
    (20, "ف", "الفاء", "Fa", "Fa", 1029, 1083),
    (21, "ق", "القاف", "Qaf", "Qaf", 1084, 1180),
    (22, "ك", "الكاف", "Kaf", "Kaf", 1181, 1244),
    (23, "ل", "اللام", "Lam", "Lam", 1245, 1303),
    (24, "م", "الميم", "Mim", "Mim", 1304, 1373),
    (25, "ن", "النون", "Nun", "Nun", 1374, 1481),
    (26, "ه", "الهاء", "Ha'", "Ha'", 1482, 1530),
    (27, "و", "الواو", "Waw", "Waw", 1531, 1586),
    (28, "ي", "الياء", "Ya", "Ya", 1587, 1595),
]


def strip_arabic_diacritics(text: str) -> str:
    s = re.sub(r"[\u064B-\u065F\u0670\u0640]", "", text or "")
    return re.sub(r"[أإآٱ]", "ا", s).replace("ى", "ي").replace("ة", "ه").strip()


def clean_ocr_text(raw: str) -> str:
    lines = [re.sub(r"[ \t\u200e\u200f]+", " ", ln).strip() for ln in (raw or "").splitlines()]
    return "\n".join(ln for ln in lines if ln)


def extract_guide_words(arabic_text: str) -> list[str]:
    first_lines = " ".join(arabic_text.splitlines()[:2])
    tokens = re.findall(r"[\u0621-\u064A\u064B-\u065F]{2,}", first_lines)
    seen = []
    for tok in tokens:
        if tok not in seen:
            seen.append(tok)
        if len(seen) >= 4:
            break
    return seen


def load_ocr_pages() -> dict[int, dict]:
    ar_idx = RAW_DIR / "munawwir1_hocr_pageindex.json.gz"
    ar_txt = RAW_DIR / "munawwir1_hocr_searchtext.txt.gz"
    bi_idx = RAW_DIR / "Kamus-Arab-Indonesia-AlMunawwir_hocr_pageindex.json.gz"
    bi_txt = RAW_DIR / "Kamus-Arab-Indonesia-AlMunawwir_hocr_searchtext.txt.gz"

    if not (ar_idx.exists() and ar_txt.exists() and bi_idx.exists() and bi_txt.exists()):
        return {}

    with gzip.open(ar_idx, "rt", encoding="utf-8") as f:
        pi_ar = json.load(f)
    with gzip.open(ar_txt, "rt", encoding="utf-8") as f:
        st_ar = f.read()
    with gzip.open(bi_idx, "rt", encoding="utf-8") as f:
        pi_bi = json.load(f)
    with gzip.open(bi_txt, "rt", encoding="utf-8") as f:
        st_bi = f.read()

    pages_by_num: dict[int, dict] = {}
    total = min(len(pi_ar), len(pi_bi))
    for leaf in range(total):
        page_num = leaf + 1
        ar_clean = clean_ocr_text(st_ar[pi_ar[leaf][0]:pi_ar[leaf][1]])
        bi_clean = clean_ocr_text(st_bi[pi_bi[leaf][0]:pi_bi[leaf][1]])
        pages_by_num[page_num] = {
            "volume": 1,
            "page": page_num,
            "leaf": leaf,
            "guide_words": extract_guide_words(ar_clean),
            "arabic_text": ar_clean,
            "bilingual_text": bi_clean,
            "ocr_status": "ocr_raw",
            "scan_image_url": f"./pages/v1/{leaf:04d}.webp",
            "flipbook_url": f"./flipbook.html?vol=1&page={page_num}&leaf={leaf}",
        }
    return pages_by_num


def load_jsonl_entries(input_path: Path) -> dict[int, list[dict]]:
    grouped: dict[int, list[dict]] = {row[0]: [] for row in HIJAIYAH_LETTERS}
    with open(input_path, "r", encoding="utf-8") as f:
        for line in f:
            raw = line.strip()
            if not raw:
                continue
            entry = json.loads(raw)
            order = int(entry["letter_order"])
            if "headword_plain" not in entry:
                entry["headword_plain"] = strip_arabic_diacritics(entry["headword"])
            if entry.get("root_ar") and "root_plain" not in entry:
                entry["root_plain"] = strip_arabic_diacritics(entry["root_ar"])
            grouped[order].append(entry)
    return grouped


def build(input_path: Path | None = None):
    LETTERS_DIR.mkdir(parents=True, exist_ok=True)
    grouped: dict[int, list[dict]] = {}
    if input_path:
        if not input_path.exists():
            raise FileNotFoundError(f"Verified input file not found: {input_path}")
        grouped = load_jsonl_entries(input_path)

    ocr_pages = load_ocr_pages()
    letters_meta = []
    search_entries = []
    search_pages = []
    total_entries = 0
    total_pages = 0
    unique_roots = set()

    for order, glyph, name_ar, name_ms, name_en, s_pg, e_pg in HIJAIYAH_LETTERS:
        letter_file = LETTERS_DIR / f"{order:02d}.json"
        existing_entries = []
        existing_pages = []
        if letter_file.exists() and not input_path:
            prev = json.loads(letter_file.read_text(encoding="utf-8"))
            existing_entries = prev.get("entries", [])
            existing_pages = prev.get("pages", [])

        entries = grouped.get(order, existing_entries)
        pages = [ocr_pages[p] for p in range(s_pg, e_pg + 1) if p in ocr_pages] if ocr_pages else existing_pages
        total_pages += len(pages)

        roots_in_letter = {
            e.get("root_plain") or strip_arabic_diacritics(e.get("root_ar", ""))
            for e in entries if e.get("root_ar")
        }
        unique_roots.update(roots_in_letter)
        total_entries += len(entries)

        span = {"volume": 1, "start_page": s_pg, "end_page": e_pg}
        letter_payload = {
            "collection": "kamus-al-munawwir",
            "order": order,
            "letter_ar": glyph,
            "name_ar": name_ar,
            "name_ms": name_ms,
            "name_en": name_en,
            "page_span": span,
            "page_count": len(pages),
            "entry_count": len(entries),
            "pages": pages,
            "entries": entries,
        }
        letter_file.write_text(json.dumps(letter_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

        letters_meta.append({
            "order": order,
            "letter_ar": glyph,
            "name_ar": name_ar,
            "name_ms": name_ms,
            "name_en": name_en,
            "page_span": span,
            "page_count": len(pages),
            "entry_count": len(entries),
            "root_count": len(roots_in_letter),
        })

        for p_obj in pages:
            search_pages.append({
                "letter_order": order,
                "page": p_obj["page"],
                "leaf": p_obj["leaf"],
                "guide_words": p_obj["guide_words"],
                "snippet": p_obj["bilingual_text"][:220],
            })

        for e in entries:
            search_entries.append({
                "id": e["id"],
                "letter_order": order,
                "headword": e["headword"],
                "headword_plain": e.get("headword_plain", ""),
                "root_plain": e.get("root_plain", ""),
                "page": e.get("page_ref", {}).get("page"),
            })

    manifest_path = DATA_DIR / "flipbook-manifest.json"
    digitized_pages = 0
    if manifest_path.exists():
        mf = json.loads(manifest_path.read_text(encoding="utf-8"))
        for v_info in (mf.get("volumes") or {}).values():
            digitized_pages += int(v_info.get("total_leaves", 0))

    collection_payload = {
        "collection": "kamus-al-munawwir",
        "title": "Maktabah Maftoohah — Kamus Al-Munawwir",
        "title_ar": "قاموس المنوّر (عربي – إندونيسي / ملايوي)",
        "author": "K.H. Ahmad Warson Munawwir (1934–2013 CE)",
        "status": "active" if (total_pages > 0 or total_entries > 0) else "awaiting_verified_source",
        "provenance": {
            "primary_edition": "Kamus Al-Munawwir: Arab–Indonesia Terlengkap (Pustaka Progressif, Surabaya, 1984 / Revised Ed. 1997)",
            "author_ar": "الشيخ أحمد ورسون منوّر",
            "ocr_sources": [
                "Archive.org kamusalmunawwir (Arabic OCR index)",
                "Archive.org kamus-arab-indonesia-al-munawwir (Bilingual Arabic-Indonesian OCR)"
            ],
            "page_image_template": "./pages/v{vol}/{leaf4}.webp",
            "flipbook_template": "./flipbook.html?vol={vol}&page={page}&leaf={leaf}",
            "integrity_policy": "Zero synthetic generation; all entries, OCR transcripts, and page scans derive from verified printed editions."
        },
        "metrics": {
            "total_letters": 28,
            "total_pages": total_pages,
            "total_entries": total_entries,
            "total_roots": len(unique_roots),
            "digitized_pages": digitized_pages
        },
        "letters": letters_meta,
    }
    (DATA_DIR / "collection.json").write_text(
        json.dumps(collection_payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    search_index_payload = {
        "collection": "kamus-al-munawwir",
        "total_letters": 28,
        "total_pages": total_pages,
        "total_entries": total_entries,
        "letters": letters_meta,
        "pages": search_pages,
        "entries": search_entries,
    }
    (DATA_DIR / "search-index.json").write_text(
        json.dumps(search_index_payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(
        f"[OK] Built kamus-al-munawwir dataset: 28 letters, {total_pages} OCR pages, "
        f"{total_entries} curated entries, {digitized_pages} digitized flipbook pages."
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Build canonical JSON datasets for Kamus Al-Munawwir.")
    parser.add_argument("--input", type=Path, help="Optional verified JSONL file of dictionary entries")
    args = parser.parse_args()
    build(args.input)
