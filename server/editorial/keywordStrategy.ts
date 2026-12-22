import { Type } from '@google/genai';
import { PRODUCTS_CATALOG_META } from '../../src/data/productsCatalogMeta.ts';
import type { ArticleCategory } from '../../src/lib/articlesData.ts';
import {
  classifyGeminiError,
  createServerGeminiClient,
  EDITORIAL_MODEL_CANDIDATES,
  redactSecrets,
} from './articleGenerator.ts';
import {
  acquireKeywordReplenishLock,
  appendDiscoveredKeywords,
  getDiscoveredKeywords,
  getKeywordReplenishMeta,
  releaseKeywordReplenishLock,
  saveKeywordReplenishMeta,
  type ExistingArticleSummary,
  type KeywordReplenishMeta,
  type PersistedDiscoveredKeyword,
} from './persistenceStore.ts';

import {
  auditKeywordCandidates,
  classifyContentCluster,
  classifySearchIntent,
  detectHumanReviewRequirements,
  detectUnnaturalKeywordPhrasing,
  isWithinSobatBundaPositioning,
  TARGET_30_ARTICLE_DISTRIBUTION,
  type CanonicalSearchIntent,
  type CannibalizationRiskLevel,
  type ContentDecision,
  type DataValidationStatus,
} from './seoAuditor.ts';

export const KEYWORD_REPLENISH_THRESHOLD = 15;
export const KEYWORD_REPLENISH_BATCH_SIZE = 15;
export const KEYWORD_REPLENISH_COOLDOWN_MS = 6 * 60 * 60 * 1000;

export interface KeywordBrief {
  focusKeyword: string;
  secondaryKeywords: string[];
  category: ArticleCategory;
  searchIntent: 'informational' | 'how-to' | 'recipe' | 'commercial-investigation';
  canonicalSearchIntent?: CanonicalSearchIntent;
  contentCluster?: string;
  contentDecision?: ContentDecision;
  cannibalizationRisk?: CannibalizationRiskLevel;
  targetAge: string;
  suggestedProducts: string[];
  priority: number;
  researchSource:
    | 'google_ads_keyword_planner'
    | 'google_trends_indonesia'
    | 'curated_research_queue'
    | 'gemini_keyword_discovery';
  avgMonthlySearches: number | null;
  /** Organic SEO keyword difficulty — always null unless returned by a verified SEO tool API. */
  keywordDifficulty?: number | null;
  /** Google Ads advertiser competition (NOT organic SEO difficulty). */
  competition: string | null;
  dataValidationStatus?: DataValidationStatus;
  requiresHumanReview?: boolean;
  recommendedInternalLinks?: string[];
  trendMatchedQuery: string | null;
}

export interface KeywordReplenishmentTestHooks {
  generateContentFn?: (params: {
    model: string;
    contents: string;
    config: Record<string, any>;
  }) => Promise<{ text?: string }>;
  skipTrendsFetch?: boolean;
  bypassCooldown?: boolean;
  nowMs?: number;
}

type QueuedKeywordItem = Omit<
  KeywordBrief,
  'researchSource' | 'avgMonthlySearches' | 'competition' | 'trendMatchedQuery'
> & {
  researchSource?: KeywordBrief['researchSource'];
  trendMatchedQuery?: string | null;
};

export const CURATED_KEYWORD_QUEUE: Array<
  Omit<KeywordBrief, 'researchSource' | 'avgMonthlySearches' | 'competition' | 'trendMatchedQuery'>
