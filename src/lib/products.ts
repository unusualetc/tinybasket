import { productsData, type Product, type ProductCategory } from '../data/products';

export type ShopFilterCategory = 'semua' | 'kremesan' | 'abon' | 'best-seller' | 'paket';

export function getAllProducts(): Product[] {
  return [...productsData].sort((a, b) => a.order - b.order);
}

export function getProductBySlug(slug: string): Product | undefined {
  return productsData.find((item) => item.slug === slug);
}

export const featuredProductIds: string[] = [
  'kremesan-ikan-gabus',
  'kremesan-otak-sapi',
  'kremesan-ikan-kembung',
  'abon-ayam',
];

export function getFeaturedProducts(limit = 6): Product[] {
  return getAllProducts()
    .filter((item) => item.featured)
    .slice(0, limit);
}

export function getHomepageFeaturedProducts(
  catalog: Product[] = getAllProducts(),
  ids: string[] = featuredProductIds
): Product[] {
  const byId = new Map<string, Product>();
  catalog.forEach((item) => {
    byId.set(item.id, item);
  });
  return ids
    .map((id) => byId.get(id))
    .filter((item): item is Product => Boolean(item && item.available));
}

export function getProductMinPriceInfo(product: Product): {
  minPrice: number;
  hasPriceRange: boolean;
} {
  const validPrices =
    product.weightOptions && product.weightOptions.length > 0
      ? product.weightOptions.map((opt) => opt.price).filter((p) => p > 0)
      : [product.price].filter((p) => p > 0);
  const uniquePrices = new Set(validPrices);
  const minPrice = validPrices.length > 0 ? Math.min(...validPrices) : product.price;
  return {
    minPrice,
    hasPriceRange: uniquePrices.size > 1,
  };
}

export function getProductsByCategory(category: ProductCategory): Product[] {
  return getAllProducts().filter((item) => item.category === category);
}

export type BabyNeedSolution =
  | 'semua'
  | 'bb-booster'
  | 'zat-besi'
  | 'omega-3'
  | 'kalsium'
  | 'imunitas'
  | 'bebas-seafood';

export interface NeedSolutionOption {
  id: BabyNeedSolution;
  label: string;
  badge: string;
  description: string;
  slugs: string[];
}

export const babyNeedSolutions: NeedSolutionOption[] = [
  {
    id: 'semua',
    label: 'Semua Kebutuhan',
    badge: '🌟 Lengkap',
    description: 'Menampilkan seluruh varian protein hewani MPASI SobatBunda.',
    slugs: [],
  },
  {
    id: 'bb-booster',
    label: 'BB Booster & Kalori',
    badge: '🥩 BB Booster',
    description: 'Varian kaya kalori & lemak baik alami untuk membantu kejar kenaikan berat badan si kecil.',
    slugs: ['kremesan-otak-sapi', 'kremesan-bebek', 'kremesan-daging-sapi'],
  },
  {
    id: 'zat-besi',
    label: 'Tinggi Zat Besi (Cegah Anemia)',
    badge: '🩸 Cegah Anemia',
    description: 'Mendukung pembentukan hemoglobin & kecukupan zat besi harian si kecil mulai 8+ bulan.',
    slugs: ['kremesan-hati-ayam', 'kremesan-daging-sapi'],
  },
  {
    id: 'omega-3',
    label: 'Omega-3 & Perkembangan Otak',
    badge: '🧠 DHA & Otak',
    description: 'Asam lemak esensial DHA & EPA untuk kecerdasan, kognitif, dan saraf visual si kecil.',
    slugs: ['kremesan-ikan-kembung', 'kremesan-ikan-tenggiri', 'kremesan-otak-sapi'],
  },
  {
    id: 'kalsium',
    label: 'Kalsium Tulang & Gigi',
    badge: '🦴 Tulang Kuat',
    description: 'Tinggi kalsium mikro alami untuk mengoptimalkan pertumbuhan tinggi badan & gigi pertama.',
    slugs: ['kremesan-teri-nasi'],
  },
  {
    id: 'imunitas',
    label: 'Imunitas & Albumin',
    badge: '🛡️ Imunitas',
    description: 'Kaya albumin & protein pemulihan untuk memperkuat daya tahan tubuh si kecil agar tidak mudah sakit.',
    slugs: ['kremesan-ikan-gabus', 'kremesan-ayam-kampung', 'kremesan-ikan-lele'],
  },
  {
    id: 'bebas-seafood',
    label: 'Non-Seafood (Bebas Ikan)',
    badge: '🍗 Aman Alergi Ikan',
    description: 'Pilihan protein hewani darat yang aman untuk si kecil yang memiliki kecenderungan alergi seafood.',
    slugs: [
      'kremesan-ayam-kampung',
      'kremesan-hati-ayam',
      'kremesan-daging-sapi',
      'kremesan-bebek',
      'kremesan-otak-sapi',
      'abon-ayam',
    ],
  },
];

export type ShopSortOption =
  | 'urutan'
  | 'nama-az'
  | 'nama-za'
  | 'harga-rendah'
  | 'harga-tinggi'
  | 'kategori';

export type UnifiedShopFilter =
  | 'semua'
  | 'kremesan'
  | 'abon'
  | 'best-seller'
  | 'paket'
  | 'bb-booster'
  | 'zat-besi'
  | 'omega-3'
  | 'kalsium'
  | 'imunitas'
  | 'bebas-seafood';

