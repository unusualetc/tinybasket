import { PRODUCTS_CATALOG_META } from '../../src/data/productsCatalogMeta.ts';
import {
  PRIVATE_EDITORIAL_STATUSES,
  type ArticleCategory,
} from '../../src/lib/articlesData.ts';
import type { ExistingArticleSummary } from './persistenceStore.ts';

export type CanonicalSearchIntent =
  | 'Informational'
  | 'Commercial Investigation'
  | 'Transactional'
  | 'Navigational'
  | 'Mixed Intent';

export type ContentDecision = 'NEW' | 'UPDATE' | 'MERGE' | 'HOLD';

export type CannibalizationRiskLevel = 'Rendah' | 'Sedang' | 'Tinggi';

export type PriorityTier = 'P1' | 'P2' | 'P3';

export type CommercialPotentialLevel = 'Tinggi' | 'Sedang' | 'Rendah';

export type DataValidationStatus = 'Tervalidasi' | 'Belum Tervalidasi';

/**
 * Target distribution per 30 new articles (flexible guideline adjusted to actual content gaps).
 */
export const TARGET_30_ARTICLE_DISTRIBUTION: Record<ArticleCategory, number> = {
  Parenting: 8,
  'Produk SobatBunda': 7,
  'Resep MPASI': 6,
  'Tips Bunda': 5,
  'Nutrisi Bayi': 4,
};

export interface ExistingArticleInput extends ExistingArticleSummary {
  contentHtml?: string;
  secondaryKeywords?: string[];
  headings?: string[];
  internalLinks?: string[];
  referenceUrls?: string[];
}

export interface AuditedExistingArticle {
  title: string;
  slug: string;
  url: string;
  category: ArticleCategory | string;
  primaryKeyword: string;
  rawFocusKeyword: string;
  secondaryKeywords: string[];
  searchIntent: CanonicalSearchIntent;
  headings: string[];
  plainExcerpt: string;
  bodyPreview: string;
  coverageScope: string;
  contentCluster: string;
  internalLinks: string[];
  relevantProducts: string[];
  referenceUrls: string[];
  hasSpecificScientificReference: boolean;
  hasHomepageOnlyReference: boolean;
  potentialCannibalizationWith: Array<{
    title: string;
    url: string;
    semanticScore: number;
    reason: string;
  }>;
}

export interface CategoryDistributionEntry {
  category: ArticleCategory;
  actualCount: number;
  actualPercent: number;
  targetPer30: number;
  targetPercent: number;
  gapPer30: number; // positive = under-represented vs target ratio
}

export interface ExistingInventoryAuditReport {
  auditedAtIso: string;
  totalPublishedArticles: number;
  categoryDistribution: CategoryDistributionEntry[];
  clusterCounts: Record<string, number>;
  protectedClustersCovered: string[];
  articlesMissingFocusKeyword: number;
  cannibalizationPairs: Array<{
    articleA: { title: string; url: string; cluster: string };
    articleB: { title: string; url: string; cluster: string };
    semanticScore: number;
    reason: string;
  }>;
  articles: AuditedExistingArticle[];
}

export interface KeywordCandidateInput {
  primaryKeyword: string;
  secondaryKeywords?: string[];
  recommendedArticleTitle?: string;
  category?: ArticleCategory;
  contentCluster?: string;
  searchIntent?: CanonicalSearchIntent | 'informational' | 'how-to' | 'recipe' | 'commercial-investigation';
  targetAge?: string;
  targetAudience?: string;
  contentGap?: string;
  relevantProducts?: string[];
  suggestedProducts?: string[];
  /** Optional real metrics ONLY from verified external APIs — never fabricate. */
  monthlySearchVolume?: number | null;
  keywordDifficulty?: number | null;
  advertiserCompetition?: string | null;
  dataSource?: string;
  hasVerifiedExternalMetric?: boolean;
  basePriorityScore?: number;
}

export interface RelatedExistingArticleMatch {
  title: string;
  url: string;
  reason: string;
  semanticScore: number;
  cluster: string;
}

export interface KeywordRecommendationAudit {
  primaryKeyword: string;
  secondaryKeywords: string[];
  recommendedArticleTitle: string;
  category: ArticleCategory;
  contentCluster: string;
  searchIntent: CanonicalSearchIntent;
  contentGap: string;
  targetAudience: string;
  commercialPotential: CommercialPotentialLevel;
  priority: PriorityTier;
  monthlySearchVolume: number | null;
  keywordDifficulty: number | null;
  /** Kept strictly separate from organic SEO keywordDifficulty. */
  advertiserCompetition: string | null;
  dataSource: string;
  dataValidationStatus: DataValidationStatus;
  cannibalizationRisk: CannibalizationRiskLevel;
  relatedExistingArticles: RelatedExistingArticleMatch[];
  recommendedInternalLinks: string[];
  relevantProducts: string[];
  contentDecision: ContentDecision;
  reasonForDecision: string;
  requiresHumanReview: boolean;
  humanReviewReasons: string[];
  recommendedDestinationUrl?: string;
  naturalnessIssues: string[];
  strategicScore: number;
  targetAge: string;
}

export interface KeywordBatchAuditResult {
  inventoryAudit: ExistingInventoryAuditReport;
  recommendations: KeywordRecommendationAudit[];
  summary: {
    totalCandidates: number;
    decisions: Record<ContentDecision, number>;
    byPriority: Record<PriorityTier, number>;
    byIntent: Record<CanonicalSearchIntent, number>;
    byCategoryNew: Record<ArticleCategory, number>;
    humanReviewRequiredCount: number;
    validatedDataCount: number;
    unvalidatedDataCount: number;
    topOverlapClusters: Array<{ cluster: string; count: number }>;
  };
}

export const OFFICIAL_PRODUCT_SLUGS = new Set(PRODUCTS_CATALOG_META.map((p) => p.slug));

const TRUSTED_INSTITUTIONS_RE =
  /(?:who\.int|idai\.or\.id|kemkes\.go\.id|bpom\.go\.id|unicef\.org|aap\.org|healthychildren\.org|nih\.gov|ncbi\.nlm\.nih\.gov|pubmed\.ncbi\.nlm\.nih\.gov|pmc\.ncbi\.nlm\.nih\.gov|cdc\.gov|medlineplus\.gov|fao\.org|nhs\.uk|sciencedirect\.com|thelancet\.com|nejm\.org)/i;

/**
 * Returns true if a URL only points to an institutional homepage (e.g. https://www.who.int/ or /id)
 * rather than a specific guideline, document, article, or research publication.
 */
export function isHomepageOnlyReferenceUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL((rawUrl || '').trim());
    const cleanPath = parsed.pathname.replace(/\/+$/, '').toLowerCase();
    if (!cleanPath || cleanPath === '') return true;
    const segments = cleanPath.split('/').filter(Boolean);
    // Language root or single generic index section only
    if (segments.length === 1 && /^(id|en|home|index|index\.html|index\.php|beranda|default\.aspx)$/i.test(segments[0])) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function hasSpecificTrustedRefUrl(urls: string[]): {
  hasSpecific: boolean;
  hasHomepageOnly: boolean;
} {
  let hasSpecific = false;
  let hasHomepageOnly = false;
  for (const url of urls || []) {
    if (!TRUSTED_INSTITUTIONS_RE.test(url)) continue;
    if (isHomepageOnlyReferenceUrl(url)) {
      hasHomepageOnly = true;
    } else {
      hasSpecific = true;
    }
  }
  return { hasSpecific, hasHomepageOnly };
}

interface SemanticClusterDef {
  id: string;
  label: string;
  isProtectedExisting: boolean;
  corePatterns: RegExp[];
  conceptKey: string;
  defaultCategory: ArticleCategory;
}

/**
 * Semantic clusters covering the 11 protected existing SobatBunda clusters
 * plus the 5 priority growth clusters (A–E).
 */