> = [
  {
    focusKeyword: 'menu mpasi 6 bulan pertama penambah berat badan',
    secondaryKeywords: ['mpasi 6 bulan awal', 'protein hewani mpasi pertama', 'kalori tambahan mpasi', 'bb booster bayi'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '6M+',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 100,
  },
  {
    focusKeyword: 'tanda bayi siap mpasi menurut idai',
    secondaryKeywords: ['kesiapan fisik mpasi 6 bulan', 'refleks ekstrusi lidah bayi', 'cara mulai mpasi'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6M+',
    suggestedProducts: ['abon-ayam'],
    priority: 98,
  },
  {
    focusKeyword: 'cara menaikkan tekstur mpasi 8 bulan agar bayi tidak tersedak',
    secondaryKeywords: ['tekstur mpasi 8 bulan', 'mpasi lumat ke cincang', 'belajar mengunyah bayi', 'gagging vs tersedak'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '8M+',
    suggestedProducts: ['kremesan-ayam-kampung', 'kremesan-ikan-kembung'],
    priority: 96,
  },
  {
    focusKeyword: 'makanan tinggi zat besi untuk mencegah anemia bayi',
    secondaryKeywords: ['zat besi heme mpasi', 'menu hati ayam mpasi', 'kebutuhan fe bayi 6-12 bulan'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6-12M',
    suggestedProducts: ['kremesan-hati-ayam', 'kremesan-daging-sapi'],
    priority: 95,
  },
  {
    focusKeyword: 'jadwal makan mpasi bayi 6 sampai 12 bulan sesuai feeding rules',
    secondaryKeywords: ['feeding rules idai', 'jam makan bayi mpasi', 'jeda menyusui dan mpasi'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-12M',
    suggestedProducts: ['abon-ayam', 'kremesan-daging-sapi'],
    priority: 94,
  },
  {
    focusKeyword: 'manfaat otak sapi untuk kecerdasan dan berat badan bayi',
    secondaryKeywords: ['mpasi otak sapi', 'lemak baik otak bayi', 'menu bb booster mpasi 8 bulan'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '8M+',
    suggestedProducts: ['kremesan-otak-sapi'],
    priority: 93,
  },
  {
    focusKeyword: 'cara mengatasi bayi gtm saat tumbuh gigi secara lembut',
    secondaryKeywords: ['anak gtm tumbuh gigi', 'menu lembut bayi sariawan dan tumbuh gigi', 'tips agar bayi mau makan'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-18M',
    suggestedProducts: ['abon-ikan-lele', 'kremesan-ikan-gabus'],
    priority: 92,
  },
  {
    focusKeyword: 'resep tim daging sapi lembut penambah berat badan bayi 9 bulan',
    secondaryKeywords: ['resep mpasi daging sapi 9 bulan', 'cara mengolah daging sapi empuk bayi', 'protein hewani sapi'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '9M+',
    suggestedProducts: ['kremesan-daging-sapi'],
    priority: 91,
  },
  {
    focusKeyword: 'kandungan gizi ikan gabus untuk pemulihan dan imunitas anak',
    secondaryKeywords: ['albumin ikan gabus bayi', 'manfaat ikan gabus mpasi', 'imunitas balita'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '8M+',
    suggestedProducts: ['kremesan-ikan-gabus'],
    priority: 90,
  },
  {
    focusKeyword: 'bahaya garam gula dan msg sintetis berlebih pada makanan bayi',
    secondaryKeywords: ['batas natrium bayi idai', 'mpasi tanpa msg sintetis', 'fungsi ginjal bayi'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'kremesan-ayam-kampung'],
    priority: 89,
  },
  {
    focusKeyword: 'panduan memilih abon bayi mpasi yang aman sejak usia 6 bulan',
    secondaryKeywords: ['ciri abon bayi berkualitas', 'abon tanpa pengawet', 'taburan mpasi 6 bulan'],
    category: 'Produk SobatBunda',
    searchIntent: 'commercial-investigation',
    targetAge: '6M+',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 88,
  },
  {
    focusKeyword: 'perbedaan ikan lele dan ikan kembung sebagai sumber protein mpasi',
    secondaryKeywords: ['nutrisi ikan lele mpasi', 'omega 3 ikan lokal', 'variasi ikan untuk bayi'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6-12M',
    suggestedProducts: ['abon-ikan-lele', 'kremesan-ikan-lele', 'kremesan-ikan-kembung'],
    priority: 87,
  },
  {
    focusKeyword: 'resep finger food kentang dan ikan tenggiri untuk bayi 9 bulan',
    secondaryKeywords: ['finger food mpasi 9 bulan', 'latihan makan mandiri bayi', 'resep mpasi ikan tenggiri'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '9M+',
    suggestedProducts: ['kremesan-ikan-tenggiri'],
    priority: 86,
  },
  {
    focusKeyword: 'tips menyiapkan bekal mpasi praktis saat mudik dan traveling',
    secondaryKeywords: ['bekal mpasi perjalanan jauh', 'lauk kering mpasi tahan lama', 'traveling bersama bayi'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'kremesan-ayam-kampung', 'kremesan-ikan-kembung'],
    priority: 85,
  },
  {
    focusKeyword: 'cara mengenalkan ikan laut dan mengenali tanda alergi makanan pada bayi',
    secondaryKeywords: ['alergi makanan mpasi', 'aturan tunggu pengenalan alergen', 'ikan teri dan tenggiri bayi'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6-12M',
    suggestedProducts: ['kremesan-ikan-tenggiri', 'kremesan-teri-nasi'],
    priority: 84,
  },
  {
    focusKeyword: 'mengatasi picky eater balita 1 tahun',
    secondaryKeywords: ['picky eater balita 1 tahun', 'variasi rasa lauk anak', 'parenting meja makan'],
    category: 'Parenting',
    searchIntent: 'informational',
    targetAge: '12M+',
    suggestedProducts: ['kremesan-bebek', 'kremesan-daging-sapi', 'abon-ayam'],
    priority: 83,
  },
  {
    focusKeyword: 'manfaat kalsium teri nasi untuk bayi',
    secondaryKeywords: ['manfaat teri nasi mpasi', 'mpasi tinggi kalsium alami', 'pertumbuhan gigi bayi'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '8M+',
    suggestedProducts: ['kremesan-teri-nasi'],
    priority: 82,
  },
  {
    focusKeyword: 'resep sup krim jagung kaldu ayam',
    secondaryKeywords: ['resep mpasi ayam kampung', 'menu mpasi saat anak kurang nafsu makan', 'sup hangat bayi'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '8M+',
    suggestedProducts: ['kremesan-ayam-kampung', 'abon-ayam'],
    priority: 81,
  },
  {
    focusKeyword: 'manfaat lemak tambahan untuk mpasi bayi',
    secondaryKeywords: ['lemak tambahan mpasi', 'santan minyak kelapa mentega bayi', 'kalori padat mpasi'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 80,
  },
  {
    focusKeyword: 'rotasi protein hewani menu mpasi bayi',
    secondaryKeywords: ['rotasi protein hewani mpasi', 'ide variasi menu mpasi seminggu', 'kombinasi kremesan dan abon'],
    category: 'Produk SobatBunda',
    searchIntent: 'how-to',
    targetAge: '8-24M',
    suggestedProducts: ['kremesan-ikan-kembung', 'kremesan-hati-ayam', 'abon-ayam'],
    priority: 79,
  },
  {
    focusKeyword: 'manfaat zinc daging bebek untuk bayi',
    secondaryKeywords: ['manfaat daging bebek mpasi', 'zinc untuk nafsu makan anak', 'nutrisi daging merah'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '8-24M',
    suggestedProducts: ['kremesan-bebek', 'kremesan-daging-sapi'],
    priority: 78,
  },
  {
    focusKeyword: 'cara mengatasi sembelit awal mpasi bayi',
    secondaryKeywords: ['bayi sembelit awal mpasi', 'kebutuhan air putih bayi mpasi', 'serat seimbang mpasi'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-12M',
    suggestedProducts: ['abon-ikan-lele'],
    priority: 77,
  },
  {
    focusKeyword: 'rutinitas makan tenang bersama keluarga',
    secondaryKeywords: ['parenting tanpa membandingkan anak', 'kesehatan mental ibu menyusui dan mpasi', 'suasana makan positif'],
    category: 'Parenting',
    searchIntent: 'informational',
    targetAge: '6-36M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 76,
  },
  {
    focusKeyword: 'resep omurice mini abon ikan lele',
    secondaryKeywords: ['resep menu keluarga 1 tahun', 'nasi telur abon ikan lele', 'bekal balita praktis'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '12M+',
    suggestedProducts: ['abon-ikan-lele', 'kremesan-ikan-lele'],
    priority: 75,
  },
  {
    focusKeyword: 'cara simpan stok kremesan abon bayi',
    secondaryKeywords: ['cara simpan lauk kering bayi', 'mencegah makanan bayi tengik', 'wadah kedap udara mpasi'],
    category: 'Produk SobatBunda',
    searchIntent: 'how-to',
    targetAge: '8-24M',
    suggestedProducts: ['kremesan-ikan-kembung', 'abon-ayam'],
    priority: 74,
  },
  // --- Expanded Practical Editorial Queue (+32 unique non-cannibalizing topics) ---
  {
    focusKeyword: 'resep puree kentang telur puyuh lembut untuk bayi 6 bulan',
    secondaryKeywords: ['telur puyuh mpasi 6 bulan', 'karbohidrat kentang mpasi', 'menu lembut pagi bayi'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '6M+',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 97,
  },
  {
    focusKeyword: 'cara membuat kaldu tulang ayam kampung bening stok freezer mpasi',
    secondaryKeywords: ['kaldu ceker mpasi', 'freezer cube kaldu bayi', 'penyedap alami mpasi'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'kremesan-ayam-kampung'],
    priority: 95,
  },
  {
    focusKeyword: 'takaran porsi gizi mpasi 7 bulan',
    secondaryKeywords: ['takaran gizi mpasi 7 bulan', 'komposisi empat kuadran mpasi', 'panduan who porsi bayi'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6-12M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 93,
  },
  {
    focusKeyword: 'resep bubur jagung manis tahu bayi',
    secondaryKeywords: ['jagung manis mpasi saring', 'paduan nabati hewani bayi', 'sarapan gurih 7 bulan'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '6-12M',
    suggestedProducts: ['abon-ayam'],
    priority: 91,
  },
  {
    focusKeyword: 'cara mengukus brokoli wortel untuk mpasi',
    secondaryKeywords: ['sayur kukus mpasi bayi', 'teknik blanching sayuran bayi', 'menu sayur awal mpasi'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-12M',
    suggestedProducts: ['abon-ikan-lele', 'abon-ayam'],
    priority: 89,
  },
  {
    focusKeyword: 'menu sarapan cepat mpasi abon bayi',
    secondaryKeywords: ['nasi beku mpasi aman', 'sarapan pagi ibu bekerja', 'lauk tabur praktis bayi'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 88,
  },
  {
    focusKeyword: 'perkedel tahu panggang mpasi 9 bulan',
    secondaryKeywords: ['camilan gurih tinggi protein bayi', 'olahan tahu kukus panggang mpasi', 'snack sore 9 bulan'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '9M+',
    suggestedProducts: ['kremesan-ayam-kampung', 'kremesan-teri-nasi'],
    priority: 87,
  },
  {
    focusKeyword: 'lama simpan mpasi matang di kulkas',
    secondaryKeywords: ['aturan suhu simpan mpasi', 'durasi simpan bubur kulkas', 'memanaskan ulang mpasi aman'],
    category: 'Tips Bunda',
    searchIntent: 'informational',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 86,
  },
  {
    focusKeyword: 'karbohidrat lokal pengganti nasi mpasi bayi',
    secondaryKeywords: ['pengganti beras mpasi', 'energi ubi ungu bayi', 'menu karbohidrat bervariasi'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ikan-lele', 'abon-ayam'],
    priority: 85,
  },
  {
    focusKeyword: 'resep mie kuah bayam telur balita',
    secondaryKeywords: ['mpasi mi telur kuah kaldu', 'latihan seruput anak 10 bulan', 'menu makan siang balita'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '9M+',
    suggestedProducts: ['kremesan-ayam-kampung', 'kremesan-daging-sapi'],
    priority: 84,
  },
  {
    focusKeyword: 'meal prep protein mpasi di freezer',
    secondaryKeywords: ['kemasan portioning daging bayi', 'mencairkan daging beku di chiller', 'food prep ibu sibuk'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 83,
  },
  {
    focusKeyword: 'manfaat kolin kuning telur untuk bayi',
    secondaryKeywords: ['kolin telur mpasi', 'nutrisi kuning telur matang', 'sarapan otak bayi'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 82,
  },
  {
    focusKeyword: 'resep tim daging kambing muda bayi',
    secondaryKeywords: ['olahan daging kambing bayi', 'rempah aman tanpa pedas mpasi', 'protein merah variatif'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '8M+',
    suggestedProducts: ['kremesan-daging-sapi'],
    priority: 81,
  },
  {
    focusKeyword: 'tips memilih wadah makan silikon bayi',
    secondaryKeywords: ['perlengkapan makan mpasi aman', 'mangkuk food grade bpa free', 'latihan pegang sendok bayi'],
    category: 'Tips Bunda',
    searchIntent: 'informational',
    targetAge: '6-18M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 80,
  },
  {
    focusKeyword: 'camilan tinggi kalori alpukat pisang bayi',
    secondaryKeywords: ['snack tinggi kalori bayi', 'alpukat santan mpasi', 'buah lemak sehat sore'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '6-12M',
    suggestedProducts: ['abon-ayam'],
    priority: 79,
  },
  {
    focusKeyword: 'vitamin c buah pendamping protein mpasi',
    secondaryKeywords: ['kombinasi vitamin c mpasi', 'buah pendamping makan siang', 'penyerapan mineral harian'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 78,
  },
  {
    focusKeyword: 'resep salmon kentang kukus mpasi bayi',
    secondaryKeywords: ['olahan salmon kukus bayi', 'menu makan malam 9 bulan', 'omega 3 ikan salmon'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '9M+',
    suggestedProducts: ['kremesan-ikan-kembung', 'kremesan-ikan-tenggiri'],
    priority: 77,
  },
  {
    focusKeyword: 'jadwal rotasi lauk hewani mpasi seminggu',
    secondaryKeywords: ['daftar belanja mpasi seminggu', 'jadwal lauk harian bayi', 'rotasi ayam ikan daging telur'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 76,
  },
  {
    focusKeyword: 'kebutuhan air putih bayi mulai mpasi',
    secondaryKeywords: ['takaran minum air bayi 6 bulan', 'gelas sedotan bayi mpasi', 'hidrasi sehat harian'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6-12M',
    suggestedProducts: ['abon-ikan-lele'],
    priority: 75,
  },
  {
    focusKeyword: 'resep bubur sumsum kuah soto ayam',
    secondaryKeywords: ['soto bening tanpa garam berlebih', 'bumbu aromatik mpasi serai salam', 'bubur gurih tradisional'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '8M+',
    suggestedProducts: ['kremesan-ayam-kampung'],
    priority: 74,
  },
  {
    focusKeyword: 'cara melatih bayi pegang finger food',
    secondaryKeywords: ['potongan aman finger food 8 bulan', 'stik wortel labu kukus lunak', 'latihan jimpit pincer grasp'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '8-12M',
    suggestedProducts: ['kremesan-ikan-tenggiri', 'kremesan-teri-nasi'],
    priority: 73,
  },
  {
    focusKeyword: 'cara mengolah ikan bandeng kakap mpasi',
    secondaryKeywords: ['ikan bandeng tanpa duri bayi', 'pilihan ikan daging putih mpasi', 'memeriksa duri halus ikan'],
    category: 'Nutrisi Bayi',
    searchIntent: 'how-to',
    targetAge: '8M+',
    suggestedProducts: ['kremesan-ikan-kembung', 'kremesan-ikan-gabus'],
    priority: 72,
  },
  {
    focusKeyword: 'resep nasi kepal nori teri balita',
    secondaryKeywords: ['onigiri mini balita 1 tahun', 'bekal jalan jalan praktis', 'nasi kepal gurih anak'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '12M+',
    suggestedProducts: ['kremesan-teri-nasi', 'abon-ayam'],
    priority: 71,
  },
  {
    focusKeyword: 'bumbu aromatik alami aman untuk mpasi',
    secondaryKeywords: ['bumbu dapur alami bayi', 'mpasi harum tanpa penyedap', 'bawang merah putih tumis mpasi'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 70,
  },
  {
    focusKeyword: 'transisi menu keluarga balita 12 bulan',
    secondaryKeywords: ['naik tekstur 12 bulan nasi biasa', 'porsi makan balita 1 tahun', 'menu meja makan keluarga'],
    category: 'Parenting',
    searchIntent: 'informational',
    targetAge: '12M+',
    suggestedProducts: ['kremesan-daging-sapi', 'kremesan-bebek', 'abon-ayam'],
    priority: 69,
  },
  {
    focusKeyword: 'resep makaroni panggang keju balita',
    secondaryKeywords: ['olahan pasta lembut balita', 'menu variasi bosan nasi', 'panggang lembut keju bayi'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '12M+',
    suggestedProducts: ['kremesan-daging-sapi', 'abon-ayam'],
    priority: 68,
  },
  {
    focusKeyword: 'higienitas talenan alat masak dapur mpasi',
    secondaryKeywords: ['higienitas dapur mpasi', 'pisahkan talenan daging dan buah', 'keamanan pangan rumah tangga'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-36M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 67,
  },
  {
    focusKeyword: 'kombinasi tempe kacang hijau untuk mpasi',
    secondaryKeywords: ['tempe kukus lembut bayi', 'kombinasi protein nabati hewani', 'menu bubur kacang hijau bayi'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '7M+',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 66,
  },
  {
    focusKeyword: 'resep sop kimlo udang cincang bayi',
    secondaryKeywords: ['olahan udang cincang mpasi', 'kuah hangat bening bayi', 'menu makan malam 10 bulan'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '10M+',
    suggestedProducts: ['kremesan-ikan-tenggiri', 'kremesan-teri-nasi'],
    priority: 65,
  },
  {
    focusKeyword: 'ajak balita menyiapkan makan di dapur',
    secondaryKeywords: ['aktivitas sensorik dapur anak', 'membangun selera makan balita', 'parenting positif waktu makan'],
    category: 'Parenting',
    searchIntent: 'informational',
    targetAge: '12-36M',
    suggestedProducts: ['kremesan-ayam-kampung', 'abon-ayam'],
    priority: 64,
  },
  {
    focusKeyword: 'memilih minyak kelapa murni untuk mpasi',
    secondaryKeywords: ['minyak kelapa vs minyak zaitun mpasi', 'lemak masak untuk menumis bayi', 'titik asap minyak sehat'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 63,
  },
  {
    focusKeyword: 'menu bekal sekolah paud praktis anak',
    secondaryKeywords: ['bekal praktis sekolah paud', 'lauk tabur cepat pagi hari', 'variasi bekal nasi hangat'],
    category: 'Produk SobatBunda',
    searchIntent: 'commercial-investigation',
    targetAge: '12-36M',
    suggestedProducts: ['abon-ayam', 'kremesan-ikan-kembung', 'kremesan-teri-nasi'],
    priority: 62,
  },
];

// --- Additional 50 Natural Long-Tail Keyword Bank (MPASI/feeding/nutrition/product anchored, zero generic parenting drift) ---
export const ADDITIONAL_PROBLEM_SOLVING_QUEUE: Array<
  Omit<KeywordBrief, 'researchSource' | 'avgMonthlySearches' | 'competition' | 'trendMatchedQuery'>
> = [
  // Cluster A — Perilaku Makan Anak & Feeding Difficulties (Parenting)
  {
    focusKeyword: 'cara mengatasi bayi melempar makanan saat makan',
    secondaryKeywords: ['kenapa bayi suka lempar makanan', 'respon tenang saat anak buang makanan', 'tahap eksplorasi makan'],
    category: 'Parenting',
    searchIntent: 'how-to',
    targetAge: '8-24M',
    suggestedProducts: ['kremesan-ayam-kampung', 'abon-ayam'],
    priority: 88,
  },
  {
    focusKeyword: 'cara agar balita mau duduk tenang saat makan',
    secondaryKeywords: ['balita makan sambil main', 'aturan duduk waktu makan', 'fokus makan anak tanpa keliling'],
    category: 'Parenting',
    searchIntent: 'how-to',
    targetAge: '12-36M',
    suggestedProducts: ['abon-ayam', 'kremesan-ikan-kembung'],
    priority: 87,
  },
  {
    focusKeyword: 'cara agar anak mau makan tanpa hp',
    secondaryKeywords: ['anak hanya mau makan sambil nonton youtube', 'berhenti makan sambil main gadget', 'tips makan tanpa layar'],
    category: 'Parenting',
    searchIntent: 'how-to',
    targetAge: '12-36M',
    suggestedProducts: ['abon-ayam', 'kremesan-daging-sapi'],
    priority: 88,
  },
  {
    focusKeyword: 'penyebab anak mengemut makanan lama di mulut',
    secondaryKeywords: ['cara mengatasi anak emut makanan', 'durasi makan ideal balita', 'latihan mengunyah makanan'],
    category: 'Parenting',
    searchIntent: 'informational',
    targetAge: '12-36M',
    suggestedProducts: ['kremesan-ayam-kampung', 'abon-ikan-lele'],
    priority: 87,
  },
  {
    focusKeyword: 'cara mengatasi bayi menolak duduk di high chair',
    secondaryKeywords: ['bayi nangis di kursi makan', 'posisi duduk ergonomis mpasi', 'adaptasi high chair'],
    category: 'Parenting',
    searchIntent: 'how-to',
    targetAge: '8-24M',
    suggestedProducts: ['abon-ayam', 'kremesan-teri-nasi'],
    priority: 86,
  },
  {
    focusKeyword: 'cara mengatasi bayi menolak makanan bertekstur kasar',
    secondaryKeywords: ['anak belum siap naik tekstur', 'tahapan adaptasi tekstur mpasi', 'latihan mengunyah perlahan'],
    category: 'Parenting',
    searchIntent: 'how-to',
    targetAge: '8-18M',
    suggestedProducts: ['abon-ayam', 'kremesan-ikan-gabus'],
    priority: 86,
  },
  {
    focusKeyword: 'cara menghadapi anak tantrum saat jam makan',
    secondaryKeywords: ['anak menangis di meja makan', 'validasi emosi saat makan', 'suasana makan tenang'],
    category: 'Parenting',
    searchIntent: 'how-to',
    targetAge: '12-36M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 85,
  },
  {
    focusKeyword: 'solusi balita hanya mau minum susu menolak makan',
    secondaryKeywords: ['cara mengatur jarak minum susu dan makan', 'balita lebih suka susu dari nasi', 'transisi makan padat'],
    category: 'Parenting',
    searchIntent: 'informational',
    targetAge: '12-24M',
    suggestedProducts: ['kremesan-daging-sapi', 'abon-ayam'],
    priority: 87,
  },
  {
    focusKeyword: 'kenapa balita makan cuma sedikit setiap hari',
    secondaryKeywords: ['porsi makan kecil normal atau tidak', 'memahami nafsu makan anak naik turun', 'kebiasaan makan balita'],
    category: 'Parenting',
    searchIntent: 'informational',
    targetAge: '12-36M',
    suggestedProducts: ['kremesan-hati-ayam', 'abon-ayam'],
    priority: 85,
  },
  {
    focusKeyword: 'cara melatih anak makan sendiri tanpa berantakan berlebihan',
    secondaryKeywords: ['belajar makan mandiri bayi 10 bulan', 'peralatan makan untuk latihan mandiri', 'self feeding balita'],
    category: 'Parenting',
    searchIntent: 'how-to',
    targetAge: '10-24M',
    suggestedProducts: ['abon-ayam', 'kremesan-ayam-kampung'],
    priority: 85,
  },

  // Cluster B — Koordinasi Keluarga & MPASI untuk Ibu Bekerja (Parenting & Tips Bunda)
  {
    focusKeyword: 'checklist jadwal mpasi harian untuk pengasuh di rumah',
    secondaryKeywords: ['cara komunikasi aturan makan ke pengasuh', 'panduan tertulis mpasi untuk art', 'mpasi ibu bekerja'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 87,
  },
  {
    focusKeyword: 'cara menyamakan aturan makan mpasi dengan mertua',
    secondaryKeywords: ['beda pola makan anak dengan mertua', 'komunikasi sopan soal garam gula mpasi', 'keluarga kompak'],
    category: 'Parenting',
    searchIntent: 'how-to',
    targetAge: '6-36M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 84,
  },
  {
    focusKeyword: 'peran ayah saat jam makan bersama bayi dan balita',
    secondaryKeywords: ['keterlibatan ayah dalam jadwal makan anak', 'makan malam kompak keluarga', 'kebiasaan makan positif'],
    category: 'Parenting',
    searchIntent: 'informational',
    targetAge: '6-36M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 81,
  },
  {
    focusKeyword: 'cara mencegah drama memaksa anak habis makan',
    secondaryKeywords: ['dampak memaksa anak menghabiskan porsi', 'hubungan positif dengan makanan', 'komunikasi ramah meja makan'],
    category: 'Parenting',
    searchIntent: 'informational',
    targetAge: '6-36M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 84,
  },
  {
    focusKeyword: 'menu makan malam mpasi praktis untuk ibu bekerja',
    secondaryKeywords: ['ide makan malam bayi cepat saji', 'lauk mpasi siap pakai sepulang kerja', 'jadwal makan malam balita'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '8-24M',
    suggestedProducts: ['kremesan-ikan-kembung', 'abon-ayam'],
    priority: 86,
  },
  {
    focusKeyword: 'cara mengatur aturan jajan manis untuk balita di rumah',
    secondaryKeywords: ['batas jajan harian anak', 'menjaga nafsu makan utama balita', 'jadwal camilan sehat'],
    category: 'Parenting',
    searchIntent: 'how-to',
    targetAge: '12-36M',
    suggestedProducts: ['kremesan-teri-nasi', 'kremesan-ayam-kampung'],
    priority: 83,
  },
  {
    focusKeyword: 'cara menyiapkan bekal mpasi untuk daycare agar tetap segar',
    secondaryKeywords: ['wadah bekal mpasi anti tumpah daycare', 'label porsi dan jadwal makan daycare', 'lauk tahan lama'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '8-24M',
    suggestedProducts: ['abon-ayam', 'kremesan-ayam-kampung'],
    priority: 87,
  },
  {
    focusKeyword: 'cara menyiapkan mpasi saat menginap di hotel tanpa dapur',
    secondaryKeywords: ['mpasi staycation hotel praktis', 'menu makan bayi tanpa kompor', 'perlengkapan makan hotel'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-36M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 86,
  },
  {
    focusKeyword: 'tips membawa makan bayi saat menghadiri kondangan',
    secondaryKeywords: ['bekal mpasi ke pesta pernikahan', 'menjaga jadwal makan anak di acara keluarga', 'pilihan lauk praktis'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '8-36M',
    suggestedProducts: ['kremesan-ayam-kampung', 'abon-ayam'],
    priority: 83,
  },
  {
    focusKeyword: 'tips membawa bekal mpasi naik pesawat agar praktis',
    secondaryKeywords: ['aturan bekal makanan bayi di kabin pesawat', 'kemasan lauk tabur anti bocor', 'makan saat transit'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-36M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 84,
  },

  // Cluster C — Edukasi Produk & Commercial Investigation (Produk SobatBunda)
  {
    focusKeyword: 'perbedaan abon bayi dengan abon biasa untuk dewasa',
    secondaryKeywords: ['kenapa abon biasa kurang cocok untuk bayi', 'komposisi abon bayi tanpa msg', 'tekstur abon mpasi'],
    category: 'Produk SobatBunda',
    searchIntent: 'commercial-investigation',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 90,
  },
  {
    focusKeyword: 'cara menyimpan abon bayi setelah kemasan dibuka',
    secondaryKeywords: ['lama simpan abon bayi di suhu ruang', 'gunakan sendok kering bersih', 'tanda abon masih layak'],
    category: 'Produk SobatBunda',
    searchIntent: 'how-to',
    targetAge: '6-36M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 89,
  },
  {
    focusKeyword: 'cara membaca label komposisi makanan bayi di kemasan',
    secondaryKeywords: ['memahami natrium tersembunyi kemasan', 'cek tanggal kedaluwarsa dan izin edar', 'tips belanja mpasi'],
    category: 'Produk SobatBunda',
    searchIntent: 'commercial-investigation',
    targetAge: '6-36M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 89,
  },
  {
    focusKeyword: 'perbandingan lauk tabur abon dan kremesan untuk mpasi',
    secondaryKeywords: ['kapan pilih abon vs kremesan bayi', 'perbedaan tekstur dan usia konsumsi', 'panduan pilih lauk tabur'],
    category: 'Produk SobatBunda',
    searchIntent: 'commercial-investigation',
    targetAge: '8-36M',
    suggestedProducts: ['abon-ayam', 'kremesan-ayam-kampung'],
    priority: 88,
  },
  {
    focusKeyword: 'cara memilih varian kremesan bayi sobatbunda sesuai kebutuhan',
    secondaryKeywords: ['daftar 10 varian kremesan bayi', 'pilih varian protein ikan atau daging', 'panduan memilih varian'],
    category: 'Produk SobatBunda',
    searchIntent: 'commercial-investigation',
    targetAge: '8-36M',
    suggestedProducts: ['kremesan-ikan-kembung', 'kremesan-hati-ayam', 'kremesan-teri-nasi'],
    priority: 90,
  },
  {
    focusKeyword: 'cara memilih paket bundling sobatbunda yang paling hemat',
    secondaryKeywords: ['rekomendasi paket bundling mpasi', 'kombinasi rotasi rasa abon dan kremesan', 'panduan belanja hemat'],
    category: 'Produk SobatBunda',
    searchIntent: 'commercial-investigation',
    targetAge: '8-36M',
    suggestedProducts: ['abon-ayam', 'kremesan-ikan-kembung', 'kremesan-daging-sapi'],
    priority: 89,
  },
  {
    focusKeyword: 'cara memilih ukuran kemasan lauk tabur mpasi sesuai frekuensi',
    secondaryKeywords: ['hitung kebutuhan stok bulanan bayi', 'kemasan praktis untuk traveling vs rumah', 'tips anti mubazir'],
    category: 'Produk SobatBunda',
    searchIntent: 'commercial-investigation',
    targetAge: '6-36M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 86,
  },
  {
    focusKeyword: 'panduan penggunaan kremesan bayi untuk taburan menu harian',
    secondaryKeywords: ['cara menyajikan kremesan di nasi tim atau bubur', 'kesiapan tekstur usia 8 bulan', 'rotasi lauk praktis'],
    category: 'Produk SobatBunda',
    searchIntent: 'how-to',
    targetAge: '8-36M',
    suggestedProducts: ['kremesan-ayam-kampung', 'kremesan-ikan-tenggiri'],
    priority: 87,
  },
  {
    focusKeyword: 'ciri abon bayi berkualitas untuk pendamping makan anak',
    secondaryKeywords: ['kriteria abon mpasi tanpa pengawet', 'aroma dan tekstur abon lembut', 'standar produksi higienis'],
    category: 'Produk SobatBunda',
    searchIntent: 'commercial-investigation',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 86,
  },
  {
    focusKeyword: 'stok lauk tabur darurat mpasi untuk ibu sibuk di rumah',
    secondaryKeywords: ['persiapan lauk kering tahan lama aman', 'antisipasi hari sibuk tanpa masak lama', 'taburan praktis mpasi'],
    category: 'Produk SobatBunda',
    searchIntent: 'how-to',
    targetAge: '6-36M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 85,
  },

  // Cluster D — Nutrisi, Keamanan Pangan & Kebiasaan Makan (Nutrisi Bayi & Tips Bunda)
  {
    focusKeyword: 'cara mengelola budget belanja mpasi bulanan tetap hemat',
    secondaryKeywords: ['daftar belanja protein hewani terjangkau', 'tips cegah bahan mpasi terbuang', 'belanja mingguan efisien'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-36M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 85,
  },
  {
    focusKeyword: 'apakah bahan mpasi harus selalu organik atau lokal segar',
    secondaryKeywords: ['mitos mpasi wajib organik', 'keunggulan bahan pangan lokal bergizi', 'cara mencuci sayur buah bayi'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 84,
  },
  {
    focusKeyword: 'cara mengatasi bayi bosan makanan mpasi rasa tawar',
    secondaryKeywords: ['bumbu aromatik alami untuk mpasi', 'variasi aroma dan tekstur makanan bayi', 'kaldu alami tanpa msg'],
    category: 'Nutrisi Bayi',
    searchIntent: 'how-to',
    targetAge: '8-24M',
    suggestedProducts: ['kremesan-ayam-kampung', 'kremesan-ikan-kembung'],
    priority: 85,
  },
  {
    focusKeyword: 'cara mencegah makanan mpasi cepat basi di suhu ruang',
    secondaryKeywords: ['aturan dua jam makanan bayi di meja', 'pendinginan dan wadah kedap udara', 'tanda mpasi tidak layak'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-36M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 84,
  },
  {
    focusKeyword: 'cara menjaga kebersihan peralatan makan dan memasak mpasi',
    secondaryKeywords: ['mencuci talenan khusus daging dan sayur', 'mengeringkan wadah makan bayi', 'cegah kontaminasi silang'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 83,
  },
  {
    focusKeyword: 'cara melatih bayi minum air putih pakai gelas terbuka',
    secondaryKeywords: ['transisi botol ke cangkir mpasi', 'latihan otot mulut bayi minum', 'takaran air putih 6 bulan'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-18M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 82,
  },
  {
    focusKeyword: 'cara melatih bayi mengunyah makanan sesuai tahap perkembangan',
    secondaryKeywords: ['stimulasi oral motor saat makan', 'mencontohkan gerakan mengunyah', 'kesiapan naik tekstur'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '8-18M',
    suggestedProducts: ['kremesan-ayam-kampung', 'kremesan-ikan-tenggiri'],
    priority: 83,
  },
  {
    focusKeyword: 'kombinasi zat gizi dalam satu mangkuk mpasi harian bayi',
    secondaryKeywords: ['prinsip empat bintang vs menu lengkap idai', 'karbohidrat protein lemak sayur buah', 'gizi seimbang'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 84,
  },
  {
    focusKeyword: 'cara mengenalkan variasi protein hewani lokal sejak awal mpasi',
    secondaryKeywords: ['rotasi ikan ayam daging telur harian', 'mengapa variasi protein penting', 'tips hemat protein lokal'],
    category: 'Nutrisi Bayi',
    searchIntent: 'how-to',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 85,
  },
  {
    focusKeyword: 'dampak konsumsi makanan manis berlebih pada kebiasaan makan balita',
    secondaryKeywords: ['mengatur asupan gula tambahan balita', 'preferensi rasa manis sejak kecil', 'selingan gurih alami'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '12-36M',
    suggestedProducts: ['kremesan-ayam-kampung', 'abon-ayam'],
    priority: 82,
  },

  // Cluster E — Resep MPASI Praktis & Kebutuhan Harian (Resep MPASI)
  {
    focusKeyword: 'resep finger food kukus untuk bayi 8 bulan belajar menggenggam',
    secondaryKeywords: ['ide finger food lembut mudah hancur', 'ukuran potong aman bayi 8 bulan', 'latihan makan mandiri'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '8-12M',
    suggestedProducts: ['kremesan-ayam-kampung', 'kremesan-teri-nasi'],
    priority: 84,
  },
  {
    focusKeyword: 'resep bekal makan siang balita praktis tahan hingga sore',
    secondaryKeywords: ['ide bento balita daycare sederhana', 'menu bekal kering tidak mudah basi', 'lauk tabur gurih'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '12-36M',
    suggestedProducts: ['kremesan-daging-sapi', 'kremesan-ikan-tenggiri'],
    priority: 84,
  },
  {
    focusKeyword: 'resep bubur ayam kentang halus untuk awal mpasi 6 bulan',
    secondaryKeywords: ['menu mpasi tunggal ke lengkap 6 bulan', 'tekstur saring halus', 'kalori alami bubur ayam'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '6-8M',
    suggestedProducts: ['abon-ayam'],
    priority: 81,
  },
  {
    focusKeyword: 'resep sup krim jagung ikan tenggiri untuk balita 1 tahun',
    secondaryKeywords: ['menu makan malam hangat balita', 'variasi ikan laut tanpa bau amis', 'soup lembut gurih'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '12-24M',
    suggestedProducts: ['kremesan-ikan-tenggiri'],
    priority: 80,
  },
  {
    focusKeyword: 'resep omelet tahu sayuran lembut untuk sarapan balita cepat',
    secondaryKeywords: ['sarapan 10 menit anak 1 tahun', 'kombinasi protein hewani dan nabati', 'menu pagi bergizi'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '12-36M',
    suggestedProducts: ['kremesan-ayam-kampung', 'abon-ayam'],
    priority: 82,
  },
  {
    focusKeyword: 'resep nasi goreng butter bayi 1 tahun tanpa garam berlebih',
    secondaryKeywords: ['menu sarapan nasi anak 12 bulan', 'pakai bumbu aromatik bawang putih', 'topping abon gurih'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '12-24M',
    suggestedProducts: ['abon-ayam', 'kremesan-daging-sapi'],
    priority: 82,
  },
  {
    focusKeyword: 'resep macaroni schotel kukus lembut untuk balita 12 bulan',
    secondaryKeywords: ['karbohidrat pengganti nasi balita', 'menu variasi anti bosan anak', 'taburan protein gurih'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '12-36M',
    suggestedProducts: ['kremesan-ayam-kampung', 'kremesan-daging-sapi'],
    priority: 81,
  },
  {
    focusKeyword: 'resep perkedel tempe ikan lele kukus untuk bayi 9 bulan',
    secondaryKeywords: ['finger food padat protein lokal', 'olahan ikan lele tanpa duri', 'snack gurih mpasi'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '9-18M',
    suggestedProducts: ['abon-ikan-lele', 'kremesan-ikan-lele'],
    priority: 81,
  },
  {
    focusKeyword: 'resep bola ubi keju tabur abon untuk camilan balita',
    secondaryKeywords: ['camilan sore padat energi anak', 'finger food manis gurih alami', 'ide snack balita'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '12-36M',
    suggestedProducts: ['abon-ayam'],
    priority: 80,
  },
  {
    focusKeyword: 'resep bubur labu kuning santan gurih untuk bayi 7 bulan',
    secondaryKeywords: ['lemak tambahan alami santan mpasi', 'tekstur lumat halus 7 bulan', 'sarapan bayi lembut'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '7-9M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 80,
  },
];

// --- Validated NEW Keywords from 2026-12-21 Simulation (26 unique, non-sensitive, active pool) ---
// Excluded: 2 duplicates already covered in the existing 107 pool, 1 overlapping with existing morning-prep article (UPDATE), and 2 sensitive topics held in HUMAN_REVIEW_KEYWORD_QUEUE.
export const VALIDATED_SIMULATION_NEW_QUEUE: Array<
  Omit<KeywordBrief, 'researchSource' | 'avgMonthlySearches' | 'competition' | 'trendMatchedQuery'>
> = [
  {
    focusKeyword: 'perbandingan kremesan hati ayam dan daging sapi untuk mpasi',
    secondaryKeywords: ['kremesan hati ayam vs daging sapi', 'perbandingan rasa kremesan bayi', 'pilih varian kremesan sobatbunda'],
    category: 'Produk SobatBunda',
    searchIntent: 'commercial-investigation',
    targetAge: '8-36M',
    suggestedProducts: ['kremesan-hati-ayam', 'kremesan-daging-sapi'],
    priority: 87,
  },
  {
    focusKeyword: 'perbandingan kremesan ikan kembung dan ikan tenggiri untuk mpasi',
    secondaryKeywords: ['kremesan ikan kembung vs tenggiri', 'pilih lauk tabur ikan untuk bayi', 'perbandingan tekstur kremesan ikan'],
    category: 'Produk SobatBunda',
    searchIntent: 'commercial-investigation',
    targetAge: '8-36M',
    suggestedProducts: ['kremesan-ikan-kembung', 'kremesan-ikan-tenggiri'],
    priority: 86,
  },
  {
    focusKeyword: 'perbedaan abon ayam kampung dan abon ikan lele untuk bayi',
    secondaryKeywords: ['abon ayam vs abon lele bayi', 'pilih varian abon bayi 6 bulan', 'perbedaan rasa abon bayi'],
    category: 'Produk SobatBunda',
    searchIntent: 'commercial-investigation',
    targetAge: '6-24M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 86,
  },
  {
    focusKeyword: 'rekomendasi paket hemat untuk mencoba varian sobatbunda pertama kali',
    secondaryKeywords: ['paket bundling sobatbunda pemula', 'paket coba abon dan kremesan bayi', 'cara pilih paket hemat mpasi'],
    category: 'Produk SobatBunda',
    searchIntent: 'commercial-investigation',
    targetAge: '8-36M',
    suggestedProducts: ['abon-ayam', 'kremesan-ayam-kampung'],
    priority: 86,
  },
  {
    focusKeyword: 'rekomendasi kombinasi rotasi varian kremesan bayi selama sebulan',
    secondaryKeywords: ['jadwal rotasi lauk tabur mpasi', 'variasi rasa kremesan bayi 8 bulan', 'tips bayi tidak bosan menu mpasi'],
    category: 'Produk SobatBunda',
    searchIntent: 'commercial-investigation',
    targetAge: '8-36M',
    suggestedProducts: ['kremesan-ayam-kampung', 'kremesan-teri-nasi', 'kremesan-ikan-kembung'],
    priority: 85,
  },
  {
    focusKeyword: 'rekomendasi lauk tabur protein hewani untuk bayi baru mulai tekstur kasar',
    secondaryKeywords: ['lauk tabur bayi 8 bulan', 'taburan protein hewani mpasi kasar', 'topping mpasi tekstur naik'],
    category: 'Produk SobatBunda',
    searchIntent: 'commercial-investigation',
    targetAge: '8-18M',
    suggestedProducts: ['kremesan-ayam-kampung', 'kremesan-ikan-gabus'],
    priority: 85,
  },
  {
    focusKeyword: 'cara mengatasi bayi menolak sendok saat awal makan',
    secondaryKeywords: ['bayi tutup mulut lihat sendok', 'pilih sendok mpasi yang nyaman', 'tips adaptasi makan awal 6 bulan'],
    category: 'Parenting',
    searchIntent: 'how-to',
    targetAge: '6-12M',
    suggestedProducts: [],
    priority: 85,
  },
  {
    focusKeyword: 'cara mengatasi balita makan sambil jalan keliling rumah',
    secondaryKeywords: ['kebiasaan makan sambil lari', 'cara biasakan duduk di meja makan', 'aturan makan balita di rumah'],
    category: 'Parenting',
    searchIntent: 'how-to',
    targetAge: '12-36M',
    suggestedProducts: [],
    priority: 84,
  },
  {
    focusKeyword: 'penyebab bayi muntah saat mencoba makanan bertekstur',
    secondaryKeywords: ['bedakan gagging dan muntah mpasi', 'adaptasi tekstur kasar bayi 8 bulan', 'cara bantu bayi belajar mengunyah'],
    category: 'Parenting',
    searchIntent: 'informational',
    targetAge: '8-18M',
    suggestedProducts: [],
    priority: 83,
  },
  {
    focusKeyword: 'cara mengenalkan makanan baru untuk balita pemilih makanan',
    secondaryKeywords: ['strategi porsi kecil kenalkan menu baru', 'cara hadapi anak takut makanan baru', 'rotasi rasa mpasi balita'],
    category: 'Parenting',
    searchIntent: 'how-to',
    targetAge: '12-36M',
    suggestedProducts: [],
    priority: 83,
  },
  {
    focusKeyword: 'berapa lama durasi makan ideal untuk bayi dan balita',
    secondaryKeywords: ['aturan 30 menit jam makan anak', 'dampak makan terlalu lama pada bayi', 'jadwal makan konsisten mpasi'],
    category: 'Parenting',
    searchIntent: 'informational',
    targetAge: '6-36M',
    suggestedProducts: [],
    priority: 82,
  },
  {
    focusKeyword: 'kebiasaan makan balita yang perlu dibangun sebelum usia dua tahun',
    secondaryKeywords: ['fondasi pola makan sehat anak', 'rutinitas makan bersama keluarga', 'kebiasaan meja makan balita'],
    category: 'Parenting',
    searchIntent: 'informational',
    targetAge: '12-24M',
    suggestedProducts: [],
    priority: 82,
  },
  {
    focusKeyword: 'panduan porsi taburan abon dan kremesan sesuai kebutuhan harian',
    secondaryKeywords: ['takaran lauk tabur per porsi makan', 'cara pakai abon bayi setiap hari', 'porsi aman pendamping mpasi'],
    category: 'Produk SobatBunda',
    searchIntent: 'informational',
    targetAge: '6-36M',
    suggestedProducts: ['abon-ayam', 'abon-ikan-lele'],
    priority: 84,
  },
  {
    focusKeyword: 'cara membedakan produk kremesan bayi asli tanpa pewarna buatan',
    secondaryKeywords: ['cek warna alami kremesan bayi', 'cara baca label produk mpasi kemasan', 'ciri lauk tabur aman untuk bayi'],
    category: 'Produk SobatBunda',
    searchIntent: 'informational',
    targetAge: '8-36M',
    suggestedProducts: ['kremesan-ayam-kampung', 'kremesan-ikan-kembung', 'kremesan-teri-nasi'],
    priority: 83,
  },
  {
    focusKeyword: 'cara memilih ikan rendah merkuri yang aman untuk mpasi bayi',
    secondaryKeywords: ['daftar ikan lokal rendah merkuri', 'tips beli ikan segar untuk bayi', 'variasi ikan laut aman mpasi'],
    category: 'Nutrisi Bayi',
    searchIntent: 'commercial-investigation',
    targetAge: '6-24M',
    suggestedProducts: [],
    priority: 84,
  },
  {
    focusKeyword: 'cara memilih wadah penyimpanan makanan bayi bebas bpa',
    secondaryKeywords: ['wadah mpasi kaca vs silikon', 'kriteria kotak makan bayi aman', 'tips simpan porsi mpasi higienis'],
    category: 'Tips Bunda',
    searchIntent: 'commercial-investigation',
    targetAge: '6-24M',
    suggestedProducts: [],
    priority: 80,
  },
  {
    focusKeyword: 'resep nasi tim ikan bandeng tanpa duri untuk bayi 10 bulan',
    secondaryKeywords: ['cara membersihkan duri ikan bandeng', 'nasi tim ikan lembut bayi', 'variasi protein ikan lokal mpasi'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '10-18M',
    suggestedProducts: [],
    priority: 81,
  },
  {
    focusKeyword: 'cara mengatur stok bahan mpasi untuk satu minggu ibu bekerja',
    secondaryKeywords: ['manajemen stok kulkas mpasi mingguan', 'pembagian porsi bahan mentah bayi', 'tips hemat waktu memasak mpasi'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-24M',
    suggestedProducts: [],
    priority: 82,
  },
  {
    focusKeyword: 'ide lauk mpasi siap santap untuk hari kerja sibuk',
    secondaryKeywords: ['lauk praktis pendamping nasi tim', 'stok lauk aman ibu bekerja', 'solusi makan tepat waktu bayi'],
    category: 'Tips Bunda',
    searchIntent: 'informational',
    targetAge: '8-36M',
    suggestedProducts: [],
    priority: 82,
  },
  {
    focusKeyword: 'panduan menitipkan makan siang mpasi ke nenek di rumah',
    secondaryKeywords: ['komunikasi jadwal makan ke keluarga', 'catatan porsi dan tekstur untuk nenek', 'menyamakan aturan makan di rumah'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-36M',
    suggestedProducts: [],
    priority: 81,
  },
  {
    focusKeyword: 'cara menjaga makanan bekal mpasi tetap hangat tanpa termos rusak',
    secondaryKeywords: ['tips pakai food jar dengan benar', 'preheat wadah bekal bayi', 'batas aman suhu hangat mpasi'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-24M',
    suggestedProducts: [],
    priority: 81,
  },
  {
    focusKeyword: 'peran lemak tambahan alami dalam penyerapan vitamin larut lemak bayi',
    secondaryKeywords: ['fungsi minyak sehat pada mpasi', 'sumber lemak alami untuk bayi', 'cara menambahkan lemak di akhir masak'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6-24M',
    suggestedProducts: [],
    priority: 81,
  },
  {
    focusKeyword: 'resep bubur sumsum gurih santan untuk menu sarapan bayi',
    secondaryKeywords: ['sarapan lembut tepung beras bayi', 'bubur gurih tanpa gula berlebih', 'menu pagi mpasi 6 bulan'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '6-12M',
    suggestedProducts: [],
    priority: 79,
  },
  {
    focusKeyword: 'tips membawa makan balita saat naik kereta jarak jauh',
    secondaryKeywords: ['ide bekal perjalanan kereta anak', 'cara simpan makanan kering balita', 'perlengkapan makan saat di kereta'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '12-36M',
    suggestedProducts: [],
    priority: 80,
  },
  {
    focusKeyword: 'cara menyusun daftar belanja mingguan mpasi anti mubazir',
    secondaryKeywords: ['rencana belanja bahan segar bayi', 'tips simpan sayur agar tahan lama', 'kelola porsi bahan mpasi mingguan'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-36M',
    suggestedProducts: [],
    priority: 80,
  },
  {
    focusKeyword: 'cara mencuci buah dan sayur segar agar aman untuk mpasi',
    secondaryKeywords: ['cara bilas sayur bayi air mengalir', 'kebersihan bahan segar sebelum masak', 'cegah kontaminasi di dapur mpasi'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-24M',
    suggestedProducts: [],
    priority: 79,
  },
];

// --- Sensitive NEW Keywords Held for Human Review (EXCLUDED from autopublish pool until reviewed) ---
export const HUMAN_REVIEW_KEYWORD_QUEUE: Array<
  Omit<KeywordBrief, 'researchSource' | 'avgMonthlySearches' | 'competition' | 'trendMatchedQuery'> & {
    reviewStatus: 'pending_human_review';
    humanReviewReasons: string[];
  }
> = [
  {
    focusKeyword: 'cara mengenalkan alergen makanan saat mpasi dengan aman',
    secondaryKeywords: ['pengenalan alergen bertahap bayi', 'tanda awal reaksi alergi makanan', 'panduan aman kenalkan telur ikan kacang'],
    category: 'Nutrisi Bayi',
    searchIntent: 'how-to',
    targetAge: '6-12M',
    suggestedProducts: [],
    priority: 84,
    requiresHumanReview: true,
    reviewStatus: 'pending_human_review',
    humanReviewReasons: ['Topik alergi/alergen makanan memerlukan human review medis sebelum terbit.'],
  },
  {
    focusKeyword: 'cara mengenali bahaya tersedak saat bayi belajar finger food',
    secondaryKeywords: ['bedakan gagging dan tersedak bayi', 'potongan aman finger food bayi', 'pengawasan makan mandiri bayi'],
    category: 'Tips Bunda',
    searchIntent: 'informational',
    targetAge: '8-18M',
    suggestedProducts: [],
    priority: 83,
    requiresHumanReview: true,
    reviewStatus: 'pending_human_review',
    humanReviewReasons: ['Topik risiko tersedak memerlukan human review keselamatan makan anak sebelum terbit.'],
  },
];

function normalizeTokens(text: string): Set<string> {
  const stopWords = new Set([
    'dan', 'yang', 'untuk', 'pada', 'dari', 'di', 'ke', 'dengan', 'atau', 'dalam',
    'agar', 'cara', 'tips', 'mengapa', 'kenapa', 'panduan', 'resep', 'bayi', 'anak',
    'si', 'kecil', 'bunda', 'mpasi', 'sobatbunda', 'usia', 'bulan', 'tanpa',
  ]);
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !stopWords.has(w))
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function isKeywordCannibalizing(
  focusKeyword: string,
  existingArticles: ExistingArticleSummary[],
  usedKeywords: string[]
): { overlaps: boolean; reason?: string } {
  const normalizedKw = focusKeyword.trim().toLowerCase();
  if (usedKeywords.some((u) => u.trim().toLowerCase() === normalizedKw)) {
    return { overlaps: true, reason: `Keyword "${focusKeyword}" sudah pernah diproses.` };
  }

  const kwTokens = normalizeTokens(normalizedKw);
  for (const art of existingArticles) {
    const existingFocus = (art.focusKeyword || '').trim().toLowerCase();
    if (existingFocus && existingFocus === normalizedKw) {
      return {
        overlaps: true,
        reason: `Focus keyword identik dengan artikel "${art.title}"`,
      };
    }

    const titleLower = art.title.toLowerCase();
    const slugLower = art.slug.toLowerCase().replace(/-/g, ' ');
    if (titleLower.includes(normalizedKw) || slugLower.includes(normalizedKw)) {
      return {
        overlaps: true,
        reason: `Keyword sudah tercakup langsung pada "${art.title}"`,
      };
    }

    const titleTokens = normalizeTokens(`${art.title} ${art.focusKeyword || ''} ${art.tags.join(' ')}`);
    const sim = jaccardSimilarity(kwTokens, titleTokens);
    if (sim >= 0.55) {
      return {
        overlaps: true,
        reason: `Kemiripan topik tinggi (${Math.round(sim * 100)}%) dengan "${art.title}"`,
      };
    }
  }

  return { overlaps: false };
}

interface GoogleAdsIdeaMetric {
  text: string;
  avgMonthlySearches: number | null;
  competition: string | null;
}

/**
 * Fetches real Google Keyword Planner search volumes via Google Ads API if credentials are configured.
 * Never fabricates numbers when unavailable.
 */
async function fetchGoogleAdsKeywordPlannerIdeas(
  seedKeywords: string[]
): Promise<Map<string, GoogleAdsIdeaMetric>> {
  const results = new Map<string, GoogleAdsIdeaMetric>();
  const devToken = (process.env.GOOGLE_ADS_DEVELOPER_TOKEN || '').trim();
  const customerId = (process.env.GOOGLE_ADS_CUSTOMER_ID || '').replace(/-/g, '').trim();
  const clientId = (process.env.GOOGLE_ADS_CLIENT_ID || '').trim();
  const clientSecret = (process.env.GOOGLE_ADS_CLIENT_SECRET || '').trim();
  const refreshToken = (process.env.GOOGLE_ADS_REFRESH_TOKEN || '').trim();
  const loginCustomerId = (process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID || '').replace(/-/g, '').trim();

  if (!devToken || !customerId || !clientId || !clientSecret || !refreshToken) {
    return results;
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });

    if (!tokenRes.ok) {
      console.warn('[KeywordStrategy] Google OAuth token request failed:', tokenRes.status);
      return results;
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) return results;

    const adsRes = await fetch(
      `https://googleads.googleapis.com/v18/customers/${customerId}:generateKeywordIdeas`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          'developer-token': devToken,
          ...(loginCustomerId ? { 'login-customer-id': loginCustomerId } : {}),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          language: 'languageConstants/1025', // Indonesian
          geoTargetConstants: ['geoTargetConstants/2360'], // Indonesia
          keywordPlanNetwork: 'GOOGLE_SEARCH',
          keywordSeed: {
            keywords: seedKeywords.slice(0, 10),
          },
        }),
      }
    );

    if (!adsRes.ok) {
      console.warn('[KeywordStrategy] Google Ads Keyword Planner failed:', adsRes.status);
      return results;
    }

    const adsData = (await adsRes.json()) as {
      results?: Array<{
        text?: string;
        keywordIdeaMetrics?: {
          avgMonthlySearches?: string | number;
          competition?: string;
        };
      }>;
    };

    for (const row of adsData.results || []) {
      const text = (row.text || '').trim().toLowerCase();
      if (!text) continue;
      const rawVol = row.keywordIdeaMetrics?.avgMonthlySearches;
      const avgMonthlySearches =
        rawVol !== undefined && rawVol !== null && !Number.isNaN(Number(rawVol))
          ? Number(rawVol)
          : null;
      results.set(text, {
        text,
        avgMonthlySearches,
        competition: row.keywordIdeaMetrics?.competition || null,
      });
    }
  } catch (err) {
    console.warn('[KeywordStrategy] Google Ads API unavailable:', err);
  }

  return results;
}

/**
 * Fetches live Indonesia trending topics from Google Trends RSS (geo=ID)
 * and filters strictly for relevant parenting/MPASI/nutrition terms.
 */
async function fetchGoogleTrendsIndonesiaTerms(): Promise<string[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const res = await fetch('https://trends.google.com/trending/rss?geo=ID', {
      signal: controller.signal,
      headers: { 'User-Agent': 'SobatBundaEditorialBot/1.0' },
    }).finally(() => clearTimeout(timer));

    if (!res.ok) return [];
    const xml = await res.text();
    const titles = [...xml.matchAll(/<title>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/title>/gi)]
      .map((m) => m[1].trim())
      .filter((t) => t && !t.toLowerCase().includes('daily search trends'));

    const domainTerms = [
      'mpasi', 'bayi', 'stunting', 'anak', 'balita', 'nutrisi', 'gizi', 'ikan',
      'ayam', 'sapi', 'asi', 'menyusui', 'tumbuh', 'gigi', 'parenting', 'resep',
    ];
    return titles.filter((t) =>
      domainTerms.some((kw) => t.toLowerCase().includes(kw))
    );
  } catch {
    return [];
  }
}

const CLINICAL_REVIEW_TOPIC_PATTERN =
  /\b(alergi|anafilaksis|probiotik|multivitamin|suplemen|herbal|temulawak|madu|stunting|anemia|speech\s+delay|terlambat\s+bicara|gagal\s+tumbuh|autisme|adhd|kurang\s+gizi|gizi\s+buruk)\b/i;

export function isLowClinicalRiskTopic(candidate: {
  focusKeyword: string;
  secondaryKeywords?: string[];
}): boolean {
  const combined = `${candidate.focusKeyword} ${(candidate.secondaryKeywords || []).join(' ')}`;
  return !CLINICAL_REVIEW_TOPIC_PATTERN.test(combined);
}

export interface KeywordSelectionOptions {
  preferLowRisk?: boolean;
  excludeKeywords?: string[];
  skipReplenish?: boolean;
  replenishThreshold?: number;
  replenishBudgetMs?: number;
  replenishHooks?: KeywordReplenishmentTestHooks;
}

const VALID_ARTICLE_CATEGORIES: readonly ArticleCategory[] = [
  'Resep MPASI',
  'Nutrisi Bayi',
  'Tips Bunda',
  'Produk SobatBunda',
  'Parenting',
];

const VALID_SEARCH_INTENTS: ReadonlyArray<KeywordBrief['searchIntent']> = [
  'informational',
  'how-to',
  'recipe',
  'commercial-investigation',
];

const VALID_PRODUCT_SLUGS = new Set(PRODUCTS_CATALOG_META.map((p) => p.slug));
const DISALLOWED_DISCOVERY_KEYWORD_PATTERN =
  /\b(mama|madu|obat|ramuan|herbal|suplemen|jamu|terapi\s+medis|kanker|diabetes)\b/i;

function allowsUnder8Months(targetAge: string): boolean {
  const matches = (targetAge || '').match(/\d+/g);
  if (!matches || matches.length === 0) return true;
  const minMonth = Math.min(...matches.map((n) => Number(n)));
  return Number.isNaN(minMonth) || minMonth < 8;
}

function sanitizeSuggestedProducts(rawProducts: unknown, targetAge: string): string[] {
  const under8 = allowsUnder8Months(targetAge);
  const inputList = Array.isArray(rawProducts)
    ? rawProducts.filter((item): item is string => typeof item === 'string')
    : [];

  const cleaned: string[] = [];
  for (const rawSlug of inputList) {
    const slug = rawSlug.trim().toLowerCase();
    if (!VALID_PRODUCT_SLUGS.has(slug)) continue;
    if (under8 && slug.startsWith('kremesan-')) continue;
    if (!cleaned.includes(slug)) cleaned.push(slug);
    if (cleaned.length >= 3) break;
  }

  if (cleaned.length > 0) return cleaned;
  return under8 ? ['abon-ayam', 'abon-ikan-lele'] : ['kremesan-ayam-kampung', 'abon-ayam'];
}

function normalizeCategory(raw: unknown): ArticleCategory {
  const text = typeof raw === 'string' ? raw.trim() : '';
  const exact = VALID_ARTICLE_CATEGORIES.find((c) => c.toLowerCase() === text.toLowerCase());
  return exact || 'Tips Bunda';
}

function normalizeSearchIntent(raw: unknown): KeywordBrief['searchIntent'] {
  const text = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  const matched = VALID_SEARCH_INTENTS.find((s) => s === text);
  return matched || 'informational';
}

function normalizeTargetAge(raw: unknown): string {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!text) return '6-12M';
  const cleaned = text.replace(/\s+/g, '').slice(0, 16);
  return /\d/.test(cleaned) ? cleaned : '6-12M';
}

function stripJsonCodeFences(rawText: string): string {
  const trimmed = rawText.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

function mapDiscoveredToQueued(discovered: PersistedDiscoveredKeyword[]): QueuedKeywordItem[] {
  return (discovered || []).map((item) => ({
    focusKeyword: (item.focusKeyword || '').trim().toLowerCase(),
    secondaryKeywords: Array.isArray(item.secondaryKeywords) ? item.secondaryKeywords : [],
    category: normalizeCategory(item.category),
    searchIntent: normalizeSearchIntent(item.searchIntent),
    targetAge: normalizeTargetAge(item.targetAge),
    suggestedProducts: sanitizeSuggestedProducts(item.suggestedProducts, item.targetAge || '6-12M'),
    priority: typeof item.priority === 'number' && Number.isFinite(item.priority) ? item.priority : 78,
    researchSource: item.researchSource || 'gemini_keyword_discovery',
    trendMatchedQuery: item.trendMatchedQuery ?? null,
  }));
}

export function getCombinedKeywordQueue(
  discoveredKeywords: PersistedDiscoveredKeyword[] = []
): QueuedKeywordItem[] {
  const combined: QueuedKeywordItem[] = [];
  const seen = new Set<string>();

  for (const item of CURATED_KEYWORD_QUEUE) {
    const key = item.focusKeyword.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    combined.push({ ...item, focusKeyword: key, researchSource: 'curated_research_queue' });
  }

  for (const item of ADDITIONAL_PROBLEM_SOLVING_QUEUE) {
    const key = item.focusKeyword.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    combined.push({ ...item, focusKeyword: key, researchSource: 'curated_research_queue' });
  }

  for (const item of VALIDATED_SIMULATION_NEW_QUEUE) {
    const key = item.focusKeyword.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    combined.push({ ...item, focusKeyword: key, researchSource: 'curated_research_queue' });
  }

  for (const item of mapDiscoveredToQueued(discoveredKeywords)) {
    if (!item.focusKeyword || seen.has(item.focusKeyword)) continue;
    seen.add(item.focusKeyword);
    combined.push(item);
  }

  return combined;
}

export interface KeywordReplenishResult {
  triggered: boolean;
  reason:
    | 'supply_sufficient'
    | 'cooldown_active'
    | 'replenish_locked'
    | 'budget_reserved'
    | 'gemini_unavailable'
    | 'replenished'
    | 'no_valid_candidates'
    | 'generation_failed';
  availableBefore: number;
  availableAfter: number;
  added: PersistedDiscoveredKeyword[];
  modelUsed?: string;
  error?: string;
}

export async function ensureKeywordSupplyReplenished(params: {
  existingArticles: ExistingArticleSummary[];
  usedKeywords: string[];
  threshold?: number;
  targetAddCount?: number;
  budgetMs?: number;
  force?: boolean;
  _testHooks?: KeywordReplenishmentTestHooks;
}): Promise<KeywordReplenishResult> {
  const repStartedAt = Date.now();
  const threshold = params.threshold ?? KEYWORD_REPLENISH_THRESHOLD;
  const targetAddCount = Math.max(5, Math.min(20, params.targetAddCount ?? KEYWORD_REPLENISH_BATCH_SIZE));
  const nowMs = params._testHooks?.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const existingDiscovered = await getDiscoveredKeywords().catch(() => []);
  const combinedPool = getCombinedKeywordQueue(existingDiscovered);
  const availableBefore = combinedPool.filter(
    (item) => !isKeywordCannibalizing(item.focusKeyword, params.existingArticles, params.usedKeywords).overlaps
  ).length;

  if (!params.force && availableBefore > threshold) {
    return {
      triggered: false,
      reason: 'supply_sufficient',
      availableBefore,
      availableAfter: availableBefore,
      added: [],
    };
  }

  if (params.budgetMs !== undefined && params.budgetMs < 8_000) {
    return {
      triggered: false,
      reason: 'budget_reserved',
      availableBefore,
      availableAfter: availableBefore,
      added: [],
    };
  }

  const totalRepBudgetMs = Math.min(18_000, Math.max(8_000, params.budgetMs ?? 18_000));

  const lock = await acquireKeywordReplenishLock(90);
  if (!lock.locked) {
    return {
      triggered: false,
      reason: 'replenish_locked',
      availableBefore,
      availableAfter: availableBefore,
      added: [],
    };
  }

  try {
    // Re-read after acquiring lock in case a preceding worker just finished replenishing
    const freshDiscovered = await getDiscoveredKeywords().catch(() => existingDiscovered);
    const freshPool = getCombinedKeywordQueue(freshDiscovered);
    const freshAvailable = freshPool.filter(
      (item) => !isKeywordCannibalizing(item.focusKeyword, params.existingArticles, params.usedKeywords).overlaps
    ).length;

    if (!params.force && freshAvailable > threshold) {
      return {
        triggered: false,
        reason: 'supply_sufficient',
        availableBefore: freshAvailable,
        availableAfter: freshAvailable,
        added: [],
      };
    }

    const prevMeta: KeywordReplenishMeta = await getKeywordReplenishMeta().catch(
      (): KeywordReplenishMeta => ({})
    );
    if (!params.force && !params._testHooks?.bypassCooldown && prevMeta.lastAttemptAtIso) {
      const lastAttemptMs = Date.parse(prevMeta.lastAttemptAtIso);
      if (!Number.isNaN(lastAttemptMs) && nowMs - lastAttemptMs < KEYWORD_REPLENISH_COOLDOWN_MS) {
        return {
          triggered: false,
          reason: 'cooldown_active',
          availableBefore: freshAvailable,
          availableAfter: freshAvailable,
          added: [],
        };
      }
    }

    const hasApiKey = Boolean((process.env.GEMINI_API_KEY || '').trim());
    if (!params._testHooks?.generateContentFn && !hasApiKey) {
      await saveKeywordReplenishMeta({
        ...prevMeta,
        lastAttemptAtIso: nowIso,
        lastAddedCount: 0,
        lastError: 'GEMINI_API_KEY belum dikonfigurasi untuk riset keyword otomatis.',
      }).catch(() => undefined);
      return {
        triggered: false,
        reason: 'gemini_unavailable',
        availableBefore: freshAvailable,
        availableAfter: freshAvailable,
        added: [],
        error: 'GEMINI_API_KEY belum dikonfigurasi.',
      };
    }

    // Record attempt timestamp immediately before invoking external APIs to enforce cooldown cleanly
    await saveKeywordReplenishMeta({
      ...prevMeta,
      lastAttemptAtIso: nowIso,
    }).catch(() => undefined);

    const trendTerms = params._testHooks?.skipTrendsFetch
      ? []
      : await fetchGoogleTrendsIndonesiaTerms().catch(() => []);

    const existingTitlesSample = params.existingArticles
      .slice(0, 60)
      .map((a) => `- ${a.title}${a.focusKeyword ? ` [${a.focusKeyword}]` : ''}`)
      .join('\n');

    const queuedKeywordsSample = freshPool
      .map((k) => k.focusKeyword)
      .slice(0, 80)
      .join('; ');

  const productReference = PRODUCTS_CATALOG_META.map(
    (p) => `- ${p.slug} (${p.ageRange}): ${p.name}`
  ).join('\n');

  const systemInstruction = `Kamu adalah Senior SEO Strategist & Penulis Konten MPASI untuk SobatBunda (sobatbunda.vercel.app), brand lauk tabur MPASI keluarga Indonesia (2 varian Abon Bayi 6M+: abon-ayam, abon-ikan-lele; 10 varian Kremesan Bayi 8M+: varian kremesan-*; 6 pilihan paket bundling; Product Matchmaker; Nutrition Calculator; halaman /bandingkan).

TUGAS:
Temukan ${targetAddCount} topik artikel blog & focus keyword Bahasa Indonesia BARU yang natural, spesifik, dan menyerupai cara orang tua Indonesia melakukan pencarian di Google.

ATURAN WAJIB:
1. Tulis focusKeyword secara NATURAL seperti query pencarian Google (3–9 kata, huruf kecil semua). DILARANG menulis ringkasan topik kaku ala AI (misalnya hindari "lepas ketergantungan gadget makan"; gunakan "cara agar anak mau makan tanpa hp").
2. Positioning ketat: fokus pada ekosistem MPASI, nutrisi, perilaku makan anak, resep, dan solusi praktis pemberian makan. DILARANG melenceng ke parenting umum tanpa kaitan makan/nutrisi (misal tidur bayi, toilet training, stres ibu umum).
3. Sapaan hanya "Bunda" jika relevan; DILARANG memakai kata "Mama", "madu" (untuk bayi <1 tahun), "obat", "ramuan", "herbal", "suplemen", atau klaim medis menjamin kesembuhan/pencegahan stunting/kenaikan BB instan.
4. Acuan distribusi per 30 artikel baru (fleksibel mengikuti content gap aktual): Parenting & perilaku makan 8, Produk SobatBunda 7, Resep MPASI 6, Tips Bunda 5, Nutrisi Bayi 4.
5. Hindari topik klinis sensitif berisiko tinggi (alergi berat, stunting, anemia berat, autisme, gagal tumbuh, gizi buruk, gangguan makan medis) untuk antrean autopublish tanpa human review.
6. ATURAN PRODUK SESUAI USIA (KRITIS):
   - Jika targetAge mengizinkan usia < 8 bulan (misal "6M+", "6-12M", "7M+", "6-24M"), HANYA boleh menyarankan slug "abon-ayam" atau "abon-ikan-lele". DILARANG KERAS menyarankan "kremesan-*" untuk usia < 8 bulan.
   - Jika targetAge mulai 8 bulan ke atas (misal "8M+", "8-12M", "9-12M", "12M+"), boleh menyarankan varian "kremesan-*" maupun "abon-*".
7. JANGAN menduplikasi atau membuat variasi sinonim/usia dari artikel yang sudah terbit maupun antrean keyword yang ada.`;

  const userPrompt = `Hasilkan ${targetAddCount} ide topik MPASI baru yang unik dan praktis dalam format JSON.

Konteks tren Google Trends Indonesia saat ini (opsional): ${
    trendTerms.length > 0 ? trendTerms.join(', ') : 'fokus pada topik evergreen MPASI & protein hewani harian'
  }

Daftar produk SobatBunda yang tersedia (gunakan slug persis):
${productReference}

Contoh artikel yang SUDAH TERBIT (JANGAN diulang atau mirip):
${existingTitlesSample || '-'}

Keyword yang SUDAH ADA di antrean (JANGAN diulang):
${queuedKeywordsSample}`;

  const responseSchema = {
    type: Type.OBJECT,
    required: ['topics'],
    properties: {
      topics: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          required: [
            'focusKeyword',
            'secondaryKeywords',
            'category',
            'searchIntent',
            'targetAge',
            'suggestedProducts',
            'priority',
          ],
          properties: {
            focusKeyword: { type: Type.STRING },
            secondaryKeywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            category: { type: Type.STRING },
            searchIntent: { type: Type.STRING },
            targetAge: { type: Type.STRING },
            suggestedProducts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            priority: { type: Type.NUMBER },
          },
        },
      },
    },
  };

  let ai: ReturnType<typeof createServerGeminiClient> | undefined;
  if (!params._testHooks?.generateContentFn) {
    ai = createServerGeminiClient();
  }

  let parsedTopics: any[] = [];
  let succeededModel: string | undefined;
  let lastErrorMsg = '';

  for (const spec of EDITORIAL_MODEL_CANDIDATES) {
    const remBudget = totalRepBudgetMs - (Date.now() - repStartedAt);
    if (remBudget <= 2_000) {
      lastErrorMsg = `Batas waktu riset keyword (${Math.round(totalRepBudgetMs / 1000)}s) tercapai.`;
      break;
    }
    const perModelCapMs = Math.min(10_000, Math.max(1_500, remBudget - 400));

    const config: Record<string, any> = {
      systemInstruction,
      ...(spec.thinkingLevel ? { thinkingConfig: { thinkingLevel: spec.thinkingLevel } } : {}),
      responseMimeType: 'application/json',
      responseSchema,
    };

    try {
      const callPromise = params._testHooks?.generateContentFn
        ? params._testHooks.generateContentFn({
            model: spec.model,
            contents: userPrompt,
            config,
          })
        : ai!.models.generateContent({
            model: spec.model,
            contents: userPrompt,
            config,
          });

      const response = await Promise.race([
        callPromise,
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Timeout riset keyword pada model ${spec.model}`)), perModelCapMs)
        ),
      ]);

      const rawText = stripJsonCodeFences((response?.text || '').trim());
      if (!rawText) {
        lastErrorMsg = `Model ${spec.model} mengembalikan respons kosong.`;
        continue;
      }

      const data = JSON.parse(rawText) as { topics?: unknown[] } | unknown[];
      const candidates = Array.isArray(data)
        ? data
        : Array.isArray(data?.topics)
        ? data.topics
        : [];
      if (candidates.length === 0) {
        lastErrorMsg = `Model ${spec.model} mengembalikan daftar topics kosong.`;
        continue;
      }

      parsedTopics = candidates;
      succeededModel = spec.model;
      break;
    } catch (err: any) {
      const classified = classifyGeminiError(err);
      lastErrorMsg = classified.shortReason;
      if (classified.category === 'auth') {
        break;
      }
    }
  }

  if (!succeededModel || parsedTopics.length === 0) {
    const safeErr = redactSecrets(lastErrorMsg || 'Seluruh model Gemini gagal menghasilkan topik baru.');
    await saveKeywordReplenishMeta({
      ...prevMeta,
      lastAttemptAtIso: nowIso,
      lastAddedCount: 0,
      lastError: safeErr,
    }).catch(() => undefined);

    return {
      triggered: true,
      reason: 'generation_failed',
      availableBefore: freshAvailable,
      availableAfter: freshAvailable,
      added: [],
      error: safeErr,
    };
  }

  const combinedUsedAndQueued = Array.from(
    new Set([
      ...params.usedKeywords.map((k) => k.trim().toLowerCase()).filter(Boolean),
      ...freshPool.map((k) => k.focusKeyword.trim().toLowerCase()).filter(Boolean),
    ])
  );

  const syntheticPoolArticles: ExistingArticleSummary[] = [
    ...params.existingArticles,
    ...freshPool.map((k, idx) => ({
      id: `queued-${idx}`,
      title: k.focusKeyword,
      slug: k.focusKeyword.replace(/[^a-z0-9]+/g, '-'),
      status: 'Published',
      publishedDate: '',
      focusKeyword: k.focusKeyword,
      tags: k.secondaryKeywords,
      plainExcerpt: '',
      source: 'local' as const,
    })),
  ];

  const accepted: PersistedDiscoveredKeyword[] = [];
  const acceptedTokenSets: Set<string>[] = [];

  for (const raw of parsedTopics) {
    if (!raw || typeof raw !== 'object') continue;
    const focusKeyword = String((raw as any).focusKeyword || '')
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const words = focusKeyword.split(/\s+/).filter(Boolean);
    if (words.length < 3 || words.length > 10 || focusKeyword.length < 12 || focusKeyword.length > 85) {
      continue;
    }

    if (DISALLOWED_DISCOVERY_KEYWORD_PATTERN.test(focusKeyword)) {
      continue;
    }

    if (!isWithinSobatBundaPositioning(focusKeyword)) {
      continue;
    }

    if (detectUnnaturalKeywordPhrasing(focusKeyword).some((i) => i.includes('ringkasan topik') || i.includes('frasa kaku'))) {
      continue;
    }

    const rawSecondaries: string[] = Array.isArray((raw as any).secondaryKeywords)
      ? ((raw as any).secondaryKeywords as unknown[])
          .filter((s: unknown): s is string => typeof s === 'string')
          .map((s) => s.trim().toLowerCase())
          .filter((s) => s.length >= 3 && !DISALLOWED_DISCOVERY_KEYWORD_PATTERN.test(s))
      : [];
    const secondaryKeywords: string[] =
      rawSecondaries.length > 0
        ? Array.from(new Set<string>(rawSecondaries)).slice(0, 5)
        : [focusKeyword, 'mpasi bergizi anak', 'menu sobatbunda'];

    if (!isLowClinicalRiskTopic({ focusKeyword, secondaryKeywords })) {
      continue;
    }

    if (
      combinedUsedAndQueued.includes(focusKeyword) ||
      accepted.some((a) => a.focusKeyword === focusKeyword)
    ) {
      continue;
    }

    const cannibalCheck = isKeywordCannibalizing(
      focusKeyword,
      syntheticPoolArticles,
      combinedUsedAndQueued
    );
    if (cannibalCheck.overlaps) {
      continue;
    }

    const semanticCheck = auditKeywordCandidates(
      [
        {
          primaryKeyword: focusKeyword,
          secondaryKeywords,
          category: normalizeCategory((raw as any).category),
          searchIntent: normalizeSearchIntent((raw as any).searchIntent),
          targetAge: normalizeTargetAge((raw as any).targetAge),
        },
      ],
      syntheticPoolArticles,
      { usedKeywords: combinedUsedAndQueued }
    );
    if (semanticCheck.recommendations[0]?.contentDecision !== 'NEW') {
      continue;
    }

    const kwTokens = normalizeTokens(focusKeyword);
    if (acceptedTokenSets.some((prevSet) => jaccardSimilarity(kwTokens, prevSet) >= 0.55)) {
      continue;
    }

    const targetAge = normalizeTargetAge((raw as any).targetAge);
    const suggestedProducts = sanitizeSuggestedProducts(
      (raw as any).suggestedProducts,
      targetAge
    );
    const rawPriority = Number((raw as any).priority);
    const priority =
      Number.isFinite(rawPriority) && rawPriority >= 60 && rawPriority <= 90
        ? Math.round(rawPriority)
        : Math.max(66, 84 - accepted.length);

    const trendMatched = trendTerms.find((trend) => {
      const tLower = trend.toLowerCase();
      return (
        focusKeyword.includes(tLower) ||
        secondaryKeywords.some((s) => s.includes(tLower))
      );
    });

    accepted.push({
      focusKeyword,
      secondaryKeywords,
      category: normalizeCategory((raw as any).category),
      searchIntent: normalizeSearchIntent((raw as any).searchIntent),
      targetAge,
      suggestedProducts,
      priority,
      researchSource: trendMatched ? 'google_trends_indonesia' : 'gemini_keyword_discovery',
      discoveredAtIso: nowIso,
      trendMatchedQuery: trendMatched ?? null,
    });
    acceptedTokenSets.push(kwTokens);

    if (accepted.length >= targetAddCount) break;
  }

  if (accepted.length > 0) {
    await appendDiscoveredKeywords(accepted);
  }

  await saveKeywordReplenishMeta({
    lastAttemptAtIso: nowIso,
    lastSuccessAtIso: accepted.length > 0 ? nowIso : prevMeta.lastSuccessAtIso,
    lastAddedCount: accepted.length,
    lastError: accepted.length === 0 ? 'Tidak ada kandidat keyword baru yang lolos validasi keamanan & anti-duplikasi.' : undefined,
    modelUsed: succeededModel,
  }).catch(() => undefined);

  const afterPool = getCombinedKeywordQueue([...freshDiscovered, ...accepted]);
  const availableAfter = afterPool.filter(
    (item) => !isKeywordCannibalizing(item.focusKeyword, params.existingArticles, params.usedKeywords).overlaps
  ).length;

  return {
    triggered: true,
    reason: accepted.length > 0 ? 'replenished' : 'no_valid_candidates',
    availableBefore: freshAvailable,
    availableAfter,
    added: accepted,
    modelUsed: succeededModel,
  };
  } finally {
    await releaseKeywordReplenishLock(lock.ownerToken).catch(() => undefined);
  }
}

const RECIPE_ADJACENT_PATTERN =
  /\b(resep|menu\s+sarapan|cara\s+membuat\s+kaldu|cara\s+mengukus|olahan|perkedel|bubur|puree|finger\s+food|mie\s+kuah|nasi\s+kepal|makaroni|sop\s+|tim\s+daging|camilan)\b/i;

function isRecipeAdjacentTopic(item: {
  titleOrKeyword: string;
  category?: string;
  searchIntent?: KeywordBrief['searchIntent'];
}): boolean {
  const cat = (item.category || '').trim().toLowerCase();
  if (cat === 'resep mpasi' || item.searchIntent === 'recipe') return true;
  return RECIPE_ADJACENT_PATTERN.test(item.titleOrKeyword || '');
}

function getRecentPublishedSummariesWithCategory(
  existingArticles: ExistingArticleSummary[],
  windowSize = 10
): Array<{ category: string; title: string; dateKey: string }> {
  const privateStatuses = new Set([
    'draft',
    'draft - manual input',
    'ready for ai edit',
    'editing in progress',
    'qc failed / revision needed',
    'pending editorial review',
    'medical hold',
    'ready to publish',
    'archived / rejected',
  ]);

  return existingArticles
    .filter((art) => {
      const cat = (art.category || '').trim();
      if (!cat) return false;
      const status = (art.status || '').trim().toLowerCase();
      if (status && status !== 'published' && status !== 'done') return false;
      const edStatus = (art.editorialStatus || '').trim().toLowerCase();
      if (edStatus && privateStatuses.has(edStatus)) return false;
      return true;
    })
    .map((art, idx) => ({
      category: (art.category || '').trim(),
      title: art.title || '',
      dateKey: (art.scheduledDate || art.publishedDate || '').slice(0, 10),
      idx,
    }))
    .sort((a, b) => {
      if (a.dateKey && b.dateKey && a.dateKey !== b.dateKey) {
        return b.dateKey.localeCompare(a.dateKey);
      }
      if (a.dateKey && !b.dateKey) return -1;
      if (!a.dateKey && b.dateKey) return 1;
      return a.idx - b.idx;
    })
    .slice(0, windowSize);
}

export function computeCategoryDiversityAdjustment(
  candidate: {
    category: ArticleCategory;
    focusKeyword: string;
    searchIntent: KeywordBrief['searchIntent'];
  },
  existingArticles: ExistingArticleSummary[]
): number {
  const recent = getRecentPublishedSummariesWithCategory(existingArticles, 10);
  if (recent.length === 0) return 0;

  let adjustment = 0;
  const candCatLower = candidate.category.trim().toLowerCase();
  const recentCatsLower = recent.map((r) => r.category.toLowerCase());

  // 1. Immediate anti-streak penalties
  if (recentCatsLower[0] === candCatLower) {
    adjustment -= 28;
  } else if (recentCatsLower[1] === candCatLower) {
    adjustment -= 14;
  } else if (recentCatsLower[2] === candCatLower) {
    adjustment -= 6;
  }

  // 2. Balance across the last 10 published articles using the 30-article target distribution:
  // Parenting 8, Produk SobatBunda 7, Resep MPASI 6, Tips Bunda 5, Nutrisi Bayi 4
  const countInWindow = recentCatsLower.filter((c) => c === candCatLower).length;
  const targetFor30 = TARGET_30_ARTICLE_DISTRIBUTION[candidate.category] ?? 5;
  const expectedInWindow = (recent.length * targetFor30) / 30;
  const windowGap = expectedInWindow - countInWindow;

  if (countInWindow === 0) {
    adjustment += Math.round(18 + targetFor30 * 0.8);
  } else if (windowGap > 0.6) {
    adjustment += Math.round(windowGap * 7);
  } else if (countInWindow >= 3 && windowGap < -0.5) {
    adjustment -= 10 * (countInWindow - 2);
  }

  // 3. Anti-streak for recipe-like topics (covers both Resep MPASI and recipe-adjacent Tips Bunda)
  const candidateIsRecipeLike = isRecipeAdjacentTopic({
    titleOrKeyword: candidate.focusKeyword,
    category: candidate.category,
    searchIntent: candidate.searchIntent,
  });
  if (candidateIsRecipeLike) {
    const mostRecentIsRecipeLike = isRecipeAdjacentTopic({
      titleOrKeyword: recent[0].title,
      category: recent[0].category,
    });
    const last4RecipeCount = recent
      .slice(0, 4)
      .filter((r) => isRecipeAdjacentTopic({ titleOrKeyword: r.title, category: r.category }))
      .length;
    if (mostRecentIsRecipeLike) {
      adjustment -= 18;
    } else if (last4RecipeCount >= 2) {
      adjustment -= 10;
    }
  }

  return adjustment;
}

export async function selectNextKeywordStrategy(
  existingArticles: ExistingArticleSummary[],
  usedKeywords: string[],
  forcedKeyword?: string,
  options?: KeywordSelectionOptions
): Promise<KeywordBrief | null> {
  if (forcedKeyword && forcedKeyword.trim()) {
    const clean = forcedKeyword.trim();
    const discovered = await getDiscoveredKeywords().catch(() => []);
    const matchedPreset = getCombinedKeywordQueue(discovered).find(
      (k) => k.focusKeyword.toLowerCase() === clean.toLowerCase()
    );
    return {
      focusKeyword: clean,
      secondaryKeywords: matchedPreset?.secondaryKeywords || [
        'mpasi bergizi indonesia',
        'protein hewani bayi',
        'panduan sobatbunda',
      ],
      category: matchedPreset?.category || 'Tips Bunda',
      searchIntent: matchedPreset?.searchIntent || 'informational',
      targetAge: matchedPreset?.targetAge || '6-12M',
      suggestedProducts: sanitizeSuggestedProducts(
        matchedPreset?.suggestedProducts || ['abon-ayam', 'abon-ikan-lele'],
        matchedPreset?.targetAge || '6-12M'
      ),
      priority: 100,
      researchSource: matchedPreset?.researchSource || 'curated_research_queue',
      avgMonthlySearches: null,
      competition: null,
      trendMatchedQuery: matchedPreset?.trendMatchedQuery ?? null,
    };
  }

  const combinedUsed = Array.from(
    new Set([
      ...usedKeywords.map((k) => k.trim().toLowerCase()).filter(Boolean),
      ...(options?.excludeKeywords || []).map((k) => k.trim().toLowerCase()).filter(Boolean),
    ])
  );

  let discovered = await getDiscoveredKeywords().catch(() => []);
  let combinedPool = getCombinedKeywordQueue(discovered);

  // Check total available supply before exclude/risk filters to trigger replenishment cleanly at <= 15
  const totalAvailablePool = combinedPool.filter(
    (candidate) => !isKeywordCannibalizing(candidate.focusKeyword, existingArticles, usedKeywords).overlaps
  );

  const threshold = options?.replenishThreshold ?? KEYWORD_REPLENISH_THRESHOLD;
  if (!options?.skipReplenish && totalAvailablePool.length <= threshold) {
    try {
      const rep = await ensureKeywordSupplyReplenished({
        existingArticles,
        usedKeywords: combinedUsed,
        threshold,
        budgetMs: options?.replenishBudgetMs,
        _testHooks: options?.replenishHooks,
      });
      if (rep.added.length > 0) {
        const reloaded = await getDiscoveredKeywords().catch(() => []);
        discovered = reloaded.length > 0 ? reloaded : [...discovered, ...rep.added];
        combinedPool = getCombinedKeywordQueue(discovered);
      }
    } catch (err) {
      console.warn('[KeywordStrategy] Auto-replenishment failed non-fatally:', err);
    }
  }

  // Audit candidates semantically against the actual existing inventory (only NEW enters selection)
  const auditBatch = auditKeywordCandidates(
    combinedPool.map((c) => ({
      primaryKeyword: c.focusKeyword,
      secondaryKeywords: c.secondaryKeywords,
      category: c.category,
      searchIntent: c.searchIntent,
      targetAge: c.targetAge,
      suggestedProducts: c.suggestedProducts,
      basePriorityScore: c.priority,
    })),
    existingArticles,
    { usedKeywords: combinedUsed }
  );
  const auditByKeyword = new Map(
    auditBatch.recommendations.map((rec) => [rec.primaryKeyword.trim().toLowerCase(), rec])
  );

  // Filter combined queue by literal + semantic anti-cannibalization (NEW only!)
  let nonOverlappingCandidates = combinedPool.filter((candidate) => {
    const check = isKeywordCannibalizing(
      candidate.focusKeyword,
      existingArticles,
      combinedUsed
    );
    if (check.overlaps) return false;
    const audited = auditByKeyword.get(candidate.focusKeyword.trim().toLowerCase());
    if (audited && audited.contentDecision !== 'NEW') return false;
    return true;
  });

  if (options?.preferLowRisk) {
    nonOverlappingCandidates = nonOverlappingCandidates.filter((c) => {
      if (!isLowClinicalRiskTopic(c)) return false;
      const audited = auditByKeyword.get(c.focusKeyword.trim().toLowerCase());
      return !audited?.requiresHumanReview;
    });
  }

  if (nonOverlappingCandidates.length === 0) {
    return null;
  }

  // Query real external data sources in parallel (gracefully optional, zero fabricated metrics)
  const [adsMetrics, trendTerms] = await Promise.all([
    fetchGoogleAdsKeywordPlannerIdeas(
      nonOverlappingCandidates.slice(0, 8).map((c) => c.focusKeyword)
    ),
    options?.replenishHooks?.skipTrendsFetch
      ? Promise.resolve([] as string[])
      : fetchGoogleTrendsIndonesiaTerms(),
  ]);

  const enriched = nonOverlappingCandidates.map((candidate) => {
    const adsMatch = adsMetrics.get(candidate.focusKeyword.toLowerCase());
    const trendMatch = trendTerms.find((trend) => {
      const tLower = trend.toLowerCase();
      return (
        candidate.focusKeyword.toLowerCase().includes(tLower) ||
        candidate.secondaryKeywords.some((s) => s.toLowerCase().includes(tLower))
      );
    });

    const source: KeywordBrief['researchSource'] = adsMatch
      ? 'google_ads_keyword_planner'
      : trendMatch
      ? 'google_trends_indonesia'
      : candidate.researchSource || 'curated_research_queue';

    const audited = auditByKeyword.get(candidate.focusKeyword.trim().toLowerCase());
    const diversityAdjustment = computeCategoryDiversityAdjustment(candidate, existingArticles);

    const effectiveScore =
      candidate.priority +
      diversityAdjustment +
      (trendMatch ? 25 : 0) +
      (adsMatch?.avgMonthlySearches ? Math.min(20, Math.log10(adsMatch.avgMonthlySearches + 1) * 5) : 0);

    return {
      ...candidate,
      suggestedProducts: sanitizeSuggestedProducts(
        candidate.suggestedProducts,
        candidate.targetAge
      ),
      canonicalSearchIntent: audited?.searchIntent || classifySearchIntent(candidate.focusKeyword, candidate.searchIntent),
      contentCluster: audited?.contentCluster || classifyContentCluster(candidate.focusKeyword, candidate.category),
      contentDecision: audited?.contentDecision || 'NEW',
      cannibalizationRisk: audited?.cannibalizationRisk || 'Rendah',
      researchSource: source,
      avgMonthlySearches: adsMatch?.avgMonthlySearches ?? null,
      // Keep organic SEO Keyword Difficulty strictly null (never conflated with Google Ads advertiser competition)
      keywordDifficulty: null,
      competition: adsMatch?.competition ?? null,
      dataValidationStatus: (adsMatch?.avgMonthlySearches != null ? 'Tervalidasi' : 'Belum Tervalidasi') as
        | 'Tervalidasi'
        | 'Belum Tervalidasi',
      requiresHumanReview: audited?.requiresHumanReview || detectHumanReviewRequirements(candidate.focusKeyword).length > 0,
      recommendedInternalLinks: audited?.recommendedInternalLinks || [],
      trendMatchedQuery: trendMatch ?? candidate.trendMatchedQuery ?? null,
      _score: effectiveScore,
    };
  });

  enriched.sort((a, b) => b._score - a._score);
  const { _score: _omit, ...best } = enriched[0];
  return best;
}

export function getKeywordQueuePreview(
  existingArticles: ExistingArticleSummary[],
  usedKeywords: string[],
  discoveredKeywords: PersistedDiscoveredKeyword[] = []
) {
  const combined = getCombinedKeywordQueue(discoveredKeywords);
  const auditBatch = auditKeywordCandidates(
    combined.map((item) => ({
      primaryKeyword: item.focusKeyword,
      secondaryKeywords: item.secondaryKeywords,
      category: item.category,
      searchIntent: item.searchIntent,
      targetAge: item.targetAge,
      suggestedProducts: item.suggestedProducts,
      basePriorityScore: item.priority,
    })),
    existingArticles,
    { usedKeywords }
  );
  const auditMap = new Map(
    auditBatch.recommendations.map((rec) => [rec.primaryKeyword.trim().toLowerCase(), rec])
  );

  return combined.map((item) => {
    const overlap = isKeywordCannibalizing(item.focusKeyword, existingArticles, usedKeywords);
    const audited = auditMap.get(item.focusKeyword.trim().toLowerCase());
    const decision: ContentDecision = overlap.overlaps
      ? audited?.contentDecision === 'UPDATE'
        ? 'UPDATE'
        : 'HOLD'
      : audited?.contentDecision || 'NEW';

    return {
      focusKeyword: item.focusKeyword,
      category: item.category,
      contentCluster: audited?.contentCluster || classifyContentCluster(item.focusKeyword, item.category),
      searchIntent: item.searchIntent,
      canonicalSearchIntent: audited?.searchIntent || classifySearchIntent(item.focusKeyword, item.searchIntent),
      targetAge: item.targetAge,
      researchSource: item.researchSource || 'curated_research_queue',
      dataValidationStatus: audited?.dataValidationStatus || 'Belum Tervalidasi',
      monthlySearchVolume: audited?.monthlySearchVolume ?? null,
      keywordDifficulty: audited?.keywordDifficulty ?? null,
      advertiserCompetition: audited?.advertiserCompetition ?? null,
      cannibalizationRisk: audited?.cannibalizationRisk || (overlap.overlaps ? 'Tinggi' : 'Rendah'),
      contentDecision: decision,
      reasonForDecision: overlap.reason || audited?.reasonForDecision || '',
      recommendedDestinationUrl: audited?.recommendedDestinationUrl || null,
      available: !overlap.overlaps && decision === 'NEW',
      lowClinicalRisk: isLowClinicalRiskTopic(item),
      requiresHumanReview: audited?.requiresHumanReview ?? false,
      skipReason:
        overlap.reason ||
        (decision !== 'NEW' ? audited?.reasonForDecision || `Keputusan: ${decision}` : null),
    };
  });
}
