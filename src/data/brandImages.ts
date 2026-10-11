// 1. Kremesan Ikan Kembung
import kremesanIkanKembung1 from '../assets/images/kremesan-ikan-kembung-1.jpg';
import kremesanIkanKembung2 from '../assets/images/kremesan-ikan-kembung-2.jpg';
import kremesanIkanKembung3 from '../assets/images/kremesan-ikan-kembung-3.jpg';

// 2. Kremesan Hati Ayam
import kremesanHatiAyam1 from '../assets/images/kremesan-hati-ayam-1.jpg';
import kremesanHatiAyam2 from '../assets/images/kremesan-hati-ayam-2.jpg';
import kremesanHatiAyam3 from '../assets/images/kremesan-hati-ayam-3.jpg';

// 3. Kremesan Daging Sapi
import kremesanDagingSapi1 from '../assets/images/kremesan-daging-sapi-1.jpg';
import kremesanDagingSapi2 from '../assets/images/kremesan-daging-sapi-2.jpg';
import kremesanDagingSapi3 from '../assets/images/kremesan-daging-sapi-3.jpg';

// 4. Kremesan Otak Sapi
import kremesanOtakSapi1 from '../assets/images/kremesan-otak-sapi-1.jpg';
import kremesanOtakSapi2 from '../assets/images/kremesan-otak-sapi-2.jpg';
import kremesanOtakSapi3 from '../assets/images/kremesan-otak-sapi-3.jpg';

// 5. Kremesan Bebek
import kremesanBebek1 from '../assets/images/kremesan-bebek-1.jpg';
import kremesanBebek2 from '../assets/images/kremesan-bebek-2.jpg';
import kremesanBebek3 from '../assets/images/kremesan-bebek-3.jpg';

// 6. Kremesan Teri Nasi
import kremesanTeriNasi1 from '../assets/images/kremesan-teri-nasi-1.jpg';
import kremesanTeriNasi2 from '../assets/images/kremesan-teri-nasi-2.jpg';
import kremesanTeriNasi3 from '../assets/images/kremesan-teri-nasi-3.jpg';

// 7. Kremesan Ikan Tenggiri
import kremesanIkanTenggiri1 from '../assets/images/kremesan-ikan-tenggiri-1.jpg';
import kremesanIkanTenggiri2 from '../assets/images/kremesan-ikan-tenggiri-2.jpg';
import kremesanIkanTenggiri3 from '../assets/images/kremesan-ikan-tenggiri-3.jpg';

// 8. Kremesan Ayam Kampung
import kremesanAyamKampung1 from '../assets/images/kremesan-ayam-kampung-1.jpg';
import kremesanAyamKampung2 from '../assets/images/kremesan-ayam-kampung-2.jpg';
import kremesanAyamKampung3 from '../assets/images/kremesan-ayam-kampung-3.jpg';

// 9. Kremesan Ikan Gabus
import kremesanIkanGabus1 from '../assets/images/kremesan-ikan-gabus-1.jpg';
import kremesanIkanGabus2 from '../assets/images/kremesan-ikan-gabus-2.jpg';
import kremesanIkanGabus3 from '../assets/images/kremesan-ikan-gabus-3.jpg';

// 10. Kremesan Ikan Lele
import kremesanIkanLele1 from '../assets/images/kremesan-ikan-lele-1.jpg';
import kremesanIkanLele2 from '../assets/images/kremesan-ikan-lele-2.jpg';
import kremesanIkanLele3 from '../assets/images/kremesan-ikan-lele-3.jpg';

// 11. Abon Ayam Kampung
import abonAyam1 from '../assets/images/abon-ayam-1.jpg';
import abonAyam2 from '../assets/images/abon-ayam-2.jpg';
import abonAyam3 from '../assets/images/abon-ayam-3.jpg';

// 12. Abon Ikan Lele
import abonIkanLele1 from '../assets/images/abon-ikan-lele-1.jpg';
import abonIkanLele2 from '../assets/images/abon-ikan-lele-2.jpg';
import abonIkanLele3 from '../assets/images/abon-ikan-lele-3.jpg';

// Brand & Banner Assets
import heroBannerImg from '../assets/images/hero-banner.jpg';
import kategoriKremesanImg from '../assets/images/kategori-kremesan.jpg';
import kategoriAbonImg from '../assets/images/kategori-abon.jpg';
import paketBundlingImg from '../assets/images/paket-bundling.jpg';

