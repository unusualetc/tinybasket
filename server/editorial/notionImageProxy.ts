import dns from 'node:dns/promises';
import net from 'node:net';
import { isNotionPagePubliclyEligible } from '../../src/lib/notion.ts';
import {
  buildInlineContentDisposition,
  buildSeoImageFilename,
  buildSeoImageFilenameStem,
} from '../../src/lib/articleImageMeta.ts';

const NOTION_API_VERSION = '2022-06-28';
const NOTION_UUID_RE =
  /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
const VERSION_TOKEN_RE = /^[a-zA-Z0-9._-]{1,64}$/;
const FILENAME_PARAM_RE = /^[a-z0-9][a-z0-9-]{0,99}(?:\.(?:jpg|jpeg|png|webp|gif|avif))?$/i;
const ALLOWED_KINDS = new Set(['page', 'block'] as const);
const ALLOWED_FIELDS = new Set(['auto', 'cover', 'cover_image', 'cover_prop'] as const);
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

const URL_CACHE_TTL_MS = 10 * 60_000; // 10 minutes
const URL_CACHE_MAX_ENTRIES = 500;
const FETCH_TIMEOUT_MS = 10_000;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_REDIRECTS = 2;
const MAX_PARENT_TRAVERSAL_DEPTH = 5;

export type NotionImageKind = 'page' | 'block';
export type NotionImageField = 'auto' | 'cover' | 'cover_image' | 'cover_prop';

interface CachedResolvedUrl {
  url: string;
  seoStem: string;
  cachedAtMs: number;
}

interface LookupRecord {
  address: string;
  family: number;
}

type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;
type DnsLookupLike = (hostname: string) => Promise<LookupRecord[]>;

const resolvedUrlCache = new Map<string, CachedResolvedUrl>();

export const _notionImageProxyTestHooks: {
  fetchFn: FetchLike | null;
  dnsLookupFn: DnsLookupLike | null;
} = {
  fetchFn: null,
  dnsLookupFn: null,
};

function getFetch(): FetchLike {
  return _notionImageProxyTestHooks.fetchFn || ((url, init) => fetch(url, init));
}

async function lookupHostAddresses(hostname: string): Promise<LookupRecord[]> {
  if (_notionImageProxyTestHooks.dnsLookupFn) {
    return _notionImageProxyTestHooks.dnsLookupFn(hostname);
  }
  const results = await dns.lookup(hostname, { all: true, verbatim: true });
  return results.map((r) => ({ address: r.address, family: r.family }));
}

export function clearNotionImageProxyCache(): void {
  resolvedUrlCache.clear();
}

function getCachedUrl(key: string): { url: string; seoStem: string } | null {
  const entry = resolvedUrlCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.cachedAtMs > URL_CACHE_TTL_MS) {
    resolvedUrlCache.delete(key);
    return null;
  }
  return { url: entry.url, seoStem: entry.seoStem };
}

function setCachedUrl(key: string, url: string, seoStem: string): void {
  if (resolvedUrlCache.size >= URL_CACHE_MAX_ENTRIES) {
    const oldestKey = resolvedUrlCache.keys().next().value;
    if (oldestKey) resolvedUrlCache.delete(oldestKey);
  }
  resolvedUrlCache.set(key, { url, seoStem, cachedAtMs: Date.now() });
}

function normalizeNotionUuid(raw: string): string {
  const compact = raw.replace(/-/g, '').toLowerCase();
  return `${compact.slice(0, 8)}-${compact.slice(8, 12)}-${compact.slice(
    12,
    16
  )}-${compact.slice(16, 20)}-${compact.slice(20, 32)}`;
}

function readSingleQuery(value: unknown): string {
  if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0].trim() : '';
  return typeof value === 'string' ? value.trim() : '';
}

