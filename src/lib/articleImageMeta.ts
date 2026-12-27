/**
 * Pure helpers for blog image metadata:
 * - Native hover tooltip `title` resolution (separate from `alt` text)
 * - SEO-friendly lowercase hyphenated filename generation matching actual MIME type
 *
 * Strictly zero DOM, Node, or image-asset imports so it runs identically
 * in browser React, SSR, Notion sync, image proxy, and Node tests.
 */

const GENERIC_IMAGE_LABELS = new Set([
  '',
  'ilustrasi artikel sobatbunda',
  'gambar artikel sobatbunda',
  'artikel sobatbunda',
  'sobatbunda',
  'image',
  'gambar',
  'foto',
]);

const KNOWN_IMAGE_EXTENSIONS_RE = /\.(?:jpe?g|png|webp|gif|avif|bmp|svg)$/i;
const MAX_STEM_LENGTH = 80;

function isGenericLabel(value?: string | null): boolean {
  const clean = (value || '').trim().replace(/\s+/g, ' ').toLowerCase();
  return !clean || GENERIC_IMAGE_LABELS.has(clean);
}

/**
 * Normalizes any text (caption, metadata, slug, or title) into a safe
 * lowercase hyphen-separated filename stem (without extension).
 */
export function sanitizeImageFilenameStem(input?: string | null): string {
  const raw = String(input || '')
    .trim()
    .replace(KNOWN_IMAGE_EXTENSIONS_RE, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!raw) return 'artikel-sobatbunda';
  if (raw.length <= MAX_STEM_LENGTH) return raw;
  const sliced = raw.slice(0, MAX_STEM_LENGTH).replace(/-+[^-]*$/, '').replace(/-+$/, '');
  return sliced || raw.slice(0, MAX_STEM_LENGTH).replace(/-+$/, '') || 'artikel-sobatbunda';
}

/**
 * Builds an SEO-friendly filename stem ending with `-sobatbunda` (without extension).
 * Example: `cara-mengatasi-bayi-susah-makan-sobatbunda`
 */
export function buildSeoImageFilenameStem(params: {
  imageMeta?: string | null;
  slug?: string | null;
  title?: string | null;
  preferSlug?: boolean;
}): string {
  const suffix = '-sobatbunda';
  const metaClean = !isGenericLabel(params.imageMeta) ? String(params.imageMeta).trim() : '';
  const slugClean = !isGenericLabel(params.slug) ? String(params.slug).trim() : '';
  const titleClean = !isGenericLabel(params.title) ? String(params.title).trim() : '';

  const chosen = params.preferSlug
    ? metaClean || slugClean || titleClean
    : metaClean || slugClean || titleClean;

  if (!chosen) return `artikel${suffix}`;

  const baseStem = sanitizeImageFilenameStem(chosen);
  if (baseStem === 'sobatbunda') return `artikel${suffix}`;
  if (baseStem.endsWith(suffix)) return baseStem;

  const maxBaseLength = MAX_STEM_LENGTH - suffix.length;
  const trimmedBase =
    baseStem.length > maxBaseLength
      ? baseStem.slice(0, maxBaseLength).replace(/-+[^-]*$/, '').replace(/-+$/, '') ||
        baseStem.slice(0, maxBaseLength).replace(/-+$/, '')
      : baseStem;

  return trimmedBase ? `${trimmedBase}${suffix}` : `artikel${suffix}`;
}

/**
 * Maps a verified raster MIME type to its canonical file extension.
 */
export function mimeTypeToImageExtension(
  mimeType?: string | null
): 'jpg' | 'png' | 'webp' | 'gif' | 'avif' {
  const raw = String(mimeType || '').split(';')[0]?.trim().toLowerCase() || '';
  if (raw === 'image/png') return 'png';
  if (raw === 'image/webp') return 'webp';
  if (raw === 'image/gif') return 'gif';
  if (raw === 'image/avif') return 'avif';
  return 'jpg';
}

/**
 * Builds the complete SEO-friendly filename with extension matching the actual MIME type.
 * Example: `cara-mengatasi-bayi-susah-makan-sobatbunda.webp`
 */
export function buildSeoImageFilename(params: {
  imageMeta?: string | null;
  slug?: string | null;
  title?: string | null;
  mimeType?: string | null;
  preferSlug?: boolean;
}): string {
  const stem = buildSeoImageFilenameStem(params);
  const ext = mimeTypeToImageExtension(params.mimeType);
  return `${stem}.${ext}`;
}

/**
 * Resolves the native HTML `title` attribute (hover tooltip) for an article image.
 * Priority: explicit image metadata/title -> image caption -> article title.
 * Kept intentionally separate from `alt` text resolution.
 */
export function resolveArticleImageTitle(params: {
  imageTitle?: string | null;
  caption?: string | null;
  articleTitle?: string | null;
  slug?: string | null;
}): string {
  const explicitTitle = !isGenericLabel(params.imageTitle)
    ? String(params.imageTitle).trim()
    : '';
  if (explicitTitle) return explicitTitle;

  const caption = !isGenericLabel(params.caption)
    ? String(params.caption).trim()
    : '';
  if (caption) return caption;

  const articleTitle = (params.articleTitle || '').trim();
  if (articleTitle) return articleTitle;

  const cleanSlug = (params.slug || '').trim();
  if (cleanSlug) {
    return cleanSlug
      .replace(/[-_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }

  return 'Artikel SobatBunda';
}

/**
 * Builds an RFC 6266-safe `inline` Content-Disposition header value so browsers
 * render the image normally while suggesting the SEO filename on Save Image As.
 */
export function buildInlineContentDisposition(filename: string): string {
  const match = String(filename || '').trim().match(/^([a-z0-9-]+)\.(jpg|png|webp|gif|avif)$/i);
  const safeName = match
    ? `${match[1].toLowerCase()}.${match[2].toLowerCase()}`
    : 'artikel-sobatbunda.jpg';
  return `inline; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`;
}
