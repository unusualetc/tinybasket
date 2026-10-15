import type { DoodleType } from '../components/ui/Doodle';

export interface NavigationChild {
  label: string;
  href: string;
  description: string;
  doodle?: DoodleType;
  featured?: boolean;
}

export interface NavigationItem {
  label: string;
  href: string;
  description?: string;
  icon?: string;
  featured?: boolean;
  children?: NavigationChild[];
}

export const navigationConfig: NavigationItem[] = [
  {
    label: 'Beranda',
    href: '/',
    description: 'Halaman utama SobatBunda.',
  },
  {
    label: 'Belanja',
    href: '/shop',
    description: 'Koleksi Kremesan Bayi & Abon protein hewani.',
    children: [
      {
        label: 'Semua Produk',
        href: '/shop',
        description: '12 varian Kremesan & Abon',
        doodle: 'bowl',
        featured: true,
      },
      {
        label: 'Kremesan Bayi',
        href: '/shop/kremesan',
        description: '10 varian protein hewani renyah',
        doodle: 'fish',
      },
      {
        label: 'Abon',
        href: '/shop/abon',
        description: '2 varian ayam & ikan lele ekstra halus',
        doodle: 'fish',
      },
      {
        label: 'Paket Pilihan',
        href: '/shop/paket',
        description: '6 bundling sesuai kebutuhan gizi',
        doodle: 'star',
      },
      {
        label: 'Best Seller',
        href: '/shop/best-seller',
        description: 'Varian paling favorit Bunda',
        doodle: 'heart',
      },
      {
        label: 'Bandingkan Varian',
        href: '/bandingkan',
        description: 'Tabel perbandingan gizi 12 varian',
        doodle: 'star',
      },
    ],
  },
  {
    label: 'Blog',
    href: '/artikel',
    description: 'Panduan gizi dan ide menu harian Bunda.',
    children: [
      {
        label: 'Semua Artikel Blog',
        href: '/artikel',
        description: 'Semua cerita & panduan MPASI',
        doodle: 'spoon',
        featured: true,
      },
      {
        label: 'Resep MPASI',
        href: '/artikel?kategori=Resep',
        description: 'Ide menu harian praktis',
        doodle: 'bowl',
      },
      {
        label: 'Tips MPASI',
        href: '/artikel?kategori=Tips+Bunda',
        description: 'Solusi hadapi GTM & makan',
        doodle: 'star',
      },
      {
        label: 'Nutrisi Anak',
        href: '/artikel?kategori=Nutrisi+Anak',
        description: 'Info gizi & protein hewani',
        doodle: 'fish',
      },
      {
        label: 'Parenting & Feeding',
        href: '/artikel?kategori=Feeding',
        description: 'Momen makan menyenangkan',
        doodle: 'heart',
      },
    ],
  },
  {
    label: 'Tentang SobatBunda',
    href: '/tentang-kami',
    description: 'Cerita dan standar kualitas dapur kami.',
    children: [
      {
        label: 'Cerita Kami',
        href: '/tentang-kami#cerita-kami',
        description: 'Awal mula perjalanan kami',
        doodle: 'heart',
      },
      {
        label: 'Filosofi Kami',
        href: '/tentang-kami#filosofi',
        description: 'Nilai hangat di meja makan',
        doodle: 'star',
      },
      {
        label: 'Bahan & Proses',
        href: '/tentang-kami#bahan-proses',
        description: 'Bahan segar & proses higienis',
        doodle: 'carrot',
      },
      {
        label: 'Komitmen Kualitas',
        href: '/tentang-kami#komitmen',
        description: 'Standar mutu di setiap kemasan',
        doodle: 'bowl',
      },
    ],
  },
  {
    label: 'Bantuan',
    href: '/faq',
    description: 'Info pemesanan, pengiriman, dan kontak.',
    children: [
      {
        label: 'FAQ',
        href: '/faq',
        description: 'Tanya jawab seputar produk',
        doodle: 'star',
      },
      {
        label: 'Cara Pemesanan',
        href: '/faq#pemesanan',
        description: 'Panduan belanja mudah',
        doodle: 'spoon',
      },
      {
        label: 'Pengiriman',
        href: '/faq#pengiriman',
        description: 'Info jadwal & ekspedisi',
        doodle: 'bowl',
      },
      {
        label: 'Hubungi Kami',
        href: '/kontak',
        description: 'Kontak WhatsApp & media sosial',
        doodle: 'heart',
      },
    ],
  },
];
