/**
 * Maktabah Maftoohah — Kamus Al-Munawwir RTL Evidence Flipbook
 * Zero-build ES6 viewer powered by self-hosted WebP page scans (./pages/v{vol}/{leaf4}.webp).
 */

import { escapeHtml, findLetterForPage, scanUrls } from './search-utils.js';

const STRINGS = {
  ms: {
    backText: '← Kamus',
    title: 'Flipbook Kamus Al-Munawwir',
    volShort: 'Jil.',
    volFull: 'Jilid',
    pageShort: 'Hlm.',
    pageFull: 'Halaman',
    leafWord: 'Daun',
    coverLabel: 'Kulit Hadapan',
    jumpPlaceholder: 'Hlm',
    jumpBtn: 'Pergi',
    spreadTwo: '📖 2 Hlm',
    spreadOne: '📄 1 Hlm',
    copyLink: '🔗 Salin Pautan Bukti',
    copied: 'Pautan bukti disalin!',
    evidenceBtn: '📜 Entri & Makna',
    evidenceTitle: 'Entri Kamus & Rujukan Halaman',
    targetBadge: '★ Rujukan Sasaran',
    jumpOutOfRange: 'Halaman di luar julat edisi ini.',
    noIndexedEntries: 'Tiada entri kamus berindeks dipautkan ke halaman ini lagi.',
    awaitingScans: 'Menunggu Imbasan PDF',
    emptyTitle: 'Pemapar Flipbook Bukti Digital Sedia',
    emptyDesc: 'Imbasan halaman WebP belum dijana lagi. Letakkan fail PDF edisi bercetak Kamus Al-Munawwir yang sah di dalam folder pdf/munawwir1.pdf dan jalankan skrip penukaran untuk mengaktifkan paparan imbasan dua halaman RTL.'
  },
  en: {
    backText: '← Dictionary',
    title: 'Kamus Al-Munawwir Flipbook',
    volShort: 'Vol.',
    volFull: 'Volume',
    pageShort: 'p.',
    pageFull: 'Page',
    leafWord: 'Leaf',
    coverLabel: 'Front Cover',
    jumpPlaceholder: 'Page',
    jumpBtn: 'Go',
    spreadTwo: '📖 2 Pages',
    spreadOne: '📄 1 Page',
    copyLink: '🔗 Copy Evidence Link',
    copied: 'Evidence link copied!',
    evidenceBtn: '📜 Entries & Meanings',
    evidenceTitle: 'Indexed Dictionary Entries on Page',
    targetBadge: '★ Target Reference',
    jumpOutOfRange: 'Page is out of range for this edition.',
    noIndexedEntries: 'No indexed dictionary entries linked to this page yet.',
    awaitingScans: 'Awaiting PDF Scans',
    emptyTitle: 'RTL Evidence Flipbook Ready',
    emptyDesc: 'WebP page scans have not been rendered yet. Place an authenticated printed edition PDF at pdf/munawwir1.pdf and run the conversion script to activate two-page RTL spread evidence viewing.'
  },
  ar: {
    backText: '→ القاموس',
    title: 'متصفح قاموس المنوّر',
    volShort: 'ج',
    volFull: 'الجزء',
    pageShort: 'ص',
    pageFull: 'صفحة',
    leafWord: 'ورقة',
    coverLabel: 'الغلاف',
    jumpPlaceholder: 'ص',
    jumpBtn: 'انتقال',
    spreadTwo: '📖 صفحتان',
    spreadOne: '📄 صفحة',
    copyLink: '🔗 نسخ رابط التوثيق',
    copied: 'تم نسخ رابط التوثيق!',
    evidenceBtn: '📜 المداخل والمعاني',
    evidenceTitle: 'المداخل المفهرسة في هذه الصفحة',
    targetBadge: '★ الموضع المقصود',
    jumpOutOfRange: 'رقم الصفحة خارج نطاق هذه الطبعة.',
    noIndexedEntries: 'لا توجد مداخل مفهرسة مرتبطة بهذه الصفحة بعد.',
    awaitingScans: 'بانتظار المسح الضوئي',
    emptyTitle: 'متصفح التوثيق المصور جاهز',
    emptyDesc: 'لم تُولّد صور الصفحات بعد. ضع ملف PDF للطبعة المعتمدة في المسار pdf/munawwir1.pdf وشغّل سكربت التحويل لتفعيل التصفح المزدوج من اليمين إلى اليسار.'
  }
};

