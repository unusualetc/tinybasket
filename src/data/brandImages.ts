import kremesanIkanImg from '../assets/images/kremesan_ikan_mpasi_1791440066800.jpg';
import kremesanHatiAyamImg from '../assets/images/kremesan_hati_ayam_mpasi_1791440079263.jpg';
import kremesanSapiImg from '../assets/images/kremesan_sapi_mpasi_1791440091569.jpg';
import kremesanTeriNasiImg from '../assets/images/kremesan_teri_nasi_mpasi_1791444679498.jpg';
import kremesanAyamKampungImg from '../assets/images/kremesan_ayam_kampung_mpasi_1791444689075.jpg';
import abonAyamImg from '../assets/images/abon_ayam_mpasi_1791440101842.jpg';
import abonSapiImg from '../assets/images/abon_sapi_mpasi_1791440112592.jpg';
import kremesanPackImg from '../assets/images/kremesan_bayi_bowl_pack_1791444644821.jpg';
import abonPackImg from '../assets/images/abon_bayi_fluffy_bowl_1791444658877.jpg';
import bundlePackImg from '../assets/images/paket_bundling_kremesan_abon_1791444669408.jpg';
import heroBabyImg from '../assets/images/sobatbunda_hero_baby_1791386487635.jpg';

export const brandImages = {
  kremesanIkan: kremesanIkanImg,
  kremesanHatiAyam: kremesanHatiAyamImg,
  kremesanSapi: kremesanSapiImg,
  kremesanTeriNasi: kremesanTeriNasiImg,
  kremesanAyamKampung: kremesanAyamKampungImg,
  abonAyam: abonAyamImg,
  abonSapi: abonSapiImg,
  kremesanPack: kremesanPackImg,
  abonPack: abonPackImg,
  bundlePack: bundlePackImg,
  heroBaby: heroBabyImg,
  ugcCollage: kremesanPackImg,
  editorialKitchen: bundlePackImg,
} as const;

const assetPathLookup: Record<string, string> = {
  '/src/assets/images/kremesan_ikan_mpasi_1791440066800.jpg': kremesanIkanImg,
  '/src/assets/images/kremesan_hati_ayam_mpasi_1791440079263.jpg': kremesanHatiAyamImg,
  '/src/assets/images/kremesan_sapi_mpasi_1791440091569.jpg': kremesanSapiImg,
  '/src/assets/images/kremesan_teri_nasi_mpasi_1791444679498.jpg': kremesanTeriNasiImg,
  '/src/assets/images/kremesan_ayam_kampung_mpasi_1791444689075.jpg': kremesanAyamKampungImg,
  '/src/assets/images/abon_ayam_mpasi_1791440101842.jpg': abonAyamImg,
  '/src/assets/images/abon_sapi_mpasi_1791440112592.jpg': abonSapiImg,
  '/src/assets/images/kremesan_bayi_bowl_pack_1791444644821.jpg': kremesanPackImg,
  '/src/assets/images/abon_bayi_fluffy_bowl_1791444658877.jpg': abonPackImg,
  '/src/assets/images/paket_bundling_kremesan_abon_1791444669408.jpg': bundlePackImg,
  '/src/assets/images/sobatbunda_hero_baby_1791386487635.jpg': heroBabyImg,
  '/src/assets/images/sobatbunda_kremesan_pack_1791386510512.jpg': kremesanPackImg,
  '/src/assets/images/sobatbunda_abon_pack_1791386527953.jpg': abonPackImg,
  '/src/assets/images/sobatbunda_ugc_collage_1791386542315.jpg': kremesanPackImg,
  '/src/assets/images/sobatbunda_editorial_kitchen_1791386555288.jpg': bundlePackImg,
};

export function resolveAssetImage(src?: string): string {
  if (!src) return bundlePackImg;
  return assetPathLookup[src] || src;
}