export function parseNotionImageProxyParams(query: Record<string, unknown> | undefined):
  | {
      ok: true;
      kind: NotionImageKind;
      id: string;
      field: NotionImageField;
      version: string;
      filename: string;
    }
  | { ok: false; status: number; error: string } {
  if (!query || typeof query !== 'object') {
    return { ok: false, status: 400, error: 'Parameter gambar tidak valid.' };
  }
  if ('url' in query && readSingleQuery(query.url)) {
    return { ok: false, status: 400, error: 'Parameter url langsung tidak diizinkan.' };
  }

  const rawKind = readSingleQuery(query.kind).toLowerCase();
  const rawId = readSingleQuery(query.id);
  const rawField = readSingleQuery(query.field).toLowerCase() || 'auto';
  const rawVersion = readSingleQuery(query.v);
  const rawFilename = readSingleQuery(query.filename);

  if (!ALLOWED_KINDS.has(rawKind as NotionImageKind)) {
    return { ok: false, status: 400, error: 'Parameter kind tidak valid.' };
  }
  if (!NOTION_UUID_RE.test(rawId)) {
    return { ok: false, status: 400, error: 'Parameter id tidak valid.' };
  }
  if (!ALLOWED_FIELDS.has(rawField as NotionImageField)) {
    return { ok: false, status: 400, error: 'Parameter field tidak valid.' };
  }
  if (rawVersion && !VERSION_TOKEN_RE.test(rawVersion)) {
    return { ok: false, status: 400, error: 'Parameter versi tidak valid.' };
  }
  const safeFilename =
    rawFilename && FILENAME_PARAM_RE.test(rawFilename)
      ? buildSeoImageFilenameStem({ imageMeta: rawFilename })
      : '';

  return {
    ok: true,
    kind: rawKind as NotionImageKind,
    id: normalizeNotionUuid(rawId),
    field: rawField as NotionImageField,
    version: rawVersion,
    filename: safeFilename,
  };
}

function isDisallowedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isDisallowedIpAddress(rawIp: string): boolean {
  const clean = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, '');
  const version = net.isIP(clean);
  if (version === 4) {
    return isDisallowedIpv4(clean);
  }
  if (version === 6) {
    if (clean === '::' || clean === '::1') return true;
    if (clean.startsWith('::ffff:')) {
      const mapped = clean.slice(7);
      if (net.isIP(mapped) === 4) return isDisallowedIpv4(mapped);
    }
    if (/^(fc|fd|fe8|fe9|fea|feb)/i.test(clean)) return true; // ULA / link-local
    if (clean.startsWith('ff')) return true; // multicast
    return false;
  }
  return true;
}

export async function validateSafeImageUpstreamUrl(
  rawUrl: string
): Promise<{ ok: true; url: URL } | { ok: false; reason: string }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'URL gambar tidak valid.' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, reason: 'Protokol gambar tidak diizinkan.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'Kredensial di dalam URL tidak diizinkan.' };
  }

  const hostname = parsed.hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname) {
    return { ok: false, reason: 'Host gambar kosong.' };
  }
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    return { ok: false, reason: 'Host lokal tidak diizinkan.' };
  }

  if (net.isIP(hostname) !== 0) {
    if (isDisallowedIpAddress(hostname)) {
      return { ok: false, reason: 'Alamat IP privat atau internal tidak diizinkan.' };
    }
    return { ok: true, url: parsed };
  }

  try {
    const records = await lookupHostAddresses(hostname);
    if (!Array.isArray(records) || records.length === 0) {
      return { ok: false, reason: 'Host gambar tidak dapat diresolusi.' };
    }
    for (const rec of records) {
      if (isDisallowedIpAddress(rec.address)) {
        return { ok: false, reason: 'Resolusi IP mengarah ke jaringan privat.' };
      }
    }
  } catch {
    return { ok: false, reason: 'Gagal memvalidasi alamat host gambar.' };
  }

  return { ok: true, url: parsed };
}

