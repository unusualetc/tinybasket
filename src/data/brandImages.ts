/**
 * =====================================================================
 * ASSET BRIDGE — SEPARASI TOTAL: PRODUK VS SECTION
 * =====================================================================
 * File ini berfungsi sebagai bridge terpusat yang memisahkan:
 * 1. `productImages`: khusus foto katalog 12 varian produk
 * 2. `sectionImages`: khusus foto landing page, banner, UGC, & editorial
 *
 * Kedua domain foto ini sekarang 100% terpisah dan tidak saling berbagi
 * variabel gambar!
 */

import { productImages, getProductMainImage } from './productImages';
import { sectionImages, resolveSectionImage } from './sectionImages';

export { productImages, getProductMainImage };
export { sectionImages, resolveSectionImage };

/**
 * Peta gambar brand/section untuk kompatibilitas mundur.
 * Seluruh nilainya mengambil referensi dari `sectionImages`,
 * BUKAN dari `productImages`!
 */
export const brandImages = {
  // Section Banners
  heroBaby: sectionImages.heroBaby,
  heroBanner: sectionImages.heroBanner,
  ogImage: sectionImages.ogImage,
  kremesanPack: sectionImages.kategoriKremesan,
  abonPack: sectionImages.kategoriAbon,
  bundlePack: sectionImages.paketBundling,
  semuaProduk: sectionImages.semuaProduk,
  editorialKitchen: sectionImages.editorialKitchen,

  // Section Story & UGC
  sectionBikinWaktuMakanSeru: sectionImages.bikinWaktuMakanSeru,
  momenKecil1: sectionImages.momenKecil[0],
  momenKecil2: sectionImages.momenKecil[1],
  momenKecil3: sectionImages.momenKecil[2],
  momenKecil4: sectionImages.momenKecil[3],

  // Section Gizi Cards
  giziOmega3: sectionImages.gizi.omega3,
  giziZatBesi: sectionImages.gizi.zatBesi,
  giziBbBooster: sectionImages.gizi.bbBooster,
  giziKalsium: sectionImages.gizi.kalsium,
  giziAlbumin: sectionImages.gizi.albumin,
  giziSeratHalus: sectionImages.gizi.seratHalus,

  // Section Testimoni Bayi
  testimoniBayiArka: sectionImages.testimoni.arka,
  testimoniBayiKiana: sectionImages.testimoni.kiana,
  testimoniBayiKenzo: sectionImages.testimoni.kenzo,
  testimoniBayiSaka: sectionImages.testimoni.saka,

  // Section Artikel
  artikelSuasanaMakanTenang: sectionImages.artikel.suasanaMakanTenang,
  artikelIdePaduPadan: sectionImages.artikel.idePaduPadan,
  artikelPilihPilihMakanan: sectionImages.artikel.pilihPilihMakanan,
  artikelCaraSimpanStok: sectionImages.artikel.caraSimpanStok,
} as const;

/**
 * Resolusi gambar terpadu untuk URL path string:
 * - Jika string path adalah gambar katalog produk, arahkan ke katalog produk.
 * - Jika string path adalah gambar section / artikel, arahkan ke sectionImages.
 */
export function resolveAssetImage(src?: string): string {
  if (!src) return sectionImages.paketBundling;

  // Jika berupa path section atau artikel
  const resolvedSection = resolveSectionImage(src);
  if (resolvedSection !== src) {
    return resolvedSection;
  }

  // Jika URL berupa path produk atau gambar eksternal
  return src;
}
