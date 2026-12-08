import { productsData, type Product } from '../data/products';
import { bundlesData, type ProductBundle } from '../data/bundles';
import { sectionImages } from '../data/sectionImages';
import { fallbackArticlesData, type Article } from '../lib/articlesData';

export type EvidenceTier = 'verified' | 'conceptual' | 'pending';

export type PortfolioChapterId =
  | 'pendahuluan'
  | 'strategi'
  | 'konten-seo'
  | 'media-ekonomi'
  | 'refleksi-pengesahan';

export interface PortfolioChapterMeta {
  id: PortfolioChapterId;
  roman: string;
  label: string;
}

export const PORTFOLIO_CHAPTERS: PortfolioChapterMeta[] = [
  { id: 'pendahuluan', roman: 'I', label: 'Foundations & Audit' },
  { id: 'strategi', roman: 'II', label: 'Product & Funnel Strategy' },
  { id: 'konten-seo', roman: 'III', label: 'SEO & Editorial Engine' },
  { id: 'media-ekonomi', roman: 'IV', label: 'Paid Media, Live & Economics' },
  { id: 'refleksi-pengesahan', roman: 'V', label: 'Brand Extension & Approval' },
];

export interface SlideSurfaceTheme {
  bg: string;
  ink: string;
  mutedInk: string;
  border: string;
  accent: string;
  isDark: boolean;
}

export type SlideLayoutKind =
  | 'cover'
  | 'editorial'
  | 'exhibition'
  | 'diagram'
  | 'interactive-lab'
  | 'gallery'
  | 'approval';

export interface SlideDefinition {
  number: number;
  id: string;
  chapter: PortfolioChapterId;
  title: string;
  subtitle: string;
  theme: SlideSurfaceTheme;
  notes: string;
  narrativeSteps: number;
  stepLabels?: string[];
  layoutKind: SlideLayoutKind;
}

const THEME_CREAM: SlideSurfaceTheme = {
  bg: '#FFF7E8',
  ink: '#2B1B1B',
  mutedInk: 'rgba(43, 27, 27, 0.72)',
  border: 'rgba(107, 31, 43, 0.14)',
  accent: '#6B1F2B',
  isDark: false,
};

const THEME_PAPER: SlideSurfaceTheme = {
  bg: '#FFFDF8',
  ink: '#2B1B1B',
  mutedInk: 'rgba(43, 27, 27, 0.70)',
  border: 'rgba(43, 27, 27, 0.12)',
  accent: '#6B1F2B',
  isDark: false,
};

const THEME_SAND: SlideSurfaceTheme = {
  bg: '#F7EFE2',
  ink: '#2B1B1B',
  mutedInk: 'rgba(43, 27, 27, 0.74)',
  border: 'rgba(107, 31, 43, 0.14)',
  accent: '#6B1F2B',
  isDark: false,
};

const THEME_SKY: SlideSurfaceTheme = {
  bg: '#EAF7FC',
  ink: '#052C65',
  mutedInk: 'rgba(5, 44, 101, 0.74)',
  border: 'rgba(5, 44, 101, 0.14)',
  accent: '#052C65',
  isDark: false,
};

const THEME_BLUSH: SlideSurfaceTheme = {
  bg: '#FFF0F0',
  ink: '#4E151E',
  mutedInk: 'rgba(78, 21, 30, 0.74)',
  border: 'rgba(107, 31, 43, 0.15)',
  accent: '#6B1F2B',
  isDark: false,
};

const THEME_NAVY: SlideSurfaceTheme = {
  bg: '#052C65',
  ink: '#FFFDF8',
  mutedInk: 'rgba(255, 253, 248, 0.76)',
  border: 'rgba(188, 228, 244, 0.22)',
  accent: '#BCE4F4',
  isDark: true,
};

const THEME_BURGUNDY: SlideSurfaceTheme = {
  bg: '#6B1F2B',
  ink: '#FFFDF8',
  mutedInk: 'rgba(255, 253, 248, 0.78)',
  border: 'rgba(252, 196, 196, 0.24)',
  accent: '#FCC4C4',
  isDark: true,
};

