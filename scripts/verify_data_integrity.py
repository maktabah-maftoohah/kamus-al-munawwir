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
    for lt in letters:
        ord_num = lt["order"]
        lf = data_dir / "letters" / f"{ord_num:02d}.json"
        assert lf.exists(), f"Missing letter dataset: {lf}"
        ldata = json.loads(lf.read_text(encoding="utf-8"))
        entries = ldata.get("entries", [])
        assert len(entries) == lt["entry_count"], f"Letter {ord_num} entry_count mismatch"
        for e in entries:
            assert e.get("id") and e.get("headword") and e.get("senses"), f"Invalid entry in letter {ord_num}"
        total_entries += len(entries)

    assert total_entries == col["metrics"]["total_entries"], "metrics.total_entries mismatch"

    idx = json.loads((data_dir / "search-index.json").read_text(encoding="utf-8"))
    assert len(idx.get("letters", [])) == 28, "search-index.json must index all 28 letters"
    assert idx.get("total_entries") == total_entries, "search-index.json total_entries mismatch"

    manifest = json.loads((data_dir / "flipbook-manifest.json").read_text(encoding="utf-8"))
    assert manifest.get("collection") == "kamus-al-munawwir"
    for vol_key, v_info in (manifest.get("volumes") or {}).items():
        leaves = int(v_info.get("total_leaves", 0))
        if leaves > 0:
            vol_dir = root / "pages" / f"v{vol_key}"
            assert vol_dir.exists(), f"Missing WebP directory: {vol_dir}"
            for leaf in range(leaves):
                wp = vol_dir / f"{leaf:04d}.webp"
                assert wp.exists(), f"Missing WebP leaf: {wp}"

    print(
        f"Data integrity verification PASSED ({len(letters)} letters, {total_entries} entries, "
        f"{col['metrics']['digitized_pages']} digitized flipbook pages)."
    )


if __name__ == "__main__":
    test_data()