export const SEMANTIC_CLUSTERS: readonly SemanticClusterDef[] = [
  // 11 Protected Existing Clusters
  {
    id: 'gtm_picky_eater',
    label: 'GTM dan picky eater',
    isProtectedExisting: true,
    corePatterns: [/\b(gtm|gerakan\s+tutup\s+mulut|picky\s+eater|pilih[\s-]?pilih\s+makan|susah\s+makan|menolak\s+makan)\b/i],
    conceptKey: 'gtm',
    defaultCategory: 'Parenting',
  },
  {
    id: 'responsive_feeding',
    label: 'Responsive feeding',
    isProtectedExisting: true,
    corePatterns: [/\b(responsive\s+feeding|sinyal\s+lapar|isyarat\s+lapar|lapar\s+(?:dan|atau)\s+kenyang|membaca\s+tanda\s+kenyang)\b/i],
    conceptKey: 'responsive_feeding',
    defaultCategory: 'Parenting',
  },
  {
    id: 'naik_tekstur_mpasi',
    label: 'Naik tekstur MPASI',
    isProtectedExisting: true,
    corePatterns: [/\b(naik\s+tekstur|menaikkan\s+tekstur|transisi\s+tekstur|tahap(?:an)?\s+tekstur|tekstur\s+mpasi|tekstur\s+renyah|lumat\s+ke\s+cincang|mpasi\s+kasar)\b/i],
    conceptKey: 'texture',
    defaultCategory: 'Tips Bunda',
  },
  {
    id: 'penyimpanan_mpasi',
    label: 'Penyimpanan MPASI',
    isProtectedExisting: true,
    corePatterns: [/\b(lama\s+simpan\s+mpasi|cara\s+menyimpan\s+mpasi|penyimpanan\s+mpasi|simpan\s+mpasi.*kulkas|simpan\s+mpasi.*freezer|menghangatkan\s+mpasi|stok\s+mpasi.*kulkas|taburan\s+mpasi)\b/i],
    conceptKey: 'storage',
    defaultCategory: 'Tips Bunda',
  },
  {
    id: 'food_preparation',
    label: 'Food preparation',
    isProtectedExisting: true,
    corePatterns: [/\b(food\s+prep|meal\s+prep|persiapan\s+bahan\s+mpasi|stok\s+freezer\s+mpasi|kaldu\s+tulang\s+ayam.*freezer|mengukus\s+brokoli)\b/i],
    conceptKey: 'food_prep',
    defaultCategory: 'Tips Bunda',
  },
  {
    id: 'protein_hewani_zat_besi',
    label: 'Protein hewani dan zat besi',
    isProtectedExisting: true,
    corePatterns: [/\b(zat\s+besi|anemia|hati\s+(?:ayam|sapi).*besi|protein\s+hewani.*(?:stunting|pertama|mpasi)|cegah\s+stunting|makanan\s+tinggi\s+zat\s+besi)\b/i],
    conceptKey: 'iron_protein',
    defaultCategory: 'Nutrisi Bayi',
  },
  {
    id: 'manfaat_ikan_gabus',
    label: 'Manfaat ikan gabus',
    isProtectedExisting: true,
    corePatterns: [/\b(ikan\s+gabus|albumin\s+ikan\s+gabus|kandungan\s+gizi\s+ikan\s+gabus)\b/i],
    conceptKey: 'ikan_gabus',
    defaultCategory: 'Nutrisi Bayi',
  },
  {
    id: 'manfaat_ikan_kembung',
    label: 'Manfaat ikan kembung',
    isProtectedExisting: true,
    corePatterns: [/\b(ikan\s+kembung|omega[\s-]?3.*kembung|dha.*kembung|ikan\s+lele\s+dan\s+ikan\s+kembung)\b/i],
    conceptKey: 'ikan_kembung',
    defaultCategory: 'Nutrisi Bayi',
  },
  {
    id: 'mpasi_penambah_bb',
    label: 'MPASI penambah berat badan',
    isProtectedExisting: true,
    corePatterns: [/\b(penambah\s+berat\s+badan|bb\s+booster|naikkan?\s+berat\s+badan|berat\s+badan\s+bayi|otak\s+sapi.*berat\s+badan|kesalahan.*berat\s+badan)\b/i],
    conceptKey: 'bb_booster',
    defaultCategory: 'Nutrisi Bayi',
  },
  {
    id: 'abon_kremesan_bayi',
    label: 'Abon dan kremesan bayi',
    isProtectedExisting: true,
    corePatterns: [/\b(abon\s+bayi|kremesan\s+bayi|lauk\s+tabur|taburan\s+kremesan|standar\s+dapur\s+sobatbunda|sobatbunda)\b/i],
    conceptKey: 'product_abon_kremesan',
    defaultCategory: 'Produk SobatBunda',
  },
  {
    id: 'bekal_mpasi_traveling',
    label: 'Bekal MPASI saat traveling',
    isProtectedExisting: true,
    corePatterns: [/\b(bekal\s+mpasi.*(?:traveling|mudik|jalan[\s-]?jalan|liburan|perjalanan)|mpasi.*(?:mudik|traveling|liburan|perjalanan\s+jauh))\b/i],
    conceptKey: 'travel_mpasi',
    defaultCategory: 'Tips Bunda',
  },
  // Priority growth clusters A–E
  {
    id: 'perilaku_makan_anak',
    label: 'Perilaku makan anak & feeding difficulties',
    isProtectedExisting: false,
    corePatterns: [/\b(melempar\s+makanan|mengemut|emut\s+makanan|high\s*chair|kursi\s+makan|tantrum\s+saat\s+makan|hanya\s+mau\s+(?:minum\s+)?susu|makan\s+mandiri|blw|tanpa\s+hp|tanpa\s+gadget|tanpa\s+layar|sambil\s+main|kebiasaan\s+makan|meja\s+makan|memaksa\s+anak\s+makan|menyuapi|durasi\s+makan|makan\s+sambil\s+jalan|menolak\s+sendok|muntah\s+saat\s+makan|trauma\s+makan)\b/i],
    conceptKey: 'feeding_behavior',
    defaultCategory: 'Parenting',
  },
  {
    id: 'edukasi_produk_komersial',
    label: 'Edukasi produk & commercial investigation',
    isProtectedExisting: false,
    corePatterns: [/\b(perbedaan\s+abon|perbandingan|review|rekomendasi\s+(?:abon|kremesan|lauk)|label\s+komposisi|tabel\s+gizi|ukuran\s+kemasan|paket\s+bundling|varian\s+(?:kremesan|abon|sobatbunda)|cara\s+memilih|baca\s+label|tanpa\s+msg|tanpa\s+pengawet|beli\s+abon|beli\s+kremesan|harga\s+abon|harga\s+kremesan|promo\s+bundling)\b/i],
    conceptKey: 'commercial_product',
    defaultCategory: 'Produk SobatBunda',
  },
  {
    id: 'mpasi_keluarga_sibuk',
    label: 'MPASI untuk keluarga sibuk',
    isProtectedExisting: false,
    corePatterns: [/\b(ibu\s+bekerja|working\s+mom|pengasuh|art|nenek|mertua|daycare|menginap\s+di\s+hotel|hotel\s+tanpa\s+dapur|kondangan|pesawat|kereta\s+api|budget\s+belanja|hemat\s+belanja|belanja\s+mpasi|makan\s+malam\s+mpasi|menu\s+cepat|praktis\s+untuk\s+ibu|bekal\s+daycare|bekal\s+balita)\b/i],
    conceptKey: 'busy_family',
    defaultCategory: 'Tips Bunda',
  },
  {
    id: 'nutrisi_keamanan_pangan',
    label: 'Nutrisi & keamanan pangan',
    isProtectedExisting: false,
    corePatterns: [/\b(alergi|alergen|keamanan\s+pangan|kebersihan\s+peralatan|steril|wadah\s+mpasi|bpa\s+free|bakteri|basi|kontaminasi|merkuri|kalsium|kolin|zinc|omega[\s-]?3|dha|vitamin\s+[a-d]|vitamin\s+c|lemak\s+tambahan|karbohidrat|protein\s+nabati|variasi\s+protein|bumbu\s+aromatik|garam|gula|madu|botulisme|porsi\s+mpasi|jadwal\s+makan|siap\s+mpasi|sembelit|pup\s+bayi|tanda\s+basi|suhu\s+aman|botol\s+ke\s+cangkir|sedotan|minum\s+air\s+putih)\b/i],
    conceptKey: 'nutrition_safety',
    defaultCategory: 'Nutrisi Bayi',
  },
  {
    id: 'resep_mpasi_praktis',
    label: 'Resep MPASI',
    isProtectedExisting: false,
    corePatterns: [/\b(resep|cara\s+membuat|cara\s+bikin|finger\s+food|bubur|nasi\s+tim|perkedel|sup\s+|sop\s+|mie\s+kuah|nugget|bola[\s-]?bola|sarapan\s+bayi|bekal\s+sekolah|menu\s+mpasi|camilan\s+bayi|snack\s+bayi)\b/i],
    conceptKey: 'recipes',
    defaultCategory: 'Resep MPASI',
  },
];

