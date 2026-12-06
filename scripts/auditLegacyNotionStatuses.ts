import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import { fallbackArticlesData, PRIVATE_EDITORIAL_STATUSES } from '../src/lib/articlesData.ts';
import { isExpiringNotionFileUrl } from '../src/lib/notion.ts';
import { getNotionCredentials } from '../server/editorial/persistenceStore.ts';

export type LegacyRowClassification =
  | 'likely_legacy_article'
  | 'likely_unpublished_draft'
  | 'manual_verify';

export interface LegacyNotionRowAuditItem {
  pageId: string;
  title: string;
  slug: string;
  status: string;
  editorialStatus: string;
  contentSource: string;
  publishedDate: string;
  scheduledDate: string;
  hasSlug: boolean;
  hasPublishedDate: boolean;
  matchesFallbackCatalog: boolean;
  hasExpiringCoverUrl: boolean;
  createdTime: string;
  classification: LegacyRowClassification;
  recommendedAction: 'review_for_publish_backfill' | 'keep_private_draft' | 'manual_verify';
  flags: string[];
}

export interface LegacyNotionAuditReport {
  ok: boolean;
  notionConfigured: boolean;
  totalRowsScanned: number;
  emptyStatusRows: LegacyNotionRowAuditItem[];
  missingEditorialStatusRows: LegacyNotionRowAuditItem[];
  expiringCoverUrlRows: LegacyNotionRowAuditItem[];
  missingScheduledDatePublishedRows: LegacyNotionRowAuditItem[];
  summary: {
    emptyStatusCount: number;
    emptyStatusLikelyLegacyCount: number;
    emptyStatusLikelyDraftCount: number;
    emptyStatusManualVerifyCount: number;
    missingEditorialStatusCount: number;
    expiringCoverUrlCount: number;
    missingScheduledDateCount: number;
  };
  error?: string;
}

const FALLBACK_SLUGS = new Set(
  fallbackArticlesData.map((a) => (a.slug || '').trim().toLowerCase()).filter(Boolean)
);
const FALLBACK_TITLES = new Set(
  fallbackArticlesData.map((a) => (a.title || '').trim().toLowerCase()).filter(Boolean)
);

function richTextToPlain(richText?: Array<{ plain_text?: string }>): string {
  if (!Array.isArray(richText)) return '';
  return richText.map((t) => t.plain_text || '').join('');
}

export function analyzeLegacyNotionPages(
  pages: Array<Record<string, any>>
): Omit<LegacyNotionAuditReport, 'ok' | 'notionConfigured' | 'error'> {
  const emptyStatusRows: LegacyNotionRowAuditItem[] = [];
  const missingEditorialStatusRows: LegacyNotionRowAuditItem[] = [];
  const expiringCoverUrlRows: LegacyNotionRowAuditItem[] = [];
  const missingScheduledDatePublishedRows: LegacyNotionRowAuditItem[] = [];

  for (const page of pages || []) {
    const props = page.properties || {};
    const title =
      richTextToPlain(props['Title']?.title) ||
      richTextToPlain(props['Name']?.title) ||
      '(Tanpa Judul)';
    const slug = richTextToPlain(props['Slug']?.rich_text).trim();
    const status = (
      props['Status']?.select?.name ||
      props['Status']?.status?.name ||
      richTextToPlain(props['Status']?.rich_text) ||
      ''
    ).trim();
    const editorialStatus = (
      props['Editorial Status']?.select?.name ||
      props['Editorial Status']?.status?.name ||
      richTextToPlain(props['Editorial Status']?.rich_text) ||
      ''
    ).trim();
    const contentSource = (
      props['Content Source']?.select?.name ||
      richTextToPlain(props['Content Source']?.rich_text) ||
      ''
    ).trim();
    const publishedDate = (props['Published Date']?.date?.start || '').trim();
    const scheduledDate = (
      props['Scheduled Date']?.date?.start ||
      richTextToPlain(props['Scheduled Date']?.rich_text) ||
      ''
    ).trim();
    const rawCoverUrl = (
      props['Cover Image']?.url ||
      props['Cover']?.url ||
      props['Cover Image']?.files?.[0]?.file?.url ||
      page.cover?.file?.url ||
      ''
    ).trim();

    const hasSlug = Boolean(slug);
    const hasPublishedDate = Boolean(publishedDate);
    const matchesFallbackCatalog =
      (slug && FALLBACK_SLUGS.has(slug.toLowerCase())) ||
      FALLBACK_TITLES.has(title.trim().toLowerCase());
    const hasExpiringCoverUrl = Boolean(rawCoverUrl && isExpiringNotionFileUrl(rawCoverUrl));
    const flags: string[] = [];

    if (!status) {
      flags.push('EMPTY_STATUS');
    }
    if (!editorialStatus) {
      flags.push('MISSING_EDITORIAL_STATUS');
    }
    if (hasExpiringCoverUrl) {
      flags.push('EXPIRING_NOTION_COVER_URL');
    }
    if ((status.toLowerCase() === 'published' || status.toLowerCase() === 'done') && !scheduledDate) {
      flags.push('MISSING_SCHEDULED_DATE');
    }

    const edLower = editorialStatus.toLowerCase();
    const statusLower = status.toLowerCase();
    let classification: LegacyRowClassification = 'manual_verify';
    let recommendedAction: LegacyNotionRowAuditItem['recommendedAction'] = 'manual_verify';

    if (PRIVATE_EDITORIAL_STATUSES.has(edLower) || statusLower === 'draft' || statusLower === 'not started' || statusLower === 'in progress') {
      classification = 'likely_unpublished_draft';
      recommendedAction = 'keep_private_draft';
    } else if (
      statusLower === 'published' ||
      statusLower === 'done' ||
      matchesFallbackCatalog ||
      (hasSlug && hasPublishedDate && contentSource.toLowerCase() !== 'human written')
    ) {
      classification = 'likely_legacy_article';
      recommendedAction = 'review_for_publish_backfill';
    }

    const row: LegacyNotionRowAuditItem = {
      pageId: page.id,
      title,
      slug,
      status,
      editorialStatus,
      contentSource,
      publishedDate,
      scheduledDate,
      hasSlug,
      hasPublishedDate,
      matchesFallbackCatalog,
      hasExpiringCoverUrl,
      createdTime: page.created_time || '',
      classification,
      recommendedAction,
      flags,
    };

    if (!status) emptyStatusRows.push(row);
    if (!editorialStatus) missingEditorialStatusRows.push(row);
    if (hasExpiringCoverUrl) expiringCoverUrlRows.push(row);
    if (flags.includes('MISSING_SCHEDULED_DATE')) missingScheduledDatePublishedRows.push(row);
  }

  return {
    totalRowsScanned: pages.length,
    emptyStatusRows,
    missingEditorialStatusRows,
    expiringCoverUrlRows,
    missingScheduledDatePublishedRows,
    summary: {
      emptyStatusCount: emptyStatusRows.length,
      emptyStatusLikelyLegacyCount: emptyStatusRows.filter(
        (r) => r.classification === 'likely_legacy_article'
      ).length,
      emptyStatusLikelyDraftCount: emptyStatusRows.filter(
        (r) => r.classification === 'likely_unpublished_draft'
      ).length,
      emptyStatusManualVerifyCount: emptyStatusRows.filter(
        (r) => r.classification === 'manual_verify'
      ).length,
      missingEditorialStatusCount: missingEditorialStatusRows.length,
      expiringCoverUrlCount: expiringCoverUrlRows.length,
      missingScheduledDateCount: missingScheduledDatePublishedRows.length,
    },
  };
}