export const PORTFOLIO_SLIDES: SlideDefinition[] = [
  {
    number: 1,
    id: 'slide-01',
    chapter: 'pendahuluan',
    title: 'Cover: Project Title & Agency Identity',
    subtitle: 'From a little spoon to a bigger story — Momacy MPASI to SobatBunda Ecosystem',
    theme: THEME_CREAM,
    notes: 'Identitas resmi proyek UAS Semester 5 STIE Surakarta (9 SKS terintegrasi).',
    narrativeSteps: 3,
    stepLabels: ['Judul & Identitas Merek', 'Komposisi Visual Dapur Bunda', 'Struktur 9 SKS & Mulai'],
    layoutKind: 'cover',
  },
  {
    number: 2,
    id: 'slide-02',
    chapter: 'pendahuluan',
    title: 'Executive Summary & 9 SKS Integration',
    subtitle: 'Bagaimana E-Commerce, Content Marketing Blog, dan Google Ads & Analytics saling mengunci',
    theme: THEME_PAPER,
    notes: 'Ringkasan strategi omnichannel dan pencapaian aset produksi terverifikasi.',
    narrativeSteps: 2,
    stepLabels: ['Tesis Integrasi 3 Mata Kuliah', 'Rincian Pilar & Kesiapan Audit'],
    layoutKind: 'diagram',
  },
  {
    number: 3,
    id: 'slide-03',
    chapter: 'pendahuluan',
    title: 'Agency Team Structure & 5-Role Matrix',
    subtitle: 'Pembagian tanggung jawab 5 peran inti serta tata kelola operasional mingguan',
    theme: THEME_SAND,
    notes: 'Slot nama dan NIM dibiarkan terbuka untuk pengisian resmi tim mahasiswa.',
    narrativeSteps: 3,
    stepLabels: ['Peran E-Commerce & Live', 'Peran Blog SEO & Analytics', 'Peran Creative Finance & Matriks'],
    layoutKind: 'editorial',
  },
  {
    number: 4,
    id: 'slide-04',
    chapter: 'pendahuluan',
    title: 'Brand Audit: Momacy Supplier & Legal Compliance',
    subtitle: 'Temuan pemilik usaha (Mas Angga), seleksi produk aman kirim, MAP, dan status legalitas',
    theme: THEME_PAPER,
    notes: 'Mendokumentasikan penolakan kategori frozen di TikTok Shop serta kebijakan anti-dumping.',
    narrativeSteps: 2,
    stepLabels: ['Temuan Lapangan & Seleksi 24 SKU', 'Kepatuhan MAP, Halal/P-IRT & PDKI'],
    layoutKind: 'editorial',
  },
  {
    number: 5,
    id: 'slide-05',
    chapter: 'strategi',
    title: '24-SKU Catalog, Pricing Matrix & MAP Explorer',
    subtitle: '10 varian Kremesan (80g & 125g) + 2 varian Abon (50g & 100g) beserta 6 Paket Bundling',
    theme: THEME_SKY,
    notes: 'Pameran produk interaktif membandingkan harga dasar Momacy vs ritel SobatBunda.',
    narrativeSteps: 1,
    layoutKind: 'exhibition',
  },
  {
    number: 6,
    id: 'slide-06',
    chapter: 'strategi',
    title: 'Target Audience Persona & MPASI Feeding Journey',
    subtitle: 'Memahami kecemasan Bunda pada fase pengenalan 6M+ hingga pejuang GTM 8–24M',
    theme: THEME_BLUSH,
    notes: 'Memisahkan kebutuhan gizi tervalidasi dari persona pemasaran konstruksi.',
    narrativeSteps: 3,
    stepLabels: ['Potret Dua Segmen Utama', 'Pain Points & Pertimbangan Beli', 'Pintu Masuk Produk & Target AOV'],
    layoutKind: 'editorial',
  },
  {
    number: 7,
    id: 'slide-07',
    chapter: 'strategi',
    title: 'Omnichannel Customer Journey & Funnel Architecture',
    subtitle: 'Alur dinamis TOFU–MOFU–BOFU–Retention lintas Blog, TikTok Live, Web Shop & WhatsApp',
    theme: THEME_PAPER,
    notes: 'Klik tahap funnel apa pun atau gunakan Next untuk menelusuri alur perjalanan Bunda.',
    narrativeSteps: 4,
    stepLabels: ['TOFU Discovery', 'MOFU Consideration', 'BOFU Conversion', 'Retention Loop'],
    layoutKind: 'diagram',
  },
  {
    number: 8,
    id: 'slide-08',
    chapter: 'strategi',
    title: 'Visual Concept: Brand Voice & Editorial Story',
    subtitle: 'Menyatukan kehangatan dapur rumah dengan kejelasan nutrisi tanpa menghakimi Bunda',
    theme: THEME_CREAM,
    notes: 'Transformasi gaya komunikasi konvensional menuju pendekatan empatik SobatBunda.',
    narrativeSteps: 2,
    stepLabels: ['Manifesto & Transformasi Bahasa', 'Galeri Fotografi Meja Makan'],
    layoutKind: 'gallery',
  },
  {
    number: 9,
    id: 'slide-09',
    chapter: 'konten-seo',
    title: 'SEO Keyword Research & Topic Clustering',
    subtitle: 'Pemetaan search intent 6M+ hingga GTM serta keterhubungan langsung ke 12 varian SKU',
    theme: THEME_SAND,
    notes: 'Klaster kata kunci terkurasi di codebase beserta kolom metrik Planner yang menanti unggahan.',
    narrativeSteps: 1,
    layoutKind: 'interactive-lab',
  },
  {
    number: 10,
    id: 'slide-10',
    chapter: 'konten-seo',
    title: 'Technical Foundation: Custom Stack & Measurement',
    subtitle: 'Arsitektur nyata React + Vite + Vercel + Notion + Gemini + Upstash Redis + GA4/GSC',
    theme: THEME_NAVY,
    notes: 'Eksplorasi hubungan sistem nyata tanpa menyingkap kredensial atau konfigurasi rahasia.',
    narrativeSteps: 2,
    stepLabels: ['Topologi Ekosistem Digital', 'Inspeksi Lapisan & Bukti Teknis'],
    layoutKind: 'diagram',
  },
  {
    number: 11,
    id: 'slide-11',
    chapter: 'konten-seo',
    title: 'Blog Strategy, Editorial Pillars & Autonomous QC',
    subtitle: 'Empat pilar konten MPASI dan animasi alur kerja editorial hibrida Notion + Gemini',
    theme: THEME_PAPER,
    notes: 'Menjelaskan editorial workflow otonom, perlindungan konkurensi arsip, & batas medis.',
    narrativeSteps: 3,
    stepLabels: ['4 Pilar Konten Editorial', 'Animasi Alur Naskah Hibrida', 'Safety Gate & Batasan Profesi Medis'],
    layoutKind: 'diagram',
  },
  {
    number: 12,
    id: 'slide-12',
    chapter: 'konten-seo',
    title: 'Blog Content Showcase: Published Editorial Anthology',
    subtitle: 'Katalog artikel aktual yang terverifikasi di sistem beserta tautan internal ke produk',
    theme: THEME_BLUSH,
    notes: 'Klik artikel untuk meninjau ringkasan, fokus keyword, dan skema internal link.',
    narrativeSteps: 1,
    layoutKind: 'gallery',
  },
  {
    number: 13,
    id: 'slide-13',
    chapter: 'konten-seo',
    title: 'Technical SEO, Internal Linking & Indexing Audit',
    subtitle: 'Verifikasi teknis sitemap, JSON-LD, prerendering HTML, serta status bukti Search Console',
    theme: THEME_CREAM,
    notes: 'Memisahkan fitur teknis yang sudah aktif dari bukti indeksasi Search Console yang tertunda.',
    narrativeSteps: 2,
    stepLabels: ['Proporsi Infrastruktur vs Bukti Live', 'Matriks Audit Technical SEO'],
    layoutKind: 'editorial',
  },
  {
    number: 14,
    id: 'slide-14',
    chapter: 'media-ekonomi',
    title: 'Paid Media Blueprint & Measurement Architecture',
    subtitle: 'Struktur kampanye Google & TikTok Ads, taksonomi UTM, serta pemisahan rencana vs eksekusi',
    theme: THEME_SKY,
    notes: 'Memisahkan tracking terpasang, blueprint iklan, simulasi, dan data realisasi yang masih menunggu.',
    narrativeSteps: 2,
    stepLabels: ['Arsitektur Kampanye & Atribusi UTM', 'Status Realisasi & Placeholder Ekspor'],
    layoutKind: 'diagram',
  },
  {
    number: 15,
    id: 'slide-15',
    chapter: 'media-ekonomi',
    title: 'TikTok Live Playbook & Analytics Telemetry',
    subtitle: 'Alur siaran 60 menit @sobatbunda.ofc, playbook keberatan Bunda, & transparansi metrik Live',
    theme: THEME_PAPER,
    notes: 'Memisahkan playbook terstruktur dan struktur data yang tersedia dari metrik live yang belum ada.',
    narrativeSteps: 3,
    stepLabels: ['Rundown Live 60 Menit', 'Objection Handling & Segmen Audiens', 'Observasi & Status Metrik Live'],
    layoutKind: 'interactive-lab',
  },
  {
    number: 16,
    id: 'slide-16',
    chapter: 'media-ekonomi',
    title: 'E-Commerce Channel Execution: Triad Storefront',
    subtitle: 'Sinergi SobatBunda Web Catalog, TikTok Shop, dan WhatsApp Bunda Care tanpa perang harga',
    theme: THEME_SAND,
    notes: 'Dokumentasi jalur checkout ganda serta antrean bukti Seller Center tim.',
    narrativeSteps: 2,
    stepLabels: ['Arsitektur Kepatuhan MAP Lintas Kanal', 'Detail Operasional Tiga Etalase'],
    layoutKind: 'editorial',
  },
  {
    number: 17,
    id: 'slide-17',
    chapter: 'media-ekonomi',
    title: 'Conversion Funnel & Campaign Metrics Integrity',
    subtitle: 'Definisi metrik lintas kanal beserta pemisahan ketat kesiapan sistem vs data empiris',
    theme: THEME_BURGUNDY,
    notes: 'Menjaga kejujuran akademik: nol angka konversi, GMV, atau ROAS fiktif.',
    narrativeSteps: 2,
    stepLabels: ['Kebijakan Integritas Data Empiris', 'Ledger Kesiapan vs Bukti Menunggu'],
    layoutKind: 'editorial',
  },
  {
    number: 18,
    id: 'slide-18',
    chapter: 'media-ekonomi',
    title: 'Unit Economics Waterfall & AOV/ROAS Simulator',
    subtitle: 'Visualisasi waterfall dinamis berbasis harga Momacy–SobatBunda & simulasi bundling Rp99k–162k',
    theme: THEME_PAPER,
    notes: 'Kalkulator sensitivitas interaktif untuk menguji kontribusi margin dan break-even ROAS.',
    narrativeSteps: 1,
    layoutKind: 'interactive-lab',
  },
  {
    number: 19,
    id: 'slide-19',
    chapter: 'refleksi-pengesahan',
    title: 'Creative Proof & Production Evidence Gallery',
    subtitle: 'Inventaris aset foto, komponen web, artikel terverifikasi, serta slot unggahan bukti tim',
    theme: THEME_SAND,
    notes: 'Klik aset mana pun untuk membuka pratinjau penuh di Evidence Viewer.',
    narrativeSteps: 1,
    layoutKind: 'gallery',
  },
  {
    number: 20,
    id: 'slide-20',
    chapter: 'refleksi-pengesahan',
    title: 'Challenges, Bottlenecks & Strategic Mitigations',
    subtitle: 'Evaluasi objektif lima hambatan utama di lapangan beserta langkah penyelesaiannya',
    theme: THEME_PAPER,
    notes: 'Mencakup solusi logistik frozen food, anti-dumping MAP, kepercayaan orang tua, dan beban konten.',
    narrativeSteps: 2,
    stepLabels: ['Tantangan Operasional & Harga (01–03)', 'Skala Editorial & Atribusi (04–05)'],
    layoutKind: 'editorial',
  },
  {
    number: 21,
    id: 'slide-21',
    chapter: 'refleksi-pengesahan',
    title: 'Brand Extension: Visual System & Packaging Concept',
    subtitle: 'Pameran identitas visual SobatBunda, spesimen tipografi, serta konsep pouch pasca-dropship',
    theme: THEME_BLUSH,
    notes: 'Memisahkan kemasan supplier Momacy saat ini dari konsep kemasan rebranding masa depan.',
    narrativeSteps: 1,
    layoutKind: 'exhibition',
  },
  {
    number: 22,
    id: 'slide-22',
    chapter: 'refleksi-pengesahan',
    title: 'Growth Roadmap: Q1–Q4 Post-UAS Scale Plan',
    subtitle: 'Tahapan 12 bulan pasca sidang: validasi data empiris, legalitas PDKI/BPOM, hingga maklon',
    theme: THEME_CREAM,
    notes: 'Peta jalan realistis bertahap yang mengaitkan evaluasi UAS dengan skala usaha nyata.',
    narrativeSteps: 2,
    stepLabels: ['Fase 1–2: Validasi & Legalitas', 'Fase 3–4: Skala Otomasi & Retensi'],
    layoutKind: 'diagram',
  },
  {
    number: 23,
    id: 'slide-23',
    chapter: 'refleksi-pengesahan',
    title: 'Closing Statement & Academic Approval Sheet',
    subtitle: 'Penutup presentasi & Lembar Pengesahan Resmi Portofolio Semester 5 — STIE Surakarta',
    theme: THEME_PAPER,
    notes: 'Dokumen pengesahan formal lengkap dengan nama dosen & pimpinan kampus serta tombol cetak.',
    narrativeSteps: 2,
    stepLabels: ['Pernyataan Penutup Presentasi', 'Lembar Pengesahan Resmi (Siap Cetak)'],
    layoutKind: 'approval',
  },
];

