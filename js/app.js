/**
 * Maktabah Maftoohah — Kamus Al-Munawwir Zero-Build ES6 Dictionary Reader
 */

import { escapeHtml, highlightHtml, matchesEntry, normalizeArabic } from './search-utils.js';

const PAGE_BATCH = 20;

const UI = {
  ms: {
    viewEntries: 'Kamus & Carian',
    viewLetters: 'Indeks 28 Huruf',
    viewSchema: 'Sumber & Skema',
    searchPlaceholder: 'Cari kalimah Arab (tanpa baris) atau makna Indonesia/Melayu...',
    searchBtn: 'Cari Kamus',
    fontLabel: 'Saiz Arab:',
    rootLabel: 'Akar Kata:',
    wazanLabel: 'Wazan:',
    pluralLabel: 'Jamak:',
    pageEvidence: '📖 Buka Flipbook Bukti',
    loadMore: 'Muatkan Halaman Seterusnya',
    pagesCount: 'halaman',
    searchMatches: 'padanan ditemui merentasi 1,595 halaman',
    ocrNotice: 'Transkrip OCR Halaman Asal (sila semak imbasan asal melalui Flipbook untuk bacaan muktamad)',
    noMatches: 'Tiada padanan ditemui untuk carian ini.',
    provenanceTitle: 'Keaslian Naskhah & Rujukan Ilmiah',
    provenanceEdition: 'Edisi Rujukan Utama: Kamus Al-Munawwir Arab–Indonesia Terlengkap oleh K.H. Ahmad Warson Munawwir (Pustaka Progressif, Surabaya, Cetakan 1984 / Edisi Semakan 1997 — 1,595 halaman).',
    provenancePolicy: 'Dasar Integriti: Tiada teks dijana AI. Setiap halaman memelihara imbasan WebP asli serta indeks OCR Arab–Indonesia daripada edisi bercetak muktabar.'
  },
  en: {
    viewEntries: 'Dictionary & Search',
    viewLetters: '28-Letter Index',
    viewSchema: 'Provenance & Schema',
    searchPlaceholder: 'Search Arabic word (diacritic-insensitive) or Indonesian/Malay meaning...',
    searchBtn: 'Search Dictionary',
    fontLabel: 'Arabic Size:',
    rootLabel: 'Root:',
    wazanLabel: 'Pattern:',
    pluralLabel: 'Plural:',
    pageEvidence: '📖 Open Evidence Flipbook',
    loadMore: 'Load More Pages',
    pagesCount: 'pages',
    searchMatches: 'matching pages across 1,595 pages',
    ocrNotice: 'Original Page OCR Transcript (verify exact print layout via the RTL Evidence Flipbook)',
    noMatches: 'No matching pages or entries found for this query.',
    provenanceTitle: 'Source Edition & Scholarly Provenance',
    provenanceEdition: 'Primary Reference Edition: Kamus Al-Munawwir Arab–Indonesia Terlengkap by K.H. Ahmad Warson Munawwir (Pustaka Progressif, Surabaya, 1984 / 1997 rev. ed. — 1,595 pages).',
    provenancePolicy: 'Integrity Policy: Zero AI text synthesis. Every page links directly to self-hosted WebP print scans and verified Archive.org OCR indexes.'
  },
  ar: {
    viewEntries: 'القاموس والبحث',
    viewLetters: 'فهرس الحروف الهجائية',
    viewSchema: 'المصدر والبنية',
    searchPlaceholder: 'ابحث عن الكلمة العربية (دون تشكيل) أو المعنى الإندونيسي...',
    searchBtn: 'بحث في القاموس',
    fontLabel: 'حجم الخط:',
    rootLabel: 'الجذر:',
    wazanLabel: 'الوزن:',
    pluralLabel: 'الجمع:',
    pageEvidence: '📖 فتح متصفح التوثيق',
    loadMore: 'عرض المزيد من الصفحات',
    pagesCount: 'صفحة',
    searchMatches: 'صفحة مطابقة',
    ocrNotice: 'نص التعرف الضوئي للصفحة (يرجى مراجعة صورة الصفحة الأصلية في المتصفح)',
    noMatches: 'لم يتم العثور على نتائج مطابقة.',
    provenanceTitle: 'توثيق الطبعة والأمانة العلمية',
    provenanceEdition: 'الطبعة المعتمدة: قاموس المنوّر (عربي – إندونيسي) تأليف الشيخ أحمد ورسون منوّر (١٥٩٥ صفحة).',
    provenancePolicy: 'سياسة التوثيق: لا يُنشأ أي نص آلياً، وترتبط كل صفحة مباشرة بصورة الطبعة المطبوعة الأصلية.'
  }
};