function extractFileUrlFromNotionFileObj(
  fileObj?: { type?: string; file?: { url?: string }; external?: { url?: string } } | null
): string {
  if (!fileObj || typeof fileObj !== 'object') return '';
  if (fileObj.type === 'file' && typeof fileObj.file?.url === 'string') {
    return fileObj.file.url.trim();
  }
  if (fileObj.type === 'external' && typeof fileObj.external?.url === 'string') {
    return fileObj.external.url.trim();
  }
  if (typeof fileObj.file?.url === 'string') {
    return fileObj.file.url.trim();
  }
  if (typeof fileObj.external?.url === 'string') {
    return fileObj.external.url.trim();
  }
  return '';
}

function extractPageImageUrl(
  page: Record<string, any>,
  field: NotionImageField
): string {
  const props = page.properties || {};
  const fromCoverImageProp = extractFileUrlFromNotionFileObj(props['Cover Image']?.files?.[0]);
  const fromCoverProp = extractFileUrlFromNotionFileObj(props['Cover']?.files?.[0]);
  const fromPageCover = extractFileUrlFromNotionFileObj(page.cover);

  if (field === 'cover_image') return fromCoverImageProp;
  if (field === 'cover_prop') return fromCoverProp;
  if (field === 'cover') return fromPageCover;
  return fromCoverImageProp || fromCoverProp || fromPageCover;
}

async function fetchNotionJson(pathSuffix: string, apiKey: string): Promise<any | null> {
  const res = await getFetch()(`https://api.notion.com/v1/${pathSuffix}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Notion-Version': NOTION_API_VERSION,
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Notion object lookup failed (${res.status})`);
  }
  return res.json();
}

function notionRichTextPlain(items: unknown): string {
  if (!Array.isArray(items)) return '';
  return items
    .map((item) => (typeof item?.plain_text === 'string' ? item.plain_text : ''))
    .join('')
    .trim();
}

function extractPageSeoStem(page: Record<string, any> | null): string {
  const props = page?.properties || {};
  const imageMeta =
    notionRichTextPlain(props['Cover Title']?.rich_text) ||
    notionRichTextPlain(props['Image Title']?.rich_text) ||
    notionRichTextPlain(props['Cover Caption']?.rich_text) ||
    notionRichTextPlain(props['Image Caption']?.rich_text) ||
    '';
  const slug = notionRichTextPlain(props['Slug']?.rich_text) || '';
  const title =
    notionRichTextPlain(props['Title']?.title) ||
    notionRichTextPlain(props['Name']?.title) ||
    '';
  return buildSeoImageFilenameStem({ imageMeta, slug, title, preferSlug: true });
}

async function resolveBlockParentPageEligible(
  block: Record<string, any>,
  apiKey: string
): Promise<{ eligible: boolean; parentPage: Record<string, any> | null }> {
  let current: Record<string, any> | null = block;
  for (let depth = 0; depth < MAX_PARENT_TRAVERSAL_DEPTH && current; depth++) {
    const parent = current.parent;
    if (!parent || typeof parent !== 'object') return { eligible: false, parentPage: null };

    if (parent.type === 'page_id' && typeof parent.page_id === 'string') {
      const parentPage = await fetchNotionJson(`pages/${encodeURIComponent(parent.page_id)}`, apiKey);
      if (!parentPage) return { eligible: false, parentPage: null };
      const eligible = isNotionPagePubliclyEligible(parentPage);
      return { eligible, parentPage: eligible ? parentPage : null };
    }

    if (parent.type === 'block_id' && typeof parent.block_id === 'string') {
      const parentBlock = await fetchNotionJson(
        `blocks/${encodeURIComponent(parent.block_id)}`,
        apiKey
      );
      if (!parentBlock || parentBlock.archived || parentBlock.in_trash) {
        return { eligible: false, parentPage: null };
      }
      current = parentBlock;
      continue;
    }

    return { eligible: false, parentPage: null };
  }
  return { eligible: false, parentPage: null };
}

async function resolveNotionImageUpstreamUrl(params: {
  kind: NotionImageKind;
  id: string;
  field: NotionImageField;
  version: string;
  apiKey: string;
}): Promise<
  | { ok: true; url: string; seoStem: string }
  | { ok: false; status: number; error: string }