export const ACADEMIC_METADATA = {
  institution: 'Sekolah Tinggi Ilmu Ekonomi (STIE) Surakarta',
  shortInstitution: 'STIE Surakarta',
  program: 'S1 Manajemen — Konsentrasi Digital Marketing',
  academicYear: 'T.A. 2026/2027',
  semester: 'Semester 5 (Integrated 9 SKS UAS Case Study)',
  tagline: 'Be Better, Be Different, Be Champions',
  caseSubject: 'Momacy MPASI → Ekosistem Digital SobatBunda',
  domain: 'https://sobatbunda.vercel.app',
  courses: [
    {
      name: 'E-Commerce',
      sks: 3,
      lecturer: 'Aditya Liliyan, S.M.B., M.M.',
      focus: 'Katalog 24 SKU, kepatuhan MAP, TikTok Shop & Live Selling, Unit Economics',
    },
    {
      name: 'Content Marketing: Blog',
      sks: 3,
      lecturer: 'Satria Veriansyah Wiguna, S.Sn., M.M.',
      focus: 'Riset keyword, kalender editorial, artikel MPASI berreferensi IDAI/WHO, Technical SEO',
    },
    {
      name: 'Google Ads & Analytics',
      sks: 3,
      lecturer: 'Gilang Habib Azky Pratama H. P., S.Pd., M.M.',
      focus: 'Arsitektur pengukuran GA4/GSC/UTM, blueprint kampanye Ads, evaluasi funnel & ROAS',
    },
  ],
  approvers: {
    kaprodiLabel: 'Ketua Program Studi S1 Manajemen',
    kaprodiName: 'Juni Kristanto, S.M., M.M.',
    ketuaLabel: 'Ketua STIE Surakarta',
    ketuaName: 'Aditya Liliyan, S.M.B., M.M.',
    locationDatePlaceholder: 'Disahkan di Sukoharjo, [Tanggal / Bulan / 2027]',
  },
};

