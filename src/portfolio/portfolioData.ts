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
      'Sekarang, mari kita lihat bagaimana kelima peran tadi terhubung di dalam ekosistem digital SobatBunda.',
    ],
  },
  {
    number: 3,
    id: 'slide-03',
    chapter: 'pendahuluan',
    kicker: 'OUR DIGITAL ECOSYSTEM',
    shortTitle: 'Digital ecosystem',
    headline: 'Four Channels Sharing One Rhythm',
    subtitleId: 'Sinergi etalase TikTok Shop, konten TikTok LIVE, blog edukasi, dan arsip kolaborasi tim.',
    surface: 'navy',
    isDark: true,
    transition: 'iris',
    presenterNotes: [
      'SobatBunda dibangun bukan hanya sebagai satu halaman jualan, melainkan empat titik temu digital yang saling menguatkan.',
      'TikTok Shop berfungsi sebagai etalase 24 SKU kering siap kirim, akun TikTok menjadi ruang demo tekstur dan LIVE interaktif, sementara Blog Edukasi menjawab pertanyaan orang tua sebelum mereka memutuskan membeli.',
      'Silakan klik tiap kanal di bagian bawah untuk melihat pratinjau nyatanya. Selanjutnya, kita masuk ke pameran produk utamanya.',
    ],
  },
  {
    number: 4,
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
    number: 5,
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
    number: 6,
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
    number: 7,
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
    number: 8,
    id: 'slide-08',
    chapter: 'konten-seo',
    kicker: 'THE CONTENT ECOSYSTEM',
    shortTitle: 'Blog architecture',
    headline: 'Our Blog Home at /artikel',
    subtitleId: 'Tampilan langsung halaman /artikel beserta pilar topik, ritme terbit harian, dan 8 fokus kata kunci Bunda.',
    surface: 'cream',
    isDark: false,
    transition: 'layerAssemble',
    presenterNotes: [
      'Di sebelah kanan terdapat tampilan langsung halaman /artikel SobatBunda yang bisa digulir dan dibuka secara interaktif saat presentasi berlangsung.',
      'Di baliknya, website blog ini dikelola lewat naskah Notion yang disunting tim, dijaga jadwal terbitnya setiap pagi pukul 08.00 WIB, dan dikelompokkan ke empat pilar kebutuhan orang tua.',
      'Pendekatan kami sederhana: edukasi tulus terlebih dahulu sebelum menawarkan produk. Mari kita bedah resep SEO di slide berikutnya.',
    ],
  },
  {
    number: 9,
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
      'Kami menggambarkan strategi SEO seperti meracik semangkuk MPASI dengan enam bahan utama: riset kata kunci, optimasi on-page, tautan internal ke produk, technical SEO, strategi konten edukatif, dan pemantauan Search Console.',
      'Lima fondasi teknis sudah berjalan di produksi, sementara laporan angka klik dan impresi Google Search Console masih berstatus menunggu data ekspor resmi tim.',
      'Klik tiap toples bahan jika ingin melihat bukti implementasinya. Selanjutnya, mari kita intip mesin di balik layar yang menjaga artikel tetap terbit setiap hari.',
    ],
  },
  {
    number: 10,
    id: 'slide-10',
    chapter: 'konten-seo',
    kicker: 'THE EDITORIAL ENGINE',
    shortTitle: 'Editorial engine',
    headline: 'A Fresh Article Every Morning',
    subtitleId: 'Alur redaksi harian dari draf Notion, penyuntingan gaya bahasa, gerbang keamanan anak, hingga terbit pukul 08.00 WIB.',
    surface: 'navy',
    isDark: true,
    transition: 'diagonal',
    presenterNotes: [
      'Berbeda dengan tampilan pembaca di slide sebelumnya, slide ini membedah alur dapur redaksi di belakang layar.',
      'Naskah dari Notion diproses melalui penyuntingan gaya bahasa hangat Bunda, lalu disaring oleh gerbang keamanan medis agar klaim berisiko bagi bayi di bawah 12 bulan otomatis ditahan sebelum terbit pukul 08.00 WIB.',
      'Mari kita tekan tombol jalankan alur untuk melihat simulasi tahapannya, lalu kita lihat hasil artikel terbit nyatanya di slide berikut.',
    ],
  },
  {
    number: 11,
    id: 'slide-11',
    chapter: 'konten-seo',
    kicker: 'CONTENT MARKETING SHOWCASE',
    shortTitle: 'Live blog search',
    headline: 'Our Published Reading Corner',
    subtitleId: 'Pojok baca artikel terbit langsung lengkap dengan pencarian topik, filter kategori, dan rincian kualitas konten.',
    surface: 'cream',
    isDark: false,
    transition: 'pageTurn',
    thumbImage: sectionImages.heroBanner,
    presenterNotes: [
      'Di sini kita menggabungkan fungsi pencarian konten dan kurasi arsip artikel terbit dalam satu tampilan pojok baca yang terhubung langsung ke basis data blog SobatBunda.',
      'Bapak/Ibu dapat menyaring berdasarkan kategori maupun mengetik topik seperti GTM atau zat besi. Peringkat nomor satu sampai lima dihitung otomatis oleh sistem kualitas konten internal kami—bukan klaim posisi Google.',
      'Klik judul untuk membuka artikel aslinya atau klik kartu untuk memeriksa detail skornya. Sekarang kita beralih ke kanal siaran langsung TikTok LIVE.',
    ],
  },
  {
    number: 12,
    id: 'slide-12',
    chapter: 'media-ekonomi',
    kicker: 'UTS MILESTONE · TIKTOK LIVE',
    shortTitle: 'TikTok Live execution',
    headline: 'Sixty Unscripted Minutes on TikTok LIVE',
    subtitleId: 'Praktikum siaran langsung 60 menit @sobatbunda.ofc: interaksi spontan audiens dan evaluasi host.',
    surface: 'cream',
    isDark: false,
    transition: 'verticalPush',
    presenterNotes: [
      'Pada ujian tengah semester, tim mengeksekusi siaran langsung berdurasi 60 menit di akun @sobatbunda.ofc dengan demo langsung mangkuk dan sendok bayi.',
      'Tantangan terbesar datang dari pertanyaan spontan penonton soal alergi ikan, tekstur abon untuk 6 bulan, dan GTM, sehingga melatih tim menyederhanakan penjelasan nilai gizi secara cepat.',
      'Detail metrik tontonan terperinci tetap menunggu ekspor resmi Live Center. Mari kita lihat rekap capaian delapan sesi LIVE kami di slide berikutnya.',
    ],
  },
  {
    number: 13,
    id: 'slide-13',
    chapter: 'media-ekonomi',
    kicker: 'TIKTOK LIVE PERFORMANCE',
    shortTitle: 'Campaign metrics',
    headline: '30.828 Total LIVE Likes',
    subtitleId: 'Rekap delapan sesi siaran 27 Sep – 25 Nov 2026: pembelajaran interaksi audiens tanpa klaim penjualan semu.',
    surface: 'cream',
    isDark: false,
    transition: 'verticalPushOut',
    presenterNotes: [
      'Selama delapan kali siaran langsung, @sobatbunda.ofc menghimpun 30.828 likes dengan temuan menarik: 69 persen penonton ternyata laki-laki.',
      'Temuan ini memberi pelajaran penting bagi strategi konten: ayah muda juga aktif mencari informasi lauk bayi, atau algoritma akun baru masih mencari audiens ibu yang lebih spesifik.',
      'Kami memisahkan tegas metrik interaksi ini dari angka penjualan atau GMV agar laporan tetap jujur. Selanjutnya, kita masuk ke strategi iklan berbayar TikTok Ads.',
    ],
  },
  {
    number: 14,
    id: 'slide-14',
    chapter: 'media-ekonomi',
    kicker: 'PAID MEDIA & TIKTOK ADS STRATEGY',
    shortTitle: 'TikTok Ads performance',
    headline: 'Three Campaign Ideas Before Launch',
    subtitleId: 'Peta tiga rencana pesan iklan, alur halaman tujuan, dan kesiapan pencatatan klik sebelum anggaran berjalan.',
    surface: 'cream',
    isDark: false,
    transition: 'verticalPush',
    presenterNotes: [
      'Karena kampanye iklan berbayar belum diaktifkan dan masih menunggu sinkronisasi data anggaran, kami tidak menampilkan angka palsu.',
      'Sebagai gantinya, slide ini memaparkan tiga rencana pesan iklan: menjangkau niat beli langsung, menjawab keluhan anak GTM lewat edukasi, dan menawarkan ulang paket hemat 15%.',
      'Seluruh jalur pengukuran dari lihat produk hingga pesan via WhatsApp sudah disiapkan di website, dan grafik harian akan tampil otomatis ketika data kampanye mulai masuk.',
    ],
  },
  {
    number: 15,
    id: 'slide-15',
    chapter: 'media-ekonomi',
    kicker: 'BUNDLING & PRICING STRATEGY',
    shortTitle: 'Bundle strategy',
    headline: 'More Value in Every Basket',
    subtitleId: 'Enam paket kombinasi di website, perbandingan harga etalase TikTok Shop, dan simulasi margin aman.',
    surface: 'cream',
    isDark: false,
    transition: 'verticalPush',
    thumbImage: sectionImages.paketBundlingShowcase,
    presenterNotes: [
      'Agar tidak terjebak perang harga satuan dan tetap mematuhi aturan harga minimum Momacy, kami merancang enam paket bundling berisi tiga varian produk.',
      'Di website harga paket tercatat mulai Rp99 ribu hingga Rp115 ribu, sedangkan di TikTok Shop listing paket tiga varian kami amati tampil mulai Rp138.000 termasuk opsi gratis ongkir dan kupon bonus.',
      'Presenter juga bisa membuka Simulator Margin di kanan atas untuk menguji dampak biaya admin dan voucher terhadap keuntungan tanpa mengubah harga asli katalog. Mari lihat arsip bukti kreatif kita.',
    ],
  },
  {
    number: 16,
    id: 'slide-16',
    chapter: 'refleksi-pengesahan',
    kicker: 'CREATIVE & STOREFRONT ARCHIVE',
    shortTitle: 'Production evidence',
    headline: 'Inside Our Studio & Storefront Archive',
    subtitleId: 'Papan pin foto produksi keluarga, tangkapan layar aktual TikTok Shop, serta slot laporan resmi tim.',
    surface: 'navy',
    isDark: true,
    transition: 'filmstrip',
    thumbImage: sectionImages.heroBaby,
    presenterNotes: [
      'Seluruh strategi yang kami paparkan dirangkum buktinya di papan arsip ini—mulai dari fotografi meja makan keluarga, filosofi dapur tanpa MSG, hingga tangkapan layar asli katalog dan bundling TikTok Shop.',
      'Dua pelat di ujung tetap dibiarkan terbuka secara transparan sebagai ruang unggahan ekspor resmi analitik dan Seller Center menjelang pelaporan akhir.',
      'Setelah bukti terkumpul, mari lihat arah identitas visual dan rencana kemasan merek SobatBunda ke depannya.',
    ],
  },
  {
    number: 17,
    id: 'slide-17',
    chapter: 'refleksi-pengesahan',
    kicker: 'BRAND IDENTITY & EXTENSION',
    shortTitle: 'Brand extension',
    headline: 'Visual Identity & Future Pouch Vision',
    subtitleId: 'Sistem identitas visual SobatBunda dan konsep kemasan pouch mandiri setelah tahap dropship.',
    surface: 'pink',
    isDark: false,
    transition: 'perspectiveFlip',
    thumbImage: sectionImages.kremesanPack,
    presenterNotes: [
      'Di sebelah kiri terangkum panduan identitas merek SobatBunda—dari palet warna lembut, tipografi Fredoka yang ramah keluarga, hingga elemen ilustrasi khas.',
      'Di sebelah kanan kami memisahkan tegas kemasan jar Momacy yang dipakai saat ini dalam model dropship dengan rancangan konsep standing pouch bermerek SobatBunda untuk fase pengembangan pasca-UAS.',
      'Kita akhiri perjalanan presentasi tim UNUSUAL pada slide penutup.',
    ],
  },
  {
    number: 18,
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
    title: 'Lampiran Ekspor GA4, Search Console & Ads',
    category: 'Analytics Evidence',
    status: 'pending',
    summary: 'Ruang unggahan tangkapan layar indeksasi GSC dan kinerja iklan setelah aktif.',
    detailText:
      'Menunggu ekspor laporan resmi Google Search Console, properti GA4, serta laporan saldo iklan berbayar saat kampanye mulai berjalan.',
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