class KamusApp {
  constructor() {
    this.lang = localStorage.getItem('km_lang') || 'ms';
    this.theme = localStorage.getItem('km_theme') || 'light';
    this.arabicScale = parseFloat(localStorage.getItem('km_ar_scale') || '1') || 1;
    this.view = 'entries';
    this.selectedLetter = 1;
    this.query = '';
    this.visibleLimit = PAGE_BATCH;
    this.collection = null;
    this.letterCache = new Map();

    this.contentView = document.getElementById('contentView');
    this.letterStrip = document.getElementById('letterStrip');
    this.provenanceCard = document.getElementById('provenanceCard');
    this.searchInput = document.getElementById('searchInput');
    this.searchClear = document.getElementById('searchClear');
  }

  t(key) {
    return UI[this.lang]?.[key] || UI.ms[key] || key;
  }

  async init() {
    this.parseUrlParams();
    this.applyTheme();
    this.applyArabicScale();
    this.registerServiceWorker();
    this.bindEvents();

    try {
      const resp = await fetch('./data/collection.json');
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      this.collection = await resp.json();
    } catch (err) {
      this.contentView.innerHTML = `<div class="readiness-card"><h3>Error</h3><p>${escapeHtml(err.message)}</p></div>`;
      return;
    }

    this.applyLanguage();
    this.renderLetterStrip();
    this.renderProvenance();
    await this.renderView();
  }

  parseUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const l = params.get('lang');
    if (l && ['ms', 'en', 'ar'].includes(l.toLowerCase())) {
      this.lang = l.toLowerCase();
      localStorage.setItem('km_lang', this.lang);
    }
    const th = params.get('theme');
    if (th && ['light', 'dark'].includes(th.toLowerCase())) {
      this.theme = th.toLowerCase();
      localStorage.setItem('km_theme', this.theme);
    }
    const letter = parseInt(params.get('letter'), 10);
    if (!isNaN(letter) && letter >= 1 && letter <= 28) {
      this.selectedLetter = letter;
    }
    const q = params.get('q') || params.get('search');
    if (q) {
      this.query = q.trim();
      if (this.searchInput) this.searchInput.value = this.query;
      if (this.searchClear) this.searchClear.style.display = 'block';
    }
    const v = params.get('view');
    if (v && ['entries', 'letters', 'schema'].includes(v)) {
      this.view = v;
    }
  }

  applyTheme() {
    document.body.setAttribute('data-theme', this.theme);
    const btn = document.getElementById('themeToggle');
    if (btn) btn.textContent = this.theme === 'dark' ? '☀️' : '🌙';
  }

  applyArabicScale() {
    document.documentElement.style.setProperty('--arabic-scale', String(this.arabicScale));
  }

  applyLanguage() {
    document.documentElement.lang = this.lang;
    const langBtn = document.getElementById('langToggle');
    if (langBtn) langBtn.textContent = this.lang.toUpperCase();
    if (this.searchInput) this.searchInput.placeholder = this.t('searchPlaceholder');

    const map = [
      ['#viewEntriesBtn .btn-label', 'viewEntries'],
      ['#viewLettersBtn .btn-label', 'viewLetters'],
      ['#viewSchemaBtn .btn-label', 'viewSchema'],
      ['#deepSearchBtn .btn-label', 'searchBtn'],
      ['#fontLabel', 'fontLabel']
    ];
    for (const [sel, key] of map) {
      const el = document.querySelector(sel);
      if (el) el.textContent = this.t(key);
    }
  }

  registerServiceWorker() {
    if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  bindEvents() {
    document.getElementById('themeToggle')?.addEventListener('click', () => {
      this.theme = this.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('km_theme', this.theme);
      this.applyTheme();
    });

    document.getElementById('langToggle')?.addEventListener('click', () => {
      this.lang = this.lang === 'ms' ? 'en' : (this.lang === 'en' ? 'ar' : 'ms');
      localStorage.setItem('km_lang', this.lang);
      this.applyLanguage();
      this.renderProvenance();
      this.renderView();
    });

    document.getElementById('fontDecBtn')?.addEventListener('click', () => {
      this.arabicScale = Math.max(0.8, +(this.arabicScale - 0.1).toFixed(2));
      localStorage.setItem('km_ar_scale', String(this.arabicScale));
      this.applyArabicScale();
    });
    document.getElementById('fontResetBtn')?.addEventListener('click', () => {
      this.arabicScale = 1;
      localStorage.setItem('km_ar_scale', '1');
      this.applyArabicScale();
    });
    document.getElementById('fontIncBtn')?.addEventListener('click', () => {
      this.arabicScale = Math.min(1.6, +(this.arabicScale + 0.1).toFixed(2));
      localStorage.setItem('km_ar_scale', String(this.arabicScale));
      this.applyArabicScale();
    });

    const tabBtns = {
      entries: document.getElementById('viewEntriesBtn'),
      letters: document.getElementById('viewLettersBtn'),
      schema: document.getElementById('viewSchemaBtn')
    };
    Object.entries(tabBtns).forEach(([key, btn]) => {
      btn?.addEventListener('click', () => {
        this.view = key;
        Object.entries(tabBtns).forEach(([k, b]) => {
          b?.classList.toggle('active', k === key);
          b?.setAttribute('aria-selected', String(k === key));
        });
        this.renderView();
      });
    });

    let searchTimer = null;
    this.searchInput?.addEventListener('input', (e) => {
      this.query = e.target.value.trim();
      this.visibleLimit = PAGE_BATCH;
      if (this.searchClear) this.searchClear.style.display = this.query ? 'block' : 'none';
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        if (this.view === 'entries') this.renderView();
      }, 180);
    });

    this.searchInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        this.view = 'entries';
        this.visibleLimit = PAGE_BATCH;
        this.renderView();
      }
    });

    document.getElementById('deepSearchBtn')?.addEventListener('click', () => {
      this.view = 'entries';
      this.visibleLimit = PAGE_BATCH;
      this.renderView();
    });

    this.searchClear?.addEventListener('click', () => {
      if (this.searchInput) this.searchInput.value = '';
      this.query = '';
      this.visibleLimit = PAGE_BATCH;
      this.searchClear.style.display = 'none';
      this.renderView();
    });
  }

  renderLetterStrip() {
    if (!this.letterStrip || !this.collection?.letters) return;
    this.letterStrip.innerHTML = this.collection.letters.map(lt => `
      <button
        type="button"
        class="letter-pill ${lt.order === this.selectedLetter ? 'active' : ''}"
        data-letter="${lt.order}"
        title="${escapeHtml(`${lt.name_ar} — ${lt.name_ms} (Hlm. ${lt.page_span?.start_page || '?'}–${lt.page_span?.end_page || '?'})`)}"
      >${escapeHtml(lt.letter_ar)}</button>
    `).join('');

    this.letterStrip.querySelectorAll('.letter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        this.selectedLetter = parseInt(btn.getAttribute('data-letter'), 10);
        this.view = 'entries';
        this.visibleLimit = PAGE_BATCH;
        this.renderLetterStrip();
        this.renderView();
      });
    });
  }

  async loadLetterData(order) {
    if (this.letterCache.has(order)) return this.letterCache.get(order);
    const num = String(order).padStart(2, '0');
    const resp = await fetch(`./data/letters/${num}.json`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    this.letterCache.set(order, data);
    return data;
  }

  matchesPage(pageObj, query) {
    const q = normalizeArabic(query).trim();
    if (!q) return true;
    return (
      normalizeArabic(pageObj.arabic_text || '').includes(q) ||
      normalizeArabic(pageObj.bilingual_text || '').includes(q) ||
      normalizeArabic((pageObj.guide_words || []).join(' ')).includes(q)
    );
  }

  async renderView() {
    if (!this.contentView || !this.collection) return;
    if (this.view === 'letters') {
      this.renderLettersGrid();
      return;
    }
    if (this.view === 'schema') {
      this.renderSchemaGuide();
      return;
    }

    const activeMeta = this.collection.letters.find(l => l.order === this.selectedLetter);
    let entries = [];
    let pages = [];

    if (this.query) {
      this.contentView.innerHTML = `<p class="loading-state">Searching...</p>`;
      const allLetters = await Promise.all(
        this.collection.letters.map(lt => this.loadLetterData(lt.order))
      );
      for (const d of allLetters) {
        for (const e of d.entries || []) {
          if (matchesEntry(e, this.query)) entries.push(e);
        }
        for (const p of d.pages || []) {
          if (this.matchesPage(p, this.query)) pages.push({ ...p, letter_ar: d.letter_ar, name_ms: d.name_ms });
        }
      }
    } else {
      const letterData = await this.loadLetterData(this.selectedLetter);
      entries = letterData.entries || [];
      pages = (letterData.pages || []).map(p => ({
        ...p,
        letter_ar: letterData.letter_ar,
        name_ms: letterData.name_ms
      }));
    }

    if (entries.length === 0 && pages.length === 0) {
      this.contentView.innerHTML = `<article class="readiness-card"><p>${escapeHtml(this.t('noMatches'))}</p></article>`;
      return;
    }

    const headerBanner = this.query
      ? `<div class="section-banner"><strong>${pages.length + entries.length}</strong> ${escapeHtml(this.t('searchMatches'))}</div>`
      : `<div class="section-banner">
          <span class="banner-letter" lang="ar" dir="rtl">${escapeHtml(activeMeta.letter_ar)}</span>
          <strong>${escapeHtml(`${activeMeta.name_ms} (${activeMeta.name_ar})`)}</strong>
          · Hlm. ${activeMeta.page_span?.start_page}–${activeMeta.page_span?.end_page} (${pages.length} ${escapeHtml(this.t('pagesCount'))})
         </div>`;

    const entriesHtml = entries.map(e => this.renderEntryCard(e)).join('');
    const shownPages = pages.slice(0, this.visibleLimit);
    const pagesHtml = shownPages.map(p => this.renderPageCard(p)).join('');
    const moreBtn = pages.length > this.visibleLimit
      ? `<div class="load-more-wrap"><button id="loadMoreBtn" class="btn-primary">${escapeHtml(this.t('loadMore'))} (${shownPages.length} / ${pages.length})</button></div>`
      : '';

    this.contentView.innerHTML = `
      ${headerBanner}
      <div class="entries-grid">${entriesHtml}${pagesHtml}</div>
      ${moreBtn}
    `;

    document.getElementById('loadMoreBtn')?.addEventListener('click', () => {
      this.visibleLimit += PAGE_BATCH;
      this.renderView();
    });
  }

  renderPageCard(p) {
    const guides = (p.guide_words || []).join(' · ');
    const arSnippet = (p.arabic_text || '').slice(0, 420);
    const biSnippet = (p.bilingual_text || '').slice(0, 520);
    return `
      <article class="entry-card">
        <div class="entry-header">
          <div>
            <span class="entry-badge">Hlm. ${p.page}</span>
            ${p.letter_ar ? `<span class="entry-badge entry-badge-ar" lang="ar" dir="rtl">${escapeHtml(p.letter_ar)} — ${escapeHtml(p.name_ms || '')}</span>` : ''}
            ${guides ? `<span class="entry-badge entry-badge-ar" lang="ar" dir="rtl">${highlightHtml(guides, this.query)}</span>` : ''}
          </div>
          <a href="${escapeHtml(p.flipbook_url || `./flipbook.html?vol=1&page=${p.page}`)}" class="btn-primary" style="text-decoration:none;">
            ${escapeHtml(this.t('pageEvidence'))} (${p.page})
          </a>
        </div>
        <div class="ocr-columns">
          <div class="ocr-box ocr-ar" lang="ar" dir="rtl">${highlightHtml(arSnippet, this.query)}${(p.arabic_text || '').length > 420 ? '…' : ''}</div>
          <div class="ocr-box ocr-bi">${highlightHtml(biSnippet, this.query)}${(p.bilingual_text || '').length > 520 ? '…' : ''}</div>
        </div>
        <div class="entry-footer">
          <span>${escapeHtml(this.t('ocrNotice'))}</span>
          <span>Leaf #${p.leaf}</span>
        </div>
      </article>
    `;
  }

  renderEntryCard(entry) {
    const pageNum = entry.page_ref?.page;
    const flipbookHref = pageNum ? `./flipbook.html?vol=1&page=${pageNum}` : './flipbook.html';
    const sensesHtml = (entry.senses || []).map(s => `
      <li>
        <div class="entry-sense-id">${highlightHtml(s.meaning_id || '', this.query)}</div>
        ${s.meaning_ms ? `<div class="entry-sense-sub"><strong>MS:</strong> ${highlightHtml(s.meaning_ms, this.query)}</div>` : ''}
        ${s.meaning_en ? `<div class="entry-sense-sub"><strong>EN:</strong> ${highlightHtml(s.meaning_en, this.query)}</div>` : ''}
      </li>
    `).join('');

    return `
      <article class="entry-card">
        <div class="entry-header">
          <div class="entry-headword" lang="ar" dir="rtl">${highlightHtml(entry.headword, this.query)}</div>
          <div class="entry-badges">
            ${entry.root_ar ? `<span class="entry-badge entry-badge-ar" lang="ar" dir="rtl">${escapeHtml(this.t('rootLabel'))} ${highlightHtml(entry.root_ar, this.query)}</span>` : ''}
            ${entry.pos ? `<span class="entry-badge">${escapeHtml(entry.pos)}</span>` : ''}
            ${entry.wazan ? `<span class="entry-badge">${escapeHtml(this.t('wazanLabel'))} ${escapeHtml(entry.wazan)}</span>` : ''}
            ${entry.plural_ar ? `<span class="entry-badge entry-badge-ar" lang="ar" dir="rtl">${escapeHtml(this.t('pluralLabel'))} ${escapeHtml(entry.plural_ar)}</span>` : ''}
          </div>
        </div>
        <ol class="entry-senses">${sensesHtml}</ol>
        <div class="entry-footer">
          <span>${pageNum ? `Hlm. ${pageNum}` : 'Kamus Al-Munawwir'}</span>
          <a href="${escapeHtml(flipbookHref)}" class="btn-pill" style="text-decoration:none;">${escapeHtml(this.t('pageEvidence'))}</a>
        </div>
      </article>
    `;
  }

  renderLettersGrid() {
    this.contentView.innerHTML = `
      <div class="letters-grid">
        ${this.collection.letters.map(lt => `
          <div class="letter-card" data-letter="${lt.order}" role="button" tabindex="0">
            <div class="letter-card-glyph" lang="ar" dir="rtl">${escapeHtml(lt.letter_ar)}</div>
            <div class="letter-card-title">${String(lt.order).padStart(2, '0')}. ${escapeHtml(lt.name_ms)} (${escapeHtml(lt.name_ar)})</div>
            <div class="letter-card-meta">Hlm. ${lt.page_span?.start_page}–${lt.page_span?.end_page} · ${lt.page_count || 0} ${escapeHtml(this.t('pagesCount'))}</div>
          </div>
        `).join('')}
      </div>
    `;

    this.contentView.querySelectorAll('.letter-card').forEach(card => {
      const openLetter = () => {
        this.selectedLetter = parseInt(card.getAttribute('data-letter'), 10);
        this.view = 'entries';
        this.visibleLimit = PAGE_BATCH;
        this.renderLetterStrip();
        this.renderView();
      };
      card.addEventListener('click', openLetter);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') openLetter();
      });
    });
  }

  renderSchemaGuide() {
    this.contentView.innerHTML = `
      <article class="readiness-card">
        <h3>${escapeHtml(this.t('provenanceTitle'))}</h3>
        <p>${escapeHtml(this.t('provenanceEdition'))}</p>
        <p>${escapeHtml(this.t('provenancePolicy'))}</p>
        <pre class="readiness-code">{
  "volume": 1,
  "page": 995,
  "leaf": 994,
  "guide_words": ["غين", "أغبطت"],
  "ocr_status": "ocr_raw",
  "scan_image_url": "./pages/v1/0994.webp",
  "flipbook_url": "./flipbook.html?vol=1&page=995&leaf=994"
}</pre>
      </article>
    `;
  }

  renderProvenance() {
    if (!this.provenanceCard) return;
    this.provenanceCard.innerHTML = `
      <h3>📜 ${escapeHtml(this.t('provenanceTitle'))}</h3>
      <p>${escapeHtml(this.t('provenanceEdition'))}</p>
      <p>${escapeHtml(this.t('provenancePolicy'))}</p>
    `;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new KamusApp().init();
});