> {
  const cacheKey = `${params.kind}:${params.id}:${params.field}:${params.version}`;
  const cached = getCachedUrl(cacheKey);
  if (cached) {
    return { ok: true, url: cached.url, seoStem: cached.seoStem };
  }

  if (params.kind === 'page') {
    const page = await fetchNotionJson(`pages/${encodeURIComponent(params.id)}`, params.apiKey);
    if (!page || !isNotionPagePubliclyEligible(page)) {
      return { ok: false, status: 404, error: 'Gambar artikel tidak ditemukan.' };
    }
    const url = extractPageImageUrl(page, params.field);
    if (!url) {
      return { ok: false, status: 404, error: 'Gambar sampul belum tersedia.' };
    }
    const seoStem = extractPageSeoStem(page);
    setCachedUrl(cacheKey, url, seoStem);
    return { ok: true, url, seoStem };
  }

  const block = await fetchNotionJson(`blocks/${encodeURIComponent(params.id)}`, params.apiKey);
  if (!block || block.archived || block.in_trash || block.type !== 'image') {
    return { ok: false, status: 404, error: 'Gambar artikel tidak ditemukan.' };
  }
  const { eligible, parentPage } = await resolveBlockParentPageEligible(block, params.apiKey);
  if (!eligible) {
    return { ok: false, status: 404, error: 'Gambar artikel tidak tersedia.' };
  }
  const url = extractFileUrlFromNotionFileObj(block.image);
  if (!url) {
    return { ok: false, status: 404, error: 'Sumber gambar tidak ditemukan.' };
  }
  const blockCaption = notionRichTextPlain(block.image?.caption);
  const parentSlug = notionRichTextPlain(parentPage?.properties?.['Slug']?.rich_text);
  const parentTitle =
    notionRichTextPlain(parentPage?.properties?.['Title']?.title) ||
    notionRichTextPlain(parentPage?.properties?.['Name']?.title);
  const seoStem = buildSeoImageFilenameStem({
    imageMeta: blockCaption,
    slug: parentSlug,
    title: parentTitle,
  });
  setCachedUrl(cacheKey, url, seoStem);
  return { ok: true, url, seoStem };
}

function normalizeImageMime(contentTypeHeader: string | null): string | null {
  if (!contentTypeHeader) return null;
  const raw = contentTypeHeader.split(';')[0]?.trim().toLowerCase() || '';
  if (raw === 'image/jpg') return 'image/jpeg';
  return ALLOWED_IMAGE_MIME_TYPES.has(raw) ? raw : null;
}

async function readResponseWithSizeLimit(
  response: Response,
  maxBytes: number
): Promise<{ ok: true; buffer: Buffer } | { ok: false; status: number; error: string }> {
  const lengthHeader = response.headers.get('content-length');
  if (lengthHeader) {
    const parsedLength = Number(lengthHeader);
    if (Number.isFinite(parsedLength) && parsedLength > maxBytes) {
      return { ok: false, status: 413, error: 'Ukuran gambar melebihi batas maksimum.' };
    }
  }

  if (!response.body) {
    const arr = await response.arrayBuffer();
    if (arr.byteLength > maxBytes) {
      return { ok: false, status: 413, error: 'Ukuran gambar melebihi batas maksimum.' };
    }
    return { ok: true, buffer: Buffer.from(arr) };
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      try {
        await reader.cancel();
      } catch {
        // ignore cancel error
      }
      return { ok: false, status: 413, error: 'Ukuran gambar melebihi batas maksimum.' };
    }
    chunks.push(value);
  }

  return { ok: true, buffer: Buffer.concat(chunks) };
}

async function fetchUpstreamImageSafely(initialUrl: string): Promise<
  | { ok: true; buffer: Buffer; contentType: string }
  | { ok: false; status: number; error: string }
> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const validation = await validateSafeImageUpstreamUrl(currentUrl);
    if (!validation.ok) {
      return { ok: false, status: 400, error: validation.reason };
    }

    const res = await getFetch()(validation.url.toString(), {
      method: 'GET',
      redirect: 'manual',
      headers: {
        Accept: 'image/avif,image/webp,image/png,image/jpeg,image/gif',
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location || hop === MAX_REDIRECTS) {
        return { ok: false, status: 502, error: 'Pengalihan gambar tidak valid.' };
      }
      try {
        currentUrl = new URL(location, validation.url).toString();
      } catch {
        return { ok: false, status: 502, error: 'Lokasi pengalihan gambar tidak valid.' };
      }
      continue;
    }

    if (!res.ok) {
      return {
        ok: false,
        status: res.status === 404 ? 404 : 502,
        error: 'Gagal memuat gambar dari sumber.',
      };
    }

    const mime = normalizeImageMime(res.headers.get('content-type'));
    if (!mime) {
      return { ok: false, status: 415, error: 'Format konten gambar tidak didukung.' };
    }

    const bodyResult = await readResponseWithSizeLimit(res, MAX_IMAGE_BYTES);
    if (!bodyResult.ok) return bodyResult;

    return { ok: true, buffer: bodyResult.buffer, contentType: mime };
  }

  return { ok: false, status: 502, error: 'Terlalu banyak pengalihan gambar.' };
}

function sendError(res: any, status: number, message: string): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.status(status).json({ error: message });
}

export async function notionImageHandler(req: any, res: any): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    sendError(res, 405, 'Method Not Allowed');
    return;
  }

  const parsed = parseNotionImageProxyParams(req.query);
  if (!parsed.ok) {
    sendError(res, parsed.status, parsed.error);
    return;
  }

  const apiKey = (process.env.NOTION_API_KEY || '').trim();
  if (!apiKey) {
    sendError(res, 503, 'Integrasi gambar belum dikonfigurasi.');
    return;
  }

  try {
    const resolved = await resolveNotionImageUpstreamUrl({
      kind: parsed.kind,
      id: parsed.id,
      field: parsed.field,
      version: parsed.version,
      apiKey,
    });
    if (!resolved.ok) {
      sendError(res, resolved.status, resolved.error);
      return;
    }

    let seoStem = parsed.filename || resolved.seoStem;
    let imageResult = await fetchUpstreamImageSafely(resolved.url);
    // If cached signed URL just expired or upstream fetch failed (404/502), clear cache entry and retry once with fresh Notion fetch
    if (!imageResult.ok && (imageResult.status === 404 || imageResult.status === 502)) {
      const cacheKey = `${parsed.kind}:${parsed.id}:${parsed.field}:${parsed.version}`;
      resolvedUrlCache.delete(cacheKey);
      const freshResolved = await resolveNotionImageUpstreamUrl({
        kind: parsed.kind,
        id: parsed.id,
        field: parsed.field,
        version: parsed.version,
        apiKey,
      });
      if (freshResolved.ok) {
        seoStem = parsed.filename || freshResolved.seoStem;
        imageResult = await fetchUpstreamImageSafely(freshResolved.url);
      }
    }

    if (!imageResult.ok) {
      sendError(res, imageResult.status, imageResult.error);
      return;
    }

    const seoFilename = buildSeoImageFilename({
      imageMeta: seoStem,
      mimeType: imageResult.contentType,
    });
    const cacheControl = parsed.version
      ? 'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400'
      : 'public, max-age=60, s-maxage=300, stale-while-revalidate=300';

    res.setHeader('Content-Type', imageResult.contentType);
    res.setHeader('Content-Length', String(imageResult.buffer.byteLength));
    res.setHeader('Content-Disposition', buildInlineContentDisposition(seoFilename));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', cacheControl);

    if (req.method === 'HEAD') {
      res.status(200).end();
      return;
    }

    res.status(200).send(imageResult.buffer);
  } catch (err) {
    console.warn('[NotionImageProxy] Failed serving image:', err instanceof Error ? err.message : err);
    sendError(res, 502, 'Gagal mengambil gambar artikel.');
  }
}
