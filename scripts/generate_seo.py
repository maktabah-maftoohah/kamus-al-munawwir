#!/usr/bin/env python3
"""Generate static SEO letter pages (huruf/1..28/index.html), sitemap.xml, robots.txt, and llms.txt."""
import html
import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE_URL = "https://maktabah-maftoohah.github.io/kamus-al-munawwir"
TODAY = datetime.now(timezone.utc).strftime("%Y-%m-%d")

AI_BOTS = [
    "Googlebot",
    "Bingbot",
    "GPTBot",
    "ChatGPT-User",
    "ClaudeBot",
    "PerplexityBot",
    "Google-Extended",
    "Applebot-Extended",
]


def generate():
    col = json.loads((ROOT / "data" / "collection.json").read_text(encoding="utf-8"))
    letters = col.get("letters", [])

    # 1. robots.txt
    lines = ["User-agent: *", "Allow: /", "", "# Dedicated AI & Web Search Crawlers"]
    for bot in AI_BOTS:
        lines.append(f"User-agent: {bot}\nAllow: /\n")
    lines.extend([
        "# Sitemaps",
        f"Sitemap: {BASE_URL}/sitemap.xml",
        "",
        f"llms.txt: {BASE_URL}/llms.txt",
    ])
    (ROOT / "robots.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")

    # 2. Static letter pages + sitemap URLs
    urls = [
        {
            "loc": f"{BASE_URL}/",
            "ms": f"{BASE_URL}/?lang=ms",
            "en": f"{BASE_URL}/?lang=en",
            "ar": f"{BASE_URL}/?lang=ar",
            "changefreq": "weekly",
            "priority": "1.0",
        },
        {
            "loc": f"{BASE_URL}/flipbook.html",
            "ms": f"{BASE_URL}/flipbook.html?lang=ms",
            "en": f"{BASE_URL}/flipbook.html?lang=en",
            "ar": f"{BASE_URL}/flipbook.html?lang=ar",
            "changefreq": "weekly",
            "priority": "0.9",
        },
    ]

    llms_lines = [
        "# Maktabah Maftoohah — Kamus Al-Munawwir (قاموس المنوّر)",
        "> Author: K.H. Ahmad Warson Munawwir (1934–2013 CE)",
        "> Edition: Kamus Al-Munawwir Arab–Indonesia Terlengkap (Pustaka Progressif, Surabaya, 1984 / 1997)",
        "> Scope: 28 Hijaiyah letter sections (أ–ي), zero-build offline dictionary + RTL Evidence Flipbook",
        "",
        "## Hijaiyah Letter Sections",
    ]

    for lt in letters:
        ord_num = lt["order"]
        glyph = lt["letter_ar"]
        name_ar = lt["name_ar"]
        name_ms = lt["name_ms"]
        name_en = lt["name_en"]
        out_dir = ROOT / "huruf" / str(ord_num)
        out_dir.mkdir(parents=True, exist_ok=True)

        canonical = f"{BASE_URL}/huruf/{ord_num}/"
        title = f"Huruf {name_ms} ({glyph} — {name_ar}) | Kamus Al-Munawwir — Maktabah Maftoohah"
        desc = f"Bahagian huruf {name_ms} ({glyph} / {name_ar}) dalam Kamus Al-Munawwir Arab–Indonesia/Melayu oleh K.H. Ahmad Warson Munawwir."

        page_html = f"""<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{html.escape(title)}</title>
  <meta name="description" content="{html.escape(desc)}">
  <link rel="canonical" href="{html.escape(canonical)}">
  <link rel="alternate" hreflang="ms" href="{html.escape(BASE_URL)}/?letter={ord_num}&amp;lang=ms">
  <link rel="alternate" hreflang="en" href="{html.escape(BASE_URL)}/?letter={ord_num}&amp;lang=en">
  <link rel="alternate" hreflang="ar" href="{html.escape(BASE_URL)}/?letter={ord_num}&amp;lang=ar">
  <link rel="alternate" hreflang="x-default" href="{html.escape(canonical)}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="{html.escape(title)}">
  <meta property="og:description" content="{html.escape(desc)}">
  <meta property="og:url" content="{html.escape(canonical)}">
  <meta property="og:image" content="{html.escape(BASE_URL)}/assets/og-cover.png">
  <script>
    (function() {{
      var qs = window.location.search;
      var sep = qs ? qs + '&' : '?';
      window.location.replace('../../index.html' + sep + 'letter={ord_num}');
    }})();
  </script>
</head>
<body>
  <main>
    <h1>{html.escape(title)}</h1>
    <p lang="ar" dir="rtl">{html.escape(glyph)} — {html.escape(name_ar)}</p>
    <p>{html.escape(desc)}</p>
    <p><a href="../../index.html?letter={ord_num}">Buka Bahagian Huruf {html.escape(name_ms)} ({html.escape(name_en)})</a></p>
  </main>
</body>
</html>
"""
        (out_dir / "index.html").write_text(page_html, encoding="utf-8")
        urls.append({
            "loc": canonical,
            "ms": f"{BASE_URL}/?letter={ord_num}&amp;lang=ms",
            "en": f"{BASE_URL}/?letter={ord_num}&amp;lang=en",
            "ar": f"{BASE_URL}/?letter={ord_num}&amp;lang=ar",
            "changefreq": "monthly",
            "priority": "0.8",
        })
        llms_lines.append(f"- [Huruf {name_ms} ({glyph} — {name_ar})]({canonical}): {lt.get('entry_count', 0)} entries")

    llms_lines.extend([
        "",
        "## Machine Endpoints",
        f"- Collection Metadata: {BASE_URL}/data/collection.json",
        f"- Search Index: {BASE_URL}/data/search-index.json",
        f"- Flipbook Manifest: {BASE_URL}/data/flipbook-manifest.json",
        f"- RTL Evidence Flipbook: {BASE_URL}/flipbook.html",
        f"- Sitemap: {BASE_URL}/sitemap.xml",
    ])
    (ROOT / "llms.txt").write_text("\n".join(llms_lines) + "\n", encoding="utf-8")

    sm_lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
        '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ]
    for u in urls:
        sm_lines.extend([
            "  <url>",
            f"    <loc>{html.escape(u['loc'])}</loc>",
            f'    <xhtml:link rel="alternate" hreflang="ms" href="{u["ms"]}" />',
            f'    <xhtml:link rel="alternate" hreflang="en" href="{u["en"]}" />',
            f'    <xhtml:link rel="alternate" hreflang="ar" href="{u["ar"]}" />',
            f'    <xhtml:link rel="alternate" hreflang="x-default" href="{html.escape(u["loc"])}" />',
            f"    <lastmod>{TODAY}</lastmod>",
            f"    <changefreq>{u['changefreq']}</changefreq>",
            f"    <priority>{u['priority']}</priority>",
            "  </url>",
        ])
    sm_lines.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(sm_lines) + "\n", encoding="utf-8")
    print(f"[OK] Generated SEO assets: {len(urls)} URLs, 28 static huruf pages, robots.txt, llms.txt.")


if __name__ == "__main__":
    generate()