// Dedicated Section & Customizable Images resolver
// Uses import.meta.glob so builds never fail if a user commits code before adding their custom images to git!
const discoveredAssetImages = import.meta.glob<string>(
  '../assets/images/*.{jpg,jpeg,png,webp,svg}',
  { eager: true, import: 'default' }
);

function getDedicatedImage(filename: string, fallback: string): string {
  const relativePath = `../assets/images/${filename}`;
  return discoveredAssetImages[relativePath] || fallback;
}

export const productImages = {
  'kremesan-ikan-kembung': [kremesanIkanKembung1, kremesanIkanKembung2, kremesanIkanKembung3],
  'kremesan-hati-ayam': [kremesanHatiAyam1, kremesanHatiAyam2, kremesanHatiAyam3],
  'kremesan-daging-sapi': [kremesanDagingSapi1, kremesanDagingSapi2, kremesanDagingSapi3],
  'kremesan-otak-sapi': [kremesanOtakSapi1, kremesanOtakSapi2, kremesanOtakSapi3],
  'kremesan-bebek': [kremesanBebek1, kremesanBebek2, kremesanBebek3],
  'kremesan-teri-nasi': [kremesanTeriNasi1, kremesanTeriNasi2, kremesanTeriNasi3],
  'kremesan-ikan-tenggiri': [kremesanIkanTenggiri1, kremesanIkanTenggiri2, kremesanIkanTenggiri3],
  'kremesan-ayam-kampung': [kremesanAyamKampung1, kremesanAyamKampung2, kremesanAyamKampung3],
  'kremesan-ikan-gabus': [kremesanIkanGabus1, kremesanIkanGabus2, kremesanIkanGabus3],
  'kremesan-ikan-lele': [kremesanIkanLele1, kremesanIkanLele2, kremesanIkanLele3],
  'abon-ayam': [abonAyam1, abonAyam2, abonAyam3],
  'abon-ikan-lele': [abonIkanLele1, abonIkanLele2, abonIkanLele3],
} as const;

export const brandImages = {
  kremesanIkan: kremesanIkanKembung1,
  kremesanHatiAyam: kremesanHatiAyam1,
  kremesanSapi: kremesanDagingSapi1,
  kremesanTeriNasi: kremesanTeriNasi1,
  kremesanAyamKampung: kremesanAyamKampung1,
  abonAyam: abonAyam1,
  abonIkanLele: abonIkanLele1,
  abonLele: abonIkanLele1,
  kremesanPack: kategoriKremesanImg,
  abonPack: kategoriAbonImg,
  bundlePack: paketBundlingImg,
  heroBaby: heroBannerImg,
  ugcCollage: kategoriKremesanImg,
  editorialKitchen: paketBundlingImg,
  // Section Dedicated Images (Safe with fallback if file isn't in git repository yet)
  sectionBikinWaktuMakanSeru: getDedicatedImage('section-bikin-waktu-makan-seru.jpg', kategoriKremesanImg),
  momenKecil1: getDedicatedImage('momen-kecil-1.jpg', heroBannerImg),
  momenKecil2: getDedicatedImage('momen-kecil-2.jpg', kremesanAyamKampung1),
  momenKecil3: getDedicatedImage('momen-kecil-3.jpg', paketBundlingImg),
  momenKecil4: getDedicatedImage('momen-kecil-4.jpg', kategoriAbonImg),
  // Testimonial Baby Images
  testimoniBayiArka: getDedicatedImage('testimoni-bayi-arka.jpg', heroBannerImg),
  testimoniBayiKiana: getDedicatedImage('testimoni-bayi-kiana.jpg', kremesanDagingSapi1),
  testimoniBayiKenzo: getDedicatedImage('testimoni-bayi-kenzo.jpg', abonIkanLele1),
  testimoniBayiSaka: getDedicatedImage('testimoni-bayi-saka.jpg', kremesanIkanKembung1),
  // Article Images
  artikelSuasanaMakanTenang: getDedicatedImage('artikel-suasana-makan-tenang.jpg', paketBundlingImg),
  artikelIdePaduPadan: getDedicatedImage('artikel-ide-padu-padan.jpg', kremesanHatiAyam1),
  artikelPilihPilihMakanan: getDedicatedImage('artikel-pilih-pilih-makanan.jpg', kategoriKremesanImg),
  artikelCaraSimpanStok: getDedicatedImage('artikel-cara-simpan-stok.jpg', kategoriAbonImg),
} as const;

