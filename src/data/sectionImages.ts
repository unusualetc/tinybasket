/**
 * =====================================================================
 * SECTION & EDITORIAL IMAGES — DEDIKASI KHUSUS SECTION WEBSITE
 * =====================================================================
 * File ini KHUSUS mengelola foto-foto yang digunakan pada layout website:
 * hero, banner, kartu discovery kategori, section kolase UGC ("momen kecil"),
 * section gizi & manfaat MPASI, section testimoni bayi, dan artikel.
 *
 * JANGAN MENGHUBUNGKAN file gambar di bawah ini dengan kartu/katalog produk!
 * Setiap section memiliki file dan referensi independen agar penggantian
 * foto di satu section tidak memengaruhi katalog produk atau section lain.
 */

// Core Brand Section Assets (selalu tersedia di repositori)
import heroBannerAsset from '../assets/images/hero-banner.jpg';
import kategoriKremesanAsset from '../assets/images/kategori-kremesan.jpg';
import kategoriAbonAsset from '../assets/images/kategori-abon.jpg';
import paketBundlingAsset from '../assets/images/paket-bundling.jpg';
import editorialKitchenAsset from '../assets/images/sobatbunda_editorial_kitchen_1791386555288.jpg';
import ugcCollageAsset from '../assets/images/sobatbunda_ugc_collage_1791386542315.jpg';
import heroBabyAsset from '../assets/images/sobatbunda_hero_baby_1791386487635.jpg';

// Dynamic Asset Discovery via Vite (aman dari build error jika file belum di-commit ke Git)
const sectionAssetFiles = import.meta.glob<string>(
  '../assets/images/*.{jpg,jpeg,png,webp,svg}',
  { eager: true, import: 'default' }
);

function getSectionImage(filename: string, fallback: string): string {
  const path = `../assets/images/${filename}`;
  return sectionAssetFiles[path] || fallback;
}

export const sectionImages = {
  // 1. Hero & Branding
  heroBanner: getSectionImage('hero-banner.jpg', heroBannerAsset),
  heroBaby: getSectionImage('sobatbunda_hero_baby_1791386487635.jpg', heroBabyAsset),
  ogImage: getSectionImage('hero-banner.jpg', heroBannerAsset),
  editorialKitchen: getSectionImage('sobatbunda_editorial_kitchen_1791386555288.jpg', editorialKitchenAsset),

  // 2. Category & Discovery Cards (Beranda / Shop)
  kategoriKremesan: getSectionImage('kategori-kremesan.jpg', kategoriKremesanAsset),
  kategoriAbon: getSectionImage('kategori-abon.jpg', kategoriAbonAsset),
  paketBundling: getSectionImage('paket-bundling.jpg', paketBundlingAsset),
  semuaProduk: getSectionImage('section-semua-produk.jpg', ugcCollageAsset),

  // 3. Section "bikin waktu makan lebih seru!"
  bikinWaktuMakanSeru: getSectionImage('section-bikin-waktu-makan-seru.jpg', kategoriKremesanAsset),

  // 4. Section "momen kecil, berarti besar setiap hrinya!" (4 Foto Kolase)
  momenKecil: [
    getSectionImage('momen-kecil-1.jpg', heroBabyAsset),
    getSectionImage('momen-kecil-2.jpg', ugcCollageAsset),
    getSectionImage('momen-kecil-3.jpg', editorialKitchenAsset),
    getSectionImage('momen-kecil-4.jpg', kategoriAbonAsset),
  ],

  // 5. Section Gizi & Manfaat MPASI (6 Kartu Manfaat)
  gizi: {
    omega3: getSectionImage('section-gizi-omega3.jpg', kategoriKremesanAsset),
    zatBesi: getSectionImage('section-gizi-zat-besi.jpg', kategoriKremesanAsset),
    bbBooster: getSectionImage('section-gizi-bb-booster.jpg', paketBundlingAsset),
    kalsium: getSectionImage('section-gizi-kalsium.jpg', kategoriKremesanAsset),
    albumin: getSectionImage('section-gizi-albumin.jpg', paketBundlingAsset),
    seratHalus: getSectionImage('section-gizi-serat-halus.jpg', kategoriAbonAsset),
  },

  // 6. Section Testimoni Bayi (Foto Momen Spesifik Tiap Anak)
  testimoni: {
    arka: getSectionImage('testimoni-bayi-arka.jpg', heroBannerAsset),
    kiana: getSectionImage('testimoni-bayi-kiana.jpg', ugcCollageAsset),
    kenzo: getSectionImage('testimoni-bayi-kenzo.jpg', editorialKitchenAsset),
    saka: getSectionImage('testimoni-bayi-saka.jpg', kategoriKremesanAsset),
  },

  // 7. Artikel & Blog Covers
  artikel: {
    suasanaMakanTenang: getSectionImage('artikel-suasana-makan-tenang.jpg', paketBundlingAsset),
    idePaduPadan: getSectionImage('artikel-ide-padu-padan.jpg', kategoriKremesanAsset),
    pilihPilihMakanan: getSectionImage('artikel-pilih-pilih-makanan.jpg', kategoriKremesanAsset),
    caraSimpanStok: getSectionImage('artikel-cara-simpan-stok.jpg', kategoriAbonAsset),
  },
};

