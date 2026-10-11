import { brandImages } from './brandImages';

export interface Testimonial {
  id: string;
  headline: string;
  quote: string;
  name: string;
  location: string;
  childName: string;
  childAge: string;
  avatarVariant: 'bunda-1' | 'bunda-2' | 'bunda-3' | 'bunda-4';
  momentImage: string;
  momentCaption: string;
  favoriteProductName: string;
  favoriteProductSlug: string;
  favoriteProductImage: string;
  stampLabel: string;
  stampColor: string;
  cardTint: string;
  tapeColor: string;
  doodle: 'carrot' | 'strawberry' | 'banana' | 'broccoli';
  rotationClass?: string;
  accentColor: string;
  isPlaceholder: boolean;
}

const arkaBabyImg = brandImages.testimoniBayiArka;
const kianaBabyImg = brandImages.testimoniBayiKiana;
const kenzoBabyImg = brandImages.testimoniBayiKenzo;
const sakaBabyImg = brandImages.testimoniBayiSaka;
const kremesanImg = brandImages.kremesanHatiAyam;
const abonImg = brandImages.abonAyam;

export const testimonialsData: Testimonial[] = [
  {
    id: 'testimonial-01',
    headline: '“Langsung lahap makan hati ayam & ikan kembung!”',
    quote:
      'Tadinya Arka suka tutup mulut kalau dikasih hati ayam. Begitu ditaburin Kremesan Hati Ayam SobatBunda di atas bubur hangatnya, langsung habis semangkuk penuh!',
    name: 'Bunda Nadira',
    location: 'Jakarta Selatan',
    childName: 'Arka',
    childAge: '9 bulan',
    avatarVariant: 'bunda-1',
    momentImage: arkaBabyImg,
    momentCaption: 'Momen sarapan Arka (9M+)',
    favoriteProductName: 'Kremesan Bayi — Hati Ayam (80g)',
    favoriteProductSlug: 'kremesan-hati-ayam',
    favoriteProductImage: kremesanImg,
    stampLabel: 'Piring Bersih!',
    stampColor: '#D9008B',
    cardTint: '#FFFDF8',
    tapeColor: '#FCC4C4',
    doodle: 'carrot',
    rotationClass: '-rotate-1',
    accentColor: '#FCC4C4',
    isPlaceholder: false,
  },
  {
    id: 'testimonial-02',
    headline: '“Stok wajib 125g buat taburan nasi tim tiap pagi!”',
    quote:
      'Pilihan protein hewaninya juara—dari Otak Sapi, Ikan Gabus, sampai Teri Nasi. Renyah tapi begitu kena kuah hangat langsung lumer di mulut si kecil.',
    name: 'Bunda Clarissa',
    location: 'Bandung',
    childName: 'Kiana',
    childAge: '11 bulan',
    avatarVariant: 'bunda-2',
    momentImage: kianaBabyImg,
    momentCaption: 'Bekal makan siang Kiana',
    favoriteProductName: 'Kremesan Bayi — Otak Sapi (125g)',
    favoriteProductSlug: 'kremesan-otak-sapi',
    favoriteProductImage: kremesanImg,
    stampLabel: 'BB Booster',
    stampColor: '#052C65',
    cardTint: '#F6FBFF',
    tapeColor: '#BCE4F4',
    doodle: 'strawberry',
    rotationClass: 'rotate-1',
    accentColor: '#BCE4F4',
    isPlaceholder: false,
  },
  {
    id: 'testimonial-03',
    headline: '“Serat abonnya sehalus kapas, nggak bikin seret!”',
    quote:
      'Abon Ikan Lele & Ayam Kampungnya beneran lembut banget buat bayi. Penyelamat banget buat Bunda bekerja supaya asupan protein hewani harian tetap aman.',
    name: 'Bunda Putri Ayu',
    location: 'Surabaya',
    childName: 'Kenzo',
    childAge: '14 bulan',
    avatarVariant: 'bunda-3',
    momentImage: kenzoBabyImg,
    momentCaption: 'Taburan Abon Ikan Lele favorit Kenzo',
    favoriteProductName: 'Abon Bayi — Ikan Lele (100g)',
    favoriteProductSlug: 'abon-ikan-lele',
    favoriteProductImage: abonImg,
    stampLabel: 'Praktis Bunda',
    stampColor: '#55A64B',
    cardTint: '#FFFDF4',
    tapeColor: '#FFD84D',
    doodle: 'banana',
    rotationClass: '-rotate-1',
    accentColor: '#FFD84D',
    isPlaceholder: false,
  },
  {
    id: 'testimonial-04',
    headline: '“Wangi kaldu alami, si kecil sampai nunjuk toplesnya!”',
    quote:
      'Varian Ikan Kembung, Tenggiri, dan Bebeknya harum rempah daun jeruk, sama sekali nggak amis. Sekarang jam makan jadi momen paling ditunggu Saka.',
    name: 'Bunda Tari',
    location: 'Yogyakarta',
    childName: 'Saka',
    childAge: '10 bulan',
    avatarVariant: 'bunda-4',
    momentImage: sakaBabyImg,
    momentCaption: 'Stok dapur Bunda Tari',
    favoriteProductName: 'Kremesan Bayi — Ikan Kembung (80g)',
    favoriteProductSlug: 'kremesan-ikan-kembung',
    favoriteProductImage: kremesanImg,
    stampLabel: 'Bebas Amis',
    stampColor: '#FF8A00',
    cardTint: '#FFF7F8',
    tapeColor: '#E9D5FF',
    doodle: 'broccoli',
    rotationClass: 'rotate-1',
    accentColor: '#E2F7E1',
    isPlaceholder: false,
  },
];
