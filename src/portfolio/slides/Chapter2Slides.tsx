import React, { useMemo, useState } from 'react';
import { ArrowRight, Eye, Table2 } from 'lucide-react';
import {
  getCatalogComparisonRows,
  getVerifiedBundleRows,
  type SupplierComparisonItem,
} from '../portfolioData';
import { sectionImages } from '../../data/sectionImages';
import {
  AnimatedCounter,
  AnimatedSvgPath,
  ClipImageReveal,
  MaskedHeadline,
  NarrativeStage,
} from '../motion/MotionPrimitives';
import { EvidenceStatusText, formatIdr, type SlideRenderProps } from './EditorialShared';

/**
 * SLIDE 05 — Interactive Product Exhibition & Pricing Matrix
 * Replaces tiny card grids with a dominant hero product showcase, animated MAP spread meter,
 * interactive category/SKU switching, bundle comparison, and full 24-SKU matrix toggle.
 */
export const Slide05ProductCatalog: React.FC<SlideRenderProps> = ({ onOpenLightbox }) => {
  const rows = useMemo(() => getCatalogComparisonRows(), []);
  const bundles = useMemo(() => getVerifiedBundleRows(), []);
  const [filter, setFilter] = useState<'all' | 'kremesan' | 'abon' | 'bundle'>('all');
  const [selectedSlug, setSelectedSlug] = useState<string>(rows[0]?.slug || 'kremesan-ikan-kembung');
  const [weightMode, setWeightMode] = useState<'small' | 'large'>('small');
  const [matrixMode, setMatrixMode] = useState<boolean>(false);

  const visibleRows = useMemo(() => {
    if (filter === 'kremesan') return rows.filter((r) => r.category === 'kremesan');
    if (filter === 'abon') return rows.filter((r) => r.category === 'abon');
    return rows;
  }, [rows, filter]);

  const activeItem: SupplierComparisonItem =
    visibleRows.find((r) => r.slug === selectedSlug) || visibleRows[0] || rows[0];

  const momacyPrice =
    weightMode === 'small' ? activeItem.momacySmallPrice : activeItem.momacyLargePrice;
  const sobatPrice =
    weightMode === 'small' ? activeItem.sobatSmallPrice : activeItem.sobatLargePrice;
  const weightLabel = weightMode === 'small' ? activeItem.smallWeight : activeItem.largeWeight;
  const spread = sobatPrice - momacyPrice;
  const spreadPct = Math.round((spread / sobatPrice) * 100);

  return (
    <div className="flex flex-col h-full min-h-0 gap-3.5" data-interactive="true">
      {/* Top Interactive Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#052C65]/15 pb-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-1 bg-[#FFFDF8] p-1 border border-[#052C65]/18">
          {(
            [
              ['all', 'Semua (12 Varian · 24 SKU)'],
              ['kremesan', 'Kremesan 8M+ (10)'],
              ['abon', 'Abon 6M+ (2)'],
              ['bundle', '6 Paket Bundling (15%)'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setFilter(key);
                setMatrixMode(false);
              }}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === key && !matrixMode
                  ? 'bg-[#052C65] text-white'
                  : 'text-[#052C65]/80 hover:bg-[#EAF7FC]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <EvidenceStatusText tier="verified" />
          <button
            type="button"
            onClick={() => setMatrixMode((prev) => !prev)}
            className={`px-3 py-1.5 text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              matrixMode
                ? 'bg-[#6B1F2B] text-white border-[#6B1F2B]'
                : 'border-[#052C65]/25 text-[#052C65] hover:bg-white'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>{matrixMode ? 'Kembali ke Pameran' : 'Matriks Harga 24 SKU'}</span>
          </button>
        </div>
      </div>

      {/* Mode A: Complete Printable/Inspectable 24-SKU Matrix */}
      {matrixMode ? (
        <div className="overflow-y-auto pf-scroll-subtle bg-[#FFFDF8] border-t border-b border-[#052C65]/20 flex-1 min-h-0">
          <table className="w-full text-left border-collapse text-xs sm:text-sm portfolio-tabular">
            <thead>
              <tr className="border-b border-[#052C65]/20 text-[11px] uppercase tracking-wider text-[#052C65]">
                <th className="py-2.5 px-3 font-bold">Varian (Usia)</th>
                <th className="py-2.5 px-3 font-bold">Ukuran</th>
                <th className="py-2.5 px-3 font-bold">HPP Momacy</th>
                <th className="py-2.5 px-3 font-bold">Ritel SobatBunda</th>
                <th className="py-2.5 px-3 font-bold">Spread MAP (Kecil / Besar)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.slug} className="border-b last:border-b-0 border-[#052C65]/10">
                  <td className="py-2 px-3 font-semibold text-[#052C65]">
                    {item.category === 'kremesan' ? 'Kremesan' : 'Abon'} {item.variantLabel} ·{' '}
                    <span className="text-[#6B1F2B]">{item.ageRange}</span>
                  </td>
                  <td className="py-2 px-3 text-xs text-[#2B1B1B]/75">
                    {item.smallWeight} / {item.largeWeight}
                  </td>
                  <td className="py-2 px-3 text-xs text-[#2B1B1B]/75">
                    {formatIdr(item.momacySmallPrice)} / {formatIdr(item.momacyLargePrice)}
                  </td>
                  <td className="py-2 px-3 font-bold text-[#052C65]">
                    {formatIdr(item.sobatSmallPrice)} / {formatIdr(item.sobatLargePrice)}
                  </td>
                  <td className="py-2 px-3 font-semibold text-[#2D6E26]">
                    +{formatIdr(item.sobatSmallPrice - item.momacySmallPrice)} / +
                    {formatIdr(item.sobatLargePrice - item.momacyLargePrice)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : filter === 'bundle' ? (
        /* Mode B: 6 Curated Bundles Spread */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 overflow-y-auto pf-scroll-subtle flex-1 min-h-0 py-1">
          {bundles.map((b, idx) => (
            <div
              key={b.id}
              className="border-t-2 border-[#052C65]/30 pt-3 pb-2 flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-baseline justify-between text-xs font-semibold text-[#6B1F2B]">
                  <span>
                    {String(idx + 1).padStart(2, '0')} · {b.needCategory}
                  </span>
                  <span className="portfolio-tabular font-bold">
                    Hemat {b.pricing['80g'].savingsPercent}%
                  </span>
                </div>
                <h3 className="portfolio-display text-lg font-bold text-[#052C65] mt-1">
                  {b.name}
                </h3>
                <p className="text-xs text-[#2B1B1B]/80 mt-1 leading-relaxed">
                  {b.synergySummary}
                </p>
              </div>
              <div className="pt-2 border-t border-[#052C65]/12 flex items-baseline justify-between text-xs portfolio-tabular">
                <span className="text-[#2B1B1B]/70">
                  3×80g: <strong className="text-[#052C65]">{formatIdr(b.pricing['80g'].bundlePrice)}</strong>
                </span>
                <span className="text-[#2B1B1B]/70">
                  3×125g: <strong className="text-[#6B1F2B]">{formatIdr(b.pricing['125g'].bundlePrice)}</strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Mode C: Hero Product Exhibition Stage + Interactive SKU Strip */
        <div className="flex flex-col flex-1 min-h-0 gap-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center flex-1 min-h-0">
            {/* Hero Photography Frame */}
            <div className="lg:col-span-5 h-full flex flex-col justify-center min-h-[200px]">
              <button
                type="button"
                onClick={() =>
                  onOpenLightbox({
                    title: activeItem.name,
                    subtitle: `Tahap Usia ${activeItem.ageRange} · 2 SKU (${activeItem.smallWeight} & ${activeItem.largeWeight}) · MAP Compliant`,
                    tier: 'verified',
                    image: activeItem.image,
                    bodyParagraphs: [
                      activeItem.shortDescription,
                      activeItem.keyBenefit,
                      `Saran Saji: ${activeItem.servingSuggestion}`,
                    ],
                    metaPairs: [
                      { label: 'Nutrisi Utama', value: activeItem.proteinHighlight },
                      {
                        label: `Momacy (${activeItem.smallWeight} / ${activeItem.largeWeight})`,
                        value: `${formatIdr(activeItem.momacySmallPrice)} / ${formatIdr(
                          activeItem.momacyLargePrice
                        )}`,
                      },
                      {
                        label: `SobatBunda (${activeItem.smallWeight} / ${activeItem.largeWeight})`,
                        value: `${formatIdr(activeItem.sobatSmallPrice)} / ${formatIdr(
                          activeItem.sobatLargePrice
                        )}`,
                      },
                    ],
                  })
                }
                className="relative group w-full aspect-[4/3] max-h-[290px] overflow-hidden bg-[#FFFDF8] border border-[#052C65]/18 cursor-pointer text-left"
              >
                <img
                  key={activeItem.image}
                  src={activeItem.image}
                  alt={activeItem.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-3 right-3 bg-[#FFFDF8]/92 text-[#052C65] px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" /> Perbesar SKU
                </span>
              </button>
            </div>

            {/* Product Story, Variant Switcher & Animated MAP Spread Bar */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-3.5 min-w-0">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#6B1F2B]">
                    {activeItem.category === 'kremesan' ? 'Kremesan Bayi' : 'Abon Bayi Halus'} · Usia{' '}
                    {activeItem.ageRange}
                  </span>
                  <div className="flex items-center gap-1 bg-[#FFFDF8] p-0.5 border border-[#052C65]/20 text-xs">
                    <button
                      type="button"
                      onClick={() => setWeightMode('small')}
                      className={`px-2.5 py-1 font-semibold cursor-pointer ${
                        weightMode === 'small' ? 'bg-[#052C65] text-white' : 'text-[#052C65]'
                      }`}
                    >
                      {activeItem.smallWeight}
                    </button>
                    <button
                      type="button"
                      onClick={() => setWeightMode('large')}
                      className={`px-2.5 py-1 font-semibold cursor-pointer ${
                        weightMode === 'large' ? 'bg-[#052C65] text-white' : 'text-[#052C65]'
                      }`}
                    >
                      {activeItem.largeWeight}
                    </button>
                  </div>
                </div>

                <h2 className="portfolio-display text-2xl sm:text-3xl font-bold text-[#052C65]">
                  {activeItem.variantLabel}
                </h2>
                <p className="text-xs sm:text-sm text-[#2B1B1B]/82 leading-relaxed">
                  {activeItem.shortDescription} — {activeItem.keyBenefit}
                </p>
              </div>

              {/* Animated MAP Pricing Comparison Bars */}
              <div className="bg-[#FFFDF8] border-t border-b border-[#052C65]/18 py-3 px-4 space-y-2.5 portfolio-tabular">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-semibold text-[#2B1B1B]/70">
                    Harga Dasar Momacy ({weightLabel})
                  </span>
                  <span className="font-bold text-[#2B1B1B]">
                    <AnimatedCounter value={momacyPrice} formatter={formatIdr} />
                  </span>
                </div>
                <div className="h-2 bg-[#EAF7FC] overflow-hidden">
                  <div
                    className="h-full bg-[#6B1F2B]/55 transition-all duration-300"
                    style={{ width: `${Math.round((momacyPrice / sobatPrice) * 100)}%` }}
                  />
                </div>

                <div className="flex items-baseline justify-between text-xs pt-1">
                  <span className="font-semibold text-[#052C65]">
                    Harga Ritel SobatBunda Patuh MAP ({weightLabel})
                  </span>
                  <span className="text-base font-bold text-[#052C65]">
                    <AnimatedCounter value={sobatPrice} formatter={formatIdr} />
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#2D6E26]">
                  <span>Selisih Margin Kotor dari Harga Produsen</span>
                  <span>
                    +<AnimatedCounter value={spread} formatter={formatIdr} /> ({spreadPct}%)
                  </span>
                </div>
              </div>

              {/* 10g Nutrition Ledger */}
              <div className="grid grid-cols-4 gap-3 text-xs portfolio-tabular pt-1">
                <div>
                  <span className="text-[#2B1B1B]/60 block">Energi / 10g</span>
                  <strong className="text-[#052C65] text-sm">
                    {activeItem.nutritionSummary.energyKcal} kkal
                  </strong>
                </div>
                <div>
                  <span className="text-[#2B1B1B]/60 block">Protein / 10g</span>
                  <strong className="text-[#052C65] text-sm">
                    {activeItem.nutritionSummary.proteinGram} g
                  </strong>
                </div>
                <div>
                  <span className="text-[#2B1B1B]/60 block">Natrium / 10g</span>
                  <strong className="text-[#052C65] text-sm">
                    {activeItem.nutritionSummary.sodiumMg} mg
                  </strong>
                </div>
                <div>
                  <span className="text-[#2B1B1B]/60 block">Zat Besi</span>
                  <strong className="text-[#6B1F2B] text-sm">
                    {activeItem.nutritionSummary.ironPercentAKG}% AKG
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* Horizontal Selector Strip across Filtered SKUs */}
          <div className="shrink-0 flex items-center gap-2 overflow-x-auto pf-scroll-subtle pt-2 border-t border-[#052C65]/15">
            {visibleRows.map((item) => {
              const selected = item.slug === activeItem.slug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => setSelectedSlug(item.slug)}
                  className={`shrink-0 flex items-center gap-2 px-2.5 py-1.5 border transition-colors cursor-pointer text-left ${
                    selected
                      ? 'bg-[#052C65] text-white border-[#052C65]'
                      : 'bg-[#FFFDF8] text-[#052C65] border-[#052C65]/16 hover:bg-white'
                  }`}
                >
                  <img
                    src={item.image}
                    alt={item.variantLabel}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold whitespace-nowrap">{item.variantLabel}</p>
                    <p
                      className={`text-[10px] portfolio-tabular whitespace-nowrap ${
                        selected ? 'text-[#BCE4F4]' : 'text-[#2B1B1B]/65'
                      }`}
                    >
                      {item.ageRange} · {formatIdr(item.sobatSmallPrice)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * SLIDE 06 — Buyer Persona & MPASI Feeding Journey
 * Large editorial portrait contrast distinguishing validated nutritional needs from constructed personas.
 */
export const Slide06AudiencePersona: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
}) => {
  const showPainPoints = revealAll || narrativeStep >= 1;
  const showProductEntry = revealAll || narrativeStep >= 2;

  return (
    <div className="flex flex-col h-full min-h-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-[#6B1F2B]/15 pb-2 shrink-0">
        <span className="text-[#4E151E]/85">
          <strong>Metodologi:</strong> Kebutuhan usia makan &amp; anemia mengacu pedoman tervalidasi{' '}
          (IDAI/WHO), sedangkan profil psikografis disusun sebagai <em>persona konstruksi pemasaran</em>.
        </span>
        <EvidenceStatusText tier="conceptual" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10 flex-1 min-h-0 lg:divide-x lg:divide-[#6B1F2B]/18">
        {/* Persona 1 */}
        <div className="flex flex-col justify-between gap-3.5 min-w-0">
          <div className="flex items-start gap-4">
            <ClipImageReveal
              src={sectionImages.momenKecil[1]}
              alt="Ibu mendampingi makan perdana bayi 6 bulan"
              className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 bg-[#FFFDF8]"
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B]">
                Persona 01 · Bayi 6–8 Bulan
              </p>
              <MaskedHeadline
                as="h2"
                className="portfolio-display text-2xl font-bold text-[#2B1B1B] mt-0.5"
              >
                Bunda Pemula (First-Time MPASI)
              </MaskedHeadline>
              <p className="text-xs text-[#2B1B1B]/72 mt-1">
                Prioritas gizi tervalidasi: tekstur lumat aman cerna, zat besi heme dini &amp; bebas tersedak.
              </p>
            </div>
          </div>

          <NarrativeStage
            visible={showPainPoints}
            className="space-y-2 border-t border-[#6B1F2B]/15 pt-3 text-xs sm:text-sm"
          >
            <p className="font-bold text-[#052C65]">Kecemasan &amp; Pertimbangan Beli:</p>
            <p className="text-[#2B1B1B]/82 leading-relaxed">
              Takut memilih taburan keras, MSG sintetis, atau natrium tinggi yang membebani ginjal bayi 6M.
              Membutuhkan penjelasan jujur soal tekstur lumer sebelum berani checkout pertama kali.
            </p>
          </NarrativeStage>

          <NarrativeStage
            visible={showProductEntry}
            className="border-t border-[#6B1F2B]/15 pt-3 flex flex-wrap items-baseline justify-between gap-2 text-xs"
          >
            <span className="font-bold text-[#6B1F2B]">
              Pintu Masuk: Abon Ayam Kampung &amp; Ikan Lele (6M+)
            </span>
            <span className="portfolio-tabular font-semibold text-[#052C65]">
              Rp38.000 – Rp68.000
            </span>
          </NarrativeStage>
        </div>

        {/* Persona 2 */}
        <div className="flex flex-col justify-between gap-3.5 min-w-0 lg:pl-8">
          <div className="flex items-start gap-4">
            <ClipImageReveal
              src={sectionImages.bikinWaktuMakanSeru}
              alt="Anak ceria menikmati taburan MPASI tanpa GTM"
              className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 bg-[#EAF7FC]"
              delay={0.14}
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#052C65]">
                Persona 02 · Bayi 8–24 Bulan+
              </p>
              <MaskedHeadline
                as="h2"
                delay={0.08}
                className="portfolio-display text-2xl font-bold text-[#052C65] mt-0.5"
              >
                Working Mom &amp; Pejuang GTM
              </MaskedHeadline>
              <p className="text-xs text-[#4E151E]/75 mt-1">
                Prioritas gizi tervalidasi: naik tekstur 8M+, variasi rasa cegah bosan &amp; kejar BB (KMS).
              </p>
            </div>
          </div>

          <NarrativeStage
            visible={showPainPoints}
            className="space-y-2 border-t border-[#052C65]/15 pt-3 text-xs sm:text-sm"
          >
            <p className="font-bold text-[#6B1F2B]">Kecemasan &amp; Pertimbangan Beli:</p>
            <p className="text-[#2B1B1B]/82 leading-relaxed">
              Anak mulai menolak menu berulang (GTM), sementara waktu memasak kaldu atau hati ayam tiap pagi
              terbatas. Mengutamakan stok multi-varian yang praktis dan hemat ongkir.
            </p>
          </NarrativeStage>

          <NarrativeStage
            visible={showProductEntry}
            className="border-t border-[#052C65]/15 pt-3 flex flex-wrap items-baseline justify-between gap-2 text-xs"
          >
            <span className="font-bold text-[#052C65]">
              Pintu Masuk: Bundling 3 Varian Kremesan (Otak Sapi, Hati Ayam, Kembung)
            </span>
            <span className="portfolio-tabular font-semibold text-[#6B1F2B]">
              Rp99.000 – Rp162.000
            </span>
          </NarrativeStage>
        </div>
      </div>
    </div>
  );
};

const FUNNEL_STAGES = [
  {
    id: 'tofu',
    code: '01 · TOFU',
    name: 'Awareness & Discovery',
    shortNode: 'TikTok & Blog',
    accent: '#BCE4F4',
    channels: [
      'Google Organic Search (Blog MPASI)',
      'TikTok Short Video (@sobatbunda.ofc)',
      'Google Search Ads (Top-Funnel Problem)',
    ],
    trigger:
      'Bunda cemas menghadapi bayi 6 bulan mulai MPASI atau anak 8–12 bulan yang GTM dan berat badan seret.',
    assetDelivered:
      'Artikel edukatif berbasis IDAI/WHO + video pendek suasana meja makan tenang tanpa drama.',
    kpiTarget: 'Organic Impressions, Clicks, Video Hook Retention, UTM Source Capture',
  },
  {
    id: 'mofu',
    code: '02 · MOFU',
    name: 'Consideration & Trust',
    shortNode: 'Alat Bantu Web',
    accent: '#FCC4C4',
    channels: [
      'Internal Link Produk di Artikel Blog',
      'Kuis Pencocokkan MPASI & Kalkulator Gizi',
      'Halaman Bandingkan Nutrisi (/bandingkan)',
    ],
    trigger:
      'Bunda ragu apakah produk bebas MSG sintetis, rendah natrium, dan aman bagi kemampuan mengunyah anak.',
    assetDelivered:
      'Tabel nutrisi per 10g, perbandingan 12 varian, serta pemisahan tegas Abon 6M+ vs Kremesan 8M+.',
    kpiTarget: 'select_item, product_matchmaker_click, nutrition_calculator_click, Scroll Depth',
  },
  {
    id: 'bofu',
    code: '03 · BOFU',
    name: 'Conversion & Bundles',
    shortNode: 'Web / Live / WA',
    accent: '#FFD84D',
    channels: [
      'TikTok Live Selling + Keranjang Kuning',
      'SobatBunda Web Shop (/shop/paket)',
      'Dual Checkout WhatsApp Bunda Care',
    ],
    trigger:
      'Menghindari perang harga satuan (MAP) dengan menawarkan paket rotasi 3 rasa sekaligus lolos batas gratis ongkir.',
    assetDelivered:
      '6 Paket Bundling Hemat 14–15% (Rp99rb–Rp162rb) untuk mengejar gratis ongkir minimal Rp120.000.',
    kpiTarget: 'Add-to-Cart, Checkout Click, TikTok Live CVR, AOV > Rp100.000',
  },
  {
    id: 'retention',
    code: '04 · Retention',
    name: 'Repeat & Advocacy',
    shortNode: 'Rotasi 30 Hari',
    accent: '#DDF3DA',
    channels: [
      'WhatsApp Bunda Care Follow-Up',
      'Panduan Penyimpanan 30 Hari',
      'Rotasi Protein Hewani Harian',
    ],
    trigger:
      'Bayi bosan satu rasa dalam 2 minggu; Bunda butuh variasi cepat agar tetap konsisten memberi protein.',
    assetDelivered:
      'Rotasi lintas 10 rasa Kremesan + 2 Abon serta resep bola nasi & bubur saring dari blog.',
    kpiTarget: 'Repeat Purchase Rate 30 Hari, Referral Bunda, LTV Multi-Bulan',
  },
] as const;

/**
 * SLIDE 07 — Animated Customer Journey & Marketing Funnel
 * Custom animated SVG flow diagram with clickable stages synced with narrative stepping.
 */
export const Slide07OmnichannelFunnel: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
  onSetNarrativeStep,
}) => {
  const activeIdx = revealAll ? Math.min(narrativeStep, 3) : Math.min(narrativeStep, 3);
  const active = FUNNEL_STAGES[activeIdx] || FUNNEL_STAGES[0];

  return (
    <div className="flex flex-col h-full min-h-0 justify-between gap-4" data-interactive="true">
      {/* Animated SVG Journey Map */}
      <div className="relative bg-[#FFF7E8] border-t border-b border-[#6B1F2B]/15 py-4 px-3 sm:px-6 shrink-0">
        <svg
          viewBox="0 0 920 88"
          className="hidden lg:block w-full h-12 pointer-events-none mb-1"
          aria-hidden="true"
        >
          <AnimatedSvgPath
            d="M115 44 L340 44"
            stroke="#052C65"
            strokeWidth={2.5}
            strokeDasharray="6 6"
            active={revealAll || activeIdx >= 1}
          />
          <AnimatedSvgPath
            d="M350 44 L575 44"
            stroke="#6B1F2B"
            strokeWidth={2.5}
            strokeDasharray="6 6"
            delay={0.12}
            active={revealAll || activeIdx >= 2}
          />
          <AnimatedSvgPath
            d="M585 44 L810 44"
            stroke="#2D6E26"
            strokeWidth={2.5}
            strokeDasharray="6 6"
            delay={0.22}
            active={revealAll || activeIdx >= 3}
          />
        </svg>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {FUNNEL_STAGES.map((stage, idx) => {
            const isSelected = idx === activeIdx;
            const isReached = revealAll || idx <= activeIdx;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onSetNarrativeStep(idx)}
                className={`text-left px-3.5 py-2.5 border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#052C65] text-white border-[#052C65]'
                    : isReached
                    ? 'bg-[#FFFDF8] text-[#2B1B1B] border-[#052C65]/25 hover:bg-white'
                    : 'bg-[#FFFDF8]/60 text-[#2B1B1B]/50 border-[#2B1B1B]/10 hover:opacity-85'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className={isSelected ? 'text-[#BCE4F4]' : 'text-[#6B1F2B]'}>
                    {stage.code}
                  </span>
                  <span className="text-[10px] opacity-75">{stage.shortNode}</span>
                </div>
                <p className="portfolio-display text-sm sm:text-base font-bold mt-0.5 leading-snug">
                  {stage.name}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage Narrative Detail Spread */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center min-h-0">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center gap-3">
            <span
              className="w-3.5 h-3.5 shrink-0 border border-[#2B1B1B]/40"
              style={{ backgroundColor: active.accent }}
            />
            <span className="text-xs font-bold tracking-wider text-[#6B1F2B]">
              {active.code} · {active.name}
            </span>
          </div>
          <h2 className="portfolio-display text-2xl sm:text-3xl font-bold text-[#052C65] leading-tight">
            {active.trigger}
          </h2>
          <p className="text-sm text-[#2B1B1B]/85 leading-relaxed">
            <strong>Mekanisme &amp; Aset Penjawab:</strong> {active.assetDelivered}
          </p>
        </div>

        <div className="lg:col-span-5 border-t-2 border-[#6B1F2B] bg-[#FFF7E8]/60 p-5 space-y-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B]">
              Titik Sentuh Kanal Aktif
            </p>
            <ul className="mt-2 space-y-1.5 text-xs sm:text-sm text-[#2B1B1B]">
              {active.channels.map((ch) => (
                <li key={ch} className="flex items-start gap-2">
                  <ArrowRight className="w-3.5 h-3.5 text-[#052C65] mt-1 shrink-0" />
                  <span>{ch}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-[#6B1F2B]/15">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#052C65]">
              Metrik Evaluasi Kunci
            </p>
            <p className="text-xs text-[#2B1B1B]/85 mt-1 leading-relaxed">{active.kpiTarget}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * SLIDE 08 — Visual Concept: Brand Voice & Editorial Photography
 */
export const Slide08VisualConcept: React.FC<SlideRenderProps> = ({
  narrativeStep,
  revealAll,
  onOpenLightbox,
}) => {
  const showGallery = revealAll || narrativeStep >= 1;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 h-full items-stretch">
      <div className="lg:col-span-5 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <EvidenceStatusText tier="verified" />
          <MaskedHeadline
            as="div"
            className="portfolio-display text-2xl sm:text-3xl font-bold text-[#6B1F2B] leading-snug"
          >
            &ldquo;Meja makan yang hangat lebih berharga daripada piring kosong yang didapat lewat
            paksaan.&rdquo;
          </MaskedHeadline>
          <p className="text-xs sm:text-sm text-[#2B1B1B]/82 leading-relaxed">
            Suara merek SobatBunda menolak iklan yang menakut-nakuti orang tua. Seluruh naskah memakai
            sapaan konsisten <strong>&ldquo;Bunda&rdquo;</strong>, berlandaskan pedoman IDAI/WHO, tanpa
            menghakimi ibu bekerja maupun ibu rumah tangga.
          </p>
        </div>

        {/* Contrast Strip */}
        <div className="border-t border-b border-[#6B1F2B]/20 py-3.5 text-xs space-y-2">
          <p className="font-bold text-[#052C65] uppercase tracking-wider text-[11px]">
            Transformasi Suara Merek (Copywriting)
          </p>
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <p className="font-semibold text-[#6B1F2B]/75">Pola Pasar Konvensional</p>
              <p className="text-[#2B1B1B]/72 mt-0.5 italic">
                &ldquo;Anak kurus? Wajib beli promo serbu sekarang sebelum kehabisan!!&rdquo;
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#2D6E26]">Suara SobatBunda</p>
              <p className="text-[#2B1B1B] mt-0.5">
                &ldquo;Bantu jaga asupan protein harian si kecil secara lembut tanpa drama GTM.&rdquo;
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Editorial Photography Mosaic (Stage 1) */}
      <NarrativeStage
        visible={showGallery}
        direction="left"
        className="lg:col-span-7 grid grid-cols-12 grid-rows-2 gap-3 h-full min-h-[240px]"
        data-interactive="true"
      >
        {[
          {
            src: sectionImages.momenKecil[0],
            cap: 'Momen sarapan hangat keluarga',
            span: 'col-span-7 row-span-1',
          },
          {
            src: sectionImages.editorialKitchen,
            cap: 'Standar dapur & bahan alami',
            span: 'col-span-5 row-span-1',
          },
          {
            src: sectionImages.momenKecil[2],
            cap: 'Eksplorasi tekstur 8M+',
            span: 'col-span-5 row-span-1',
          },
          {
            src: sectionImages.paketBundlingShowcase,
            cap: 'Kurasi paket rotasi protein',
            span: 'col-span-7 row-span-1',
          },
        ].map((photo, idx) => (
          <button
            key={photo.cap}
            type="button"
            onClick={() =>
              onOpenLightbox({
                title: photo.cap,
                subtitle: 'Aset Fotografi Editorial Terverifikasi — SobatBunda',
                tier: 'verified',
                image: photo.src,
                bodyParagraphs: [
                  'Aset visual ini digunakan langsung di halaman utama dan halaman filosofi SobatBunda untuk membangun kepercayaan orang tua sebelum transaksi.',
                ],
              })
            }
            className={`${photo.span} relative group overflow-hidden bg-[#FFFDF8] text-left cursor-pointer`}
          >
            <ClipImageReveal
              src={photo.src}
              alt={photo.cap}
              className="w-full h-full min-h-[120px]"
              imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              delay={0.08 * idx}
            >
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3">
                <p className="text-xs font-semibold text-white">{photo.cap}</p>
              </div>
            </ClipImageReveal>
          </button>
        ))}
      </NarrativeStage>
    </div>
  );
};