/**
 * Lookup aman untuk resolusi path statis URL artikel / CMS.
 */
const sectionPathLookup: Record<string, string> = {
  '/src/assets/images/hero-banner.jpg': sectionImages.heroBanner,
  '/src/assets/images/kategori-kremesan.jpg': sectionImages.kategoriKremesan,
  '/src/assets/images/kategori-abon.jpg': sectionImages.kategoriAbon,
  '/src/assets/images/paket-bundling.jpg': sectionImages.paketBundling,
  '/src/assets/images/section-semua-produk.jpg': sectionImages.semuaProduk,
  '/src/assets/images/section-bikin-waktu-makan-seru.jpg': sectionImages.bikinWaktuMakanSeru,
  '/src/assets/images/momen-kecil-1.jpg': sectionImages.momenKecil[0],
  '/src/assets/images/momen-kecil-2.jpg': sectionImages.momenKecil[1],
  '/src/assets/images/momen-kecil-3.jpg': sectionImages.momenKecil[2],
  '/src/assets/images/momen-kecil-4.jpg': sectionImages.momenKecil[3],
  '/src/assets/images/section-gizi-omega3.jpg': sectionImages.gizi.omega3,
  '/src/assets/images/section-gizi-zat-besi.jpg': sectionImages.gizi.zatBesi,
  '/src/assets/images/section-gizi-bb-booster.jpg': sectionImages.gizi.bbBooster,
  '/src/assets/images/section-gizi-kalsium.jpg': sectionImages.gizi.kalsium,
  '/src/assets/images/section-gizi-albumin.jpg': sectionImages.gizi.albumin,
  '/src/assets/images/section-gizi-serat-halus.jpg': sectionImages.gizi.seratHalus,
  '/src/assets/images/testimoni-bayi-arka.jpg': sectionImages.testimoni.arka,
  '/src/assets/images/testimoni-bayi-kiana.jpg': sectionImages.testimoni.kiana,
  '/src/assets/images/testimoni-bayi-kenzo.jpg': sectionImages.testimoni.kenzo,
  '/src/assets/images/testimoni-bayi-saka.jpg': sectionImages.testimoni.saka,
  '/src/assets/images/artikel-suasana-makan-tenang.jpg': sectionImages.artikel.suasanaMakanTenang,
  '/src/assets/images/artikel-ide-padu-padan.jpg': sectionImages.artikel.idePaduPadan,
  '/src/assets/images/artikel-pilih-pilih-makanan.jpg': sectionImages.artikel.pilihPilihMakanan,
  '/src/assets/images/artikel-cara-simpan-stok.jpg': sectionImages.artikel.caraSimpanStok,
};

export function resolveSectionImage(src?: string): string {
  if (!src) return sectionImages.paketBundling;
  return sectionPathLookup[src] || src;
}
