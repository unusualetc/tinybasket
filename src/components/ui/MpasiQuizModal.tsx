import React, { useState } from 'react';
import { X, Sparkles, ArrowRight, ArrowLeft, CheckCircle2, RotateCcw, ShoppingBag } from 'lucide-react';
import type { Product } from '../../data/products';
import { getAllProducts } from '../../lib/products';
import { formatPrice } from '../../lib/utils';
import { Doodle } from './Doodle';

interface MpasiQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, quantity?: number, size?: string) => void;
  onNavigate: (href: string) => void;
}

export const MpasiQuizModal: React.FC<MpasiQuizModalProps> = ({
  isOpen,
  onClose,
  onAddToCart,
  onNavigate,
}) => {
  const [step, setStep] = useState<number>(1);
  const [age, setAge] = useState<string>('');
  const [goal, setGoal] = useState<string>('');
  const [preference, setPreference] = useState<string>('');
  const [addedItemSlug, setAddedItemSlug] = useState<string | null>(null);

  if (!isOpen) return null;

  const allProducts = getAllProducts();

  const handleReset = () => {
    setStep(1);
    setAge('');
    setGoal('');
    setPreference('');
    setAddedItemSlug(null);
  };

  // Logic to determine recommended products based on answers
  const getRecommendations = () => {
    const list: Array<{ product: Product; reason: string; badge: string }> = [];

    // Prioritize by Goal & Preference
    if (goal === 'gtm') {
      const p1 = allProducts.find((p) => p.slug === 'kremesan-hati-ayam');
      const p2 = allProducts.find((p) => p.slug === 'kremesan-ayam-kampung');
      const p3 = allProducts.find((p) => p.slug === 'abon-ayam');
      if (p1) list.push({ product: p1, reason: 'Kaya zat besi & aroma kaldu wangi yang merangsang nafsu makan si kecil yang sedang tutup mulut.', badge: 'Solusi GTM Teruji' });
      if (p2) list.push({ product: p2, reason: 'Gurih alami ayam kampung asli tanpa MSG kimia, ramah di lidah si kecil.', badge: 'Favorit Sehari-hari' });
      if (p3) list.push({ product: p3, reason: 'Tekstur sehalus kapas, mudah ditelan tanpa rasa seret.', badge: 'Tekstur Halus' });
    } else if (goal === 'booster-bb') {
      const p1 = allProducts.find((p) => p.slug === 'kremesan-daging-sapi');
      const p2 = allProducts.find((p) => p.slug === 'kremesan-otak-sapi');
      const p3 = allProducts.find((p) => p.slug === 'kremesan-hati-ayam');
      if (p1) list.push({ product: p1, reason: 'Tinggi protein padat dan kalori sehat untuk percepat kenaikan kurva berat badan.', badge: 'BB Booster Utama' });
      if (p2) list.push({ product: p2, reason: 'Kaya asam lemak esensial dan DHA dari sumsum otak sapi untuk kalori sehat & saraf otak.', badge: 'Lemak Sehat Alami' });
      if (p3) list.push({ product: p3, reason: 'Zat besi tinggi membantu penyerapan nutrisi optimal.', badge: 'Kaya Zat Besi' });
    } else if (goal === 'omega-otak') {
      const p1 = allProducts.find((p) => p.slug === 'kremesan-ikan-kembung');
      const p2 = allProducts.find((p) => p.slug === 'kremesan-ikan-tenggiri');
      const p3 = allProducts.find((p) => p.slug === 'kremesan-ikan-lele');
      if (p1) list.push({ product: p1, reason: 'Kandungan Omega-3 & DHA ikan kembung terbukti lebih tinggi dari salmon, bebas amis.', badge: 'Raja Omega-3' });
      if (p2) list.push({ product: p2, reason: 'Ikan tenggiri segar dengan protein laut gurih alami untuk kecerdasan otak.', badge: 'Nutrisi Laut Segar' });
      if (p3) list.push({ product: p3, reason: 'Lemak esensial ikan lele membantu perkembangan sel saraf motorik.', badge: 'Pertumbuhan Otak' });
    } else if (goal === 'kalsium-tulang') {
      const p1 = allProducts.find((p) => p.slug === 'kremesan-teri-nasi');
      const p2 = allProducts.find((p) => p.slug === 'kremesan-ikan-gabus');
      if (p1) list.push({ product: p1, reason: 'Ikan teri nasi dimakan utuh dengan tulang mikronya, sumber kalsium alami terbaik untuk pertumbuhan gigi & tulang.', badge: 'Tinggi Kalsium' });
      if (p2) list.push({ product: p2, reason: 'Tinggi albumin alami untuk daya tahan tubuh dan percepat regenerasi sel.', badge: 'Kaya Albumin' });
    } else {
      // Default balanced recommendations
      const p1 = allProducts.find((p) => p.slug === 'kremesan-ikan-kembung');
      const p2 = allProducts.find((p) => p.slug === 'kremesan-daging-sapi');
      const p3 = allProducts.find((p) => p.slug === 'abon-ayam');
      if (p1) list.push({ product: p1, reason: 'Omega-3 tinggi untuk perkembangan otak si kecil.', badge: 'Pondasi Gizi' });
      if (p2) list.push({ product: p2, reason: 'Zat besi dan protein hewani padat untuk pertumbuhan optimal.', badge: 'Protein Sapi' });
      if (p3) list.push({ product: p3, reason: 'Abon halus praktis siap tabur di segala menu MPASI.', badge: 'Praktis Dapur' });
    }

    // Filter by preference if specified
    if (preference === 'ikan') {
      const fishItems = allProducts.filter((p) => p.slug.includes('ikan') || p.slug.includes('teri'));
      if (fishItems.length > 0 && !list.some((l) => l.product.slug === fishItems[0].slug)) {
        list.unshift({ product: fishItems[0], reason: 'Pilihan ikan segar kaya nutrisi laut tanpa bau amis.', badge: 'Rekomendasi Ikan' });
      }
    } else if (preference === 'sapi') {
      const beefItems = allProducts.filter((p) => p.slug.includes('sapi'));
      if (beefItems.length > 0 && !list.some((l) => l.product.slug === beefItems[0].slug)) {
        list.unshift({ product: beefItems[0], reason: 'Olahan daging sapi murni tanpa pengawet untuk nafsu makan si kecil.', badge: 'Pilihan Sapi' });
      }
    }

    return list.slice(0, 3);
  };

  const recommendations = getRecommendations();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kuis Rekomendasi Varian MPASI"
      className="fixed inset-0 z-50 bg-[#4A2525]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#FFFDF8] rounded-3xl shadow-2xl border-2 border-[#6B1F2B]/15 overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="bg-[#FFF7E8] px-6 py-4.5 border-b border-[#4A2525]/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#FFD84D] flex items-center justify-center text-[#4A2525]">
              <Sparkles className="w-5 h-5 text-[#D9008B]" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#6B1F2B] leading-tight">
                Kuis Cari Varian MPASI Pas
              </h2>
              <p className="text-xs text-[#4A2525]/75">
                {step <= 3 ? `Langkah ${step} dari 3` : 'Rekomendasi Menu Spesial'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kuis"
            className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#4A2525] hover:bg-[#FCC4C4] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Line */}
        <div className="w-full bg-[#E8DDD1] h-1.5">
          <div
            className="h-full bg-[#D9008B] transition-all duration-300"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        {/* Body Container */}
        <div className="p-6 sm:p-7 max-h-[75vh] overflow-y-auto">
          {/* STEP 1: Age */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="text-center max-w-sm mx-auto mb-6">
                <Doodle name="baby-head" size={48} className="mx-auto mb-2" />
                <h3 className="font-display text-xl text-[#6B1F2B]">
                  Berapa usia si kecil saat ini?
                </h3>
                <p className="text-xs text-[#4A2525]/75 mt-1">
                  Usia menentukan rekomendasi tekstur taburan dan adaptasi kemampuan cerna si kecil.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: '6-8m',
                    label: '6 – 8 Bulan',
                    sub: 'Awal MPASI & tekstur halus saring',
                    doodle: 'spoon',
                  },
                  {
                    id: '9-11m',
                    label: '9 – 11 Bulan',
                    sub: 'Naik tekstur & eksplorasi finger food',
                    doodle: 'bowl',
                  },
                  {
                    id: '12m+',
                    label: '12+ Bulan (1 Th+)',
                    sub: 'Makanan keluarga & menu variasi',
                    doodle: 'star',
                  },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setAge(item.id);
                      setStep(2);
                    }}
                    className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                      age === item.id
                        ? 'border-[#D9008B] bg-[#FFF7E8] shadow-sm'
                        : 'border-[#4A2525]/10 hover:border-[#6B1F2B]/40 bg-white'
                    }`}
                  >
                    <Doodle name={item.doodle as any} size={28} className="mb-2" />
                    <div>
                      <div className="font-display text-base font-bold text-[#6B1F2B]">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-[#4A2525]/75 mt-0.5 leading-snug">
                        {item.sub}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2: Goal / Concern */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="text-center max-w-sm mx-auto mb-6">
                <Doodle name="heart" size={44} className="mx-auto mb-2" />
                <h3 className="font-display text-xl text-[#6B1F2B]">
                  Apa fokus utama Bunda sekarang?
                </h3>
                <p className="text-xs text-[#4A2525]/75 mt-1">
                  Pilih tantangan makan atau target nutrisi yang paling ingin dibantu.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    id: 'gtm',
                    title: 'Lagi GTM / Susah Makan',
                    desc: 'Butuh aroma sedap alami pemantik nafsu makan si kecil',
                  },
                  {
                    id: 'booster-bb',
                    title: 'Booster Berat Badan',
                    desc: 'Mengejar kurva BB dengan kalori & protein hewani padat',
                  },
                  {
                    id: 'omega-otak',
                    title: 'Omega-3 & Kecerdasan Otak',
                    desc: 'Fokus nutrisi asam lemak DHA dan perkembangan kognitif',
                  },
                  {
                    id: 'kalsium-tulang',
                    title: 'Tinggi Kalsium & Gigi Kuat',
                    desc: 'Mendukung fase tumbuh gigi dan kepadatan tulang bayi',
                  },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setGoal(item.id);
                      setStep(3);
                    }}
                    className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                      goal === item.id
                        ? 'border-[#D9008B] bg-[#FFF7E8] shadow-sm'
                        : 'border-[#4A2525]/10 hover:border-[#6B1F2B]/40 bg-white'
                    }`}
                  >
                    <div className="font-display text-sm font-bold text-[#6B1F2B]">
                      {item.title}
                    </div>
                    <div className="text-xs text-[#4A2525]/75 mt-1 leading-snug">
                      {item.desc}
                    </div>
                  </button>
                ))}
              </div>

              <div className="pt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A2525] hover:text-[#6B1F2B] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Preference */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="text-center max-w-sm mx-auto mb-6">
                <Doodle name="fish" size={44} className="mx-auto mb-2" />
                <h3 className="font-display text-xl text-[#6B1F2B]">
                  Ada preferensi jenis protein hewani?
                </h3>
                <p className="text-xs text-[#4A2525]/75 mt-1">
                  Bunda bisa memilih jenis lauk yang disukai si kecil atau pilih kombinasi bebas.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    id: 'semua',
                    title: 'Kombinasi Bebas (Rekomendasi)',
                    desc: 'Rotasi varian darat & air untuk variasi gizi lengkap',
                  },
                  {
                    id: 'ikan',
                    title: 'Ikan & Nutrisi Laut',
                    desc: 'Kembung, Teri Nasi, Tenggiri, Gabus, Lele (Bebas Amis)',
                  },
                  {
                    id: 'sapi',
                    title: 'Daging Sapi & Hati/Otak',
                    desc: 'Daging Sapi, Hati Ayam, Otak Sapi kaldu sumsum',
                  },
                  {
                    id: 'unggas',
                    title: 'Ayam Kampung & Bebek',
                    desc: 'Ayam Kampung gurih lembut dan Daging Bebek harum rempah',
                  },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setPreference(item.id);
                      setStep(4);
                    }}
                    className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                      preference === item.id
                        ? 'border-[#D9008B] bg-[#FFF7E8] shadow-sm'
                        : 'border-[#4A2525]/10 hover:border-[#6B1F2B]/40 bg-white'
                    }`}
                  >
                    <div className="font-display text-sm font-bold text-[#6B1F2B]">
                      {item.title}
                    </div>
                    <div className="text-xs text-[#4A2525]/75 mt-1 leading-snug">
                      {item.desc}
                    </div>
                  </button>
                ))}
              </div>

              <div className="pt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A2525] hover:text-[#6B1F2B] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Results */}
          {step === 4 && (
            <div className="space-y-5 animate-in fade-in duration-300">
              <div className="bg-[#FFF7E8] rounded-2xl p-4 border border-[#4A2525]/10 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#25D366]/20 text-[#2E7D32] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-[#25D366]" />
                </div>
                <div>
                  <p className="font-display text-base font-bold text-[#6B1F2B]">
                    Hore! Ini 3 Varian Paling Pas untuk Si Kecil
                  </p>
                  <p className="text-xs text-[#4A2525]/80 mt-0.5 leading-relaxed">
                    Berdasarkan usia <strong>{age}</strong> dan fokus <strong>{goal}</strong>, taburan ini siap menemani mangkuk makan si kecil tandas setiap hari.
                  </p>
                </div>
              </div>

              <div className="space-y-3.5">
                {recommendations.map(({ product, reason, badge }) => (
                  <div
                    key={product.slug}
                    className="p-4 rounded-2xl bg-white border border-[#4A2525]/12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs hover:shadow-xs transition-shadow"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <img
                        src={product.image}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#FFF7E8]"
                      />
                      <div className="min-w-0">
                        <div className="inline-block px-2 py-0.5 bg-[#FFD84D]/60 text-[#6B1F2B] text-[10px] font-bold rounded-full mb-1">
                          {badge}
                        </div>
                        <h4 className="font-display text-sm sm:text-base font-bold text-[#6B1F2B] truncate">
                          {product.name}
                        </h4>
                        <p className="text-xs text-[#4A2525]/75 mt-0.5 leading-relaxed">
                          {reason}
                        </p>
                        <div className="text-xs font-bold text-[#4A2525] mt-1.5">
                          {formatPrice(product.price)} (80g)
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center gap-2 w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#4A2525]/8">
                      <button
                        type="button"
                        onClick={() => {
                          onAddToCart(product, 1, '80g');
                          setAddedItemSlug(product.slug);
                        }}
                        className={`w-full sm:w-36 py-2 px-3 rounded-xl font-display text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          addedItemSlug === product.slug
                            ? 'bg-[#25D366] text-white'
                            : 'bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525]'
                        }`}
                      >
                        {addedItemSlug === product.slug ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Ditambahkan!</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>+ Ke Tas Bunda</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigate(`/product/${product.slug}`);
                        }}
                        className="w-full sm:w-36 py-1.5 px-3 rounded-xl border border-[#4A2525]/15 text-xs font-semibold text-[#4A2525] hover:bg-[#FFF7E8] text-center cursor-pointer"
                      >
                        Lihat Nutrisi
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#4A2525]/10">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A2525] hover:text-[#6B1F2B] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Ulangi Kuis</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate('/shop');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D9008B] hover:underline cursor-pointer"
                >
                  <span>Lihat Semua 12 Varian di Toko</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