export interface TeamRoleSlot {
  no: string;
  role: string;
  memberNamePlaceholder: string;
  nimPlaceholder: string;
  primaryCourses: string;
  deliverables: string[];
  weeklyRhythm: string;
}

export const AGENCY_ROLES: TeamRoleSlot[] = [
  {
    no: '01',
    role: 'E-Commerce Lead',
    memberNamePlaceholder: '[Nama Mahasiswa 1 — Menunggu Pengisian]',
    nimPlaceholder: '[NIM]',
    primaryCourses: 'E-Commerce (3 SKS)',
    deliverables: [
      'Sinkronisasi katalog 24 SKU (10 Kremesan + 2 Abon) & 6 Paket Bundling',
      'Penjagaan harga sesuai Anti-Dumping MAP Momacy',
      'Operasional Seller Center & pemenuhan direct-fulfillment',
    ],
    weeklyRhythm: 'Audit stok & harga harian + rekap pesanan mingguan',
  },
  {
    no: '02',
    role: 'TikTok Live Host & CS',
    memberNamePlaceholder: '[Nama Mahasiswa 2 — Menunggu Pengisian]',
    nimPlaceholder: '[NIM]',
    primaryCourses: 'E-Commerce · Communication',
    deliverables: [
      'Eksekusi sesi TikTok Live @sobatbunda.ofc dengan demo tekstur',
      'Penanganan keberatan Bunda (harga, usia 6M+, MSG/pengawet)',
      'Layanan konsultasi & repeat order via WhatsApp Bunda Care',
    ],
    weeklyRhythm: 'Jadwal siaran live terstruktur + respon chat H+0',
  },
  {
    no: '03',
    role: 'Blog & SEO Lead',
    memberNamePlaceholder: '[Nama Mahasiswa 3 — Menunggu Pengisian]',
    nimPlaceholder: '[NIM]',
    primaryCourses: 'Content Marketing: Blog (3 SKS)',
    deliverables: [
      'Kurasi antrean kata kunci 6M+, GTM, BB Booster, Zat Besi & DHA',
      'Produksi & penyuntingan artikel MPASI berstandar referensi IDAI/WHO',
      'Optimasi struktur H2/H3, Schema.org BlogPosting, & internal link ke SKU',
    ],
    weeklyRhythm: 'Siklus publikasi harian 08.00 WIB + audit tautan mingguan',
  },
  {
    no: '04',
    role: 'Google Ads & Analytics',
    memberNamePlaceholder: '[Nama Mahasiswa 4 — Menunggu Pengisian]',
    nimPlaceholder: '[NIM]',
    primaryCourses: 'Google Ads & Analytics (3 SKS)',
    deliverables: [
      'Implementasi event tracking GA4 (item list, select item, interactive tools)',
      'Konfigurasi taksonomi UTM lintas Blog, TikTok, dan Iklan Berbayar',
      'Perancangan Ad Group Search & evaluasi CTR, CPC, serta break-even ROAS',
    ],
    weeklyRhythm: 'Pemantauan indeks GSC & laporan funnel atribusi mingguan',
  },
  {
    no: '05',
    role: 'Creative, Rebranding & Finance',
    memberNamePlaceholder: '[Nama Mahasiswa 5 — Menunggu Pengisian]',
    nimPlaceholder: '[NIM]',
    primaryCourses: 'Lintas 3 Mata Kuliah',
    deliverables: [
      'Pengembangan identitas merek SobatBunda (logo, warna, ilustrasi, foto)',
      'Desain konsep kemasan pouch masa depan (fase pasca-dropship)',
      'Pemodelan unit economics, simulasi margin bundling, & dokumentasi bukti',
    ],
    weeklyRhythm: 'Kontrol konsistensi visual & rekonsiliasi margin akhir pekan',
  },
];