export async function runLegacyNotionStatusAudit(): Promise<LegacyNotionAuditReport> {
  const notion = getNotionCredentials();
  if (!notion.configured) {
    return {
      ok: false,
      notionConfigured: false,
      totalRowsScanned: 0,
      emptyStatusRows: [],
      missingEditorialStatusRows: [],
      expiringCoverUrlRows: [],
      missingScheduledDatePublishedRows: [],
      summary: {
        emptyStatusCount: 0,
        emptyStatusLikelyLegacyCount: 0,
        emptyStatusLikelyDraftCount: 0,
        emptyStatusManualVerifyCount: 0,
        missingEditorialStatusCount: 0,
        expiringCoverUrlCount: 0,
        missingScheduledDateCount: 0,
      },
      error: 'NOTION_API_KEY dan NOTION_DATABASE_ID belum dikonfigurasi.',
    };
  }

  const pages: Array<Record<string, any>> = [];
  let cursor: string | undefined;
  do {
    const res = await fetch(`https://api.notion.com/v1/databases/${notion.databaseId}/query`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${notion.apiKey}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        page_size: 100,
        ...(cursor ? { start_cursor: cursor } : {}),
      }),
    });
    if (!res.ok) {
      const txt = await res.text();
      return {
        ok: false,
        notionConfigured: true,
        totalRowsScanned: pages.length,
        emptyStatusRows: [],
        missingEditorialStatusRows: [],
        expiringCoverUrlRows: [],
        missingScheduledDatePublishedRows: [],
        summary: {
          emptyStatusCount: 0,
          emptyStatusLikelyLegacyCount: 0,
          emptyStatusLikelyDraftCount: 0,
          emptyStatusManualVerifyCount: 0,
          missingEditorialStatusCount: 0,
          expiringCoverUrlCount: 0,
          missingScheduledDateCount: 0,
        },
        error: `Notion query failed (${res.status}): ${txt.slice(0, 200)}`,
      };
    }
    const payload = (await res.json()) as {
      results?: Array<Record<string, any>>;
      has_more?: boolean;
      next_cursor?: string | null;
    };
    if (Array.isArray(payload.results)) pages.push(...payload.results);
    cursor = payload.has_more && payload.next_cursor ? payload.next_cursor : undefined;
  } while (cursor);

  const analysis = analyzeLegacyNotionPages(pages);
  return {
    ok: true,
    notionConfigured: true,
    ...analysis,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  runLegacyNotionStatusAudit()
    .then((report) => {
      console.log(JSON.stringify(report, null, 2));
      if (!report.ok && report.notionConfigured) process.exit(1);
    })
    .catch((err) => {
      console.error('[AuditLegacyNotionStatuses] Error:', err);
      process.exit(1);
    });
}
