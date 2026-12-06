/**
 * Pure TypeScript product metadata catalog (no binary/image asset imports)
 * shared with server-side editorial/linking modules running in Node.js / Vercel Serverless.
 * Mirrors the 12 official products in src/data/products.ts.
 */
export interface ProductCatalogMetaItem {
  slug: string;
  name: string;
  category: 'kremesan' | 'abon';
  ageRange: string;
  shortDescription: string;
  keyNutrients: string[];
  available: boolean;
}

export const PRODUCTS_CATALOG_META: ProductCatalogMetaItem[] = [
  {
    slug: 'kremesan-ikan-kembung',
    name: 'Kremesan Bayi — Ikan Kembung',
    category: 'kremesan',
    ageRange: '8M+',
    shortDescription:
      'Kremesan kaldu ikan kembung segar tinggi Omega-3 & DHA alami untuk MPASI.',
    keyNutrients: ['Omega-3 & DHA Alami', 'Protein Hewani Ikan', 'Vitamin D & B12'],
    available: true,
  },
  {
    slug: 'kremesan-hati-ayam',
    name: 'Kremesan Bayi — Hati Ayam',
    category: 'kremesan',
    ageRange: '8M+',
    shortDescription:
      'Kremesan hati ayam kampung segar, tinggi zat besi heme alami & bebas amis.',
    keyNutrients: ['Tinggi Zat Besi (Iron)', 'Vitamin A & B12', 'Zinc & Folat'],
    available: true,
  },
  {
    slug: 'kremesan-daging-sapi',
    name: 'Kremesan Bayi — Daging Sapi',
    category: 'kremesan',
    ageRange: '8M+',
    shortDescription:
      'Kremesan daging & kaldu sapi pilihan, kaya protein hewani, zat besi, dan zinc.',
    keyNutrients: ['Protein Daging Sapi', 'Zinc (Seng)', 'Zat Besi & Vitamin B12'],
    available: true,
  },
  {
    slug: 'kremesan-otak-sapi',
    name: 'Kremesan Bayi — Otak Sapi',
    category: 'kremesan',
    ageRange: '8M+',
    shortDescription:
      'Kremesan otak sapi segar kaya lemak baik, DHA, dan kolin untuk BB booster.',
    keyNutrients: ['Tinggi Lemak Baik & DHA', 'Kolin & Fosfolipid', 'Kalori Booster'],
    available: true,
  },
  {
    slug: 'kremesan-bebek',
    name: 'Kremesan Bayi — Bebek',
    category: 'kremesan',
    ageRange: '8M+',
    shortDescription:
      'Kremesan daging & kaldu bebek gurih, padat kalori dan zat besi untuk BB booster.',
    keyNutrients: ['Kalori & Lemak Sehat', 'Zat Besi & Selenium', 'Vitamin B Kompleks'],
    available: true,
  },
  {
    slug: 'kremesan-teri-nasi',
    name: 'Kremesan Bayi — Teri Nasi',
    category: 'kremesan',
    ageRange: '8M+',
    shortDescription:
      'Kremesan teri nasi segar tawar tinggi kalsium & fosfor untuk tulang dan gigi.',
    keyNutrients: ['Tinggi Kalsium Alami', 'Fosfor & Protein Laut', 'Omega-3'],
    available: true,
  },
  {
    slug: 'kremesan-ikan-tenggiri',
    name: 'Kremesan Bayi — Ikan Tenggiri',
    category: 'kremesan',
    ageRange: '8M+',
    shortDescription:
      'Kremesan fillet ikan tenggiri segar, gurih lembut serta kaya protein & Omega-3.',
    keyNutrients: ['Omega-3 & EPA/DHA', 'Protein Ikan Laut', 'Selenium & Vitamin B12'],
    available: true,
  },
  {
    slug: 'kremesan-ayam-kampung',
    name: 'Kremesan Bayi — Ayam Kampung',
    category: 'kremesan',
    ageRange: '8M+',
    shortDescription:
      'Kremesan kaldu & daging ayam kampung asli yang gurih hangat dan mudah dicerna.',
    keyNutrients: ['Protein Ayam Kampung', 'Asam Amino Esensial', 'Vitamin B6 & Niasin'],
    available: true,
  },
  {
    slug: 'kremesan-ikan-gabus',
    name: 'Kremesan Bayi — Ikan Gabus',
    category: 'kremesan',
    ageRange: '8M+',
    shortDescription:
      'Kremesan ikan gabus segar tinggi protein albumin alami untuk imunitas tubuh.',
    keyNutrients: ['Tinggi Albumin Alami', 'Protein Mudah Diserap', 'Zinc & Mineral'],
    available: true,
  },
  {
    slug: 'kremesan-ikan-lele',
    name: 'Kremesan Bayi — Ikan Lele',
    category: 'kremesan',
    ageRange: '8M+',
    shortDescription:
      'Kremesan ikan lele segar kaya protein, lemak baik, dan fosfor untuk MPASI.',
    keyNutrients: ['Protein Ikan Air Tawar', 'Fosfor & Vitamin B12', 'Lemak Sehat Omega-3 & 6'],
    available: true,
  },
  {
    slug: 'abon-ayam',
    name: 'Abon Bayi — Ayam Kampung',
    category: 'abon',
    ageRange: '6M+',
    shortDescription:
      'Abon dada ayam kampung ekstra halus (fluffy) tanpa pengawet, padat protein.',
    keyNutrients: ['Tinggi Protein (4,5g/saji)', 'Tekstur Ekstra Halus', 'Tanpa Pengawet & MSG'],
    available: true,
  },
  {
    slug: 'abon-ikan-lele',
    name: 'Abon Bayi — Ikan Lele',
    category: 'abon',
    ageRange: '6M+',
    shortDescription:
      'Abon ikan lele segar tanpa duri selembut kapas, kaya protein, fosfor & asam lemak esensial.',
    keyNutrients: [
      'Tinggi Protein Ikan Lele (4,6g/saji)',
      'Fosfor & Kalsium Alami',
      'Tekstur Lembut Fluffy Tanpa Duri',
    ],
    available: true,
  },
];
