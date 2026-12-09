import { productsData, type Product } from '../data/products';
import { bundlesData, type ProductBundle } from '../data/bundles';
import { sectionImages } from '../data/sectionImages';
import { productImages } from '../data/productImages';
import { fallbackArticlesData, type Article } from '../lib/articlesData';
import { siteConfig } from '../data/siteConfig';
import heroBundaBayiImg from '../assets/images/hero-bunda-bayi.jpg';

export type EvidenceTier = 'verified' | 'conceptual' | 'pending';

export type PortfolioChapterId =
  | 'pendahuluan'
  | 'strategi'
  | 'konten-seo'
  | 'media-ekonomi'
  | 'refleksi-pengesahan';

export type KeynoteSurface = 'cream' | 'pink' | 'blue' | 'navy' | 'wine';

export type SceneTransitionName =
  | 'fadeScene'
  | 'splitCurtain'
  | 'curtain'
  | 'slideUpReveal'
  | 'documentUnfold'
  | 'iris'
  | 'splitWipe'
  | 'pathTrace'
  | 'maskCurtain'
  | 'constellation'
  | 'layerAssemble'
  | 'diagonal'
  | 'pageTurn'
  | 'scanSweep'
  | 'directionalSlide'
  | 'verticalPush'
  | 'deviceChoreo'
  | 'verticalPushOut'
  | 'waterfallRise'
  | 'filmstrip'
  | 'beforeAfter'
  | 'perspectiveFlip'
  | 'timelineTrace'
  | 'paperUnfold'
  | 'photoShutter';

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

export interface SlideDefinition {
  number: number;
  id: string;
  chapter: PortfolioChapterId;
  kicker: string;
  shortTitle: string;
  headline: string;
  subtitleId: string;
  surface: KeynoteSurface;
  isDark: boolean;
  transition: SceneTransitionName;
  presenterNotes: string[];
  thumbImage?: string;
}

export const KEYNOTE_ASSETS = {
  heroBundaBayi: heroBundaBayiImg,
  heroBanner: sectionImages.heroBanner,
  heroBaby: sectionImages.heroBaby,
  editorialKitchen: sectionImages.editorialKitchen,
  paketBundlingShowcase: sectionImages.paketBundlingShowcase,
  bikinWaktuMakanSeru: sectionImages.bikinWaktuMakanSeru,
  kremesanPack: sectionImages.kremesanPack,
  abonPack: sectionImages.abonPack,
  momenKecil: sectionImages.momenKecil,
  featuredProducts: [
    {
      slug: 'kremesan-ikan-kembung',
      title: 'Ikan Kembung',
      tag: 'KREMESAN 8M+',
      weight: '80 g',
      priceText: 'Rp38.000',
      image: productImages['kremesan-ikan-kembung']?.[0] || sectionImages.kategoriKremesan,
    },
    {
      slug: 'kremesan-hati-ayam',
      title: 'Hati Ayam',
      tag: 'KREMESAN 8M+',
      weight: '80 g',
      priceText: 'Rp39.000',
      image: productImages['kremesan-hati-ayam']?.[0] || sectionImages.kategoriKremesan,
    },
    {
      slug: 'kremesan-daging-sapi',
      title: 'Daging Sapi',
      tag: 'KREMESAN 8M+',
      weight: '80 g',
      priceText: 'Rp42.000',
      image: productImages['kremesan-daging-sapi']?.[0] || sectionImages.kategoriKremesan,
    },
  ],
};

export const TIKTOK_LIVE_RECAP = {
  period: '27 Sep – 25 Nov 2026',
  totalLikes: 30828,
  sessions: 8,
  maleAudiencePercent: 69,
  disclaimer:
    'Data rekap tim periode 27 September–25 November 2026 merupakan metrik engagement (interaksi), bukan angka penjualan, GMV, atau konversi pembelian.',
};

