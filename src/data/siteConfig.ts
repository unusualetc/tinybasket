import { brandImages } from './brandImages';

export type PurchaseMode = 'external' | 'whatsapp' | 'ecommerce' | 'disabled';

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
    'Pilihan Kremesan Bayi kaya protein hewani dan Abon lembut dalam kemasan 80g & 125g untuk menemani perjalanan makan si kecil setiap harinya.',
  siteUrl: 'https://sobatbunda.id',
  logo: '/images/brand/logo.svg',
  favicon: '/images/brand/favicon.svg',
  ogImage: brandImages.heroBaby,
  heroImage: brandImages.heroBaby,
  editorialKitchenImage: brandImages.bundlePack,
  ugcMainImage: brandImages.kremesanAyamKampung,
  ugcGalleryImages: [
    brandImages.kremesanPack,
    brandImages.kremesanIkan,
    brandImages.abonPack,
    brandImages.abonSapi,
  ],
  kremesanCategoryImage: brandImages.kremesanPack,
  abonCategoryImage: brandImages.abonPack,
  announcementText:
    'Gratis ongkir ke seluruh Indonesia dengan minimal belanja Rp120.000!',
  purchaseSettings: {
    mode: 'whatsapp',
    defaultPurchaseUrl: '',
    whatsappNumber: '6281288997766',
    whatsappMessageTemplate:
      'Halo SobatBunda, saya ingin memesan produk: ',
    fallbackCtaLabel: 'Pesan via WhatsApp Bunda Care',
  },
  contact: {
    whatsapp: '+62 812-8899-7766',
    email: 'halo@sobatbunda.id',
    instagram: '@sobatbunda.id',
    tiktok: '@sobatbunda.id',
    operationalHours: 'Senin – Sabtu, 08.00 – 17.00 WIB',
    locationPlaceholder: 'Jakarta Selatan, DKI Jakarta (Pengiriman ke seluruh Indonesia)',
  },
  socialLinks: {
    instagram: 'https://instagram.com/sobatbunda.id',
    tiktok: 'https://tiktok.com/@sobatbunda.id',
    whatsapp: 'https://wa.me/6281288997766',
  },
  seoDefaults: {
    titleSuffix: ' — SobatBunda',
    defaultTitle: 'SobatBunda — Kremesan Bayi & Abon MPASI Protein Hewani (80g & 125g)',
    defaultDescription:
      'Pilihan 10 varian Kremesan Bayi (Ikan Kembung, Hati Ayam, Daging Sapi, Otak Sapi, Bebek, Teri Nasi, Tenggiri, Ayam Kampung, Ikan Gabus, Lele) dan Abon Ayam & Sapi kemasan 80g & 125g.',
    locale: 'id_ID',
  },
};