export interface UnifiedFilterOption {
  value: UnifiedShopFilter;
  label: string;
  categoryGroup: 'Katalog Produk' | 'Solusi & Kebutuhan MPASI';
  badge?: string;
}

export const unifiedFilterOptions: UnifiedFilterOption[] = [
  // Grup 1: Katalog Produk
  {
    value: 'semua',
    label: 'Semua Produk (12 Varian)',
    categoryGroup: 'Katalog Produk',
  },
  {
    value: 'kremesan',
    label: 'Kremesan Bayi (10 Varian)',
    categoryGroup: 'Katalog Produk',
  },
  {
    value: 'abon',
    label: 'Abon MPASI Bayi (2 Varian)',
    categoryGroup: 'Katalog Produk',
  },
  {
    value: 'best-seller',
    label: 'Favorit & Best Seller Bunda',
    categoryGroup: 'Katalog Produk',
  },
  {
    value: 'paket',
    label: 'Paket Bundling Hemat 15% (6 Paket)',
    categoryGroup: 'Katalog Produk',
  },

  // Grup 2: Solusi Kebutuhan Si Kecil
  {
    value: 'bb-booster',
    label: 'Solusi: BB Booster & Kalori Padat',
    categoryGroup: 'Solusi & Kebutuhan MPASI',
    badge: '🥩',
  },
  {
    value: 'zat-besi',
    label: 'Solusi: Tinggi Zat Besi (Cegah Anemia)',
    categoryGroup: 'Solusi & Kebutuhan MPASI',
    badge: '🩸',
  },
  {
    value: 'omega-3',
    label: 'Solusi: Omega-3 & Kecerdasan Otak (DHA)',
    categoryGroup: 'Solusi & Kebutuhan MPASI',
    badge: '🧠',
  },
  {
    value: 'kalsium',
    label: 'Solusi: Kalsium Tulang & Gigi Pertama',
    categoryGroup: 'Solusi & Kebutuhan MPASI',
    badge: '🦴',
  },
  {
    value: 'imunitas',
    label: 'Solusi: Imunitas & Daya Tahan (Albumin)',
    categoryGroup: 'Solusi & Kebutuhan MPASI',
    badge: '🛡️',
  },
  {
    value: 'bebas-seafood',
    label: 'Solusi: Non-Seafood (Bebas Alergen Ikan)',
    categoryGroup: 'Solusi & Kebutuhan MPASI',
    badge: '🍗',
  },
];

export function filterProducts(options: {
  filter?: ShopFilterCategory;
  unifiedFilter?: UnifiedShopFilter;
  solutionFilter?: BabyNeedSolution;
  searchQuery?: string;
  sortBy?: ShopSortOption;
}): Product[] {
  const {
    filter = 'semua',
    unifiedFilter,
    solutionFilter = 'semua',
    searchQuery = '',
    sortBy = 'urutan',
  } = options;

  let list = getAllProducts();

  // If unifiedFilter is provided, resolve directly
  const activeUnified = unifiedFilter || (solutionFilter !== 'semua' ? solutionFilter : filter);

  if (activeUnified === 'kremesan') {
    list = list.filter((p) => p.category === 'kremesan');
  } else if (activeUnified === 'abon') {
    list = list.filter((p) => p.category === 'abon');
  } else if (activeUnified === 'best-seller') {
    list = list.filter((p) => p.bestSeller);
  } else if (activeUnified === 'paket') {
    list = list.filter((p) => p.inBundle);
  } else if (
    activeUnified === 'bb-booster' ||
    activeUnified === 'zat-besi' ||
    activeUnified === 'omega-3' ||
    activeUnified === 'kalsium' ||
    activeUnified === 'imunitas' ||
    activeUnified === 'bebas-seafood'
  ) {
    const solutionConfig = babyNeedSolutions.find((s) => s.id === activeUnified);
    if (solutionConfig && solutionConfig.slugs.length > 0) {
      list = list.filter((p) => solutionConfig.slugs.includes(p.slug));
    }
  }

  if (searchQuery.trim().length > 0) {
    const q = searchQuery.toLowerCase().trim();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryDisplay.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.variantLabel.toLowerCase().includes(q)
    );
  }

  if (sortBy === 'nama-az') {
    list.sort((a, b) => a.name.localeCompare(b.name, 'id'));
  } else if (sortBy === 'nama-za') {
    list.sort((a, b) => b.name.localeCompare(a.name, 'id'));
  } else if (sortBy === 'harga-rendah') {
    list.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'harga-tinggi') {
    list.sort((a, b) => b.price - a.price);
  } else if (sortBy === 'kategori') {
    list.sort((a, b) => a.category.localeCompare(b.category, 'id') || a.order - b.order);
  } else {
    list.sort((a, b) => a.order - b.order);
  }

  return list;
}

export function getRelatedProducts(currentProduct: Product, limit = 4): Product[] {
  const sameCategory = getAllProducts().filter(
    (p) => p.slug !== currentProduct.slug && p.category === currentProduct.category
  );
  const others = getAllProducts().filter(
    (p) => p.slug !== currentProduct.slug && p.category !== currentProduct.category
  );
  return [...sameCategory, ...others].slice(0, limit);
}
