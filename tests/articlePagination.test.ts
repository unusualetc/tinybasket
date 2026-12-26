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

function makeMockArticles(count: number) {
  return Array.from({ length: count }, (_, idx) => {
    const day = String(Math.max(1, 28 - idx)).padStart(2, '0');
    return {
      id: `art-${idx + 1}`,
      title: `Artikel MPASI Nomor ${idx + 1}`,
      slug: `artikel-mpasi-nomor-${idx + 1}`,
      category: 'Resep MPASI',
      publishedDate: `2026-12-${day}`,
      scheduledDate: `2026-12-${day}`,
    };
  });
}

test('paginateBlogArticles excludes featured article from paginated dataset and uses pageSize 6', () => {
  assert.equal(BLOG_ARTICLES_PER_PAGE, 6);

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

  // 7 articles -> 1 featured + 6 regular -> 1 total page, 6 grid cards on page 1
  const seven = paginateBlogArticles(sortArticlesDescending(makeMockArticles(7)), 1);
  assert.equal(seven.featuredArticle?.id, 'art-1');
  assert.equal(seven.regularArticles.length, 6);
  assert.equal(seven.totalPages, 1);
  assert.equal(seven.isFirstPage, true);
  assert.deepEqual(
    seven.gridArticles.map((a) => a.id),
    ['art-2', 'art-3', 'art-4', 'art-5', 'art-6', 'art-7']
  );

  // 13 articles -> 1 featured + 12 regular -> 2 total pages (6 + 6)
  const thirteen = sortArticlesDescending(makeMockArticles(13));
  const p13_1 = paginateBlogArticles(thirteen, 1);
  assert.equal(p13_1.totalPages, 2);
  assert.equal(p13_1.featuredArticle?.id, 'art-1');
  assert.equal(p13_1.gridArticles.length, 6);
  const p13_2 = paginateBlogArticles(thirteen, 2);
  assert.equal(p13_2.featuredArticle, null);
  assert.equal(p13_2.isFirstPage, false);
  assert.deepEqual(
    p13_2.gridArticles.map((a) => a.id),
    ['art-8', 'art-9', 'art-10', 'art-11', 'art-12', 'art-13']
  );

  // 14 articles -> 1 featured + 13 regular -> 3 total pages (6 + 6 + 1)
  const fourteen = sortArticlesDescending(makeMockArticles(14));
  const p1 = paginateBlogArticles(fourteen, 1);
  assert.equal(p1.totalPages, 3);
  assert.equal(p1.featuredArticle?.id, 'art-1');
  assert.deepEqual(
    p1.gridArticles.map((a) => a.id),
    ['art-2', 'art-3', 'art-4', 'art-5', 'art-6', 'art-7']
  );

  const p2 = paginateBlogArticles(fourteen, 2);
  assert.equal(p2.featuredArticle, null);
  assert.deepEqual(
    p2.gridArticles.map((a) => a.id),
    ['art-8', 'art-9', 'art-10', 'art-11', 'art-12', 'art-13']
  );

  const p3 = paginateBlogArticles(fourteen, 3);
  assert.equal(p3.featuredArticle, null);
  assert.deepEqual(
    p3.gridArticles.map((a) => a.id),
    ['art-14']
  );

  // Page clamp when currentPage exceeds totalPages
  const clamped = paginateBlogArticles(fourteen, 99);
  assert.equal(clamped.activePage, 3);
  assert.deepEqual(
    clamped.gridArticles.map((a) => a.id),
    ['art-14']
  );
});

test('built /artikel HTML (when dist exists) renders 1 featured card + 6 grid cards on page 1', async (t) => {
  const artikelHtmlPath = path.resolve(process.cwd(), 'dist', 'artikel.html');
  const html = await fs.readFile(artikelHtmlPath, 'utf-8').catch(() => null);
  if (!html) {
    t.skip('dist/artikel.html not generated yet');
    return;
  }

  const articleTags = html.match(/<article\b/g) || [];
  assert.equal(
    articleTags.length,
    7,
    `Expected 7 <article> elements (1 featured + 6 grid cards) on page 1 of /artikel, got ${articleTags.length}`
  );
});

test('getPaginationItems builds compact dynamic ellipsis across xs, sm, and desktop modes', () => {
  // Small page counts never emit ellipsis
  assert.deepEqual(getPaginationItems(1, 5, 'xs'), [1, 2, 3, 4, 5]);
  assert.deepEqual(getPaginationItems(3, 6, 'sm'), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(getPaginationItems(4, 8, 'desktop'), [1, 2, 3, 4, 5, 6, 7, 8]);

  // xs (< 400px: 320px, 375px, 390px) with 8 pages (46 articles)
  assert.deepEqual(getPaginationItems(1, 8, 'xs'), [1, 2, 3, 'ellipsis', 8]);
  assert.deepEqual(getPaginationItems(2, 8, 'xs'), [1, 2, 3, 'ellipsis', 8]);
  assert.deepEqual(getPaginationItems(3, 8, 'xs'), [1, 'ellipsis', 3, 'ellipsis', 8]);
  assert.deepEqual(getPaginationItems(4, 8, 'xs'), [1, 'ellipsis', 4, 'ellipsis', 8]);
  assert.deepEqual(getPaginationItems(7, 8, 'xs'), [1, 'ellipsis', 6, 7, 8]);
  assert.deepEqual(getPaginationItems(8, 8, 'xs'), [1, 'ellipsis', 6, 7, 8]);

  // sm (400px-639px: 414px, 430px) with 8 pages
  assert.deepEqual(getPaginationItems(1, 8, 'sm'), [1, 2, 3, 'ellipsis', 8]);
  assert.deepEqual(getPaginationItems(4, 8, 'sm'), [1, 'ellipsis', 3, 4, 5, 'ellipsis', 8]);
  assert.deepEqual(getPaginationItems(8, 8, 'sm'), [1, 'ellipsis', 6, 7, 8]);

  // desktop (>= 640px) with large page count
  assert.deepEqual(getPaginationItems(1, 12, 'desktop'), [1, 2, 3, 4, 5, 'ellipsis', 12]);
  assert.deepEqual(getPaginationItems(6, 12, 'desktop'), [1, 'ellipsis', 5, 6, 7, 'ellipsis', 12]);
  assert.deepEqual(getPaginationItems(12, 12, 'desktop'), [1, 'ellipsis', 8, 9, 10, 11, 12]);

  // Clamping out-of-range activePage
  assert.deepEqual(getPaginationItems(0, 8, 'xs'), [1, 2, 3, 'ellipsis', 8]);
  assert.deepEqual(getPaginationItems(99, 8, 'xs'), [1, 'ellipsis', 6, 7, 8]);
});

