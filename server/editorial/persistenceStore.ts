import fs from 'node:fs/promises';
import path from 'node:path';
import { fallbackArticlesData, type Article, type ArticleCategory } from '../../src/lib/articlesData.ts';
import { getTodayDateWIB, sortArticlesDescending, toDateOnlyWIB } from '../../src/lib/articleSort.ts';
import { PRODUCTION_BASE_URL } from '../../src/lib/sitemapCore.ts';

export type PersistenceMode = 'notion+kv' | 'notion' | 'local-dev' | 'unconfigured';

export interface AutomationRunLog {
  id: string;
  timestampIso: string;
  dateWIB: string;
  timeWIB: string;
  status:
    | 'published'
    | 'saved_as_draft_qc_failed'
    | 'skipped_disabled'
    | 'skipped_already_published_today'
    | 'skipped_no_unique_keyword'
    | 'failed';
  topic?: string;
  focusKeyword?: string;
  keywordSource?: string;
  slug?: string;
  wordCount?: number;
  attempts: number;
  qcPassed?: boolean;
  qcFailures?: string[];
  qcWarnings?: string[];
  notionPageId?: string;
  storageTarget?: 'notion' | 'local-dev';
  error?: string;
  message: string;
}

export interface AutomationSettings {
  enabled: boolean;
  scheduleCronUtc: string;
  scheduleLabelWIB: string;
  updatedAtIso: string;
  persistenceMode: PersistenceMode;
  notionConfigured: boolean;
  kvConfigured: boolean;
}

export interface ExistingArticleSummary {
  id: string;
  title: string;
  slug: string;
  status: string;
  publishedDate: string;
  focusKeyword?: string;
  tags: string[];
  plainExcerpt: string;
  source: 'notion' | 'fallback' | 'local';
}

interface LocalEditorialStoreData {
  enabled?: boolean;
  updatedAtIso?: string;
  logs: AutomationRunLog[];
  usedKeywords: string[];
  localArticles: Article[];
}

const SETTINGS_KEY = 'sobatbunda:autopublish:settings';
const LOGS_KEY = 'sobatbunda:autopublish:logs';
const USED_KEYWORDS_KEY = 'sobatbunda:autopublish:used_keywords';
const DAILY_LOCK_PREFIX = 'sobatbunda:autopublish:lock:';
const DAILY_DONE_PREFIX = 'sobatbunda:autopublish:done:';

const LOCAL_DATA_DIR = path.resolve(process.cwd(), '.data');
const LOCAL_STORE_PATH = path.resolve(LOCAL_DATA_DIR, 'editorial-store.json');

export function isVercelRuntime(): boolean {
  return process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
}

export function getNotionCredentials(): { apiKey: string; databaseId: string; configured: boolean } {
  const apiKey = (process.env.NOTION_API_KEY || '').trim();
  const databaseId = (process.env.NOTION_DATABASE_ID || '').trim();
  return {
    apiKey,
    databaseId,
    configured: Boolean(apiKey && databaseId),
  };
}

export function getKVCredentials(): { url: string; token: string; configured: boolean } {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ''
  ).trim();
  return {
    url,
    token,
    configured: Boolean(url && token),
  };
}

export function getPersistenceMode(): PersistenceMode {
  const notion = getNotionCredentials();
  const kv = getKVCredentials();
  if (notion.configured && kv.configured) return 'notion+kv';
  if (notion.configured) return 'notion';
  if (!isVercelRuntime()) return 'local-dev';
  return 'unconfigured';
}

