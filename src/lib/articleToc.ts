export interface ArticleTocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

function decodeHtmlEntities(input: string): string {
  return String(input || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    })
    .replace(/&amp;/gi, '&');
}

function stripTags(html: string): string {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugifyHeading(text: string): string {
  const normalized = String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return normalized || 'bagian';
}

function ensureUniqueId(baseId: string, usedIds: Set<string>): string {
  const cleanBase = slugifyHeading(baseId);
  if (!usedIds.has(cleanBase)) {
    usedIds.add(cleanBase);
    return cleanBase;
  }
  let suffix = 2;
  while (usedIds.has(`${cleanBase}-${suffix}`)) {
    suffix += 1;
  }
  const nextId = `${cleanBase}-${suffix}`;
  usedIds.add(nextId);
  return nextId;
}

function escapeAttr(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Extracts H2 and H3 headings from article HTML in document order and ensures each
 * heading carries a unique `id` attribute for smooth anchor scrolling & active tracking.
 * Does not alter heading wording, order, or surrounding article content.
 */
export function prepareArticleHtmlWithToc(html: string): {
  html: string;
  items: ArticleTocItem[];
} {
  if (!html) {
    return { html: html || '', items: [] };
  }

  const items: ArticleTocItem[] = [];
  const usedIds = new Set<string>();

  const updatedHtml = html.replace(
    /<h([23])(\b[^>]*)>([\s\S]*?)<\/h\1>/gi,
    (_full, levelStr: string, rawAttrs: string, innerHtml: string) => {
      const level = Number(levelStr) as 2 | 3;
      const text = decodeHtmlEntities(stripTags(innerHtml));
      if (!text) {
        return _full;
      }

      const existingIdMatch = rawAttrs.match(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const existingId = (
        existingIdMatch?.[1] ??
        existingIdMatch?.[2] ??
        existingIdMatch?.[3] ??
        ''
      ).trim();

      const id = ensureUniqueId(existingId || text, usedIds);
      items.push({ id, text, level });

      if (existingIdMatch) {
        const replacedAttrs = rawAttrs.replace(
          /\bid\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i,
          `id="${escapeAttr(id)}"`
        );
        return `<h${level}${replacedAttrs}>${innerHtml}</h${level}>`;
      }

      return `<h${level}${rawAttrs} id="${escapeAttr(id)}">${innerHtml}</h${level}>`;
    }
  );

  return { html: updatedHtml, items };
}

/**
 * Measures the live bottom edge of the sticky site header so progress bars
 * and heading scroll offsets stay aligned across desktop, tablet, and compact mobile headers.
 */
export function getStickyHeaderHeight(): number {
  if (typeof document === 'undefined') return 96;
  const headerContainer = document.querySelector<HTMLElement>('[data-site-header="true"]');
  if (headerContainer) {
    const rect = headerContainer.getBoundingClientRect();
    if (rect.height > 0) {
      return Math.max(0, Math.round(rect.bottom));
    }
  }
  const fallbackHeader = document.querySelector<HTMLElement>('header');
  if (fallbackHeader) {
    const rect = fallbackHeader.getBoundingClientRect();
    if (rect.height > 0) {
      return Math.max(0, Math.round(rect.bottom));
    }
  }
  return 96;
}
