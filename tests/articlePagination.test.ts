import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  BLOG_ARTICLES_PER_PAGE,
  getPaginationItems,
  paginateBlogArticles,
} from '../src/lib/articlePagination.ts';
import { sortArticlesDescending } from '../src/lib/articleSort.ts';

function makeMockArticles(count: number, category: string = 'Resep MPASI') {
  const baseMs = Date.UTC(2026, 11, 28);
  return Array.from({ length: count }, (_, idx) => {
    const isoDate = new Date(baseMs - idx * 86_400_000).toISOString().slice(0, 10);
    return {
      id: `art-${idx + 1}`,
      title: `Artikel MPASI Nomor ${idx + 1}`,
      slug: `artikel-mpasi-nomor-${idx + 1}`,
      category,
      publishedDate: isoDate,
      scheduledDate: isoDate,
    };
  });
}

test('paginateBlogArticles keeps featured article inside the 5-per-page paginated collection', () => {
  assert.equal(BLOG_ARTICLES_PER_PAGE, 5);

  // 0 articles
  const empty = paginateBlogArticles([], 1);
  assert.equal(empty.featuredArticle, null);
  assert.equal(empty.regularArticles.length, 0);
  assert.equal(empty.gridArticles.length, 0);
  assert.equal(empty.totalPages, 1);

  // 1 article
  const single = paginateBlogArticles(sortArticlesDescending(makeMockArticles(1)), 1);
  assert.equal(single.featuredArticle?.id, 'art-1');
  assert.equal(single.regularArticles.length, 0);
  assert.equal(single.gridArticles.length, 0);
  assert.equal(single.totalPages, 1);

  // 5 articles -> 1 total page: 1 featured + 4 regular
  const five = paginateBlogArticles(sortArticlesDescending(makeMockArticles(5)), 1);
  assert.equal(five.totalPages, 1);
  assert.equal(five.isFirstPage, true);
  assert.equal(five.featuredArticle?.id, 'art-1');
  assert.deepEqual(
    five.gridArticles.map((a) => a.id),
    ['art-2', 'art-3', 'art-4', 'art-5']
  );

  // 6 articles -> 2 total pages: (1 featured + 4 regular) + (1 regular)
  const six = sortArticlesDescending(makeMockArticles(6));
  const p6_1 = paginateBlogArticles(six, 1);
  assert.equal(p6_1.totalPages, 2);
  assert.equal(p6_1.featuredArticle?.id, 'art-1');
  assert.deepEqual(
    p6_1.gridArticles.map((a) => a.id),
    ['art-2', 'art-3', 'art-4', 'art-5']
  );
  const p6_2 = paginateBlogArticles(six, 2);
  assert.equal(p6_2.featuredArticle, null);
  assert.equal(p6_2.isFirstPage, false);
  assert.deepEqual(
    p6_2.gridArticles.map((a) => a.id),
    ['art-6']
  );

  // Page clamping for out-of-bounds values
  const clampedHigh = paginateBlogArticles(six, 99);
  assert.equal(clampedHigh.activePage, 2);
  assert.deepEqual(
    clampedHigh.gridArticles.map((a) => a.id),
    ['art-6']
  );
  const clampedLow = paginateBlogArticles(six, 0);
  assert.equal(clampedLow.activePage, 1);
  assert.equal(clampedLow.featuredArticle?.id, 'art-1');
});

test('48 articles produce 10 pages (5 on pages 1-9, 3 on page 10) with zero duplicates or skips', () => {
  const articles = sortArticlesDescending(makeMockArticles(48));
  const seenIds: string[] = [];

  const first = paginateBlogArticles(articles, 1);
  assert.equal(first.totalPages, 10);

  for (let page = 1; page <= first.totalPages; page += 1) {
    const res = paginateBlogArticles(articles, page);
    const itemsOnPage = [
      ...(res.featuredArticle ? [res.featuredArticle] : []),
      ...res.gridArticles,
    ];

    if (page === 1) {
      assert.equal(res.featuredArticle?.id, 'art-1');
      assert.equal(res.gridArticles.length, 4);
      assert.equal(itemsOnPage.length, 5);
    } else if (page < 10) {
      assert.equal(res.featuredArticle, null);
      assert.equal(res.gridArticles.length, 5);
      assert.equal(itemsOnPage.length, 5);
    } else {
      assert.equal(res.featuredArticle, null);
      assert.equal(res.gridArticles.length, 3);
      assert.equal(itemsOnPage.length, 3);
    }

    seenIds.push(...itemsOnPage.map((a) => a.id));
  }

  assert.equal(seenIds.length, 48);
  assert.equal(new Set(seenIds).size, 48);
  assert.deepEqual(
    seenIds,
    articles.map((a) => a.id)
  );
});

