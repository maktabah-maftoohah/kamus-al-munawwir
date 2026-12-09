#!/usr/bin/env python3
"""
Convert local print PDF(s) (pdf/munawwir1.pdf, optional pdf/munawwir2.pdf) into
compressed, self-hosted WebP page images under pages/v1/ (and pages/v2/).

Output layout:
  pages/v1/0000.webp .. pages/v1/NNNN.webp
  data/flipbook-manifest.json

Requires: PyMuPDF (fitz) and Pillow (PIL).
"""
import argparse
import json
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PDF_DIR = ROOT / "pdf"
PAGES_DIR = ROOT / "pages"
DATA_DIR = ROOT / "data"


def render_volume(vol: int, pdf_path: Path, width: int, quality: int, force: bool, page_offset: int) -> dict:
    import fitz
    from PIL import Image

    out_dir = PAGES_DIR / f"v{vol}"
    out_dir.mkdir(parents=True, exist_ok=True)

    doc = fitz.open(pdf_path)
    total_leaves = len(doc)
    t0 = time.time()
    bytes_total = 0
    converted = 0

    for leaf in range(total_leaves):
        out_path = out_dir / f"{leaf:04d}.webp"
        if out_path.exists() and not force:
            bytes_total += out_path.stat().st_size
            continue

        page = doc[leaf]
        scale = width / page.rect.width
        use_color = leaf < 8 or leaf >= total_leaves - 4
        cs = fitz.csRGB if use_color else fitz.csGRAY
        pix = page.get_pixmap(matrix=fitz.Matrix(scale, scale), colorspace=cs, alpha=False)
        mode = "RGB" if pix.n == 3 else "L"
        img = Image.frombytes(mode, [pix.width, pix.height], pix.samples)
        img.save(out_path, format="WEBP", quality=quality, method=4)
        bytes_total += out_path.stat().st_size
        converted += 1
        if converted % 100 == 0:
            print(f"  v{vol}: {leaf + 1}/{total_leaves} leaves ({bytes_total / (1024 * 1024):.1f} MB, {time.time() - t0:.1f}s)", flush=True)

    doc.close()
    mb = bytes_total / (1024 * 1024)
    print(f"[OK] Vol. {vol}: {total_leaves} WebP leaves ({converted} newly rendered), {mb:.2f} MB in {time.time() - t0:.1f}s")
    return {
        "volume": vol,
        "total_leaves": total_leaves,
        "page_offset": page_offset,
        "dir": f"./pages/v{vol}",
        "total_mb": round(mb, 2),
        "status": "ready",
    }


def main():
    parser = argparse.ArgumentParser(description="Convert Kamus Al-Munawwir PDF(s) to compressed WebP pages.")
    parser.add_argument("--width", type=int, default=880, help="Target pixel width (default: 880)")
    parser.add_argument("--quality", type=int, default=72, help="WebP quality 0-100 (default: 72)")
    parser.add_argument("--page-offset", type=int, default=0, help="Unnumbered front-matter leaves before printed page 1")
    parser.add_argument("--force", action="store_true", help="Re-render existing WebP files")
    args = parser.parse_args()

    pdfs = sorted(PDF_DIR.glob("munawwir*.pdf"))
    if not pdfs:
        raise FileNotFoundError(
            f"No PDFs found in {PDF_DIR}. Place authenticated edition PDF at pdf/munawwir1.pdf before running."
        )

    volumes_info = {}
    for idx, pdf_path in enumerate(pdfs, start=1):
        volumes_info[str(idx)] = render_volume(idx, pdf_path, args.width, args.quality, args.force, args.page_offset)

    manifest = {
        "collection": "kamus-al-munawwir",
        "format": "webp",
        "width": args.width,
        "quality": args.quality,
        "default_edition": "print",
        "editions": [
            {
                "id": "print",
                "label_ms": "Edisi Cetak (Pustaka Progressif 1997)",
                "label_en": "Print Edition (Pustaka Progressif 1997)",
                "label_ar": "الطبعة المطبوعة (مكتبة بروغريسيف ١٩٩٧)",
                "volumes": volumes_info,
            }
        ],
        "volumes": volumes_info,
    }
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    (DATA_DIR / "flipbook-manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print("[DONE] Updated data/flipbook-manifest.json")


if __name__ == "__main__":
    main()
