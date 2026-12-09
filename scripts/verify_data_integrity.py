#!/usr/bin/env python3
"""Data integrity and flipbook scan parity verification for kamus-al-munawwir."""
import json
from pathlib import Path


def test_data():
    root = Path(__file__).resolve().parent.parent
    data_dir = root / "data"

    col_path = data_dir / "collection.json"
    assert col_path.exists(), "data/collection.json missing"
    col = json.loads(col_path.read_text(encoding="utf-8"))
    assert col.get("collection") == "kamus-al-munawwir"
    assert col.get("provenance", {}).get("primary_edition"), "Missing provenance.primary_edition"

    letters = col.get("letters", [])
    assert len(letters) == 28, f"Expected 28 Hijaiyah letters, got {len(letters)}"

    total_entries = 0
    total_pages = 0
    seen_pages = set()
    manifest = json.loads((data_dir / "flipbook-manifest.json").read_text(encoding="utf-8"))
    assert manifest.get("collection") == "kamus-al-munawwir"
    ready_leaves = int((manifest.get("volumes") or {}).get("1", {}).get("total_leaves", 0))

    for lt in letters:
        ord_num = lt["order"]
        lf = data_dir / "letters" / f"{ord_num:02d}.json"
        assert lf.exists(), f"Missing letter dataset: {lf}"
        ldata = json.loads(lf.read_text(encoding="utf-8"))
        entries = ldata.get("entries", [])
        pages = ldata.get("pages", [])
        assert len(entries) == lt["entry_count"], f"Letter {ord_num} entry_count mismatch"
        assert len(pages) == lt.get("page_count", 0), f"Letter {ord_num} page_count mismatch"

        for p in pages:
            pg, leaf = p["page"], p["leaf"]
            assert pg == leaf + 1, f"Page/leaf mismatch in letter {ord_num}: {pg} != {leaf + 1}"
            assert pg not in seen_pages, f"Duplicate page {pg}"
            seen_pages.add(pg)
            if ready_leaves > 0:
                wp = root / "pages" / "v1" / f"{leaf:04d}.webp"
                assert wp.exists(), f"Missing WebP scan: {wp}"

        for e in entries:
            assert e.get("id") and e.get("headword") and e.get("senses"), f"Invalid entry in letter {ord_num}"
        total_entries += len(entries)
        total_pages += len(pages)

    assert total_entries == col["metrics"]["total_entries"], "metrics.total_entries mismatch"
    assert total_pages == col["metrics"].get("total_pages", 0), "metrics.total_pages mismatch"

    idx = json.loads((data_dir / "search-index.json").read_text(encoding="utf-8"))
    assert len(idx.get("letters", [])) == 28, "search-index.json must index all 28 letters"
    assert idx.get("total_entries") == total_entries, "search-index.json total_entries mismatch"
    assert idx.get("total_pages", 0) == total_pages, "search-index.json total_pages mismatch"

    for vol_key, v_info in (manifest.get("volumes") or {}).items():
        leaves = int(v_info.get("total_leaves", 0))
        if leaves > 0:
            vol_dir = root / "pages" / f"v{vol_key}"
            assert vol_dir.exists(), f"Missing WebP directory: {vol_dir}"
            for leaf in range(leaves):
                wp = vol_dir / f"{leaf:04d}.webp"
                assert wp.exists(), f"Missing WebP leaf: {wp}"

    print(
        f"Data integrity verification PASSED ({len(letters)} letters, {total_pages} OCR pages, "
        f"{total_entries} entries, {col['metrics']['digitized_pages']} digitized flipbook pages)."
    )


if __name__ == "__main__":
    test_data()
