#!/usr/bin/env python3
"""
Deterministic dataset builder for Kamus Al-Munawwir (قاموس المنوّر).
Builds or refreshes data/collection.json, data/letters/01..28.json, and data/search-index.json
strictly from verified input sources (no synthetic text generation).
"""
import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
LETTERS_DIR = DATA_DIR / "letters"

HIJAIYAH_LETTERS = [
    (1, "أ", "الألف", "Alif", "Alif"),
    (2, "ب", "الباء", "Ba", "Ba"),
    (3, "ت", "التاء", "Ta", "Ta"),
    (4, "ث", "الثاء", "Tha", "Tha"),
    (5, "ج", "الجيم", "Jim", "Jim"),
    (6, "ح", "الحاء", "Ha", "Ha"),
    (7, "خ", "الخاء", "Kha", "Kha"),
    (8, "د", "الدال", "Dal", "Dal"),
    (9, "ذ", "الذال", "Dhal", "Dhal"),
    (10, "ر", "الراء", "Ra", "Ra"),
    (11, "ز", "الزاي", "Zay", "Zay"),
    (12, "س", "السين", "Sin", "Sin"),
    (13, "ش", "الشين", "Syin", "Shin"),
    (14, "ص", "الصاد", "Sad", "Sad"),
    (15, "ض", "الضاد", "Dad", "Dad"),
    (16, "ط", "الطاء", "Ta'", "Ta'"),
    (17, "ظ", "الظاء", "Za'", "Za'"),
    (18, "ع", "العين", "'Ayn", "'Ayn"),
    (19, "غ", "الغين", "Ghayn", "Ghayn"),
    (20, "ف", "الفاء", "Fa", "Fa"),
    (21, "ق", "القاف", "Qaf", "Qaf"),
    (22, "ك", "الكاف", "Kaf", "Kaf"),
    (23, "ل", "اللام", "Lam", "Lam"),
    (24, "م", "الميم", "Mim", "Mim"),
    (25, "ن", "النون", "Nun", "Nun"),
    (26, "ه", "الهاء", "Ha'", "Ha'"),
    (27, "و", "الواو", "Waw", "Waw"),
    (28, "ي", "الياء", "Ya", "Ya"),
]


def strip_arabic_diacritics(text: str) -> str:
    s = re.sub(r"[\u064B-\u065F\u0670\u0640]", "", text or "")
    return re.sub(r"[أإآٱ]", "ا", s).replace("ى", "ي").replace("ة", "ه").strip()


def load_jsonl_entries(input_path: Path) -> dict[int, list[dict]]:
    grouped: dict[int, list[dict]] = {i: [] for i, *_ in HIJAIYAH_LETTERS}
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

    letters_meta = []
    search_entries = []
    total_entries = 0
    unique_roots = set()

    for order, glyph, name_ar, name_ms, name_en in HIJAIYAH_LETTERS:
        letter_file = LETTERS_DIR / f"{order:02d}.json"
        existing_entries = []
        existing_span = {"volume": 1, "start_page": None, "end_page": None}
        if letter_file.exists() and not input_path:
            prev = json.loads(letter_file.read_text(encoding="utf-8"))
            existing_entries = prev.get("entries", [])
            existing_span = prev.get("page_span", existing_span)

        entries = grouped.get(order, existing_entries)
        roots_in_letter = {e.get("root_plain") or strip_arabic_diacritics(e.get("root_ar", "")) for e in entries if e.get("root_ar")}
        unique_roots.update(roots_in_letter)
        total_entries += len(entries)

        pages = [e["page_ref"]["page"] for e in entries if e.get("page_ref", {}).get("page")]
        if pages:
            existing_span = {"volume": 1, "start_page": min(pages), "end_page": max(pages)}

        letter_payload = {
            "collection": "kamus-al-munawwir",
            "order": order,
            "letter_ar": glyph,
            "name_ar": name_ar,
            "name_ms": name_ms,
            "name_en": name_en,
            "page_span": existing_span,
            "entry_count": len(entries),
            "entries": entries,
        }
        letter_file.write_text(json.dumps(letter_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

        letters_meta.append({
            "order": order,
            "letter_ar": glyph,
            "name_ar": name_ar,
            "name_ms": name_ms,
            "name_en": name_en,
            "page_span": existing_span,
            "entry_count": len(entries),
            "root_count": len(roots_in_letter),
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
        "status": "active" if total_entries > 0 else "awaiting_verified_source",
        "provenance": {
            "primary_edition": "Kamus Al-Munawwir: Arab–Indonesia Terlengkap (Pustaka Progressif, Surabaya, 1984 / Revised Ed. 1997)",
            "author_ar": "الشيخ أحمد ورسون منوّر",
            "page_image_template": "./pages/v{vol}/{leaf4}.webp",
            "flipbook_template": "./flipbook.html?vol={vol}&page={page}&leaf={leaf}",
            "integrity_policy": "Zero synthetic generation; all entries and page scans must derive from verified printed editions."
        },
        "metrics": {
            "total_letters": 28,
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
        "total_entries": total_entries,
        "letters": letters_meta,
        "entries": search_entries,
    }
    (DATA_DIR / "search-index.json").write_text(
        json.dumps(search_index_payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"[OK] Built kamus-al-munawwir dataset: 28 letters, {total_entries} entries, {digitized_pages} digitized pages.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Build canonical JSON datasets for Kamus Al-Munawwir.")
    parser.add_argument("--input", type=Path, help="Optional verified JSONL file of dictionary entries")
    args = parser.parse_args()
    build(args.input)
