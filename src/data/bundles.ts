import { productsData, type Product } from './products';

export interface BundleProductRole {
  slug: string;
  roleLabel: string;
}

export interface BundlePricingOption {
  label: '80g' | '125g';
  normalPrice: number;
  bundlePrice: number;
  savingsAmount: number;
  savingsPercent: number;
}

export interface ProductBundle {
  id: string;
  slug: string;
  name: string;
  needCategory: string;
  needTag: string;
  badgeText: string;
  shortDescription: string;
  synergySummary: string;
  keyHighlights: string[];
  ageRange: string;
  items: BundleProductRole[];
  pricing: {
    '80g': BundlePricingOption;
    '125g': BundlePricingOption;
  };
  colors: {
    cardBg: string;
    accentBg: string;
    badgeBg: string;
    badgeText: string;
  };
  featured?: boolean;
}

export const bundlesData: ProductBundle[] = [
  {
    id: 'paket-omega-kognitif',
    slug: 'paket-omega-kognitif',
    name: 'Paket Pintar Omega-3 & Kognitif',
    needCategory: 'Omega-3 & Otak',
    needTag: 'Otak, Saraf & Fokus',
    badgeText: 'Best Seller',
    shortDescription:
      'Tinggi DHA, EPA & Kolin alami untuk mendukung perkembangan saraf otak dan penglihatan si kecil.',
    synergySummary:
      'Sinergi Omega-3 ikan laut dan Kolin otak sapi untuk perkembangan otak optimal.',
    keyHighlights: ['Tinggi DHA & EPA', 'Kolin 26% AKG', 'Bebas Amis'],
    ageRange: '8M+',
    items: [
      {
        slug: 'kremesan-ikan-kembung',
        roleLabel: 'Tinggi DHA & Omega-3',
      },
      {
        slug: 'kremesan-ikan-tenggiri',
        roleLabel: 'EPA & Protein Ikan Laut',
      },
      {
        slug: 'kremesan-otak-sapi',
        roleLabel: 'Kolin & Lemak Saraf',
      },
    ],
    pricing: {
      '80g': {
        label: '80g',
        normalPrice: 123000, // 38k + 42k + 43k
        bundlePrice: 105000,
        savingsAmount: 18000,
        savingsPercent: 15,
      },
      '125g': {
        label: '125g',
        normalPrice: 174000, // 54k + 59k + 61k
        bundlePrice: 149000,
        savingsAmount: 25000,
        savingsPercent: 14,
      },
    },
    colors: {
      cardBg: '#E3F5FC',
      accentBg: '#BCE4F4',
      badgeBg: '#052C65',
      badgeText: '#FFFFFF',
    },
    featured: true,
  },
  {
    id: 'paket-zat-besi-anemia',
    slug: 'paket-zat-besi-anemia',
    name: 'Paket Tinggi Zat Besi & Cegah Anemia',
    needCategory: 'Zat Besi & Anemia',
    needTag: 'Zat Besi (Fe) & Zinc',
    badgeText: 'Rekomendasi MPASI',
    shortDescription:
      'Sumber zat besi heme dan zinc dengan daya serap tertinggi untuk mencegah anemia & menjaga nafsu makan.',
    synergySummary:
      'Hati ayam dan duo daging sapi murni untuk menjaga kadar Hb darah tetap optimal.',
    keyHighlights: ['Zat Besi Heme 22% AKG', 'Tinggi Zinc 20% AKG', 'Cegah Anemia'],
    ageRange: '8M+',
    items: [
      {
        slug: 'kremesan-hati-ayam',
        roleLabel: 'Zat Besi Tertinggi',
      },
      {
        slug: 'abon-ikan-lele',
        roleLabel: 'Protein Halus & Fosfor',
      },
      {
        slug: 'kremesan-daging-sapi',
        roleLabel: 'Kaldu Sapi & Fe',
      },
    ],
    pricing: {
      '80g': {
        label: '80g',
        normalPrice: 135000, // 39k + 54k + 42k
        bundlePrice: 115000,
        savingsAmount: 20000,
        savingsPercent: 15,
      },
      '125g': {
        label: '125g',
        normalPrice: 191000, // 56k + 76k + 59k
        bundlePrice: 162000,
        savingsAmount: 29000,
        savingsPercent: 15,
      },
    },
    colors: {
      cardBg: '#FFE8D6',
      accentBg: '#FCC4C4',
      badgeBg: '#D9008B',
      badgeText: '#FFFFFF',
    },
    featured: true,
  },
  {
    id: 'paket-bb-booster',
    slug: 'paket-bb-booster',
    name: 'Paket BB Booster & Padat Kalori',
    needCategory: 'BB Booster',
    needTag: 'Kejar BB & Lemak Baik',
    badgeText: 'Favorit Bunda',
    shortDescription:
      'Kombinasi paling padat kalori, lemak esensial, dan protein murni untuk membantu kejar berat badan (BB).',
    synergySummary:
      'Fat booster alami otak sapi & bebek dipadukan protein padat abon ayam kampung.',
    keyHighlights: ['60 kkal / Saji', 'Lemak Baik 4,1g', 'Protein 4,5g'],
    ageRange: '8M+',
    items: [
      {
        slug: 'kremesan-otak-sapi',
        roleLabel: 'Fat Booster 60 kkal',
      },
      {
        slug: 'kremesan-bebek',
        roleLabel: 'Kalori & Lemak Gurih',
      },
      {
        slug: 'abon-ayam',
        roleLabel: 'Protein Padat 4,5g',
      },
    ],
    pricing: {
      '80g': {
        label: '80g',
        normalPrice: 133000, // 43k + 42k + 48k
        bundlePrice: 113000,
        savingsAmount: 20000,
        savingsPercent: 15,
      },
      '125g': {
        label: '125g',
        normalPrice: 188000, // 61k + 59k + 68k
        bundlePrice: 159000,
        savingsAmount: 29000,
        savingsPercent: 15,
      },
    },
    colors: {
      cardBg: '#FFF6CC',
      accentBg: '#FFE985',
      badgeBg: '#FF8A00',
      badgeText: '#FFFFFF',
    },
    featured: true,
  },
  {
    id: 'paket-kalsium-tulang-gigi',
    slug: 'paket-kalsium-tulang-gigi',
    name: 'Paket Tulang Kuat & Tumbuh Gigi',
    needCategory: 'Kalsium & Gigi',
    needTag: 'Tinggi Kalsium & Fosfor',
    badgeText: 'Tulang & Gigi',
    shortDescription:
      'Tinggi kalsium alami teri nasi segar, fosfor ikan lele, dan vitamin D ikan kembung untuk pertumbuhan tulang & gigi.',
    synergySummary:
      'Kalsium alami diserap optimal berkat dukungan Fosfor dan Vitamin D alami.',
    keyHighlights: ['Kalsium 28% AKG', 'Tinggi Fosfor', 'Vitamin D Alami'],
    ageRange: '8M+',
    items: [
      {
        slug: 'kremesan-teri-nasi',
        roleLabel: 'Tinggi Kalsium Alami',
      },
      {
        slug: 'kremesan-ikan-lele',
        roleLabel: 'Kaya Fosfor Tulang',
      },
      {
        slug: 'kremesan-ikan-kembung',
        roleLabel: 'Vitamin D & Omega-3',
      },
    ],
    pricing: {
      '80g': {
        label: '80g',
        normalPrice: 116000, // 41k + 37k + 38k
        bundlePrice: 99000,
        savingsAmount: 17000,
        savingsPercent: 15,
      },
      '125g': {
        label: '125g',
        normalPrice: 164000, // 58k + 52k + 54k
        bundlePrice: 139000,
        savingsAmount: 25000,
        savingsPercent: 15,
      },
    },
    colors: {
      cardBg: '#E2F7E1',
      accentBg: '#C5EFC3',
      badgeBg: '#55A64B',
      badgeText: '#FFFFFF',
    },
  },
  {
    id: 'paket-imunitas-albumin',
    slug: 'paket-imunitas-albumin',
    name: 'Paket Imunitas & Albumin Booster',
    needCategory: 'Imunitas & Albumin',
    needTag: 'Daya Tahan & Pemulihan',
    badgeText: 'Imunitas Anak',
    shortDescription:
      'Kaya protein albumin ikan gabus, kaldu ayam kampung, dan vitamin A hati ayam untuk daya tahan & pemulihan pasca sakit.',
    synergySummary:
      'Albumin alami mempercepat pemulihan sel didampingi asam amino & zinc.',
    keyHighlights: ['Albumin Ikan Gabus', 'Asam Amino Kaldu', 'Vitamin A & Zinc'],
    ageRange: '8M+',
    items: [
      {
        slug: 'kremesan-ikan-gabus',
        roleLabel: 'Tinggi Albumin Alami',
      },
      {
        slug: 'kremesan-ayam-kampung',
        roleLabel: 'Kaldu Asam Amino',
      },
      {
        slug: 'kremesan-hati-ayam',
        roleLabel: 'Vitamin A & Imunitas',
      },
    ],
    pricing: {
      '80g': {
        label: '80g',
        normalPrice: 119000, // 43k + 37k + 39k
        bundlePrice: 101000,
        savingsAmount: 18000,
        savingsPercent: 15,
      },
      '125g': {
        label: '125g',
        normalPrice: 169000, // 61k + 52k + 56k
        bundlePrice: 144000,
        savingsAmount: 25000,
        savingsPercent: 15,
      },
    },
    colors: {
      cardBg: '#F3E8FF',
      accentBg: '#E9D5FF',
      badgeBg: '#8E00C8',
      badgeText: '#FFFFFF',
    },
  },
  {
    id: 'paket-awal-mpasi',
    slug: 'paket-awal-mpasi',
    name: 'Paket Eksplorasi Tekstur MPASI 8M+',
    needCategory: 'Eksplorasi MPASI 8M+',
    needTag: 'Tekstur Lembut & Rotasi Protein',
    badgeText: 'Mulai 8M+',
    shortDescription:
      'Tiga varian bertekstur renyah lembut dan serat halus untuk melatih kemampuan mengunyah dan rotasi protein si kecil mulai usia 8 bulan (abon mulai usia 6 bulan).',
    synergySummary:
      'Renyah lembut dan mudah menyatu di atas nasi tim maupun bubur bertekstur hangat.',
    keyHighlights: ['Mudah Lembut di Mulut', 'Rotasi Ayam & Ikan', 'Bumbu Rempah Ringan'],
    ageRange: '8M+',
    items: [
      {
        slug: 'abon-ayam',
        roleLabel: 'Abon Ekstra Halus',
      },
      {
        slug: 'kremesan-ayam-kampung',
        roleLabel: 'Kaldu Ayam Familiar',
      },
      {
        slug: 'kremesan-ikan-kembung',
        roleLabel: 'Protein Ikan Lembut',
      },
    ],
    pricing: {
      '80g': {
        label: '80g',
        normalPrice: 123000, // 48k + 37k + 38k
        bundlePrice: 105000,
        savingsAmount: 18000,
        savingsPercent: 15,
      },
      '125g': {
        label: '125g',
        normalPrice: 174000, // 68k + 52k + 54k
        bundlePrice: 148000,
        savingsAmount: 26000,
        savingsPercent: 15,
      },
    },
    colors: {
      cardBg: '#FFE8D6',
      accentBg: '#FCC4C4',
      badgeBg: '#6B1F2B',
      badgeText: '#FFFFFF',
    },
  },
];

