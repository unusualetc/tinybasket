import { sectionImages } from './sectionImages';

export type PurchaseMode = 'external' | 'whatsapp' | 'ecommerce' | 'dual' | 'disabled';

export interface SiteConfig {
  brandName: string;
  pronunciation: string;
  tagline: string;
  description: string;
  siteUrl: string;
  logo: string;
  favicon: string;
  ogImage: string;
  heroImage: string;
  editorialKitchenImage: string;
  ugcMainImage: string;
  ugcGalleryImages: string[];
  kremesanCategoryImage: string;
  abonCategoryImage: string;
  announcementText: string;
  purchaseSettings: {
    mode: PurchaseMode;
    defaultPurchaseUrl: string;
    whatsappNumber: string;
    whatsappMessageTemplate: string;
    tiktokShopUrl: string;
    tiktokShopUsername: string;
    fallbackCtaLabel: string;
  };
  contact: {
    whatsapp: string;
    email: string;
    instagram: string;
    tiktok: string;
    operationalHours: string;
    locationPlaceholder: string;
  };
  socialLinks: {
    instagram: string;
    tiktok: string;
    whatsapp: string;
  };
  seoDefaults: {
    titleSuffix: string;
    defaultTitle: string;
    defaultDescription: string;
    locale: string;
  };
}

export const siteConfig: SiteConfig = {
  brandName: 'SobatBunda',
  pronunciation: 'So-bat Bun-da',
  tagline: 'Menemani Bunda di setiap perjalanan MPASI si kecil.',
  description:
    'Pilihan Kremesan Bayi (80g & 125g) kaya protein hewani dan Abon halus (50g & 100g) untuk menemani perjalanan makan si kecil setiap harinya.',
  siteUrl: (
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_PUBLIC_SITE_URL) ||
    (typeof process !== 'undefined' && process.env?.PUBLIC_SITE_URL) ||
    'https://sobatbunda.vercel.app'
  ).replace(/\/$/, ''),
  logo: '/images/brand/logo.svg',
  favicon: '/images/brand/favicon.svg',
  ogImage: sectionImages.ogImage,
  heroImage: sectionImages.heroBaby,
  editorialKitchenImage: sectionImages.editorialKitchen,
  ugcMainImage: sectionImages.ugcCollage,
  ugcGalleryImages: [
    sectionImages.momenKecil[0],
    sectionImages.momenKecil[1],
    sectionImages.momenKecil[2],
    sectionImages.momenKecil[3],
  ],
  kremesanCategoryImage: sectionImages.kategoriKremesan,
  abonCategoryImage: sectionImages.kategoriAbon,
  announcementText:
    'Gratis ongkir ke seluruh Indonesia dengan minimal belanja Rp120.000!',
  purchaseSettings: {
    mode: 'dual',
    defaultPurchaseUrl: '',
    whatsappNumber: '6287868099797',
    whatsappMessageTemplate:
      'Halo SobatBunda, saya ingin memesan produk: ',
    tiktokShopUrl: 'https://www.tiktok.com/@sobatbunda.ofc',
    tiktokShopUsername: '@sobatbunda.ofc',
    fallbackCtaLabel: 'Pesan via WhatsApp Bunda Care',
  },
  contact: {
    whatsapp: '+62 878-6809-9797',
    email: 'halo@sobatbunda.id',
    instagram: '@sobatbunda.ofc',
    tiktok: '@sobatbunda.ofc',
    operationalHours: 'Senin – Sabtu, 08.00 – 16.00 WIB',
    locationPlaceholder: 'Surakarta, Jawa Tengah (Pengiriman ke seluruh Indonesia)',
  },
  socialLinks: {
    instagram: 'https://www.instagram.com/sobatbunda.ofc',
    tiktok: 'https://www.tiktok.com/@sobatbunda.ofc',
    whatsapp: 'https://wa.me/6287868099797',
  },
  seoDefaults: {
    titleSuffix: ' — SobatBunda',
    defaultTitle: 'SobatBunda — Kremesan Bayi & Abon MPASI Protein Hewani',
    defaultDescription:
      'Pilihan 10 varian Kremesan Bayi (80g & 125g) dan 2 varian Abon Bayi Ayam & Ikan Lele (50g & 100g) kaya nutrisi alami.',
    locale: 'id_ID',
  },
};
