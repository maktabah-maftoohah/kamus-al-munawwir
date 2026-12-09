/**
 * Maktabah Maftoohah — Kamus Al-Munawwir Zero-Build ES6 Dictionary Reader
 */

import { escapeHtml, highlightHtml, matchesEntry } from './search-utils.js';

const UI = {
  ms: {
    viewEntries: 'Entri & Carian',
    viewLetters: 'Indeks 28 Huruf',
    viewSchema: 'Sumber & Skema',
    searchPlaceholder: 'Cari entri Arab (tanpa baris), akar kata, atau makna Indonesia/Melayu...',
    searchBtn: 'Cari Kamus',
    fontLabel: 'Saiz Arab:',
    allLetters: 'Semua',
    rootLabel: 'Akar Kata:',
    posLabel: 'Golongan:',
    wazanLabel: 'Wazan:',
    pluralLabel: 'Jamak:',
    pageEvidence: '📖 Bukti Halaman',
    noEntriesTitle: 'Korpus Entri Menunggu Pengimportan Naskhah Bercetak Muktabar',
    noEntriesDesc: 'Selaras dengan Piagam Integriti Teks Maktabah Maftoohah, tiada entri kamus dijana atau disintesis oleh AI. Struktur 28 huruf Hijaiyah, skema JSON, enjin carian Arab tanpa baris, dan pemapar flipbook bukti halaman telah siap digunakan sebaik sahaja teks atau imbasan sah Kamus Al-Munawwir diimport.',
    entriesCount: 'entri',
    provenanceTitle: 'Keaslian Naskhah & Rujukan Ilmiah',
    provenanceEdition: 'Edisi Rujukan Utama: Kamus Al-Munawwir Arab–Indonesia Terlengkap oleh K.H. Ahmad Warson Munawwir (Pustaka Progressif, Surabaya, Cetakan 1984 / Edisi Semakan 1997).',
    provenancePolicy: 'Dasar Integriti: Setiap entri memelihara baris (tashkeel), akar kata (jadhr), dan takrif asal edisi bercetak tanpa tokok tambah automatik, berpautan terus ke imbasan halaman flipbook RTL.'
  },
  en: {
    viewEntries: 'Entries & Search',
    viewLetters: '28-Letter Index',
    viewSchema: 'Provenance & Schema',
    searchPlaceholder: 'Search Arabic headword (diacritic-insensitive), root, or Indonesian/Malay gloss...',
    searchBtn: 'Search Dictionary',
    fontLabel: 'Arabic Size:',
    allLetters: 'All',
    rootLabel: 'Root:',
    posLabel: 'POS:',
    wazanLabel: 'Pattern:',
    pluralLabel: 'Plural:',
    pageEvidence: '📖 Page Evidence',
    noEntriesTitle: 'Dictionary Corpus Awaiting Verified Printed Edition Ingestion',
    noEntriesDesc: 'In strict accordance with the Maktabah Maftoohah Sacred & Scholarly Text Integrity Charter, no dictionary entries are synthesized or AI-generated. The 28-letter Hijaiyah index, JSON schema, diacritic-insensitive Arabic search engine, and RTL flipbook evidence viewer are ready for verified Kamus Al-Munawwir data.',
    entriesCount: 'entries',
    provenanceTitle: 'Source Edition & Scholarly Provenance',
    provenanceEdition: 'Primary Reference Edition: Kamus Al-Munawwir Arab–Indonesia Terlengkap by K.H. Ahmad Warson Munawwir (Pustaka Progressif, Surabaya, 1984 / 1997 rev. ed.).',
    provenancePolicy: 'Integrity Policy: Every entry preserves authentic Arabic vocalization (tashkeel), root (jadhr), and printed definitions verbatim, cross-linked to the self-hosted RTL evidence flipbook.'
  },
  ar: {
    viewEntries: 'المداخل والبحث',
    viewLetters: 'فهرس الحروف الهجائية',
    viewSchema: 'المصدر والبنية',
    searchPlaceholder: 'ابحث عن الكلمة العربية (دون تشكيل) أو الجذر أو المعنى...',
    searchBtn: 'بحث في القاموس',
    fontLabel: 'حجم الخط:',
    allLetters: 'الكل',
    rootLabel: 'الجذر:',
    posLabel: 'النوع:',
    wazanLabel: 'الوزن:',
    pluralLabel: 'الجمع:',
    pageEvidence: '📖 صورة الصفحة',
    noEntriesTitle: 'المدونة اللغوية بانتظار استيراد الطبعة المطبوعة الموثقة',
    noEntriesDesc: 'التزاماً بميثاق الأمانة العلمية في المكتبة المفتوحة، لا تُنشأ أي مداخل لغوية آلياً. الفهرس الهجائي لـ ٢٨ حرفاً ومحرك البحث العربي ومتصفح الصفحات المطبوعة جاهزة للاستيراد الموثق من قاموس المنوّر.',
    entriesCount: 'مدخل',
    provenanceTitle: 'توثيق الطبعة والأمانة العلمية',
    provenanceEdition: 'الطبعة المعتمدة: قاموس المنوّر (عربي – إندونيسي) تأليف الشيخ أحمد ورسون منوّر.',
    provenancePolicy: 'سياسة التوثيق: يُحفظ التشكيل والجذر والتعريف كما ورد في الطبعة المعتمدة مع الربط المباشر بصورة الصفحة في متصفح التوثيق.'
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

    this.searchInput?.addEventListener('input', (e) => {
      this.query = e.target.value.trim();
      if (this.searchClear) this.searchClear.style.display = this.query ? 'block' : 'none';
      if (this.view === 'entries') this.renderView();
    });

    this.searchInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        this.view = 'entries';
        this.renderView();
      }
    });

    document.getElementById('deepSearchBtn')?.addEventListener('click', () => {
      this.view = 'entries';
      this.renderView();
    });

    this.searchClear?.addEventListener('click', () => {
      if (this.searchInput) this.searchInput.value = '';
      this.query = '';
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
        title="${escapeHtml(`${lt.name_ar} — ${lt.name_ms}`)}"
      >${escapeHtml(lt.letter_ar)}</button>
    `).join('');

    this.letterStrip.querySelectorAll('.letter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        this.selectedLetter = parseInt(btn.getAttribute('data-letter'), 10);
        this.view = 'entries';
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

    const letterData = await this.loadLetterData(this.selectedLetter);
    let entries = letterData.entries || [];

    if (this.query && this.collection.metrics?.total_entries > 0) {
      const allMatches = [];
      for (const lt of this.collection.letters) {
        const d = await this.loadLetterData(lt.order);
        for (const entry of d.entries || []) {
          if (matchesEntry(entry, this.query)) allMatches.push(entry);
        }
      }
      entries = allMatches;
    } else if (this.query) {
      entries = entries.filter(e => matchesEntry(e, this.query));
    }

    if (entries.length === 0) {
      const activeMeta = this.collection.letters.find(l => l.order === this.selectedLetter);
      this.contentView.innerHTML = `
        <article class="readiness-card">
          <h3>${escapeHtml(this.t('noEntriesTitle'))}</h3>
          <p>${escapeHtml(this.t('noEntriesDesc'))}</p>
          <p><strong>${escapeHtml(activeMeta ? `${activeMeta.letter_ar} (${activeMeta.name_ar} / ${activeMeta.name_ms})` : '')}</strong> — 0 ${escapeHtml(this.t('entriesCount'))}</p>
          <pre class="readiness-code">python scripts/build_dataset.py --input raw/munawwir_entries.jsonl
python scripts/convert_pdfs_to_webp.py --width 880 --quality 72</pre>
        </article>
      `;
      return;
    }

    this.contentView.innerHTML = `<div class="entries-grid">${entries.map(e => this.renderEntryCard(e)).join('')}</div>`;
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
            <div class="letter-card-meta">${lt.entry_count || 0} ${escapeHtml(this.t('entriesCount'))}</div>
          </div>
        `).join('')}
      </div>
    `;

    this.contentView.querySelectorAll('.letter-card').forEach(card => {
      const openLetter = () => {
        this.selectedLetter = parseInt(card.getAttribute('data-letter'), 10);
        this.view = 'entries';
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
  "id": "km-01-0001",
  "letter_order": 1,
  "letter_ar": "أ",
  "root_ar": "أ ب د",
  "headword": "أَبَدَ - يَأْبِدُ",
  "pos": "fi'il",
  "senses": [
    { "order": 1, "meaning_id": "...", "meaning_ms": "...", "meaning_en": "..." }
  ],
  "page_ref": { "edition": "pustaka-progressif-1997", "page": 1 }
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
