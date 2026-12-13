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

export const KEYWORD_REPLENISH_THRESHOLD = 15;
export const KEYWORD_REPLENISH_BATCH_SIZE = 15;
export const KEYWORD_REPLENISH_COOLDOWN_MS = 6 * 60 * 60 * 1000;

export interface KeywordBrief {
  focusKeyword: string;
  secondaryKeywords: string[];
  category: ArticleCategory;
  searchIntent: 'informational' | 'how-to' | 'recipe' | 'commercial-investigation';
  targetAge: string;
  suggestedProducts: string[];
  priority: number;
  researchSource:
    | 'google_ads_keyword_planner'
    | 'google_trends_indonesia'
    | 'curated_research_queue'
    | 'gemini_keyword_discovery';
  avgMonthlySearches: number | null;
  competition: string | null;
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

  const systemInstruction = `Kamu adalah Strategis SEO & Riset Konten MPASI untuk SobatBunda (sobatbunda.vercel.app), platform lauk tabur MPASI keluarga Indonesia (Abon Bayi 6M+: abon-ayam, abon-ikan-lele; Kremesan Bayi 8M+: varian kremesan-*).

TUGAS:
Temukan ${targetAddCount} topik artikel blog & focus keyword Bahasa Indonesia BARU yang sangat dicari orang tua Indonesia dan belum pernah dibahas.

ATURAN WAJIB:
1. Panjang setiap focusKeyword HARUS 3 sampai 6 kata (frasa pencarian Google natural, huruf kecil semua).
2. Sapaan hanya "Bunda" jika relevan; DILARANG memakai kata "Mama", "madu" (untuk bayi <1 tahun), "obat", "ramuan", "herbal", "suplemen", atau klaim medis menyembuhkan penyakit.
3. Hindari topik klinis sensitif berisiko tinggi (alergi berat, stunting, anemia berat, autisme, gagal tumbuh, gizi buruk). Fokus pada topik edukatif aman & praktis: menu MPASI, teknik olahan protein hewani, tekstur sesuai usia, manajemen makan bayi, higienitas dapur, tips GTM ringan, dan variasi lauk bergizi.
4. Sebar topik secara seimbang ke kategori: "Resep MPASI", "Nutrisi Bayi", "Tips Bunda", "Produk SobatBunda", "Parenting".
5. ATURAN PRODUK SESUAI USIA (KRITIS):
   - Jika targetAge mengizinkan usia < 8 bulan (misal "6M+", "6-12M", "7M+", "6-24M"), HANYA boleh menyarankan slug "abon-ayam" atau "abon-ikan-lele". DILARANG KERAS menyarankan "kremesan-*" untuk usia < 8 bulan.
   - Jika targetAge mulai 8 bulan ke atas (misal "8M+", "8-12M", "9-12M", "12M+"), boleh menyarankan varian "kremesan-*" maupun "abon-*".
6. JANGAN menduplikasi atau terlalu mirip dengan daftar artikel yang sudah terbit maupun antrean keyword yang ada.`;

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
    if (words.length < 2 || words.length > 7 || focusKeyword.length < 10 || focusKeyword.length > 72) {
      continue;
    }

    if (DISALLOWED_DISCOVERY_KEYWORD_PATTERN.test(focusKeyword)) {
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

  // Filter combined queue by anti-cannibalization
  let nonOverlappingCandidates = combinedPool.filter((candidate) => {
    const check = isKeywordCannibalizing(
      candidate.focusKeyword,
      existingArticles,
      combinedUsed
    );
    return !check.overlaps;
  });

  if (options?.preferLowRisk) {
    nonOverlappingCandidates = nonOverlappingCandidates.filter((c) => isLowClinicalRiskTopic(c));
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

    const effectiveScore =
      candidate.priority +
      (trendMatch ? 25 : 0) +
      (adsMatch?.avgMonthlySearches ? Math.min(20, Math.log10(adsMatch.avgMonthlySearches + 1) * 5) : 0);

    return {
      ...candidate,
      suggestedProducts: sanitizeSuggestedProducts(
        candidate.suggestedProducts,
        candidate.targetAge
      ),
      researchSource: source,
      avgMonthlySearches: adsMatch?.avgMonthlySearches ?? null,
      competition: adsMatch?.competition ?? null,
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
  return getCombinedKeywordQueue(discoveredKeywords).map((item) => {
    const overlap = isKeywordCannibalizing(item.focusKeyword, existingArticles, usedKeywords);
    return {
      focusKeyword: item.focusKeyword,
      category: item.category,
      searchIntent: item.searchIntent,
      targetAge: item.targetAge,
      researchSource: item.researchSource || 'curated_research_queue',
      available: !overlap.overlaps,
      lowClinicalRisk: isLowClinicalRiskTopic(item),
      skipReason: overlap.reason || null,
    };
  });
}
