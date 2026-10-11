export type ArticleCategory =
  | 'MPASI'
  | 'Nutrisi Bayi'
  | 'Nutrisi Anak'
  | 'Resep MPASI'
  | 'Resep'
  | 'Tips Bunda'
  | 'Feeding'
  | 'Parenting'
  | 'Produk SobatBunda'
  | string;

export type ArticleStatus = 'Draft' | 'Published' | 'Done' | 'In progress' | 'Not started';

export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  coverImage: string;
  category: ArticleCategory;
  author: string;
  publishedDate: string;
  updatedDate: string;
  status: ArticleStatus;
  featured: boolean;
  seoTitle: string;
  seoDescription: string;
  tags: string[];
  contentHtml: string;
  highlightedTip?: string;
  relatedProductSlugs: string[];
  source: 'notion' | 'fallback';
}

export interface ContentProvider {
  getArticles(): Promise<Article[]>;
  getArticleBySlug(slug: string): Promise<Article | undefined>;
  getFeaturedArticles(limit?: number): Promise<Article[]>;
  getArticlesByCategory(category: string): Promise<Article[]>;
  getRelatedArticles(article: Article, limit?: number): Promise<Article[]>;
}

const editorialCover1 = '/src/assets/images/artikel-suasana-makan-tenang.jpg';
const editorialCover2 = '/src/assets/images/artikel-pilih-pilih-makanan.jpg';
const editorialCover3 = '/src/assets/images/artikel-ide-padu-padan.jpg';
const editorialCover4 = '/src/assets/images/artikel-cara-simpan-stok.jpg';

const PRODUCT_LONG_TAIL_KEYWORDS: Array<{ slug: string; keywords: string[] }> = [
  {
    slug: 'kremesan-ikan-kembung',
    keywords: [
      'kremesan ikan kembung',
      'kremesan bayi ikan kembung',
      'kremesan kembung',
      'ikan kembung',
    ],
  },
  {
    slug: 'kremesan-hati-ayam',
    keywords: [
      'kremesan hati ayam',
      'kremesan bayi hati ayam',
      'hati ayam',
    ],
  },
  {
    slug: 'kremesan-daging-sapi',
    keywords: [
      'kremesan daging sapi',
      'kremesan bayi daging sapi',
      'kremesan sapi',
      'daging sapi',
    ],
  },
  {
    slug: 'kremesan-otak-sapi',
    keywords: [
      'kremesan otak sapi',
      'kremesan bayi otak sapi',
      'otak sapi',
    ],
  },
  {
    slug: 'kremesan-bebek',
    keywords: [
      'kremesan bebek',
      'kremesan bayi bebek',
      'kremesan daging bebek',
      'daging bebek',
    ],
  },
  {
    slug: 'kremesan-teri-nasi',
    keywords: [
      'kremesan teri nasi',
      'kremesan bayi teri nasi',
      'kremesan ikan teri',
      'kremesan teri',
      'teri nasi',
      'ikan teri',
    ],
  },
  {
    slug: 'kremesan-ikan-tenggiri',
    keywords: [
      'kremesan ikan tenggiri',
      'kremesan bayi ikan tenggiri',
      'kremesan tenggiri',
      'ikan tenggiri',
    ],
  },
  {
    slug: 'kremesan-ayam-kampung',
    keywords: [
      'kremesan ayam kampung',
      'kremesan bayi ayam kampung',
      'kremesan ayam',
    ],
  },
  {
    slug: 'kremesan-ikan-gabus',
    keywords: [
      'kremesan ikan gabus',
      'kremesan bayi ikan gabus',
      'kremesan gabus',
      'ikan gabus',
    ],
  },
  {
    slug: 'kremesan-ikan-lele',
    keywords: [
      'kremesan ikan lele',
      'kremesan bayi ikan lele',
      'kremesan lele',
    ],
  },
  {
    slug: 'abon-ayam',
    keywords: [
      'abon ayam kampung',
      'abon bayi ayam kampung',
      'abon bayi ayam',
      'abon ayam',
    ],
  },
  {
    slug: 'abon-ikan-lele',
    keywords: [
      'abon ikan lele',
      'abon bayi ikan lele',
      'abon lele',
    ],
  },
];