// Synonym normalization for semantic overlap detection (beyond literal word matching)
const SYNONYM_MAP: Array<[RegExp, string]> = [
  [/\b(gtm|gerakan\s+tutup\s+mulut|tutup\s+mulut|susah\s+makan|ogah\s+makan|mogok\s+makan)\b/g, 'gtm'],
  [/\b(picky\s+eater|pilih[\s-]?pilih\s+makan(?:an)?|pilah[\s-]?pilih\s+makan(?:an)?|pemilih\s+makan(?:an)?|pemilih)\b/g, 'picky_eater'],
  [/\b(hp|gadget|layar|gawai|youtube|nonton\s+tv|screen\s+time|tablet|ponsel|televisi)\b/g, 'screen_distraction'],
  [/\b(high\s*chair|kursi\s+makan(?:\s+bayi)?|booster\s+seat)\b/g, 'highchair'],
  [/\b(bb\s+booster|penambah\s+berat\s+badan|naik\s+berat\s+badan|menambah\s+bb|menaikkan\s+bb|berat\s+badan\s+seret)\b/g, 'bb_booster'],
  [/\b(naik\s+tekstur|menaikkan\s+tekstur|transisi\s+tekstur|tahap(?:an)?\s+tekstur|ubah\s+tekstur|ganti\s+tekstur)\b/g, 'naik_tekstur'],
  [/\b(mengunyah|kunyah|belajar\s+mengunyah|melatih\s+mengunyah|oromotor)\b/g, 'mengunyah'],
  [/\b(suasana\s+makan\s+(?:yang\s+)?tenang|makan\s+tenang|rutinitas\s+(?:makan|meja\s+makan)|meja\s+makan\s+hangat)\b/g, 'suasana_tenang'],
  [/\b(menyimpan|simpan|penyimpanan|lama\s+simpan|tahan\s+berapa\s+lama|awet)\b/g, 'penyimpanan'],
  [/\b(traveling|travelling|mudik|liburan|perjalanan\s+jauh|bepergian|jalan[\s-]?jalan)\b/g, 'traveling'],
  [/\b(food\s+prep|meal\s+prep|persiapan\s+mingguan|stok\s+mingguan)\b/g, 'food_prep'],
  [/\b(pengasuh|babysitter|baby\s+sitter|nanny|\bart\b|asisten\s+rumah\s+tangga)\b/g, 'pengasuh'],
  [/\b(ibu\s+bekerja|working\s+mom|bunda\s+bekerja|bunda\s+karier|pulang\s+kerja)\b/g, 'ibu_bekerja'],
  [/\b(mengemut|emut|nyemut|lama\s+di\s+mulut)\b/g, 'mengemut'],
  [/\b(melempar|lempar|dibuang|buang\s+makanan)\b/g, 'melempar'],
  [/\b(balita|batita|toddler)\b/g, 'balita'],
  [/\b(bayi|si\s+kecil)\b/g, 'bayi'],
  [/\b(bunda|ibu|orang\s+tua)\b/g, 'orang_tua'],
  [/\b(perbedaan|beda(?:nya)?|bandingkan|perbandingan|vs)\b/g, 'perbandingan'],
  [/\b(cara\s+membuat|cara\s+bikin|bikin|membuat)\b/g, 'membuat'],
  [/\b(mengatasi|solusi|menangani|cara\s+hadapi|menghadapi|tips\s+mengatasi)\b/g, 'mengatasi'],
  [/\b(mengenalkan|kenalkan|memperkenalkan)\b/g, 'kenalkan'],
  [/\b(lauk\s+tabur|taburan\s+mpasi|taburan\s+makan|topping\s+mpasi|taburan)\b/g, 'lauk_tabur'],
  [/\b(kremesan\s+bayi|kremesan\s+mpasi|kremesan\s+sobatbunda)\b/g, 'kremesan_bayi'],
  [/\b(abon\s+bayi|abon\s+mpasi|abon\s+sobatbunda)\b/g, 'abon_bayi'],
  [/\b(bundling|paket\s+hemat|paket\s+bundling|paket\s+kombinasi)\b/g, 'paket_bundling'],
  [/\b(kolesterol|lemak\s+sehat|lemak\s+baik|lemak\s+tambahan)\b/g, 'lemak_tambahan'],
  [/\b(zat\s+besi|fe|zat\s+besi\s+heme|defisiensi\s+besi)\b/g, 'zat_besi'],
  [/\b(omega[\s-]?3|dha|epa)\b/g, 'omega_dha'],
  [/\b(hotel|menginap|staycation)\b/g, 'hotel'],
  [/\b(daycare|tempat\s+penitipan)\b/g, 'daycare'],
  [/\b(pesawat|penerbangan|terbang)\b/g, 'pesawat'],
  [/\b(kondangan|resepsi|pesta\s+pernikahan|acara\s+keluarga)\b/g, 'kondangan'],
  [/\b(budget|anggaran|hemat\s+uang|biaya\s+belanja)\b/g, 'budget'],
  [/\b(komposisi|bahan\s+baku|ingredients|label\s+gizi|informasi\s+nilai\s+gizi)\b/g, 'label_komposisi'],
  [/\b(makan\s+malam|dinner)\b/g, 'makan_malam'],
  [/\b(sarapan|breakfast)\b/g, 'sarapan'],
  [/\b(susu|sufor|asi\s+saja|nyusu\s+terus)\b/g, 'susu'],
  [/\b(kaldu\s+tulang|kaldu\s+ayam|kaldu\s+sapi|kaldu\s+mpasi)\b/g, 'kaldu'],
  [/\b(kulkas|chiller|freezer)\b/g, 'kulkas_freezer'],
  [/\b(di\s+bawah\s+1\s+tahun|\d{1,2}\s*bulan|\d{1,2}m\+?)\b/g, ''],
];

const STOP_WORDS = new Set([
  'yang', 'dan', 'atau', 'untuk', 'pada', 'dengan', 'dari', 'dalam', 'bagi', 'agar',
  'cara', 'tips', 'panduan', 'lengkap', 'sehat', 'praktis', 'harian', 'rumah', 'ini',
  'itu', 'yang', 'saat', 'ketika', 'yang', 'bisa', 'mau', 'akan', 'apa', 'saja',
  'ya', 'di', 'ke', 'oleh', 'karena', 'sebagai', 'sudah', 'belum', 'lebih', 'agar',
  'mpasi', 'bayi', 'balita', 'orang_tua', 'makanan', 'makan', 'usia', 'bulan', 'tahun',
  'wajib', 'ketahui', 'kenali', 'efektif', 'alami', 'gurih', 'lezat', 'bergizi', 'padat',
  'nutrisi', 'gizi', 'kecil', 'si', 'tanpa', 'aman', 'mudah', 'cepat', 'paling', 'baik',
]);

