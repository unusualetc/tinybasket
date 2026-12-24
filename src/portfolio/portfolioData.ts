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
      'Mari kita mulai dengan berkenalan dengan kelima anggota tim UNUSUAL di balik proyek ini.',
    ],
  },
  {
    number: 2,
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
      'Sekarang, mari kita lihat tujuan utama proyek dan hasil audit awal terhadap produk serta kepatuhan mitra.',
    ],
  },
  {
    number: 3,
    id: 'slide-03-bts',
    chapter: 'pendahuluan',
    kicker: 'BEHIND THE SCENES',
    shortTitle: 'Behind the Scenes',
    headline: 'Behind the Scenes',
    subtitleId: 'Kolase mozaik proses pembuatan proyek SobatBunda oleh tim UNUSUAL.',
    surface: 'cream',
    isDark: false,
    transition: 'photoShutter',
    presenterNotes: [
      'Slide ini menampilkan suasana kerja tim UNUSUAL di balik layar dalam bentuk mozaik dinamis yang berganti komposisi setiap tiga detik.',
      'Dua belas slot saat ini menggunakan placeholder grafis jujur agar tidak menampilkan foto fiktif sebelum dokumentasi asli tim diunggah ke portfolioData.ts.',
      'Tombol Pause/Play tersedia di kanan atas untuk menghentikan gerak saat menjelaskan momen tertentu. Selanjutnya, kita masuk ke tujuan utama proyek tiga mata kuliah.',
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
      'Tiga mata kuliah (9 SKS) terhubung langsung ke satu tujuan: E-Commerce mengelola katalog & TikTok Shop, Content Marketing membangun blog edukasi & SEO organik, sedangkan Google Ads & Analytics menyiapkan pengukuran dan evaluasi kanal.',
      'Pemilihan produk kering suhu ruang merupakan ketentuan awal perkuliahan dari dosen, bukan klaim penemuan strategi tim. Mari kita lihat bagaimana kanal-kanal ini saling terhubung.',
    ],
  },
  {
    number: 5,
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
      'Tab Google Drive otomatis disembunyikan hingga tautan folder resmi tim dikonfigurasi. Selanjutnya, kita masuk ke pameran produk utamanya.',
    ],
  },
  {
    number: 6,
    id: 'slide-04',
    chapter: 'strategi',
    kicker: 'THE SOBATBUNDA COLLECTION',
    shortTitle: 'Product exhibition',
    headline: 'Twelve Jars for Growing Appetites',
    subtitleId: '12 varian protein kering dalam 24 kemasan praktis untuk usia 6 bulan ke atas.',
    surface: 'blue',
    isDark: false,
    transition: 'iris',
    thumbImage: productImages['kremesan-hati-ayam']?.[0] || sectionImages.kategoriKremesan,
    presenterNotes: [
      'Berdasarkan koordinasi dengan pemasok resmi Momacy, kami memfokuskan etalase ke 24 kemasan kering yang aman suhu ruang: 10 varian Kremesan dan 2 varian Abon halus untuk bayi mulai enam bulan.',
      'Setiap toples dapat diklik untuk membuka detail nilai gizi dan perbandingan harga pemasok terhadap harga jual resmi yang menjaga aturan batas harga bawah (MAP).',
      'Setelah memahami produknya, mari kita lihat siapa sosok orang tua yang sebenarnya kami tuju.',
    ],
  },
  {
    number: 7,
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
      'Perlu dicatat secara jujur bahwa keduanya merupakan hipotesis strategis berdasarkan pedoman MPASI, bukan hasil survei responden lapangan.',
      'Klik foto Sari atau Zahra jika ingin melihat kebutuhan dan rekomendasi produknya. Mari kita ikuti langkah perjalanan Sari pada slide berikutnya.',
    ],
  },
  {
    number: 8,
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
      'Perjalanan Bunda tidak dimulai langsung di tombol beli. Dari tahap Discover saat mencari ide menu, Explore untuk membandingkan label, Shop di etalase atau LIVE, hingga Return untuk mencoba varian rasa lain.',
      'Kita bisa menekan setiap titik di peta untuk melihat peran konten edukasi, etalase, dan rencana pelacakan di tiap fase.',
      'Sekarang kita lihat bagaimana etalase TikTok Shop kami dioptimalkan langsung berdasarkan praktik nyata.',
    ],
  },
  {
    number: 9,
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
      'Di Storefront Lab ini kami membedah listing asli TikTok Shop @sobatbunda.ofc melalui empat fokus: penamaan berbasis kata kunci, konsistensi warna baby blue dan soft pink, transparansi label kemasan, dan paket bundling.',
      'Rumus judul kami menempatkan kata kunci utama terlebih dahulu agar relevan saat dicari, lalu diikuti varian, ukuran, dan merek MOMACY—tanpa mengklaim peringkat pencarian otomatis.',
      'Kami juga mencatat jujur perbedaan label usia pada banner kemasan terbaru (9+ bulan) dibandingkan catatan katalog awal (8M+). Selanjutnya, kita lihat sisi website dan blog edukasinya.',
    ],
  },
  {
    number: 10,
    id: 'slide-08',
    chapter: 'konten-seo',
    kicker: 'THE CONTENT ECOSYSTEM',
    shortTitle: 'Blog architecture',
    headline: 'Our Blog Home at /artikel',
    subtitleId: 'Pratinjau rumah blog SobatBunda beserta lima kategori artikel edukasi MPASI.',
    surface: 'cream',
    isDark: false,
    transition: 'layerAssemble',
    presenterNotes: [
      'Slide ini berfokus pada rumah blog aktual SobatBunda di rute /artikel dengan lima kategori: Nutrisi Bayi, Resep MPASI, Tips Bunda, Parenting, dan Produk SobatBunda.',
      'Secara default kami menampilkan pratinjau lokal berkecepatan tinggi agar presentasi di kelas tetap lancar tanpa ketergantungan jaringan; tombol Muat Live di kanan atas tersedia bila ingin memuat rute /artikel langsung.',
      'Jumlah artikel secara transparan memisahkan Live CMS feed dari arsip bundled fallback (22 artikel). Selanjutnya, mari lihat strategi SEO yang membawa pembaca ke blog ini.',
    ],
  },
  {
    number: 11,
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
      'Enam bahan SEO SobatBunda meliputi: (1) Keyword Research berbasis intensi pencarian Bunda dengan deteksi duplikasi, (2) On-Page SEO pada title, meta, H1–H3, dan clean URL /artikel/[slug], (3) Internal Linking terverifikasi ke 12 varian SKU dan artikel terkait.',
      '(4) Technical SEO lewat XML Sitemap, robots.txt, URL kanonikal, serta Schema BlogPosting & Product (halaman /portfolio diberi noindex agar tidak terindeks publik), (5) Content Strategy edukatif pada lima kategori berujukan IDAI/WHO, dan (6) Search Monitoring lewat tag verifikasi Google Search Console.',
      'Lima praktik teknis sudah diimplementasikan pada kode produksi; angka impressions, clicks, CTR, dan posisi rata-rata Google Search Console masih menunggu ekspor resmi tim. Klik toples mana pun untuk menampilkan ringkasan singkatnya secara inline.',
    ],
  },
  {
    number: 12,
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
      'Alur editorial kami berjalan dalam empat tahap utama: Plan & Brief (riset topik & antrean), Draft (penyusunan naskah awal dari Notion), Edit & QC (penyuntingan bahasa ramah Bunda, cek tautan katalog, serta penyaringan topik sensitif bayi <12 bulan), lalu Publish otomatis pukul 08.00 WIB.',
      'Perlu ditegaskan: penyaringan QC memadukan kurasi tim dan asistensi AI—bukan validasi dokter anak maupun ahli gizi klinis tersertifikasi.',
      'Animasi berjalan otomatis tanpa menghalangi navigasi slide. Selanjutnya, mari lihat hasil konten terbit nyata yang kami sajikan.',
    ],
  },
  {
    number: 13,
    id: 'slide-11',
    chapter: 'konten-seo',
    kicker: 'CONTENT MARKETING SHOWCASE',
    shortTitle: 'Published content',
    headline: 'Published Content Showcase',
    subtitleId: 'Pameran editorial artikel terbit aktual lintas kategori SobatBunda.',
    surface: 'cream',
    isDark: false,
    transition: 'pageTurn',
    thumbImage: sectionImages.heroBanner,
    presenterNotes: [
      'Secara default slide ini menampilkan lima artikel pilihan lintas kategori agar keberagaman konten SobatBunda langsung terlihat tanpa perlu mengetik pencarian.',
      'Skor internal editorial sengaja tidak ditampilkan sebagai angka peringkat agar tidak disalahartikan sebagai posisi ranking pencarian Google.',
      'Filter kategori dan pencarian tetap tersedia secara opsional saat sesi tanya jawab; klik kartu untuk pratinjau ringkas atau klik judul untuk membuka artikel aslinya di tab baru.',
    ],
  },
  {
    number: 14,
    id: 'slide-12',
    chapter: 'media-ekonomi',
    kicker: 'UTS MILESTONE · TIKTOK LIVE',
    shortTitle: 'TikTok Live execution',
    headline: 'Sixty Unscripted Minutes',
    subtitleId: 'Praktikum siaran langsung 60 menit @sobatbunda.ofc: demo tekstur dan tanya jawab spontan.',
    surface: 'cream',
    isDark: false,
    transition: 'verticalPush',
    presenterNotes: [
      'Pada ujian tengah semester, tim mengeksekusi siaran langsung berdurasi 60 menit di @sobatbunda.ofc dengan demo tekstur langsung menggunakan mangkuk dan sendok bayi.',
      'Visual ponsel dan komentar berjalan di slide ini adalah ilustrasi rekonstruksi untuk menunjukkan dinamika ruang siaran, bukan tangkapan layar asli maupun ekspor chat.',
      'Tantangan utama datang dari pertanyaan spontan soal alergi ikan, tekstur abon 6 bulan, dan GTM. Metrik Views, Avg Watch Time, dan Product Clicks menunggu ekspor resmi Live Center.',
    ],
  },
  {
    number: 15,
    id: 'slide-13',
    chapter: 'media-ekonomi',
    kicker: 'TIKTOK LIVE PERFORMANCE',
    shortTitle: 'Campaign metrics',
    headline: '30.828 Total LIVE Likes',
    subtitleId: 'Rekap delapan sesi siaran 27 Sep – 25 Nov 2026: metrik interaksi terpisah dari penjualan.',
    surface: 'cream',
    isDark: false,
    transition: 'verticalPushOut',
    presenterNotes: [
      'Selama delapan sesi siaran langsung (27 Sep – 25 Nov 2026), rekap tim mencatat 30.828 likes dan proporsi 69% akun terdaftar berjenis kelamin laki-laki.',
      'Catatan integritas data: angka 69% hanya menunjukkan gender akun terdaftar dan memerlukan verifikasi profil audiens sebelum menyimpulkan demografi penonton (jangan diasumsikan sebagai ayah muda).',
      'Metrik interaksi ini dipisahkan tegas dari GMV, pesanan, maupun performa iklan. Selanjutnya, kita masuk ke TikTok Ads sebagai satu-satunya kanal iklan berbayar tim.',
    ],
  },
  {
    number: 16,
    id: 'slide-14',
    chapter: 'media-ekonomi',
    kicker: 'PAID MEDIA · TIKTOK ADS ONLY',
    shortTitle: 'TikTok Ads plan',
    headline: 'Creative Plan Before Launch',
    subtitleId: 'TikTok Ads adalah satu-satunya kanal iklan berbayar tim — pratinjau konsep pra-tayang.',
    surface: 'cream',
    isDark: false,
    transition: 'verticalPush',
    presenterNotes: [
      'Tim UNUSUAL tidak menjalankan kampanye Google Ads. TikTok Ads merupakan satu-satunya kanal iklan berbayar dalam proyek ini.',
      'Saat ini data sinkronisasi Google Sheets (/api/analytics/tiktok-ads) belum memuat rekaman harian aktual sehingga status ditampilkan sebagai pra-tayang (plan & tracking siap; execution & hasil belum tersedia).',
      'Tiga sudut kreatif: Demo Tekstur (menuju /shop), Solusi GTM (ke /artikel/*), dan Paket Hemat (ke /shop/paket). Struktur UTM rencana: utm_source=tiktok&utm_medium=paid_social dengan utm_content per konsep.',
    ],
  },
  {
    number: 17,
    id: 'slide-14-ga',
    chapter: 'media-ekonomi',
    kicker: 'MEASUREMENT & ANALYTICS',
    shortTitle: 'Analytics & GA4',
    headline: 'Built to Measure Every Click',
    subtitleId: 'Implementasi GA4, Search Console, dan sinkronisasi TikTok Ads untuk mata kuliah Google Ads & Analytics.',
    surface: 'navy',
    isDark: true,
    transition: 'layerAssemble',
    presenterNotes: [
      'Nama mata kuliah resmi adalah Google Ads & Analytics (3 SKS). Secara jujur, tim tidak menjalankan kampanye Google Ads berbayar sehingga slide ini difokuskan pada kesiapan pengukuran nyata website SobatBunda.',
      'Alur event GA4 yang sudah terpasang mencakup: view_item → add_to_cart → begin_checkout / whatsapp_click → purchase. Tag verifikasi Google Search Console sudah disiapkan di kode produksi.',
      'Penting: tracking terpasang tidak sama dengan penjualan. Ekspor laporan GA4, Search Console, dan hasil kampanye TikTok Ads masih menunggu lampiran resmi tim.',
    ],
  },
  {
    number: 18,
    id: 'slide-15',
    chapter: 'media-ekonomi',
    kicker: 'BUNDLING & PRICING STRATEGY',
    shortTitle: 'Bundle strategy',
    headline: 'Value Bundles for Daily MPASI',
    subtitleId: 'Pameran enam paket bundling katalog web dan perbandingan harga kanal TikTok Shop.',
    surface: 'cream',
    isDark: false,
    transition: 'verticalPush',
    thumbImage: sectionImages.paketBundlingShowcase,
    presenterNotes: [
      'Enam paket bundling 3-varian ditampilkan langsung dengan foto produk asli. Di website harga paket tercatat Rp99rb–Rp115rb (hemat referensi ~15%), sedangkan di TikTok Shop listing 3-item teramati mulai Rp138rb dengan bonus dan opsi gratis ongkir.',
      'Kepatuhan batas harga minimum (MAP) Momacy diposisikan sebagai batasan operasional harga dari produsen. Label 80g/125g adalah nama tier paket (varian Abon berukuran 50g/100g).',
      'Klik tombol Simulasi Margin untuk menguji skenario hipotetis HPP, biaya admin, voucher, dan iklan—hasilnya bukan laba bersih aktual. Laporan orders dan AOV menunggu ekspor Seller Center.',
    ],
  },
  {
    number: 19,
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
      'Lampiran yang belum tersedia—ekspor GA4, Google Search Console, TikTok Ads, Seller Center, dan Live Center—dirangkum dalam satu baris catatan tanpa membuat kartu kosong.',
    ],
  },
  {
    number: 20,
    id: 'slide-17',
    chapter: 'refleksi-pengesahan',
    kicker: 'STOREFRONT VISUAL IDENTITY',
    shortTitle: 'Visual identity',
    headline: 'Warm, Playful & Family-First',
    subtitleId: 'Identitas visual storefront SobatBunda yang dibangun Tim UNUSUAL untuk produk Momacy.',
    surface: 'pink',
    isDark: false,
    transition: 'perspectiveFlip',
    thumbImage: sectionImages.kremesanPack,
    presenterNotes: [
      'SobatBunda adalah storefront dan proyek pemasaran digital produk Momacy—bukan produsen makanan mandiri atau merek kemasan terdaftar.',
      'Karena itu, slide ini menyoroti sistem identitas visual yang benar-benar dibuat tim: kepribadian hangat dan ramah Bunda, palet Baby Blue/Soft Pink/Warm Cream/Burgundy/Navy, serta tipografi Fredoka dan Plus Jakarta Sans.',
      'Di sebelah kanan tampak penerapan visual di website bersebelahan dengan kemasan jar aktual milik Momacy.',
    ],
  },
  {
    number: 21,
    id: 'slide-18-eval',
    chapter: 'refleksi-pengesahan',
    kicker: 'PROJECT EVALUATION',
    shortTitle: 'Project evaluation',
    headline: 'What We Built. What We Learned.',
    subtitleId: 'Refleksi nyata capaian, tantangan lapangan, pembelajaran, dan ruang perbaikan Tim UNUSUAL.',
    surface: 'cream',
    isDark: false,
    transition: 'slideUpReveal',
    presenterNotes: [
      'Evaluasi ini merangkum perjalanan nyata proyek: storefront 24 SKU & blog CMS selesai dibangun, delapan sesi TikTok LIVE terlaksana dengan rekap 30.828 likes.',
      'Tantangan lapangan terbesar adalah menjawab pertanyaan tekstur/alergi secara spontan saat LIVE serta menjaga kejelasan nilai paket di tengah batasan harga MAP produsen.',
      'Ruang perbaikan utama adalah melengkapi ekspor resmi Live Center, Seller Center, GA4, dan GSC agar evaluasi tidak berhenti di metrik interaksi.',
    ],
  },
  {
    number: 22,
    id: 'slide-19-rec',
    chapter: 'refleksi-pengesahan',
    kicker: 'FUTURE IMPROVEMENTS',
    shortTitle: 'Recommendations',
    headline: 'Practical Next Steps',
    subtitleId: 'Rekomendasi perbaikan berbasis observasi nyata proyek tanpa rencana ekspansi spekulatif.',
    surface: 'blue',
    isDark: false,
    transition: 'directionalSlide',
    presenterNotes: [
      'Enam rekomendasi ini diturunkan langsung dari temuan nyata tim: menyelaraskan label usia kemasan (8M+ vs 9M+) di kartu SKU, mengangkat pertanyaan penonton LIVE menjadi artikel blog, dan menyiapkan kartu ringkas alergi bagi host.',
      'Untuk iklan berbayar, pengujian TikTok Ads sebaiknya dimulai dari konten organik yang terbukti mendapat respon sebelum memperbesar anggaran.',
      'Di sisi analitik dan pengalaman pelanggan, ekspor rutin bulanan GA4/GSC/Seller Center serta panduan alergi via WhatsApp menjadi prioritas paling realistis.',
    ],
  },
  {
    number: 23,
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
      'Tiga mata kuliah (9 SKS) menyatu dalam satu storefront: E-Commerce menghadirkan katalog 24 SKU Momacy, bundling, dan 8 sesi TikTok LIVE; Content Marketing: Blog membangun /artikel dan SEO teknis; Google Ads & Analytics menyiapkan pengukuran GA4/GSC serta rencana dan sinkronisasi TikTok Ads sebagai kanal iklan tunggal.',
      'Hasilnya bukan sekadar konsep kelas, melainkan platform digital aktif yang dibangun dan dievaluasi secara jujur tanpa memalsukan metrik.',
    ],
  },
  {
    number: 24,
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
    photoSrc: '/images/team/yanuar.webp',
    offsetY: -12,
    realizedActivities: [
      'Pengembangan website e-commerce SobatBunda, sistem artikel/blog CMS, dan portofolio interaktif.',
      'Perumusan strategi digital marketing, identitas branding, serta copywriting halaman utama & katalog.',
      'Pengelolaan awal akun TikTok, penyusunan katalog TikTok Shop (24 SKU patuh MAP), serta koordinasi proyek lintas mata kuliah.',
    ],
    plannedResponsibilities: [
      'Content planning terjadwal lintas kanal untuk mendukung siklus publikasi harian.',
      'Perencanaan dan evaluasi kampanye TikTok Ads serta pengukuran konversi GA4/GSC.',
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
    photoSrc: '/images/team/dama.webp',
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
    photoSrc: '/images/bts/unusual (1).webp',
  },
  {
    id: 'bts-02',
    slotNo: '02',
    category: 'TikTok Live',
    title: 'Set Lampu & Meja Siaran @sobatbunda.ofc',
    caption: 'Slot foto persiapan kamera, pencahayaan ring light, dan produk demo live.',
    palette: 'blue',
    motif: 'live',
    photoSrc: '/images/bts/unusual (2).webp',
  },
  {
    id: 'bts-03',
    slotNo: '03',
    category: 'Product Photography',
    title: 'Tata Properti Studio Kemasan 80g & 125g',
    caption: 'Slot dokumentasi pengambilan gambar detail tekstur kremesan dan abon.',
    palette: 'pink',
    motif: 'studio',
    photoSrc: '/images/bts/unusual (3).webp',
  },
  {
    id: 'bts-04',
    slotNo: '04',
    category: 'Brainstorming',
    title: 'Pemetaan Klaster Keyword & Persona Bunda',
    caption: 'Slot foto papan ide penentuan sudut cerita edukasi MPASI 6M+ hingga GTM.',
    palette: 'navy',
    motif: 'board',
    photoSrc: '/images/bts/unusual (4).webp',
  },
  {
    id: 'bts-05',
    slotNo: '05',
    category: 'Behind the Scenes',
    title: 'Wawancara Mitra Produsen Momacy MPASI',
    caption: 'Slot dokumentasi koordinasi lapangan bersama mitra terkait 24 SKU kering.',
    palette: 'blue',
    motif: 'pack',
    photoSrc: '/images/bts/unusual (5).webp',
  },
  {
    id: 'bts-06',
    slotNo: '06',
    category: 'Kerja Kelompok',
    title: 'Uji Coba Alur Dual Checkout & Notion CMS',
    caption: 'Slot dokumentasi pengujian keranjang web menuju WhatsApp Bunda Care.',
    palette: 'pink',
    motif: 'notes',
    photoSrc: '/images/bts/unusual (6).webp',
  },
  {
    id: 'bts-07',
    slotNo: '07',
    category: 'TikTok Live',
    title: 'Di Balik Layar Demo Tekstur Selama Live',
    caption: 'Slot foto momen interaksi host menjawab pertanyaan tekstur dari penonton.',
    palette: 'navy',
    motif: 'live',
    photoSrc: '/images/bts/unusual (7).webp',
  },
  {
    id: 'bts-08',
    slotNo: '08',
    category: 'Product Photography',
    title: 'Eksperimen Sudut Foto Paket Bundling',
    caption: 'Slot foto komposisi flat-lay untuk tiga varian paket bundling hemat 15%.',
    palette: 'cream',
    motif: 'studio',
    photoSrc: '/images/bts/unusual (8).webp',
  },
  {
    id: 'bts-09',
    slotNo: '09',
    category: 'Brainstorming',
    title: 'Review Naskah Editorial & Referensi IDAI/WHO',
    caption: 'Slot dokumentasi pengecekan fakta gizi dan batasan usia pada artikel.',
    palette: 'burgundy',
    motif: 'board',
    photoSrc: '/images/bts/unusual (9).webp',
  },
  {
    id: 'bts-10',
    slotNo: '10',
    category: 'Behind the Scenes',
    title: 'Quality Check Sampel Kemasan Suhu Ruang',
    caption: 'Slot dokumentasi pemeriksaan label informasi nilai gizi dan segel jar.',
    palette: 'blue',
    motif: 'pack',
    photoSrc: '/images/bts/unusual (10).webp',
  },
  {
    id: 'bts-11',
    slotNo: '11',
    category: 'Kerja Kelompok',
    title: 'Audit Mingguan KPI, UTM & Margin Kontribusi',
    caption: 'Slot dokumentasi rapat evaluasi mingguan antar lima pemegang peran agensi.',
    palette: 'navy',
    motif: 'table',
    photoSrc: '/images/bts/unusual (11).webp',
  },
  {
    id: 'bts-12',
    slotNo: '12',
    category: 'Behind the Scenes',
    title: 'Persiapan Presentasi & Sidang STIE Surakarta',
    caption: 'Slot dokumentasi latihan presentasi akhir tim sebelum penilaian terpadu.',
    palette: 'pink',
    motif: 'notes',
    photoSrc: '/images/bts/unusual (12).webp',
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
    tagline: 'Etalase 24 SKU Kering',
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
    tagline: 'Demo Tekstur & LIVE',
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
    tagline: 'Jurnal Gizi Harian',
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

export const CANONICAL_ARTICLE_CATEGORIES = [
  'Nutrisi Bayi',
  'Resep MPASI',
  'Tips Bunda',
  'Parenting',
  'Produk SobatBunda',
] as const;

export function normalizeArticleCategory(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return 'Lainnya';
  return trimmed === 'Produk Teman Mama' ? 'Produk SobatBunda' : trimmed;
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
    title: 'Lampiran Ekspor GA4, Search Console & TikTok Ads',
    category: 'Ekspor GA4 · GSC · TikTok Ads',
    status: 'pending',
    summary: 'Ruang unggahan tangkapan layar indeksasi GSC dan kinerja TikTok Ads setelah tayang.',
    detailText:
      'Menunggu ekspor laporan resmi Google Search Console, properti GA4, serta laporan TikTok Ads saat kampanye mulai berjalan.',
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
