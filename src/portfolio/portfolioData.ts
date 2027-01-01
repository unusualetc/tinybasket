import { productsData, type Product } from '../data/products';
import { bundlesData, type ProductBundle } from '../data/bundles';
import { sectionImages } from '../data/sectionImages';
import { productImages } from '../data/productImages';
import {
  canonicalizeArticleCategory,
  fallbackArticlesData,
  type Article,
} from '../lib/articlesData';
import { siteConfig } from '../data/siteConfig';
import heroBundaBayiImg from '../assets/images/hero-bunda-bayi.jpg';
import {
  PORTFOLIO_TIKTOK_SHOP_PRICING,
  PORTFOLIO_VERIFIED_BUNDLE_PRICING,
  formatPortfolioIdr,
  getPortfolioSkuPricing,
} from './productPricing';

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
  { id: 'pendahuluan', roman: 'I', label: 'Getting to Know SobatBunda' },
  { id: 'strategi', roman: 'II', label: 'Products & Customers' },
  { id: 'konten-seo', roman: 'III', label: 'Content & SEO' },
  { id: 'media-ekonomi', roman: 'IV', label: 'Campaigns & Performance' },
  { id: 'refleksi-pengesahan', roman: 'V', label: 'Evaluation & Recommendations' },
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
  isChapterCover?: boolean;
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
      priceText: formatPortfolioIdr(PORTFOLIO_TIKTOK_SHOP_PRICING.kremesan.smallPrice),
      image: productImages['kremesan-ikan-kembung']?.[0] || sectionImages.kategoriKremesan,
    },
    {
      slug: 'kremesan-hati-ayam',
      title: 'Hati Ayam',
      tag: 'KREMESAN 8M+',
      weight: '80 g',
      priceText: formatPortfolioIdr(PORTFOLIO_TIKTOK_SHOP_PRICING.kremesan.smallPrice),
      image: productImages['kremesan-hati-ayam']?.[0] || sectionImages.kategoriKremesan,
    },
    {
      slug: 'kremesan-daging-sapi',
      title: 'Daging Sapi',
      tag: 'KREMESAN 8M+',
      weight: '80 g',
      priceText: formatPortfolioIdr(PORTFOLIO_TIKTOK_SHOP_PRICING.kremesan.smallPrice),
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
  // ===================== CHAPTER I — Getting to Know SobatBunda (01–07) =====================
  {
    number: 1,
    id: 'slide-01',
    chapter: 'pendahuluan',
    kicker: 'An Integrated Digital Marketing Project',
    shortTitle: 'Opening',
    headline: 'A Little Spoon, A Shared Family Story',
    subtitleId: 'Merangkai strategi digital marketing, cerita keluarga, dan teknologi dalam satu ekosistem SobatBunda.',
    surface: 'cream',
    isDark: false,
    transition: 'fadeScene',
    thumbImage: heroBundaBayiImg,
    presenterNotes: [
      'Selamat pagi Bapak/Ibu Dosen dan rekan-rekan sekalian. Perkenalkan, kami dari tim UNUSUAL.',
      'Hari ini kami mempresentasikan SobatBunda, proyek terintegrasi Semester 5 di STIE Surakarta yang menggabungkan sembilan SKS untuk membangun ekosistem digital marketing produk MPASI kering Momacy.',
      'Lewat sesendok kecil MPASI, kami ingin menunjukkan bagaimana riset audiens, etalase toko, SEO, konten harian, dan iklan saling terhubung.',
      'Selanjutnya kita masuk ke pembuka Chapter I untuk mengenal tim, misi, identitas merek, dan kanal digital SobatBunda.',
    ],
  },
  {
    number: 2,
    id: 'chapter-01-cover',
    chapter: 'pendahuluan',
    kicker: 'Chapter I',
    shortTitle: 'Chapter I Cover',
    headline: 'Getting to Know SobatBunda',
    subtitleId: 'Tim, misi proyek, identitas merek, dan ekosistem digital SobatBunda.',
    surface: 'cream',
    isDark: false,
    transition: 'fadeScene',
    isChapterCover: true,
    presenterNotes: [
      'Di bagian pertama ini, kami ingin mengajak Bapak/Ibu mengenal SobatBunda lebih dekat sebelum masuk ke strategi produk.',
      'Kita akan berkenalan dengan lima anggota tim UNUSUAL, memahami misi tiga mata kuliah yang menyatu, alasan di balik nama dan identitas visual SobatBunda, lalu melihat bagaimana kanal digital kami saling terhubung.',
    ],
  },
  {
    number: 3,
    id: 'slide-02',
    chapter: 'pendahuluan',
    kicker: 'TEAM UNUSUAL · MEET THE TEAM',
    shortTitle: 'Meet the team',
    headline: 'The People Behind the Spoon',
    subtitleId: 'Lima mahasiswa dengan peran saling melengkapi dari strategi hingga siaran langsung.',
    surface: 'blue',
    isDark: false,
    transition: 'splitCurtain',
    presenterNotes: [
      'Di tim UNUSUAL, setiap anggota memegang tanggung jawab nyata lintas kanal: Yanuar di pengembangan web dan strategi, Maria dan Cindy di penulisan naskah serta host TikTok LIVE, Oni di dukungan kreatif siaran, serta Monica di operasional etalase dan kampanye.',
      'Jika Bapak/Ibu mengklik foto anggota mana pun, layar akan menampilkan aktivitas yang sudah benar-benar kami jalankan dan rencana tindak lanjutnya secara transparan.',
      'Setelah mengenal timnya, mari kita lihat bagaimana tiga mata kuliah menyatu dalam satu misi proyek.',
    ],
  },
  {
    number: 4,
    id: 'slide-03-obj',
    chapter: 'pendahuluan',
    kicker: 'PROJECT OBJECTIVES',
    shortTitle: 'Project objectives',
    headline: 'Three Subjects. One Mission.',
    subtitleId: 'Sinergi E-Commerce, Content Marketing, dan Google Ads & Analytics dalam satu storefront SobatBunda.',
    surface: 'navy',
    isDark: true,
    transition: 'documentUnfold',
    presenterNotes: [
      'SobatBunda adalah storefront e-commerce dan proyek pemasaran digital terpadu Tim UNUSUAL yang memasarkan produk MPASI Momacy—kami bukan produsen makanan mandiri.',
      'Tiga mata kuliah (9 SKS) terhubung langsung ke satu tujuan: E-Commerce mengelola katalog & TikTok Shop, Content Marketing membangun blog edukasi & SEO organik, sedangkan Google Ads & Analytics menjadi payung perencanaan serta evaluasi TikTok Ads dan kanal digital secara jujur.',
      'Pemilihan produk kering suhu ruang merupakan ketentuan awal perkuliahan dari dosen, bukan klaim penemuan strategi tim. Mari kita lanjut ke alasan di balik nama SobatBunda.',
    ],
  },
  {
    number: 5,
    id: 'slide-why-sobatbunda',
    chapter: 'pendahuluan',
    kicker: 'BRAND STORY · NAMING',
    shortTitle: 'Why SobatBunda?',
    headline: 'Why SobatBunda?',
    subtitleId: 'Teman bunda dalam menyiapkan MPASI si kecil.',
    surface: 'cream',
    isDark: false,
    transition: 'splitCurtain',
    presenterNotes: [
      'Nama SobatBunda lahir dari gabungan dua kata sederhana yang dekat dengan keseharian orang tua di Indonesia: "Sobat" yang menggambarkan teman dekat dan dapat diandalkan, serta "Bunda" sebagai sosok utama yang mendampingi tumbuh kembang si kecil.',
      'Dari sisi positioning tim, nama ini dipilih karena tiga pertimbangan praktis: mudah diingat, terasa relevan dengan target audiens kami (ibu muda dan keluarga dengan bayi usia MPASI), serta membangun narasi kedekatan emosional yang hangat tanpa terdengar kaku atau klinis.',
      'Klik tombol Ulangi Animasi di kanan atas bila ingin memutar ulang proses menyatunya kata Sobat dan Bunda menjadi SobatBunda beserta ruang logo resmi ibu dan bayi.',
    ],
  },
  {
    number: 6,
    id: 'slide-brand-dna',
    chapter: 'pendahuluan',
    kicker: 'BRAND STORY · VISUAL IDENTITY',
    shortTitle: 'Our Brand DNA',
    headline: 'Our Brand DNA.',
    subtitleId: 'Anatomi logo resmi, palet warna website, dan pasangan tipografi SobatBunda.',
    surface: 'cream',
    isDark: false,
    transition: 'layerAssemble',
    presenterNotes: [
      'Pada slide Our Brand DNA, kami memaparkan arah narasi visual identitas SobatBunda secara terbuka—bukan sebagai klaim efek psikologis ilmiah, melainkan keputusan positioning brand agar tampil hangat, rapi, dan konsisten.',
      'Anatomi logo resmi menampilkan siluet ibu (pendamping tumbuh kembang), siluet bayi (fokus utama SobatBunda), pelukan ibu (rasa aman), simbol hati (kepedulian), dan wordmark membulat agar terasa ramah. Klik elemen mana pun atau gunakan tombol Sorot Elemen / Berikutnya untuk menyorot garis penunjuk satu per satu. Ikon wajah tersenyum (favicon.svg) ditampilkan ringkas khusus sebagai ikon digital sekunder untuk tab browser atau avatar kecil—bukan pengganti logo utama.',
      'Catatan teknis warna: warna asli pada file PNG logo resmi tetap dipertahankan utuh tanpa diubah. Swatch pada slide merupakan design token sistem website SobatBunda—warna primer Baby Blue (#BCE4F4) dan Soft Pink (#FCC4C4), didukung Cream (#FFF7E8), Burgundy (#6B1F2B), serta Navy (#052C65) agar kontras baca tetap nyaman. Klik swatch untuk menyalin kode HEX.',
      'Catatan teknis tipografi: font yang terpasang dan aktif di website serta deck ini adalah Fredoka (display dan judul yang membulat/playful) dan Plus Jakarta Sans (teks isi dan antarmuka yang bersih serta mudah dibaca). Sistem yang sama menjaga konsistensi di website, konten media sosial, marketplace, dan presentasi ini.',
    ],
  },
  {
    number: 7,
    id: 'slide-03',
    chapter: 'pendahuluan',
    kicker: 'OUR DIGITAL ECOSYSTEM',
    shortTitle: 'Digital ecosystem',
    headline: 'One Rhythm Across Our Channels',
    subtitleId: 'Sinergi etalase TikTok Shop, konten TikTok LIVE, dan blog edukasi SobatBunda.',
    surface: 'navy',
    isDark: true,
    transition: 'iris',
    presenterNotes: [
      'SobatBunda dibangun bukan hanya sebagai satu halaman jualan, melainkan kanal digital yang saling menguatkan.',
      'TikTok Shop berfungsi sebagai etalase 24 SKU kering siap kirim, akun TikTok menjadi ruang demo tekstur dan LIVE interaktif, sementara Blog Edukasi menjawab pertanyaan orang tua sebelum mereka memutuskan membeli.',
      'Tab Google Drive otomatis disembunyikan hingga tautan folder resmi tim dikonfigurasi. Selanjutnya, kita masuk ke Chapter II untuk membahas produk dan pelanggan kami.',
    ],
  },

  // ===================== CHAPTER II — Products & Customers (08–13) =====================
  {
    number: 8,
    id: 'chapter-02-cover',
    chapter: 'strategi',
    kicker: 'Chapter II',
    shortTitle: 'Chapter II Cover',
    headline: 'Products & Customers',
    subtitleId: 'Koleksi produk MOMACY, profil Bunda, perjalanan belanja, etalase, dan paket bundling.',
    surface: 'blue',
    isDark: false,
    transition: 'fadeScene',
    isChapterCover: true,
    presenterNotes: [
      'Masuk ke Chapter II, kita akan berjalan-jalan di etalase miniatur SobatBunda untuk melihat apa yang kami jual dan siapa yang kami bantu.',
      'Mulai dari 12 varian produk MOMACY, dua persona ibu yang jadi panduan komunikasi kami, alur perjalanan mereka mengenal brand, optimasi tampilan etalase TikTok Shop, sampai strategi paket bundling harian.',
    ],
  },
  {
    number: 9,
    id: 'slide-04',
    chapter: 'strategi',
    kicker: 'MOMACY × SOBATBUNDA',
    shortTitle: 'Product exhibition',
    headline: 'Our Product Collection.',
    subtitleId: '12 varian produk MPASI dalam 24 SKU.',
    surface: 'blue',
    isDark: false,
    transition: 'iris',
    thumbImage: productImages['kremesan-hati-ayam']?.[0] || sectionImages.kategoriKremesan,
    presenterNotes: [
      'Berdasarkan koordinasi dengan pemasok resmi Momacy, kami memfokuskan etalase ke 12 varian produk MPASI dalam 24 SKU kering suhu ruang: 10 varian Kremesan (80g & 125g) dan 2 varian Abon (50g & 100g).',
      'Rak hanya menampilkan Harga Jual TikTok Shop terbaru: Kremesan Rp56.000 (80g) & Rp72.000 (125g), serta Abon Ayam Kampung dan Abon Ikan Lele Rp62.000 (50g) & Rp110.000 (100g).',
      'Klik setiap kemasan untuk melihat perbandingan Harga Supplier Momacy dan margin kotor Kremesan (45,1%–51,8% sebelum biaya admin, kemasan, promo & iklan — bukan laba bersih). Harga supplier terbaru untuk kedua varian Abon belum tersedia sehingga tidak diasumsikan.',
      'Setelah memahami produknya, mari kita lihat siapa sosok orang tua yang sebenarnya kami tuju.',
    ],
  },
  {
    number: 10,
    id: 'slide-05',
    chapter: 'strategi',
    kicker: 'MEET OUR AUDIENCE',
    shortTitle: 'Buyer persona',
    headline: 'Two Mothers, Two Daily Rhythms',
    subtitleId: 'Dua hipotesis persona Bunda: Sari (ibu bekerja) dan Zahra (ibu rumah tangga).',
    surface: 'cream',
    isDark: false,
    transition: 'splitWipe',
    thumbImage: sectionImages.bikinWaktuMakanSeru,
    presenterNotes: [
      'Kami menyusun dua hipotesis persona sebagai panduan komunikasi: Sari, ibu bekerja usia 27 tahun yang butuh lauk praktis aman pagi hari, dan Zahra, ibu 40 tahun yang menghadapi fase anak pilih-pilih makanan.',
      'Perlu dicatat secara jujur bahwa keduanya merupakan hipotesis strategis berdasarkan pedoman MPASI, bukan hasil survei responden lapangan. Foto dan kutipan merupakan visualisasi AI fiktif.',
      `Konteks Sari (Segmen 01, bayi 6–12 bulan, area urban, mengandalkan pengasuh/daycare): mencari info gizi di Google/TikTok saat istirahat atau malam hari; khawatir tersedak, pengawet, dan MSG; merespons entry SKU Abon 50g (${formatPortfolioIdr(PORTFOLIO_TIKTOK_SHOP_PRICING.abon.smallPrice)}–${formatPortfolioIdr(PORTFOLIO_TIKTOK_SHOP_PRICING.abon.largePrice)} di TikTok Shop), tabel gizi per 10g, serta Dual Checkout WhatsApp.`,
      `Konteks Zahra (Segmen 02, balita 8–24 bulan+, terbiasa memasak menu keluarga): aktif di grup WA parenting dan TikTok Live; khawatir anak bosan (GTM), pengolahan protein tanpa amis, dan izin produksi/standar dapur; tertarik Paket Bundling 3 Varian terverifikasi di TikTok Shop (Mulai ${formatPortfolioIdr(PORTFOLIO_VERIFIED_BUNDLE_PRICING.tiktokShopTulangKuat.listingStartPrice)}), gratis ongkir ≥ Rp120.000, dan panduan resep WA Bunda Care.`,
      'Klik foto Sari atau Zahra jika ingin melihat ringkasan snapshot dan rekomendasi produknya. Mari kita ikuti langkah perjalanan Sari pada slide berikutnya.',
    ],
  },
  {
    number: 11,
    id: 'slide-06',
    chapter: 'strategi',
    kicker: 'THE CUSTOMER JOURNEY',
    shortTitle: 'Customer journey',
    headline: 'How Parents Meet SobatBunda',
    subtitleId: 'Peta empat fase perjalanan Bunda dari pencarian pertama hingga pembelian ulang.',
    surface: 'cream',
    isDark: false,
    transition: 'pathTrace',
    presenterNotes: [
      'Catatan akademik: perjalanan ini merupakan hipotesis perjalanan persona fiktif (Bu Sari) berdasarkan observasi kategori MPASI — bukan hasil survei responden lapangan.',
      '01 — Discover (TOFU · Awareness) — Strategi: Artikel edukasi GTM · TikTok Ads edukasi · Konten pengenalan & LIVE | Target KPI: Views & New Users.',
      '02 — Explore (MOFU · Interest) — Strategi: Panduan varian & izin pangan · Perbandingan nutrisi & tekstur · Demo tekstur LIVE | Target KPI: Watch Time & CTR.',
      '03 — Shop (BOFU · Action) — Strategi: CTA katalog & TikTok Shop · Paket bundling 12 varian · Kampanye High-Intent Ads | Target KPI: CVR, Orders & ROAS.',
      '04 — Return (Retention · Repeat) — Strategi: Inspirasi 10 varian Kremesan · Alur restock kanal resmi · Segmen returning | Target KPI: Repeat Order & Rating.',
      'Klik setiap checkpoint secara manual untuk memindahkan pin Sari dan memunculkan gelembung pikirannya setelah ia tiba di tujuan. Setelah ini kita bedah etalase TikTok Shop secara langsung.',
    ],
  },
  {
    number: 12,
    id: 'slide-07',
    chapter: 'strategi',
    kicker: 'STOREFRONT & CATALOG OPTIMIZATION',
    shortTitle: 'Storefront Lab',
    headline: 'Helping Parents Spot Every Variant',
    subtitleId: 'Empat strategi etalase TikTok Shop berbasis tangkapan layar asli katalog SobatBunda.',
    surface: 'pink',
    isDark: false,
    transition: 'deviceChoreo',
    presenterNotes: [
      'Konsep "Storefront Under the Microscope": tangkapan layar asli TikTok Shop @sobatbunda.ofc tetap menjadi sumber bukti utama, lalu detail pentingnya diperbesar langsung dari koordinat gambar asli (1206×2622) agar terbaca di layar kelas.',
      '01 Discoverability membedah rumus judul aktual (MPASI Kremesan Daging Sapi 80g & 125g | Lauk Praktis Bayi | MOMACY) menjadi 5 komponen warna—diposisikan sebagai strategi penamaan yang dimaksudkan untuk mempermudah pencarian, bukan klaim kenaikan peringkat.',
      '02 Visual Branding menyandingkan artwork asli Daging Sapi dan Teri Nasi (palet baby blue, soft pink, warm cream, navy) untuk menunjukkan konsistensi lintas varian tanpa membuat gambar buatan.',
      '03 Product Trust memperbesar informasi label yang tercantum pada banner pemasok (Real Food, Tanpa MSG, Tanpa Pengawet, 9+ Bulan, ukuran 80g & 125g) sekaligus mencatat jujur perbedaan label usia banner terbaru (9+ bln) dengan metadata katalog awal (8M+).',
      '04 Smart Bundling menampilkan listing asli Paket Tulang Kuat & Tumbuh Gigi (3 varian: Teri Nasi, Ikan Kembung, Ikan Lele · Rp138.000) sebagai harga marketplace terverifikasi—bukan penjumlahan otomatis harga satuan TikTok Shop (3 × Rp56.000) dan tanpa mengklaim peningkatan AOV aktual. Selanjutnya kita lihat enam paket bundling lengkap kami.',
    ],
  },
  {
    number: 13,
    id: 'slide-15',
    chapter: 'strategi',
    kicker: 'BUNDLING & PRICING STRATEGY',
    shortTitle: 'Bundle strategy',
    headline: 'Value Bundles for Daily MPASI',
    subtitleId: 'Pameran enam paket bundling katalog web dan perbandingan harga kanal TikTok Shop.',
    surface: 'cream',
    isDark: false,
    transition: 'verticalPush',
    thumbImage: sectionImages.paketBundlingShowcase,
    presenterNotes: [
      'Enam paket bundling 3-varian ditampilkan dari arsip katalog web (Rp99rb–Rp115rb pada tier 80g), sementara di TikTok Shop listing 3-item aktual terverifikasi mulai Rp138.000 dan harga satuan terbaru adalah Kremesan Rp56.000/Rp72.000 serta Abon Rp62.000/Rp110.000. Harga paket tidak dihitung dengan menjumlahkan harga satuan.',
      'Kepatuhan batas harga minimum (MAP) Momacy diposisikan sebagai batasan operasional harga dari produsen. Label 80g/125g adalah nama tier paket (varian Abon berukuran 50g/100g).',
      'Klik tombol Simulasi Margin untuk menguji skenario hipotetis dengan Harga Supplier Momacy terbaru pada Kremesan (HPP Abon dibiarkan kosong karena harga supplier terbaru belum tersedia) — hasilnya bukan laba bersih aktual. Berikutnya kita masuk ke Chapter III soal konten dan SEO.',
    ],
  },

  // ===================== CHAPTER III — Content & SEO (14–17) =====================
  {
    number: 14,
    id: 'chapter-03-cover',
    chapter: 'konten-seo',
    kicker: 'Chapter III',
    shortTitle: 'Chapter III Cover',
    headline: 'Content & SEO',
    subtitleId: 'Ekosistem blog edukasi, strategi SEO organik, dan alur produksi artikel harian.',
    surface: 'cream',
    isDark: false,
    transition: 'fadeScene',
    isChapterCover: true,
    presenterNotes: [
      'Sekarang kita mampir ke "pabrik editorial" SobatBunda di Chapter III.',
      'Di sini kami akan cerita bagaimana blog /artikel tidak sekadar jadi halaman tambahan, enam fondasi SEO yang kami siapkan agar mudah ditemukan orang tua, sampai alur produksi artikel dari riset kata kunci hingga tayang tiap pagi lewat Notion CMS.',
    ],
  },
  {
    number: 15,
    id: 'slide-08',
    chapter: 'konten-seo',
    kicker: 'THE CONTENT ECOSYSTEM',
    shortTitle: 'Blog architecture',
    headline: 'More Than a Blog.',
    subtitleId: 'Edukasi dahulu, promosi kemudian — ekosistem editorial SobatBunda di /artikel.',
    surface: 'cream',
    isDark: false,
    transition: 'layerAssemble',
    presenterNotes: [
      'Slide ini menegaskan identitas blog /artikel sebagai ekosistem editorial SobatBunda: edukasi dahulu, promosi kemudian. Seluruh total artikel dan distribusi kategori dihitung dinamis dari dataset CMS terverifikasi yang sama (jika Live CMS aktif maka memakai feed langsung; saat offline memakai arsip bundled fallback sehingga jumlah kategori selalu cocok dengan total).',
      'Catatan verifikasi arsitektur: rancangan akademik awal mencantumkan Notion CMS → Astro → Vercel. Setelah verifikasi repositori produksi aktual (package.json, vercel.json, api/articles.ts), implementasi yang berjalan adalah Notion CMS (Content Management) → React + Vite dengan SSR prerender (Web Framework) → Vercel (Deployment & scheduled cron).',
      'Visualisasi kabel energi di bagian bawah bersifat konseptual untuk menggambarkan alur arsitektur konten dari Notion CMS ke React + Vite hingga tayang di Vercel — bukan monitor transfer data real-time.',
      'Secara default pratinjau browser lokal tampil cepat tanpa ketergantungan jaringan, sementara tombol Muat Live tersedia untuk memuat halaman /artikel langsung.',
    ],
  },
  {
    number: 16,
    id: 'slide-09',
    chapter: 'konten-seo',
    kicker: 'OUR RECIPE FOR ORGANIC GROWTH',
    shortTitle: 'SEO strategy',
    headline: 'Six Ingredients Behind Discovery',
    subtitleId: 'Enam bahan SEO yang diramu menjadi satu fondasi pertumbuhan organik.',
    surface: 'cream',
    isDark: false,
    transition: 'constellation',
    presenterNotes: [
      'Kontrol presentasi: slide ini manual penuh (tanpa autoplay). Klik enam toples dalam urutan apa pun untuk menuangkannya ke mangkuk dan membuka ringkasan singkat; saat 6/6 terkumpul, animasi mengaduk dan pesan penutup muncul otomatis. Gunakan Reset Recipe untuk mengulang.',
      '01 Keyword Research — Fokus pada kebutuhan pencarian (search demand): memetakan kata kunci potensial seputar MPASI berdasarkan intensi pencarian (Informational, How-To, Recipe, Commercial Investigation) serta deteksi duplikasi. Catatan bukti: volume pencarian dan CPC Google Keyword Planner belum diekspor secara resmi.',
      '02 On-Page SEO — Setiap halaman blog /artikel/[slug] memakai judul SEO, meta description, hierarki subjudul H1–H3, URL bersih, penempatan kata kunci alami, dan teks alternatif (alt text) gambar.',
      '03 Internal Linking — Pemeriksa tautan menjaga akurasi koneksi antara artikel terbit, halaman kategori (/shop, /shop/kremesan, /shop/abon, /bandingkan), dan 12 halaman SKU (/product/[slug]) agar pengunjung tidak menemui tautan rusak.',
      '04 Technical SEO — Situs dilengkapi robots.txt yang mengarah ke sitemap.xml, URL kanonikal, data terstruktur JSON-LD (BlogPosting & Product), serta prerender SSR. Halaman presentasi /portfolio dan /admin/live-sessions disetel noindex, nofollow.',
      '05 Content Strategy — Fokus pada perencanaan editorial dan produksi konten: menentukan topik, lima kategori (Nutrisi Bayi, Resep MPASI, Tips Bunda, Parenting, Produk SobatBunda), dan jadwal publikasi artikel edukasi berujukan IDAI, WHO, Kemenkes, serta AAP. Alur editorial memadukan kurasi tim dan asistensi AI (bukan kepengarangan medis pribadi).',
      '06 Search Monitoring — Tag verifikasi kepemilikan Google Search Console dan pemasangan GA4 sudah terhubung di situs. Catatan bukti: slide ini belum menampilkan laporan klik, impresi, CTR, maupun posisi organik sebagai hasil performa terverifikasi.',
    ],
  },
  {
    number: 17,
    id: 'slide-10',
    chapter: 'konten-seo',
    kicker: 'THE EDITORIAL ENGINE',
    shortTitle: 'Editorial engine',
    headline: 'A Fresh Article Every Morning',
    subtitleId: 'Alur produksi konten dari perencanaan topik, penulisan draf, penyuntingan & QC, hingga terbit 08.00 WIB.',
    surface: 'navy',
    isDark: true,
    transition: 'diagonal',
    presenterNotes: [
      'Alur editorial berjalan dalam empat tahap: Plan & Brief (strategi keyword, pemetaan intent TOFU/MOFU/BOFU, dan antrean topik), Draft (naskah awal dari Notion CMS), Edit & QC (penyuntingan bahasa ramah Bunda, cek internal link ke katalog/TikTok Shop CTA, serta penyaringan topik sensitif bayi <12 bulan), lalu Publish terjadwal pukul 08.00 WIB lewat cron Vercel.',
      'Perlu ditegaskan: penyaringan QC memadukan kurasi tim dan asistensi AI — bukan validasi dokter anak maupun ahli gizi klinis tersertifikasi, dan belum mencakup data performa trafik/konversi aktual.',
      'Animasi pesawat kertas menulis "SobatBunda" berjalan otomatis tanpa menghalangi navigasi slide. Selanjutnya, kita masuk ke Chapter IV untuk melihat eksekusi kampanye dan pengukuran hasilnya.',
    ],
  },

  // ===================== CHAPTER IV — Campaigns & Performance (18–24) =====================
  {
    number: 18,
    id: 'chapter-04-cover',
    chapter: 'media-ekonomi',
    kicker: 'Chapter IV',
    shortTitle: 'Chapter IV Cover',
    headline: 'Campaigns & Performance',
    subtitleId: 'TikTok LIVE, TikTok Ads, ruang analitik GSC & GA4, hingga rekap Seller Center.',
    surface: 'navy',
    isDark: true,
    transition: 'fadeScene',
    isChapterCover: true,
    presenterNotes: [
      'Di Chapter IV, kita masuk ke ruang kendali kampanye dan performa SobatBunda.',
      'Ada empat ruang yang saling terhubung: perjalanan TikTok LIVE dari sesi UTS sampai pasca-UTS, kampanye TikTok Ads sebagai satu-satunya kanal iklan berbayar kami, infrastruktur pengukuran GSC dan GA4, lalu performa toko dari Seller Center. Semua animasi pembuka di slide ini murni ilustratif, sementara data aktual kita buka di slide berikutnya.',
    ],
  },
  {
    number: 19,
    id: 'slide-12',
    chapter: 'media-ekonomi',
    kicker: 'THE LIVE CHRONICLE · OFFICIAL UTS SESSION',
    shortTitle: 'The Day We Went LIVE',
    headline: 'The Day We Went LIVE.',
    subtitleId: 'Sesi praktikum resmi UTS 60 menit @sobatbunda.ofc: demo tekstur dan tanya jawab spontan.',
    surface: 'cream',
    isDark: false,
    transition: 'verticalPush',
    presenterNotes: [
      'Mulai dari konsep yang dibawa saat sesi UTS: demonstrasi tekstur dan cara penyajian produk MPASI SobatBunda secara langsung agar Bunda bisa melihat konsistensi produk tanpa terasa seperti skrip kaku.',
      'Lanjutkan ke topik pertanyaan yang umumnya muncul dari audiens — mulai dari kesesuaian usia, komposisi, tekstur, hingga pilihan varian. Catatan: contoh narasi di slide bersifat draf dan perlu dikonfirmasi langsung dengan pengalaman tim saat siaran.',
      'Tutup dengan tantangan pelaksanaan LIVE, terutama menjaga alur interaksi agar tidak terjadi jeda dan menjawab pertanyaan secara spontan. Target praktikum 60 menit dibedakan jelas dari durasi aktual yang menunggu verifikasi bukti; tombol UTS LIVE Passport di kanan atas membuka bukti asli begitu sesi ditandai.',
    ],
  },
  {
    number: 20,
    id: 'slide-live-journey',
    chapter: 'media-ekonomi',
    kicker: 'THE LIVE CHRONICLE · NOV 2026 – JAN 2027',
    shortTitle: 'Beyond the Exam',
    headline: 'Beyond the Exam.',
    subtitleId: 'Every session. Every milestone. Every lesson.',
    surface: 'blue',
    isDark: false,
    transition: 'pathTrace',
    presenterNotes: [
      'Setiap sesi LIVE yang selesai diproses otomatis membentuk checkpoint kronologis sepanjang jalan berkelok dari November 2026 hingga Januari 2027.',
      'Tata letak menyesuaikan jumlah sesi secara otomatis (polaroid besar untuk 1–7 sesi, jalur serpentin bertingkat dan pin ringkas dengan pratinjau untuk 15–30+ sesi).',
      'Efek glow merah muda (25% teratas) dan halo emas (rekor likes tertinggi) aktif otomatis setelah minimal 3 sesi tervalidasi, sementara tonggak UTS tetap beridentitas burgundy.',
    ],
  },
  {
    number: 21,
    id: 'slide-13',
    chapter: 'media-ekonomi',
    kicker: 'THE LIVE CHRONICLE · CUMULATIVE IMPACT',
    shortTitle: 'The Impact of Showing Up',
    headline: 'The Impact of Showing Up.',
    subtitleId: 'Akumulasi interaksi sesi selesai sebelum, saat, dan sesudah UTS — terpisah dari penjualan.',
    surface: 'cream',
    isDark: false,
    transition: 'verticalPushOut',
    presenterNotes: [
      'Total kumulatif dihitung otomatis dari setiap sesi selesai yang unik dan tervalidasi tanpa menjumlahkan metrik non-aditif seperti peak concurrent viewers atau rata-rata durasi tonton.',
      'Tiga kartu fase (Before UTS, UTS Milestone, After UTS) bergerak menyatu ke angka utama dengan penanda cakupan data dan nilai perkiraan (≈) secara jujur.',
      'Catatan rekap tim historis disimpan terpisah di Audit Sumber Data agar tidak terjadi penghitungan ganda maupun klaim penjualan yang tidak terverifikasi. Selanjutnya kita lihat performa kampanye TikTok Ads.',
    ],
  },
  {
    number: 22,
    id: 'slide-14',
    chapter: 'media-ekonomi',
    kicker: 'PAID MEDIA · TIKTOK ADS ONLY',
    shortTitle: 'TikTok Ads Performance',
    headline: 'TikTok Ads Performance',
    subtitleId: 'TikTok Ads adalah satu-satunya kanal iklan berbayar tim — menampilkan data kampanye aktual saat tersedia.',
    surface: 'cream',
    isDark: false,
    transition: 'verticalPush',
    presenterNotes: [
      'Tim UNUSUAL telah menjalankan kampanye TikTok Ads sebagai satu-satunya kanal iklan berbayar dalam proyek ini — kami tidak menjalankan iklan Google Ads.',
      'Slide ini terhubung langsung ke sumber sinkronisasi Google Sheets (/api/analytics/tiktok-ads). Metrik spend, impresi, CTR, CPC, pesanan, dan ROAS hanya ditampilkan saat rekaman aktual tersedia.',
      'Jika sinkronisasi belum memuat angka terbaru, slide secara jujur menampilkan status menunggu data beserta tiga sudut materi kreatif kampanye tanpa angka simulasi.',
    ],
  },
  {
    number: 23,
    id: 'slide-analytics-room',
    chapter: 'media-ekonomi',
    kicker: 'GOOGLE ADS & ANALYTICS · MEASUREMENT INFRASTRUCTURE',
    shortTitle: 'Analytics control room',
    headline: 'Houston, We Have Data.',
    subtitleId: 'Turning search visibility and website interactions into measurable insights.',
    surface: 'navy',
    isDark: true,
    transition: 'fadeScene',
    presenterNotes: [
      'Setelah membangun website dan ekosistem konten SobatBunda, kami menghubungkan dua instrumen pengukuran digital, yaitu Google Search Console dan Google Analytics 4.',
      'Search Console membantu kami memahami visibilitas website di Google, sementara GA4 digunakan untuk mengukur interaksi pengunjung setelah mereka memasuki website.',
      'Kami juga telah menerapkan custom event tracking untuk aktivitas penting, seperti membaca artikel, melihat produk, dan menambahkan produk ke keranjang. Dengan demikian, SobatBunda memiliki fondasi pengukuran yang dapat digunakan untuk evaluasi dan pengembangan strategi berikutnya.',
      'Catatan: seluruh tombol interaktif pada konsol (Event Simulation) hanya simulasi ilustratif di dalam presentasi dan tidak dikirim ke properti GA4 produksi.',
    ],
  },
  {
    number: 24,
    id: 'slide-store-numbers',
    chapter: 'media-ekonomi',
    kicker: 'FINAL SELLER CENTER PERFORMANCE',
    shortTitle: 'Store in numbers',
    headline: 'Our Store, In Numbers.',
    subtitleId: 'Final Seller Center Performance.',
    surface: 'cream',
    isDark: false,
    transition: 'iris',
    presenterNotes: [
      'Slide ini menampilkan performa toko TikTok Shop SobatBunda dari laporan resmi Seller Center dalam bentuk etalase miniatur interaktif dengan logo resmi ibu-dan-bayi SobatBunda.',
      'Panel kiri (Pra-UTS) dan kanan (Pasca-UTS) menampilkan lima metrik inti beserta indikator perubahan otomatis; pengunjung unik tidak dijumlahkan antar periode dan tingkat konversi tidak dirata-ratakan.',
      'Indikator Rating dan Retur terintegrasi di alas etalase. Kenaikan positif ditandai hijau, penurunan negatif merah lembut, dan pada tingkat retur penurunan ditandai sebagai kondisi yang lebih baik.',
      'Selama belum ada screenshot Seller Center yang diunggah dan disetujui admin melalui /admin/live-sessions (tab Seller Center), seluruh angka ditampilkan sebagai tanda hubung (—) dan podium tiga SKU terlaris dibiarkan kosong tanpa data fiktif.',
      'Klik tombol Bukti Seller Center di kanan bawah untuk membuka galeri tangkapan layar asli yang sudah disetujui dan diredaksi bila memuat data sensitif. Berikutnya kita masuk ke Chapter V untuk evaluasi dan rekomendasi.',
    ],
  },

  // ===================== CHAPTER V — Evaluation & Recommendations (25–32) =====================
  {
    number: 25,
    id: 'chapter-05-cover',
    chapter: 'refleksi-pengesahan',
    kicker: 'Chapter V',
    shortTitle: 'Chapter V Cover',
    headline: 'Evaluation & Recommendations',
    subtitleId: 'Arsip bukti autentik, audit hambatan, usulan MOMACY DAILY, roadmap, dan penutup.',
    surface: 'cream',
    isDark: false,
    transition: 'fadeScene',
    isChapterCover: true,
    presenterNotes: [
      'Di bab terakhir ini, kami duduk di meja evaluasi untuk meninjau apa yang sudah terverifikasi, apa saja hambatannya, dan langkah apa yang kami sarankan untuk MOMACY ke depan.',
      'Kita akan membuka arsip bukti proyek, membedah titik perbaikan, membandingkan identitas MOMACY dengan usulan konseptual MOMACY DAILY, merangkum kontribusi tiga mata kuliah, lalu menutup dengan momen di balik layar tim UNUSUAL.',
    ],
  },
  {
    number: 26,
    id: 'slide-16',
    chapter: 'refleksi-pengesahan',
    kicker: 'PRODUCTION EVIDENCE',
    shortTitle: 'Production evidence',
    headline: 'Authenticated Project Archive',
    subtitleId: 'Arsip bukti autentik storefront, katalog TikTok Shop, dan dokumentasi foto produksi.',
    surface: 'navy',
    isDark: true,
    transition: 'filmstrip',
    thumbImage: sectionImages.heroBaby,
    presenterNotes: [
      'Slide ini berbeda dari Behind the Scenes: di sini hanya ditampilkan dokumentasi autentik dan tangkapan layar aktual yang sudah terverifikasi di repositori proyek.',
      'Klik foto mana pun untuk membuka tampilan perbesaran (lightbox) agar detail listing dan paket bundling TikTok Shop mudah dibaca di layar kelas.',
      'Lampiran yang belum tersedia—ekspor TikTok Ads, Seller Center, dan Live Center—dirangkum dalam satu baris catatan tanpa membuat kartu kosong.',
    ],
  },
  {
    number: 27,
    id: 'slide-18-eval',
    chapter: 'refleksi-pengesahan',
    kicker: 'BOTTLENECK AUDIT',
    shortTitle: 'Where Can We Improve?',
    headline: 'Where Can We Improve?',
    subtitleId: 'Evaluasi hambatan dalam ekosistem digital SobatBunda.',
    surface: 'cream',
    isDark: false,
    transition: 'slideUpReveal',
    presenterNotes: [
      'Slide ini berfokus pada audit hambatan (bottleneck) dalam tiga tahap corong: Traffic & Discovery, Content & Trust, dan Conversion & Sales. Setiap klaim dibedakan secara jujur antara temuan parsial yang terverifikasi dan hipotesis yang masih menunggu ekspor data lengkap.',
      'Capaian nyata yang tetap menjadi fondasi proyek: storefront 12 varian / 24 SKU dan blog CMS telah dibangun aktif, serta delapan sesi TikTok LIVE telah terlaksana dengan rekap historis 30.828 likes.',
      'Pembelajaran utama lapangan: calon pembeli membutuhkan kejelasan cepat mengenai alergi dan tekstur (serta keselarasan label usia 8M+ vs 9M+ di katalog), sementara batas harga minimum (MAP) produsen menuntut komunikasi nilai paket yang jelas.',
      'Keterbatasan bukti saat ini: kesimpulan performa trafik organik, iklan berbayar TikTok Ads, klik artikel ke katalog, dan konversi penjualan baru dapat dikonfirmasi sepenuhnya setelah ekspor resmi GSC, GA4, Live Center, TikTok Ads, dan Seller Center tersedia.',
    ],
  },
  {
    number: 28,
    id: 'slide-17',
    chapter: 'refleksi-pengesahan',
    kicker: 'BRAND CONCEPT PROPOSAL',
    shortTitle: 'MOMACY, Reimagined.',
    headline: 'MOMACY, Reimagined.',
    subtitleId: 'Usulan pengembangan identitas merek MOMACY.',
    surface: 'cream',
    isDark: false,
    transition: 'beforeAfter',
    thumbImage: sectionImages.kremesanPack,
    presenterNotes: [
      'Slide ini membandingkan identitas visual MOMACY yang ada saat ini (kiri) dengan usulan konseptual pengembangan merek MOMACY DAILY dari Tim UNUSUAL (kanan).',
      'Tiga poin pada kolom kiri — Brand Recall, Visual Consistency, dan Product Differentiation — merupakan hipotesis audit visual tim berdasarkan observasi kemasan dan logo saat ini, bukan hasil riset konsumen final.',
      'Rasional penamaan MOMACY DAILY: kata "MOMACY" mempertahankan ekuitas merek yang sudah dikenal, sedangkan "DAILY" menegaskan posisi sebagai lauk MPASI harian yang praktis dan mudah dirotasi setiap waktu makan.',
      'Positioning: lauk MPASI harian berbasis protein hewani untuk orang tua dengan mobilitas tinggi. Tagline: "Praktis, Penuh Rasa." Tone of Voice: Hangat, Empatik, Informatif, dan Tidak Menggurui.',
      'Penting untuk ditegaskan: usulan ini bersifat konseptual, belum menjadi identitas resmi MOMACY, dan membutuhkan validasi serta penelusuran merek terdaftar melalui PDKI sebelum digunakan secara komersial.',
    ],
  },
  {
    number: 29,
    id: 'slide-19-rec',
    chapter: 'refleksi-pengesahan',
    kicker: 'STRATEGIC ROADMAP',
    shortTitle: "What's Next for MOMACY?",
    headline: "What's Next for MOMACY?",
    subtitleId: 'Tiga rekomendasi tindak lanjut yang terhubung langsung dengan hasil audit Slide 27.',
    surface: 'blue',
    isDark: false,
    transition: 'directionalSlide',
    presenterNotes: [
      'Roadmap ini ditujukan langsung kepada pemilik MOMACY dan menghubungkan setiap tahap rekomendasi dengan bottleneck pada Slide 27: Product & Packaging menjawab Content & Trust, Digital Ecosystem menjawab Traffic & Discovery, dan Sales & Operations menjawab Conversion & Sales.',
      'Indikator evaluasi terukur Tahap 01 (Product & Packaging): umpan balik pembeli terhadap paket tester 3 varian, tingkat pertanyaan berulang mengenai usia/komposisi/alergi saat LIVE atau chat, serta konsistensi kelengkapan informasi pada label.',
      'Indikator evaluasi terukur Tahap 02 (Digital Ecosystem): tren impresi dan klik organik di Google Search Console, interaksi artikel edukasi di GA4, serta rasio klik dari halaman artikel menuju katalog produk.',
      'Indikator evaluasi terukur Tahap 03 (Sales & Operations): klik produk dan pesanan per sesi LIVE, tingkat konversi, GMV, serta tingkat retur pada laporan resmi Seller Center, dilengkapi evaluasi CTR/CPC dari laporan TikTok Ads aktual.',
      'Tidak ada target angka atau janji hasil bisnis yang diklaim sebelum baseline ekspor resmi tersedia.',
    ],
  },
  {
    number: 30,
    id: 'slide-20-synth',
    chapter: 'refleksi-pengesahan',
    kicker: 'INTEGRATED PROJECT SYNTHESIS',
    shortTitle: 'Project synthesis',
    headline: 'Three Courses. One Storefront.',
    subtitleId: 'Sintesis kontribusi tiga mata kuliah Semester 5 dalam satu ekosistem digital SobatBunda.',
    surface: 'navy',
    isDark: true,
    transition: 'iris',
    presenterNotes: [
      'Tiga mata kuliah (9 SKS) menyatu dalam satu storefront: E-Commerce menghadirkan katalog 24 SKU Momacy, bundling, dan 8 sesi TikTok LIVE; Content Marketing: Blog membangun /artikel dan SEO teknis; Google Ads & Analytics menjadi payung perencanaan serta evaluasi TikTok Ads (kanal iklan tunggal) dan pengukuran kanal berbasis bukti.',
      'Hasilnya bukan sekadar konsep kelas, melainkan platform digital aktif yang dibangun dan dievaluasi secara jujur tanpa memalsukan metrik atau mengklaim alat yang belum digunakan. Sebelum menutup, mari kita lihat momen di balik layar perjalanan tim UNUSUAL.',
    ],
  },
  {
    number: 31,
    id: 'slide-03-bts',
    chapter: 'refleksi-pengesahan',
    kicker: 'BEHIND THE SCENES',
    shortTitle: 'Behind the Scenes',
    headline: 'Behind the Scenes',
    subtitleId: 'The moments in between.',
    surface: 'cream',
    isDark: false,
    transition: 'photoShutter',
    presenterNotes: [
      'Sebelum masuk ke ucapan terima kasih, slide ini merangkum dua belas foto momen asli tim UNUSUAL dalam galeri mozaik hidup yang berpindah komposisi secara halus.',
      'Klik foto mana pun untuk memperbesarnya secara penuh tanpa distraksi; mozaik otomatis dijeda selama pratinjau terbuka.',
      'Tombol Pause/Play tersedia di kanan atas untuk menahan komposisi kapan saja. Setelah ini, kita tiba di slide penutup.',
    ],
  },
  {
    number: 32,
    id: 'slide-18',
    chapter: 'refleksi-pengesahan',
    kicker: 'UNUSUAL · SOBATBUNDA',
    shortTitle: 'Closing statement',
    headline: 'Thank You from Our Kitchen Table',
    subtitleId: 'Terima kasih telah menyimak perjalanan tim UNUSUAL bersama SobatBunda.',
    surface: 'wine',
    isDark: true,
    transition: 'photoShutter',
    thumbImage: sectionImages.heroBanner,
    presenterNotes: [
      'Demikian pemaparan ekosistem digital SobatBunda dari tim UNUSUAL STIE Surakarta.',
      'Kami percaya kepercayaan orang tua lahir dari edukasi yang jujur, produk yang transparan, dan konsistensi eksekusi lintas kanal.',
      'Apabila Bapak/Ibu Dosen berkenan meninjau atau mencetak Lembar Pengesahan akademik, tombolnya tersedia langsung di bagian bawah layar ini. Terima kasih atas perhatiannya.',
    ],
  },
];