export function extractSemanticConcepts(text: string): Set<string> {
  let normalized = (text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (const [pattern, replacement] of SYNONYM_MAP) {
    normalized = normalized.replace(pattern, ` ${replacement} `);
  }

  return new Set(
    normalized
      .split(/\s+/)
      .map((t) => t.replace(/^-|-$/g, '').trim())
      .filter((t) => t.length >= 3 && !STOP_WORDS.has(t))
  );
}

/**
 * Strips infant age markers to detect age-swap duplicates like
 * "naik tekstur mpasi 8 bulan" vs "naik tekstur mpasi 9 bulan".
 */
function stripAgeAndBoilerplate(text: string): string {
  return (text || '')
    .toLowerCase()
    .replace(/\b(\d{1,2}\s*(?:bulan|thn|tahun|bln|m\+?)|\d+\s*-\s*\d+\s*(?:bulan|m))\b/g, ' ')
    .replace(/\b(pertama|terbaik|lengkap|praktis|mudah|sehat|untuk|bagi|agar|dan|yang|di|ke|pada|saat)\b/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const tok of a) if (b.has(tok)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

function overlapCoefficient(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const tok of a) if (b.has(tok)) inter++;
  return inter / Math.min(a.size, b.size);
}

export function classifySearchIntent(
  rawKeyword: string,
  hint?: KeywordCandidateInput['searchIntent']
): CanonicalSearchIntent {
  const lower = (rawKeyword || '').toLowerCase();

  // Navigational (brand/site-specific destinations)
  if (/\b(login|kontak|whatsapp|alamat\s+sobatbunda|website\s+sobatbunda|instagram\s+sobatbunda|faq\s+sobatbunda|kebijakan\s+privasi|syarat\s+ketentuan|filosofi\s+sobatbunda)\b/i.test(lower)) {
    return 'Navigational';
  }

  // Transactional (ready-to-buy intent -> route to /shop or /product/*, NOT automatically blog!)
  if (/\b(beli|jual|order|pesan|checkout|harga|diskon|promo\s+hari\s+ini|toko\s+resmi|official\s+store|shopee|tokopedia|gratis\s+ongkir|cod|murah|termurah)\b/i.test(lower)) {
    return 'Transactional';
  }

  // Commercial Investigation (comparing, choosing, reviewing, buying guides)
  const isCommercial =
    hint === 'commercial-investigation' ||
    hint === 'Commercial Investigation' ||
    /\b(rekomendasi|terbaik|perbedaan|beda(?:nya)?|bandingkan|perbandingan|review|merk|merek|pilih(?:an)?|cara\s+memilih|bagus\s+mana|cocok\s+untuk|ciri\s+abon.*berkualitas|paket\s+bundling|ukuran\s+kemasan|label\s+komposisi|abon\s+bayi.*vs|kremesan\s+bayi.*vs)\b/i.test(lower);

  const isInformational =
    /\b(cara|mengapa|kenapa|apa\s+itu|tanda|penyebab|manfaat|kandungan|jadwal|porsi|bahaya|risiko|mitos|resep|menu|tips|panduan|berapa\s+lama|kapan)\b/i.test(lower);

  if (hint === 'Mixed Intent') return 'Mixed Intent';
  if (isCommercial && /\b(menu|resep|cara\s+pakai|cara\s+menyimpan|jadwal|manfaat)\b/i.test(lower)) {
    return 'Mixed Intent';
  }
  if (isCommercial) return 'Commercial Investigation';
  if (isInformational) return 'Informational';
  return 'Informational';
}

export function classifyContentCluster(text: string, category?: string): string {
  const lower = (text || '').toLowerCase();

  // Check protected clusters first for strict cannibalization monitoring
  for (const cluster of SEMANTIC_CLUSTERS) {
    if (cluster.isProtectedExisting && cluster.corePatterns.some((re) => re.test(lower))) {
      return cluster.label;
    }
  }
  // Then check growth clusters A–E
  for (const cluster of SEMANTIC_CLUSTERS) {
    if (!cluster.isProtectedExisting && cluster.corePatterns.some((re) => re.test(lower))) {
      return cluster.label;
    }
  }

  // Fallback by category if still within feeding/MPASI domain
  if (category === 'Resep MPASI') return 'Resep MPASI';
  if (category === 'Produk SobatBunda') return 'Edukasi produk & commercial investigation';
  if (category === 'Nutrisi Bayi') return 'Nutrisi & keamanan pangan';
  if (category === 'Parenting') return 'Perilaku makan anak & feeding difficulties';
  if (category === 'Tips Bunda') return 'MPASI untuk keluarga sibuk';
  return 'Parenting umum di luar fokus';
}

const OFF_BRAND_GENERAL_PARENTING_RE =
  /\b(tidur\s+bayi|bangun\s+malam|kurang\s+tidur|sleep\s+training|toilet\s+training|potty\s+training|menyapih|stres\s+ibu|depresi\s+pasca|baby\s+blues|rasa\s+bersalah\s+ibu|mom\s+guilt|komentar\s+negatif\s+pengasuhan|pola\s+tidur|mendongeng|mainan\s+edukatif|sekolah\s+paud|biaya\s+tk|imunisasi|demam\s+berdarah|batuk\s+pilek\s+tanpa\s+mpasi|cara\s+memandikan|popok\s+ruam|pijat\s+bayi|tummy\s+time|merangkak|belajar\s+berjalan|gigi\s+berlubang\s+dewasa|bau\s+mulut\s+balita|merawat\s+gigi\s+pertama|cuci\s+tangan\s+anak|skincare\s+bayi|baju\s+bayi|stroller|car\s+seat|pakaian\s+hamil|persiapan\s+melahirkan)\b/i;

const FEEDING_DOMAIN_ANCHOR_RE =
  /\b(mpasi|makan(?:an)?|porsi|jadwal\s+makan|menu|resep|protein|zat\s+besi|omega|dha|kalsium|kaldu|tekstur|mengunyah|menelan|gtm|picky|high\s*chair|kursi\s+makan|sendok|cangkir|finger\s+food|bubur|nasi|tim|abon|kremesan|lauk|tabur|sobatbunda|nutrisi|gizi|alergi|alergen|tersedak|berat\s+badan|bb\s+booster|lapar|kenyang|susu|sufor|asi|sarapan|makan\s+malam|bekal|daycare|food\s+prep|penyimpanan|basi|label\s+komposisi|pengasuh|dapur|ikan|ayam|sapi|hati|telur|tahu|tempe|jagung|sayur|buah|lemak|karbohidrat|minyak|bumbu|garam|gula|madu|air\s+putih|jajan|pup\s+bayi.*mpasi|sembelit.*mpasi|peralatan\s+makan|alat\s+makan|suhu\s+makan)\b/i;

export function isWithinSobatBundaPositioning(text: string): boolean {
  const lower = (text || '').toLowerCase();
  const hasFeedingAnchor = FEEDING_DOMAIN_ANCHOR_RE.test(lower);
  if (OFF_BRAND_GENERAL_PARENTING_RE.test(lower) && !/\b(mpasi|makan|nutrisi|gizi|lauk|resep|menu|meja\s+makan|nafsu\s+makan)\b/i.test(lower)) {
    return false;
  }
  return hasFeedingAnchor;
}

const SENSITIVE_HUMAN_REVIEW_RE =
  /\b(alergi|alergen|anafilaksis|penyakit|infeksi|diare\s+parah|muntah|demam|flu\s+berat|sakit|gangguan\s+makan|arfid|disfagia|kesulitan\s+menelan|sulit\s+menelan|susah\s+menelan|mengemut|emut\s+makanan|sembelit|konstipasi|susah\s+bab|tersedak|choking|masalah\s+pertumbuhan|gagal\s+tumbuh|failure\s+to\s+thrive|stunting|wasting|gizi\s+buruk|kurang\s+gizi|anemia|speech\s+delay|terlambat\s+bicara|autisme|adhd|suplemen|multivitamin|probiotik|obat|herbal|madu|kondisi\s+medis|klinis|berat\s+badan\s+turun\s+drastis)\b/i;

export function detectHumanReviewRequirements(text: string): string[] {
  const lower = (text || '').toLowerCase();
  const reasons: string[] = [];
  if (/\b(alergi|alergen|anafilaksis)\b/i.test(lower)) {
    reasons.push('Topik alergi/alergen makanan memerlukan human review medis sebelum terbit.');
  }
  if (/\b(tersedak|choking)\b/i.test(lower)) {
    reasons.push('Topik risiko tersedak memerlukan human review keselamatan makan anak sebelum terbit.');
  }
  if (/\b(muntah|refleks\s+muntah|gagging)\b/i.test(lower)) {
    reasons.push('Topik muntah/refleks muntah saat belajar tekstur memerlukan human review keselamatan makan sebelum terbit.');
  }
  if (/\b(kesulitan\s+menelan|sulit\s+menelan|susah\s+menelan|disfagia|mengemut|emut\s+makanan)\b/i.test(lower)) {
    reasons.push('Topik mengemut makanan atau kesulitan menelan/oromotor memerlukan human review sebelum terbit.');
  }
  if (/\b(sembelit|konstipasi|susah\s+bab)\b/i.test(lower)) {
    reasons.push('Topik sembelit/konstipasi saat MPASI memerlukan human review kesehatan pencernaan sebelum terbit.');
  }
  if (/\b(gangguan\s+makan|arfid|trauma\s+makan)\b/i.test(lower)) {
    reasons.push('Topik gangguan makan memerlukan human review editorial/tenaga kesehatan.');
  }
  if (/\b(stunting|gagal\s+tumbuh|wasting|gizi\s+buruk|kurang\s+gizi|masalah\s+pertumbuhan|berat\s+badan\s+turun\s+drastis|anemia)\b/i.test(lower)) {
    reasons.push('Topik masalah pertumbuhan/defisiensi gizi memerlukan human review sebelum terbit.');
  }
  if (/\b(penyakit|infeksi|anak\s+sakit|diare\s+parah|kondisi\s+medis|suplemen|multivitamin|probiotik|obat|herbal|madu)\b/i.test(lower)) {
    reasons.push('Topik penyakit/kondisi medis/suplemen/madu memerlukan human review sebelum terbit.');
  }
  return reasons;
}

/**
 * Checks whether a keyword reads like a robotic AI topic summary instead of a natural
 * Indonesian Google search query.
 */
export function detectUnnaturalKeywordPhrasing(rawKeyword: string): string[] {
  const kw = (rawKeyword || '').trim().toLowerCase();
  const words = kw.split(/\s+/).filter(Boolean);
  const issues: string[] = [];

  if (words.length < 3) {
    issues.push('Terlalu pendek/umum untuk long-tail query yang spesifik.');
  }

  // Known robotic AI summary constructions (missing prepositions/intent framing)
  const roboticPatterns: Array<{ re: RegExp; note: string }> = [
    {
      re: /^(lepas\s+ketergantungan\s+gadget\s+makan|makan\s+malam\s+tanpa\s+terburu|solusi\s+makan\s+saat\s+menginap|kesalahan\s+menyimpan\s+lauk\s+tabur)$/i,
      note: 'Terdengar seperti ringkasan topik buatan AI; ubah menjadi frasa pencarian natural (contoh: "cara agar anak mau makan tanpa hp").',
    },
    {
      re: /\b(lepas\s+ketergantungan|tanpa\s+terburu|solusi\s+makan\s+saat|kesalahan\s+menyimpan\s+lauk|optimasi\s+|manajemen\s+pola|strategi\s+komprehensif|panduan\s+holistik|edukasi\s+holistik|ekosistem\s+makan)\b/i,
      note: 'Mengandung frasa kaku bergaya ringkasan AI/artikel korporat, bukan query pencarian orang tua Indonesia.',
    },
  ];

  for (const p of roboticPatterns) {
    if (p.re.test(kw)) {
      issues.push(p.note);
    }
  }

  // Overly compressed noun-stack ending with clipped adjective/verb
  if (
    words.length === 4 &&
    /^(solusi|lepas|kurangi|hindari|atasi|tingkatkan)\b/i.test(words[0]) &&
    !/\b(cara|anak|bayi|balita|mpasi|saat|agar|untuk|di|dari|dengan|dan)\b/i.test(kw.split(' ').slice(1).join(' '))
  ) {
    issues.push('Struktur frasa terlalu terpotong; tambahkan subjek/konteks pencarian yang natural.');
  }

  return Array.from(new Set(issues));
}

function isPubliclyPublished(summary: ExistingArticleSummary): boolean {
  const s = (summary.status || '').trim().toLowerCase();
  if (s && s !== 'published' && s !== 'done') return false;
  const ed = (summary.editorialStatus || '').trim().toLowerCase();
  if (ed && PRIVATE_EDITORIAL_STATUSES.has(ed)) return false;
  return true;
}

function extractHeadingsFromHtml(html?: string): string[] {
  if (!html) return [];
  return [...html.matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi)]
    .map((m) => m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function extractLinksFromHtml(html?: string): { internal: string[]; external: string[] } {
  if (!html) return { internal: [], external: [] };
  const internal: string[] = [];
  const external: string[] = [];
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>/gi)) {
    const href = (m[1] || '').trim();
    if (!href) continue;
    if (href.startsWith('/') && !href.startsWith('//')) {
      internal.push(href);
    } else if (href.startsWith('https://sobatbunda.vercel.app/')) {
      internal.push(href.replace('https://sobatbunda.vercel.app', '') || '/');
    } else if (/^https?:\/\//i.test(href)) {
      external.push(href);
    }
  }
  return {
    internal: Array.from(new Set(internal)),
    external: Array.from(new Set(external)),
  };
}

function inferRelevantProductsFromText(text: string, targetAge = ''): string[] {
  const lower = (text || '').toLowerCase();
  const allowsUnder8m = /(^|\b)(6|7)(m|\s*bulan|\s*-)/i.test(targetAge) && !/\b(8|9|10|11|12)\s*bulan/i.test(targetAge);

  const matched: string[] = [];
  const rules: Array<{ re: RegExp; slugs: string[] }> = [
    { re: /\b(ikan\s+kembung|omega[\s-]?3|dha)\b/i, slugs: ['kremesan-ikan-kembung'] },
    { re: /\b(hati\s+ayam|zat\s+besi|anemia)\b/i, slugs: ['kremesan-hati-ayam'] },
    { re: /\b(daging\s+sapi|zinc|seng)\b/i, slugs: ['kremesan-daging-sapi'] },
    { re: /\b(otak\s+sapi|kolin)\b/i, slugs: ['kremesan-otak-sapi'] },
    { re: /\b(bebek)\b/i, slugs: ['kremesan-bebek'] },
    { re: /\b(teri\s+nasi|kalsium)\b/i, slugs: ['kremesan-teri-nasi'] },
    { re: /\b(ikan\s+tenggiri)\b/i, slugs: ['kremesan-ikan-tenggiri'] },
    { re: /\b(ikan\s+gabus|albumin)\b/i, slugs: ['kremesan-ikan-gabus'] },
    { re: /\b(ikan\s+lele)\b/i, slugs: allowsUnder8m ? ['abon-ikan-lele'] : ['abon-ikan-lele', 'kremesan-ikan-lele'] },
    { re: /\b(ayam\s+kampung|kaldu\s+ayam)\b/i, slugs: allowsUnder8m ? ['abon-ayam'] : ['abon-ayam', 'kremesan-ayam-kampung'] },
    { re: /\b(abon)\b/i, slugs: ['abon-ayam', 'abon-ikan-lele'] },
    { re: /\b(kremesan)\b/i, slugs: ['kremesan-ayam-kampung', 'kremesan-ikan-kembung', 'kremesan-teri-nasi'] },
  ];

  for (const r of rules) {
    if (r.re.test(lower)) {
      for (const s of r.slugs) {
        if (!OFFICIAL_PRODUCT_SLUGS.has(s)) continue;
        if (allowsUnder8m && s.startsWith('kremesan-')) continue;
        if (!matched.includes(s)) matched.push(s);
      }
    }
  }

  return matched.slice(0, 3);
}

/**
 * Computes semantic similarity (0..1) between two pieces of MPASI SEO copy,
 * accounting for synonyms, word order, protected cluster collisions, and age-swap variants.
 */
export function computeSemanticSimilarity(
  textA: string,
  textB: string,
  clusterA?: string,
  clusterB?: string
): { score: number; reason: string } {
  const conceptsA = extractSemanticConcepts(textA);
  const conceptsB = extractSemanticConcepts(textB);
  const jac = jaccard(conceptsA, conceptsB);
  const ov = overlapCoefficient(conceptsA, conceptsB);

  const strippedA = stripAgeAndBoilerplate(textA);
  const strippedB = stripAgeAndBoilerplate(textB);
  const exactStrippedMatch = Boolean(
    strippedA &&
      strippedB &&
      (strippedA === strippedB ||
        (strippedA.length >= 14 && strippedB.includes(strippedA)) ||
        (strippedB.length >= 14 && strippedA.includes(strippedB)))
  );

  // Check synonym-normalized phrase overlap (catches age swaps & rewording!)
  let score = Math.max(jac, ov * 0.85);
  let reason = `Kemiripan konsep semantik ${Math.round(score * 100)}%`;

  if (exactStrippedMatch) {
    score = Math.max(score, 0.9);
    reason = 'Substansi inti identik meski susunan kata/usia bayi berbeda';
  }

  if (clusterA && clusterB && clusterA === clusterB) {
    const clusterDef = SEMANTIC_CLUSTERS.find((c) => c.label === clusterA);
    if (clusterDef?.isProtectedExisting && score >= 0.42) {
      score = Math.min(1, score + 0.16);
      reason = `Berada pada cluster existing sensitif "${clusterA}" dengan tujuan pencarian sangat dekat`;
    }
  }

  // Distinct core modifiers reduce false-positive cannibalization (e.g. hotel vs pesawat vs daycare, or distinct recipe/comparison subjects)
  const distinctSubtopics = [
    /\bhotel\b/i, /\bpesawat\b/i, /\bdaycare\b/i, /\bkondangan\b/i, /\bkereta\b/i,
    /\bpengasuh\b/i, /\bmertua\b/i, /\bhigh\s*chair\b/i, /\bmengemut\b/i, /\bmelempar\b/i,
    /\btantrum\b/i, /\bhanya\s+mau\s+susu\b/i, /\bbaca\s+label\b/i, /\bukuran\s+kemasan\b/i,
    /\bbundling\b/i, /\balergi\b/i, /\bbudget\b/i, /\btanpa\s+(?:hp|gadget|layar)\b/i,
    /\bmakan\s+malam\b/i, /\bsarapan\b/i, /\bperalatan\s+makan\b/i,
    /\bbubur\s+sumsum\b/i, /\bikan\s+tenggiri\b/i, /\bikan\s+lele\b/i, /\bikan\s+kembung\b/i,
    /\bjajan\b/i, /\bstandar\s+dapur\b/i, /\bciri\s+abon\b/i, /\bpadu\s+padan\b/i,
    /\bperbandingan\s+lauk\s+tabur\b/i, /\bpanduan\s+memilih\s+abon\b/i, /\bpanduan\s+penggunaan\b/i,
    /\bajak\s+(?:balita|anak)\b/i, /\bsembelit\b/i, /\bmenolak\s+sendok\b/i,
    /\bwadah\s+makan\b/i, /\bwadah\s+penyimpanan\b/i,
  ];
  const matchedA = distinctSubtopics.filter((re) => re.test(textA)).map((re) => re.source);
  const matchedB = distinctSubtopics.filter((re) => re.test(textB)).map((re) => re.source);
  if (matchedA.length > 0 && matchedB.length > 0 && !exactStrippedMatch) {
    const hasShared = matchedA.some((m) => matchedB.includes(m));
    const hasDistinctComparisonPair =
      (matchedA.includes(/\bikan\s+tenggiri\b/i.source) && !matchedB.includes(/\bikan\s+tenggiri\b/i.source) && matchedB.includes(/\bikan\s+lele\b/i.source)) ||
      (matchedB.includes(/\bikan\s+tenggiri\b/i.source) && !matchedA.includes(/\bikan\s+tenggiri\b/i.source) && matchedA.includes(/\bikan\s+lele\b/i.source));
    if (!hasShared || hasDistinctComparisonPair) {
      score = Math.max(0, score - 0.25);
      reason = `Berbagi cluster umum tetapi berbeda sub-kebutuhan spesifik`;
    }
  }

  return { score: Number(Math.min(1, score).toFixed(2)), reason };
}

/**
 * Audits the ACTUAL existing published article inventory dynamically (never hardcodes 42).
 */
export function auditExistingArticleInventory(
  existingArticles: ExistingArticleInput[],
  nowIso: string = new Date().toISOString()
): ExistingInventoryAuditReport {
  const published = (existingArticles || []).filter(isPubliclyPublished);
  const categories: ArticleCategory[] = [
    'Parenting',
    'Produk SobatBunda',
    'Resep MPASI',
    'Tips Bunda',
    'Nutrisi Bayi',
  ];

  const categoryCounts: Record<string, number> = {};
  const clusterCounts: Record<string, number> = {};
  let articlesMissingFocusKeyword = 0;

  const auditedArticles: AuditedExistingArticle[] = published.map((art) => {
    const cat = (art.category || 'Tips Bunda').trim() as ArticleCategory;
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;

    const primaryKeyword =
      (art.focusKeyword || '').trim() ||
      art.slug.replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
    if (!(art.focusKeyword || '').trim()) {
      articlesMissingFocusKeyword++;
    }

    const headings = art.headings?.length ? art.headings : extractHeadingsFromHtml(art.contentHtml);
    const extractedLinks = extractLinksFromHtml(art.contentHtml);
    const internalLinks = art.internalLinks?.length ? art.internalLinks : extractedLinks.internal;
    const referenceUrls = art.referenceUrls?.length ? art.referenceUrls : extractedLinks.external;
    const refCheck = hasSpecificTrustedRefUrl(referenceUrls);

    const textForCluster = `${art.title} ${primaryKeyword} ${(art.tags || []).join(' ')}`;
    const contentCluster = classifyContentCluster(textForCluster, cat);
    clusterCounts[contentCluster] = (clusterCounts[contentCluster] || 0) + 1;

    const relevantProducts = inferRelevantProductsFromText(
      `${art.title} ${primaryKeyword} ${art.plainExcerpt || ''} ${internalLinks.join(' ')}`
    );

    const plainExcerpt = (art.plainExcerpt || '').replace(/\s+/g, ' ').trim();
    const bodyPreview = (art.contentHtml || '')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 3000);

    const coverageScope =
      headings.length > 0
        ? headings.slice(0, 5).join(' · ')
        : (plainExcerpt || art.title).slice(0, 180);

    return {
      title: art.title,
      slug: art.slug,
      url: `/artikel/${art.slug}`,
      category: cat,
      primaryKeyword,
      rawFocusKeyword: (art.focusKeyword || '').trim(),
      secondaryKeywords: art.secondaryKeywords || art.tags || [],
      searchIntent: classifySearchIntent(`${primaryKeyword} ${art.title}`),
      headings,
      plainExcerpt,
      bodyPreview,
      coverageScope,
      contentCluster,
      internalLinks,
      relevantProducts,
      referenceUrls,
      hasSpecificScientificReference: refCheck.hasSpecific,
      hasHomepageOnlyReference: refCheck.hasHomepageOnly && !refCheck.hasSpecific,
      potentialCannibalizationWith: [],
    };
  });

  // Detect internal cannibalization pairs among existing published articles
  const cannibalizationPairs: ExistingInventoryAuditReport['cannibalizationPairs'] = [];
  for (let i = 0; i < auditedArticles.length; i++) {
    for (let j = i + 1; j < auditedArticles.length; j++) {
      const a = auditedArticles[i];
      const b = auditedArticles[j];
      const sim = computeSemanticSimilarity(
        `${a.title} ${a.primaryKeyword}`,
        `${b.title} ${b.primaryKeyword}`,
        a.contentCluster,
        b.contentCluster
      );
      if (sim.score >= 0.58) {
        a.potentialCannibalizationWith.push({
          title: b.title,
          url: b.url,
          semanticScore: sim.score,
          reason: sim.reason,
        });
        b.potentialCannibalizationWith.push({
          title: a.title,
          url: a.url,
          semanticScore: sim.score,
          reason: sim.reason,
        });
        cannibalizationPairs.push({
          articleA: { title: a.title, url: a.url, cluster: a.contentCluster },
          articleB: { title: b.title, url: b.url, cluster: b.contentCluster },
          semanticScore: sim.score,
          reason: sim.reason,
        });
      }
    }
  }
  cannibalizationPairs.sort((a, b) => b.semanticScore - a.semanticScore);

  const total = auditedArticles.length;
  const categoryDistribution: CategoryDistributionEntry[] = categories.map((category) => {
    const actualCount = categoryCounts[category] || 0;
    const targetPer30 = TARGET_30_ARTICLE_DISTRIBUTION[category];
    const actualPercent = total > 0 ? Number(((actualCount / total) * 100).toFixed(1)) : 0;
    const targetPercent = Number(((targetPer30 / 30) * 100).toFixed(1));
    const proportionalExpected = total > 0 ? (total * targetPer30) / 30 : 0;
    const gapPer30 = Number((proportionalExpected - actualCount).toFixed(1));
    return {
      category,
      actualCount,
      actualPercent,
      targetPer30,
      targetPercent,
      gapPer30,
    };
  });

  const protectedClustersCovered = SEMANTIC_CLUSTERS.filter(
    (c) => c.isProtectedExisting && (clusterCounts[c.label] || 0) > 0
  ).map((c) => c.label);

  return {
    auditedAtIso: nowIso,
    totalPublishedArticles: total,
    categoryDistribution,
    clusterCounts,
    protectedClustersCovered,
    articlesMissingFocusKeyword,
    cannibalizationPairs: cannibalizationPairs.slice(0, 20),
    articles: auditedArticles,
  };
}

