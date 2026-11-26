import React, { useState, useEffect } from 'react';
import { ChevronDown, Send, CheckCircle2, ShieldCheck, Heart, Sparkles, ChefHat } from 'lucide-react';
import { siteConfig } from '../../data/siteConfig';
import { sectionImages } from '../../data/sectionImages';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { Doodle } from '../ui/Doodle';

interface StaticPageProps {
  page:
    | 'tentang-kami'
    | 'filosofi'
    | 'yang-kami-lakukan'
    | 'faq'
    | 'kontak'
    | 'kebijakan-privasi'
    | 'syarat-ketentuan';
  queryProduct?: string;
  currentRoute?: string;
  onNavigate: (href: string) => void;
}

export const StaticPagesView: React.FC<StaticPageProps> = ({
  page,
  queryProduct = '',
  currentRoute = '',
  onNavigate,
}) => {
  const [selectedFaqCat, setSelectedFaqCat] = useState<string>('Semua');
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-1');
  const [contactName, setContactName] = useState('');
  const [contactMessage, setContactMessage] = useState(
    queryProduct
      ? `Halo SobatBunda, saya ingin menanyakan ketersediaan dan cara pemesanan untuk: ${queryProduct}`
      : ''
  );
  const [contactSubmitted, setContactSubmitted] = useState(false);

  // Tab state for 'tentang-kami': 'filosofi' or 'proses'
  const getInitialTab = (): 'filosofi' | 'proses' => {
    if (page === 'filosofi') return 'filosofi';
    if (page === 'yang-kami-lakukan') return 'proses';
    if (typeof window !== 'undefined') {
      const href = currentRoute || window.location.href;
      if (
        href.includes('/yang-kami-lakukan') ||
        href.includes('/standar-kualitas') ||
        href.includes('tab=proses') ||
        href.includes('#komitmen') ||
        href.includes('#bahan-proses') ||
        href.includes('#standar')
      ) {
        return 'proses';
      }
    }
    return 'filosofi';
  };

  const [activeAboutTab, setActiveAboutTab] = useState<'filosofi' | 'proses'>(getInitialTab);

  useEffect(() => {
    setActiveAboutTab(getInitialTab());
  }, [page, currentRoute]);

  const handleTabSwitch = (tab: 'filosofi' | 'proses') => {
    setActiveAboutTab(tab);
    if (tab === 'filosofi') {
      onNavigate('/filosofi');
    } else {
      onNavigate('/yang-kami-lakukan');
    }
  };

  if (page === 'tentang-kami' || page === 'filosofi' || page === 'yang-kami-lakukan') {
    return (
      <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8]">
        <div className="max-w-[1140px] mx-auto space-y-8 sm:space-y-10 pb-12">
          <Breadcrumbs
            items={[
              { name: 'Beranda', href: '/' },
              { name: 'Tentang SobatBunda', href: '/tentang-kami' },
              {
                name:
                  activeAboutTab === 'filosofi'
                    ? 'Filosofi SobatBunda'
                    : 'Yang Kami Lakukan Dengan Serius',
                href: activeAboutTab === 'filosofi' ? '/tentang-kami?tab=filosofi' : '/tentang-kami?tab=proses',
              },
            ]}
            onNavigate={onNavigate}
          />

          {/* Interactive Distinct Tab Switcher */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-2.5 bg-[#FFF0D4] rounded-3xl border border-[#FFD84D]/50 shadow-2xs">
            <div className="flex items-center gap-2 pl-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#6B1F2B]/70">
                Pilih Halaman:
              </span>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => handleTabSwitch('filosofi')}
                className={`flex-1 sm:flex-initial flex items-center justify-center gap-2.5 px-5 py-3 rounded-2xl font-display text-sm sm:text-base font-bold transition-all cursor-pointer ${
                  activeAboutTab === 'filosofi'
                    ? 'bg-[#FF8A00] text-white shadow-sm scale-102 ring-2 ring-white/50'
                    : 'text-[#4A2525]/80 hover:text-[#4A2525] hover:bg-white/60'
                }`}
              >
                <Heart className={`w-4 h-4 ${activeAboutTab === 'filosofi' ? 'fill-white' : ''}`} />
                <span>filosofi SobatBunda</span>
              </button>
              <button
                type="button"
                onClick={() => handleTabSwitch('proses')}
                className={`flex-1 sm:flex-initial flex items-center justify-center gap-2.5 px-5 py-3 rounded-2xl font-display text-sm sm:text-base font-bold transition-all cursor-pointer ${
                  activeAboutTab === 'proses'
                    ? 'bg-[#D9008B] text-white shadow-sm scale-102 ring-2 ring-white/50'
                    : 'text-[#4A2525]/80 hover:text-[#4A2525] hover:bg-white/60'
                }`}
              >
                <ChefHat className="w-4 h-4" />
                <span>yang kami lakukan dengan serius</span>
              </button>
            </div>
          </div>

          {/* TAB 1: FILOSOFI SOBATBUNDA */}
          {activeAboutTab === 'filosofi' && (
            <div className="space-y-8 animate-fadeIn">
              {/* Hero Filosofi */}
              <section id="filosofi" className="bg-[#FCC4C4]/50 organic-panel p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-3.5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 text-xs font-bold text-[#6B1F2B]">
                    <Sparkles className="w-3.5 h-3.5 text-[#FF8A00]" />
                    <span>nilai hangat &amp; cerita di balik meja makan</span>
                  </div>
                  <h1 className="heading-section text-[#6B1F2B]">
                    filosofi SobatBunda: Setiap Suapan Si Kecil Adalah Bahasa Kasih Sayang.
                  </h1>
                  <p className="text-sm sm:text-base text-[#4A2525]/85 leading-relaxed">
                    Bagi kami di SobatBunda, waktu makan si kecil bukan tentang siapa yang paling sempurna. Ini tentang kebersamaan hangat antara Bunda dan buah hati tercinta. Kami hadir untuk memeluk setiap dinamika makan si kecil tanpa kata menghakimi—menyediakan lauk taburan kaya gizi saat Bunda butuh kepraktisan yang menenangkan hati.
                  </p>
                </div>
                <div className="lg:col-span-5">
                  <img
                    src={siteConfig.ugcMainImage}
                    alt="Kebersamaan hangat Bunda dan si kecil bersama SobatBunda"
                    referrerPolicy="no-referrer"
                    className="w-full h-56 sm:h-64 object-cover rounded-3xl shadow-sm"
                  />
                </div>
              </section>

              {/* Cerita Kami: Ringkas & Hangat */}
              <section id="cerita" className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-[#FFFDF8] organic-card p-6 sm:p-7 space-y-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#FFF7E8] flex items-center justify-center">
                    <Doodle name="heart" size={28} />
                  </div>
                  <h2 className="font-display text-xl text-[#6B1F2B]">
                    Awal Mula Perjalanan Kami
                  </h2>
                  <p className="text-xs sm:text-sm text-[#4A2525]/85 leading-relaxed">
                    SobatBunda berawal dari obrolan jujur para ibu yang sering kelelahan di dapur rumah: cemas saat anak memasuki fase GTM (Gerakan Tutup Mulut), bingung memvariasikan menu protein hewani setiap hari, dan merasa bersalah ketika tenaga tak lagi cukup untuk memasak menu rumit dari nol. Kami menyadari Bunda tidak butuh tuntutan, tapi butuh teman yang mengerti.
                  </p>
                </div>

                <div className="bg-[#E3F5FC] organic-card p-6 sm:p-7 space-y-3">
                  <div className="w-10 h-10 rounded-2xl bg-white/80 flex items-center justify-center">
                    <Doodle name="star" size={28} />
                  </div>
                  <h2 className="font-display text-xl text-[#052C65]">
                    Mengapa Kami Bernama &lsquo;SobatBunda&rsquo;
                  </h2>
                  <p className="text-xs sm:text-sm text-[#4A2525]/85 leading-relaxed">
                    Karena kami memposisikan diri sebagai Teman—sahabat yang selalu siap sedia mendengarkan, hadir di samping meja makan Bunda, dan menyediakan opsi taburan bernutrisi tinggi tanpa ribet. Kami ingin menjadi pelipur lara di dapur Bunda setiap kali waktu makan tiba.
                  </p>
                </div>
              </section>

              {/* Prinsip Meja Makan Kami: 3 Nilai Pokok */}
              <section className="bg-[#FFFDF8] organic-panel p-6 sm:p-8 space-y-6">
                <div className="max-w-xl">
                  <p className="text-xs font-bold text-[#FF8A00] uppercase tracking-wider mb-1">
                    Prinsip Meja Makan Kami
                  </p>
                  <h2 className="heading-section text-[#6B1F2B]">
                    3 nilai yang selalu kami jaga untuk Bunda
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="p-5 rounded-3xl bg-[#FFF7E8] space-y-2.5 border border-[#FFD84D]/30">
                    <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shadow-2xs">
                      <Heart className="w-4 h-4 text-[#FF8A00] fill-[#FF8A00]" />
                    </div>
                    <h3 className="font-display text-base font-bold text-[#6B1F2B]">
                      1. Menemani Tanpa Menghakimi
                    </h3>
                    <p className="text-xs text-[#4A2525]/80 leading-relaxed">
                      Baik Bunda yang memasak 100% menu segar di dapur maupun Bunda yang menambahkan lauk tabur praktis SobatBunda—semua adalah Bunda luar biasa yang mencintai anaknya sepenuh hati. Tidak ada rasa bersalah di meja makan.
                    </p>
                  </div>

                  <div className="p-5 rounded-3xl bg-[#E2F7E1] space-y-2.5 border border-[#55A64B]/20">
                    <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shadow-2xs">
                      <Doodle name="spoon" size={20} />
                    </div>
                    <h3 className="font-display text-base font-bold text-[#14532D]">
                      2. Menghargai Tahap Usia Si Kecil
                    </h3>
                    <p className="text-xs text-[#4A2525]/80 leading-relaxed">
                      Kami membedakan tekstur secara sadar: <strong>Abon Bayi</strong> bertekstur selembut kapas yang aman mulai usia 6 bulan+, dan <strong>Kremesan Bayi</strong> bertekstur renyah lembut yang mudah lumer mulai usia 8 bulan+ untuk stimulasi oromotor.
                    </p>
                  </div>

                  <div className="p-5 rounded-3xl bg-[#F3E8FF] space-y-2.5 border border-[#8E00C8]/20">
                    <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shadow-2xs">
                      <ShieldCheck className="w-4 h-4 text-[#8E00C8]" />
                    </div>
                    <h3 className="font-display text-base font-bold text-[#581C87]">
                      3. Kejujuran Dapur Rumah
                    </h3>
                    <p className="text-xs text-[#4A2525]/80 leading-relaxed">
                      Apa yang kami kemas adalah apa yang berani kami suapkan kepada anak-anak kami sendiri di rumah. Dibuat murni dari protein hewani asli, rempah alami Nusantara, tanpa MSG sintetis, dan tanpa bahan pengawet.
                    </p>
                  </div>
                </div>

                {/* Switch CTA to Standard Dapur */}
                <div className="p-5 rounded-2xl bg-[#FFF6CC] flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-0.5 text-center sm:text-left">
                    <h3 className="font-display text-sm font-bold text-[#6B1F2B]">
                      Ingin tahu standar dapur dan higienitas kami?
                    </h3>
                    <p className="text-xs text-[#4A2525]/80">
                      Lihat proses seleksi bahan 100% segar &amp; 0% pengawet di dapur SobatBunda.
                    </p>
                  </div>
                  <a
                    href="/yang-kami-lakukan"
                    onClick={(e) => {
                      e.preventDefault();
                      handleTabSwitch('proses');
                    }}
                    className="btn-playful px-4 py-2 bg-[#D9008B] text-white font-display text-xs font-bold shrink-0 cursor-pointer hover:bg-[#8E00C8] transition-colors inline-block"
                  >
                    Lihat Standar Dapur Kami &rarr;
                  </a>
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: YANG KAMI LAKUKAN DENGAN SERIUS */}
          {activeAboutTab === 'proses' && (
            <div className="space-y-10 animate-fadeIn">
              {/* Hero Standar Dapur */}
              <section id="komitmen" className="bg-[#BCE4F4]/40 organic-panel p-6 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 text-xs font-bold text-[#052C65]">
                    <ChefHat className="w-3.5 h-3.5 text-[#D9008B]" />
                    <span>standar dapur &amp; komitmen mutu tanpa kompromi</span>
                  </div>
                  <h1 className="heading-section text-[#6B1F2B]">
                    yang kami lakukan dengan serius: Dari Bahan Segar Hingga Meja Makan Si Kecil.
                  </h1>
                  <p className="text-sm sm:text-base text-[#4A2525]/85 leading-relaxed">
                    Menyiapkan makanan pendamping ASI untuk bayi adalah tanggung jawab besar. Inilah dapur kami yang bekerja dengan protokol higienitas ketat, seleksi protein hewani murni, dan riset formulasi tekstur yang presisi sesuai usia tumbuh kembang si kecil.
                  </p>
                </div>
                <div className="lg:col-span-5">
                  <img
                    src={sectionImages.editorialKitchen}
                    alt="Suasana dapur editorial SobatBunda yang higienis dan terstandar"
                    referrerPolicy="no-referrer"
                    className="w-full h-64 sm:h-72 object-cover rounded-3xl shadow-sm"
                  />
                </div>
              </section>

              {/* 4 Standar Dapur Utama */}
              <section id="standar" className="bg-[#FFFDF8] organic-panel p-6 sm:p-10 space-y-8">
                <div className="max-w-2xl">
                  <p className="text-xs font-bold text-[#D9008B] uppercase tracking-wider mb-1">
                    4 Standar Mutu Dapur Kami
                  </p>
                  <h2 className="heading-section text-[#6B1F2B]">
                    komitmen kualitas yang kami jalankan setiap hari
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* Standar 1 */}
                  <div className="p-5 rounded-3xl bg-[#FFF7E8] space-y-3 border border-[#FFD84D]/30">
                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-2xs">
                      <Doodle name="fish" size={32} />
                    </div>
                    <h3 className="font-display text-base font-bold text-[#6B1F2B]">
                      1. 100% Protein Asli Segar
                    </h3>
                    <p className="text-xs text-[#4A2525]/80 leading-relaxed">
                      Dada ayam kampung asli, daging sapi murni tanpa lemak berlebih, hati ayam segar higienis, serta ikan segar lokal (kembung, gabus, tenggiri, lele, teri nasi) tanpa campuran filler tepung berlebih.
                    </p>
                  </div>

                  {/* Standar 2 */}
                  <div className="p-5 rounded-3xl bg-[#E2F7E1] space-y-3 border border-[#55A64B]/20">
                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-2xs">
                      <Doodle name="carrot" size={32} />
                    </div>
                    <h3 className="font-display text-base font-bold text-[#14532D]">
                      2. 0% Pengawet &amp; MSG Sintetis
                    </h3>
                    <p className="text-xs text-[#4A2525]/80 leading-relaxed">
                      Rasa gurih alami tercipta murni dari perebusan kaldu asli hewani dipadukan bawang putih, serai, jahe, kunyit, daun salam, serta minyak kelapa (coconut oil). Bebas MSG dan bebas bahan kimia pengawet.
                    </p>
                  </div>

                  {/* Standar 3 */}
                  <div className="p-5 rounded-3xl bg-[#F3E8FF] space-y-3 border border-[#8E00C8]/20">
                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-2xs">
                      <Doodle name="bowl" size={32} />
                    </div>
                    <h3 className="font-display text-base font-bold text-[#581C87]">
                      3. Formulasi Usia 6M+ &amp; 8M+
                    </h3>
                    <p className="text-xs text-[#4A2525]/80 leading-relaxed">
                      <strong>Abon (Mulai 6 Bulan+)</strong>: serat ekstra halus selembut kapas, mudah lumer di lidah bayi awal MPASI.<br />
                      <strong>Kremesan (Mulai 8 Bulan+)</strong>: renyah lembut, tidak menusuk gusi, dan lumer saat kena makanan hangat.
                    </p>
                  </div>

                  {/* Standar 4 */}
                  <div className="p-5 rounded-3xl bg-[#E3F5FC] space-y-3 border border-[#052C65]/20">
                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-2xs">
                      <ShieldCheck className="w-6 h-6 text-[#052C65]" />
                    </div>
                    <h3 className="font-display text-base font-bold text-[#052C65]">
                      4. Higienitas &amp; Food-Grade
                    </h3>
                    <p className="text-xs text-[#4A2525]/80 leading-relaxed">
                      Peralatan stainless steel higienis, penirisan minyak kelapa maksimal sehingga tidak berminyak di mangkuk si kecil, dan kemasan kedap udara ziplock ganda untuk menjaga kesegaran hingga 30 hari.
                    </p>
                  </div>
                </div>

                {/* 4 Langkah Dapur Terkontrol */}
                <div className="pt-6 border-t border-[#FFD84D]/30 space-y-6">
                  <div className="max-w-xl">
                    <h3 className="font-display text-xl text-[#6B1F2B]">
                      Alur Dapur SobatBunda dari Pagi Hari
                    </h3>
                    <p className="text-xs sm:text-sm text-[#4A2525]/80 mt-1">
                      Bagaimana setiap toples disiapkan dengan penuh tanggung jawab:
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 rounded-2xl bg-[#FFF6CC] space-y-1.5">
                      <span className="text-xs font-bold text-[#D9008B]">Langkah 01</span>
                      <h4 className="font-display text-sm font-bold text-[#4A2525]">Seleksi Bahan Segar</h4>
                      <p className="text-xs text-[#4A2525]/75">Pengecekan kualitas daging &amp; ikan segar lokal dari mitra terpercaya.</p>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#FFF6CC] space-y-1.5">
                      <span className="text-xs font-bold text-[#D9008B]">Langkah 02</span>
                      <h4 className="font-display text-sm font-bold text-[#4A2525]">Perebusan Kaldu</h4>
                      <p className="text-xs text-[#4A2525]/75">Mengekstrak rasa gurih alami dan sari protein bersama rempah aromatik.</p>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#FFF6CC] space-y-1.5">
                      <span className="text-xs font-bold text-[#D9008B]">Langkah 03</span>
                      <h4 className="font-display text-sm font-bold text-[#4A2525]">Pengaturan Tekstur</h4>
                      <p className="text-xs text-[#4A2525]/75">Penggilingan halus abon (6M+) dan penirisan renyah lembut kremesan (8M+).</p>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#FFF6CC] space-y-1.5">
                      <span className="text-xs font-bold text-[#D9008B]">Langkah 04</span>
                      <h4 className="font-display text-sm font-bold text-[#4A2525]">Pengemasan Kedap Udara</h4>
                      <p className="text-xs text-[#4A2525]/75">Segel ziplock kedap udara &amp; inspeksi keamanan sebelum dikirim ke Bunda.</p>
                    </div>
                  </div>
                </div>

                {/* Switch CTA to Filosofi */}
                <div className="p-6 rounded-3xl bg-[#FFE8D6] flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 text-center sm:text-left">
                    <h3 className="font-display text-base font-bold text-[#6B1F2B]">
                      Ingin tahu cerita dan nilai hangat di balik SobatBunda?
                    </h3>
                    <p className="text-xs sm:text-sm text-[#4A2525]/80">
                      Baca perjalanan kami dalam mendampingi para Bunda di seluruh Indonesia.
                    </p>
                  </div>
                  <a
                    href="/filosofi"
                    onClick={(e) => {
                      e.preventDefault();
                      handleTabSwitch('filosofi');
                    }}
                    className="btn-playful px-5 py-2.5 bg-[#FF8A00] text-white font-display text-xs sm:text-sm font-bold shrink-0 cursor-pointer inline-block"
                  >
                    Baca Filosofi SobatBunda &rarr;
                  </a>
                </div>
              </section>
            </div>
          )}

          {/* Common Footer CTA for Tentang SobatBunda */}
          <section className="bg-[#052C65] text-white organic-panel p-8 sm:p-10 text-center space-y-4">
            <h2 className="heading-section text-white">
              Kenali 12 Varian Produk SobatBunda
            </h2>
            <p className="text-sm sm:text-base text-white/85 max-w-xl mx-auto">
              Temukan varian Abon Bayi (Mulai 6 Bulan+) dan Kremesan Bayi (Mulai 8 Bulan+) yang paling pas untuk menemani meja makan si kecil hari ini.
            </p>
            <a
              href="/shop"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/shop');
              }}
              className="btn-playful px-7 py-3 bg-[#FFB81C] text-[#4A2525] font-display text-base font-bold cursor-pointer hover:bg-[#FF8A00] hover:text-white transition-colors inline-block"
            >
              Lihat Semua Produk
            </a>
          </section>
        </div>
      </div>
    );
  }

  if (page === 'faq') {
    const faqCategories = [
      'Semua',
      'Produk',
      'Penyimpanan',
      'Cara Penyajian',
      'Pengiriman',
      'Pemesanan',
      'MPASI',
    ];

    const faqItems = [
      {
        id: 'faq-1',
        category: 'Produk',
        q: 'Apa saja pilihan produk dan ukuran kemasan SobatBunda?',
        a: 'Tersedia 10 varian Kremesan Bayi (kemasan 80g & 125g) serta 2 varian Abon Bayi Ayam Kampung & Ikan Lele (kemasan 50g & 100g) dari protein hewani asli.',
      },
      {
        id: 'faq-2',
        category: 'Cara Penyajian',
        q: 'Bagaimana cara menyajikan Kremesan dan Abon SobatBunda?',
        a: 'Cukup taburkan 1–2 sendok makan (±10g) langsung di atas bubur, nasi tim hangat, atau lauk makan si kecil. Praktis tanpa perlu dimasak ulang.',
      },
      {
        id: 'faq-3',
        category: 'Penyimpanan',
        q: 'Bagaimana cara menyimpan produk setelah dibuka?',
        a: 'Gunakan sendok bersih dan kering, tutup rapat kembali kemasan, lalu simpan di tempat sejuk dan kering. Sebaiknya habiskan dalam 30 hari setelah segel dibuka.',
      },
      {
        id: 'faq-4',
        category: 'Pemesanan',
        q: 'Bagaimana cara memilih ukuran kemasan saat memesan?',
        a: 'Pilih ukuran kemasan yang diinginkan pada kartu atau halaman produk sebelum menekan tombol "Tambah ke Tas" atau memesan via WhatsApp.',
      },
      {
        id: 'faq-5',
        category: 'Pengiriman',
        q: 'Dari mana pesanan dikirim dan bagaimana pengemasannya?',
        a: 'Pesanan dikirim Senin–Sabtu dari dapur kami di Surakarta, Jawa Tengah ke seluruh Indonesia, lengkap dengan bubble wrap tebal dan kardus pelindung.',
      },
      {
        id: 'faq-6',
        category: 'MPASI',
        q: 'Untuk usia berapa produk SobatBunda bisa dikonsumsi?',
        a: 'Abon Bayi SobatBunda dengan tekstur serat ekstra halus (fluffy) selembut kapas cocok dikonsumsi si kecil mulai usia 6 bulan ke atas (6M+). Sedangkan Kremesan Bayi dengan tekstur renyah lembut yang mudah lumer dianjurkan untuk si kecil mulai usia 8 bulan ke atas (8M+). Seluruh varian kaya protein hewani murni serta dibuat tanpa MSG sintetis dan tanpa bahan pengawet.',
      },
    ];

    const visibleFaqs =
      selectedFaqCat === 'Semua'
        ? faqItems
        : faqItems.filter((f) => f.category === selectedFaqCat);

    return (
      <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] min-h-screen">
        <div className="max-w-[960px] mx-auto pb-12">
          <Breadcrumbs
            items={[
              { name: 'Beranda', href: '/' },
              { name: 'Tanya Jawab (FAQ)', href: '/faq' },
            ]}
            onNavigate={onNavigate}
          />

          <div className="bg-[#FFF6CC] organic-panel p-6 sm:p-10 my-4">
            <h1 className="heading-section text-[#6B1F2B]">
              pertanyaan yang sering ditanyakan Bunda
            </h1>
            <p className="text-sm sm:text-base text-[#4A2525]/80 mt-2">
              Temukan informasi seputar produk, penyimpanan, cara penyajian, dan pemesanan SobatBunda.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 my-6">
            {faqCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedFaqCat(cat)}
                className={`btn-playful px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer ${
                  selectedFaqCat === cat
                    ? 'bg-[#6B1F2B] text-white'
                    : 'bg-[#FFFDF8] text-[#4A2525] hover:bg-[#FCC4C4]/50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {visibleFaqs.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div
                  key={item.id}
                  className="bg-[#FFFDF8] organic-card border border-[#4A2525]/10 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    aria-expanded={isOpen}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div>
                      <span className="text-xs font-bold text-[#D9008B] block mb-0.5">
                        {item.category}
                      </span>
                      <span className="font-display text-base sm:text-lg font-bold text-[#6B1F2B]">
                        {item.q}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-[#D9008B]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm sm:text-base text-[#4A2525]/85 leading-relaxed border-t border-[#4A2525]/8 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (page === 'kontak') {
    const handleContactSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      setContactSubmitted(true);
    };

    return (
      <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] min-h-screen">
        <div className="max-w-[1100px] mx-auto pb-12">
          <Breadcrumbs
            items={[
              { name: 'Beranda', href: '/' },
              { name: 'Hubungi Kami', href: '/kontak' },
            ]}
            onNavigate={onNavigate}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-4">
            {/* Left Contact Channels */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-[#BCE4F4]/60 organic-panel p-6 sm:p-8 space-y-4">
                <Doodle name="heart" size={40} />
                <h1 className="heading-section text-[#6B1F2B]">
                  sapa tim SobatBunda
                </h1>
                <p className="text-sm sm:text-base text-[#4A2525]/85 leading-relaxed">
                  Ada pertanyaan tentang varian Kremesan Bayi, Abon, atau ingin berkonsultasi mengenai pemesanan? Kami siap menemani Bunda.
                </p>

                <div className="space-y-3 pt-2 text-sm">
                  <a
                    href={siteConfig.socialLinks.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-4 rounded-2xl bg-[#FFFDF8] hover:bg-[#E2F7E1] transition-colors group cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#D9008B]">WhatsApp Bunda Care</span>
                      <span className="text-[11px] font-bold text-[#2E7D32] bg-[#E2F7E1] px-2 py-0.5 rounded-full group-hover:bg-[#2E7D32] group-hover:text-white transition-colors">
                        Chat Sekarang ↗
                      </span>
                    </div>
                    <div className="font-display text-base text-[#6B1F2B] mt-1 font-bold">
                      {siteConfig.contact.whatsapp}
                    </div>
                  </a>

                  <a
                    href={siteConfig.socialLinks.tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-4 rounded-2xl bg-[#FFFDF8] hover:bg-[#E3F5FC] transition-colors group cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#D9008B]">TikTok SobatBunda</span>
                      <span className="text-[11px] font-bold text-[#052C65] bg-[#E3F5FC] px-2 py-0.5 rounded-full group-hover:bg-[#052C65] group-hover:text-white transition-colors">
                        Kunjungi ↗
                      </span>
                    </div>
                    <div className="font-display text-base text-[#6B1F2B] mt-1 font-bold">
                      {siteConfig.contact.tiktok}
                    </div>
                  </a>

                  <div className="p-4 rounded-2xl bg-[#FFFDF8]">
                    <div className="text-xs font-bold text-[#D9008B]">Email Resmi</div>
                    <div className="font-display text-base text-[#6B1F2B] mt-0.5">
                      {siteConfig.contact.email}
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#FFFDF8]">
                    <div className="text-xs font-bold text-[#D9008B]">Jam Operasional</div>
                    <div className="text-xs sm:text-sm text-[#4A2525] mt-0.5">
                      {siteConfig.contact.operationalHours}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Interactive Message Form */}
            <div className="lg:col-span-7 bg-[#FFFDF8] organic-panel p-6 sm:p-10 shadow-2xs">
              <h2 className="font-display text-2xl text-[#6B1F2B] mb-2">
                Kirim Pesan untuk SobatBunda
              </h2>
              <p className="text-xs sm:text-sm text-[#4A2525]/75 mb-6">
                Seluruh informasi kontak di samping dapat dikonfigurasi melalui <code>src/data/siteConfig.ts</code>.
              </p>

              {contactSubmitted ? (
                <div className="p-6 rounded-3xl bg-[#E2F7E1] text-[#4A2525] space-y-3">
                  <CheckCircle2 className="w-8 h-8 text-[#55A64B]" />
                  <h3 className="font-display text-xl text-[#6B1F2B]">
                    Terima kasih, Bunda {contactName || 'SobatBunda'}!
                  </h3>
                  <p className="text-sm leading-relaxed">
                    Pesan Bunda telah dicatat. Bila nomor WhatsApp resmi telah diisi pada <code>PUBLIC_WHATSAPP_NUMBER</code> atau <code>siteConfig.ts</code>, formulir ini dapat langsung meneruskan pesan ke WhatsApp Bunda Care.
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactSubmitted(false)}
                    className="btn-playful px-5 py-2 bg-[#FFD84D] text-[#4A2525] text-xs font-bold cursor-pointer"
                  >
                    Tulis Pesan Lain
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="bunda-name"
                      className="block text-xs font-bold text-[#6B1F2B] mb-1.5"
                    >
                      Nama Bunda
                    </label>
                    <input
                      id="bunda-name"
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Contoh: Bunda Nadia"
                      className="w-full px-4 py-3 rounded-2xl bg-[#FFF7E8] border border-[#4A2525]/15 text-sm text-[#4A2525]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bunda-msg"
                      className="block text-xs font-bold text-[#6B1F2B] mb-1.5"
                    >
                      Pesan / Produk yang Ingin Ditanyakan
                    </label>
                    <textarea
                      id="bunda-msg"
                      rows={4}
                      required
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Tulis pertanyaan Bunda mengenai varian Kremesan Bayi, Abon, atau pemesanan..."
                      className="w-full px-4 py-3 rounded-2xl bg-[#FFF7E8] border border-[#4A2525]/15 text-sm text-[#4A2525]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn-playful px-7 py-3.5 bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] font-display text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Kirim Pesan</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Legal Pages: Kebijakan Privasi & Syarat Ketentuan
  const isPrivacy = page === 'kebijakan-privasi';
  return (
    <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] min-h-screen">
      <div className="max-w-[880px] mx-auto pb-12">
        <Breadcrumbs
          items={[
            { name: 'Beranda', href: '/' },
            {
              name: isPrivacy ? 'Kebijakan Privasi' : 'Syarat & Ketentuan',
              href: isPrivacy ? '/kebijakan-privasi' : '/syarat-ketentuan',
            },
          ]}
          onNavigate={onNavigate}
        />

        <article className="bg-[#FFFDF8] organic-panel p-6 sm:p-10 shadow-2xs space-y-5 mt-4">
          <h1 className="heading-section text-[#6B1F2B]">
            {isPrivacy ? 'Kebijakan Privasi SobatBunda' : 'Syarat & Ketentuan SobatBunda'}
          </h1>
          <p className="text-xs text-[#4A2525]/70">
            Dokumen Placeholder Resmi • Dapat disesuaikan dengan kebijakan hukum perusahaan SobatBunda.
          </p>

          {isPrivacy ? (
            <div className="space-y-4 text-sm sm:text-base text-[#4A2525]/85 leading-relaxed">
              <h2 className="font-display text-xl text-[#6B1F2B]">
                1. Informasi yang Kami Kumpulkan
              </h2>
              <p>
                SobatBunda menghormati privasi setiap Bunda yang mengunjungi situs ini. Informasi yang Bunda berikan secara sukarela saat menghubungi kami (seperti nama, nomor kontak, dan alamat pengiriman) hanya digunakan untuk memproses pesanan dan layanan pelanggan.
              </p>
              <h2 className="font-display text-xl text-[#6B1F2B]">
                2. Penggunaan &amp; Keamanan Data
              </h2>
              <p>
                Kami tidak memperjualbelikan data pribadi pelanggan kepada pihak ketiga. Kredensial sistem internal seperti integrasi CMS disimpan secara aman di sisi server.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-sm sm:text-base text-[#4A2525]/85 leading-relaxed">
              <h2 className="font-display text-xl text-[#6B1F2B]">
                1. Ketentuan Umum Penggunaan Situs
              </h2>
              <p>
                Seluruh konten informasi produk dan artikel panduan MPASI di situs SobatBunda disediakan sebagai informasi umum dan pendamping perjalanan makan si kecil di rumah.
              </p>
              <h2 className="font-display text-xl text-[#6B1F2B]">
                2. Informasi Produk &amp; Pemesanan
              </h2>
              <p>
                Rincian varian, komposisi bahan, berat bersih, dan harga mengacu pada informasi resmi yang tertera pada kemasan produk SobatBunda saat transaksi dilakukan.
              </p>
            </div>
          )}
        </article>
      </div>
    </div>
  );
};
