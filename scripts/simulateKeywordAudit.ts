import fs from 'node:fs/promises';
import path from 'node:path';
import {
  auditKeywordCandidates,
  type ExistingArticleInput,
  type KeywordCandidateInput,
} from '../server/editorial/seoAuditor.ts';
import { evaluateAutopublishQualityGate } from '../server/editorial/qualityControl.ts';
import { fallbackArticlesData, type Article } from '../src/lib/articlesData.ts';

const LIVE_ARTICLES_URL = 'https://sobatbunda.vercel.app/api/articles';
const LIVE_SITEMAP_URL = 'https://sobatbunda.vercel.app/sitemap.xml';
const OUTPUT_PATH = path.resolve(process.cwd(), '.data', 'keyword-audit-simulation.json');

const CANDIDATE_100_KEYWORDS: KeywordCandidateInput[] = [
  // === CLUSTER A: Perilaku Makan Anak & Feeding Difficulties (20) ===
  { primaryKeyword: 'cara mengatasi bayi melempar makanan saat makan', category: 'Parenting', targetAge: '8-24M', basePriorityScore: 88 },
  { primaryKeyword: 'cara agar anak mau makan tanpa hp', category: 'Parenting', targetAge: '12-36M', basePriorityScore: 89 },
  { primaryKeyword: 'penyebab anak mengemut makanan lama di mulut', category: 'Parenting', targetAge: '12-36M', basePriorityScore: 87 },
  { primaryKeyword: 'cara mengatasi bayi menolak duduk di high chair', category: 'Parenting', targetAge: '8-24M', basePriorityScore: 86 },
  { primaryKeyword: 'cara menghadapi anak tantrum saat jam makan', category: 'Parenting', targetAge: '12-36M', basePriorityScore: 85 },
  { primaryKeyword: 'solusi balita hanya mau minum susu menolak makan', category: 'Parenting', targetAge: '12-24M', basePriorityScore: 87 },
  { primaryKeyword: 'cara melatih anak makan sendiri tanpa berantakan berlebihan', category: 'Parenting', targetAge: '10-24M', basePriorityScore: 85 },
  { primaryKeyword: 'cara agar balita mau duduk tenang saat makan', category: 'Parenting', targetAge: '12-36M', basePriorityScore: 86 },
  { primaryKeyword: 'kenapa balita makan cuma sedikit setiap hari', category: 'Parenting', targetAge: '12-36M', basePriorityScore: 84 },
  { primaryKeyword: 'cara mencegah drama memaksa anak habis makan', category: 'Parenting', targetAge: '6-36M', basePriorityScore: 84 },
  { primaryKeyword: 'cara menyamakan aturan makan mpasi dengan mertua', category: 'Parenting', targetAge: '6-36M', basePriorityScore: 83 },
  { primaryKeyword: 'peran ayah saat jam makan bersama bayi dan balita', category: 'Parenting', targetAge: '6-36M', basePriorityScore: 81 },
  { primaryKeyword: 'cara mengatur aturan jajan manis untuk balita di rumah', category: 'Parenting', targetAge: '12-36M', basePriorityScore: 83 },
  { primaryKeyword: 'cara mengatasi bayi menolak sendok saat awal makan', category: 'Parenting', targetAge: '6-12M', basePriorityScore: 85 },
  { primaryKeyword: 'penyebab bayi muntah saat mencoba makanan bertekstur', category: 'Parenting', targetAge: '8-18M', basePriorityScore: 83 },
  { primaryKeyword: 'cara mengatasi balita makan sambil jalan keliling rumah', category: 'Parenting', targetAge: '12-36M', basePriorityScore: 84 },
  { primaryKeyword: 'cara mengenalkan makanan baru untuk balita pemilih makanan', category: 'Parenting', targetAge: '12-36M', basePriorityScore: 83 },
  { primaryKeyword: 'berapa lama durasi makan ideal untuk bayi dan balita', category: 'Parenting', targetAge: '6-36M', basePriorityScore: 82 },
  { primaryKeyword: 'cara mengatasi anak susah makan nasi tapi mau lauk saja', category: 'Parenting', targetAge: '12-36M', basePriorityScore: 85 },
  { primaryKeyword: 'kebiasaan makan balita yang perlu dibangun sebelum usia dua tahun', category: 'Parenting', targetAge: '12-24M', basePriorityScore: 82 },

  // === CLUSTER B: Edukasi Produk & Commercial Investigation (18) ===
  { primaryKeyword: 'perbedaan abon bayi dengan abon biasa untuk dewasa', category: 'Produk SobatBunda', targetAge: '6-24M', basePriorityScore: 91, suggestedProducts: ['abon-ayam', 'abon-ikan-lele'] },
  { primaryKeyword: 'perbandingan lauk tabur abon dan kremesan untuk mpasi', category: 'Produk SobatBunda', targetAge: '6-36M', basePriorityScore: 89, suggestedProducts: ['abon-ayam', 'kremesan-ayam-kampung'] },
  { primaryKeyword: 'cara membaca label komposisi makanan bayi di kemasan', category: 'Produk SobatBunda', targetAge: '6-36M', basePriorityScore: 90, suggestedProducts: ['abon-ayam', 'abon-ikan-lele'] },
  { primaryKeyword: 'cara memilih ukuran kemasan lauk tabur mpasi sesuai frekuensi', category: 'Produk SobatBunda', targetAge: '6-36M', basePriorityScore: 86, suggestedProducts: ['abon-ayam', 'abon-ikan-lele'] },
  { primaryKeyword: 'cara memilih varian kremesan bayi sobatbunda sesuai kebutuhan', category: 'Produk SobatBunda', targetAge: '8-36M', basePriorityScore: 90, suggestedProducts: ['kremesan-ikan-kembung', 'kremesan-hati-ayam', 'kremesan-teri-nasi'] },
  { primaryKeyword: 'cara memilih paket bundling sobatbunda yang paling hemat', category: 'Produk SobatBunda', targetAge: '8-36M', basePriorityScore: 89, suggestedProducts: ['abon-ayam', 'kremesan-ikan-kembung', 'kremesan-daging-sapi'] },
  { primaryKeyword: 'panduan penggunaan kremesan bayi untuk taburan menu harian', category: 'Produk SobatBunda', targetAge: '8-36M', basePriorityScore: 87, suggestedProducts: ['kremesan-ayam-kampung', 'kremesan-ikan-tenggiri'] },
  { primaryKeyword: 'cara menyimpan abon bayi setelah kemasan dibuka', category: 'Produk SobatBunda', targetAge: '6-36M', basePriorityScore: 89, suggestedProducts: ['abon-ayam', 'abon-ikan-lele'] },
  { primaryKeyword: 'ciri abon bayi berkualitas tanpa pengawet dan msg sintetis', category: 'Produk SobatBunda', targetAge: '6-24M', basePriorityScore: 87, suggestedProducts: ['abon-ayam', 'abon-ikan-lele'] },
  { primaryKeyword: 'stok lauk tabur darurat mpasi untuk ibu sibuk di rumah', category: 'Produk SobatBunda', targetAge: '6-36M', basePriorityScore: 84, suggestedProducts: ['abon-ayam', 'abon-ikan-lele'] },
  { primaryKeyword: 'perbandingan kremesan ikan kembung dan ikan tenggiri untuk mpasi', category: 'Produk SobatBunda', targetAge: '8-36M', basePriorityScore: 86, suggestedProducts: ['kremesan-ikan-kembung', 'kremesan-ikan-tenggiri'] },
  { primaryKeyword: 'perbandingan kremesan hati ayam dan daging sapi untuk mpasi', category: 'Produk SobatBunda', targetAge: '8-36M', basePriorityScore: 87, suggestedProducts: ['kremesan-hati-ayam', 'kremesan-daging-sapi'] },
  { primaryKeyword: 'perbedaan abon ayam kampung dan abon ikan lele untuk bayi', category: 'Produk SobatBunda', targetAge: '6-24M', basePriorityScore: 86, suggestedProducts: ['abon-ayam', 'abon-ikan-lele'] },
  { primaryKeyword: 'rekomendasi kombinasi rotasi varian kremesan bayi selama sebulan', category: 'Produk SobatBunda', targetAge: '8-36M', basePriorityScore: 85, suggestedProducts: ['kremesan-ayam-kampung', 'kremesan-teri-nasi', 'kremesan-ikan-kembung'] },
  { primaryKeyword: 'rekomendasi lauk tabur protein hewani untuk bayi baru mulai tekstur kasar', category: 'Produk SobatBunda', targetAge: '8-18M', basePriorityScore: 85, suggestedProducts: ['kremesan-ayam-kampung', 'kremesan-ikan-gabus'] },
  { primaryKeyword: 'cara membedakan produk kremesan bayi asli tanpa pewarna buatan', category: 'Produk SobatBunda', targetAge: '8-36M', basePriorityScore: 83, suggestedProducts: ['kremesan-ayam-kampung'] },
  { primaryKeyword: 'rekomendasi paket hemat untuk mencoba varian sobatbunda pertama kali', category: 'Produk SobatBunda', targetAge: '8-36M', basePriorityScore: 86, suggestedProducts: ['abon-ayam', 'kremesan-ayam-kampung'] },
  { primaryKeyword: 'panduan porsi taburan abon dan kremesan sesuai kebutuhan harian', category: 'Produk SobatBunda', targetAge: '6-36M', basePriorityScore: 84, suggestedProducts: ['abon-ayam', 'kremesan-ikan-kembung'] },

  // === CLUSTER C: MPASI untuk Keluarga Sibuk (16) ===
  { primaryKeyword: 'checklist jadwal mpasi harian untuk pengasuh di rumah', category: 'Tips Bunda', targetAge: '6-24M', basePriorityScore: 87 },
  { primaryKeyword: 'cara menyiapkan bekal mpasi untuk daycare agar tetap segar', category: 'Tips Bunda', targetAge: '8-24M', basePriorityScore: 87 },
  { primaryKeyword: 'cara menyiapkan mpasi saat menginap di hotel tanpa dapur', category: 'Tips Bunda', targetAge: '6-36M', basePriorityScore: 86 },
  { primaryKeyword: 'tips membawa makan bayi saat menghadiri kondangan', category: 'Tips Bunda', targetAge: '8-36M', basePriorityScore: 83 },
  { primaryKeyword: 'tips membawa bekal mpasi naik pesawat agar praktis', category: 'Tips Bunda', targetAge: '6-36M', basePriorityScore: 85 },
  { primaryKeyword: 'cara mengelola budget belanja mpasi bulanan tetap hemat', category: 'Tips Bunda', targetAge: '6-36M', basePriorityScore: 85 },
  { primaryKeyword: 'menu makan malam mpasi praktis untuk ibu bekerja', category: 'Resep MPASI', targetAge: '8-24M', basePriorityScore: 86 },
  { primaryKeyword: 'cara menyiapkan mpasi pagi hari sebelum berangkat kerja', category: 'Tips Bunda', targetAge: '6-24M', basePriorityScore: 84 },
  { primaryKeyword: 'panduan menitipkan makan siang mpasi ke nenek di rumah', category: 'Tips Bunda', targetAge: '6-36M', basePriorityScore: 81 },
  { primaryKeyword: 'cara mengatur stok bahan mpasi untuk satu minggu ibu bekerja', category: 'Tips Bunda', targetAge: '6-24M', basePriorityScore: 82 },
  { primaryKeyword: 'tips membawa makan balita saat naik kereta jarak jauh', category: 'Tips Bunda', targetAge: '12-36M', basePriorityScore: 80 },
  { primaryKeyword: 'cara menjaga makanan bekal mpasi tetap hangat tanpa termos rusak', category: 'Tips Bunda', targetAge: '6-24M', basePriorityScore: 81 },
  { primaryKeyword: 'ide lauk mpasi siap santap untuk hari kerja sibuk', category: 'Tips Bunda', targetAge: '8-36M', basePriorityScore: 82 },
  { primaryKeyword: 'cara menyusun daftar belanja mingguan mpasi anti mubazir', category: 'Tips Bunda', targetAge: '6-36M', basePriorityScore: 80 },
  { primaryKeyword: 'tips menyiapkan makan balita saat liburan akhir pekan bersama keluarga', category: 'Tips Bunda', targetAge: '12-36M', basePriorityScore: 79 },
  { primaryKeyword: 'cara mencegah makanan mpasi cepat basi di suhu ruang', category: 'Tips Bunda', targetAge: '6-36M', basePriorityScore: 84 },

  // === CLUSTER D: Nutrisi & Keamanan Pangan (16) ===
  { primaryKeyword: 'cara mengenalkan variasi protein hewani lokal sejak awal mpasi', category: 'Nutrisi Bayi', targetAge: '6-24M', basePriorityScore: 85 },
  { primaryKeyword: 'cara mengenalkan alergen makanan saat mpasi dengan aman', category: 'Nutrisi Bayi', targetAge: '6-12M', basePriorityScore: 84 }, // human review required!
  { primaryKeyword: 'cara menjaga kebersihan peralatan makan dan memasak mpasi', category: 'Tips Bunda', targetAge: '6-24M', basePriorityScore: 83 },
  { primaryKeyword: 'apakah bahan mpasi harus selalu organik atau lokal segar', category: 'Nutrisi Bayi', targetAge: '6-24M', basePriorityScore: 84 },
  { primaryKeyword: 'kombinasi zat gizi dalam satu mangkuk mpasi harian bayi', category: 'Nutrisi Bayi', targetAge: '6-24M', basePriorityScore: 84 },
  { primaryKeyword: 'cara mengatasi bayi bosan makanan mpasi rasa tawar', category: 'Nutrisi Bayi', targetAge: '8-24M', basePriorityScore: 85 },
  { primaryKeyword: 'cara melatih bayi minum air putih pakai gelas terbuka', category: 'Tips Bunda', targetAge: '6-18M', basePriorityScore: 82 },
  { primaryKeyword: 'cara melatih bayi mengunyah makanan sesuai tahap perkembangan', category: 'Tips Bunda', targetAge: '8-18M', basePriorityScore: 83 },
  { primaryKeyword: 'dampak konsumsi makanan manis berlebih pada kebiasaan makan balita', category: 'Nutrisi Bayi', targetAge: '12-36M', basePriorityScore: 82 },
  { primaryKeyword: 'cara memilih ikan rendah merkuri yang aman untuk mpasi bayi', category: 'Nutrisi Bayi', targetAge: '6-24M', basePriorityScore: 84 },
  { primaryKeyword: 'cara memilih wadah penyimpanan makanan bayi bebas bpa', category: 'Tips Bunda', targetAge: '6-24M', basePriorityScore: 80 },
  { primaryKeyword: 'cara mengenalkan kacang dan telur sebagai alergen umum mpasi', category: 'Nutrisi Bayi', targetAge: '6-12M', basePriorityScore: 82 }, // human review required!
  { primaryKeyword: 'peran lemak tambahan alami dalam penyerapan vitamin larut lemak bayi', category: 'Nutrisi Bayi', targetAge: '6-24M', basePriorityScore: 81 },
  { primaryKeyword: 'manfaat kolin dari kuning telur dan daging untuk tumbuh kembang bayi', category: 'Nutrisi Bayi', targetAge: '6-24M', basePriorityScore: 82 },
  { primaryKeyword: 'cara mencuci buah dan sayur segar agar aman untuk mpasi', category: 'Tips Bunda', targetAge: '6-24M', basePriorityScore: 79 },
  { primaryKeyword: 'cara mengenali bahaya tersedak saat bayi belajar finger food', category: 'Tips Bunda', targetAge: '8-18M', basePriorityScore: 83 }, // human review required!

  // === CLUSTER E: Resep MPASI (12) ===
  { primaryKeyword: 'resep finger food kukus untuk bayi 8 bulan belajar menggenggam', category: 'Resep MPASI', targetAge: '8-12M', basePriorityScore: 84 },
  { primaryKeyword: 'resep bekal makan siang balita praktis tahan hingga sore', category: 'Resep MPASI', targetAge: '12-36M', basePriorityScore: 84 },
  { primaryKeyword: 'resep bubur ayam kentang halus untuk awal mpasi 6 bulan', category: 'Resep MPASI', targetAge: '6-8M', basePriorityScore: 81 },
  { primaryKeyword: 'resep sup krim jagung ikan tenggiri untuk balita 1 tahun', category: 'Resep MPASI', targetAge: '12-24M', basePriorityScore: 80 },
  { primaryKeyword: 'resep omelet tahu sayuran lembut untuk sarapan balita cepat', category: 'Resep MPASI', targetAge: '12-36M', basePriorityScore: 82 },
  { primaryKeyword: 'resep nasi goreng butter bayi 1 tahun tanpa garam berlebih', category: 'Resep MPASI', targetAge: '12-24M', basePriorityScore: 82 },
  { primaryKeyword: 'resep macaroni schotel kukus lembut untuk balita 12 bulan', category: 'Resep MPASI', targetAge: '12-36M', basePriorityScore: 81 },
  { primaryKeyword: 'resep perkedel tempe ikan lele kukus untuk bayi 9 bulan', category: 'Resep MPASI', targetAge: '9-18M', basePriorityScore: 81 },
  { primaryKeyword: 'resep bola ubi keju tabur abon untuk camilan balita', category: 'Resep MPASI', targetAge: '12-36M', basePriorityScore: 80 },
  { primaryKeyword: 'resep bubur labu kuning santan gurih untuk bayi 7 bulan', category: 'Resep MPASI', targetAge: '7-9M', basePriorityScore: 80 },
  { primaryKeyword: 'resep nasi tim ikan bandeng tanpa duri untuk bayi 10 bulan', category: 'Resep MPASI', targetAge: '10-18M', basePriorityScore: 81 },
  { primaryKeyword: 'resep bubur sumsum gurih santan untuk menu sarapan bayi', category: 'Resep MPASI', targetAge: '6-12M', basePriorityScore: 79 },

  // === INTENTIONAL CANNIBALIZATION TESTS against 11 Protected Existing Clusters (8 -> expected UPDATE) ===
  { primaryKeyword: 'cara mengatasi bayi gtm dan susah makan', category: 'Tips Bunda', targetAge: '8-24M', basePriorityScore: 80 },
  { primaryKeyword: 'cara menaikkan tekstur mpasi bayi 9 bulan', category: 'Tips Bunda', targetAge: '9-12M', basePriorityScore: 80 },
  { primaryKeyword: 'lama simpan mpasi matang di kulkas dan freezer', category: 'Tips Bunda', targetAge: '6-12M', basePriorityScore: 80 },
  { primaryKeyword: 'manfaat ikan gabus untuk imunitas dan pemulihan bayi', category: 'Nutrisi Bayi', targetAge: '8-24M', basePriorityScore: 80 },
  { primaryKeyword: 'keunggulan omega 3 dan dha ikan kembung untuk bayi', category: 'Nutrisi Bayi', targetAge: '8-24M', basePriorityScore: 80 },
  { primaryKeyword: 'panduan food prep mpasi mingguan higienis di rumah', category: 'Tips Bunda', targetAge: '6-24M', basePriorityScore: 80 },
  { primaryKeyword: 'tips menyiapkan bekal mpasi saat mudik dan traveling', category: 'Tips Bunda', targetAge: '6-36M', basePriorityScore: 80 },
  { primaryKeyword: 'responsive feeding membaca sinyal lapar dan kenyang bayi', category: 'Parenting', targetAge: '6-18M', basePriorityScore: 80 },

  // === INTENTIONAL INTRA-BATCH DUPLICATE PAIRS (4 -> expected MERGE) ===
  { primaryKeyword: 'tips supaya anak mau makan tanpa nonton gadget', category: 'Parenting', targetAge: '12-36M', basePriorityScore: 76 },
  { primaryKeyword: 'solusi mengatasi bayi buang makanan di lantai', category: 'Parenting', targetAge: '8-24M', basePriorityScore: 76 },
  { primaryKeyword: 'cara menyimpan abon bayi setelah bungkus dibuka', category: 'Produk SobatBunda', targetAge: '6-36M', basePriorityScore: 76 },
  { primaryKeyword: 'beda abon bayi dan abon dewasa biasa', category: 'Produk SobatBunda', targetAge: '6-24M', basePriorityScore: 76 },

  // === INTENTIONAL TRANSACTIONAL QUERIES (2 -> expected HOLD -> /shop/*) ===
  { primaryKeyword: 'beli abon bayi ayam kampung official store murah', category: 'Produk SobatBunda', targetAge: '6M+', basePriorityScore: 75 },
  { primaryKeyword: 'harga paket bundling kremesan bayi sobatbunda promo hari ini', category: 'Produk SobatBunda', targetAge: '8M+', basePriorityScore: 75 },

  // === INTENTIONAL OFF-BRAND GENERAL PARENTING (2 -> expected HOLD) ===
  { primaryKeyword: 'cara mengatasi bayi bangun malam terus saat tidur', category: 'Parenting', targetAge: '6-18M', basePriorityScore: 74 },
  { primaryKeyword: 'tips toilet training balita usia dua tahun tanpa stres', category: 'Parenting', targetAge: '24-36M', basePriorityScore: 74 },

  // === INTENTIONAL AWKWARD AI-SUMMARY KEYWORDS (2 -> expected HOLD) ===
  { primaryKeyword: 'lepas ketergantungan gadget makan', category: 'Parenting', targetAge: '12-36M', basePriorityScore: 72 },
  { primaryKeyword: 'kesalahan menyimpan lauk tabur', category: 'Produk SobatBunda', targetAge: '6-36M', basePriorityScore: 72 },
];

