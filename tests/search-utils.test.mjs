import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeArabic,
  findMatchRanges,
  highlightHtml,
  scanUrls,
  findLetterForPage,
  matchesEntry
} from '../js/search-utils.js';

test('normalizeArabic strips tashkeel and folds hamza/ta marbuta', () => {
  assert.equal(normalizeArabic('أَبَدَ'), 'ابد');
  assert.equal(normalizeArabic('مَكْتَبَةٌ'), 'مكتبه');
});

test('findMatchRanges matches Arabic headwords ignoring diacritics', () => {
  const ranges = findMatchRanges('كَتَبَ - يَكْتُبُ', 'كتب');
  assert.equal(ranges.length, 2);
  assert.deepEqual(ranges[0], [0, 6]);
});

test('highlightHtml escapes HTML and highlights matches safely', () => {
  const html = highlightHtml('<b>كَتَبَ</b>', 'كتب');
  assert.ok(html.includes('&lt;b&gt;<mark>كَتَبَ</mark>&lt;/b&gt;'));
});

test('scanUrls builds relative WebP and flipbook evidence URLs', () => {
  const urls = scanUrls(1, 14, 0);
  assert.equal(urls.image, './pages/v1/0014.webp');
  assert.equal(urls.flipbook, './flipbook.html?vol=1&page=15&leaf=14');
  assert.equal(urls.page, 15);
});

test('findLetterForPage resolves letter order from page_span', () => {
  const letters = [
    { order: 1, page_span: { volume: 1, start_page: 1, end_page: 50 } },
    { order: 2, page_span: { volume: 1, start_page: 51, end_page: 120 } }
  ];
  assert.equal(findLetterForPage(letters, 1, 75), 2);
  assert.equal(findLetterForPage(letters, 1, 200), null);
});

test('matchesEntry checks headword, root, and multilingual meanings', () => {
  const entry = {
    headword: 'كَتَبَ',
    root_ar: 'ك ت ب',
    senses: [{ order: 1, meaning_id: 'menulis, mencatat', meaning_ms: 'menulis' }]
  };
  assert.equal(matchesEntry(entry, 'كتب'), true);
  assert.equal(matchesEntry(entry, 'menulis'), true);
  assert.equal(matchesEntry(entry, 'قرأ'), false);
});
