/**
 * Maktabah Maftoohah — Kamus Al-Munawwir
 * Pure ES6 Arabic-aware search, highlighting, and flipbook page-scan utilities
 * (Zero DOM dependencies so it can be unit-tested directly in Node.)
 */

const DROP_RE = /[\u064B-\u065F\u0670\u0640]/;

const CHAR_FOLD = {
  'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا',
  'ى': 'ي', 'ئ': 'ي',
  'ة': 'ه',
  'ؤ': 'و'
};

/**
 * Normalize Arabic text for diacritic-insensitive search.
 * @param {string} str
 * @returns {string}
 */
export function normalizeArabic(str) {
  return normalizeWithMap(str).norm;
}

/**
 * Normalize text and return an index map back to the original string.
 * @param {string} str
 * @returns {{norm: string, map: number[]}}
 */
export function normalizeWithMap(str) {
  const src = str == null ? '' : String(str);
  let norm = '';
  const map = [];
  let prevSpace = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (DROP_RE.test(ch)) continue;
    if (/\s/.test(ch)) {
      if (prevSpace) continue;
      norm += ' ';
      map.push(i);
      prevSpace = true;
      continue;
    }
    prevSpace = false;
    const folded = (CHAR_FOLD[ch] || ch).toLowerCase();
    for (const f of folded) {
      norm += f;
      map.push(i);
    }
  }
  return { norm, map };
}

/**
 * Find all diacritic-insensitive match ranges in original string offsets.
 * @param {string} text
 * @param {string} query
 * @param {{norm: string, map: number[]}} [pre]
 * @returns {Array<[number, number]>}
 */
export function findMatchRanges(text, query, pre) {
  const src = text == null ? '' : String(text);
  const q = normalizeArabic(query).trim();
  if (!q || !src) return [];
  const { norm, map } = pre || normalizeWithMap(src);
  const ranges = [];
  let from = 0;
  while (from <= norm.length - q.length) {
    const pos = norm.indexOf(q, from);
    if (pos === -1) break;
    const start = map[pos];
    let end = map[pos + q.length - 1] + 1;
    while (end < src.length && DROP_RE.test(src[end])) end++;
    ranges.push([start, end]);
    from = pos + q.length;
  }
  return ranges;
}

/**
 * Count matches of query in text.
 * @param {string} text
 * @param {string} query
 * @param {{norm: string, map: number[]}} [pre]
 * @returns {number}
 */
export function countMatches(text, query, pre) {
  return findMatchRanges(text, query, pre).length;
}

/**
 * Escape HTML special characters.
 * @param {string} str
 * @returns {string}
 */
export function escapeHtml(str) {
  if (str == null || str === '') return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Highlight matches of query in text with <mark>, escaping all text.
 * @param {string} text
 * @param {string} query
 * @returns {string}
 */
export function highlightHtml(text, query) {
  const src = text == null ? '' : String(text);
  const ranges = findMatchRanges(src, query);
  if (ranges.length === 0) return escapeHtml(src);
  let out = '';
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (start > cursor) out += escapeHtml(src.slice(cursor, start));
    out += `<mark>${escapeHtml(src.slice(start, end))}</mark>`;
    cursor = end;
  }
  if (cursor < src.length) out += escapeHtml(src.slice(cursor));
  return out;
}

/**
 * Build self-hosted WebP scan & flipbook URLs for a volume & 0-based leaf.
 * @param {number} volume
 * @param {number} leaf
 * @param {number} [pageOffset=0]
 * @returns {{image: string, flipbook: string, page: number}}
 */
export function scanUrls(volume, leaf, pageOffset = 0) {
  const v = Number(volume) || 1;
  const lf = Math.max(0, Number(leaf) || 0);
  const page = Math.max(1, lf + 1 - (Number(pageOffset) || 0));
  const padded = String(lf).padStart(4, '0');
  return {
    image: `./pages/v${v}/${padded}.webp`,
    flipbook: `./flipbook.html?vol=${v}&page=${page}&leaf=${lf}`,
    page
  };
}

/**
 * Determine which Hijaiyah letter section covers a given (volume, page).
 * @param {Array<object>} letters
 * @param {number} volume
 * @param {number} page
 * @returns {number|null}
 */
export function findLetterForPage(letters, volume, page) {
  if (!Array.isArray(letters)) return null;
  for (const lt of letters) {
    const span = lt.page_span;
    if (!span || !span.start_page || !span.end_page) continue;
    const spanVol = span.volume || 1;
    if (spanVol === volume && page >= span.start_page && page <= span.end_page) {
      return lt.order;
    }
  }
  return null;
}

/**
 * Check if a dictionary entry matches a search query across headword, root, or senses.
 * @param {object} entry
 * @param {string} query
 * @returns {boolean}
 */
export function matchesEntry(entry, query) {
  const q = normalizeArabic(query).trim();
  if (!q) return true;
  const fields = [
    entry.headword,
    entry.headword_plain,
    entry.root_ar,
    entry.root_plain,
    entry.plural_ar,
    entry.transliteration
  ];
  for (const val of fields) {
    if (val && normalizeArabic(val).includes(q)) return true;
  }
  for (const s of entry.senses || []) {
    if (s.meaning_id && normalizeArabic(s.meaning_id).includes(q)) return true;
    if (s.meaning_ms && normalizeArabic(s.meaning_ms).includes(q)) return true;
    if (s.meaning_en && normalizeArabic(s.meaning_en).includes(q)) return true;
  }
  return false;
}
