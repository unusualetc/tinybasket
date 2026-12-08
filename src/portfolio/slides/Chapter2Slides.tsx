import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  KEYNOTE_ASSETS,
  getCatalogComparisonRows,
  getVerifiedBundleRows,
} from '../portfolioData';
import { EvidenceStatusText, KeynoteModal, formatIdr, type SlideRenderProps } from './EditorialShared';

/**
 * SLIDE 05 — Interactive Product Exhibition (V2-Lite .s3 Signature Composition + Full 24-SKU Matrix Modal)
 */
export const Slide05ProductCatalog: React.FC<SlideRenderProps> = () => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [matrixOpen, setMatrixOpen] = useState(false);
  const [matrixTab, setMatrixTab] = useState<'sku' | 'bundle'>('sku');
  const [selectedSlug, setSelectedSlug] = useState('kremesan-ikan-kembung');

  const railItems = KEYNOTE_ASSETS.featuredProducts;
  const activeRail = railItems[selectedIdx] || railItems[0];
  const allRows = useMemo(() => getCatalogComparisonRows(), []);
  const allBundles = useMemo(() => getVerifiedBundleRows(), []);
  const selectedSkuRow = allRows.find((r) => r.slug === selectedSlug) || allRows[0];

  return (
    <>
      <div className="headline">
        <div>
          <div className="kicker">02 / Product exhibition</div>
          <h2>
            Small jars.
            <br />
            Big possibility.
          </h2>
        </div>
        <div className="count">
          12 varian
          <br />
          24 SKU
          <small>Existing catalog</small>
        </div>
      </div>

      <div className="photo-rail" aria-label="Pilih varian unggulan" data-interactive="true">
        {railItems.map((item, idx) => {
          const isSelected = idx === selectedIdx;
          return (
            <button
              key={item.slug}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              aria-pressed={isSelected}
              className={`product ${isSelected ? 'selected' : ''}`}
              style={{ '--i': idx } as React.CSSProperties}
            >
              <img src={item.image} alt={`Produk kremesan ${item.title}`} referrerPolicy="no-referrer" />
              <span className="product-title">
                <small>{item.tag}</small>
                {item.title}
              </span>
            </button>
          );
        })}
      </div>

      <div className="product-info" data-interactive="true">
        <span>
          {activeRail.title} · {activeRail.weight}
        </span>
        <strong>{activeRail.priceText}</strong>
        <button
          type="button"
          onClick={() => {
            setSelectedSlug(activeRail.slug);
            setMatrixOpen(true);
          }}
          className="sb-quiet-action"
        >
          Matriks 24 SKU &amp; 6 Bundling ↗
        </button>
      </div>

      <KeynoteModal
        open={matrixOpen}
        onClose={() => setMatrixOpen(false)}
        kicker="Katalog Existing Patuh Anti-Dumping MAP"
        title="Matriks Harga 24 SKU Momacy vs SobatBunda & 6 Bundling"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#6B1F2B]/15 pb-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMatrixTab('sku')}
                className={`sb-quiet-action ${matrixTab === 'sku' ? 'filled-navy' : ''}`}
              >
                24 SKU Eceran (12 Varian)
              </button>
              <button
                type="button"
                onClick={() => setMatrixTab('bundle')}
                className={`sb-quiet-action ${matrixTab === 'bundle' ? 'filled-wine' : ''}`}
              >
                6 Paket Bundling Hemat 15%
              </button>
            </div>
            <EvidenceStatusText tier="verified" />
          </div>

          {matrixTab === 'sku' ? (
            <div className="space-y-4">
              {selectedSkuRow && (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center bg-[#FFF7E8] p-3.5 border border-[#052C65]/15">
                  <img
                    src={selectedSkuRow.image}
                    alt={selectedSkuRow.name}
                    className="sm:col-span-3 w-full h-28 object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="sm:col-span-9 space-y-1">
                    <p className="text-xs font-bold text-[#6B1F2B]">
                      {selectedSkuRow.name} · Usia {selectedSkuRow.ageRange}
                    </p>
                    <p className="text-xs text-[#2B1B1B]/85">{selectedSkuRow.keyBenefit}</p>
                    <p className="text-xs font-semibold text-[#052C65] portfolio-tabular">
                      Nutrisi / 10g: {selectedSkuRow.nutritionSummary.energyKcal} kkal · Protein{' '}
                      {selectedSkuRow.nutritionSummary.proteinGram}g · Natrium{' '}
                      {selectedSkuRow.nutritionSummary.sodiumMg}mg · Zat Besi{' '}
                      {selectedSkuRow.nutritionSummary.ironPercentAKG}% AKG
                    </p>
                  </div>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm portfolio-tabular">
                  <thead>
                    <tr className="border-b border-[#052C65]/20 text-[11px] uppercase tracking-wider text-[#052C65]">
                      <th className="py-2 px-2.5">Varian (Usia)</th>
                      <th className="py-2 px-2.5">Berat</th>
                      <th className="py-2 px-2.5">HPP Momacy</th>
                      <th className="py-2 px-2.5">Ritel SobatBunda</th>
                      <th className="py-2 px-2.5">Spread MAP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#052C65]/10">
                    {allRows.map((row) => (
                      <tr
                        key={row.slug}
                        onClick={() => setSelectedSlug(row.slug)}
                        className={`cursor-pointer transition-colors ${
                          row.slug === selectedSlug ? 'bg-[#BCE4F4]/40' : 'hover:bg-[#FFF7E8]'
                        }`}
                      >
                        <td className="py-2 px-2.5 font-bold text-[#052C65]">
                          {row.category === 'kremesan' ? 'Kremesan' : 'Abon'} {row.variantLabel} ·{' '}
                          <span className="text-[#6B1F2B]">{row.ageRange}</span>
                        </td>
                        <td className="py-2 px-2.5 text-xs">
                          {row.smallWeight} / {row.largeWeight}
                        </td>
                        <td className="py-2 px-2.5 text-xs">
                          {formatIdr(row.momacySmallPrice)} / {formatIdr(row.momacyLargePrice)}
                        </td>
                        <td className="py-2 px-2.5 font-bold text-[#052C65]">
                          {formatIdr(row.sobatSmallPrice)} / {formatIdr(row.sobatLargePrice)}
                        </td>
                        <td className="py-2 px-2.5 font-bold text-[#2D6E26]">
                          +{formatIdr(row.sobatSmallPrice - row.momacySmallPrice)} / +
                          {formatIdr(row.sobatLargePrice - row.momacyLargePrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {allBundles.map((b, i) => (
                <div key={b.id} className="border-t-2 border-[#6B1F2B] pt-3 pb-2 space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-[#6B1F2B]">
                    <span>
                      0{i + 1} · {b.needCategory}
                    </span>
                    <span>Hemat {b.pricing['80g'].savingsPercent}%</span>
                  </div>
                  <h4 className="portfolio-display text-lg font-bold text-[#052C65]">{b.name}</h4>
                  <p className="text-xs text-[#2B1B1B]/80">{b.synergySummary}</p>
                  <p className="text-xs font-bold portfolio-tabular text-[#052C65]">
                    3×80g: {formatIdr(b.pricing['80g'].bundlePrice)} · 3×125g:{' '}
                    {formatIdr(b.pricing['125g'].bundlePrice)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </KeynoteModal>
    </>
  );
};

/**
 * SLIDE 06 — Buyer Persona (Editorial Split Exhibition)
 */
export const Slide06AudiencePersona: React.FC<SlideRenderProps> = () => {
  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#6B1F2B]/18 pb-4">
        <div>
          <div className="kicker text-[#6B1F2B]">02B / Audience insight</div>
          <h2 className="sb-stage-title text-[#6B1F2B]">Two stages. Real anxieties.</h2>
          <p className="sb-stage-sub text-[#2B1B1B]">
            Kebutuhan tekstur &amp; zat besi merujuk IDAI/WHO, sedangkan profil psikografis disusun sebagai persona strategi.
          </p>
        </div>
        <EvidenceStatusText tier="conceptual" />
      </div>

      <div className="sb-stage-body grid grid-cols-1 lg:grid-cols-2 gap-8 flex-1 min-h-0 lg:divide-x lg:divide-[#6B1F2B]/18 items-center">
        {/* Persona 01 */}
        <article className="space-y-4">
          <div className="flex items-start gap-5">
            <img
              src={KEYNOTE_ASSETS.momenKecil[1]}
              alt="Ibu mendampingi MPASI perdana bayi 6 bulan"
              referrerPolicy="no-referrer"
              className="w-28 h-28 sm:w-36 sm:h-36 object-cover rounded-md shrink-0"
            />
            <div>
              <span className="kicker text-[#6B1F2B]">Segment 01 · Usia 6–8 Bulan</span>
              <h3 className="portfolio-display text-3xl sm:text-4xl font-bold text-[#6B1F2B] mt-1">
                Bunda Pemula
              </h3>
              <p className="text-xs sm:text-sm text-[#2B1B1B]/80 mt-2 leading-relaxed">
                Khawatir tersedak, alergi protein dini, MSG sintetis, serta natrium berlebih bagi ginjal bayi.
              </p>
            </div>
          </div>

          <div className="border-t border-[#6B1F2B]/18 pt-3 flex items-baseline justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#052C65]">
                Pintu Masuk Pertama
              </span>
              <p className="text-sm font-bold text-[#2B1B1B]">
                Abon Ayam Kampung &amp; Abon Ikan Lele (6M+)
              </p>
            </div>
            <strong className="portfolio-display text-xl text-[#6B1F2B] portfolio-tabular whitespace-nowrap">
              Rp38.000 – Rp68.000
            </strong>
          </div>
        </article>

        {/* Persona 02 */}
        <article className="space-y-4 lg:pl-8">
          <div className="flex items-start gap-5">
            <img
              src={KEYNOTE_ASSETS.bikinWaktuMakanSeru}
              alt="Anak ceria makan lahap tanpa drama GTM"
              referrerPolicy="no-referrer"
              className="w-28 h-28 sm:w-36 sm:h-36 object-cover rounded-md shrink-0"
            />
            <div>
              <span className="kicker text-[#052C65]">Segment 02 · Usia 8–24 Bulan+</span>
              <h3 className="portfolio-display text-3xl sm:text-4xl font-bold text-[#052C65] mt-1">
                Pejuang GTM
              </h3>
              <p className="text-xs sm:text-sm text-[#2B1B1B]/80 mt-2 leading-relaxed">
                Menghadapi fase tutup mulut akibat menu berulang dan keterbatasan waktu masak kaldu/hati tiap pagi.
              </p>
            </div>
          </div>

          <div className="border-t border-[#052C65]/18 pt-3 flex items-baseline justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B1F2B]">
                Pintu Masuk AOV Tinggi
              </span>
              <p className="text-sm font-bold text-[#2B1B1B]">
                Paket Bundling 3 Varian Kremesan (8M+)
              </p>
            </div>
            <strong className="portfolio-display text-xl text-[#052C65] portfolio-tabular whitespace-nowrap">
              Rp99.000 – Rp162.000
            </strong>
          </div>
        </article>
      </div>
    </div>
  );
};

const JOURNEY_STAGES = [
  {
    code: '01 · TOFU',
    title: 'Discovery',
    short: 'Google & TikTok',
    question: '“Bayiku GTM dan berat badan seret, harus mulai dari menu apa?”',
    mechanism: 'Artikel blog berbasis IDAI/WHO + video pendek suasana meja makan yang tenang.',
    channels: ['Google Organic Search', 'TikTok Short Video (@sobatbunda.ofc)', 'Google Search Ads'],
    metric: 'Organic Clicks, Hook Retention, UTM Source',
  },
  {
    code: '02 · MOFU',
    title: 'Trust & Proof',
    short: 'Interactive Hub',
    question: '“Apakah produk ini 0% MSG, aman natriumnya, dan cocok untuk usia bayiku?”',
    mechanism: 'Bandingkan Nutrisi 10g (/bandingkan), Kuis MPASI, Kalkulator Gizi, & SKU link.',
    channels: ['Internal Link Blog ke SKU', 'Kalkulator Gizi Web', 'Kuis Pencocokkan'],
    metric: 'select_item, matchmaker_click, nutrition_calculator_click',
  },
  {
    code: '03 · BOFU',
    title: 'Bundle Conversion',
    short: 'Web / Live / WA',
    question: '“Bagaimana cara stok 3 rasa sekalian agar hemat tanpa melanggar MAP?”',
    mechanism: '6 Paket Bundling Hemat 14–15% (Rp99rb–Rp162rb) menuju gratis ongkir ≥ Rp120.000.',
    channels: ['TikTok Live Keranjang Kuning', 'SobatBunda Web Shop', 'Dual Checkout WhatsApp'],
    metric: 'Checkout Intent CTA, Live CVR, Target AOV ≥ Rp100k',
  },
  {
    code: '04 · Retention',
    title: '30-Day Loop',
    short: 'WhatsApp Care',
    question: '“Supaya si kecil tidak cepat bosan minggu depan, varian apa selanjutnya?”',
    mechanism: 'Rotasi lintas 10 rasa Kremesan & 2 Abon + pengingat resep melalui WhatsApp Care.',
    channels: ['WhatsApp Bunda Care', 'Panduan Simpan Ziplock', 'Rotasi Protein Mingguan'],
    metric: 'Repeat Order 30 Hari & Referral Ibu Muda',
  },
] as const;

/**
 * SLIDE 07 — Omnichannel Funnel (Curved Path Trace Interactive Composition on Pink)
 */
export const Slide07OmnichannelFunnel: React.FC<SlideRenderProps> = () => {
  const [idx, setIdx] = useState(0);
  const current = JOURNEY_STAGES[idx] || JOURNEY_STAGES[0];

  return (
    <div className="sb-stage" data-interactive="true">
      <div className="sb-stage-head border-b border-[#6B1F2B]/18 pb-4">
        <div>
          <div className="kicker text-[#6B1F2B]">02C / Omnichannel architecture</div>
          <h2 className="sb-stage-title text-[#6B1F2B]">From worry to repeat.</h2>
          <p className="sb-stage-sub text-[#2B1B1B]">
            Klik setiap fase perjalanan Bunda dari pencarian pertama hingga rotasi protein berulang.
          </p>
        </div>
        <EvidenceStatusText tier="conceptual" />
      </div>

      <div className="sb-stage-body flex-1 min-h-0 flex flex-col justify-between gap-6">
        {/* Interactive Stage Track */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-center">
          {JOURNEY_STAGES.map((st, i) => {
            const active = i === idx;
            return (
              <button
                key={st.code}
                type="button"
                onClick={() => setIdx(i)}
                className={`text-left border-t-2 pt-3 pb-2 px-3 transition-all ${
                  active
                    ? 'bg-[#052C65] text-[#FFF7E8] border-[#052C65]'
                    : 'bg-[#FFF7E8]/70 text-[#6B1F2B] border-[#6B1F2B]/35 hover:bg-[#FFF7E8]'
                }`}
              >
                <span className={`kicker ${active ? 'text-[#BCE4F4]' : 'text-[#6B1F2B]'}`}>
                  {st.code}
                </span>
                <p className="portfolio-display text-lg sm:text-xl font-bold mt-1">{st.title}</p>
                <p className={`text-[11px] font-semibold mt-0.5 ${active ? 'text-white/75' : 'text-[#2B1B1B]/65'}`}>
                  {st.short}
                </p>
              </button>
            );
          })}
        </div>

        {/* Open Two-Column Narrative */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border-t border-[#6B1F2B]/20 pt-5">
          <div className="lg:col-span-7 space-y-3">
            <span className="kicker text-[#052C65]">Pertanyaan Inti Orang Tua</span>
            <h3 className="portfolio-display text-2xl sm:text-4xl font-bold text-[#052C65] leading-[1.08]">
              {current.question}
            </h3>
            <p className="text-sm sm:text-base text-[#2B1B1B]/88 leading-relaxed">
              <strong>Jawaban Ekosistem:</strong> {current.mechanism}
            </p>
          </div>

          <div className="lg:col-span-5 space-y-4 border-l-0 lg:border-l lg:border-[#6B1F2B]/20 lg:pl-6">
            <div>
              <p className="kicker text-[#6B1F2B]">Titik Sentuh Kanal</p>
              <ul className="mt-2 space-y-1.5 text-xs sm:text-sm font-semibold text-[#2B1B1B]">
                {current.channels.map((ch) => (
                  <li key={ch} className="flex items-center gap-2">
                    <ArrowRight className="w-3.5 h-3.5 text-[#052C65] shrink-0" />
                    <span>{ch}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-[#6B1F2B]/15 pt-2.5 text-xs text-[#052C65] font-bold">
              Metrik GA4 / KPI: <span className="text-[#2B1B1B] font-semibold">{current.metric}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * SLIDE 08 — Brand Voice & Storytelling (Full-bleed Burgundy Atmospheric Mask)
 */
export const Slide08VisualConcept: React.FC<SlideRenderProps> = ({ onOpenLightbox }) => {
  const [toneMode, setToneMode] = useState<'sobat' | 'market'>('sobat');

  return (
    <div className="sb-s08 w-full h-full">
      <div className="sb-s08-bg">
        <img
          src={KEYNOTE_ASSETS.momenKecil[0]}
          alt="Momen sarapan hangat keluarga SobatBunda"
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="sb-stage" data-interactive="true">
        <div className="sb-stage-head border-b border-[#FCC4C4]/25 pb-4">
          <div>
            <div className="kicker text-[#FCC4C4]">02D / Brand voice &amp; storytelling</div>
            <h2 className="sb-stage-title text-[#FFF7E8]">Warmth over pressure.</h2>
          </div>
          <EvidenceStatusText tier="verified" dark />
        </div>

        <div className="sb-stage-body grid grid-cols-1 lg:grid-cols-12 gap-8 items-center flex-1 min-h-0">
          <div className="lg:col-span-7 space-y-5">
            <blockquote className="portfolio-display text-2xl sm:text-4xl lg:text-5xl font-bold text-[#FFF7E8] leading-[1.08]">
              &ldquo;Meja makan yang hangat lebih berharga daripada piring kosong yang didapat lewat paksaan.&rdquo;
            </blockquote>
            <p className="text-sm sm:text-base text-[#BCE4F4] max-w-2xl leading-relaxed">
              Seluruh komunikasi SobatBunda menggunakan sapaan empatik <strong>&ldquo;Bunda&rdquo;</strong> berbasis rujukan IDAI/WHO tanpa bahasa menakut-nakuti maupun membandingkan tumbuh kembang anak.
            </p>
          </div>

          <div className="lg:col-span-5 space-y-4 border-t lg:border-t-0 lg:border-l border-[#FCC4C4]/30 pt-4 lg:pt-0 lg:pl-7">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setToneMode('sobat')}
                className={`sb-quiet-action ${toneMode === 'sobat' ? 'filled-pink' : 'text-[#FFF7E8]'}`}
              >
                Suara SobatBunda
              </button>
              <button
                type="button"
                onClick={() => setToneMode('market')}
                className={`sb-quiet-action ${toneMode === 'market' ? 'filled-pink' : 'text-[#FFF7E8]'}`}
              >
                Pola Pasar Konvensional
              </button>
            </div>

            <div className="py-3 border-b border-[#FCC4C4]/25">
              {toneMode === 'sobat' ? (
                <>
                  <p className="kicker text-[#BCE4F4]">Empatik &amp; Edukatif</p>
                  <p className="portfolio-display text-xl sm:text-2xl text-[#FFF7E8] mt-2 leading-snug">
                    &ldquo;Bantu jaga asupan protein harian si kecil secara lembut tanpa drama GTM.&rdquo;
                  </p>
                </>
              ) : (
                <>
                  <p className="kicker text-[#FCC4C4]">Fear-Marketing (Ditolak)</p>
                  <p className="portfolio-display text-xl sm:text-2xl text-[#FFF7E8]/75 italic mt-2 leading-snug">
                    &ldquo;Anak kurus? Wajib beli promo serbu sekarang sebelum kehabisan!!&rdquo;
                  </p>
                </>
              )}
            </div>

            <div className="flex items-center gap-3 pt-1">
              {[
                { src: KEYNOTE_ASSETS.editorialKitchen, title: 'Standar Dapur 0% MSG' },
                { src: KEYNOTE_ASSETS.momenKecil[2], title: 'Eksplorasi Tekstur 8M+' },
                { src: KEYNOTE_ASSETS.paketBundlingShowcase, title: 'Kurasi Bundling Protein' },
              ].map((img) => (
                <button
                  key={img.title}
                  type="button"
                  onClick={() =>
                    onOpenLightbox({
                      title: img.title,
                      subtitle: 'Fotografi Editorial Terverifikasi — SobatBunda',
                      tier: 'verified',
                      image: img.src,
                      bodyParagraphs: [
                        'Digunakan pada storefront dan halaman filosofi SobatBunda untuk membangun kepercayaan orang tua.',
                      ],
                    })
                  }
                  className="relative w-20 h-14 overflow-hidden border border-[#FFF7E8]/40 hover:scale-105 transition-transform"
                  aria-label={`Perbesar foto ${img.title}`}
                >
                  <img src={img.src} alt={img.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </button>
              ))}
              <span className="text-[11px] font-bold text-[#FCC4C4]">Klik foto ↗</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
