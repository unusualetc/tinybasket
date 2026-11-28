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

// 1. Hero & Branding Assets (Foto lifestyle ibu menyuapi bayi MPASI, bukan foto katalog)
import heroIbuSuapiBayiAsset from '../assets/images/hero-ibu-suapi-bayi.jpg';
import heroBannerAsset from '../assets/images/hero-banner.jpg';
import editorialKitchenAsset from '../assets/images/section-dapur-editorial.jpg';
import ugcCollageAsset from '../assets/images/section-ugc-kolase.jpg';

// 2. Section "bikin waktu makan lebih seru!" (Foto bayi ceria menikmati MPASI)
import sectionBayiMakanSeruAsset from '../assets/images/section-bayi-makan-seru.jpg';

// 3. Category & Discovery Assets
import kategoriKremesanAsset from '../assets/images/kategori-kremesan.jpg';
import kategoriAbonAsset from '../assets/images/kategori-abon.jpg';
import paketBundlingAsset from '../assets/images/paket-bundling.jpg';
import paketBundlingKremesanAbonAsset from '../assets/images/paket-bundling-kremesan-abon.jpg';
import sectionKremesanPackAsset from '../assets/images/section-kremesan-pack.jpg';
import sectionAbonPackAsset from '../assets/images/section-abon-pack.jpg';

// 4. UGC & Momen Makan Lifestyle Assets (Momen ibu & bayi makan bersama, bukan foto produk)
import momenMakanBayi1Asset from '../assets/images/momen-makan-bayi-1.jpg';
import momenMakanBayi2Asset from '../assets/images/momen-makan-bayi-2.jpg';
import momenMakanBayi3Asset from '../assets/images/momen-makan-bayi-3.jpg';
import momenMakanKeluargaAsset from '../assets/images/momen-makan-keluarga.jpg';

// 5. Section Gizi & Manfaat MPASI Assets (Menggunakan foto produk yang sesuai)
import giziOmega3Asset from '../assets/images/kremesan-ikan-kembung-1.jpg';
import giziZatBesiAsset from '../assets/images/kremesan-hati-ayam-1.jpg';
import giziBbBoosterAsset from '../assets/images/kremesan-otak-sapi-1.jpg';
import giziKalsiumAsset from '../assets/images/kremesan-teri-nasi-1.jpg';
import giziAlbuminAsset from '../assets/images/kremesan-ikan-gabus-1.jpg';
import giziSeratHalusAsset from '../assets/images/abon-ikan-lele-1.jpg';

// 6. Artikel & Blog Covers Assets
import artikelIdePaduPadanAsset from '../assets/images/artikel-ide-padu-padan.jpg';
import artikelPilihPilihMakananAsset from '../assets/images/artikel-pilih-pilih-makanan.jpg';
import artikelCaraSimpanStokAsset from '../assets/images/artikel-cara-simpan-stok.jpg';

// Dynamic Asset Discovery via Vite
const sectionAssetFiles = import.meta.glob<string>(
  '../assets/images/*.{jpg,jpeg,png,webp,svg}',
  { eager: true, import: 'default' }
);

function getSectionImage(filename: string, fallback: string): string {
  const path = `../assets/images/${filename}`;
  return sectionAssetFiles[path] || fallback;
}