/**
 * Automatically detects specific product slugs mentioned via long-tail keywords
 * in the article text. Generic mentions like "Kremesan Bayi" or "Abon SobatBunda"
 * do NOT trigger any product matches.
 */
export function detectMentionedProductSlugs(rawText: string): string[] {
  if (!rawText) return [];
  const plain = rawText
    .replace(/<[^>]+>/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ');

  const matchedSlugs: string[] = [];
  for (const entry of PRODUCT_LONG_TAIL_KEYWORDS) {
    const isMatched = entry.keywords.some((kw) => plain.includes(kw));
    if (isMatched) {
      matchedSlugs.push(entry.slug);
    }
  }
  return matchedSlugs;
}

/**
 * Fallback Editorial Articles used when NOTION_API_KEY / NOTION_DATABASE_ID
 * are not configured yet or if the Notion API is temporarily unreachable.
 * Ensures the website never crashes and shows how Notion articles render.
 */
export const fallbackArticlesData: Article[] = [
  {
    id: 'notion-article-01',
    title: 'Menyiapkan Suasana Makan yang Tenang & Menyenangkan di Rumah',
    slug: 'menyiapkan-suasana-makan-yang-tenang-di-rumah',
    excerpt:
      'Waktu makan si kecil tidak selalu harus terasa menegangkan. Simak langkah-langkah sederhana membangun rutinitas meja makan yang hangat bagi Bunda dan si kecil.',
    coverImage: editorialCover1,
    category: 'MPASI',
    author: 'Tim Dapur SobatBunda',
    publishedDate: '2026-09-18',
    updatedDate: '2026-09-20',
    status: 'Published',
    featured: true,
    seoTitle: 'Menyiapkan Suasana Makan MPASI yang Tenang di Rumah — SobatBunda',
    seoDescription:
      'Tips praktis untuk Bunda dalam menciptakan rutinitas makan MPASI yang hangat, tenang, dan menyenangkan bersama si kecil di rumah.',
    tags: ['MPASI', 'Rutinitas Makan', 'Tips Bunda'],
    highlightedTip:
      'Tips Kecil SobatBunda: Tarik napas sejenak sebelum sesi makan dimulai—ketenangan Bunda sering kali menular pada suasana hati si kecil di kursi makannya.',
    relatedProductSlugs: [],
    source: 'fallback',
    contentHtml: `
      <p>Memasuki masa MPASI, wajar sekali bila Bunda memiliki banyak pertanyaan di kepala—mulai dari menu apa yang ingin dimasak hari ini, hingga bagaimana respons si kecil terhadap rasa dan tekstur baru di piringnya.</p>
      <h2>1. Jadikan Meja Makan Ruang Eksplorasi</h2>
      <p>Bagi si kecil, waktu makan bukan sekadar mengisi perut, melainkan momen mengenal warna, aroma, suhu hangat, serta bentuk sendok dan mangkuknya. Biarkan si kecil mengamati makanannya dengan rasa ingin tahu.</p>
      <h2>2. Siapkan Pendamping Praktis di Dapur</h2>
      <p>Ada hari-hari ketika Bunda punya waktu luang untuk memasak lama, dan ada pula hari yang sibuk. Menyediakan pendamping praktis seperti <strong>Kremesan Bayi</strong> atau <strong>Abon SobatBunda</strong> dapat membantu Bunda menyajikan variasi taburan dengan cepat di atas bubur atau nasi hangat.</p>
      <blockquote>"Setiap suapan kecil adalah bagian dari perjalanan belajar bersama antara Bunda dan si kecil."</blockquote>
      <h2>3. Fokus pada Kebersamaan, Bukan Kesempurnaan</h2>
      <p>Tidak apa-apa bila sesekali porsi makan belum habis atau meja makan sedikit berantakan. Duduk bersama, tersenyum, dan menemani si kecil dengan sabar adalah hadiah berharga di setiap jam makan.</p>
    `,
  },
  {
    id: 'notion-article-02',
    title: 'Ide Padu Padan Taburan Kremesan & Abon untuk Menu Harian Si Kecil',
    slug: 'ide-padu-padan-taburan-kremesan-dan-abon-mpasi',
    excerpt:
      'Bosan dengan tampilan bubur atau nasi tim yang itu-itu saja? Ini beberapa ide penyajian praktis menggunakan taburan dari dapur SobatBunda.',
    coverImage: editorialCover3,
    category: 'Resep',
    author: 'Tim Dapur SobatBunda',
    publishedDate: '2026-09-24',
    updatedDate: '2026-09-24',
    status: 'Published',
    featured: true,
    seoTitle: 'Ide Padu Padan Taburan Kremesan & Abon untuk Menu MPASI — SobatBunda',
    seoDescription:
      'Inspirasi menyajikan Kremesan Bayi dan Abon SobatBunda di atas bubur hangat, nasi tim, maupun menu MPASI rumahan.',
    tags: ['Resep', 'Kremesan Bayi', 'Abon'],
    highlightedTip:
      'Tips Penyajian: Taburkan Kremesan Bayi sesaat sebelum makanan disajikan agar tekstur renyahnya memberikan sensasi menarik bagi si kecil.',
    relatedProductSlugs: ['abon-ayam', 'abon-ikan-lele', 'kremesan-ikan-kembung', 'kremesan-teri-nasi'],
    source: 'fallback',
    contentHtml: `
      <p>Terkadang perubahan kecil pada tampilan atau tekstur makanan di mangkuk sudah cukup untuk membuat si kecil kembali antusias menyambut sendok makannya.</p>
      <h2>1. Bubur Hangat dengan Taburan Abon Lembut</h2>
      <p>Saat menyajikan bubur nasi hangat atau kentang tumbuk, tambahkan taburan <strong>Abon Ayam Kampung</strong> atau <strong>Abon Ikan Lele</strong> di bagian atas. Teksturnya yang sehalus kapas mudah menyatu dengan suapan hangat si kecil.</p>
      <h2>2. Nasi Tim & Sup Sayur dengan Kremesan Bayi</h2>
      <p>Untuk menu makan siang, padukan nasi tim dan kuah sayur rumahan dengan taburan <strong>Kremesan Ikan Kembung</strong> atau <strong>Kremesan Teri Nasi</strong>. Aroma kaldu alaminya membuat makan siang lebih menggugah selera.</p>
      <h2>3. Bekal Praktis Saat Bepergian</h2>
      <p>Kemasan SobatBunda mudah dimasukkan ke dalam tas perlengkapan si kecil. Cukup bawa nasi hangat atau bubur dalam wadah termos, lalu taburkan saat waktu makan tiba.</p>
    `,
  },
  {
    id: 'notion-article-03',
    title: 'Ketika Si Kecil Mulai Pilih-Pilih Makanan: Catatan Hangat untuk Bunda',
    slug: 'ketika-si-kecil-mulai-pilih-pilih-makanan',
    excerpt:
      'Fase gerakan tutup mulut atau pilih-pilih menu sering membuat Bunda khawatir. Yuk, kenali cara menyikapinya dengan kepala dingin dan hati tenang.',
    coverImage: editorialCover2,
    category: 'Tips Bunda',
    author: 'Tim Dapur SobatBunda',
    publishedDate: '2026-09-29',
    updatedDate: '2026-09-29',
    status: 'Published',
    featured: false,
    seoTitle: 'Menghadapi Si Kecil yang Pilih-Pilih Makanan — Tips SobatBunda',
    seoDescription:
      'Catatan hangat untuk Bunda ketika menghadapi si kecil yang sedang pilih-pilih makanan di masa MPASI.',
    tags: ['Tips Bunda', 'Feeding', 'Parenting'],
    highlightedTip:
      'Tips Kecil: Sajikan porsi kecil terlebih dahulu agar piring tidak terlihat penuh dan mengintimidasi bagi si kecil.',
    relatedProductSlugs: ['kremesan-hati-ayam', 'kremesan-otak-sapi'],
    source: 'fallback',
    contentHtml: `
      <p>Hampir setiap Bunda pernah mengalami momen ketika menu yang kemarin disukai si kecil, hari ini tiba-tiba ditolak. Hal ini adalah bagian alami dari proses tumbuh dan belajar mengenal preferensi rasa.</p>
      <h2>1. Variasikan Bentuk dan Penyajian</h2>
      <p>Makanan yang sama bisa terlihat baru bagi si kecil bila disajikan di mangkuk berbeda, dibentuk menjadi bola-bola nasi kecil, atau diberi taburan gurih seperti <strong>Kremesan Hati Ayam</strong> dan <strong>Kremesan Otak Sapi</strong> yang menggugah selera.</p>
      <h2>2. Hindari Memaksa, Jaga Jadwal Makan Teratur</h2>
      <p>Menjaga jeda waktu antara jam makan utama dan waktu camilan membantu si kecil mengenali rasa lapar secara alami saat duduk di kursi makan.</p>
    `,
  },
  {
    id: 'notion-article-04',
    title: 'Cara Menyimpan Stok Lauk Kering & Taburan MPASI Agar Tetap Terjaga',
    slug: 'cara-menyimpan-stok-taburan-mpasi-di-rumah',
    excerpt:
      'Panduan ringkas menyimpan produk Kremesan Bayi dan Abon di dapur rumah agar kualitas, aroma, dan kerenyahannya tetap terjaga setiap kali dibuka.',
    coverImage: editorialCover4,
    category: 'Produk SobatBunda',
    author: 'Tim Dapur SobatBunda',
    publishedDate: '2026-10-02',
    updatedDate: '2026-10-02',
    status: 'Published',
    featured: false,
    seoTitle: 'Cara Menyimpan Kremesan Bayi & Abon MPASI — SobatBunda',
    seoDescription:
      'Panduan praktis menyimpan Kremesan Bayi dan Abon SobatBunda di rumah agar tetap higienis dan renyah.',
    tags: ['Penyimpanan', 'Produk SobatBunda', 'Tips Dapur'],
    highlightedTip:
      'Selalu gunakan sendok yang bersih dan benar-benar kering setiap kali mengambil kremesan atau abon dari dalam kemasan.',
    relatedProductSlugs: [],
    source: 'fallback',
    contentHtml: `
      <p>Menyimpan stok taburan pendamping makan dengan tepat akan membantu menjaga kualitas produk dari suapan pertama hingga suapan terakhir.</p>
      <h2>1. Gunakan Sendok Bersih dan Kering</h2>
      <p>Uap air dari makanan hangat atau sendok yang basah dapat memengaruhi kerenyahan kremesan maupun daya simpan abon. Tuang atau ambil dengan sendok kering terlebih dahulu.</p>
      <h2>2. Rapatkan Kembali Penutup Kemasan</h2>
      <p>Segera keluarkan udara berlebih dan tutup rapat kembali kemasan setelah digunakan, lalu simpan di lemari dapur yang sejuk serta jauh dari kompor atau sinar matahari langsung.</p>
    `,
  },
];

interface NotionRichTextItem {
  plain_text?: string;
  href?: string | null;
  annotations?: {
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    code?: boolean;
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function richTextToPlain(richText?: NotionRichTextItem[]): string {
  if (!Array.isArray(richText)) return '';
  return richText.map((t) => t.plain_text || '').join('');
}

function richTextToHtml(richText?: NotionRichTextItem[]): string {
  if (!Array.isArray(richText)) return '';
  return richText
    .map((item) => {
      let text = escapeHtml(item.plain_text || '');
      if (item.annotations?.bold) text = `<strong>${text}</strong>`;
      if (item.annotations?.italic) text = `<em>${text}</em>`;
      if (item.annotations?.underline) text = `<u>${text}</u>`;
      if (item.annotations?.code) text = `<code>${text}</code>`;
      if (item.href) {
        text = `<a href="${escapeHtml(item.href)}" rel="noopener noreferrer">${text}</a>`;
      }
      return text;
    })
    .join('');
}

/**
 * Converts Notion blocks into semantic HTML for the editorial article view.
 */
export function convertNotionBlocksToHtml(blocks: Array<Record<string, any>>): string {
  if (!Array.isArray(blocks) || blocks.length === 0) return '';

  const htmlParts: string[] = [];

  for (const block of blocks) {
    const type = block.type;
    const data = block[type];
    if (!data) continue;

    switch (type) {
      case 'paragraph':
        htmlParts.push(`<p>${richTextToHtml(data.rich_text)}</p>`);
        break;
      case 'heading_1':
        htmlParts.push(`<h2>${richTextToHtml(data.rich_text)}</h2>`);
        break;
      case 'heading_2':
        htmlParts.push(`<h2>${richTextToHtml(data.rich_text)}</h2>`);
        break;
      case 'heading_3':
        htmlParts.push(`<h3>${richTextToHtml(data.rich_text)}</h3>`);
        break;
      case 'bulleted_list_item':
        htmlParts.push(`<ul><li>${richTextToHtml(data.rich_text)}</li></ul>`);
        break;
      case 'numbered_list_item':
        htmlParts.push(`<ol><li>${richTextToHtml(data.rich_text)}</li></ol>`);
        break;
      case 'quote':
        htmlParts.push(`<blockquote>${richTextToHtml(data.rich_text)}</blockquote>`);
        break;
      case 'callout':
        htmlParts.push(
          `<aside class="notion-callout">${richTextToHtml(data.rich_text)}</aside>`
        );
        break;
      case 'image': {
        const imgUrl = data.external?.url || data.file?.url || '';
        const caption = richTextToPlain(data.caption);
        if (imgUrl) {
          htmlParts.push(
            `<figure><img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(
              caption || 'Ilustrasi Artikel SobatBunda'
            )}" loading="lazy" referrerpolicy="no-referrer" />${
              caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ''
            }</figure>`
          );
        }
        break;
      }
      default:
        break;
    }
  }

  return htmlParts.join('\n');
}

/**
 * Centralized Notion Content Provider
 * - Server-side only when using NOTION_API_KEY
 * - In-memory TTL cache to avoid repeated Notion API calls across components
 * - Graceful fallback to normalized editorial articles when Notion env vars are unset
 */
export class NotionContentProvider implements ContentProvider {
  private cache: { articles: Article[]; expiresAt: number } | null = null;
  private readonly ttlMs = 1000 * 30; // 30 seconds cache for fast Notion updates

  private getServerCredentials(): { apiKey: string; databaseId: string } {
    const env = typeof process !== 'undefined' && process.env ? process.env : ({} as Record<string, string | undefined>);
    return {
      apiKey: (env.NOTION_API_KEY || '').trim(),
      databaseId: (env.NOTION_DATABASE_ID || '').trim(),
    };
  }

  async getArticles(): Promise<Article[]> {
    if (this.cache && Date.now() < this.cache.expiresAt) {
      return this.cache.articles;
    }

    const { apiKey, databaseId } = this.getServerCredentials();

    if (!apiKey || !databaseId) {
      return fallbackArticlesData.filter((a) => a.status === 'Published');
    }

    try {
      const response = await fetch(
        `https://api.notion.com/v1/databases/${databaseId}/query`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Notion-Version': '2022-06-28',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            sorts: [
              {
                property: 'Published Date',
                direction: 'descending',
              },
            ],
          }),
        }
      );

      if (!response.ok) {
        console.error(`[SobatBunda NotionCMS] Notion query returned status ${response.status}`);
        return fallbackArticlesData.filter((a) => a.status === 'Published');
      }

      const payload = (await response.json()) as { results?: Array<Record<string, any>> };
      const rawResults = payload.results || [];

      // Filter rows that have a non-empty Title and Status is Published or Done
      const validPages = rawResults.filter((page) => {
        const props = page.properties || {};
        const rawTitle =
          richTextToPlain(props['Title']?.title) ||
          richTextToPlain(props['Name']?.title) ||
          '';
        if (!rawTitle.trim()) return false;

        const statusName = (
          props['Status']?.select?.name ||
          props['Status']?.status?.name ||
          ''
        )
          .trim()
          .toLowerCase();

        // Accept 'published' or 'done' (or unset status if not draft/in progress/not started)
        if (!statusName) return true;
        return statusName === 'published' || statusName === 'done';
      });

      if (validPages.length === 0) {
        return fallbackArticlesData.filter((a) => a.status === 'Published');
      }

      const defaultCovers = [
        editorialCover1,
        editorialCover3,
        editorialCover2,
        editorialCover4,
      ];

      const mappedArticles: Article[] = await Promise.all(
        validPages.map(async (page, idx) => {
          const props = page.properties || {};
          const title =
            richTextToPlain(props['Title']?.title) ||
            richTextToPlain(props['Name']?.title) ||
            'Artikel SobatBunda';
          const slug =
            richTextToPlain(props['Slug']?.rich_text) ||
            title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)/g, '');
          const metaDesc = richTextToPlain(props['Meta Description']?.rich_text);
          const excerpt =
            richTextToPlain(props['Excerpt']?.rich_text) ||
            metaDesc ||
            'Catatan dan tips hangat dari dapur SobatBunda untuk menemani perjalanan MPASI si kecil.';
          const category = (props['Category']?.select?.name || 'Tips Bunda') as ArticleCategory;
          const tags = Array.isArray(props['Tags']?.multi_select)
            ? props['Tags'].multi_select.map((t: { name: string }) => t.name)
            : [category];
          const author = richTextToPlain(props['Author']?.rich_text) || 'Tim Dapur SobatBunda';
          const coverImage =
            props['Cover Image']?.url ||
            props['Cover']?.url ||
            props['Cover Image']?.files?.[0]?.external?.url ||
            props['Cover Image']?.files?.[0]?.file?.url ||
            page.cover?.external?.url ||
            page.cover?.file?.url ||
            defaultCovers[idx % defaultCovers.length];
          const publishedDate =
            props['Published Date']?.date?.start ||
            page.created_time?.slice(0, 10) ||
            '2026-10-01';
          const updatedDate =
            props['Updated Date']?.date?.start ||
            page.last_edited_time?.slice(0, 10) ||
            publishedDate;
          const featured =
            props['Featured']?.checkbox !== undefined
              ? Boolean(props['Featured']?.checkbox)
              : idx < 2;
          const seoTitle = richTextToPlain(props['SEO Title']?.rich_text) || `${title} — SobatBunda`;
          const seoDescription =
            richTextToPlain(props['SEO Description']?.rich_text) || metaDesc || excerpt;

          let contentHtml = '';
          try {
            const blocksRes = await fetch(
              `https://api.notion.com/v1/blocks/${page.id}/children?page_size=100`,
              {
                headers: {
                  Authorization: `Bearer ${apiKey}`,
                  'Notion-Version': '2022-06-28',
                },
              }
            );
            if (blocksRes.ok) {
              const blocksData = (await blocksRes.json()) as {
                results?: Array<Record<string, any>>;
              };
              contentHtml = convertNotionBlocksToHtml(blocksData.results || []);
            }
          } catch (blockErr) {
            console.error('[SobatBunda NotionCMS] Failed fetching page blocks:', blockErr);
          }

          const finalContentHtml = contentHtml || `<p>${escapeHtml(excerpt)}</p>`;
          const detectedSlugs = detectMentionedProductSlugs(
            `${title} ${excerpt} ${finalContentHtml}`
          );

          return {
            id: page.id,
            title,
            slug,
            excerpt,
            coverImage,
            category,
            author,
            publishedDate,
            updatedDate,
            status: 'Published',
            featured,
            seoTitle,
            seoDescription,
            tags,
            contentHtml: finalContentHtml,
            relatedProductSlugs: detectedSlugs,
            source: 'notion',
          };
        })
      );

      this.cache = {
        articles: mappedArticles,
        expiresAt: Date.now() + this.ttlMs,
      };

      return mappedArticles;
    } catch (error) {
      console.error('[SobatBunda NotionCMS] Fallback activated due to error:', error);
      return fallbackArticlesData.filter((a) => a.status === 'Published');
    }
  }

  async getArticleBySlug(slug: string): Promise<Article | undefined> {
    const all = await this.getArticles();
    return all.find((a) => a.slug === slug);
  }

  async getFeaturedArticles(limit = 4): Promise<Article[]> {
    const all = await this.getArticles();
    const featured = all.filter((a) => a.featured);
    const rest = all.filter((a) => !a.featured);
    return [...featured, ...rest].slice(0, limit);
  }

  async getArticlesByCategory(category: string): Promise<Article[]> {
    const all = await this.getArticles();
    if (!category || category.toLowerCase() === 'semua') return all;
    return all.filter((a) => a.category.toLowerCase() === category.toLowerCase());
  }

  async getRelatedArticles(article: Article, limit = 3): Promise<Article[]> {
    const all = await this.getArticles();
    const sameCat = all.filter(
      (a) => a.slug !== article.slug && a.category === article.category
    );
    const diffCat = all.filter(
      (a) => a.slug !== article.slug && a.category !== article.category
    );
    return [...sameCat, ...diffCat].slice(0, limit);
  }
}

export const contentProvider: ContentProvider = new NotionContentProvider();
