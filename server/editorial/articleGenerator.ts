import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { Article, ArticleReference } from '../../src/lib/articlesData.ts';
import { getTodayDateWIB } from '../../src/lib/articleSort.ts';
import { detectMentionedProductSlugs } from '../../src/lib/notion.ts';
import { articleStockImages } from '../../src/data/articleStockImages.ts';
import type { KeywordBrief } from './keywordStrategy.ts';
import type { ExistingArticleSummary } from './persistenceStore.ts';
import { isTrustedReferenceUrl, sanitizeEditorialHtml } from './qualityControl.ts';

const OFFICIAL_COVER_ASSETS: Record<
  string,
  { path: string; description: string }
> = {
  nutrisi_besi: {
    path: articleStockImages.nutrisiZatBesi,
    description: 'Semangkuk hidangan sup daging dan sayuran hangat kaya zat besi untuk MPASI bayi',
  },
  omega_otak: {
    path: articleStockImages.omegaIkanKembung,
    description: 'Menu ikan segar bergizi kaya Omega-3 dan DHA untuk perkembangan otak bayi',
  },
  albumin_tulang: {
    path: articleStockImages.albuminKalsiumIkan,
    description: 'Ikan segar alami sumber protein albumin dan kalsium untuk pertumbuhan tulang bayi',
  },
  bubur_santan: {
    path: articleStockImages.resepBuburSantan,
    description: 'Semangkuk bubur MPASI lembut bergizi dengan tekstur halus untuk bayi usia 6 bulan',
  },
  nasi_tim: {
    path: articleStockImages.resepNasiTim,
    description: 'Semangkuk nasi tim hangat dengan sayuran segar untuk bayi usia 8 bulan ke atas',
  },
  bola_nasi: {
    path: articleStockImages.resepBolaNasi,
    description: 'Si kecil menikmati finger food bergizi dengan ceria di kursi makan bayi',
  },
  tekstur_bayi: {
    path: articleStockImages.teksturRenyah,
    description: 'Bayi belajar mengenal tekstur makanan pendamping ASI secara bertahap dan aman',
  },
  responsive_feed: {
    path: articleStockImages.responsiveFeeding,
    description: 'Suasana tenang saat Bunda mendampingi si kecil makan dengan pendekatan responsive feeding',
  },
  meja_makan: {
    path: articleStockImages.mejaMakanKeluarga,
    description: 'Momen hangat keluarga menikmati makanan tanpa distraksi layar di meja makan',
  },
  dapur_higienis: {
    path: articleStockImages.standarDapur,
    description: 'Proses memasak kaldu dan bahan pangan alami segar secara higienis di dapur',
  },
  ide_padu_padan: {
    path: articleStockImages.variasiMenu,
    description: 'Ide padu padan menu MPASI harian bernutrisi seimbang untuk variasi rasa si kecil',
  },
  cara_simpan_stok: {
    path: articleStockImages.foodPrep,
    description: 'Persiapan bahan pangan segar dan food prep mingguan yang bersih serta higienis',
  },
};