function buildRecommendedTitle(keyword: string, intent: CanonicalSearchIntent, category: ArticleCategory): string {
  const clean = keyword.trim();
  const capitalized = clean
    .replace(/\b(mpasi|hp|idai|who|bpom|msg|dha|asi|blw|bb)\b/gi, (m) => m.toUpperCase())
    .replace(/^./, (c) => c.toUpperCase());

  if (intent === 'Commercial Investigation') {
    return `${capitalized}: Panduan Memilih yang Aman untuk MPASI`;
  }
  if (category === 'Resep MPASI') {
    return `${capitalized} yang Praktis dan Padat Gizi`;
  }
  if (/\b(cara|tips|panduan|menu|perbedaan|jadwal|checklist)\b/i.test(clean)) {
    return `${capitalized}: Panduan Praktis untuk Bunda`;
  }
  return `${capitalized}: Penyebab dan Solusi Praktis di Rumah`;
}

function inferTargetAudience(keyword: string, targetAge = ''): string {
  const lower = `${keyword} ${targetAge}`.toLowerCase();
  if (/\b(ibu\s+bekerja|working\s+mom|pengasuh|daycare|pulang\s+kerja)\b/.test(lower)) {
    return 'Ibu bekerja & pengasuh bayi/balita usia 6–36 bulan';
  }
  if (/\b(6\s*bulan|awal\s+mpasi|6m\+?)\b/.test(lower) && !/\b(8|9|10|11|12|balita|1\s*tahun)\b/.test(lower)) {
    return 'Orang tua bayi baru mulai MPASI (6–7 bulan)';
  }
  if (/\b(8\s*bulan|9\s*bulan|8m\+?|8-12m|naik\s+tekstur)\b/.test(lower)) {
    return 'Orang tua bayi tahap naik tekstur (8–11 bulan)';
  }
  if (/\b(balita|batita|1\s*tahun|2\s*tahun|12-24m|12-36m|toddler)\b/.test(lower)) {
    return 'Orang tua balita usia 12–36 bulan';
  }
  return 'Orang tua bayi & balita usia 6–24 bulan';
}