export const sectionImages = {
  // 1. Hero & Branding (Khusus Hero: Foto Ibu menyuapi Bayi MPASI)
  heroBaby: getSectionImage('hero-ibu-suapi-bayi.jpg', heroIbuSuapiBayiAsset),
  heroBanner: getSectionImage('hero-banner.jpg', heroBannerAsset),
  ogImage: getSectionImage('hero-banner.jpg', heroBannerAsset),
  editorialKitchen: getSectionImage('section-dapur-editorial.jpg', editorialKitchenAsset),
  ugcCollage: getSectionImage('section-ugc-kolase.jpg', ugcCollageAsset),

  // 2. Category & Discovery Cards (Beranda / Shop)
  kategoriKremesan: getSectionImage('kategori-kremesan.jpg', kategoriKremesanAsset),
  kategoriAbon: getSectionImage('kategori-abon.jpg', kategoriAbonAsset),
  paketBundling: getSectionImage('paket-bundling.jpg', paketBundlingAsset),
  paketBundlingShowcase: getSectionImage('paket-bundling-kremesan-abon.jpg', paketBundlingKremesanAbonAsset),
  semuaProduk: getSectionImage('paket-bundling-kremesan-abon.jpg', paketBundlingKremesanAbonAsset),

  // 3. Section "bikin waktu makan lebih seru!" (Foto Lifestyle Bayi Makan Ceria)
  bikinWaktuMakanSeru: getSectionImage('section-bayi-makan-seru.jpg', sectionBayiMakanSeruAsset),
  kremesanPack: getSectionImage('section-kremesan-pack.jpg', sectionKremesanPackAsset),
  abonPack: getSectionImage('section-abon-pack.jpg', sectionAbonPackAsset),

  // 4. Section "momen kecil, berarti besar setiap harinya!" (4 Foto Lifestyle Suasana Makan Bayi & Keluarga)
  momenKecil: [
    getSectionImage('momen-makan-bayi-1.jpg', momenMakanBayi1Asset),
    getSectionImage('momen-makan-bayi-2.jpg', momenMakanBayi2Asset),
    getSectionImage('momen-makan-bayi-3.jpg', momenMakanBayi3Asset),
    getSectionImage('momen-makan-keluarga.jpg', momenMakanKeluargaAsset),
  ],

  // 5. Section Gizi & Manfaat MPASI (6 Kartu Manfaat — Menggunakan foto produk yang sesuai)
  gizi: {
    omega3: getSectionImage('kremesan-ikan-kembung-1.jpg', giziOmega3Asset),
    zatBesi: getSectionImage('kremesan-hati-ayam-1.jpg', giziZatBesiAsset),
    bbBooster: getSectionImage('kremesan-otak-sapi-1.jpg', giziBbBoosterAsset),
    kalsium: getSectionImage('kremesan-teri-nasi-1.jpg', giziKalsiumAsset),
    albumin: getSectionImage('kremesan-ikan-gabus-1.jpg', giziAlbuminAsset),
    seratHalus: getSectionImage('abon-ikan-lele-1.jpg', giziSeratHalusAsset),
  },

  // 6. Section Testimoni Bayi (Foto Momen Spesifik Tiap Anak)
  testimoni: {
    arka: getSectionImage('momen-makan-bayi-1.jpg', momenMakanBayi1Asset),
    kiana: getSectionImage('momen-makan-bayi-2.jpg', momenMakanBayi2Asset),
    kenzo: getSectionImage('momen-makan-bayi-3.jpg', momenMakanBayi3Asset),
    saka: getSectionImage('momen-makan-keluarga.jpg', momenMakanKeluargaAsset),
  },

  // 7. Artikel & Blog Covers
  artikel: {
    suasanaMakanTenang: getSectionImage('paket-bundling-kremesan-abon.jpg', paketBundlingKremesanAbonAsset),
    idePaduPadan: getSectionImage('artikel-ide-padu-padan.jpg', artikelIdePaduPadanAsset),
    pilihPilihMakanan: getSectionImage('artikel-pilih-pilih-makanan.jpg', artikelPilihPilihMakananAsset),
    caraSimpanStok: getSectionImage('artikel-cara-simpan-stok.jpg', artikelCaraSimpanStokAsset),
  },
};

/**
 * Lookup aman untuk resolusi path statis URL artikel / CMS.
 */
const sectionPathLookup: Record<string, string> = {
  '/src/assets/images/hero-ibu-suapi-bayi.jpg': sectionImages.heroBaby,
  '/src/assets/images/hero-bunda-bayi.jpg': sectionImages.heroBaby,
  '/src/assets/images/hero-banner.jpg': sectionImages.heroBanner,
  '/src/assets/images/section-dapur-editorial.jpg': sectionImages.editorialKitchen,
  '/src/assets/images/section-ugc-kolase.jpg': sectionImages.ugcCollage,
  '/src/assets/images/section-bayi-makan-seru.jpg': sectionImages.bikinWaktuMakanSeru,
  '/src/assets/images/kategori-kremesan.jpg': sectionImages.kategoriKremesan,
  '/src/assets/images/kategori-abon.jpg': sectionImages.kategoriAbon,
  '/src/assets/images/paket-bundling.jpg': sectionImages.paketBundling,
  '/src/assets/images/paket-bundling-kremesan-abon.jpg': sectionImages.paketBundlingShowcase,
  '/src/assets/images/section-kremesan-pack.jpg': sectionImages.kremesanPack,
  '/src/assets/images/section-abon-pack.jpg': sectionImages.abonPack,
  '/src/assets/images/momen-makan-bayi-1.jpg': sectionImages.momenKecil[0],
  '/src/assets/images/momen-makan-bayi-2.jpg': sectionImages.momenKecil[1],
  '/src/assets/images/momen-makan-bayi-3.jpg': sectionImages.momenKecil[2],
  '/src/assets/images/momen-makan-keluarga.jpg': sectionImages.momenKecil[3],
  '/src/assets/images/section-gizi-omega3.jpg': sectionImages.gizi.omega3,
  '/src/assets/images/section-gizi-bb-booster.jpg': sectionImages.gizi.bbBooster,
  '/src/assets/images/section-gizi-kalsium.jpg': sectionImages.gizi.kalsium,
  '/src/assets/images/section-gizi-albumin.jpg': sectionImages.gizi.albumin,
  '/src/assets/images/section-gizi-serat-halus.jpg': sectionImages.gizi.seratHalus,
  '/src/assets/images/artikel-ide-padu-padan.jpg': sectionImages.artikel.idePaduPadan,
  '/src/assets/images/artikel-pilih-pilih-makanan.jpg': sectionImages.artikel.pilihPilihMakanan,
  '/src/assets/images/artikel-cara-simpan-stok.jpg': sectionImages.artikel.caraSimpanStok,
  '/src/assets/images/artikel-suasana-makan-tenang.jpg': sectionImages.artikel.suasanaMakanTenang,
};