export const ACADEMIC_METADATA = {
  teamName: 'UNUSUAL',
  institution: 'Sekolah Tinggi Ilmu Ekonomi (STIE) Surakarta',
  shortInstitution: 'STIE Surakarta',
  program: 'S1 Manajemen — Konsentrasi Digital Marketing',
  academicYear: '2026/2027',
  semester: 'Semester 5 · 9 SKS Terpadu',
  tagline: 'Be Better, Be Different, Be Champions',
  caseSubject: 'Momacy MPASI → Ekosistem Digital SobatBunda (Tim UNUSUAL)',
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
      focus: 'Perencanaan kampanye TikTok Ads, evaluasi funnel & unit economics, serta integritas pelaporan',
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
  frameBg: string;
  frameAccent: string;
  photoScale: number;
  photoBottomPct: number;
  photoShiftXPct: number;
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
    photoSrc: '/images/team/yanuar.webp',
    frameBg: '#F7B8C4',
    frameAccent: '#FFF7E8',
    photoScale: 1.24,
    photoBottomPct: -16.5,
    photoShiftXPct: -2.5,
    offsetY: -12,
    realizedActivities: [
      'Pengembangan website e-commerce SobatBunda, sistem artikel/blog CMS, dan portofolio interaktif.',
      'Perumusan strategi digital marketing, identitas branding, serta copywriting halaman utama & katalog.',
      'Pengelolaan awal akun TikTok, penyusunan katalog TikTok Shop (24 SKU patuh MAP), serta koordinasi proyek lintas mata kuliah.',
    ],
    plannedResponsibilities: [
      'Content planning terjadwal lintas kanal untuk mendukung siklus publikasi harian.',
      'Perencanaan dan evaluasi kampanye TikTok Ads serta pelaporan performa kanal.',
    ],
  },
  {
    id: 'member-02',
    name: 'Maria Anggraini',
    nim: '24110133',
    role: 'Content Scriptwriter & Live Host',
    isPlaceholder: false,
    avatarVariant: 2,
    photoSrc: '/images/team/maria.webp',
    frameBg: '#83BDD9',
    frameAccent: '#FFF7E8',
    photoScale: 1.62,
    photoBottomPct: -32,
    photoShiftXPct: 1,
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
    photoSrc: '/images/team/cindy.webp',
    frameBg: '#83BDD9',
    frameAccent: '#FCC4C4',
    photoScale: 1.42,
    photoBottomPct: -22.5,
    photoShiftXPct: -1,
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
    photoSrc: '/images/team/oni.webp',
    frameBg: '#F7B8C4',
    frameAccent: '#BCE4F4',
    photoScale: 1.48,
    photoBottomPct: -29,
    photoShiftXPct: -2,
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
    photoSrc: '/images/team/dama2.png',
    frameBg: '#83BDD9',
    frameAccent: '#FFF7E8',
    photoScale: 1.3,
    photoBottomPct: -28.5,
    photoShiftXPct: 1.5,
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

export type BehindTheScenesOrientation = 'landscape' | 'portrait';

export interface BehindTheScenesPhoto {
  id: string;
  photoSrc: string;
  alt: string;
  orientation: BehindTheScenesOrientation;
}

/**
 * 12 foto momen Behind the Scenes Tim UNUSUAL.
 * Orientasi dicocokkan langsung dengan rasio asli berkas di /public/images/bts/
 * agar komposisi mozaik menjaga subjek tetap proporsional tanpa metadata fiktif.
 */
export const BEHIND_THE_SCENES_ITEMS: BehindTheScenesPhoto[] = [
  {
    id: 'bts-01',
    photoSrc: '/images/bts/unusual (1).webp',
    alt: 'Behind the scenes moment 1',
    orientation: 'landscape',
  },
  {
    id: 'bts-02',
    photoSrc: '/images/bts/unusual (2).webp',
    alt: 'Behind the scenes moment 2',
    orientation: 'landscape',
  },
  {
    id: 'bts-03',
    photoSrc: '/images/bts/unusual (3).webp',
    alt: 'Behind the scenes moment 3',
    orientation: 'landscape',
  },
  {
    id: 'bts-04',
    photoSrc: '/images/bts/unusual (4).webp',
    alt: 'Behind the scenes moment 4',
    orientation: 'portrait',
  },
  {
    id: 'bts-05',
    photoSrc: '/images/bts/unusual (5).webp',
    alt: 'Behind the scenes moment 5',
    orientation: 'portrait',
  },
  {
    id: 'bts-06',
    photoSrc: '/images/bts/unusual (6).webp',
    alt: 'Behind the scenes moment 6',
    orientation: 'portrait',
  },
  {
    id: 'bts-07',
    photoSrc: '/images/bts/unusual (7).webp',
    alt: 'Behind the scenes moment 7',
    orientation: 'landscape',
  },
  {
    id: 'bts-08',
    photoSrc: '/images/bts/unusual (8).webp',
    alt: 'Behind the scenes moment 8',
    orientation: 'portrait',
  },
  {
    id: 'bts-09',
    photoSrc: '/images/bts/unusual (9).webp',
    alt: 'Behind the scenes moment 9',
    orientation: 'portrait',
  },
  {
    id: 'bts-10',
    photoSrc: '/images/bts/unusual (10).webp',
    alt: 'Behind the scenes moment 10',
    orientation: 'portrait',
  },
  {
    id: 'bts-11',
    photoSrc: '/images/bts/unusual (11).webp',
    alt: 'Behind the scenes moment 11',
    orientation: 'portrait',
  },
  {
    id: 'bts-12',
    photoSrc: '/images/bts/unusual (12).webp',
    alt: 'Behind the scenes moment 12',
    orientation: 'landscape',
  },
];

export type EcosystemChannelId = 'tiktok-shop' | 'tiktok' | 'blog' | 'google-drive';

export interface EcosystemChannelConfig {
  id: EcosystemChannelId;
  no: string;
  name: string;
  tagline: string;
  journeyStep?: string;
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
    id: 'tiktok',
    no: '01',
    name: 'TikTok',
    tagline: 'Demo Tekstur & LIVE',
    journeyStep: 'Discovery',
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
    no: '02',
    name: 'Blog Edukasi',
    tagline: 'Jurnal Gizi Harian',
    journeyStep: 'Education',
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
    id: 'tiktok-shop',
    no: '03',
    name: 'TikTok Shop',
    tagline: 'Etalase 24 SKU Kering',
    journeyStep: 'Purchase',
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
    id: 'google-drive',
    no: '04',
    name: 'Google Drive',
    tagline: 'Arsip Dokumen Tim',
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
      'Pengelolaan TikTok, katalog TikTok Shop, & perencanaan TikTok Ads/analitik',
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
    primaryCourses: 'E-Commerce · TikTok Ads & Analytics Support',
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
  momacySmallPrice: number | null;
  momacyLargePrice: number | null;
  supplierPriceStatus: 'verified' | 'pending_update';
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

export function getCatalogComparisonRows(): SupplierComparisonItem[] {
  return productsData.map((prod: Product) => {
    const pricing = getPortfolioSkuPricing(prod.slug);
    const opt0 = prod.weightOptions[0];
    const opt1 = prod.weightOptions[1];
    return {
      slug: prod.slug,
      name: prod.name,
      variantLabel: prod.variantLabel,
      category: prod.category,
      ageRange: prod.ageRange,
      momacySmallPrice: pricing ? pricing.momacySmallPrice : null,
      momacyLargePrice: pricing ? pricing.momacyLargePrice : null,
      supplierPriceStatus: pricing ? pricing.supplierPriceStatus : 'pending_update',
      smallWeight: pricing?.smallWeight || opt0?.label || (prod.category === 'abon' ? '50g' : '80g'),
      largeWeight: pricing?.largeWeight || opt1?.label || (prod.category === 'abon' ? '100g' : '125g'),
      sobatSmallPrice: pricing?.tiktokSmallPrice ?? (opt0?.price || prod.price),
      sobatLargePrice: pricing?.tiktokLargePrice ?? (opt1?.price || prod.price),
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

export const CANONICAL_ARTICLE_CATEGORIES = [
  'Nutrisi Bayi',
  'Resep MPASI',
  'Tips Bunda',
  'Parenting',
  'Produk SobatBunda',
] as const;

export function normalizeArticleCategory(raw?: string | null): string {
  return canonicalizeArticleCategory(raw);
}

export interface ArticleCategorySummaryItem {
  name: string;
  count: number;
}

/**
 * Single consistent category breakdown shared by Slide 10 (Blog Architecture)
 * and Slide 13 (Published Content Showcase). Preserves canonical order for the
 * 5 core categories and appends any additional live CMS categories so the sum
 * of category counts always equals totalVerifiedArticles.
 */
export function getArticleCategorySummary(articles: Article[]): {
  total: number;
  categories: ArticleCategorySummaryItem[];
} {
  const counts = new Map<string, number>();
  for (const art of articles) {
    const label = normalizeArticleCategory(art.category);
    counts.set(label, (counts.get(label) || 0) + 1);
  }

  const ordered: ArticleCategorySummaryItem[] = CANONICAL_ARTICLE_CATEGORIES.map((name) => ({
    name,
    count: counts.get(name) || 0,
  }));

  const canonicalSet = new Set<string>(CANONICAL_ARTICLE_CATEGORIES);
  const extras = Array.from(counts.entries())
    .filter(([name]) => !canonicalSet.has(name))
    .sort(([a], [b]) => a.localeCompare(b, 'id'));

  for (const [name, count] of extras) {
    ordered.push({ name, count });
  }

  return { total: articles.length, categories: ordered };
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
    title: 'Storefront Hero & Narasi Keluarga',
    category: 'Web E-Commerce UI',
    status: 'verified',
    image: sectionImages.heroBaby,
    summary: 'Halaman utama empatik dengan navigasi usia 6M+ dan 8M+ menuju katalog.',
    detailText:
      'Terverifikasi di repositori produksi (HomeView & aset hero-ibu-suapi-bayi). Menghubungkan storytelling ibu menyuapi bayi langsung ke katalog 12 varian SKU.',
  },
  {
    id: 'ev-tiktok-listing',
    title: 'Listing Produk Aktual TikTok Shop',
    category: 'TikTok Shop Catalog',
    status: 'verified',
    image: '/assets/aistudio/WhatsApp_Image_2026-12-11_at_23.04.21__2__044c0453.jpeg',
    summary: 'Struktur judul kata kunci: MPASI Kremesan Daging Sapi 80g & 125g | MOMACY.',
    detailText:
      'Tangkapan layar asli listing TikTok Shop @sobatbunda.ofc yang memperlihatkan identitas baby blue & soft pink serta transparansi ukuran kemasan 80g & 125g.',
  },
  {
    id: 'ev-tiktok-bundle',
    title: 'Listing Bundling Aktual TikTok Shop',
    category: 'Bundling & AOV',
    status: 'verified',
    image: '/assets/aistudio/WhatsApp_Image_2026-12-11_at_23.04.21__1__fdb6ce77.jpeg',
    summary: 'Paket 3 varian kebutuhan tumbuh gigi & tulang dari Rp138.000 dengan kupon hemat.',
    detailText:
      'Tangkapan layar asli Paket Bundling MPASI Tulang Kuat & Tumbuh Gigi di TikTok Shop @sobatbunda.ofc (Kremesan Teri Nasi, Ikan Kembung & Lele).',
  },
  {
    id: 'ev-momen',
    title: 'Fotografi Meja Makan & Dapur 0% MSG',
    category: 'Creative Production',
    status: 'verified',
    image: sectionImages.momenKecil[0],
    summary: 'Seri foto editorial momen makan keluarga untuk membangun kepercayaan Bunda.',
    detailText:
      'Aset fotografi asli dalam repositori untuk memperlihatkan penyajian nyata lauk MPASI tanpa kesan produk stok generik.',
  },
  {
    id: 'ev-kitchen',
    title: 'Standar Dapur Penirisan & Tanpa Pengawet',
    category: 'Brand Philosophy',
    status: 'verified',
    image: sectionImages.editorialKitchen,
    summary: 'Dokumentasi visual komitmen bahan asli, proses tiris oil-spinner, dan 0% MSG.',
    detailText:
      'Terverifikasi pada halaman /filosofi dan /yang-kami-lakukan sebagai materi edukasi produk bagi orang tua.',
  },
  {
    id: 'ev-gsc-ads',
    title: 'Lampiran Laporan Kampanye TikTok Ads',
    category: 'Paid Media · TikTok Ads',
    status: 'pending',
    summary: 'Ruang unggahan laporan kinerja TikTok Ads setelah kampanye mulai berjalan.',
    detailText:
      'Menunggu ekspor laporan resmi TikTok Ads saat kampanye mulai dijalankan. Tim tidak menjalankan kampanye Google Ads.',
  },
  {
    id: 'ev-tiktok-live',
    title: 'Rekap Ekspor Seller Center & Live Center',
    category: 'Live & Social Commerce',
    status: 'pending',
    summary: 'Ruang unggahan rekap transaksi Seller Center dan metrik tontonan TikTok LIVE.',
    detailText:
      'Menunggu ekspor resmi TikTok Seller Center, laporan penonton Live Center, serta unggahan foto dokumen izin P-IRT/Halal pemasok.',
  },
];
