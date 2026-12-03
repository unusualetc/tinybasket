import type { Article, ArticleReference } from '../../src/lib/articlesData.ts';
import type { ExistingArticleSummary } from './persistenceStore.ts';

export interface QualityControlResult {
  passed: boolean;
  saveAsStatus: 'Published' | 'Draft';
  wordCount: number;
  h2Count: number;
  h3Count: number;
  internalLinksCount: number;
  externalLinksCount: number;
  trustedReferencesCount: number;
  requiresMedicalReview: boolean;
  failures: string[];
  warnings: string[];
  sanitizedContentHtml: string;
}

const BANNED_AI_CLICHES = [
  'di era modern ini',
  'di era digital',
  'dalam era modern',
  'tahukah bunda',
  'tahukah mama',
  'tahukah anda',
  'tidak dapat dipungkiri',
  'tak dapat dipungkiri',
  'dalam dunia yang serba cepat',
  'sebagai kesimpulan akhir',
  'akhir kata semoga artikel ini bermanfaat',
  'mari kita simak bersama-sama',
];

const BANNED_FABRICATED_EXPERIENCE = [
  'pengalaman pribadi saya',
  'waktu anak saya dulu',
  'kisah nyata bunda',
  'menurut testimoni',
  'survei internal kami membuktikan',
  'uji klinis produk kami membuktikan',
];

const UNVERIFIED_MEDICAL_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(menyembuhkan|mengobati|obat\s+ampuh|dijamin\s+sembuh|menghilangkan\s+stunting|menyembuhkan\s+stunting)\b/i,
    reason: 'Mengandung klaim penyembuhan/medis absolut yang belum terverifikasi secara klinis.',
  },
  {
    pattern: /\b(terbukti\s+100%|menjamin\s+berat\s+badan\s+naik|pasti\s+bebas\s+alergi|menggantikan\s+asi)\b/i,
    reason: 'Mengandung klaim efektivitas mutlak atau bertentangan dengan pedoman ASI/MPASI.',
  },
  {
    pattern: /\b(anti\s*autisme|mencegah\s+kanker\s+pada\s+bayi|dosis\s+obat|resep\s+antibiotik)\b/i,
    reason: 'Menyebut indikasi diagnostik atau farmakologis yang memerlukan tinjauan medis.',
  },
];

export const TRUSTED_REFERENCE_DOMAINS = [
  'who.int',
  'idai.or.id',
  'kemkes.go.id',
  'ayosehat.kemkes.go.id',
  'gizikia.kemkes.go.id',
  'bpom.go.id',
  'nih.gov',
  'ncbi.nlm.nih.gov',
  'pubmed.ncbi.nlm.nih.gov',
  'pmc.ncbi.nlm.nih.gov',
  'medlineplus.gov',
  'aap.org',
  'healthychildren.org',
  'unicef.org',
  'cdc.gov',
  'nhs.uk',
  'fao.org',
  'sciencedirect.com',
  'thelancet.com',
  'nejm.org',
];

export function isTrustedReferenceUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return TRUSTED_REFERENCE_DOMAINS.some(
      (domain) => host === domain || host.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

export function sanitizeEditorialHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  return rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/href\s*=\s*["']\s*(?:javascript|data|vbscript):[^"']*["']/gi, 'href="#"');
}

/**
 * Counts words in the article body excluding metadata and the references section.
 */
export function countEditorialBodyWords(contentHtml: string): number {
  const withoutRefs = contentHtml.replace(
    /<section\b[^>]*class=["'][^"']*article-references[^"']*["'][^>]*>[\s\S]*?<\/section>/gi,
    ' '
  );
  const plainText = withoutRefs
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z0-9#]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plainText) return 0;
  return plainText.split(' ').filter((w) => /[a-zA-Z0-9\u00C0-\u024F]/.test(w)).length;
}

function titleTokenSet(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );
}

function calcJaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const item of a) if (b.has(item)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

export function runArticleQualityControl(params: {
  article: Article;
  references: ArticleReference[];
  existingCatalog: ExistingArticleSummary[];
}): QualityControlResult {
  const { article, references, existingCatalog } = params;
  const failures: string[] = [];
  const warnings: string[] = [];
  let requiresMedicalReview = false;

  const sanitizedContentHtml = sanitizeEditorialHtml(article.contentHtml);
  const bodyWithoutRefs = sanitizedContentHtml.replace(
    /<section\b[^>]*class=["'][^"']*article-references[^"']*["'][^>]*>[\s\S]*?<\/section>/gi,
    ' '
  );
  const plainBody = bodyWithoutRefs
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const lowerAll = `${article.title} ${article.excerpt} ${plainBody}`.toLowerCase();

  // 1. Word Count Check (Strict >= 500 words, ideal 600-800)
  const wordCount = countEditorialBodyWords(sanitizedContentHtml);
  if (wordCount < 500) {
    failures.push(
      `Jumlah kata artikel terlalu pendek (${wordCount} kata; minimal wajib 500 kata di luar metadata dan referensi).`
    );
  } else if (wordCount < 600) {
    warnings.push(`Jumlah kata ${wordCount} berada sedikit di bawah target ideal 600-800 kata.`);
  } else if (wordCount > 1100) {
    warnings.push(`Jumlah kata ${wordCount} melebihi target 600-800 kata; pertimbangkan lebih ringkas.`);
  }

  // 2. Tone of Voice & Anti-AI Slop Check
  if (/\bmama\b/i.test(lowerAll)) {
    failures.push('Artikel menggunakan sapaan "Mama" alih-alih identitas SobatBunda ("Bunda").');
  }
  for (const cliche of BANNED_AI_CLICHES) {
    if (lowerAll.includes(cliche)) {
      failures.push(`Mengandung frasa klise/generik AI yang dilarang: "${cliche}".`);
    }
  }
  for (const fake of BANNED_FABRICATED_EXPERIENCE) {
    if (lowerAll.includes(fake)) {
      failures.push(`Mengandung indikasi pengalaman/testimoni rekayasa: "${fake}".`);
    }
  }

  // 3. Medical Claims & Credible Reference Verification
  for (const med of UNVERIFIED_MEDICAL_PATTERNS) {
    if (med.pattern.test(lowerAll)) {
      requiresMedicalReview = true;
      failures.push(med.reason);
    }
  }

  const trustedRefs = references.filter(
    (r) => r.title?.trim() && r.organization?.trim() && isTrustedReferenceUrl(r.url)
  );
  const needsHealthSources =
    article.category === 'Nutrisi Bayi' ||
    /\b(stunting|anemia|zat besi|dha|omega|alergi|imunitas|gizi|idai|who|kemenkes|bayi)\b/i.test(
      lowerAll
    );

  if (needsHealthSources && trustedRefs.length === 0) {
    requiresMedicalReview = true;
    failures.push(
      'Artikel nutrisi/kesehatan bayi wajib mencantumkan minimal 1 referensi kredibel yang dapat diverifikasi (WHO, IDAI, Kemenkes RI, atau jurnal ilmiah).'
    );
  }

  // 4. Duplicate Content & Cannibalization Check
  const existingBySlug = existingCatalog.find(
    (e) => e.slug.toLowerCase() === article.slug.toLowerCase()
  );
  if (existingBySlug) {
    failures.push(`Slug "/artikel/${article.slug}" sudah digunakan oleh artikel "${existingBySlug.title}".`);
  }

  const currentTokens = titleTokenSet(`${article.title} ${article.focusKeyword || ''}`);
  for (const existing of existingCatalog) {
    const sim = calcJaccard(
      currentTokens,
      titleTokenSet(`${existing.title} ${existing.focusKeyword || ''}`)
    );
    if (sim >= 0.62) {
      failures.push(
        `Terdeteksi potensi keyword cannibalization / duplikasi judul (${Math.round(
          sim * 100
        )}% mirip dengan "${existing.title}").`
      );
      break;
    }
  }

  // 5. Readability Check
  const paragraphs = [...bodyWithoutRefs.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) =>
    m[1].replace(/<[^>]+>/g, '').trim()
  );
  if (paragraphs.length < 4) {
    failures.push('Struktur paragraf terlalu sedikit (< 4 paragraf) sehingga kurang nyaman dibaca.');
  }
  const longParagraphs = paragraphs.filter((p) => p.split(/\s+/).length > 130);
  if (longParagraphs.length > 0) {
    warnings.push(`${longParagraphs.length} paragraf terlalu panjang (> 130 kata).`);
  }

  // 6. SEO Completeness Check
  if (!article.title || article.title.trim().length < 25) {
    failures.push('Judul artikel terlalu pendek (< 25 karakter).');
  }
  if (!article.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug) || article.slug.length > 85) {
    failures.push('URL slug tidak valid (harus huruf kecil, angka, strip, dan <= 85 karakter).');
  }
  if (!article.seoTitle || article.seoTitle.trim().length < 20 || article.seoTitle.trim().length > 75) {
    failures.push('Meta title SEO tidak valid atau panjangnya di luar batas aman (20-75 karakter).');
  }
  if (
    !article.seoDescription ||
    article.seoDescription.trim().length < 90 ||
    article.seoDescription.trim().length > 170
  ) {
    failures.push(
      `Meta description harus ringkas dan informatif (saat ini ${article.seoDescription?.length || 0} karakter; ideal 100-165 karakter).`
    );
  }
  if (!article.focusKeyword || article.focusKeyword.trim().length < 3) {
    failures.push('Focus keyword tidak terisi.');
  } else {
    const fkTokens = article.focusKeyword
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 3);
    const matchedFkTokens = fkTokens.filter((tok) => lowerAll.includes(tok));
    if (fkTokens.length > 0 && matchedFkTokens.length / fkTokens.length < 0.6) {
      failures.push('Focus keyword kurang terwakili secara natural di judul/isi artikel.');
    }
  }
  if (!article.coverImage || !article.coverImageAlt || article.coverImageAlt.trim().length < 15) {
    failures.push('Featured image atau alt text gambar deskriptif (>= 15 karakter) belum lengkap.');
  }

  if (/<h1\b/i.test(sanitizedContentHtml)) {
    failures.push('Body artikel tidak boleh berisi tag <h1> karena H1 khusus untuk judul utama halaman.');
  }

  const h2Count = (sanitizedContentHtml.match(/<h2\b/gi) || []).length;
  const h3Count = (sanitizedContentHtml.match(/<h3\b/gi) || []).length;
  if (h2Count < 2) {
    failures.push(`Struktur heading H2 kurang sistematis (${h2Count} ditemukan; minimal 2 H2).`);
  }

  const allLinks = [...sanitizedContentHtml.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>/gi)].map(
    (m) => m[1].trim()
  );
  const internalLinksCount = allLinks.filter(
    (href) =>
      (href.startsWith('/') && !href.startsWith('//')) ||
      href.startsWith('https://sobatbunda.vercel.app/')
  ).length;
  const externalLinksCount = allLinks.filter((href) => isTrustedReferenceUrl(href)).length;

  if (internalLinksCount < 1) {
    failures.push('Artikel wajib memiliki minimal 1 internal link relevan ke produk atau artikel SobatBunda.');
  }
  if (externalLinksCount < 1) {
    failures.push('Artikel wajib memiliki minimal 1 external link ke sumber terpercaya.');
  }

  const passed = failures.length === 0;

  return {
    passed,
    saveAsStatus: passed ? 'Published' : 'Draft',
    wordCount,
    h2Count,
    h3Count,
    internalLinksCount,
    externalLinksCount,
    trustedReferencesCount: trustedRefs.length,
    requiresMedicalReview,
    failures,
    warnings,
    sanitizedContentHtml,
  };
}