export interface SupplierComparisonItem {
  slug: string;
  name: string;
  variantLabel: string;
  category: 'kremesan' | 'abon';
  ageRange: string;
  momacySmallPrice: number;
  momacyLargePrice: number;
  smallWeight: string;
  largeWeight: string;
  sobatSmallPrice: number;
  sobatLargePrice: number;
  proteinHighlight: string;
  keyBenefit: string;
  shortDescription: string;
  servingSuggestion: string;
  image: string;
  gallery: string[];
  nutritionSummary: {
    energyKcal: number;
    proteinGram: number;
    sodiumMg: number;
    ironPercentAKG: number;
  };
}

const MOMACY_SUPPLIER_PRICES: Record<string, { small: number; large: number }> = {
  'kremesan-ikan-gabus': { small: 25000, large: 37000 },
  'kremesan-bebek': { small: 27000, large: 37000 },
  'kremesan-otak-sapi': { small: 27000, large: 38000 },
  'kremesan-hati-ayam': { small: 27000, large: 38000 },
  'kremesan-ikan-lele': { small: 25000, large: 37000 },
  'kremesan-ayam-kampung': { small: 27000, large: 37000 },
  'kremesan-ikan-tenggiri': { small: 25000, large: 37000 },
  'kremesan-ikan-kembung': { small: 25000, large: 37000 },
  'kremesan-teri-nasi': { small: 25000, large: 37000 },
  'kremesan-daging-sapi': { small: 27000, large: 38000 },
  'abon-ayam': { small: 32000, large: 60000 },
  'abon-ikan-lele': { small: 32000, large: 60000 },
};

