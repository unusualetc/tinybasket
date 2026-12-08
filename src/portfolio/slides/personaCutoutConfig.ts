export type PersonaId = 'sari' | 'zahra';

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
  details: {
    demographics: string;
    digitalBehavior: string[];
    painPoints: string[];
    objections: string[];
    buyingTriggers: string[];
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
    photoSrc: '/images/personas/sari-working-mom.png',
    photoAlt: 'Potongan foto Sari, 27 tahun, ibu bekerja yang menyiapkan MPASI praktis',
    isPlaceholderCutout: true,
    quote: '“Pengin si kecil tetap makan protein asli tanpa harus bangun subuh ulek kaldu tiap hari.”',
    stickyTitle: 'Catatan Harian Sari',
    stickyPoints: [
      'Waktu pagi sempit sebelum jam kantor',
      'Butuh lauk tabur siap saji 0% MSG & awet',
      'Cek ulasan & label gizi lewat HP malam hari',
    ],
    recommendedOffer: 'Abon Ayam & Abon Ikan Lele (6M+) · Entry SKU',
    recommendedPrice: 'Rp38.000 – Rp68.000',
    scrapBullets: ['Keterbatasan Waktu', 'Kepraktisan', 'Kepercayaan Produk', 'Perilaku Digital'],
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
        'Entry SKU terjangkau (Abon 50g Rp38.000) untuk uji kecocokan pertama tanpa risiko besar.',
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
    photoSrc: '/images/personas/zahra-stay-at-home-mom.png',
    photoAlt: 'Potongan foto Zahra, 40 tahun, ibu rumah tangga yang menghadapi fase GTM anak',
    isPlaceholderCutout: true,
    quote: '“Anak lagi fase GTM dan bosan rasa yang itu-itu saja—yang penting aman, bergizi, dan bikin lahap.”',
    stickyTitle: 'Catatan Harian Zahra',
    stickyPoints: [
      'Menghadapi GTM akibat menu berulang',
      'Utamakan keamanan pangan & variasi rasa',
      'Aktif di grup parenting WA & TikTok Live',
    ],
    recommendedOffer: 'Paket Bundling 3 Varian Kremesan (8M+) · AOV Booster',
    recommendedPrice: 'Rp99.000 – Rp162.000',
    scrapBullets: ['Fase GTM', 'Variasi Menu', 'Keamanan Produk', 'Komunitas Parenting'],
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
        'Paket Bundling 3 varian berbeda (hemat 14–15%, Rp99rb–Rp162rb) untuk rotasi rasa anti-bosan.',
        'Ambang Gratis Ongkir ≥ Rp120.000 serta informasi jujur klaim nutrisi dan status legalitas.',
        'Panduan resep & rotasi menu ramah anak melalui WhatsApp Bunda Care.',
      ],
    },
  },
};
