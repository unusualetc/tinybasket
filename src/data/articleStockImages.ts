/**
 * =====================================================================
 * ARTICLE COVER STOCK IMAGES — 100% TERPISAH DARI KATALOG PRODUK
 * =====================================================================
 * Seluruh gambar sampul artikel blog & Notion CMS menggunakan foto stok
 * gratis resmi dari Unsplash & Pexels (berlisensi bebas pakai),
 * relevan dengan topik nutrisi, MPASI, resep dapur, dan parenting.
 *
 * File ini TIDAK terhubung sama sekali dengan `productImages.ts` atau
 * `sectionImages.gizi` sehingga perubahan atau penamaan ulang foto
 * katalog produk tidak akan pernah memengaruhi gambar artikel.
 */

export const articleStockImages = {
  nutrisiZatBesi:
    'https://images.unsplash.com/photo-1766375888258-da3f1638009c?auto=format&fit=crop&w=1200&h=800&q=80',
  omegaIkanKembung:
    'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=1200&h=800&q=80',
  albuminKalsiumIkan:
    'https://images.unsplash.com/photo-1703319962494-04b06d9b6f29?auto=format&fit=crop&w=1200&h=800&q=80',
  resepBuburSantan:
    'https://images.unsplash.com/photo-1608930532174-18ff53f01438?auto=format&fit=crop&w=1200&h=800&q=80',
  resepNasiTim:
    'https://images.unsplash.com/photo-1711633648854-50a30a6df74d?auto=format&fit=crop&w=1200&h=800&q=80',
  resepBolaNasi:
    'https://images.pexels.com/photos/5083238/pexels-photo-5083238.jpeg?auto=compress&cs=tinysrgb&w=1200&h=800&fit=crop',
  tipsGtm:
    'https://images.pexels.com/photos/3955393/pexels-photo-3955393.jpeg?auto=compress&cs=tinysrgb&w=1200&h=800&fit=crop',
  foodPrep:
    'https://images.pexels.com/photos/8738017/pexels-photo-8738017.jpeg?auto=compress&cs=tinysrgb&w=1200&h=800&fit=crop',
  teksturRenyah:
    'https://images.pexels.com/photos/9305088/pexels-photo-9305088.jpeg?auto=compress&cs=tinysrgb&w=1200&h=800&fit=crop',
  responsiveFeeding:
    'https://images.pexels.com/photos/7282619/pexels-photo-7282619.jpeg?auto=compress&cs=tinysrgb&w=1200&h=800&fit=crop',
  mejaMakanKeluarga:
    'https://images.unsplash.com/photo-1606788075819-9574a6edfab3?auto=format&fit=crop&w=1200&h=800&q=80',
  perbedaanTeksturProduk:
    'https://images.pexels.com/photos/35041648/pexels-photo-35041648.jpeg?auto=compress&cs=tinysrgb&w=1200&h=800&fit=crop',
  standarDapur:
    'https://images.pexels.com/photos/8251070/pexels-photo-8251070.jpeg?auto=compress&cs=tinysrgb&w=1200&h=800&fit=crop',
  kalduSayur:
    'https://images.unsplash.com/photo-1665593998976-d957f2827fe7?auto=format&fit=crop&w=1200&h=800&q=80',
  variasiMenu:
    'https://images.unsplash.com/photo-1679542205038-31acae04151a?auto=format&fit=crop&w=1200&h=800&q=80',
  persiapanMasak:
    'https://images.pexels.com/photos/37101629/pexels-photo-37101629.jpeg?auto=compress&cs=tinysrgb&w=1200&h=800&fit=crop',
} as const;

