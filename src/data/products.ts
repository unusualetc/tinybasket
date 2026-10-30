import { productImages } from './productImages';

export type ProductCategory = 'kremesan' | 'abon';

export interface ProductColorTheme {
  cardBg: string;
  accentBg: string;
  badgeBg: string;
  badgeText: string;
  buttonBg: string;
  buttonText: string;
}

export type WeightOptionLabel = '80g' | '125g' | '50g' | '100g' | string;

export interface ProductWeightOption {
  label: WeightOptionLabel;
  weightGrams: number;
  price: number;
  compareAtPrice?: number;
  servingsCount?: number;
}

export interface ProductNutritionFacts {
  servingSize: string;
  servingsPer80g?: number;
  servingsPer125g?: number;
  servingsPer50g?: number;
  servingsPer100g?: number;
  energyKcal: number;
  proteinGram: number;
  totalFatGram: number;
  saturatedFatGram: number;
  carbohydrateGram: number;
  sugarGram: number;
  sodiumMg: number;
  ironPercentAKG: number;
  calciumPercentAKG: number;
  zincPercentAKG: number;
  keyNutrients: string[];
  benefitSummary: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  variantLabel: string;
  category: ProductCategory;
  categoryDisplay: string;
  shortDescription: string;
  description: string;
  story: string;
  ingredients: string[];
  servingSuggestion: string;
  storageInfo: string;
  ageRange: string;
  weight: string;
  weightOptions: ProductWeightOption[];
  price: number;
  compareAtPrice?: number;
  nutritionFacts: ProductNutritionFacts;
  image: string;
  gallery: string[];
  badge: string;
  featured: boolean;
  bestSeller: boolean;
  inBundle: boolean;
  available: boolean;
  purchaseUrl: string;
  colors: ProductColorTheme;
  order: number;
}

/**
 * CENTRALIZED PRODUCT CATALOG (EXACTLY 12 PRODUCTS):
 * 10 Kremesan Bayi (Ikan Kembung, Hati Ayam, Daging Sapi, Otak Sapi, Bebek,
 *    Teri Nasi, Ikan Tenggiri, Ayam Kampung, Ikan Gabus, Ikan Lele)
 * 2 Abon Bayi (Abon Ayam Kampung, Abon Ikan Lele)
 * Kremesan tersedia dalam ukuran 80g & 125g, sedangkan Abon dalam 50g & 100g.
 */