const PRODUCT_LINK_GUIDE = [
  { slug: 'abon-ayam', name: 'Abon Bayi Ayam Kampung (6 bulan+)', focus: 'serat halus selembut kapas untuk awal MPASI 6M+' },
  { slug: 'abon-ikan-lele', name: 'Abon Bayi Ikan Lele (6 bulan+)', focus: 'protein ikan air tawar berserat halus mudah lumer' },
  { slug: 'kremesan-ikan-kembung', name: 'Kremesan Bayi Ikan Kembung (8 bulan+)', focus: 'tinggi Omega-3 DHA & EPA dari ikan kembung lokal' },
  { slug: 'kremesan-hati-ayam', name: 'Kremesan Bayi Hati Ayam (8 bulan+)', focus: 'kaya zat besi heme untuk cegah anemia' },
  { slug: 'kremesan-daging-sapi', name: 'Kremesan Bayi Daging Sapi (8 bulan+)', focus: 'protein hewani padat kalori & zat besi' },
  { slug: 'kremesan-otak-sapi', name: 'Kremesan Bayi Otak Sapi (8 bulan+)', focus: 'lemak esensial BB booster dan nutrisi otak' },
  { slug: 'kremesan-teri-nasi', name: 'Kremesan Bayi Teri Nasi (8 bulan+)', focus: 'sumber kalsium & fosfor alami untuk tulang dan gigi' },
  { slug: 'kremesan-ikan-gabus', name: 'Kremesan Bayi Ikan Gabus (8 bulan+)', focus: 'tinggi albumin alami untuk regenerasi sel & imunitas' },
  { slug: 'kremesan-ikan-tenggiri', name: 'Kremesan Bayi Ikan Tenggiri (8 bulan+)', focus: 'protein laut gurih alami & asam amino lengkap' },
  { slug: 'kremesan-ayam-kampung', name: 'Kremesan Bayi Ayam Kampung (8 bulan+)', focus: 'kaldu ayam kampung asli ramah di lidah bayi' },
  { slug: 'kremesan-bebek', name: 'Kremesan Bayi Daging Bebek (8 bulan+)', focus: 'padat energi & zinc untuk variasi rasa' },
  { slug: 'kremesan-ikan-lele', name: 'Kremesan Bayi Ikan Lele (8 bulan+)', focus: 'renyah lumer kaya fosfor & vitamin B12' },
];

interface GeneratedArticlePayload {
  title: string;
  slug: string;
  seoTitle: string;
  seoDescription: string;
  excerpt: string;
  coverImageKey: string;
  coverImageAlt: string;
  highlightedTip: string;
  tags: string[];
  sections: Array<{
    headingH2: string;
    paragraphs: string[];
    bullets?: string[];
    subSections?: Array<{
      headingH3: string;
      paragraphs: string[];
    }>;
  }>;
  closingQuote: string;
  references: Array<{
    title: string;
    organization: string;
    url: string;
  }>;
  internalLinksUsed?: string[];
}

function createServerGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi di server-side environment variables.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlAttr(text: string): string {
  return escapeHtmlText(text).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/**
 * Allows only simple safe inline HTML tags (<strong>, <em>, <a>) inside generated paragraphs
 * and injects contextual internal links if missing.
 */
function sanitizeInlineFormatting(text: string): string {
  let out = text
    .replace(/<\/?(script|style|iframe|object|embed|img|h1|h2|h3|div|section|p)[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  // Ensure any <a> tags keep only safe internal (/...) or trusted https:// URLs
  out = out.replace(
    /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
    (_full, rawHref: string, inner: string) => {
      const href = rawHref.trim();
      const cleanInner = escapeHtmlText(inner.replace(/<[^>]+>/g, '').trim());
      if (!cleanInner) return '';
      if (href.startsWith('/') && !href.startsWith('//')) {
        return `<a href="${escapeHtmlAttr(href)}">${cleanInner}</a>`;
      }
      if (isTrustedReferenceUrl(href)) {
        return `<a href="${escapeHtmlAttr(href)}" target="_blank" rel="noopener noreferrer">${cleanInner}</a>`;
      }
      return cleanInner;
    }
  );

  return out;
}

function buildVerifiedReferenceSection(
  references: ArticleReference[]
): { html: string; cleanRefs: ArticleReference[] } {
  const validRefs = references
    .map((r) => ({
      ...r,
      url: (r.url || '').trim().replace(/^http:\/\//i, 'https://'),
    }))
    .filter(
      (r) =>
        r.title?.trim() &&
        r.organization?.trim() &&
        isTrustedReferenceUrl(r.url)
    );

  if (validRefs.length === 0) {
    return { html: '', cleanRefs: [] };
  }

  const itemsHtml = validRefs
    .map(
      (r) =>
        `<li><strong>${escapeHtmlText(r.organization.trim())}</strong> — <a href="${escapeHtmlAttr(
          r.url
        )}" target="_blank" rel="noopener noreferrer">${escapeHtmlText(r.title.trim())}</a></li>`
    )
    .join('\n');

  return {
    cleanRefs: validRefs,
    html: `<section class="article-references">
<h2>Referensi &amp; Sumber Ilmiah</h2>
<ul>
${itemsHtml}
</ul>
</section>`,
  };
}

function buildEditorialHtmlFromPayload(
  payload: GeneratedArticlePayload,
  brief: KeywordBrief,
  existingArticles: ExistingArticleSummary[]
): { contentHtml: string; cleanRefs: ArticleReference[] } {
  const parts: string[] = [];

  for (const section of payload.sections || []) {
    if (section.headingH2?.trim()) {
      parts.push(`<h2>${escapeHtmlText(section.headingH2.trim())}</h2>`);
    }
    for (const para of section.paragraphs || []) {
      const cleaned = sanitizeInlineFormatting(para.trim());
      if (cleaned) parts.push(`<p>${cleaned}</p>`);
    }
    if (Array.isArray(section.bullets) && section.bullets.length > 0) {
      const lis = section.bullets
        .map((b) => sanitizeInlineFormatting(b.trim()))
        .filter(Boolean)
        .map((b) => `<li>${b}</li>`)
        .join('\n');
      if (lis) parts.push(`<ul>\n${lis}\n</ul>`);
    }
    for (const sub of section.subSections || []) {
      if (sub.headingH3?.trim()) {
        parts.push(`<h3>${escapeHtmlText(sub.headingH3.trim())}</h3>`);
      }
      for (const sp of sub.paragraphs || []) {
        const cleaned = sanitizeInlineFormatting(sp.trim());
        if (cleaned) parts.push(`<p>${cleaned}</p>`);
      }
    }
  }

  if (payload.closingQuote?.trim()) {
    parts.push(
      `<blockquote>"${escapeHtmlText(payload.closingQuote.replace(/^"|"$/g, '').trim())}"</blockquote>`
    );
  }

  let bodyHtml = parts.join('\n\n');

  // Ensure contextual internal link exists cleanly in body if model omitted <a href="/...">
  const hasInternalLink = /href=["']\/(product|shop|artikel)\//i.test(bodyHtml);
  if (!hasInternalLink) {
    const prodSlug = brief.suggestedProducts[0] || 'abon-ayam';
    const relatedArt = existingArticles.find((a) => a.status === 'Published' && a.slug);
    const artLinkPart = relatedArt
      ? ` maupun membaca panduan terkait di <a href="/artikel/${escapeHtmlAttr(
          relatedArt.slug
        )}">${escapeHtmlText(relatedArt.title)}</a>`
      : '';
    bodyHtml += `\n\n<p>Sebagai pelengkap variasi menu harian di rumah, Bunda juga dapat melihat informasi gizi lengkap pada <a href="/product/${escapeHtmlAttr(
      prodSlug
    )}">katalog produk SobatBunda</a> atau menjelajahi <a href="/shop">pilihan lauk tabur MPASI tanpa MSG dan pengawet</a>${artLinkPart}.</p>`;
  }

  const refBlock = buildVerifiedReferenceSection(payload.references || []);
  const fullHtml = sanitizeEditorialHtml(
    refBlock.html ? `${bodyHtml}\n\n${refBlock.html}` : bodyHtml
  );

  return {
    contentHtml: fullHtml,
    cleanRefs: refBlock.cleanRefs,
  };
}

function normalizeSlug(rawSlug: string, fallbackTitle: string): string {
  const source = (rawSlug || fallbackTitle || 'artikel-sobatbunda')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return source.slice(0, 75).replace(/-$/g, '') || `panduan-mpasi-${Date.now()}`;
}

export async function generateArticleWithGemini(params: {
  brief: KeywordBrief;
  existingArticles: ExistingArticleSummary[];
  qcRetryFeedback?: string[];
}): Promise<{ article: Article; references: ArticleReference[] }> {
  const { brief, existingArticles, qcRetryFeedback } = params;
  const ai = createServerGeminiClient();

  const publishedSamples = existingArticles
    .filter((a) => a.status.toLowerCase() === 'published' && a.slug)
    .slice(0, 8)
    .map((a) => `- /artikel/${a.slug} ("${a.title}")`)
    .join('\n');

  const productListText = PRODUCT_LINK_GUIDE.filter(
    (p) =>
      brief.suggestedProducts.includes(p.slug) ||
      brief.category === 'Produk SobatBunda'
  )
    .concat(PRODUCT_LINK_GUIDE.slice(0, 3))
    .slice(0, 5)
    .map((p) => `- /product/${p.slug} — ${p.name}: ${p.focus}`)
    .join('\n');

  const coverChoicesText = Object.entries(OFFICIAL_COVER_ASSETS)
    .map(([key, info]) => `- "${key}": ${info.description}`)
    .join('\n');

  const retrySection =
    qcRetryFeedback && qcRetryFeedback.length > 0
      ? `\nPERBAIKAN WAJIB DARI QUALITY CONTROL SEBELUMNYA:\n${qcRetryFeedback
          .map((f, i) => `${i + 1}. ${f}`)
          .join('\n')}\nPastikan seluruh poin perbaikan di atas diselesaikan tuntas pada draf ini.\n`
      : '';

  const systemInstruction = `Kamu adalah Editor Senior & Penulis Gizi Anak untuk SobatBunda (sobatbunda.vercel.app), brand lauk tabur MPASI keluarga Indonesia (10 varian Kremesan Bayi mulai 8 bulan+ dan 2 varian Abon Bayi mulai 6 bulan+, 100% protein hewani asli, 0% MSG sintetis, tanpa pengawet).

ATURAN PENULISAN EDITORIAL WAJIB:
1. Panjang isi artikel WAJIB minimal 620 hingga 800 kata (di luar metadata & daftar referensi). Tulis minimal 4-5 bagian H2 yang mendalam, informatif, praktis diterapkan Bunda di rumah, dan gunakan variasi sub-bagian H3 jika relevan.
2. Bahasa Indonesia yang natural, humanis, hangat, empatik, dan profesional. Sapa pembaca HANYA dengan "Bunda" (DILARANG KERAS memakai kata "Mama").
3. Variasikan panjang kalimat dan paragraf (2-4 kalimat per paragraf agar nyaman dibaca di ponsel).
4. DILARANG KERAS menggunakan klise generik AI: "Di era modern ini", "Di era digital", "Tahukah Bunda", "Tidak dapat dipungkiri", "Tak dapat dipungkiri", "Sebagai kesimpulan", "Dalam dunia yang serba cepat", "Mari kita simak bersama". Langsung buka paragraf pertama dengan hook yang relevan dan membumi.
5. DILARANG mengarang pengalaman pribadi palsu ("waktu anak saya..."), testimoni fiktif, statistik karangan, maupun klaim medis menyembuhkan penyakit.
6. Soft selling harus halus & kontekstual: sebutkan solusi praktis SobatBunda maksimal 1-2 kali secara alami jika sesuai usia & kebutuhan topik, tanpa memaksa.
7. Sertakan internal link HTML yang valid (<a href="/product/...">, <a href="/shop/...">, atau <a href="/artikel/...">) secara natural di dalam paragraf.
8. Gunakan referensi ilmiah & kesehatan anak resmi yang dapat diverifikasi untuk topik nutrisi/kesehatan (HANYA URL nyata dari domain tepercaya: who.int, idai.or.id, kemkes.go.id, ayosehat.kemkes.go.id, pubmed.ncbi.nlm.nih.gov, ncbi.nlm.nih.gov, healthychildren.org, aap.org, unicef.org). Jangan pernah mengarang URL palsu atau domain blog random.

STRUKTUR OUTPUT JSON:
- title: Judul menarik sesuai search intent (45-80 karakter).
- slug: URL slug singkat & deskriptif huruf kecil dan tanda hubung (maks 65 karakter).
- seoTitle: Meta title unik mengandung kata kunci + "— SobatBunda" (50-68 karakter).
- seoDescription: Meta description unik mengandung focus keyword (125-158 karakter).
- excerpt: Ringkasan hangat 1-2 kalimat (110-165 karakter).
- coverImageKey: Pilih satu key dari daftar cover gambar resmi.
- coverImageAlt: Alt text deskriptif berbahasa Indonesia (25-100 karakter).
- highlightedTip: 1 pesan praktis/nutrisi singkat 2 kalimat untuk kotak sorotan.
- tags: 3-5 tag relevan.
- sections: 4-5 objek section berisi headingH2, 2-3 paragraf (boleh memakai <strong> dan <a href="..."> internal link), opsional bullets, dan subSections (headingH3 + paragraphs).
- closingQuote: 1 kalimat kutipan penutup hangat untuk Bunda.
- references: 1-3 sumber kredibel nyata (organization, title, url https resmi).`;

  const userPrompt = `Buat 1 artikel lengkap untuk topik dan kata kunci riset berikut:
- Focus Keyword: "${brief.focusKeyword}"
- Secondary Keywords: ${brief.secondaryKeywords.join(', ')}
- Kategori Blog: ${brief.category}
- Search Intent: ${brief.searchIntent}
- Target Usia Si Kecil: ${brief.targetAge}
${retrySection}
Daftar Produk SobatBunda yang relevan untuk internal link natural:
${productListText}

Daftar Artikel SobatBunda yang sudah terbit (untuk internal link kontekstual bila relevan, JANGAN menduplikasi topiknya):
${publishedSamples || '- /artikel/kebutuhan-zat-besi-protein-hewani-mpasi-cegah-stunting'}

Pilihan key Cover Image resmi SobatBunda:
${coverChoicesText}`;

  const candidateConfigs: Array<{
    model: string;
    thinkingLevel?: ThinkingLevel;
  }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
    { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.LOW },
    { model: 'gemini-flash-lite-latest' },
    { model: 'gemini-3.8-flash' },
  ];

  const responseSchema = {
    type: Type.OBJECT,
    required: [
      'title',
      'slug',
      'seoTitle',
      'seoDescription',
      'excerpt',
      'coverImageKey',
      'coverImageAlt',
      'highlightedTip',
      'tags',
      'sections',
      'closingQuote',
      'references',
    ],
    properties: {
      title: { type: Type.STRING },
      slug: { type: Type.STRING },
      seoTitle: { type: Type.STRING },
      seoDescription: { type: Type.STRING },
      excerpt: { type: Type.STRING },
      coverImageKey: { type: Type.STRING },
      coverImageAlt: { type: Type.STRING },
      highlightedTip: { type: Type.STRING },
      tags: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      sections: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          required: ['headingH2', 'paragraphs'],
          properties: {
            headingH2: { type: Type.STRING },
            paragraphs: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            bullets: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            subSections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ['headingH3', 'paragraphs'],
                properties: {
                  headingH3: { type: Type.STRING },
                  paragraphs: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      },
      closingQuote: { type: Type.STRING },
      references: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          required: ['title', 'organization', 'url'],
          properties: {
            title: { type: Type.STRING },
            organization: { type: Type.STRING },
            url: { type: Type.STRING },
          },
        },
      },
    },
  };

  let rawJson = '';
  let lastModelErr = '';
  for (const candidate of candidateConfigs) {
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model: candidate.model,
          contents: userPrompt,
          config: {
            systemInstruction,
            ...(candidate.thinkingLevel
              ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
              : {}),
            responseMimeType: 'application/json',
            responseSchema,
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error(`Timeout pada model ${candidate.model} (>22s)`)),
            22000
          )
        ),
      ]);
      const text = (response.text || '').trim();
      if (text) {
        rawJson = text;
        break;
      }
      lastModelErr = `Model ${candidate.model} mengembalikan respons kosong.`;
    } catch (err: any) {
      lastModelErr = `[${candidate.model}] ${err?.message || String(err)}`;
      console.warn('[ArticleGenerator] Model fallback triggered:', lastModelErr);
    }
  }

  if (!rawJson) {
    throw new Error(
      lastModelErr || 'Seluruh model Gemini gagal menghasilkan artikel.'
    );
  }

  let parsed: GeneratedArticlePayload;
  try {
    parsed = JSON.parse(rawJson) as GeneratedArticlePayload;
  } catch (err: any) {
    throw new Error(`Output JSON dari Gemini tidak valid: ${err?.message || err}`);
  }

  const todayWIB = getTodayDateWIB();
  const resolvedSlug = normalizeSlug(parsed.slug, parsed.title);
  const coverInfo =
    OFFICIAL_COVER_ASSETS[parsed.coverImageKey] ||
    OFFICIAL_COVER_ASSETS.ide_padu_padan;

  const { contentHtml, cleanRefs } = buildEditorialHtmlFromPayload(
    parsed,
    brief,
    existingArticles
  );

  const detectedProducts = detectMentionedProductSlugs(
    `${parsed.title} ${parsed.excerpt} ${contentHtml} ${parsed.highlightedTip}`
  );
  const relatedProductSlugs =
    detectedProducts.length > 0 ? detectedProducts : brief.suggestedProducts;

  const seoTitleClean = (parsed.seoTitle || `${parsed.title} — SobatBunda`).trim();
  const finalSeoTitle = seoTitleClean.includes('SobatBunda')
    ? seoTitleClean.slice(0, 72)
    : `${seoTitleClean.slice(0, 56)} — SobatBunda`;

  const rawDesc = (parsed.seoDescription || parsed.excerpt || '').trim();
  const rawExcerpt = (parsed.excerpt || rawDesc).trim();
  const normalizedSeoDesc =
    rawDesc.length >= 90
      ? rawDesc.slice(0, 165)
      : `${rawDesc} ${rawExcerpt}`.trim().slice(0, 165);

  const article: Article = {
    id: `artikel-auto-${todayWIB}-${resolvedSlug.slice(0, 24)}`,
    title: parsed.title.trim(),
    slug: resolvedSlug,
    excerpt: rawExcerpt,
    coverImage: coverInfo.path,
    coverImageAlt: (parsed.coverImageAlt || coverInfo.description).trim(),
    category: brief.category,
    author:
      brief.category === 'Nutrisi Bayi'
        ? 'Tim Nutrisi SobatBunda'
        : brief.category === 'Resep MPASI'
        ? 'Tim Dapur SobatBunda'
        : 'Tim Editorial SobatBunda',
    publishedDate: todayWIB,
    updatedDate: todayWIB,
    status: 'Draft',
    featured: true,
    seoTitle: finalSeoTitle,
    seoDescription: normalizedSeoDesc,
    focusKeyword: brief.focusKeyword,
    secondaryKeywords: brief.secondaryKeywords,
    tags:
      Array.isArray(parsed.tags) && parsed.tags.length > 0
        ? parsed.tags.slice(0, 5)
        : [brief.category, 'MPASI', 'SobatBunda'],
    contentHtml,
    highlightedTip: (parsed.highlightedTip || '').trim() || undefined,
    relatedProductSlugs,
    references: cleanRefs,
    source: 'notion',
  };

  return { article, references: cleanRefs };
}