export function getCatalogComparisonRows(): SupplierComparisonItem[] {
  return productsData.map((prod: Product) => {
    const sup = MOMACY_SUPPLIER_PRICES[prod.slug] || { small: 25000, large: 37000 };
    const opt0 = prod.weightOptions[0];
    const opt1 = prod.weightOptions[1];
    return {
      slug: prod.slug,
      name: prod.name,
      variantLabel: prod.variantLabel,
      category: prod.category,
      ageRange: prod.ageRange,
      momacySmallPrice: sup.small,
      momacyLargePrice: sup.large,
      smallWeight: opt0?.label || (prod.category === 'abon' ? '50g' : '80g'),
      largeWeight: opt1?.label || (prod.category === 'abon' ? '100g' : '125g'),
      sobatSmallPrice: opt0?.price || prod.price,
      sobatLargePrice: opt1?.price || prod.price,
      proteinHighlight: prod.nutritionFacts.keyNutrients[0] || 'Protein Hewani Alami',
      keyBenefit: prod.nutritionFacts.benefitSummary || prod.shortDescription,
      shortDescription: prod.shortDescription,
      servingSuggestion: prod.servingSuggestion,
      image: prod.image,
      gallery: prod.gallery?.length ? prod.gallery : [prod.image],
      nutritionSummary: {
        energyKcal: prod.nutritionFacts.energyKcal,
        proteinGram: prod.nutritionFacts.proteinGram,
        sodiumMg: prod.nutritionFacts.sodiumMg,
        ironPercentAKG: prod.nutritionFacts.ironPercentAKG,
      },
    };
  });
}