/**
 * Menormalkan URL gambar editorial/aset lokal agar domain lama (mis. sobatbunda.id),
 * domain preview, atau query string tetap terpetakan ke bundle Vite `/assets/...`.
 */
export function normalizeLocalSectionAssetPath(src?: string): string {
  if (!src || typeof src !== 'string') return '';
  const trimmed = src.trim();
  if (!trimmed) return '';

  const matched = trimmed.match(
    /^(?:https?:\/\/[^/]+)?\/?(src\/assets\/images\/[^?#]+)(?:[?#].*)?$/i
  );
  if (matched && matched[1]) {
    return `/${matched[1]}`;
  }
  return trimmed;
}

export function getArticleFallbackCover(category?: string): string {
  const cat = (category || '').toLowerCase();
  if (cat.includes('nutrisi')) return sectionImages.gizi.omega3;
  if (cat.includes('resep')) return sectionImages.artikel.idePaduPadan;
  if (cat.includes('parenting')) return sectionImages.momenKecil[3];
  if (cat.includes('produk')) return sectionImages.paketBundlingShowcase;
  if (cat.includes('tips')) return sectionImages.artikel.caraSimpanStok;
  return sectionImages.paketBundling;
}

export function resolveSectionImage(src?: string, fallbackCategory?: string): string {
  if (!src) return getArticleFallbackCover(fallbackCategory);
  const normalized = normalizeLocalSectionAssetPath(src);
  if (sectionPathLookup[normalized]) return sectionPathLookup[normalized];
  if (normalized.startsWith('/src/assets/images/')) {
    const relativePath = normalized.replace('/src/assets/images/', '../assets/images/');
    if (sectionAssetFiles[relativePath]) {
      return sectionAssetFiles[relativePath];
    }
    return getArticleFallbackCover(fallbackCategory);
  }
  return normalized;
}

/**
 * Mengubah tag <img src="..."> di dalam konten HTML artikel agar URL lama
 * (/src/assets/images/... atau https://sobatbunda.id/src/assets/images/...)
 * ikut teresolusi ke path bundle Vite yang valid.
 */
export function rewriteHtmlImages(html: string, fallbackCategory?: string): string {
  if (!html) return html;
  return html.replace(
    /(<img\b[^>]*?\bsrc=["'])([^"']+)(["'][^>]*>)/gi,
    (_full, prefix: string, rawSrc: string, suffix: string) => {
      const resolved = resolveSectionImage(rawSrc, fallbackCategory);
      return `${prefix}${resolved}${suffix}`;
    }
  );
}

/**
 * Menghasilkan peta path sumber (`/src/assets/images/...` -> `/assets/...-<hash>.jpg`)
 * untuk dipakai oleh server-side renderer (`/api/article-page`).
 */
export function getSectionAssetManifest(): Record<string, string> {
  const manifest: Record<string, string> = {};
  for (const [relPath, bundledUrl] of Object.entries(sectionAssetFiles)) {
    const canonicalSrcPath = relPath.replace('../assets/images/', '/src/assets/images/');
    manifest[canonicalSrcPath] = bundledUrl;
  }
  for (const [srcPath, bundledUrl] of Object.entries(sectionPathLookup)) {
    manifest[srcPath] = bundledUrl;
  }
  return manifest;
}