class FlipbookApp {
  constructor() {
    this.lang = localStorage.getItem('km_lang') || 'ms';
    this.manifest = null;
    this.collection = null;
    this.letterCache = new Map();

    this.edition = 'print';
    this.volume = 1;
    this.leaf = 0;
    this.targetVol = 1;
    this.targetLeaf = 0;
    this.singleMode = window.innerWidth < 820;
    this.zoom = 100;

    this.fbBackLink = document.getElementById('fbBackLink');
    this.fbBrandText = document.getElementById('fbBrandText');
    this.fbTitle = document.getElementById('fbTitle');
    this.fbPageIndicator = document.getElementById('fbPageIndicator');
    this.fbVolSwitch = document.getElementById('fbVolSwitch');
    this.fbEditionSelect = document.getElementById('fbEditionSelect');
    this.fbSectionSelect = document.getElementById('fbSectionSelect');
    this.fbJumpInput = document.getElementById('fbJumpInput');
    this.fbJumpBtn = document.getElementById('fbJumpBtn');
    this.fbSpreadToggleBtn = document.getElementById('fbSpreadToggleBtn');
    this.fbZoomOutBtn = document.getElementById('fbZoomOutBtn');
    this.fbZoomResetBtn = document.getElementById('fbZoomResetBtn');
    this.fbZoomInBtn = document.getElementById('fbZoomInBtn');
    this.fbCopyLinkBtn = document.getElementById('fbCopyLinkBtn');
    this.fbEvidenceBtn = document.getElementById('fbEvidenceBtn');
    this.fbFullscreenBtn = document.getElementById('fbFullscreenBtn');
    this.fbThemeBtn = document.getElementById('fbThemeBtn');
    this.fbLangBtn = document.getElementById('fbLangBtn');

    this.fbViewport = document.getElementById('fbViewport');
    this.fbEmptyState = document.getElementById('fbEmptyState');
    this.fbEmptyTitle = document.getElementById('fbEmptyTitle');
    this.fbEmptyDesc = document.getElementById('fbEmptyDesc');
    this.fbBook = document.getElementById('fbBook');
    this.fbPageLeft = document.getElementById('fbPageLeft');
    this.fbPageRight = document.getElementById('fbPageRight');
    this.fbSpine = document.getElementById('fbSpine');
    this.fbImgLeft = document.getElementById('fbImgLeft');
    this.fbImgRight = document.getElementById('fbImgRight');
    this.fbCapLeft = document.getElementById('fbCapLeft');
    this.fbCapRight = document.getElementById('fbCapRight');
    this.fbTargetLeft = document.getElementById('fbTargetLeft');
    this.fbTargetRight = document.getElementById('fbTargetRight');
    this.fbPrevBtn = document.getElementById('fbPrevBtn');
    this.fbNextBtn = document.getElementById('fbNextBtn');
    this.fbScrubber = document.getElementById('fbScrubber');
    this.fbScrubberStart = document.getElementById('fbScrubberStart');
    this.fbScrubberEnd = document.getElementById('fbScrubberEnd');
    this.fbScrubberStatus = document.getElementById('fbScrubberStatus');
    this.fbEvidenceDrawer = document.getElementById('fbEvidenceDrawer');
    this.fbEvidenceTitle = document.getElementById('fbEvidenceTitle');
    this.fbEvidenceBody = document.getElementById('fbEvidenceBody');
    this.fbEvidenceCloseBtn = document.getElementById('fbEvidenceCloseBtn');
    this.fbToast = document.getElementById('fbToast');
  }

  t(key) {
    return STRINGS[this.lang]?.[key] || STRINGS.ms[key] || key;
  }

  activeEditionConfig() {
    const eds = this.manifest?.editions;
    if (Array.isArray(eds) && eds.length > 0) {
      return eds.find(e => e.id === this.edition) || eds[0];
    }
    return null;
  }

  volumeConfig(vol = this.volume) {
    const ed = this.activeEditionConfig();
    return ed?.volumes?.[String(vol)] || this.manifest?.volumes?.[String(vol)] || null;
  }

  totalLeaves(vol = this.volume) {
    return this.volumeConfig(vol)?.total_leaves || 0;
  }

  pageOffset(vol = this.volume) {
    return this.volumeConfig(vol)?.page_offset || 0;
  }

  maxLeaf(vol = this.volume) {
    return Math.max(0, this.totalLeaves(vol) - 1);
  }