function inferCommercialPotential(
  intent: CanonicalSearchIntent,
  category: ArticleCategory,
  relevantProducts: string[],
  cluster: string
): CommercialPotentialLevel {
  if (intent === 'Transactional') return 'Tinggi';
  if (intent === 'Commercial Investigation' || intent === 'Mixed Intent') return 'Tinggi';
  if (category === 'Produk SobatBunda' || cluster === 'Edukasi produk & commercial investigation') return 'Tinggi';
  if (relevantProducts.length > 0 && (category === 'Resep MPASI' || cluster === 'MPASI untuk keluarga sibuk')) {
    return 'Tinggi';
  }
  if (relevantProducts.length > 0) return 'Sedang';
  return 'Rendah';
}

function suggestTransactionalDestination(keyword: string): string {
  const lower = keyword.toLowerCase();
  if (/\b(bundling|paket)\b/.test(lower)) return '/shop/paket';
  if (/\b(kremesan)\b/.test(lower)) return '/shop/kremesan';
  if (/\b(abon)\b/.test(lower)) return '/shop/abon';
  if (/\b(bandingkan|perbandingan)\b/.test(lower)) return '/bandingkan';
  return '/shop';
}

function inferSecondaryKeywords(primaryKeyword: string, provided?: string[]): string[] {
  if (provided && provided.length >= 2) return provided.slice(0, 5);
  const clean = primaryKeyword.trim().toLowerCase();
  return Array.from(
    new Set([
      ...(provided || []),
      `${clean} aman untuk bayi`,
      `tips ${clean}`,
    ])
  ).slice(0, 4);
}

function inferContentGapText(params: {
  decision: ContentDecision;
  cluster: string;
  primaryMatch?: RelatedExistingArticleMatch;
  intent: CanonicalSearchIntent;
}): string {
  const { decision, cluster, primaryMatch, intent } = params;
  if (decision === 'UPDATE' && primaryMatch) {
    return `Sudah ada artikel sasaran (${primaryMatch.url}); perlu pembaruan sub-bagian spesifik alih-alih artikel baru.`;
  }
  if (decision === 'MERGE' && primaryMatch) {
    return `Search intent sama dengan kandidat prioritas lebih tinggi; digabung agar tidak memicu duplikasi internal.`;
  }
  if (decision === 'HOLD') {
    return `Tidak diprioritaskan untuk blog baru saat ini (di luar fokus utama/perlu validasi tambahan/arahkan ke halaman komersial).`;
  }
  if (intent === 'Commercial Investigation') {
    return `Belum ada panduan komparatif/pemilihan khusus di cluster "${cluster}" yang mengarahkan ke /bandingkan & produk.`;
  }
  return `Kebutuhan pencarian spesifik di cluster "${cluster}" belum dijawab secara mendalam oleh inventaris artikel aktual.`;
}

function buildRecommendedInternalLinks(params: {
  intent: CanonicalSearchIntent;
  category: ArticleCategory;
  relevantProducts: string[];
  relatedExisting: RelatedExistingArticleMatch[];
  primaryKeyword: string;
}): string[] {
  const { intent, category, relevantProducts, relatedExisting, primaryKeyword } = params;
  const links: string[] = [];
  const lower = primaryKeyword.toLowerCase();

  // Always prefer verified related articles for topical authority
  for (const rel of relatedExisting.slice(0, 2)) {
    if (!links.includes(rel.url)) links.push(rel.url);
  }

  // Commercial / buying journey links (real verified routes only!)
  if (intent === 'Commercial Investigation' || intent === 'Mixed Intent' || category === 'Produk SobatBunda') {
    links.push('/bandingkan');
    if (/\b(bundling|paket)\b/.test(lower)) links.push('/shop/paket');
    else if (/\b(kremesan)\b/.test(lower)) links.push('/shop/kremesan');
    else if (/\b(abon)\b/.test(lower)) links.push('/shop/abon');
    else links.push('/shop');
  } else if (intent === 'Transactional') {
    links.push(suggestTransactionalDestination(primaryKeyword));
  }

  // Product detail links ONLY when contextually relevant (never random forced promotion)
  for (const slug of relevantProducts.slice(0, 2)) {
    const prodUrl = `/product/${slug}`;
    if (!links.includes(prodUrl)) links.push(prodUrl);
  }

  // Trust / education hub when discussing quality standards or ingredients
  if (/\b(label\s+komposisi|msg|pengawet|standar|higienis)\b/.test(lower)) {
    links.push('/yang-kami-lakukan');
  }

  return Array.from(new Set(links)).slice(0, 5);
}

/**
 * Full semantic SEO audit over a batch of candidate keywords against the ACTUAL article inventory.
 * Assigns NEW / UPDATE / MERGE / HOLD, detects intra-batch duplicates (MERGE),
 * separates advertiser competition from organic KD, and NEVER fabricates missing search metrics.
 */