export function getVerifiedBundleRows(): ProductBundle[] {
  return bundlesData;
}

export function getVerifiedArticlePortfolio(liveArticles?: Article[]): Article[] {
  const source = liveArticles && liveArticles.length > 0 ? liveArticles : fallbackArticlesData;
  return source.filter((a) => !a.status || a.status.toLowerCase() === 'published' || a.status.toLowerCase() === 'done');
}

export interface KeywordClusterRow {
  focusKeyword: string;
  category: string;
  intent: 'informational' | 'how-to' | 'recipe' | 'commercial-investigation';
  targetAge: string;
  suggestedProduct: string;
  linkedStatus: 'Published Article Ready' | 'Queued Strategy';
  keywordPlannerMetrics: string;
}

export const PORTFOLIO_KEYWORD_MATRIX: KeywordClusterRow[] = [
  {
    focusKeyword: 'jadwal makan mpasi bayi 6 sampai 12 bulan sesuai feeding rules',
    category: 'Tips Bunda',
    intent: 'how-to',
    targetAge: '6–12M',
    suggestedProduct: 'Abon Ayam Kampung & Kremesan Daging Sapi',
    linkedStatus: 'Published Article Ready',
    keywordPlannerMetrics: 'Volume/CPC: Menunggu ekspor Google Keyword Planner',
  },
  {
    focusKeyword: 'makanan tinggi zat besi mencegah anemia bayi 6-12 bulan',
    category: 'Nutrisi Bayi',
    intent: 'informational',
    targetAge: '6–12M',
    suggestedProduct: 'Kremesan Hati Ayam',
    linkedStatus: 'Published Article Ready',
    keywordPlannerMetrics: 'Volume/CPC: Menunggu ekspor Google Keyword Planner',
  },
  {
    focusKeyword: 'cara menaikkan tekstur mpasi 8 bulan agar bayi tidak tersedak',
    category: 'Tips Bunda',
    intent: 'how-to',
    targetAge: '8M+',
    suggestedProduct: 'Kremesan Ayam Kampung & Ikan Kembung',
    linkedStatus: 'Published Article Ready',
    keywordPlannerMetrics: 'Volume/CPC: Menunggu ekspor Google Keyword Planner',
  },
  {
    focusKeyword: 'menu mpasi 6 bulan pertama penambah berat badan',
    category: 'Resep MPASI',
    intent: 'recipe',
    targetAge: '6M+',
    suggestedProduct: 'Abon Ayam Kampung & Abon Ikan Lele',
    linkedStatus: 'Published Article Ready',
    keywordPlannerMetrics: 'Volume/CPC: Menunggu ekspor Google Keyword Planner',
  },
  {
    focusKeyword: 'resep bubur gurih ikan kembung santan bb booster',
    category: 'Resep MPASI',
    intent: 'recipe',
    targetAge: '6M–8M+',
    suggestedProduct: 'Kremesan Ikan Kembung',
    linkedStatus: 'Published Article Ready',
    keywordPlannerMetrics: 'Volume/CPC: Menunggu ekspor Google Keyword Planner',
  },
  {
    focusKeyword: 'manfaat albumin ikan gabus dan kalsium teri nasi bayi',
    category: 'Nutrisi Bayi',
    intent: 'informational',
    targetAge: '8M+',
    suggestedProduct: 'Kremesan Ikan Gabus & Teri Nasi',
    linkedStatus: 'Published Article Ready',
    keywordPlannerMetrics: 'Volume/CPC: Menunggu ekspor Google Keyword Planner',
  },
  {
    focusKeyword: 'cara mengatasi anak gtm tanpa stres dan marah',
    category: 'Tips Bunda',
    intent: 'how-to',
    targetAge: '8–24M',
    suggestedProduct: 'Kremesan Hati Ayam & Bebek',
    linkedStatus: 'Published Article Ready',
    keywordPlannerMetrics: 'Volume/CPC: Menunggu ekspor Google Keyword Planner',
  },
  {
    focusKeyword: 'perbedaan tekstur abon bayi 6 bulan dan kremesan bayi 8 bulan',
    category: 'Produk SobatBunda',
    intent: 'commercial-investigation',
    targetAge: '6M–8M+',
    suggestedProduct: 'Bundling Duo Abon + Kremesan',
    linkedStatus: 'Published Article Ready',
    keywordPlannerMetrics: 'Volume/CPC: Menunggu ekspor Google Keyword Planner',
  },
  {
    focusKeyword: 'manfaat otak sapi untuk kecerdasan dan berat badan bayi',
    category: 'Nutrisi Bayi',
    intent: 'informational',
    targetAge: '8M+',
    suggestedProduct: 'Kremesan Otak Sapi',
    linkedStatus: 'Queued Strategy',
    keywordPlannerMetrics: 'Volume/CPC: Menunggu ekspor Google Keyword Planner',
  },
  {
    focusKeyword: 'panduan memilih abon bayi mpasi aman sejak usia 6 bulan',
    category: 'Produk SobatBunda',
    intent: 'commercial-investigation',
    targetAge: '6M+',
    suggestedProduct: 'Abon Ayam Kampung & Ikan Lele',
    linkedStatus: 'Queued Strategy',
    keywordPlannerMetrics: 'Volume/CPC: Menunggu ekspor Google Keyword Planner',
  },
];