export const PORTFOLIO_SLIDES: SlideDefinition[] = [
  {
    number: 1,
    id: 'slide-01',
    chapter: 'pendahuluan',
    kicker: 'An integrated digital marketing project',
    shortTitle: 'Opening',
    headline: 'From a little spoon to a bigger story.',
    subtitleId: 'Merangkai bisnis, cerita, dan teknologi dalam satu pengalaman.',
    surface: 'cream',
    isDark: false,
    transition: 'fadeScene',
    thumbImage: heroBundaBayiImg,
    presenterNotes: [
      'Proyek UAS Semester 5 STIE Surakarta (9 SKS terintegrasi) yang memadukan E-Commerce (3 SKS — Aditya Liliyan, S.M.B., M.M.), Content Marketing: Blog (3 SKS — Satria Veriansyah Wiguna, S.Sn., M.M.), dan Google Ads & Analytics (3 SKS — Gilang Habib Azky Pratama H. P., S.Pd., M.M.).',
      'Studi kasus: transformasi dropship produk kering Momacy MPASI (24 SKU) menjadi ekosistem merek empatik SobatBunda.',
      'Tim penyusun (5 mahasiswa: Yanuar, Maria, Cindy, Oni, dan Monica) diperkenalkan pada Slide 02, dokumentasi proses pada Slide 03, ekosistem digital pada Slide 04, dan kurasi produk pada Slide 05.',
    ],
  },
  {
    number: 2,
    id: 'slide-02',
    chapter: 'pendahuluan',
    kicker: 'MEET THE TEAM',
    shortTitle: 'Meet the team',
    headline: 'The people behind the spoon.',
    subtitleId: 'Different minds. One shared vision.',
    surface: 'blue',
    isDark: false,
    transition: 'splitCurtain',
    presenterNotes: [
      'Memperkenalkan lima anggota tim mahasiswa S1 Manajemen Konsentrasi Digital Marketing STIE Surakarta (proyek terpadu 3 mata kuliah, 9 SKS): Yanuar Ami Samodro (24120122), Maria Anggraini (24110133), Cindy Puspita Magdalena (24120077), Oni Simus Setyawan (24120125), dan Monica Kristy Damayanti (24110073).',
      'Klik karakter mana saja untuk membuka Profile Spotlight yang memisahkan tegas antara aktivitas yang sudah terealisasi di ekosistem SobatBunda dengan tanggung jawab yang direncanakan.',
    ],
  },
  {
    number: 3,
    id: 'slide-03',
    chapter: 'pendahuluan',
    kicker: 'BEHIND THE SCENES',
    shortTitle: 'Behind the scenes',
    headline: 'Behind every little moment.',
    subtitleId: 'Little moments. Big memories.',
    surface: 'cream',
    isDark: false,
    transition: 'splitWipe',
    presenterNotes: [
      'Menampilkan 12 slot dokumentasi perjalanan tim di balik layar: kerja kelompok lintas mata kuliah, persiapan TikTok Live, pemotretan produk, serta sesi brainstorming.',
      'Saat ini 12 slot masih menggunakan placeholder editorial jujur agar tidak memalsukan bukti kegiatan; foto aktual dapat diganti lewat BEHIND_THE_SCENES_ITEMS di portfolioData.ts.',
      'Klik foto mana saja pada mozaik untuk menjeda transformasi kisi secara otomatis dan memeriksanya di Lightbox.',
    ],
  },
  {
    number: 4,
    id: 'slide-04',
    chapter: 'pendahuluan',
    kicker: 'OUR DIGITAL ECOSYSTEM',
    shortTitle: 'Digital ecosystem',
    headline: 'One brand. Many touchpoints.',
    subtitleId: 'Sorotan interaktif lintas kanal: TikTok Shop, TikTok, Blog Edukasi, dan kolaborasi Google Drive.',
    surface: 'navy',
    isDark: true,
    transition: 'iris',
    presenterNotes: [
      'Klik masing-masing kanal di panel kiri untuk memindahkan sorotan panggung (spotlight) beserta bingkai mockup perangkatnya secara manual—presenter memegang kendali penuh tanpa pergantian otomatis.',
      'TikTok Shop menampilkan etalase produk terverifikasi; TikTok menggunakan embed resmi atau thumbnail fallback aman; Blog Edukasi menarik artikel terbaru langsung dari feed aplikasi.',
      'Kanal Google Drive bersifat opsional dan hanya menampilkan pratinjau folder apabila URL kolaborasi telah diisi pada DIGITAL_ECOSYSTEM_CHANNELS sambil tetap menghormati izin akses dokumen.',
    ],
  },
  {
    number: 5,
    id: 'slide-05',
    chapter: 'pendahuluan',
    kicker: 'PRODUCT, LEGALITY & PRICING',
    shortTitle: 'Product dossier',
    headline: 'Small products. Smart decisions.',
    subtitleId: 'Katalog 12 varian / 24 SKU kering Momacy dalam audit produk, legalitas, dan harga MAP.',
    surface: 'blue',
    isDark: false,
    transition: 'documentUnfold',
    thumbImage: sectionImages.paketBundling,
    presenterNotes: [
      '01 Product — Wawancara mitra produsen Momacy MPASI (Mas Angga) mengunci model Dropship Direct-Fulfillment langsung dari dapur produsen. Kategori frozen food dieliminasi karena ditolak kebijakan pengiriman reguler TikTok Shop (risiko rantai dingin), sehingga dipilih 24 SKU kering stabil suhu ruang (10 varian Kremesan 8M+ & 2 Abon 6M+) dengan 3 USP inti: 100% protein hewani asli, tanpa MSG sintetis & pengawet, serta tekstur bertahap sesuai usia.',
      '02 Legality — Memisahkan tegas kepatuhan yang sudah berjalan (kebijakan kering marketplace & pagar Anti-Dumping MAP) dari berkas yang masih berstatus Menunggu Lampiran (foto kemasan P-IRT/Halal resmi Momacy sesuai brief UMKM) dan Belum Terdaftar (skrining merek SobatBunda di PDKI Kelas 29 & 30). Tim tidak pernah mengklaim nomor registrasi yang belum terlampir.',
      '03 Pricing — Harga Supplier Resmi (HPP Momacy: Kremesan Rp25rb–38rb, Abon Rp32rb–60rb) dipisahkan tegas dari Harga Ritel Terverifikasi SobatBunda (Kremesan Rp37rb–55rb, Abon Rp38rb–68rb) yang patuh batas minimum Anti-Dumping MAP, serta Simulasi Spread Margin Kotor (belum dipotong admin platform, kemasan pengiriman, promo, dan iklan). Insentif harga diberikan melalui 6 Paket Bundling hemat 14–15%.',
    ],
  },
  {
    number: 6,
    id: 'slide-06',
    chapter: 'strategi',
    kicker: 'THE SOBATBUNDA COLLECTION',
    shortTitle: 'Product exhibition',
    headline: 'Little jars. Big choices.',
    subtitleId: '12 varian. 24 SKU. Dua pilihan ukuran.',
    surface: 'blue',
    isDark: false,
    transition: 'iris',
    thumbImage: productImages['kremesan-hati-ayam']?.[0] || sectionImages.kategoriKremesan,
    presenterNotes: [
      'Entry SKU: Abon Ayam Kampung & Abon Ikan Lele 50g (6M+, Rp38.000) serta Kremesan Ayam Kampung & Ikan Lele 80g (8M+, Rp37.000) menjadi pintu masuk aman bagi Bunda pemula tanpa hambatan harga tinggi.',
      'Hero SKU: Kremesan Ikan Kembung (Rp38rb/54rb), Hati Ayam (Rp39rb/56rb), Daging Sapi (Rp42rb/59rb), dan Otak Sapi (Rp43rb/61rb) menggerakkan pencarian edukasi Omega-3, zat besi & BB booster dengan margin kotor 30,8%–37,7% (tertinggi Ikan Gabus 41,9%).',
      'Kepatuhan MAP & Strategi Bundling: seluruh 24 SKU eceran terkunci >= harga minimum resmi produsen Momacy (Anti-Dumping MAP). Insentif hemat 14–15% hanya diberikan melalui 6 Paket Bundling 3 varian (Rp99.000–Rp162.000) untuk menaikkan AOV. Klik varian mana saja di rak untuk meninjau harga supplier, harga jual, selisih, dan margin kotor sebelum biaya operasional.',
    ],
  },
  {
    number: 7,
    id: 'slide-07',
    chapter: 'strategi',
    kicker: 'MEET OUR AUDIENCE',
    shortTitle: 'Buyer persona',
    headline: 'Different days. Same love.',
    subtitleId: 'Hipotesis representatif Sari (Working Mom, 27) dan Zahra (Stay-at-Home Mom, 40) sebagai acuan komunikasi MPASI.',
    surface: 'cream',
    isDark: false,
    transition: 'splitWipe',
    thumbImage: sectionImages.bikinWaktuMakanSeru,
    presenterNotes: [
      'Label Metodologis: Sari (27) dan Zahra (40) adalah hipotesis representatif strategi pemasaran (bukan responden survei lapangan terverifikasi). Kebutuhan perkembangan tekstur & zat besi merujuk pedoman IDAI/WHO.',
      'Sari, 27 tahun (The Working Mom · Baby Blue): bayi 6–12 bulan, pagi hari sempit sebelum kerja, mencari ulasan & tabel gizi via Google/TikTok malam hari, khawatir pengawet & tersedak → diarahkan ke Entry SKU Abon Ayam & Abon Ikan Lele (6M+, Rp38.000–Rp68.000) & Dual Checkout WhatsApp.',
      'Zahra, 40 tahun (The Stay-at-Home Mom · Pink Salmon): anak 8–24 bulan+ dalam fase GTM & bosan menu berulang, aktif bertanya di komunitas parenting WA & TikTok Live, memprioritaskan keamanan pangan → diarahkan ke Paket Bundling 3 Varian Kremesan (8M+, Rp99.000–Rp162.000) & ambang Free Ongkir ≥ Rp120.000.',
    ],
  },
  {
    number: 8,
    id: 'slide-08',
    chapter: 'strategi',
    kicker: 'THE CUSTOMER JOURNEY',
    shortTitle: 'Customer journey',
    headline: 'From curious to loyal.',
    subtitleId: 'Peta perjalanan Bunda lintas Search, Edukasi MPASI, TikTok Shop & LIVE — memisahkan fondasi aktif dan strategi terencana.',
    surface: 'cream',
    isDark: false,
    transition: 'pathTrace',
    presenterNotes: [
      '01 — Discover (TOFU · Awareness): Search Intent mencari ide variasi menu MPASI. Blog & SEO aktif melalui edukasi GTM & variasi lauk; Google Search Ads edukasi & pemantauan GSC impressions merupakan skema lanjutan; TikTok konten edukasi & jadwal LIVE menarik Views & New Users (metrik pemantauan, bukan klaim realisasi).',
      '02 — Explore (MOFU · Interest): Search Intent membandingkan komposisi dan label produk. Blog & SEO mengenalkan varian, komposisi, & cara memeriksa izin; GA4 engagement & klik CTA sudah memiliki hook pelacakan aktif, sementara demo tekstur & FAQ LIVE menargetkan Watch Time & CTR.',
      '03 — Shop (BOFU · Action): Search Intent mencari varian dan paket hemat. Blog & SEO menyisipkan CTA ke katalog/TikTok Shop; High-intent Search Ads & evaluasi CPA bersifat rencana kampanye, sedangkan Pin SKU, bundling hemat, & voucher LIVE menargetkan CVR, Orders & ROAS.',
      '04 — Return (Retention · Repeat): Search Intent restock & mencoba varian lain. Blog & SEO menginspirasi ide sajian 10 varian Kremesan; returning visitors/CPA & repeat order lewat ulasan jujur ditujukan untuk menjaga Repeat Order & Rating.',
    ],
  },
  {
    number: 9,
    id: 'slide-09',
    chapter: 'strategi',
    kicker: 'STOREFRONT & CATALOG OPTIMIZATION',
    shortTitle: 'Storefront Lab',
    headline: 'Built to be discovered.',
    subtitleId: 'Demonstrasi optimasi etalase @sobatbunda.ofc pada struktur judul kata kunci, kejelasan informasi aman, dan peran SKU utama.',
    surface: 'pink',
    isDark: false,
    transition: 'deviceChoreo',
    presenterNotes: [
      '01 Discoverability: struktur judul listing Kremesan Otak Sapi 125g menggabungkan Merek (Momacy) + Jenis Produk (Kremesan Bayi MPASI) + Varian (Otak Sapi) + Ukuran (125g) agar tertangkap pencarian Bunda.',
      '02 Product Trust: deskripsi etalase memisahkan usia pakai (8M+), komposisi utama, alergen telur, berat bersih, cara penyimpanan suhu ruang, dan batas konsumsi 30 hari pasca-buka — tanpa mencantumkan nomor P-IRT/Halal sebelum foto bukti segel fisik terlampir.',
      '03 Hero Products: menyorot Otak Sapi 125g (Hero Product), Ayam Kampung 125g (Working Mom Segment), dan Ikan Gabus 80g (Entry Product).',
      'Catatan Integrasi Teknis: TikTok Shop tidak menyediakan iframe/widget embed storefront checkout resmi pihak ketiga, sehingga demo etalase ditampilkan sebagai visualisasi katalog interaktif. Pengguna dapat beralih ke tab Profil TikTok di dalam smartphone untuk memuat official TikTok creator profile embed (@sobatbunda.ofc) dengan fallback stabil atau membuka Visit Our TikTok Shop secara langsung.',
    ],
  },
  {
    number: 10,
    id: 'slide-10',
    chapter: 'strategi',
    kicker: '02D / Brand voice & storytelling',
    shortTitle: 'Brand voice',
    headline: 'Warmth over pressure.',
    subtitleId: 'Menyatukan empati meja makan keluarga dengan fakta nutrisi 10g tanpa bahasa ketakutan.',
    surface: 'wine',
    isDark: true,
    transition: 'maskCurtain',
    thumbImage: sectionImages.momenKecil[0],
    presenterNotes: [
      'Suara merek SobatBunda konsisten memakai sapaan “Bunda”, menolak clickbait ketakutan atau membanding-bandingkan berat badan anak secara menyudutkan.',
      'Transformasi copywriting: beralih dari “Anak kurus? Wajib serbu promo sekarang!” menuju pendampingan lembut menjaga asupan protein harian tanpa drama GTM.',
      'Empat fotografi gaya hidup meja makan (momen-makan-bayi-1..3 & editorial dapur) membangun kepercayaan emosional sebelum Bunda membuka halaman produk.',
    ],
  },
  {
    number: 11,
    id: 'slide-11',
    chapter: 'konten-seo',
    kicker: '03A / Search demand mapping',
    shortTitle: 'Keyword research',
    headline: 'Map intent to nutrition.',
    subtitleId: 'Pemetaan 10 klaster kata kunci terkurasi lintas fase 6M+ hingga GTM ke 12 varian SKU.',
    surface: 'navy',
    isDark: true,
    transition: 'constellation',
    presenterNotes: [
      'Empat kelompok intensi pencarian: Informational (30% — zat besi, albumin, otak sapi), How-To (30% — jadwal feeding rules, naik tekstur 8M+, atasi GTM), Recipe (20% — menu 6M+, bubur santan ikan kembung), dan Commercial Investigation (20% — beda tekstur abon vs kremesan).',
      'Delapan dari sepuluh klaster telah memiliki artikel terbit siap pakai; dua topik baru (manfaat otak sapi & panduan memilih abon) berada dalam antrean produksi editorial.',
      'Kolom volume pencarian & CPC Google Keyword Planner ditandai Menunggu Ekspor Resmi Tim—tidak ada angka volume atau persaingan yang dikarang.',
    ],
  },
  {
    number: 12,
    id: 'slide-12',
    chapter: 'konten-seo',
    kicker: 'THE CONTENT ECOSYSTEM',
    shortTitle: 'Blog architecture',
    headline: 'Built to educate. Designed to scale.',
    subtitleId: 'Pratinjau langsung blog /artikel dalam layar laptop bersama arsitektur React 19, Notion CMS, Gemini, Redis & Cron 08.00 WIB.',
    surface: 'cream',
    isDark: false,
    transition: 'layerAssemble',
    presenterNotes: [
      'Live Blog Preview: layar laptop di sisi kanan memuat rute produksi /artikel secara langsung (same-origin iframe). Presenter dapat menggulir dan membuka artikel di dalam layar tanpa memindahkan slide, serta menekan tombol Home Blog untuk kembali ke daftar artikel.',
      'Technology Stack 6 Fungsi: Frontend & TypeScript (React 19 + Vite 8 + TypeScript), CMS (Notion CMS sebagai antrean naskah & metadata), Hosting & Deployment (GitHub + Vercel + Vercel Cron 0 1 * * * = 08.00 WIB), AI & Automation (Gemini API server-side proxy — nol secret di browser), Database (Upstash Redis concurrency locks & deduplikasi), serta Analytics (GA4 hooks di analytics.ts & Google Search Console verification tag di index.html).',
      '4 Pendekatan Editorial (Education before promotion, Search-intent driven content, Contextual product recommendation, Human + AI workflow), 4 Content Pillars (Nutrisi Bayi, Resep MPASI, Tips Bunda, Parenting), dan 8 Primary Keywords fokus aktual tanpa angka volume pencarian fiktif.',
    ],
  },
  {
    number: 13,
    id: 'slide-13',
    chapter: 'konten-seo',
    kicker: 'OUR RECIPE FOR ORGANIC GROWTH',
    shortTitle: 'SEO strategy',
    headline: 'The recipe for discoverability.',
    subtitleId: 'Six ingredients. One recipe.',
    surface: 'cream',
    isDark: false,
    transition: 'constellation',
    presenterNotes: [
      'The SEO Kitchen memvisualisasikan strategi SEO organik SobatBunda lewat flat-lay meja dapur: enam toples bahan (01 Keyword Research, 02 On-Page SEO, 03 Internal Linking, 04 Technical SEO, 05 Content Strategy, 06 Search Monitoring) dituangkan ke mangkuk Baby Blue dan diaduk sendok Pink Salmon.',
      'Status Implementasi Terverifikasi vs Rencana: 01 Keyword Research (klaster intensi & anti-tumpang tindih Jaccard di keywordStrategy.ts; data volume Keyword Planner menunggu ekspor resmi), 02 On-Page SEO (seoTitle, meta description, H1–H3, slug /artikel/[slug], coverImageAlt aktif di seo.ts & qualityControl.ts), 03 Internal Linking (validasi tautan artikel–produk 12 SKU di internalLinkRegistry.ts).',
      '04 Technical SEO (public/robots.txt, /sitemap.xml dinamis & statis, canonical URLs, JSON-LD BlogPosting, serta 52 rute prerender HTML di scripts/prerender.ts), 05 Content Strategy (edukasi MPASI dulu dengan rujukan IDAI/WHO/Kemenkes di referenceVerifier.ts — pengungkapan akademik: alur editorial memadukan kurasi tim dan asistensi AI, bukan pengganti tenaga medis), 06 Search Monitoring (tag verifikasi GSC terpasang di index.html; laporan impresi, klik, CTR, & posisi menunggu ekspor GSC tanpa angka fiktif).',
    ],
  },
  {
    number: 14,
    id: 'slide-14',
    chapter: 'konten-seo',
    kicker: '03 / The editorial engine',
    shortTitle: 'Editorial engine',
    headline: 'One article. Every day.',
    subtitleId: 'Dari naskah ke publikasi, secara otomatis.',
    surface: 'navy',
    isDark: true,
    transition: 'diagonal',
    presenterNotes: [
      'Jelaskan 4 pilar konten (Nutrisi Bayi, Resep MPASI, Tips Bunda & GTM, Edukasi Keamanan) serta alur hibrida Notion → AI Editor → QC & Safety Gate → Publish.',
      'Klik tombol “Jalankan alur” pada layar untuk menggerakkan garis Bezier alur kerja; buka laci “Detail 6 Tahap” untuk melihat arsip konkurensi Upstash Redis (perbaikan 7 Des) & verifikasi referensi DNS (perbaikan 8 Des).',
      'Jadwal reguler 08.00 WIB; jika naskah melanggar batas medis (mis. madu untuk bayi <12 bulan), AI QC menahannya untuk revisi. Simulasi visual ini bukan pemanggilan API langsung, dan AI QC bukan pengganti dokter anak/ahli gizi.',
    ],
  },
  {
    number: 15,
    id: 'slide-15',
    chapter: 'konten-seo',
    kicker: '03C / Published editorial archive',
    shortTitle: 'Blog showcase',
    headline: 'Real stories. Ready to read.',
    subtitleId: 'Antologi artikel terbit aktual yang dapat difilter menurut kategori serta ditautkan ke produk.',
    surface: 'pink',
    isDark: false,
    transition: 'pageTurn',
    thumbImage: sectionImages.artikel.idePaduPadan,
    presenterNotes: [
      'Seluruh daftar artikel ditarik langsung dari feed terverifikasi aplikasi (/artikel/[slug]) dengan status Published/Done.',
      'Setiap artikel menyematkan excerpt, fokus kategori (Tips Bunda, Nutrisi Bayi, Resep MPASI, Produk), dan tautan internal aman ke SKU terkait.',
      'Klik “Baca Pratinjau” untuk menampilkan detail metadata SEO Title, slug kanonikal, dan kutipan tips inti di Evidence Lightbox.',
    ],
  },
  {
    number: 16,
    id: 'slide-16',
    chapter: 'konten-seo',
    kicker: 'PASCA-UTS · CONTENT MARKETING: BLOG',
    shortTitle: 'Live blog search',
    headline: 'Little reads. Big impact.',
    subtitleId: 'Lima artikel terbit pilihan SobatBunda — diurutkan otomatis secara internal berdasar kualitas konten.',
    surface: 'cream',
    isDark: false,
    transition: 'pageTurn',
    thumbImage: sectionImages.heroBanner,
    presenterNotes: [
      'Showcase dua kolom bergaya pencarian editorial menampilkan Top 5 artikel terbit secara live dari repositori aktif SobatBunda (Notion CMS /api/articles dengan fallback stabil).',
      'Catatan penting kejujuran akademik: peringkat #1–#5 adalah peringkat editorial internal (internal content quality ranking), BUKAN posisi pencarian Google SERP aktual maupun metrik trafik/CTR fiktif.',
      'Auto-ranking 0–100 dievaluasi otomatis dari 6 sinyal terukur: Kelengkapan Editorial (30%), Kedalaman Konten & Referensi (20%), Kebaruan Tanggal Terbit (15%), Kejelasan Focus Keyword (15%), Tautan Produk & Internal Link (10%), serta Kualitas Visual/Alt Text (10%). Klik tombol Quality Formula atau kartu hasil mana pun untuk meninjau rincian skornya.',
    ],
  },
  {
    number: 17,
    id: 'slide-17',
    chapter: 'konten-seo',
    kicker: '03D / Search readiness audit',
    shortTitle: 'Technical SEO',
    headline: 'Six built. One awaiting proof.',
    subtitleId: 'Audit jujur tujuh pilar Technical SEO antara kode produksi yang aktif dan bukti live Search Console.',
    surface: 'blue',
    isDark: false,
    transition: 'scanSweep',
    presenterNotes: [
      '6 dari 7 fondasi Technical SEO terverifikasi aktif di kode: URL kanonikal bersih, Prerender HTML Statis, Dynamic XML Sitemap (yang mengisolasi /portfolio dengan noindex), JSON-LD (Product/BlogPosting), Internal Link Registry, dan meta verifikasi GSC.',
      'Satu komponen yang dipisahkan transparan (14.3% tersisa): tangkapan layar ekspor halaman Pages/Indexing & Performance langsung dari dasbor Google Search Console tim.',
    ],
  },
  {
    number: 18,
    id: 'slide-18',
    chapter: 'media-ekonomi',
    kicker: '04A / Paid acquisition blueprint',
    shortTitle: 'Paid media',
    headline: 'Structured intent. Tracked clicks.',
    subtitleId: 'Tiga struktur Ad Group dan taksonomi UTM baku, dipisahkan tegas dari data spend aktual.',
    surface: 'navy',
    isDark: true,
    transition: 'directionalSlide',
    presenterNotes: [
      'Tiga Ad Group terstruktur: Ad Group 01 High-Intent Search (kremesan/abon), Ad Group 02 Problem-Led Discovery (anak GTM/BB seret ke blog & kalkulator), dan Ad Group 03 Retargeting Bundling Hemat 15%.',
      'Standar UTM baku (?utm_source=...&utm_medium=...&utm_campaign=...&utm_content=...) menghubungkan sumber iklan menuju 5 event hook GA4 di analytics.ts.',
      'Kebijakan integritas: Spend (Rp), Impressions, CTR, CPC, dan ROAS aktual ditandai Menunggu Ekspor Google/TikTok Ads tanpa angka simulasi fiktif.',
    ],
  },
  {
    number: 19,
    id: 'slide-19',
    chapter: 'media-ekonomi',
    kicker: 'UTS MILESTONE · 60-MINUTE PRACTICAL EXAM',
    shortTitle: 'TikTok Live execution',
    headline: 'UTS Milestone: TikTok Live Execution.',
    subtitleId: 'Ujian praktik siaran langsung 60 menit @sobatbunda.ofc: bukti Live Center, panggung konsep, metrik gelembung, & evaluasi host.',
    surface: 'cream',
    isDark: false,
    transition: 'verticalPush',
    presenterNotes: [
      'Panel kiri menyiapkan ruang resmi TikTok Live Center Evidence (dapat diisi gambar tangkapan layar ekspor Live Center). Panggung tengah menyorot suasana praktik Live 60 menit dengan properti pink & biru, alat makan bayi, bando lucu, serta display produk.',
      'Area kanan menggantikan kartu metrik kaku dengan klaster gelembung animasi halus (Total Views, Likes, PCV, Product Clicks, Avg Watch Time, Comments, Orders/GMV). Seluruh nilai masih memakai placeholder jujur ([Total Views], [PCV], dll.) hingga laporan ekspor resmi dilampirkan.',
      'Tiga blok bawah merangkum konsep & properti siaran, tujuh pertanyaan kritis orang tua seputar keamanan 6M+, GTM, MSG, tekstur & bedanya kremesan vs abon, serta evaluasi konstruktif agar host memperdalam product knowledge.',
    ],
  },
  {
    number: 20,
    id: 'slide-20',
    chapter: 'media-ekonomi',
    kicker: '04 / TikTok LIVE performance',
    shortTitle: 'Campaign metrics',
    headline: '30.828 Total LIVE likes.',
    subtitleId: '27 Sep – 25 Nov 2026 · Rekap tim: engagement aktif, bukan ukuran penjualan atau konversi.',
    surface: 'cream',
    isDark: false,
    transition: 'verticalPushOut',
    presenterNotes: [
      'Data rekap tim periode 27 September–25 November 2026: 8 sesi LIVE, 30.828 total LIVE likes, serta 69% audiens laki-laki (indikasi peran ayah ikut memantau kebutuhan MPASI atau algoritma penemuan akun baru).',
      'Total views tidak ditampilkan karena terdapat perbedaan pencatatan pada arsip tim sebelumnya. Likes dan penonton bersifat metrik engagement, bukan bukti penjualan.',
      'Buka tombol Ledger Kejujuran GMV & ROAS untuk memeriksa batas tegas antara infrastruktur yang aktif di kode dengan angka GMV/Orders/ROAS yang masih menunggu ekspor Seller Center.',
    ],
  },
  {
    number: 21,
    id: 'slide-21',
    chapter: 'media-ekonomi',
    kicker: '04D / Financial sensitivity simulator',
    shortTitle: 'Unit economics',
    headline: 'Bundles fund growth.',
    subtitleId: 'Model waterfall dinamis membandingkan margin kontribusi Bundling 3×80g vs eceran satuan.',
    surface: 'pink',
    isDark: false,
    transition: 'waterfallRise',
    presenterNotes: [
      'Kalkulator sensitivitas berbasis selisih harga HPP supplier Momacy dan harga ritel MAP SobatBunda (bukan laporan keuangan realisasi).',
      'Coba geser slider Biaya Admin (2–15%), Subsidi Promo (0–12%), dan Simulasi CPA (Rp0–35rb): perhatikan bagaimana Paket Bundling 3×80g (Rp113.000) memberi ruang CPA hampir 2× lebih aman dibanding Abon 1×50g eceran (Rp38.000).',
    ],
  },
  {
    number: 22,
    id: 'slide-22',
    chapter: 'refleksi-pengesahan',
    kicker: '05A / Creative archive',
    shortTitle: 'Production evidence',
    headline: 'Proof over promises.',
    subtitleId: 'Eksibisi foto produksi terverifikasi berdampingan dengan dua slot lampiran ekspor tim.',
    surface: 'navy',
    isDark: true,
    transition: 'filmstrip',
    thumbImage: sectionImages.heroBaby,
    presenterNotes: [
      'Empat aset visual terverifikasi langsung di bundel produksi: Storefront Hero, Katalog Bundling 15%, Fotografi Meja Makan, dan Filosofi Dapur 0% MSG.',
      'Dua slot berbingkai putus-putus tetap dipertahankan jujur sebagai placeholder sidang: Ekspor Google Ads/GA4/GSC serta Rekapan Seller Center + Foto P-IRT/Halal.',
      'Klik pelat gambar mana pun pada filmstrip untuk membuka tampilan penuh di Evidence Lightbox.',
    ],
  },
  {
    number: 23,
    id: 'slide-23',
    chapter: 'refleksi-pengesahan',
    kicker: '05B / Operational reflection',
    shortTitle: 'Challenges & pivots',
    headline: 'Five hurdles. Solved cleanly.',
    subtitleId: 'Refleksi kendala lapangan beserta keputusan mitigasi yang telah dieksekusi di sistem.',
    surface: 'cream',
    isDark: false,
    transition: 'beforeAfter',
    presenterNotes: [
      '01 Penolakan Frozen TikTok Shop → Seleksi tegas 24 SKU kering suhu ruang.',
      '02 Batas Anti-Dumping MAP → Rekayasa 6 Paket Bundling hemat 14–15% & ambang gratis ongkir Rp120.000.',
      '03 Skeptisisme orang tua → Tabel nutrisi 10g, pemisahan usia 6M+ vs 8M+, & referensi IDAI/WHO.',
      '04 Beban blog harian & 05 Fragmentasi atribusi → Otomatisasi editorial Notion+Gemini serta standarisasi UTM + GA4 hooks.',
    ],
  },
  {
    number: 24,
    id: 'slide-24',
    chapter: 'refleksi-pengesahan',
    kicker: '05C / Brand identity & packaging',
    shortTitle: 'Brand extension',
    headline: 'Ready for our own label.',
    subtitleId: 'Sistem identitas visual aktif SobatBunda beserta konsep kemasan pouch pasca-fase dropship.',
    surface: 'pink',
    isDark: false,
    transition: 'perspectiveFlip',
    thumbImage: sectionImages.kremesanPack,
    presenterNotes: [
      'Panel kiri memamerkan sistem visual produksi: 5 warna inti merek, tipografi Fredoka Display + Plus Jakarta Sans, dan ilustrasi Doodle.',
      'Panel kanan memisahkan tegas antara foto kemasan resmi supplier Momacy (digunakan saat dropship sekarang) dengan konsep SVG Standing Pouch SobatBunda untuk fase private-label/maklon masa depan.',
    ],
  },
  {
    number: 25,
    id: 'slide-25',
    chapter: 'refleksi-pengesahan',
    kicker: '05D / 12-Month horizon',
    shortTitle: 'Growth roadmap',
    headline: 'Measure first. Scale next.',
    subtitleId: 'Peta jalan empat kuartal pasca-UAS: validasi empiris sebelum permodalan private-label.',
    surface: 'blue',
    isDark: false,
    transition: 'timelineTrace',
    presenterNotes: [
      'Q1 (Validasi Empiris): kumpulkan 30 hari data GSC/GA4/Ads aktual serta lampiran Seller Center.',
      'Q2 (Legalitas & Maklon): daftarkan merek SobatBunda Kelas 29 & 30 pada DJKI/PDKI dan penjajakan pabrik maklon Halal/P-IRT.',
      'Q3–Q4 (Skala & Retensi): optimasi editorial harian terstruktur, kolaborasi micro-creator ibu muda, langganan rotasi bulanan via WhatsApp CRM, dan ekspansi lini kaldu/camilan batita.',
    ],
  },
  {
    number: 26,
    id: 'slide-26',
    chapter: 'refleksi-pengesahan',
    kicker: '05E / Official endorsement',
    shortTitle: 'Academic approval',
    headline: 'Formal sign-off. Print ready.',
    subtitleId: 'Lembar pengesahan resmi tugas akhir Semester 5 STIE Surakarta dengan fitur cetak A4.',
    surface: 'cream',
    isDark: false,
    transition: 'paperUnfold',
    presenterNotes: [
      'Memuat lengkap 5 Mahasiswa Penyusun (Yanuar Ami Samodro, Oni Simus Setyawan, Maria Anggraini, Cindy Puspita Magdalena, Monica Kristy Damayanti) serta 3 Dosen Pengampu Mata Kuliah Terintegrasi (9 SKS).',
      'Memuat kolom pengesahan Ketua Program Studi S1 Manajemen (Juni Kristanto, S.M., M.M.) dan Ketua STIE Surakarta (Aditya Liliyan, S.M.B., M.M.).',
      'Gunakan tombol “Cetak Pengesahan” untuk mencetak lembar bersih tanpa navigasi presentasi, atau tekan → untuk memasuki scene penutup sinematik (Slide 27).',
    ],
  },
  {
    number: 27,
    id: 'slide-27',
    chapter: 'refleksi-pengesahan',
    kicker: 'SobatBunda',
    shortTitle: 'Closing statement',
    headline: 'Every little moment matters.',
    subtitleId: 'Lebih dari sekadar sebuah toko.',
    surface: 'wine',
    isDark: true,
    transition: 'photoShutter',
    thumbImage: sectionImages.heroBanner,
    presenterNotes: [
      'Scene penutup sinematik merangkum esensi nilai SobatBunda: setiap sendok MPASI dan ketenangan di meja makan keluarga adalah inti dari seluruh arsitektur bisnis, konten, dan analitik.',
      'Lembar Pengesahan Resmi STIE Surakarta tersedia satu langkah di belakang (Slide 26) apabila dewan penguji ingin meninjau atau mencetak dokumen pengesahan.',
    ],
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

export interface TeamMemberProfile {
  id: string;
  name: string;
  nim: string;
  role: string;
  isPlaceholder: boolean;
  avatarVariant: 1 | 2 | 3 | 4 | 5;
  photoSrc?: string;
  offsetY: number;
  realizedActivities: string[];
  plannedResponsibilities: string[];
}

export const MEET_THE_TEAM_MEMBERS: TeamMemberProfile[] = [
  {
    id: 'member-01',
    name: 'Yanuar Ami Samodro',
    nim: '24120122',
    role: 'Project Lead & Digital Strategist',
    isPlaceholder: false,
    avatarVariant: 1,
    offsetY: -12,
    realizedActivities: [
      'Pengembangan website e-commerce SobatBunda, sistem artikel/blog CMS, dan portofolio interaktif.',
      'Perumusan strategi digital marketing, identitas branding, serta copywriting halaman utama & katalog.',
      'Pengelolaan awal akun TikTok, penyusunan katalog TikTok Shop (24 SKU patuh MAP), serta koordinasi proyek lintas mata kuliah.',
    ],
    plannedResponsibilities: [
      'Content planning terjadwal lintas kanal untuk mendukung siklus publikasi harian.',
      'Perencanaan, aktivasi, dan optimasi kampanye Google Ads berbasis data konversi GA4/GSC.',
    ],
  },
  {
    id: 'member-02',
    name: 'Maria Anggraini',
    nim: '24110133',
    role: 'Content Scriptwriter & Live Host',
    isPlaceholder: false,
    avatarVariant: 2,
    offsetY: 16,
    realizedActivities: [
      'TikTok LIVE hosting pada siaran @sobatbunda.ofc serta komunikasi produk MPASI kering kepada penonton.',
      'Kontribusi pengembangan ide konten awal untuk demonstrasi tekstur dan penyajian varian.',
    ],
    plannedResponsibilities: [
      'Pengembangan ide konten terstruktur mengikuti kalender topik mingguan.',
      'Penulisan script konten video pendek dan alur siaran TikTok LIVE secara konsisten.',
    ],
  },
  {
    id: 'member-03',
    name: 'Cindy Puspita Magdalena',
    nim: '24120077',
    role: 'Blog Writer & Live Host',
    isPlaceholder: false,
    avatarVariant: 3,
    offsetY: -8,
    realizedActivities: [
      'TikTok LIVE hosting serta komunikasi produk langsung untuk menjawab pertanyaan audiens seputar varian 6M+ & 8M+.',
      'Dukungan kurasi topik edukasi awal untuk ekosistem konten SobatBunda.',
    ],
    plannedResponsibilities: [
      'Penulisan artikel edukasi MPASI berbasis rujukan IDAI/WHO secara berkala.',
      'Pengembangan konten blog SobatBunda yang terhubung aman dengan katalog produk dan kalkulator gizi.',
    ],
  },
  {
    id: 'member-04',
    name: 'Oni Simus Setyawan',
    nim: '24120125',
    role: 'Live Commerce & Creative Support',
    isPlaceholder: false,
    avatarVariant: 4,
    offsetY: 14,
    realizedActivities: [
      'TikTok LIVE hosting pada rangkaian sesi siaran interaktif @sobatbunda.ofc (periode Sep–Nov 2026).',
      'Dukungan operasional tim dalam koordinasi teknis dan persiapan sesi kerja kelompok.',
    ],
    plannedResponsibilities: [
      'Desain banner promosi etalase toko dan kampanye musiman SobatBunda.',
      'Pembuatan twibbon kampanye audiens serta penyusunan aset green screen LIVE untuk jadwal siaran berikutnya.',
    ],
  },
  {
    id: 'member-05',
    name: 'Monica Kristy Damayanti',
    nim: '24110073',
    role: 'E-Commerce & Campaign Support',
    isPlaceholder: false,
    avatarVariant: 5,
    offsetY: -10,
    realizedActivities: [
      'Upload produk ke etalase TikTok Shop serta kelengkapan deskripsi varian kering suhu ruang.',
      'Dukungan kampanye digital dan penyelarasan agenda publikasi tim.',
    ],
    plannedResponsibilities: [
      'Dukungan pengaturan iklan berbayar (Ads setup) sesuai pembagian segmen audiens.',
      'Produksi desain konten Canva terjadwal untuk materi visual kampanye media sosial dan etalase.',
    ],
  },
];

export type BehindTheScenesCategory =
  | 'Kerja Kelompok'
  | 'TikTok Live'
  | 'Product Photography'
  | 'Brainstorming'
  | 'Behind the Scenes';

export interface BehindTheScenesSlot {
  id: string;
  slotNo: string;
  category: BehindTheScenesCategory;
  title: string;
  caption: string;
  palette: 'burgundy' | 'blue' | 'pink' | 'navy' | 'cream';
  motif: 'table' | 'live' | 'studio' | 'board' | 'pack' | 'notes';
  photoSrc?: string;
}

/**
 * 12 slot foto Behind the Scenes.
 * Cukup isi properti `photoSrc` pada slot mana pun dengan path foto asli tim
 * (mis. '/images/bts/01.jpg') untuk mengganti placeholder secara langsung.
 */
export const BEHIND_THE_SCENES_ITEMS: BehindTheScenesSlot[] = [
  {
    id: 'bts-01',
    slotNo: '01',
    category: 'Kerja Kelompok',
    title: 'Sinkronisasi Tim Lintas Mata Kuliah',
    caption: 'Slot dokumentasi diskusi penyelarasan katalog, konten blog, dan analitik.',
    palette: 'burgundy',
    motif: 'table',
  },
  {
    id: 'bts-02',
    slotNo: '02',
    category: 'TikTok Live',
    title: 'Set Lampu & Meja Siaran @sobatbunda.ofc',
    caption: 'Slot foto persiapan kamera, pencahayaan ring light, dan produk demo live.',
    palette: 'blue',
    motif: 'live',
  },
  {
    id: 'bts-03',
    slotNo: '03',
    category: 'Product Photography',
    title: 'Tata Properti Studio Kemasan 80g & 125g',
    caption: 'Slot dokumentasi pengambilan gambar detail tekstur kremesan dan abon.',
    palette: 'pink',
    motif: 'studio',
  },
  {
    id: 'bts-04',
    slotNo: '04',
    category: 'Brainstorming',
    title: 'Pemetaan Klaster Keyword & Persona Bunda',
    caption: 'Slot foto papan ide penentuan sudut cerita edukasi MPASI 6M+ hingga GTM.',
    palette: 'navy',
    motif: 'board',
  },
  {
    id: 'bts-05',
    slotNo: '05',
    category: 'Behind the Scenes',
    title: 'Wawancara Mitra Produsen Momacy MPASI',
    caption: 'Slot dokumentasi koordinasi lapangan bersama mitra terkait 24 SKU kering.',
    palette: 'blue',
    motif: 'pack',
  },
  {
    id: 'bts-06',
    slotNo: '06',
    category: 'Kerja Kelompok',
    title: 'Uji Coba Alur Dual Checkout & Notion CMS',
    caption: 'Slot dokumentasi pengujian keranjang web menuju WhatsApp Bunda Care.',
    palette: 'pink',
    motif: 'notes',
  },
  {
    id: 'bts-07',
    slotNo: '07',
    category: 'TikTok Live',
    title: 'Di Balik Layar Demo Tekstur Selama Live',
    caption: 'Slot foto momen interaksi host menjawab pertanyaan tekstur dari penonton.',
    palette: 'navy',
    motif: 'live',
  },
  {
    id: 'bts-08',
    slotNo: '08',
    category: 'Product Photography',
    title: 'Eksperimen Sudut Foto Paket Bundling',
    caption: 'Slot foto komposisi flat-lay untuk tiga varian paket bundling hemat 15%.',
    palette: 'cream',
    motif: 'studio',
  },
  {
    id: 'bts-09',
    slotNo: '09',
    category: 'Brainstorming',
    title: 'Review Naskah Editorial & Referensi IDAI/WHO',
    caption: 'Slot dokumentasi pengecekan fakta gizi dan batasan usia pada artikel.',
    palette: 'burgundy',
    motif: 'board',
  },
  {
    id: 'bts-10',
    slotNo: '10',
    category: 'Behind the Scenes',
    title: 'Quality Check Sampel Kemasan Suhu Ruang',
    caption: 'Slot dokumentasi pemeriksaan label informasi nilai gizi dan segel jar.',
    palette: 'blue',
    motif: 'pack',
  },
  {
    id: 'bts-11',
    slotNo: '11',
    category: 'Kerja Kelompok',
    title: 'Audit Mingguan KPI, UTM & Margin Kontribusi',
    caption: 'Slot dokumentasi rapat evaluasi mingguan antar lima pemegang peran agensi.',
    palette: 'navy',
    motif: 'table',
  },
  {
    id: 'bts-12',
    slotNo: '12',
    category: 'Behind the Scenes',
    title: 'Persiapan Presentasi & Sidang STIE Surakarta',
    caption: 'Slot dokumentasi latihan presentasi akhir tim sebelum penilaian terpadu.',
    palette: 'pink',
    motif: 'notes',
  },
];

export type EcosystemChannelId = 'tiktok-shop' | 'tiktok' | 'blog' | 'google-drive';

export interface EcosystemChannelConfig {
  id: EcosystemChannelId;
  no: string;
  name: string;
  tagline: string;
  handle: string;
  accent: 'pink' | 'blue';
  deviceMode: 'mobile' | 'browser';
  url: string;
  embedUrl?: string;
  fallbackImage?: string;
  ctaLabel: string;
  optional?: boolean;
  summary: string;
  highlights: string[];
}

/**
 * Konfigurasi terpusat 4 kanal ekosistem digital SobatBunda.
 * Cukup perbarui `url`, `embedUrl`, atau `fallbackImage` di sini.
 * Catatan: Untuk Google Drive (opsional), isi `url` (dan opsional `embedUrl`)
 * agar panel kolaborasi tampil dengan tetap menghormati izin akses Google Drive.
 */
export const DIGITAL_ECOSYSTEM_CHANNELS: EcosystemChannelConfig[] = [
  {
    id: 'tiktok-shop',
    no: '01',
    name: 'TikTok Shop',
    tagline: 'Where we sell.',
    handle: `${siteConfig.purchaseSettings.tiktokShopUsername} · Etalase 24 SKU`,
    accent: 'pink',
    deviceMode: 'mobile',
    url: siteConfig.purchaseSettings.tiktokShopUrl,
    fallbackImage: sectionImages.paketBundlingShowcase,
    ctaLabel: 'Open Channel',
    summary:
      'Etalase niaga langsung khusus 24 SKU kering suhu ruang (10 Kremesan 8M+ & 2 Abon 6M+) dengan harga patuh Anti-Dumping MAP Momacy.',
    highlights: [
      'Khusus 24 SKU stabil suhu ruang',
      'Paket Bundling 3 varian hemat 14–15%',
      'Gratis ongkir min. belanja Rp120.000',
    ],
  },
  {
    id: 'tiktok',
    no: '02',
    name: 'TikTok',
    tagline: 'Where we connect.',
    handle: `${siteConfig.contact.tiktok} · Konten & Live Edukasi`,
    accent: 'blue',
    deviceMode: 'mobile',
    url: siteConfig.socialLinks.tiktok,
    embedUrl: 'https://www.tiktok.com/embed/@sobatbunda.ofc',
    fallbackImage: sectionImages.bikinWaktuMakanSeru,
    ctaLabel: 'Open Channel',
    summary:
      'Kanal video pendek & siaran TikTok LIVE interaktif untuk menjawab keraguan orang tua seputar tekstur MPASI, GTM, dan protein hewani.',
    highlights: [
      'Video pendek edukasi & demo tekstur',
      '8 sesi LIVE (30.828 total likes)',
      'Jembatan langsung ke etalase & WA Care',
    ],
  },
  {
    id: 'blog',
    no: '03',
    name: 'Blog Edukasi',
    tagline: 'Where we educate.',
    handle: `${siteConfig.siteUrl.replace(/^https?:\/\//, '')}/artikel`,
    accent: 'blue',
    deviceMode: 'browser',
    url: `${siteConfig.siteUrl}/artikel`,
    fallbackImage: sectionImages.editorialKitchen,
    ctaLabel: 'Open Channel',
    summary:
      'Pusat artikel MPASI berbasis referensi IDAI/WHO yang ditarik dinamis dari feed terbit aplikasi dan ditautkan aman ke produk terkait.',
    highlights: [
      'Artikel terbit langsung dari CMS',
      'Rujukan IDAI & WHO terverifikasi',
      'Internal link aman ke SKU & kalkulator',
    ],
  },
  {
    id: 'google-drive',
    no: '04',
    name: 'Google Drive',
    tagline: 'Where we collaborate.',
    handle: 'Arsip Dokumen & Bukti Tim',
    accent: 'pink',
    deviceMode: 'browser',
    // Kosong secara default hingga tim menautkan folder berbagi resmi:
    url: '',
    embedUrl: '',
    fallbackImage: sectionImages.heroBaby,
    ctaLabel: 'Open Channel',
    optional: true,
    summary:
      'Ruang kolaborasi dokumen tim (ekspor analitik, sertifikat, & arsip lampiran). Pratinjau hanya aktif apabila URL folder resmi telah dikonfigurasi.',
    highlights: [
      'Tampil kondisional sesuai konfigurasi URL',
      'Menghormati izin akses Google Drive',
      'Zero dummy file / metadata rekayasa',
    ],
  },
];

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
    role: 'Project Lead & Digital Strategist',
    memberNamePlaceholder: 'Yanuar Ami Samodro',
    nimPlaceholder: '24120122',
    primaryCourses: 'E-Commerce · Blog · Ads & Analytics (9 SKS)',
    deliverables: [
      'Pengembangan website, strategi digital marketing, branding, & copywriting',
      'Pengelolaan TikTok, katalog TikTok Shop, & perencanaan Google Ads',
      'Content planning lintas kanal & koordinasi proyek terpadu',
    ],
    weeklyRhythm: 'Koordinasi sprint mingguan & audit funnel lintas kanal',
  },
  {
    no: '02',
    role: 'Content Scriptwriter & Live Host',
    memberNamePlaceholder: 'Maria Anggraini',
    nimPlaceholder: '24110133',
    primaryCourses: 'Content Marketing · Live Commerce',
    deliverables: [
      'Pengembangan ide konten video pendek & siaran langsung',
      'Penulisan script edukasi & demonstrasi produk',
      'TikTok LIVE hosting & komunikasi produk ke audiens',
    ],
    weeklyRhythm: 'Penyusunan script mingguan & jadwal co-hosting LIVE',
  },
  {
    no: '03',
    role: 'Blog Writer & Live Host',
    memberNamePlaceholder: 'Cindy Puspita Magdalena',
    nimPlaceholder: '24120077',
    primaryCourses: 'Content Marketing: Blog (3 SKS)',
    deliverables: [
      'Penulisan artikel edukasi MPASI berbasis rujukan IDAI/WHO',
      'Pengembangan konten blog SobatBunda secara berkala',
      'TikTok LIVE hosting & komunikasi produk kepada audiens',
    ],
    weeklyRhythm: 'Penulisan artikel mingguan & pendampingan Q&A LIVE',
  },
  {
    no: '04',
    role: 'Live Commerce & Creative Support',
    memberNamePlaceholder: 'Oni Simus Setyawan',
    nimPlaceholder: '24120125',
    primaryCourses: 'E-Commerce · Creative Support',
    deliverables: [
      'TikTok LIVE hosting @sobatbunda.ofc & dukungan operasional tim',
      'Desain banner promosi toko & twibbon kampanye',
      'Penyusunan aset visual green screen LIVE',
    ],
    weeklyRhythm: 'Persiapan visual siaran & dukungan operasional LIVE',
  },
  {
    no: '05',
    role: 'E-Commerce & Campaign Support',
    memberNamePlaceholder: 'Monica Kristy Damayanti',
    nimPlaceholder: '24110073',
    primaryCourses: 'E-Commerce · Google Ads Support',
    deliverables: [
      'Upload produk katalog TikTok Shop & kelengkapan informasi SKU',
      'Dukungan pengaturan iklan & kampanye digital',
      'Desain konten Canva untuk materi promosi',
    ],
    weeklyRhythm: 'Pemeliharaan katalog etalase & produksi aset kampanye',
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
  'kremesan-ayam-kampung': { small: 27000, large: 38000 },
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
  return source.filter(
    (a) => !a.status || a.status.toLowerCase() === 'published' || a.status.toLowerCase() === 'done'
  );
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
