/**
 * =====================================================================
 * PRODUCT CATALOG IMAGES — DEDIKASI KHUSUS KATALOG PRODUK
 * =====================================================================
 * File ini KHUSUS mengelola foto kartu produk, galeri detail produk,
 * dan thumbnail katalog.
 *
 * JANGAN MENGHUBUNGKAN file gambar di bawah ini dengan gambar section,
 * banner, hero, atau dekorasi landing page!
 */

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

/**
 * Peta gambar katalog produk untuk 12 varian SobatBunda.
 * Setiap produk memiliki 3 foto: foto utama, foto tekstur/kemasan, dan foto sajian.
 */
export const productImages: Record<string, string[]> = {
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
};

/**
 * Helper untuk mengambil foto utama produk secara aman.
 */
export function getProductMainImage(slug: string): string {
  return productImages[slug]?.[0] || kremesanIkanKembung1;
}