export interface EvidenceGalleryItem {
  id: string;
  title: string;
  category: string;
  status: EvidenceTier;
  summary: string;
  image?: string;
  detailText: string;
}

export const EVIDENCE_GALLERY_ITEMS: EvidenceGalleryItem[] = [
  {
    id: 'ev-hero',
    title: 'SobatBunda Storefront & Hero Storytelling',
    category: 'Web E-Commerce UI',
    status: 'verified',
    image: sectionImages.heroBaby,
    summary: 'Halaman utama empatik dengan navigasi kategori 6M+ & 8M+ serta Dual Checkout.',
    detailText:
      'Terverifikasi di repositori produksi (src/components/views/HomeView.tsx & src/assets/images/hero-ibu-suapi-bayi.jpg). Menghubungkan storytelling ibu menyuapi bayi ke katalog 12 varian SKU.',
  },
  {
    id: 'ev-catalog',
    title: 'Katalog 12 Varian / 24 SKU & Paket Bundling 15%',
    category: 'Katalog & MAP',
    status: 'verified',
    image: sectionImages.paketBundlingShowcase,
    summary: 'Seluruh produk kering terdaftar dengan tabel gizi per 10g dan opsi berat ganda.',
    detailText:
      'Terverifikasi di src/data/products.ts & src/data/bundles.ts. Harga satuan mematuhi Anti-Dumping MAP (>= harga Momacy) sementara penghematan 14–15% dikunci di 6 Paket Bundling.',
  },
  {
    id: 'ev-momen',
    title: 'Aset Fotografi Momen Makan Keluarga',
    category: 'Creative Production',
    status: 'verified',
    image: sectionImages.momenKecil[0],
    summary: 'Seri foto editorial meja makan untuk membangun kepercayaan orang tua.',
    detailText:
      'Terverifikasi dalam bundel aset src/assets/images/ (momen-makan-bayi-1..3 & momen-makan-keluarga). Digunakan untuk menghindari kesan produk generik.',
  },
  {
    id: 'ev-kitchen',
    title: 'Editorial Standar Dapur 0% MSG & Penirisan Minyak',
    category: 'Brand Philosophy',
    status: 'verified',
    image: sectionImages.editorialKitchen,
    summary: 'Dokumentasi visual komitmen bahan alami, penirisan oil-spinner, & tanpa pengawet.',
    detailText:
      'Terverifikasi pada halaman /filosofi dan /yang-kami-lakukan sebagai fondasi edukasi sebelum transaksi.',
  },
  {
    id: 'ev-gsc-ads',
    title: 'Ekspor Dasbor Google Ads, GA4 & Search Console',
    category: 'Analytics Evidence',
    status: 'pending',
    summary: 'Slot unggahan tangkapan layar metrik aktual (CTR, CPC, Impressions, Session, ROAS).',
    detailText:
      'Evidence Pending — Tim Google Ads & Analytics perlu mengunggah tangkapan layar ekspor Google Search Console (Indexing Coverage), properti GA4 (G-Measurement ID), serta laporan spend kampanye Ads resmi sebelum sidang.',
  },
  {
    id: 'ev-tiktok-live',
    title: 'Rekapan TikTok Live Center, Seller Center & Video Reels',
    category: 'Live & Social Commerce',
    status: 'pending',
    summary: 'Slot unggahan tautan Drive video pendek, GMV Seller Center, & durasi tonton Live.',
    detailText:
      'Evidence Pending — Tim TikTok Live Host & E-Commerce Lead perlu melampirkan ekspor TikTok Live Center, pesanan Seller Center, dan bukti otentik sertifikat P-IRT/Halal Momacy.',
  },
];
