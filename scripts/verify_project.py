#!/usr/bin/env python3
"""Project structure, encoding, subpath, sitemap, and invariant verification for kamus-al-munawwir."""
import os
import xml.etree.ElementTree as ET
from pathlib import Path

TEXT_EXTS = {".json", ".js", ".mjs", ".css", ".html", ".py", ".md", ".xml", ".txt", ".webmanifest", ".yml"}
BASE_URL = "https://maktabah-maftoohah.github.io/kamus-al-munawwir"


def test_project():
    root = Path(__file__).resolve().parent.parent
    required = [
        "index.html",
        "flipbook.html",
        "404.html",
        "AGENTS.md",
        "README.md",
        ".nojekyll",
        ".gitignore",
        ".vscode/launch.json",
        ".vscode/tasks.json",
        "manifest.webmanifest",
        "opensearch.xml",
        "sw.js",
        "icon.svg",
        "robots.txt",
        "sitemap.xml",
        "llms.txt",
        "css/main.css",
        "css/flipbook.css",
        "css/fonts.css",
        "fonts/amiri-arabic-400.woff2",
        "fonts/amiri-arabic-700.woff2",
        "fonts/amiri-latin-400.woff2",
        "fonts/inter-latin-400.woff2",
        "fonts/inter-latin-600.woff2",
        "fonts/inter-latin-700.woff2",
        "assets/icon-192.png",
        "assets/icon-512.png",
        "assets/icon-maskable-512.png",
        "assets/og-cover.png",
        "js/app.js",
        "js/flipbook.js",
        "js/search-utils.js",
        "data/collection.json",
        "data/search-index.json",
        "data/flipbook-manifest.json",
    ]
    for rel in required:
        assert (root / rel).exists(), f"Missing required file: {rel}"

    for i in range(1, 29):
        assert (root / "huruf" / str(i) / "index.html").exists(), f"Missing static SEO page: huruf/{i}/index.html"

    tree = ET.parse(root / "sitemap.xml")
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    locs = [el.text.strip() for el in tree.findall(".//sm:loc", ns) if el.text]
    assert len(locs) == 30, f"Expected 30 URLs in sitemap.xml, got {len(locs)}"
    for loc in locs:
        assert loc.startswith(BASE_URL + "/"), f"Unexpected sitemap loc: {loc}"
        rel_url = loc[len(BASE_URL) + 1:].strip("/")
        if not rel_url:
            target = root / "index.html"
        elif rel_url.endswith(".html"):
            target = root / rel_url
        else:
            target = root / rel_url / "index.html"
        assert target.exists(), f"Sitemap URL missing file on disk: {loc} -> {target}"

    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in (".git", "__pycache__", "node_modules", "scratch", "pdf")]
        for fn in filenames:
            fp = Path(dirpath) / fn
            ext = fp.suffix.lower()
            if ext not in TEXT_EXTS:
                continue
            raw = fp.read_bytes()
            assert not raw.startswith(b"\xef\xbb\xbf"), f"UTF-8 BOM detected in {fp}"
            txt = raw.decode("utf-8")
            if ext in {".html", ".js"}:
                low = txt.lower()
                assert "github.com/maktabah-maftoohah" not in low, f"Forbidden GitHub repo link in {fp}"
                assert 'href="https://github.com' not in low, f"Forbidden GitHub link in {fp}"
                for idx, line in enumerate(txt.splitlines(), 1):
                    if ('href="/' in line or 'src="/' in line or "fetch('/" in line or 'fetch("/' in line) and "//" not in line and "http" not in line:
                        raise AssertionError(f"Absolute root path in {fp}:{idx}: {line.strip()}")

    print("Project structure & invariant verification PASSED for kamus-al-munawwir.")


if __name__ == "__main__":
    test_project()