function formatTimeWIB(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

async function kvCommand(args: Array<string | number>): Promise<any> {
  const kv = getKVCredentials();
  if (!kv.configured) return null;
  const response = await fetch(kv.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${kv.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  if (!response.ok) {
    throw new Error(`KV REST error ${response.status}`);
  }
  const data = (await response.json()) as { result?: any; error?: string };
  if (data.error) {
    throw new Error(`KV error: ${data.error}`);
  }
  return data.result;
}

async function readLocalStore(): Promise<LocalEditorialStoreData> {
  if (isVercelRuntime()) {
    return { logs: [], usedKeywords: [], localArticles: [] };
  }
  try {
    if (!LOCAL_STORE_PATH.startsWith(LOCAL_DATA_DIR + path.sep)) {
      throw new Error('Invalid local store path');
    }
    const raw = await fs.readFile(LOCAL_STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalEditorialStoreData>;
    return {
      enabled: parsed.enabled,
      updatedAtIso: parsed.updatedAtIso,
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      usedKeywords: Array.isArray(parsed.usedKeywords) ? parsed.usedKeywords : [],
      localArticles: Array.isArray(parsed.localArticles) ? parsed.localArticles : [],
    };
  } catch {
    return { logs: [], usedKeywords: [], localArticles: [] };
  }
}

async function writeLocalStore(data: LocalEditorialStoreData): Promise<void> {
  if (isVercelRuntime()) return;
  if (!LOCAL_STORE_PATH.startsWith(LOCAL_DATA_DIR + path.sep)) {
    throw new Error('Invalid local store path');
  }
  await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

export async function getAutomationSettings(): Promise<AutomationSettings> {
  const notion = getNotionCredentials();
  const kv = getKVCredentials();
  const mode = getPersistenceMode();

  const envFlag = (process.env.AUTO_PUBLISH_ENABLED || '').trim().toLowerCase();
  const envDefault = envFlag === 'false' || envFlag === '0' ? false : true;

  let enabled = envDefault;
  let updatedAtIso = new Date().toISOString();

  if (kv.configured) {
    try {
      const raw = await kvCommand(['GET', SETTINGS_KEY]);
      if (typeof raw === 'string' && raw.trim()) {
        const parsed = JSON.parse(raw) as { enabled?: boolean; updatedAtIso?: string };
        if (typeof parsed.enabled === 'boolean') enabled = parsed.enabled;
        if (parsed.updatedAtIso) updatedAtIso = parsed.updatedAtIso;
      }
    } catch (err) {
      console.warn('[EditorialStore] Failed reading settings from KV:', err);
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    if (typeof local.enabled === 'boolean') enabled = local.enabled;
    if (local.updatedAtIso) updatedAtIso = local.updatedAtIso;
  }

  return {
    enabled,
    scheduleCronUtc: '0 1 * * *',
    scheduleLabelWIB: 'Setiap hari pukul 08.00 WIB (01:00 UTC)',
    updatedAtIso,
    persistenceMode: mode,
    notionConfigured: notion.configured,
    kvConfigured: kv.configured,
  };
}

export async function setAutomationEnabled(enabled: boolean): Promise<AutomationSettings> {
  const kv = getKVCredentials();
  const updatedAtIso = new Date().toISOString();

  if (kv.configured) {
    await kvCommand(['SET', SETTINGS_KEY, JSON.stringify({ enabled, updatedAtIso })]);
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    local.enabled = enabled;
    local.updatedAtIso = updatedAtIso;
    await writeLocalStore(local);
  } else {
    throw new Error(
      'KV_REST_API_URL & KV_REST_API_TOKEN belum dikonfigurasi untuk menyimpan toggle runtime di Vercel. Gunakan environment variable AUTO_PUBLISH_ENABLED atau hubungkan Upstash Redis/Vercel KV.'
    );
  }

  return getAutomationSettings();
}

export async function getRunLogs(limit = 30): Promise<AutomationRunLog[]> {
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const raw = await kvCommand(['GET', LOGS_KEY]);
      if (typeof raw === 'string' && raw.trim()) {
        const parsed = JSON.parse(raw) as AutomationRunLog[];
        return Array.isArray(parsed) ? parsed.slice(0, limit) : [];
      }
      return [];
    } catch (err) {
      console.warn('[EditorialStore] Failed reading logs from KV:', err);
      return [];
    }
  }
  const local = await readLocalStore();
  return local.logs.slice(0, limit);
}

export async function appendRunLog(entry: Omit<AutomationRunLog, 'id' | 'timestampIso' | 'dateWIB' | 'timeWIB'>): Promise<AutomationRunLog> {
  const now = new Date();
  const fullEntry: AutomationRunLog = {
    ...entry,
    id: `run-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    timestampIso: now.toISOString(),
    dateWIB: getTodayDateWIB(now),
    timeWIB: formatTimeWIB(now),
  };

  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const existing = await getRunLogs(49);
      const next = [fullEntry, ...existing].slice(0, 50);
      await kvCommand(['SET', LOGS_KEY, JSON.stringify(next)]);
    } catch (err) {
      console.warn('[EditorialStore] Failed persisting run log to KV:', err);
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    local.logs = [fullEntry, ...local.logs].slice(0, 50);
    await writeLocalStore(local);
  }

  const logPayload = JSON.stringify({
    service: 'sobatbunda-daily-publisher',
    ...fullEntry,
  });
  if (fullEntry.status === 'failed' || fullEntry.status === 'saved_as_draft_qc_failed') {
    console.warn(logPayload);
  } else {
    console.info(logPayload);
  }

  return fullEntry;
}

export async function getUsedKeywords(): Promise<string[]> {
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const raw = await kvCommand(['GET', USED_KEYWORDS_KEY]);
      if (typeof raw === 'string' && raw.trim()) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }
      return [];
    } catch {
      return [];
    }
  }
  const local = await readLocalStore();
  return local.usedKeywords;
}

export async function markKeywordUsed(keyword: string): Promise<void> {
  const clean = keyword.trim().toLowerCase();
  if (!clean) return;
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      const existing = await getUsedKeywords();
      if (!existing.includes(clean)) {
        await kvCommand(['SET', USED_KEYWORDS_KEY, JSON.stringify([...existing, clean])]);
      }
    } catch (err) {
      console.warn('[EditorialStore] Failed updating used keywords in KV:', err);
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    if (!local.usedKeywords.includes(clean)) {
      local.usedKeywords.push(clean);
      await writeLocalStore(local);
    }
  }
}

function richTextToPlain(richText?: Array<{ plain_text?: string }>): string {
  if (!Array.isArray(richText)) return '';
  return richText.map((t) => t.plain_text || '').join('');
}

export async function getAllNotionArticleSummaries(): Promise<ExistingArticleSummary[]> {
  const notion = getNotionCredentials();
  if (!notion.configured) return [];

  const summaries: ExistingArticleSummary[] = [];
  let nextCursor: string | undefined;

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
        ...(nextCursor ? { start_cursor: nextCursor } : {}),
        sorts: [{ property: 'Published Date', direction: 'descending' }],
      }),
    });

    if (!res.ok) {
      throw new Error(`Notion query gagal (${res.status})`);
    }

    const data = (await res.json()) as {
      results?: Array<Record<string, any>>;
      has_more?: boolean;
      next_cursor?: string | null;
    };

    for (const page of data.results || []) {
      const props = page.properties || {};
      const title =
        richTextToPlain(props['Title']?.title) ||
        richTextToPlain(props['Name']?.title) ||
        '';
      if (!title.trim()) continue;
      const slug =
        richTextToPlain(props['Slug']?.rich_text) ||
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
      const status =
        props['Status']?.select?.name ||
        props['Status']?.status?.name ||
        'Draft';
      const publishedDate =
        props['Published Date']?.date?.start ||
        page.created_time?.slice(0, 10) ||
        '';
      const focusKeyword = richTextToPlain(props['Focus Keyword']?.rich_text) || undefined;
      const tags = Array.isArray(props['Tags']?.multi_select)
        ? props['Tags'].multi_select.map((t: { name: string }) => t.name)
        : [];
      const plainExcerpt =
        richTextToPlain(props['Excerpt']?.rich_text) ||
        richTextToPlain(props['Meta Description']?.rich_text) ||
        '';

      summaries.push({
        id: page.id,
        title,
        slug,
        status,
        publishedDate,
        focusKeyword,
        tags,
        plainExcerpt,
        source: 'notion',
      });
    }

    nextCursor = data.has_more && data.next_cursor ? data.next_cursor : undefined;
  } while (nextCursor);

  return summaries;
}

export async function getExistingCatalogSummaries(): Promise<ExistingArticleSummary[]> {
  const summaries: ExistingArticleSummary[] = [];
  const seenSlugs = new Set<string>();

  try {
    const notionList = await getAllNotionArticleSummaries();
    for (const item of notionList) {
      seenSlugs.add(item.slug.toLowerCase());
      summaries.push(item);
    }
  } catch (err) {
    console.warn('[EditorialStore] Failed querying Notion summaries:', err);
  }

  if (!isVercelRuntime()) {
    const local = await readLocalStore();
    for (const art of local.localArticles) {
      if (!seenSlugs.has(art.slug.toLowerCase())) {
        seenSlugs.add(art.slug.toLowerCase());
        summaries.push({
          id: art.id,
          title: art.title,
          slug: art.slug,
          status: art.status,
          publishedDate: art.publishedDate,
          focusKeyword: art.focusKeyword,
          tags: art.tags,
          plainExcerpt: art.excerpt,
          source: 'local',
        });
      }
    }
  }

  for (const art of fallbackArticlesData) {
    if (!seenSlugs.has(art.slug.toLowerCase())) {
      seenSlugs.add(art.slug.toLowerCase());
      summaries.push({
        id: art.id,
        title: art.title,
        slug: art.slug,
        status: art.status,
        publishedDate: art.publishedDate,
        focusKeyword: art.focusKeyword,
        tags: art.tags,
        plainExcerpt: art.excerpt,
        source: 'fallback',
      });
    }
  }

  return summaries;
}

export async function getLocalPublishedArticles(): Promise<Article[]> {
  if (isVercelRuntime()) return [];
  const local = await readLocalStore();
  return sortArticlesDescending(
    local.localArticles.filter((a) => a.status === 'Published' || a.status === 'Done')
  );
}

/**
 * Checks Notion, KV, and local store to ensure strictly <= 1 Published article per WIB day.
 */
export async function checkAndAcquireDailyPublishLock(
  dateWIB: string
): Promise<{ locked: boolean; reason?: string; existingSlug?: string }> {
  const kv = getKVCredentials();

  // 1. Check KV "done" marker first
  if (kv.configured) {
    const doneVal = await kvCommand(['GET', `${DAILY_DONE_PREFIX}${dateWIB}`]).catch(() => null);
    if (doneVal) {
      return {
        locked: false,
        reason: `Sudah ada artikel yang dipublikasikan hari ini (${dateWIB} WIB).`,
        existingSlug: String(doneVal),
      };
    }
  }

  // 2. Query Notion for Published/Done article on today's WIB date
  const notion = getNotionCredentials();
  if (notion.configured) {
    const notionArticles = await getAllNotionArticleSummaries();
    const publishedToday = notionArticles.find((a) => {
      const statusLower = a.status.trim().toLowerCase();
      const isPub = statusLower === 'published' || statusLower === 'done';
      return isPub && toDateOnlyWIB(a.publishedDate) === dateWIB;
    });
    if (publishedToday) {
      return {
        locked: false,
        reason: `Sudah ada artikel terbit di Notion untuk tanggal ${dateWIB} WIB ("${publishedToday.title}").`,
        existingSlug: publishedToday.slug,
      };
    }
  } else if (!isVercelRuntime()) {
    const local = await readLocalStore();
    const publishedToday = local.localArticles.find(
      (a) =>
        (a.status === 'Published' || a.status === 'Done') &&
        toDateOnlyWIB(a.publishedDate) === dateWIB
    );
    if (publishedToday) {
      return {
        locked: false,
        reason: `Sudah ada artikel terbit secara lokal untuk tanggal ${dateWIB} WIB ("${publishedToday.title}").`,
        existingSlug: publishedToday.slug,
      };
    }
  }

  // 3. Acquire atomic short-lived execution lock in KV to avoid concurrent Cron collision
  if (kv.configured) {
    const lockAcquired = await kvCommand([
      'SET',
      `${DAILY_LOCK_PREFIX}${dateWIB}`,
      new Date().toISOString(),
      'NX',
      'EX',
      600,
    ]);
    if (lockAcquired !== 'OK') {
      return {
        locked: false,
        reason: `Proses publikasi harian untuk ${dateWIB} sedang berjalan atau baru saja selesai.`,
      };
    }
  }

  return { locked: true };
}

export async function markDailyPublishCompleted(dateWIB: string, slug: string): Promise<void> {
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      await kvCommand(['SET', `${DAILY_DONE_PREFIX}${dateWIB}`, slug, 'EX', 60 * 60 * 36]);
    } catch (err) {
      console.warn('[EditorialStore] Failed marking daily completion in KV:', err);
    }
  }
}

export async function releaseDailyPublishLock(dateWIB: string): Promise<void> {
  const kv = getKVCredentials();
  if (kv.configured) {
    try {
      await kvCommand(['DEL', `${DAILY_LOCK_PREFIX}${dateWIB}`]);
    } catch {
      // ignore
    }
  }
}

interface InlineSegment {
  text: string;
  bold?: boolean;
  italic?: boolean;
  href?: string;
}

function decodeBasicEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function parseInlineHtmlToNotionRichText(inlineHtml: string): Array<Record<string, any>> {
  const segments: InlineSegment[] = [];
  const tokenRegex = /(<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>|<(strong|b)>([\s\S]*?)<\/\4>|<(em|i)>([\s\S]*?)<\/\6>)/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(inlineHtml)) !== null) {
    if (match.index > lastIndex) {
      const plain = decodeBasicEntities(
        inlineHtml.slice(lastIndex, match.index).replace(/<[^>]+>/g, '')
      );
      if (plain) segments.push({ text: plain });
    }

    if (match[2] !== undefined && match[3] !== undefined) {
      const hrefRaw = decodeBasicEntities(match[2]).trim();
      const linkUrl = hrefRaw.startsWith('/')
        ? `${PRODUCTION_BASE_URL}${hrefRaw}`
        : /^https?:\/\//i.test(hrefRaw)
        ? hrefRaw
        : undefined;
      const innerText = decodeBasicEntities(match[3].replace(/<[^>]+>/g, ''));
      if (innerText) {
        segments.push({ text: innerText, href: linkUrl });
      }
    } else if (match[5] !== undefined) {
      const boldText = decodeBasicEntities(match[5].replace(/<[^>]+>/g, ''));
      if (boldText) segments.push({ text: boldText, bold: true });
    } else if (match[7] !== undefined) {
      const italicText = decodeBasicEntities(match[7].replace(/<[^>]+>/g, ''));
      if (italicText) segments.push({ text: italicText, italic: true });
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < inlineHtml.length) {
    const tail = decodeBasicEntities(inlineHtml.slice(lastIndex).replace(/<[^>]+>/g, ''));
    if (tail) segments.push({ text: tail });
  }

  const richText: Array<Record<string, any>> = [];
  for (const seg of segments) {
    // Notion max 2000 chars per rich_text object
    for (let i = 0; i < seg.text.length; i += 1900) {
      const chunk = seg.text.slice(i, i + 1900);
      if (!chunk) continue;
      richText.push({
        type: 'text',
        text: {
          content: chunk,
          ...(seg.href ? { link: { url: seg.href } } : {}),
        },
        annotations: {
          bold: Boolean(seg.bold),
          italic: Boolean(seg.italic),
        },
      });
    }
  }

  return richText.length > 0
    ? richText
    : [{ type: 'text', text: { content: '' } }];
}

function htmlToNotionBlocks(
  contentHtml: string,
  highlightedTip?: string
): Array<Record<string, any>> {
  const blocks: Array<Record<string, any>> = [];

  if (highlightedTip && highlightedTip.trim()) {
    blocks.push({
      object: 'block',
      type: 'callout',
      callout: {
        rich_text: parseInlineHtmlToNotionRichText(highlightedTip.trim()),
      },
    });
  }

  const blockRegex = /<(h2|h3|p|blockquote|ul|ol)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(contentHtml)) !== null) {
    const tag = match[1].toLowerCase();
    const inner = match[2];

    if (tag === 'h2') {
      const text = decodeBasicEntities(inner.replace(/<[^>]+>/g, '')).trim();
      if (text) {
        blocks.push({
          object: 'block',
          type: 'heading_2',
          heading_2: { rich_text: [{ type: 'text', text: { content: text.slice(0, 1900) } }] },
        });
      }
    } else if (tag === 'h3') {
      const text = decodeBasicEntities(inner.replace(/<[^>]+>/g, '')).trim();
      if (text) {
        blocks.push({
          object: 'block',
          type: 'heading_3',
          heading_3: { rich_text: [{ type: 'text', text: { content: text.slice(0, 1900) } }] },
        });
      }
    } else if (tag === 'p') {
      const rt = parseInlineHtmlToNotionRichText(inner);
      if (rt.some((item) => item.text?.content?.trim())) {
        blocks.push({
          object: 'block',
          type: 'paragraph',
          paragraph: { rich_text: rt },
        });
      }
    } else if (tag === 'blockquote') {
      const rt = parseInlineHtmlToNotionRichText(inner);
      if (rt.some((item) => item.text?.content?.trim())) {
        blocks.push({
          object: 'block',
          type: 'quote',
          quote: { rich_text: rt },
        });
      }
    } else if (tag === 'ul' || tag === 'ol') {
      const liRegex = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
      let liMatch: RegExpExecArray | null;
      const blockType = tag === 'ul' ? 'bulleted_list_item' : 'numbered_list_item';
      while ((liMatch = liRegex.exec(inner)) !== null) {
        const rt = parseInlineHtmlToNotionRichText(liMatch[1]);
        if (rt.some((item) => item.text?.content?.trim())) {
          blocks.push({
            object: 'block',
            type: blockType,
            [blockType]: { rich_text: rt },
          });
        }
      }
    }
  }

  return blocks;
}

export interface PersistArticleResult {
  success: boolean;
  storageTarget: 'notion' | 'local-dev';
  notionPageId?: string;
  error?: string;
}

export async function persistArticleToCMS(
  article: Article,
  targetStatus: 'Published' | 'Draft',
  qcNotes: string[] = []
): Promise<PersistArticleResult> {
  const notion = getNotionCredentials();

  if (notion.configured) {
    try {
      const dbRes = await fetch(`https://api.notion.com/v1/databases/${notion.databaseId}`, {
        headers: {
          Authorization: `Bearer ${notion.apiKey}`,
          'Notion-Version': '2022-06-28',
        },
      });
      if (!dbRes.ok) {
        const errText = await dbRes.text();
        return {
          success: false,
          storageTarget: 'notion',
          error: `Gagal membaca skema database Notion (${dbRes.status}): ${errText}`,
        };
      }

      const dbData = (await dbRes.json()) as { properties: Record<string, any> };
      const schemaProps = dbData.properties || {};

      let titleKey = 'Title';
      for (const [key, prop] of Object.entries(schemaProps)) {
        if (prop.type === 'title') {
          titleKey = key;
          break;
        }
      }

      const properties: Record<string, any> = {
        [titleKey]: {
          title: [{ type: 'text', text: { content: article.title.slice(0, 200) } }],
        },
      };

      const setRichTextIfExists = (propName: string, value?: string) => {
        if (!value || !schemaProps[propName] || schemaProps[propName].type !== 'rich_text') return;
        properties[propName] = {
          rich_text: [{ type: 'text', text: { content: value.slice(0, 1900) } }],
        };
      };

      setRichTextIfExists('Slug', article.slug);
      setRichTextIfExists('Excerpt', article.excerpt);
      setRichTextIfExists('Meta Description', article.seoDescription || article.excerpt);
      setRichTextIfExists('SEO Title', article.seoTitle);
      setRichTextIfExists('SEO Description', article.seoDescription);
      setRichTextIfExists('Focus Keyword', article.focusKeyword);
      setRichTextIfExists('Alt Text', article.coverImageAlt);
      setRichTextIfExists('Cover Alt', article.coverImageAlt);
      setRichTextIfExists('Author', article.author);
      setRichTextIfExists('QC Notes', qcNotes.join(' | '));

      if (schemaProps['Category']?.type === 'select') {
        const validOptions: string[] =
          schemaProps['Category']?.select?.options?.map((o: any) => o.name) || [];
        let selectedCat: ArticleCategory = article.category;
        if (validOptions.length > 0 && !validOptions.includes(selectedCat)) {
          const matched = validOptions.find(
            (v) => v.toLowerCase() === selectedCat.toLowerCase()
          );
          if (matched) selectedCat = matched;
        }
        properties['Category'] = { select: { name: selectedCat } };
      }

      const coverPropName = schemaProps['Cover Image']
        ? 'Cover Image'
        : schemaProps['Cover']
        ? 'Cover'
        : null;
      if (coverPropName && schemaProps[coverPropName]?.type === 'url') {
        const fullCover = article.coverImage.startsWith('http')
          ? article.coverImage
          : `${PRODUCTION_BASE_URL}${article.coverImage}`;
        properties[coverPropName] = { url: fullCover };
      }

      if (schemaProps['Tags']?.type === 'multi_select') {
        properties['Tags'] = {
          multi_select: article.tags.slice(0, 8).map((t) => ({
            name: t.replace(/,/g, '').slice(0, 90),
          })),
        };
      }

      if (schemaProps['Published Date']?.type === 'date') {
        properties['Published Date'] = {
          date: { start: article.publishedDate },
        };
      }

      if (schemaProps['Updated Date']?.type === 'date') {
        properties['Updated Date'] = {
          date: { start: article.updatedDate || article.publishedDate },
        };
      }

      if (schemaProps['Status']) {
        if (schemaProps['Status'].type === 'select') {
          const opts: string[] =
            schemaProps['Status'].select?.options?.map((o: any) => o.name) || [];
          const desired = targetStatus;
          const fallbackOpt =
            opts.find((o) => o.toLowerCase() === desired.toLowerCase()) ||
            (desired === 'Published'
              ? opts.find((o) => o.toLowerCase() === 'done') || 'Published'
              : opts.find((o) => o.toLowerCase() === 'draft') ||
                opts.find((o) => o.toLowerCase() === 'not started') ||
                'Draft');
          properties['Status'] = { select: { name: fallbackOpt } };
        } else if (schemaProps['Status'].type === 'status') {
          const opts: string[] =
            schemaProps['Status'].status?.options?.map((o: any) => o.name) || [];
          const desiredName =
            targetStatus === 'Published'
              ? opts.find((o) => ['published', 'done'].includes(o.toLowerCase())) || 'Done'
              : opts.find((o) => ['draft', 'not started', 'in progress'].includes(o.toLowerCase())) ||
                'Not started';
          properties['Status'] = { status: { name: desiredName } };
        }
      }

      if (schemaProps['Featured']?.type === 'checkbox') {
        properties['Featured'] = { checkbox: targetStatus === 'Published' };
      }

      const allBlocks = htmlToNotionBlocks(article.contentHtml, article.highlightedTip);
      if (targetStatus === 'Draft' && qcNotes.length > 0) {
        allBlocks.unshift({
          object: 'block',
          type: 'callout',
          callout: {
            rich_text: [
              {
                type: 'text',
                text: {
                  content: `[Draft Review — Alasan Quality Control]: ${qcNotes.join('; ')}`.slice(
                    0,
                    1900
                  ),
                },
              },
            ],
          },
        });
      }

      const initialChildren = allBlocks.slice(0, 95);
      const remainingChildren = allBlocks.slice(95);

      const createRes = await fetch('https://api.notion.com/v1/pages', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${notion.apiKey}`,
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          parent: { database_id: notion.databaseId },
          properties,
          children: initialChildren,
        }),
      });

      if (!createRes.ok) {
        const errBody = await createRes.text();
        return {
          success: false,
          storageTarget: 'notion',
          error: `Notion API create page gagal (${createRes.status}): ${errBody}`,
        };
      }

      const createdPage = (await createRes.json()) as { id: string };

      // Append remaining blocks if article > 95 Notion blocks
      for (let i = 0; i < remainingChildren.length; i += 95) {
        const chunk = remainingChildren.slice(i, i + 95);
        await fetch(`https://api.notion.com/v1/blocks/${createdPage.id}/children`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${notion.apiKey}`,
            'Notion-Version': '2022-06-28',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ children: chunk }),
        });
      }

      return {
        success: true,
        storageTarget: 'notion',
        notionPageId: createdPage.id,
      };
    } catch (err: any) {
      return {
        success: false,
        storageTarget: 'notion',
        error: err?.message || String(err),
      };
    }
  }

  // In production Vercel without Notion credentials, do NOT silently fake persistence
  if (isVercelRuntime()) {
    return {
      success: false,
      storageTarget: 'notion',
      error:
        'NOTION_API_KEY dan NOTION_DATABASE_ID wajib dikonfigurasi di Vercel Environment Variables agar artikel tersimpan secara persisten.',
    };
  }

  // Non-Vercel local dev store fallback
  const local = await readLocalStore();
  const persistedArticle: Article = {
    ...article,
    status: targetStatus,
    qcNotes,
    source: 'local',
  };
  local.localArticles = [
    persistedArticle,
    ...local.localArticles.filter((a) => a.slug !== persistedArticle.slug),
  ];
  await writeLocalStore(local);

  return {
    success: true,
    storageTarget: 'local-dev',
    notionPageId: persistedArticle.id,
  };
}
