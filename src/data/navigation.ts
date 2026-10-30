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
        label: 'Nutrisi Bayi',
        href: '/artikel?kategori=Nutrisi+Bayi',
        description: 'Info gizi, zat besi & protein hewani',
        doodle: 'fish',
      },
      {
        label: 'Resep MPASI',
        href: '/artikel?kategori=Resep+MPASI',
        description: 'Ide menu harian lezat & bergizi',
        doodle: 'bowl',
      },
      {
        label: 'Tips Bunda',
        href: '/artikel?kategori=Tips+Bunda',
        description: 'Solusi hadapi GTM & naik tekstur',
        doodle: 'star',
      },
      {
        label: 'Parenting',
        href: '/artikel?kategori=Parenting',
        description: 'Responsive feeding & kurva tumbuh',
        doodle: 'heart',
      },
      {
        label: 'Produk SobatBunda',
        href: '/artikel?kategori=Produk+SobatBunda',
        description: 'Formulasi usia 6M+ & 8M+ dan dapur',
        doodle: 'carrot',
      },
    ],
  },
  {
    label: 'Tentang SobatBunda',
    href: '/tentang-kami',
    description: 'Cerita, filosofi, dan standar kualitas dapur kami.',
    children: [
      {
        label: 'Filosofi SobatBunda',
        href: '/filosofi',
        description: 'Nilai hangat & cerita di balik meja makan',
        doodle: 'heart',
      },
      {
        label: 'Yang Kami Lakukan Dengan Serius',
        href: '/yang-kami-lakukan',
        description: 'Standar dapur, bahan alami & formulasi usia',
        doodle: 'bowl',
      },
      {
        label: 'Cerita Bunda',
        href: '/filosofi#cerita',
        description: 'Awal mula perjalanan mendampingi Bunda',
        doodle: 'star',
      },
      {
        label: 'Standar Bahan & Dapur',
        href: '/yang-kami-lakukan#standar',
        description: 'Bahan murni 0% pengawet & higienis',
        doodle: 'carrot',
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
