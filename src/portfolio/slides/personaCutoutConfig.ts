import {
  PORTFOLIO_TIKTOK_SHOP_PRICING,
  PORTFOLIO_VERIFIED_BUNDLE_PRICING,
  formatPortfolioIdr,
} from '../productPricing';

export type PersonaId = 'sari' | 'zahra';

export type PersonaAttributeIcon = 'mapPin' | 'baby' | 'briefcase' | 'home' | 'utensils';
export type PersonaInsightKey = 'painPoints' | 'digitalHabits' | 'buyingBarriers' | 'buyingTriggers';

export interface PersonaSnapshotAttribute {
  icon: PersonaAttributeIcon;
  label: string;
}

export interface PersonaSnapshotInsight {
  key: PersonaInsightKey;
  title: string;
  items: string[];
}

export interface PersonaCutoutConfig {
  id: PersonaId;
  name: string;
  age: number;
  roleTitle: string;
  segmentLabel: string;
  accentTheme: 'blue' | 'pink';
  /**
   * Swap photoSrc with any final transparent-background PNG human cutout
   * (or overwrite the PNG file at /public/images/personas/*).
   * White silhouette contour, paper-cutout shadow, rotation & tape are applied
   * automatically and non-destructively via SVG filter + CSS.
   */
  photoSrc: string;
  photoAlt: string;
  isPlaceholderCutout: boolean;
  quote: string;
  scrapBullets: string[];
  stickyTitle: string;
  stickyPoints: string[];
  recommendedOffer: string;
  recommendedPrice: string;
  /** Concise scannable snapshot shown inside the expanded persona panel. */
  snapshot: {
    attributes: PersonaSnapshotAttribute[];
    insights: PersonaSnapshotInsight[];
  };
  /** Non-visible extended reference data preserved for presenter notes & documentation. */
  details: {
    demographics: string;
    digitalBehavior: string[];
    painPoints: string[];
    objections: string[];
    buyingTriggers: string[];
  };
  /**
   * Normalized framing metrics measured from the 1024x1536 alpha silhouette
   * (alpha >= 128) so both figures share identical visual head-to-shoe height,
   * rest on a matched shoe ground plane, and center inside their torn paper.
   */
  cutoutMetrics: {
    frameScale: number;
    shiftXPct: number;
    shiftYPct: number;
    restRotateDeg: number;
  };
}

/**
 * Konfigurasi sumber gambar & profil Hipotesis Representatif Buyer Persona.
 * Untuk mengganti placeholder dengan foto final PNG transparan:
 * 1) Taruh file PNG transparan baru di /public/images/personas/, ATAU
 * 2) Ganti nilai `photoSrc` pada entri `sari` / `zahra` di bawah ini.
 */