export const ARTICLE_STOCK_COVER_BY_SLUG: Record<string, string> = {
  'kebutuhan-zat-besi-protein-hewani-mpasi-cegah-stunting':
    articleStockImages.nutrisiZatBesi,
  'omega-3-dha-ikan-kembung-nutrisi-otak-bayi':
    articleStockImages.omegaIkanKembung,
  'manfaat-albumin-ikan-gabus-dan-kalsium-teri-nasi-bayi':
    articleStockImages.albuminKalsiumIkan,
  'resep-bubur-gurih-ikan-kembung-santan-bb-booster':
    articleStockImages.resepBuburSantan,
  'resep-nasi-tim-hati-sapi-sayur-manis-8-bulan':
    articleStockImages.resepNasiTim,
  'resep-bola-nasi-abon-ayam-latihan-makan-mandiri':
    articleStockImages.resepBolaNasi,
  'cara-mengatasi-anak-gtm-tanpa-stres-dan-marah':
    articleStockImages.tipsGtm,
  'panduan-food-prep-mpasi-mingguan-higienis':
    articleStockImages.foodPrep,
  'kapan-dan-cara-mengenalkan-tekstur-renyah-bayi':
    articleStockImages.teksturRenyah,
  'responsive-feeding-membaca-sinyal-lapar-kenyang-bayi':
    articleStockImages.responsiveFeeding,
  'suasana-meja-makan-hangat-tanpa-gadget-dan-layar':
    articleStockImages.mejaMakanKeluarga,
  'perbedaan-tekstur-abon-bayi-6-bulan-kremesan-bayi-8-bulan':
    articleStockImages.perbedaanTeksturProduk,
  'standar-dapur-sobatbunda-0-persen-pengawet-dan-msg':
    articleStockImages.standarDapur,
};

const LEGACY_OR_PRODUCT_PATTERN =
  /(?:^https?:\/\/sobatbunda\.id\/|^\/?src\/assets\/images\/|\/assets\/|kremesan-|abon-|paket-bundling|section-gizi|momen-makan|hero-ibu|hero-bunda|hero-banner|section-dapur|section-ugc|section-bayi|section-kremesan|section-abon|kategori-kremesan|kategori-abon|\/art_|^art_|artikel-ide-padu-padan|artikel-pilih-pilih-makanan|artikel-cara-simpan-stok|artikel-suasana-makan)/i;

/**
 * Mengidentifikasi URL lama (`sobatbunda.id`), path lokal `/src/assets/images/...`,
 * atau foto yang masih tertaut ke aset katalog produk (`kremesan-*`, `abon-*`, `paket-bundling*`).
 */
export function isLegacyLocalOrProductImageUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (!/^https?:\/\//i.test(trimmed)) return true;
  return LEGACY_OR_PRODUCT_PATTERN.test(trimmed);
}

/**
 * Mengembalikan URL foto stok gratis Unsplash/Pexels sesuai slug atau kategori artikel.
 */
export function getArticleStockFallback(category?: string, slug?: string): string {
  const cleanSlug = (slug || '').trim().toLowerCase();
  if (cleanSlug && ARTICLE_STOCK_COVER_BY_SLUG[cleanSlug]) {
    return ARTICLE_STOCK_COVER_BY_SLUG[cleanSlug];
  }

  const cat = (category || '').toLowerCase();
  if (cat.includes('nutrisi')) return articleStockImages.nutrisiZatBesi;
  if (cat.includes('resep')) return articleStockImages.resepBuburSantan;
  if (cat.includes('parenting')) return articleStockImages.mejaMakanKeluarga;
  if (cat.includes('produk')) return articleStockImages.standarDapur;
  if (cat.includes('tips')) return articleStockImages.foodPrep;
  return articleStockImages.kalduSayur;
}

/**
 * Resolusi URL gambar sampul artikel:
 * - Mempertahankan URL eksternal valid (Unsplash, Pexels, Pixabay, Cloudinary, Notion files)
 * - Otomatis memetakan URL legacy/lokal/produk ke foto stok Unsplash/Pexels yang relevan
 */
export function resolveArticleCoverImage(
  coverImage?: string | null,
  category?: string,
  slug?: string
): string {
  if (!coverImage || isLegacyLocalOrProductImageUrl(coverImage)) {
    return getArticleStockFallback(category, slug);
  }
  return coverImage.trim();
}

/**
 * Menulis ulang tag `<img src="...">` di dalam body HTML artikel jika masih memakai
 * domain lama (`sobatbunda.id`), path lokal `/src/assets/images/...`, atau foto katalog produk.
 */
export function rewriteArticleHtmlImages(
  html: string,
  category?: string,
  slug?: string
): string {
  if (!html) return html;
  return html.replace(
    /(<img\b[^>]*?\bsrc=["'])([^"']+)(["'][^>]*>)/gi,
    (_full, prefix: string, rawSrc: string, suffix: string) => {
      const resolved = resolveArticleCoverImage(rawSrc, category, slug);
      return `${prefix}${resolved}${suffix}`;
    }
  );
}
