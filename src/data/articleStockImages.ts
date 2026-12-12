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

const LEGACY_INTERNAL_PATH_OR_FILE_PATTERN =
  /(?:^\/?src\/assets\/images\/|\/src\/assets\/images\/|\/assets\/|\/images\/(?:brand|products|sections|categories|articles|hero)\/|kremesan-|abon-|paket-bundling|section-gizi|momen-makan|hero-ibu|hero-bunda|hero-banner|section-dapur|section-ugc|section-bayi|section-kremesan|section-abon|kategori-kremesan|kategori-abon|\/art_|^art_|artikel-ide-padu-padan|artikel-pilih-pilih-makanan|artikel-cara-simpan-stok|artikel-suasana-makan)/i;

const LEGACY_LOCAL_HOSTS = new Set([
  'sobatbunda.id',
  'www.sobatbunda.id',
]);

const SITE_LOCAL_HOSTS = new Set([
  'sobatbunda.vercel.app',
  'localhost',
  '127.0.0.1',
]);

function isExpiringSignedUrl(rawUrl: string): boolean {
  const lower = rawUrl.trim().toLowerCase();
  if (!lower) return false;
  return (
    lower.includes('prod-files-secure.s3') ||
    lower.includes('secure.notion-static.com') ||
    lower.includes('file.notion.so') ||
    (lower.includes('amazonaws.com') &&
      (lower.includes('x-amz-signature=') || lower.includes('x-amz-credential=')))
  );
}

function normalizeImageIdentity(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    return `${parsed.origin.toLowerCase()}${parsed.pathname.replace(/\/+$/, '').toLowerCase()}`;
  } catch {
    return rawUrl.trim().toLowerCase();
  }
}

const STOCK_FALLBACK_IDENTITIES = new Set(
  Object.values(articleStockImages).map((u) => normalizeImageIdentity(u))
);

/**
 * Mengidentifikasi apakah URL merupakan gambar stok bawaan Unsplash/Pexels dari `articleStockImages`.
 */
export function isStockFallbackCoverUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return false;
  return STOCK_FALLBACK_IDENTITIES.has(normalizeImageIdentity(trimmed));
}

/**
 * Mengidentifikasi URL lama (`sobatbunda.id`), path lokal `/src/assets/images/...`,
 * atau path aset lokal/produk internal di host milik SobatBunda (`sobatbunda.vercel.app`, `localhost`).
 * URL eksternal valid (`i.postimg.cc`, `images.unsplash.com`, Cloudinary, dll.) TIDAK pernah ditandai legacy.
 */
export function isLegacyLocalOrProductImageUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (!/^https?:\/\//i.test(trimmed)) return true;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return true;
  }

  const host = parsed.hostname.toLowerCase();
  if (LEGACY_LOCAL_HOSTS.has(host)) {
    return true;
  }

  if (SITE_LOCAL_HOSTS.has(host)) {
    const pathnameAndQuery = `${parsed.pathname}${parsed.search}`.toLowerCase();
    return LEGACY_INTERNAL_PATH_OR_FILE_PATTERN.test(pathnameAndQuery);
  }

  return false;
}

/**
 * Memilih URL cover terbaik dari kandidat Notion (`Cover Image`, `Cover`, `page.cover`):
 * - Mengabaikan URL kosong, legacy/lokal, dan signed Notion S3 sementara.
 * - Jika kandidat pertama adalah stock fallback (`articleStockImages`) tetapi ada kandidat
 *   berikutnya berupa URL kustom non-stock (misalnya `i.postimg.cc`), utamakan URL kustom tersebut.
 */
export function selectAuthoritativeCoverCandidate(
  candidates: Array<string | null | undefined>
): { selectedUrl: string; hadOnlyExpiring: boolean } {
  const validNonStock: string[] = [];
  const validStock: string[] = [];
  let sawExpiring = false;

  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (isExpiringSignedUrl(trimmed)) {
      sawExpiring = true;
      continue;
    }
    if (isLegacyLocalOrProductImageUrl(trimmed)) {
      continue;
    }
    if (isStockFallbackCoverUrl(trimmed)) {
      validStock.push(trimmed);
    } else {
      validNonStock.push(trimmed);
    }
  }

  if (validNonStock.length > 0) {
    return { selectedUrl: validNonStock[0], hadOnlyExpiring: false };
  }
  if (validStock.length > 0) {
    return { selectedUrl: validStock[0], hadOnlyExpiring: false };
  }
  return { selectedUrl: '', hadOnlyExpiring: sawExpiring };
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
 * - Mempertahankan URL eksternal valid (Postimg, Unsplash, Pexels, Pixabay, Cloudinary, dll.)
 * - Otomatis memetakan URL legacy/lokal/produk atau URL Notion sementara ke foto stok yang relevan
 */
export function resolveArticleCoverImage(
  coverImage?: string | null,
  category?: string,
  slug?: string
): string {
  if (!coverImage || isExpiringSignedUrl(coverImage) || isLegacyLocalOrProductImageUrl(coverImage)) {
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