export function auditKeywordCandidates(
  candidates: KeywordCandidateInput[],
  existingArticles: ExistingArticleInput[],
  options?: {
    usedKeywords?: string[];
    nowIso?: string;
  }
): KeywordBatchAuditResult {
  const inventoryAudit = auditExistingArticleInventory(existingArticles, options?.nowIso);
  const usedSet = new Set((options?.usedKeywords || []).map((k) => k.trim().toLowerCase()));

  const categoryGapMap = new Map<ArticleCategory, number>(
    inventoryAudit.categoryDistribution.map((d) => [d.category, d.gapPer30])
  );

  // Sort candidates by base priority + category gap first so the strongest candidate wins MERGE races
  const prepared = candidates.map((cand, originalIndex) => {
    const pk = (cand.primaryKeyword || '').trim();
    const searchIntent = classifySearchIntent(pk, cand.searchIntent);
    const category: ArticleCategory =
      cand.category ||
      SEMANTIC_CLUSTERS.find((c) => c.label === classifyContentCluster(pk))?.defaultCategory ||
      'Tips Bunda';
    const contentCluster =
      cand.contentCluster || classifyContentCluster(`${pk} ${(cand.secondaryKeywords || []).join(' ')}`, category);
    const baseScore = cand.basePriorityScore ?? 75;
    const gapBonus = Math.max(-6, Math.min(15, (categoryGapMap.get(category) || 0) * 1.6));
    const intentBonus =
      searchIntent === 'Commercial Investigation' || searchIntent === 'Mixed Intent' ? 8 : 0;
    const naturalnessIssues = detectUnnaturalKeywordPhrasing(pk);
    const naturalPenalty = naturalnessIssues.length * 10;

    return {
      cand,
      originalIndex,
      pk,
      searchIntent,
      category,
      contentCluster,
      naturalnessIssues,
      preScore: Number((baseScore + gapBonus + intentBonus - naturalPenalty).toFixed(1)),
    };
  });

  // Sort highest preScore first so MERGE elects the most natural/strategic phrasing as primary
  prepared.sort((a, b) => b.preScore - a.preScore);

  const acceptedNewEntries: Array<{
    primaryKeyword: string;
    cluster: string;
    intent: CanonicalSearchIntent;
    title: string;
  }> = [];

  const recommendations: KeywordRecommendationAudit[] = [];

  for (const item of prepared) {
    const { cand, pk, searchIntent, category, contentCluster, naturalnessIssues } = item;
    const lowerPk = pk.toLowerCase();
    const targetAge = (cand.targetAge || '').trim() || '6-24M';

    const inDomain = isWithinSobatBundaPositioning(`${pk} ${(cand.secondaryKeywords || []).join(' ')}`);
    const humanReviewReasons = detectHumanReviewRequirements(
      `${pk} ${cand.recommendedArticleTitle || ''} ${(cand.secondaryKeywords || []).join(' ')}`
    );
    const requiresHumanReview = humanReviewReasons.length > 0;

    // Direct + Semantic match against existing published articles
    // Checks slug, title, focusKeyword, subheadings, excerpt, and body substance.
    const normPlain = (s: string) =>
      (s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const normPk = normPlain(pk);
    const pkConcepts = extractSemanticConcepts(pk);

    const existingMatches: RelatedExistingArticleMatch[] = [];
    let directExistingMatch: RelatedExistingArticleMatch | undefined;

    for (const art of inventoryAudit.articles) {
      const normSlug = normPlain(art.slug.replace(/-/g, ' '));
      const normTitle = normPlain(art.title);
      const normRawFk = normPlain(art.rawFocusKeyword);

      const isDirectMatch = Boolean(
        normPk &&
          ((normRawFk && normRawFk === normPk) ||
            normSlug === normPk ||
            normTitle === normPk ||
            (normPk.length >= 12 && (normSlug.includes(normPk) || normTitle.includes(normPk))))
      );

      if (isDirectMatch) {
        const directMatch: RelatedExistingArticleMatch = {
          title: art.title,
          url: art.url,
          reason: `Kecocokan langsung pada slug/judul/focusKeyword artikel existing (${art.url})`,
          semanticScore: 1,
          cluster: art.contentCluster,
        };
        existingMatches.push(directMatch);
        if (!directExistingMatch) directExistingMatch = directMatch;
        continue;
      }

      const artMetaText = `${art.title} ${art.slug.replace(/-/g, ' ')} ${art.primaryKeyword} ${(art.secondaryKeywords || []).join(' ')}`;
      const simPrimary = computeSemanticSimilarity(pk, artMetaText, contentCluster, art.contentCluster);
      const simWithSec = computeSemanticSimilarity(
        `${pk} ${(cand.secondaryKeywords || []).join(' ')}`,
        artMetaText,
        contentCluster,
        art.contentCluster
      );
      let bestScore = Math.max(simPrimary.score, simWithSec.score);
      let bestReason = simPrimary.score >= simWithSec.score ? simPrimary.reason : simWithSec.reason;

      // Substance-level coverage check across headings, excerpt, and body preview
      // (catches paraphrases like "tanpa hp" vs "tanpa gadget dan layar", or "menyimpan abon" inside "menyimpan taburan MPASI")
      const artFullSubstance = `${art.title} ${art.slug.replace(/-/g, ' ')} ${art.headings.join(' ')} ${art.plainExcerpt}`;
      const artBodyLower = `${artFullSubstance} ${art.bodyPreview}`.toLowerCase();
      const artSubstanceConcepts = extractSemanticConcepts(artFullSubstance);

      const distinctAnchorChecks: Array<{ matched: boolean; score: number; reason: string }> = [
        {
          // Screen-free mealtime article dedicated to gadget/layar (requires dedicated title/slug/heading, not passing mention)
          matched:
            pkConcepts.has('screen_distraction') &&
            extractSemanticConcepts(`${art.title} ${art.slug.replace(/-/g, ' ')} ${art.headings.join(' ')}`).has('screen_distraction') &&
            (artBodyLower.match(/\b(hp|gadget|layar|gawai|youtube|screen\s*time|televisi|ponsel)\b/gi) || []).length >= 3,
          score: 0.72,
          reason: 'Substansi utama (makan bebas HP/gadget/layar) sudah dibahas khusus pada judul/subheading/isi artikel existing',
        },
        {
          // Calm family mealtime routine already answered in title + excerpt + headings
          matched:
            pkConcepts.has('suasana_tenang') &&
            artSubstanceConcepts.has('suasana_tenang') &&
            (artSubstanceConcepts.has('rutinitas') || artSubstanceConcepts.has('kebersamaan') || artSubstanceConcepts.has('keluarga')),
          score: 0.68,
          reason: 'Topik rutinitas & suasana makan tenang sudah dijawab pada judul, excerpt, dan subheading artikel existing',
        },
        {
          // Storing abon bayi after opening already covered in dedicated storage article for taburan MPASI + abon
          matched:
            pkConcepts.has('penyimpanan') &&
            (pkConcepts.has('abon_bayi') || /\babon\b/i.test(pk)) &&
            extractSemanticConcepts(`${art.title} ${art.slug.replace(/-/g, ' ')}`).has('penyimpanan') &&
            (/\babon\b/i.test(artFullSubstance) && (artSubstanceConcepts.has('lauk_tabur') || artSubstanceConcepts.has('kemasan') || /\babon\b/i.test(art.plainExcerpt))),
          score: 0.72,
          reason: 'Cara menyimpan abon bayi/kemasan taburan MPASI sudah tercakup pada judul, subheading, dan excerpt artikel existing',
        },
        {
          // Teaching baby to chew by developmental stage already covered in texture/oromotor guides
          matched:
            pkConcepts.has('mengunyah') &&
            artSubstanceConcepts.has('mengunyah') &&
            (artSubstanceConcepts.has('naik_tekstur') || artSubstanceConcepts.has('perkembangan') || artSubstanceConcepts.has('tekstur')),
          score: 0.68,
          reason: 'Panduan melatih bayi mengunyah sesuai tahap tekstur/perkembangan sudah dibahas di excerpt dan subheading artikel existing',
        },
        {
          // Introducing new food for picky eaters already covered in picky-eater guide
          matched:
            pkConcepts.has('picky_eater') &&
            artSubstanceConcepts.has('picky_eater') &&
            (pkConcepts.has('kenalkan') || /\bmakanan\s+baru\b/i.test(pk)) &&
            (artSubstanceConcepts.has('kenalkan') || /\bkenalkan\b/i.test(artFullSubstance) || artSubstanceConcepts.has('ditolak')),
          score: 0.68,
          reason: 'Strategi mengenalkan makanan pada anak pemilih/picky eater sudah dibahas pada judul dan subheading artikel existing',
        },
      ];

      for (const chk of distinctAnchorChecks) {
        if (chk.matched && chk.score > bestScore) {
          bestScore = chk.score;
          bestReason = chk.reason;
        }
      }

      if (bestScore >= 0.3) {
        existingMatches.push({
          title: art.title,
          url: art.url,
          reason: bestReason,
          semanticScore: Number(Math.min(1, bestScore).toFixed(2)),
          cluster: art.contentCluster,
        });
      }
    }
    existingMatches.sort((a, b) => b.semanticScore - a.semanticScore);
    const topExisting = directExistingMatch || existingMatches[0];

    // Intra-batch semantic match against already-accepted NEW candidates (for MERGE detection)
    let bestBatchMatch: { entry: typeof acceptedNewEntries[number]; score: number; reason: string } | undefined;
    for (const prev of acceptedNewEntries) {
      const sim = computeSemanticSimilarity(pk, prev.primaryKeyword, contentCluster, prev.cluster);
      if (sim.score >= 0.56 && (!bestBatchMatch || sim.score > bestBatchMatch.score)) {
        bestBatchMatch = { entry: prev, score: sim.score, reason: sim.reason };
      }
    }

    // Verified product relevance (never force random products onto unrelated informational articles)
    const rawProds = (cand.relevantProducts || cand.suggestedProducts || []).filter((s) =>
      OFFICIAL_PRODUCT_SLUGS.has(s)
    );
    const detectedProds = inferRelevantProductsFromText(`${pk} ${(cand.secondaryKeywords || []).join(' ')}`, targetAge);
    const allowsUnder8m =
      /(^|\b)(6|7)(m|\s*bulan|\s*-)/i.test(targetAge) &&
      !/\b(8|9|10|11|12|balita|1\s*tahun)\b/i.test(targetAge);
    const relevantProducts = Array.from(new Set([...rawProds, ...detectedProds]))
      .filter((s) => !(allowsUnder8m && s.startsWith('kremesan-')))
      .slice(0, 3);

    const commercialPotential = inferCommercialPotential(
      searchIntent,
      category,
      relevantProducts,
      contentCluster
    );

    // Determine decision & cannibalization risk
    let contentDecision: ContentDecision = 'NEW';
    let cannibalizationRisk: CannibalizationRiskLevel = 'Rendah';
    let reasonForDecision = 'Kebutuhan pencarian unik, relevan dengan ekosistem MPASI SobatBunda, dan belum terjawab memadai di artikel existing.';
    let recommendedDestinationUrl: string | undefined;

    if (usedSet.has(lowerPk)) {
      contentDecision = 'HOLD';
      cannibalizationRisk = 'Tinggi';
      reasonForDecision = 'Keyword ini sudah pernah diproses sebelumnya di riwayat antrean autopublish.';
    } else if (!inDomain) {
      contentDecision = 'HOLD';
      cannibalizationRisk = 'Rendah';
      reasonForDecision =
        'Di luar positioning inti SobatBunda (terlalu umum/parenting umum tanpa kaitan kuat dengan MPASI, nutrisi, perilaku makan, atau solusi makan anak).';
    } else if (searchIntent === 'Transactional') {
      contentDecision = 'HOLD';
      cannibalizationRisk = 'Rendah';
      recommendedDestinationUrl = suggestTransactionalDestination(pk);
      reasonForDecision = `Search intent Transactional — arahkan langsung ke halaman komersial ${recommendedDestinationUrl}, bukan otomatis dijadikan artikel blog.`;
    } else if (searchIntent === 'Navigational') {
      contentDecision = 'HOLD';
      cannibalizationRisk = 'Rendah';
      recommendedDestinationUrl = '/';
      reasonForDecision = 'Search intent Navigational — bukan target artikel blog edukasi baru.';
    } else if (naturalnessIssues.length > 0 && naturalnessIssues.some((i) => i.includes('ringkasan topik buatan AI') || i.includes('frasa kaku'))) {
      contentDecision = 'HOLD';
      cannibalizationRisk = topExisting && topExisting.semanticScore >= 0.42 ? 'Sedang' : 'Rendah';
      reasonForDecision = `Keyword kurang natural (${naturalnessIssues[0]}) sehingga perlu ditulis ulang sebelum masuk antrean.`;
    } else if (directExistingMatch) {
      contentDecision = 'UPDATE';
      cannibalizationRisk = 'Tinggi';
      recommendedDestinationUrl = directExistingMatch.url;
      reasonForDecision = `Kecocokan langsung pada slug/judul/focusKeyword artikel existing "${directExistingMatch.title}" (${directExistingMatch.url}). Tidak boleh menjadi artikel NEW.`;
    } else if (topExisting && topExisting.semanticScore >= 0.56) {
      contentDecision = 'UPDATE';
      cannibalizationRisk = 'Tinggi';
      recommendedDestinationUrl = topExisting.url;
      reasonForDecision = `Tumpang tindih semantik tinggi (${Math.round(
        topExisting.semanticScore * 100
      )}%) dengan artikel existing "${topExisting.title}" (${topExisting.url}). Lebih tepat dioptimalkan/ditambahkan ke artikel tersebut.`;
    } else if (bestBatchMatch) {
      contentDecision = 'MERGE';
      cannibalizationRisk = 'Tinggi';
      reasonForDecision = `Memiliki search intent serupa (${Math.round(
        bestBatchMatch.score * 100
      )}%) dengan kandidat prioritas "${bestBatchMatch.entry.primaryKeyword}". Gabungkan dalam satu artikel komprehensif.`;
    } else if (topExisting && topExisting.semanticScore >= 0.42) {
      cannibalizationRisk = 'Sedang';
      reasonForDecision = `Masih berbagi cluster dengan "${topExisting.title}" (${Math.round(
        topExisting.semanticScore * 100
      )}%), namun menyasar sudut kebutuhan spesifik yang berbeda. Wajib sertakan internal link silang.`;
      acceptedNewEntries.push({
        primaryKeyword: pk,
        cluster: contentCluster,
        intent: searchIntent,
        title: cand.recommendedArticleTitle || buildRecommendedTitle(pk, searchIntent, category),
      });
    } else {
      cannibalizationRisk = 'Rendah';
      acceptedNewEntries.push({
        primaryKeyword: pk,
        cluster: contentCluster,
        intent: searchIntent,
        title: cand.recommendedArticleTitle || buildRecommendedTitle(pk, searchIntent, category),
      });
    }

    // Strict zero-fabrication data validation status
    const hasVerifiedVolume =
      typeof cand.monthlySearchVolume === 'number' && Number.isFinite(cand.monthlySearchVolume);
    const hasVerifiedKd =
      typeof cand.keywordDifficulty === 'number' && Number.isFinite(cand.keywordDifficulty);
    const dataValidationStatus: DataValidationStatus =
      cand.hasVerifiedExternalMetric && (hasVerifiedVolume || hasVerifiedKd)
        ? 'Tervalidasi'
        : 'Belum Tervalidasi';

    const priority: PriorityTier =
      contentDecision === 'NEW'
        ? item.preScore >= 86 || commercialPotential === 'Tinggi'
          ? 'P1'
          : item.preScore >= 74
          ? 'P2'
          : 'P3'
        : contentDecision === 'UPDATE'
        ? 'P2'
        : 'P3';

    const recommendedArticleTitle =
      cand.recommendedArticleTitle || buildRecommendedTitle(pk, searchIntent, category);

    const recommendedInternalLinks = buildRecommendedInternalLinks({
      intent: searchIntent,
      category,
      relevantProducts,
      relatedExisting: existingMatches.slice(0, 3),
      primaryKeyword: pk,
    });

    recommendations.push({
      primaryKeyword: pk,
      secondaryKeywords: inferSecondaryKeywords(pk, cand.secondaryKeywords),
      recommendedArticleTitle,
      category,
      contentCluster,
      searchIntent,
      contentGap:
        cand.contentGap ||
        inferContentGapText({
          decision: contentDecision,
          cluster: contentCluster,
          primaryMatch: topExisting,
          intent: searchIntent,
        }),
      targetAudience: cand.targetAudience || inferTargetAudience(pk, targetAge),
      commercialPotential,
      priority,
      monthlySearchVolume: hasVerifiedVolume ? cand.monthlySearchVolume! : null,
      keywordDifficulty: hasVerifiedKd ? cand.keywordDifficulty! : null,
      advertiserCompetition: cand.advertiserCompetition ?? null,
      dataSource: cand.dataSource || (dataValidationStatus === 'Tervalidasi' ? 'external_api' : 'Editorial Audit (Tanpa Metrik Pencarian Terverifikasi)'),
      dataValidationStatus,
      cannibalizationRisk,
      relatedExistingArticles: existingMatches.slice(0, 3),
      recommendedInternalLinks,
      relevantProducts,
      contentDecision,
      reasonForDecision,
      requiresHumanReview,
      humanReviewReasons,
      ...(recommendedDestinationUrl ? { recommendedDestinationUrl } : {}),
      naturalnessIssues,
      strategicScore: item.preScore,
      targetAge,
    });
  }

  // Sort final output: NEW first (P1->P2->P3, score desc), then UPDATE, MERGE, HOLD
  const decisionOrder: Record<ContentDecision, number> = {
    NEW: 0,
    UPDATE: 1,
    MERGE: 2,
    HOLD: 3,
  };
  const priorityOrder: Record<PriorityTier, number> = { P1: 0, P2: 1, P3: 2 };
  recommendations.sort((a, b) => {
    if (decisionOrder[a.contentDecision] !== decisionOrder[b.contentDecision]) {
      return decisionOrder[a.contentDecision] - decisionOrder[b.contentDecision];
    }
    if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    }
    return b.strategicScore - a.strategicScore;
  });

  // Summary metrics
  const decisions: Record<ContentDecision, number> = { NEW: 0, UPDATE: 0, MERGE: 0, HOLD: 0 };
  const byPriority: Record<PriorityTier, number> = { P1: 0, P2: 0, P3: 0 };
  const byIntent: Record<CanonicalSearchIntent, number> = {
    Informational: 0,
    'Commercial Investigation': 0,
    Transactional: 0,
    Navigational: 0,
    'Mixed Intent': 0,
  };
  const byCategoryNew: Record<ArticleCategory, number> = {
    Parenting: 0,
    'Produk SobatBunda': 0,
    'Resep MPASI': 0,
    'Tips Bunda': 0,
    'Nutrisi Bayi': 0,
  };
  const overlapClusterMap = new Map<string, number>();

  for (const r of recommendations) {
    decisions[r.contentDecision]++;
    byPriority[r.priority]++;
    byIntent[r.searchIntent]++;
    if (r.contentDecision === 'NEW') {
      byCategoryNew[r.category]++;
    }
    if (r.contentDecision === 'UPDATE' || r.contentDecision === 'MERGE') {
      overlapClusterMap.set(r.contentCluster, (overlapClusterMap.get(r.contentCluster) || 0) + 1);
    }
  }

  return {
    inventoryAudit,
    recommendations,
    summary: {
      totalCandidates: recommendations.length,
      decisions,
      byPriority,
      byIntent,
      byCategoryNew,
      humanReviewRequiredCount: recommendations.filter((r) => r.requiresHumanReview).length,
      validatedDataCount: recommendations.filter((r) => r.dataValidationStatus === 'Tervalidasi').length,
      unvalidatedDataCount: recommendations.filter((r) => r.dataValidationStatus === 'Belum Tervalidasi').length,
      topOverlapClusters: [...overlapClusterMap.entries()]
        .map(([cluster, count]) => ({ cluster, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
    },
  };
}