export const PERSONA_CUTOUT_CONFIG: Record<PersonaId, PersonaCutoutConfig> = {
  sari: {
    id: 'sari',
    name: 'Sari',
    age: 27,
    roleTitle: 'The Working Mom',
    segmentLabel: 'Hipotesis Representatif · Segmen 01 (Bayi 6–12 Bulan)',
    accentTheme: 'blue',
    photoSrc: '/images/personas/sari.webp',
    photoAlt: 'Potongan foto Sari, 27 tahun, ibu bekerja yang menyiapkan MPASI praktis',
    isPlaceholderCutout: false,
    quote: '“Pengin si kecil tetap makan protein asli tanpa harus bangun subuh ulek kaldu tiap hari.”',
    stickyTitle: 'Catatan Harian Sari',
    stickyPoints: [
      'Waktu pagi sempit sebelum jam kantor',
      'Butuh lauk tabur siap saji 0% MSG & awet',
      'Cek ulasan & label gizi lewat HP malam hari',
    ],
    recommendedOffer: 'Abon Ayam & Abon Ikan Lele (6M+) · Entry SKU',
    recommendedPrice: `${formatPortfolioIdr(PORTFOLIO_TIKTOK_SHOP_PRICING.abon.smallPrice)} – ${formatPortfolioIdr(PORTFOLIO_TIKTOK_SHOP_PRICING.abon.largePrice)}`,
    scrapBullets: ['Keterbatasan Waktu', 'Kepraktisan', 'Kepercayaan Produk', 'Perilaku Digital'],
    snapshot: {
      attributes: [
        { icon: 'mapPin', label: 'Area urban' },
        { icon: 'baby', label: 'Bayi 6–12 bulan' },
        { icon: 'briefcase', label: 'Kerja & pengasuh' },
      ],
      insights: [
        {
          key: 'painPoints',
          title: 'Pain Points',
          items: [
            'Waktu terbatas',
            'Kekhawatiran tekstur MPASI',
            'Keamanan bahan pangan',
          ],
        },
        {
          key: 'digitalHabits',
          title: 'Digital Habits',
          items: [
            'Google Search',
            'TikTok',
            'WhatsApp Checkout',
          ],
        },
        {
          key: 'buyingBarriers',
          title: 'Buying Barriers',
          items: [
            'Keaslian bahan',
            'Kesesuaian tekstur',
            'Daya simpan produk',
          ],
        },
        {
          key: 'buyingTriggers',
          title: 'Buying Triggers',
          items: [
            'Harga terjangkau',
            'Informasi gizi jelas',
            'Praktis disajikan',
          ],
        },
      ],
    },
    cutoutMetrics: {
      // alpha >= 128 bounds: y 122..1456 (86.91% height), centerX 45.36%, bottom pad 5.14%
      frameScale: 1.1506,
      shiftXPct: 4.64,
      shiftYPct: 5.14,
      restRotateDeg: -1.4,
    },
    details: {
      demographics:
        'Ibu bekerja usia 27 tahun di area urban, bayi usia 6–12 bulan (fase awal MPASI), mengandalkan pengasuh atau daycare saat jam kerja.',
      digitalBehavior: [
        'Mencari panduan cepat di Google saat istirahat siang atau larut malam (mobile-first).',
        'Membandingkan kandungan gizi 10g & menyimpan konten singkat TikTok sebelum checkout.',
        'Responsif terhadap Dual Checkout WhatsApp agar pesanan cepat dikonfirmasi tanpa ribet.',
      ],
      painPoints: [
        'Time poverty: pagi hari terburu-buru berangkat kerja sehingga sulit membuat kaldu atau suwiran segar tiap waktu makan.',
        'Khawatir bayi tersedak pada pengenalan tekstur awal maupun kualitas nutrisi ketika makanan disiapkan pengasuh.',
        'Takut produk instan mengandung pengawet, penguat rasa sintetis (MSG), atau natrium berlebih.',
      ],
      objections: [
        '“Apakah benar 100% daging/ikan asli tanpa pengawet jika tahan di suhu ruang?”',
        '“Apakah teksturnya cukup halus untuk bayi 6 bulan pertama?”',
      ],
      buyingTriggers: [
        `Entry SKU Abon 50g (${formatPortfolioIdr(PORTFOLIO_TIKTOK_SHOP_PRICING.abon.smallPrice)} di TikTok Shop) untuk uji kecocokan pertama.`,
        'Transparansi tabel gizi per 10g & jaminan 0% MSG sintetis rujukan standar IDAI/WHO.',
        'Kemasan praktis tinggal tabur dan tahan suhu ruang untuk bekal atau stok pengasuh.',
      ],
    },
  },
  zahra: {
    id: 'zahra',
    name: 'Zahra',
    age: 40,
    roleTitle: 'The Stay-at-Home Mom',
    segmentLabel: 'Hipotesis Representatif · Segmen 02 (Anak 8–24 Bulan+)',
    accentTheme: 'pink',
    photoSrc: '/images/personas/zahra.webp',
    photoAlt: 'Potongan foto Zahra, 40 tahun, ibu rumah tangga yang menghadapi fase GTM anak',
    isPlaceholderCutout: false,
    quote: '“Anak lagi fase GTM dan bosan rasa yang itu-itu saja—yang penting aman, bergizi, dan bikin lahap.”',
    stickyTitle: 'Catatan Harian Zahra',
    stickyPoints: [
      'Menghadapi GTM akibat menu berulang',
      'Utamakan keamanan pangan & variasi rasa',
      'Aktif di grup parenting WA & TikTok Live',
    ],
    recommendedOffer: 'Paket Bundling 3 Varian · TikTok Shop',
    recommendedPrice: `Mulai ${formatPortfolioIdr(PORTFOLIO_VERIFIED_BUNDLE_PRICING.tiktokShopTulangKuat.listingStartPrice)}`,
    scrapBullets: ['Fase GTM', 'Variasi Menu', 'Keamanan Produk', 'Komunitas Parenting'],
    snapshot: {
      attributes: [
        { icon: 'home', label: 'Ibu rumah tangga' },
        { icon: 'baby', label: 'Balita 8–24 bulan+' },
        { icon: 'utensils', label: 'Masak menu keluarga' },
      ],
      insights: [
        {
          key: 'painPoints',
          title: 'Pain Points',
          items: [
            'Fase GTM & menu berulang',
            'Olah protein tanpa amis',
            'Konsistensi asupan harian',
          ],
        },
        {
          key: 'digitalHabits',
          title: 'Digital Habits',
          items: [
            'Grup WhatsApp parenting',
            'TikTok Live',
            'Artikel edukasi',
          ],
        },
        {
          key: 'buyingBarriers',
          title: 'Buying Barriers',
          items: [
            'Risiko anak bosan',
            'Penolakan rasa tertentu',
            'Izin & standar dapur',
          ],
        },
        {
          key: 'buyingTriggers',
          title: 'Buying Triggers',
          items: [
            'Bundling 3 varian hemat',
            'Gratis ongkir ≥ Rp120rb',
            'Panduan resep WA Care',
          ],
        },
      ],
    },
    cutoutMetrics: {
      // alpha >= 128 bounds: y 129..1517 (90.43% height), centerX 49.56%, bottom pad 1.17%
      frameScale: 1.1058,
      shiftXPct: 0.44,
      shiftYPct: 1.17,
      restRotateDeg: 1.3,
    },
    details: {
      demographics:
        'Ibu rumah tangga usia 40 tahun yang mendampingi langsung tumbuh kembang balita usia 8–24 bulan+ dan terbiasa memasak menu keluarga.',
      digitalBehavior: [
        'Aktif berdiskusi dan bertukar rekomendasi menu MPASI di komunitas WhatsApp ibu-ibu.',
        'Menonton TikTok Live untuk melihat tekstur asli produk secara langsung & bertanya ke host.',
        'Membaca artikel edukasi parenting secara menyeluruh sebelum memutuskan stok bulanan.',
      ],
      painPoints: [
        'Anak memasuki fase Gerakan Tutup Mulut (GTM) dan cepat bosan jika lauk makan berulang.',
        'Kehabisan ide mengolah sumber protein penting (seperti hati ayam, otak sapi, atau ikan laut) tanpa bau amis.',
        'Khawatir berat badan anak seret akibat asupan protein dan lemak tambahan yang kurang konsisten.',
      ],
      objections: [
        '“Bagaimana kalau sudah beli banyak ternyata anak bosan atau tetap menolak rasa tertentu?”',
        '“Apakah izin produksi dan standar dapurnya aman dikonsumsi rutin anak?”',
      ],
      buyingTriggers: [
        `Paket Bundling 3 varian terverifikasi di TikTok Shop (Mulai ${formatPortfolioIdr(PORTFOLIO_VERIFIED_BUNDLE_PRICING.tiktokShopTulangKuat.listingStartPrice)}) untuk rotasi rasa anti-bosan (satuan Kremesan ${formatPortfolioIdr(PORTFOLIO_TIKTOK_SHOP_PRICING.kremesan.smallPrice)}/${formatPortfolioIdr(PORTFOLIO_TIKTOK_SHOP_PRICING.kremesan.largePrice)}).`,
        'Ambang Gratis Ongkir ≥ Rp120.000 serta informasi jujur klaim nutrisi dan status legalitas.',
        'Panduan resep & rotasi menu ramah anak melalui WhatsApp Bunda Care.',
      ],
    },
  },
};