export const productsData: Product[] = [
  {
    id: 'kremesan-ikan-kembung',
    slug: 'kremesan-ikan-kembung',
    name: 'Kremesan Bayi — Ikan Kembung',
    variantLabel: 'Ikan Kembung',
    category: 'kremesan',
    categoryDisplay: 'Kremesan Bayi',
    shortDescription:
      'Kremesan kaldu ikan kembung segar tinggi Omega-3 & DHA alami untuk MPASI.',
    description:
      'Diolah dari daging dan kaldu ikan kembung segar pilihan yang kaya Omega-3 & DHA alami. Teksturnya renyah lembut dan mudah lumer di atas bubur hangat atau nasi tim.',
    story:
      'Ikan kembung merupakan salah satu sumber ikan lokal terbaik untuk masa MPASI. Kami mengolahnya dengan rempah aromatik ringan agar bebas bau amis dan disukai si kecil.',
    ingredients: [
      'Daging & Kaldu Ikan Kembung Segar (45%)',
      'Tepung Tapioka Pilihan',
      'Tepung Beras',
      'Kuning Telur Ayam Kampung',
      'Bawang Putih & Daun Jeruk',
      'Minyak Kelapa (Coconut Oil)',
      'Sedikit Garam & Gula Alami',
    ],
    servingSuggestion:
      'Taburkan 1–2 sendok makan (sekitar 10g) di atas bubur hangat, nasi tim, atau sup sayur si kecil. Cocok untuk si kecil mulai usia 8 bulan ke atas (8M+).',
    storageInfo:
      'Simpan di tempat sejuk dan kering. Pastikan kemasan ziplock/toples tertutup rapat setelah dibuka. Habiskan dalam 30 hari setelah kemasan dibuka.',
    ageRange: '8M+',
    weight: '80g & 125g',
    weightOptions: [
      { label: '80g', weightGrams: 80, price: 38000, compareAtPrice: 42000 },
      { label: '125g', weightGrams: 125, price: 54000, compareAtPrice: 60000 },
    ],
    price: 38000,
    compareAtPrice: 42000,
    nutritionFacts: {
      servingSize: '10 g (sekitar 1,5 sdm)',
      servingsPer80g: 8,
      servingsPer125g: 12.5,
      energyKcal: 52,
      proteinGram: 2.8,
      totalFatGram: 3.1,
      saturatedFatGram: 1.2,
      carbohydrateGram: 3.4,
      sugarGram: 0.3,
      sodiumMg: 28,
      ironPercentAKG: 8,
      calciumPercentAKG: 10,
      zincPercentAKG: 9,
      keyNutrients: ['Omega-3 & DHA Alami', 'Protein Hewani Ikan', 'Vitamin D & B12'],
      benefitSummary:
        'Ikan kembung mengandung asam lemak esensial Omega-3 (EPA & DHA) serta protein hewani yang mudah dicerna untuk mendukung perkembangan otak dan berat badan si kecil.',
    },
    image: productImages['kremesan-ikan-kembung'][0],
    gallery: [...productImages['kremesan-ikan-kembung']],
    badge: '8M+',
    featured: true,
    bestSeller: true,
    inBundle: true,
    available: true,
    purchaseUrl: '',
    colors: {
      cardBg: '#E3F5FC',
      accentBg: '#BCE4F4',
      badgeBg: '#052C65',
      badgeText: '#FFFFFF',
      buttonBg: '#FFD84D',
      buttonText: '#4A2525',
    },
    order: 1,
  },
  {
    id: 'kremesan-hati-ayam',
    slug: 'kremesan-hati-ayam',
    name: 'Kremesan Bayi — Hati Ayam',
    variantLabel: 'Hati Ayam',
    category: 'kremesan',
    categoryDisplay: 'Kremesan Bayi',
    shortDescription:
      'Kremesan hati ayam kampung segar, tinggi zat besi heme alami & bebas amis.',
    description:
      'Sumber zat besi (iron) alami tertinggi untuk MPASI yang diolah dengan rempah aromatik sehingga gurih, bebas pahit atau amis, dan disukai si kecil.',
    story:
      'Banyak Bunda ingin memberikan hati ayam karena kandungan zat besinya yang tinggi, namun si kecil sering menolak teksturnya. Kremesan ini hadir sebagai solusi praktis yang lezat.',
    ingredients: [
      'Hati Ayam Kampung Segar (45%)',
      'Kaldu Ayam Kampung Asli',
      'Tepung Tapioka & Tepung Beras',
      'Kuning Telur',
      'Bawang Putih, Jahe & Daun Salam',
      'Minyak Kelapa (Coconut Oil)',
      'Sedikit Garam & Gula Alami',
    ],
    servingSuggestion:
      'Taburkan 1–2 sendok makan di atas nasi tim hangat, bubur bertekstur, atau makanan hangat si kecil mulai usia 8 bulan ke atas (8M+).',
    storageInfo:
      'Simpan di tempat sejuk dan kering. Gunakan sendok bersih dan kering, lalu rapatkan kembali kemasan sesudah dibuka.',
    ageRange: '8M+',
    weight: '80g & 125g',
    weightOptions: [
      { label: '80g', weightGrams: 80, price: 39000, compareAtPrice: 44000 },
      { label: '125g', weightGrams: 125, price: 56000, compareAtPrice: 62000 },
    ],
    price: 39000,
    compareAtPrice: 44000,
    nutritionFacts: {
      servingSize: '10 g (sekitar 1,5 sdm)',
      servingsPer80g: 8,
      servingsPer125g: 12.5,
      energyKcal: 54,
      proteinGram: 3.1,
      totalFatGram: 3.0,
      saturatedFatGram: 1.3,
      carbohydrateGram: 3.6,
      sugarGram: 0.3,
      sodiumMg: 30,
      ironPercentAKG: 22,
      calciumPercentAKG: 6,
      zincPercentAKG: 15,
      keyNutrients: ['Tinggi Zat Besi (Iron)', 'Vitamin A & B12', 'Zinc & Folat'],
      benefitSummary:
        'Hati ayam kaya akan zat besi heme yang mudah diserap tubuh bayi, serta Vitamin A, B12, dan Zinc untuk mendukung pembentukan sel darah merah dan daya tahan tubuh.',
    },
    image: productImages['kremesan-hati-ayam'][0],
    gallery: [...productImages['kremesan-hati-ayam']],
    badge: '8M+',
    featured: true,
    bestSeller: true,
    inBundle: true,
    available: true,
    purchaseUrl: '',
    colors: {
      cardBg: '#FFE8D6',
      accentBg: '#FCC4C4',
      badgeBg: '#D9008B',
      badgeText: '#FFFFFF',
      buttonBg: '#FFD84D',
      buttonText: '#4A2525',
    },
    order: 2,
  },
  {
    id: 'kremesan-daging-sapi',
    slug: 'kremesan-daging-sapi',
    name: 'Kremesan Bayi — Daging Sapi',
    variantLabel: 'Daging Sapi',
    category: 'kremesan',
    categoryDisplay: 'Kremesan Bayi',
    shortDescription:
      'Kremesan daging & kaldu sapi pilihan, kaya protein hewani, zat besi, dan zinc.',
    description:
      'Dibuat dari rebusan kaldu dan daging sapi pilihan tanpa lemak berlebih. Memberikan rasa gurih umami alami yang membuat si kecil makin lahap.',
    story:
      'Mengolah daging sapi agar mudah dikunyah si kecil sering memakan waktu lama. Dengan Kremesan Daging Sapi, Bunda bisa menambahkan nutrisi daging sapi dalam hitungan detik.',
    ingredients: [
      'Daging Sapi Pilihan & Kaldu Sapi (45%)',
      'Tepung Tapioka Pilihan',
      'Tepung Beras',
      'Kuning Telur',
      'Bawang Putih & Ketumbar',
      'Minyak Kelapa (Coconut Oil)',
      'Sedikit Garam & Gula Alami',
    ],
    servingSuggestion:
      'Sajikan sebagai taburan di atas bubur nasi, kentang tumbuk (mashed potato), atau sup makaroni hangat si kecil.',
    storageInfo:
      'Simpan pada suhu ruang yang sejuk dan kering. Tutup rapat kemasan setelah digunakan.',
    ageRange: '8M+',
    weight: '80g & 125g',
    weightOptions: [
      { label: '80g', weightGrams: 80, price: 42000, compareAtPrice: 47000 },
      { label: '125g', weightGrams: 125, price: 59000, compareAtPrice: 65000 },
    ],
    price: 42000,
    compareAtPrice: 47000,
    nutritionFacts: {
      servingSize: '10 g (sekitar 1,5 sdm)',
      servingsPer80g: 8,
      servingsPer125g: 12.5,
      energyKcal: 55,
      proteinGram: 3.0,
      totalFatGram: 3.3,
      saturatedFatGram: 1.4,
      carbohydrateGram: 3.3,
      sugarGram: 0.2,
      sodiumMg: 29,
      ironPercentAKG: 15,
      calciumPercentAKG: 6,
      zincPercentAKG: 18,
      keyNutrients: ['Protein Daging Sapi', 'Zinc (Seng)', 'Zat Besi & Vitamin B12'],
      benefitSummary:
        'Daging sapi menyediakan asam amino lengkap, Zinc, dan Zat Besi yang berperan penting dalam pertumbuhan linear serta menjaga nafsu makan si kecil.',
    },
    image: productImages['kremesan-daging-sapi'][0],
    gallery: [...productImages['kremesan-daging-sapi']],
    badge: '8M+',
    featured: true,
    bestSeller: true,
    inBundle: true,
    available: true,
    purchaseUrl: '',
    colors: {
      cardBg: '#F3E8FF',
      accentBg: '#E9D5FF',
      badgeBg: '#8E00C8',
      badgeText: '#FFFFFF',
      buttonBg: '#FFD84D',
      buttonText: '#4A2525',
    },
    order: 3,
  },
  {
    id: 'kremesan-otak-sapi',
    slug: 'kremesan-otak-sapi',
    name: 'Kremesan Bayi — Otak Sapi',
    variantLabel: 'Otak Sapi',
    category: 'kremesan',
    categoryDisplay: 'Kremesan Bayi',
    shortDescription:
      'Kremesan otak sapi segar kaya lemak baik, DHA, dan kolin untuk BB booster.',
    description:
      'Diolah higienis dari otak sapi segar dengan rempah daun jeruk dan serai. Kaya lemak esensial, DHA, dan fosfolipid untuk perkembangan otak & berat badan.',
    story:
      'Membersihkan dan mengolah otak sapi segar di rumah membutuhkan ketelitian ekstra. Kami menyiapkannya dalam bentuk kremesan siap tabur agar Bunda lebih hemat waktu.',
    ingredients: [
      'Otak Sapi Segar Pilihan (42%)',
      'Kaldu Sapi Asli',
      'Tepung Tapioka & Tepung Beras',
      'Kuning Telur Ayam Kampung',
      'Bawang Putih, Kunyit, Serai & Daun Jeruk',
      'Minyak Kelapa (Coconut Oil)',
      'Sedikit Garam Alami',
    ],
    servingSuggestion:
      'Taburkan di atas bubur hangat atau nasi tim si kecil sebagai sumber tambahan lemak baik (fat booster) dan rasa gurih.',
    storageInfo:
      'Tutup rapat kembali sesudah dibuka dan simpan di tempat kering serta teduh.',
    ageRange: '8M+',
    weight: '80g & 125g',
    weightOptions: [
      { label: '80g', weightGrams: 80, price: 43000, compareAtPrice: 48000 },
      { label: '125g', weightGrams: 125, price: 61000, compareAtPrice: 67000 },
    ],
    price: 43000,
    compareAtPrice: 48000,
    nutritionFacts: {
      servingSize: '10 g (sekitar 1,5 sdm)',
      servingsPer80g: 8,
      servingsPer125g: 12.5,
      energyKcal: 60,
      proteinGram: 2.4,
      totalFatGram: 4.1,
      saturatedFatGram: 1.6,
      carbohydrateGram: 3.2,
      sugarGram: 0.2,
      sodiumMg: 27,
      ironPercentAKG: 9,
      calciumPercentAKG: 7,
      zincPercentAKG: 10,
      keyNutrients: ['Tinggi Lemak Baik & DHA', 'Kolin & Fosfolipid', 'Kalori Booster'],
      benefitSummary:
        'Otak sapi kaya akan lemak baik, kolesterol sehat, DHA, dan kolin yang sangat dibutuhkan untuk perkembangan jaringan saraf dan penambahan berat badan bayi.',
    },
    image: productImages['kremesan-otak-sapi'][0],
    gallery: [...productImages['kremesan-otak-sapi']],
    badge: '8M+',
    featured: false,
    bestSeller: false,
    inBundle: true,
    available: true,
    purchaseUrl: '',
    colors: {
      cardBg: '#E2F7E1',
      accentBg: '#C5EFC3',
      badgeBg: '#55A64B',
      badgeText: '#FFFFFF',
      buttonBg: '#FFD84D',
      buttonText: '#4A2525',
    },
    order: 4,
  },
  {
    id: 'kremesan-bebek',
    slug: 'kremesan-bebek',
    name: 'Kremesan Bayi — Bebek',
    variantLabel: 'Bebek',
    category: 'kremesan',
    categoryDisplay: 'Kremesan Bayi',
    shortDescription:
      'Kremesan daging & kaldu bebek gurih, padat kalori dan zat besi untuk BB booster.',
    description:
      'Memiliki profil lemak sehat dan kalori padat untuk membantu kejar berat badan (BB booster) si kecil, diolah dengan bumbu rempah lembut.',
    story:
      'Memberikan variasi protein unggas selain ayam agar si kecil mengenal kekayaan rasa sekaligus mendapatkan asupan energi yang optimal.',
    ingredients: [
      'Daging & Kaldu Bebek Pilihan (45%)',
      'Tepung Tapioka Pilihan',
      'Tepung Beras',
      'Kuning Telur',
      'Bawang Putih, Jahe & Lengkuas',
      'Minyak Kelapa (Coconut Oil)',
      'Sedikit Garam & Gula Alami',
    ],
    servingSuggestion:
      'Taburkan pada porsi nasi tim atau bubur hangat si kecil untuk menambah cita rasa gurih kaldu bebek.',
    storageInfo:
      'Simpan di tempat yang teduh, kering, dan tertutup rapat.',
    ageRange: '8M+',
    weight: '80g & 125g',
    weightOptions: [
      { label: '80g', weightGrams: 80, price: 42000, compareAtPrice: 46000 },
      { label: '125g', weightGrams: 125, price: 59000, compareAtPrice: 65000 },
    ],
    price: 42000,
    compareAtPrice: 46000,
    nutritionFacts: {
      servingSize: '10 g (sekitar 1,5 sdm)',
      servingsPer80g: 8,
      servingsPer125g: 12.5,
      energyKcal: 58,
      proteinGram: 2.7,
      totalFatGram: 3.8,
      saturatedFatGram: 1.4,
      carbohydrateGram: 3.2,
      sugarGram: 0.2,
      sodiumMg: 28,
      ironPercentAKG: 14,
      calciumPercentAKG: 6,
      zincPercentAKG: 12,
      keyNutrients: ['Kalori & Lemak Sehat', 'Zat Besi & Selenium', 'Vitamin B Kompleks'],
      benefitSummary:
        'Daging bebek mengandung kalori padat, zat besi yang lebih tinggi dibanding unggas biasa, serta selenium dan vitamin B untuk mendukung metabolisme energi si kecil.',
    },
    image: productImages['kremesan-bebek'][0],
    gallery: [...productImages['kremesan-bebek']],
    badge: '8M+',
    featured: false,
    bestSeller: false,
    inBundle: false,
    available: true,
    purchaseUrl: '',
    colors: {
      cardBg: '#FFF6CC',
      accentBg: '#FFE985',
      badgeBg: '#FF8A00',
      badgeText: '#FFFFFF',
      buttonBg: '#6B1F2B',
      buttonText: '#FFFFFF',
    },
    order: 5,
  },
  {
    id: 'kremesan-teri-nasi',
    slug: 'kremesan-teri-nasi',
    name: 'Kremesan Bayi — Teri Nasi',
    variantLabel: 'Teri Nasi',
    category: 'kremesan',
    categoryDisplay: 'Kremesan Bayi',
    shortDescription:
      'Kremesan teri nasi segar tawar tinggi kalsium & fosfor untuk tulang dan gigi.',
    description:
      'Menggunakan ikan teri nasi basah segar (bukan teri asin kering) sehingga rendah natrium namun kaya kalsium alami untuk pertumbuhan tulang dan gigi.',
    story:
      'Teri nasi adalah sumber kalsium alami yang luar biasa dari laut Indonesia. Kami memilih teri nasi segar agar rasanya gurih lembut dan tidak asin.',
    ingredients: [
      'Ikan Teri Nasi Segar Tawar (45%)',
      'Kaldu Sayur & Ikan',
      'Tepung Tapioka & Tepung Beras',
      'Kuning Telur Ayam Kampung',
      'Bawang Putih & Daun Jeruk',
      'Minyak Kelapa (Coconut Oil)',
    ],
    servingSuggestion:
      'Gunakan sendok bersih dan kering, taburkan 1–2 sendok makan di atas bubur atau nasi hangat si kecil.',
    storageInfo:
      'Simpan di tempat sejuk dan kering, hindari udara lembap.',
    ageRange: '8M+',
    weight: '80g & 125g',
    weightOptions: [
      { label: '80g', weightGrams: 80, price: 41000, compareAtPrice: 45000 },
      { label: '125g', weightGrams: 125, price: 58000, compareAtPrice: 64000 },
    ],
    price: 41000,
    compareAtPrice: 45000,
    nutritionFacts: {
      servingSize: '10 g (sekitar 1,5 sdm)',
      servingsPer80g: 8,
      servingsPer125g: 12.5,
      energyKcal: 51,
      proteinGram: 3.2,
      totalFatGram: 2.8,
      saturatedFatGram: 1.1,
      carbohydrateGram: 3.3,
      sugarGram: 0.2,
      sodiumMg: 34,
      ironPercentAKG: 10,
      calciumPercentAKG: 28,
      zincPercentAKG: 11,
      keyNutrients: ['Tinggi Kalsium Alami', 'Fosfor & Protein Laut', 'Omega-3'],
      benefitSummary:
        'Teri nasi dikonsumsi utuh sehingga memberikan asupan kalsium dan fosfor alami yang sangat baik untuk kepadatan tulang serta pertumbuhan gigi si kecil.',
    },
    image: productImages['kremesan-teri-nasi'][0],
    gallery: [...productImages['kremesan-teri-nasi']],
    badge: '8M+',
    featured: false,
    bestSeller: true,
    inBundle: true,
    available: true,
    purchaseUrl: '',
    colors: {
      cardBg: '#E3F5FC',
      accentBg: '#BCE4F4',
      badgeBg: '#052C65',
      badgeText: '#FFFFFF',
      buttonBg: '#FFD84D',
      buttonText: '#4A2525',
    },
    order: 6,
  },
  {
    id: 'kremesan-ikan-tenggiri',
    slug: 'kremesan-ikan-tenggiri',
    name: 'Kremesan Bayi — Ikan Tenggiri',
    variantLabel: 'Ikan Tenggiri',
    category: 'kremesan',
    categoryDisplay: 'Kremesan Bayi',
    shortDescription:
      'Kremesan fillet ikan tenggiri segar, gurih lembut serta kaya protein & Omega-3.',
    description:
      'Dibuat dari daging putih ikan tenggiri segar bebas duri yang lembut, membantu menambah asupan protein ikan laut dan Omega-3 harian si kecil.',
    story:
      'Kami memilih bagian daging ikan tenggiri segar bebas duri, dihaluskan bersama kaldu perlahan hingga menghasilkan kremesan yang harum dan renyah.',
    ingredients: [
      'Fillet Daging & Kaldu Ikan Tenggiri Segar (45%)',
      'Tepung Tapioka Pilihan',
      'Tepung Beras',
      'Kuning Telur',
      'Bawang Putih & Seledri',
      'Minyak Kelapa (Coconut Oil)',
      'Sedikit Garam & Gula Alami',
    ],
    servingSuggestion:
      'Taburkan di atas makanan hangat, sup bening, atau nasi tim si kecil.',
    storageInfo:
      'Tutup rapat kembali kemasan sesudah dibuka.',
    ageRange: '8M+',
    weight: '80g & 125g',
    weightOptions: [
      { label: '80g', weightGrams: 80, price: 42000, compareAtPrice: 46000 },
      { label: '125g', weightGrams: 125, price: 59000, compareAtPrice: 65000 },
    ],
    price: 42000,
    compareAtPrice: 46000,
    nutritionFacts: {
      servingSize: '10 g (sekitar 1,5 sdm)',
      servingsPer80g: 8,
      servingsPer125g: 12.5,
      energyKcal: 53,
      proteinGram: 2.9,
      totalFatGram: 3.1,
      saturatedFatGram: 1.2,
      carbohydrateGram: 3.4,
      sugarGram: 0.2,
      sodiumMg: 28,
      ironPercentAKG: 7,
      calciumPercentAKG: 8,
      zincPercentAKG: 9,
      keyNutrients: ['Omega-3 & EPA/DHA', 'Protein Ikan Laut', 'Selenium & Vitamin B12'],
      benefitSummary:
        'Fillet ikan tenggiri mengandung protein berkualitas tinggi dan asam lemak tak jenuh ganda untuk mendukung fungsi kognitif dan kesehatan mata si kecil.',
    },
    image: productImages['kremesan-ikan-tenggiri'][0],
    gallery: [...productImages['kremesan-ikan-tenggiri']],
    badge: '8M+',
    featured: false,
    bestSeller: false,
    inBundle: false,
    available: true,
    purchaseUrl: '',
    colors: {
      cardBg: '#FFE8D6',
      accentBg: '#FCC4C4',
      badgeBg: '#E94B35',
      badgeText: '#FFFFFF',
      buttonBg: '#FFD84D',
      buttonText: '#4A2525',
    },
    order: 7,
  },
  {
    id: 'kremesan-ayam-kampung',
    slug: 'kremesan-ayam-kampung',
    name: 'Kremesan Bayi — Ayam Kampung',
    variantLabel: 'Ayam Kampung',
    category: 'kremesan',
    categoryDisplay: 'Kremesan Bayi',
    shortDescription:
      'Kremesan kaldu & daging ayam kampung asli yang gurih hangat dan mudah dicerna.',
    description:
      'Diolah dari rebusan kaldu dan daging ayam kampung pilihan. Rasa gurih kaldunya yang familiar cocok untuk awal eksplorasi tekstur MPASI.',
    story:
      'Kaldu ayam kampung buatan rumah selalu menjadi pelipur lara di meja makan. Kami menghadirkannya dalam taburan kremesan yang siap kapan pun si kecil lapar.',
    ingredients: [
      'Daging & Kaldu Ayam Kampung Asli (45%)',
      'Tepung Tapioka Pilihan',
      'Tepung Beras',
      'Kuning Telur Ayam Kampung',
      'Bawang Putih & Ketumbar',
      'Minyak Kelapa (Coconut Oil)',
      'Sedikit Garam & Gula Alami',
    ],
    servingSuggestion:
      'Padukan dengan bubur ayam rumahan, nasi tim sayur, atau mie kukus MPASI si kecil.',
    storageInfo:
      'Simpan di tempat kering dan tidak terkena sinar matahari langsung.',
    ageRange: '8M+',
    weight: '80g & 125g',
    weightOptions: [
      { label: '80g', weightGrams: 80, price: 37000, compareAtPrice: 41000 },
      { label: '125g', weightGrams: 125, price: 52000, compareAtPrice: 58000 },
    ],
    price: 37000,
    compareAtPrice: 41000,
    nutritionFacts: {
      servingSize: '10 g (sekitar 1,5 sdm)',
      servingsPer80g: 8,
      servingsPer125g: 12.5,
      energyKcal: 52,
      proteinGram: 2.8,
      totalFatGram: 3.0,
      saturatedFatGram: 1.2,
      carbohydrateGram: 3.5,
      sugarGram: 0.3,
      sodiumMg: 27,
      ironPercentAKG: 8,
      calciumPercentAKG: 7,
      zincPercentAKG: 10,
      keyNutrients: ['Protein Ayam Kampung', 'Asam Amino Esensial', 'Vitamin B6 & Niasin'],
      benefitSummary:
        'Ayam kampung merupakan sumber protein hewani yang lembut bagi pencernaan bayi serta membantu pembentukan jaringan otot dan daya tahan tubuh.',
    },
    image: productImages['kremesan-ayam-kampung'][0],
    gallery: [...productImages['kremesan-ayam-kampung']],
    badge: '8M+',
    featured: false,
    bestSeller: false,
    inBundle: true,
    available: true,
    purchaseUrl: '',
    colors: {
      cardBg: '#F3E8FF',
      accentBg: '#E9D5FF',
      badgeBg: '#8E00C8',
      badgeText: '#FFFFFF',
      buttonBg: '#FFD84D',
      buttonText: '#4A2525',
    },
    order: 8,
  },
  {
    id: 'kremesan-ikan-gabus',
    slug: 'kremesan-ikan-gabus',
    name: 'Kremesan Bayi — Ikan Gabus',
    variantLabel: 'Ikan Gabus',
    category: 'kremesan',
    categoryDisplay: 'Kremesan Bayi',
    shortDescription:
      'Kremesan ikan gabus segar tinggi protein albumin alami untuk imunitas tubuh.',
    description:
      'Kaya protein albumin alami dari ikan gabus segar untuk membantu penyerapan nutrisi, menjaga daya tahan tubuh, dan pemulihan pasca sakit.',
    story:
      'Terinspirasi dari tradisi nutrisi keluarga Indonesia yang mengandalkan ikan gabus untuk memulihkan stamina dan mendukung pertumbuhan optimal anak.',
    ingredients: [
      'Daging & Ekstrak Kaldu Ikan Gabus Segar (45%)',
      'Tepung Tapioka Pilihan',
      'Tepung Beras',
      'Kuning Telur',
      'Bawang Putih, Jahe & Daun Jeruk',
      'Minyak Kelapa (Coconut Oil)',
      'Sedikit Garam & Gula Alami',
    ],
    servingSuggestion:
      'Taburkan secukupnya pada menu makan hangat si kecil, terutama saat si kecil sedang dalam masa pemulihan atau butuh tambahan protein.',
    storageInfo:
      'Simpan dalam wadah atau kemasan tertutup rapat.',
    ageRange: '8M+',
    weight: '80g & 125g',
    weightOptions: [
      { label: '80g', weightGrams: 80, price: 43000, compareAtPrice: 48000 },
      { label: '125g', weightGrams: 125, price: 61000, compareAtPrice: 67000 },
    ],
    price: 43000,
    compareAtPrice: 48000,
    nutritionFacts: {
      servingSize: '10 g (sekitar 1,5 sdm)',
      servingsPer80g: 8,
      servingsPer125g: 12.5,
      energyKcal: 53,
      proteinGram: 3.3,
      totalFatGram: 2.9,
      saturatedFatGram: 1.1,
      carbohydrateGram: 3.4,
      sugarGram: 0.2,
      sodiumMg: 26,
      ironPercentAKG: 9,
      calciumPercentAKG: 9,
      zincPercentAKG: 14,
      keyNutrients: ['Tinggi Albumin Alami', 'Protein Mudah Diserap', 'Zinc & Mineral'],
      benefitSummary:
        'Kandungan albumin alami pada ikan gabus membantu penyerapan nutrisi di dalam tubuh, menjaga imunitas, serta mendukung regenerasi sel selama masa pertumbuhan cepat.',
    },
    image: productImages['kremesan-ikan-gabus'][0],
    gallery: [...productImages['kremesan-ikan-gabus']],
    badge: '8M+',
    featured: false,
    bestSeller: false,
    inBundle: false,
    available: true,
    purchaseUrl: '',
    colors: {
      cardBg: '#E2F7E1',
      accentBg: '#C5EFC3',
      badgeBg: '#55A64B',
      badgeText: '#FFFFFF',
      buttonBg: '#FFD84D',
      buttonText: '#4A2525',
    },
    order: 9,
  },
  {
    id: 'kremesan-ikan-lele',
    slug: 'kremesan-ikan-lele',
    name: 'Kremesan Bayi — Ikan Lele',
    variantLabel: 'Ikan Lele',
    category: 'kremesan',
    categoryDisplay: 'Kremesan Bayi',
    shortDescription:
      'Kremesan ikan lele segar kaya protein, lemak baik, dan fosfor untuk MPASI.',
    description:
      'Sumber protein ikan air tawar padat gizi yang diolah dengan bumbu rempah kuning ringan sehingga renyah, harum, dan bebas bau tanah.',
    story:
      'Melengkapi 10 varian Kremesan Bayi SobatBunda dengan sumber protein ikan air tawar yang dekat dengan keseharian keluarga Indonesia.',
    ingredients: [
      'Fillet Daging & Kaldu Ikan Lele Segar (45%)',
      'Tepung Tapioka Pilihan',
      'Tepung Beras',
      'Kuning Telur',
      'Bawang Putih, Kunyit & Ketumbar',
      'Minyak Kelapa (Coconut Oil)',
      'Sedikit Garam & Gula Alami',
    ],
    servingSuggestion:
      'Sajikan langsung di atas bubur nasi, nasi lembek, atau sayur bening hangat si kecil.',
    storageInfo:
      'Jaga kemasan tetap tertutup rapat setelah dibuka.',
    ageRange: '8M+',
    weight: '80g & 125g',
    weightOptions: [
      { label: '80g', weightGrams: 80, price: 37000, compareAtPrice: 41000 },
      { label: '125g', weightGrams: 125, price: 52000, compareAtPrice: 58000 },
    ],
    price: 37000,
    compareAtPrice: 41000,
    nutritionFacts: {
      servingSize: '10 g (sekitar 1,5 sdm)',
      servingsPer80g: 8,
      servingsPer125g: 12.5,
      energyKcal: 54,
      proteinGram: 2.9,
      totalFatGram: 3.2,
      saturatedFatGram: 1.2,
      carbohydrateGram: 3.4,
      sugarGram: 0.2,
      sodiumMg: 27,
      ironPercentAKG: 8,
      calciumPercentAKG: 8,
      zincPercentAKG: 10,
      keyNutrients: ['Protein Ikan Air Tawar', 'Fosfor & Vitamin B12', 'Lemak Sehat Omega-3 & 6'],
      benefitSummary:
        'Ikan lele mengandung protein lengkap, vitamin B12, dan fosfor yang membantu pembentukan energi serta mendukung perkembangan tulang dan saraf si kecil.',
    },
    image: productImages['kremesan-ikan-lele'][0],
    gallery: [...productImages['kremesan-ikan-lele']],
    badge: '8M+',
    featured: false,
    bestSeller: false,
    inBundle: true,
    available: true,
    purchaseUrl: '',
    colors: {
      cardBg: '#FFF6CC',
      accentBg: '#FFE985',
      badgeBg: '#D9008B',
      badgeText: '#FFFFFF',
      buttonBg: '#6B1F2B',
      buttonText: '#FFFFFF',
    },
    order: 10,
  },
  {
    id: 'abon-ayam',
    slug: 'abon-ayam',
    name: 'Abon Bayi — Ayam Kampung',
    variantLabel: 'Ayam Kampung',
    category: 'abon',
    categoryDisplay: 'Abon SobatBunda',
    shortDescription:
      'Abon dada ayam kampung ekstra halus (fluffy) tanpa pengawet, padat protein.',
    description:
      'Dibuat dari 100% daging dada ayam kampung segar yang digiling ekstra halus sehingga mudah ditelan si kecil mulai usia 6 bulan ke atas (6M+). Tanpa MSG dan pengawet.',
    story:
      'Dibuat sebagai lauk taburan pendamping yang kaya protein murni untuk menemani bubur, nasi tim, maupun bekal perjalanan si kecil.',
    ingredients: [
      'Daging Dada Ayam Kampung Segar (80%)',
      'Santan Kelapa Segar',
      'Bawang Merah & Bawang Putih',
      'Ketumbar, Lengkuas, Daun Salam & Serai',
      'Gula Kelapa Alami & Sedikit Garam',
    ],
    servingSuggestion:
      'Taburkan 1 sendok makan (sekitar 10g) di atas bubur halus hangat, nasi lembek, atau kentang tumbuk si kecil mulai usia 6 bulan ke atas (6M+).',
    storageInfo:
      'Simpan di tempat kering dan sejuk. Gunakan sendok bersih setiap kali mengambil produk.',
    ageRange: '6M+',
    weight: '50g & 100g',
    weightOptions: [
      { label: '50g', weightGrams: 50, price: 38000, compareAtPrice: 42000, servingsCount: 5 },
      { label: '100g', weightGrams: 100, price: 68000, compareAtPrice: 75000, servingsCount: 10 },
    ],
    price: 38000,
    compareAtPrice: 42000,
    nutritionFacts: {
      servingSize: '10 g (sekitar 1 sdm penuh)',
      servingsPer80g: 8,
      servingsPer125g: 12.5,
      servingsPer50g: 5,
      servingsPer100g: 10,
      energyKcal: 49,
      proteinGram: 4.5,
      totalFatGram: 2.4,
      saturatedFatGram: 1.0,
      carbohydrateGram: 2.1,
      sugarGram: 0.6,
      sodiumMg: 25,
      ironPercentAKG: 10,
      calciumPercentAKG: 6,
      zincPercentAKG: 12,
      keyNutrients: ['Tinggi Protein (4,5g/saji)', 'Tekstur Ekstra Halus', 'Tanpa Pengawet & MSG'],
      benefitSummary:
        'Mengandung persentase daging ayam kampung yang tinggi sehingga memberikan asupan protein hewani padat dalam setiap sendok taburan untuk mendukung massa otot dan tumbuh kembang.',
    },
    image: productImages['abon-ayam'][0],
    gallery: [...productImages['abon-ayam']],
    badge: '6M+',
    featured: true,
    bestSeller: true,
    inBundle: true,
    available: true,
    purchaseUrl: '',
    colors: {
      cardBg: '#FFE8D6',
      accentBg: '#FCC4C4',
      badgeBg: '#6B1F2B',
      badgeText: '#FFFFFF',
      buttonBg: '#FFD84D',
      buttonText: '#4A2525',
    },
    order: 11,
  },
  {
    id: 'abon-ikan-lele',
    slug: 'abon-ikan-lele',
    name: 'Abon Bayi — Ikan Lele',
    variantLabel: 'Ikan Lele',
    category: 'abon',
    categoryDisplay: 'Abon SobatBunda',
    shortDescription:
      'Abon ikan lele segar tanpa duri selembut kapas, kaya protein, fosfor & asam lemak esensial.',
    description:
      'Dibuat dari 100% daging fillet ikan lele segar bebas duri dan bau amis yang dihaluskan ekstra lembut hingga sehalus kapas (fluffy). Pilihan lauk taburan praktis kaya protein dan fosfor untuk si kecil.',
    story:
      'Ikan lele air tawar pilihan diolah secara higienis dengan bumbu aromatik alami dapur SobatBunda. Membantu memenuhi kebutuhan protein harian dan pembentukan tulang gigi si kecil.',
    ingredients: [
      'Daging Fillet Ikan Lele Segar Bebas Duri (80%)',
      'Santan Kelapa Segar',
      'Bawang Merah & Bawang Putih',
      'Ketumbar, Lengkuas, Daun Salam, Serai & Jahe Segar',
      'Gula Kelapa Alami & Sedikit Garam',
    ],
    servingSuggestion:
      'Sajikan bersama bubur halus hangat, nasi tim lembek, atau sup sayur bening si kecil mulai usia 6 bulan ke atas (6M+).',
    storageInfo:
      'Pastikan penutup kemasan rapat kembali setelah dibuka agar kualitas tetap terjaga.',
    ageRange: '6M+',
    weight: '50g & 100g',
    weightOptions: [
      { label: '50g', weightGrams: 50, price: 38000, compareAtPrice: 42000, servingsCount: 5 },
      { label: '100g', weightGrams: 100, price: 68000, compareAtPrice: 75000, servingsCount: 10 },
    ],
    price: 38000,
    compareAtPrice: 42000,
    nutritionFacts: {
      servingSize: '10 g (sekitar 1 sdm penuh)',
      servingsPer80g: 8,
      servingsPer125g: 12.5,
      servingsPer50g: 5,
      servingsPer100g: 10,
      energyKcal: 48,
      proteinGram: 4.6,
      totalFatGram: 2.2,
      saturatedFatGram: 0.9,
      carbohydrateGram: 2.0,
      sugarGram: 0.5,
      sodiumMg: 24,
      ironPercentAKG: 12,
      calciumPercentAKG: 8,
      zincPercentAKG: 14,
      keyNutrients: ['Tinggi Protein Ikan Lele (4,6g/saji)', 'Fosfor & Kalsium Alami', 'Tekstur Lembut Fluffy Tanpa Duri'],
      benefitSummary:
        'Fillet ikan lele segar memberikan kombinasi protein tinggi, fosfor, dan asam lemak esensial yang mudah dicerna untuk mendukung pembentukan tulang kuat dan tumbuh kembang aktif si kecil.',
    },
    image: productImages['abon-ikan-lele'][0],
    gallery: [...productImages['abon-ikan-lele']],
    badge: '6M+',
    featured: true,
    bestSeller: true,
    inBundle: true,
    available: true,
    purchaseUrl: '',
    colors: {
      cardBg: '#E3F5FC',
      accentBg: '#BCE4F4',
      badgeBg: '#052C65',
      badgeText: '#FFFFFF',
      buttonBg: '#FFD84D',
      buttonText: '#4A2525',
    },
    order: 12,
  },
];
