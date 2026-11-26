import type { ArticleCategory } from '../../src/lib/articlesData.ts';
import type { ExistingArticleSummary } from './persistenceStore.ts';

export interface KeywordBrief {
  focusKeyword: string;
  secondaryKeywords: string[];
  category: ArticleCategory;
  searchIntent: 'informational' | 'how-to' | 'recipe' | 'commercial-investigation';
  targetAge: string;
  suggestedProducts: string[];
  priority: number;
  researchSource: 'google_ads_keyword_planner' | 'google_trends_indonesia' | 'curated_research_queue';
  avgMonthlySearches: number | null;
  competition: string | null;
  trendMatchedQuery: string | null;
}

const CURATED_KEYWORD_QUEUE: Array<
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
    focusKeyword: 'mengapa anak usia 1 tahun sering picky eater dan cara menghadapinya',
    secondaryKeywords: ['picky eater balita 1 tahun', 'variasi rasa lauk anak', 'parenting meja makan'],
    category: 'Parenting',
    searchIntent: 'informational',
    targetAge: '12M+',
    suggestedProducts: ['kremesan-bebek', 'kremesan-daging-sapi', 'abon-ayam'],
    priority: 83,
  },
  {
    focusKeyword: 'kalsium dan fosfor teri nasi untuk pertumbuhan tulang dan gigi bayi',
    secondaryKeywords: ['manfaat teri nasi mpasi', 'mpasi tinggi kalsium alami', 'pertumbuhan gigi bayi'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '8M+',
    suggestedProducts: ['kremesan-teri-nasi'],
    priority: 82,
  },
  {
    focusKeyword: 'resep sup krim jagung dan kaldu ayam kampung hangat untuk bayi',
    secondaryKeywords: ['resep mpasi ayam kampung', 'menu mpasi saat anak kurang nafsu makan', 'sup hangat bayi'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '8M+',
    suggestedProducts: ['kremesan-ayam-kampung', 'abon-ayam'],
    priority: 81,
  },
  {
    focusKeyword: 'pentingnya lemak tambahan dalam mpasi untuk penyerapan vitamin larut lemak',
    secondaryKeywords: ['lemak tambahan mpasi', 'santan minyak kelapa mentega bayi', 'kalori padat mpasi'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '6-24M',
    suggestedProducts: ['kremesan-otak-sapi', 'kremesan-bebek'],
    priority: 80,
  },
  {
    focusKeyword: 'cara merotasi protein darat dan air agar bayi tidak bosan rasa mpasi',
    secondaryKeywords: ['rotasi protein hewani mpasi', 'ide variasi menu mpasi seminggu', 'kombinasi kremesan dan abon'],
    category: 'Produk SobatBunda',
    searchIntent: 'how-to',
    targetAge: '8-24M',
    suggestedProducts: ['kremesan-ikan-kembung', 'kremesan-hati-ayam', 'abon-ayam'],
    priority: 79,
  },
  {
    focusKeyword: 'peran zinc pada daging bebek dan sapi untuk imunitas serta nafsu makan anak',
    secondaryKeywords: ['manfaat daging bebek mpasi', 'zinc untuk nafsu makan anak', 'nutrisi daging merah'],
    category: 'Nutrisi Bayi',
    searchIntent: 'informational',
    targetAge: '8-24M',
    suggestedProducts: ['kremesan-bebek', 'kremesan-daging-sapi'],
    priority: 78,
  },
  {
    focusKeyword: 'mengatasi sembelit saat awal mpasi dengan cairan dan tekstur tepat',
    secondaryKeywords: ['bayi sembelit awal mpasi', 'kebutuhan air putih bayi mpasi', 'serat seimbang mpasi'],
    category: 'Tips Bunda',
    searchIntent: 'how-to',
    targetAge: '6-12M',
    suggestedProducts: ['abon-ikan-lele'],
    priority: 77,
  },
  {
    focusKeyword: 'membangun rutinitas makan tenang di keluarga tanpa membandingkan porsi anak',
    secondaryKeywords: ['parenting tanpa membandingkan anak', 'kesehatan mental ibu menyusui dan mpasi', 'suasana makan positif'],
    category: 'Parenting',
    searchIntent: 'informational',
    targetAge: '6-36M',
    suggestedProducts: ['abon-ayam', 'kremesan-ayam-kampung'],
    priority: 76,
  },
  {
    focusKeyword: 'resep omurice mini lembut tabur abon ikan lele untuk balita 1 tahun',
    secondaryKeywords: ['resep menu keluarga 1 tahun', 'nasi telur abon ikan lele', 'bekal balita praktis'],
    category: 'Resep MPASI',
    searchIntent: 'recipe',
    targetAge: '12M+',
    suggestedProducts: ['abon-ikan-lele', 'kremesan-ikan-lele'],
    priority: 75,
  },
  {
    focusKeyword: 'cara menyimpan stok kremesan dan abon bayi agar tetap renyah dan higienis',
    secondaryKeywords: ['cara simpan lauk kering bayi', 'mencegah makanan bayi tengik', 'wadah kedap udara mpasi'],
    category: 'Produk SobatBunda',
    searchIntent: 'how-to',
    targetAge: '6-24M',
    suggestedProducts: ['kremesan-ikan-kembung', 'abon-ayam'],
    priority: 74,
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
    const timer = setTimeout(() => controller.abort(), 4000);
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

export async function selectNextKeywordStrategy(
  existingArticles: ExistingArticleSummary[],
  usedKeywords: string[],
  forcedKeyword?: string
): Promise<KeywordBrief | null> {
  if (forcedKeyword && forcedKeyword.trim()) {
    const clean = forcedKeyword.trim();
    const matchedPreset = CURATED_KEYWORD_QUEUE.find(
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
      suggestedProducts: matchedPreset?.suggestedProducts || ['abon-ayam', 'kremesan-ikan-kembung'],
      priority: 100,
      researchSource: 'curated_research_queue',
      avgMonthlySearches: null,
      competition: null,
      trendMatchedQuery: null,
    };
  }

  // Filter curated queue by anti-cannibalization
  const nonOverlappingCandidates = CURATED_KEYWORD_QUEUE.filter((candidate) => {
    const check = isKeywordCannibalizing(
      candidate.focusKeyword,
      existingArticles,
      usedKeywords
    );
    return !check.overlaps;
  });

  if (nonOverlappingCandidates.length === 0) {
    return null;
  }

  // Query real external data sources in parallel (gracefully optional, zero fabricated metrics)
  const [adsMetrics, trendTerms] = await Promise.all([
    fetchGoogleAdsKeywordPlannerIdeas(
      nonOverlappingCandidates.slice(0, 8).map((c) => c.focusKeyword)
    ),
    fetchGoogleTrendsIndonesiaTerms(),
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
      : 'curated_research_queue';

    const effectiveScore =
      candidate.priority +
      (trendMatch ? 25 : 0) +
      (adsMatch?.avgMonthlySearches ? Math.min(20, Math.log10(adsMatch.avgMonthlySearches + 1) * 5) : 0);

    return {
      ...candidate,
      researchSource: source,
      avgMonthlySearches: adsMatch?.avgMonthlySearches ?? null,
      competition: adsMatch?.competition ?? null,
      trendMatchedQuery: trendMatch ?? null,
      _score: effectiveScore,
    };
  });

  enriched.sort((a, b) => b._score - a._score);
  const { _score: _omit, ...best } = enriched[0];
  return best;
}

export function getKeywordQueuePreview(
  existingArticles: ExistingArticleSummary[],
  usedKeywords: string[]
) {
  return CURATED_KEYWORD_QUEUE.map((item) => {
    const overlap = isKeywordCannibalizing(item.focusKeyword, existingArticles, usedKeywords);
    return {
      focusKeyword: item.focusKeyword,
      category: item.category,
      searchIntent: item.searchIntent,
      available: !overlap.overlaps,
      skipReason: overlap.reason || null,
    };
  });
}