  leafImageUrl(vol, leaf) {
    const info = this.volumeConfig(vol);
    if (info?.dir) return `${info.dir}/${String(leaf).padStart(4, '0')}.webp`;
    return scanUrls(vol, leaf).image;
  }

  async init() {
    this.setupTheme();
    this.parseUrl();
    this.bindEvents();

    const [manResp, colResp] = await Promise.all([
      fetch('./data/flipbook-manifest.json').catch(() => null),
      fetch('./data/collection.json')
    ]);
    if (manResp && manResp.ok) {
      this.manifest = await manResp.json();
      if (this.manifest.default_edition) this.edition = this.manifest.default_edition;
      const eds = this.manifest?.editions || [];
      if (this.fbEditionSelect && eds.length > 1) {
        this.fbEditionSelect.hidden = false;
        this.fbEditionSelect.innerHTML = eds
          .map(ed => `<option value="${escapeHtml(ed.id)}">${escapeHtml(ed[`label_${this.lang}`] || ed.label_ms)}</option>`)
          .join('');
        this.fbEditionSelect.value = this.edition;
      }
      this.renderVolumeButtons();
    }
    this.collection = await colResp.json();

    this.populateSections();
    this.applyLanguage();
    this.renderSpread();
  }

  parseUrl() {
    const p = new URLSearchParams(window.location.search);
    const lang = p.get('lang');
    if (lang && ['ms', 'en', 'ar'].includes(lang.toLowerCase())) {
      this.lang = lang.toLowerCase();
    }
    const vol = parseInt(p.get('vol'), 10);
    if (!isNaN(vol) && vol >= 1) this.volume = vol;

    const leaf = parseInt(p.get('leaf'), 10);
    const page = parseInt(p.get('page'), 10);
    if (!isNaN(leaf) && leaf >= 0) {
      this.leaf = leaf;
    } else if (!isNaN(page) && page >= 1) {
      this.leaf = page - 1 + this.pageOffset(this.volume);
    }

    this.targetVol = this.volume;
    this.targetLeaf = this.leaf;
  }

  updateUrl() {
    const p = new URLSearchParams();
    if (this.lang !== 'ms') p.set('lang', this.lang);
    p.set('vol', String(this.volume));
    p.set('page', String(Math.max(1, this.leaf + 1 - this.pageOffset())));
    p.set('leaf', String(this.leaf));
    window.history.replaceState({}, '', `${window.location.pathname}?${p.toString()}`);
  }

  setupTheme() {
    const saved = localStorage.getItem('km_theme');
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    document.body.setAttribute('data-theme', theme);
    if (this.fbThemeBtn) this.fbThemeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  }