export function resolveBundleProducts(
  bundle: ProductBundle
): { product: Product; roleLabel: string }[] {
  return bundle.items
    .map((item) => {
      const found = productsData.find((p) => p.slug === item.slug);
      return found ? { product: found, roleLabel: item.roleLabel } : null;
    })
    .filter((entry): entry is { product: Product; roleLabel: string } => entry !== null);
}

/**
 * Converts a ProductBundle into a Product-compatible object so CartDrawer
 * preserves the discounted bundle price, selected weight size (80g/125g),
 * and item summary during checkout.
 */
export function createBundleCartProduct(bundle: ProductBundle): Product {
  const resolved = resolveBundleProducts(bundle);
  const variantNames = resolved.map((r) => r.product.variantLabel).join(' + ');
  const firstProduct = resolved[0]?.product || productsData[0];

  return {
    ...firstProduct,
    id: bundle.id,
    slug: bundle.slug,
    name: `${bundle.name} (${ variantNames })`,
    variantLabel: `${bundle.name} (3 pcs)`,
    categoryDisplay: 'Paket Bundling',
    shortDescription: bundle.shortDescription,
    price: bundle.pricing['80g'].bundlePrice,
    compareAtPrice: bundle.pricing['80g'].normalPrice,
    weightOptions: [
      {
        label: '80g',
        weightGrams: 80 * resolved.length,
        price: bundle.pricing['80g'].bundlePrice,
        compareAtPrice: bundle.pricing['80g'].normalPrice,
      },
      {
        label: '125g',
        weightGrams: 125 * resolved.length,
        price: bundle.pricing['125g'].bundlePrice,
        compareAtPrice: bundle.pricing['125g'].normalPrice,
      },
    ],
  };
}
