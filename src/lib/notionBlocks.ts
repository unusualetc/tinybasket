import { PRODUCTION_BASE_URL } from './sitemapCore.ts';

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

export function parseInlineHtmlToNotionRichText(
  inlineHtml: string
): Array<Record<string, any>> {
  const segments: InlineSegment[] = [];
  const tokenRegex =
    /(<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>|<(strong|b)>([\s\S]*?)<\/\4>|<(em|i)>([\s\S]*?)<\/\6>)/gi;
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
    const tail = decodeBasicEntities(
      inlineHtml.slice(lastIndex).replace(/<[^>]+>/g, '')
    );
    if (tail) segments.push({ text: tail });
  }

  const richText: Array<Record<string, any>> = [];
  for (const seg of segments) {
    // Notion API limits each rich_text segment to 2000 characters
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

export function htmlToNotionBlocks(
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
          heading_2: {
            rich_text: [{ type: 'text', text: { content: text.slice(0, 1900) } }],
          },
        });
      }
    } else if (tag === 'h3') {
      const text = decodeBasicEntities(inner.replace(/<[^>]+>/g, '')).trim();
      if (text) {
        blocks.push({
          object: 'block',
          type: 'heading_3',
          heading_3: {
            rich_text: [{ type: 'text', text: { content: text.slice(0, 1900) } }],
          },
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