  renderVolumeButtons() {
    if (!this.fbVolSwitch) return;
    const ed = this.activeEditionConfig();
    const vols = Object.keys(ed?.volumes || this.manifest?.volumes || { '1': {} });
    this.fbVolSwitch.innerHTML = vols
      .map(v => `<button type="button" class="fb-btn fb-vol-btn ${Number(v) === this.volume ? 'active' : ''}" data-vol="${escapeHtml(v)}">${escapeHtml(`${this.t('volShort')} ${v}`)}</button>`)
      .join('');
    this.fbVolSwitch.querySelectorAll('.fb-vol-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const v = parseInt(btn.getAttribute('data-vol'), 10);
        this.goToLeaf(v, 0);
      });
    });
  }

  bindEvents() {
    this.fbThemeBtn?.addEventListener('click', () => {
      const next = document.body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.body.setAttribute('data-theme', next);
      localStorage.setItem('km_theme', next);
      this.fbThemeBtn.textContent = next === 'dark' ? '☀️' : '🌙';
    });

    this.fbLangBtn?.addEventListener('click', () => {
      this.lang = this.lang === 'ms' ? 'en' : (this.lang === 'en' ? 'ar' : 'ms');
      localStorage.setItem('km_lang', this.lang);
      this.populateSections();
      this.renderVolumeButtons();
      this.applyLanguage();
      this.renderSpread();
      if (!this.fbEvidenceDrawer.hidden) this.renderEvidenceDrawer();
    });

    this.fbEditionSelect?.addEventListener('change', (e) => {
      this.edition = e.target.value;
      this.renderVolumeButtons();
      this.renderSpread();
    });

    this.fbSectionSelect?.addEventListener('change', (e) => {
      const ord = parseInt(e.target.value, 10);
      const lt = this.collection?.letters?.find(item => item.order === ord);
      if (lt?.page_span?.start_page) {
        const vol = lt.page_span.volume || 1;
        this.goToLeaf(vol, lt.page_span.start_page - 1 + this.pageOffset(vol), 'next');
      }
    });

    const triggerJump = () => {
      if (this.totalLeaves() === 0) return;
      const page = parseInt(this.fbJumpInput?.value, 10);
      if (isNaN(page) || page < 1) return;
      const lf = page - 1 + this.pageOffset();
      if (lf < 0 || lf > this.maxLeaf()) {
        this.showToast(this.t('jumpOutOfRange'));
        return;
      }
      this.targetVol = this.volume;
      this.targetLeaf = lf;
      this.goToLeaf(this.volume, lf, lf >= this.leaf ? 'next' : 'prev');
    };
    this.fbJumpBtn?.addEventListener('click', triggerJump);
    this.fbJumpInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') triggerJump();
    });

    this.fbSpreadToggleBtn?.addEventListener('click', () => {
      this.singleMode = !this.singleMode;
      this.applyLanguage();
      this.renderSpread();
    });

    this.fbZoomInBtn?.addEventListener('click', () => this.setZoom(this.zoom + 20));
    this.fbZoomOutBtn?.addEventListener('click', () => this.setZoom(this.zoom - 20));
    this.fbZoomResetBtn?.addEventListener('click', () => this.setZoom(100));

    this.fbNextBtn?.addEventListener('click', () => this.step(1));
    this.fbPrevBtn?.addEventListener('click', () => this.step(-1));

    this.fbScrubber?.addEventListener('input', (e) => {
      const lf = parseInt(e.target.value, 10);
      if (!isNaN(lf)) {
        this.leaf = Math.max(0, Math.min(this.maxLeaf(), lf));
        this.renderSpread();
      }
    });

    this.fbCopyLinkBtn?.addEventListener('click', () => {
      const shareUrl = `${window.location.origin}${window.location.pathname}?vol=${this.volume}&page=${Math.max(1, this.leaf + 1 - this.pageOffset())}`;
      navigator.clipboard?.writeText(shareUrl).then(() => this.showToast(this.t('copied')));
    });

    this.fbEvidenceBtn?.addEventListener('click', () => {
      this.fbEvidenceDrawer.hidden = !this.fbEvidenceDrawer.hidden;
      if (!this.fbEvidenceDrawer.hidden) this.renderEvidenceDrawer();
    });
    this.fbEvidenceCloseBtn?.addEventListener('click', () => {
      this.fbEvidenceDrawer.hidden = true;
    });

    this.fbFullscreenBtn?.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowLeft') this.step(1);
      else if (e.key === 'ArrowRight') this.step(-1);
      else if (e.key === 'Home') this.goToLeaf(this.volume, 0, 'prev');
      else if (e.key === 'End') this.goToLeaf(this.volume, this.maxLeaf(), 'next');
    });

    let touchStartX = null;
    this.fbViewport?.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0]?.clientX ?? null;
    }, { passive: true });
    this.fbViewport?.addEventListener('touchend', (e) => {
      if (touchStartX == null) return;
      const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) < 45) return;
      if (dx > 0) this.step(1);
      else this.step(-1);
    }, { passive: true });
  }

  populateSections() {
    if (!this.fbSectionSelect || !this.collection?.letters) return;
    this.fbSectionSelect.innerHTML = this.collection.letters.map(lt => {
      const label = this.lang === 'ar' ? lt.name_ar : (this.lang === 'en' ? lt.name_en : lt.name_ms);
      return `<option value="${lt.order}">${escapeHtml(`${lt.letter_ar} — ${label}`)}</option>`;
    }).join('');
  }

  applyLanguage() {
    document.documentElement.lang = this.lang;
    this.fbLangBtn.textContent = this.lang.toUpperCase();
    this.fbBrandText.textContent = this.t('backText');
    this.fbTitle.textContent = this.t('title');
    this.fbJumpInput.placeholder = this.t('jumpPlaceholder');
    this.fbJumpBtn.textContent = this.t('jumpBtn');
    this.fbSpreadToggleBtn.textContent = this.singleMode ? this.t('spreadOne') : this.t('spreadTwo');
    this.fbCopyLinkBtn.textContent = this.t('copyLink');
    this.fbEvidenceBtn.textContent = this.t('evidenceBtn');
    this.fbEvidenceTitle.textContent = this.t('evidenceTitle');
    this.fbTargetLeft.textContent = this.t('targetBadge');
    this.fbTargetRight.textContent = this.t('targetBadge');
    if (this.fbEmptyTitle) this.fbEmptyTitle.textContent = this.t('emptyTitle');
    if (this.fbEmptyDesc) this.fbEmptyDesc.textContent = this.t('emptyDesc');
  }

  setZoom(val) {
    this.zoom = Math.max(80, Math.min(200, val));
    this.fbZoomResetBtn.textContent = `${this.zoom}%`;
    this.fbViewport.style.transform = `scale(${this.zoom / 100})`;
  }

  goToLeaf(vol, leaf, animDir = null) {
    this.volume = vol;
    this.leaf = Math.max(0, Math.min(this.maxLeaf(vol), leaf));
    if (animDir && this.totalLeaves(vol) > 0) this.triggerFlipAnim(animDir);
    this.renderVolumeButtons();
    this.renderSpread();
    if (!this.fbEvidenceDrawer.hidden) this.renderEvidenceDrawer();
  }

  step(dir) {
    if (this.totalLeaves() === 0) return;
    const stepSize = (this.singleMode || this.leaf === 0) ? 1 : 2;
    let nextLeaf = this.leaf + dir * stepSize;
    if (dir > 0 && this.leaf === 0 && !this.singleMode) nextLeaf = 1;
    if (dir < 0 && this.leaf <= 2 && !this.singleMode && this.leaf > 0) nextLeaf = 0;
    nextLeaf = Math.max(0, Math.min(this.maxLeaf(), nextLeaf));
    if (nextLeaf === this.leaf) return;
    this.leaf = nextLeaf;
    this.triggerFlipAnim(dir > 0 ? 'next' : 'prev');
    this.renderSpread();
    if (!this.fbEvidenceDrawer.hidden) this.renderEvidenceDrawer();
  }

  triggerFlipAnim(dir) {
    this.fbBook.classList.remove('flipping-next', 'flipping-prev');
    void this.fbBook.offsetWidth;
    this.fbBook.classList.add(dir === 'next' ? 'flipping-next' : 'flipping-prev');
  }

  formatPageLabel(vol, lf) {
    if (lf === 0) return `${this.t('volShort')} ${vol} · ${this.t('coverLabel')}`;
    const p = Math.max(1, lf + 1 - this.pageOffset(vol));
    return `${this.t('volShort')} ${vol} · ${this.t('pageFull')} ${p} (${this.t('leafWord')} #${lf})`;
  }

  preloadAdjacent(vol, centerLeaf) {
    const max = this.maxLeaf(vol);
    if (this.totalLeaves(vol) === 0) return;
    for (let offset = -2; offset <= 3; offset++) {
      const lf = centerLeaf + offset;
      if (lf >= 0 && lf <= max) {
        const img = new Image();
        img.src = this.leafImageUrl(vol, lf);
      }
    }
  }

  renderSpread() {
    const total = this.totalLeaves();
    if (total === 0) {
      this.fbEmptyState.hidden = false;
      this.fbBook.hidden = true;
      this.fbPrevBtn.disabled = true;
      this.fbNextBtn.disabled = true;
      this.fbScrubber.max = '0';
      this.fbScrubber.value = '0';
      this.fbScrubberEnd.textContent = '0';
      this.fbPageIndicator.textContent = this.t('awaitingScans');
      this.fbScrubberStatus.textContent = this.t('awaitingScans');
      this.updateUrl();
      return;
    }

    this.fbEmptyState.hidden = true;
    this.fbBook.hidden = false;
    const max = this.maxLeaf();
    this.fbScrubber.max = String(max);
    this.fbScrubber.value = String(this.leaf);
    this.fbScrubberEnd.textContent = String(max + 1);

    const activeLt = findLetterForPage(this.collection?.letters, this.volume, this.leaf + 1);
    if (activeLt !== null && this.fbSectionSelect) {
      this.fbSectionSelect.value = String(activeLt);
    }

    let rightLeaf = null;
    let leftLeaf = null;
    if (this.singleMode || this.leaf === 0) {
      rightLeaf = this.leaf;
      this.fbBook.classList.add('single-mode');
      this.fbPageLeft.hidden = true;
      this.fbSpine.hidden = true;
    } else {
      rightLeaf = this.leaf % 2 === 1 ? this.leaf : this.leaf - 1;
      leftLeaf = rightLeaf + 1 <= max ? rightLeaf + 1 : null;
      this.fbBook.classList.remove('single-mode');
      this.fbPageLeft.hidden = leftLeaf === null;
      this.fbSpine.hidden = leftLeaf === null;
    }

    this.fbImgRight.src = this.leafImageUrl(this.volume, rightLeaf);
    this.fbCapRight.textContent = this.formatPageLabel(this.volume, rightLeaf);
    const isRightTarget = this.volume === this.targetVol && rightLeaf === this.targetLeaf;
    this.fbPageRight.classList.toggle('is-target', isRightTarget);
    this.fbTargetRight.hidden = !isRightTarget;

    if (leftLeaf !== null && !this.fbPageLeft.hidden) {
      this.fbImgLeft.src = this.leafImageUrl(this.volume, leftLeaf);
      this.fbCapLeft.textContent = this.formatPageLabel(this.volume, leftLeaf);
      const isLeftTarget = this.volume === this.targetVol && leftLeaf === this.targetLeaf;
      this.fbPageLeft.classList.toggle('is-target', isLeftTarget);
      this.fbTargetLeft.hidden = !isLeftTarget;
    } else {
      this.fbPageLeft.classList.remove('is-target');
      this.fbTargetLeft.hidden = true;
    }

    const spreadText = leftLeaf !== null && !this.fbPageLeft.hidden
      ? `${this.t('volFull')} ${this.volume} · ${this.t('pageShort')} ${rightLeaf + 1}–${leftLeaf + 1}`
      : `${this.t('volFull')} ${this.volume} · ${this.t('pageFull')} ${rightLeaf + 1}`;
    this.fbPageIndicator.textContent = spreadText;
    this.fbScrubberStatus.textContent = spreadText;
    this.fbPrevBtn.disabled = rightLeaf <= 0;
    this.fbNextBtn.disabled = (leftLeaf ?? rightLeaf) >= max;

    this.fbBackLink.href = activeLt !== null
      ? `./index.html?letter=${activeLt}`
      : './index.html';

    this.preloadAdjacent(this.volume, this.leaf);
    this.updateUrl();
  }

  async renderEvidenceDrawer() {
    const pageNum = Math.max(1, this.leaf + 1 - this.pageOffset());
    const activeLt = findLetterForPage(this.collection?.letters, this.volume, pageNum);
    const matchingEntries = [];
    let pageOcr = null;

    const targetLetters = activeLt !== null
      ? (this.collection?.letters || []).filter(lt => lt.order === activeLt)
      : (this.collection?.letters || []);

    for (const lt of targetLetters) {
      let data = this.letterCache.get(lt.order);
      if (!data) {
        const resp = await fetch(`./data/letters/${String(lt.order).padStart(2, '0')}.json`);
        if (resp.ok) {
          data = await resp.json();
          this.letterCache.set(lt.order, data);
        }
      }
      for (const entry of data?.entries || []) {
        if (entry.page_ref?.page === pageNum) matchingEntries.push(entry);
      }
      if (!pageOcr) {
        pageOcr = (data?.pages || []).find(p => p.page === pageNum) || null;
      }
    }

    if (matchingEntries.length === 0 && !pageOcr) {
      this.fbEvidenceBody.innerHTML = `<p style="color:var(--fb-muted);">${escapeHtml(this.t('noIndexedEntries'))}</p>`;
      return;
    }

    const entriesHtml = matchingEntries.map(e => `
      <div class="fb-ev-entry">
        <div class="fb-ev-arabic" lang="ar" dir="rtl">${escapeHtml(e.headword)}</div>
        ${(e.senses || []).map(s => `<div>${escapeHtml(`${s.order}. ${s.meaning_id || ''}`)}</div>`).join('')}
      </div>
    `).join('');

    const ocrHtml = pageOcr ? `
      <div class="fb-ev-entry">
        <div style="font-weight:700; margin-bottom:0.4rem;">${escapeHtml(this.formatPageLabel(this.volume, this.leaf))}</div>
        <div class="fb-ev-arabic" lang="ar" dir="rtl">${escapeHtml(pageOcr.arabic_text || '')}</div>
        <div style="margin-top:0.65rem; font-size:0.86rem; white-space:pre-line;">${escapeHtml(pageOcr.bilingual_text || '')}</div>
      </div>
    ` : '';

    this.fbEvidenceBody.innerHTML = `${entriesHtml}${ocrHtml}`;
  }

  showToast(msg) {
    this.fbToast.textContent = msg;
    this.fbToast.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.fbToast.classList.remove('show'), 2200);
  }
}

new FlipbookApp().init();