test('publishing a newer article automatically shifts the old featured article into regular grid', () => {
  const initial48 = makeMockArticles(48);
  const newest = {
    id: 'art-new',
    title: 'Artikel Terbaru MPASI',
    slug: 'artikel-terbaru-mpasi',
    category: 'Resep MPASI',
    publishedDate: '2026-12-29',
    scheduledDate: '2026-12-29',
  };

  const with49 = sortArticlesDescending([...initial48, newest]);
  const p1 = paginateBlogArticles(with49, 1);
  assert.equal(p1.totalPages, 10);
  assert.equal(p1.featuredArticle?.id, 'art-new');
  assert.deepEqual(
    p1.gridArticles.map((a) => a.id),
    ['art-1', 'art-2', 'art-3', 'art-4']
  );

  const p2 = paginateBlogArticles(with49, 2);
  assert.equal(p2.featuredArticle, null);
  assert.deepEqual(
    p2.gridArticles.map((a) => a.id),
    ['art-5', 'art-6', 'art-7', 'art-8', 'art-9']
  );

  const p10 = paginateBlogArticles(with49, 10);
  assert.equal(p10.gridArticles.length, 4);
  assert.deepEqual(
    p10.gridArticles.map((a) => a.id),
    ['art-45', 'art-46', 'art-47', 'art-48']
  );
});

test('category filtering applies 5-per-page limit without injecting external featured articles', () => {
  const all = sortArticlesDescending([
    ...makeMockArticles(12, 'Tips Bunda'),
    ...makeMockArticles(8, 'Nutrisi Bayi').map((a, idx) => ({
      ...a,
      id: `nutrisi-${idx + 1}`,
      slug: `nutrisi-${idx + 1}`,
      publishedDate: `2026-12-${String(Math.max(1, 27 - idx)).padStart(2, '0')}`,
      scheduledDate: `2026-12-${String(Math.max(1, 27 - idx)).padStart(2, '0')}`,
    })),
  ]);

  const filteredNutrisi = sortArticlesDescending(
    all.filter((a) => a.category === 'Nutrisi Bayi')
  );
  const np1 = paginateBlogArticles(filteredNutrisi, 1);
  assert.equal(np1.totalPages, 2);
  assert.equal(np1.featuredArticle?.category, 'Nutrisi Bayi');
  assert.equal(np1.featuredArticle?.id, 'nutrisi-1');
  assert.equal(np1.gridArticles.length, 4);
  assert.ok(np1.gridArticles.every((a) => a.category === 'Nutrisi Bayi'));

  const np2 = paginateBlogArticles(filteredNutrisi, 2);
  assert.equal(np2.featuredArticle, null);
  assert.equal(np2.gridArticles.length, 3);
  assert.ok(np2.gridArticles.every((a) => a.category === 'Nutrisi Bayi'));
});

test('built /artikel HTML (when dist exists) renders 1 featured card + 4 grid cards on page 1', async (t) => {
  const artikelHtmlPath = path.resolve(process.cwd(), 'dist', 'artikel.html');
  const html = await fs.readFile(artikelHtmlPath, 'utf-8').catch(() => null);
  if (!html) {
    t.skip('dist/artikel.html not generated yet');
    return;
  }

  const articleTags = html.match(/<article\b/g) || [];
  assert.equal(
    articleTags.length,
    5,
    `Expected 5 <article> elements (1 featured + 4 grid cards) on page 1 of /artikel, got ${articleTags.length}`
  );
});

test('getPaginationItems builds compact dynamic ellipsis across xs, sm, and desktop modes', () => {
  // Small page counts never emit ellipsis
  assert.deepEqual(getPaginationItems(1, 5, 'xs'), [1, 2, 3, 4, 5]);
  assert.deepEqual(getPaginationItems(3, 6, 'sm'), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(getPaginationItems(4, 8, 'desktop'), [1, 2, 3, 4, 5, 6, 7, 8]);

  // xs (< 400px: 320px, 375px, 390px) with 10 pages (48 articles)
  assert.deepEqual(getPaginationItems(1, 10, 'xs'), [1, 2, 3, 'ellipsis', 10]);
  assert.deepEqual(getPaginationItems(2, 10, 'xs'), [1, 2, 3, 'ellipsis', 10]);
  assert.deepEqual(getPaginationItems(5, 10, 'xs'), [1, 'ellipsis', 5, 'ellipsis', 10]);
  assert.deepEqual(getPaginationItems(9, 10, 'xs'), [1, 'ellipsis', 8, 9, 10]);
  assert.deepEqual(getPaginationItems(10, 10, 'xs'), [1, 'ellipsis', 8, 9, 10]);

  // sm (400px-639px: 414px, 430px) with 10 pages
  assert.deepEqual(getPaginationItems(1, 10, 'sm'), [1, 2, 3, 'ellipsis', 10]);
  assert.deepEqual(getPaginationItems(5, 10, 'sm'), [1, 'ellipsis', 4, 5, 6, 'ellipsis', 10]);
  assert.deepEqual(getPaginationItems(10, 10, 'sm'), [1, 'ellipsis', 8, 9, 10]);

  // desktop (>= 640px) with 10 pages
  assert.deepEqual(getPaginationItems(1, 10, 'desktop'), [1, 2, 3, 4, 5, 'ellipsis', 10]);
  assert.deepEqual(getPaginationItems(6, 10, 'desktop'), [1, 'ellipsis', 5, 6, 7, 'ellipsis', 10]);
  assert.deepEqual(getPaginationItems(10, 10, 'desktop'), [1, 'ellipsis', 6, 7, 8, 9, 10]);

  // Clamping out-of-range activePage
  assert.deepEqual(getPaginationItems(0, 10, 'xs'), [1, 2, 3, 'ellipsis', 10]);
  assert.deepEqual(getPaginationItems(99, 10, 'xs'), [1, 'ellipsis', 8, 9, 10]);
});