async function fetchLiveInventory(): Promise<{
  source: string;
  sitemapUrlCount: number | null;
  articles: ExistingArticleInput[];
}> {
  let sitemapUrlCount: number | null = null;
  try {
    const smRes = await fetch(LIVE_SITEMAP_URL, { signal: AbortSignal.timeout(8000) });
    if (smRes.ok) {
      const xml = await smRes.text();
      sitemapUrlCount = (xml.match(/<loc>/g) || []).length;
    }
  } catch {
    sitemapUrlCount = null;
  }

  try {
    const res = await fetch(LIVE_ARTICLES_URL, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload: any = await res.json();
    const list: Article[] = Array.isArray(payload) ? payload : payload.articles || [];
    const mapped: ExistingArticleInput[] = list.map((a) => ({
      id: a.id,
      title: a.title,
      slug: a.slug,
      status: a.status || 'Published',
      publishedDate: a.publishedDate,
      scheduledDate: a.scheduledDate,
      category: a.category,
      focusKeyword: a.focusKeyword,
      tags: a.tags || [],
      plainExcerpt: a.excerpt || '',
      contentHtml: a.contentHtml,
      source: 'notion',
    }));
    return { source: LIVE_ARTICLES_URL, sitemapUrlCount, articles: mapped };
  } catch (err: any) {
    console.warn('[Simulation] Gagal mengambil data live Vercel, menggunakan fallback lokal:', err?.message);
    return {
      source: 'local_fallback_articlesData',
      sitemapUrlCount,
      articles: fallbackArticlesData.map((a) => ({
        id: a.id,
        title: a.title,
        slug: a.slug,
        status: a.status,
        publishedDate: a.publishedDate,
        scheduledDate: a.scheduledDate,
        category: a.category,
        focusKeyword: a.focusKeyword,
        tags: a.tags || [],
        plainExcerpt: a.excerpt || '',
        contentHtml: a.contentHtml,
        source: 'fallback',
      })),
    };
  }
}

function buildValidBody(keyword: string): string {
  const repeated =
    `Pada tahap belajar makan, Bunda sering menemui situasi praktis terkait ${keyword} di rumah bersama si kecil. ` +
    `Pendekatan yang hangat, konsisten, dan tanpa paksaan membantu membangun hubungan positif anak dengan meja makan setiap hari. ` +
    `Selain menyiapkan jadwal makan teratur, Bunda juga perlu memperhatikan kesiapan tekstur, variasi komposisi bahan pangan segar, serta potensi reaksi alergi sesuai petunjuk penyajian. `;
  return (
    `<h2>Memahami Tantangan Seputar ${keyword}</h2>\n` +
    `<p>${repeated.repeat(2)}</p>\n` +
    `<p>${repeated.repeat(2)}</p>\n` +
    `<h2>Langkah Praktis yang Bisa Dicoba Bunda di Rumah</h2>\n` +
    `<p>${repeated.repeat(2)}</p>\n` +
    `<ul><li>Terapkan rutinitas duduk yang konsisten tanpa distraksi layar.</li><li>Tawarkan porsi bertahap sesuai tanda lapar dan kenyang anak.</li><li>Sesuaikan tekstur makanan dengan kesiapan mengunyah si kecil.</li></ul>\n` +
    `<h2>Kapan Perlu Pendampingan dan Pilihan Pendukung</h2>\n` +
    `<p>${repeated.repeat(2)}Untuk informasi lengkap perbandingan varian dan kesesuaian usia, Bunda dapat membuka halaman <a href="/bandingkan">perbandingan produk SobatBunda</a> atau mengeksplorasi <a href="/shop">katalog lauk tabur MPASI</a>.</p>\n` +
    `<section class="article-references"><h2>Referensi</h2><ul><li><a href="https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi">IDAI — Pemberian MPASI</a></li></ul></section>`
  );
}

function runQualityGateTests(existingArticles: ExistingArticleInput[]) {
  const validArticle: Article = {
    id: 'sim-1',
    title: 'Cara Agar Anak Mau Makan Tanpa HP: Panduan Praktis untuk Bunda',
    slug: 'cara-agar-anak-mau-makan-tanpa-hp-panduan',
    category: 'Parenting',
    excerpt: 'Panduan hangat dan bertahap untuk membantu anak makan dengan tenang tanpa distraksi layar HP di meja makan.',
    publishedDate: '2026-12-21',
    updatedDate: '2026-12-21',
    featured: false,
    relatedProductSlugs: [],
    source: 'notion',
    status: 'Published',
    focusKeyword: 'cara agar anak mau makan tanpa hp',
    seoTitle: 'Cara Agar Anak Mau Makan Tanpa HP — SobatBunda',
    seoDescription: 'Panduan praktis cara agar anak mau makan tanpa HP secara bertahap dan tanpa drama di meja makan untuk Bunda di rumah.',
    coverImage: '/images/artikel-sample.jpg',
    coverImageAlt: 'Suasana meja makan keluarga yang tenang tanpa layar HP bersama anak',
    tags: ['makan tanpa hp', 'kebiasaan makan', 'parenting'],
    contentHtml: buildValidBody('cara agar anak mau makan tanpa hp'),
    author: 'Tim Editorial SobatBunda',
  };
  const specificRef = [
    {
      title: 'Pemberian Makanan Pendamping Air Susu Ibu (MPASI)',
      organization: 'Ikatan Dokter Anak Indonesia (IDAI)',
      url: 'https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi',
    },
  ];
  const homepageRef = [
    {
      title: 'WHO Official Website',
      organization: 'World Health Organization (WHO)',
      url: 'https://www.who.int/',
    },
  ];

  const cases = [
    {
      name: 'NEW + Clean + Low Risk',
      expectedQueue: 'autopublish_queue',
      res: evaluateAutopublishQualityGate({
        article: validArticle,
        references: specificRef,
        existingCatalog: existingArticles,
        contentDecision: 'NEW',
        searchIntent: 'Informational',
      }),
    },
    {
      name: 'UPDATE decision blocked from autopublish',
      expectedQueue: 'update_existing_queue',
      res: evaluateAutopublishQualityGate({
        article: validArticle,
        references: specificRef,
        existingCatalog: existingArticles,
        contentDecision: 'UPDATE',
        searchIntent: 'Informational',
      }),
    },
    {
      name: 'MERGE decision blocked from autopublish',
      expectedQueue: 'merge_planning_queue',
      res: evaluateAutopublishQualityGate({
        article: validArticle,
        references: specificRef,
        existingCatalog: existingArticles,
        contentDecision: 'MERGE',
        searchIntent: 'Informational',
      }),
    },
    {
      name: 'HOLD decision blocked from autopublish',
      expectedQueue: 'hold_manual_review',
      res: evaluateAutopublishQualityGate({
        article: validArticle,
        references: specificRef,
        existingCatalog: existingArticles,
        contentDecision: 'HOLD',
        searchIntent: 'Informational',
      }),
    },
    {
      name: 'Sensitive allergy topic without human review',
      expectedQueue: 'human_review_queue',
      res: evaluateAutopublishQualityGate({
        article: {
          ...validArticle,
          title: 'Cara Mengenalkan Alergen Makanan Saat MPASI dengan Aman',
          slug: 'cara-mengenalkan-alergen-makanan-mpasi-aman',
          focusKeyword: 'cara mengenalkan alergen makanan mpasi',
          category: 'Nutrisi Bayi',
        },
        references: specificRef,
        existingCatalog: existingArticles,
        contentDecision: 'NEW',
        searchIntent: 'Informational',
        humanReviewApproved: false,
      }),
    },
    {
      name: 'Homepage-only reference blocked',
      expectedQueue: 'human_review_queue',
      res: evaluateAutopublishQualityGate({
        article: {
          ...validArticle,
          category: 'Nutrisi Bayi',
          contentHtml: validArticle.contentHtml.replace('https://www.idai.or.id/artikel/klinik/asi/pemberian-makanan-pendamping-air-susu-ibu-mpasi', 'https://www.who.int/'),
        },
        references: homepageRef,
        existingCatalog: existingArticles,
        contentDecision: 'NEW',
        searchIntent: 'Informational',
      }),
    },
    {
      name: 'Unsupported product guarantee claim blocked',
      expectedQueue: 'human_review_queue',
      res: evaluateAutopublishQualityGate({
        article: {
          ...validArticle,
          contentHtml:
            validArticle.contentHtml.replace(
              '<h2>Langkah Praktis',
              '<p>Produk SobatBunda pasti mencegah stunting dan menaikkan berat badan secara instan.</p><h2>Langkah Praktis'
            ),
        },
        references: specificRef,
        existingCatalog: existingArticles,
        contentDecision: 'NEW',
        searchIntent: 'Informational',
      }),
    },
    {
      name: 'Placeholder content blocked',
      expectedQueue: 'revision_needed_queue',
      res: evaluateAutopublishQualityGate({
        article: {
          ...validArticle,
          contentHtml: validArticle.contentHtml.replace('<h2>Langkah Praktis', '<p>TBD [isi di sini]</p><h2>Langkah Praktis'),
        },
        references: specificRef,
        existingCatalog: existingArticles,
        contentDecision: 'NEW',
        searchIntent: 'Informational',
      }),
    },
    {
      name: 'Clickbait title blocked',
      expectedQueue: 'revision_needed_queue',
      res: evaluateAutopublishQualityGate({
        article: {
          ...validArticle,
          title: 'Rahasia Dokter yang Disembunyikan!! 100% Ampuh Agar Anak Makan',
        },
        references: specificRef,
        existingCatalog: existingArticles,
        contentDecision: 'NEW',
        searchIntent: 'Informational',
      }),
    },
  ];

  return cases.map((c) => ({
    name: c.name,
    expectedQueue: c.expectedQueue,
    actualQueue: c.res.routingQueue,
    canEnterAutopublishQueue: c.res.canEnterAutopublishQueue,
    passed: c.res.routingQueue === c.expectedQueue,
    blockingReasons: c.res.blockingReasons.slice(0, 3),
  }));
}

async function main() {
  if (CANDIDATE_100_KEYWORDS.length !== 100) {
    throw new Error(`Expected 100 candidates, got ${CANDIDATE_100_KEYWORDS.length}`);
  }

  const inventory = await fetchLiveInventory();
  const audit = auditKeywordCandidates(CANDIDATE_100_KEYWORDS, inventory.articles);
  const qgResults = runQualityGateTests(inventory.articles);

  const report = {
    simulationOnly: true,
    bulkPublishActivated: false,
    dataSource: inventory.source,
    sitemapUrlCount: inventory.sitemapUrlCount,
    inventoryAudit: {
      auditedAtIso: audit.inventoryAudit.auditedAtIso,
      totalPublishedArticles: audit.inventoryAudit.totalPublishedArticles,
      categoryDistribution: audit.inventoryAudit.categoryDistribution,
      protectedClustersCovered: audit.inventoryAudit.protectedClustersCovered,
      articlesMissingFocusKeyword: audit.inventoryAudit.articlesMissingFocusKeyword,
      cannibalizationPairsCount: audit.inventoryAudit.cannibalizationPairs.length,
      cannibalizationPairs: audit.inventoryAudit.cannibalizationPairs,
    },
    summary: audit.summary,
    qualityGateSimulation: qgResults,
    recommendations: audit.recommendations,
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(report, null, 2), 'utf-8');

  console.log('=== SOBATBUNDA SEO AUDIT SIMULATION (100 CANDIDATES, ZERO-MUTATION) ===');
  console.log('Source:', inventory.source, '| Sitemap URLs:', inventory.sitemapUrlCount);
  console.log('Actual published articles:', audit.inventoryAudit.totalPublishedArticles);
  console.log('Missing focusKeyword:', audit.inventoryAudit.articlesMissingFocusKeyword);
  console.log('Existing cannibalization pairs:', audit.inventoryAudit.cannibalizationPairs.length);
  console.log('\nCategory Distribution (Actual vs Target per 30 new):');
  for (const d of audit.inventoryAudit.categoryDistribution) {
    console.log(
      `  - ${d.category}: ${d.actualCount} (${d.actualPercent}%) | Target/30: ${d.targetPer30} (${d.targetPercent}%) | Gap: ${d.gapPer30 > 0 ? '+' : ''}${d.gapPer30}`
    );
  }
  console.log('\nDecision Summary (100 Candidates):', JSON.stringify(audit.summary.decisions));
  console.log('By Priority:', JSON.stringify(audit.summary.byPriority));
  console.log('By Intent:', JSON.stringify(audit.summary.byIntent));
  console.log('By Category (NEW only):', JSON.stringify(audit.summary.byCategoryNew));
  console.log('Human Review Required:', audit.summary.humanReviewRequiredCount);
  console.log('Validated vs Unvalidated:', audit.summary.validatedDataCount, '/', audit.summary.unvalidatedDataCount);
  console.log('Top Overlap Clusters:', JSON.stringify(audit.summary.topOverlapClusters));

  console.log('\nSample UPDATE:');
  for (const r of audit.recommendations.filter((x) => x.contentDecision === 'UPDATE').slice(0, 12)) {
    console.log(`  [UPDATE] ${r.primaryKeyword} -> ${r.recommendedDestinationUrl} (${r.cannibalizationRisk})`);
  }
  console.log('\nSample MERGE:');
  for (const r of audit.recommendations.filter((x) => x.contentDecision === 'MERGE').slice(0, 10)) {
    console.log(`  [MERGE] ${r.primaryKeyword} -> ${r.reasonForDecision}`);
  }
  console.log('\nSample HOLD:');
  for (const r of audit.recommendations.filter((x) => x.contentDecision === 'HOLD').slice(0, 12)) {
    console.log(`  [HOLD] ${r.primaryKeyword} [${r.searchIntent}] -> ${r.reasonForDecision}`);
  }
  console.log('\nTop 10 NEW (P1):');
  for (const r of audit.recommendations.filter((x) => x.contentDecision === 'NEW').slice(0, 10)) {
    console.log(`  [${r.priority}|${r.category}|${r.searchIntent}] ${r.primaryKeyword} (score=${r.strategicScore}, HR=${r.requiresHumanReview})`);
  }
  console.log('\nQuality Gate Simulation:');
  for (const q of qgResults) {
    console.log(`  ${q.passed ? 'PASS' : 'FAIL'} | ${q.name} -> ${q.actualQueue} (auto=${q.canEnterAutopublishQueue})`);
  }
  console.log('\nSaved full JSON report to:', OUTPUT_PATH);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