const assetPathLookup: Record<string, string> = {
  '/src/assets/images/hero-banner.jpg': heroBannerImg,
  '/src/assets/images/kategori-kremesan.jpg': kategoriKremesanImg,
  '/src/assets/images/kategori-abon.jpg': kategoriAbonImg,
  '/src/assets/images/paket-bundling.jpg': paketBundlingImg,
  '/src/assets/images/kremesan-ikan-kembung-1.jpg': kremesanIkanKembung1,
  '/src/assets/images/kremesan-hati-ayam-1.jpg': kremesanHatiAyam1,
  '/src/assets/images/kremesan-daging-sapi-1.jpg': kremesanDagingSapi1,
  '/src/assets/images/kremesan-teri-nasi-1.jpg': kremesanTeriNasi1,
  '/src/assets/images/kremesan-ayam-kampung-1.jpg': kremesanAyamKampung1,
  '/src/assets/images/abon-ayam-1.jpg': abonAyam1,
  '/src/assets/images/abon-ikan-lele-1.jpg': abonIkanLele1,
  '/src/assets/images/section-bikin-waktu-makan-seru.jpg': getDedicatedImage('section-bikin-waktu-makan-seru.jpg', kategoriKremesanImg),
  '/src/assets/images/momen-kecil-1.jpg': getDedicatedImage('momen-kecil-1.jpg', heroBannerImg),
  '/src/assets/images/momen-kecil-2.jpg': getDedicatedImage('momen-kecil-2.jpg', kremesanAyamKampung1),
  '/src/assets/images/momen-kecil-3.jpg': getDedicatedImage('momen-kecil-3.jpg', paketBundlingImg),
  '/src/assets/images/momen-kecil-4.jpg': getDedicatedImage('momen-kecil-4.jpg', kategoriAbonImg),
  '/src/assets/images/testimoni-bayi-arka.jpg': getDedicatedImage('testimoni-bayi-arka.jpg', heroBannerImg),
  '/src/assets/images/testimoni-bayi-kiana.jpg': getDedicatedImage('testimoni-bayi-kiana.jpg', kremesanDagingSapi1),
  '/src/assets/images/testimoni-bayi-kenzo.jpg': getDedicatedImage('testimoni-bayi-kenzo.jpg', abonIkanLele1),
  '/src/assets/images/testimoni-bayi-saka.jpg': getDedicatedImage('testimoni-bayi-saka.jpg', kremesanIkanKembung1),
  '/src/assets/images/artikel-suasana-makan-tenang.jpg': getDedicatedImage('artikel-suasana-makan-tenang.jpg', paketBundlingImg),
  '/src/assets/images/artikel-ide-padu-padan.jpg': getDedicatedImage('artikel-ide-padu-padan.jpg', kremesanHatiAyam1),
  '/src/assets/images/artikel-pilih-pilih-makanan.jpg': getDedicatedImage('artikel-pilih-pilih-makanan.jpg', kategoriKremesanImg),
  '/src/assets/images/artikel-cara-simpan-stok.jpg': getDedicatedImage('artikel-cara-simpan-stok.jpg', kategoriAbonImg),
  // Legacy path compatibility
  '/src/assets/images/kremesan_ikan_mpasi_1791440066800.jpg': kremesanIkanKembung1,
  '/src/assets/images/kremesan_hati_ayam_mpasi_1791440079263.jpg': kremesanHatiAyam1,
  '/src/assets/images/kremesan_sapi_mpasi_1791440091569.jpg': kremesanDagingSapi1,
  '/src/assets/images/kremesan_teri_nasi_mpasi_1791444679498.jpg': kremesanTeriNasi1,
  '/src/assets/images/kremesan_ayam_kampung_mpasi_1791444689075.jpg': kremesanAyamKampung1,
  '/src/assets/images/abon_ayam_mpasi_1791440101842.jpg': abonAyam1,
  '/src/assets/images/kremesan_bayi_bowl_pack_1791444644821.jpg': kategoriKremesanImg,
  '/src/assets/images/abon_bayi_fluffy_bowl_1791444658877.jpg': kategoriAbonImg,
  '/src/assets/images/paket_bundling_kremesan_abon_1791444669408.jpg': paketBundlingImg,
  '/src/assets/images/sobatbunda_hero_baby_1791386487635.jpg': heroBannerImg,
};

export function resolveAssetImage(src?: string): string {
  if (!src) return paketBundlingImg;
  return assetPathLookup[src] || src;
}
